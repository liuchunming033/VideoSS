import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';

const RACE_PORTION = .85;
const EPSILON = 1e-9;
const MAX_VALUE = 1e6;
const ROW_CUE_DURATION = .45;

const css = `
.va-deadline-race{--va-deadline-name-w:300px;--va-deadline-result-w:128px;--va-deadline-gap:14px;flex:1 1 auto;display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;color:var(--va-ink);font:14px/1.25 "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif}
.va-deadline-race .va-deadline-head{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:14px;min-width:0}
.va-deadline-race .va-deadline-clock{display:flex;align-items:baseline;gap:8px;min-width:0;white-space:nowrap}
.va-deadline-race .va-deadline-clock small{flex:none;color:var(--va-muted);font-size:12px;font-weight:600;letter-spacing:.06em}
.va-deadline-race .va-deadline-clock b{color:var(--va-accent);font-size:26px;font-weight:750;line-height:1;font-variant-numeric:tabular-nums}
.va-deadline-race .va-deadline-clock span{flex:none;color:var(--va-muted);font-size:12px}
.va-deadline-race .va-deadline-deadline{flex:none;max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:4px 9px;border:1px solid var(--va-accent);border-radius:2px;color:var(--va-accent);font-size:12px;font-weight:700;line-height:1.25}
.va-deadline-race[data-deadline-reached=true] .va-deadline-deadline{background:var(--va-accent);color:var(--va-paper)}
.va-deadline-race .va-deadline-board{flex:1 1 auto;display:flex;flex-direction:column;min-width:0;min-height:0}
.va-deadline-race .va-deadline-plot{flex:1 1 auto;display:flex;flex-direction:column;min-width:0;min-height:0}
.va-deadline-race .va-deadline-axis-row,.va-deadline-race .va-deadline-row{display:grid;grid-template-columns:var(--va-deadline-name-w) minmax(0,1fr) var(--va-deadline-result-w);column-gap:var(--va-deadline-gap);align-items:center;min-width:0}
.va-deadline-race .va-deadline-axis-row{flex:0 0 auto}
.va-deadline-race .va-deadline-colhead{align-self:end;min-width:0;padding-bottom:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:11px;font-weight:600;line-height:1;letter-spacing:.08em}
.va-deadline-race .va-deadline-colhead--right{text-align:right}
.va-deadline-race .va-deadline-axis{position:relative;align-self:end;min-width:0;height:42px;border-bottom:1px solid var(--va-rule)}
.va-deadline-race .va-deadline-axis::before{content:"";position:absolute;left:var(--va-deadline-ratio);bottom:0;width:1px;height:17px;margin-left:-.5px;background:var(--va-accent)}
.va-deadline-race .va-deadline-tick{position:absolute;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:11px;font-weight:650;line-height:1;font-variant-numeric:tabular-nums}
.va-deadline-race .va-deadline-tick--zero{left:0;bottom:5px}
.va-deadline-race .va-deadline-tick--max{left:100%;bottom:5px;transform:translateX(-100%)}
.va-deadline-race .va-deadline-tick--deadline{bottom:23px;color:var(--va-accent);font-weight:700;transform:translateX(-50%)}
.va-deadline-race .va-deadline-tick--deadline[data-align=start]{transform:none}
.va-deadline-race .va-deadline-tick--deadline[data-align=end]{transform:translateX(-100%)}
.va-deadline-race .va-deadline-rows{position:relative;flex:1 1 auto;display:flex;flex-direction:column;min-width:0;min-height:0}
.va-deadline-race .va-deadline-overlay{position:absolute;top:0;bottom:0;left:calc(var(--va-deadline-name-w) + var(--va-deadline-gap));right:calc(var(--va-deadline-result-w) + var(--va-deadline-gap));z-index:2;pointer-events:none}
.va-deadline-race .va-deadline-limit{position:absolute;top:0;bottom:0;display:block;width:2px;background:var(--va-accent)}
.va-deadline-race .va-deadline-row{flex:1 1 0;min-height:44px;border-bottom:1px solid var(--va-rule)}
.va-deadline-race .va-deadline-name{display:grid;align-content:center;gap:2px;min-width:0;padding-left:9px;border-left:3px solid transparent}
.va-deadline-race .va-deadline-row[data-status=late] .va-deadline-name{border-left-color:var(--va-accent)}
.va-deadline-race .va-deadline-name b{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-ink);font-size:15px;font-weight:700;line-height:1.25}
.va-deadline-race .va-deadline-name small{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:12px;font-weight:400;line-height:1.3}
.va-deadline-race .va-deadline-name .va-icon{vertical-align:-2px;margin-right:4px}
.va-deadline-race .va-deadline-track{position:relative;align-self:stretch;min-width:0}
.va-deadline-race .va-deadline-rail,.va-deadline-race .va-deadline-bar{position:absolute;left:0;top:50%;display:block;height:20px;margin-top:-10px;border-radius:2px}
.va-deadline-race .va-deadline-rail{right:0;background:var(--va-soft)}
.va-deadline-race .va-deadline-bar{z-index:1;background:var(--va-secondary)}
.va-deadline-race[data-item-count="2"] .va-deadline-rail,.va-deadline-race[data-item-count="2"] .va-deadline-bar{height:28px;margin-top:-14px}
.va-deadline-race[data-item-count="3"] .va-deadline-rail,.va-deadline-race[data-item-count="3"] .va-deadline-bar{height:24px;margin-top:-12px}
.va-deadline-race .va-deadline-row[data-status=late] .va-deadline-bar{background:repeating-linear-gradient(135deg,var(--va-accent) 0 6px,color-mix(in srgb,var(--va-accent) 64%,var(--va-paper)) 6px 12px)}
.va-deadline-race .va-deadline-result{display:grid;justify-items:end;align-content:center;gap:4px;min-width:0}
.va-deadline-race .va-deadline-time{display:flex;align-items:baseline;gap:5px;min-width:0;max-width:100%;white-space:nowrap}
.va-deadline-race .va-deadline-time small{flex:none;color:var(--va-muted);font-size:11px;font-weight:600;line-height:1}
.va-deadline-race .va-deadline-time b{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:18px;font-weight:750;line-height:1.05;font-variant-numeric:tabular-nums}
.va-deadline-race .va-deadline-status{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:4px 7px;border:1px solid var(--va-rule);border-radius:2px;background:var(--va-paper);color:var(--va-muted);font-size:11px;font-weight:700;line-height:1;letter-spacing:.04em}
.va-deadline-race .va-deadline-row[data-status=running] .va-deadline-status{border-style:dashed}
.va-deadline-race .va-deadline-row[data-status=ontime] .va-deadline-status{color:var(--va-secondary);border-color:var(--va-secondary)}
.va-deadline-race .va-deadline-row[data-status=late] .va-deadline-status{color:var(--va-paper);border-color:var(--va-accent);background:var(--va-accent)}
`;

const fail = message => { throw new Error('deadline-race: ' + message); };
const isFiniteNumber = value => typeof value === 'number' && Number.isFinite(value);
const clamp01 = value => Math.max(0, Math.min(1, value));
const percent = ratio => (clamp01(ratio) * 100).toFixed(4);

// Default entrances share the opening cue span, evenly staggered, so every
// participant is on stage while the bars are still close to zero.
function defaultEnterAt(duration, index, count) {
 const spread = Math.min(ROW_CUE_DURATION, duration - .9);
 return Number((spread * index / count).toFixed(6));
}

function clockDecimals(axisMax) {
 if (axisMax >= 100) return 0;
 if (axisMax >= 10) return 1;
 if (axisMax >= 1) return 2;
 if (axisMax >= .1) return 3;
 if (axisMax >= .01) return 4;
 return 6;
}

export function render(scene, context) {
 if (!scene || typeof scene !== 'object' || Array.isArray(scene)) fail('scene must be an object');
 const {items, duration, deadline} = scene;
 if (!Array.isArray(items) || items.length < 2 || items.length > 4) fail('items must contain 2–4 participants');
 if (!isFiniteNumber(duration) || duration <= 0) fail('duration must be a positive finite number');
 if (!isFiniteNumber(deadline) || deadline < 0 || deadline > MAX_VALUE) fail('deadline must be a finite number from 0 to 1000000');
 if (scene.unit !== undefined && typeof scene.unit !== 'string') fail('unit must be text');
 if (scene.deadlineLabel !== undefined && typeof scene.deadlineLabel !== 'string') fail('deadlineLabel must be text');
 const unit = (scene.unit ?? '').trim();
 const deadlineLabel = (scene.deadlineLabel ?? '截止时间').trim() || '截止时间';
 const asciiUnit = unit !== '' && /^[\x21-\x7E]+$/.test(unit);
 const withUnit = text => unit ? text + (asciiUnit ? '' : ' ') + unit : text;

 // Validate every number before registering any cue.
 const normalized = items.map((item, index) => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) fail(`items[${index}] must be an object`);
  if (typeof item.title !== 'string' || item.title.trim() === '') fail(`items[${index}].title must be nonempty text`);
  if (!isFiniteNumber(item.value) || item.value < 0 || item.value > MAX_VALUE) fail(`items[${index}].value must be a finite number from 0 to 1000000`);
  if (item.text !== undefined && typeof item.text !== 'string') fail(`items[${index}].text must be text`);
  return item;
 });
 const axisMax = Math.max(deadline, ...normalized.map(item => item.value));
 const raceEnd = duration * RACE_PORTION;
 let previousAt = -Infinity;
 const entrances = normalized.map((item, index) => {
  const at = item.enterAt ?? defaultEnterAt(duration, index, normalized.length);
  if (!isFiniteNumber(at) || at < 0 || at > duration - .9 + EPSILON) fail(`items[${index}].enterAt must be within 0 to duration - 0.9`);
  if (!(at > previousAt)) fail(`items[${index}].enterAt must be strictly increasing`);
  previousAt = at;
  return at;
 });

 const rawTime = context && isFiniteNumber(context.time) ? context.time : 0;
 const time = Math.max(0, Math.min(duration, rawTime));
 const raw = raceEnd > 0 ? Math.min(1, time / raceEnd) : 1;
 const clock = raw * axisMax;
 const deadlineRatio = axisMax > 0 ? deadline / axisMax : 0;
 const deadlineReached = clock + EPSILON >= deadline;
 const phase = time >= raceEnd - EPSILON ? 'settled' : deadlineReached ? 'past-deadline' : 'racing';
 const clockText = String(Number(clock.toFixed(clockDecimals(axisMax))));
 const lineTransform = deadlineRatio <= 0 ? 'none' : deadlineRatio >= 1 ? 'translateX(-100%)' : 'translateX(-50%)';
 const deadlineAlign = deadlineRatio <= .18 ? 'start' : deadlineRatio >= .82 ? 'end' : 'center';

 const rows = normalized.map((item, index) => {
  const at = entrances[index];
  const cue = context.cue({at, duration: ROW_CUE_DURATION, preset: 'fade-up'});
  const done = clock + EPSILON >= item.value;
  const status = done ? (item.value <= deadline ? 'ontime' : 'late') : 'running';
  const statusText = status === 'running' ? '计时中' : status === 'ontime' ? '按时' : '超时';
  const filled = axisMax > 0 ? (done ? item.value : Math.min(clock, item.value)) / axisMax : 0;
  const valueText = withUnit(String(item.value));
  return `<div class="va-enter va-deadline-row" data-item-index="${index}" data-status="${status}" data-value="${item.value}" data-enter-at="${at}" data-va-index="${cue.index}" data-va-at="${cue.at}" style="${cue.style}">
 <div class="va-deadline-name"><b title="${esc(item.title)}">${itemIcon(item,{size:15})}${esc(item.title)}</b>${item.text ? `<small title="${esc(item.text)}">${esc(item.text)}</small>` : ''}</div>
 <div class="va-deadline-track" role="img" aria-label="${esc(item.title)}：完成耗时 ${esc(valueText)}，${statusText}"><i class="va-deadline-rail" aria-hidden="true"></i><i class="va-deadline-bar" data-item-index="${index}" style="width:${percent(filled)}%" aria-hidden="true"></i></div>
 <div class="va-deadline-result"><span class="va-deadline-time"><small>耗时</small><b>${esc(valueText)}</b></span><span class="va-deadline-status" data-status="${status}">${statusText}</span></div>
</div>`;
 }).join('');

 // The deadline event fires exactly when the simulated clock reaches it.
 context.cue({at: raceEnd * deadlineRatio, duration: .05, preset: 'none'});

 const zeroTick = '<span class="va-deadline-tick va-deadline-tick--zero" data-tick="zero" style="left:0%">0</span>';
 const deadlineTick = `<span class="va-deadline-tick va-deadline-tick--deadline" data-tick="deadline" data-align="${deadlineAlign}" style="left:${percent(deadlineRatio)}%">${esc(deadlineLabel)} ${esc(withUnit(String(deadline)))}</span>`;
 const maxTick = `<span class="va-deadline-tick va-deadline-tick--max" data-tick="max">最大值 ${esc(withUnit(String(axisMax)))}</span>`;

 return `<style>${css}</style><div class="va-deadline-race" role="group" aria-label="截止时间竞速：${normalized.length} 个参与方在同一时间轴上对照${esc(deadlineLabel)}" data-component="deadline-race" data-phase="${phase}" data-clock="${esc(clockText)}" data-axis-max="${axisMax}" data-deadline="${deadline}" data-deadline-ratio="${percent(deadlineRatio)}" data-deadline-reached="${deadlineReached}" data-item-count="${normalized.length}"${unit ? ` data-unit="${esc(unit)}"` : ''}>
 <div class="va-deadline-head"><span class="va-deadline-clock"><small>模拟时钟</small> <b data-deadline-clock>${esc(clockText)}</b>${unit ? ` <span>${esc(unit)}</span>` : ''}</span><span class="va-deadline-deadline">${esc(deadlineLabel)} ${esc(withUnit(String(deadline)))}</span></div>
 <div class="va-deadline-board"><div class="va-deadline-plot">
  <div class="va-deadline-axis-row"><span class="va-deadline-colhead">参与方</span><div class="va-deadline-axis" style="--va-deadline-ratio:${percent(deadlineRatio)}%">${zeroTick}${deadlineTick}${maxTick}</div><span class="va-deadline-colhead va-deadline-colhead--right">耗时 · 状态</span></div>
  <div class="va-deadline-rows"><span class="va-deadline-overlay" aria-hidden="true"><i class="va-deadline-limit" data-reached="${deadlineReached}" data-ratio="${percent(deadlineRatio)}" style="left:${percent(deadlineRatio)}%;transform:${lineTransform}"></i></span>${rows}</div>
 </div></div>
</div>`;
}
