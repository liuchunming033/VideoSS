import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';
import {round} from '../animations/presets.js';

function phase(scene, context, at, duration) {
 return context.cue({at: scene.duration * at, duration: scene.duration * duration, preset:'none'}).progress;
}

function tween(start, end, progress) {
 return round(start + (end - start) * progress);
}

function pageTrail(fraction) {
 const radius = 31;
 const straight = 660;
 const bend = Math.PI * radius;
 const distance = fraction * (3 * straight + 2 * bend);
 const left = 90;
 const right = left + straight;
 if(distance <= straight)return [left + distance,43];
 if(distance <= straight + bend){
  const angle = (distance - straight) / radius;
  return [right + radius * Math.sin(angle),43 + radius * (1 - Math.cos(angle))];
 }
 if(distance <= 2 * straight + bend)return [right - (distance - straight - bend),105];
 if(distance <= 2 * straight + 2 * bend){
  const angle = (distance - 2 * straight - bend) / radius;
  return [left - radius * Math.sin(angle),105 + radius * (1 - Math.cos(angle))];
 }
 return [left + distance - 2 * straight - 2 * bend,167];
}

export function renderDocumentJourney(scene, context) {
 const spread = phase(scene, context, .12, .23);
 const hasSupplement = scene.items.some(item=>item.supplement);
 const supplement = hasSupplement ? phase(scene,context,.37,.12) : 0;
 const regroup = phase(scene, context, .53, .22);
 const focusIndex = scene.focusIndex;
 const focus = focusIndex === undefined ? 0 : phase(scene, context, .8, .12);
 const itemCount = scene.items.length;
 const baseCount = scene.items.filter(item=>!item.supplement).length;
 let baseIndex = 0;
 const samples = scene.items.map(item => Math.min(8, item.value));
 const sampleCount = samples.reduce((total, count) => total + count, 0);
 const ribbonWidth = Math.max(58,Math.min(125,2050 / sampleCount));
 let pageIndex = 0;
 let count = 0;
 const pages = scene.items.map((item, group) => {
  const center = (group + .5) * 840 / itemCount;
  const initial = item.supplement ? center : (baseIndex++ + .5) * 840 / Math.max(1,baseCount);
  return Array.from({length:samples[group]}, (_, page) => {
   const [trailX,trailY] = pageTrail(pageIndex / Math.max(1,sampleCount - 1));
   const progress = spread > 0 ? Math.min(1, spread * 1.22 - .22 * pageIndex / sampleCount) : 0;
   const travel = Math.max(0, progress);
   pageIndex++;
   const presence = item.supplement ? supplement : 1;
   count += item.value / samples[group] * travel * presence;
   const x = tween(tween(initial + page * 1.7, trailX, travel), center + page * 1.65, regroup);
   const y = tween(tween(103 + page * 2.7, trailY, travel), 98 + page * 2.5, regroup);
   const width = tween(tween(Math.min(134, 630 / itemCount), ribbonWidth, travel), Math.min(128, 610 / itemCount), regroup);
   const height = tween(tween(45,35,travel),45,regroup);
   const coverOpacity = tween(1-spread,1,regroup);
   const cover = page === 0 && coverOpacity > 0 ? '<b style="opacity:' + coverOpacity + '">' +
    itemIcon(item, {size:14}) + esc(item.title) + '</b>' : '';
   return '<div class="va-review-page" data-group="' + group + '" style="left:' + x + 'px;top:' + y +
    'px;width:' + width + 'px;min-height:' + height + 'px;opacity:' + round(presence) + ';z-index:' + (8 - page) + '">' + cover + '<i></i><i></i></div>';
  }).reverse().join('');
 }).join('');
 const detail = focusIndex === undefined ? '' : '<div class="va-review-document-focus" style="opacity:' + round(focus) +
  ';transform:translateY(' + tween(10, 0, focus) + 'px)">' + esc(scene.items[focusIndex].title) +
  '<span>' + esc(scene.items[focusIndex].text) + '</span></div>';
 return '<div class="va-review-document-area"><div class="va-review-document-canvas">' + pages +
  '<strong class="va-review-page-count" style="opacity:' + round(spread * (1 - regroup)) + '">' +
  Math.round(count) + ' 页</strong><div class="va-review-document-groups" style="opacity:' + round(regroup) +
  ';grid-template-columns:repeat(' + itemCount + ',minmax(0,1fr))">' +
  scene.items.map(item => '<b>' + esc(item.title) + ' <span>' + item.value + ' 页</span></b>').join('') +
  '</div>' + detail + '</div></div>';
}

export function renderHoldoutReveal(scene, context) {
 const [open, held] = scene.items;
 const at = held.enterAt ?? scene.duration * .5;
 const reveal = context.cue({at,duration:.6,preset:'fade-in'});
 const tickets = Array.from({length:Math.min(18,open.value)}, () => {
  return '<i aria-hidden="true"><span></span><span></span></i>';
 }).join('');
 return '<div class="va-review-holdout"><div class="va-review-panel"><h5>' +
  itemIcon(open,{size:18}) + esc(open.title) + ' <small>' + open.value + ' 项</small></h5><div class="va-review-tickets">' +
  tickets + '</div><p>' + esc(open.text) +
  '</p></div><div class="va-review-panel"><h5>' + itemIcon(held,{size:18}) + esc(held.title) +
  ' <small>' + held.value + ' 项</small></h5><div class="va-review-envelope"><span>样本封存</span></div>' +
  '<div class="va-review-holdout-result" style="' + reveal.style + '"><span>汇总得分</span><b>' +
  esc(held.score) + '%</b></div></div></div>';
}

const wallPositions = Object.freeze({
 5:[[290,5],[20,97],[560,97],[290,189]],
 6:[[290,5],[20,97],[560,97],[145,189],[435,189]],
 7:[[145,5],[435,5],[20,97],[560,97],[145,189],[435,189]]
});
export function renderRecapWall(scene, context) {
 const focusIndex = scene.focusIndex ?? 0;
 const zoom = phase(scene, context, .17, .4);
 let surround = 0;
 const cards = scene.items.map((item, index) => {
  const focus = index === focusIndex;
  const [x,y] = focus ? [290,97] : wallPositions[scene.items.length][surround++];
  const image = item.image ? '<img src="' + esc(item.image) + '" alt="' + esc(item.alt ?? '') + '">' : '';
  return '<div class="va-review-wall-card' + (focus ? ' va-review-wall-focus' : '') +
   '" style="left:' + x + 'px;top:' + y + 'px;opacity:' + (focus ? 1 : round(zoom)) + '">' +
   image + '<div><h5>' + itemIcon(item,{size:18}) + esc(item.title) + '</h5><p>' + esc(item.text) + '</p></div></div>';
 });
 return '<div class="va-review-wall"><div class="va-review-wall-camera" style="transform:scale(' +
  tween(2.32,1,zoom) + ')">' + cards.join('') + '</div></div>';
}
