// Optional extension layer for the `agenda` component.
// Supported scene.extension.type: "agenda"
//
// Fields (all optional):
//   steps: Array<string | {title|label, text|detail}>. At most 13 steps are shown.
//   items: alias of steps. When neither is present, scene.items is used, then a
//          13-step illustrative default.
//   times: Array<number> of absolute scene seconds, one per step. When omitted, steps are
//          spread evenly between `at` (default 0.06 * duration) and `end` (default 0.94 * duration).
//   at, end: seconds for the uniform timing.
//   title: string for the persistent top step bar (default "<n> 步路线").
//
// The compact layer keeps a linear step bar on top and a small SVG ring below it; both are
// driven by context.time, and the layer returns "" for any other extension type.
import {esc} from '../core/html.js';

const TYPE = 'agenda';
const DEFAULT_STEPS = Object.freeze([
  '输入', '目标', '范围', '资料', '假设', '方案', '执行',
  '检查', '修正', '复核', '交付', '归档', '复盘'
]);

const CSS = `<style>
.va-ext-agenda{height:120px;max-height:100%;width:100%;min-width:0;box-sizing:border-box;flex:0 1 auto;min-height:0;padding:6px 10px 7px;display:flex;flex-direction:column;gap:4px;overflow:hidden;background:var(--va-paper);color:var(--va-ink);border:1px solid var(--va-rule);border-top:2px solid var(--va-accent);border-radius:3px;font:400 10.5px/1.25 system-ui,-apple-system,"Noto Sans CJK SC",sans-serif;text-align:left}
.va-ext-agenda *{box-sizing:border-box}
.va-ext-agenda-top{display:flex;align-items:flex-end;gap:8px;flex:none;height:27px;min-width:0;overflow:hidden}
.va-ext-agenda-title{flex:none;max-width:18%;font-size:10px;font-weight:700;color:var(--va-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-bottom:1px}
.va-ext-agenda-steps{display:flex;gap:2px;flex:1;min-width:0;height:100%;align-items:flex-end}
.va-ext-agenda-seg{flex:1 1 0;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:2px}
.va-ext-agenda-seg i{display:block;height:4px;border-radius:1px;background:var(--va-soft)}
.va-ext-agenda-seg b{display:block;font-size:8.5px;font-weight:500;line-height:1.15;color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-agenda-seg[data-ext-state="done"] i{background:var(--va-secondary)}
.va-ext-agenda-seg[data-ext-state="done"] b{color:var(--va-ink)}
.va-ext-agenda-seg[data-ext-state="active"] i{background:var(--va-accent)}
.va-ext-agenda-seg[data-ext-state="active"] b{color:var(--va-accent);font-weight:700}
.va-ext-agenda-body{display:grid;grid-template-columns:78px minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:10px;flex:1;min-height:0;align-items:center;overflow:hidden}
.va-ext-agenda-ring{width:100%;height:100%;max-height:82px;display:block;overflow:visible}
.va-ext-agenda-track{fill:none;stroke:var(--va-rule);stroke-width:2.4}
.va-ext-agenda-arc{fill:none;stroke:var(--va-accent);stroke-width:2.8;stroke-linecap:round}
.va-ext-agenda-node{fill:var(--va-paper);stroke:var(--va-rule);stroke-width:1.4}
.va-ext-agenda-node[data-ext-state="done"]{fill:var(--va-secondary);stroke:var(--va-secondary)}
.va-ext-agenda-node[data-ext-state="active"]{fill:var(--va-accent);stroke:var(--va-accent);stroke-width:2}
.va-ext-agenda-count{fill:var(--va-ink);font:700 15px/1 system-ui,-apple-system,sans-serif;text-anchor:middle}
.va-ext-agenda-info{min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:2px;overflow:hidden}
.va-ext-agenda-info>b{font-size:13px;font-weight:700;line-height:1.2;color:var(--va-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-agenda-info>span{font-size:10px;line-height:1.3;color:var(--va-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-agenda-info>small{font-size:9px;line-height:1.25;color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
</style>`;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const clamp01 = value => clamp(value, 0, 1);
const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const str = (value, fallback) => value === undefined || value === null || value === '' ? fallback : String(value);
const first = (...values) => values.find(value => value !== undefined && value !== null);
const dec = (value, digits = 3) => Number.isFinite(value) ? value.toFixed(digits) : '0';
const durationOf = scene => {
  const value = Number(scene?.duration);
  return Number.isFinite(value) && value > 0 ? value : 10;
};
const timeOf = context => {
  const value = Number(context?.time);
  return Number.isFinite(value) ? Math.max(0, value) : 0;
};

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || Array.isArray(ext) || ext.type !== TYPE) return '';
  const safeScene = scene || {};
  const duration = durationOf(safeScene);
  const time = timeOf(context);
  const extSteps = Array.isArray(ext.steps) ? ext.steps : Array.isArray(ext.items) ? ext.items : null;
  let raw = DEFAULT_STEPS;
  let source = 'default';
  if (extSteps && extSteps.length > 0) {
    raw = extSteps;
    source = 'extension';
  } else if (Array.isArray(safeScene.items) && safeScene.items.length > 0) {
    raw = safeScene.items;
    source = 'items';
  }
  const steps = raw.slice(0, 13).map((entry, index) => {
    if (entry && typeof entry === 'object') {
      return {
        label: str(first(entry.label, entry.title, entry.name), `步骤 ${index + 1}`),
        text: str(first(entry.text, entry.detail, entry.description), '')
      };
    }
    return {label: str(entry, `步骤 ${index + 1}`), text: ''};
  });
  const n = Math.max(1, steps.length);
  const at = num(ext.at, duration * 0.06);
  const end = Math.max(at + 0.05, num(ext.end, duration * 0.94));
  const suppliedTimes = Array.isArray(ext.times)
    ? ext.times.map(value => Number(value)).filter(value => Number.isFinite(value)).map(value => Math.max(0, value))
    : [];
  let active = -1;
  let completed = 0;
  let phase;
  let progress;
  if (suppliedTimes.length >= n) {
    const times = suppliedTimes.slice(0, n);
    const started = times.filter(value => time >= value).length;
    if (started === 0) {
      active = -1;
      completed = 0;
      phase = 'waiting';
      progress = 0;
    } else {
      active = Math.min(n - 1, started - 1);
      completed = started >= n ? n : active;
      phase = started >= n ? 'done' : 'moving';
      progress = Math.min(1, started / n) * 100;
    }
  } else if (time < at) {
    active = -1;
    completed = 0;
    phase = 'waiting';
    progress = 0;
  } else if (time >= end) {
    active = n - 1;
    completed = n;
    phase = 'done';
    progress = 100;
  } else {
    const stepSpan = (end - at) / n;
    active = clamp(Math.floor((time - at) / stepSpan), 0, n - 1);
    completed = active;
    phase = 'moving';
    progress = clamp((time - at) / (end - at), 0, 1) * 100;
  }
  const stateOf = index => {
    if (phase === 'waiting') return 'pending';
    if (phase === 'done') return 'done';
    if (index < active) return 'done';
    if (index === active) return 'active';
    return 'pending';
  };
  const segments = steps.map((step, index) => {
    const state = stateOf(index);
    return `<span class="va-ext-agenda-seg" data-ext-step="${index}" data-ext-state="${state}">` +
      `<i></i><b title="${esc(step.label)}">${esc(step.label)}</b></span>`;
  }).join('');
  const radius = 36;
  const nodes = steps.map((step, index) => {
    const angle = (-90 + index * 360 / n) * Math.PI / 180;
    const x = (50 + radius * Math.cos(angle)).toFixed(2);
    const y = (50 + radius * Math.sin(angle)).toFixed(2);
    const state = stateOf(index);
    return `<circle class="va-ext-agenda-node" data-ext-step="${index}" data-ext-state="${state}"` +
      ` cx="${x}" cy="${y}" r="${state === 'active' ? 3.6 : 2.4}"></circle>`;
  }).join('');
  const activeStep = active >= 0 ? steps[active] : null;
  const title = str(ext.title, `${n} 步路线`);
  const countText = str(activeStep && activeStep.text, `共 ${n} 步`);
  const arc = phase === 'waiting' ? 0 : clamp01(progress / 100);
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-total="${n}"` +
    ` data-ext-active="${active}" data-ext-completed="${completed}" data-ext-progress="${dec(progress, 1)}"` +
    ` data-ext-current="${esc(activeStep ? activeStep.label : '')}"`;
  return CSS + `<div class="va-ext-agenda" data-ext-type="${TYPE}" ${rootAttrs}>` +
    `<div class="va-ext-agenda-top"><span class="va-ext-agenda-title" title="${esc(title)}">${esc(title)}</span>` +
    `<div class="va-ext-agenda-steps">${segments}</div></div>` +
    `<div class="va-ext-agenda-body">` +
    `<svg class="va-ext-agenda-ring" viewBox="0 0 100 100" role="img" aria-label="${esc('步骤环形路线图：' + steps.map(step => step.label).join('、'))}">` +
    `<circle class="va-ext-agenda-track" cx="50" cy="50" r="${radius}"></circle>` +
    `<circle class="va-ext-agenda-arc" cx="50" cy="50" r="${radius}" pathLength="1"` +
    ` stroke-dasharray="${dec(arc)} 1" transform="rotate(-90 50 50)"></circle>` +
    `${nodes}<text class="va-ext-agenda-count" x="50" y="54.5">${active >= 0 ? active + 1 : 0}/${n}</text></svg>` +
    `<div class="va-ext-agenda-info"><b title="${esc(activeStep ? activeStep.label : '等待开始')}">${esc(activeStep ? activeStep.label : '等待开始')}</b>` +
    `<span title="${esc(countText)}">${esc(countText)}</span>` +
    `<small>已完成 ${completed} / ${n}</small></div></div></div>`;
}
