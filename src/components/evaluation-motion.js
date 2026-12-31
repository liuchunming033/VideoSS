import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';
import {round} from '../animations/presets.js';
import {cueItems,currentCue} from './engineering-motion.js';

const stateLabels = Object.freeze({pass:'通过',fail:'失败',pending:'未覆盖'});
const symbols = Object.freeze({pass:'✓',fail:'×',pending:'·'});
const title = item => itemIcon(item,{size:16}) + esc(item.title);
const progress = cue => round(cue.progress);
const stateClass = state => ' data-state="' + state + '"';

function route(path, cue, className = '') {
 const amount = progress(cue);
 return '<path class="va-review-route ' + className + '" d="' + path + '" pathLength="1" stroke-dasharray="' +
  amount + ' 1" opacity="' + (amount > 0 ? 1 : 0) + '"/>';
}

export function renderBranchingRuns(scene, context) {
 const cues = cueItems(scene,context,.65);
 const height = scene.items.length * 49;
 const middle = height / 2;
 const paths = scene.items.map((item,index) => {
  const y = index * 49 + 24;
  const path = 'M0 ' + middle + ' H15 C45 ' + middle + ' 43 ' + y + ' 76 ' + y;
  return route(path,cues[index],item.status === 'fail' ? 'va-review-route-alert' : '');
 });
 const lanes = scene.items.map((item,index) => {
  const cue = cues[index];
  const steps = item.steps.map((step, stepIndex) => {
   const revealed = cue.progress >= (stepIndex + 1) / (item.steps.length + 1);
   return '<span class="va-review-run-event" style="opacity:' + (revealed ? 1 : 0) + '">' + esc(step) + '</span>';
  });
  return '<div class="va-review-run"><b>' + title(item) + '</b><div>' + steps.join('') + '</div><strong' +
   stateClass(item.status) + ' style="opacity:' + progress(cue) + '">' +
   (item.status === 'pending' ? '未完成' : stateLabels[item.status]) + '</strong></div>';
 });
 return '<div class="va-review-branches"><div class="va-review-origin">' + esc(scene.headline || '共同输入') +
  '</div><svg viewBox="0 0 76 ' + height + '" aria-hidden="true">' + paths.join('') +
  '</svg><div>' + lanes.join('') + '</div></div>';
}

export function renderEvidenceTrace(scene, context) {
 const cues = cueItems(scene,context);
 const active = currentCue(cues);
 const records = scene.items.map((item,index) => {
  const selected = active === index;
  return '<div class="va-review-evidence-row' + (selected ? ' va-review-active' : '') +
   '"><p>' + esc(item.text) + '</p><svg viewBox="0 0 68 32" aria-hidden="true">' +
   (selected ? route('M0 20 C27 20 39 12 68 12',cues[index]) : '') + '</svg><b>' + title(item) + '</b></div>';
 });
 const detail = active < 0 ? '' : esc(scene.items[active].detail);
 return '<div class="va-review-evidence"><div class="va-review-evidence-head"><b>原文证据</b><b>执行轨迹</b></div>' +
  records.join('') + '<div class="va-review-evidence-detail">' + detail + '</div></div>';
}

export function renderCoverageZoom(scene, context) {
 const cues = cueItems(scene,context,.55);
 const focusIndex = scene.focusIndex ?? scene.items.length - 1;
 const focus = scene.items[focusIndex];
 const zoom = context.cue({at:scene.duration * .72,duration:scene.duration * .14,preset:'fade-in'});
 const total = scene.items.reduce((sum,item) => sum + item.value,0);
 const covered = scene.items.reduce((sum,item) => sum + (item.status === 'pending' ? 0 : item.value),0);
 const bands = scene.items.map((item,index) => {
  return '<span' + stateClass(item.status) + ' style="width:' + round(item.value / total * 100) +
   '%;opacity:' + progress(cues[index]) + '" aria-label="' + esc(item.title) + ' ' + item.value + ' 项"></span>';
 });
 const legend = scene.items.map((item,index) => '<div style="' + cues[index].style + '"><i' +
  stateClass(item.status) + '></i>' + title(item) + ' <b>' + item.value + '</b></div>');
 const start = scene.items.slice(0,focusIndex).reduce((sum,item)=>sum+item.value,0);
 const center = round((start + focus.value / 2) / total * 100);
 const focusWidth = Math.max(1.5,round(focus.value / total * 100));
 return '<div class="va-review-coverage"><div><div class="va-review-coverage-heading"><b>检查范围</b><span>' +
  covered + ' / ' + total + ' 项已覆盖</span></div><div class="va-review-coverage-grid">' + bands.join('') +
  '<i class="va-review-coverage-target" style="left:' + center + '%;width:' + focusWidth + '%;opacity:' +
  progress(zoom) + '"></i></div><div class="va-review-coverage-legend">' + legend.join('') +
  '</div></div><svg viewBox="0 0 70 130" aria-hidden="true">' + route('M2 65 C30 65 34 32 68 32',zoom) +
  route('M2 65 C30 65 34 98 68 98',zoom) + '</svg><div class="va-review-panel" style="' + zoom.style +
  '">' + '<small>' + stateLabels[focus.status] + '</small><h5>' + esc(focus.title) + '</h5><p>' +
  esc(focus.text) + '</p></div></div>';
}

export function renderRunMetrics(scene, context) {
 const count = scene.items[0].results.length;
 const total = scene.items.length;
 const passCounts = scene.items.map(item => item.results.filter(result => result === 'pass').length);
 const scores = [passCounts.reduce((sum,value)=>sum+value,0) / (total * count),
  passCounts.filter(value=>value>0).length / total, passCounts.filter(value=>value===count).length / total];
 const metricCues = ['平均通过率','至少一次通过','每次都通过'].map((name,index) => ({
  name,...context.cue({at:scene.duration * (.13 + index * .26),duration:.42,preset:'fade-in'})
 }));
 const active = currentCue(metricCues);
 const cells = scene.items.map((item,index) => {
  const cells = item.results.map(state => '<td' + stateClass(state) + ' aria-label="' + stateLabels[state] +
   '">' + symbols[state] + '</td>');
  const meets = active === 1 ? passCounts[index] > 0 : active === 2 ? passCounts[index] === count : false;
  return '<tr' + (meets ? ' class="va-review-metric-meets"' : '') + '><th scope="row">' + title(item) +
   '</th>' + cells.join('') + '</tr>';
 });
 const columns = Array.from({length:count},(_,index)=>'<th scope="col">第 ' + (index+1) + ' 次</th>');
 const metrics = metricCues.map((cue,index) => '<div class="va-review-metric-row' +
  (active === index ? ' va-review-active' : '') + '"><span>' + cue.name + '</span><b style="' + cue.style +
  '">' + Math.round(scores[index] * 1000) / 10 + '%</b><i style="width:' + round(scores[index] * cue.progress * 100) + '%"></i></div>');
 return '<div class="va-review-run-metrics"><table class="va-review-results"><thead><tr><td></td>' +
  columns.join('') + '</tr></thead><tbody>' + cells.join('') + '</tbody></table><div class="va-review-metrics">' +
  metrics.join('') + '</div></div>';
}

function chartPoint(index,value,last) {
 return [48 + 565 * index / last,194 - 166 * value / 100].map(round);
}
export function renderTrendLines(scene, context) {
 const cues = cueItems(scene,context,.85);
 const last = scene.axisLabels.length - 1;
 const grid = [0,25,50,75,100].map(value => {
  const [,y] = chartPoint(0,value,last);
  return '<path class="va-review-gridline" d="M48 ' + y + ' H613"/><text x="40" y="' + (y+4) +
   '" text-anchor="end">' + value + '%</text>';
 });
 const axis = scene.axisLabels.map((label,index) => {
  const [x] = chartPoint(index,0,last);
  return '<text x="' + x + '" y="215" text-anchor="middle">' + esc(label) + '</text>';
 });
 const lines = scene.items.map((item,index) => {
  const points = item.samples.map((value,i)=>chartPoint(i,value,last));
  const reveal = cues[index].progress * last;
  if(reveal === 0) return '';
  const segment = Math.min(last-1,Math.floor(reveal));
  const ratio = reveal - segment;
  const [x,y] = points[segment].map((value,axis)=>round(value+(points[segment+1][axis]-value)*ratio));
  const visible = [...points.slice(0,segment+1),[x,y]];
  const d = visible.map(point=>point.join(' ')).join(' L');
  return '<g class="va-review-trend-series" data-series="' + index + '"><path class="va-review-area" d="M' + d +
   ' L' + x + ' ' + points[0][1] + ' H48 Z"/><path class="va-review-line" d="M' + d + '"/>' +
   points.slice(0,Math.floor(reveal)+1).map(([x,y])=>'<circle cx="' + x + '" cy="' + y + '" r="3.2"/>').join('') +
   '</g>';
 });
 const legend = scene.items.map((item,index)=>'<div data-series="' + index + '"><i></i>' + title(item) +
  '<b style="' + cues[index].style + '">' + item.samples[last] + '%</b></div>');
 return '<div class="va-review-trend"><svg viewBox="0 0 645 228" role="img" aria-label="' +
  esc(scene.items.map(item=>item.title+' ' + item.samples.join('、')).join('；')) + '">' +
  grid.join('') + axis.join('') + lines.join('') + '</svg><div class="va-review-trend-legend">' + legend.join('') + '</div></div>';
}

export function renderMappingFanIn(scene, context) {
 const cues = cueItems(scene,context);
 const groups = [...new Set(scene.items.map(item=>item.value))];
 const height = scene.items.length * 39;
 const targets = groups.map(group => {
  const count = scene.items.filter((item,index)=>item.value === group && cues[index].progress > 0).length;
  return '<div class="va-review-mapping-target"><b>' + esc(group) + '</b><span>' + count +
   ' 项</span><i style="width:' + round(count / scene.items.length * 100) + '%"></i></div>';
 });
 const paths = scene.items.map((item,index) => {
  const y = index * 39 + 19.5;
  const target = (groups.indexOf(item.value)+.5) * height / groups.length;
  return route('M0 ' + y + ' C46 ' + y + ' 91 ' + round(target) + ' 138 ' + round(target),cues[index]);
 });
 return '<div class="va-review-map"><div class="va-review-map-head">原始输入</div><div></div><div class="va-review-map-head">归并结果</div>' +
  '<div>' + scene.items.map(item=>'<div class="va-review-map-source">' + title(item) + '</div>').join('') +
  '</div><svg viewBox="0 0 138 ' + height + '" aria-hidden="true">' + paths.join('') + '</svg><div class="va-review-map-targets">' +
  targets.join('') + '</div></div>';
}

export function renderJudgeCalibration(scene, context) {
 const cues = cueItems(scene,context);
 const visible = scene.items.filter((_,index)=>cues[index].progress>0);
 const consensus = visible.filter(item=>item.labels[0]===item.labels[1]);
 const matched = consensus.filter(item=>item.labels[0]===item.labels[2]).length;
 const rows = scene.items.map((item,index) => {
  const [one,two,model] = item.labels;
  const status = one !== two ? '人工分歧' : one === model ? '与共识一致' : '与共识不符';
  return '<tr><th scope="row">' + title(item) + '</th>' + item.labels.map(label=>'<td><span style="' +
   cues[index].style + '">' + esc(label) + '</span></td>').join('') + '<td><b style="' +
   cues[index].style + '">' + status + '</b></td></tr>';
 });
 return '<div class="va-review-calibration"><table class="va-review-results"><thead><tr><th scope="col">样本</th><th scope="col">评审 A</th>' +
  '<th scope="col">评审 B</th><th scope="col">模型裁判</th><th scope="col">结果</th></tr></thead><tbody>' +
  rows.join('') + '</tbody></table><div class="va-review-metrics"><div class="va-review-metric-row"><span>人工达成共识</span><b>' +
  consensus.length + ' / ' + visible.length + '</b></div><div class="va-review-metric-row"><span>模型符合人工共识</span><b>' +
  (consensus.length ? Math.round(matched / consensus.length * 1000) / 10 + '%' : '—') +
  '</b><small>' + matched + ' / ' + consensus.length + '</small></div></div></div>';
}

export function renderScoreWiring(scene, context) {
 const cues = cueItems(scene,context);
 const height = scene.items.length * 43;
 const active = scene.items.filter((item,index)=>item.included && cues[index].progress>0);
 const total = active.length ? round(active.reduce((sum,item)=>sum+item.value,0) / active.length * 100) / 100 + '%' : '—';
 const paths = scene.items.map((item,index) => {
  const y = index * 43 + 21.5;
  const target = height / 2;
  if(item.included) return route('M0 ' + y + ' C50 ' + y + ' 88 ' + target + ' 138 ' + target,cues[index]);
  return route('M0 ' + y + ' H60 m3 -4 l8 8 m0 -8 l-8 8',cues[index],'va-review-route-alert');
 });
 return '<div class="va-review-score"><div>' + scene.items.map((item,index)=>'<div class="va-review-score-input"><b>' +
  title(item) + '</b><span style="' + cues[index].style + '">' + esc(item.value) + '% · ' +
  (item.included ? '计入' : '未计入') + '</span></div>').join('') +
  '</div><svg viewBox="0 0 138 ' + height + '" aria-hidden="true">' + paths.join('') + '</svg><div class="va-review-panel">' +
  '<h5>汇总得分</h5><strong>' + total + '</strong><p>' + active.length + ' 项证据 · 等权平均</p></div></div>';
}
