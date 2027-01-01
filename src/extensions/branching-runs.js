// Optional extension layer for the `branching-runs` component.
// Supported scene.extension.type: "branching-runs"
//
// Fields (all optional):
//   variant: "rollout" | "fanout" | "conflict" | "review". When omitted, it is inferred from
//            the fields that are present (rollouts / failure|fanout / changes|edits /
//            trajectories|review), otherwise it defaults to "rollout".
//   at, stagger, reveal: seconds. Start time, per-item stagger and reveal duration.
//   title, caption: strings used by the compact header.
//   variant "rollout": rollouts [{label, patch, hidden, average}], patch/hidden are 0/1
//            (booleans accepted); count limits the visible branches (1..8, default 8);
//            labels {patch, hidden, average}; base names the common input.
//   variant "fanout":  failure string | {label, detail}; fanout [{label, detail}] (strings
//            accepted); count limits the visible beams (1..8).
//   variant "conflict": changes [{label, start, end}] (0..range, default range 1);
//            edits is an alias; overlapping intervals are marked as write-set conflicts.
//   variant "review":  trajectories [{label}] (strings accepted); review {label, independent,
//            verdict}; verdict "pass" | "fail" | "pending"; labels {pass, fail, pending}.
//
// Missing variant arrays fall back to scene.items, then to small illustrative defaults.
// The layer only depends on scene.extension, scene.items and context.time, and returns ""
// when scene.extension.type does not match.
import {esc} from '../core/html.js';

const TYPE = 'branching-runs';
const ROLLOUT_CAP = 8;

const DEFAULT_ROLLOUTS = Object.freeze([
  {label: 'r1', patch: 1, hidden: 1},
  {label: 'r2', patch: 1, hidden: 0},
  {label: 'r3', patch: 0, hidden: 0},
  {label: 'r4', patch: 1, hidden: 1},
  {label: 'r5', patch: 1, hidden: 0},
  {label: 'r6', patch: 0, hidden: 1},
  {label: 'r7', patch: 1, hidden: 1},
  {label: 'r8', patch: 0, hidden: 0}
]);
const DEFAULT_FANOUT = ['复现 1', '复现 2', '复现 3', '复现 4', '复现 5'];
const DEFAULT_CHANGES = [
  {label: '改动 A', start: 0.05, end: 0.55},
  {label: '改动 B', start: 0.35, end: 0.85},
  {label: '改动 C', start: 0.62, end: 0.74}
];
const DEFAULT_TRAJECTORIES = ['轨迹 1', '轨迹 2', '轨迹 3', '轨迹 4'];

const CSS = `<style>
.va-ext-branch{height:120px;max-height:100%;width:100%;min-width:0;box-sizing:border-box;flex:0 1 auto;min-height:0;padding:6px 10px 7px;display:flex;flex-direction:column;gap:5px;overflow:hidden;background:var(--va-paper);color:var(--va-ink);border:1px solid var(--va-rule);border-top:2px solid var(--va-accent);border-radius:3px;font:400 10.5px/1.25 system-ui,-apple-system,"Noto Sans CJK SC",sans-serif;text-align:left}
.va-ext-branch *{box-sizing:border-box}
.va-ext-branch-head{display:flex;align-items:baseline;gap:8px;flex:none;min-width:0;height:16px;overflow:hidden}
.va-ext-branch-head>b{font-size:11px;font-weight:700;color:var(--va-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%}
.va-ext-branch-caption{color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-size:9.5px}
.va-ext-branch-meta{margin-left:auto;color:var(--va-muted);white-space:nowrap;flex:none;font-variant-numeric:tabular-nums;font-size:9.5px}
.va-ext-branch-body{display:grid;grid-template-columns:44px minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:8px;flex:1;min-height:0;align-items:stretch;overflow:hidden}
.va-ext-branch-fan{width:100%;height:100%;display:block;overflow:visible}
.va-ext-branch-wire{fill:none;stroke:var(--va-rule);stroke-width:1.3;vector-effect:non-scaling-stroke}
.va-ext-branch-wire[data-ext-wire-state="done"]{stroke:var(--va-secondary)}
.va-ext-branch-wire[data-ext-wire-state="active"]{stroke:var(--va-accent)}
.va-ext-branch-grid{display:grid;gap:4px;min-width:0;min-height:0}
.va-ext-branch-col{min-width:0;display:flex;flex-direction:column;justify-content:center;gap:1px;padding:2px 4px;border-left:1px solid var(--va-rule);overflow:hidden}
.va-ext-branch-col[data-ext-state="active"]{background:var(--va-soft)}
.va-ext-branch-col[data-ext-state="done"]{border-left-color:var(--va-secondary)}
.va-ext-branch-id{display:block;font-weight:700;color:var(--va-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:10px}
.va-ext-branch-metric{display:flex;justify-content:space-between;gap:3px;white-space:nowrap;color:var(--va-muted);font-size:9.5px;line-height:1.35}
.va-ext-branch-metric b{font-variant-numeric:tabular-nums;color:var(--va-ink)}
.va-ext-branch-metric[data-ext-metric="patch"][data-ext-on="1"] b{color:var(--va-accent)}
.va-ext-branch-metric[data-ext-metric="hidden"][data-ext-on="1"] b{color:var(--va-secondary)}
.va-ext-branch-beamgrid{display:grid;grid-template-columns:minmax(82px,1.1fr) minmax(46px,1fr) minmax(0,3.6fr);grid-template-rows:minmax(0,1fr);gap:8px;flex:1;min-height:0;align-items:center;overflow:hidden}
.va-ext-branch-point{display:flex;flex-direction:column;gap:2px;padding:5px 7px;border-left:3px solid var(--va-accent);background:var(--va-soft);min-width:0;overflow:hidden}
.va-ext-branch-point b{font-size:11px;color:var(--va-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-branch-point small{color:var(--va-muted);font-size:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-branch-cone{fill:var(--va-soft);stroke:none}
.va-ext-branch-beam{fill:none;stroke:var(--va-rule);stroke-width:1.3;vector-effect:non-scaling-stroke}
.va-ext-branch-beam[data-ext-beam-state="done"]{stroke:var(--va-accent)}
.va-ext-branch-beam[data-ext-beam-state="active"]{stroke:var(--va-highlight)}
.va-ext-branch-bits{display:flex;flex-wrap:wrap;gap:3px;min-width:0;align-content:center}
.va-ext-branch-bit{min-width:0;max-width:100%;padding:4px 6px;border:1px solid var(--va-rule);background:var(--va-paper);color:var(--va-ink);font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-branch-bit[data-ext-state="done"]{border-color:var(--va-secondary)}
.va-ext-branch-bit[data-ext-state="active"]{border-color:var(--va-accent);background:var(--va-soft);color:var(--va-accent)}
.va-ext-branch-lanes{display:flex;flex-direction:column;justify-content:center;gap:3px;flex:1;min-height:0}
.va-ext-branch-change{display:grid;grid-template-columns:minmax(50px,.9fr) minmax(0,4.5fr) 28px;gap:6px;align-items:center;min-width:0;min-height:0;flex:1}
.va-ext-branch-clabel{font-size:9.5px;color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-branch-change[data-ext-state="active"] .va-ext-branch-clabel{color:var(--va-accent)}
.va-ext-branch-track{position:relative;height:8px;min-width:0;background:var(--va-soft);border-radius:2px;overflow:hidden}
.va-ext-branch-span{position:absolute;top:0;bottom:0;border-radius:2px;background:var(--va-secondary);opacity:.85}
.va-ext-branch-hit{position:absolute;top:0;bottom:0;border:1px dashed var(--va-accent);background:var(--va-highlight);border-radius:2px}
.va-ext-branch-cstate{font-size:9px;color:var(--va-muted);white-space:nowrap;text-align:right}
.va-ext-branch-change[data-ext-overlap="1"] .va-ext-branch-cstate{color:var(--va-accent)}
.va-ext-branch-review{display:grid;grid-template-columns:minmax(76px,1.2fr) minmax(48px,1fr) minmax(92px,1.25fr) minmax(58px,.75fr);grid-template-rows:minmax(0,1fr);gap:8px;flex:1;min-height:0;align-items:center;overflow:hidden}
.va-ext-branch-tracks{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;min-height:0}
.va-ext-branch-track-chip{min-width:0;padding:2px 5px;border-left:2px solid var(--va-rule);background:var(--va-paper);color:var(--va-muted);font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-branch-track-chip[data-ext-state="done"]{border-left-color:var(--va-secondary);color:var(--va-ink)}
.va-ext-branch-track-chip[data-ext-state="active"]{border-left-color:var(--va-accent);background:var(--va-soft);color:var(--va-accent)}
.va-ext-branch-merge{width:100%;height:100%;display:block;overflow:visible}
.va-ext-branch-merge-line{fill:none;stroke:var(--va-rule);stroke-width:1.2;vector-effect:non-scaling-stroke}
.va-ext-branch-merge-line[data-ext-line-state="done"]{stroke:var(--va-secondary)}
.va-ext-branch-merge-line[data-ext-line-state="active"]{stroke:var(--va-accent)}
.va-ext-branch-gate{display:flex;flex-direction:column;gap:2px;padding:6px 8px;border:1px solid var(--va-rule);border-top:2px solid var(--va-secondary);background:var(--va-soft);min-width:0;overflow:hidden}
.va-ext-branch-gate[data-ext-gate="reviewing"]{border-top-color:var(--va-accent)}
.va-ext-branch-gate b{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-branch-gate small{font-size:9px;color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-branch-verdict{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:5px 6px;border:1px solid var(--va-rule);background:var(--va-paper);min-width:0;overflow:hidden}
.va-ext-branch-verdict b{font-size:13px;line-height:1.1;color:var(--va-muted);white-space:nowrap}
.va-ext-branch-verdict small{font-size:9px;color:var(--va-muted);white-space:nowrap}
.va-ext-branch-verdict[data-ext-verdict="pass"]{border-color:var(--va-secondary)}
.va-ext-branch-verdict[data-ext-verdict="pass"] b{color:var(--va-secondary)}
.va-ext-branch-verdict[data-ext-verdict="fail"]{border-color:var(--va-accent)}
.va-ext-branch-verdict[data-ext-verdict="fail"] b{color:var(--va-accent)}
</style>`;

const clamp01 = value => Math.max(0, Math.min(1, value));
const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const int = (value, fallback, min, max) => Math.max(min, Math.min(max, Math.trunc(num(value, fallback))));
const str = (value, fallback) => value === undefined || value === null || value === '' ? fallback : String(value);
const bit = value => value === true || value === 'true' || Number(value) === 1 ? 1 : 0;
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

function timeline(ext, duration, count) {
  const at = num(ext.at, duration * 0.06);
  const stagger = Math.max(0.02, num(ext.stagger, Math.max(0.05, (duration * 0.86 - at) / Math.max(1, count))));
  const reveal = Math.max(0.02, num(ext.reveal, Math.max(0.05, Math.min(0.55, stagger * 0.8))));
  return {at, stagger, reveal};
}

function revealState(time, at, stagger, reveal, count) {
  let started = 0;
  let active = -1;
  for (let index = 0; index < count; index++) {
    if (time >= at + index * stagger) {
      started = index + 1;
      active = index;
    }
  }
  const settled = time >= at + Math.max(0, count - 1) * stagger + reveal;
  return {started, active, phase: time < at ? 'waiting' : settled ? 'settled' : 'rolling'};
}

function shell(ext, variant, rootAttrs, title, meta, body) {
  const caption = ext.caption ? `<span class="va-ext-branch-caption">${esc(ext.caption)}</span>` : '';
  return CSS + `<div class="va-ext-branch" data-ext-type="${TYPE}" data-ext-variant="${variant}" ${rootAttrs}>` +
    `<div class="va-ext-branch-head"><b>${esc(title)}</b>${caption}` +
    `<span class="va-ext-branch-meta">${meta}</span></div>${body}</div>`;
}

function pickVariant(ext) {
  const wanted = str(ext.variant, '').toLowerCase();
  if (wanted === 'rollout' || wanted === 'fanout' || wanted === 'conflict' || wanted === 'review') return wanted;
  if (Array.isArray(ext.rollouts) && ext.rollouts.length > 0) return 'rollout';
  if (ext.failure !== undefined || ext.failPoint !== undefined || ext.fanout !== undefined) return 'fanout';
  if ((Array.isArray(ext.changes) && ext.changes.length > 0) || (Array.isArray(ext.edits) && ext.edits.length > 0)) return 'conflict';
  if ((Array.isArray(ext.trajectories) && ext.trajectories.length > 0)
    || (Array.isArray(ext.tracks) && ext.tracks.length > 0) || ext.review !== undefined) return 'review';
  return 'rollout';
}

function renderRollout(ext, scene, time, duration) {
  const fromExt = Array.isArray(ext.rollouts) && ext.rollouts.length > 0;
  const fromItems = !fromExt && Array.isArray(scene.items) && scene.items.length > 0;
  const raw = fromExt ? ext.rollouts : fromItems ? scene.items : DEFAULT_ROLLOUTS;
  const source = fromExt ? 'extension' : fromItems ? 'items' : 'default';
  const cap = int(ext.count, ROLLOUT_CAP, 1, ROLLOUT_CAP);
  const branches = raw.slice(0, cap).map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {};
    const patchRaw = first(item.patch, item.passed, item.pass, item.patchPassed,
      item.status !== undefined ? (item.status === 'pass' || item.status === 'passed' ? 1 : 0) : undefined);
    const hiddenRaw = first(item.hidden, item.hiddenTest, item.hiddenPassed, item.hiddenPass,
      item.hiddenStatus !== undefined ? (item.hiddenStatus === 'pass' || item.hiddenStatus === 'passed' ? 1 : 0) : undefined);
    const patch = bit(patchRaw);
    const hidden = bit(hiddenRaw);
    const averageRaw = first(item.average, item.avg, item.mean, item.score);
    const average = averageRaw !== undefined && averageRaw !== null && Number.isFinite(Number(averageRaw))
      ? Number(averageRaw) : (patch + hidden) / 2;
    return {
      label: str(first(item.label, item.title, item.name, item.id), `r${index + 1}`),
      patch, hidden, average
    };
  });
  const n = Math.max(1, branches.length);
  const labels = ext.labels && typeof ext.labels === 'object' ? ext.labels : {};
  const patchLabel = str(labels.patch, '补丁');
  const hiddenLabel = str(labels.hidden, '隐藏测试');
  const averageLabel = str(labels.average, '平均');
  const base = str(ext.base, '共同输入');
  const timeLine = timeline(ext, duration, n);
  const {started, active, phase} = revealState(time, timeLine.at, timeLine.stagger, timeLine.reveal, n);

  const wires = branches.map((branch, index) => {
    const p = clamp01((time - (timeLine.at + index * timeLine.stagger)) / timeLine.reveal);
    const state = time < timeLine.at + index * timeLine.stagger ? 'pending' : p >= 1 ? 'done' : 'active';
    const y = ((index + 0.5) / n * 100).toFixed(2);
    return `<path class="va-ext-branch-wire" data-ext-wire="${index}" data-ext-wire-state="${state}"` +
      ` d="M0 50 C20 50 22 ${y} 40 ${y}" pathLength="1" stroke-dasharray="${dec(p)} 1"` +
      ` style="opacity:${dec(p > 0 ? 0.35 + 0.65 * p : 0.25, 2)}"></path>`;
  }).join('');
  const columns = branches.map((branch, index) => {
    const start = timeLine.at + index * timeLine.stagger;
    const p = clamp01((time - start) / timeLine.reveal);
    const state = time < start ? 'pending' : p >= 1 ? 'done' : 'active';
    const shown = p > 0;
    const average = Number.isFinite(branch.average) ? branch.average.toFixed(2) : '—';
    return `<div class="va-ext-branch-col" data-ext-branch="${index}" data-ext-state="${state}"` +
      ` data-ext-patch="${branch.patch}" data-ext-hidden="${branch.hidden}" data-ext-avg="${esc(average)}"` +
      ` style="opacity:${dec(0.3 + 0.7 * p, 2)}">` +
      `<span class="va-ext-branch-id" title="${esc(branch.label)}">${esc(branch.label)}</span>` +
      `<span class="va-ext-branch-metric" data-ext-metric="patch" data-ext-on="${branch.patch}"><i>${esc(patchLabel)}</i><b>${shown ? branch.patch : '·'}</b></span>` +
      `<span class="va-ext-branch-metric" data-ext-metric="hidden" data-ext-on="${branch.hidden}"><i>${esc(hiddenLabel)}</i><b>${shown ? branch.hidden : '·'}</b></span>` +
      `<span class="va-ext-branch-metric" data-ext-metric="average"><i>${esc(averageLabel)}</i><b>${shown ? esc(average) : '·'}</b></span>` +
      `</div>`;
  }).join('');
  const body = `<div class="va-ext-branch-body">` +
    `<svg class="va-ext-branch-fan" viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true">${wires}</svg>` +
    `<div class="va-ext-branch-grid" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${columns}</div></div>`;
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-total="${n}"` +
    ` data-ext-revealed="${started}" data-ext-active="${active}" data-ext-base="${esc(base)}"`;
  return shell(ext, 'rollout', rootAttrs, str(ext.title, `${n} 叉 rollout`),
    `${esc(base)} · 已回传 ${started}/${n}`, body);
}

function renderFanout(ext, scene, time, duration) {
  const extFanout = Array.isArray(ext.fanout) ? ext.fanout : Array.isArray(ext.branches) ? ext.branches : null;
  let raw = DEFAULT_FANOUT;
  let source = 'default';
  if (extFanout && extFanout.length > 0) {
    raw = extFanout;
    source = 'extension';
  } else if (Array.isArray(scene.items) && scene.items.length > 0) {
    raw = scene.items;
    source = 'items';
  }
  const cap = int(ext.count, raw.length, 1, 8);
  const chips = raw.slice(0, cap).map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {};
    return {
      label: str(first(typeof entry === 'string' ? entry : undefined, item.label, item.title, item.name), `复现 ${index + 1}`),
      detail: str(first(item.detail, item.text), '')
    };
  });
  const failRaw = first(ext.failure, ext.failPoint, ext.failurePoint);
  const failItem = failRaw && typeof failRaw === 'object' ? failRaw : {};
  const failLabel = str(typeof failRaw === 'string' ? failRaw : first(failItem.label, failItem.title), '单点判错');
  const failDetail = str(first(failItem.detail, failItem.text, ext.failureDetail), '');
  const n = Math.max(1, chips.length);
  const timeLine = timeline(ext, duration, n);
  const {started, active, phase} = revealState(time, timeLine.at, timeLine.stagger, timeLine.reveal, n);
  const beamState = index => {
    const p = clamp01((time - (timeLine.at + index * timeLine.stagger)) / timeLine.reveal);
    return {p, state: time < timeLine.at + index * timeLine.stagger ? 'pending' : p >= 1 ? 'done' : 'active'};
  };
  const beams = chips.map((chip, index) => {
    const {p, state} = beamState(index);
    const y = ((index + 0.5) / n * 100).toFixed(2);
    return `<path class="va-ext-branch-beam" data-ext-beam="${index}" data-ext-beam-state="${state}"` +
      ` d="M0 50 C32 50 52 ${y} 100 ${y}" pathLength="1" stroke-dasharray="${dec(p)} 1"></path>`;
  }).join('');
  const bits = chips.map((chip, index) => {
    const {p, state} = beamState(index);
    return `<div class="va-ext-branch-bit" data-ext-beam="${index}" data-ext-state="${state}"` +
      ` title="${esc(chip.detail)}" style="opacity:${dec(0.3 + 0.7 * p, 2)}">${esc(chip.label)}</div>`;
  }).join('');
  const cone = `<path class="va-ext-branch-cone" d="M0 50 L100 0 L100 100 Z"` +
    ` style="opacity:${dec(0.5 * started / n, 2)}"></path>`;
  const body = `<div class="va-ext-branch-beamgrid">` +
    `<div class="va-ext-branch-point" data-ext-failure="1"><b title="${esc(failDetail)}">× ${esc(failLabel)}</b>` +
    (failDetail ? `<small>${esc(failDetail)}</small>` : '') + `</div>` +
    `<svg class="va-ext-branch-fan" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${cone}${beams}</svg>` +
    `<div class="va-ext-branch-bits">${bits}</div></div>`;
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-total="${n}"` +
    ` data-ext-revealed="${started}" data-ext-active="${active}" data-ext-failure="${esc(failLabel)}"`;
  return shell(ext, 'fanout', rootAttrs, str(ext.title, '单点判错 → 放大束'),
    `扇出 ${started}/${n}`, body);
}

function renderConflict(ext, scene, time, duration) {
  const extChanges = Array.isArray(ext.changes) ? ext.changes : Array.isArray(ext.edits) ? ext.edits : null;
  let raw = DEFAULT_CHANGES;
  let source = 'default';
  if (extChanges && extChanges.length > 0) {
    raw = extChanges;
    source = 'extension';
  } else if (Array.isArray(scene.items) && scene.items.length > 0) {
    raw = scene.items;
    source = 'items';
  }
  const n = Math.min(5, raw.length);
  const range = num(ext.range, 1) || 1;
  const changes = raw.slice(0, n).map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {};
    const label = str(first(typeof entry === 'string' ? entry : undefined, item.label, item.title, item.name),
      String.fromCharCode(65 + index));
    const startRaw = first(item.start, item.from, item.begin);
    const endRaw = first(item.end, item.to, item.finish);
    const hasStart = startRaw !== undefined && startRaw !== null && Number.isFinite(Number(startRaw));
    const hasEnd = endRaw !== undefined && endRaw !== null && Number.isFinite(Number(endRaw));
    let start = hasStart ? Number(startRaw) / range : (n <= 1 ? 0.08 : 0.05 + (index / n) * 0.7);
    let end = hasEnd ? Number(endRaw) / range
      : start + Math.max(0.18, 0.3 + (index % 2) * 0.08);
    start = clamp01(start);
    end = clamp01(end);
    if (end < start) [start, end] = [end, start];
    if (end - start < 0.05) end = Math.min(1, start + 0.05);
    return {label, start, end};
  });
  const overlaps = changes.map(() => []);
  const pairs = [];
  for (let i = 0; i < changes.length; i++) {
    for (let j = i + 1; j < changes.length; j++) {
      const a = Math.max(changes[i].start, changes[j].start);
      const b = Math.min(changes[i].end, changes[j].end);
      if (b - a > 1e-6) {
        pairs.push({i, j, a, b});
        overlaps[i].push({other: j, a, b});
        overlaps[j].push({other: i, a, b});
      }
    }
  }
  const timeLine = timeline(ext, duration, n);
  const {started, active} = revealState(time, timeLine.at, timeLine.stagger, timeLine.reveal, n);
  const settled = time >= timeLine.at + Math.max(0, n - 1) * timeLine.stagger + timeLine.reveal;
  const phase = time < timeLine.at ? 'waiting' : !settled ? 'editing' : pairs.length > 0 ? 'conflict' : 'clear';
  const rows = changes.map((change, index) => {
    const startAt = timeLine.at + index * timeLine.stagger;
    const p = clamp01((time - startAt) / timeLine.reveal);
    const state = time < startAt ? 'pending' : p >= 1 ? 'done' : 'active';
    const hits = overlaps[index].map(hit => {
      const otherAt = timeLine.at + hit.other * timeLine.stagger;
      const otherP = clamp01((time - otherAt) / timeLine.reveal);
      return `<i class="va-ext-branch-hit" data-ext-hit-other="${hit.other}"` +
        ` style="left:${dec(hit.a * 100, 2)}%;width:${dec((hit.b - hit.a) * 100, 2)}%;opacity:${dec(Math.min(p, otherP), 2)}"></i>`;
    }).join('');
    return `<div class="va-ext-branch-change" data-ext-change="${index}" data-ext-state="${state}"` +
      ` data-ext-overlap="${overlaps[index].length > 0 ? 1 : 0}" data-ext-start="${dec(change.start)}"` +
      ` data-ext-end="${dec(change.end)}">` +
      `<span class="va-ext-branch-clabel" title="${esc(change.label)}">${esc(change.label)}</span>` +
      `<span class="va-ext-branch-track"><i class="va-ext-branch-span" style="left:${dec(change.start * 100, 2)}%;` +
      `width:${dec((change.end - change.start) * 100 * p, 2)}%"></i>${hits}</span>` +
      `<span class="va-ext-branch-cstate">${p >= 1 ? (overlaps[index].length > 0 ? '重叠' : '独立') : ''}</span></div>`;
  }).join('');
  const status = phase === 'conflict' ? `重叠 ${pairs.length} 处`
    : phase === 'clear' ? '写集不重叠'
    : phase === 'editing' ? '并行编辑中' : '等待改动';
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-total="${n}"` +
    ` data-ext-revealed="${started}" data-ext-active="${active}" data-ext-overlaps="${pairs.length}"` +
    ` data-ext-conflict="${phase === 'conflict' ? 1 : 0}"`;
  return shell(ext, 'conflict', rootAttrs, str(ext.title, '并行改动冲突'), esc(status),
    `<div class="va-ext-branch-lanes">${rows}</div>`);
}

function renderReview(ext, scene, time, duration) {
  const extTracks = Array.isArray(ext.trajectories) ? ext.trajectories : Array.isArray(ext.tracks) ? ext.tracks : null;
  let raw = DEFAULT_TRAJECTORIES;
  let source = 'default';
  if (extTracks && extTracks.length > 0) {
    raw = extTracks;
    source = 'extension';
  } else if (Array.isArray(scene.items) && scene.items.length > 0) {
    raw = scene.items;
    source = 'items';
  }
  const tracks = raw.slice(0, 6).map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {};
    return {label: str(first(typeof entry === 'string' ? entry : undefined, item.label, item.title, item.name), `轨迹 ${index + 1}`)};
  });
  const n = Math.max(1, tracks.length);
  const reviewRaw = ext.review && typeof ext.review === 'object' ? ext.review : {};
  const gateLabel = str(first(reviewRaw.label, reviewRaw.title, ext.reviewLabel, ext.gateLabel), '独立复核');
  const independent = (reviewRaw.independent ?? ext.independent) !== false;
  const verdictRaw = first(reviewRaw.verdict, ext.verdict);
  const mapped = verdictRaw === true ? 'pass' : verdictRaw === false ? 'fail' : verdictRaw;
  const finalVerdict = mapped === 'pass' || mapped === 'fail' || mapped === 'pending' ? mapped : 'pass';
  const labels = ext.labels && typeof ext.labels === 'object' ? ext.labels : {};
  const verdictText = finalVerdict === 'pass' ? str(labels.pass, '通过')
    : finalVerdict === 'fail' ? str(labels.fail, '退回') : str(labels.pending, '待复核');
  const at = num(ext.at, duration * 0.06);
  const routeEnd = Math.max(at + 0.05, num(ext.routeEnd, duration * 0.55));
  const reviewAt = Math.max(routeEnd, num(ext.reviewAt, duration * 0.64));
  const verdictAt = Math.max(reviewAt, num(ext.verdictAt, duration * 0.82));
  const routeStep = Math.max(0.02, (routeEnd - at) / n);
  const progressOf = index => clamp01((time - (at + index * routeStep)) / routeStep);
  let started = 0;
  let active = -1;
  for (let index = 0; index < n; index++) {
    if (time >= at + index * routeStep) {
      started = index + 1;
      active = index;
    }
  }
  const verdictShown = time >= verdictAt ? finalVerdict : 'pending';
  const reviewed = time >= verdictAt && finalVerdict !== 'pending';
  const phase = time < at ? 'waiting' : time < reviewAt ? 'routing' : time < verdictAt ? 'reviewing' : 'done';
  const gateState = time < at ? 'waiting' : time < reviewAt ? 'routing'
    : time < verdictAt ? 'reviewing' : 'done';
  const gateOpacity = 0.35 + 0.65 * clamp01((time - at) / Math.max(0.01, reviewAt - at));
  const lines = tracks.map((track, index) => {
    const p = progressOf(index);
    const y = ((index + 0.5) / n * 100).toFixed(2);
    const state = p <= 0 ? 'pending' : p >= 1 ? 'done' : 'active';
    return `<path class="va-ext-branch-merge-line" data-ext-track-line="${index}" data-ext-line-state="${state}"` +
      ` d="M0 ${y} C45 ${y} 55 50 100 50" pathLength="1" stroke-dasharray="${dec(p)} 1"` +
      ` opacity="${p > 0 ? 1 : 0.25}"></path>`;
  }).join('');
  const chips = tracks.map((track, index) => {
    const p = progressOf(index);
    const state = time < at + index * routeStep ? 'pending' : p >= 1 ? 'done' : 'active';
    return `<span class="va-ext-branch-track-chip" data-ext-track="${index}" data-ext-state="${state}"` +
      ` title="${esc(track.label)}" style="opacity:${dec(0.4 + 0.6 * p, 2)}">${esc(track.label)}</span>`;
  }).join('');
  const glyph = verdictShown === 'pass' ? '✓' : verdictShown === 'fail' ? '×' : '…';
  const verdictOpacity = 0.35 + 0.65 * clamp01((time - reviewAt) / Math.max(0.01, verdictAt - reviewAt));
  const body = `<div class="va-ext-branch-review">` +
    `<div class="va-ext-branch-tracks">${chips}</div>` +
    `<svg class="va-ext-branch-merge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>` +
    `<div class="va-ext-branch-gate" data-ext-independent="${independent ? 1 : 0}" data-ext-gate="${gateState}"` +
    ` style="opacity:${dec(gateOpacity, 2)}"><b title="${esc(gateLabel)}">${esc(gateLabel)}</b>` +
    `<small>${independent ? '独立执行' : '未独立'}</small></div>` +
    `<div class="va-ext-branch-verdict" data-ext-verdict="${verdictShown}"` +
    ` style="opacity:${dec(verdictOpacity, 2)}"><b>${glyph}</b><small>${esc(verdictText)}</small></div></div>`;
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-total="${n}"` +
    ` data-ext-revealed="${started}" data-ext-active="${active}" data-ext-verdict="${verdictShown}"` +
    ` data-ext-reviewed="${reviewed ? 1 : 0}" data-ext-independent="${independent ? 1 : 0}" data-ext-gate="${gateState}"`;
  return shell(ext, 'review', rootAttrs, str(ext.title, '多轨迹 → 独立复核'),
    `轨迹 ${started}/${n}`, body);
}

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || Array.isArray(ext) || ext.type !== TYPE) return '';
  const safeScene = scene || {};
  const time = timeOf(context);
  const duration = durationOf(safeScene);
  const variant = pickVariant(ext);
  if (variant === 'fanout') return renderFanout(ext, safeScene, time, duration);
  if (variant === 'conflict') return renderConflict(ext, safeScene, time, duration);
  if (variant === 'review') return renderReview(ext, safeScene, time, duration);
  return renderRollout(ext, safeScene, time, duration);
}
