import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// quota-rebalance: 2–5 categories whose values re-balance while the total stays
// constant. Every frame keeps sum(values) equal to the declared total.
export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  if (items.length < 2) return '';
  const d = scene.duration;
  const at = typeof scene.at === 'number' ? scene.at : round(d * .5);
  const dur = round(Math.min(d - at, Math.max(.3, d * .22)));
  const cue = context.cue({at, duration: dur, preset: 'none'});
  const p = clamp((context.time - at) / dur);
  const eased = 1 - (1 - p) ** 3;
  const phase = context.time < at ? 'before' : p >= 1 ? 'after' : 'shifting';
  const total = items.reduce((sum, x) => sum + Number(x.value), 0);
  const values = items.map(x => Number(x.value) + (Number(x.after) - Number(x.value)) * eased);
  const fmt = n => (Math.abs(n - Math.round(n)) < 1e-6 ? String(Math.round(n)) : String(round(n)));
  const segs = items.map((x, i) => '<i class="va-qr-seg va-qr-tone-' + (i % 5) + '" data-segment-index="' + i + '" data-value="' + round(values[i]) + '" style="width:' + round(values[i] / total * 100) + '%"></i>').join('');
  const cards = items.map((x, i) => {
    const delta = Number(x.after) - Number(x.value);
    const cls = delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';
    const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
    return '<div class="va-qr-card" data-quota-index="' + i + '" data-before="' + esc(x.value) + '" data-after="' + esc(x.after) + '">' +
      '<div class="va-qr-card-head">' + itemIcon(x, {size: 13}) + '<span>' + esc(x.title) + '</span></div>' +
      '<div class="va-qr-card-val"><b>' + fmt(values[i]) + '</b><small data-delta-class="' + cls + '">' + (delta === 0 ? '不变' : sign + fmt(Math.abs(delta))) + '</small></div>' +
      (x.text ? '<span class="va-qr-card-note">' + esc(x.text) + '</span>' : '') + '</div>';
  }).join('');
  const shiftText = items.filter(x => Number(x.after) !== Number(x.value)).map(x => x.title + ' ' + fmt(Number(x.value)) + ' → ' + fmt(Number(x.after))).join(' · ');
  return '<style>' +
    '.va-quota-rebalance{display:flex;flex-direction:column;gap:10px;flex:none;height:300px;max-height:100%;min-width:0;padding:13px 15px 11px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}' +
    '.va-quota-rebalance *{box-sizing:border-box}.va-quota-rebalance .va-qr-head{display:flex;flex:none;justify-content:space-between;gap:10px;align-items:baseline}.va-quota-rebalance .va-qr-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em}.va-quota-rebalance .va-qr-total{color:var(--va-muted);font-size:11px;font-weight:600}.va-quota-rebalance .va-qr-total b{color:var(--va-ink);font-weight:750;font-variant-numeric:tabular-nums}' +
    '.va-quota-rebalance .va-qr-bar{display:flex;flex:none;height:37px;gap:2px;overflow:hidden;border-radius:5px}.va-quota-rebalance .va-qr-seg{display:block;height:100%;min-width:2px;transition:none}.va-quota-rebalance .va-qr-tone-0{background:var(--va-secondary)}.va-quota-rebalance .va-qr-tone-1{background:var(--va-accent)}.va-quota-rebalance .va-qr-tone-2{background:color-mix(in srgb,var(--va-ink) 70%,var(--va-paper))}.va-quota-rebalance .va-qr-tone-3{background:var(--va-muted)}.va-quota-rebalance .va-qr-tone-4{background:color-mix(in srgb,var(--va-accent) 52%,var(--va-secondary))}' +
    '.va-quota-rebalance .va-qr-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;flex:1;min-height:0;align-content:start}.va-quota-rebalance[data-count="3"] .va-qr-cards,.va-quota-rebalance[data-count="2"] .va-qr-cards{grid-template-columns:repeat(3,minmax(0,1fr))}.va-quota-rebalance[data-count="5"] .va-qr-cards{grid-template-columns:repeat(3,minmax(0,1fr))}' +
    '.va-quota-rebalance .va-qr-card{min-width:0;padding:6px 8px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:4px;background:var(--va-paper);overflow:hidden}.va-quota-rebalance .va-qr-card-head{display:flex;align-items:center;gap:4px;min-width:0;color:var(--va-ink);font-size:11.5px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.va-quota-rebalance .va-qr-card-head .va-icon{flex:none;display:block}.va-quota-rebalance .va-qr-card-head span{min-width:0;overflow:hidden;text-overflow:ellipsis}.va-quota-rebalance .va-qr-card-val{display:flex;align-items:baseline;gap:6px;margin-top:3px}.va-quota-rebalance .va-qr-card-val b{font:750 21px/1 ui-monospace,monospace;font-variant-numeric:tabular-nums}.va-quota-rebalance .va-qr-card-val small{font:700 10.5px/1.2 ui-monospace,monospace}.va-quota-rebalance small[data-delta-class="up"]{color:var(--va-secondary)}.va-quota-rebalance small[data-delta-class="down"]{color:var(--va-accent)}.va-quota-rebalance small[data-delta-class="same"]{color:var(--va-muted)}' +
    '.va-quota-rebalance .va-qr-note{flex:none;color:var(--va-muted);font-size:11px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.va-quota-rebalance .va-qr-note b{color:var(--va-ink)}' +
    '</style>' +
    '<div class="va-quota-rebalance" data-count="' + items.length + '" data-quota-phase="' + phase + '" data-quota-total="' + total + '" role="group" aria-label="固定总量配额再分配">' +
    '<div class="va-qr-head"><span class="va-qr-eyebrow">QUOTA REBALANCE</span><span class="va-qr-total">总量恒定 <b>' + fmt(total) + '</b></span></div>' +
    '<div class="va-qr-bar">' + segs + '</div>' + '<div class="va-qr-cards">' + cards + '</div>' +
    '<div class="va-qr-note"><b>' + (phase === 'before' ? '初始配额' : phase === 'after' ? '再分配完成' : '正在再分配') + '：</b>' + esc(shiftText) + '</div></div>';
}
