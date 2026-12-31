import {esc} from '../core/html.js';
import {round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// data-funnel: 2–5 ordered stages whose positive integer values never increase.
// Stage rows are centered bands (a funnel silhouette) paired with exact values,
// retention relative to the first stage and the drop from the previous stage.
const REVEAL = .55;
const TAIL = .9;
const LEGEND = '条形按首阶段缩放 · 保留比例相对首阶段 · 减少量相对上阶段';
const ORD = index => String(index + 1).padStart(2, '0');

// Default cue for stage i: evenly spaced stages across the scene; if the scene is
// too short, compress the schedule so the last reveal still lands before the tail.
export function funnelAt(duration, index, count) {
 if (index <= 0 || count <= 1) return 0;
 return Math.min(duration * index / count, (duration - TAIL) * index / (count - 1));
}

// Deterministic thousands separators (no locale dependence).
export function formatCount(value) {
 return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Percent of the first stage with adaptive precision; a real loss never reads as 100% or 0%.
export function formatRetention(value, first) {
 if (value >= first) return '100%';
 const pct = value / first * 100;
 if (pct >= 10) {
  const text = pct.toFixed(1);
  // A real loss must never be rounded up to a full 100%.
  return text === '100.0' ? '>99.9%' : text + '%';
 }
 if (pct >= 1) return pct.toFixed(2) + '%';
 if (pct >= .01) return pct.toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + '%';
 return '<0.01%';
}

// Shrink long integers so up to 1e15 still fits the number column.
function scaleFor(length) {
 if (length <= 9) return 1;
 if (length <= 12) return .84;
 if (length <= 15) return .72;
 if (length <= 18) return .62;
 return .56;
}

const css = `<style>
.va-funnel{--va-funnel-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-funnel-gap:7px;--va-funnel-row-pad:7px 12px 8px;--va-funnel-head-size:16.5px;--va-funnel-note-size:12px;--va-funnel-value-size:17px;--va-funnel-metric-size:12px;--va-funnel-metric-value-size:13.5px;--va-funnel-bar-h:10px;--va-funnel-ret-w:88px;--va-funnel-red-w:188px;display:flex;flex-direction:column;gap:7px;min-width:0;color:var(--va-ink);font-family:var(--va-funnel-sans)}
.va-funnel[data-count="2"]{--va-funnel-gap:14px;--va-funnel-row-pad:16px 18px 17px;--va-funnel-head-size:21px;--va-funnel-note-size:13px;--va-funnel-value-size:22px;--va-funnel-metric-size:13px;--va-funnel-metric-value-size:15.5px;--va-funnel-bar-h:15px;--va-funnel-ret-w:104px;--va-funnel-red-w:214px}
.va-funnel[data-count="3"]{--va-funnel-gap:10px;--va-funnel-row-pad:10px 15px 11px;--va-funnel-head-size:19px;--va-funnel-note-size:12.5px;--va-funnel-value-size:19px;--va-funnel-metric-size:12.5px;--va-funnel-metric-value-size:14.5px;--va-funnel-bar-h:13px;--va-funnel-ret-w:98px;--va-funnel-red-w:204px}
.va-funnel[data-count="4"]{--va-funnel-gap:5px;--va-funnel-row-pad:4px 12px 4px}
.va-funnel[data-count="5"]{--va-funnel-gap:5px;--va-funnel-row-pad:4px 10px 5px;--va-funnel-head-size:15.5px;--va-funnel-note-size:11px;--va-funnel-value-size:15.5px;--va-funnel-metric-size:11.5px;--va-funnel-metric-value-size:12.5px;--va-funnel-bar-h:9px;--va-funnel-ret-w:84px;--va-funnel-red-w:178px}
.va-funnel .va-funnel-meta{display:flex;align-items:baseline;gap:14px;min-width:0;color:var(--va-muted);font-size:11.5px;font-weight:600;line-height:1.3;letter-spacing:.01em}
.va-funnel .va-funnel-unit{flex:none;color:var(--va-accent);font-weight:750;white-space:nowrap}
.va-funnel .va-funnel-legend{min-width:0;margin-left:auto;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-funnel .va-funnel-stages{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:var(--va-funnel-gap);min-width:0}
.va-funnel .va-funnel-stage{display:flex;flex-direction:column;justify-content:center;gap:4px;min-width:0;padding:var(--va-funnel-row-pad);border-left:4px solid transparent;border-radius:0 4px 4px 0;background:color-mix(in srgb,var(--va-soft) 74%,var(--va-paper))}
.va-funnel .va-funnel-stage[data-state="current"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 62%,var(--va-paper))}
.va-funnel .va-funnel-stage[data-state="pending"]{background:color-mix(in srgb,var(--va-soft) 38%,transparent)}
.va-funnel .va-funnel-head{display:flex;align-items:baseline;gap:8px;min-width:0;line-height:1.2}
.va-funnel .va-funnel-ord{flex:none;min-width:17px;color:var(--va-muted);font-size:11px;font-weight:650;line-height:1.2;font-variant-numeric:tabular-nums;letter-spacing:.02em}
.va-funnel .va-funnel-stage[data-state="current"] .va-funnel-ord{color:var(--va-accent);font-weight:750}
.va-funnel .va-funnel-name{display:inline-flex;align-items:center;gap:5px;flex:none;min-width:0;max-width:calc(var(--va-funnel-head-size) * 14.2 + 22px)}
.va-funnel .va-funnel-icon{display:inline-flex;align-items:center;flex:none}
.va-funnel .va-funnel-icon .va-icon{display:block}
.va-funnel .va-funnel-title{flex:none;min-width:0;max-width:calc(var(--va-funnel-head-size) * 14.2);color:var(--va-ink);font-size:var(--va-funnel-head-size);font-weight:750;line-height:1.2;letter-spacing:.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-funnel .va-funnel-stage[data-state="current"] .va-funnel-title{color:var(--va-accent)}
.va-funnel[data-count="2"] .va-funnel-head,.va-funnel[data-count="3"] .va-funnel-head,.va-funnel[data-count="4"] .va-funnel-head{flex-wrap:wrap;gap:2px 8px}
.va-funnel[data-count="2"] .va-funnel-note,.va-funnel[data-count="3"] .va-funnel-note,.va-funnel[data-count="4"] .va-funnel-note{flex:1 0 calc(100% - 25px);margin-left:25px}
.va-funnel .va-funnel-note{flex:1 1 auto;min-width:0;color:var(--va-muted);font-size:var(--va-funnel-note-size);font-weight:400;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-funnel .va-funnel-wait{color:var(--va-muted);font-size:var(--va-funnel-note-size);line-height:1.25;white-space:nowrap}
.va-funnel .va-funnel-data{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(var(--va-funnel-ret-w),auto) minmax(var(--va-funnel-red-w),auto);align-items:center;column-gap:12px;min-width:0}
.va-funnel .va-funnel-bar{display:flex;justify-content:center;align-items:center;min-width:0;height:var(--va-funnel-bar-h)}
.va-funnel .va-funnel-bar i{display:block;flex:none;min-width:4px;max-width:100%;height:100%;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 50%,var(--va-paper));transform-origin:center}
.va-funnel .va-funnel-stage[data-state="current"] .va-funnel-bar i{background:var(--va-accent)}
.va-funnel .va-funnel-empty{grid-column:1/-1;height:var(--va-funnel-bar-h);border:1px dashed color-mix(in srgb,var(--va-rule) 28%,transparent);border-radius:2px}
.va-funnel .va-funnel-value{display:flex;align-items:baseline;justify-content:flex-end;gap:3px;min-width:0;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}
.va-funnel .va-funnel-value b{color:var(--va-ink);font-weight:750;font-size:calc(var(--va-funnel-value-size) * var(--va-funnel-value-scale,1));line-height:1.15;letter-spacing:.005em}
.va-funnel .va-funnel-value small{flex:none;color:var(--va-muted);font-size:11px;font-weight:600;line-height:1.15}
.va-funnel .va-funnel-ret,.va-funnel .va-funnel-red{display:flex;align-items:baseline;justify-content:flex-end;gap:5px;min-width:0;white-space:nowrap;font-variant-numeric:tabular-nums}
.va-funnel .va-funnel-ret small,.va-funnel .va-funnel-red small{flex:none;color:var(--va-muted);font-size:var(--va-funnel-metric-size);font-weight:600;line-height:1.15}
.va-funnel .va-funnel-ret b{color:var(--va-ink);font-size:var(--va-funnel-metric-value-size);font-weight:750;line-height:1.15}
.va-funnel .va-funnel-stage[data-state="current"] .va-funnel-ret b{color:var(--va-accent)}
.va-funnel .va-funnel-red b{color:var(--va-ink);font-weight:700;font-size:calc(var(--va-funnel-metric-value-size) * var(--va-funnel-red-scale,1));line-height:1.15;letter-spacing:.005em}
.va-funnel .va-funnel-red[data-baseline="true"] b{color:var(--va-muted);font-weight:650}
</style>`;

export function render(scene, context) {
 const items = scene.items ?? [];
 const {duration, unit} = scene;
 const count = items.length;
 const first = items[0]?.value || 1;
 const cues = items.map((item, index) => context.cue({
  at: item.enterAt ?? funnelAt(duration, index, count),
  duration: REVEAL,
  preset: 'fade-up'
 }));
 let active = -1;
 cues.forEach((cue, index) => { if (context.time >= cue.at) active = index; });
 const unitText = unit ? esc(unit) : '';
 const unitInline = unit && Array.from(String(unit)).length <= 2 ? ' ' + unitText : '';
 const meta = '<div class="va-funnel-meta">' +
  (unitText ? '<span class="va-funnel-unit">单位：' + unitText + '</span>' : '') +
  '<span class="va-funnel-legend">' + LEGEND + '</span></div>';
 const rows = items.map((item, index) => {
  const cue = cues[index];
  if (index > active) {
   // Reserve the slot without leaking future titles, values, text or metrics.
   return '<li class="va-funnel-stage" data-funnel-index="' + index + '" data-state="pending" aria-hidden="true">' +
    '<div class="va-funnel-head"><span class="va-funnel-ord" aria-hidden="true">' + ORD(index) + '</span><span class="va-funnel-wait">待揭示</span></div>' +
    '<div class="va-funnel-data"><span class="va-funnel-empty"></span></div></li>';
  }
  const state = index === active ? 'current' : 'seen';
  const valueText = formatCount(item.value);
  const retention = formatRetention(item.value, first);
  const retentionPct = round(item.value / first * 100);
  const reduction = index === 0 ? 0 : items[index - 1].value - item.value;
  const reductionText = index === 0 ? '基准' : reduction === 0 ? '持平' : '−' + formatCount(reduction) + unitInline;
  const reductionScale = index === 0 || reduction === 0 ? 1 : scaleFor(formatCount(reduction).length);
  const title = esc(item.title);
  const icon = itemIcon(item, {size: 17});
  const note = item.text ? '<span class="va-funnel-note" title="' + esc(item.text) + '">' + esc(item.text) + '</span>' : '';
  const motion = cue.at > 0 && cue.progress < 1 ? ' style="' + cue.style + '"' : '';
  // A stage that opens the scene (cue at 0) is complete on frame 0, including its band.
  const fill = cue.at > 0 ? Math.max(0, cue.progress) : 1;
  const attrs = ' data-funnel-index="' + index + '" data-state="' + state + '" data-value="' + esc(item.value) +
   '" data-retention="' + esc(retentionPct) + '" data-reduction="' + esc(reduction) + '"' + (state === 'current' ? ' aria-current="step"' : '');
  return '<li class="va-funnel-stage"' + attrs + motion + '>' +
   '<div class="va-funnel-head"><span class="va-funnel-ord" aria-hidden="true">' + ORD(index) + '</span>' +
   '<span class="va-funnel-name">' + (icon ? '<span class="va-funnel-icon">' + icon + '</span>' : '') +
   '<strong class="va-funnel-title" title="' + title + '">' + title + '</strong></span>' + note + '</div>' +
   '<div class="va-funnel-data">' +
   '<span class="va-funnel-bar" aria-hidden="true"><i style="width:' + round(item.value / first * 100) + '%;transform:scaleX(' + round(fill) + ')"></i></span>' +
   '<span class="va-funnel-value" style="--va-funnel-value-scale:' + scaleFor(valueText.length) + '"><b>' + valueText + '</b>' + (unitText ? '<small>' + unitText + '</small>' : '') + '</span>' +
   '<span class="va-funnel-ret"><small>保留</small><b>' + esc(retention) + '</b></span>' +
   '<span class="va-funnel-red"' + (index === 0 ? ' data-baseline="true"' : '') + ' style="--va-funnel-red-scale:' + reductionScale + '"><small>较上阶段</small><b>' + reductionText + '</b></span>' +
   '</div></li>';
 });
 return css + '<div class="va-funnel" data-count="' + count + '" data-active-stage="' + active + '" role="group" aria-label="多阶段数据漏斗">' +
  meta + '<ol class="va-funnel-stages" aria-label="阶段数据">' + rows.join('') + '</ol></div>';
}
