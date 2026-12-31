import {esc} from '../core/html.js';
import {hasIcon, itemIcon} from '../visuals/index.js';

// parameter-dials: 2–6 numeric knobs. Each dial is revealed by its own cue and
// sweeps from min to value while the cue runs, then holds its final reading.
// Every number in the output is derived from validated spec data and context.time.

export const DIAL_SWEEP = .9;
const DIAL_START = .3;
const DIAL_STEP = .9;
const EPSILON = 1e-9;
const TITLE_MAX = 14;
const TEXT_MAX = 28;
const UNIT_MAX = 8;
const ANGLE_MIN = -125;
const ANGLE_MAX = 125;
const ARC_RADIUS = 84;
const TICK_OUT = 77;
const TICK_IN_MINOR = 70;
const TICK_IN_MAJOR = 66;
const TICK_STEPS = 20;
const BOUND_RADIUS = 96;
const BOUND_FONT = 16;
const BOUND_BASELINE = 1;

// Approximate readout widths at the 960 × 540 stage size. They only shrink an
// unusually long number so the unit never gets pushed out of its card.
const READOUT = Object.freeze({
 2: {value: 52, unit: 17, body: 190},
 3: {value: 42, unit: 15, body: 260},
 4: {value: 36, unit: 14, body: 281},
 5: {value: 29, unit: 12, body: 142},
 6: {value: 29, unit: 12, body: 142}
});

const fail = message => { throw new Error('parameter-dials: ' + message); };
const isFiniteNumber = value => typeof value === 'number' && Number.isFinite(value);
const round = (value, digits = 3) => Number(value.toFixed(digits));

// Default entrance for dial i: start shortly after the scene opens, then step by
// one sweep so each needle finishes before the next starts. Short scenes compress
// the schedule but keep every entrance strictly increasing and every sweep inside
// the scene (enterAt ≤ duration − 0.9).
export function dialAt(duration, index, count) {
 const lastMax = duration - DIAL_SWEEP;
 const start = Math.min(DIAL_START, Math.max(0, lastMax));
 const room = lastMax - start;
 if (count <= 1 || room <= 0) return round(start, 6);
 const step = Math.min(DIAL_STEP, room / (count - 1));
 return round(start + step * index, 6);
}

// Digits needed to show a value exactly, capped at the contract's 3 decimals.
function decimalPlacesOf(number) {
 if (Number.isInteger(number)) return 0;
 for (let digits = 1; digits <= 3; digits++) {
  const scaled = number * 10 ** digits;
  if (Math.abs(scaled - Math.round(scaled)) < 1e-8) return digits;
 }
 return 3;
}

function dialDecimals(item) {
 if (item.decimals !== undefined) return item.decimals;
 return Math.min(3, Math.max(decimalPlacesOf(item.min), decimalPlacesOf(item.value)));
}

function fixed(number, decimals) {
 let text = number.toFixed(decimals);
 // Never print "-0.00" for a value that rounds to zero.
 if (/^-(0(?:\.0+)?)$/.test(text)) text = text.slice(1);
 return text;
}

function readText(value, max, label, required) {
 if (value === undefined) {
  if (required) fail(label + ' must be nonempty text');
  return '';
 }
 if (typeof value !== 'string') fail(label + ' must be text');
 if (/[\r\n]/.test(value)) fail(label + ' must be a single line');
 if (value.length > max) fail(label + ' must be at most ' + max + ' characters');
 if (required && !value.trim()) fail(label + ' must be nonempty text');
 return value.trim();
}

function readoutScale(count, numberText, unit) {
 const layout = READOUT[count];
 const unitWidth = unit ? unit.length * layout.unit * .9 + 4 : 0;
 const available = Math.max(40, layout.body - unitWidth);
 const needed = Math.max(1, numberText.length) * layout.value * .58;
 return Math.min(1, round(available / needed, 3));
}

const radians = degrees => degrees * Math.PI / 180;

// Gauge space: viewBox 0 0 200 200, hub at (100, 100), 0° points straight up and
// positive angles turn clockwise, so -125° is lower-left and +125° lower-right.
function polar(angle, radius) {
 const rad = radians(angle);
 return [100 + radius * Math.sin(rad), 100 - radius * Math.cos(rad)];
}

const point = (value, digits = 2) => String(round(value, digits));

function arcPath(from, to) {
 const [x0, y0] = polar(from, ARC_RADIUS);
 const [x1, y1] = polar(to, ARC_RADIUS);
 const large = to - from > 180 ? 1 : 0;
 return 'M' + point(x0) + ' ' + point(y0) + 'A' + ARC_RADIUS + ' ' + ARC_RADIUS + ' 0 ' + large + ' 1 ' + point(x1) + ' ' + point(y1);
}

// 21 ticks at 12.5° steps; every fifth tick is major. Ticks at or below the
// current needle angle light up, so the scale fills in as the dial sweeps.
function ticksMarkup(angle) {
 let out = '';
 for (let i = 0; i <= TICK_STEPS; i++) {
  const tickAngle = ANGLE_MIN + (ANGLE_MAX - ANGLE_MIN) * i / TICK_STEPS;
  const major = i % 5 === 0;
  const [x1, y1] = polar(tickAngle, major ? TICK_IN_MAJOR : TICK_IN_MINOR);
  const [x2, y2] = polar(tickAngle, TICK_OUT);
  out += '<line class="va-dial-tick" data-major="' + major + '" data-on="' + (tickAngle <= angle + 1e-6) + '" x1="' + point(x1) + '" y1="' + point(y1) + '" x2="' + point(x2) + '" y2="' + point(y2) + '"/>';
 }
 return out;
}

const css = `
.va-parameter-dials{--va-dials-sans:"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;--va-dials-serif:"Noto Serif CJK SC","Songti SC","SimSun",Georgia,serif;--va-dials-cols:3;--va-dials-gap:12px;--va-dials-dial:150px;--va-dials-title:18px;--va-dials-value:42px;--va-dials-unit:15px;--va-dials-text:12.5px;--va-dials-pad:14px 12px;--va-dials-icon:20px;--va-dials-name-gap:6px;--va-dials-body-gap:4px;flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;min-width:0;min-height:0;color:var(--va-ink);font-family:var(--va-dials-sans)}
.va-parameter-dials *{box-sizing:border-box}
.va-parameter-dials[data-count="2"]{--va-dials-cols:2;--va-dials-gap:14px;--va-dials-dial:190px;--va-dials-title:20px;--va-dials-value:52px;--va-dials-unit:17px;--va-dials-text:13px;--va-dials-pad:18px;--va-dials-icon:24px;--va-dials-name-gap:8px;--va-dials-body-gap:6px}
.va-parameter-dials[data-count="3"]{--va-dials-cols:3;--va-dials-gap:12px;--va-dials-dial:150px;--va-dials-title:18px;--va-dials-value:42px;--va-dials-unit:15px;--va-dials-text:12.5px;--va-dials-pad:14px 12px;--va-dials-icon:20px;--va-dials-name-gap:6px;--va-dials-body-gap:4px}
.va-parameter-dials[data-count="4"]{--va-dials-cols:2;--va-dials-gap:12px;--va-dials-dial:110px;--va-dials-title:16.5px;--va-dials-value:36px;--va-dials-unit:14px;--va-dials-text:12px;--va-dials-pad:8px 14px;--va-dials-icon:20px;--va-dials-name-gap:6px;--va-dials-body-gap:4px}
.va-parameter-dials[data-count="5"]{--va-dials-cols:6;--va-dials-gap:10px;--va-dials-dial:112px;--va-dials-title:15px;--va-dials-value:29px;--va-dials-unit:12px;--va-dials-text:11px;--va-dials-pad:8px 10px;--va-dials-icon:18px;--va-dials-name-gap:5px;--va-dials-body-gap:3px}
.va-parameter-dials[data-count="6"]{--va-dials-cols:3;--va-dials-gap:10px;--va-dials-dial:112px;--va-dials-title:15px;--va-dials-value:29px;--va-dials-unit:12px;--va-dials-text:11px;--va-dials-pad:8px 10px;--va-dials-icon:18px;--va-dials-name-gap:5px;--va-dials-body-gap:3px}
.va-parameter-dials[data-count="5"] .va-dial-cell{grid-column:span 2}
.va-parameter-dials[data-count="5"] .va-dial-cell:nth-child(4){grid-column:2 / span 2}
.va-parameter-dials[data-count="5"] .va-dial-cell:nth-child(5){grid-column:4 / span 2}
.va-parameter-dials .va-parameter-dials-grid{flex:1 1 auto;display:grid;grid-template-columns:repeat(var(--va-dials-cols),minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:var(--va-dials-gap);min-width:0;min-height:0}
.va-parameter-dials .va-dial-cell{display:flex;min-width:0;min-height:0}
.va-parameter-dials .va-dial{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--va-dials-body-gap);min-width:0;min-height:0;padding:var(--va-dials-pad);overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 20%,transparent);border-radius:6px;background:color-mix(in srgb,var(--va-soft) 46%,var(--va-paper));color:var(--va-ink)}
.va-parameter-dials .va-dial[data-state="active"],.va-parameter-dials .va-dial[data-current="true"]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 36%,var(--va-paper));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-accent) 24%,transparent)}
.va-parameter-dials .va-dial-name{grid-area:name;display:flex;align-items:center;justify-content:center;gap:var(--va-dials-name-gap);min-width:0;max-width:100%}
.va-parameter-dials .va-dial-name>.va-icon{flex:none;width:var(--va-dials-icon);height:var(--va-dials-icon)}
.va-parameter-dials .va-dial-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-size:var(--va-dials-title);font-weight:700;line-height:1.25;letter-spacing:.005em}
.va-parameter-dials .va-dial[data-state="active"] .va-dial-title,.va-parameter-dials .va-dial[data-current="true"] .va-dial-title{color:var(--va-accent)}
.va-parameter-dials .va-dial-gauge{grid-area:gauge;flex:none;width:var(--va-dials-dial);max-width:100%;aspect-ratio:1/1;line-height:0}
.va-parameter-dials .va-dial-gauge svg{display:block;width:100%;height:100%}
.va-parameter-dials .va-dial-body{grid-area:body;display:flex;flex-direction:column;align-items:center;gap:var(--va-dials-body-gap);min-width:0;max-width:100%}
.va-parameter-dials .va-dial-reading{display:flex;align-items:baseline;justify-content:center;gap:4px;max-width:100%;white-space:nowrap}
.va-parameter-dials .va-dial-reading[data-tight="true"]{gap:1px}
.va-parameter-dials .va-dial-number{color:var(--va-ink);font-family:var(--va-dials-serif);font-size:calc(var(--va-dials-value) * var(--va-dial-value-scale,1));font-weight:700;line-height:1;font-variant-numeric:tabular-nums lining-nums;letter-spacing:-.01em}
.va-parameter-dials .va-dial-unit{flex:none;color:var(--va-muted);font-family:var(--va-dials-sans);font-size:var(--va-dials-unit);font-weight:600;line-height:1.1}
.va-parameter-dials .va-dial[data-state="active"] .va-dial-number,.va-parameter-dials .va-dial[data-current="true"] .va-dial-number{color:var(--va-accent)}
.va-parameter-dials .va-dial[data-state="active"] .va-dial-unit,.va-parameter-dials .va-dial[data-current="true"] .va-dial-unit{color:var(--va-accent)}
.va-parameter-dials .va-dial-text{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:100%;color:var(--va-muted);font-size:var(--va-dials-text);font-weight:400;line-height:1.3;text-align:center}
.va-parameter-dials[data-count="5"] .va-dial-text,.va-parameter-dials[data-count="6"] .va-dial-text{-webkit-line-clamp:3}
.va-parameter-dials[data-count="2"] .va-dial,.va-parameter-dials[data-count="4"] .va-dial,.va-parameter-dials[data-count="5"] .va-dial,.va-parameter-dials[data-count="6"] .va-dial{display:grid;grid-template-columns:var(--va-dials-dial) minmax(0,1fr);grid-template-areas:"name name" "gauge body";align-content:center;align-items:center;column-gap:12px;row-gap:5px}
.va-parameter-dials[data-count="2"] .va-dial{column-gap:14px;row-gap:6px}
.va-parameter-dials[data-count="2"] .va-dial-name,.va-parameter-dials[data-count="4"] .va-dial-name,.va-parameter-dials[data-count="5"] .va-dial-name,.va-parameter-dials[data-count="6"] .va-dial-name{justify-content:flex-start}
.va-parameter-dials[data-count="2"] .va-dial-body,.va-parameter-dials[data-count="4"] .va-dial-body,.va-parameter-dials[data-count="5"] .va-dial-body,.va-parameter-dials[data-count="6"] .va-dial-body{align-items:flex-start}
.va-parameter-dials[data-count="2"] .va-dial-reading,.va-parameter-dials[data-count="4"] .va-dial-reading,.va-parameter-dials[data-count="5"] .va-dial-reading,.va-parameter-dials[data-count="6"] .va-dial-reading{justify-content:flex-start}
.va-parameter-dials[data-count="2"] .va-dial-text,.va-parameter-dials[data-count="4"] .va-dial-text,.va-parameter-dials[data-count="5"] .va-dial-text,.va-parameter-dials[data-count="6"] .va-dial-text{text-align:left}
.va-parameter-dials .va-dial-track{fill:none;stroke:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper));stroke-width:6;stroke-linecap:round}
.va-parameter-dials .va-dial-progress{fill:none;stroke:var(--va-accent);stroke-width:6;stroke-linecap:round}
.va-parameter-dials .va-dial-tick{stroke:color-mix(in srgb,var(--va-muted) 40%,var(--va-paper));stroke-width:1.3;stroke-linecap:round}
.va-parameter-dials .va-dial-tick[data-major="true"]{stroke:var(--va-muted);stroke-width:2}
.va-parameter-dials .va-dial-tick[data-on="true"]{stroke:var(--va-accent)}
.va-parameter-dials .va-dial-bound{fill:var(--va-muted);font-family:var(--va-dials-sans);font-weight:600;font-variant-numeric:tabular-nums}
.va-parameter-dials .va-dial-needle path{fill:var(--va-ink)}
.va-parameter-dials .va-dial-hub{fill:var(--va-paper);stroke:var(--va-ink);stroke-width:2.4}
.va-parameter-dials .va-dial-pin{fill:var(--va-ink)}
.va-parameter-dials .va-dial-marker{fill:var(--va-paper);stroke:var(--va-accent);stroke-width:2.6}
.va-parameter-dials .va-dial[data-state="active"] .va-dial-needle path,.va-parameter-dials .va-dial[data-current="true"] .va-dial-needle path{fill:var(--va-accent)}
.va-parameter-dials .va-dial[data-state="active"] .va-dial-hub,.va-parameter-dials .va-dial[data-current="true"] .va-dial-hub{stroke:var(--va-accent)}
.va-parameter-dials .va-dial[data-state="active"] .va-dial-pin,.va-parameter-dials .va-dial[data-current="true"] .va-dial-pin{fill:var(--va-accent)}
.va-parameter-dials .va-dial[data-state="active"] .va-dial-marker,.va-parameter-dials .va-dial[data-current="true"] .va-dial-marker{fill:var(--va-accent);stroke:var(--va-paper)}
`;

export function render(scene, context) {
 if (!scene || typeof scene !== 'object' || Array.isArray(scene)) fail('scene must be an object');
 if (!context || typeof context.enter !== 'function') fail('context with enter() is required');
 const {duration, items} = scene;
 if (!isFiniteNumber(duration) || duration <= 0) fail('duration must be a positive finite number');
 if (Array.isArray(scene.animations) && scene.animations.length) fail('animations are not supported; parameter-dials sets its own cue timing');
 if (!Array.isArray(items) || items.length < 2 || items.length > 6) fail('items must contain 2–6 dials');

 // Validate every field before registering any cue.
 const normalized = items.map((item, index) => {
  const path = 'items[' + index + ']';
  if (!item || typeof item !== 'object' || Array.isArray(item)) fail(path + ' must be an object');
  const title = readText(item.title, TITLE_MAX, path + '.title', true);
  const text = readText(item.text, TEXT_MAX, path + '.text', false);
  const unit = readText(item.unit, UNIT_MAX, path + '.unit', false);
  if (!isFiniteNumber(item.value)) fail(path + '.value must be a finite number');
  if (!isFiniteNumber(item.min)) fail(path + '.min must be a finite number');
  if (!isFiniteNumber(item.max)) fail(path + '.max must be a finite number');
  if (!(item.min < item.max)) fail(path + '.min must be less than max');
  if (!(item.value >= item.min && item.value <= item.max)) fail(path + '.value must be within [min, max]');
  if (!Number.isFinite(item.max - item.min)) fail(path + '.max - min must be finite');
  if (item.decimals !== undefined && (!Number.isInteger(item.decimals) || item.decimals < 0 || item.decimals > 3)) fail(path + '.decimals must be an integer from 0 to 3');
  if (item.icon !== undefined && !hasIcon(item.icon)) fail(path + '.icon must be a registered semantic visual ID');
  return {title, text, unit, value: item.value, min: item.min, max: item.max, decimals: dialDecimals(item), icon: item.icon, enterAt: item.enterAt};
 });

 let previousAt = -Infinity;
 const entrances = normalized.map((item, index) => {
  const at = item.enterAt === undefined ? dialAt(duration, index, normalized.length) : item.enterAt;
  if (!isFiniteNumber(at) || at < 0 || at > duration - DIAL_SWEEP + EPSILON) fail('items[' + index + '].enterAt must be within 0 to duration - 0.9');
  if (!(at > previousAt)) fail('items[' + index + '].enterAt must be strictly increasing');
  previousAt = at;
  return at;
 });

 const rawTime = isFiniteNumber(context.time) ? context.time : 0;
 const time = Math.max(0, Math.min(duration, rawTime));
 const count = normalized.length;
 const firstAt = entrances[0];
 const lastSettle = entrances[count - 1] + DIAL_SWEEP;
 const phase = time + EPSILON >= lastSettle ? 'settled' : time + EPSILON < firstAt ? 'pending' : 'sweeping';
 // The newest dial on stage stays highlighted until the next one enters.
 let activeIndex = -1;
 entrances.forEach((at, index) => { if (time + EPSILON >= at) activeIndex = index; });

 const cells = normalized.map((item, index) => {
  const at = entrances[index];
  const started = time + EPSILON >= at;
  const done = time + EPSILON >= at + DIAL_SWEEP;
  const state = !started ? 'pending' : done ? 'settled' : 'active';
  const current = index === activeIndex;
  const decimals = item.decimals;
  const finalText = fixed(item.value, decimals);
  const minText = fixed(item.min, decimals);
  const maxText = fixed(item.max, decimals);
  const unitText = item.unit;
  const tight = unitText !== '' && /^[%‰°′″/]/.test(unitText);
  const scale = readoutScale(count, finalText, unitText);
  const boundFont = round(BOUND_FONT * Math.min(1, 8 / Math.max(minText.length, maxText.length)), 2);
  const [leftX, leftY] = polar(ANGLE_MIN, BOUND_RADIUS);
  const [rightX, rightY] = polar(ANGLE_MAX, BOUND_RADIUS);
  const icon = item.icon ? itemIcon(item, {size: 18}) : '';
  const track = arcPath(ANGLE_MIN, ANGLE_MAX);
  const cue = context.enter(p => {
   // The cue's eased progress drives the needle, the filled arc, the lit ticks
   // and the number, so every visual reading is a pure function of time.
   const value = done ? item.value : item.min + (item.value - item.min) * p;
   const ratio = Math.max(0, Math.min(1, (value - item.min) / (item.max - item.min)));
   const angle = ANGLE_MIN + (ANGLE_MAX - ANGLE_MIN) * ratio;
   const angleText = String(round(angle, 2));
   const displayText = done ? finalText : fixed(value, decimals);
   const [markerX, markerY] = polar(angle, ARC_RADIUS);
   const label = item.title + '：' + displayText + (unitText ? (tight ? '' : ' ') + unitText : '') + '，范围 ' + minText + ' 至 ' + maxText;
   const svg = '<svg class="va-dial-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="' + esc(label) + '">' +
    '<path class="va-dial-track" d="' + track + '" aria-hidden="true"/>' +
    (angle - ANGLE_MIN > .05 ? '<path class="va-dial-progress" d="' + arcPath(ANGLE_MIN, angle) + '" aria-hidden="true"/>' : '') +
    '<g class="va-dial-ticks" aria-hidden="true">' + ticksMarkup(angle) + '</g>' +
    '<text class="va-dial-bound" x="' + point(leftX) + '" y="' + point(leftY + BOUND_BASELINE) + '" text-anchor="start" font-size="' + boundFont + '">' + esc(minText) + '</text>' +
    '<text class="va-dial-bound" x="' + point(rightX) + '" y="' + point(rightY + BOUND_BASELINE) + '" text-anchor="end" font-size="' + boundFont + '">' + esc(maxText) + '</text>' +
    '<g class="va-dial-needle" transform="rotate(' + angleText + ' 100 100)" aria-hidden="true"><path d="M100 37 L103.4 100 L96.6 100 Z"/></g>' +
    '<circle class="va-dial-hub" cx="100" cy="100" r="8" aria-hidden="true"/>' +
    '<circle class="va-dial-pin" cx="100" cy="100" r="2.4" aria-hidden="true"/>' +
    '<circle class="va-dial-marker" cx="' + point(markerX) + '" cy="' + point(markerY) + '" r="4.4" aria-hidden="true"/>' +
    '</svg>';
   return '<div class="va-dial" data-dial-index="' + index + '" data-state="' + state + '" data-value="' + item.value + '" data-angle="' + angleText + '" data-display="' + esc(displayText) + '" data-enter-at="' + at + '" data-current="' + current + '"' + (scale < 1 ? ' style="--va-dial-value-scale:' + scale + '"' : '') + '>' +
    '<div class="va-dial-name">' + icon + '<span class="va-dial-title" title="' + esc(item.title) + '">' + esc(item.title) + '</span></div>' +
    '<div class="va-dial-gauge">' + svg + '</div>' +
    '<div class="va-dial-body"><div class="va-dial-reading"' + (tight ? ' data-tight="true"' : '') + '><b class="va-dial-number">' + esc(displayText) + '</b>' + (unitText ? '<span class="va-dial-unit">' + esc(unitText) + '</span>' : '') + '</div>' + (item.text ? '<div class="va-dial-text">' + esc(item.text) + '</div>' : '') + '</div>' +
    '</div>';
  }, 'va-dial-cell', {at, duration: DIAL_SWEEP, preset: 'fade-up'});
  return cue;
 }).join('');

 return '<style>' + css + '</style><div class="va-parameter-dials" role="group" aria-label="' + esc('参数旋钮仪表盘：' + count + ' 个旋钮，指针从最小值扫到当前值') + '" data-component="parameter-dials" data-phase="' + phase + '" data-active-index="' + activeIndex + '" data-count="' + count + '"><div class="va-parameter-dials-grid">' + cells + '</div></div>';
}
