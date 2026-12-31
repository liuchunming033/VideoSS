import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';

const styles = `<style>
.va-spotlight{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:20px;min-width:0}
.va-spotlight .va-spotlight-paper,.va-spotlight .va-spotlight-margin{display:flex;flex-direction:column;min-width:0;margin:0}
.va-spotlight .va-spotlight-paper{border:1px solid var(--va-rule);border-radius:4px;background:var(--va-paper);box-shadow:0 4px 0 var(--va-soft);padding:14px 16px 12px}
.va-spotlight .va-spotlight-margin{border-top:2px solid var(--va-accent);padding:13px 0 0}
.va-spotlight .va-spotlight-label{margin:0;padding:0 0 9px;border-bottom:1px solid var(--va-rule);color:var(--va-accent);font:600 13px/1.25 system-ui,sans-serif;letter-spacing:.12em}
.va-spotlight .va-spotlight-lines{display:grid;align-content:center;gap:3px;min-height:184px;padding-top:6px}
.va-spotlight .va-spotlight-line{position:relative;border-radius:2px;padding:5px 9px 5px 16px;color:var(--va-muted);font:400 18px/22px ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;tab-size:4}
.va-spotlight .va-spotlight-line.is-active{background:var(--va-highlight,var(--va-soft));color:var(--va-ink)}
.va-spotlight .va-spotlight-line.is-active::before{content:"";position:absolute;inset:4px auto 4px 3px;width:3px;border-radius:2px;background:var(--va-accent)}
.va-spotlight .va-spotlight-notes{display:grid;min-width:0;padding-top:12px}
.va-spotlight .va-spotlight-note{grid-area:1 / 1;min-width:0;padding:12px 13px;border-left:3px solid var(--va-accent);border-radius:0 3px 3px 0;background:var(--va-soft);color:var(--va-ink);font:400 18px/1.45 system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}
.va-spotlight .va-spotlight-note[data-state=inactive]{visibility:hidden}
</style>`;

export function spotlightAt(duration, index, count) {
  // Keep defaults spaced even when the scene is too short for a full final beat.
  return Math.min(duration * index / count, (duration - .9) * (index / (count - 1)));
}

export function render(scene, context) {
  const {items, duration} = scene;
  let activeIndex = -1;
  items.forEach((item, index) => {
    const cue = context.cue({at: item.enterAt ?? spotlightAt(duration, index, items.length), duration: .05, preset: 'none'});
    if (context.time >= cue.at) activeIndex = index;
  });

  const lines = items.map((item, index) => {
    const active = index === activeIndex;
    return '<div role="listitem" class="va-spotlight-line' + (active ? ' is-active" aria-current="true"' : '"') +
      '>' + itemIcon(item,{size:16}) + esc(item.title) + '</div>';
  }).join('');
  // Overlay all note boxes so the longest one reserves space without resizing the paper.
  const notes = items.map((item, index) => {
    const active = index === activeIndex;
    return '<div class="va-spotlight-note" data-state="' + (active ? 'active"' : 'inactive" aria-hidden="true"') +
      '>' + esc(item.text) + '</div>';
  }).join('');

  return styles + '<div class="va-spotlight">' +
    '<section class="va-spotlight-paper" aria-label="原文"><div class="va-spotlight-label" aria-hidden="true">原文</div>' +
    '<div class="va-spotlight-lines" role="list">' + lines + '</div></section>' +
    '<aside class="va-spotlight-margin" aria-label="旁注"><div class="va-spotlight-label" aria-hidden="true">旁注</div>' +
    '<div class="va-spotlight-notes">' + notes + '</div></aside></div>';
}
