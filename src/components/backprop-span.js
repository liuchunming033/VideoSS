import {round} from '../animations/presets.js';
import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';

const defaults = Object.freeze({
 forw: '前向激活',
 grad: '反向梯度',
 frozen: '不反传'
});

const css = `<style>
.va-backprop{--va-bp-fwd:var(--va-secondary);--va-bp-bwd:var(--va-accent);--va-bp-mute:var(--va-muted);--va-bp-count:6;--va-bp-gap:10px;--va-bp-title:15px;--va-bp-text:11.5px;--va-bp-flag:10.5px;flex:none;display:grid;grid-template-rows:auto 36px minmax(0,1fr) 36px auto;gap:8px;height:300px;max-height:100%;min-width:0;font:12px/1.3 system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;color:var(--va-ink);text-align:left}
.va-backprop .va-bp-legend{display:flex;align-items:center;flex-wrap:wrap;gap:4px 16px;min-width:0;min-height:18px}
.va-backprop .va-bp-key{display:inline-flex;align-items:center;gap:6px;min-width:0;font-size:12px;font-weight:650;line-height:1.25;white-space:nowrap;color:var(--va-bp-mute)}
.va-backprop .va-bp-key[data-bp-key=forward]{color:var(--va-bp-fwd)}
.va-backprop .va-bp-key[data-bp-key=backward]{color:var(--va-bp-bwd)}
.va-backprop .va-bp-keymark{position:relative;display:inline-block;flex:none;width:24px;height:10px}
.va-backprop .va-bp-keymark::before{content:'';position:absolute;left:0;right:8px;top:4px;height:2px;border-radius:2px;background:currentColor}
.va-backprop .va-bp-keymark::after{content:'';position:absolute;right:0;top:1px;width:0;height:0;border-top:4px solid transparent;border-bottom:4px solid transparent;border-left:8px solid currentColor}
.va-backprop .va-bp-key[data-bp-key=backward] .va-bp-keymark::before{background:repeating-linear-gradient(90deg,currentColor 0 4px,transparent 4px 7px)}
.va-backprop .va-bp-key[data-bp-key=backward] .va-bp-keymark::after{right:auto;left:0;border-left:0;border-right:8px solid currentColor}
.va-backprop .va-bp-key[data-bp-key=frozen] .va-bp-keymark::before{right:0;top:4px;height:2px;background:repeating-linear-gradient(90deg,currentColor 0 4px,transparent 4px 7px)}
.va-backprop .va-bp-key[data-bp-key=frozen] .va-bp-keymark::after{right:0;top:0;width:3px;height:10px;border:0;border-radius:1px;background:currentColor}
.va-backprop .va-bp-lane{display:grid;grid-template-columns:repeat(var(--va-bp-count),minmax(0,1fr));gap:var(--va-bp-gap);align-items:center;min-width:0}
.va-backprop .va-bp-cell{display:block;min-width:0}
.va-backprop .va-bp-connector{display:flex;align-items:center;min-width:0;height:16px;color:var(--va-bp-mute);opacity:.36}
.va-backprop .va-bp-connector[data-on="1"][data-backprop-flow=forward]{color:var(--va-bp-fwd);opacity:1}
.va-backprop .va-bp-connector[data-on="1"][data-backprop-flow=backward]{color:var(--va-bp-bwd);opacity:1}
.va-backprop .va-bp-wire{flex:1;min-width:0;height:2px;border-radius:2px;background:currentColor}
.va-backprop .va-bp-tip{flex:none;width:0;height:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:9px solid currentColor;margin-left:-1px}
.va-backprop .va-bp-connector[data-backprop-flow=backward] .va-bp-wire{background:repeating-linear-gradient(90deg,currentColor 0 5px,transparent 5px 9px)}
.va-backprop .va-bp-connector[data-backprop-flow=backward] .va-bp-tip{order:-1;border-left:0;border-right:9px solid currentColor;margin-left:0;margin-right:-1px}
.va-backprop .va-bp-hold{display:flex;align-items:center;height:16px;min-width:0;color:var(--va-bp-mute);opacity:.55}
.va-backprop .va-bp-hold i{flex:1;min-width:0;height:2px;background:repeating-linear-gradient(90deg,currentColor 0 3px,transparent 3px 7px)}
.va-backprop .va-bp-hold b{flex:none;width:3px;height:13px;margin-left:2px;border-radius:1px;background:currentColor}
.va-backprop .va-bp-layers{display:grid;grid-template-columns:repeat(var(--va-bp-count),minmax(0,1fr));gap:var(--va-bp-gap);min-width:0;min-height:0}
.va-backprop .va-backprop-layer{position:relative;display:flex;flex-direction:column;gap:4px;min-width:0;min-height:0;padding:8px 8px 7px 9px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 32%,var(--va-paper));border-left:3px solid color-mix(in srgb,var(--va-bp-mute) 34%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-bp-mute)}
.va-backprop .va-bp-body{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:4px}
.va-backprop .va-backprop-layer[data-state=forward]{border-color:color-mix(in srgb,var(--va-bp-fwd) 42%,var(--va-paper));border-left-color:var(--va-bp-fwd);background:color-mix(in srgb,var(--va-bp-fwd) 9%,var(--va-paper));color:var(--va-ink)}
.va-backprop .va-backprop-layer[data-state=active][data-bp-active=forward]{border-color:var(--va-bp-fwd);border-left-color:var(--va-bp-fwd);background:color-mix(in srgb,var(--va-bp-fwd) 15%,var(--va-paper));color:var(--va-ink);box-shadow:0 0 0 calc(var(--va-bp-pulse,0) * 3px) color-mix(in srgb,var(--va-bp-fwd) 24%,transparent)}
.va-backprop .va-backprop-layer[data-state=active][data-bp-active=backward]{border-color:var(--va-bp-bwd);border-left-color:var(--va-bp-bwd);background:color-mix(in srgb,var(--va-bp-bwd) 21%,var(--va-paper));color:var(--va-ink);box-shadow:0 0 0 calc(var(--va-bp-pulse,0) * 3px) color-mix(in srgb,var(--va-bp-bwd) 24%,transparent)}
.va-backprop .va-backprop-layer[data-state=gradient]{border-color:var(--va-bp-bwd);border-left-color:var(--va-bp-bwd);background:color-mix(in srgb,var(--va-bp-bwd) 20%,var(--va-paper));color:var(--va-ink)}
.va-backprop .va-backprop-layer[data-state=done]{border-color:color-mix(in srgb,var(--va-bp-bwd) 55%,var(--va-paper));border-left-color:var(--va-bp-bwd);background:color-mix(in srgb,var(--va-bp-bwd) 12%,var(--va-paper));color:var(--va-ink)}
.va-backprop .va-backprop-layer[data-state=done]::after{content:'';position:absolute;left:0;right:0;top:0;height:2px;background:var(--va-bp-fwd);opacity:.9}
.va-backprop .va-backprop-layer[data-state=frozen]{padding-left:10px;border-style:dashed;border-width:1px;border-left-width:2px;border-color:color-mix(in srgb,var(--va-bp-mute) 40%,var(--va-paper));background:color-mix(in srgb,var(--va-soft) 55%,var(--va-paper));color:var(--va-bp-mute)}
.va-backprop .va-bp-title{display:flex;align-items:flex-start;gap:4px;min-width:0;font-size:var(--va-bp-title);font-weight:700;line-height:1.2;overflow-wrap:anywhere;word-break:break-word}
.va-backprop .va-bp-title>span{min-width:0}
.va-backprop .va-bp-title .va-icon{display:block;flex:none;margin-top:.1em}
.va-backprop .va-bp-text{min-width:0;font-size:var(--va-bp-text);font-weight:400;line-height:1.36;color:var(--va-bp-mute);overflow-wrap:anywhere;word-break:break-word}
.va-backprop .va-backprop-layer[data-state=forward] .va-bp-text,.va-backprop .va-backprop-layer[data-state=active] .va-bp-text,.va-backprop .va-backprop-layer[data-state=gradient] .va-bp-text,.va-backprop .va-backprop-layer[data-state=done] .va-bp-text{color:color-mix(in srgb,var(--va-ink) 78%,var(--va-paper))}
.va-backprop .va-bp-flag{align-self:flex-start;max-width:100%;padding:1px 6px;border:1px dashed currentColor;border-radius:3px;font-size:var(--va-bp-flag);font-weight:700;line-height:1.2;letter-spacing:.02em;color:var(--va-bp-mute);overflow-wrap:anywhere;text-align:center}
.va-backprop .va-bp-foot{display:flex;align-items:center;justify-content:space-between;gap:6px 16px;min-width:0;min-height:18px;font-size:12px;line-height:1.25;color:var(--va-bp-mute)}
.va-backprop .va-bp-status{display:inline-flex;align-items:center;gap:6px;min-width:0;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-backprop .va-bp-status i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--va-bp-mute)}
.va-backprop .va-bp-status[data-bp-status=forward] i{background:var(--va-bp-fwd)}
.va-backprop .va-bp-status[data-bp-status=backward] i{background:var(--va-bp-bwd)}
.va-backprop .va-bp-status[data-bp-status=settled] i{background:var(--va-ink)}
.va-backprop .va-bp-coverage{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}
</style>`;

function started(cues, time) {
 let count = 0;
 for (const cue of cues) if (time >= cue.at) count++;
 return count;
}

function connector(flow, on) {
 return '<span class="va-bp-connector" data-backprop-flow="' + flow + '" data-on="' + (on ? '1' : '0') +
  '"><i class="va-bp-wire"></i><i class="va-bp-tip"></i></span>';
}

export function render(scene, context) {
 const items = Array.isArray(scene.items) ? scene.items : [];
 const count = items.length;
 if (!count) return '';
 // Validation lives in the schema; clamp here so an out-of-range index never breaks a frame.
 const requested = Number.isInteger(scene.gradientStart) ? scene.gradientStart : 0;
 const gradientStart = Math.max(0, Math.min(count - 1, requested));
 const gradientCount = count - gradientStart;
 const forwardLabel = scene.forwardLabel || defaults.forw;
 const gradientLabel = scene.gradientLabel || defaults.grad;
 const frozenLabel = scene.frozenLabel || defaults.frozen;
 const duration = scene.duration;
 const forwardFrom = duration * .06, forwardTo = duration * .46;
 const backwardFrom = duration * .54, backwardTo = duration * .93;
 const forwardStep = (forwardTo - forwardFrom) / count;
 const backwardStep = (backwardTo - backwardFrom) / gradientCount;
 // One cue per lit layer on each pass: N forward cues then (N - gradientStart) backward cues.
 const forwardCues = items.map((_, index) => context.cue({
  at: round(forwardFrom + forwardStep * index), duration: round(forwardStep), preset: 'none'
 }));
 const backwardCues = Array.from({length: gradientCount}, (_, step) => context.cue({
  at: round(backwardFrom + backwardStep * step), duration: round(backwardStep), preset: 'none'
 }));
 const time = context.time;
 const forwardFirst = Math.min(...forwardCues.map(cue => cue.at));
 const backwardFirst = Math.min(...backwardCues.map(cue => cue.at));
 const backwardLast = Math.max(...backwardCues.map(cue => cue.at + cue.duration));
 const phase = time >= backwardLast ? 'settled' : time >= backwardFirst ? 'backward' : time >= forwardFirst ? 'forward' : 'idle';
 const forwardRevealed = started(forwardCues, time);
 const backwardRevealed = started(backwardCues, time);
 let forwardFrontier = -1, forwardPulse = 0, backwardFrontier = -1, backwardPulse = 0;
 forwardCues.forEach((cue, index) => {
  if (time >= cue.at && time < cue.at + cue.duration) { forwardFrontier = index; forwardPulse = cue.progress; }
 });
 backwardCues.forEach((cue, step) => {
  if (time >= cue.at && time < cue.at + cue.duration) { backwardFrontier = count - 1 - step; backwardPulse = cue.progress; }
 });
 const backwardStarted = phase === 'backward' || phase === 'settled';
 const gradientEdge = count - backwardRevealed;

 const legend = '<div class="va-bp-legend">' +
  '<span class="va-bp-key" data-bp-key="forward"><i class="va-bp-keymark" aria-hidden="true"></i>' + esc(forwardLabel) + '</span>' +
  '<span class="va-bp-key" data-bp-key="backward"><i class="va-bp-keymark" aria-hidden="true"></i>' + esc(gradientLabel) + '</span>' +
  (gradientStart > 0 ? '<span class="va-bp-key" data-bp-key="frozen"><i class="va-bp-keymark" aria-hidden="true"></i>' + esc(frozenLabel) + '</span>' : '') +
  '</div>';

 const forwardCells = items.map((_, index) =>
  '<span class="va-bp-cell">' + connector('forward', index < forwardRevealed) + '</span>'
 ).join('');

 const iconSize = count <= 6 ? 16 : 14;
 const layers = items.map((item, index) => {
  const forward = index < forwardRevealed;
  const gradient = index >= gradientStart && index >= gradientEdge;
  // idle: not reached by forward · active: current reveal frontier · forward: lit, waiting for gradient
  // gradient: already passed by backward · frozen: prefix layer once backward starts · done: gradient layer after settle
  let state, active = '';
  if (index < gradientStart) {
   if (backwardStarted) state = 'frozen';
   else if (index === forwardFrontier) { state = 'active'; active = 'forward'; }
   else state = forward ? 'forward' : 'idle';
  } else if (phase === 'settled') state = 'done';
  else if (phase === 'backward' && backwardRevealed > 0 && index >= gradientEdge) {
   if (index === backwardFrontier) { state = 'active'; active = 'backward'; }
   else state = 'gradient';
  } else if (index === forwardFrontier) { state = 'active'; active = 'forward'; }
  else state = forward ? 'forward' : 'idle';
  const pulse = state === 'active' ? round(.35 + .65 * (active === 'backward' ? backwardPulse : forwardPulse)) : 0;
  return '<div class="va-backprop-layer" data-layer-index="' + index + '" data-forward="' + (forward ? '1' : '0') +
   '" data-gradient="' + (gradient ? '1' : '0') + '" data-state="' + state + '"' +
   (active ? ' data-bp-active="' + active + '"' : '') +
   (pulse ? ' style="--va-bp-pulse:' + pulse + '"' : '') + '>' +
   '<div class="va-bp-body"><strong class="va-bp-title">' + itemIcon(item, {size: iconSize}) + '<span>' + esc(item.title) + '</span></strong>' +
   (item.text ? '<span class="va-bp-text">' + esc(item.text) + '</span>' : '') + '</div>' +
   (index < gradientStart && backwardStarted ? '<span class="va-bp-flag">' + esc(frozenLabel) + '</span>' : '') +
   '</div>';
 }).join('');

 const backwardCells = items.map((_, index) => {
  if (index < gradientStart) {
   return '<span class="va-bp-cell">' + (backwardStarted ? '<span class="va-bp-hold" aria-hidden="true"><i></i><b></b></span>' : '') + '</span>';
  }
  return '<span class="va-bp-cell">' + connector('backward', index >= gradientEdge) + '</span>';
 }).join('');

 let status;
 if (phase === 'idle') status = '等待前向激活';
 else if (phase === 'forward') {
  if (forwardFrontier >= 0) status = '前向激活 · 正在点亮「' + items[forwardFrontier].title + '」';
  else if (forwardRevealed >= count) status = '前向激活完成，等待反向传播';
  else status = '前向激活进行中';
 } else if (phase === 'backward') {
  if (backwardFrontier >= 0) status = '反向梯度 · 正在回传「' + items[backwardFrontier].title + '」';
  else if (backwardRevealed === 0) status = '等待反向梯度';
  else status = '反向梯度 · 已到达「' + items[Math.max(gradientStart, gradientEdge)].title + '」';
 } else {
  status = gradientStart > 0
   ? '反向完成 · 前 ' + gradientStart + ' 层冻结（' + frozenLabel + '）'
   : '反向完成 · 全部 ' + count + ' 层收到梯度';
 }
 const coverage = gradientStart > 0
  ? '反向只覆盖 ' + gradientCount + ' / ' + count + ' 层'
  : '反向覆盖全部 ' + count + ' 层';
 const foot = '<div class="va-bp-foot"><span class="va-bp-status" data-bp-status="' + phase + '"><i aria-hidden="true"></i>' +
  esc(status) + '</span><span class="va-bp-coverage">' + esc(coverage) + '</span></div>';

 const aria = '反向传播示意：' + forwardLabel + '覆盖全部 ' + count + ' 层；' + gradientLabel + '从最后一层回传到「' +
  items[gradientStart].title + '」，覆盖 ' + gradientCount + ' 层' +
  (gradientStart > 0 ? '；前 ' + gradientStart + ' 层' + frozenLabel : '');
 const titleSize = count <= 4 ? 17 : count === 5 ? 16 : count === 6 ? 15 : count === 7 ? 13.5 : 12.5;
 const textSize = count <= 4 ? 12.5 : count === 5 ? 12 : count === 6 ? 11.5 : count === 7 ? 10.5 : 10;
 const flagSize = count <= 6 ? 10.5 : 9.5;
 const gap = count <= 6 ? 10 : 8;
 const rootStyle = '--va-bp-count:' + count + ';--va-bp-gap:' + gap + 'px;--va-bp-title:' + titleSize +
  'px;--va-bp-text:' + textSize + 'px;--va-bp-flag:' + flagSize + 'px';

 return css + '<div class="va-backprop" role="group" aria-label="' + esc(aria) + '" data-backprop-phase="' + phase +
  '" data-gradient-start="' + gradientStart + '" data-forward-revealed="' + forwardRevealed +
  '" data-backward-revealed="' + backwardRevealed + '" style="' + rootStyle + '">' +
  legend +
  '<div class="va-bp-lane va-bp-lane-forward" data-bp-lane="forward" aria-hidden="true">' + forwardCells + '</div>' +
  '<div class="va-bp-layers">' + layers + '</div>' +
  '<div class="va-bp-lane va-bp-lane-backward" data-bp-lane="backward" aria-hidden="true">' + backwardCells + '</div>' +
  foot + '</div>';
}
