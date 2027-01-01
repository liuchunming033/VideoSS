import {esc} from '../core/html.js';

// diagnostic-table — optional evidence strip rendered below the original component.
// Supported scene.extension.type: "diagnostic-table", "diagnostic-table-order",
//   "diagnostic-table-diff", "diagnostic-table-terminal",
//   "diagnostic-table-terminal-diff", "diagnostic-table-ramp", "terminal-diff".
//   scene.extension.mode may name "order"|"diff"|"terminal"|"ramp".
// Supported fields:
//   order: items|rows|failures [{label, step|stage|at, detail?, status?}]
//          — failed items, sorted by their failure step.
//   diff: changed|diff (string[] or {field,from,to} or map) and
//          checks|items [{label, watches|fields|dependsOn|triggers: string[]}]
//          — checks light up as changed fields are revealed.
//   terminal: fields|items [{field, reference|expected, agent|actual}], or
//          reference + agent objects — field-by-field terminal-state diff.
//   ramp: fixes|passes|items [{label, score}] or scores[] — score after fixes.
//   title, unit, decimals, columns for the compact table layout.
// Every row state is a pure function of context.time.
const TYPES = new Set([
  'diagnostic-table', 'diagnostic-table-order', 'diagnostic-table-diff',
  'diagnostic-table-terminal', 'diagnostic-table-terminal-diff',
  'diagnostic-table-ramp', 'terminal-diff'
]);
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

function failedOf(status) {
  if (status == null) return true;
  if (typeof status === 'boolean') return !status;
  if (typeof status === 'number') return status === 0;
  const text = String(status).toLowerCase();
  if (/fail|error|失败|未通过|异常/.test(text)) return true;
  if (/pass|ok|success|通过|完成/.test(text)) return false;
  return true;
}

function displayValue(value) {
  if (value === null || value === undefined) return '∅';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  try { return JSON.stringify(value); } catch { return String(value); }
}

function resolveMode(ext, scene) {
  const type = String(ext.type || '').toLowerCase();
  const mode = String(ext.mode || '').toLowerCase();
  const names = {
    order: 'order', 'step-order': 'order', steps: 'order', reorder: 'order',
    diff: 'diff', checks: 'diff', activate: 'diff',
    terminal: 'terminal', 'terminal-diff': 'terminal', 'field-diff': 'terminal', compare: 'terminal',
    ramp: 'ramp', 'score-ramp': 'ramp', climb: 'ramp', scores: 'ramp'
  };
  if (names[mode]) return names[mode];
  if (type === 'terminal-diff') return 'terminal';
  const suffix = type.replace(/^diagnostic-table-?/, '');
  if (names[suffix]) return names[suffix];
  if (ext.changed !== undefined || ext.diff !== undefined) return 'diff';
  if (ext.reference && ext.agent) return 'terminal';
  if (ext.fixes || ext.passes) return 'ramp';
  const items = list(ext.items).length ? list(ext.items) : list(scene.items);
  if (items.some(entry => entry && typeof entry === 'object' && ('step' in entry || 'stage' in entry))) return 'order';
  if (items.some(entry => entry && typeof entry === 'object' && ('reference' in entry || 'expected' in entry || 'agent' in entry || 'actual' in entry))) return 'terminal';
  if (list(ext.scores).length) return 'ramp';
  return 'diff';
}

function readOrder(ext, scene) {
  let raw = list(ext.items);
  if (!raw.length) raw = list(ext.rows);
  if (!raw.length) raw = list(ext.failures);
  if (!raw.length) raw = list(scene.items);
  const rows = [];
  raw.forEach((entry, index) => {
    if (entry && typeof entry === 'object') {
      const step = finite(entry.step ?? entry.stage ?? entry.at ?? entry.order ?? entry.stepIndex);
      const status = entry.status ?? entry.result ?? entry.state ?? null;
      rows.push({
        label: textLabel(entry.label ?? entry.title ?? entry.name ?? entry.id ?? entry.check, '失败项 ' + (index + 1)),
        step: step === null ? index + 1 : step,
        detail: textLabel(entry.detail ?? entry.reason ?? entry.message ?? entry.error ?? entry.note, ''),
        failed: failedOf(status),
        order: index
      });
    } else {
      rows.push({label: String(entry), step: index + 1, detail: '', failed: true, order: index});
    }
  });
  const failed = rows.filter(row => row.failed);
  const selected = failed.length ? failed : rows;
  selected.sort((a, b) => a.step - b.step || a.order - b.order);
  return {rows: selected};
}

function readChanged(ext) {
  let raw = ext.changed !== undefined ? ext.changed : ext.diff;
  if (typeof raw === 'string') raw = [raw];
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    raw = Object.entries(raw).map(([field, value]) => {
      if (value && typeof value === 'object' && !Array.isArray(value)) return {field, from: value.from, to: value.to};
      return {field, to: value};
    });
  }
  if (!Array.isArray(raw)) raw = [];
  const seen = new Set();
  const out = [];
  for (const entry of raw) {
    let name = '';
    let from, to;
    if (typeof entry === 'string') name = entry.trim();
    else if (entry && typeof entry === 'object') {
      name = String(entry.field ?? entry.name ?? entry.label ?? entry.key ?? '').trim();
      from = entry.from;
      to = entry.to;
    }
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push({name, from, to});
  }
  return out;
}

function readChecks(ext, changed, scene) {
  let raw = list(ext.checks);
  if (!raw.length) raw = list(ext.rows);
  if (!raw.length) raw = list(ext.items);
  if (!raw.length) raw = list(scene.items);
  const rows = [];
  raw.forEach((entry, index) => {
    if (entry && typeof entry === 'object') {
      const watches = list(entry.watches ?? entry.fields ?? entry.dependsOn ?? entry.triggers ?? entry.triggersOn ?? entry.checks);
      const names = watches.map(item => {
        if (item && typeof item === 'object') return String(item.field ?? item.name ?? item.label ?? '');
        return String(item ?? '');
      }).map(value => value.trim()).filter(Boolean);
      if (typeof entry.field === 'string' && entry.field.trim()) names.push(entry.field.trim());
      rows.push({
        label: textLabel(entry.label ?? entry.title ?? entry.name ?? entry.check ?? entry.id, '检查 ' + (index + 1)),
        watches: [...new Set(names)]
      });
    } else if (typeof entry === 'string') {
      rows.push({label: entry, watches: [entry]});
    }
  });
  if (!rows.length) rows.push(...changed.map(entry => ({label: entry.name, watches: [entry.name]})));
  return rows;
}

function readTerminal(ext, scene) {
  const reference = ext.reference;
  const agent = ext.agent;
  let rows = [];
  if (reference && typeof reference === 'object' && !Array.isArray(reference) &&
      agent && typeof agent === 'object' && !Array.isArray(agent)) {
    const keys = [...new Set([...Object.keys(reference), ...Object.keys(agent)])];
    rows = keys.map(field => ({field, reference: reference[field], agent: agent[field]}));
  } else {
    let raw = list(ext.fields);
    if (!raw.length) raw = list(ext.items);
    if (!raw.length) raw = list(ext.rows);
    if (!raw.length) raw = list(scene.items);
    rows = raw.map((entry, index) => {
      if (Array.isArray(entry)) {
        return {field: displayValue(entry[0]), reference: entry[1], agent: entry[2]};
      }
      if (entry && typeof entry === 'object') {
        return {
          field: textLabel(entry.field ?? entry.label ?? entry.name ?? entry.key, '字段 ' + (index + 1)),
          reference: entry.reference ?? entry.expected ?? entry.ref ?? entry.gold ?? entry.before,
          agent: entry.agent ?? entry.actual ?? entry.output ?? entry.after
        };
      }
      return null;
    }).filter(Boolean);
  }
  return rows.map(row => {
    const refText = displayValue(row.reference);
    const agentText = displayValue(row.agent);
    return {field: String(row.field), reference: refText, agent: agentText, same: refText === agentText};
  });
}

function readRamp(ext, scene) {
  let raw = list(ext.fixes);
  if (!raw.length) raw = list(ext.passes);
  if (!raw.length) raw = list(ext.items);
  if (!raw.length) raw = list(scene.items);
  if (!raw.length) raw = list(ext.scores);
  const rows = [];
  raw.forEach((entry, index) => {
    let score = null;
    let label = '修复 ' + (index + 1);
    if (entry && typeof entry === 'object') {
      score = finite(entry.score ?? entry.value ?? entry.v);
      label = textLabel(entry.label ?? entry.title ?? entry.name ?? entry.fix, label);
    } else {
      score = finite(entry);
      if (Array.isArray(ext.labels) && typeof ext.labels[index] === 'string' && ext.labels[index].trim()) label = ext.labels[index].trim();
    }
    if (score !== null) rows.push({label, score});
  });
  return rows;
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

function windowRows(rows, active, size = 4) {
  if (rows.length <= size) return rows.map((row, index) => ({row, index}));
  const start = clamp(active - Math.floor(size / 2), 0, rows.length - size);
  return rows.slice(start, start + size).map((row, offset) => ({row, index: start + offset}));
}

const css = `<style>
.va-ext-diag,.va-ext-diag *{box-sizing:border-box}
.va-ext-diag{--va-ext-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-ext-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:4px;width:100%;height:120px;max-height:100%;min-height:0;padding:6px 12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 58%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-ink);font-family:var(--va-ext-sans);font-size:11px;line-height:1.25}
.va-ext-diag-head{display:flex;align-items:center;gap:8px;flex:none;min-width:0;height:16px;white-space:nowrap}
.va-ext-diag-title{flex:none;max-width:36%;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font-weight:750;letter-spacing:.03em}
.va-ext-diag-state{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:1px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 70%,var(--va-paper));border-radius:99px;color:var(--va-muted);font-weight:650}
.va-ext-diag-readout{margin-left:auto;flex:none;color:var(--va-ink);font-family:var(--va-ext-mono);font-variant-numeric:tabular-nums;font-weight:650}
.va-ext-diag-rows{display:flex;flex:1 1 auto;flex-direction:column;gap:3px;min-height:0;min-width:0}
.va-ext-diag-row{display:grid;align-items:center;gap:8px;flex:1 1 0;min-height:0;padding:0 6px;overflow:hidden;border-radius:2px;font-size:10.5px;line-height:1.2}
.va-ext-diag-row[data-ext-state="active"]{background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper));box-shadow:inset 2px 0 0 var(--va-accent)}
.va-ext-diag-row[data-ext-state="pending"]{opacity:.4}
.va-ext-diag[data-ext-mode="order"] .va-ext-diag-row{grid-template-columns:18px minmax(0,1.1fr) 54px minmax(0,1fr)}
.va-ext-diag[data-ext-mode="diff"] .va-ext-diag-row{grid-template-columns:14px minmax(0,1fr) minmax(0,1fr) 46px}
.va-ext-diag[data-ext-mode="terminal"] .va-ext-diag-row{grid-template-columns:minmax(0,.8fr) minmax(0,1fr) minmax(0,1fr) 34px}
.va-ext-diag[data-ext-mode="ramp"] .va-ext-diag-row{grid-template-columns:84px minmax(0,1fr) 46px}
.va-ext-diag-num{color:var(--va-muted);font-family:var(--va-ext-mono);font-size:9px;font-variant-numeric:tabular-nums}
.va-ext-diag-name,.va-ext-diag-field,.va-ext-diag-step,.va-ext-diag-detail,.va-ext-diag-watch,.va-ext-diag-ref,.va-ext-diag-agent{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-ext-diag-name{font-weight:650}
.va-ext-diag-step{color:var(--va-accent);font-weight:650}
.va-ext-diag-detail,.va-ext-diag-watch{color:var(--va-muted);font-size:9.5px}
.va-ext-diag-ref,.va-ext-diag-agent{font-family:var(--va-ext-mono);font-size:10px;font-variant-numeric:tabular-nums}
.va-ext-diag-ref{color:var(--va-muted)}
.va-ext-diag-row[data-ext-same="false"] .va-ext-diag-agent{color:var(--va-accent);font-weight:700}
.va-ext-diag-mark{color:var(--va-muted);font-weight:700;text-align:center}
.va-ext-diag-row[data-ext-state="active"] .va-ext-diag-mark{color:var(--va-accent)}
.va-ext-diag-badge{justify-self:end;padding:1px 5px;border:1px solid color-mix(in srgb,var(--va-rule) 65%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:700;white-space:nowrap}
.va-ext-diag-badge[data-ext-kind="on"],.va-ext-diag-badge[data-ext-kind="diff"]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper))}
.va-ext-diag-track{position:relative;min-width:0;height:8px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 26%,var(--va-paper))}
.va-ext-diag-track i{display:block;height:100%;border-radius:2px;background:var(--va-secondary)}
.va-ext-diag-row[data-ext-state="active"] .va-ext-diag-track i{background:var(--va-accent)}
.va-ext-diag-score{justify-self:end;font-family:var(--va-ext-mono);font-size:10.5px;font-weight:700;white-space:nowrap}
.va-ext-diag-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none;min-width:0;height:13px;overflow:hidden;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-diag-foot b{color:var(--va-ink);font-weight:700}
</style>`;

function open(scene, ext, mode, p, extra = '') {
  return '<div class="va-ext va-ext-diag" data-ext-module="diagnostic-table" data-ext-type="' + esc(String(ext.type)) +
    '" data-ext-mode="' + mode + '" data-ext-phase="' + (p >= 1 ? 'settled' : 'scanning') +
    '" data-ext-progress="' + p.toFixed(4) + '"' + extra +
    ' style="--va-ext-p:' + (p * 100).toFixed(2) + '%">' + css;
}

function frame(ext, title, state, readout, rowsHtml, footerLeft, footerRight) {
  return '<div class="va-ext-diag-head"><b class="va-ext-diag-title">' + esc(textLabel(ext.title, title)) + '</b>' +
    '<span class="va-ext-diag-state">' + esc(state) + '</span>' +
    '<span class="va-ext-diag-readout">' + esc(readout) + '</span></div>' +
    '<div class="va-ext-diag-rows">' + rowsHtml + '</div>' +
    '<div class="va-ext-diag-foot"><span>' + footerLeft + '</span><span>' + footerRight + '</span></div></div>';
}

function renderOrder(ext, scene, p) {
  const {rows} = readOrder(ext, scene);
  const total = rows.length;
  if (!total) return '';
  const sorted = p >= .35;
  const currentRows = sorted ? rows : [...rows].sort((a, b) => a.order - b.order);
  const visible = p >= 1 ? total : Math.min(total, Math.floor(p * total) + 1);
  const active = visible - 1;
  const shown = windowRows(currentRows, active);
  const html = shown.map(({row, index}) => {
    const revealed = index < visible;
    return '<div class="va-ext-diag-row" data-ext-index="' + index + '" data-ext-state="' +
      (index === active ? 'active' : revealed ? 'done' : 'pending') + '" data-ext-step="' + row.step +
      '" data-ext-failed="' + (row.failed ? 'true' : 'false') + '">' +
      '<span class="va-ext-diag-num">' + String(row.order + 1).padStart(2, '0') + '</span>' +
      '<span class="va-ext-diag-name">' + esc(row.label) + '</span>' +
      '<span class="va-ext-diag-step">step ' + esc(String(row.step)) + '</span>' +
      '<span class="va-ext-diag-detail">' + esc(revealed && row.detail ? row.detail : '—') + '</span></div>';
  }).join('');
  return open(scene, ext, 'order', p,
    ' data-ext-total="' + total + '" data-ext-sorted="' + (sorted ? 'true' : 'false') + '"' +
    ' data-ext-visible="' + visible + '" data-ext-active="' + active + '"') +
    frame(ext, '失败项重排', sorted ? '已按出错步骤重排' : '保持原始顺序', total + ' 项失败', html,
      '失败项按出错步骤升序 · 共 ' + total + ' 项',
      '<b>' + (sorted ? '已重排' : '待重排') + '</b>');
}

function renderDiff(ext, scene, p) {
  const changed = readChanged(ext);
  const checks = readChecks(ext, changed, scene);
  if (!checks.length) return '';
  const shownCount = changed.length ? (p >= 1 ? changed.length : Math.min(changed.length, Math.ceil(p * changed.length))) : 0;
  const revealedNames = new Set(changed.slice(0, shownCount).map(entry => entry.name));
  const decorated = checks.map((check, index) => ({
    ...check,
    order: index,
    active: check.watches.some(name => revealedNames.has(name))
  }));
  const activeChecks = decorated.filter(check => check.active);
  const arranged = [...activeChecks, ...decorated.filter(check => !check.active)];
  const activeCount = activeChecks.length;
  const shown = arranged.slice(0, 4);
  const html = shown.map((check, index) =>
    '<div class="va-ext-diag-row" data-ext-index="' + check.order + '" data-ext-state="' +
      (check.active ? 'active' : 'idle') + '" data-ext-active="' + (check.active ? 'true' : 'false') +
      '" data-ext-watches="' + esc(check.watches.join('|')) + '">' +
      '<span class="va-ext-diag-mark">' + (check.active ? '✓' : '·') + '</span>' +
      '<span class="va-ext-diag-name">' + esc(check.label) + '</span>' +
      '<span class="va-ext-diag-watch">' + esc(check.watches.length ? check.watches.join(' / ') : '—') + '</span>' +
      '<span class="va-ext-diag-badge" data-ext-kind="' + (check.active ? 'on' : 'off') + '">' +
      (check.active ? '已激活' : '待命') + '</span></div>'
  ).join('');
  const chips = changed.slice(0, 3).map((entry, index) =>
    '<span class="va-ext-diag-chip" data-ext-revealed="' + (index < shownCount ? 'true' : 'false') + '">' + esc(entry.name) + '</span>'
  ).join('') + (changed.length > 3 ? ' +' + (changed.length - 3) : '');
  const chipStyle = '<style>.va-ext-diag-chip{margin-right:4px;padding:0 4px;border:1px solid color-mix(in srgb,var(--va-rule) 65%,var(--va-paper));border-radius:2px;color:var(--va-muted);font:650 9px/1.4 var(--va-ext-mono)}.va-ext-diag-chip[data-ext-revealed="true"]{border-color:var(--va-accent);color:var(--va-accent)}</style>';
  return open(scene, ext, 'diff', p,
    ' data-ext-changed-count="' + shownCount + '" data-ext-changed-total="' + changed.length + '"' +
    ' data-ext-active-checks="' + activeCount + '" data-ext-checks="' + checks.length + '"' +
    ' data-ext-active="0"') + chipStyle +
    frame(ext, 'diff 激活检查', shownCount + '/' + changed.length + ' 字段变更',
      '激活 ' + activeCount + ' 项检查', html,
      'diff 字段：' + (chips || '—'),
      '<b>' + activeCount + '</b> / ' + checks.length + ' 检查');
}

function renderTerminal(ext, scene, p, fmt) {
  const rows = readTerminal(ext, scene);
  const total = rows.length;
  if (!total) return '';
  const visible = p >= 1 ? total : Math.min(total, Math.floor(p * total) + 1);
  const active = visible - 1;
  const mismatches = rows.filter(row => !row.same).length;
  const shown = windowRows(rows, active);
  const html = shown.map(({row, index}) => {
    const revealed = index < visible;
    const same = revealed ? row.same : null;
    return '<div class="va-ext-diag-row" data-ext-index="' + index + '" data-ext-state="' +
      (index === active ? 'active' : revealed ? 'done' : 'pending') + '" data-ext-field="' + esc(row.field) +
      '" data-ext-same="' + (same === null ? 'pending' : same ? 'true' : 'false') + '">' +
      '<span class="va-ext-diag-field">' + esc(row.field) + '</span>' +
      '<span class="va-ext-diag-ref">' + esc(revealed ? row.reference : '…') + '</span>' +
      '<span class="va-ext-diag-agent">' + esc(revealed ? row.agent : '…') + '</span>' +
      '<span class="va-ext-diag-badge" data-ext-kind="' + (same === null ? 'pending' : same ? 'same' : 'diff') + '">' +
      (same === null ? '…' : same ? '=' : '≠') + '</span></div>';
  }).join('');
  return open(scene, ext, 'terminal', p,
    ' data-ext-total="' + total + '" data-ext-visible="' + visible + '" data-ext-active="' + active +
    '" data-ext-mismatch="' + mismatches + '"') +
    frame(ext, '终态逐字段 diff', '参考终态 vs Agent 终态', '≠ ' + mismatches, html,
      '逐字段比对 · 左参考 / 右 Agent',
      '<b>' + mismatches + '</b> 处不一致');
}

function renderRamp(ext, scene, p, fmt) {
  const rows = readRamp(ext, scene);
  const total = rows.length;
  if (!total) return '';
  const baseline = finite(ext.baseline ?? ext.start);
  const maxScore = Math.max(...rows.map(row => row.score), finite(ext.max) ?? -Infinity, 1);
  const floor = Math.min(...rows.map(row => row.score), baseline ?? Infinity, 0);
  const range = Math.max(maxScore - floor, 1e-6);
  const widthOf = value => clamp(((value - floor) / range) * 100, 0, 100);
  const visible = p >= 1 ? total : Math.min(total, Math.floor(p * total) + 1);
  const active = visible - 1;
  const current = rows[active];
  const previous = active > 0 ? rows[active - 1].score : (baseline ?? rows[0].score);
  const delta = Number((current.score - previous).toFixed(6));
  const sign = delta > 0.000001 ? 'up' : delta < -0.000001 ? 'down' : 'same';
  const shown = windowRows(rows, active);
  const html = shown.map(({row, index}) => {
    const revealed = index < visible;
    const local = clamp01(p * total - index);
    const width = revealed ? widthOf(row.score) * local : 0;
    return '<div class="va-ext-diag-row" data-ext-index="' + index + '" data-ext-state="' +
      (index === active ? 'active' : revealed ? 'done' : 'pending') + '" data-ext-score="' + row.score.toFixed(4) + '">' +
      '<span class="va-ext-diag-name">' + esc(row.label) + '</span>' +
      '<div class="va-ext-diag-track"><i style="width:' + pct(width) + '"></i></div>' +
      '<span class="va-ext-diag-score">' + (revealed ? esc(fmt(row.score)) : '…') + '</span></div>';
  }).join('');
  const signText = sign === 'up' ? '+' : sign === 'down' ? '−' : '±';
  return open(scene, ext, 'ramp', p,
    ' data-ext-total="' + total + '" data-ext-visible="' + visible + '" data-ext-active="' + active +
    '" data-ext-score="' + current.score.toFixed(4) + '" data-ext-delta="' + delta.toFixed(4) +
    '" data-ext-baseline="' + (baseline === null ? '' : baseline.toFixed(4)) + '"') +
    frame(ext, '分数随修复爬坡', '第 ' + (active + 1) + ' / ' + total + ' 步 · ' + current.label,
      fmt(current.score) + ' ' + signText + fmt(Math.abs(delta)), html,
      '修复后分数 · 条长按分数区间缩放',
      baseline === null ? '当前 <b>' + esc(fmt(current.score)) + '</b>' : '基线 <b>' + esc(fmt(baseline)) + '</b>');
}

export function render(scene, context) {
  const ext = scene && typeof scene === 'object' ? scene.extension : null;
  if (!ext || typeof ext !== 'object' || !TYPES.has(String(ext.type || ''))) return '';
  const seconds = finite(context && context.time) ?? 0;
  const duration = Math.max(0.001, numberOr(scene.duration, 12));
  const p = clamp01(seconds / (duration * .85));
  const mode = resolveMode(ext, scene);
  const fmt = formatter(ext);
  if (mode === 'order') return renderOrder(ext, scene, p);
  if (mode === 'terminal') return renderTerminal(ext, scene, p, fmt);
  if (mode === 'ramp') return renderRamp(ext, scene, p, fmt);
  return renderDiff(ext, scene, p);
}
