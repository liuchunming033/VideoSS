// Optional extension layer for the `backprop-span` component.
// Supported scene.extension.type: "backprop-span"
//
// Fields (all optional):
//   variant: "mismatch" (default) | "drill".
//   at, cacheEnd, compareAt, compareEnd (or end for "drill"): seconds.
//   title, caption: header strings.
//   variant "mismatch":
//     layers [{name|label|title, cached|forward|forwardValue|value,
//              recomputed|backward|recomputedValue, divideByZero|zeroDivisor|forceNaN|nan,
//              op:"0 ÷ 0", divisor:0}] (up to 8 layers).
//     tolerance: numeric tolerance (default 1e-6). A mismatch becomes NaN; an explicit
//     divide-by-zero/0÷0 flag explains the common NaN cause "0 ÷ 0".
//   variant "drill":
//     tensors (or layers) [{name, shape:[dims], values:[...] | nested}] (up to 6 layers).
//     The strip steps through layers and probes every value while checking that the shape
//     stays unchanged.
//
// Missing arrays fall back to scene.items (titles and numeric fields when present), then to
// illustrative defaults. data-ext-source records which source was used. context.time alone
// drives the progression; a non-matching extension returns "".
import {esc} from '../core/html.js';

const TYPE = 'backprop-span';
const DEFAULT_MISMATCH = Object.freeze([
  {name: 'Embedding', cached: 0.84, recomputed: 0.84},
  {name: 'Attention', cached: 0.91, recomputed: 0.91},
  {name: 'FFN', cached: 0.77, recomputed: 0.77},
  {name: 'Head', cached: 0.63, recomputed: 0.63},
  {name: 'Norm', cached: 0, recomputed: 0, divideByZero: true}
]);
const DEFAULT_DRILL = Object.freeze([
  {name: 'Block 0', shape: [2, 3], values: [0.12, 0.48, -0.31, 0.92, 0.05, 0.67]},
  {name: 'Block 1', shape: [2, 3], values: [0.18, 0.41, -0.22, 0.88, 0.11, 0.72]},
  {name: 'Block 2', shape: [2, 3], values: [0.24, 0.35, -0.14, 0.81, 0.19, 0.76]}
]);

const CSS = `<style>
.va-ext-backprop{height:120px;max-height:100%;width:100%;min-width:0;box-sizing:border-box;flex:0 1 auto;min-height:0;padding:6px 10px 7px;display:flex;flex-direction:column;gap:5px;overflow:hidden;background:var(--va-paper);color:var(--va-ink);border:1px solid var(--va-rule);border-top:2px solid var(--va-accent);border-radius:3px;font:400 10.5px/1.25 system-ui,-apple-system,"Noto Sans CJK SC",sans-serif;text-align:left}
.va-ext-backprop *{box-sizing:border-box}
.va-ext-backprop-head{display:flex;align-items:baseline;gap:8px;flex:none;min-width:0;height:16px;overflow:hidden}
.va-ext-backprop-head>b{font-size:11px;font-weight:700;color:var(--va-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%}
.va-ext-backprop-caption{color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-size:9.5px}
.va-ext-backprop-headmeta{margin-left:auto;color:var(--va-muted);white-space:nowrap;flex:none;font-variant-numeric:tabular-nums;font-size:9.5px;display:flex;align-items:center;gap:5px}
.va-ext-backprop-nan{display:inline-block;padding:0 4px;border:1px solid var(--va-accent);border-radius:2px;color:var(--va-accent);background:var(--va-soft);font-weight:700;font-size:9.5px;line-height:1.25}
.va-ext-backprop-grid{display:grid;gap:4px;flex:1;min-height:0;min-width:0}
.va-ext-backprop-layer{min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:1px;border-left:1px solid var(--va-rule);padding:2px 5px;overflow:hidden}
.va-ext-backprop-layer[data-ext-state="active"]{background:var(--va-soft);border-left-color:var(--va-accent)}
.va-ext-backprop-layer[data-ext-state="cached"]{border-left-color:var(--va-secondary)}
.va-ext-backprop-layer[data-ext-state="done"]{border-left-color:var(--va-secondary)}
.va-ext-backprop-name{display:block;font-size:10px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-backprop-val{display:flex;align-items:baseline;justify-content:space-between;gap:4px;white-space:nowrap;font-variant-numeric:tabular-nums}
.va-ext-backprop-val i{font-style:normal;color:var(--va-muted);font-size:9px}
.va-ext-backprop-val em{font-style:normal;color:var(--va-ink);font-size:10px}
.va-ext-backprop-layer[data-ext-state="pending"] .va-ext-backprop-val em{color:var(--va-muted)}
.va-ext-backprop-result{display:flex;align-items:center;gap:4px;height:13px;white-space:nowrap;font-size:9.5px;color:var(--va-muted)}
.va-ext-backprop-result small{font-size:8.5px;color:var(--va-muted);font-weight:400}
.va-ext-backprop-eq{color:var(--va-secondary);font-weight:700}
.va-ext-backprop-drill{display:flex;flex-direction:column;gap:4px;flex:1;min-height:0;min-width:0}
.va-ext-backprop-strip{display:flex;gap:4px;flex:none;min-width:0;overflow:hidden}
.va-ext-backprop-chip{flex:1 1 0;min-width:0;padding:2px 5px;border:1px solid var(--va-rule);background:var(--va-paper);color:var(--va-muted);font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-backprop-chip i{font-style:normal;opacity:.75;font-variant-numeric:tabular-nums}
.va-ext-backprop-chip[data-ext-state="done"]{border-color:var(--va-secondary);color:var(--va-ink)}
.va-ext-backprop-chip[data-ext-state="active"]{border-color:var(--va-accent);background:var(--va-soft);color:var(--va-accent);font-weight:700}
.va-ext-backprop-tensor{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:3px;border-left:2px solid var(--va-secondary);padding-left:7px;overflow:hidden}
.va-ext-backprop-drillmeta{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap;font-size:9.5px;color:var(--va-muted);overflow:hidden}
.va-ext-backprop-shape{color:var(--va-accent);font-variant-numeric:tabular-nums;font-weight:700}
.va-ext-backprop-kept{padding:0 4px;border:1px solid var(--va-rule);border-radius:2px;font-size:8.5px;color:var(--va-muted)}
.va-ext-backprop-kept[data-ext-shape-kept="1"]{color:var(--va-secondary);border-color:var(--va-secondary)}
.va-ext-backprop-cells{display:flex;gap:3px;min-width:0;overflow:hidden}
.va-ext-backprop-cell{flex:1 1 0;min-width:0;text-align:center;padding:3px 2px;border:1px solid var(--va-rule);background:var(--va-soft);color:var(--va-ink);font-size:10px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-backprop-cell[data-ext-probe-active="1"]{border-color:var(--va-accent);background:var(--va-highlight);color:var(--va-ink);font-weight:700}
</style>`;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const clamp01 = value => clamp(value, 0, 1);
const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const str = (value, fallback) => value === undefined || value === null || value === '' ? fallback : String(value);
const first = (...values) => values.find(value => value !== undefined && value !== null);
const dec = (value, digits = 3) => Number.isFinite(value) ? value.toFixed(digits) : '0';
const durationOf = scene => {
  const value = Number(scene?.duration);
  return Number.isFinite(value) && value > 0 ? value : 10;
};
const timeOf = context => {
  const value = Number(context?.time);
  return Number.isFinite(value) ? Math.max(0, value) : 0;
};
const fixed = (value, digits = 3) => Number.isFinite(value) ? value.toFixed(digits) : '—';
const cellText = value => {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1000 || (abs > 0 && abs < 0.0001)) return value.toExponential(2);
  return String(Math.round(value * 1000) / 1000);
};
const pickNumber = (...values) => {
  for (const value of values) {
    if (value === undefined || value === null || value === '') continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};
const pickList = (...values) => values.find(value => Array.isArray(value) && value.length > 0) || null;

function sourceOf(base, usedDefault) {
  if (base === 'default') return 'default';
  return usedDefault ? 'mixed' : base;
}

function renderMismatch(ext, scene, time, duration) {
  const extLayers = pickList(ext.layers, ext.spans);
  const sceneItems = Array.isArray(scene.items) ? scene.items : [];
  const fromExt = Boolean(extLayers && extLayers.length);
  const fromItems = !fromExt && sceneItems.length > 0;
  const raw = fromExt ? extLayers : fromItems ? sceneItems : DEFAULT_MISMATCH;
  const base = fromExt ? 'extension' : fromItems ? 'items' : 'default';
  let usedDefault = base === 'default';
  const tolerance = Math.abs(num(ext.tolerance, 1e-6));
  const layers = raw.slice(0, 8).map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {};
    const fallback = DEFAULT_MISMATCH[index % DEFAULT_MISMATCH.length];
    let cached = pickNumber(item.cached, item.forward, item.forwardValue, item.value, item.a);
    let recomputed = pickNumber(item.recomputed, item.backward, item.recomputedValue, item.b, item.grad);
    if (cached === null) {
      cached = fallback.cached;
      usedDefault = true;
    }
    if (recomputed === null) {
      recomputed = fallback.recomputed;
      usedDefault = true;
    }
    const zeroDivide = item.divideByZero === true || item.zeroDivisor === true
      || item.forceNaN === true || item.nan === true || item.op === '0/0' || item.op === '0 ÷ 0'
      || (item.divisor !== undefined && item.divisor !== null && Number(item.divisor) === 0);
    const mismatch = zeroDivide || Math.abs(cached - recomputed) > tolerance
      || !Number.isFinite(cached) || !Number.isFinite(recomputed);
    return {
      name: str(first(item.name, item.label, item.title, item.layer), `层 ${index + 1}`),
      cached, recomputed, mismatch, zeroDivide, nan: mismatch
    };
  });
  const n = Math.max(1, layers.length);
  const at = num(ext.at, duration * 0.05);
  const cacheEnd = Math.max(at + 0.05, num(ext.cacheEnd, duration * 0.42));
  const compareAt = Math.max(cacheEnd, num(ext.compareAt, duration * 0.5));
  const compareEnd = Math.max(compareAt + 0.05, num(ext.compareEnd, duration * 0.92));
  const cacheStep = (cacheEnd - at) / n;
  const compareStep = (compareEnd - compareAt) / n;
  const cacheP = index => clamp01((time - (at + index * cacheStep)) / cacheStep);
  const compareP = index => clamp01((time - (compareAt + (n - 1 - index) * compareStep)) / compareStep);
  const phase = time < at ? 'waiting' : time < cacheEnd ? 'cache'
    : time < compareAt ? 'hold' : time < compareEnd ? 'compare' : 'done';
  let cachedRevealed = 0;
  let compared = 0;
  let active = -1;
  for (let index = 0; index < n; index++) {
    if (time >= at + index * cacheStep) cachedRevealed++;
    if (time >= compareAt + (n - 1 - index) * compareStep) compared++;
  }
  if (phase === 'cache') active = clamp(Math.floor((time - at) / cacheStep + 1e-9), 0, n - 1);
  else if (phase === 'compare') {
    const offset = Math.min(n - 1, Math.floor((time - compareAt) / compareStep + 1e-9));
    active = n - 1 - offset;
  }
  let mismatchesShown = 0;
  let nanShown = -1;
  let totalMismatches = 0;
  layers.forEach((layer, index) => {
    if (!layer.mismatch) return;
    totalMismatches++;
    if (compareP(index) > 0) {
      mismatchesShown++;
      if (nanShown < 0) nanShown = index;
    }
  });
  const columns = layers.map((layer, index) => {
    const cp = cacheP(index);
    const rp = compareP(index);
    let state = 'pending';
    if (cp > 0) state = phase === 'cache' && cp < 1 ? 'active' : rp <= 0 ? 'cached' : rp < 1 ? 'active' : 'done';
    const shownCached = cp > 0;
    const shownRecomputed = rp > 0;
    let result = '<span class="va-ext-backprop-hold">…</span>';
    if (rp > 0) {
      result = layer.mismatch
        ? `<span class="va-ext-backprop-nan">NaN</span><small>${layer.zeroDivide ? '0 ÷ 0' : '失配'}</small>`
        : '<span class="va-ext-backprop-eq">=</span>';
    }
    return `<div class="va-ext-backprop-layer" data-ext-layer="${index}" data-ext-state="${state}"` +
      ` data-ext-mismatch="${layer.mismatch ? 1 : 0}" data-ext-nan="${layer.nan ? 1 : 0}"` +
      ` data-ext-cached="${esc(String(layer.cached))}" data-ext-recomputed="${esc(String(layer.recomputed))}"` +
      ` style="opacity:${dec(0.35 + 0.65 * Math.max(cp, rp), 2)}">` +
      `<span class="va-ext-backprop-name" title="${esc(layer.name)}">${esc(layer.name)}</span>` +
      `<span class="va-ext-backprop-val"><i>缓存</i><em>${shownCached ? fixed(layer.cached) : '·'}</em></span>` +
      `<span class="va-ext-backprop-val"><i>重算</i><em>${shownRecomputed ? fixed(layer.recomputed) : '·'}</em></span>` +
      `<span class="va-ext-backprop-result">${result}</span></div>`;
  }).join('');
  const status = phase === 'waiting' ? '等待前向缓存'
    : phase === 'cache' ? `缓存 ${cachedRevealed}/${n}`
    : phase === 'hold' ? '待反向重算'
    : phase === 'compare' ? `对照 ${compared}/${n}`
    : totalMismatches > 0 ? `失配 ${totalMismatches}` : '全部一致';
  const nanMeta = nanShown >= 0 ? '<span class="va-ext-backprop-nan" data-ext-nan-visible="1">NaN</span>' : '';
  const caption = ext.caption ? `<span class="va-ext-backprop-caption">${esc(ext.caption)}</span>` : '';
  const rootAttrs = `data-ext-variant="mismatch" data-ext-phase="${phase}" data-ext-source="${sourceOf(base, usedDefault)}"` +
    ` data-ext-total="${n}" data-ext-revealed="${cachedRevealed}" data-ext-compared="${compared}"` +
    ` data-ext-active="${active}" data-ext-mismatches="${mismatchesShown}"` +
    ` data-ext-total-mismatches="${totalMismatches}" data-ext-nan="${nanShown}"`;
  return CSS + `<div class="va-ext-backprop" data-ext-type="${TYPE}" ${rootAttrs}>` +
    `<div class="va-ext-backprop-head"><b>${esc(str(ext.title, '前向缓存 vs 反向重算'))}</b>${caption}` +
    `<span class="va-ext-backprop-headmeta">${nanMeta}<span>${esc(status)}</span></span></div>` +
    `<div class="va-ext-backprop-grid" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${columns}</div></div>`;
}

function flattenValues(value, limit = 8) {
  const output = [];
  const visit = current => {
    if (output.length >= limit) return;
    if (Array.isArray(current)) {
      current.forEach(item => visit(item));
      return;
    }
    if (typeof current === 'number' && Number.isFinite(current)) {
      output.push(current);
      return;
    }
    if (typeof current === 'string' && current.trim() !== '' && Number.isFinite(Number(current))) {
      output.push(Number(current));
    }
  };
  visit(value);
  return output.slice(0, limit);
}

function shapeParts(value) {
  if (Array.isArray(value)) {
    return value.map(Number).filter(size => Number.isFinite(size) && size > 0).map(size => Math.trunc(size));
  }
  if (typeof value === 'string') {
    const matches = value.match(/\d+/g);
    return matches ? matches.map(Number).filter(size => size > 0) : [];
  }
  return [];
}

function shapeLabel(raw, parts) {
  if (Array.isArray(raw)) return parts.length > 0 ? '[' + parts.join(', ') + ']' : '—';
  if (typeof raw === 'string' && raw.trim() !== '') return raw.trim().slice(0, 24);
  return parts.length > 0 ? '[' + parts.join(', ') + ']' : '—';
}

function probePath(parts, probe) {
  if (!parts.length) return `[${probe}]`;
  const indices = [];
  let remaining = Math.max(0, probe);
  for (let dimension = parts.length - 1; dimension >= 0; dimension--) {
    indices.unshift(remaining % Math.max(1, parts[dimension]));
    remaining = Math.floor(remaining / Math.max(1, parts[dimension]));
  }
  return indices.map(index => `[${index}]`).join('');
}

function renderDrill(ext, scene, time, duration) {
  const extLayers = pickList(ext.tensors, ext.layers);
  const sceneItems = Array.isArray(scene.items) ? scene.items : [];
  const fromExt = Boolean(extLayers && extLayers.length);
  const fromItems = !fromExt && sceneItems.length > 0;
  const raw = fromExt ? extLayers : fromItems ? sceneItems : DEFAULT_DRILL;
  const base = fromExt ? 'extension' : fromItems ? 'items' : 'default';
  let usedDefault = base === 'default';
  const layers = raw.slice(0, 6).map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {};
    const fallback = DEFAULT_DRILL[index % DEFAULT_DRILL.length];
    let shapeRaw = first(item.shape, item.dims, item.dimensions);
    let parts = shapeParts(shapeRaw);
    if (shapeRaw === undefined || shapeRaw === null) {
      shapeRaw = fallback.shape;
      parts = fallback.shape.slice();
      usedDefault = true;
    }
    let values = flattenValues(first(item.values, item.data, item.tensor));
    if (values.length === 0) {
      values = fallback.values.slice();
      usedDefault = true;
    }
    const shape = shapeLabel(shapeRaw, parts);
    return {
      name: str(first(item.name, item.label, item.title, item.layer), `层 ${index + 1}`),
      shape, parts, shapeKey: parts.length > 0 ? parts.join('x') : shape, values
    };
  });
  const n = Math.max(1, layers.length);
  const firstLayer = layers[0];
  const shapeDefined = layers.every(layer => layer.shape !== '—');
  const shapeKept = shapeDefined && layers.every(layer => layer.shapeKey === firstLayer.shapeKey);
  const at = num(ext.at, duration * 0.06);
  const end = Math.max(at + 0.05, num(ext.end, duration * 0.92));
  const weights = layers.map(layer => Math.max(1, layer.values.length));
  const totalSteps = weights.reduce((sum, weight) => sum + weight, 0);
  const progress = clamp01((time - at) / Math.max(0.01, end - at));
  const phase = time < at ? 'waiting' : time >= end ? 'done' : 'drill';
  let stepIndex = -1;
  let activeLayer = -1;
  let probe = -1;
  if (phase !== 'waiting') {
    stepIndex = phase === 'done' ? totalSteps - 1
      : Math.min(totalSteps - 1, Math.max(0, Math.floor(progress * totalSteps)));
    let offset = 0;
    for (let index = 0; index < n; index++) {
      if (stepIndex < offset + weights[index]) {
        activeLayer = index;
        probe = stepIndex - offset;
        break;
      }
      offset += weights[index];
    }
    if (activeLayer < 0) {
      activeLayer = n - 1;
      probe = weights[n - 1] - 1;
      stepIndex = totalSteps - 1;
    }
  }
  const shownLayer = layers[activeLayer >= 0 ? activeLayer : 0];
  const shownValues = shownLayer.values;
  const path = activeLayer >= 0 ? probePath(shownLayer.parts, probe) : '—';
  const strip = layers.map((layer, index) => {
    const state = phase === 'waiting' ? 'pending'
      : phase === 'done' ? 'done' : index < activeLayer ? 'done' : index === activeLayer ? 'active' : 'pending';
    return `<span class="va-ext-backprop-chip" data-ext-layer-chip="${index}" data-ext-state="${state}"` +
      ` title="${esc(layer.name + ' ' + layer.shape)}">${esc(layer.name)} <i>${esc(layer.shape)}</i></span>`;
  }).join('');
  const cells = shownValues.map((value, index) => {
    const active = phase === 'drill' && activeLayer >= 0 && index === probe;
    return `<span class="va-ext-backprop-cell" data-ext-cell="${index}" data-ext-value="${esc(String(value))}"` +
      ` data-ext-probe-active="${active ? 1 : 0}">${esc(cellText(value))}</span>`;
  }).join('') || '<span class="va-ext-backprop-cell">—</span>';
  const status = phase === 'waiting' ? '等待下钻'
    : phase === 'done' ? `下钻完成 · ${n} 层`
    : `层 ${activeLayer + 1}/${n} · 探针 ${probe + 1}/${Math.max(1, shownValues.length)}`;
  const caption = ext.caption ? `<span class="va-ext-backprop-caption">${esc(ext.caption)}</span>` : '';
  const rootAttrs = `data-ext-variant="drill" data-ext-phase="${phase}" data-ext-source="${sourceOf(base, usedDefault)}"` +
    ` data-ext-total="${n}" data-ext-layer="${activeLayer}" data-ext-probe="${probe}"` +
    ` data-ext-step="${stepIndex}" data-ext-total-steps="${totalSteps}"` +
    ` data-ext-shape-kept="${shapeKept ? 1 : 0}" data-ext-shape="${esc(shownLayer.shape)}"` +
    ` data-ext-active="${activeLayer}"`;
  return CSS + `<div class="va-ext-backprop" data-ext-type="${TYPE}" ${rootAttrs}>` +
    `<div class="va-ext-backprop-head"><b>${esc(str(ext.title, '形状不变 · 逐层下钻'))}</b>${caption}` +
    `<span class="va-ext-backprop-headmeta">${esc(status)}</span></div>` +
    `<div class="va-ext-backprop-drill"><div class="va-ext-backprop-strip">${strip}</div>` +
    `<div class="va-ext-backprop-tensor"><div class="va-ext-backprop-drillmeta">` +
    `<span class="va-ext-backprop-shape">shape ${esc(shownLayer.shape)}</span>` +
    `<span class="va-ext-backprop-kept" data-ext-shape-kept="${shapeKept ? 1 : 0}">${shapeKept ? '形状不变' : '形状有变/未标'}</span>` +
    `<span>路径 ${esc(path)}</span></div><div class="va-ext-backprop-cells">${cells}</div></div></div></div>`;
}

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || Array.isArray(ext) || ext.type !== TYPE) return '';
  const safeScene = scene || {};
  const time = timeOf(context);
  const duration = durationOf(safeScene);
  const variant = str(ext.variant, 'mismatch').toLowerCase();
  if (variant === 'drill') return renderDrill(ext, safeScene, time, duration);
  return renderMismatch(ext, safeScene, time, duration);
}
