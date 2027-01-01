import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// version-invalidation: a change sweeps through dependent artifacts; each gets
// an explicit action (rerun, regrade or reuse) so stale results never look valid.
const ACTIONS = Object.freeze({
  rerun: {label: '重跑', cls: 'rerun'},
  regrade: {label: '重判', cls: 'regrade'},
  reuse: {label: '复用', cls: 'reuse'}
});
export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  if (!items.length) return '';
  const d = scene.duration, n = items.length;
  const start = round(d * .12), step = round(d * .78 / n);
  const ats = items.map((_, i) => round(start + i * step));
  const cues = ats.map((at, i) => context.cue({at, duration: Math.min(.4, step * .7), preset: 'none'}));
  let active = -1;
  ats.forEach((at, i) => { if (context.time >= at) active = i; });
  const rows = items.map((x, i) => {
    const action = ACTIONS[x.action] || ACTIONS.rerun;
    const revealed = context.time >= ats[i];
    const op = revealed ? cues[i].progress : 0;
    return '<div class="va-vi-row" data-artifact-index="' + i + '" data-action="' + (x.action || 'rerun') + '" data-revealed="' + revealed + '" style="opacity:' + round(op) + '">' +
      '<span class="va-vi-ord">' + String(i + 1).padStart(2, '0') + '</span>' + itemIcon(x, {size: 13}) +
      '<span class="va-vi-copy"><strong>' + esc(x.title) + '</strong>' + (x.text ? '<small>' + esc(x.text) + '</small>' : '') + '</span>' +
      '<span class="va-vi-badge" data-action="' + action.cls + '">' + action.label + '</span></div>';
  }).join('');
  const counts = {rerun: 0, regrade: 0, reuse: 0};
  items.forEach(x => { const a = ACTIONS[x.action] ? x.action : 'rerun'; counts[a]++; });
  return '<style>' +
    '.va-version-invalidation{display:flex;flex-direction:column;gap:9px;flex:none;height:300px;max-height:100%;min-width:0;padding:12px 14px 11px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}.va-version-invalidation *{box-sizing:border-box}' +
    '.va-version-invalidation .va-vi-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px}.va-version-invalidation .va-vi-eyebrow{color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em;white-space:nowrap}.va-version-invalidation .va-vi-version{color:var(--va-muted);font:600 10.5px/1.25 ui-monospace,monospace}.va-version-invalidation .va-vi-change{display:flex;flex:none;align-items:center;gap:8px;min-width:0;padding:7px 10px;border-left:3px solid var(--va-accent);border-radius:0 4px 4px 0;background:color-mix(in srgb,var(--va-accent) 10%,var(--va-paper));font-size:12px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}' +
    '.va-version-invalidation .va-vi-change b{flex:none;color:var(--va-accent);font-size:10px;letter-spacing:.05em}.va-version-invalidation .va-vi-rows{display:flex;flex:1;flex-direction:column;gap:4px;min-height:0;overflow:hidden}.va-version-invalidation .va-vi-row{display:flex;align-items:center;gap:7px;flex:1 1 0;min-height:0;padding:4px 8px;border-left:3px solid transparent;border-radius:0 4px 4px 0;background:color-mix(in srgb,var(--va-paper) 72%,var(--va-soft));overflow:hidden}.va-version-invalidation .va-vi-row[data-action="rerun"]{border-left-color:var(--va-accent)}.va-version-invalidation .va-vi-row[data-action="regrade"]{border-left-color:var(--va-secondary)}.va-version-invalidation .va-vi-row[data-action="reuse"]{border-left-color:var(--va-muted)}' +
    '.va-version-invalidation .va-vi-ord{flex:none;color:var(--va-muted);font:650 9.5px/1.2 ui-monospace,monospace;font-variant-numeric:tabular-nums}.va-version-invalidation .va-vi-copy{display:flex;align-items:baseline;gap:7px;min-width:0;overflow:hidden;white-space:nowrap}.va-version-invalidation .va-vi-copy strong{font-size:12px;font-weight:700;line-height:1.3;overflow:hidden;text-overflow:ellipsis}.va-version-invalidation .va-vi-copy small{color:var(--va-muted);font-size:10.5px;overflow:hidden;text-overflow:ellipsis}.va-version-invalidation .va-vi-badge{flex:none;margin-left:auto;padding:2px 7px;border:1px solid currentColor;border-radius:2px;font-size:10px;font-weight:750;line-height:1.25;white-space:nowrap}.va-version-invalidation .va-vi-badge[data-action="rerun"]{color:var(--va-accent)}.va-version-invalidation .va-vi-badge[data-action="regrade"]{color:var(--va-secondary)}.va-version-invalidation .va-vi-badge[data-action="reuse"]{color:var(--va-muted)}' +
    '.va-version-invalidation .va-vi-foot{display:flex;flex:none;gap:12px;color:var(--va-muted);font-size:10.5px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden}.va-version-invalidation .va-vi-foot b{color:var(--va-ink);font-weight:750}' +
    '</style>' +
    '<div class="va-version-invalidation" data-vi-phase="' + (active < 0 ? 'waiting' : active >= n - 1 ? 'complete' : 'propagating') + '" data-vi-cursor="' + active + '" data-rerun="' + counts.rerun + '" data-regrade="' + counts.regrade + '" data-reuse="' + counts.reuse + '" role="group" aria-label="版本差异驱动的重跑、重判与复用">' +
    '<div class="va-vi-head"><span class="va-vi-eyebrow">VERSION INVALIDATION</span><span class="va-vi-version">' + (scene.version || 'v1 → v2') + '</span></div>' +
    '<div class="va-vi-change"><b>CHANGE</b><span>' + esc(scene.change || '输入发生变化') + '</span></div>' +
    '<div class="va-vi-rows">' + rows + '</div>' +
    '<div class="va-vi-foot"><span>重跑 <b>' + counts.rerun + '</b></span><span>重判 <b>' + counts.regrade + '</b></span><span>复用 <b>' + counts.reuse + '</b></span><span style="margin-left:auto">未变结果继续有效</span></div></div>';
}
