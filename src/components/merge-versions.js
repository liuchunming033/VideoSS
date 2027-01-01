import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// merge-versions: 2–5 rows of one file/product show base, version A and
// version B side by side. Complementary changes are merged into the result
// column one row at a time; rows with conflict:true keep BOTH values, highlight
// the clash and are marked "rework" (send back to re-divide the work).
// Item fields: {title, base, a, b, conflict?, text?, icon?}. When base/a/b are
// omitted, the optional text field is used as the base value. Pure time.

const css = `<style>
.va-mg{display:flex;flex-direction:column;gap:7px;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 14px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;text-align:left;overflow:hidden}
.va-mg *{box-sizing:border-box}
.va-mg-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}
.va-mg-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em;white-space:nowrap}
.va-mg-meta{min-width:0;color:var(--va-muted);font:600 10.5px/1.2 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-mg-flow{display:flex;flex:none;align-items:center;gap:7px;min-height:21px;max-height:21px;min-width:0;overflow:hidden}
.va-mg-flowstep{display:inline-flex;align-items:center;gap:5px;flex:none;height:20px;padding:0 8px;border:1px solid color-mix(in srgb,var(--va-rule) 34%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-paper) 70%,transparent);color:var(--va-muted);font:650 9.5px/1 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;white-space:nowrap}
.va-mg-flowstep[data-active="true"]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 7%,var(--va-paper))}
.va-mg-flowstep b{font-weight:750}
.va-mg-flowarrow{flex:none;color:var(--va-accent);font:700 13px/1 system-ui,sans-serif;opacity:.65}
.va-mg-flownote{margin-left:auto;min-width:0;color:var(--va-muted);font-size:10px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-mg-table{display:flex;flex:1 1 auto;flex-direction:column;gap:4px;min-height:0;min-width:0}
.va-mg-thead{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.44fr);gap:6px;flex:none;align-items:center;padding:0 8px;color:var(--va-muted);font-size:9px;font-weight:750;letter-spacing:.05em;line-height:1.2;white-space:nowrap;overflow:hidden}
.va-mg-thead span:last-child{color:var(--va-accent)}
.va-mg-row{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.44fr);gap:6px;align-items:center;flex:1 1 0;min-height:0;min-width:0;padding:4px 8px;border-left:3px solid transparent;border-radius:0 4px 4px 0;background:color-mix(in srgb,var(--va-paper) 72%,var(--va-soft));overflow:hidden}
.va-mg-row[data-file-state="merged"]{border-left-color:var(--va-secondary)}
.va-mg-row[data-file-state="unchanged"]{border-left-color:color-mix(in srgb,var(--va-rule) 36%,var(--va-paper))}
.va-mg-row[data-file-state="conflict"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-mg-copy{display:flex;flex-direction:column;gap:1px;min-width:0;overflow:hidden}
.va-mg-title{display:flex;align-items:center;gap:5px;min-width:0;color:var(--va-ink);font-size:11.5px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden}
.va-mg-title .va-icon{flex:none;display:block}
.va-mg-title span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-mg-note{min-width:0;color:var(--va-muted);font-size:9.5px;font-weight:400;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-mg-row[data-file-state="conflict"] .va-mg-note{color:var(--va-accent)}
.va-mg-val{position:relative;display:flex;align-items:center;min-width:0;height:100%;max-height:32px;padding:2px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 26%,var(--va-paper));border-radius:2px;background:color-mix(in srgb,var(--va-paper) 54%,transparent);color:var(--va-muted);font:500 10px/1.3 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;overflow:hidden}
.va-mg-val code{display:block;min-width:0;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:inherit;background:none;padding:0}
.va-mg-val[data-changed="true"]{border-color:color-mix(in srgb,var(--va-accent) 42%,var(--va-paper));background:color-mix(in srgb,var(--va-accent) 5%,var(--va-paper));color:var(--va-ink)}
.va-mg-val[data-side="b"][data-changed="true"]{border-color:color-mix(in srgb,var(--va-secondary) 46%,var(--va-paper));background:color-mix(in srgb,var(--va-secondary) 5%,var(--va-paper))}
.va-mg-row[data-file-state="conflict"] .va-mg-val[data-side="a"],.va-mg-row[data-file-state="conflict"] .va-mg-val[data-side="b"]{border-color:var(--va-accent);color:var(--va-ink)}
.va-mg-val[data-side="base"]{color:var(--va-muted)}
.va-mg-result{position:relative;display:flex;flex-direction:column;gap:2px;min-width:0;height:100%;max-height:42px;justify-content:center;padding:2px 6px;border:1px dashed color-mix(in srgb,var(--va-rule) 36%,var(--va-paper));border-radius:2px;background:color-mix(in srgb,var(--va-paper) 46%,transparent);overflow:hidden}
.va-mg-result[data-resolved="true"]{border-style:solid;border-color:color-mix(in srgb,var(--va-secondary) 44%,var(--va-paper));background:color-mix(in srgb,var(--va-secondary) 5%,var(--va-paper))}
.va-mg-row[data-file-state="conflict"] .va-mg-result[data-resolved="true"]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 10%,var(--va-paper))}
.va-mg-resultcode{display:block;min-width:0;color:var(--va-ink);font:600 10px/1.3 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-mg-pending{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;color:var(--va-muted);font-size:9.5px;font-weight:600;line-height:1.2;white-space:nowrap}
.va-mg-pending b{font:650 9.5px/1.2 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;color:var(--va-muted)}
.va-mg-resulthead{display:flex;align-items:baseline;justify-content:space-between;gap:6px;min-width:0;overflow:hidden}
.va-mg-badge{flex:none;display:inline-flex;align-items:center;gap:3px;color:var(--va-secondary);font:700 9px/1.25 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;white-space:nowrap}
.va-mg-badge[data-kind="conflict"]{color:var(--va-accent)}
.va-mg-badge[data-kind="keep"]{color:var(--va-muted)}
.va-mg-resultnote{min-width:0;color:var(--va-muted);font-size:9px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-mg-row[data-file-state="conflict"] .va-mg-resultnote{color:var(--va-accent);font-weight:600}
.va-mg-rework{color:var(--va-accent);font:750 10px/1.2 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;letter-spacing:.02em}
.va-mg-progress{position:absolute;left:0;bottom:0;display:block;height:2px;background:var(--va-accent);opacity:.7}
.va-mg-row[data-file-state="merged"] .va-mg-progress{background:var(--va-secondary)}
.va-mg-foot{display:flex;flex:none;align-items:center;justify-content:space-between;gap:10px;min-height:20px;max-height:20px;min-width:0;color:var(--va-muted);font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden}
.va-mg-caption{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-mg-caption b{color:var(--va-ink);font-weight:700}
.va-mg-legend{flex:none;display:inline-flex;align-items:center;gap:4px}
.va-mg-legend i{display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--va-secondary)}
.va-mg-legend i.space{margin-left:5px}
.va-mg-legend i.conflict{background:var(--va-accent)}
.va-mg-legend i.keep{background:color-mix(in srgb,var(--va-rule) 46%,var(--va-paper));border:1px solid color-mix(in srgb,var(--va-rule) 46%,var(--va-paper))}
</style>`;

const floor3 = value => Math.floor(value * 1000) / 1000;
const easeOut = value => 1 - (1 - clamp(value)) ** 3;
const text = value => (value === undefined || value === null ? '' : String(value));
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const splitLines = value => text(value).split(/\r?\n/).map(line => line.trim()).filter(Boolean);

function mergeValues(base, a, b) {
  const baseText = text(base);
  const left = text(a);
  const right = text(b);
  if (left === right) return left;
  if (left === baseText) return right;
  if (right === baseText) return left;
  if (baseText && left.startsWith(baseText) && right.startsWith(baseText)) {
    const extraLeft = left.slice(baseText.length);
    const extraRight = right.slice(baseText.length);
    if (extraLeft || extraRight) return baseText + extraLeft + extraRight;
  }
  if (baseText && left.endsWith(baseText) && right.endsWith(baseText)) {
    const extraLeft = left.slice(0, left.length - baseText.length);
    const extraRight = right.slice(0, right.length - baseText.length);
    if (extraLeft || extraRight) return extraLeft + extraRight + baseText;
  }
  const baseLines = splitLines(baseText);
  const result = splitLines(left);
  for (const line of splitLines(right)) {
    if (baseLines.includes(line) || result.includes(line)) continue;
    result.push(line);
  }
  return result.join(' · ');
}

function classify(base, a, b, conflict) {
  const baseText = text(base);
  const left = text(a);
  const right = text(b);
  const changedA = left !== baseText;
  const changedB = right !== baseText;
  if (conflict) return {state: 'conflict', merged: '', changedA, changedB, badge: 'conflict', note: '未对齐 · 退回重分工'};
  if (!changedA && !changedB) return {state: 'unchanged', merged: baseText, changedA, changedB, badge: 'keep', note: '双方都没有修改'};
  if (!changedA) return {state: 'merged', merged: right, changedA, changedB, badge: 'auto', note: '仅 B 改动 · 自动采用'};
  if (!changedB) return {state: 'merged', merged: left, changedA, changedB, badge: 'auto', note: '仅 A 改动 · 自动采用'};
  if (left === right) return {state: 'merged', merged: left, changedA, changedB, badge: 'auto', note: '双方一致 · 自动合并'};
  return {state: 'merged', merged: mergeValues(baseText, left, right), changedA, changedB, badge: 'auto', note: '互补改动 · 自动并集'};
}

export function render(scene, context) {
  const source = scene && typeof scene === 'object' ? scene : {};
  const rawItems = Array.isArray(source.items) ? source.items.slice(0, 5) : [];
  if (rawItems.length < 2) return '';
  const n = rawItems.length;
  const items = rawItems.map(item => (item && typeof item === 'object' ? item : {}));
  const duration = Number(source.duration);
  const D = Number.isFinite(duration) && duration > 0 ? duration : 10;
  const rawTime = Number(context && context.time);
  const time = clamp(Number.isFinite(rawTime) ? rawTime : 0, 0, D);
  const time3 = floor3(time);

  const rows = items.map((item, index) => {
    const note = hasOwn(item, 'text') ? text(item.text).trim() : '';
    const hasValues = hasOwn(item, 'base') || hasOwn(item, 'a') || hasOwn(item, 'b');
    const base = hasOwn(item, 'base') ? text(item.base) : hasValues ? '' : note;
    const a = hasOwn(item, 'a') ? text(item.a) : base;
    const b = hasOwn(item, 'b') ? text(item.b) : base;
    const conflict = item.conflict === true;
    return {
      item, title: text(item.title).trim() || '变更 ' + (index + 1),
      note: hasValues ? note : '', base, a, b, ...classify(base, a, b, conflict)
    };
  });
  const conflictCount = rows.filter(row => row.state === 'conflict').length;
  const unchangedCount = rows.filter(row => row.state === 'unchanged').length;
  const autoCount = n - conflictCount - unchangedCount;

  const mergeStart = D * .26;
  const mergeEnd = D * .80;
  const step = (mergeEnd - mergeStart) / n;
  const mergeDur = Math.min(1.4, Math.max(.001, step * .78));
  const schedule = (at, dur) => {
    const a = Math.max(0, Math.floor(Math.min(at, D) * 1000) / 1000);
    const d = Math.min(Math.floor(Math.max(dur, .001) * 1000) / 1000, Math.floor((D - a) * 1000) / 1000);
    if (a >= D || d <= 0) return null;
    if (typeof context?.cue !== 'function') return null;
    return context.cue({at: a, duration: d, preset: 'none'});
  };
  schedule(0, Math.min(.35, D * .04));
  const mergeAt = rows.map((row, index) => mergeStart + index * step);
  mergeAt.forEach(at => schedule(at, mergeDur));
  const phase = time < mergeStart ? 'branches' : time < mergeEnd ? 'merging' : 'resolved';
  const rowProgress = mergeAt.map(at => easeOut(clamp((time - at) / mergeDur)));
  const firstUnresolved = rowProgress.findIndex(value => value < 1);
  const activeRow = phase === 'branches' ? 0 : firstUnresolved < 0 ? n - 1 : firstUnresolved;

  const rootFileState = conflictCount > 0 ? 'conflict' : autoCount > 0 ? 'merged' : 'unchanged';
  const phaseLabels = {branches: '并行修改', merging: '逐项合并', resolved: '合并结果'};
  const flowActive = {branches: [true, true, false], merging: [true, true, true], resolved: [false, false, true]}[phase];

  const rowsHtml = rows.map((row, index) => {
    const p = rowProgress[index];
    const resolved = p >= 1;
    const mergingNow = phase === 'merging' && index === activeRow && p > 0 && p < 1;
    const state = row.state;
    const finalBadge = state === 'conflict'
      ? '<span class="va-mg-badge" data-kind="conflict">rework</span>'
      : state === 'unchanged'
        ? '<span class="va-mg-badge" data-kind="keep">保留</span>'
        : '<span class="va-mg-badge" data-kind="auto">自动合并</span>';
    let resultBody;
    if (!resolved) {
      resultBody = '<div class="va-mg-pending"><span>' + (mergingNow ? '正在合并' : '等待合并') + '</span><b>' + String(index + 1).padStart(2, '0') + '</b></div>' +
        '<i class="va-mg-progress" style="width:' + round(p * 100) + '%"></i>';
    } else if (state === 'conflict') {
      resultBody = '<div class="va-mg-resulthead">' + finalBadge + '<span class="va-mg-resultnote" title="' + esc(row.note) + '">' + esc(row.note || '未对齐 · 退回重分工') + '</span></div>' +
        '<span class="va-mg-resultcode"><span class="va-mg-rework">A ≠ B</span> · 保留双方值，退回重分工</span>';
    } else {
      resultBody = '<div class="va-mg-resulthead">' + finalBadge + '<span class="va-mg-resultnote" title="' + esc(row.note) + '">' + esc(row.note) + '</span></div>' +
        '<span class="va-mg-resultcode" title="' + esc(row.merged) + '">' + esc(row.merged || '（空）') + '</span>';
    }
    const resultStyle = 'opacity:' + round(.56 + .44 * p) +
      (resolved ? '' : ';border-color:color-mix(in srgb,var(--va-accent) ' + Math.round(22 + 30 * p) + '%,var(--va-paper))');
    return '<div class="va-mg-row" data-file-index="' + index + '" data-file-state="' + state + '" data-merge-state="' +
      (!resolved ? (mergingNow ? 'merging' : 'pending') : 'resolved') + '" data-merge-type="' + row.state + '">' +
      '<div class="va-mg-copy"><div class="va-mg-title">' + itemIcon(row.item, {size: 12}) + '<span>' + esc(row.title) + '</span></div>' +
      (row.note ? '<div class="va-mg-note" title="' + esc(row.note) + '">' + esc(row.note) + '</div>' : '') + '</div>' +
      '<div class="va-mg-val" data-side="base" data-changed="false"><code title="' + esc(row.base) + '">' + esc(row.base || '—') + '</code></div>' +
      '<div class="va-mg-val" data-side="a" data-changed="' + row.changedA + '"><code title="' + esc(row.a) + '">' + esc(row.a || '—') + '</code></div>' +
      '<div class="va-mg-val" data-side="b" data-changed="' + row.changedB + '"><code title="' + esc(row.b) + '">' + esc(row.b || '—') + '</code></div>' +
      '<div class="va-mg-result" data-resolved="' + resolved + '" data-merge-type="' + state +
      '" style="' + resultStyle + '">' + resultBody + '</div></div>';
  }).join('');

  const activeNote = rows[Math.max(0, Math.min(n - 1, activeRow))];
  let caption;
  if (phase === 'branches') {
    caption = '<b>并行修改</b>：同一份 base 上，版本 A 与版本 B 各自改动。' + (conflictCount ? conflictCount + ' 项默认值未对齐。' : '所有改动可自动合并。');
  } else if (phase === 'merging') {
    caption = '<b>逐项合并</b>：正在处理「' + esc(activeNote.title) + '」——' + (activeNote.state === 'conflict' ? '默认值未对齐，标记 rework。' : '取双方改动的并集。');
  } else if (conflictCount > 0) {
    caption = '<b>合并结果</b>：' + autoCount + ' 项自动合并，' + unchangedCount + ' 项原样保留，' + conflictCount + ' 项冲突退回重分工。';
  } else {
    caption = '<b>合并结果</b>：' + autoCount + ' 项自动合并，' + unchangedCount + ' 项原样保留，无冲突。';
  }

  const flow = '<div class="va-mg-flow">' +
    '<span class="va-mg-flowstep" data-active="' + flowActive[0] + '"><b>BASE</b> 原始版本</span>' +
    '<span class="va-mg-flowarrow" aria-hidden="true">→</span>' +
    '<span class="va-mg-flowstep" data-active="' + flowActive[1] + '"><b>A ∥ B</b> 并行修改</span>' +
    '<span class="va-mg-flowarrow" aria-hidden="true">→</span>' +
    '<span class="va-mg-flowstep" data-active="' + flowActive[2] + '"><b>MERGE</b> 结果</span>' +
    '<span class="va-mg-flownote">' + phaseLabels[phase] + (phase === 'merging' ? ' · ' + Math.min(n, activeRow + 1) + '/' + n : '') + '</span></div>';

  return css + '<div class="va-mg" data-merge-phase="' + phase + '" data-file-state="' + rootFileState +
    '" data-conflict-count="' + conflictCount + '" data-auto-count="' + autoCount + '" data-unchanged-count="' + unchangedCount +
    '" data-item-count="' + n + '" data-time="' + time3 + '" role="group" aria-label="并行修改合并与冲突">' +
    '<div class="va-mg-head"><span class="va-mg-eyebrow">MERGE VERSIONS · 并行合并</span><span class="va-mg-meta">' +
    n + ' 项 · ' + autoCount + ' 自动合并 · ' + conflictCount + ' 冲突</span></div>' +
    flow +
    '<div class="va-mg-table"><div class="va-mg-thead"><span>变更项</span><span>BASE</span><span>版本 A</span><span>版本 B</span><span>合并结果</span></div>' +
    rowsHtml + '</div>' +
    '<div class="va-mg-foot"><span class="va-mg-caption">' + caption + '</span>' +
    '<span class="va-mg-legend"><i></i>自动<i class="space conflict"></i>冲突 rework<i class="space keep"></i>保留</span></div></div>';
}
