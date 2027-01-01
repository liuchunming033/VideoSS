import {esc} from '../core/html.js';

/**
 * denoise-steps — optional extension strip (rendered below the main denoise step).
 *
 * scene.extension.type : 'dual-track' | 'guidance' | 'denoise-steps' | 'denoise'
 * Fields (all optional):
 *   tracks|predictions  [{label, values:number[]}] (first two tracks are drawn)
 *   uncond, cond        two number arrays instead of tracks
 *   uncondLabel, condLabel
 *   timestep|t|step     same denoising timestep shown in the strip
 *   guidance|scale|cfg  guidance strength, default 7.5
 *
 * The strip draws both predictions of one timestep, fills and outlines their
 * difference |Δ|, and shows a guidance-strength meter. It does not read images.
 * Missing or incomplete tracks fall back to a labelled deterministic sample.
 */

const TYPES = new Set(['dual-track', 'guidance', 'denoise-steps', 'denoise']);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const text = value => typeof value === 'string' ? value : finite(value) ? String(value) : '';

function clean(value, fallback, limit) {
  const result = text(value).trim();
  return result ? result.slice(0, limit) : fallback;
}

function fmt(value, digits = 2) {
  if (!finite(value)) return '—';
  if (value !== 0 && Math.abs(value) < 1e-3) return value.toExponential(1);
  return String(Number(value.toFixed(digits)));
}

function normalizeTrack(raw, index) {
  if (Array.isArray(raw)) {
    const values = raw.map(Number).filter(Number.isFinite).slice(0, 60);
    return values.length >= 2 ? {label: `预测 ${index + 1}`, values} : null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const values = (Array.isArray(raw.values) ? raw.values : []).map(Number).filter(Number.isFinite).slice(0, 60);
  if (values.length < 2) return null;
  return {
    label: clean(raw.label ?? raw.name ?? raw.title ?? raw.role, `预测 ${index + 1}`, 28),
    values
  };
}

function sampleTracks() {
  const count = 29;
  const uncond = [], cond = [];
  for (let index = 0; index < count; index++) {
    const base = 0.55 * Math.sin(index * 0.34) + 0.18 * Math.cos(index * 0.13);
    const delta = 0.32 * Math.sin(index * 0.52 + 0.4) + (index / (count - 1) - 0.5) * 0.45;
    uncond.push(base);
    cond.push(base + delta);
  }
  return [
    {label: '无条件预测 ε_u', values: uncond},
    {label: '条件预测 ε_c', values: cond}
  ];
}

function getTracks(ext) {
  let raw = Array.isArray(ext.tracks) ? ext.tracks : Array.isArray(ext.predictions) ? ext.predictions : null;
  let tracks = [];
  if (raw) {
    tracks = raw.slice(0, 2).map(normalizeTrack).filter(Boolean);
  } else if (Array.isArray(ext.uncond) && Array.isArray(ext.cond)) {
    const first = normalizeTrack(ext.uncond, 0);
    const second = normalizeTrack(ext.cond, 1);
    if (first) first.label = clean(ext.uncondLabel, '无条件预测 ε_u', 28);
    if (second) second.label = clean(ext.condLabel, '条件预测 ε_c', 28);
    tracks = [first, second].filter(Boolean);
  }
  if (tracks.length < 2) return {tracks: sampleTracks(), sample: true};
  const length = Math.min(tracks[0].values.length, tracks[1].values.length);
  return {
    tracks: [
      {label: tracks[0].label, values: tracks[0].values.slice(0, length)},
      {label: tracks[1].label, values: tracks[1].values.slice(0, length)}
    ],
    sample: false
  };
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function seriesPath(values, xAt, yAt, fraction) {
  if (!values.length || fraction <= 0) return '';
  const position = clamp(fraction, 0, 1) * (values.length - 1);
  const last = Math.floor(position);
  const points = [];
  for (let index = 0; index <= last; index++) points.push([xAt(index), yAt(values[index])]);
  if (last < values.length - 1) {
    const t = position - last;
    points.push([xAt(last + t), yAt(values[last] + (values[last + 1] - values[last]) * t)]);
  }
  return points.map((point, index) => `${index ? 'L' : 'M'}${round(point[0])} ${round(point[1])}`).join(' ');
}

const W = 320, H = 92, PLOT_X = 6, PLOT_TOP = 6, PLOT_BOTTOM = 58;
const DIFF_TOP = 70, DIFF_BOTTOM = 88;

const css = `<style>
.va-ext-dn{box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:12px;flex:none;width:100%;height:120px;max-height:100%;padding:7px 11px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid var(--va-accent);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:11px/1.25 system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}
.va-ext-dn *,.va-ext-dn *::before,.va-ext-dn *::after{box-sizing:border-box}
.va-ext-dn .va-ext-dn-chart{position:relative;min-width:0;min-height:0;overflow:hidden;border-right:1px solid var(--va-rule);padding-right:10px}
.va-ext-dn .va-ext-dn-svg{display:block;width:100%;height:100%;overflow:hidden}
.va-ext-dn .va-ext-dn-grid{stroke:var(--va-rule);stroke-width:1;opacity:.55}
.va-ext-dn .va-ext-dn-ghost{fill:none;stroke-width:1.2;stroke-dasharray:3 3;opacity:.34;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.va-ext-dn .va-ext-dn-ghost-a{stroke:var(--va-accent)}
.va-ext-dn .va-ext-dn-ghost-b{stroke:var(--va-ink)}
.va-ext-dn .va-ext-dn-line{fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.va-ext-dn .va-ext-dn-line-a{stroke:var(--va-accent)}
.va-ext-dn .va-ext-dn-line-b{stroke:var(--va-ink)}
.va-ext-dn .va-ext-dn-delta{fill:var(--va-accent);stroke:none}
.va-ext-dn .va-ext-dn-diff{fill:none;stroke:var(--va-accent);stroke-width:1.7;stroke-dasharray:3 2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.va-ext-dn .va-ext-dn-diff-base{stroke:var(--va-rule);stroke-width:1}
.va-ext-dn .va-ext-dn-axis-label{fill:var(--va-muted);font:600 7px/1 system-ui,sans-serif;letter-spacing:.04em}
.va-ext-dn .va-ext-dn-side{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;min-height:0;overflow:hidden}
.va-ext-dn .va-ext-dn-head{display:flex;align-items:center;gap:6px;flex:none;min-width:0;white-space:nowrap}
.va-ext-dn .va-ext-dn-kicker{flex:none;color:var(--va-accent);font-size:10px;font-weight:750;letter-spacing:.05em;line-height:1.2}
.va-ext-dn .va-ext-dn-tag{flex:none;padding:2px 4px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:600;line-height:1}
.va-ext-dn .va-ext-dn-meta{display:flex;align-items:baseline;gap:7px;flex:none;min-width:0;color:var(--va-muted);font-size:10px;line-height:1.25;white-space:nowrap}
.va-ext-dn .va-ext-dn-step b{color:var(--va-ink);font:750 11px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-dn .va-ext-dn-phase{margin-left:auto;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font-weight:700}
.va-ext-dn .va-ext-dn-legend{display:flex;flex-direction:column;gap:1px;flex:none;min-width:0;overflow:hidden}
.va-ext-dn .va-ext-dn-legend-item{display:flex;align-items:center;gap:5px;min-width:0;color:var(--va-muted);font-size:10px;line-height:1.3;white-space:nowrap}
.va-ext-dn .va-ext-dn-legend-item span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-ext-dn .va-ext-dn-swatch{flex:none;display:block;width:14px;height:0;border-top:2px solid var(--va-accent)}
.va-ext-dn .va-ext-dn-swatch-b{border-top-color:var(--va-ink);border-top-style:dashed}
.va-ext-dn .va-ext-dn-guide{display:flex;flex-direction:column;gap:2px;flex:none;min-width:0;margin-top:2px;overflow:hidden}
.va-ext-dn .va-ext-dn-guide-label{display:flex;align-items:baseline;gap:5px;color:var(--va-muted);font-size:10px;line-height:1.2;white-space:nowrap}
.va-ext-dn .va-ext-dn-guide-label b{color:var(--va-ink);font:750 12px/1.1 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-ext-dn .va-ext-dn-guide-track{display:block;height:5px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper))}
.va-ext-dn .va-ext-dn-guide-track i{display:block;height:100%;border-radius:2px;background:var(--va-accent)}
.va-ext-dn .va-ext-dn-eq{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font:600 9px/1.25 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.01em}
</style>`;

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || !TYPES.has(ext.type)) return '';

  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  const {tracks, sample} = getTracks(ext);
  const [first, second] = tracks;
  const count = first.values.length;
  const values = first.values.concat(second.values);
  let min = Math.min(...values), max = Math.max(...values);
  if (!(max - min > 0)) { min -= 1; max += 1; }
  const pad = (max - min) * .12;
  min -= pad; max += pad;

  const xAt = index => PLOT_X + (index / (count - 1)) * (W - PLOT_X * 2);
  const yAt = value => PLOT_TOP + (1 - (value - min) / (max - min)) * (PLOT_BOTTOM - PLOT_TOP);

  const drawFraction = progress < 1 / 3 ? clamp(progress * 3, 0, 1) : 1;
  const deltaReveal = progress < 1 / 3 ? 0 : clamp((progress - 1 / 3) * 3, 0, 1);
  const meterProgress = progress < 2 / 3 ? 0 : clamp((progress - 2 / 3) * 3, 0, 1);
  const phase = progress >= 1 ? 'complete' : ['predict', 'delta', 'guide'][Math.floor(progress * 3)];
  const phaseLabel = {predict: '双轨预测', delta: '差值勾边', guide: '引导强度', complete: '已完成'}[phase];

  const ghostA = seriesPath(first.values, xAt, yAt, 1);
  const ghostB = seriesPath(second.values, xAt, yAt, 1);
  const lineA = seriesPath(first.values, xAt, yAt, drawFraction);
  const lineB = seriesPath(second.values, xAt, yAt, drawFraction);

  const bandPoints = [];
  for (let index = 0; index < count; index++) bandPoints.push(`${round(xAt(index))},${round(yAt(first.values[index]))}`);
  for (let index = count - 1; index >= 0; index--) bandPoints.push(`${round(xAt(index))},${round(yAt(second.values[index]))}`);

  const differences = first.values.map((value, index) => Math.abs(value - second.values[index]));
  const diffMax = Math.max(...differences);
  const diffYAt = value => DIFF_BOTTOM - (diffMax > 0 ? value / diffMax : 0) * (DIFF_BOTTOM - DIFF_TOP);
  const diffLine = seriesPath(differences, xAt, diffYAt, deltaReveal);

  let guidance = 7.5;
  const rawGuidance = ext.guidance ?? ext.scale ?? ext.cfg;
  if (rawGuidance !== undefined && Number.isFinite(Number(rawGuidance))) guidance = Number(rawGuidance);
  const meterBase = clamp(guidance / 15, 0, 1);

  let timestep = 't';
  const rawTimestep = ext.timestep ?? ext.t ?? ext.step;
  if (typeof rawTimestep === 'number' && Number.isFinite(rawTimestep)) timestep = fmt(rawTimestep, 2);
  else if (typeof rawTimestep === 'string' && rawTimestep.trim()) timestep = rawTimestep.trim().slice(0, 24);

  const grid = [
    ...[.25, .5, .75].map(fraction => {
      const y = PLOT_TOP + fraction * (PLOT_BOTTOM - PLOT_TOP);
      return `<line class="va-ext-dn-grid" x1="${PLOT_X}" y1="${round(y)}" x2="${W - PLOT_X}" y2="${round(y)}"/>`;
    }),
    `<line class="va-ext-dn-diff-base" x1="${PLOT_X}" y1="${DIFF_BOTTOM}" x2="${W - PLOT_X}" y2="${DIFF_BOTTOM}"/>`
  ].join('');

  const chart = `<svg class="va-ext-dn-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="同一时间步的双轨预测、差值与引导强度">` +
    grid +
    `<path class="va-ext-dn-ghost va-ext-dn-ghost-a" d="${ghostA}"/>` +
    `<path class="va-ext-dn-ghost va-ext-dn-ghost-b" d="${ghostB}"/>` +
    (deltaReveal > 0 ? `<polygon class="va-ext-dn-delta" points="${bandPoints.join(' ')}" opacity="${(deltaReveal * .24).toFixed(3)}"/>` : '') +
    (lineA ? `<path class="va-ext-dn-line va-ext-dn-line-a" d="${lineA}"/>` : '') +
    (lineB ? `<path class="va-ext-dn-line va-ext-dn-line-b" d="${lineB}"/>` : '') +
    `<text class="va-ext-dn-axis-label" x="${PLOT_X}" y="${DIFF_TOP - 2}">|Δ|</text>` +
    (diffLine ? `<path class="va-ext-dn-diff" d="${diffLine}"/>` : '') +
  `</svg>`;

  const meterWidth = clamp(meterBase * meterProgress, 0, 1) * 100;

  return css +
    `<div class="va-ext-dn" role="group" aria-label="同时间步双轨预测与引导强度" data-ext-type="${esc(ext.type)}" data-ext-phase="${phase}" data-ext-timestep="${esc(timestep)}">` +
      `<div class="va-ext-dn-chart">${chart}</div>` +
      `<div class="va-ext-dn-side">` +
        `<div class="va-ext-dn-head"><span class="va-ext-dn-kicker">同时间步 · 双轨预测</span>${sample ? '<span class="va-ext-dn-tag">示例数据</span>' : ''}</div>` +
        `<div class="va-ext-dn-meta"><span class="va-ext-dn-step">t = <b>${esc(timestep)}</b></span><span class="va-ext-dn-phase">${phaseLabel}</span></div>` +
        `<div class="va-ext-dn-legend">` +
          `<span class="va-ext-dn-legend-item"><i class="va-ext-dn-swatch"></i><span title="${esc(first.label)}">${esc(first.label)}</span></span>` +
          `<span class="va-ext-dn-legend-item"><i class="va-ext-dn-swatch va-ext-dn-swatch-b"></i><span title="${esc(second.label)}">${esc(second.label)}</span></span>` +
        `</div>` +
        `<div class="va-ext-dn-guide">` +
          `<span class="va-ext-dn-guide-label">引导强度 s <b>${fmt(guidance)}</b></span>` +
          `<span class="va-ext-dn-guide-track" aria-hidden="true"><i style="width:${meterWidth.toFixed(2)}%"></i></span>` +
          `<span class="va-ext-dn-eq">ε = ε_u + s · (ε_c − ε_u)</span>` +
        `</div>` +
      `</div>` +
    `</div>`;
}
