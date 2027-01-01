import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// layer-pipeline：分层过滤流水线。2–4 个评估/处理层从左到右串联，样本点持续流过：
// divert:'reject' 的层把一部分样本拦入下方托盘；divert:'escalate' 的层把一部分样本升级到
// 画面上方的最后一层（复核层）。focus 高亮某一层，callouts 按时间弹出标注。
// 流量比例 share 只是示意值，画面角标固定写「示意流量」，不代表真实统计。
// 纯时间函数：样本去向由下标的确定性哈希决定，任何一帧可独立重算。
const W = 878, H = 300;
const SPAWN = .32, WARM = 9, HOP = 1.05, DROP = .6, RISE = .9, SCORE = .5, EXIT = .8;
const hash = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const ease = p => 1 - (1 - p) ** 3;
const prog = (t, at, d = .5) => ease(clamp((t - at) / d));
const r1 = x => Math.round(x * 10) / 10;
const SANS = 'Noto Sans CJK SC, PingFang SC, Microsoft YaHei, sans-serif';

export const DEFAULT_SHARE = .2;
// 至少一层带 escalate 时，最后一项是复核层，画在上方，不在主通道内。
export function pipelineLayout(items) {
  const escalated = items.some(x => x?.divert === 'escalate');
  const lane = escalated ? items.slice(0, -1) : items.slice();
  const n = lane.length, bw = n >= 3 ? 150 : 170, left = 110, right = W - 180;
  const gap = n > 1 ? (right - left - n * bw) / (n - 1) : 0;
  const boxes = lane.map((_, i) => ({x: round(left + i * (bw + gap)), y: 108, w: bw, h: 84}));
  return {escalated, lane, boxes, review: escalated ? {x: W - 222, y: 8, w: 212, h: 70} : null,
    out: {x: W - 160, y: 122, w: 150, h: 56}, tray: b => ({x: b.x, y: 232, w: b.w, h: 56})};
}

function fateOf(i, lane) {
  for (const [k, x] of lane.entries()) if (x.divert && hash(i * 7 + k * 131) < (x.share ?? DEFAULT_SHARE)) return {kind: x.divert, at: k};
  return {kind: 'pass', at: lane.length};
}

function sample(i, T, L) {
  const u = T - i * SPAWN;
  if (u < 0) return null;
  const lane = 150 + (hash(i + 99) - .5) * 26, fate = fateOf(i, L.lane);
  const cx = k => L.boxes[k].x + L.boxes[k].w / 2;
  const lerp = (a, b, p) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p];
  // 通道内逐层前进：0→第一层中心，之后每层 HOP 秒；scoring 层停留 SCORE 秒
  let clock = 0, pos = [20, lane], stop = fate.kind === 'pass' ? L.lane.length - 1 : fate.at;
  for (let k = 0; k <= stop; k++) {
    const target = [cx(k), lane], d = k === 0 ? 1.2 : HOP;
    if (u < clock + d) return {p: lerp(pos, target, clamp((u - clock) / d)), stage: 'move', fate, layer: k};
    clock += d; pos = target;
    if (L.lane[k].scoring) { if (u < clock + SCORE) return {p: pos, stage: 'score', fate, layer: k}; clock += SCORE; }
  }
  if (fate.kind === 'reject') {
    const b = L.tray(L.boxes[fate.at]), rest = [b.x + 18 + (i * 17) % (b.w - 36), b.y + 28];
    return u < clock + DROP ? {p: lerp(pos, rest, (u - clock) / DROP), stage: 'drop', fate} : {p: rest, stage: 'tray', fate, done: true};
  }
  if (fate.kind === 'escalate') {
    const rest = [L.review.x + 24 + (i * 23) % (L.review.w - 48), L.review.y + L.review.h - 9];
    return u < clock + RISE ? {p: lerp(pos, rest, (u - clock) / RISE), stage: 'rise', fate} : {p: rest, stage: 'review', fate, done: true};
  }
  const out = [L.out.x + 20, L.out.y + 28];
  return u < clock + EXIT ? {p: lerp(pos, out, (u - clock) / EXIT), stage: 'exit', fate} : {stage: 'out', fate, done: true};
}

const text = (x, y, s, {size = 14, fill = 'var(--va-ink)', weight = 400, anchor = 'start', opacity = 1} = {}) =>
  `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" opacity="${round(opacity)}" dominant-baseline="middle">${esc(s)}</text>`;
const pill = (x, y, s, p, fill, color) => {
  if (p <= 0) return '';
  const w = [...String(s)].reduce((n, ch) => n + (/[\u0000-\u00ff]/.test(ch) ? .6 : 1), 0) * 13 + 20;
  return `<g class="va-lp-callout" opacity="${round(p)}" transform="translate(0 ${r1((1 - p) * 8)})"><rect x="${r1(x - w / 2)}" y="${r1(y - 13)}" width="${r1(w)}" height="26" rx="13" fill="${fill}"/>${text(x, y, s, {size: 13, weight: 650, anchor: 'middle', fill: color})}</g>`;
};

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  if (items.length < 2) return '';
  const L = pipelineLayout(items), t = context.time, T = t + WARM;
  const focus = Number.isInteger(scene.focus) ? scene.focus : null;
  const wireAt = focus === null ? .2 : null;
  if (wireAt !== null) context.cue({at: wireAt, duration: 1.2, preset: 'none'});
  const callouts = Array.isArray(scene.callouts) ? scene.callouts : [];
  const shown = callouts.map(c => { const e = context.cue({at: c.at, duration: .5, preset: 'none'}); return e.progress; });
  const wire = wireAt === null ? 1 : prog(t, wireAt, 1.2);
  const reviewIndex = L.escalated ? items.length - 1 : -1;
  const dim = k => (focus !== null && focus !== k ? .4 : 1);
  let under = '', over = '', s = '';
  // 连线：主通道自左向右依次画出；拦截线、升级线为虚线
  const line = (x1, y1, x2, y2, p, dash) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x1 + (x2 - x1) * p)}" y2="${r1(y1 + (y2 - y1) * p)}" stroke="var(--va-accent)" stroke-width="1.6" stroke-opacity=".55"${dash ? ' stroke-dasharray="6 4"' : ''}/>`;
  const n = L.boxes.length, segs = n + 1;
  const part = j => clamp(wire * segs - j);
  s += line(20, 150, L.boxes[0].x, 150, part(0));
  L.boxes.forEach((b, k) => {
    const next = k < n - 1 ? L.boxes[k + 1].x : L.out.x;
    s += line(b.x + b.w, 150, next, 150, part(k + 1));
    if (L.lane[k].divert === 'reject') s += line(b.x + b.w / 2, b.y + b.h, b.x + b.w / 2, 232, part(k + 1), true);
    if (L.lane[k].divert === 'escalate') s += line(b.x + b.w - 24, b.y, L.review.x, L.review.y + L.review.h / 2, part(k + 1), true);
  });
  // 样本点（先画，位于方框之下；托盘与复核层中的静止点画在方框之上）
  let out = 0;
  const counts = items.map(() => 0);
  for (let i = 0; i <= Math.floor(T / SPAWN); i++) {
    const x = sample(i, T, L);
    if (!x) continue;
    if (x.stage === 'out') { out++; continue; }
    if (x.stage === 'tray' || x.stage === 'review') { const k = x.stage === 'review' ? reviewIndex : x.fate.at; counts[k]++; if (counts[k] > 24) continue; }
    const fill = x.fate.kind === 'reject' && (x.stage === 'drop' || x.stage === 'tray') ? 'var(--va-ink)' : x.fate.kind === 'escalate' && (x.stage === 'rise' || x.stage === 'review') ? 'var(--va-highlight)' : 'var(--va-accent)';
    const dot = `<circle cx="${r1(x.p[0])}" cy="${r1(x.p[1])}" r="${x.done ? 5 : 6}" fill="${fill}" opacity="${x.stage === 'tray' ? .75 : .95}"/>`;
    if (x.done) over += dot; else under += dot;
    if (x.stage === 'score') for (let b = 0; b < 3; b++) { const h = 6 + 10 * hash(i * 3 + b); const bx = L.boxes[x.layer]; over += `<rect x="${r1(bx.x + bx.w - 28 + b * 7)}" y="${r1(bx.y + bx.h - 7 - h)}" width="5" height="${r1(h)}" fill="var(--va-highlight)"/>`; }
  }
  s += under;
  // 方框
  const box = (b, k, x, extra = '') => {
    const on = focus === k;
    return `<g class="va-lp-layer" data-layer-index="${k}" data-layer-state="${focus === null ? 'normal' : on ? 'focus' : 'dim'}" opacity="${dim(k)}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" fill="${on ? 'var(--va-soft)' : 'var(--va-paper)'}" stroke="var(--va-accent)" stroke-width="${on ? 3 : 1.5}"/>` +
      text(b.x + b.w / 2, b.y + b.h / 2 - (x.text ? 11 : 0), x.title, {size: 16, weight: 700, anchor: 'middle', fill: 'var(--va-accent)'}) +
      (x.text ? text(b.x + b.w / 2, b.y + b.h / 2 + 13, x.text, {size: 12, anchor: 'middle', fill: 'var(--va-muted)'}) : '') +
      (x.icon ? `<g transform="translate(${b.x + 8} ${b.y + 8})">${itemIcon(x, {size: 18})}</g>` : '') + extra + '</g>';
  };
  L.boxes.forEach((b, k) => {
    const x = L.lane[k];
    s += box(b, k, x);
    if (x.divert === 'reject') {
      const tb = L.tray(b);
      s += `<g opacity="${focus !== null && focus !== k ? .5 : 1}"><rect x="${tb.x}" y="${tb.y}" width="${tb.w}" height="${tb.h}" rx="8" fill="var(--va-paper)" stroke="var(--va-ink)" stroke-dasharray="5 4" stroke-opacity=".5"/>` +
        text(tb.x + tb.w + 10, tb.y + 18, x.label || '拦下', {size: 13, weight: 700}) + text(tb.x + tb.w + 10, tb.y + 40, String(counts[k]), {size: 12, fill: 'var(--va-muted)'}) + '</g>';
    }
  });
  if (L.review) s += box(L.review, reviewIndex, items[reviewIndex], text(L.review.x + L.review.w + 6, L.review.y + L.review.h - 8, String(counts[reviewIndex]), {size: 12, fill: 'var(--va-muted)'}));
  s += `<g opacity="${focus !== null ? .5 : 1}"><rect x="${L.out.x}" y="${L.out.y}" width="${L.out.w}" height="${L.out.h}" rx="8" fill="var(--va-paper)" stroke="var(--va-rule)" stroke-opacity=".4"/>` +
    text(L.out.x + L.out.w / 2, L.out.y + 18, scene.outputLabel || '完成', {size: 13, anchor: 'middle', fill: 'var(--va-muted)', weight: 650}) +
    text(L.out.x + L.out.w / 2, L.out.y + 40, String(out), {size: 12, anchor: 'middle', fill: 'var(--va-muted)'}) + '</g>';
  s += text(20, 125, scene.inputLabel || '样本', {size: 13, fill: 'var(--va-muted)', weight: 650});
  s += text(W - 4, H - 4, '示意流量', {size: 11, fill: 'var(--va-muted)', anchor: 'end'});
  s += over;
  // 标注：默认在目标层上方（第 1、2 条错开高度）；place:'tray' 放在该层托盘上方
  const slot = {};
  callouts.forEach((c, j) => {
    const k = c.target, isReview = k === reviewIndex;
    const b = isReview ? L.review : L.boxes[k];
    let x = b.x + b.w / 2, y;
    if (c.place === 'tray') { y = 218; }
    else if (isReview) { slot.r = (slot.r ?? 0) + 1; x = b.x - 90; y = b.y + 14 + (slot.r - 1) * 30; }
    else { slot[k] = (slot[k] ?? 0) + 1; y = b.y - 20 - (slot[k] - 1) * 30; }
    const tone = c.place === 'tray' ? ['var(--va-ink)', 'var(--va-paper)'] : j % 2 ? ['var(--va-highlight)', 'var(--va-ink)'] : ['var(--va-soft)', 'var(--va-ink)'];
    s += pill(x, y, c.text, shown[j], tone[0], tone[1]);
  });
  const visible = shown.filter(p => p > .5).length;
  return '<style>.va-layer-pipeline{height:300px;max-height:100%;width:100%;min-width:0}.va-layer-pipeline svg{display:block;width:100%;height:100%;overflow:visible;font-family:' + SANS + '}</style>' +
    '<div class="va-layer-pipeline" role="img" aria-label="分层过滤流水线" data-pipeline-focus="' + (focus ?? 'none') + '" data-layer-count="' + items.length + '" data-escalation="' + L.escalated + '" data-count-out="' + out + '" data-callouts-visible="' + visible + '">' +
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${s}</svg></div>`;
}
