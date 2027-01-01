import {esc} from '../core/html.js';

/**
 * annotated-figure — optional extension strip (rendered below the main figure).
 *
 * scene.extension.type : 'trace' | 'zoom' | 'annotated-figure'
 * Fields (all optional):
 *   points   [[x,y], ...] or [{x,y}, ...]   sampled curve, in data coordinates
 *   markers  [{x,y,label,note,value}, ...]  up to 4 local readouts (same coordinates)
 *   label    curve label
 *   xLabel   default 'x'      yLabel default 'y'      unit default ''
 *   window   magnifier window as a fraction of the x span, 0.15–0.9 (default 0.5)
 *
 * Without points a clearly labelled sample curve is used. The strip traces the
 * curve up to context.time/duration, steps the active marker, and shows a
 * same-coordinate magnifier plus numeric readout. It never reads scene.image.
 */

const TYPES = new Set(['annotated-figure', 'trace', 'zoom']);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const num = (value, fallback) => finite(value) ? value : fallback;

function fmt(value, digits = 3) {
  if (!finite(value)) return '—';
  if (value !== 0 && Math.abs(value) < 1e-3) return value.toExponential(2);
  return String(Number(value.toFixed(digits)));
}

function toPoint(raw) {
  if (Array.isArray(raw) && raw.length >= 2) {
    const x = Number(raw[0]), y = Number(raw[1]);
    return finite(x) && finite(y) ? {x, y} : null;
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const x = Number(raw.x), y = Number(raw.y);
    return finite(x) && finite(y) ? {x, y} : null;
  }
  return null;
}

function sampleCurve() {
  const points = Array.from({length: 25}, (_, index) => {
    const x = index / 24;
    const y = 0.16 + 0.64 * (1 - Math.exp(-3.1 * x)) - 0.1 * Math.sin(x * Math.PI * 1.7);
    return {x, y};
  });
  return {
    points,
    markers: [
      {x: points[4].x, y: points[4].y, label: 'A', note: '起始段'},
      {x: points[13].x, y: points[13].y, label: 'B', note: '斜率变化'},
      {x: points[21].x, y: points[21].y, label: 'C', note: '接近平台'}
    ]
  };
}

function autoMarkers(points) {
  if (points.length < 2) return [];
  return [0.2, 0.5, 0.82].map((fraction, index) => {
    const at = Math.round(fraction * (points.length - 1));
    return {x: points[at].x, y: points[at].y, label: `P${index + 1}`, note: ''};
  });
}

function partial(points, fraction) {
  if (!points.length || fraction <= 0) return [];
  const position = clamp(fraction, 0, 1) * (points.length - 1);
  const last = Math.floor(position);
  const out = points.slice(0, last + 1);
  if (last < points.length - 1) {
    const t = position - last;
    out.push({
      x: points[last].x + (points[last + 1].x - points[last].x) * t,
      y: points[last].y + (points[last + 1].y - points[last].y) * t
    });
  }
  return out;
}

const W = 240, H = 72, PAD_X = 9, PAD_Y = 8;
const round = value => Math.round(value * 100) / 100;

const css = `<style>
.va-ext-fig{box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.5fr) minmax(0,.95fr);gap:10px;flex:none;width:100%;height:120px;max-height:100%;padding:7px 11px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid var(--va-accent);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:11px/1.25 system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}
.va-ext-fig *,.va-ext-fig *::before,.va-ext-fig *::after{box-sizing:border-box}
.va-ext-fig .va-ext-fig-pane{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden}
.va-ext-fig .va-ext-fig-cap{display:flex;align-items:center;gap:6px;flex:none;height:15px;min-width:0;color:var(--va-muted);font-size:10px;font-weight:650;line-height:1;white-space:nowrap}
.va-ext-fig .va-ext-fig-cap b{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-ink);font-weight:700}
.va-ext-fig .va-ext-fig-cap span{margin-left:auto;flex:none;color:var(--va-accent);font:700 10px/1 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-fig .va-ext-fig-tag{flex:none;padding:2px 4px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:600;line-height:1}
.va-ext-fig .va-ext-fig-svg{display:block;flex:1 1 auto;width:100%;min-height:0;overflow:hidden}
.va-ext-fig .va-ext-fig-grid{stroke:var(--va-rule);stroke-width:1;fill:none;opacity:.5}
.va-ext-fig .va-ext-fig-ghost{fill:none;stroke:var(--va-muted);stroke-width:1.2;stroke-dasharray:3 3;stroke-linecap:round;stroke-linejoin:round;opacity:.6;vector-effect:non-scaling-stroke}
.va-ext-fig .va-ext-fig-line{fill:none;stroke:var(--va-accent);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.va-ext-fig .va-ext-fig-cursor{fill:var(--va-accent)}
.va-ext-fig .va-ext-fig-marker{fill:var(--va-paper);stroke:var(--va-muted);stroke-width:1.4;vector-effect:non-scaling-stroke}
.va-ext-fig .va-ext-fig-marker[data-state=past]{fill:var(--va-accent);stroke:var(--va-accent)}
.va-ext-fig .va-ext-fig-marker[data-state=active]{fill:var(--va-accent);stroke:var(--va-accent)}
.va-ext-fig .va-ext-fig-ring{fill:none;stroke:var(--va-accent);stroke-width:1.2;opacity:.7;vector-effect:non-scaling-stroke}
.va-ext-fig .va-ext-fig-cross{stroke:var(--va-accent);stroke-width:1;stroke-dasharray:2 3;opacity:.55;vector-effect:non-scaling-stroke}
.va-ext-fig .va-ext-fig-read{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;min-height:0;overflow:hidden}
.va-ext-fig .va-ext-fig-kicker{display:flex;align-items:center;gap:6px;color:var(--va-accent);font-size:10px;font-weight:750;letter-spacing:.06em;line-height:1.2;white-space:nowrap}
.va-ext-fig .va-ext-fig-step{margin-left:auto;color:var(--va-muted);font:600 10px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:0;font-variant-numeric:tabular-nums}
.va-ext-fig .va-ext-fig-label{display:flex;align-items:center;gap:5px;min-width:0;font-size:13px;font-weight:750;line-height:1.25}
.va-ext-fig .va-ext-fig-label b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-ext-fig .va-ext-fig-values{display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 10px;color:var(--va-muted);font:600 10.5px/1.25 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-ext-fig .va-ext-fig-values b{color:var(--va-ink);font-size:14px;font-weight:750}
.va-ext-fig .va-ext-fig-note{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:10.5px;line-height:1.25}
</style>`;

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || !TYPES.has(ext.type)) return '';

  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  const rawPoints = Array.isArray(ext.points) ? ext.points.map(toPoint).filter(Boolean).slice(0, 400) : [];
  const sample = rawPoints.length < 2;
  let points = sample ? sampleCurve().points : rawPoints;

  const rawMarkers = Array.isArray(ext.markers) ? ext.markers : [];
  let markers = rawMarkers.map((raw, index) => {
    if (!raw || typeof raw !== 'object') return null;
    const point = toPoint(raw);
    if (!point) return null;
    return {
      x: point.x,
      y: point.y,
      label: typeof raw.label === 'string' && raw.label.trim() ? raw.label : `M${index + 1}`,
      note: typeof raw.note === 'string' ? raw.note : '',
      value: (typeof raw.value === 'number' && Number.isFinite(raw.value)) || typeof raw.value === 'string' ? raw.value : null
    };
  }).filter(Boolean).slice(0, 4);
  if (!markers.length) markers = sample ? sampleCurve().markers : autoMarkers(points);
  if (!markers.length) return '';
  points = points.slice(0, 400);

  // Data range covers the curve and every marker, so a readout is never clipped.
  const xs = points.concat(markers).map(point => point.x);
  const ys = points.concat(markers).map(point => point.y);
  let minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  if (!(maxX - minX > 0)) { minX -= .5; maxX += .5; }
  if (!(maxY - minY > 0)) { minY -= .5; maxY += .5; }
  const padX = (maxX - minX) * .04, padY = (maxY - minY) * .08;
  minX -= padX; maxX += padX; minY -= padY; maxY += padY;

  const xAt = value => PAD_X + (value - minX) / (maxX - minX) * (W - PAD_X * 2);
  const yAt = value => PAD_Y + (1 - (value - minY) / (maxY - minY)) * (H - PAD_Y * 2);
  const toPx = point => ({x: xAt(point.x), y: yAt(point.y)});
  const pixelPoints = points.map(toPx);
  const pixelMarkers = markers.map(item => {
    const pixel = toPx(item);
    return {...item, px: pixel.x, py: pixel.y};
  });

  const pathOf = list => list.length
    ? list.map((point, index) => `${index ? 'L' : 'M'}${round(point.x)} ${round(point.y)}`).join(' ')
    : '';
  const fullPath = pathOf(pixelPoints);
  const traced = partial(pixelPoints, progress);
  const tracePath = pathOf(traced);
  const traceEnd = traced.length ? traced[traced.length - 1] : null;

  const activeIndex = Math.min(markers.length - 1, Math.floor(progress * markers.length));
  const active = pixelMarkers[activeIndex];
  const state = progress >= 1 ? 'complete' : progress <= 0 ? 'idle' : 'tracing';

  const grid = [
    ...[.25, .5, .75].map(fraction => `<line class="va-ext-fig-grid" x1="${round(W * fraction)}" y1="0" x2="${round(W * fraction)}" y2="${H}"/>`),
    ...[1 / 3, 2 / 3].map(fraction => `<line class="va-ext-fig-grid" x1="0" y1="${round(H * fraction)}" x2="${W}" y2="${round(H * fraction)}"/>`)
  ].join('');

  const markMarkup = pixelMarkers.map((marker, index) => {
    const markState = index === activeIndex ? 'active' : index < activeIndex ? 'past' : 'pending';
    return `<circle class="va-ext-fig-marker" cx="${round(marker.px)}" cy="${round(marker.py)}" r="2.3" data-state="${markState}"/>` +
      (index === activeIndex ? `<circle class="va-ext-fig-ring" cx="${round(marker.px)}" cy="${round(marker.py)}" r="5.2"/>` : '');
  }).join('');

  const windowFraction = clamp(num(ext.window, .5), .15, .9);
  const innerW = W - PAD_X * 2;
  const winW = Math.max(6, innerW * windowFraction);
  const zoom = innerW / winW;
  const winX = clamp(active.px - winW / 2, 0, W - winW);
  const zoomViewBox = `${round(winX)} 0 ${round(winW)} ${H}`;
  const zoomMarker = `<circle class="va-ext-fig-marker" cx="${round(active.px)}" cy="${round(active.py)}" r="${round(Math.max(.8, 2.3 / zoom * 1.6))}" data-state="active"/>` +
    `<line class="va-ext-fig-cross" x1="${round(active.px)}" y1="0" x2="${round(active.px)}" y2="${H}"/>` +
    `<line class="va-ext-fig-cross" x1="${round(winX)}" y1="${round(active.py)}" x2="${round(winX + winW)}" y2="${round(active.py)}"/>`;

  const label = typeof ext.label === 'string' && ext.label.trim() ? ext.label.trim() : '响应曲线';
  const xLabel = typeof ext.xLabel === 'string' && ext.xLabel.trim() ? ext.xLabel.trim() : 'x';
  const yLabel = typeof ext.yLabel === 'string' && ext.yLabel.trim() ? ext.yLabel.trim() : 'y';
  const unit = typeof ext.unit === 'string' ? ext.unit.trim() : '';
  const sampleTag = sample ? '<span class="va-ext-fig-tag">示例数据</span>' : '';
  const markerValue = active.value == null ? '' : `值 ${String(active.value)}`;
  const note = [markerValue, active.note].filter(Boolean).join(' · ');

  return css +
    `<div class="va-ext-fig" role="group" aria-label="曲线描迹、局部放大与读数" data-ext-type="${esc(ext.type)}" data-ext-active="${activeIndex}" data-ext-state="${state}">` +
      `<div class="va-ext-fig-pane">` +
        `<div class="va-ext-fig-cap"><b title="${esc(label)}">${esc(label)}</b>${sampleTag}<span>描迹 ${Math.round(progress * 100)}%</span></div>` +
        `<svg class="va-ext-fig-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="原坐标系曲线描迹">${grid}` +
          `<path class="va-ext-fig-ghost" d="${fullPath}"/>` +
          (tracePath ? `<path class="va-ext-fig-line" d="${tracePath}"/>` : '') +
          (traceEnd ? `<circle class="va-ext-fig-cursor" cx="${round(traceEnd.x)}" cy="${round(traceEnd.y)}" r="2.6"/>` : '') +
          markMarkup +
        `</svg>` +
      `</div>` +
      `<div class="va-ext-fig-pane">` +
        `<div class="va-ext-fig-cap"><span>同坐标放大</span><b>×${fmt(zoom, 1)}</b></div>` +
        `<svg class="va-ext-fig-svg" viewBox="${zoomViewBox}" role="img" aria-label="活动标记附近的同坐标系局部放大">${grid}` +
          `<path class="va-ext-fig-ghost" d="${fullPath}"/>` +
          (tracePath ? `<path class="va-ext-fig-line" d="${tracePath}"/>` : '') +
          zoomMarker +
        `</svg>` +
      `</div>` +
      `<div class="va-ext-fig-read">` +
        `<div class="va-ext-fig-kicker">局部读数<span class="va-ext-fig-step">${activeIndex + 1} / ${markers.length}</span></div>` +
        `<div class="va-ext-fig-label"><b title="${esc(active.label)}">${esc(active.label)}</b></div>` +
        `<div class="va-ext-fig-values"><span>${esc(xLabel)} <b>${fmt(active.x)}</b></span><span>${esc(yLabel)} <b>${fmt(active.y)}</b>${unit ? ` ${esc(unit)}` : ''}</span></div>` +
        `<div class="va-ext-fig-note" title="${esc(note)}">${esc(note || label)}</div>` +
      `</div>` +
    `</div>`;
}
