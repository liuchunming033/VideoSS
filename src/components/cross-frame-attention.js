import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// cross-frame-attention: 2–4 frames drawn as dot grids. Each item owns an
// `anchor` cell on its own frame and a `target` cell in the NEXT frame (the
// last item wraps back to the first frame). Forward attention lines run
// anchor[i] -> target[i]; the final, returning line arcs above the frames and
// re-emphasises the original frame. Pure function of context.time.

const css = `<style>
.va-cfa{display:flex;flex-direction:column;gap:8px;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 14px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;text-align:left;overflow:hidden}
.va-cfa *{box-sizing:border-box}
.va-cfa-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}
.va-cfa-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em;white-space:nowrap}
.va-cfa-meta{min-width:0;color:var(--va-muted);font:600 10.5px/1.2 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-cfa-stage{position:relative;flex:1 1 auto;min-height:0;min-width:0}
.va-cfa-frames{position:absolute;inset:0}
.va-cfa-frame{position:absolute;top:17%;bottom:0;min-width:0;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:5px;background:color-mix(in srgb,var(--va-paper) 76%,var(--va-soft));overflow:hidden}
.va-cfa-frame[data-active="true"]{border-color:color-mix(in srgb,var(--va-accent) 62%,var(--va-paper));background:color-mix(in srgb,var(--va-accent) 5%,var(--va-paper))}
.va-cfa-fhead{position:absolute;left:5%;right:5%;top:4%;height:17%;display:flex;align-items:center;gap:5px;min-width:0;white-space:nowrap;overflow:hidden}
.va-cfa-fhead .va-icon{flex:none;display:block}
.va-cfa-fname{min-width:0;color:var(--va-ink);font-size:12px;font-weight:700;line-height:1.25;overflow:hidden;text-overflow:ellipsis}
.va-cfa-fnum{flex:none;margin-left:auto;padding:1px 4px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 12%,var(--va-paper));color:var(--va-accent);font:700 9px/1.25 ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace}
.va-cfa-grid{position:absolute;left:5%;right:5%;top:25%;bottom:5%;display:grid;gap:0;min-width:0;min-height:0}
.va-cfa-cell{position:relative;display:grid;place-items:center;min-width:0;min-height:0}
.va-cfa-dot{display:block;width:5px;height:5px;border-radius:50%;background:color-mix(in srgb,var(--va-muted) 38%,var(--va-paper));opacity:.8}
.va-cfa-cell[data-anchor="true"] .va-cfa-dot,.va-cfa-cell[data-landing="true"] .va-cfa-dot{background:var(--va-accent);opacity:1}
.va-cfa-ring{position:absolute;display:block;pointer-events:none}
.va-cfa-ring.anchor{inset:10%;border:1.5px solid var(--va-accent);border-radius:26%;background:color-mix(in srgb,var(--va-accent) 12%,transparent)}
.va-cfa-ring.landing{inset:3%;border:1.5px solid var(--va-secondary);border-radius:50%;background:color-mix(in srgb,var(--va-secondary) 10%,transparent)}
.va-cfa-ring.emphasis{border-color:var(--va-accent);box-shadow:0 0 0 1px color-mix(in srgb,var(--va-accent) 35%,transparent),inset 0 0 0 1px color-mix(in srgb,var(--va-accent) 25%,transparent)}
.va-cfa-lines{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.va-cfa-line{fill:none;stroke:var(--va-accent);stroke-width:1.8;stroke-linecap:round;vector-effect:non-scaling-stroke}
.va-cfa-line.return{stroke:var(--va-accent);stroke-width:1.5;stroke-dasharray:none}
.va-cfa-foot{display:flex;flex:none;align-items:center;justify-content:space-between;gap:12px;min-height:22px;max-height:22px;min-width:0;overflow:hidden}
.va-cfa-caption{min-width:0;color:var(--va-muted);font-size:10.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-cfa-caption b{color:var(--va-ink);font-weight:700}
.va-cfa-legend{display:inline-flex;flex:none;align-items:center;gap:5px;color:var(--va-muted);font-size:10px;line-height:1.2;white-space:nowrap}
.va-cfa-legend i{display:inline-block;width:9px;height:9px;border:1.5px solid var(--va-accent);vertical-align:-1px}
.va-cfa-legend i.square{border-radius:2px;background:color-mix(in srgb,var(--va-accent) 14%,transparent)}
.va-cfa-legend i.round{border-radius:50%;border-color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 12%,transparent)}
.va-cfa-legend i.space{margin-left:5px}
</style>`;

const floor3 = value => Math.floor(value * 1000) / 1000;
const easeOut = value => 1 - (1 - clamp(value)) ** 3;
const text = value => (value === undefined || value === null ? '' : String(value));
const integer = (value, fallback, min, max) => {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? Math.round(clamp(number, min, max)) : fallback;
};
function cellPosition(value, cols, rows, fallback) {
  const source = value && typeof value === 'object' ? value : {};
  const rawX = Number(source.x);
  const rawY = Number(source.y);
  return {
    x: Number.isFinite(rawX) ? Math.round(clamp(rawX, 0, cols - 1)) : fallback.x,
    y: Number.isFinite(rawY) ? Math.round(clamp(rawY, 0, rows - 1)) : fallback.y
  };
}

export function render(scene, context) {
  const source = scene && typeof scene === 'object' ? scene : {};
  const items = Array.isArray(source.items)
    ? source.items.slice(0, 4).map(item => (item && typeof item === 'object' ? item : {}))
    : [];
  if (items.length < 2) return '';
  const n = items.length;
  const cols = integer(source.gridCols, 8, 2, 12);
  const rows = integer(source.gridRows, 4, 2, 12);
  const duration = Number(source.duration);
  const D = Number.isFinite(duration) && duration > 0 ? duration : 10;
  const rawTime = Number(context && context.time);
  const time = clamp(Number.isFinite(rawTime) ? rawTime : 0, 0, D);
  const time3 = floor3(time);

  const fallbackAnchor = {x: Math.min(1, cols - 1), y: Math.min(1, rows - 1)};
  const anchors = items.map((item, index) => {
    const fallback = index === 0 ? fallbackAnchor : {x: Math.min(index, cols - 1), y: Math.min(1, rows - 1)};
    return cellPosition(item?.anchor, cols, rows, fallback);
  });
  const targets = items.map((item, index) => {
    const nextAnchor = anchors[(index + 1) % n];
    return cellPosition(item?.target, cols, rows, nextAnchor);
  });
  const titles = items.map((item, index) => text(item?.title).trim() || 't' + index);

  // Schedule: anchor → forward links (n-1) → return arc → settled.
  const forwardStart = D * .18;
  const forwardEnd = D * .57;
  const slot = (forwardEnd - forwardStart) / Math.max(1, n - 1);
  const forwardDur = Math.max(.05, slot * .82);
  const returnAt = D * .61;
  const returnDur = D * .17;
  const schedule = (at, dur) => {
    const a = Math.max(0, Math.floor(Math.min(at, D) * 1000) / 1000);
    const d = Math.min(Math.floor(Math.max(dur, .001) * 1000) / 1000, Math.floor((D - a) * 1000) / 1000);
    if (a >= D || d <= 0) return null;
    if (typeof context?.cue !== 'function') return null;
    return context.cue({at: a, duration: d, preset: 'none'});
  };
  const anchorAt = 0;
  const anchorDur = Math.min(.45, Math.max(.05, D * .05));
  schedule(anchorAt, anchorDur);
  const forwardAt = Array.from({length: n - 1}, (_, index) => forwardStart + index * slot);
  for (const at of forwardAt) schedule(at, forwardDur);
  schedule(returnAt, returnDur);

  const phase = time < forwardStart ? 'anchor' : time < returnAt ? 'linking' : time < returnAt + returnDur ? 'returning' : 'settled';
  const ease = p => easeOut(clamp(p));
  const pAnchor = ease((time - anchorAt) / anchorDur);
  const pForward = forwardAt.map(at => ease((time - at) / forwardDur));
  const pReturn = ease((time - returnAt) / returnDur);
  const activeAnchor = phase === 'anchor'
    ? 0
    : phase === 'linking'
      ? Math.max(0, Math.min(n - 2, Math.floor((time - forwardStart) / slot)))
      : n - 1;

  // Fractions of the 1000×1000 SVG canvas. The frame cards reserve the top 17%
  // as a return lane; all grid coordinates are derived from the same constants.
  const gap = 3.2;
  const cardW = (100 - gap * (n - 1)) / n;
  const frameX = index => index * (cardW + gap);
  const point = (frameIndex, cell) => {
    const x = frameX(frameIndex) + cardW * (.05 + ((cell.x + .5) / cols) * .90);
    const y = 17 + 83 * (.25 + ((cell.y + .5) / rows) * .70);
    return {x: x * 10, y: y * 10};
  };

  let lines = '';
  for (let index = 0; index < n; index++) {
    const returning = index === n - 1;
    const p = returning ? pReturn : pForward[index];
    const from = point(index, anchors[index]);
    const to = point((index + 1) % n, targets[index]);
    const dx = to.x - from.x;
    const c1 = {x: from.x + dx * .44, y: returning ? 26 : from.y};
    const c2 = {x: to.x - dx * .44, y: returning ? 26 : to.y};
    const d = 'M ' + round(from.x) + ' ' + round(from.y) + ' C ' + round(c1.x) + ' ' + round(c1.y) + ',' +
      round(c2.x) + ' ' + round(c2.y) + ',' + round(to.x) + ' ' + round(to.y);
    lines += '<path class="va-cfa-line' + (returning ? ' return' : '') + '" data-link-index="' + index +
      '" data-return="' + returning + '" d="' + d + '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="' +
      round(1 - clamp(p)) + '" opacity="' + (p > 0 ? 1 : 0) + '"></path>';
  }

  const frameHtml = items.map((item, index) => {
    const anchor = anchors[index];
    const incomingIndex = index === 0 ? n - 1 : index - 1;
    const landing = targets[incomingIndex];
    const landingP = incomingIndex === n - 1 ? pReturn : pForward[incomingIndex];
    const landingVisible = ease((landingP - .38) / .34);
    const isReturnFrame = index === 0;
    const cells = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const isAnchor = x === anchor.x && y === anchor.y;
        const isLanding = x === landing.x && y === landing.y;
        let markers = '';
        if (isAnchor) {
          const active = index === activeAnchor;
          markers += '<i class="va-cfa-ring anchor" data-marker="anchor" data-anchor-frame="' + index + '" style="opacity:' + (active ? 1 : .72) + ';transform:scale(' + round(.86 + .14 * pAnchor) + ')"></i>';
        }
        if (isLanding) {
          const strong = landingP > .55;
          markers += '<i class="va-cfa-ring landing' + (isReturnFrame && phase !== 'anchor' && landingP > .5 ? ' emphasis' : '') + '" data-marker="landing" data-landing-frame="' + index +
            '" style="opacity:' + round(landingVisible * (strong ? 1 : .55)) + ';transform:scale(' + round(.62 + .38 * landingVisible) + ')"></i>';
        }
        cells.push('<span class="va-cfa-cell" data-cell-x="' + x + '" data-cell-y="' + y + '" data-anchor="' + isAnchor + '" data-landing="' + isLanding + '">' +
          '<i class="va-cfa-dot"></i>' + markers + '</span>');
      }
    }
    return '<div class="va-cfa-frame" data-frame-index="' + index + '" data-active="' + (index === activeAnchor) +
      '" data-anchor-x="' + anchor.x + '" data-anchor-y="' + anchor.y + '" data-target-x="' + targets[index].x +
      '" data-target-y="' + targets[index].y + '" style="left:' + round(frameX(index)) + '%;width:' + round(cardW) + '%">' +
      '<div class="va-cfa-fhead"><span class="va-cfa-fname">' + itemIcon(item, {size: 12}) + esc(titles[index]) + '</span>' +
      '<span class="va-cfa-fnum">t' + index + '</span></div>' +
      '<div class="va-cfa-grid" style="grid-template-columns:repeat(' + cols + ',minmax(0,1fr));grid-template-rows:repeat(' + rows + ',minmax(0,1fr))">' +
      cells.join('') + '</div></div>';
  }).join('');

  let caption;
  if (phase === 'anchor') {
    caption = '<b>① 选锚点</b>：在 t0 的网格中高亮一格，作为这一次跨帧查询的起点。';
  } else if (phase === 'linking') {
    const fromAnchor = anchors[activeAnchor];
    const to = targets[activeAnchor];
    caption = '<b>② 跨帧连线</b>：t' + activeAnchor + ' 锚点 (' + fromAnchor.x + ',' + fromAnchor.y + ') → t' + ((activeAnchor + 1) % n) +
      ' 对应格 (' + to.x + ',' + to.y + ')。';
  } else if (phase === 'returning') {
    caption = '<b>③ 返回原帧</b>：沿 t' + (n - 1) + ' 的锚点回到 t0，强调移动目标在原帧的区域。';
  } else {
    caption = '<b>④ 对应关系保留</b>：t0 的查询锚点与返回重点区域同时高亮，可回查每一跳。';
  }

  return css + '<div class="va-cfa" data-cross-frame-attention-phase="' + phase + '" data-anchor-index="' + activeAnchor +
    '" data-frame-count="' + n + '" data-grid-cols="' + cols + '" data-grid-rows="' + rows + '" data-time="' + time3 +
    '" role="group" aria-label="带空间锚点的跨帧注意力">' +
    '<div class="va-cfa-head"><span class="va-cfa-eyebrow">CROSS-FRAME ATTENTION</span><span class="va-cfa-meta">' +
    n + ' 帧 · ' + cols + '×' + rows + ' 网格 · 锚点 ' + (activeAnchor + 1) + '/' + n + '</span></div>' +
    '<div class="va-cfa-stage"><div class="va-cfa-frames">' + frameHtml + '</div>' +
    '<svg class="va-cfa-lines" viewBox="0 0 1000 1000" preserveAspectRatio="none" focusable="false" aria-hidden="true">' + lines + '</svg></div>' +
    '<div class="va-cfa-foot"><span class="va-cfa-caption">' + caption + '</span>' +
    '<span class="va-cfa-legend"><i class="square"></i>锚点<i class="round space"></i>落点</span></div></div>';
}
