import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// denoise-steps: 2–5 embedded images that show the same picture at successive
// denoising stages. Steps crossfade in order on a stepped timeline; an optional
// latent grid overlay fades as the image resolves. No image generation or noise
// is calculated at runtime — each step is an explicit offline asset.
export function denoiseAt(duration, index, count) {
  if (index <= 0 || count <= 1) return 0;
  return round(duration * index / count);
}

const css = `<style>
.va-denoise{--va-dn-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:20px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-dn-sans);text-align:left}
.va-denoise *{box-sizing:border-box}
.va-denoise .va-dn-view{position:relative;min-width:0;min-height:0;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 48%,var(--va-paper));border-radius:8px;background:color-mix(in srgb,var(--va-soft) 52%,var(--va-paper))}
.va-denoise .va-dn-img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain}
.va-denoise .va-dn-grid{position:absolute;inset:7%;display:block;border:1px solid color-mix(in srgb,var(--va-paper) 78%,transparent);border-radius:2px;background-image:linear-gradient(to right,color-mix(in srgb,var(--va-paper) 70%,transparent) 1px,transparent 1px),linear-gradient(to bottom,color-mix(in srgb,var(--va-paper) 70%,transparent) 1px,transparent 1px);background-size:calc(100% / var(--va-dn-cols)) calc(100% / var(--va-dn-rows));mix-blend-mode:screen;pointer-events:none}
.va-denoise .va-dn-badge{position:absolute;left:12px;top:11px;display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:3px;background:color-mix(in srgb,var(--va-ink) 78%,transparent);color:var(--va-paper);font-size:11px;font-weight:700;line-height:1.2;letter-spacing:.02em}
.va-denoise .va-dn-badge i{display:block;width:6px;height:6px;border-radius:50%;background:var(--va-accent)}
.va-denoise .va-dn-side{display:flex;flex-direction:column;min-width:0;min-height:0;padding:3px 0 2px}
.va-denoise .va-dn-eyebrow{flex:none;color:var(--va-accent);font-size:11.5px;font-weight:750;line-height:1.3;letter-spacing:.06em}
.va-denoise .va-dn-count{display:flex;flex:none;align-items:baseline;gap:8px;margin-top:3px;font-variant-numeric:tabular-nums;line-height:1}
.va-denoise .va-dn-count b{color:var(--va-accent);font:750 48px/1 Georgia,"Times New Roman",serif;letter-spacing:-.02em}
.va-denoise .va-dn-count span{color:var(--va-muted);font-size:15px;font-weight:650}
.va-denoise .va-dn-rail{display:flex;flex:none;align-items:center;gap:5px;margin-top:12px}
.va-denoise .va-dn-pip{flex:1;min-width:8px;height:5px;border-radius:3px;background:color-mix(in srgb,var(--va-rule) 46%,var(--va-paper))}
.va-denoise .va-dn-pip[data-state="done"]{background:var(--va-secondary)}
.va-denoise .va-dn-pip[data-state="current"]{background:var(--va-accent)}
.va-denoise .va-dn-copy{flex:1 1 auto;min-height:0;margin-top:14px;overflow:hidden}
.va-denoise .va-dn-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.va-denoise .va-dn-title-row .va-icon{flex:none;display:block}
.va-denoise .va-dn-title{min-width:0;color:var(--va-ink);font-size:19px;font-weight:750;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-denoise .va-dn-text{display:-webkit-box;margin-top:6px;overflow:hidden;color:var(--va-muted);font-size:13px;font-weight:400;line-height:1.45;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:3}
.va-denoise .va-dn-gridnote{display:flex;flex:none;align-items:center;gap:6px;margin-top:6px;color:var(--va-muted);font-size:11.5px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-denoise .va-dn-gridnote i{display:block;flex:none;width:12px;height:12px;border:1px solid var(--va-rule);background:repeating-linear-gradient(0deg,var(--va-rule) 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,var(--va-rule) 0 1px,transparent 1px 4px)}
</style>`;

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const count = items.length;
  if (count < 2) return '';
  const duration = scene.duration;
  const ats = items.map((item, index) => index === 0 ? 0 : (item.enterAt ?? denoiseAt(duration, index, count)));
  const cues = ats.map((at, index) => {
    const next = index < count - 1 ? ats[index + 1] : duration;
    const durationOfStep = index === 0 ? .01 : Math.min(.9, Math.max(.08, (next - at) * .6));
    return context.cue({at, duration: Math.min(durationOfStep, duration - at), preset: 'none'});
  });
  let active = 0;
  ats.forEach((at, index) => { if (context.time >= at) active = index; });
  const progress = active === 0 ? 1 : clamp((context.time - ats[active]) / cues[active].duration);
  const eased = 1 - (1 - progress) ** 3;
  const phase = context.time >= duration - 1e-6 ? 'done' : 'playing';

  const grid = scene.grid;
  const gridOpacity = grid ? round(.62 - .44 * (active / Math.max(1, count - 1))) : 0;
  const images = items.map((item, index) => {
    const opacity = index < active ? 1 : index === active ? (active === 0 ? 1 : eased) : 0;
    return '<img class="va-dn-img" src="' + esc(item.image) + '" alt="' + esc(item.alt ?? '') +
      '" data-image-index="' + index + '" data-state="' + (index < active ? 'past' : index === active ? 'current' : 'pending') +
      '" style="opacity:' + round(opacity) + '">';
  }).join('');
  const overlay = grid
    ? '<span class="va-dn-grid" data-grid-cols="' + grid.columns + '" data-grid-rows="' + grid.rows +
      '" style="--va-dn-cols:' + grid.columns + ';--va-dn-rows:' + grid.rows + ';opacity:' + gridOpacity + '"></span>'
    : '';
  const pips = items.map((_, index) =>
    '<span class="va-dn-pip" data-step-index="' + index + '" data-state="' + (index < active ? 'done' : index === active ? 'current' : 'pending') + '"></span>'
  ).join('');
  const current = items[active];
  const badge = current.label
    ? '<span class="va-dn-badge"><i aria-hidden="true"></i>' + esc(current.label) + '</span>'
    : '';
  const gridNote = grid
    ? '<div class="va-dn-gridnote"><i aria-hidden="true"></i>' + esc(grid.label || 'latent 栅格') + ' · ' + grid.columns + ' × ' + grid.rows + '</div>'
    : '';

  return css + '<div class="va-denoise" data-denoise-step="' + active + '" data-denoise-phase="' + phase +
    '" data-step-count="' + count + '" data-grid="' + Boolean(grid) + '" role="group" aria-label="逐步去噪示意">' +
    '<div class="va-dn-view">' + images + overlay + badge +
    '</div>' +
    '<div class="va-dn-side">' +
    '<div class="va-dn-eyebrow">去噪步骤 · DENOISING</div>' +
    '<div class="va-dn-count"><b>' + String(active + 1).padStart(2, '0') + '</b><span>/ ' + String(count).padStart(2, '0') + '</span></div>' +
    '<div class="va-dn-rail" aria-hidden="true">' + pips + '</div>' +
    '<div class="va-dn-copy"><div class="va-dn-title-row">' + itemIcon(current, {size: 16}) + '<div class="va-dn-title" title="' + esc(current.title) + '">' + esc(current.title) + '</div></div>' +
    '<p class="va-dn-text">' + esc(current.text ?? '') + '</p></div>' + gridNote +
    '</div></div>';
}
