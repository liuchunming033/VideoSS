import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';
import {round} from '../animations/presets.js';

export function cueItems(scene, context, duration = .4) {
 const step = Math.min(1.25, (scene.duration - duration - .25) / scene.items.length);
 return scene.items.map((item, index) => context.cue({
  at: item.enterAt ?? .15 + step * (index + 1),
  duration,
  preset: 'fade-in'
 }));
}

export function currentCue(cues) {
 return cues.reduce((active, cue, index) => {
  if (cue.progress === 0) return active;
  return active < 0 || cue.at >= cues[active].at ? index : active;
 }, -1);
}

export function renderPanelReplay(scene, context) {
 const cues = cueItems(scene, context);
 const active = currentCue(cues);
 const panels = scene.items.map((item, index) => {
  const state = index === active ? 'active' : cues[index].progress > 0 ? 'seen' : 'waiting';
  return '<div class="va-motion-panel" data-state="' + state + '">' +
   '<h5>' + itemIcon(item, {size: 18}) + esc(item.title) + '</h5>' +
   '<pre style="' + cues[index].style + '">' + esc(item.text) + '</pre></div>';
 });
 return '<div class="va-motion-grid" style="--va-columns:' + panels.length + '">' + panels.join('') + '</div>';
}

export function renderCodeResults(scene, context) {
 const results = scene.items.map(item => {
  return '<div class="va-motion-result"><b>' + itemIcon(item, {size: 18}) + esc(item.title) + '</b>' +
   context.enter('<code>' + esc(item.value) + '</code>', '', {at: item.enterAt}) + '</div>';
 });
 return '<div class="va-motion-stack"><div class="va-motion-diff">' +
  '<pre><span>−</span> ' + esc(scene.snippet.before) + '</pre>' +
  '<pre><span>+</span> ' + esc(scene.snippet.after) + '</pre></div>' +
  '<div class="va-motion-grid" style="--va-columns:' + results.length + '">' + results.join('') + '</div></div>';
}

export function renderContextTimeline(scene, context) {
 const rows = scene.items.map(item => {
  const retained = round(100 * item.retained / scene.capacity);
  const added = round(100 * (item.value - item.retained) / scene.capacity);
  return context.enter(
   '<span class="va-motion-row-label">' + itemIcon(item, {size: 18}) + esc(item.title) + '</span>' +
   '<div class="va-motion-track" role="img" aria-label="' + item.retained + ' 保留，' +
   (item.value - item.retained) + ' 新增"><i style="width:' + retained +
   '%"></i><i style="width:' + added + '%"></i></div><b>' + esc(item.value) + '</b>',
   'va-motion-usage-row', {at: item.enterAt, preset: 'wipe'}
  );
 });
 return '<div class="va-motion-stack"><div class="va-motion-legend"><span><i></i>保留</span>' +
  '<span><i></i>新增</span><span>容量 ' + esc(scene.capacity) + ' tokens</span></div>' +
  '<div class="va-motion-usage">' + rows.join('') + '</div></div>';
}

export function renderRollbackCompare(scene, context) {
 const action = context.cue({at: scene.items[0].enterAt ?? scene.duration * .5, duration: .7, preset: 'none'});
 const p = round(action.progress);
 const panels = scene.items.map((item, index) => {
  const position = index === 0 ? p : 0;
  const state = position === 0 ? '已修改' : position === 1 ? '已恢复' : '回滚中';
  const x = round(294 - position * 244);
  const y = round(66 - 44 * 4 * position * (1 - position));
  const route = index === 0
   ? '<path class="va-motion-return" d="M294 66 Q172 -22 50 66" pathLength="1" stroke-dasharray="' + p + ' 1"/>'
   : '';
  return '<div class="va-motion-panel va-motion-rollback"><div class="va-motion-lane-heading"><h5>' +
   itemIcon(item, {size: 18}) + esc(item.title) + '</h5><small>' + state + '</small></div>' +
   '<svg viewBox="0 0 344 83" aria-hidden="true"><path class="va-motion-line" d="M50 66 H294"/>' +
   route + '<circle class="va-motion-node" cx="50" cy="66" r="5"/>' +
   '<circle class="va-motion-node" cx="294" cy="66" r="5"/>' +
   '<circle class="va-motion-cursor" cx="' + x + '" cy="' + y + '" r="8"/></svg>' +
   '<div class="va-motion-endpoints"><span>' + esc(item.label) + '</span><span>' + esc(item.value) +
   '</span></div><p>' + esc(item.text) + '</p></div>';
 });
 return '<div class="va-motion-grid" style="--va-columns:2">' + panels.join('') + '</div>';
}

const testStates = Object.freeze({
 pending: ['·', '未验证'],
 pass: ['✓', '通过'],
 fail: ['×', '失败']
});

const matrixVersionsStyle = `<style>
.va-stage .va-content:has(>.va-matrix-versions){justify-content:flex-start}
.va-matrix-versions{display:grid;gap:14px;font:14px/1.3 system-ui,sans-serif;min-width:0}
.va-matrix-versions .va-mv-rail{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--va-version-count),minmax(0,1fr));gap:6px}
.va-matrix-versions .va-mv-version{height:59px;display:grid;grid-template-rows:1fr auto;gap:3px;min-width:0;padding:4px 8px;border:1px solid var(--va-rule);border-top:3px solid var(--va-rule);background:var(--va-paper)}
.va-matrix-versions .va-mv-version[aria-current]{border-color:var(--va-secondary);background:var(--va-soft)}
.va-matrix-versions .va-mv-version[data-revealed=false]{color:var(--va-muted)}
.va-matrix-versions .va-mv-version strong{font-size:12px;line-height:1.1;overflow-wrap:anywhere}
.va-matrix-versions .va-mv-version b{font-size:15px;white-space:nowrap;font-variant-numeric:tabular-nums}
.va-matrix-versions .va-mv-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,35%);gap:14px;align-items:start}
.va-matrix-versions .va-mv-board{min-width:0;display:grid;gap:8px}
.va-matrix-versions .va-mv-legend{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;font-size:12px;font-variant-numeric:tabular-nums}
.va-matrix-versions .va-mv-legend b{margin-right:auto}
.va-matrix-versions [data-state]{--va-mv-tint:var(--va-rule);--va-mv-mark:var(--va-muted);--va-mv-share:20%}
.va-matrix-versions [data-state=pass]{--va-mv-tint:var(--va-secondary);--va-mv-mark:var(--va-secondary);--va-mv-share:27%}
.va-matrix-versions [data-state=fail]{--va-mv-tint:var(--va-highlight,var(--va-accent));--va-mv-mark:var(--va-ink);--va-mv-share:80%}
.va-matrix-versions .va-mv-legend i,.va-matrix-versions .va-mv-trail b,.va-matrix-versions .va-mv-cell{background:var(--va-soft);background:color-mix(in srgb,var(--va-mv-tint) var(--va-mv-share),var(--va-paper));color:var(--va-mv-mark)}
.va-matrix-versions .va-mv-legend i{display:inline-grid;place-items:center;width:16px;height:16px;margin-right:4px;font-style:normal;font-weight:800}
.va-matrix-versions .va-mv-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--va-case-columns),minmax(0,1fr));gap:4px}
.va-matrix-versions .va-mv-cell{height:27px;position:relative;border:1px solid var(--va-rule);border-radius:2px;display:flex;align-items:center;justify-content:space-between;gap:2px;padding:0 4px;font-variant-numeric:tabular-nums;min-width:0}
.va-matrix-versions .va-mv-cell small{font-size:10px;color:var(--va-ink)}
.va-matrix-versions .va-mv-cell b{font-size:15px;line-height:1}
.va-matrix-versions .va-mv-cell[data-focus]::after,.va-matrix-versions .va-mv-cell[data-change]::before{content:'';position:absolute;pointer-events:none}
.va-matrix-versions .va-mv-cell[data-focus]::after{inset:-2px;border:2px solid var(--va-ink);border-radius:3px}
.va-matrix-versions .va-mv-cell[data-change]::before{inset:1px;border:2px solid var(--va-accent);opacity:var(--va-mv-pulse);border-radius:2px}
.va-matrix-versions .va-mv-aside{min-width:0;display:grid;gap:8px}
.va-matrix-versions .va-mv-card{min-width:0;padding:7px 9px;background:var(--va-soft);border-left:3px solid var(--va-secondary);display:grid;gap:3px;overflow-wrap:anywhere}
.va-matrix-versions .va-mv-card small{font-weight:700;color:var(--va-secondary)}
.va-matrix-versions .va-mv-card strong{font-size:14px}
.va-stage .va-matrix-versions .va-mv-card p{font:12px/1.35 system-ui,sans-serif}
.va-matrix-versions .va-mv-trail{display:flex;gap:3px;align-items:center;color:var(--va-muted);margin-top:1px}
.va-matrix-versions .va-mv-trail b{display:grid;place-items:center;width:20px;height:17px;font-size:12px;border:1px solid var(--va-rule);border-radius:2px}
.va-matrix-versions .va-mv-trail b[aria-current]{border-color:var(--va-ink)}
</style>`;

function matrixCaseId(index) {
 return String(index + 1).padStart(2, '0');
}

function renderMatrixVersions(scene, context) {
 const versions = scene.matrixVersions;
 const items = scene.items;
 const step = scene.duration / versions.length;
 const cues = versions.map((_, index) => context.cue({at: step * index, duration: Math.min(.45, step), preset: 'none'}));
 const active = Math.max(0, cues.findLastIndex(cue => context.time >= cue.at));
 const pulse = active === 0 ? 0 : round(1 - cues[active].progress);
 const stateAt = (item, index) => item.results[index];
 const passedAt = index => items.reduce((sum, item) => sum + (stateAt(item, index) === 'pass' ? 1 : 0), 0);
 const firstFailure = items.findIndex(item => item.results.includes('fail'));
 const explainedFailure = items.findIndex(item => item.results.includes('fail') && (item.detail || item.text));
 const focus = scene.focusIndex ?? (explainedFailure >= 0 ? explainedFailure : firstFailure);
 const counts = {pass: 0, fail: 0, pending: 0};
 let fixed = 0, regressed = 0;
 const cells = items.map((item, index) => {
  const state = stateAt(item, active);
  const previous = active > 0 ? stateAt(item, active - 1) : state;
  const repaired = previous === 'fail' && state === 'pass';
  if (repaired) fixed++;
  if (previous === 'pass' && state === 'fail') regressed++;
  counts[state]++;
  const [symbol, label] = testStates[state];
  const caption = '用例 ' + matrixCaseId(index) + ' · ' + item.title + ' · ' + label;
  return '<li class="va-mv-cell" data-case-index="' + index + '" data-state="' + state + '"' +
   (previous !== state ? ' data-change="' + (repaired ? 'fixed' : 'changed') + '"' : '') +
   (index === focus ? ' data-focus' : '') + ' aria-label="' + esc(caption) + '" title="' + esc(caption) + '">' +
   '<small aria-hidden="true">' + matrixCaseId(index) + '</small><b aria-hidden="true">' + symbol + '</b></li>';
 });
 const legend = Object.entries(counts).map(([state, count]) => '<span><i data-state="' + state + '" aria-hidden="true">' +
  testStates[state][0] + '</i>' + testStates[state][1] + ' ' + count + '</span>');
 const rail = versions.map((version, index) => {
  const revealed = index <= active;
  const passed = revealed ? passedAt(index) : undefined;
  return '<li class="va-mv-version" data-version-index="' + index + '" data-revealed="' + revealed + '"' +
   (index === active ? ' aria-current="step"' : '') + (revealed ? ' data-pass-count="' + passed + '"' : '') +
   '><strong>' + esc(version.label) + '</strong><b aria-label="' + (revealed ? '通过 ' + passed + ' 项，共 ' + items.length + ' 项' : '结果尚未揭晓') + '">' +
   (revealed ? passed + ' / ' + items.length : '—') + '</b></li>';
 });
 const item = items[focus];
 const trail = item ? versions.slice(0, active + 1).map((version, index) => {
  const state = stateAt(item, index);
  return '<b data-state="' + state + '"' + (index === active ? ' aria-current="step"' : '') +
   ' title="' + esc(version.label + '：' + testStates[state][1]) + '">' + testStates[state][0] + '</b>';
 }).join('') : '';
 const focusCard = item ? '<section class="va-mv-card" data-focus-index="' + focus + '" data-focus-state="' + stateAt(item, active) +
  '"><small>追踪用例 ' + matrixCaseId(focus) + ' · ' + testStates[stateAt(item, active)][1] + '</small><strong>' + itemIcon(item, {size: 18}) + esc(item.title) + '</strong>' +
  (item.text ? '<p>' + esc(item.text) + '</p>' : '') + (item.detail ? '<p>' + esc(item.detail) + '</p>' : '') +
  '<div class="va-mv-trail" aria-label="用例版本轨迹">' + trail + '</div></section>' : '';
 const change = active === 0 ? '基线快照' : '新修复 ' + fixed + ' 项' + (regressed ? ' · 新失败 ' + regressed + ' 项' : '');
 return matrixVersionsStyle + '<div class="va-matrix-versions" data-active-version="' + active + '" data-fixed-count="' + fixed +
  '" data-regressed-count="' + regressed + '" style="--va-version-count:' + versions.length + ';--va-case-columns:' +
  Math.min(10, items.length) + ';--va-mv-pulse:' + pulse + '"><ol class="va-mv-rail" aria-label="各版本通过数">' + rail.join('') +
  '</ol><div class="va-mv-body"><div class="va-mv-board"><div class="va-mv-legend"><b>固定用例 · ' + items.length + ' 项</b>' +
  legend.join('') + '</div><ol class="va-mv-grid" aria-label="当前版本用例结果">' + cells.join('') +
  '</ol></div><aside class="va-mv-aside"><section class="va-mv-card"><small>当前版本 · ' + esc(versions[active].label) + '</small><strong>' +
  change + '</strong>' + (versions[active].detail ? '<p>' + esc(versions[active].detail) + '</p>' : '') + '</section>' +
  focusCard + '</aside></div></div>';
}

export function renderTestMatrix(scene, context) {
 if (scene.matrixVersions !== undefined) return renderMatrixVersions(scene, context);
 const cues = cueItems(scene, context);
 const headings = scene.items.map(item => '<th scope="col">' + itemIcon(item, {size: 18}) + esc(item.title) + '</th>');
 const rows = ['baseline', 'status'].map((key, row) => {
  const cells = scene.items.map((item, index) => {
   const state = cues[index].progress > 0 ? item[key] : 'pending';
   const [symbol, label] = cues[index].progress > 0 ? testStates[state] : ['·', '待揭晓'];
   return '<td><div class="va-motion-test" data-state="' + state + '"><b aria-hidden="true">' +
    symbol + '</b><span>' + label + '</span></div></td>';
  });
  return '<tr><th scope="row">' + esc(scene.matrixLabels[row]) + '</th>' + cells.join('') + '</tr>';
 });
 return '<table class="va-motion-matrix"><thead><tr><td></td>' +
  headings.join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>';
}

export function renderDiagnosticTable(scene, context) {
 const cues = cueItems(scene, context);
 const active = currentCue(cues);
 const rows = scene.items.map((item, index) => {
  const selected = index === active;
  const summary = '<tr' + (selected ? ' class="va-motion-selected"' : '') +
   '><th scope="row">' + itemIcon(item, {size: 18}) + esc(item.title) + '</th><td>' + esc(item.text) + '</td><td>' + esc(item.value) + '</td></tr>';
  const detail = selected ? '<tr class="va-motion-detail-row"><td colspan="3"><div class="va-motion-expansion" style="grid-template-rows:' +
   round(cues[index].progress) + 'fr"><div><pre class="va-motion-detail" style="' +
   cues[index].style + '">' + esc(item.detail) + '</pre></div></div></td></tr>' : '';
  return summary + detail;
 });
 return '<table class="va-motion-diagnosis"><thead><tr>' +
  (scene.columns ?? ['检查项', '症状', '核查方向']).map(label => '<th scope="col">' + esc(label) + '</th>').join('') +
  '</tr></thead><tbody>' + rows.join('') + '</tbody></table>';
}
