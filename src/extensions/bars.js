import {esc} from '../core/html.js';

// bars — optional evidence strip rendered below the original bars component.
// Supported scene.extension.type:
//   "bars" (mode decides), "bars-relative", "bars-point", "bars-reference",
//   "bars-distribution".
// Supported fields:
//   mode: "relative" | "point" | "distribution"
//   items: Array<number | {label|title|name, value|score, reference?, low?, high?,
//           a?|groupA?, b?|groupB?}> — defaults to scene.items.
//   values: number[] (alternate to items)
//   baseline|center|mean: number — center of the relative-advantage bars.
//   reference: number | {value} — reference line for point mode.
//   groups|distributions|series: [{label?, values: number[]}] (two groups),
//           or object lists with `values`; candidates label the aligned columns.
//   candidates: (string|{label})[] — candidate names, aligned across groups.
//   groupALabel, groupBLabel for item `a`/`b` probability fields.
//   title, unit, decimals, max.
// Row scan/reveal and the highlighted row are pure functions of context.time.
const TYPES = new Set(['bars', 'bars-relative', 'bars-point', 'bars-reference', 'bars-distribution']);
const list = value => Array.isArray(value) ? value : [];

function finite(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
const numberOr = (value, fallback) => { const n = finite(value); return n === null ? fallback : n; };
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const clamp01 = value => clamp(value, 0, 1);
const pct = value => clamp(value, 0, 100).toFixed(2) + '%';
const textLabel = (value, fallback) => typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;

function readItems(ext, scene) {
  let raw = list(ext.items);
  if (!raw.length) raw = list(scene.items);
  if (!raw.length) raw = list(ext.values);
  const out = [];
  raw.forEach((entry, index) => {
    if (typeof entry === 'number' || typeof entry === 'string') {
      const value = finite(entry);
      if (value !== null) out.push({label: '项目 ' + (index + 1), value});
      return;
    }
    if (!entry || typeof entry !== 'object') return;
    const value = finite(entry.value ?? entry.score ?? entry.v ?? entry.rate);
    if (value === null) return;
    out.push({
      label: textLabel(entry.label ?? entry.title ?? entry.name, '项目 ' + (index + 1)),
      value,
      reference: finite(entry.reference ?? entry.ref ?? entry.target),
      low: finite(entry.low ?? entry.lower ?? entry.min),
      high: finite(entry.high ?? entry.upper ?? entry.max)
    });
  });
  return out;
}

function resolveMode(ext) {
  const type = String(ext.type || '').toLowerCase();
  const mode = String(ext.mode || '').toLowerCase();
  if (mode === 'distribution' || mode === 'dist') return 'distribution';
  if (mode === 'point' || mode === 'reference' || mode === 'ref') return 'point';
  if (mode === 'relative' || mode === 'delta' || mode === 'diverging') return 'relative';
  if (type === 'bars-distribution') return 'distribution';
  if (type === 'bars-point' || type === 'bars-reference') return 'point';
  if (type === 'bars-relative') return 'relative';
  if (ext.groups || ext.distributions) return 'distribution';
  if (ext.reference != null && ext.baseline == null && ext.center == null && ext.mean == null) return 'point';
  return 'relative';
}

function readDistribution(ext, scene) {
  let rawGroups = list(ext.groups);
  if (!rawGroups.length) rawGroups = list(ext.distributions);
  if (!rawGroups.length) rawGroups = list(ext.series);
  if (!rawGroups.length) {
    const source = list(ext.items).length ? list(ext.items) : list(scene.items);
    const a = source.map(entry => finite(entry && typeof entry === 'object' ? entry.a ?? entry.groupA ?? entry.pA : null));
    const b = source.map(entry => finite(entry && typeof entry === 'object' ? entry.b ?? entry.groupB ?? entry.pB : null));
    if (a.some(value => value !== null) || b.some(value => value !== null)) {
      rawGroups = [
        {label: textLabel(ext.groupALabel, '组 A'), values: a.map(value => value === null ? 0 : value)},
        {label: textLabel(ext.groupBLabel, '组 B'), values: b.map(value => value === null ? 0 : value)}
      ];
    }
  }
  const groups = rawGroups.slice(0, 2).map((group, index) => {
    if (Array.isArray(group)) {
      return {label: '组 ' + (index + 1), values: group.map(finite).map(value => value === null ? null : value)};
    }
    if (!group || typeof group !== 'object') return {label: '组 ' + (index + 1), values: []};
    const source = group.values ?? group.probs ?? group.probabilities ?? group.data ?? group.items;
    return {
      label: textLabel(group.label ?? group.title ?? group.name, '组 ' + (index + 1)),
      values: list(source).map(entry => finite(entry && typeof entry === 'object' ? entry.value ?? entry.p ?? entry.prob : entry))
    };
  }).filter(group => group.values.some(value => value !== null));
  if (!groups.length) return null;
  const maxLen = Math.max(...groups.map(group => group.values.length));
  const candidatesRaw = list(ext.candidates);
  const sourceItems = list(ext.items).length ? list(ext.items) : list(scene.items);
  const candidates = Array.from({length: maxLen}, (_, index) => {
    const candidate = candidatesRaw[index];
    if (candidate && typeof candidate === 'object') return textLabel(candidate.label ?? candidate.name ?? candidate.title, '候选 ' + (index + 1));
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
    const item = sourceItems[index];
    if (item && typeof item === 'object') return textLabel(item.label ?? item.title ?? item.name, '候选 ' + (index + 1));
    return '候选 ' + (index + 1);
  });
  return {groups, candidates, maxLen};
}

function formatter(ext) {
  const unit = typeof ext.unit === 'string' ? ext.unit : '';
  const decimals = Number.isInteger(ext.decimals) ? clamp(ext.decimals, 0, 4) : null;
  return value => {
    if (!Number.isFinite(value)) return '—';
    const shown = decimals === null ? String(Number(value.toFixed(3))) : value.toFixed(decimals);
    return shown + unit;
  };
}

const css = `<style>
.va-ext-bars,.va-ext-bars *{box-sizing:border-box}
.va-ext-bars{--va-ext-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-ext-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:4px;width:100%;height:120px;max-height:100%;min-height:0;padding:6px 12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 58%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-ink);font-family:var(--va-ext-sans);font-size:11px;line-height:1.25}
.va-ext-bars-head{display:flex;align-items:center;gap:8px;flex:none;min-width:0;height:16px;white-space:nowrap}
.va-ext-bars-title{flex:none;max-width:36%;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font-weight:750;letter-spacing:.03em}
.va-ext-bars-state{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:1px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 70%,var(--va-paper));border-radius:99px;color:var(--va-muted);font-weight:650}
.va-ext-bars-readout{margin-left:auto;flex:none;color:var(--va-ink);font-family:var(--va-ext-mono);font-variant-numeric:tabular-nums;font-weight:650}
.va-ext-bars-rows{display:flex;flex:1 1 auto;flex-direction:column;gap:2px;min-height:0;min-width:0}
.va-ext-bars-row{display:grid;grid-template-columns:minmax(64px,29%) minmax(0,1fr) 74px;align-items:center;gap:10px;flex:1 1 0;min-height:0;padding:0 6px;overflow:hidden;border-radius:2px;font-size:10px;line-height:1.05}
.va-ext-bars-row[data-ext-active="true"]{background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper));box-shadow:inset 2px 0 0 var(--va-accent)}
.va-ext-bars-row[data-ext-state="pending"]{opacity:.38}
.va-ext-bars-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-weight:600;line-height:1.05}
.va-ext-bars-track{position:relative;min-width:0;height:11px;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 26%,var(--va-paper))}
.va-ext-bars-axis{position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:color-mix(in srgb,var(--va-ink) 32%,transparent)}
.va-ext-bars-fill{position:absolute;top:2px;height:7px;border-radius:2px;background:var(--va-secondary)}
.va-ext-bars-fill[data-sign="positive"]{left:50%;background:var(--va-secondary)}
.va-ext-bars-fill[data-sign="negative"]{right:50%;background:var(--va-accent)}
.va-ext-bars-value{display:flex;flex-direction:row;align-items:baseline;justify-content:flex-end;gap:3px;min-width:0;overflow:hidden;white-space:nowrap;font-family:var(--va-ext-mono);font-variant-numeric:tabular-nums;line-height:1.05}
.va-ext-bars-value b{font-size:10px;font-weight:700;white-space:nowrap}
.va-ext-bars-value em{font-style:normal;font-size:9px;font-weight:650;color:var(--va-muted);white-space:nowrap}
.va-ext-bars-value em[data-sign="positive"]{color:var(--va-secondary)}
.va-ext-bars-value em[data-sign="negative"]{color:var(--va-accent)}
.va-ext-bars-pointref{position:absolute;top:-3px;bottom:-3px;width:0;border-left:1px dashed var(--va-accent)}
.va-ext-bars-pointrange{position:absolute;top:5px;height:3px;border-radius:2px;background:color-mix(in srgb,var(--va-secondary) 40%,var(--va-paper))}
.va-ext-bars-pointdot{position:absolute;top:2px;width:9px;height:9px;margin-left:-4.5px;border:2px solid var(--va-paper);border-radius:50%;background:var(--va-accent);box-shadow:0 0 0 1px color-mix(in srgb,var(--va-accent) 40%,transparent)}
.va-ext-bars-dist{position:absolute;top:1px;width:9px;height:9px;margin-left:-4.5px;border:2px solid var(--va-paper);background:var(--va-accent);box-shadow:0 0 0 1px color-mix(in srgb,var(--va-accent) 40%,transparent)}
.va-ext-bars-dist[data-group="0"]{border-radius:50%}
.va-ext-bars-dist[data-group="1"]{border-radius:1px;background:var(--va-secondary);box-shadow:0 0 0 1px color-mix(in srgb,var(--va-secondary) 40%,transparent)}
.va-ext-bars-foot{display:flex;align-items:center;gap:10px;flex:none;min-width:0;height:13px;overflow:hidden;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-bars-key{display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-ext-bars-key i{flex:none;display:block;width:8px;height:8px;border-radius:50%;background:var(--va-accent)}
.va-ext-bars-key i[data-group="1"]{border-radius:1px;background:var(--va-secondary)}
.va-ext-bars-key i[data-kind="ref"]{width:10px;height:0;border-top:1px dashed var(--va-accent);border-radius:0}
.va-ext-bars-note{margin-left:auto;flex:none}
</style>`;

function header(ext, title, state, readout) {
  return '<div class="va-ext-bars-head"><b class="va-ext-bars-title">' + esc(textLabel(ext.title, title)) + '</b>' +
    '<span class="va-ext-bars-state">' + esc(state) + '</span>' +
    '<span class="va-ext-bars-readout">' + esc(readout) + '</span></div>';
}

function rootOpen(scene, ext, mode, p, active, extra = '') {
  return '<div class="va-ext va-ext-bars" data-ext-module="bars" data-ext-type="' + esc(String(ext.type)) +
    '" data-ext-mode="' + mode + '" data-ext-phase="' + (p >= 1 ? 'settled' : 'revealing') +
    '" data-ext-progress="' + p.toFixed(4) + '" data-ext-active="' + active + '"' + extra +
    ' style="--va-ext-p:' + (p * 100).toFixed(2) + '%">' + css;
}

function renderRelative(ext, scene, context, p, fmt) {
  let items = readItems(ext, scene).slice(0, 5);
  if (!items.length) return '';
  const explicitBaseline = finite(ext.baseline ?? ext.center ?? ext.mean ?? ext.average);
  const baseline = explicitBaseline === null
    ? items.reduce((sum, item) => sum + item.value, 0) / items.length
    : explicitBaseline;
  const maxDelta = Math.max(...items.map(item => Math.abs(item.value - baseline)), 0);
  const maxAbs = maxDelta || 1;
  const active = Math.min(items.length - 1, Math.floor(p * items.length));
  const rows = items.map((item, index) => {
    const local = clamp01(p * items.length - index);
    const diff = item.value - baseline;
    const sign = diff > 0 ? 'positive' : diff < 0 ? 'negative' : 'zero';
    const width = (Math.abs(diff) / maxAbs) * 50 * local;
    const signText = diff > 0 ? '+' : diff < 0 ? '−' : '±';
    const state = local >= 1 ? 'done' : local > 0 ? 'active' : 'pending';
    const fill = sign === 'negative'
      ? 'right:50%;width:' + width.toFixed(2) + '%'
      : 'left:50%;width:' + width.toFixed(2) + '%';
    return '<div class="va-ext-bars-row" data-ext-row="' + index + '" data-ext-state="' + state +
      '" data-ext-active="' + (index === active ? 'true' : 'false') + '" data-ext-sign="' + sign +
      '" data-ext-value="' + item.value.toFixed(4) + '">' +
      '<span class="va-ext-bars-label">' + esc(item.label) + '</span>' +
      '<div class="va-ext-bars-track"><i class="va-ext-bars-axis"></i>' +
      '<i class="va-ext-bars-fill" data-sign="' + sign + '" style="' + fill + '"></i></div>' +
      '<span class="va-ext-bars-value"><b>' + esc(fmt(item.value)) + '</b><em data-sign="' + sign + '">' +
      esc(sign + fmt(Math.abs(diff))) + '</em></span></div>';
  }).join('');
  const current = items[active];
  const diff = current.value - baseline;
  const signText = diff > 0 ? '+' : diff < 0 ? '−' : '±';
  return rootOpen(scene, ext, 'relative', p, active) + header(ext, '相对优势',
    current.label + ' · 基线 ' + fmt(baseline), signText + fmt(Math.abs(diff))) +
    '<div class="va-ext-bars-rows">' + rows + '</div>' +
    '<div class="va-ext-bars-foot"><span class="va-ext-bars-key"><i data-kind="axis"></i>组均值居中 · 条长按最大绝对差缩放</span>' +
    '<span class="va-ext-bars-note">均值 ' + esc(fmt(baseline)) + '</span></div></div>';
}

function renderPoint(ext, scene, context, p, fmt) {
  const items = readItems(ext, scene).slice(0, 5);
  if (!items.length) return '';
  const explicitReference = finite(
    ext.reference && typeof ext.reference === 'object' ? ext.reference.value ?? ext.reference.at : ext.reference
  );
  const mean = items.reduce((sum, item) => sum + item.value, 0) / items.length;
  const reference = explicitReference === null ? mean : explicitReference;
  const allValues = [];
  for (const item of items) {
    allValues.push(item.value, item.reference ?? reference);
    if (item.low !== null && item.high !== null) allValues.push(item.low, item.high);
  }
  let lo = Math.min(...allValues, finite(ext.min) ?? Infinity);
  let hi = Math.max(...allValues, finite(ext.max) ?? -Infinity);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) { lo = 0; hi = 1; }
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * .08;
  lo -= pad; hi += pad;
  const pos = value => clamp(((value - lo) / (hi - lo)) * 100, 0, 100);
  const active = Math.min(items.length - 1, Math.floor(p * items.length));
  const rows = items.map((item, index) => {
    const local = clamp01(p * items.length - index);
    const eased = 1 - (1 - local) ** 3;
    const ref = item.reference ?? reference;
    const refPos = pos(ref);
    const valuePos = pos(item.value);
    const dotPos = refPos + (valuePos - refPos) * eased;
    const state = local >= 1 ? 'done' : local > 0 ? 'active' : 'pending';
    const range = item.low !== null && item.high !== null
      ? '<i class="va-ext-bars-pointrange" style="left:' + pct(pos(item.low)) + ';width:' +
        pct((pos(item.high) - pos(item.low)) * eased) + '"></i>'
      : '';
    return '<div class="va-ext-bars-row" data-ext-row="' + index + '" data-ext-state="' + state +
      '" data-ext-active="' + (index === active ? 'true' : 'false') + '" data-ext-value="' + item.value.toFixed(4) +
      '" data-ext-reference="' + ref.toFixed(4) + '">' +
      '<span class="va-ext-bars-label">' + esc(item.label) + '</span>' +
      '<div class="va-ext-bars-track"><i class="va-ext-bars-axis" style="left:' + pct(refPos) + '"></i>' + range +
      '<i class="va-ext-bars-pointref" style="left:' + pct(refPos) + '"></i>' +
      '<i class="va-ext-bars-pointdot" data-ext-kind="point" style="left:' + pct(dotPos) + '"></i></div>' +
      '<span class="va-ext-bars-value"><b>' + esc(fmt(item.value)) + '</b></span></div>';
  }).join('');
  const current = items[active];
  return rootOpen(scene, ext, 'point', p, active) + header(ext, '参考线与点图',
    current.label + ' · 参考 ' + fmt(current.reference ?? reference), fmt(current.value)) +
    '<div class="va-ext-bars-rows">' + rows + '</div>' +
    '<div class="va-ext-bars-foot"><span class="va-ext-bars-key"><i data-kind="ref"></i>参考线</span>' +
    '<span class="va-ext-bars-key"><i></i>观测点</span>' +
    '<span class="va-ext-bars-note">点从参考线移向观测值</span></div></div>';
}

function renderDistribution(ext, scene, context, p) {
  const data = readDistribution(ext, scene);
  if (!data) return '';
  const {groups, candidates, maxLen} = data;
  const rows = Math.min(5, maxLen);
  if (!rows) return '';
  const flat = groups.flatMap(group => group.values).filter(value => value !== null);
  const maxValue = Math.max(...flat, 0);
  const asPercent = maxValue <= 1;
  const maxProb = finite(ext.max) ?? (asPercent ? 1 : maxValue || 1);
  const showValue = value => {
    if (value === null) return '–';
    if (asPercent && maxProb <= 1) return String(Number((value * 100).toFixed(1))) + '%';
    return formatter(ext)(value);
  };
  const active = Math.min(rows - 1, Math.floor(p * rows));
  const body = Array.from({length: rows}, (_, index) => {
    const local = clamp01(p * rows - index);
    const eased = 1 - (1 - local) ** 3;
    const state = local >= 1 ? 'done' : local > 0 ? 'active' : 'pending';
    const dots = groups.map((group, groupIndex) => {
      const value = group.values[index];
      if (value === null || value === undefined) return '';
      const position = clamp((value / maxProb) * 100, 0, 100) * eased;
      return '<i class="va-ext-bars-dist" data-group="' + groupIndex + '" data-ext-kind="distribution" style="left:' +
        pct(position) + '"></i>';
    }).join('');
    const values = groups.map(group => showValue(group.values[index] ?? null)).join(' / ');
    const attrs = groups.map((group, groupIndex) => {
      const value = group.values[index];
      return ' data-ext-group' + groupIndex + '="' + (value === null || value === undefined ? '' : Number(value).toFixed(4)) + '"';
    }).join('');
    return '<div class="va-ext-bars-row" data-ext-row="' + index + '" data-ext-state="' + state +
      '" data-ext-active="' + (index === active ? 'true' : 'false') + '" data-ext-candidate="' + esc(candidates[index]) + '"' + attrs + '>' +
      '<span class="va-ext-bars-label">' + esc(candidates[index]) + '</span>' +
      '<div class="va-ext-bars-track" data-ext-kind="aligned-track"><i class="va-ext-bars-axis" style="left:50%"></i>' + dots + '</div>' +
      '<span class="va-ext-bars-value"><b>' + esc(values) + '</b></span></div>';
  }).join('');
  const legend = groups.map((group, index) =>
    '<span class="va-ext-bars-key"><i data-group="' + index + '"></i>' + esc(group.label) + '</span>'
  ).join('');
  const activeCandidate = candidates[active];
  return rootOpen(scene, ext, 'distribution', p, active) + header(ext, '候选分布对齐',
    activeCandidate, groups.map(group => showValue(group.values[active] ?? null)).join(' / ')) +
    '<div class="va-ext-bars-rows">' + body + '</div>' +
    '<div class="va-ext-bars-foot">' + legend +
    '<span class="va-ext-bars-note">同一候选共轴</span></div></div>';
}

export function render(scene, context) {
  const ext = scene && typeof scene === 'object' ? scene.extension : null;
  if (!ext || typeof ext !== 'object' || !TYPES.has(String(ext.type || ''))) return '';
  const seconds = finite(context && context.time) ?? 0;
  const duration = Math.max(0.001, numberOr(scene.duration, 12));
  const p = clamp01(seconds / (duration * .85));
  const mode = resolveMode(ext);
  const fmt = formatter(ext);
  if (mode === 'distribution') return renderDistribution(ext, scene, context, p);
  if (mode === 'point') return renderPoint(ext, scene, context, p, fmt);
  return renderRelative(ext, scene, context, p, fmt);
}
