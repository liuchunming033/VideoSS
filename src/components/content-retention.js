import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';

const statuses = {
 kept: {mark:'=', label:'保留'},
 changed: {mark:'≈', label:'改写'},
 lost: {mark:'×', label:'丢失'}
};

const css = `
.va-retention{width:100%;table-layout:fixed;border-spacing:0;color:var(--va-ink);font:13px/1.16 system-ui,sans-serif;--va-retention-row-height:59px}
.va-retention .va-retention-baseline{width:27%}
.va-retention :is(th,td){padding:2px 7px;text-align:left;vertical-align:middle;border-bottom:1px solid var(--va-rule);overflow-wrap:anywhere}
.va-retention thead th{height:34px;padding-block:3px;color:var(--va-muted);border-top:2px solid var(--va-rule);font-size:12px;font-weight:700}
.va-retention tbody tr{height:var(--va-retention-row-height)}
.va-retention tbody th{background:var(--va-soft);font-weight:400;border-left:3px solid var(--va-rule)}
.va-retention tr[data-pinned=true] th{border-left-color:var(--va-secondary)}
.va-retention .va-retention-fact{display:block;font-weight:750;line-height:1.12}
.va-retention .va-retention-pin{display:inline-block;margin-left:5px;padding:0 3px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-secondary);font:700 10px/1.15 system-ui,sans-serif;white-space:nowrap}
.va-retention .va-retention-value{display:block;margin-top:1px;font-size:var(--va-retention-value-size,1em);line-height:1.12;line-break:anywhere}
.va-retention .va-retention-fact+.va-retention-value{color:var(--va-muted)}
.va-retention .va-retention-result{border-left:1px solid var(--va-rule)}
.va-retention [data-state=pending]{color:var(--va-muted)}
.va-retention td[data-state=pending]{background:var(--va-soft)}
.va-retention [data-state=current]{background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 42%,var(--va-paper))}
.va-retention thead th[data-state=current]{color:var(--va-ink);border-top-color:var(--va-accent)}
.va-retention .va-retention-status{display:block;font:750 11px/1.12 system-ui,sans-serif;color:var(--va-muted);white-space:nowrap}
.va-retention [data-status=kept] .va-retention-status{color:var(--va-secondary)}
.va-retention [data-status=changed] .va-retention-status{color:var(--va-accent)}
.va-retention .va-retention-mark{display:inline-block;width:13px}
.va-retention:is([data-round-count='4'],[data-round-count='5']){--va-retention-value-size:12px}
.va-retention[data-row-count='5']{--va-retention-row-height:55px;--va-retention-value-size:11.5px;font-size:12px}
.va-retention[data-row-count='5'] tbody :is(th,td){padding-block:1px}
`;

export function render(scene, context) {
 const {duration, items, roundLabels} = scene;
 const roundCount = roundLabels.length;
 // Split by boundaries measured from the scene origin, not by accumulated time.
 const cues = roundLabels.map((_, index) => {
  const at = duration * (index / roundCount);
  const end = duration * ((index + 1) / roundCount);
  return context.cue({at, duration:end - at});
 });
 const current = cues.reduce((active, cue, index) => context.time >= cue.at ? index : active, 0);
 const state = index => index === current ? 'current' : index < current ? 'past' : 'pending';
 const head = roundLabels.map((label, index) => `<th scope="col" class="va-retention-result" data-round-index="${index}" data-state="${state(index)}"${index === current ? ' aria-current="step"' : ''}>${esc(label)}</th>`).join('');

 const rows = items.map((item, factIndex) => {
  const pinned = item.pinned === true;
  const title = esc(item.title);
  const original = esc(item.text);
  const cells = roundLabels.map((_, index) => {
   const attributes = `class="va-retention-result" data-round-index="${index}" data-state="${state(index)}"`;
   if (index > current) return `<td ${attributes}><span aria-label="尚未展示">—</span></td>`;
   const {status, value} = item.history[index];
   const {mark,label} = statuses[status];
   const shownValue = status === 'kept' ? original : status === 'changed' ? esc(value) : '';
   return `<td ${attributes} data-status="${status}"><span class="va-retention-status"><span class="va-retention-mark" aria-hidden="true">${mark}</span>${label}</span>${shownValue ? `<span class="va-retention-value">${shownValue}</span>` : ''}</td>`;
  }).join('');
  return `<tr data-fact-index="${factIndex}" data-pinned="${pinned}"><th scope="row"><span class="va-retention-fact">${itemIcon(item,{size:14})}${title}${pinned ? '<span class="va-retention-pin">全程保留</span>' : ''}</span><span class="va-retention-value">${original}</span></th>${cells}</tr>`;
 }).join('');

 return `<style>${css}</style><table class="va-retention" aria-label="原文事实跨轮保留追踪" data-retention-round="${current}" data-round-count="${roundCount}" data-row-count="${items.length}"><colgroup><col class="va-retention-baseline">${'<col>'.repeat(roundCount)}</colgroup><thead><tr><th scope="col">原文事实 · 原值</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}
