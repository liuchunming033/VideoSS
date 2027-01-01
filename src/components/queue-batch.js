import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// queue-batch: messages arrive on a timeline; priority messages jump ahead of
// waiting normal messages, contiguous batchable messages merge into one round,
// two concurrent runs collide on the first claim, then a single worker drains
// the inbox round by round. Everything is derived from time and scene data.
function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const easeOut = p => 1 - (1 - clamp(p)) ** 3;
const isPriority = item => item.priority === true || item.priority === 'high';

function readArrivals(scene, items, duration) {
  const count = items.length;
  const raw = Array.isArray(scene.arrivals) ? scene.arrivals : [];
  const list = [];
  const resolve = (value) => {
    if (Number.isInteger(value)) return value;
    if (typeof value === 'string') {
      const n = Number(value);
      if (Number.isInteger(n)) return n;
      return items.findIndex(item => item.id !== undefined && String(item.id) === value);
    }
    return -1;
  };
  for (const entry of raw) {
    if (list.length >= count) break;
    let index = -1;
    let at = null;
    if (typeof entry === 'number' || typeof entry === 'string') {
      index = resolve(entry);
    } else if (entry && typeof entry === 'object') {
      if (Number.isInteger(entry.index)) index = entry.index;
      else if (Number.isInteger(entry.item)) index = entry.item;
      else if (entry.id !== undefined) index = items.findIndex(item => item.id !== undefined && String(item.id) === String(entry.id));
      else if (entry.item !== undefined) index = resolve(entry.item);
      if (entry.at !== undefined && Number.isFinite(Number(entry.at))) {
        at = clamp(Number(entry.at), 0, duration * 0.42);
      }
    }
    if (index >= 0 && index < count && !list.some(x => x.index === index)) list.push({index, at});
  }
  for (let i = 0; i < count; i++) if (!list.some(x => x.index === i)) list.push({index: i, at: null});
  const span = duration * 0.28;
  const missing = list.filter(x => x.at === null);
  missing.forEach((entry, k) => { entry.at = missing.length <= 1 ? 0 : span * k / (missing.length - 1); });
  list.forEach((entry, k) => { entry.ord = k; });
  list.sort((a, b) => (a.at - b.at) || (a.ord - b.ord));
  return list.map((entry, k) => ({
    index: entry.index,
    at: round(clamp(entry.at, 0, duration * 0.42)),
    ord: k
  }));
}

function buildQueue(events, items) {
  const queue = [];
  for (const event of events) {
    const index = event.index;
    if (isPriority(items[index])) {
      const position = queue.findIndex(waiting => !isPriority(items[waiting]));
      if (position < 0) queue.push(index);
      else queue.splice(position, 0, index);
    } else {
      queue.push(index);
    }
  }
  return queue;
}

function buildRounds(queue, items) {
  const rounds = [];
  let i = 0;
  while (i < queue.length) {
    if (items[queue[i]].batch) {
      let j = i;
      while (j < queue.length && items[queue[j]].batch) j++;
      if (j - i >= 2) {
        rounds.push({items: queue.slice(i, j), batch: true});
        i = j;
        continue;
      }
    }
    rounds.push({items: [queue[i]], batch: false});
    i++;
  }
  return rounds;
}

function batchRuns(queue, items) {
  const runs = [];
  let i = 0;
  while (i < queue.length) {
    if (items[queue[i]].batch) {
      let j = i;
      while (j < queue.length && items[queue[j]].batch) j++;
      if (j - i >= 2) runs.push({start: i, count: j - i});
      i = j;
    } else {
      i++;
    }
  }
  return runs;
}

const css = `<style>
.va-queue-batch{--va-qb-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-qb-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:14px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-qb-sans);text-align:left}
.va-queue-batch *{box-sizing:border-box}
.va-queue-batch .va-qb-main{display:flex;flex-direction:column;min-width:0;min-height:0;padding:10px 14px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper))}
.va-queue-batch .va-qb-main-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;min-height:15px}
.va-queue-batch .va-qb-qhead{color:var(--va-muted);font-size:11px;font-weight:750;letter-spacing:.05em;white-space:nowrap}
.va-queue-batch .va-qb-qhead b{color:var(--va-ink);font-family:var(--va-qb-mono);font-variant-numeric:tabular-nums}
.va-queue-batch .va-qb-queue{position:relative;flex:1 1 auto;min-height:0;margin-top:4px;overflow:hidden}
.va-queue-batch .va-qb-row{position:absolute;left:0;right:0;padding:3px 0}
.va-queue-batch .va-qb-card{display:flex;align-items:center;gap:7px;height:100%;min-width:0;padding:4px 8px;border-left:3px solid color-mix(in srgb,var(--va-rule) 35%,var(--va-paper));border-radius:0 4px 4px 0;background:var(--va-paper);overflow:hidden}
.va-queue-batch .va-qb-row[data-queue-state="active"] .va-qb-card{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 10%,var(--va-paper))}
.va-queue-batch .va-qb-row[data-queue-priority="true"] .va-qb-card{border-left-color:var(--va-highlight,var(--va-accent));background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 20%,var(--va-paper))}
.va-queue-batch[data-has-batch="true"] .va-qb-queue .va-qb-card{margin-right:42px}
.va-queue-batch .va-qb-ord{flex:none;display:grid;place-items:center;width:22px;height:20px;border-radius:3px;background:color-mix(in srgb,var(--va-soft) 62%,var(--va-paper));color:var(--va-muted);font:700 10px/1 var(--va-qb-mono);font-variant-numeric:tabular-nums}
.va-queue-batch .va-qb-row[data-queue-state="active"] .va-qb-ord{background:var(--va-accent);color:var(--va-paper)}
.va-queue-batch .va-qb-copy{display:flex;flex-direction:column;gap:1px;flex:1 1 auto;min-width:0;line-height:1.25}
.va-queue-batch .va-qb-title{display:flex;align-items:center;gap:3px;min-width:0;color:var(--va-ink);font-size:12px;font-weight:700;line-height:1.3}
.va-queue-batch .va-qb-title .va-icon{flex:none;display:block}
.va-queue-batch .va-qb-title span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-queue-batch .va-qb-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:10.5px;font-weight:400;line-height:1.3}
.va-queue-batch .va-qb-tags{display:flex;flex:none;align-items:center;gap:4px}
.va-queue-batch .va-qb-tag{padding:1px 5px;border:1px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:9.5px;font-weight:750;line-height:1.3;white-space:nowrap}
.va-queue-batch .va-qb-tag.prio{border-color:var(--va-highlight,var(--va-accent));background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 34%,var(--va-paper));color:var(--va-ink)}
.va-queue-batch .va-qb-tag.batch{border-color:var(--va-accent);color:var(--va-accent)}
.va-queue-batch .va-qb-tag.claim{border-color:var(--va-accent);background:var(--va-accent);color:var(--va-paper)}
.va-queue-batch .va-qb-batchbox{position:absolute;right:42px;border:1px dashed color-mix(in srgb,var(--va-accent) 70%,var(--va-paper));border-radius:4px;background:color-mix(in srgb,var(--va-accent) 5%,transparent);pointer-events:none}
.va-queue-batch .va-qb-batchlabel{position:absolute;right:0;width:38px;text-align:center;color:var(--va-accent);font-size:9.5px;font-weight:800;line-height:1.25;letter-spacing:.01em}
.va-queue-batch .va-qb-empty{display:flex;height:100%;align-items:center;justify-content:center;color:var(--va-muted);font-size:11px;font-weight:600;letter-spacing:.04em}
.va-queue-batch .va-qb-foot{flex:none;min-height:15px;margin-top:3px;color:var(--va-muted);font-size:10.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-queue-batch .va-qb-side{display:flex;flex-direction:column;min-width:0;min-height:0;padding:6px 0 1px}
.va-queue-batch .va-qb-eyebrow{flex:none;color:var(--va-accent);font-size:11px;font-weight:750;line-height:1.3;letter-spacing:.08em}
.va-queue-batch .va-qb-phase{flex:none;margin-top:5px;min-height:21px;color:var(--va-ink);font-size:17px;font-weight:750;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-queue-batch .va-qb-access{display:flex;flex:none;align-items:center;gap:5px;margin-top:6px;min-height:22px;min-width:0;overflow:hidden;color:var(--va-muted);font-size:10px;font-weight:600;white-space:nowrap}
.va-queue-batch .va-qb-run{flex:none;display:inline-block;padding:2px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 60%,var(--va-paper));border-radius:3px;background:var(--va-paper);color:var(--va-ink);font:700 10px/1.3 var(--va-qb-mono)}
.va-queue-batch .va-qb-access[data-access="conflict"] .va-qb-run{border-color:var(--va-accent);color:var(--va-accent)}
.va-queue-batch .va-qb-access-note{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-queue-batch .va-qb-worker{flex:none;display:inline-block;padding:2px 7px;border-radius:3px;background:var(--va-accent);color:var(--va-paper);font:750 10.5px/1.3 var(--va-qb-mono);white-space:nowrap}
.va-queue-batch .va-qb-rounds{display:flex;flex-direction:column;gap:3px;flex:1 1 auto;min-height:0;margin-top:8px;overflow:hidden}
.va-queue-batch .va-qb-round{display:flex;align-items:center;gap:6px;flex:none;min-width:0;min-height:23px;padding:3px 7px;border-left:2px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:0 3px 3px 0;background:color-mix(in srgb,var(--va-paper) 62%,var(--va-soft));overflow:hidden}
.va-queue-batch .va-qb-round[data-round-state="active"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 10%,var(--va-paper))}
.va-queue-batch .va-qb-round[data-round-state="done"]{opacity:.76}
.va-queue-batch .va-qb-round-no{flex:none;color:var(--va-muted);font:650 9.5px/1.2 var(--va-qb-mono);white-space:nowrap}
.va-queue-batch .va-qb-round[data-round-state="active"] .va-qb-round-no{color:var(--va-accent)}
.va-queue-batch .va-qb-round-title{display:flex;align-items:center;gap:2px;flex:1 1 auto;min-width:0;overflow:hidden;color:var(--va-ink);font-size:10.5px;font-weight:650;line-height:1.3;white-space:nowrap}
.va-queue-batch .va-qb-round-title .va-icon{flex:none;display:block}
.va-queue-batch .va-qb-round-title .va-qb-name{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-queue-batch .va-qb-round-title .va-qb-plus{flex:none;color:var(--va-muted);padding:0 1px}
.va-queue-batch .va-qb-round-tag{flex:none;padding:1px 4px;border:1px solid color-mix(in srgb,var(--va-rule) 55%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:750;line-height:1.2;white-space:nowrap}
.va-queue-batch .va-qb-round[data-round-batch="true"] .va-qb-round-tag{border-color:var(--va-accent);color:var(--va-accent)}
.va-queue-batch .va-qb-round-mark{flex:none;width:11px;text-align:center;color:var(--va-muted);font:750 11px/1 var(--va-qb-sans)}
.va-queue-batch .va-qb-round[data-round-state="done"] .va-qb-round-mark{color:var(--va-secondary)}
.va-queue-batch .va-qb-round[data-round-state="active"] .va-qb-round-mark{color:var(--va-accent)}
.va-queue-batch .va-qb-plan-wait{display:flex;flex:1 1 auto;align-items:center;color:var(--va-muted);font-size:11px;line-height:1.4}
.va-queue-batch .va-qb-rule{flex:none;margin-top:7px;padding-top:7px;border-top:1px solid var(--va-rule);color:var(--va-muted);font-size:10.5px;line-height:1.4}
</style>`;

export function render(scene, context) {
  const duration = num(scene.duration, 0);
  if (!(duration > 0)) return '';
  const items = (Array.isArray(scene.items) ? scene.items : []).slice(0, 5)
    .filter(item => item && typeof item === 'object')
    .map((item, index) => ({
      title: String(item.title ?? ('消息 ' + (index + 1))),
      text: item.text === undefined || item.text === null ? '' : String(item.text),
      priority: item.priority === true || item.priority === 'high',
      batch: Boolean(item.batch),
      icon: item.icon,
      id: item.id
    }));
  if (items.length < 2) return '';

  const events = readArrivals(scene, items, duration);
  const lastArrival = events.reduce((latest, event) => Math.max(latest, event.at), 0);
  const batchAt = round(clamp(Math.max(lastArrival + duration * 0.03, duration * 0.36), 0, duration * 0.6));
  const claimAt = round(clamp(batchAt + duration * 0.09, 0, duration * 0.75));
  const conflictSpan = round(Math.min(0.7, Math.max(0.12, duration * 0.06)));
  const dispatchEnd = round(duration * 0.97);
  let serialStart = round(Math.min(claimAt + conflictSpan, dispatchEnd - 0.02));
  if (!(serialStart > claimAt)) serialStart = round(claimAt + (dispatchEnd - claimAt) * 0.4);
  if (!(serialStart > claimAt)) serialStart = round(Math.min(duration - 0.001, claimAt + 0.02));

  const fullQueue = buildQueue(events, items);
  const rounds = buildRounds(fullQueue, items);
  const roundCount = Math.max(1, rounds.length);
  const roundLength = Math.max(1e-6, (dispatchEnd - serialStart) / roundCount);
  const prefix = [0];
  for (const roundGroup of rounds) prefix.push(prefix[prefix.length - 1] + roundGroup.items.length);

  const time = clamp(num(context && context.time, 0), 0, duration);
  const cue = (at, span = 0.2) => {
    const start = round(clamp(at, 0, Math.max(0, duration - 0.001)));
    context.cue({at: start, duration: Math.min(span, Math.max(1e-6, duration - start)), preset: 'none'});
  };
  events.forEach(event => cue(event.at));
  cue(batchAt);
  cue(claimAt);
  cue(serialStart);
  rounds.forEach((roundGroup, index) => cue(serialStart + index * roundLength));

  let claimIndex = 0;
  let waiting;
  const active = new Set();
  if (time < claimAt) {
    waiting = buildQueue(events.filter(event => event.at <= time), items);
  } else {
    claimIndex = time < serialStart ? 0 : clamp(Math.floor((time - serialStart) / roundLength), 0, rounds.length);
    waiting = fullQueue.slice(prefix[claimIndex]);
    if (claimIndex < rounds.length && time >= serialStart) rounds[claimIndex].items.forEach(index => active.add(index));
  }
  let phase = 'arriving';
  if (time >= batchAt) phase = 'batching';
  if (time >= claimAt) phase = 'conflict';
  if (time >= serialStart) phase = claimIndex >= rounds.length ? 'done' : 'serial';
  const phaseTitle = phase === 'arriving' ? '消息陆续到达队列' : phase === 'batching' ? '合批：连续消息并成一轮'
    : phase === 'conflict' ? '并发 run 领取冲突' : phase === 'serial' ? '单 worker 串行领取' : '全部轮次已领取';

  // Where each waiting message sat just before the latest priority arrival,
  // so it can slide from its old slot into its new slot.
  const offset = new Map();
  if (time < claimAt) {
    const arrived = events.filter(event => event.at <= time);
    let lastPriority = -1;
    for (let i = arrived.length - 1; i >= 0; i--) {
      if (isPriority(items[arrived[i].index])) { lastPriority = i; break; }
    }
    if (lastPriority >= 0) {
      const event = arrived[lastPriority];
      const since = time - event.at;
      if (since >= 0 && since < 0.7) {
        const before = events.filter(entry => entry.ord < event.ord);
        const previousSlots = new Map(buildQueue(before, items).map((index, slot) => [index, slot]));
        const currentQueue = buildQueue(arrived, items);
        const eased = easeOut(since / 0.7);
        currentQueue.forEach((index, slot) => {
          if (previousSlots.has(index)) offset.set(index, (previousSlots.get(index) - slot) * 100 * (1 - eased));
        });
      }
    }
  }
  const arrivalAt = new Map(events.map(event => [event.index, event.at]));
  const waitingCount = waiting.length;
  const rows = waiting.map((index, slot) => {
    const item = items[index];
    const state = active.has(index) ? 'active' : 'waiting';
    const entry = easeOut(clamp((time - (arrivalAt.get(index) ?? 0)) / 0.3));
    const style = 'top:' + round(slot * 100 / Math.max(1, waitingCount)) + '%;height:' + round(100 / Math.max(1, waitingCount)) +
      '%;opacity:' + round(entry) + ';transform:translateY(' + round(offset.get(index) || 0) + '%)';
    const tags = (state === 'active' ? '<span class="va-qb-tag claim">领取中</span>' : '') +
      (item.priority ? '<span class="va-qb-tag prio">高优 ↑ 插队</span>' : '') +
      (item.batch ? '<span class="va-qb-tag batch">可合批</span>' : '');
    return '<div class="va-qb-row" data-queue-index="' + slot + '" data-item-index="' + index + '" data-queue-state="' + state +
      '" data-queue-priority="' + item.priority + '" data-queue-batch="' + item.batch + '" style="' + style + '">' +
      '<div class="va-qb-card"><span class="va-qb-ord">' + String(slot + 1).padStart(2, '0') + '</span>' +
      '<span class="va-qb-copy"><span class="va-qb-title">' + itemIcon(item, {size: 12}) + '<span>' + esc(item.title) + '</span></span>' +
      (item.text ? '<span class="va-qb-text">' + esc(item.text) + '</span>' : '') + '</span>' +
      (tags ? '<span class="va-qb-tags">' + tags + '</span>' : '') + '</div></div>';
  }).join('');

  const runs = time >= batchAt ? batchRuns(waiting, items) : [];
  const boxes = runs.map(run => {
    const top = run.start * 100 / Math.max(1, waitingCount);
    const height = run.count * 100 / Math.max(1, waitingCount);
    return '<div class="va-qb-batchbox" style="top:' + round(top) + '%;height:' + round(height) + '%"></div>' +
      '<div class="va-qb-batchlabel" style="top:' + round(top + height / 2) + '%;transform:translateY(-50%)">合批<br>×' + run.count + '</div>';
  }).join('');
  const hasBatch = time >= batchAt && rounds.some(roundGroup => roundGroup.batch);

  let access;
  if (time < claimAt) {
    access = '<div class="va-qb-access" data-access="before"><span class="va-qb-run">run A</span><span class="va-qb-run">run B</span><span class="va-qb-access-note">并发等待领取</span></div>';
  } else if (time < serialStart) {
    const collide = easeOut(clamp((time - claimAt) / Math.max(1e-6, serialStart - claimAt)));
    const shift = round(collide * 12);
    access = '<div class="va-qb-access" data-access="conflict"><span class="va-qb-run" style="transform:translateX(' + shift + 'px)">run A</span>' +
      '<span class="va-qb-run" style="transform:translateX(-' + shift + 'px)">run B</span><span class="va-qb-access-note">✕ 抢同一回合</span></div>';
  } else {
    access = '<div class="va-qb-access" data-access="serial"><span class="va-qb-worker">1 worker</span><span class="va-qb-access-note">收件箱串行领取</span></div>';
  }

  const plan = time < batchAt
    ? '<div class="va-qb-plan-wait">消息陆续入队，等待合批计划…</div>'
    : '<div class="va-qb-rounds">' + rounds.map((roundGroup, index) => {
      const state = time >= serialStart && index < claimIndex ? 'done'
        : time >= serialStart && index === claimIndex && claimIndex < rounds.length ? 'active' : 'pending';
      const names = roundGroup.items.map(itemIndex => {
        const item = items[itemIndex];
        return itemIcon(item, {size: 12}) + '<span class="va-qb-name">' + esc(item.title) + '</span>';
      }).join('<span class="va-qb-plus">+</span>');
      return '<div class="va-qb-round" data-round-index="' + index + '" data-round-state="' + state + '" data-round-batch="' + roundGroup.batch + '">' +
        '<span class="va-qb-round-no">轮 ' + (index + 1) + '</span><span class="va-qb-round-title">' + names + '</span>' +
        '<span class="va-qb-round-tag">' + (roundGroup.batch ? '合批 ×' + roundGroup.items.length : '单条') + '</span>' +
        '<span class="va-qb-round-mark">' + (state === 'done' ? '✓' : state === 'active' ? '▸' : '·') + '</span></div>';
    }).join('') + '</div>';

  const foot = phase === 'arriving' ? '高优消息到达即越过等待项，队列位次实时重排'
    : phase === 'batching' ? '连续可批消息合并成一个回合，只占一轮'
    : phase === 'conflict' ? '两个 run 同时领取同一回合 → 冲突'
    : phase === 'done' ? '全部回合已领取，收件箱清空'
    : '单 worker 串行领取：一次只轮到一回合';

  return css + '<div class="va-queue-batch" data-queue-batch-phase="' + phase + '" data-queue-count="' + waitingCount +
    '" data-queue-rounds="' + rounds.length + '" data-active-round="' + (claimIndex < rounds.length ? claimIndex : -1) +
    '" data-has-batch="' + hasBatch + '" role="group" aria-label="消息排队、插队、合批与单 worker 串行领取">' +
    '<div class="va-qb-main"><div class="va-qb-main-head"><span class="va-qb-qhead">收件箱等待队列 · <b>' + waitingCount + '</b> 条</span>' +
    '<span class="va-qb-qhead">共 ' + rounds.length + ' 轮</span></div>' +
    '<div class="va-qb-queue">' + boxes + rows + (waitingCount === 0 ? '<div class="va-qb-empty">队列已清空</div>' : '') + '</div>' +
    '<div class="va-qb-foot">' + foot + '</div></div>' +
    '<aside class="va-qb-side"><div class="va-qb-eyebrow">SINGLE WORKER</div>' +
    '<div class="va-qb-phase">' + phaseTitle + '</div>' + access + plan +
    '<div class="va-qb-rule">并发 run 冲突后：收件箱只留一个 worker，按轮串行领取，一次一轮。</div></aside></div>';
}
