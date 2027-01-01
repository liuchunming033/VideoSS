import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// weight-inspect: three views stay visible together while focus moves from the
// input×neuron weight board, to the 2D activation projection, to paired
// before/after output dots, and finally to trial/sparsity convergence.
const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const txt = value => (typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value));
const floor3 = value => Math.floor(value * 1000) / 1000;

function durationOf(scene, context) {
  const raw = num(scene?.duration, NaN);
  if (Number.isFinite(raw) && raw > 0) return Math.max(.1, raw);
  const spec = num(context?.spec?.duration, NaN);
  return Number.isFinite(spec) && spec > 0 ? Math.max(.1, spec) : 10;
}

function cueSpan(context, duration, at, span) {
  if (typeof context?.cue !== 'function') return;
  const start = floor3(clamp(num(at, 0), 0, Math.max(0, duration - .02)));
  const limit = Math.max(.001, duration - start);
  const length = floor3(clamp(num(span, .01), .001, limit));
  context.cue({at: start, duration: Math.max(.001, Math.min(length, limit)), preset: 'none'});
}

function fmtWeight(value) {
  const n = Math.round(value * 100) / 100;
  if (n === 0) return '0';
  return (n > 0 ? '+' : '−') + String(Math.abs(n)).replace(/^0/, '');
}

function fmtNumber(value, digits = 2) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  const factor = 10 ** digits;
  return String(Math.round(n * factor) / factor);
}

const css = `<style>
.va-weight-inspect{--va-wi-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-wi-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:7px;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 13px 9px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 18%,var(--va-paper));color:var(--va-ink);font-family:var(--va-wi-sans);text-align:left;box-sizing:border-box}
.va-weight-inspect *{box-sizing:border-box}
.va-weight-inspect .va-wi-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;height:16px;min-width:0}
.va-weight-inspect .va-wi-eyebrow{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em}
.va-weight-inspect .va-wi-eyebrow i{display:inline-block;margin-left:5px;padding:0 3px;border:1px solid color-mix(in srgb,var(--va-rule) 50%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:8.5px;font-style:normal;font-weight:700;letter-spacing:0;vertical-align:1px}
.va-weight-inspect .va-wi-meters{display:flex;flex:none;align-items:baseline;gap:12px;min-width:0}
.va-weight-inspect .va-wi-meter{display:inline-flex;align-items:baseline;gap:4px;white-space:nowrap;color:var(--va-muted);font-size:9.5px;font-weight:600}
.va-weight-inspect .va-wi-meter em{font-style:normal;font-weight:650}
.va-weight-inspect .va-wi-meter b{color:var(--va-ink);font:750 12px/1 var(--va-wi-mono);font-variant-numeric:tabular-nums}
.va-weight-inspect .va-wi-meter small{color:var(--va-muted);font-size:9px}
.va-weight-inspect[data-weight-inspect-phase="trials"] .va-wi-meter[data-meter="trials"] b,.va-weight-inspect[data-weight-inspect-phase="done"] .va-wi-meter b{color:var(--va-accent)}
.va-weight-inspect .va-wi-views{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;flex:1 1 auto;min-height:0;min-width:0}
.va-weight-inspect .va-wi-view{display:flex;flex-direction:column;min-width:0;min-height:0;padding:7px 8px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:5px;background:color-mix(in srgb,var(--va-paper) 78%,var(--va-soft));overflow:hidden}
.va-weight-inspect .va-wi-view[data-active="true"]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 4%,var(--va-paper));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-accent) 24%,transparent)}
.va-weight-inspect .va-wi-view-head{display:flex;flex:none;align-items:baseline;gap:5px;height:15px;margin-bottom:5px;min-width:0;overflow:hidden;white-space:nowrap}
.va-weight-inspect .va-wi-no{flex:none;color:var(--va-muted);font:650 8.5px/1.2 var(--va-wi-mono)}
.va-weight-inspect .va-wi-title{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-ink);font-size:11.5px;font-weight:750;line-height:1.2}
.va-weight-inspect .va-wi-title .va-icon{display:inline-block;vertical-align:-2px;margin-right:3px}
.va-weight-inspect .va-wi-sub{flex:none;margin-left:auto;color:var(--va-muted);font-size:9px;font-weight:500;line-height:1.2}
.va-weight-inspect .va-wi-matrix{display:grid;flex:1 1 auto;grid-auto-rows:minmax(0,1fr);gap:2px;min-height:0;min-width:0}
.va-weight-inspect .va-wi-cell{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;overflow:hidden;border-radius:2px;font:650 8.5px/1 var(--va-wi-mono);letter-spacing:-.02em}
.va-weight-inspect .va-wi-cell[data-scan="true"]{position:relative;z-index:1;box-shadow:0 0 0 2px var(--va-accent),0 0 0 3px var(--va-paper)}
.va-weight-inspect .va-wi-plot{position:relative;flex:1 1 auto;min-height:0;min-width:0;margin-left:2px;border-left:1px solid color-mix(in srgb,var(--va-rule) 52%,var(--va-paper));border-bottom:1px solid color-mix(in srgb,var(--va-rule) 52%,var(--va-paper));background-image:linear-gradient(to right,color-mix(in srgb,var(--va-rule) 16%,transparent) 1px,transparent 1px),linear-gradient(to bottom,color-mix(in srgb,var(--va-rule) 16%,transparent) 1px,transparent 1px);background-size:25% 33.333%}
.va-weight-inspect .va-wi-halo{position:absolute;display:block;border:1px dashed color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:50%;background:transparent}
.va-weight-inspect .va-wi-halo[data-tone="0"]{border-color:color-mix(in srgb,var(--va-accent) 34%,transparent);background:color-mix(in srgb,var(--va-accent) 7%,transparent)}
.va-weight-inspect .va-wi-halo[data-tone="1"]{border-color:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 45%,transparent);background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 11%,transparent)}
.va-weight-inspect .va-wi-halo[data-tone="2"]{border-color:color-mix(in srgb,var(--va-ink) 26%,transparent);background:color-mix(in srgb,var(--va-ink) 5%,transparent)}
.va-weight-inspect .va-wi-halo[data-tone="3"]{border-color:color-mix(in srgb,var(--va-muted) 30%,transparent);background:color-mix(in srgb,var(--va-muted) 7%,transparent)}
.va-weight-inspect .va-wi-dot{position:absolute;display:block;width:6px;height:6px;border-radius:50%;border:1px solid var(--va-paper);transform:translate(-50%,50%);opacity:.62}
.va-weight-inspect .va-wi-dot[data-tone="0"],.va-weight-inspect .va-wi-legend i[data-tone="0"]{background:var(--va-accent)}
.va-weight-inspect .va-wi-dot[data-tone="1"],.va-weight-inspect .va-wi-legend i[data-tone="1"]{background:var(--va-highlight,var(--va-accent))}
.va-weight-inspect .va-wi-dot[data-tone="2"],.va-weight-inspect .va-wi-legend i[data-tone="2"]{background:var(--va-ink)}
.va-weight-inspect .va-wi-dot[data-tone="3"],.va-weight-inspect .va-wi-legend i[data-tone="3"]{background:var(--va-muted)}
.va-weight-inspect .va-wi-dot[data-lit="true"]{opacity:1;width:8px;height:8px;box-shadow:0 0 0 3px color-mix(in srgb,var(--va-accent) 15%,transparent)}
.va-weight-inspect .va-wi-legend{display:flex;flex:none;align-items:center;gap:9px;height:13px;margin-top:4px;min-width:0;overflow:hidden;color:var(--va-muted);font-size:9px;font-weight:600;white-space:nowrap}
.va-weight-inspect .va-wi-legend span{display:inline-flex;align-items:center;gap:3px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-weight-inspect .va-wi-legend i{display:block;flex:none;width:6px;height:6px;border-radius:50%}
.va-weight-inspect .va-wi-bars{display:flex;flex:1 1 auto;flex-direction:column;gap:2px;min-height:0;min-width:0}
.va-weight-inspect .va-wi-bar{display:grid;grid-template-columns:50px minmax(0,1fr) 82px;align-items:center;gap:6px;flex:1 1 0;min-height:0;min-width:0}
.va-weight-inspect .va-wi-bar-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-size:10.5px;font-weight:650;line-height:1.2}
.va-weight-inspect .va-wi-bar-track{position:relative;display:block;height:100%;min-width:0;min-height:14px;border-bottom:1px solid color-mix(in srgb,var(--va-rule) 45%,var(--va-paper))}
.va-weight-inspect .va-wi-bar-before{position:absolute;top:50%;display:block;width:7px;height:7px;border-radius:50%;border:1.5px solid var(--va-muted);background:var(--va-paper);transform:translate(-50%,-50%)}
.va-weight-inspect .va-wi-bar-after{position:absolute;top:50%;display:block;width:8px;height:8px;border-radius:50%;border:1px solid var(--va-paper);background:var(--va-accent);transform:translate(-50%,-50%);box-shadow:0 0 0 1px var(--va-accent)}
.va-weight-inspect .va-wi-bar-line{position:absolute;top:50%;display:block;height:2px;background:color-mix(in srgb,var(--va-accent) 62%,var(--va-paper));transform:translateY(-50%)}
.va-weight-inspect .va-wi-bar-num{display:flex;align-items:baseline;justify-content:flex-end;gap:3px;min-width:0;overflow:hidden;white-space:nowrap;color:var(--va-muted);font-family:var(--va-wi-mono);font-size:9px;line-height:1.2;font-variant-numeric:tabular-nums}
.va-weight-inspect .va-wi-bar-num em{font-style:normal;color:var(--va-muted)}
.va-weight-inspect .va-wi-bar-num b{color:var(--va-ink);font-weight:750}
.va-weight-inspect .va-wi-empty{display:flex;flex:1 1 auto;align-items:center;justify-content:center;min-height:0;color:var(--va-muted);font-size:10.5px;text-align:center}
.va-weight-inspect .va-wi-foot{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;height:16px;min-width:0;color:var(--va-muted);font-size:10px;line-height:1.3;white-space:nowrap}
.va-weight-inspect .va-wi-status{min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.va-weight-inspect .va-wi-hint{flex:none;font-size:9.5px}
</style>`;

export function render(scene, context) {
  const duration = durationOf(scene, context);
  const time = clamp(num(context?.time, 0), 0, duration);

  const rawMatrix = Array.isArray(scene?.matrix) ? scene.matrix.filter(Array.isArray).slice(0, 8) : [];
  const rows = rawMatrix.length;
  const cols = rows ? Math.min(8, Math.max(...rawMatrix.map(row => row.length))) : 0;
  const matrix = rows && cols
    ? rawMatrix.map(row => Array.from({length: cols}, (_, index) => clamp(num(row[index], 0), -1, 1)))
    : [];
  const cellTotal = rows * cols;
  let sparseCells = 0;
  matrix.forEach(row => row.forEach(value => { if (Math.abs(value) <= .1) sparseCells++; }));
  const sparsity = cellTotal ? round(sparseCells / cellTotal * 100) : 0;
  const sparsityText = (Math.round(sparsity * 10) / 10).toFixed(1) + '%';

  const rawScatter = Array.isArray(scene?.scatter)
    ? scene.scatter.filter(point => point && typeof point === 'object').slice(0, 48)
    : [];
  const scatterBase = rawScatter.map(point => ({
    x: num(point.x, 0),
    y: num(point.y, 0),
    label: txt(point.label).trim()
  }));
  const xs = scatterBase.map(point => point.x);
  const ys = scatterBase.map(point => point.y);
  const hasPoints = scatterBase.length > 0;
  const minX = hasPoints ? Math.min(...xs) : 0;
  const maxX = hasPoints ? Math.max(...xs) : 0;
  const minY = hasPoints ? Math.min(...ys) : 0;
  const maxY = hasPoints ? Math.max(...ys) : 0;
  const withinUnit = hasPoints && xs.every(value => value >= 0 && value <= 1) && ys.every(value => value >= 0 && value <= 1);
  const norm = (value, low, high) => {
    if (withinUnit) return clamp(value, 0, 1);
    if (high - low < 1e-9) return .5;
    return clamp((value - low) / (high - low), 0, 1);
  };
  const scatter = scatterBase.map(point => ({
    ...point,
    px: floor3(4 + norm(point.x, minX, maxX) * 92),
    py: floor3(4 + norm(point.y, minY, maxY) * 92)
  }));
  const labels = [];
  scatter.forEach(point => { if (point.label && !labels.includes(point.label) && labels.length < 4) labels.push(point.label); });
  scatter.forEach(point => {
    point.tone = point.label && labels.includes(point.label) ? labels.indexOf(point.label) % 4 : 3;
  });
  const groups = labels.map((label, index) => {
    const points = scatter.filter(point => point.label === label);
    const lowX = Math.min(...points.map(point => point.px));
    const highX = Math.max(...points.map(point => point.px));
    const lowY = Math.min(...points.map(point => point.py));
    const highY = Math.max(...points.map(point => point.py));
    const left = floor3(clamp(lowX - 4, 0, 92));
    const top = floor3(clamp(100 - (highY + 4), 0, 92));
    return {
      label,
      tone: index % 4,
      left,
      top,
      width: floor3(clamp(highX - lowX + 8, 12, 100 - left)),
      height: floor3(clamp(highY - lowY + 8, 12, 100 - top))
    };
  });

  const rawBars = Array.isArray(scene?.bars)
    ? scene.bars.filter(bar => bar && typeof bar === 'object').slice(0, 6)
    : [];
  const bars = rawBars.map((bar, index) => {
    const before = clamp(num(bar.before, 0), -1e6, 1e6);
    return {
      label: txt(bar.label ?? bar.title ?? bar.name).trim() || '输出 ' + (index + 1),
      before,
      after: clamp(num(bar.after, before), -1e6, 1e6)
    };
  });
  const barValues = bars.flatMap(bar => [bar.before, bar.after]);
  const barMin = barValues.length ? Math.min(...barValues) : 0;
  const barMax = barValues.length ? Math.max(...barValues) : 0;
  const barSpan = barMax - barMin;
  const barPct = value => (Math.abs(barSpan) < 1e-9 ? 50 : 9 + clamp((value - barMin) / barSpan, 0, 1) * 82);

  const trialTotal = Math.max(0, Math.min(9999, Math.round(num(scene?.trials, 128))));

  const t1 = duration * .28;
  const t2 = duration * .5;
  const t3 = duration * .72;
  const t4 = duration * .95;
  cueSpan(context, duration, 0, t1);
  cueSpan(context, duration, t1, t2 - t1);
  cueSpan(context, duration, t2, t3 - t2);
  cueSpan(context, duration, t3, t4 - t3);
  cueSpan(context, duration, t4, duration - t4);

  const phase = time >= t4 ? 'done' : time >= t3 ? 'trials' : time >= t2 ? 'outputs' : time >= t1 ? 'activations' : 'weights';
  const scanIndex = phase === 'weights' && cellTotal
    ? Math.min(cellTotal - 1, Math.floor(clamp(time / Math.max(t1, 1e-6)) * cellTotal))
    : -1;
  const activationProgress = phase === 'activations'
    ? clamp((time - t1) / Math.max(t2 - t1, 1e-6))
    : phase === 'weights' ? 0 : 1;
  const litCount = Math.floor(activationProgress * scatter.length + 1e-9);
  const outputProgress = phase === 'outputs'
    ? 1 - (1 - clamp((time - t2) / Math.max(t3 - t2, 1e-6))) ** 3
    : phase === 'trials' || phase === 'done' ? 1 : 0;
  let trialNow = 0;
  if (phase === 'done') trialNow = trialTotal;
  else if (phase === 'trials') trialNow = Math.floor(clamp((time - t3) / Math.max(t4 - t3, 1e-6)) * trialTotal + 1e-9);
  const activeView = phase === 'weights' || phase === 'activations' || phase === 'outputs' ? phase : 'none';

  const sourceItems = Array.isArray(scene?.items) ? scene.items : [];
  const itemAt = index => (sourceItems[index] && typeof sourceItems[index] === 'object' ? sourceItems[index] : null);
  const panelHead = (step, title, sub, item) =>
    '<div class="va-wi-view-head"><span class="va-wi-no">' + step + '</span><span class="va-wi-title">' +
    (item ? itemIcon(item, {size: 12}) : '') + esc(title) + '</span><span class="va-wi-sub">' + esc(sub) + '</span></div>';

  let matrixHtml;
  if (cellTotal) {
    matrixHtml = '<div class="va-wi-matrix" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr))" data-matrix-rows="' + rows + '" data-matrix-cols="' + cols + '">' +
      matrix.map((row, rowIndex) => row.map((value, colIndex) => {
        const ratio = clamp(Math.abs(value), 0, 1);
        const tone = value >= 0 ? 'var(--va-accent)' : 'var(--va-highlight,var(--va-accent))';
        const background = 'color-mix(in srgb,' + tone + ' ' + Math.round(ratio * 84) + '%,var(--va-paper))';
        const foreground = value >= 0 && ratio > .55 ? 'var(--va-paper)' : value === 0 ? 'var(--va-muted)' : 'var(--va-ink)';
        const index = rowIndex * cols + colIndex;
        return '<span class="va-wi-cell" data-w="' + round(value) + '" data-zero="' + (Math.abs(value) <= .1) + '" data-scan="' + (index === scanIndex) +
          '" style="background:' + background + ';color:' + foreground + '" title="输入 ' + (rowIndex + 1) + ' → 神经元 ' + (colIndex + 1) + ' = ' + round(value) + '">' +
          esc(fmtWeight(value)) + '</span>';
      }).join('')).join('') + '</div>';
  } else {
    matrixHtml = '<div class="va-wi-empty">暂无权重矩阵</div>';
  }

  const halosHtml = groups.map(group => '<i class="va-wi-halo" data-tone="' + group.tone + '" style="left:' + group.left + '%;top:' + group.top +
    '%;width:' + group.width + '%;height:' + group.height + '%"></i>').join('');
  const dotsHtml = scatter.map((point, index) => '<i class="va-wi-dot" data-tone="' + point.tone + '" data-lit="' + (index < litCount) +
    '" data-cluster="' + esc(point.label) + '" data-point-index="' + index + '" style="left:' + point.px + '%;bottom:' + point.py + '%" title="' +
    esc((point.label || '未标注') + ' · (' + fmtNumber(point.x) + ', ' + fmtNumber(point.y) + ')') + '"></i>').join('');
  const scatterHtml = hasPoints
    ? '<div class="va-wi-plot" data-points="' + scatter.length + '" data-clusters="' + labels.length + '">' + halosHtml + dotsHtml + '</div>' +
      (labels.length ? '<div class="va-wi-legend">' + labels.map((label, index) =>
        '<span><i data-tone="' + (index % 4) + '"></i>' + esc(label) + '</span>').join('') + '</div>' : '')
    : '<div class="va-wi-empty">暂无激活投影</div>';

  const barsHtml = bars.length
    ? '<div class="va-wi-bars">' + bars.map(bar => {
        const beforePct = barPct(bar.before);
        const current = bar.before + (bar.after - bar.before) * outputProgress;
        const currentPct = barPct(current);
        const left = Math.min(beforePct, currentPct);
        const width = Math.abs(currentPct - beforePct);
        return '<div class="va-wi-bar" data-before="' + round(bar.before) + '" data-after="' + round(bar.after) + '" data-value="' + round(current) + '">' +
          '<span class="va-wi-bar-label" title="' + esc(bar.label) + '">' + esc(bar.label) + '</span>' +
          '<span class="va-wi-bar-track"><i class="va-wi-bar-before" style="left:' + round(beforePct) + '%"></i>' +
          '<i class="va-wi-bar-line" style="left:' + round(left) + '%;width:' + round(width) + '%"></i>' +
          '<i class="va-wi-bar-after" style="left:' + round(currentPct) + '%"></i></span>' +
          '<span class="va-wi-bar-num"><em>' + esc(fmtNumber(bar.before)) + '</em><span aria-hidden="true">→</span><b>' + esc(fmtNumber(current)) + '</b></span></div>';
      }).join('') + '</div>'
    : '<div class="va-wi-empty">暂无输出对比</div>';

  let status;
  if (phase === 'weights') status = '01 扫描权重棋盘 · 颜色越深 |w| 越大';
  else if (phase === 'activations') status = '02 激活投影到二维 · 同簇样本依次点亮';
  else if (phase === 'outputs') status = '03 输出列配对 · 空心=改动前 / 实心=改动后';
  else if (phase === 'trials') status = '04 试验计数收束 · |w| ≤ 0.1 占 ' + sparsityText;
  else status = '三视图检查完成 · 试验 ' + trialTotal + ' 次 · 极稀疏 ' + sparsityText;

  return css + '<div class="va-weight-inspect" data-weight-inspect-phase="' + phase + '" data-trials="' + trialNow +
    '" data-trial-total="' + trialTotal + '" data-sparsity="' + sparsity + '" data-matrix-rows="' + rows + '" data-matrix-cols="' + cols +
    '" role="group" aria-label="权重、激活与输出三视图检查">' +
    '<div class="va-wi-head"><span class="va-wi-eyebrow">NEURON INSPECT<i>模拟</i></span>' +
    '<div class="va-wi-meters"><span class="va-wi-meter" data-meter="trials"><em>试验</em><b data-trials="' + trialNow + '">' + trialNow +
    '</b><small>/ ' + trialTotal + '</small></span>' +
    '<span class="va-wi-meter" data-meter="sparsity"><em>极稀疏</em><b>' + esc(sparsityText) + '</b></span></div></div>' +
    '<div class="va-wi-views">' +
    '<section class="va-wi-view" data-view="weights" data-active="' + (activeView === 'weights') + '">' +
    panelHead('01', '权重矩阵', '行=输入 · 列=神经元', itemAt(0)) + matrixHtml + '</section>' +
    '<section class="va-wi-view" data-view="activations" data-active="' + (activeView === 'activations') + '">' +
    panelHead('02', '激活投影', '二维散点 · 按簇着色', itemAt(1)) + scatterHtml + '</section>' +
    '<section class="va-wi-view" data-view="outputs" data-active="' + (activeView === 'outputs') + '">' +
    panelHead('03', '输出变化', '配对点 · 前→后', itemAt(2)) + barsHtml + '</section>' +
    '</div>' +
    '<div class="va-wi-foot"><span class="va-wi-status">' + esc(status) + '</span><span class="va-wi-hint">模拟数据 · 非真实训练结果</span></div>' +
    '</div>';
}
