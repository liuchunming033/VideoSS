import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';

// Fixed local coordinate system. The 16:9 media window is intentionally a
// cover crop so every anchor maps to the visible image without DOM measurement.
const W = 878;
const H = 328;
const MEDIA = {x: 0, y: 6.5, w: 560, h: 315};
const LIST = {x: 584, w: 294};
const IMAGE_PATTERN = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const CUE_DURATION = .48;

const css = `<style>
.va-annotated-figure,.va-annotated-figure *{box-sizing:border-box}
.va-annotated-figure{position:relative;flex:none;width:100%;aspect-ratio:878/328;color:var(--va-ink);font-family:system-ui,sans-serif;container-type:inline-size;isolation:isolate}
.va-annotated-figure .va-annotated-media{position:absolute;margin:0;overflow:hidden;border-radius:6px;background:var(--va-soft);box-shadow:0 0 0 1px var(--va-rule),0 4px 0 color-mix(in srgb,var(--va-rule) 14%,transparent)}
.va-annotated-figure .va-annotated-media img{display:block;width:100%;height:100%;object-fit:cover;object-position:center;user-select:none}
.va-annotated-figure .va-annotated-leaders{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.va-annotated-figure .va-annotated-leader{fill:none;stroke:var(--va-accent);stroke-width:1.6;stroke-dasharray:5 4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.va-annotated-figure .va-annotated-anchor{color:var(--va-accent)}
.va-annotated-figure .va-annotated-anchor-ring{fill:var(--va-paper);stroke:currentColor;stroke-width:1.8}
.va-annotated-figure .va-annotated-anchor-dot{fill:currentColor}
.va-annotated-figure .va-annotated-card{position:absolute;display:flex;flex-direction:column;justify-content:center;gap:1px;gap:.07cqw;min-width:0;padding:4px 10px 4px 11px;padding:.4cqw 1.14cqw .4cqw 1.25cqw;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 36%,var(--va-paper));border-left:3px solid color-mix(in srgb,var(--va-rule) 48%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-paper) 90%,var(--va-soft));opacity:.36}
.va-annotated-figure .va-annotated-card[data-state=past]{opacity:.7}
.va-annotated-figure .va-annotated-card[data-state=active]{opacity:1;border-color:var(--va-accent);border-left-color:var(--va-accent);background:linear-gradient(100deg,color-mix(in srgb,var(--va-highlight,var(--va-soft)) 42%,var(--va-paper)),var(--va-soft));box-shadow:0 3px 0 color-mix(in srgb,var(--va-accent) 16%,transparent)}
.va-annotated-figure .va-annotated-title{display:flex;align-items:center;gap:.25em;margin:0;color:inherit;font:700 17px/1.15 system-ui,sans-serif;font-size:1.9362cqw}
.va-annotated-figure .va-annotated-title>.va-icon{display:block;flex:none}
.va-annotated-figure .va-annotated-title-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-annotated-figure .va-annotated-card[data-state=active] .va-annotated-title{color:var(--va-accent)}
.va-annotated-figure .va-annotated-text{display:-webkit-box;margin:0;color:var(--va-muted);font:400 12.2px/1.18 system-ui,sans-serif;font-size:1.3895cqw;overflow:hidden;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
</style>`;

function fail(message) {
  throw new Error('annotated-figure: ' + message);
}

const isFiniteNumber = value => typeof value === 'number' && Number.isFinite(value);
const pct = (value, total) => +(value / total * 100).toFixed(4);
const coord = value => Math.round(value * 1000) / 1000;

/**
 * Resolve one strictly increasing cue time per annotation.
 * Explicit enterAt values stay fixed; omitted values are fitted into the
 * available intervals without using time, randomness, or DOM state.
 */
export function annotationSchedule(duration, items) {
  if (!isFiniteNumber(duration) || duration < .9) {
    fail('duration must be at least 0.9 seconds');
  }
  if (!Array.isArray(items) || items.length < 1 || items.length > 5) {
    fail('items must contain 1–5 annotations');
  }

  const maxAt = duration - .9;
  const times = new Array(items.length);
  const fixed = [];
  items.forEach((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      fail(`items[${index}] must be an object`);
    }
    if (item.enterAt === undefined) return;
    if (!isFiniteNumber(item.enterAt) || item.enterAt < 0 || item.enterAt > maxAt) {
      fail(`items[${index}].enterAt must be between 0 and duration - 0.9`);
    }
    if (fixed.length && !(item.enterAt > fixed.at(-1).value)) {
      fail('items enterAt values must be strictly increasing');
    }
    fixed.push({index, value: item.enterAt});
    times[index] = item.enterAt;
  });

  // Defaults finish early enough to leave a readable hold after the last reveal.
  const defaultEnd = Math.min(maxAt, duration - Math.min(2.2, Math.max(.9, duration * .18)));
  if (!fixed.length) {
    if (items.length === 1) {
      times[0] = Math.min(.65, maxAt);
    } else {
      const start = Math.min(.4, defaultEnd * .25);
      for (let index = 0; index < items.length; index++) {
        times[index] = start + (defaultEnd - start) * index / (items.length - 1);
      }
    }
  } else {
    const first = fixed[0];
    if (first.index > 0) {
      if (!(first.value > 0)) fail('items before the first enterAt need timeline space');
      for (let index = 0; index < first.index; index++) {
        times[index] = first.value * (index + 1) / (first.index + 1);
      }
    }

    for (let f = 0; f < fixed.length - 1; f++) {
      const left = fixed[f];
      const right = fixed[f + 1];
      const count = right.index - left.index - 1;
      for (let r = 1; r <= count; r++) {
        times[left.index + r] = left.value + (right.value - left.value) * r / (count + 1);
      }
    }

    const last = fixed.at(-1);
    const tail = items.length - 1 - last.index;
    if (tail > 0) {
      const right = defaultEnd > last.value ? defaultEnd : maxAt;
      if (!(right > last.value)) fail('items after the last enterAt need timeline space');
      for (let r = 1; r <= tail; r++) {
        times[last.index + r] = last.value + (right - last.value) * r / (tail + 1);
      }
    }
  }

  for (let index = 0; index < times.length; index++) {
    if (!(times[index] >= 0) || !(times[index] <= maxAt)) {
      fail('annotation cue times must fit before duration - 0.9');
    }
    if (index > 0 && !(times[index] > times[index - 1])) {
      fail('annotation cue times must be strictly increasing');
    }
  }
  return times;
}

function validateScene(scene) {
  if (!scene || typeof scene !== 'object' || Array.isArray(scene)) {
    fail('scene must be an object');
  }
  if (typeof scene.image !== 'string' || !IMAGE_PATTERN.test(scene.image)) {
    fail('image must be an offline png, jpeg or webp base64 data URL');
  }
  if (scene.imageAlt !== undefined &&
      (typeof scene.imageAlt !== 'string' || scene.imageAlt.length > 100)) {
    fail('imageAlt must be text (max 100)');
  }
  const times = annotationSchedule(scene.duration, scene.items);
  scene.items.forEach((item, index) => {
    if (typeof item.title !== 'string' || !item.title.trim() ||
        item.title.length > 12 || /[\r\n]/.test(item.title)) {
      fail(`items[${index}].title must be one nonempty line (max 12)`);
    }
    if (item.text !== undefined &&
        (typeof item.text !== 'string' || item.text.length > 40 || /[\r\n]/.test(item.text))) {
      fail(`items[${index}].text must be one line (max 40)`);
    }
    for (const key of ['x', 'y']) {
      if (!isFiniteNumber(item[key]) || item[key] < 0 || item[key] > 1) {
        fail(`items[${index}].${key} must be a number from 0 to 1`);
      }
    }
  });
  return times;
}

function layoutCards(count) {
  const dense = count === 5;
  const height = dense ? 59 : 62;
  const gap = dense ? 4 : 12;
  const total = count * height + (count - 1) * gap;
  const top = MEDIA.y + (MEDIA.h - total) / 2;
  return {
    height,
    cards: Array.from({length: count}, (_, index) => {
      const cardTop = top + index * (height + gap);
      return {top: cardTop, center: cardTop + height / 2};
    })
  };
}

function cardPosition(top, height) {
  return `left:${pct(LIST.x, W)}%;top:${pct(top, H)}%;width:${pct(LIST.w, W)}%;height:${pct(height, H)}%`;
}

export function render(scene, context) {
  const times = validateScene(scene);
  if (!context || typeof context.cue !== 'function' || !isFiniteNumber(context.time)) {
    fail('render context with time and cue() is required');
  }
  const {items} = scene;
  const time = context.time;
  const cues = times.map(at => context.cue({at, duration: CUE_DURATION, preset: 'fade-in'}));
  let activeIndex = -1;
  cues.forEach((cue, index) => {
    if (time >= cue.at) activeIndex = index;
  });
  const revealed = cues.filter(cue => time >= cue.at).length;
  const phase = activeIndex < 0 ? 'idle' : revealed === items.length ? 'complete' : 'revealing';
  const stateAt = index => index === activeIndex ? 'active' : index < activeIndex ? 'past' : 'pending';
  const geometry = layoutCards(items.length);

  const leaders = items.map((item, index) => {
    const state = stateAt(index);
    const cue = cues[index];
    const progress = Math.min(1, Math.max(0, isFiniteNumber(cue.progress) ? cue.progress : 0));
    const opacity = state === 'pending' ? 0 : state === 'active' ? .25 + .75 * progress : .42;
    const scale = state === 'active' ? .82 + .18 * progress : 1;
    const x = item.x * MEDIA.w;
    const y = MEDIA.y + item.y * MEDIA.h;
    const lane = MEDIA.w + 6 + (index % 3) * 5;
    const card = geometry.cards[index];
    const path = `M ${coord(x)} ${coord(y)} H ${lane} V ${coord(card.center)} H ${LIST.x}`;
    return `<path class="va-annotated-leader" data-annotation-index="${index}" data-state="${state}" d="${path}" opacity="${coord(opacity)}"/>` +
      `<g class="va-annotated-anchor" data-annotation-index="${index}" data-state="${state}" opacity="${coord(opacity)}" transform="translate(${coord(x)} ${coord(y)}) scale(${coord(scale)})"><circle class="va-annotated-anchor-ring" r="5.4"/><circle class="va-annotated-anchor-dot" r="2.1"/></g>`;
  }).join('');

  const cards = items.map((item, index) => {
    const state = stateAt(index);
    const style = cardPosition(geometry.cards[index].top, geometry.height);
    return `<div class="va-annotated-card" role="listitem" data-annotation-index="${index}" data-state="${state}"${state === 'active' ? ' aria-current="true"' : ''} style="${style}">` +
      `<h5 class="va-annotated-title">${itemIcon(item, {size: 14})}<span class="va-annotated-title-text">${esc(item.title)}</span></h5>` +
      (item.text ? `<p class="va-annotated-text">${esc(item.text)}</p>` : '') +
      '</div>';
  }).join('');

  const mediaStyle = `left:${pct(MEDIA.x, W)}%;top:${pct(MEDIA.y, H)}%;width:${pct(MEDIA.w, W)}%;height:${pct(MEDIA.h, H)}%`;
  return `${css}<div class="va-annotated-figure" role="group" aria-label="图像引线标注" data-annotated-count="${items.length}" data-annotated-active="${activeIndex}" data-annotated-revealed="${revealed}" data-annotated-phase="${phase}">` +
    `<figure class="va-annotated-media" style="${mediaStyle}"><img src="${esc(scene.image)}" alt="${esc(scene.imageAlt ?? '')}" decoding="sync" loading="eager" draggable="false"></figure>` +
    `<svg class="va-annotated-leaders" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${leaders}</svg>` +
    `<div class="va-annotated-list" role="list" aria-label="标注列表">${cards}</div>` +
    '</div>';
}
