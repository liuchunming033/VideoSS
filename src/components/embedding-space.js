import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// embedding-space：同一个对象的编号 → 向量 → 二维语义空间。2–5 个对象依次
// 展开：编号和对象名先出现，当前对象的向量逐维填入，随后点落入散点图；当
// 已展开点的余弦相似度超过 threshold 时连线。坐标优先读 items[].x/y，否则用
// 前两维向量归一化投影。纯时间函数，不使用随机数。
const SANS = 'system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
const MONO = 'ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace';
const W = 600;
const H = 228;
const X0 = 56, X1 = W - 16, Y0 = 18, Y1 = H - 24;

const vec = item => Array.isArray(item?.vector) ? item.vector.map(Number) : [];
function finiteArr(list, len) {
  return Array.isArray(list) && list.length >= len && list.slice(0, len).every(v => Number.isFinite(Number(v)));
}
function dot(a, b) { return a.reduce((sum, v, i) => sum + v * (b[i] || 0), 0); }
function norm(a) { return Math.sqrt(a.reduce((sum, v) => sum + v * v, 0)); }
export function cosine(a, b) {
  const aa = vec(a), bb = vec(b), na = norm(aa), nb = norm(bb);
  if (!na || !nb) return 0;
  return clamp(dot(aa, bb) / (na * nb), -1, 1);
}

function project(items) {
  const explicit = items.every(x => Number.isFinite(Number(x?.x)) && Number.isFinite(Number(x?.y)));
  if (explicit) return items.map(x => ({x: clamp(Number(x.x), 0, 1), y: clamp(Number(x.y), 0, 1)}));
  const xs = items.map(x => Number(vec(x)[0]) || 0), ys = items.map(x => Number(vec(x)[1]) || 0);
  const scale = (values) => {
    const min = Math.min(...values), max = Math.max(...values), span = max - min;
    return values.map(v => span > 1e-9 ? .14 + (v - min) / span * .72 : .5);
  };
  const sx = scale(xs), sy = scale(ys);
  return items.map((_, i) => ({x: sx[i], y: sy[i]}));
}

function palette(index) {
  return ['var(--va-accent)', 'var(--va-secondary)', 'var(--va-ink)', 'var(--va-muted)'][index % 4];
}
const fmtSigned = value => `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(2)}`;
const pct = value => Math.round(value * 100);

export function embeddingSchedule(duration, count) {
  const intro = duration * .18;
  const tail = .45;
  const span = Math.max(.4, duration - intro - tail);
  const step = span / Math.max(1, count);
  return {intro: round(intro), step: round(step), times: Array.from({length: count}, (_, i) => round(intro + step * i))};
}

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  if (items.length < 2) return '';
  const t = context.time, duration = scene.duration, n = items.length;
  const sched = embeddingSchedule(duration, n);
  const {intro, step, times} = sched;
  const threshold = Number.isFinite(Number(scene.threshold)) ? clamp(Number(scene.threshold), -1, 1) : .75;
  const vectorsOk = items.every(x => finiteArr(x?.vector, 3));
  const points = project(items);
  const clusters = [...new Set(items.map(x => x?.cluster || '未分组'))];
  const clusterOf = item => item?.cluster || '未分组';
  const colors = Object.fromEntries(clusters.map((name, i) => [name, palette(i)]));
  context.cue({at: 0, duration: .05, preset: 'none'});
  const cues = times.map((at, i) => context.cue({at, duration: round(Math.min(.3, Math.max(.06, step * .4))), preset: 'none'}));
  let row = 0;
  for (let i = 0; i < n; i++) if (t >= times[i]) row = i;
  const local = t < intro ? 0 : clamp((t - times[row]) / Math.max(1e-6, step));
  const vectorP = t < intro ? 0 : clamp((t - times[row]) / Math.max(1e-6, step * .28));
  const pointAt = i => times[i] + step * .28;
  const pointP = i => 1 - (1 - clamp((t - pointAt(i)) / Math.max(1e-6, step * .22))) ** 3;
  const neighborAt = i => times[i] + step * .5;
  const neighborP = i => clamp((t - neighborAt(i)) / Math.max(1e-6, step * .25));
  const visible = i => pointP(i) > .35;
  const visibleCount = items.filter((_, i) => visible(i)).length;
  const pairs = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const sim = cosine(items[i], items[j]);
    if (sim >= threshold && t >= Math.max(pointAt(i), pointAt(j))) pairs.push({i, j, sim});
  }
  const activeEdges = pairs.filter(e => (e.i === row || e.j === row) && neighborP(row) > 0);
  const phase = t < intro ? 'lookup' : local < .28 ? 'vector' : local < .5 ? 'project' : local < .82 ? 'neighbors' : 'complete';
  const active = items[row];
  const currentColor = colors[clusterOf(active)];
  const scale = {
    x: x => round(X0 + clamp(x, 0, 1) * (X1 - X0)),
    y: y => round(Y0 + (1 - clamp(y, 0, 1)) * (Y1 - Y0))
  };

  const bg = Array.isArray(scene.background) ? scene.background : [];
  const bgOpacity = round(clamp((t - intro * .35) / Math.max(.1, intro), 0, 1));
  let bgSvg = '';
  if (bgOpacity > 0) {
    bgSvg = bg.slice(0, 60).map(p => {
      if (!Number.isFinite(Number(p?.x)) || !Number.isFinite(Number(p?.y))) return '';
      return `<circle cx="${scale.x(Number(p.x))}" cy="${scale.y(Number(p.y))}" r="2.2" fill="var(--va-muted)" fill-opacity="${round(.28 * bgOpacity)}"/>`;
    }).join('');
  }

  let hullSvg = '';
  if (bgOpacity > 0) for (const name of clusters) {
    const idx = items.map((x, i) => ({x, i})).filter(({x, i}) => clusterOf(x) === name && visible(i));
    if (idx.length < 2) continue;
    const xs = idx.map(({i}) => scale.x(points[i].x)), ys = idx.map(({i}) => scale.y(points[i].y));
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const cx = round((minX + maxX) / 2), cy = round((minY + maxY) / 2);
    const rx = round(Math.max(30, (maxX - minX) / 2 + 28)), ry = round(Math.max(26, (maxY - minY) / 2 + 24));
    hullSvg += `<g opacity="${round(bgOpacity)}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${colors[name]}" fill-opacity=".055" stroke="${colors[name]}" stroke-opacity=".32" stroke-dasharray="4 5" stroke-width="1.2"/>` +
      `<text x="${round(minX - 10)}" y="${round(minY - 17)}" font-size="11" font-weight="700" fill="${colors[name]}">${esc(name)}</text></g>`;
  }

  const edgeSvg = pairs.map(({i, j, sim}) => {
    const a = points[i], b = points[j], x1 = scale.x(a.x), y1 = scale.y(a.y), x2 = scale.x(b.x), y2 = scale.y(b.y);
    const activePair = i === row || j === row, p = activePair ? neighborP(row) : Math.min(pointP(i), pointP(j));
    const op = activePair ? p : .35 * Math.min(pointP(i), pointP(j));
    if (op <= 0) return '';
    const mx = round((x1 + x2) / 2), my = round((y1 + y2) / 2);
    let out = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${activePair ? 'var(--va-accent)' : 'var(--va-muted)'}" stroke-width="${activePair ? 1.8 : 1}" stroke-opacity="${round(op * (activePair ? .85 : .55))}" stroke-dasharray="${activePair ? 'none' : '3 4'}"/>`;
    if (activePair && op > .45) out += `<rect x="${round(mx - 24)}" y="${round(my - 19)}" width="48" height="15" rx="7" fill="var(--va-paper)" stroke="${currentColor}" stroke-opacity=".35"/>` +
      `<text x="${mx}" y="${round(my - 11)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${currentColor}" font-family="${MONO}">cos ${sim.toFixed(2)}</text>`;
    return out;
  }).join('');

  const pointSvg = items.map((item, i) => {
    const p = pointP(i), x = scale.x(points[i].x), y = round(scale.y(points[i].y) + (1 - p) * 18), isActive = i === row, color = colors[clusterOf(item)];
    if (p <= 0) return '';
    const r = isActive ? 6.5 : 4.4;
    const meanX = points.reduce((sum, v) => sum + v.x, 0) / n, meanY = points.reduce((sum, v) => sum + v.y, 0) / n;
    const dx = points[i].x - meanX, dy = points[i].y - meanY, dl = Math.hypot(dx, dy) || 1;
    const lx = round(clamp(x + dx / dl * 17, 26, W - 26)), ly = round(clamp(y - dy / dl * 17, 16, H - 8));
    return `<g class="va-es-point" data-token-index="${i}" data-point-visible="${p > .5}" opacity="${round(p)}">` +
      (isActive ? `<circle cx="${x}" cy="${y}" r="${round(r + 5)}" fill="none" stroke="${color}" stroke-width="1.2" stroke-opacity=".55"/>` : '') +
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="var(--va-paper)" stroke-width="1.5"/>` +
      `<text x="${lx}" y="${ly}" text-anchor="middle" font-size="${isActive ? 12 : 11}" font-weight="${isActive ? 800 : 650}" fill="${isActive ? color : 'var(--va-ink)'}">${esc(item.title)}</text></g>`;
  }).join('');

  const activeVector = vec(active);
  const chips = activeVector.map((value, j) => {
    const cp = clamp(vectorP * (activeVector.length + .6) - j, 0, 1);
    return `<span class="va-es-dim" data-vector-index="${j}" data-vector-value="${round(value)}" style="opacity:${round(cp)}">${fmtSigned(value)}</span>`;
  }).join('');
  const tokenChips = items.map((item, i) => `<div class="va-es-token${i === row ? ' active' : ''}" data-token-index="${i}" data-active="${i === row}">` +
    itemIcon(item, {size: 12}) + `<span class="va-es-token-title">${esc(item.title)}</span>` +
    (item.id ? `<small>${esc(item.id)}</small>` : '') + '</div>').join('');
  const axisLabels = Array.isArray(scene.axisLabels) ? scene.axisLabels : ['维度 1', '维度 2'];
  const grid = [.25, .5, .75].map(v => {
    const x = scale.x(v), y = scale.y(v);
    return `<line x1="${x}" y1="${Y0}" x2="${x}" y2="${Y1}" stroke="var(--va-rule)" stroke-opacity=".22"/>` +
      `<line x1="${X0}" y1="${y}" x2="${X1}" y2="${y}" stroke="var(--va-rule)" stroke-opacity=".18"/>`;
  }).join('');

  const css = `<style>` +
    `.va-embedding-space{display:flex;flex:none;flex-direction:column;gap:7px;width:100%;height:300px;max-height:100%;min-width:0;padding:11px 14px 9px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 24%,var(--va-paper));color:var(--va-ink);font-family:${SANS};text-align:left}` +
    `.va-embedding-space *{box-sizing:border-box}` +
    `.va-embedding-space .va-es-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}` +
    `.va-embedding-space .va-es-eyebrow{color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em;white-space:nowrap}` +
    `.va-embedding-space .va-es-meta{color:var(--va-muted);font:600 10.5px/1.25 ${MONO};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` +
    `.va-embedding-space .va-es-body{display:grid;grid-template-columns:252px minmax(0,1fr);gap:12px;flex:1 1 auto;min-height:0}` +
    `.va-embedding-space .va-es-side{display:flex;flex-direction:column;gap:6px;min-width:0;min-height:0}` +
    `.va-embedding-space .va-es-current{display:flex;flex:none;flex-direction:column;gap:5px;min-width:0;padding:8px 9px 7px;border:1px solid color-mix(in srgb,var(--va-accent) 35%,var(--va-rule));border-left:3px solid var(--va-accent);border-radius:4px;background:var(--va-paper);overflow:hidden}` +
    `.va-embedding-space .va-es-current-top{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}` +
    `.va-embedding-space .va-es-current-top .va-icon{flex:none;display:block}` +
    `.va-embedding-space .va-es-current-title{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:13px;font-weight:750}` +
    `.va-embedding-space .va-es-id{margin-left:auto;flex:none;color:var(--va-accent);font:700 10px/1 ${MONO}}` +
    `.va-embedding-space .va-es-cluster{flex:none;padding:1px 5px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:9.5px;font-weight:650}` +
    `.va-embedding-space .va-es-vector-label{display:flex;align-items:baseline;gap:6px;color:var(--va-muted);font-size:9.5px;font-weight:700;letter-spacing:.04em}` +
    `.va-embedding-space .va-es-vector-label b{color:var(--va-ink);font-weight:700}` +
    `.va-embedding-space .va-es-vector{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;min-width:0}` +
    `.va-embedding-space .va-es-dim{display:block;padding:2px 3px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:2px;background:color-mix(in srgb,var(--va-accent) 6%,var(--va-paper));color:var(--va-ink);font:650 9px/1.2 ${MONO};text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}` +
    `.va-embedding-space .va-es-tokens{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;min-height:0;overflow:hidden;align-content:end}` +
    `.va-embedding-space .va-es-token{display:flex;align-items:center;gap:4px;min-width:0;padding:4px 5px;border:1px solid color-mix(in srgb,var(--va-rule) 35%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-paper) 74%,var(--va-soft));color:var(--va-muted);font-size:10px;line-height:1.2;white-space:nowrap;overflow:hidden}` +
    `.va-embedding-space .va-es-token .va-icon{flex:none;display:block}` +
    `.va-embedding-space .va-es-token-title{min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:650}` +
    `.va-embedding-space .va-es-token small{flex:none;margin-left:auto;font:600 8px/1 ${MONO};color:var(--va-muted)}` +
    `.va-embedding-space .va-es-token.active{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper));color:var(--va-ink)}` +
    `.va-embedding-space .va-es-plot{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;border:1px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:5px;background:var(--va-paper);overflow:hidden}` +
    `.va-embedding-space .va-es-plot svg{display:block;width:100%;height:100%;max-height:100%;font-family:${SANS};overflow:visible}` +
    `.va-embedding-space .va-es-foot{display:flex;flex:none;align-items:center;gap:10px;color:var(--va-muted);font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden}` +
    `.va-embedding-space .va-es-foot b{color:var(--va-ink);font-weight:750}` +
    `.va-embedding-space .va-es-foot .va-es-threshold{margin-left:auto;color:var(--va-accent);font-weight:700}` +
    `</style>`;

  const activeCluster = clusterOf(active);
  return css +
    `<div class="va-embedding-space" data-embedding-phase="${phase}" data-focus-index="${row}" data-token-count="${n}" data-visible-count="${visibleCount}" data-edge-count="${pairs.filter(e => visible(e.i) && visible(e.j)).length}" data-active-edges="${activeEdges.length}" data-embedding-dimensions="${activeVector.length}" role="group" aria-label="编号到向量空间的映射">` +
    `<div class="va-es-head"><span class="va-es-eyebrow">EMBEDDING SPACE</span><span class="va-es-meta">${n} 个对象 · ${vectorsOk ? activeVector.length + ' 维向量' : '示意向量'} · 2D 投影</span></div>` +
    `<div class="va-es-body"><div class="va-es-side"><div class="va-es-current">` +
    `<div class="va-es-current-top">${itemIcon(active, {size: 14})}<span class="va-es-current-title">${esc(active.title)}</span>${active.id ? `<span class="va-es-id">${esc(active.id)}</span>` : ''}</div>` +
    `<div class="va-es-vector-label"><span>向量</span><b>${activeCluster}</b></div><div class="va-es-vector">${chips}</div></div>` +
    `<div class="va-es-tokens">${tokenChips}</div></div>` +
    `<div class="va-es-plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="二维语义投影散点图">` +
    grid +
    `<line x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y1}" stroke="var(--va-rule)" stroke-width="1.2"/><line x1="${X0}" y1="${Y1}" x2="${X1}" y2="${Y1}" stroke="var(--va-rule)" stroke-width="1.2"/>` +
    `<text x="${round((X0 + X1) / 2)}" y="${H - 5}" text-anchor="middle" font-size="10" font-weight="650" fill="var(--va-muted)">${esc(axisLabels[0] || '维度 1')}</text>` +
    `<text x="15" y="${round((Y0 + Y1) / 2)}" transform="rotate(-90 15 ${round((Y0 + Y1) / 2)})" text-anchor="middle" font-size="10" font-weight="650" fill="var(--va-muted)">${esc(axisLabels[1] || '维度 2')}</text>` +
    bgSvg + hullSvg + edgeSvg + pointSvg + '</svg></div></div>' +
    `<div class="va-es-foot"><span>编号 <b>→</b> 向量 <b>→</b> 邻近空间 · 同一对象保持同一颜色</span><span class="va-es-threshold">连线阈值 cos ≥ ${threshold}</span></div></div>`;
}
