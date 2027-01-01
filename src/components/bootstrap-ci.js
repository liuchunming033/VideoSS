import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// bootstrap-ci: deterministic bootstrap. A score matrix is resampled with
// replacement by a preset draw sequence, the statistic is recomputed in place,
// and each draw is accumulated into a histogram + scatter strip. The observed
// value and its percentile interval are marked at the end of the run.
// Pure function of context.time; no random numbers are used.

const DRAW_END = 0.34;
const RECOMPUTE_END = 0.67;
const BIN_COUNT = 9;

const css = `<style>
.va-bootstrap-ci{--va-bc-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-bc-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:6px;flex:none;height:300px;max-height:100%;min-width:0;padding:9px 11px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 20%,var(--va-paper));color:var(--va-ink);font-family:var(--va-bc-sans);text-align:left}
.va-bootstrap-ci *{box-sizing:border-box}
.va-bootstrap-ci .va-bc-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;min-width:0}
.va-bootstrap-ci .va-bc-title{color:var(--va-accent);font-size:10.5px;font-weight:750;line-height:1.25;letter-spacing:.07em;white-space:nowrap}
.va-bootstrap-ci .va-bc-sub{min-width:0;color:var(--va-muted);font-size:10px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-bootstrap-ci .va-bc-body{display:grid;grid-template-columns:minmax(0,.96fr) minmax(0,1.04fr);gap:11px;flex:1 1 auto;min-height:0;min-width:0}
.va-bootstrap-ci .va-bc-left{display:flex;flex-direction:column;min-width:0;min-height:0;padding:7px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:5px;background:var(--va-paper);overflow:hidden}
.va-bootstrap-ci .va-bc-matrix{display:grid;flex:none;gap:2px 4px;min-width:0;align-content:start}
.va-bootstrap-ci .va-bc-mrow{display:grid;grid-template-columns:var(--va-bc-cols);align-items:center;gap:4px;min-height:19px;min-width:0;padding:0 2px;border-radius:3px}
.va-bootstrap-ci .va-bc-mrow[data-drawn="true"]{background:color-mix(in srgb,var(--va-accent) 12%,var(--va-paper))}
.va-bootstrap-ci .va-bc-mhead{min-height:16px;border-bottom:1px solid color-mix(in srgb,var(--va-rule) 35%,var(--va-paper));border-radius:0}
.va-bootstrap-ci .va-bc-q{min-width:0;color:var(--va-ink);font-size:10.5px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-bootstrap-ci .va-bc-mhead .va-bc-q{color:var(--va-muted);font-size:9px;font-weight:700}
.va-bootstrap-ci .va-bc-q b{margin-left:3px;color:var(--va-accent);font:750 9px/1 var(--va-bc-mono)}
.va-bootstrap-ci .va-bc-cell{text-align:center;color:var(--va-ink);font:600 11px/1.2 var(--va-bc-mono);font-variant-numeric:tabular-nums;white-space:nowrap}
.va-bootstrap-ci .va-bc-mrow[data-drawn="true"] .va-bc-cell{color:var(--va-accent);font-weight:750}
.va-bootstrap-ci .va-bc-mhead .va-bc-cell{color:var(--va-muted);font:700 9px/1.2 var(--va-bc-mono)}
.va-bootstrap-ci .va-bc-stats{display:grid;gap:5px;flex:none;margin-top:7px;min-width:0}
.va-bootstrap-ci .va-bc-stat{min-width:0;padding:5px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-soft) 26%,var(--va-paper))}
.va-bootstrap-ci .va-bc-stat[data-active="true"]{border-color:color-mix(in srgb,var(--va-accent) 45%,var(--va-paper))}
.va-bootstrap-ci .va-bc-stat-head{display:flex;align-items:center;gap:4px;min-width:0;color:var(--va-muted);font-size:9.5px;font-weight:700;line-height:1.2;white-space:nowrap}
.va-bootstrap-ci .va-bc-stat-head .va-icon{flex:none;display:block}
.va-bootstrap-ci .va-bc-stat-head span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-bootstrap-ci .va-bc-stat-val{display:flex;align-items:baseline;gap:4px;margin-top:2px;min-width:0}
.va-bootstrap-ci .va-bc-stat-val b{color:var(--va-ink);font:750 17px/1 var(--va-bc-mono);font-variant-numeric:tabular-nums}
.va-bootstrap-ci .va-bc-stat-val i{color:var(--va-muted);font-size:8.5px;font-style:normal;font-weight:600;white-space:nowrap}
.va-bootstrap-ci .va-bc-stat-ci{margin-top:3px;color:var(--va-muted);font:600 9px/1.2 var(--va-bc-mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-bootstrap-ci .va-bc-stat-ci[data-ready="true"]{color:var(--va-accent)}
.va-bootstrap-ci .va-bc-right{display:flex;flex-direction:column;min-width:0;min-height:0;padding:7px 9px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:5px;background:var(--va-paper);overflow:hidden}
.va-bootstrap-ci .va-bc-chart-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:8px;min-width:0}
.va-bootstrap-ci .va-bc-chart-title{min-width:0;color:var(--va-ink);font-size:10.5px;font-weight:750;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-bootstrap-ci .va-bc-chart-count{flex:none;color:var(--va-muted);font:600 9.5px/1.2 var(--va-bc-mono);white-space:nowrap}
.va-bootstrap-ci .va-bc-chart-count b{color:var(--va-accent);font-weight:750}
.va-bootstrap-ci .va-bc-plot{position:relative;flex:1 1 auto;min-height:74px;margin-top:4px;border-bottom:1px solid var(--va-rule);overflow:hidden}
.va-bootstrap-ci .va-bc-bins{position:absolute;left:0;right:0;top:15px;bottom:0;display:flex;align-items:flex-end;gap:2px;pointer-events:none}
.va-bootstrap-ci .va-bc-bin{display:block;flex:1 1 0;min-width:0;border-radius:2px 2px 0 0;background:color-mix(in srgb,var(--va-secondary) 15%,var(--va-paper))}
.va-bootstrap-ci .va-bc-ci{position:absolute;top:15px;bottom:0;border-left:1px solid color-mix(in srgb,var(--va-highlight) 70%,var(--va-paper));border-right:1px solid color-mix(in srgb,var(--va-highlight) 70%,var(--va-paper));background:color-mix(in srgb,var(--va-highlight) 22%,transparent);pointer-events:none}
.va-bootstrap-ci .va-bc-obs{position:absolute;top:15px;bottom:0;width:1px;background:var(--va-accent);opacity:.85;pointer-events:none}
.va-bootstrap-ci .va-bc-obs-label{position:absolute;top:0;transform:translateX(-50%);padding:0 3px;border-radius:2px;background:var(--va-paper);color:var(--va-accent);font:700 9px/1.25 var(--va-bc-mono);white-space:nowrap;z-index:2}
.va-bootstrap-ci .va-bc-dot{position:absolute;display:block;width:5px;height:5px;border-radius:50%;background:var(--va-secondary);box-shadow:0 0 0 1px var(--va-paper);transform:translate(-50%,50%);z-index:1}
.va-bootstrap-ci .va-bc-dot[data-current="true"]{background:var(--va-accent)}
.va-bootstrap-ci .va-bc-axis{display:flex;flex:none;justify-content:space-between;gap:6px;margin-top:3px;color:var(--va-muted);font:600 9px/1.2 var(--va-bc-mono);white-space:nowrap}
.va-bootstrap-ci .va-bc-chart-foot{display:flex;flex:none;justify-content:space-between;gap:8px;margin-top:4px;min-width:0;color:var(--va-muted);font-size:9.5px;font-weight:600;line-height:1.3;white-space:nowrap}
.va-bootstrap-ci .va-bc-chart-foot span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-bootstrap-ci .va-bc-chart-foot span[data-ready="true"]{color:var(--va-accent);font-weight:700}
.va-bootstrap-ci .va-bc-foot{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;padding-top:5px;border-top:1px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));color:var(--va-muted);font-size:10px;line-height:1.3}
.va-bootstrap-ci .va-bc-phase{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-bootstrap-ci .va-bc-phase b{color:var(--va-ink);font-weight:750}
.va-bootstrap-ci .va-bc-meta{flex:none;white-space:nowrap;font:600 9.5px/1.2 var(--va-bc-mono)}
</style>`;

function finite(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function numeric(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function mean(values) {
  const list = (Array.isArray(values) ? values : []).filter(value => Number.isFinite(value));
  return list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : null;
}

function quantile(sorted, p) {
  if (!Array.isArray(sorted) || !sorted.length) return null;
  const position = (sorted.length - 1) * clamp(p, 0, 1);
  const low = Math.floor(position);
  const high = Math.ceil(position);
  const weight = position - low;
  return sorted[low] * (1 - weight) + sorted[high] * weight;
}

function fmt(value, digits) {
  if (!Number.isFinite(value)) return '—';
  const d = Math.max(0, Math.min(4, Number.isInteger(digits) ? digits : 2));
  const safe = Math.abs(value) < 0.5 * Math.pow(10, -d) ? 0 : value;
  let text = safe.toFixed(d);
  if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '');
  return text === '-0' ? '0' : text;
}

function clip(value, limit) {
  const text = String(value ?? '');
  return text.length > limit ? text.slice(0, Math.max(1, limit - 1)) + '…' : text;
}

function shortText(value, fallback, limit = 60) {
  const text = value === undefined || value === null ? '' : String(value).trim();
  return (text || fallback).slice(0, limit);
}

function cue(context, at, length, limit) {
  if (!context || typeof context.cue !== 'function') return;
  const max = finite(limit, 0);
  if (!(max > 0.05)) return;
  let start = clamp(finite(at, 0), 0, Math.max(0, max - 0.05));
  let duration = finite(length, 0);
  if (!(duration > 0)) return;
  start = Math.floor(start * 1000) / 1000;
  duration = Math.floor(Math.min(duration, max - start) * 1000) / 1000;
  if (duration < 0.001) return;
  try {
    context.cue({at: start, duration, preset: 'none'});
  } catch (error) {
    // Rendering stays a pure time function even if a host rejects an event.
  }
}

function chartStat(means) {
  if (means.length >= 2) {
    if (Number.isFinite(means[0]) && Number.isFinite(means[1])) return means[1] - means[0];
    return null;
  }
  return Number.isFinite(means[0]) ? means[0] : null;
}

function samplesFor(scene, rows) {
  const raw = scene.samples ?? scene.draws ?? scene.resamples;
  let explicit = [];
  if (Array.isArray(raw) && raw.length) {
    if (raw.every(Array.isArray)) explicit = raw;
    else if (raw.every(value => Number.isFinite(Number(value)))) {
      for (let i = 0; i + rows <= raw.length; i += rows) explicit.push(raw.slice(i, i + rows));
    }
  }
  const repsValue = numeric(scene.reps);
  const wanted = clamp(Math.round(repsValue ?? (explicit.length || 12)), 2, 30);
  const count = explicit.length && repsValue === null ? Math.max(2, Math.min(explicit.length, 30)) : wanted;
  const output = [];
  for (let i = 0; i < count; i++) {
    const base = Array.isArray(explicit[i]) ? explicit[i] : [];
    const draw = [];
    for (let k = 0; k < rows; k++) {
      const given = numeric(base[k]);
      const fallback = (i * 3 + k * 5 + 1 + (k * i) % 3) % rows;
      const index = given === null ? fallback : Math.trunc(given);
      draw.push(Math.min(rows - 1, Math.max(0, index)));
    }
    output.push(draw);
  }
  return output.length >= 2 ? output : [];
}

export function render(scene, context) {
  const s = scene && typeof scene === 'object' ? scene : {};
  const named = (Array.isArray(s.items) && s.items.length ? s.items : (Array.isArray(s.groups) ? s.groups : []))
    .filter(x => x && typeof x === 'object').slice(0, 3);
  let meta = named;
  if (!meta.some(x => Array.isArray(x.scores))) {
    const alternate = (Array.isArray(s.groups) ? s.groups : []).filter(x => x && typeof x === 'object').slice(0, 3);
    if (alternate.some(x => Array.isArray(x.scores))) meta = alternate;
  }

  let groups = [];
  if (meta.some(x => Array.isArray(x.scores))) {
    meta.forEach((group, index) => {
      const scores = Array.isArray(group.scores) ? group.scores.map(numeric) : [];
      if (!scores.some(value => value !== null)) return;
      groups.push({title: shortText(group.title, '组 ' + (index + 1), 40), icon: group.icon, text: group.text, scores});
    });
  } else if (Array.isArray(s.scores) && s.scores.length) {
    const matrix = s.scores.filter(Array.isArray).map(row => row.slice(0, 3).map(numeric));
    const columns = Math.max(0, ...matrix.map(row => row.length));
    for (let column = 0; column < columns && column < 3; column++) {
      const source = meta[column] || {};
      const scores = matrix.map(row => (Number.isFinite(row[column]) ? row[column] : null));
      if (!scores.some(value => value !== null)) continue;
      groups.push({title: shortText(source.title, '组 ' + (column + 1), 40), icon: source.icon, text: source.text, scores});
    }
  }
  if (!groups.length) return '';
  const rows = Math.max(...groups.map(group => group.scores.length));
  if (!rows) return '';
  groups = groups.map(group => ({
    ...group,
    scores: Array.from({length: rows}, (_, index) => (Number.isFinite(group.scores[index]) ? group.scores[index] : null))
  }));

  const samples = samplesFor(s, rows);
  if (!samples.length) return '';
  const ctx = context && typeof context === 'object' ? context : {};
  const duration = Math.max(0.2, finite(s.duration, 10));
  const time = clamp(finite(ctx.time, 0), 0, duration);

  const sampleCount = samples.length;
  const samplingEnd = duration * 0.8;
  const segment = samplingEnd / sampleCount;
  const questions = Array.from({length: rows}, (_, index) => {
    const list = Array.isArray(s.questions) ? s.questions : [];
    return shortText(list[index], '题 ' + (index + 1), 30);
  });

  for (let index = 0; index < sampleCount; index++) cue(ctx, index * segment, segment, duration);
  cue(ctx, samplingEnd, duration - samplingEnd, duration);

  let phase = 'interval';
  let sampleIndex = sampleCount - 1;
  let within = 1;
  let completed = sampleCount;
  let accumulate = 0;
  if (time < samplingEnd) {
    sampleIndex = Math.min(sampleCount - 1, Math.floor(time / segment));
    within = clamp((time - sampleIndex * segment) / segment, 0, 1);
    completed = sampleIndex;
    phase = within < DRAW_END ? 'drawing' : within < RECOMPUTE_END ? 'recomputing' : 'accumulating';
    accumulate = phase === 'accumulating'
      ? clamp((within - RECOMPUTE_END) / (1 - RECOMPUTE_END), 0, 1)
      : 0;
  }
  const intervalProgress = phase === 'interval'
    ? clamp((time - samplingEnd) / Math.max(0.05, duration - samplingEnd), 0, 1)
    : 0;

  // Observed values and pure bootstrap statistics.
  let observedMeans = groups.map(group => mean(group.scores));
  const observationArray = Array.isArray(s.observation) ? s.observation : null;
  if (observationArray) {
    observationArray.slice(0, groups.length).forEach((value, index) => {
      const number = numeric(value);
      if (number !== null) observedMeans[index] = number;
    });
  }
  const observationNumber = observationArray ? null : numeric(s.observation);
  let observedChart = observationNumber !== null ? observationNumber : chartStat(observedMeans);
  const perSample = samples.map(draw => {
    const means = groups.map(group => mean(draw.map(index => group.scores[index])));
    return {means, stat: chartStat(means)};
  });
  const sampleStats = perSample.map(entry => entry.stat).filter(value => Number.isFinite(value)).sort((a, b) => a - b);
  if (!sampleStats.length) return '';
  if (!Number.isFinite(observedChart)) observedChart = sampleStats[Math.floor(sampleStats.length / 2)];

  const confidence = clamp(finite(s.confidence, 0.95), 0.5, 0.99);
  const tail = (1 - confidence) / 2;
  let chartCI = [quantile(sampleStats, tail), quantile(sampleStats, 1 - tail)];
  let groupCIs = groups.map((_, groupIndex) => {
    const values = perSample.map(entry => entry.means[groupIndex]).filter(value => Number.isFinite(value)).sort((a, b) => a - b);
    return values.length ? [quantile(values, tail), quantile(values, 1 - tail)] : [null, null];
  });
  const intervalOverride = s.interval;
  if (Array.isArray(intervalOverride) && intervalOverride.length === 2 && intervalOverride.every(value => numeric(value) !== null)) {
    chartCI = intervalOverride.map(value => numeric(value)).sort((a, b) => a - b);
  } else if (Array.isArray(intervalOverride) && intervalOverride.some(Array.isArray)) {
    groupCIs = groupCIs.map((current, groupIndex) => {
      const pair = intervalOverride[groupIndex];
      if (Array.isArray(pair) && pair.length === 2 && pair.every(value => numeric(value) !== null)) {
        return pair.map(value => numeric(value)).sort((a, b) => a - b);
      }
      return current;
    });
  }
  if (!Number.isFinite(chartCI[0]) || !Number.isFinite(chartCI[1])) chartCI = [sampleStats[0], sampleStats[sampleStats.length - 1]];
  if (!Number.isFinite(observedChart)) observedChart = chartStat(observedMeans) ?? sampleStats[0];

  const sign = Math.sign(observedChart);
  let flips = groups.length >= 2 && sign !== 0
    ? perSample.filter(entry => Number.isFinite(entry.stat) && entry.stat !== 0 && Math.sign(entry.stat) !== sign).length
    : 0;
  const flipOverride = numeric(s.flips);
  if (flipOverride !== null) flips = Math.max(0, Math.trunc(flipOverride));

  // Stable axis so bins, dots, observed value and interval share one scale.
  const axisValues = [...sampleStats, observedChart, chartCI[0], chartCI[1], ...(groups.length >= 2 ? [0] : [])].filter(Number.isFinite);
  let axisLow = Math.min(...axisValues);
  let axisHigh = Math.max(...axisValues);
  if (!Number.isFinite(axisLow) || !Number.isFinite(axisHigh)) {
    axisLow = Math.min(...sampleStats);
    axisHigh = Math.max(...sampleStats);
  }
  if (axisHigh - axisLow < 1e-9) {
    const pad = Math.max(0.5, Math.abs(axisLow) * 0.1);
    axisLow -= pad;
    axisHigh += pad;
  } else {
    const pad = (axisHigh - axisLow) * 0.08;
    axisLow -= pad;
    axisHigh += pad;
  }
  const position = value => round(clamp((value - axisLow) / (axisHigh - axisLow), 0, 1) * 100);
  const binOf = value => Math.min(BIN_COUNT - 1, Math.max(0, Math.floor((value - axisLow) / (axisHigh - axisLow) * BIN_COUNT)));

  const finalCounts = new Array(BIN_COUNT).fill(0);
  sampleStats.forEach(value => { finalCounts[binOf(value)] += 1; });
  const maxCount = Math.max(1, ...finalCounts);
  const binWeights = new Array(BIN_COUNT).fill(0);
  for (let index = 0; index < sampleCount; index++) {
    const weight = index < completed ? 1 : (index === completed && phase === 'accumulating' ? accumulate : 0);
    if (weight > 0 && Number.isFinite(perSample[index].stat)) binWeights[binOf(perSample[index].stat)] += weight;
  }

  const drawCounts = new Map();
  if (phase !== 'interval') samples[sampleIndex].forEach(index => drawCounts.set(index, (drawCounts.get(index) || 0) + 1));

  const matrixRows = questions.map((question, rowIndex) => {
    const cells = groups.map(group => {
      const value = group.scores[rowIndex];
      return '<span class="va-bc-cell" data-score="' + (Number.isFinite(value) ? round(value) : '') + '">' +
        (Number.isFinite(value) ? fmt(value, 1) : '·') + '</span>';
    }).join('');
    const count = drawCounts.get(rowIndex) || 0;
    return '<div class="va-bc-mrow" data-score-row="' + rowIndex + '" data-drawn="' + (count > 0 ? 'true' : 'false') + '">' +
      '<span class="va-bc-q" title="' + esc(question) + '">' + esc(question) + (count > 1 ? '<b>×' + count + '</b>' : '') + '</span>' + cells + '</div>';
  }).join('');
  const headerCells = groups.map((_, index) => '<span class="va-bc-cell">' + String.fromCharCode(65 + index) + '</span>').join('');

  // In-place recompute: drawing shows the previous statistic, recomputing
  // interpolates to the current draw, accumulating settles on it.
  const currentMeans = perSample[sampleIndex].means;
  const previousMeans = sampleIndex === 0 ? observedMeans : perSample[sampleIndex - 1].means;
  const recomputeProgress = phase === 'recomputing' ? clamp((within - DRAW_END) / (RECOMPUTE_END - DRAW_END), 0, 1) : 1;
  const recomputeEase = 1 - (1 - recomputeProgress) ** 2;
  let shownMeans;
  if (phase === 'interval') shownMeans = observedMeans;
  else if (phase === 'drawing') shownMeans = previousMeans;
  else if (phase === 'recomputing') {
    shownMeans = groups.map((_, groupIndex) => {
      const before = previousMeans[groupIndex];
      const after = currentMeans[groupIndex];
      if (!Number.isFinite(before)) return after;
      if (!Number.isFinite(after)) return before;
      return before + (after - before) * recomputeEase;
    });
  } else shownMeans = currentMeans;

  const percentLabel = Math.round(confidence * 100) + '%';
  const statCards = groups.map((group, groupIndex) => {
    const value = shownMeans[groupIndex];
    const pair = groupCIs[groupIndex] || [null, null];
    const ready = phase === 'interval' && Number.isFinite(pair[0]) && Number.isFinite(pair[1]);
    const ciText = ready ? percentLabel + ' CI ' + fmt(pair[0], 2) + ' – ' + fmt(pair[1], 2) : 'CI 累积中';
    return '<div class="va-bc-stat" data-group-index="' + groupIndex + '" data-stat-value="' + (Number.isFinite(value) ? round(value) : '') +
      '" data-active="' + (phase === 'recomputing' ? 'true' : 'false') + '">' +
      '<div class="va-bc-stat-head">' + itemIcon(group, {size: 12}) + '<span title="' + esc(group.title) + '">' + esc(group.title) + '</span></div>' +
      '<div class="va-bc-stat-val"><b>' + fmt(value, 2) + '</b><i>' + (phase === 'interval' ? '观察均值' : '重采样均值') + '</i></div>' +
      '<div class="va-bc-stat-ci" data-ready="' + (ready ? 'true' : 'false') + '">' + ciText + '</div></div>';
  }).join('');

  const bins = binWeights.map((weight, index) => '<i class="va-bc-bin" data-bin-index="' + index + '" data-weight="' + round(weight) +
    '" style="height:' + round(weight / maxCount * 100) + '%"></i>').join('');

  const dots = [];
  for (let index = 0; index < sampleCount; index++) {
    const value = perSample[index].stat;
    if (!Number.isFinite(value)) continue;
    if (index < completed) {
      dots.push('<i class="va-bc-dot" data-sample-index="' + index + '" style="left:' + position(value) + '%;bottom:' + (10 + (index % 4) * 9) + '%"></i>');
    } else if (index === completed && phase === 'accumulating') {
      dots.push('<i class="va-bc-dot" data-sample-index="' + index + '" data-current="true" style="left:' + position(value) +
        '%;bottom:' + (10 + (index % 4) * 9) + '%;opacity:' + round(accumulate) + '"></i>');
    }
  }
  const visibleDots = completed + (phase === 'accumulating' && Number.isFinite(perSample[completed]?.stat) ? 1 : 0);

  const difference = groups.length >= 2;
  const statKind = difference ? 'difference' : 'mean';
  const chartTitle = difference
    ? 'Δ 均值差 · ' + clip(groups[1].title, 7) + ' − ' + clip(groups[0].title, 7)
    : 'μ 均值 · ' + clip(groups[0].title, 10);
  const ciOp = phase === 'interval' ? round(0.12 + 0.68 * (1 - (1 - intervalProgress) ** 2)) : 0;
  const ciLeft = position(chartCI[0]);
  const ciRight = position(chartCI[1]);
  const observedLeft = position(observedChart);
  const observedLabelLeft = clamp(observedLeft, 10, 90);
  const ciText = percentLabel + ' CI [' + fmt(chartCI[0], 3) + ', ' + fmt(chartCI[1], 3) + ']';
  const dotLabel = phase === 'interval' ? (difference ? flips + ' 次符号翻转' : '重采样 ' + sampleCount + ' 次') : '散点 ' + visibleDots + ' / ' + sampleCount;

  let phaseText;
  if (phase === 'drawing') {
    phaseText = '<b>抽题</b> 有放回抽 ' + rows + ' 题 · ' + esc(groups.map(group => clip(group.title, 6)).join(' / '));
  } else if (phase === 'recomputing') {
    phaseText = '<b>重算</b> 用本次抽到的题，就地更新' + (difference ? '两组均值' : '均值');
  } else if (phase === 'accumulating') {
    phaseText = '<b>累积</b> 把本次统计量加入散点与直方图';
  } else {
    phaseText = '<b>区间</b> 观察值 ' + (difference ? 'Δ ' : '') + fmt(observedChart, 3) + ' · ' + fmt(chartCI[0], 3) + ' – ' + fmt(chartCI[1], 3) +
      (difference ? ' · ' + flips + ' 次符号翻转' : '');
  }
  const countText = phase === 'interval'
    ? 'n = <b>' + sampleCount + '</b> / ' + sampleCount
    : 'n = <b>' + completed + '</b> / ' + sampleCount;
  const drawText = phase === 'interval' ? '' : samples[sampleIndex].join(',');

  return css +
    '<div class="va-bootstrap-ci" role="group" aria-label="重采样分布与置信区间" data-bootstrap-phase="' + phase +
    '" data-sample-index="' + sampleIndex + '" data-samples-total="' + sampleCount + '" data-samples-done="' + completed +
    '" data-bootstrap-stat="' + statKind + '" data-bootstrap-observation="' + round(observedChart) +
    '" data-bootstrap-ci-low="' + round(chartCI[0]) + '" data-bootstrap-ci-high="' + round(chartCI[1]) +
    '" data-bootstrap-flips="' + flips + '" data-draw="' + drawText + '" data-confidence="' + round(confidence) + '">' +
    '<div class="va-bc-head"><span class="va-bc-title">BOOTSTRAP CI · 重采样分布与置信区间</span>' +
      '<span class="va-bc-sub">评分矩阵 → 有放回抽题 → 就地重算 → 累积分布 → 标观察值与区间</span></div>' +
    '<div class="va-bc-body">' +
      '<div class="va-bc-left">' +
        '<div class="va-bc-matrix" style="--va-bc-cols:minmax(0,1fr) repeat(' + groups.length + ',30px)">' +
          '<div class="va-bc-mrow va-bc-mhead"><span class="va-bc-q">题目</span>' + headerCells + '</div>' + matrixRows +
        '</div>' +
        '<div class="va-bc-stats" style="grid-template-columns:repeat(' + groups.length + ',minmax(0,1fr))">' + statCards + '</div>' +
      '</div>' +
      '<div class="va-bc-right">' +
        '<div class="va-bc-chart-head"><span class="va-bc-chart-title" title="' + esc(chartTitle) + '">' + esc(chartTitle) + '</span>' +
          '<span class="va-bc-chart-count" data-count="' + completed + '">' + countText + '</span></div>' +
        '<div class="va-bc-plot">' +
          '<div class="va-bc-bins">' + bins + '</div>' +
          '<div class="va-bc-ci" data-visible="' + (phase === 'interval' ? 'true' : 'false') + '" style="left:' + ciLeft + '%;width:' + round(ciRight - ciLeft) + '%;opacity:' + ciOp + '"></div>' +
          '<div class="va-bc-obs" style="left:' + observedLeft + '%"></div>' +
          '<div class="va-bc-obs-label" style="left:' + observedLabelLeft + '%">观察值 ' + (difference ? 'Δ ' : '') + fmt(observedChart, 3) + '</div>' +
          dots.join('') +
        '</div>' +
        '<div class="va-bc-axis"><span>' + fmt(axisLow, 2) + '</span>' + (difference ? '<span>0</span>' : '') + '<span>' + fmt(axisHigh, 2) + '</span></div>' +
        '<div class="va-bc-chart-foot"><span data-ready="' + (phase === 'interval' ? 'true' : 'false') + '">' + (phase === 'interval' ? ciText : 'CI 累积中') + '</span><span>' + dotLabel + '</span></div>' +
      '</div>' +
    '</div>' +
    '<div class="va-bc-foot"><span class="va-bc-phase">' + phaseText + '</span><span class="va-bc-meta">' + sampleCount + ' 次预设重采样</span></div>' +
    '</div>';
}
