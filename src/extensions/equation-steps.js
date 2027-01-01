import {esc} from '../core/html.js';

/**
 * equation-steps — optional extension strip (rendered below the main derivation).
 *
 * scene.extension.type : 'term-expand' | 'expand' | 'terms' | 'equation-steps'
 *                        | 'softmax-stable' | 'softmax'
 * scene.extension.mode : 'terms' (default) | 'softmax' (overrides the type)
 *
 * Term expansion:
 *   formula       formula fragment (fallback: current scene.items[].title)
 *   terms|legend  [{symbol|term, meaning|text, mini|shape, values?:number[]}]
 *   label         small caption for the formula
 *   mini is one of 'saturate' | 'linear' | 'gauss' | 'step' | 'bar'.
 *   Fallback: scene.variables[{symbol,meaning}] used by the current formula;
 *   otherwise a labelled sample. One term is explained per beat, with its
 *   occurrence marked in the formula.
 *
 * Softmax stabilisation:
 *   logits|values|scores  number[] (first 5 are used)
 *   Shows exp(z) overflow, then z − max(z), then the normalised probabilities.
 */

const TERM_TYPES = new Set(['term-expand', 'expand', 'terms', 'equation-steps']);
const SOFTMAX_TYPES = new Set(['softmax-stable', 'softmax']);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const text = value => typeof value === 'string' ? value : finite(value) ? String(value) : '';

function clean(value, fallback, limit) {
  const result = text(value).trim();
  return result ? result.slice(0, limit) : fallback;
}

function fmt(value, digits = 3) {
  if (!finite(value)) return value > 0 ? '∞' : '—';
  if (value !== 0 && Math.abs(value) < 1e-3) return value.toExponential(2);
  return String(Number(value.toFixed(digits)));
}

function fmtScientific(value) {
  if (!Number.isFinite(value)) return value > 0 ? '∞' : 'NaN';
  if (value === 0) return '0';
  if (Math.abs(value) >= 1e5 || Math.abs(value) < 1e-3) return value.toExponential(2);
  return String(Number(value.toFixed(3)));
}

function mentions(body, symbol) {
  const needle = text(symbol).trim();
  if (!needle) return false;
  if (!/^[A-Za-z0-9_]+$/.test(needle)) return body.includes(needle);
  for (let from = 0; ;) {
    const at = body.indexOf(needle, from);
    if (at < 0) return false;
    const before = at > 0 ? body.charAt(at - 1) : '';
    const after = body.charAt(at + needle.length);
    if (!/[A-Za-z0-9_]/.test(before) && !/[A-Za-z0-9_]/.test(after)) return true;
    from = at + needle.length;
  }
}

function highlightSymbol(formula, symbol) {
  const needle = text(symbol).trim();
  if (!needle) return esc(formula);
  let at = -1;
  if (/^[A-Za-z0-9_]+$/.test(needle)) {
    for (let from = 0; ;) {
      const index = formula.indexOf(needle, from);
      if (index < 0) break;
      const before = index > 0 ? formula.charAt(index - 1) : '';
      const after = formula.charAt(index + needle.length);
      if (!/[A-Za-z0-9_]/.test(before) && !/[A-Za-z0-9_]/.test(after)) { at = index; break; }
      from = index + needle.length;
    }
  } else {
    at = formula.indexOf(needle);
  }
  if (at < 0) return esc(formula);
  return esc(formula.slice(0, at)) +
    `<mark class="va-ext-eq-term-mark">${esc(needle)}</mark>` +
    esc(formula.slice(at + needle.length));
}

function normalizeTerm(raw, index) {
  if (typeof raw === 'string') {
    const symbol = clean(raw, '', 24);
    return symbol ? {symbol, meaning: '', mini: '', values: [], label: `term-${index + 1}`} : null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const symbol = clean(raw.symbol ?? raw.term ?? raw.name, '', 24);
  if (!symbol) return null;
  const values = Array.isArray(raw.values) ? raw.values.map(Number).filter(Number.isFinite).slice(0, 24) : [];
  return {
    symbol,
    meaning: clean(raw.meaning ?? raw.text ?? raw.explain ?? raw.note, '', 90),
    mini: clean(raw.mini ?? raw.shape ?? raw.kind, '', 20).toLowerCase(),
    values,
    label: `term-${index + 1}`
  };
}

function sampleTerms() {
  return {
    formula: 'p = softmax(W·x + b)',
    terms: [
      {symbol: 'softmax', meaning: '把各类打分归一化为概率分布', mini: 'saturate'},
      {symbol: 'W', meaning: '权重矩阵，把输入映射为各类打分', mini: 'linear'},
      {symbol: 'x', meaning: '输入特征向量', mini: 'bar'},
      {symbol: 'b', meaning: '偏置项，平移各类打分', mini: 'gauss'}
    ]
  };
}

function stepIndexAt(duration, time, items) {
  const count = items.length;
  let active = -1;
  items.forEach((item, index) => {
    const fallback = count <= 1 ? 0 : Math.min(duration * index / count, (duration - .9) * (index / (count - 1)));
    const at = item && finite(item.enterAt) ? item.enterAt : fallback;
    if (time >= at) active = index;
  });
  return active;
}

function miniSeries(term) {
  if (Array.isArray(term.values) && term.values.length >= 2) return term.values.slice(0, 24);
  if (!term.mini) return null;
  if (term.mini === 'bar') return [.35, .6, .85, .5];
  const generators = {
    saturate: u => 1 - Math.exp(-3 * u),
    linear: u => u,
    gauss: u => Math.exp(-(((u - .5) / .2) ** 2)),
    step: u => u < .35 ? .15 : .85
  };
  const generator = generators[term.mini];
  if (!generator) return null;
  return Array.from({length: 21}, (_, index) => generator(index / 20));
}

function miniSvg(series, bars) {
  if (!series || series.length < 2) return '';
  const width = 64, height = 40, pad = 5;
  const min = Math.min(...series), max = Math.max(...series);
  const span = max - min > 0 ? max - min : 1;
  if (bars) {
    const step = (width - pad * 2) / series.length;
    const barWidth = Math.max(2, step * .62);
    return `<svg class="va-ext-eq-mini-svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">` +
      series.map((value, index) => {
        const barHeight = Math.max(2, (value - min) / span * (height - pad * 2));
        return `<rect class="va-ext-eq-bar" x="${(pad + step * index + (step - barWidth) / 2).toFixed(2)}" y="${(height - pad - barHeight).toFixed(2)}" width="${barWidth.toFixed(2)}" height="${barHeight.toFixed(2)}" rx="1"/>`;
      }).join('') + `</svg>`;
  }
  const points = series.map((value, index) => {
    const x = pad + index / (series.length - 1) * (width - pad * 2);
    const y = height - pad - (value - min) / span * (height - pad * 2);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(' ');
  return `<svg class="va-ext-eq-mini-svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">` +
    `<line class="va-ext-eq-mini-axis" x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}"/>` +
    `<polyline class="va-ext-eq-mini-line" points="${points}"/></svg>`;
}

const css = `<style>
.va-ext-eq{box-sizing:border-box;display:flex;flex-direction:column;flex:none;width:100%;height:120px;max-height:100%;padding:7px 11px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid var(--va-accent);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:11px/1.25 system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}
.va-ext-eq *,.va-ext-eq *::before,.va-ext-eq *::after{box-sizing:border-box}
.va-ext-eq .va-ext-eq-head{display:flex;align-items:center;gap:6px;flex:none;height:15px;min-width:0;color:var(--va-muted);font-size:10px;line-height:1.2;white-space:nowrap}
.va-ext-eq .va-ext-eq-kicker{flex:none;color:var(--va-accent);font-weight:750;letter-spacing:.05em}
.va-ext-eq .va-ext-eq-flow{flex:none;color:var(--va-ink);font:600 10px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-eq .va-ext-eq-meta{min-width:0;margin-left:auto;overflow:hidden;text-overflow:ellipsis;font-weight:600;font-variant-numeric:tabular-nums}
.va-ext-eq .va-ext-eq-progress{flex:1 1 auto;display:block;height:3px;min-width:18px;margin-left:4px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper))}
.va-ext-eq .va-ext-eq-progress i{display:block;height:100%;border-radius:2px;background:var(--va-accent)}
.va-ext-eq .va-ext-eq-tag{flex:none;padding:2px 4px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:600;line-height:1}
.va-ext-eq .va-ext-eq-alert{flex:none;padding:2px 5px;border-radius:2px;background:var(--va-accent);color:var(--va-paper);font-size:9px;font-weight:750;line-height:1}
.va-ext-eq .va-ext-eq-body{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px;flex:1 1 auto;min-height:0;margin-top:4px;overflow:hidden}
.va-ext-eq .va-ext-eq-formula-pane{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0;min-height:0;padding:3px 9px;overflow:hidden;border:1px solid var(--va-rule);border-radius:3px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper))}
.va-ext-eq .va-ext-eq-caption{flex:none;color:var(--va-muted);font-size:9px;font-weight:650;line-height:1.2;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-eq .va-ext-eq-formula{display:-webkit-box;margin:0;overflow:hidden;color:var(--va-ink);font:600 14px/1.4 "Noto Serif CJK SC","Songti SC","SimSun","Times New Roman",Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:3}
.va-ext-eq .va-ext-eq-term-mark{padding:0 2px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 16%,var(--va-paper));color:var(--va-ink);box-shadow:inset 0 -2px 0 var(--va-accent)}
.va-ext-eq .va-ext-eq-term-pane{display:grid;grid-template-columns:54px minmax(0,1fr) 68px;align-items:center;gap:7px;min-width:0;min-height:0;padding:4px 8px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-accent) 38%,var(--va-rule));border-radius:3px;background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 30%,var(--va-paper))}
.va-ext-eq .va-ext-eq-symbolbox{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;height:100%;overflow:hidden}
.va-ext-eq .va-ext-eq-symbol{display:block;max-width:100%;padding:3px 5px;overflow:hidden;border:1px solid var(--va-accent);border-radius:3px;background:var(--va-paper);color:var(--va-accent);font:750 14px/1.15 "Noto Serif CJK SC","Songti SC","SimSun",Georgia,serif;white-space:nowrap;text-overflow:ellipsis}
.va-ext-eq .va-ext-eq-symbol[data-long=true]{font-size:10.5px}
.va-ext-eq .va-ext-eq-term-index{flex:none;color:var(--va-muted);font:600 9px/1 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-eq .va-ext-eq-meaning{display:-webkit-box;min-width:0;margin:0;overflow:hidden;color:var(--va-ink);font-size:11.5px;line-height:1.4;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:3}
.va-ext-eq .va-ext-eq-mini{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0;height:100%;overflow:hidden}
.va-ext-eq .va-ext-eq-mini-cap{flex:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:8.5px;font-weight:600;line-height:1.2}
.va-ext-eq .va-ext-eq-mini-svg{display:block;flex:1 1 auto;width:100%;max-height:40px;min-height:0;overflow:visible}
.va-ext-eq .va-ext-eq-mini-axis{stroke:var(--va-rule);stroke-width:1}
.va-ext-eq .va-ext-eq-mini-line{fill:none;stroke:var(--va-accent);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.va-ext-eq .va-ext-eq-bar{fill:var(--va-accent);opacity:.82}
.va-ext-eq .va-ext-eq-glyph{display:grid;place-items:center;width:100%;height:32px;overflow:hidden;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font:700 10px/1.1 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-eq .va-ext-eq-table{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;margin-top:3px;overflow:hidden}
.va-ext-eq .va-ext-eq-tr{display:grid;grid-template-columns:minmax(0,.72fr) minmax(0,.9fr) minmax(0,.72fr) minmax(0,.95fr) minmax(0,1.2fr);align-items:center;gap:6px;min-width:0}
.va-ext-eq .va-ext-eq-th{flex:none;height:14px;padding:0 6px;color:var(--va-muted);font:600 9px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;border-bottom:1px solid var(--va-rule);white-space:nowrap}
.va-ext-eq .va-ext-eq-th span{text-align:right}
.va-ext-eq .va-ext-eq-tbody{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-height:0;padding-top:2px}
.va-ext-eq .va-ext-eq-row{flex:1 1 0;min-height:0;padding:0 6px;overflow:hidden;border:1px solid transparent;border-left:2px solid var(--va-rule);border-radius:2px;background:color-mix(in srgb,var(--va-soft) 18%,var(--va-paper))}
.va-ext-eq .va-ext-eq-num{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:650 10.5px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums;text-align:right}
.va-ext-eq .va-ext-eq-num b{color:var(--va-ink)}
.va-ext-eq .va-ext-eq-num[data-overflow=true]{color:var(--va-accent);font-weight:800}
.va-ext-eq .va-ext-eq-shift{color:var(--va-accent);font-weight:700}
.va-ext-eq .va-ext-eq-pending{color:var(--va-rule);font:700 10px/1 ui-monospace,SFMono-Regular,Consolas,monospace;text-align:right}
.va-ext-eq .va-ext-eq-prob{display:flex;align-items:center;gap:5px;min-width:0}
.va-ext-eq .va-ext-eq-prob b{flex:none;font:750 10px/1.1 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-ext-eq .va-ext-eq-prob-track{display:block;flex:1 1 auto;height:5px;min-width:8px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper))}
.va-ext-eq .va-ext-eq-prob-track i{display:block;height:100%;border-radius:2px;background:var(--va-accent)}
</style>`;

function renderTerms(scene, ext, context) {
  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  const steps = Array.isArray(scene.items) ? scene.items.filter(item => item && typeof item === 'object') : [];
  const stepIndex = steps.length ? Math.max(0, stepIndexAt(duration, time, steps)) : -1;
  const step = stepIndex >= 0 ? steps[stepIndex] : null;

  let formula = clean(ext.formula, '', 160);
  if (!formula && step) formula = clean(step.title, '', 160);
  const label = clean(ext.label ?? step?.label, '', 28);

  const explicitRaw = Array.isArray(ext.terms) ? ext.terms : Array.isArray(ext.legend) ? ext.legend : null;
  let terms = explicitRaw ? explicitRaw.map(normalizeTerm).filter(Boolean) : [];
  let fromVariables = false;
  if (!terms.length) {
    terms = (Array.isArray(scene.variables) ? scene.variables : []).map(normalizeTerm).filter(Boolean);
    fromVariables = terms.length > 0;
  }

  let sample = false;
  if (!formula) { formula = sampleTerms().formula; sample = true; }
  if (!terms.length) { terms = sampleTerms().terms.map(normalizeTerm).filter(Boolean); sample = true; fromVariables = false; }
  if (fromVariables && formula) {
    const used = terms.filter(term => mentions(formula, term.symbol));
    if (used.length) terms = used;
  }
  if (!terms.length) return '';

  const activeIndex = Math.min(terms.length - 1, Math.floor(progress * terms.length));
  const active = terms[activeIndex];
  const percent = Math.round(progress * 100);
  const series = miniSeries(active);
  const mini = series ? miniSvg(series, active.mini === 'bar') : '';

  const formulaMarkup = highlightSymbol(formula, active.symbol);
  const symbolLong = [...active.symbol].length > 6;

  return css +
    `<div class="va-ext-eq" role="group" aria-label="公式项展开" data-ext-type="${esc(ext.type)}" data-ext-active="${activeIndex}" data-ext-progress="${percent}">` +
      `<div class="va-ext-eq-head"><span class="va-ext-eq-kicker">项展开 · term map</span>${sample ? '<span class="va-ext-eq-tag">示例数据</span>' : ''}` +
        `<span class="va-ext-eq-progress" aria-hidden="true"><i style="width:${(progress * 100).toFixed(1)}%"></i></span>` +
        `<span class="va-ext-eq-meta">${activeIndex + 1} / ${terms.length} 项 · ${percent}%</span></div>` +
      `<div class="va-ext-eq-body">` +
        `<div class="va-ext-eq-formula-pane">` +
          `<span class="va-ext-eq-caption">公式片段${label ? ` · ${esc(label)}` : ''}</span>` +
          `<p class="va-ext-eq-formula">${formulaMarkup}</p>` +
        `</div>` +
        `<div class="va-ext-eq-term-pane">` +
          `<div class="va-ext-eq-symbolbox"><span class="va-ext-eq-symbol" data-long="${symbolLong}" title="${esc(active.symbol)}">${esc(active.symbol)}</span><span class="va-ext-eq-term-index">${activeIndex + 1}</span></div>` +
          `<p class="va-ext-eq-meaning" title="${esc(active.meaning)}">${esc(active.meaning || '—')}</p>` +
          `<div class="va-ext-eq-mini">${mini || `<span class="va-ext-eq-glyph" title="${esc(active.symbol)}">${esc([...active.symbol].slice(0, 5).join(''))}</span>`}<span class="va-ext-eq-mini-cap">${mini ? '局部形状 · 示意' : '符号图例'}</span></div>` +
        `</div>` +
      `</div>` +
    `</div>`;
}

function renderSoftmax(scene, ext, context) {
  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  const raw = Array.isArray(ext.logits) ? ext.logits : Array.isArray(ext.values) ? ext.values : Array.isArray(ext.scores) ? ext.scores : [];
  let logits = raw.map(Number).filter(Number.isFinite).slice(0, 5);
  let sample = false;
  if (!logits.length) { logits = [1000, 1001, 1002]; sample = true; }

  const max = Math.max(...logits);
  const shifted = logits.map(value => value - max);
  const shiftedExp = shifted.map(value => Math.exp(value));
  const naiveExp = logits.map(value => Math.exp(value));
  const sum = shiftedExp.reduce((total, value) => total + value, 0);
  const probs = shiftedExp.map(value => sum > 0 ? value / sum : 0);
  const overflow = naiveExp.some(value => !Number.isFinite(value));

  const phaseIndex = Math.min(2, Math.floor(progress * 3));
  const phase = ['naive', 'shift', 'normalize'][phaseIndex];
  const showShift = phaseIndex >= 1;
  const showProb = phaseIndex >= 2;

  const rows = logits.map((value, index) => {
    const naiveText = fmtScientific(naiveExp[index]);
    const naivePending = phaseIndex < 0;
    const shiftCell = `<span class="va-ext-eq-num va-ext-eq-shift">${showShift ? fmt(shifted[index]) : '<span class="va-ext-eq-pending">·</span>'}</span>`;
    const expCell = `<span class="va-ext-eq-num">${showShift ? fmt(shiftedExp[index]) : '<span class="va-ext-eq-pending">·</span>'}</span>`;
    const probCell = showProb
      ? `<span class="va-ext-eq-prob"><b>${(probs[index] * 100).toFixed(1)}%</b><span class="va-ext-eq-prob-track" aria-hidden="true"><i style="width:${(probs[index] * 100).toFixed(2)}%"></i></span></span>`
      : `<span class="va-ext-eq-pending">·</span>`;
    return `<div class="va-ext-eq-tr va-ext-eq-row" data-logit-index="${index}">` +
      `<span class="va-ext-eq-num"><b>${fmt(value)}</b></span>` +
      `<span class="va-ext-eq-num" data-overflow="${!Number.isFinite(naiveExp[index])}" title="${naivePending ? '' : esc(`exp(${fmt(value)}) = ${naiveText}`)}">${naivePending ? '·' : naiveText}</span>` +
      shiftCell + expCell + probCell +
      `</div>`;
  }).join('');

  return css +
    `<div class="va-ext-eq" role="group" aria-label="softmax 数值稳定改写" data-ext-type="${esc(ext.type)}" data-ext-phase="${phase}" data-ext-max="${esc(String(Number(max.toPrecision(12))))}">` +
      `<div class="va-ext-eq-head"><span class="va-ext-eq-kicker">softmax 稳定改写</span><span class="va-ext-eq-flow">z − max(z) → exp → 归一</span>${sample ? '<span class="va-ext-eq-tag">示例数据</span>' : ''}` +
        `${overflow && phaseIndex === 0 ? '<span class="va-ext-eq-alert">exp(z) 溢出</span>' : ''}` +
        `<span class="va-ext-eq-meta">max z = ${fmt(max)} · ${phaseIndex + 1} / 3</span></div>` +
      `<div class="va-ext-eq-table">` +
        `<div class="va-ext-eq-tr va-ext-eq-th"><span>z</span><span>exp(z)</span><span>z − max</span><span>exp(z − max)</span><span>softmax</span></div>` +
        `<div class="va-ext-eq-tbody">${rows}</div>` +
      `</div>` +
    `</div>`;
}

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object') return '';
  if (!TERM_TYPES.has(ext.type) && !SOFTMAX_TYPES.has(ext.type)) return '';
  const mode = ext.mode === 'softmax' || ext.mode === 'softmax-stable' || ext.mode === 'stable' ? 'softmax'
    : ext.mode === 'terms' || ext.mode === 'term-expand' || ext.mode === 'expand' ? 'terms'
    : SOFTMAX_TYPES.has(ext.type) ? 'softmax' : 'terms';
  return mode === 'softmax' ? renderSoftmax(scene, ext, context) : renderTerms(scene, ext, context);
}
