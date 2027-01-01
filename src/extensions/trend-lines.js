import {esc} from '../core/html.js';

// trend-lines — optional evidence strip rendered below the original component.
// Supported scene.extension.type: "trend-lines", "trend".
// Supported fields on scene.extension:
//   series: Array<number | number[] | {label?, values?|points?|data?, value?,
//           secondFrom?: number, second?: number[]}> (up to 3 series)
//   limit: number | {value, label?, after?|secondFrom?, second?: number[]}
//          — reference ceiling; extra samples after `after` draw as a second,
//            dashed segment ("touching the cap, then the next stage").
//   band: {low|lower|from|min, high|upper|to|max, label?} — value band.
//   interval: {from,to,label?} (sample-index span) |
//             {at|index, low|lower, high|upper, label?} (value span) |
//             {low,high,label?} (full-width value span).
//   title, unit, decimals, reveal (drawing share of scene duration, default .85)
// Falls back to scene.items when series is omitted. Returns '' for any other type.
// Only theme CSS variables are used; all content is escaped with esc().
const TYPES = new Set(['trend-lines', 'trend']);
const list = value => Array.isArray(value) ? value : [];

function finite(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
const numberOr = (value, fallback) => { const n = finite(value); return n === null ? fallback : n; };
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const clamp01 = value => clamp(value, 0, 1);
const pct = value => clamp(value, 0, 100).toFixed(2) + '%';
const textLabel = (value, fallback) => typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;

function valuesFrom(raw) {
  if (Array.isArray(raw)) {
    return raw.slice(0, 240).map(entry => {
      const direct = finite(entry);
      if (direct !== null) return direct;
      if (entry && typeof entry === 'object') return finite(entry.y ?? entry.value ?? entry.v);
      return null;
    }).filter(value => value !== null);
  }
  const one = finite(raw);
  return one === null ? [] : [one];
}

function readSeries(ext, scene) {
  let raw = list(ext.series);
  if (!raw.length) raw = list(scene.items);
  const out = [];
  raw.slice(0, 3).forEach((entry, index) => {
    let item = entry;
    if (typeof entry === 'number' || Array.isArray(entry)) item = {values: entry};
    if (!item || typeof item !== 'object') item = {values: []};
    const values = valuesFrom(item.values ?? item.points ?? item.data ?? item.score ?? item.value ?? item.samples);
    if (!values.length) return;
    out.push({
      label: textLabel(item.label ?? item.title ?? item.name, '系列 ' + (index + 1)),
      values,
      secondFrom: finite(item.secondFrom ?? item.after),
      second: valuesFrom(item.second ?? item.secondValues)
    });
  });
  return out;
}

function readLimit(raw) {
  if (raw == null) return null;
  if (typeof raw === 'number' || typeof raw === 'string') {
    const value = finite(raw);
    return value === null ? null : {value, label: '参考上限', after: null, second: []};
  }
  if (typeof raw !== 'object') return null;
  const value = finite(raw.value ?? raw.at ?? raw.y ?? raw.cap);
  const second = valuesFrom(raw.second ?? raw.secondValues ?? raw.afterValues);
  if (value === null && !second.length) return null;
  return {
    value,
    label: textLabel(raw.label ?? raw.name, '参考上限'),
    after: finite(raw.after ?? raw.secondFrom),
    second
  };
}

function readBand(raw) {
  let low = null, high = null, name = '';
  if (Array.isArray(raw)) {
    low = finite(raw[0]); high = finite(raw[1]);
  } else if (raw && typeof raw === 'object') {
    low = finite(raw.low ?? raw.lower ?? raw.from ?? raw.min ?? raw.start);
    high = finite(raw.high ?? raw.upper ?? raw.to ?? raw.max ?? raw.end);
    name = textLabel(raw.label ?? raw.name, '');
  }
  if (low === null || high === null) return null;
  if (low > high) [low, high] = [high, low];
  return {low, high, label: name || '阈值带'};
}

function readInterval(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const name = textLabel(raw.label ?? raw.name, '区间');
  const from = finite(raw.from ?? raw.start ?? raw.x1);
  const to = finite(raw.to ?? raw.end ?? raw.x2);
  if (from !== null && to !== null) {
    return {axis: 'x', from: Math.min(from, to), to: Math.max(from, to), label: name};
  }
  const low = finite(raw.low ?? raw.lower ?? raw.min ?? raw.y1);
  const high = finite(raw.high ?? raw.upper ?? raw.max ?? raw.y2);
  if (low === null || high === null) return null;
  return {axis: 'y', low: Math.min(low, high), high: Math.max(low, high), at: finite(raw.at ?? raw.index ?? raw.i ?? raw.x), label: name};
}

const css = `<style>
.va-ext-trend,.va-ext-trend *{box-sizing:border-box}
.va-ext-trend{--va-ext-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-ext-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:4px;width:100%;height:120px;max-height:100%;min-height:0;padding:6px 12px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 58%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-ink);font-family:var(--va-ext-sans);font-size:11px;line-height:1.25}
.va-ext-trend-head{display:flex;align-items:center;gap:8px;flex:none;min-width:0;height:16px;white-space:nowrap}
.va-ext-trend-title{flex:none;max-width:36%;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font-weight:750;letter-spacing:.03em}
.va-ext-trend-state{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:1px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 70%,var(--va-paper));border-radius:99px;color:var(--va-muted);font-weight:650}
.va-ext-trend[data-ext-reached="true"] .va-ext-trend-state{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 10%,var(--va-paper))}
.va-ext-trend-readout{margin-left:auto;flex:none;color:var(--va-ink);font-family:var(--va-ext-mono);font-variant-numeric:tabular-nums;font-weight:650}
.va-ext-trend-plot{position:relative;flex:1 1 auto;min-height:0;min-width:0;margin:6px 4px 5px;border-bottom:1px solid color-mix(in srgb,var(--va-rule) 70%,var(--va-paper))}
.va-ext-trend-band{position:absolute;left:0;right:0;z-index:0;background:color-mix(in srgb,var(--va-secondary) 14%,var(--va-paper));border-top:1px dashed color-mix(in srgb,var(--va-secondary) 55%,var(--va-paper));border-bottom:1px dashed color-mix(in srgb,var(--va-secondary) 55%,var(--va-paper))}
.va-ext-trend-band>span{position:absolute;right:0;top:0;max-width:60%;overflow:hidden;text-overflow:ellipsis;padding:0 4px;color:var(--va-secondary);font-size:9px;font-weight:650;white-space:nowrap}
.va-ext-trend-limit{position:absolute;left:0;right:0;z-index:1;height:0;border-top:1px dashed var(--va-accent)}
.va-ext-trend-limit>span{position:absolute;right:0;top:-11px;max-width:55%;overflow:hidden;text-overflow:ellipsis;padding:0 4px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-accent);font-size:9px;font-weight:650;white-space:nowrap}
.va-ext-trend-interval{position:absolute;z-index:0;background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 28%,transparent);border-left:1px solid color-mix(in srgb,var(--va-accent) 55%,transparent);border-right:1px solid color-mix(in srgb,var(--va-accent) 55%,transparent)}
.va-ext-trend-interval[data-axis="y"]{border:1px solid var(--va-accent);border-left-width:2px;border-right-width:2px}
.va-ext-trend-interval>span{position:absolute;left:2px;top:-10px;max-width:90%;overflow:hidden;text-overflow:ellipsis;padding:0 3px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-accent);font-size:9px;font-weight:650;white-space:nowrap}
.va-ext-trend-svg{position:absolute;left:0;top:0;z-index:2;width:100%;height:100%;overflow:visible}
.va-ext-trend-line{fill:none;stroke:var(--va-accent);stroke-width:2;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.va-ext-trend-line[data-series="1"]{stroke:var(--va-secondary)}
.va-ext-trend-line[data-series="2"]{stroke:var(--va-muted)}
.va-ext-trend-line[data-stage="second"]{stroke-dasharray:5 4;stroke-width:1.7}
.va-ext-trend-scan{position:absolute;z-index:2;top:0;bottom:0;width:1px;background:color-mix(in srgb,var(--va-ink) 26%,transparent);pointer-events:none}
.va-ext-trend-dot{position:absolute;z-index:3;display:block;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;border:2px solid var(--va-paper);background:var(--va-accent);box-shadow:0 0 0 1px color-mix(in srgb,var(--va-accent) 45%,transparent)}
.va-ext-trend-dot[data-series="1"]{background:var(--va-secondary);box-shadow:0 0 0 1px color-mix(in srgb,var(--va-secondary) 45%,transparent)}
.va-ext-trend-dot[data-series="2"]{background:var(--va-muted);box-shadow:0 0 0 1px color-mix(in srgb,var(--va-muted) 45%,transparent)}
.va-ext-trend-foot{display:flex;align-items:center;gap:10px;flex:none;min-width:0;height:13px;overflow:hidden;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-trend-key{display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-ext-trend-key i{flex:none;display:block;width:10px;height:3px;border-radius:1px;background:var(--va-accent)}
.va-ext-trend-key i[data-series="1"]{background:var(--va-secondary)}
.va-ext-trend-key i[data-series="2"]{background:var(--va-muted)}
.va-ext-trend-key i[data-kind="band"]{height:7px;background:color-mix(in srgb,var(--va-secondary) 30%,var(--va-paper));border-top:1px dashed var(--va-secondary);border-bottom:1px dashed var(--va-secondary)}
.va-ext-trend-key i[data-kind="limit"]{height:0;background:none;border-top:1px dashed var(--va-accent)}
.va-ext-trend-note{margin-left:auto;flex:none}
</style>`;

function polyline(values, yAt, startIndex, stopAt, progress) {
  const length = values.length;
  const qAll = length <= 1 ? 0 : progress * (length - 1);
  const q = stopAt == null ? qAll : Math.min(qAll, stopAt);
  if (q < startIndex) return '';
  const points = [];
  const add = (index, value) => {
    const x = length <= 1 ? 50 : (index / (length - 1)) * 100;
    points.push(x.toFixed(2) + ',' + yAt(value).toFixed(2));
  };
  const lastFull = Math.floor(q);
  for (let i = startIndex; i <= lastFull && i < length; i++) add(i, values[i]);
  if (q > lastFull && lastFull + 1 < length) {
    const fraction = q - lastFull;
    add(q, values[lastFull] + (values[lastFull + 1] - values[lastFull]) * fraction);
  }
  return points.join(' ');
}

function valueAt(values, progress) {
  if (!values.length) return null;
  if (values.length === 1) return values[0];
  const q = progress * (values.length - 1);
  const i = Math.min(values.length - 2, Math.floor(q));
  const fraction = q - i;
  return values[i] + (values[i + 1] - values[i]) * fraction;
}

export function render(scene, context) {
  const ext = scene && typeof scene === 'object' ? scene.extension : null;
  if (!ext || typeof ext !== 'object' || !TYPES.has(String(ext.type || ''))) return '';
  const series = readSeries(ext, scene);
  if (!series.length) return '';
  const limit = readLimit(ext.limit ?? ext.cap);
  const band = readBand(ext.band ?? ext.threshold);
  const interval = readInterval(ext.interval);
  if (limit && limit.after !== null && series[0].secondFrom === null) {
    series[0].secondFrom = limit.after;
  }

  const seconds = finite(context && context.time) ?? 0;
  const duration = Math.max(0.001, numberOr(scene.duration, 12));
  const reveal = clamp(numberOr(ext.reveal, .85), .1, 1);
  const p = clamp01(seconds / (duration * reveal));
  const decimals = clamp(Math.round(numberOr(ext.decimals, 2)), 0, 4);
  const unit = typeof ext.unit === 'string' ? ext.unit : '';
  const fmt = value => Number.isFinite(value) ? value.toFixed(decimals) : '—';

  const scaleValues = [];
  for (const entry of series) {
    scaleValues.push(...entry.values, ...entry.second);
  }
  if (limit) {
    if (limit.value !== null) scaleValues.push(limit.value);
    scaleValues.push(...limit.second);
  }
  if (band) scaleValues.push(band.low, band.high);
  if (interval && interval.axis === 'y') scaleValues.push(interval.low, interval.high);
  if (!scaleValues.length) return '';
  let lo = Math.min(...scaleValues), hi = Math.max(...scaleValues);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * .08;
  lo -= pad; hi += pad;
  const yAt = value => clamp(100 - ((value - lo) / (hi - lo)) * 100, 0, 100);

  const primary = series[0].values;
  const mainValue = valueAt(primary, p);
  const primaryLength = primary.length;
  const qMain = primaryLength > 1 ? p * (primaryLength - 1) : 0;
  const secondFrom = series[0].secondFrom;
  const secondPhase = secondFrom !== null && qMain >= secondFrom;
  const capped = limit && limit.value !== null && mainValue !== null && mainValue >= limit.value;
  const reached = Boolean(secondPhase || capped);
  const stateText = secondPhase ? '触顶后 · 第二段'
    : capped ? '触及上限'
      : limit ? '上限内'
        : p >= 1 ? '绘制完成' : '绘制中';
  let gapText = '';
  if (series.length > 1) {
    const other = valueAt(series[1].values, p);
    if (mainValue !== null && other !== null) gapText = ' · Δ ' + fmt(Math.abs(mainValue - other));
  }
  const readout = fmt(mainValue) + unit + gapText;
  const focus = primaryLength > 1 ? Math.round(qMain) : 0;

  const parts = [];
  if (band) {
    const top = yAt(band.high), bottom = yAt(band.low);
    parts.push('<span class="va-ext-trend-band" data-ext-kind="band" style="top:' + pct(top) + ';height:' + pct(bottom - top) + '"><span>' + esc(band.label) + '</span></span>');
  }
  if (limit && limit.value !== null) {
    parts.push('<span class="va-ext-trend-limit" data-ext-kind="limit" style="top:' + pct(yAt(limit.value)) + '"><span>' + esc(limit.label + ' ' + limit.value) + '</span></span>');
  }
  if (interval) {
    if (interval.axis === 'x') {
      const maxIndex = Math.max(1, Math.max(...series.map(entry => entry.values.length - 1)));
      const left = (interval.from / maxIndex) * 100;
      const right = (interval.to / maxIndex) * 100;
      parts.push('<span class="va-ext-trend-interval" data-ext-axis="x" style="left:' + pct(left) + ';width:' + pct(right - left) + ';top:0;bottom:0"><span>' + esc(interval.label) + '</span></span>');
    } else {
      const top = yAt(interval.high), height = yAt(interval.low) - top;
      if (interval.at !== null) {
        const maxIndex = Math.max(1, primaryLength - 1);
        const left = clamp((interval.at / maxIndex) * 100, 0, 100);
        parts.push('<span class="va-ext-trend-interval" data-ext-axis="y" style="left:' + pct(left) + ';top:' + pct(top) + ';height:' + pct(height) + '"><span>' + esc(interval.label) + '</span></span>');
      } else {
        parts.push('<span class="va-ext-trend-interval" data-ext-axis="y" style="left:0;right:0;top:' + pct(top) + ';height:' + pct(height) + '"><span>' + esc(interval.label) + '</span></span>');
      }
    }
  }

  const lines = [];
  series.forEach((entry, seriesIndex) => {
    if (entry.secondFrom !== null && entry.secondFrom > 0 && entry.secondFrom < entry.values.length - 1) {
      const first = polyline(entry.values, yAt, 0, entry.secondFrom, p);
      if (first) lines.push('<polyline class="va-ext-trend-line" data-series="' + seriesIndex + '" points="' + first + '"></polyline>');
      const second = polyline(entry.values, yAt, entry.secondFrom, null, p);
      if (second) lines.push('<polyline class="va-ext-trend-line" data-series="' + seriesIndex + '" data-stage="second" points="' + second + '"></polyline>');
    } else {
      const points = polyline(entry.values, yAt, 0, null, p);
      if (points) lines.push('<polyline class="va-ext-trend-line" data-series="' + seriesIndex + '" points="' + points + '"></polyline>');
    }
    if (entry.second.length) {
      const points = polyline(entry.second, yAt, 0, null, p);
      if (points) lines.push('<polyline class="va-ext-trend-line" data-series="' + seriesIndex + '" data-stage="second" points="' + points + '"></polyline>');
    }
  });
  if (limit && limit.second.length) {
    const points = polyline(limit.second, yAt, 0, null, p);
    if (points) lines.push('<polyline class="va-ext-trend-line" data-series="0" data-stage="second" points="' + points + '"></polyline>');
  }

  const dots = series.map((entry, seriesIndex) => {
    const value = valueAt(entry.values, p);
    if (value === null) return '';
    return '<i class="va-ext-trend-dot" data-series="' + seriesIndex + '" style="left:' + pct(p * 100) + ';top:' + pct(yAt(value)) + '"></i>';
  }).join('');

  const legendSeries = series.map((entry, index) =>
    '<span class="va-ext-trend-key"><i data-series="' + index + '"></i>' + esc(entry.label) + '</span>'
  ).join('');
  const legendExtras = [
    limit ? '<span class="va-ext-trend-key"><i data-kind="limit"></i>' + esc(limit.label) + '</span>' : '',
    band ? '<span class="va-ext-trend-key"><i data-kind="band"></i>' + esc(band.label) + '</span>' : ''
  ].join('');

  const body = parts.join('') +
    '<svg class="va-ext-trend-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + lines.join('') + '</svg>' +
    '<i class="va-ext-trend-scan" data-ext-kind="scan" style="left:' + pct(p * 100) + '"></i>' + dots;

  return '<div class="va-ext va-ext-trend" data-ext-module="trend-lines" data-ext-type="' + esc(String(ext.type)) +
    '" data-ext-phase="' + (p >= 1 ? 'settled' : 'drawing') + '" data-ext-progress="' + p.toFixed(4) +
    '" data-ext-focus="' + focus + '" data-ext-points="' + primaryLength + '" data-ext-reached="' + (reached ? 'true' : 'false') +
    '" data-ext-second="' + (secondPhase ? 'true' : 'false') + '" data-ext-value="' + (mainValue === null ? '' : mainValue.toFixed(4)) +
    '" style="--va-ext-p:' + (p * 100).toFixed(2) + '%">' + css +
    '<div class="va-ext-trend-head"><b class="va-ext-trend-title">' + esc(textLabel(ext.title, '趋势补充')) + '</b>' +
    '<span class="va-ext-trend-state">' + esc(stateText) + '</span>' +
    '<span class="va-ext-trend-readout" data-ext-kind="readout">' + esc(readout) + '</span></div>' +
    '<div class="va-ext-trend-plot" data-ext-kind="plot">' + body + '</div>' +
    '<div class="va-ext-trend-foot">' + legendSeries + legendExtras +
    (gapText ? '<span class="va-ext-trend-note">' + esc(gapText.replace(/^ · /, '')) + '</span>' : '') + '</div></div>';
}
