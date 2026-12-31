import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';
import {round} from '../animations/presets.js';

// Disclosure semantics: reported is solid emphasis, absent stays an empty cell,
// unverified carries the warning tint, na is weakened with a diagonal hatch.
const statuses = Object.freeze({
 reported: {mark: '✓', label: '已报告'},
 absent: {mark: '–', label: '未报告'},
 unverified: {mark: '?', label: '未验证'},
 na: {mark: '—', label: '不适用'}
});
const statusOrder = ['reported', 'absent', 'unverified', 'na'];

const css = `<style>
.va-gap-matrix{width:100%;min-width:0;color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-gap-badge:46px;--va-gap-row-gap:4px}
.va-gap-matrix .va-gap-board{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0 var(--va-gap-row-gap);font-size:13px;line-height:1.2}
.va-gap-matrix .va-gap-col-item{width:42%}
.va-gap-matrix .va-gap-head th{padding:0 6px 7px;text-align:left;vertical-align:bottom;border-bottom:1.5px solid color-mix(in srgb,var(--va-ink) 78%,var(--va-paper));font-weight:600}
.va-gap-matrix .va-gap-corner{padding-left:9px;color:var(--va-muted);font-size:11px;letter-spacing:.14em}
.va-gap-matrix .va-gap-source{color:var(--va-accent);font-size:14.5px;line-height:1.2}
.va-gap-matrix .va-gap-source-in{display:flex;align-items:center;gap:6px;min-width:0}
.va-gap-matrix .va-gap-source-in>span{min-width:0;word-break:keep-all;overflow-wrap:anywhere}
.va-gap-matrix .va-gap-source-in i{flex:none;width:7px;height:7px;border-radius:1px;background:var(--va-accent)}
.va-gap-matrix .va-gap-row>*{padding:0 5px;vertical-align:middle;background:var(--va-paper)}
.va-gap-matrix .va-gap-row[data-state=active]>*{background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 30%,var(--va-paper))}
.va-gap-matrix .va-gap-row>.va-gap-item{position:relative;padding:3px 10px 3px 14px;text-align:left;border-radius:4px 0 0 4px}
.va-gap-matrix .va-gap-row>.va-gap-cell:last-child{border-radius:0 4px 4px 0}
.va-gap-matrix .va-gap-scan{position:absolute;left:0;top:3px;bottom:3px;width:3px;border-radius:2px;background:var(--va-accent);transform-origin:top center}
.va-gap-matrix .va-gap-title{display:flex;align-items:center;gap:5px;min-width:0;color:var(--va-ink);font-size:16px;font-weight:700;line-height:1.16}
.va-gap-matrix .va-gap-title-text{min-width:0;word-break:keep-all;overflow-wrap:anywhere}
.va-gap-matrix .va-gap-title>.va-icon{flex:none}
.va-gap-matrix .va-gap-text{display:block;margin-top:2px;color:var(--va-muted);font-size:11.5px;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere}
.va-gap-matrix .va-gap-row[data-state=pending] .va-gap-title{color:var(--va-muted);font-weight:600}
.va-gap-matrix .va-gap-row[data-state=pending] .va-gap-text{opacity:.62}
.va-gap-matrix .va-gap-row[data-state=active] .va-gap-title{color:var(--va-accent)}
.va-gap-matrix .va-gap-cell{position:relative;padding:0 4px}
.va-gap-matrix .va-gap-cell[data-revealed=false]::before{content:"·";position:absolute;left:50%;top:50%;transform:translate(-50%,-56%);color:color-mix(in srgb,var(--va-muted) 52%,var(--va-paper));font:700 18px/1 system-ui,sans-serif}
.va-gap-matrix .va-gap-state{display:flex;align-items:center;justify-content:center;height:var(--va-gap-badge);overflow:hidden;border:1px solid var(--va-gap-bd);border-radius:3px;background:var(--va-gap-bg);color:var(--va-gap-fg);font-size:13px;font-weight:600;line-height:1;white-space:nowrap}
.va-gap-matrix .va-gap-state-in{display:flex;align-items:center;justify-content:center;gap:6px}
.va-gap-matrix .va-gap-mark{display:inline-grid;place-items:center;min-width:14px;font-style:normal;font-size:12.5px;font-weight:700;line-height:1}
.va-gap-matrix .va-gap-cell[data-status=unverified] .va-gap-mark{width:16px;height:16px;border:1.5px solid currentColor;border-radius:50%;font-size:10.5px}
.va-gap-matrix [data-status=reported],.va-gap-matrix [data-key=reported]{--va-gap-fg:var(--va-paper);--va-gap-bg:var(--va-accent);--va-gap-bd:var(--va-accent)}
.va-gap-matrix [data-status=absent],.va-gap-matrix [data-key=absent]{--va-gap-fg:var(--va-muted);--va-gap-bg:color-mix(in srgb,var(--va-paper) 94%,var(--va-soft));--va-gap-bd:color-mix(in srgb,var(--va-rule) 22%,var(--va-paper))}
.va-gap-matrix [data-status=unverified],.va-gap-matrix [data-key=unverified]{--va-gap-fg:var(--va-ink);--va-gap-bg:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 32%,var(--va-paper));--va-gap-bd:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 70%,var(--va-ink))}
.va-gap-matrix [data-status=na],.va-gap-matrix [data-key=na]{--va-gap-fg:var(--va-muted);--va-gap-bg:repeating-linear-gradient(135deg,transparent 0 5px,color-mix(in srgb,var(--va-rule) 12%,transparent) 5px 7px),var(--va-paper);--va-gap-bd:color-mix(in srgb,var(--va-rule) 16%,var(--va-paper))}
.va-gap-matrix .va-gap-legend{display:flex;align-items:center;flex-wrap:wrap;gap:6px 18px;margin-top:1px;padding-top:9px;border-top:1px solid color-mix(in srgb,var(--va-rule) 16%,var(--va-paper));color:var(--va-muted);font-size:12px;font-weight:500;line-height:1.2;font-variant-numeric:tabular-nums}
.va-gap-matrix .va-gap-legend-title{color:var(--va-muted);font-weight:600;letter-spacing:.12em}
.va-gap-matrix .va-gap-key{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.va-gap-matrix .va-gap-key b{margin-left:1px;color:var(--va-ink);font-weight:700}
.va-gap-matrix .va-gap-chip{display:inline-grid;place-items:center;width:20px;height:20px;border:1px solid var(--va-gap-bd);border-radius:3px;background:var(--va-gap-bg);color:var(--va-gap-fg);font-style:normal;font-size:11px;font-weight:700;line-height:1}
.va-gap-matrix .va-gap-total{margin-left:auto;color:var(--va-muted);white-space:nowrap}
.va-gap-matrix[data-row-count='2']{--va-gap-badge:64px;--va-gap-row-gap:6px}
.va-gap-matrix[data-row-count='3']{--va-gap-badge:56px;--va-gap-row-gap:5px}
.va-gap-matrix[data-row-count='5']{--va-gap-badge:36px;--va-gap-row-gap:3px}
.va-gap-matrix[data-row-count='5'] .va-gap-title{font-size:14px}
.va-gap-matrix[data-row-count='5'] .va-gap-text{font-size:10.5px;margin-top:1px}
.va-gap-matrix[data-row-count='5'] .va-gap-state{font-size:12px}
.va-gap-matrix[data-row-count='5'] .va-gap-legend{padding-top:7px;font-size:11.5px}
.va-gap-matrix[data-col-count='4'] .va-gap-source{font-size:13.5px}
</style>`;

export function render(scene, context) {
 const {duration, items, sources} = scene;
 const time = context.time;
 const rowCount = items.length;
 const colCount = sources.length;

 // Timeline: a short opening cue, one cue per row (cells scan left to right inside
 // that cue), then a closing cue for the hold once every row has been revealed.
 const lead = Math.min(.5, duration * .08);
 const tail = Math.min(1.2, duration * .18);
 const span = Math.max(.1, duration - lead - tail);
 const step = span / rowCount;
 const scan = Math.min(1.15, step * .85);
 context.cue({at: 0, duration: Math.max(.05, lead), preset: 'none'});
 const cues = items.map((_, index) => context.cue({at: lead + step * index, duration: scan, preset: 'none'}));
 const last = cues[cues.length - 1];
 const doneAt = last.at + last.duration;
 context.cue({at: doneAt, duration: Math.max(.05, duration - doneAt), preset: 'none'});
 // Before the first row cue the first row is already the focus row (no cell revealed yet).
 const active = Math.max(0, cues.reduce((found, cue, index) => time >= cue.at ? index : found, -1));
 const phase = time >= doneAt ? 'done' : 'scan';

 const counts = {reported: 0, absent: 0, unverified: 0, na: 0};
 for (const item of items) for (const status of item.cells) counts[status] += 1;

 const head = sources.map((source, index) =>
  `<th class="va-gap-source" scope="col" data-source-index="${index}"><span class="va-gap-source-in"><i aria-hidden="true"></i><span>${esc(source)}</span></span></th>`
 ).join('');

 const rows = items.map((item, rowIndex) => {
  const cue = cues[rowIndex];
  const state = rowIndex === active ? 'active' : rowIndex < active ? 'past' : 'pending';
  const rowProgress = state === 'past' ? 1 : state === 'active' ? Math.min(1, Math.max(0, (time - cue.at) / cue.duration)) : 0;
  const slot = cue.duration / colCount;
  const cells = item.cells.map((status, colIndex) => {
   const {mark, label} = statuses[status];
   const cellAt = cue.at + slot * colIndex;
   const progress = state === 'past' ? 1 : state === 'active' ? Math.min(1, Math.max(0, (time - cellAt) / slot)) : 0;
   const revealed = progress > 0;
   const motion = `opacity:${round(progress)};transform:translateY(${round((1 - progress) * 4)}px)`;
   return `<td class="va-gap-cell" data-row-index="${rowIndex}" data-col-index="${colIndex}" data-status="${esc(status)}" data-revealed="${revealed}">` +
    `<span class="va-gap-state" style="${motion}"><span class="va-gap-state-in"><i class="va-gap-mark" aria-hidden="true">${mark}</i><span class="va-gap-label">${label}</span></span></span></td>`;
  }).join('');
  return `<tr class="va-gap-row" data-row-index="${rowIndex}" data-state="${state}">` +
   `<th class="va-gap-item" scope="row"><span class="va-gap-scan" aria-hidden="true" style="transform:scaleY(${round(rowProgress)})"></span>` +
   `<span class="va-gap-title">${itemIcon(item, {size: 17})}<span class="va-gap-title-text">${esc(item.title)}</span></span>` +
   (item.text ? `<span class="va-gap-text">${esc(item.text)}</span>` : '') + '</th>' + cells + '</tr>';
 }).join('');

 const legend = statusOrder.map(status => {
  const {mark, label} = statuses[status];
  return `<span class="va-gap-key" data-key="${status}"><i class="va-gap-chip" aria-hidden="true">${mark}</i>${label}<b>${counts[status]}</b></span>`;
 }).join('');

 return css + `<div class="va-gap-matrix" data-gap-phase="${phase}" data-active-row="${active}" data-row-count="${rowCount}" data-col-count="${colCount}" data-status-counts="${statusOrder.map(status => counts[status]).join(',')}">` +
  '<table class="va-gap-board" aria-label="证据缺口矩阵：检查项与来源披露对照">' +
  `<colgroup><col class="va-gap-col-item">${'<col>'.repeat(colCount)}</colgroup>` +
  `<thead class="va-gap-head"><tr><th class="va-gap-corner" scope="col">检查项</th>${head}</tr></thead>` +
  `<tbody>${rows}</tbody></table>` +
  `<div class="va-gap-legend" role="group" aria-label="状态图例与统计"><b class="va-gap-legend-title">图例</b>${legend}<span class="va-gap-total">共 ${rowCount * colCount} 格</span></div>` +
  '</div>';
}
