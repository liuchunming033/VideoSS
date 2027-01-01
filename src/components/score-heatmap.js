import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// score-heatmap：逐维度分数热力表。2–6 个维度（行）× 1–5 次试验或版本（列），
// 每格是给定量表内的整数分（可为空）。各列按时间依次填入，颜色深浅随分数变化；
// 可在指定时刻把高分格压暗，让弱项凸显；highlights 依次为弱项或待关注项描框。
const W = 878;
const ease = p => 1 - (1 - p) ** 3;
const prog = (t, at, d = .45) => ease(clamp((t - at) / d));
const r1 = x => Math.round(x * 10) / 10;
const SANS = 'Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif';

export function heatScale(scene) {
  const min = Number.isInteger(scene.scale?.min) ? scene.scale.min : 1;
  const max = Number.isInteger(scene.scale?.max) ? scene.scale.max : 5;
  return {min, max};
}
// 默认列填入时刻：从 0.6 秒开始，在前 45% 的场景时长内均匀排开。
export function columnAt(duration, index, count) {
  const span = Math.max(.4, duration * .45 - .6);
  return round(.6 + span * (count > 1 ? index / (count - 1) : 0));
}
const level = (v, {min, max}) => .14 + (v - min) / Math.max(1, max - min) * .78;

const text = (x, y, s, {size = 14, fill = 'var(--va-ink)', weight = 400, anchor = 'start', opacity = 1} = {}) =>
  `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" opacity="${round(opacity)}" dominant-baseline="middle">${esc(s)}</text>`;
const pill = (x, y, s, p, fill, color) => {
  if (p <= 0) return '';
  const w = [...String(s)].reduce((n, ch) => n + (/[\u0000-\u00ff]/.test(ch) ? .6 : 1), 0) * 13 + 20;
  return `<g opacity="${round(p)}"><rect x="${r1(x - w / 2)}" y="${r1(y - 13)}" width="${r1(w)}" height="26" rx="13" fill="${fill}"/>${text(x, y, s, {size: 13, weight: 650, anchor: 'middle', fill: color})}</g>`;
};

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const cols = Array.isArray(scene.scoreColumns) ? scene.scoreColumns : [];
  if (items.length < 2 || !cols.length) return '';
  const t = context.time, sc = heatScale(scene), rows = items.length;
  const colTimes = cols.map((_, c) => context.cue({at: scene.columnAt?.[c] ?? columnAt(scene.duration, c, cols.length), duration: .45 + rows * .12, preset: 'none'}).at);
  const weak = scene.weakFocus ? context.cue({at: scene.weakFocus.at, duration: .45, preset: 'none'}) : null;
  const marks = (Array.isArray(scene.highlights) ? scene.highlights : []).map(h => ({...h, p: context.cue({at: h.at, duration: .45, preset: 'none'}).progress}));
  const RH = Math.min(46, Math.floor(224 / rows)), CW = Math.min(150, Math.floor(470 / cols.length)), X = 160, Y = 44;
  const H = Y + rows * RH + 44;
  let s = '';
  items.forEach((row, r) => {
    s += text(X - 18, Y + r * RH + RH / 2, row.title, {size: 16, weight: 650, anchor: 'end', opacity: prog(t, .1 + r * .12)});
    if (row.icon) s += `<g opacity="${round(prog(t, .1 + r * .12))}" transform="translate(4 ${r1(Y + r * RH + RH / 2 - 9)})">${itemIcon(row, {size: 18})}</g>`;
  });
  cols.forEach((h, c) => { s += text(X + c * CW + CW / 2, 20, h, {size: 15, weight: 700, anchor: 'middle', fill: 'var(--va-accent)', opacity: prog(t, .3 + c * .1)}); });
  const dimP = weak ? weak.progress : 0, above = weak ? scene.weakFocus.above : Infinity;
  let filled = 0;
  items.forEach((row, r) => row.scores.forEach((v, c) => {
    const p = prog(t, colTimes[c] + r * .12);
    if (p <= 0) return;
    if (p > .5) filled++;
    const x = X + c * CW + 6, y = Y + r * RH + 4, w = CW - 12, h = RH - 8, cx = x + w / 2, cy = y + h / 2;
    const hit = marks.filter(m => m.row === r && m.col === c).reduce((a, m) => Math.max(a, m.p), 0);
    const watch = marks.some(m => m.row === r && m.col === c && m.tone === 'watch' && m.p > 0);
    const op = p * (v !== null && v >= above ? 1 - .45 * dimP : 1), k = 1 + .07 * hit;
    s += `<g class="va-sh-cell" data-row="${r}" data-col="${c}" data-score="${v ?? 'none'}" data-marked="${hit > .5}" opacity="${round(op)}" transform="translate(${r1(cx)} ${r1(cy)}) scale(${round(k)}) translate(${r1(-cx)} ${r1(-cy)})">` +
      `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="4" fill="${v === null ? 'var(--va-paper)' : 'var(--va-accent)'}" fill-opacity="${v === null ? 1 : round(level(v, sc))}" stroke="${watch ? 'var(--va-highlight)' : 'var(--va-accent)'}" stroke-width="${r1(1 + 3 * hit)}" stroke-opacity="${v === null || hit > 0 ? 1 : .15}"${v === null ? ' stroke-dasharray="5 4"' : ''}/>` +
      text(cx, cy, v === null ? (scene.emptyLabel || '–') : String(v), {size: 19, weight: 700, anchor: 'middle', fill: v !== null && level(v, sc) > .6 ? 'var(--va-paper)' : 'var(--va-ink)'}) + '</g>';
  }));
  // 描框标注：弱项在表格下方（对应列），待关注在表格右侧（对应行）
  marks.forEach(m => {
    if (m.p <= 0 || !m.text) return;
    if (m.tone === 'watch') s += pill(X + cols.length * CW + 60, Y + m.row * RH + RH / 2, m.text, m.p, 'var(--va-highlight)', 'var(--va-ink)');
    else s += pill(X + m.col * CW + CW / 2, Y + rows * RH + 22, '↑ ' + m.text, m.p, 'var(--va-accent)', 'var(--va-paper)');
  });
  // 色标
  const steps = Math.min(6, sc.max - sc.min + 1), lx = W - 8 - steps * 22, ly = Y + rows * RH + 16;
  let legend = text(lx, ly - 14, scene.scale?.label || '分数', {size: 12, fill: 'var(--va-muted)'});
  for (let j = 0; j < steps; j++) {
    const v = Math.round(sc.min + (sc.max - sc.min) * (steps > 1 ? j / (steps - 1) : 0));
    legend += `<rect x="${lx + j * 22}" y="${ly}" width="20" height="14" fill="var(--va-accent)" fill-opacity="${round(level(v, sc))}"/>` + text(lx + j * 22 + 10, ly + 26, String(v), {size: 11, fill: 'var(--va-muted)', anchor: 'middle'});
  }
  s += `<g opacity="${round(prog(t, colTimes[0]))}">${legend}</g>`;
  return '<style>.va-score-heatmap{height:' + H + 'px;max-height:100%;width:100%;min-width:0}.va-score-heatmap svg{display:block;width:100%;height:100%;overflow:visible;font-family:' + SANS + '}</style>' +
    '<div class="va-score-heatmap" role="img" aria-label="逐维度分数热力表" data-rows="' + rows + '" data-columns="' + cols.length + '" data-filled="' + filled + '" data-weak-focus="' + (dimP > .5) + '" data-marks-visible="' + marks.filter(m => m.p > .5).length + '">' +
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${s}</svg></div>`;
}
