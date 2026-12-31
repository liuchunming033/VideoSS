import {esc} from '../core/html.js';
import {hasIcon, itemIcon} from '../visuals/index.js';

// threshold-range — 2–5 ordered parameter markers on one horizontal numeric
// axis, optionally over a valid interval. Every position, label state and cue
// is a pure function of scene data and context.time (no DOM measurement).
const REVEAL = .55;
const TAIL = .9;
const EPSILON = 1e-9;
const DEFAULT_LABEL = '有效区间';
const STAGE_WIDTH = 878; // inner content width of the 960×540 editorial stage
const TIER_GAP = 8;

// Per-count label geometry. CSS variables and the tick-label collision estimate
// are both derived from this table, so layout and tests share one source.
const SIZES = Object.freeze({
  2: {labelW: 214, h: 76, title: 16, value: 19, text: 11.5, leading: 1.28, lines: 2, pad: '9px 12px 10px'},
  3: {labelW: 194, h: 72, title: 15, value: 17, text: 11, leading: 1.28, lines: 2, pad: '8px 10px 8px'},
  4: {labelW: 176, h: 56, title: 14, value: 16, text: 10, leading: 1.25, lines: 2, pad: '5px 9px 5px'},
  5: {labelW: 158, h: 43, title: 13, value: 15, text: 10, leading: 1.2, lines: 1, pad: '3px 8px 4px'}
});

function geometry(count) {
  const s = SIZES[count];
  const gutter = s.labelW / 2;
  const step = s.h + TIER_GAP;
  const belowTiers = Math.floor(count / 2);
  const aboveTiers = Math.ceil(count / 2);
  const belowBlock = belowTiers * s.h + (belowTiers - 1) * TIER_GAP;
  const aboveBlock = aboveTiers * s.h + (aboveTiers - 1) * TIER_GAP;
  return {gutter, step, axisY: belowBlock + 32, plotH: belowBlock + 48 + aboveBlock, axisWidth: STAGE_WIDTH - 2 * gutter};
}

function sizeRules() {
  return Object.keys(SIZES).map(key => {
    const count = Number(key), s = SIZES[key], g = geometry(count);
    return `.va-threshold-range[data-count="${count}"]{--va-threshold-label-w:${s.labelW}px;--va-threshold-gutter:${g.gutter}px;--va-threshold-label-h:${s.h}px;--va-threshold-label-step:${g.step}px;--va-threshold-axis-y:${g.axisY}px;--va-threshold-plot-h:${g.plotH}px;--va-threshold-pad:${s.pad};--va-threshold-title-size:${s.title}px;--va-threshold-value-size:${s.value}px;--va-threshold-text-size:${s.text}px;--va-threshold-text-lines:${s.lines};--va-threshold-text-leading:${s.leading}}`;
  }).join('\n');
}

const css = `<style>
.va-threshold-range,.va-threshold-range *{box-sizing:border-box}
.va-threshold-range{--va-threshold-label-w:194px;--va-threshold-gutter:97px;--va-threshold-label-h:72px;--va-threshold-label-step:80px;--va-threshold-axis-y:104px;--va-threshold-plot-h:272px;--va-threshold-pad:8px 10px;--va-threshold-title-size:15px;--va-threshold-value-size:17px;--va-threshold-text-size:11px;--va-threshold-text-lines:2;--va-threshold-text-leading:1.28;display:flex;flex:1 1 auto;flex-direction:column;gap:6px;min-width:0;min-height:0;color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif}
${sizeRules()}
.va-threshold-range .va-threshold-meta{display:flex;flex:none;align-items:center;justify-content:space-between;gap:14px;min-width:0;min-height:18px;color:var(--va-muted);font-size:12px;font-weight:600;line-height:1.25;letter-spacing:.01em;white-space:nowrap}
.va-threshold-range .va-threshold-meta-left{display:flex;align-items:center;gap:16px;min-width:0;overflow:hidden}
.va-threshold-range .va-threshold-unit{flex:none}
.va-threshold-range .va-threshold-unit b{color:var(--va-accent);font-weight:750}
.va-threshold-range .va-threshold-range-tag{display:inline-flex;align-items:center;gap:8px;min-width:0;overflow:hidden;white-space:nowrap}
.va-threshold-range .va-threshold-range-tag i{display:block;flex:none;width:20px;height:10px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 24%,var(--va-paper));border-top:2px solid var(--va-accent);border-bottom:2px solid var(--va-accent)}
.va-threshold-range .va-threshold-range-tag b{flex:none;color:var(--va-ink);font-weight:750}
.va-threshold-range .va-threshold-range-tag span{min-width:0;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.va-threshold-range .va-threshold-key{display:flex;flex:none;align-items:center;gap:12px;margin-left:auto;font-size:11.5px}
.va-threshold-range .va-threshold-key>span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.va-threshold-range .va-threshold-key i{display:inline-block;flex:none;width:10px;height:10px;border-radius:50%;border:2px solid var(--va-accent);background:var(--va-accent)}
.va-threshold-range .va-threshold-key i.is-out{background:var(--va-paper)}
.va-threshold-range .va-threshold-chart{position:relative;display:flex;flex:1 1 auto;align-items:center;justify-content:center;min-width:0;min-height:0}
.va-threshold-range .va-threshold-plot{position:relative;flex:none;width:100%;height:var(--va-threshold-plot-h)}
.va-threshold-range .va-threshold-rail,.va-threshold-range .va-threshold-band{position:absolute;display:block;border-radius:2px}
.va-threshold-range .va-threshold-rail{left:var(--va-threshold-gutter);right:var(--va-threshold-gutter);bottom:calc(var(--va-threshold-axis-y) - 4px);height:8px;background:color-mix(in srgb,var(--va-soft) 82%,var(--va-paper))}
.va-threshold-range .va-threshold-band{bottom:calc(var(--va-threshold-axis-y) - 8px);height:16px;background:color-mix(in srgb,var(--va-accent) 24%,var(--va-paper));border-top:2px solid var(--va-accent);border-bottom:2px solid var(--va-accent)}
.va-threshold-range .va-threshold-tick{position:absolute;display:block;width:1px;height:18px;bottom:calc(var(--va-threshold-axis-y) - 9px);margin-left:-.5px;background:var(--va-ink);opacity:.52}
.va-threshold-range .va-threshold-tick[data-tick="from"],.va-threshold-range .va-threshold-tick[data-tick="to"]{width:2px;height:24px;bottom:calc(var(--va-threshold-axis-y) - 12px);margin-left:-1px;background:var(--va-accent);opacity:1}
.va-threshold-range .va-threshold-ticklabel{position:absolute;display:block;bottom:calc(var(--va-threshold-axis-y) - 28px);color:var(--va-muted);font-size:11px;font-weight:650;line-height:1.1;letter-spacing:.01em;white-space:nowrap;font-variant-numeric:tabular-nums}
.va-threshold-range .va-threshold-ticklabel.is-interval{color:var(--va-accent);font-weight:750}
.va-threshold-range .va-threshold-ticklabel[data-align="start"]{transform:none}
.va-threshold-range .va-threshold-ticklabel[data-align="center"]{transform:translateX(-50%)}
.va-threshold-range .va-threshold-ticklabel[data-align="end"]{transform:translateX(-100%)}
.va-threshold-range .va-threshold-marker{position:absolute;top:0;bottom:0;left:calc(var(--va-threshold-gutter) + (100% - 2 * var(--va-threshold-gutter)) * var(--va-threshold-x,0));display:block;width:0;z-index:1;pointer-events:none}
.va-threshold-range .va-threshold-marker[data-state="pending"]{visibility:hidden}
.va-threshold-range .va-threshold-marker[data-state="active"]{z-index:3}
.va-threshold-range .va-threshold-label{position:absolute;left:0;display:flex;flex-direction:column;gap:2px;width:var(--va-threshold-label-w);height:var(--va-threshold-label-h);padding:var(--va-threshold-pad);overflow:hidden;transform:translateX(-50%);border:1px solid color-mix(in srgb,var(--va-rule) 24%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-paper) 88%,var(--va-soft));color:var(--va-ink);text-align:left}
.va-threshold-range .va-threshold-marker[data-side="above"] .va-threshold-label{bottom:calc(var(--va-threshold-axis-y) + 16px + var(--va-threshold-label-step) * var(--va-threshold-tier,0))}
.va-threshold-range .va-threshold-marker[data-side="below"] .va-threshold-label{bottom:calc(var(--va-threshold-label-step) * var(--va-threshold-tier,0))}
.va-threshold-range .va-threshold-marker[data-state="active"] .va-threshold-label{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 22%,var(--va-paper));box-shadow:0 3px 0 color-mix(in srgb,var(--va-accent) 16%,transparent)}
.va-threshold-range .va-threshold-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:6px;min-width:0}
.va-threshold-range .va-threshold-titlewrap{display:flex;flex:1 1 auto;align-items:center;gap:5px;min-width:0}
.va-threshold-range .va-threshold-glyph{display:inline-flex;flex:none;align-items:center}
.va-threshold-range .va-threshold-glyph .va-icon{display:block}
.va-threshold-range .va-threshold-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-size:var(--va-threshold-title-size);font-weight:700;line-height:1.25;letter-spacing:.005em}
.va-threshold-range .va-threshold-reading{display:inline-flex;flex:none;align-items:baseline;gap:2px;white-space:nowrap;font-variant-numeric:tabular-nums;line-height:1.15}
.va-threshold-range .va-threshold-value{color:var(--va-ink);font-size:calc(var(--va-threshold-value-size) * var(--va-threshold-value-scale,1));font-weight:750;letter-spacing:.005em}
.va-threshold-range .va-threshold-reading small{flex:none;color:var(--va-muted);font-size:10.5px;font-weight:650;line-height:1.15}
.va-threshold-range .va-threshold-marker[data-state="active"] .va-threshold-name,.va-threshold-range .va-threshold-marker[data-state="active"] .va-threshold-value{color:var(--va-accent)}
.va-threshold-range .va-threshold-sub{display:flex;flex:1 1 auto;align-items:flex-start;gap:5px;min-width:0;min-height:0}
.va-threshold-range .va-threshold-badge{display:inline-block;flex:none;margin-top:1px;padding:2px 4px;border:1px solid var(--va-accent);border-radius:2px;background:color-mix(in srgb,var(--va-soft) 78%,var(--va-paper));color:var(--va-accent);font-size:9.5px;font-weight:750;line-height:1;letter-spacing:.02em;white-space:nowrap}
.va-threshold-range .va-threshold-marker[data-in-range="false"] .va-threshold-badge{border-style:dashed;border-color:color-mix(in srgb,var(--va-rule) 56%,var(--va-paper));background:var(--va-paper);color:var(--va-muted)}
.va-threshold-range .va-threshold-marker[data-state="active"][data-in-range="true"] .va-threshold-badge{background:var(--va-accent);color:var(--va-paper)}
.va-threshold-range .va-threshold-marker[data-state="active"][data-in-range="false"] .va-threshold-badge{border-color:var(--va-accent);color:var(--va-accent)}
.va-threshold-range .va-threshold-text{display:-webkit-box;flex:1 1 auto;min-width:0;margin:0;overflow:hidden;color:var(--va-muted);font-size:var(--va-threshold-text-size);font-weight:400;line-height:var(--va-threshold-text-leading);overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:var(--va-threshold-text-lines,2)}
.va-threshold-range .va-threshold-marker[data-state="active"] .va-threshold-text{color:var(--va-ink)}
.va-threshold-range .va-threshold-needle{position:absolute;left:-1px;display:block;width:2px;height:22px;bottom:calc(var(--va-threshold-axis-y) - 11px);border-radius:1px;background:var(--va-accent);opacity:.5}
.va-threshold-range .va-threshold-dot{position:absolute;left:-6px;display:block;width:12px;height:12px;bottom:calc(var(--va-threshold-axis-y) - 6px);border:2px solid var(--va-accent);border-radius:50%;background:var(--va-accent)}
.va-threshold-range .va-threshold-marker[data-in-range="false"] .va-threshold-dot{background:var(--va-paper)}
.va-threshold-range .va-threshold-marker[data-state="active"] .va-threshold-needle{opacity:1}
.va-threshold-range .va-threshold-marker[data-state="active"] .va-threshold-dot{left:-8px;width:16px;height:16px;bottom:calc(var(--va-threshold-axis-y) - 8px);box-shadow:0 0 0 4px color-mix(in srgb,var(--va-highlight,var(--va-soft)) 70%,transparent)}
</style>`;

const fail = message => { throw new Error('threshold-range: ' + message); };
const isFiniteNumber = value => typeof value === 'number' && Number.isFinite(value);
const clamp01 = value => Math.max(0, Math.min(1, value));
const textLength = value => Array.from(value).length;
const fmtNumber = value => Object.is(value, -0) ? '0' : String(value);
const fixed = (value, digits) => value.toFixed(digits);
// CSS number without exponent notation or trailing zeroes.
const cssNumber = value => {
  const text = value.toFixed(6).replace(/\.?0+$/, '');
  return text === '' || text === '-' ? '0' : text;
};
const pct4 = ratio => (clamp01(ratio) * 100).toFixed(4);

function readText(value, label, max, {required = false} = {}) {
  if (value === undefined) {
    if (required) fail(label + ' is required');
    return '';
  }
  if (typeof value !== 'string') fail(label + ' must be text');
  if (/[\r\n]/.test(value)) fail(label + ' must be a single line');
  const text = value.trim();
  if (required && text === '') fail(label + ' must be nonempty text');
  if (textLength(text) > max) fail(label + ' must be at most ' + max + ' characters');
  return text;
}

function readIcon(value, label) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string' || !hasIcon(value)) fail(label + ' must be a registered icon ID');
  return value;
}

// Default staggered schedule: share of the opening, compressed when needed so
// the final reveal always starts no later than duration − 0.9.
function defaultEnterAt(duration, index, count) {
  return Math.min(duration * index / count, (duration - TAIL) * index / (count - 1));
}

// Numeric tick labels under the axis. Ticks themselves are always rendered;
// endpoint numbers step aside when they would collide with min/max or each other
// (the interval tag in the header still states both exact values).
function tickLabels(count, min, max, interval, ratioOf) {
  const axisWidth = geometry(count).axisWidth;
  const widthOf = value => Math.max(18, textLength(fmtNumber(value)) * 7 + 4);
  const minW = widthOf(min), maxW = widthOf(max), gap = 10;
  const labels = [
    {tick: 'min', ratio: 0, text: fmtNumber(min), align: 'start', interval: false},
    {tick: 'max', ratio: 1, text: fmtNumber(max), align: 'end', interval: false}
  ];
  if (!interval) return labels;
  const fromRatio = ratioOf(interval.from), toRatio = ratioOf(interval.to);
  const fx = fromRatio * axisWidth, tx = toRatio * axisWidth;
  const wf = widthOf(interval.from), wt = widthOf(interval.to);
  let showFrom = fx - wf / 2 >= minW + gap;
  let showTo = tx + wt / 2 <= axisWidth - maxW - gap;
  if (showFrom && showTo && fx + wf / 2 + gap > tx - wt / 2) {
    showFrom = false;
    showTo = false;
  }
  if (showFrom) labels.push({tick: 'from', ratio: fromRatio, text: fmtNumber(interval.from), align: 'center', interval: true});
  if (showTo) labels.push({tick: 'to', ratio: toRatio, text: fmtNumber(interval.to), align: 'center', interval: true});
  return labels.sort((a, b) => a.ratio - b.ratio);
}

// Long finite numbers shrink deterministically so the value never leaves its card.
function valueScale(value) {
  const length = textLength(fmtNumber(value));
  if (length <= 8) return 1;
  return Math.max(.5, Math.round(8 / length * 100) / 100);
}

export function render(scene, context) {
  if (!scene || typeof scene !== 'object' || Array.isArray(scene)) fail('scene must be an object');
  const {min, max, duration} = scene;
  if (!isFiniteNumber(min) || !isFiniteNumber(max)) fail('min and max must be finite numbers');
  if (!(min < max)) fail('min must be less than max');
  if (!isFiniteNumber(duration) || duration <= TAIL) fail('duration must be greater than 0.9 seconds');
  if (!Array.isArray(scene.items) || scene.items.length < 2 || scene.items.length > 5) fail('items must contain 2–5 markers');
  if (!context || typeof context.cue !== 'function') fail('context.cue is required');

  const count = scene.items.length;
  const unit = readText(scene.unit, 'unit', 8);
  const fallbackIcon = readIcon(scene.icon, 'icon');

  let interval = null;
  if (scene.interval !== undefined) {
    const raw = scene.interval;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('interval must be an object');
    if (!isFiniteNumber(raw.from) || !isFiniteNumber(raw.to)) fail('interval.from and interval.to must be finite numbers');
    if (!(min <= raw.from && raw.from < raw.to && raw.to <= max)) fail('interval must satisfy min ≤ from < to ≤ max');
    const label = readText(raw.label, 'interval.label', 18) || DEFAULT_LABEL;
    interval = {from: raw.from, to: raw.to, label};
  }

  // Validate every marker and its schedule before registering any cue.
  const maxAt = duration - TAIL;
  let previousAt = -Infinity;
  const items = scene.items.map((item, index) => {
    const p = 'items[' + index + ']';
    if (!item || typeof item !== 'object' || Array.isArray(item)) fail(p + ' must be an object');
    const title = readText(item.title, p + '.title', 16, {required: true});
    if (!isFiniteNumber(item.value) || item.value < min || item.value > max) fail(p + '.value must be a finite number in [min, max]');
    const text = readText(item.text, p + '.text', 36);
    if (item.enterAt !== undefined && !isFiniteNumber(item.enterAt)) fail(p + '.enterAt must be a finite number');
    const at = item.enterAt ?? defaultEnterAt(duration, index, count);
    if (at < 0 || at > maxAt + EPSILON) fail(p + '.enterAt must be within 0 to duration − 0.9');
    if (!(at > previousAt)) fail('enterAt cues must be strictly increasing');
    previousAt = at;
    // Optional per-item icon, else the optional scene-level icon applied to all items.
    const icon = readIcon(item.icon, p + '.icon') || fallbackIcon;
    return {title, value: item.value, text, at, icon};
  });

  const time = isFiniteNumber(context.time) ? context.time : 0;
  const cues = items.map(item => context.cue({at: item.at, duration: REVEAL, preset: 'none'}));
  let active = -1;
  let settleAt = 0;
  cues.forEach((cue, index) => {
    if (time + EPSILON >= cue.at) active = index;
    settleAt = Math.max(settleAt, cue.at + cue.duration);
  });
  const phase = active < 0 ? 'idle' : time + EPSILON >= settleAt ? 'complete' : 'revealing';

  // Ratio of value inside [min, max]; resolved as value is already validated.
  const halfSpan = max / 2 - min / 2;
  const fullSpan = max - min;
  const ratioOf = value => {
    if (value <= min) return 0;
    if (value >= max) return 1;
    const ratio = halfSpan > 0 ? (value / 2 - min / 2) / halfSpan : (value - min) / fullSpan;
    return clamp01(ratio);
  };
  const fromRatio = interval ? ratioOf(interval.from) : 0;
  const toRatio = interval ? ratioOf(interval.to) : 0;

  const pos = ratio => 'left:calc(var(--va-threshold-gutter) + (100% - 2 * var(--va-threshold-gutter)) * ' + fixed(ratio, 6) + ')';
  const iconSize = count === 5 ? 13 : 15;

  const ticks = [
    '<i class="va-threshold-tick" data-tick="min" aria-hidden="true" style="' + pos(0) + '"></i>',
    ...(interval ? [
      '<i class="va-threshold-tick" data-tick="from" aria-hidden="true" style="' + pos(fromRatio) + '"></i>',
      '<i class="va-threshold-tick" data-tick="to" aria-hidden="true" style="' + pos(toRatio) + '"></i>'
    ] : []),
    '<i class="va-threshold-tick" data-tick="max" aria-hidden="true" style="' + pos(1) + '"></i>'
  ].join('');

  const labels = tickLabels(count, min, max, interval, ratioOf).map(label =>
    '<span class="va-threshold-ticklabel' + (label.interval ? ' is-interval' : '') + '" data-tick-label="' + label.tick +
    '" data-align="' + label.align + '" style="' + pos(label.ratio) + '">' + esc(label.text) + '</span>'
  ).join('');

  const band = interval
    ? '<i class="va-threshold-band" data-band="true" data-from="' + esc(fmtNumber(interval.from)) + '" data-to="' + esc(fmtNumber(interval.to)) +
      '" aria-hidden="true" style="' + pos(fromRatio) + ';width:calc((100% - 2 * var(--va-threshold-gutter)) * ' + fixed(toRatio - fromRatio, 6) + ')"></i>'
    : '';

  const markers = items.map((item, index) => {
    const cue = cues[index];
    const isActive = index === active;
    const pending = index > active;
    const state = pending ? 'pending' : isActive ? 'active' : 'revealed';
    const progress = pending ? 0 : clamp01(Number.isFinite(cue.progress) ? cue.progress : 0);
    const target = ratioOf(item.value);
    // Slide from the min end of the axis to the value while fading in.
    const x = target * progress;
    const opacity = pending ? 0 : Math.min(1, progress * 1.7);
    const inRange = !interval || (item.value >= interval.from - EPSILON && item.value <= interval.to + EPSILON);
    const side = index % 2 === 0 ? 'above' : 'below';
    const tier = Math.floor(index / 2);
    const valueText = fmtNumber(item.value);
    const title = esc(item.title);
    const text = item.text
      ? '<p class="va-threshold-text" title="' + esc(item.text) + '">' + esc(item.text) + '</p>'
      : '';
    const badge = interval
      ? '<span class="va-threshold-badge" data-in-range="' + inRange + '">' + (inRange ? '区间内' : '越界') + '</span>'
      : '';
    const sub = badge || text ? '<div class="va-threshold-sub">' + badge + text + '</div>' : '';
    const icon = item.icon ? '<span class="va-threshold-glyph">' + itemIcon(item, {size: iconSize}) + '</span>' : '';
    const reading = valueText + (unit ? ' ' + unit : '');
    const aria = item.title + '：' + reading + (interval ? '，' + (inRange ? '区间内' : '越界') : '') + (item.text ? '。' + item.text : '');
    const attrs = ' class="va-threshold-marker" role="img" data-marker-index="' + index + '" data-state="' + state +
      '" data-value="' + esc(valueText) + '" data-in-range="' + inRange + '" data-ratio="' + pct4(target) +
      '" data-side="' + side + '" data-tier="' + tier + '" data-enter-at="' + esc(fmtNumber(cue.at)) + '"' +
      (pending ? ' aria-hidden="true"' : ' aria-label="' + esc(aria) + '"') +
      (isActive ? ' aria-current="step"' : '') +
      ' style="--va-threshold-x:' + cssNumber(x) + ';--va-threshold-tier:' + tier + ';opacity:' + cssNumber(opacity) + '"';
    return '<div' + attrs + '>' +
      '<div class="va-threshold-label">' +
        '<div class="va-threshold-head">' +
          '<span class="va-threshold-titlewrap">' + icon + '<span class="va-threshold-name" title="' + title + '">' + title + '</span></span>' +
          '<span class="va-threshold-reading" title="' + esc(reading) + '"><b class="va-threshold-value" style="--va-threshold-value-scale:' + valueScale(item.value) + '">' + esc(valueText) + '</b>' +
            (unit ? '<small>' + esc(unit) + '</small>' : '') + '</span>' +
        '</div>' + sub +
      '</div>' +
      '<i class="va-threshold-needle" aria-hidden="true"></i><i class="va-threshold-dot" aria-hidden="true"></i>' +
    '</div>';
  }).join('');

  const rangeText = interval ? fmtNumber(interval.from) + ' 至 ' + fmtNumber(interval.to) + (unit ? ' ' + unit : '') : '';
  const meta = unit || interval
    ? '<div class="va-threshold-meta">' +
        '<div class="va-threshold-meta-left">' +
          (unit ? '<span class="va-threshold-unit">单位 <b>' + esc(unit) + '</b></span>' : '') +
          (interval ? '<span class="va-threshold-range-tag"><i aria-hidden="true"></i><b>' + esc(interval.label) + '</b><span>' + esc(rangeText) + '</span></span>' : '') +
        '</div>' +
        (interval ? '<span class="va-threshold-key" aria-hidden="true"><span><i></i>区间内</span><span><i class="is-out"></i>越界</span></span>' : '') +
      '</div>'
    : '';

  const ariaRoot = '阈值区间：' + fmtNumber(min) + ' 至 ' + fmtNumber(max) + (unit ? ' ' + unit : '') +
    (interval ? '；' + interval.label + ' ' + fmtNumber(interval.from) + ' 至 ' + fmtNumber(interval.to) + (unit ? ' ' + unit : '') : '') +
    '；' + count + ' 个标记';

  return css + '<div class="va-threshold-range" data-component="threshold-range" data-count="' + count +
    '" data-threshold-phase="' + phase + '" data-active="' + active + '" data-min="' + esc(fmtNumber(min)) +
    '" data-max="' + esc(fmtNumber(max)) + '" data-has-interval="' + (interval ? 'true' : 'false') + '"' +
    (unit ? ' data-unit="' + esc(unit) + '"' : '') +
    ' role="group" aria-label="' + esc(ariaRoot) + '" data-reveal="' + REVEAL + '">' +
    meta +
    '<div class="va-threshold-chart"><div class="va-threshold-plot">' +
      '<i class="va-threshold-rail" aria-hidden="true"></i>' + band + ticks + labels + markers +
    '</div></div>' +
  '</div>';
}
