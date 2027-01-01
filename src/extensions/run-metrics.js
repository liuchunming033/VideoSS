import {esc} from '../core/html.js';

// run-metrics — optional evidence strip rendered below the original component.
// Supported scene.extension.type:
//   "run-metrics", "run-metrics-rejudge", "run-metrics-ramp".
// Supported fields:
//   mode: "rejudge" (default) — re-score the same run under a new judge and
//         show each item's +/− deviation (positive = looser, negative = stricter).
//         "ramp" — score after each fix, shown as a compact climbing chart.
//   items: [{label|title|name, score|value|before, recheck|rechecked|recomputed|
//           newScore|after}] — defaults to scene.items.
//   scores|before: number[] and rechecked: number[] — alternate score columns.
//   offset|shift: number added to every original score; fromMax/toMax rescale.
//   passes|fixes: [{label, score}] or number[] for ramp mode.
//   originalLabel|fromLabel, newLabel|toLabel, title, unit, decimals, baseline,
//   max (ramp ceiling).
// Scan, reveal and active index are pure functions of context.time.
const TYPES = new Set(['run-metrics', 'run-metrics-rejudge', 'run-metrics-ramp']);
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
const scoreOf = entry => finite(entry && typeof entry === 'object' ? entry.score ?? entry.value ?? entry.v : entry);

function resolveMode(ext) {
  const type = String(ext.type || '').toLowerCase();
  const mode = String(ext.mode || '').toLowerCase();
  if (mode === 'ramp' || mode === 'climb' || mode === 'fixes') return 'ramp';
  if (mode === 'rejudge' || mode === 'recheck' || mode === 'rescore') return 'rejudge';
  if (type === 'run-metrics-ramp') return 'ramp';
  if (ext.fixes || ext.passes) return 'ramp';
  return 'rejudge';
}

function formatter(ext, defaultUnit = '') {
  const unit = typeof ext.unit === 'string' ? ext.unit : defaultUnit;
  const decimals = Number.isInteger(ext.decimals) ? clamp(ext.decimals, 0, 4) : null;
  return value => {
    if (!Number.isFinite(value)) return '—';
    const shown = decimals === null ? String(Number(value.toFixed(3))) : value.toFixed(decimals);
    return shown + unit;
  };
}

function passRateOf(entry) {
  const results = list(entry && typeof entry === 'object' ? entry.results : null);
  if (!results.length) return null;
  const passed = results.filter(result => {
    if (result === true || result === 1) return true;
    return ['pass', 'passed', 'ok', 'true', 'yes', '通过', '成功'].includes(String(result).trim().toLowerCase());
  }).length;
  return passed / results.length * 100;
}

function readRejudge(ext, scene) {
  let raw = list(ext.items);
  if (!raw.length) raw = list(scene.items);
  const scores = list(ext.scores ?? ext.before);
  const rechecked = list(ext.rechecked ?? ext.recheck);
  const count = Math.max(raw.length, scores.length, rechecked.length);
  const offset = finite(ext.offset ?? ext.shift) ?? 0;
  const fromMax = finite(ext.fromMax);
  const toMax = finite(ext.toMax);
  const rescale = fromMax !== null && toMax !== null && fromMax > 0 && toMax > 0 && fromMax !== toMax;
  const rows = [];
  for (let index = 0; index < count; index++) {
    const entry = raw[index];
    let base = null;
    let next = null;
    let label = '项目 ' + (index + 1);
    let derived = false;
    if (entry && typeof entry === 'object') {
      base = finite(entry.score ?? entry.value ?? entry.before ?? entry.raw);
      next = finite(entry.recheck ?? entry.rechecked ?? entry.recomputed ?? entry.newScore ?? entry.after ?? entry.alternative);
      label = textLabel(entry.label ?? entry.title ?? entry.name, label);
    } else {
      base = finite(entry);
    }
    if (base === null) base = finite(scores[index]);
    if (base === null && entry && typeof entry === 'object') {
      base = passRateOf(entry);
      derived = base !== null;
    }
    if (base === null) continue;
    if (next === null) next = finite(rechecked[index]);
    if (next === null) {
      next = base;
      if (rescale) next = next / fromMax * toMax;
      next += offset;
    }
    rows.push({label, base, next, delta: Number((next - base).toFixed(6)), derived});
  }
  return rows;
}

function readRamp(ext, scene) {
  let raw = list(ext.fixes);
  if (!raw.length) raw = list(ext.passes);
  if (!raw.length) raw = list(ext.items);
  if (!raw.length) raw = list(scene.items);
  if (!raw.length) raw = list(ext.scores);
  const rows = [];
  raw.forEach((entry, index) => {
    let score = scoreOf(entry);
    let derived = false;
    if (score === null && entry && typeof entry === 'object') {
      score = passRateOf(entry);
      derived = score !== null;
    }
    if (score === null) return;
    let label = '修复 ' + (index + 1);
    if (entry && typeof entry === 'object') label = textLabel(entry.label ?? entry.title ?? entry.name ?? entry.fix, label);
    else if (Array.isArray(ext.labels) && typeof ext.labels[index] === 'string' && ext.labels[index].trim()) label = ext.labels[index].trim();
    rows.push({label, score, derived});
  });
  return rows;
}

const css = `<style>
.va-ext-metrics,.va-ext-metrics *{box-sizing:border-box}
.va-ext-metrics{--va-ext-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-ext-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:4px;width:100%;height:120px;max-height:100%;min-height:0;padding:6px 12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 58%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-ink);font-family:var(--va-ext-sans);font-size:11px;line-height:1.25}
.va-ext-metrics-head{display:flex;align-items:center;gap:8px;flex:none;min-width:0;height:16px;white-space:nowrap}
.va-ext-metrics-title{flex:none;max-width:36%;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font-weight:750;letter-spacing:.03em}
.va-ext-metrics-state{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:1px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 70%,var(--va-paper));border-radius:99px;color:var(--va-muted);font-weight:650}
.va-ext-metrics-readout{margin-left:auto;flex:none;color:var(--va-ink);font-family:var(--va-ext-mono);font-variant-numeric:tabular-nums;font-weight:650}
.va-ext-metrics-readout[data-sign="loose"]{color:var(--va-secondary)}
.va-ext-metrics-readout[data-sign="strict"]{color:var(--va-accent)}
.va-ext-metrics-cells{display:grid;grid-template-columns:repeat(var(--va-ext-count,3),minmax(0,1fr));gap:6px;flex:1 1 auto;min-height:0;min-width:0}
.va-ext-metrics-cell{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;min-height:0;padding:4px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));border-radius:3px;background:var(--va-paper)}
.va-ext-metrics-cell[data-ext-active="true"]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-ext-metrics-cell[data-ext-state="pending"]{opacity:.42;border-style:dashed}
.va-ext-metrics-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:9.5px;font-weight:650}
.va-ext-metrics-scores{display:flex;align-items:baseline;gap:3px;min-width:0;overflow:hidden;white-space:nowrap;font-family:var(--va-ext-mono);font-variant-numeric:tabular-nums}
.va-ext-metrics-scores b{font-size:13px;font-weight:750}
.va-ext-metrics-scores i{font-style:normal;color:var(--va-muted);font-size:10px}
.va-ext-metrics-scores s{text-decoration:none;color:var(--va-muted);font-size:10px}
.va-ext-metrics-badge{display:inline-block;align-self:flex-start;padding:1px 5px;border:1px solid color-mix(in srgb,var(--va-rule) 65%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:700;white-space:nowrap}
.va-ext-metrics-badge[data-sign="loose"]{border-color:var(--va-secondary);color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 9%,var(--va-paper))}
.va-ext-metrics-badge[data-sign="strict"]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper))}
.va-ext-metrics-steps{display:flex;align-items:stretch;gap:5px;flex:1 1 auto;min-height:0;min-width:0}
.va-ext-metrics-step{display:flex;flex:1 1 0;flex-direction:column;align-items:center;gap:1px;min-width:0;min-height:0;padding:2px 3px;border-radius:2px}
.va-ext-metrics-step[data-ext-active="true"]{background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper));box-shadow:inset 0 -2px 0 var(--va-accent)}
.va-ext-metrics-step b{flex:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-family:var(--va-ext-mono);font-size:9px;font-weight:650;line-height:1.1}
.va-ext-metrics-step[data-ext-active="true"] b{color:var(--va-accent)}
.va-ext-metrics-bar{display:flex;align-items:flex-end;justify-content:center;flex:1 1 auto;width:100%;min-height:0;border-bottom:1px solid color-mix(in srgb,var(--va-rule) 75%,var(--va-paper))}
.va-ext-metrics-bar i{display:block;width:100%;max-width:32px;border-radius:2px 2px 0 0;background:color-mix(in srgb,var(--va-secondary) 62%,var(--va-paper))}
.va-ext-metrics-step[data-ext-active="true"] .va-ext-metrics-bar i{background:var(--va-accent)}
.va-ext-metrics-step span{flex:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:9px;line-height:1.15}
.va-ext-metrics-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none;min-width:0;height:13px;overflow:hidden;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-metrics-foot b{color:var(--va-ink);font-weight:700}
</style>`;

function rootOpen(scene, ext, mode, p, active, extra = '') {
  return '<div class="va-ext va-ext-metrics" data-ext-module="run-metrics" data-ext-type="' + esc(String(ext.type)) +
    '" data-ext-mode="' + mode + '" data-ext-phase="' + (p >= 1 ? 'settled' : 'scanning') +
    '" data-ext-progress="' + p.toFixed(4) + '" data-ext-active="' + active + '"' + extra +
    ' style="--va-ext-p:' + (p * 100).toFixed(2) + '%">' + css;
}

function signOf(delta) {
  return delta > 0.000001 ? 'loose' : delta < -0.000001 ? 'strict' : 'same';
}
function deltaText(delta, fmt) {
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '±';
  return sign + fmt(Math.abs(delta));
}

function renderRejudge(ext, scene, context, p) {
  const rows = readRejudge(ext, scene);
  const n = rows.length;
  if (!n) return '';
  const fmt = formatter(ext, rows.some(row => row.derived) ? '%' : '');
  const baseTotal = rows.reduce((sum, row) => sum + row.base, 0);
  const nextTotal = rows.reduce((sum, row) => sum + row.next, 0);
  const totalDelta = Number((nextTotal - baseTotal).toFixed(6));
  const bias = signOf(totalDelta);
  let worst = 0;
  rows.forEach((row, index) => {
    if (Math.abs(row.delta) > Math.abs(rows[worst].delta) + 1e-9) worst = index;
  });
  const visible = p >= 1 ? n : Math.min(n, Math.floor(p * n) + 1);
  const active = p >= 1 ? worst : visible - 1;
  const windowSize = Math.min(5, n);
  const start = clamp(active - Math.floor(windowSize / 2), 0, n - windowSize);
  const shown = rows.slice(start, start + windowSize);
  const fromLabel = textLabel(ext.fromLabel ?? ext.originalLabel ?? ext.judge?.from, '原判分');
  const toLabel = textLabel(ext.toLabel ?? ext.newLabel ?? ext.judge?.to, '新判分');
  const cells = shown.map((row, offset) => {
    const index = start + offset;
    const revealed = index < visible;
    const sign = signOf(row.delta);
    const state = revealed ? (index === active ? 'active' : 'done') : 'pending';
    return '<div class="va-ext-metrics-cell" data-ext-index="' + index + '" data-ext-state="' + state +
      '" data-ext-active="' + (index === active ? 'true' : 'false') + '" data-ext-sign="' + sign +
      '" data-ext-base="' + row.base.toFixed(4) + '" data-ext-recheck="' + row.next.toFixed(4) +
      '" data-ext-delta="' + row.delta.toFixed(4) + '">' +
      '<span class="va-ext-metrics-label">' + esc(row.label) + '</span>' +
      '<span class="va-ext-metrics-scores"><s>' + esc(fmt(row.base)) + '</s><i>→</i><b>' +
      (revealed ? esc(fmt(row.next)) : '…') + '</b></span>' +
      '<em class="va-ext-metrics-badge" data-sign="' + sign + '">' +
      (revealed ? esc(deltaText(row.delta, fmt) + (sign === 'loose' ? ' 松' : sign === 'strict' ? ' 严' : ' 一致')) : '待重算') +
      '</em></div>';
  }).join('');
  const current = rows[active];
  return rootOpen(scene, ext, 'rejudge', p, active,
    ' data-ext-bias="' + bias + '" data-ext-base="' + baseTotal.toFixed(4) + '" data-ext-total="' + nextTotal.toFixed(4) +
    '" data-ext-delta-total="' + totalDelta.toFixed(4) + '" data-ext-visible="' + visible +
    '" data-ext-count="' + n + '"') +
    '<div class="va-ext-metrics-head"><b class="va-ext-metrics-title">' + esc(textLabel(ext.title, '换判分器重算')) + '</b>' +
    '<span class="va-ext-metrics-state">' + esc(fromLabel + ' → ' + toLabel) + '</span>' +
    '<span class="va-ext-metrics-readout" data-sign="' + bias + '">' + esc(deltaText(totalDelta, fmt)) + '</span></div>' +
    '<div class="va-ext-metrics-cells" style="--va-ext-count:' + windowSize + '">' + cells + '</div>' +
    '<div class="va-ext-metrics-foot"><span>同为原始分数 · 逐项重算 · ' + esc(current.label) + '</span>' +
    '<b>+ 偏松 / − 偏严</b></div></div>';
}

function renderRamp(ext, scene, context, p) {
  const rows = readRamp(ext, scene);
  const n = rows.length;
  if (!n) return '';
  const fmt = formatter(ext, rows.some(row => row.derived) ? '%' : '');
  const baseline = finite(ext.baseline ?? ext.start);
  const maxScore = Math.max(...rows.map(row => row.score), finite(ext.max) ?? -Infinity, 1);
  const floor = Math.min(...rows.map(row => row.score), baseline ?? Infinity, 0);
  const range = Math.max(maxScore - floor, 1e-6);
  const heightOf = value => clamp(((value - floor) / range) * 100, 0, 100);
  const visible = Math.min(n, Math.floor(p * n) + 1);
  const active = visible - 1;
  const windowSize = Math.min(8, n);
  const start = clamp(active - windowSize + 1, 0, n - windowSize);
  const shown = rows.slice(start, start + windowSize);
  const current = rows[active];
  const previous = active > 0 ? rows[active - 1].score : (baseline ?? rows[0].score);
  const delta = Number((current.score - previous).toFixed(6));
  const sign = signOf(delta);
  const steps = shown.map((row, offset) => {
    const index = start + offset;
    const revealed = index < visible;
    const local = clamp01(p * n - index);
    const height = revealed ? heightOf(row.score) * local : 0;
    const state = revealed ? (index === active ? 'active' : 'done') : 'pending';
    return '<div class="va-ext-metrics-step" data-ext-index="' + index + '" data-ext-state="' + state +
      '" data-ext-active="' + (index === active ? 'true' : 'false') + '" data-ext-score="' + row.score.toFixed(4) + '">' +
      '<b>' + (revealed ? esc(fmt(row.score)) : '…') + '</b>' +
      '<div class="va-ext-metrics-bar"><i style="height:' + pct(height) + '"></i></div>' +
      '<span>' + esc(row.label) + '</span></div>';
  }).join('');
  return rootOpen(scene, ext, 'ramp', p, active,
    ' data-ext-visible="' + visible + '" data-ext-count="' + n + '" data-ext-score="' + current.score.toFixed(4) +
    '" data-ext-base="' + (baseline === null ? '' : baseline.toFixed(4)) + '" data-ext-delta="' + delta.toFixed(4) + '"') +
    '<div class="va-ext-metrics-head"><b class="va-ext-metrics-title">' + esc(textLabel(ext.title, '修复分数爬坡')) + '</b>' +
    '<span class="va-ext-metrics-state">第 ' + (active + 1) + ' / ' + n + ' 步 · ' + esc(current.label) + '</span>' +
    '<span class="va-ext-metrics-readout" data-sign="' + sign + '">' + esc(fmt(current.score) + ' ' + deltaText(delta, fmt)) + '</span></div>' +
    '<div class="va-ext-metrics-steps">' + steps + '</div>' +
    '<div class="va-ext-metrics-foot"><span>逐项修复后的分数 · 柱高按最高分缩放</span>' +
    (baseline === null ? '' : '<b>基线 ' + esc(fmt(baseline)) + '</b>') + '</div></div>';
}

export function render(scene, context) {
  const ext = scene && typeof scene === 'object' ? scene.extension : null;
  if (!ext || typeof ext !== 'object' || !TYPES.has(String(ext.type || ''))) return '';
  const seconds = finite(context && context.time) ?? 0;
  const duration = Math.max(0.001, numberOr(scene.duration, 12));
  const p = clamp01(seconds / (duration * .85));
  if (resolveMode(ext) === 'ramp') return renderRamp(ext, scene, context, p);
  return renderRejudge(ext, scene, context, p);
}
