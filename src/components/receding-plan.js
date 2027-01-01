import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon, hasIcon} from '../visuals/index.js';

// receding-plan: a rolling plan window. Executed steps stay highlighted, future
// steps are dimmed and, whenever a new observation arrives, every window slot is
// replaced in place by the next batch of actions. Pure function of context.time.

const PLANNING = 'planning', OBSERVING = 'observing', REPLANNING = 'replanning';
const STAGE_NAME = {planning: '执行', observing: '观测', replanning: '重排'};
const PHASE_TITLE = {planning: '执行前段', observing: '新观测到达', replanning: '重排后再推进'};

const css = `<style>
.va-receding-plan{--va-rp-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-rp-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:grid;grid-template-columns:minmax(0,1fr) 214px;gap:14px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-rp-sans);text-align:left}
.va-receding-plan *{box-sizing:border-box}
.va-receding-plan .va-rp-main{display:flex;flex-direction:column;min-width:0;min-height:0;padding:11px 13px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper))}
.va-receding-plan .va-rp-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;min-width:0}
.va-receding-plan .va-rp-head-title{color:var(--va-ink);font-size:11px;font-weight:750;letter-spacing:.06em;white-space:nowrap}
.va-receding-plan .va-rp-legend{display:flex;align-items:center;gap:10px;color:var(--va-muted);font-size:10px;font-weight:600;white-space:nowrap}
.va-receding-plan .va-rp-legend span{display:inline-flex;align-items:center;gap:4px}
.va-receding-plan .va-rp-legend i{display:block;width:8px;height:8px;border-radius:50%;border:1.5px solid var(--va-rule);background:var(--va-paper)}
.va-receding-plan .va-rp-legend i.done{background:var(--va-accent);border-color:var(--va-accent)}
.va-receding-plan .va-rp-legend i.active{border-color:var(--va-accent);box-shadow:inset 0 0 0 1.5px var(--va-paper);background:var(--va-accent)}
.va-receding-plan .va-rp-legend i.planned{opacity:.45}
.va-receding-plan .va-rp-obs{display:flex;flex:none;align-items:center;gap:8px;min-width:0;margin-top:7px;padding:5px 9px;border:1px solid color-mix(in srgb,var(--va-rule) 36%,var(--va-paper));border-radius:4px;background:var(--va-paper);white-space:nowrap;overflow:hidden}
.va-receding-plan .va-rp-obs[data-arrived="true"]{border-color:color-mix(in srgb,var(--va-accent) 45%,var(--va-paper));background:color-mix(in srgb,var(--va-accent) 7%,var(--va-paper))}
.va-receding-plan .va-rp-coming{flex:none;padding:2px 5px;border:1px solid currentColor;border-radius:2px;color:var(--va-muted);font:750 9px/1.2 var(--va-rp-mono);letter-spacing:.08em}
.va-receding-plan .va-rp-obs[data-arrived="true"] .va-rp-coming{color:var(--va-accent)}
.va-receding-plan .va-rp-obs-text{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:11px;font-weight:600;line-height:1.3}
.va-receding-plan .va-rp-obs[data-arrived="true"] .va-rp-obs-text{color:var(--va-ink)}
.va-receding-plan .va-rp-obs .va-icon{flex:none;display:block}
.va-receding-plan .va-rp-list{position:relative;display:flex;flex:1 1 auto;flex-direction:column;justify-content:center;gap:5px;min-height:0;min-width:0;margin-top:8px;padding-left:18px;overflow:hidden}
.va-receding-plan .va-rp-list::before{content:"";position:absolute;left:5px;top:12px;bottom:12px;width:1px;background:var(--va-rule);opacity:.32}
.va-receding-plan .va-rp-row{position:relative;display:grid;grid-template-columns:minmax(0,1fr);align-items:center;min-width:0;padding:4px 8px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 32%,var(--va-paper));border-left:3px solid transparent;border-radius:0 4px 4px 0;background:var(--va-paper);overflow:hidden}
.va-receding-plan .va-rp-row[data-step-state="done"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-receding-plan .va-rp-row[data-step-state="active"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 4%,var(--va-paper));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-accent) 32%,var(--va-paper))}
.va-receding-plan .va-rp-row[data-step-state="planned"]{border-left-color:color-mix(in srgb,var(--va-rule) 30%,var(--va-paper));background:color-mix(in srgb,var(--va-paper) 70%,transparent)}
.va-receding-plan .va-rp-row[data-step-state="planned"] .va-rp-title{color:var(--va-muted)}
.va-receding-plan .va-rp-node{position:absolute;left:-18px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:11px;height:11px;border:1.5px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));border-radius:50%;background:var(--va-paper)}
.va-receding-plan .va-rp-node i{display:block;width:4px;height:4px;border-radius:50%;background:transparent}
.va-receding-plan .va-rp-row[data-step-state="done"] .va-rp-node{border-color:var(--va-accent);background:var(--va-accent)}
.va-receding-plan .va-rp-row[data-step-state="done"] .va-rp-node i{background:var(--va-paper)}
.va-receding-plan .va-rp-row[data-step-state="active"] .va-rp-node{border-color:var(--va-accent);background:var(--va-paper);box-shadow:0 0 0 2px color-mix(in srgb,var(--va-accent) 20%,transparent)}
.va-receding-plan .va-rp-row[data-step-state="active"] .va-rp-node i{background:var(--va-accent)}
.va-receding-plan .va-rp-title{display:flex;align-items:center;gap:5px;min-width:0;color:var(--va-ink);font-size:12.5px;font-weight:700;line-height:1.3;white-space:nowrap}
.va-receding-plan .va-rp-title .va-icon{flex:none;display:block}
.va-receding-plan .va-rp-step-title{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-receding-plan .va-rp-badge{flex:none;margin-left:auto;padding:1px 5px;border:1px solid color-mix(in srgb,var(--va-rule) 45%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:9.5px;font-weight:700;line-height:1.2;white-space:nowrap}
.va-receding-plan .va-rp-row[data-step-state="done"] .va-rp-badge{border-color:color-mix(in srgb,var(--va-accent) 45%,var(--va-paper));color:var(--va-accent)}
.va-receding-plan .va-rp-row[data-step-state="active"] .va-rp-badge{border-color:var(--va-accent);color:var(--va-accent)}
.va-receding-plan .va-rp-text{min-width:0;margin-top:2px;color:var(--va-muted);font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-receding-plan .va-rp-progress{position:absolute;left:0;right:0;bottom:0;height:2px;display:block;background:color-mix(in srgb,var(--va-rule) 20%,transparent)}
.va-receding-plan .va-rp-progress i{display:block;height:100%;background:var(--va-accent);opacity:.8}
.va-receding-plan .va-rp-side{display:flex;flex-direction:column;min-width:0;min-height:0;padding:4px 0 2px}
.va-receding-plan .va-rp-eyebrow{flex:none;color:var(--va-accent);font-size:10.5px;font-weight:750;line-height:1.3;letter-spacing:.09em}
.va-receding-plan .va-rp-phase{flex:none;margin-top:5px;color:var(--va-ink);font-size:20px;font-weight:780;line-height:1.2}
.va-receding-plan .va-rp-phase-note{flex:none;margin-top:3px;color:var(--va-muted);font-size:11px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-receding-plan .va-rp-rail{display:flex;flex:none;align-items:center;gap:4px;min-width:0;margin-top:11px;font-size:10px;color:var(--va-muted);white-space:nowrap}
.va-receding-plan .va-rp-stage{display:inline-flex;align-items:center;gap:4px;padding:3px 5px;border:1px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:2px;background:var(--va-paper);line-height:1.2}
.va-receding-plan .va-rp-stage i{display:block;width:5px;height:5px;border-radius:50%;background:color-mix(in srgb,var(--va-rule) 55%,var(--va-paper))}
.va-receding-plan .va-rp-stage[data-stage-state="done"]{color:var(--va-ink)}
.va-receding-plan .va-rp-stage[data-stage-state="done"] i{background:var(--va-accent)}
.va-receding-plan .va-rp-stage[data-stage-state="current"]{border-color:var(--va-accent);color:var(--va-accent);font-weight:750;background:color-mix(in srgb,var(--va-accent) 7%,var(--va-paper))}
.va-receding-plan .va-rp-stage[data-stage-state="current"] i{background:var(--va-accent)}
.va-receding-plan .va-rp-stage[data-stage-state="planned"]{opacity:.55}
.va-receding-plan .va-rp-rail b{flex:none;font-weight:600;color:var(--va-rule);opacity:.5;font-size:9px}
.va-receding-plan .va-rp-counts{display:grid;flex:none;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:11px}
.va-receding-plan .va-rp-counts>div{min-width:0;padding:6px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:4px;background:var(--va-paper)}
.va-receding-plan .va-rp-counts span{display:block;color:var(--va-muted);font-size:9.5px;font-weight:600;line-height:1.2;white-space:nowrap}
.va-receding-plan .va-rp-counts b{display:block;margin-top:2px;font:750 17px/1 var(--va-rp-mono);font-variant-numeric:tabular-nums}
.va-receding-plan .va-rp-counts>div[data-kind="done"] b{color:var(--va-accent)}
.va-receding-plan .va-rp-counts>div[data-kind="planned"] b{color:var(--va-muted)}
.va-receding-plan .va-rp-rule{flex:none;margin-top:11px;padding-top:8px;border-top:1px solid var(--va-rule);color:var(--va-muted);font-size:10.5px;line-height:1.45}
.va-receding-plan .va-rp-rule b{color:var(--va-ink);font-weight:700}
.va-receding-plan .va-rp-foot{flex:none;margin-top:auto;color:var(--va-muted);font-size:10px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
</style>`;

function finite(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function cue(context, at, length, limit) {
  if (!context || typeof context.cue !== 'function') return;
  const max = finite(limit, 0);
  if (!(max > 0.05)) return;
  let start = clamp(finite(at, 0), 0, Math.max(0, max - 0.05));
  let duration = finite(length, 0);
  if (!(duration > 0)) return;
  start = Math.floor(start * 1000) / 1000;
  duration = Math.floor(Math.min(duration, max - start) * 1000) / 1000;
  if (duration < 0.001) return;
  try {
    context.cue({at: start, duration, preset: 'none'});
  } catch (error) {
    // A strict host may reject an event; rendering must remain a pure time function.
  }
}

function boundariesFor(scene, duration) {
  const raw = scene.phaseAt;
  let list = [];
  if (typeof raw === 'number' && Number.isFinite(raw)) list = [raw];
  else if (Array.isArray(raw)) list = raw.map(Number).filter(Number.isFinite).slice(0, 2);
  if (!list.length) list = duration >= 6 ? [duration * 0.36, duration * 0.70] : [duration * 0.46];
  const low = Math.min(0.2, duration * 0.05);
  const high = Math.max(low, duration - 0.35);
  list = list.map(value => round(clamp(value, low, high)));
  return [...new Set(list)].sort((a, b) => a - b);
}

function observationEntry(scene, index) {
  const list = Array.isArray(scene.observations) ? scene.observations : [];
  const entry = list[index];
  if (typeof entry === 'string' && entry.trim()) return {text: entry.trim()};
  if (entry && typeof entry === 'object' && typeof entry.text === 'string' && entry.text.trim()) return entry;
  return null;
}

function extraIcon(value) {
  return value && typeof value === 'object' && value.icon && hasIcon(value.icon) ? itemIcon(value, {size: 12}) : '';
}

export function render(scene, context) {
  const s = scene && typeof scene === 'object' ? scene : {};
  const items = (Array.isArray(s.items) ? s.items : []).filter(x => x && typeof x === 'object').slice(0, 24);
  if (items.length < 2) return '';
  const ctx = context && typeof context === 'object' ? context : {};
  const duration = Math.max(0.2, finite(s.duration, 10));
  const time = clamp(finite(ctx.time, 0), 0, duration);

  const boundaries = boundariesFor(s, duration);
  const phaseCount = boundaries.length + 1;
  const labels = phaseCount >= 3 ? [PLANNING, OBSERVING, REPLANNING] : [PLANNING, REPLANNING];
  const phases = labels.map(name => {
    const start = name === PLANNING ? 0 : boundaries[labels.indexOf(name) - 1];
    const end = labels.indexOf(name) < boundaries.length ? boundaries[labels.indexOf(name)] : duration;
    return {name, start, end};
  });

  // Register the intro pulse and one cue per observation window.
  cue(ctx, 0, Math.min(0.5, duration * 0.2), duration);
  boundaries.forEach((at, index) => {
    const next = index + 1 < boundaries.length ? boundaries[index + 1] : duration;
    cue(ctx, at, Math.min(0.6, Math.max(0.05, next - at) * 0.7), duration);
  });

  let phaseIndex = 0;
  boundaries.forEach(at => { if (time >= at) phaseIndex += 1; });
  const phase = phases[Math.min(phaseIndex, phases.length - 1)];
  const phaseName = phase.name;
  const phaseLength = Math.max(0.05, phase.end - phase.start);
  const withinPhase = clamp((time - phase.start) / phaseLength, 0, 1);
  const enter = phaseIndex === 0 ? 1 : clamp((time - phase.start) / Math.min(0.55, phaseLength * 0.8), 0, 1);
  const enterEase = 1 - (1 - enter) ** 2;

  // Normalize the initial step states, then advance the plan deterministically.
  const initial = items.map(x => (x.state === 'done' || x.state === 'active' || x.state === 'planned' ? x.state : 'planned'));
  let firstActive = initial.indexOf('active');
  if (firstActive < 0) {
    const firstOpen = initial.findIndex(state => state !== 'done');
    firstActive = firstOpen < 0 ? items.length - 1 : firstOpen;
  }
  const total = items.length;
  const visibleCount = Math.min(total, 4);
  const start = Math.min(phaseIndex, Math.max(0, total - visibleCount));
  const activeIndex = Math.min(firstActive + phaseIndex, total - 1);
  const windowItems = items.slice(start, start + visibleCount);

  const counts = {done: 0, active: 0, planned: 0};
  const rows = windowItems.map((item, slot) => {
    const index = start + slot;
    const state = index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'planned';
    counts[state] += 1;
    const title = String(item.title ?? item.text ?? ('步骤 ' + (index + 1))).slice(0, 120);
    const text = item.text === undefined || item.text === null ? '' : String(item.text).slice(0, 200);
    const dim = state === 'planned' ? 0.55 : 1;
    const opacity = round(dim * (0.55 + 0.45 * enterEase));
    const shift = round((1 - enterEase) * 5);
    const width = state === 'done' ? 100 : state === 'active' ? round(withinPhase * 100) : 0;
    const badge = state === 'done' ? '已执行' : state === 'active' ? '执行中' : '计划中';
    return '<div class="va-rp-row" role="listitem" data-step-state="' + state + '" data-step-index="' + index +
      '" data-row-index="' + slot + '" data-step-title="' + esc(title) + '" style="opacity:' + opacity + ';transform:translateY(' + shift + 'px)">' +
      '<span class="va-rp-node" aria-hidden="true"><i></i></span>' +
      '<div class="va-rp-copy"><div class="va-rp-title">' + itemIcon(item, {size: 12}) +
      '<span class="va-rp-step-title">' + esc(title) + '</span><span class="va-rp-badge">' + badge + '</span></div>' +
      (text ? '<div class="va-rp-text">' + esc(text) + '</div>' : '') + '</div>' +
      '<span class="va-rp-progress" aria-hidden="true"><i style="width:' + width + '%"></i></span></div>';
  }).join('');

  const arrived = phaseIndex > 0;
  const observationObject = arrived ? observationEntry(s, phaseIndex - 1) : null;
  const observation = arrived
    ? '观测 ' + phaseIndex + '：' + (observationObject ? String(observationObject.text).trim() : '新观测到达：同位置替换为下一批动作。')
    : '当前按初始计划执行，窗口等待新观测';
  const observationOpacity = arrived ? round(0.5 + 0.5 * enterEase) : 1;
  const observationShift = arrived ? round((1 - enterEase) * 6) : 0;

  const stageRail = phases.map((entry, index) => {
    const state = index < phaseIndex ? 'done' : index === phaseIndex ? 'current' : 'planned';
    return '<span class="va-rp-stage" data-stage-state="' + state + '"><i aria-hidden="true"></i>' + STAGE_NAME[entry.name] + '</span>';
  }).join('<b>›</b>');

  const phaseTitle = PHASE_TITLE[phaseName];
  const phaseNote = '阶段 ' + (phaseIndex + 1) + ' / ' + phases.length + ' · 窗口 ' + (start + 1) + '–' + (start + visibleCount) + ' 步';

  return css +
    '<div class="va-receding-plan" role="group" aria-label="滚动规划窗口" data-plan-phase="' + phaseName +
    '" data-receding-plan-phase="' + phaseName + '" data-plan-phase-index="' + phaseIndex +
    '" data-plan-phase-count="' + phases.length + '" data-active-step="' + activeIndex +
    '" data-window-start="' + start + '" data-step-count="' + total + '" data-observation-index="' + phaseIndex + '">' +
    '<div class="va-rp-main">' +
      '<div class="va-rp-head"><span class="va-rp-head-title">滚动规划窗口 · ROLLING PLAN</span>' +
      '<span class="va-rp-legend"><span><i class="done" aria-hidden="true"></i>已执行</span><span><i class="active" aria-hidden="true"></i>执行中</span><span><i class="planned" aria-hidden="true"></i>未来计划</span></span></div>' +
      '<div class="va-rp-obs" data-arrived="' + (arrived ? 'true' : 'false') + '" style="opacity:' + observationOpacity + ';transform:translateY(' + observationShift + 'px)">' +
        '<span class="va-rp-coming">' + (arrived ? 'COMING' : 'WAITING') + '</span>' +
        extraIcon(observationObject) +
        '<span class="va-rp-obs-text" title="' + esc(observation) + '">' + esc(observation) + '</span></div>' +
      '<div class="va-rp-list" role="list" data-plan-window="' + start + '">' + rows + '</div>' +
    '</div>' +
    '<aside class="va-rp-side">' +
      '<div class="va-rp-eyebrow">RECEDING PLAN</div>' +
      '<div class="va-rp-phase">' + phaseTitle + '</div>' +
      '<div class="va-rp-phase-note">' + phaseNote + '</div>' +
      '<div class="va-rp-rail" aria-label="阶段">' + stageRail + '</div>' +
      '<div class="va-rp-counts">' +
        '<div data-kind="done"><span>已执行</span><b data-count="done">' + counts.done + '</b></div>' +
        '<div data-kind="active"><span>执行中</span><b data-count="active">' + counts.active + '</b></div>' +
        '<div data-kind="planned"><span>计划中</span><b data-count="planned">' + counts.planned + '</b></div>' +
      '</div>' +
      '<div class="va-rp-rule"><b>滚动规则：</b>已执行动作高亮留存，未来计划变暗；新观测到达后，同一行换成下一批动作。</div>' +
      '<div class="va-rp-foot">第 ' + (activeIndex + 1) + ' / ' + total + ' 步执行中 · 观测到达 ' + phaseIndex + ' 次</div>' +
    '</aside></div>';
}
