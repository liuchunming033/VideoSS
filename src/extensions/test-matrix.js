import {esc} from '../core/html.js';

// test-matrix — optional evidence strip rendered below the original component.
// Supported scene.extension.type: "test-matrix", "test-matrix-dots",
//   "test-matrix-before-after", "test-matrix-filter", "test-matrix-groups",
//   "test-matrix-verifier"; scene.extension.mode may name the same modes
//   ("dots"|"beforeAfter"|"filter"|"groups"|"verifier").
// Supported fields (all optional, defaults in brackets):
//   tests|items: (boolean|number|"pass"|"fail"|{id?,label?,status?|pass?|value?})[]
//   total [tests.length, or 96 for the bare dots mode], columns [12 for large
//   sets], threshold [60 for 0-100 scores, .5 for 0-1 scores].
//   before/after: status or id arrays; ids/labels for paired rows.
//   kept|keptIds|afterIds|keptIndexes, beforeCount, afterCount, afterCount
//   (filter mode), groupSize|perGroup [10], groups|rows (number rate or
//   {label?, rate?|pass?|total?}) for success-rate groups.
//   expected/actual arrays, or items {label?, expected|truth, actual|predicted}
//   for verifier false-positive / false-negative annotation.
// The scan cursor, revealed cells and active index depend only on context.time.
const TYPES = new Set([
  'test-matrix', 'test-matrix-dots', 'test-matrix-before-after',
  'test-matrix-filter', 'test-matrix-groups', 'test-matrix-verifier'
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

function boolOf(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value > 0;
  if (typeof value === 'string') {
    const text = value.trim().toLowerCase();
    if (['pass', 'passed', 'ok', 'true', '1', 'yes', 'kept', '通过', '成功'].includes(text)) return true;
    if (['fail', 'failed', 'error', 'false', '0', 'no', 'removed', '失败', '未通过'].includes(text)) return false;
  }
  return null;
}

function inferThreshold(raw, ext) {
  const explicit = finite(ext.threshold);
  if (explicit !== null) return explicit;
  const numbers = [];
  for (const entry of raw) {
    if (typeof entry === 'number') numbers.push(entry);
    else if (entry && typeof entry === 'object') {
      const value = finite(entry.value ?? entry.score);
      if (value !== null) numbers.push(value);
    }
  }
  const max = numbers.length ? Math.max(...numbers) : 0;
  return max > 0 && max <= 1 ? .5 : 60;
}

function statusOf(entry, threshold) {
  if (typeof entry === 'boolean') return entry;
  if (typeof entry === 'string') return boolOf(entry);
  if (typeof entry === 'number') return entry >= threshold;
  if (entry && typeof entry === 'object') {
    for (const key of ['pass', 'passed', 'ok', 'kept', 'status', 'state', 'result']) {
      if (key in entry) {
        const parsed = numberBool(entry[key], threshold);
        if (parsed !== null) return parsed;
      }
    }
    const value = finite(entry.value ?? entry.score ?? entry.pct);
    if (value !== null) return value >= threshold;
  }
  return null;
}
function numberBool(value, threshold) {
  if (typeof value === 'number') return value >= threshold;
  return boolOf(value);
}

function readDots(ext, scene) {
  let raw = list(ext.tests);
  if (!raw.length) raw = list(ext.items);
  if (!raw.length) raw = list(ext.cells);
  if (!raw.length) raw = list(ext.scores);
  if (!raw.length) raw = list(scene.items);
  const threshold = inferThreshold(raw, ext);
  const cells = raw.map((entry, index) => {
    const label = entry && typeof entry === 'object'
      ? textLabel(entry.label ?? entry.title ?? entry.name ?? entry.id, '')
      : '';
    return {label, status: statusOf(entry, threshold)};
  });
  const total = clamp(Math.round(numberOr(ext.total, cells.length || 96)), 1, 400);
  while (cells.length < total) cells.push({label: '', status: null});
  return cells.slice(0, total);
}

function readPairs(ext, scene) {
  let items = list(ext.items);
  if (!items.length) items = list(ext.tests);
  if (!items.length) items = list(scene.items);
  const beforeArr = list(ext.before);
  const afterArr = list(ext.after);
  const ids = list(ext.ids);
  const labels = list(ext.labels);
  const rawForThreshold = beforeArr.length || afterArr.length ? [...beforeArr, ...afterArr] : items;
  const threshold = inferThreshold(rawForThreshold, ext);
  const count = Math.max(items.length, beforeArr.length, afterArr.length);
  const cells = [];
  for (let index = 0; index < count; index++) {
    const entry = items[index];
    let before = null, after = null, id = null, label = null;
    if (beforeArr.length || afterArr.length) {
      before = statusOf(beforeArr[index], threshold);
      after = statusOf(afterArr[index], threshold);
    } else if (Array.isArray(entry)) {
      before = statusOf(entry[0], threshold);
      after = statusOf(entry[1], threshold);
    } else if (entry && typeof entry === 'object' && ('before' in entry || 'after' in entry)) {
      before = statusOf(entry.before, threshold);
      after = statusOf(entry.after, threshold);
    } else if (entry && typeof entry === 'object' && ('baseline' in entry || 'status' in entry)) {
      before = statusOf(entry.baseline, threshold);
      after = statusOf(entry.status, threshold);
    } else {
      continue;
    }
    if (before === null && after === null) continue;
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      id = entry.id ?? entry.key ?? entry.label ?? entry.title ?? entry.name ?? null;
      label = entry.label ?? entry.title ?? entry.name ?? null;
    }
    if (typeof ids[index] === 'string' || typeof ids[index] === 'number') id = ids[index];
    if (typeof labels[index] === 'string' && labels[index].trim()) label = labels[index].trim();
    cells.push({
      id: id === null ? 'T' + (index + 1) : String(id),
      label: textLabel(label, 'ID ' + (index + 1)),
      before,
      after
    });
  }
  const total = clamp(Math.round(numberOr(ext.total, cells.length)), 0, 400);
  while (cells.length < total) cells.push({id: '', label: '', before: null, after: null});
  return cells.slice(0, total);
}

function idList(raw) {
  return list(raw).map(entry => {
    if (entry && typeof entry === 'object') return String(entry.id ?? entry.key ?? entry.label ?? entry.name ?? '');
    return String(entry);
  }).filter(value => value !== '');
}

function readFilter(ext, scene) {
  let tests = list(ext.tests);
  if (!tests.length) tests = list(ext.items);
  if (!tests.length) tests = list(ext.ids);
  const afterRaw = list(ext.after);
  const keptKeys = new Set([
    ...idList(ext.kept), ...idList(ext.keptIds), ...idList(ext.afterIds),
    ...(afterRaw.some(value => typeof value === 'boolean') ? [] : idList(afterRaw)),
    ...idList(ext.selectedIds), ...idList(ext.filter && ext.filter.kept)
  ]);
  const hasKeptKeys = keptKeys.size > 0;
  const beforeCountExplicit = finite(ext.beforeCount ?? ext.total);
  const afterCountExplicit = finite(ext.afterCount ?? ext.keptCount);
  const cells = [];
  let synthetic = false;
  if (tests.length) {
    tests.forEach((entry, index) => {
      let id, label, kept = null;
      if (entry && typeof entry === 'object') {
        id = String(entry.id ?? entry.key ?? entry.label ?? entry.title ?? entry.name ?? (index + 1));
        label = textLabel(entry.label ?? entry.title ?? entry.name ?? entry.id, '#' + (index + 1));
        if ('kept' in entry) kept = boolOf(entry.kept);
        else if ('selected' in entry) kept = boolOf(entry.selected);
        else if ('removed' in entry) { const removed = boolOf(entry.removed); kept = removed === null ? null : !removed; }
      } else {
        id = String(entry);
        label = id;
      }
      if (kept === null && hasKeptKeys) kept = keptKeys.has(id);
      if (kept === null) kept = true;
      cells.push({id, label, kept});
    });
  } else if (beforeCountExplicit !== null && afterCountExplicit !== null) {
    const beforeCount = clamp(Math.round(beforeCountExplicit), 0, 400);
    const afterCount = clamp(Math.round(afterCountExplicit), 0, beforeCount);
    const keptIndexes = new Set(list(ext.keptIndexes).map(value => Math.round(numberOr(value, -1))));
    synthetic = keptIndexes.size === 0;
    for (let index = 0; index < beforeCount; index++) {
      cells.push({
        id: String(index + 1),
        label: '#' + (index + 1),
        kept: keptIndexes.size ? keptIndexes.has(index) : index < afterCount
      });
    }
  }
  if (!cells.length) return null;
  const beforeTotal = Math.max(cells.length, Math.round(beforeCountExplicit ?? cells.length));
  while (cells.length < beforeTotal && cells.length < 400) {
    cells.push({id: '', label: '', kept: null});
  }
  const keptCount = cells.filter(cell => cell.kept === true).length;
  const afterTotal = Math.min(beforeTotal, Math.round(afterCountExplicit ?? keptCount));
  return {cells, beforeTotal, afterTotal, keptCount, synthetic};
}

function readGroups(ext, scene) {
  let raw = list(ext.groups);
  if (!raw.length) raw = list(ext.rows);
  if (!raw.length) raw = list(ext.scores);
  if (!raw.length) raw = list(ext.items);
  if (!raw.length) raw = list(scene.items);
  if (!raw.length) return null;
  const perGroup = clamp(Math.round(numberOr(ext.groupSize ?? ext.perGroup, 10)), 1, 20);
  const groups = raw.slice(0, 12).map((entry, index) => {
    let label = '组 ' + (index + 1);
    let rate = typeof entry === 'number' ? entry : null;
    let passed = null;
    if (entry && typeof entry === 'object') {
      label = textLabel(entry.label ?? entry.title ?? entry.name, label);
      rate = finite(entry.rate ?? entry.successRate ?? entry.success ?? entry.value ?? entry.percent);
      passed = finite(entry.pass ?? entry.passed ?? entry.ok ?? entry.count);
    }
    if (finite(rate) !== null) rate = clamp(rate, 0, 100);
    if (passed !== null) {
      passed = clamp(Math.round(passed), 0, perGroup);
      if (rate === null) rate = passed / perGroup * 100;
    } else {
      rate = rate === null ? 0 : rate;
      passed = clamp(Math.round(rate / 100 * perGroup), 0, perGroup);
    }
    return {label, rate, passed};
  });
  const cells = [];
  groups.forEach((group, groupIndex) => {
    for (let index = 0; index < perGroup; index++) {
      cells.push({
        groupIndex,
        groupLabel: group.label,
        rate: group.rate,
        pass: index < group.passed
      });
    }
  });
  return {cells, groups, perGroup};
}

function readVerifier(ext, scene) {
  let items = list(ext.items);
  if (!items.length) items = list(ext.tests);
  if (!items.length) items = list(scene.items);
  const expectedArr = list(ext.expected);
  const actualArr = list(ext.actual);
  const count = Math.max(items.length, expectedArr.length, actualArr.length);
  const cells = [];
  for (let index = 0; index < count; index++) {
    const entry = items[index];
    let expected = null, actual = null, label = null, id = null;
    if (expectedArr.length || actualArr.length) {
      expected = statusOf(expectedArr[index], .5);
      actual = statusOf(actualArr[index], .5);
    } else if (Array.isArray(entry)) {
      expected = statusOf(entry[0], .5);
      actual = statusOf(entry[1], .5);
    } else if (entry && typeof entry === 'object') {
      expected = statusOf(entry.expected ?? entry.truth ?? entry.gold ?? entry.labelTruth, .5);
      actual = statusOf(entry.actual ?? entry.predicted ?? entry.prediction ?? entry.output ?? entry.modelOutput, .5);
    }
    if (expected === null && actual === null) continue;
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      id = entry.id ?? entry.key ?? null;
      label = entry.label ?? entry.title ?? entry.name ?? entry.id ?? null;
    }
    let kind = 'pending';
    if (expected === true && actual === true) kind = 'tp';
    else if (expected === false && actual === false) kind = 'tn';
    else if (expected === false && actual === true) kind = 'fp';
    else if (expected === true && actual === false) kind = 'fn';
    cells.push({
      id: id === null ? 'T' + (index + 1) : String(id),
      label: textLabel(label, 'ID ' + (index + 1)),
      kind
    });
  }
  if (!cells.length) return null;
  return cells;
}

function resolveMode(ext, scene) {
  const type = String(ext.type || '').toLowerCase();
  const mode = String(ext.mode || '').toLowerCase();
  const names = {
    dots: 'dots', dotmatrix: 'dots', matrix: 'dots',
    'before-after': 'beforeAfter', beforeafter: 'beforeAfter', pairs: 'beforeAfter',
    filter: 'filter', screening: 'filter', groups: 'groups', group: 'groups',
    verifier: 'verifier', verification: 'verifier'
  };
  if (names[mode]) return names[mode];
  const suffix = type.replace(/^test-matrix-?/, '');
  if (names[suffix]) return names[suffix];
  if (ext.groups) return 'groups';
  if (ext.kept || ext.keptIds || ext.keptIndexes || ext.afterIds || ext.afterCount != null) return 'filter';
  const items = list(ext.items).length ? list(ext.items) : list(scene.items);
  if (list(ext.expected).length || list(ext.actual).length || items.some(entry => entry && typeof entry === 'object' && ('expected' in entry || 'actual' in entry || 'truth' in entry || 'predicted' in entry))) return 'verifier';
  if (items.some(entry => entry && typeof entry === 'object' && ('before' in entry || 'after' in entry))) return 'beforeAfter';
  return 'dots';
}

function columnsFor(mode, total, ext, groups) {
  if (mode === 'groups' && groups) return groups.perGroup;
  const explicit = Math.round(numberOr(ext.columns ?? ext.cols, 0));
  if (explicit > 0) return clamp(explicit, 1, 24);
  if (mode === 'beforeAfter' && total >= 80) return 16;
  if (total >= 48) return 12;
  return clamp(Math.ceil(Math.sqrt(total)), 1, 12);
}

const css = `<style>
.va-ext-matrix,.va-ext-matrix *{box-sizing:border-box}
.va-ext-matrix{--va-ext-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-ext-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:4px;width:100%;height:120px;max-height:100%;min-height:0;padding:6px 12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 58%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-ink);font-family:var(--va-ext-sans);font-size:11px;line-height:1.25}
.va-ext-matrix-head{display:flex;align-items:center;gap:8px;flex:none;min-width:0;height:16px;white-space:nowrap}
.va-ext-matrix-title{flex:none;max-width:36%;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font-weight:750;letter-spacing:.03em}
.va-ext-matrix-state{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:1px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 70%,var(--va-paper));border-radius:99px;color:var(--va-muted);font-weight:650}
.va-ext-matrix-readout{margin-left:auto;flex:none;color:var(--va-ink);font-family:var(--va-ext-mono);font-variant-numeric:tabular-nums;font-weight:650}
.va-ext-matrix-grid{display:grid;grid-template-columns:repeat(var(--va-ext-cols,12),minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:2px;flex:1 1 auto;align-content:stretch;min-height:0;min-width:0}
.va-ext-matrix-cell{display:block;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 24%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-rule) 50%,transparent)}
.va-ext-matrix-cell[data-ext-status="pass"]{background:var(--va-secondary);box-shadow:none}
.va-ext-matrix-cell[data-ext-status="fail"]{background:var(--va-accent);box-shadow:none}
.va-ext-matrix-cell[data-ext-state="active"]{outline:1px solid var(--va-accent);outline-offset:1px}
.va-ext-matrix[data-ext-mode="beforeAfter"] .va-ext-matrix-cell{display:flex;flex-direction:column;justify-content:center;gap:1px;background:transparent;box-shadow:none;overflow:visible}
.va-ext-matrix-lane{display:block;flex:none;width:100%;max-width:16px;height:3px;margin:0 auto;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 30%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-rule) 55%,transparent)}
.va-ext-matrix-lane[data-ext-status="pass"]{background:var(--va-secondary);box-shadow:none}
.va-ext-matrix-lane[data-ext-status="fail"]{background:var(--va-accent);box-shadow:none}
.va-ext-matrix[data-ext-mode="beforeAfter"] .va-ext-matrix-cell[data-ext-changed="true"]{box-shadow:0 0 0 1px var(--va-accent)}
.va-ext-matrix[data-ext-mode="filter"] .va-ext-matrix-cell[data-ext-kept="true"]{background:var(--va-secondary);box-shadow:none}
.va-ext-matrix[data-ext-mode="filter"] .va-ext-matrix-cell[data-ext-kept="false"]{background:transparent;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-accent) 55%,transparent)}
.va-ext-matrix[data-ext-mode="filter"] .va-ext-matrix-cell[data-ext-kept="pending"]{background:transparent;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-rule) 55%,transparent)}
.va-ext-matrix[data-ext-mode="verifier"] .va-ext-matrix-cell[data-ext-kind="tp"],.va-ext-matrix[data-ext-mode="verifier"] .va-ext-matrix-cell[data-ext-kind="tn"]{background:color-mix(in srgb,var(--va-secondary) 58%,var(--va-paper));box-shadow:none}
.va-ext-matrix[data-ext-mode="verifier"] .va-ext-matrix-cell[data-ext-kind="fp"]{background:var(--va-accent);box-shadow:none}
.va-ext-matrix[data-ext-mode="verifier"] .va-ext-matrix-cell[data-ext-kind="fn"]{background:transparent;box-shadow:inset 0 0 0 2px var(--va-accent)}
.va-ext-matrix[data-ext-mode="verifier"] .va-ext-matrix-cell[data-ext-kind="pending"]{background:color-mix(in srgb,var(--va-rule) 24%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-rule) 50%,transparent)}
.va-ext-matrix-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none;min-width:0;height:13px;overflow:hidden;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-matrix-foot b{color:var(--va-ink);font-weight:700}
</style>`;

function frame(ext, mode, title, state, readout, columns, cells, footerLeft, footerRight) {
  return '<div class="va-ext-matrix-head"><b class="va-ext-matrix-title">' + esc(textLabel(ext.title, title)) + '</b>' +
    '<span class="va-ext-matrix-state">' + esc(state) + '</span>' +
    '<span class="va-ext-matrix-readout">' + esc(readout) + '</span></div>' +
    '<div class="va-ext-matrix-grid" data-ext-mode="' + mode + '" style="--va-ext-cols:' + columns + '">' + cells + '</div>' +
    '<div class="va-ext-matrix-foot"><span>' + footerLeft + '</span><span>' + footerRight + '</span></div></div>';
}

function open(scene, ext, mode, p, active, extra = '') {
  return '<div class="va-ext va-ext-matrix" data-ext-module="test-matrix" data-ext-type="' + esc(String(ext.type)) +
    '" data-ext-mode="' + mode + '" data-ext-phase="' + (p >= 1 ? 'settled' : 'scanning') +
    '" data-ext-progress="' + p.toFixed(4) + '" data-ext-active="' + active + '"' + extra +
    ' style="--va-ext-p:' + (p * 100).toFixed(2) + '%">' + css;
}

function renderDots(ext, scene, p) {
  const cells = readDots(ext, scene);
  const total = cells.length;
  const visible = p >= 1 ? total : Math.min(total, Math.floor(p * total) + 1);
  const active = visible - 1;
  const columns = columnsFor('dots', total, ext);
  const pass = cells.filter(cell => cell.status === true).length;
  const fail = cells.filter(cell => cell.status === false).length;
  const pending = total - pass - fail;
  const html = cells.map((cell, index) => {
    const revealed = index < visible;
    const status = revealed ? (cell.status === true ? 'pass' : cell.status === false ? 'fail' : 'pending') : 'pending';
    return '<i class="va-ext-matrix-cell" data-ext-index="' + index + '" data-ext-status="' + status +
      '" data-ext-state="' + (index === active ? 'active' : revealed ? 'done' : 'pending') +
      '" data-ext-label="' + esc(cell.label) + '"></i>';
  }).join('');
  const current = cells[active];
  return open(scene, ext, 'dots', p, active,
    ' data-ext-enhance="dots" data-ext-visible="' + visible + '" data-ext-total="' + total +
    '" data-ext-pass="' + pass + '" data-ext-fail="' + fail + '" data-ext-columns="' + columns + '"') +
    frame(ext, 'dots', '题集点阵', total + ' 题 · 扫描 ' + visible + '/' + total,
      '✓ ' + pass + ' · ✗ ' + fail, columns, html,
      '✓ 通过 ' + pass + ' · ✗ 失败 ' + fail + ' · 待检 ' + pending,
      current && current.label ? esc(current.label) : '#' + (active + 1));
}

function renderPairs(ext, scene, p) {
  const cells = readPairs(ext, scene);
  const total = cells.length;
  if (!total) return '';
  const columns = columnsFor('beforeAfter', total, ext);
  const visible = p >= 1 ? total : Math.min(total, Math.floor(p * total) + 1);
  const active = visible - 1;
  const beforePass = cells.filter(cell => cell.before === true).length;
  const afterPass = cells.filter(cell => cell.after === true).length;
  const changed = cells.filter(cell => cell.before !== null && cell.after !== null && cell.before !== cell.after).length;
  const html = cells.map((cell, index) => {
    const local = clamp01(p * total - index);
    const beforeShown = index < active || (index === active && local > 0);
    const afterShown = index < active || (index === active && local >= .5);
    const laneStatus = (value, shown) => shown ? (value === true ? 'pass' : value === false ? 'fail' : 'pending') : 'pending';
    return '<span class="va-ext-matrix-cell" data-ext-index="' + index + '" data-ext-id="' + esc(cell.id) +
      '" data-ext-label="' + esc(cell.label) + '" data-ext-before="' + laneStatus(cell.before, beforeShown) +
      '" data-ext-after="' + laneStatus(cell.after, afterShown) +
      '" data-ext-changed="' + (cell.before !== null && cell.after !== null && cell.before !== cell.after ? 'true' : 'false') +
      '" data-ext-state="' + (index === active ? 'active' : index < visible - 1 ? 'done' : 'pending') + '">' +
      '<i class="va-ext-matrix-lane" data-lane="before" data-ext-status="' + laneStatus(cell.before, beforeShown) + '"></i>' +
      '<i class="va-ext-matrix-lane" data-lane="after" data-ext-status="' + laneStatus(cell.after, afterShown) + '"></i></span>';
  }).join('');
  const current = cells[active];
  return open(scene, ext, 'beforeAfter', p, active,
    ' data-ext-enhance="beforeAfter" data-ext-visible="' + visible + '" data-ext-total="' + total +
    '" data-ext-before-pass="' + beforePass + '" data-ext-after-pass="' + afterPass +
    '" data-ext-changed-count="' + changed + '" data-ext-columns="' + columns + '"') +
    frame(ext, 'beforeAfter', '同 ID 改动前/后', visible + '/' + total + ' · 上旧下新',
      '改动 ' + changed, columns, html,
      '上 · 改动前 ✓' + beforePass + ' &nbsp; 下 · 改动后 ✓' + afterPass,
      current ? esc(current.label) : '');
}

function renderFilter(ext, scene, p) {
  const data = readFilter(ext, scene);
  if (!data) return '';
  const {cells} = data;
  const total = cells.length;
  const columns = columnsFor('filter', total, ext);
  const visible = p >= 1 ? total : Math.min(total, Math.floor(p * total) + 1);
  const active = visible - 1;
  const html = cells.map((cell, index) => {
    const kept = cell.kept === true ? 'true' : cell.kept === false ? 'false' : 'pending';
    return '<i class="va-ext-matrix-cell" data-ext-index="' + index + '" data-ext-id="' + esc(cell.id) +
      '" data-ext-label="' + esc(cell.label) + '" data-ext-kept="' + kept +
      '" data-ext-state="' + (index === active ? 'active' : index < visible - 1 ? 'done' : 'pending') + '"></i>';
  }).join('');
  return open(scene, ext, 'filter', p, active,
    ' data-ext-enhance="filter" data-ext-visible="' + visible + '" data-ext-total="' + total +
    '" data-ext-before-count="' + data.beforeTotal + '" data-ext-after-count="' + data.afterTotal +
    '" data-ext-kept="' + data.keptCount + '" data-ext-columns="' + columns + '"' +
    (data.synthetic ? ' data-ext-synthetic="true"' : '')) +
    frame(ext, 'filter', '原位筛选', data.beforeTotal + ' → ' + data.afterTotal + ' · 原位',
      '保留 ' + data.keptCount, columns, html,
      '原位保留 · 移出项留空' + (data.synthetic ? ' · 数量示意' : ''),
      '已扫 ' + visible + '/' + total);
}

function renderGroups(ext, scene, p) {
  const data = readGroups(ext, scene);
  if (!data) return '';
  const {cells, groups, perGroup} = data;
  const total = cells.length;
  const visible = p >= 1 ? total : Math.min(total, Math.floor(p * total) + 1);
  const active = visible - 1;
  const passed = cells.filter(cell => cell.pass).length;
  const rate = total ? passed / total * 100 : 0;
  const html = cells.map((cell, index) => {
    const revealed = index < visible;
    return '<i class="va-ext-matrix-cell" data-ext-index="' + index + '" data-ext-group="' + cell.groupIndex +
      '" data-ext-label="' + esc(cell.groupLabel) + '" data-ext-rate="' + cell.rate.toFixed(2) +
      '" data-ext-status="' + (revealed ? (cell.pass ? 'pass' : 'fail') : 'pending') +
      '" data-ext-state="' + (index === active ? 'active' : revealed ? 'done' : 'pending') + '"></i>';
  }).join('');
  const current = cells[active];
  const currentGroup = groups[current.groupIndex];
  return open(scene, ext, 'groups', p, active,
    ' data-ext-enhance="groups" data-ext-visible="' + visible + '" data-ext-total="' + total +
    '" data-ext-pass="' + passed + '" data-ext-fail="' + (total - passed) +
    '" data-ext-rate="' + rate.toFixed(2) + '" data-ext-per-group="' + perGroup +
    '" data-ext-groups="' + groups.length + '" data-ext-columns="' + perGroup + '"') +
    frame(ext, 'groups', '分组成功率', currentGroup.label + ' · ' + currentGroup.passed + '/' + perGroup + ' 通过',
      rate.toFixed(1) + '%', perGroup, html,
      '每组 ' + perGroup + ' 题 · ' + groups.length + ' 组 · 总通过 ' + passed + '/' + total,
      '✓ ' + passed + ' · ✗ ' + (total - passed));
}

function renderVerifier(ext, scene, p) {
  const cells = readVerifier(ext, scene);
  if (!cells) return '';
  const total = cells.length;
  const columns = columnsFor('verifier', total, ext);
  const visible = p >= 1 ? total : Math.min(total, Math.floor(p * total) + 1);
  const active = visible - 1;
  const counts = {tp: 0, tn: 0, fp: 0, fn: 0, pending: 0};
  cells.forEach(cell => { counts[cell.kind] = (counts[cell.kind] || 0) + 1; });
  const html = cells.map((cell, index) => {
    const revealed = index < visible;
    const kind = revealed ? cell.kind : 'pending';
    const status = kind === 'tp' || kind === 'tn' ? 'pass' : kind === 'fp' || kind === 'fn' ? 'fail' : 'pending';
    return '<i class="va-ext-matrix-cell" data-ext-index="' + index + '" data-ext-id="' + esc(cell.id) +
      '" data-ext-label="' + esc(cell.label) + '" data-ext-kind="' + kind + '" data-ext-status="' + status +
      '" data-ext-state="' + (index === active ? 'active' : revealed ? 'done' : 'pending') + '"></i>';
  }).join('');
  const current = cells[active];
  return open(scene, ext, 'verifier', p, active,
    ' data-ext-enhance="verifier" data-ext-visible="' + visible + '" data-ext-total="' + total +
    '" data-ext-tp="' + counts.tp + '" data-ext-tn="' + counts.tn + '" data-ext-fp="' + counts.fp +
    '" data-ext-fn="' + counts.fn + '" data-ext-columns="' + columns + '"') +
    frame(ext, 'verifier', 'verifier 复核', '假阳 ' + counts.fp + ' · 假阴 ' + counts.fn,
      '✓ ' + (counts.tp + counts.tn) + ' · ✗ ' + (counts.fp + counts.fn), columns, html,
      'FP 假阳 ' + counts.fp + ' · FN 假阴 ' + counts.fn + ' · TP/TN ' + (counts.tp + counts.tn),
      current ? esc(current.label) : '');
}

export function render(scene, context) {
  const ext = scene && typeof scene === 'object' ? scene.extension : null;
  if (!ext || typeof ext !== 'object' || !TYPES.has(String(ext.type || ''))) return '';
  const seconds = finite(context && context.time) ?? 0;
  const duration = Math.max(0.001, numberOr(scene.duration, 12));
  const p = clamp01(seconds / (duration * .85));
  const mode = resolveMode(ext, scene);
  if (mode === 'beforeAfter') return renderPairs(ext, scene, p);
  if (mode === 'filter') return renderFilter(ext, scene, p);
  if (mode === 'groups') return renderGroups(ext, scene, p);
  if (mode === 'verifier') return renderVerifier(ext, scene, p);
  return renderDots(ext, scene, p);
}
