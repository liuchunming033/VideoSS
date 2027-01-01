import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// causal-attention：序列内的因果自注意力。2–6 个 token 排成行，查询 row i
// 只能看 key 0..i；下三角显示权重，上三角是 mask。每行按时间依次展开，
// 右侧同步显示当前 query 对可见位置的权重。纯时间函数，不依赖随机数。
const SANS = 'system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
const MONO = 'ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace';

export function defaultAttentionWeights(count) {
  const rows = [];
  for (let i = 0; i < count; i++) {
    const raw = Array.from({length: i + 1}, (_, j) => j + 1);
    const total = raw.reduce((sum, v) => sum + v, 0);
    const row = raw.map(v => Math.round(v / total * 1000) / 10);
    row[i] = round(100 - row.slice(0, -1).reduce((sum, v) => sum + v, 0));
    rows.push(row);
  }
  return rows;
}

export function causalRowAt(duration, count) {
  const span = Math.max(.4, duration - .8);
  return Array.from({length: count}, (_, i) => round(.08 + span * i / Math.max(1, count)));
}

function readWeights(scene, count) {
  const defaults = defaultAttentionWeights(count);
  if (!Array.isArray(scene.weights)) return defaults;
  return defaults.map((fallback, i) => {
    const raw = scene.weights[i];
    if (!Array.isArray(raw) || raw.length !== i + 1) return fallback;
    const values = raw.map(Number);
    if (values.some(v => !Number.isFinite(v) || v < 0)) return fallback;
    const total = values.reduce((sum, v) => sum + v, 0);
    if (!(total > 0)) return fallback;
    return values.map(v => round(v / total * 100));
  });
}

const fmtWeight = value => Math.abs(value - Math.round(value)) < .05 ? String(Math.round(value)) : value.toFixed(1);

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const n = items.length;
  if (n < 2) return '';
  const t = context.time, duration = scene.duration;
  const weights = readWeights(scene, n);
  const times = Array.isArray(scene.rowAt) && scene.rowAt.length === n
    ? scene.rowAt
    : causalRowAt(duration, n);
  const span = times.length > 1 ? Math.max(.1, times[times.length - 1] - times[0]) : duration - .8;
  const cues = times.map((at, i) => context.cue({
    at,
    duration: round(Math.min(.45, Math.max(.08, span / Math.max(1, n) * .72))),
    preset: 'none'
  }));
  let row = 0;
  for (let i = 0; i < n; i++) if (t >= times[i]) row = i;
  const currentCue = cues[row];
  const progressOf = i => i < row ? 1 : i === row ? currentCue.progress : 0;
  const complete = row === n - 1 && currentCue.progress >= 1;
  const phase = t < times[0] ? 'waiting' : complete ? 'complete' : 'attending';
  const layer = Number.isInteger(scene.layer) ? scene.layer : null;
  const layers = Number.isInteger(scene.layers) ? scene.layers : null;
  const layerText = layers ? `第 ${layer ?? 1} / ${layers} 层` : layer ? `第 ${layer} 层` : '';
  const headText = scene.head || '一个注意力头';
  const maskedCells = n * (n - 1) / 2;
  const labelW = n > 4 ? 72 : 86;
  const labelOpacity = r => r < row ? 1 : r === row ? .55 + .45 * currentCue.progress : .35;

  const headCells = items.map((item, i) =>
    `<div class="va-ca-colhead${i === row ? ' current' : ''}" data-key-index="${i}">` +
    itemIcon(item, {size: 12}) + `<span>${esc(item.title)}</span></div>`
  ).join('');
  let grid = `<div class="va-ca-blank"></div>${headCells}`;
  for (let r = 0; r < n; r++) {
    const rowLabel = `<div class="va-ca-rowlabel${r === row ? ' current' : ''}" data-row-label="${r}" style="opacity:${round(labelOpacity(r))}">` +
      `<span>${esc(items[r].title)}</span></div>`;
    grid += rowLabel;
    for (let c = 0; c < n; c++) {
      const masked = c > r;
      if (masked) {
        grid += `<div class="va-ca-cell masked" data-attention-row="${r}" data-attention-col="${c}" data-attention-masked="true" aria-hidden="true">×</div>`;
        continue;
      }
      const p = progressOf(r), w = weights[r][c], visible = p > 0;
      const fill = .08 + .82 * (w / 100);
      const tone = w >= 55 ? 'var(--va-paper)' : 'var(--va-ink)';
      const current = r === row;
      grid += `<div class="va-ca-cell${current ? ' current' : ''}" data-attention-row="${r}" data-attention-col="${c}" ` +
        `data-attention-weight="${round(w)}" data-attention-masked="false" data-current="${current}" ` +
        `style="--cell-alpha:${round(fill)};opacity:${round(p)}" aria-label="${esc(items[r].title)} 对 ${esc(items[c].title)} 的注意力 ${fmtWeight(w)}%">` +
        (visible ? `<span style="color:${tone}">${fmtWeight(w)}</span>` : '') + '</div>';
    }
  }

  const current = items[row];
  const rowsHtml = weights[row].map((w, j) => {
    const p = currentCue.progress;
    return `<div class="va-ca-key" data-key-index="${j}" data-key-weight="${round(w)}" style="opacity:${round(p)}">` +
      `<span class="va-ca-key-name">${esc(items[j].title)}</span>` +
      `<span class="va-ca-key-track"><i style="width:${round(w)}%;background:${j === row ? 'var(--va-accent)' : 'var(--va-secondary)'}"></i></span>` +
      `<b>${fmtWeight(w)}%</b></div>`;
  }).join('');

  const css = `<style>` +
    `.va-causal-attention{display:flex;flex:none;flex-direction:column;gap:8px;width:100%;height:300px;max-height:100%;min-width:0;padding:11px 14px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 24%,var(--va-paper));color:var(--va-ink);font-family:${SANS};text-align:left}` +
    `.va-causal-attention *{box-sizing:border-box}` +
    `.va-causal-attention .va-ca-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}` +
    `.va-causal-attention .va-ca-eyebrow{color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em;white-space:nowrap}` +
    `.va-causal-attention .va-ca-meta{color:var(--va-muted);font:600 10.5px/1.25 ${MONO};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` +
    `.va-causal-attention .va-ca-body{display:grid;grid-template-columns:minmax(0,1fr) 232px;gap:14px;flex:1 1 auto;min-height:0}` +
    `.va-causal-attention .va-ca-matrix{display:grid;gap:3px;min-width:0;min-height:0}` +
    `.va-causal-attention .va-ca-colhead{display:flex;align-items:center;justify-content:center;gap:3px;min-width:0;color:var(--va-muted);font-size:10.5px;font-weight:700;line-height:1.1;white-space:nowrap;overflow:hidden}` +
    `.va-causal-attention .va-ca-colhead span{min-width:0;overflow:hidden;text-overflow:ellipsis}` +
    `.va-causal-attention .va-ca-colhead.current{color:var(--va-accent)}` +
    `.va-causal-attention .va-ca-colhead .va-icon{flex:none;display:block}` +
    `.va-causal-attention .va-ca-rowlabel{display:flex;align-items:center;justify-content:flex-end;padding-right:7px;min-width:0;color:var(--va-ink);font-size:11.5px;font-weight:650;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` +
    `.va-causal-attention .va-ca-rowlabel span{min-width:0;overflow:hidden;text-overflow:ellipsis}` +
    `.va-causal-attention .va-ca-rowlabel.current{color:var(--va-accent);font-weight:800}` +
    `.va-causal-attention .va-ca-cell{display:grid;place-items:center;min-width:0;min-height:0;border-radius:3px;background:var(--va-accent);background:color-mix(in srgb,var(--va-accent) calc(var(--cell-alpha) * 100%),var(--va-soft));font:700 11px/1 ${MONO};font-variant-numeric:tabular-nums;overflow:hidden}` +
    `.va-causal-attention .va-ca-cell.current{box-shadow:inset 0 0 0 1.5px var(--va-accent)}` +
    `.va-causal-attention .va-ca-cell.masked{background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--va-rule) 40%,var(--va-paper)) 0 3px,transparent 3px 7px);color:var(--va-muted);font-size:10px;opacity:.38}` +
    `.va-causal-attention .va-ca-side{display:flex;flex-direction:column;min-width:0;min-height:0;padding:9px 10px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:5px;background:var(--va-paper);overflow:hidden}` +
    `.va-causal-attention .va-ca-query{display:flex;align-items:center;gap:6px;flex:none;min-width:0;padding-bottom:7px;border-bottom:1px solid color-mix(in srgb,var(--va-rule) 45%,var(--va-paper));white-space:nowrap;overflow:hidden}` +
    `.va-causal-attention .va-ca-query-label{flex:none;color:var(--va-muted);font-size:9.5px;font-weight:750;letter-spacing:.06em}` +
    `.va-causal-attention .va-ca-query-title{min-width:0;color:var(--va-ink);font-size:12px;font-weight:750;overflow:hidden;text-overflow:ellipsis}` +
    `.va-causal-attention .va-ca-query .va-icon{flex:none;display:block}` +
    `.va-causal-attention .va-ca-keys{display:flex;flex:1 1 auto;flex-direction:column;justify-content:center;gap:6px;min-height:0;overflow:hidden}` +
    `.va-causal-attention .va-ca-key{display:grid;grid-template-columns:minmax(0,52px) minmax(0,1fr) 38px;align-items:center;gap:6px;min-width:0;min-height:0}` +
    `.va-causal-attention .va-ca-key-name{min-width:0;color:var(--va-muted);font-size:10.5px;font-weight:650;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}` +
    `.va-causal-attention .va-ca-key-track{display:block;height:7px;border-radius:4px;background:color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));overflow:hidden}` +
    `.va-causal-attention .va-ca-key-track i{display:block;height:100%;border-radius:4px}` +
    `.va-causal-attention .va-ca-key b{color:var(--va-ink);font:700 10px/1 ${MONO};text-align:right;font-variant-numeric:tabular-nums}` +
    `.va-causal-attention .va-ca-foot{display:flex;flex:none;align-items:center;gap:10px;color:var(--va-muted);font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden}` +
    `.va-causal-attention .va-ca-foot b{color:var(--va-ink);font-weight:750}` +
    `.va-causal-attention .va-ca-mask-note{margin-left:auto;color:var(--va-accent);font-weight:700}` +
    `</style>`;

  return css +
    `<div class="va-causal-attention" data-causal-attention-phase="${phase}" data-attention-row="${row}" data-sequence-length="${n}" data-masked-cells="${maskedCells}" data-layer="${layer ?? ''}" data-layers="${layers ?? ''}" data-causal-mask="true" role="group" aria-label="因果自注意力回看">` +
    `<div class="va-ca-head"><span class="va-ca-eyebrow">CAUSAL SELF-ATTENTION</span><span class="va-ca-meta">${esc([layerText, headText].filter(Boolean).join(' · '))}</span></div>` +
    `<div class="va-ca-body"><div class="va-ca-matrix" style="grid-template-columns:${labelW}px repeat(${n},minmax(0,1fr));grid-template-rows:26px repeat(${n},minmax(0,1fr))">${grid}</div>` +
    `<div class="va-ca-side"><div class="va-ca-query"><span class="va-ca-query-label">QUERY</span>${itemIcon(current, {size: 14})}<span class="va-ca-query-title">${esc(current.title)}</span></div>` +
    `<div class="va-ca-keys">${rowsHtml}</div></div></div>` +
    `<div class="va-ca-foot"><span>行 <b>query</b> · 列 <b>key</b> · 只允许看自己与左侧</span><span class="va-ca-mask-note">上三角 ${maskedCells} 格被 mask</span></div></div>`;
}
