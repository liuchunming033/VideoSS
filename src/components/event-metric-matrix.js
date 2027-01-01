import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// event-metric-matrix: a user journey appends one event row at a time. Only
// the metric cells that the event affects light up and accumulate; withdrawal
// events also carry an "介入+1" badge. Pure function of time.
const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const txt = value => (typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value));
const floor3 = value => Math.floor(value * 1000) / 1000;
const WITHDRAW_WORDS = ['withdraw', 'undo', 'revert', 'rollback', 'retract', 'revoke', 'cancel', '撤回', '撤销', '回退'];

function durationOf(scene, context) {
  const raw = num(scene?.duration, NaN);
  if (Number.isFinite(raw) && raw > 0) return Math.max(.1, raw);
  const spec = num(context?.spec?.duration, NaN);
  return Number.isFinite(spec) && spec > 0 ? Math.max(.1, spec) : 10;
}

function cueSpan(context, duration, at, span) {
  if (typeof context?.cue !== 'function') return;
  const start = floor3(clamp(num(at, 0), 0, Math.max(0, duration - .02)));
  const limit = Math.max(.001, duration - start);
  const length = floor3(clamp(num(span, .01), .001, limit));
  context.cue({at: start, duration: Math.max(.001, Math.min(length, limit)), preset: 'none'});
}

function fmtSigned(value) {
  const n = Math.round(Number(value) * 100) / 100;
  if (!Number.isFinite(n) || n === 0) return '0';
  return (n > 0 ? '+' : '−') + String(Math.abs(n));
}

function metricLabel(value, fallback) {
  if (typeof value === 'string') return value.trim() || fallback;
  if (value && typeof value === 'object') return txt(value.label ?? value.title ?? value.name ?? value.key ?? value.id).trim() || fallback;
  return txt(value).trim() || fallback;
}

const css = `<style>
.va-event-metric-matrix{--va-em-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-em-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:6px;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 13px 9px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 18%,var(--va-paper));color:var(--va-ink);font-family:var(--va-em-sans);text-align:left;box-sizing:border-box}
.va-event-metric-matrix *{box-sizing:border-box}
.va-event-metric-matrix .va-em-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;height:16px;min-width:0}
.va-event-metric-matrix .va-em-eyebrow{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em}
.va-event-metric-matrix .va-em-eyebrow i{display:inline-block;margin-left:5px;padding:0 3px;border:1px solid color-mix(in srgb,var(--va-rule) 50%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:8.5px;font-style:normal;font-weight:700;letter-spacing:0;vertical-align:1px}
.va-event-metric-matrix .va-em-progress{flex:none;color:var(--va-muted);font-size:9.5px;font-weight:650;white-space:nowrap}
.va-event-metric-matrix .va-em-progress b{color:var(--va-ink);font-weight:750;font-variant-numeric:tabular-nums}
.va-event-metric-matrix .va-em-matrix{display:flex;flex:1 1 auto;flex-direction:column;gap:3px;min-height:0;min-width:0}
.va-event-metric-matrix .va-em-row{display:grid;align-items:stretch;gap:4px;min-width:0;min-height:0}
.va-event-metric-matrix .va-em-headrow{flex:none;height:16px}
.va-event-metric-matrix .va-em-sumrow{flex:none;height:28px}
.va-event-metric-matrix .va-em-eventrow{flex:1 1 0}
.va-event-metric-matrix .va-em-colhead{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 3px;color:var(--va-muted);font-size:9px;font-weight:750;letter-spacing:.02em}
.va-event-metric-matrix .va-em-colhead.va-em-first{justify-content:flex-start;padding-left:8px}
.va-event-metric-matrix .va-em-sumlabel{display:flex;align-items:center;min-width:0;overflow:hidden;white-space:nowrap;padding-left:8px;border-left:2px solid var(--va-accent);border-radius:0 3px 3px 0;background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-ink);font-size:10.5px;font-weight:750}
.va-event-metric-matrix .va-em-cell{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;overflow:hidden;white-space:nowrap;padding:0 3px;border-radius:3px;background:color-mix(in srgb,var(--va-soft) 26%,var(--va-paper));color:var(--va-muted);font:750 11px/1 var(--va-em-mono);font-variant-numeric:tabular-nums}
.va-event-metric-matrix .va-em-cell[data-affected="true"]{background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper));color:var(--va-accent)}
.va-event-metric-matrix .va-em-sumcell{background:color-mix(in srgb,var(--va-soft) 42%,var(--va-paper));color:var(--va-ink);font-size:12px;font-weight:750}
.va-event-metric-matrix .va-em-event{display:flex;flex-direction:column;justify-content:center;gap:1px;min-width:0;min-height:0;overflow:hidden;padding:2px 6px 2px 8px;border-left:2px solid transparent;border-radius:0 3px 3px 0;background:color-mix(in srgb,var(--va-paper) 74%,var(--va-soft))}
.va-event-metric-matrix .va-em-event[data-placeholder="true"]{border-left-color:color-mix(in srgb,var(--va-rule) 36%,var(--va-paper));background:transparent}
.va-event-metric-matrix .va-em-eventrow[data-event-active="true"] .va-em-event{border-left-color:var(--va-accent)}
.va-event-metric-matrix .va-em-eventrow[data-event-state="pending"] .va-em-ghost{opacity:.55}
.va-event-metric-matrix .va-em-ghost{display:block;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--va-muted);font-size:9.5px;line-height:1.3}
.va-event-metric-matrix .va-em-event-head{display:flex;align-items:center;gap:4px;min-width:0;overflow:hidden;white-space:nowrap}
.va-event-metric-matrix .va-em-event-head .va-icon{flex:none;display:block}
.va-event-metric-matrix .va-em-event-title{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-ink);font-size:11.5px;font-weight:700;line-height:1.25}
.va-event-metric-matrix .va-em-event-text{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--va-muted);font-size:9.5px;line-height:1.3}
.va-event-metric-matrix .va-em-badge{flex:none;padding:0 4px;border:1px solid color-mix(in srgb,var(--va-highlight,var(--va-accent)) 70%,var(--va-paper));border-radius:2px;background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 26%,var(--va-paper));color:var(--va-ink);font:750 8.5px/1.4 var(--va-em-sans);white-space:nowrap}
.va-event-metric-matrix .va-em-foot{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;height:16px;min-width:0;color:var(--va-muted);font-size:10px;line-height:1.3;white-space:nowrap}
.va-event-metric-matrix .va-em-status{min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.va-event-metric-matrix .va-em-hint{flex:none;font-size:9.5px}
</style>`;

export function render(scene, context) {
  const rawEvents = Array.isArray(scene?.items) ? scene.items.slice(0, 8) : [];
  if (!rawEvents.length) return '';

  const eventBase = rawEvents.map((value, index) => {
    const event = value && typeof value === 'object' ? value : {title: txt(value)};
    const title = txt(event.title).trim() || '事件 ' + (index + 1);
    const kind = txt(event.kind ?? event.type ?? event.mode).trim().toLowerCase();
    const withdraw = event.withdraw === true || WITHDRAW_WORDS.includes(kind) || /撤回|撤销/.test(title);
    const rawEffects = event.effects ?? event.metrics ?? event.impacts;
    const entries = [];
    const add = (name, delta) => {
      const clean = txt(name).trim();
      if (!clean) return;
      let parsed = null;
      if (delta !== null && delta !== undefined) {
        const candidate = Number(delta);
        if (Number.isFinite(candidate)) parsed = candidate;
      }
      entries.push({name: clean, delta: parsed});
    };
    if (Array.isArray(rawEffects)) {
      rawEffects.forEach(effect => {
        if (typeof effect === 'string') add(effect, null);
        else if (effect && typeof effect === 'object') {
          add(effect.metric ?? effect.name ?? effect.key ?? effect.label ?? effect.title ?? effect.id,
            effect.delta ?? effect.value ?? effect.change ?? effect.amount);
        }
      });
    } else if (rawEffects && typeof rawEffects === 'object') {
      Object.entries(rawEffects).forEach(([name, value]) => {
        if (value && typeof value === 'object') add(name, value.delta ?? value.value ?? value.change ?? value.amount);
        else add(name, value);
      });
    } else if (typeof rawEffects === 'string') {
      add(rawEffects, null);
    }
    return {raw: event, title, text: txt(event.text), withdraw, entries};
  });

  const metricSource = Array.isArray(scene?.metrics) ? scene.metrics : Array.isArray(scene?.columns) ? scene.columns : [];
  let labels = [];
  if (metricSource.length) {
    labels = metricSource.slice(0, 8).map((value, index) => metricLabel(value, '指标 ' + (index + 1)));
  } else {
    const seen = new Set();
    eventBase.forEach(event => event.entries.forEach(entry => {
      if (!seen.has(entry.name) && labels.length < 8) {
        seen.add(entry.name);
        labels.push(entry.name);
      }
    }));
  }
  labels = labels.filter((label, index) => label && labels.indexOf(label) === index);
  if (!labels.length) return '';
  const labelIndex = new Map(labels.map((label, index) => [label, index]));

  const plans = eventBase.map(event => {
    const effects = new Map();
    event.entries.forEach(entry => {
      const index = labelIndex.get(entry.name);
      if (index === undefined) return;
      const rawDelta = entry.delta === null ? 1 : entry.delta;
      const delta = Math.round(clamp(rawDelta, -99, 99) * 100) / 100;
      if (!delta) return;
      effects.set(index, (effects.get(index) || 0) + delta);
    });
    const clean = new Map();
    effects.forEach((value, index) => {
      const delta = Math.round(clamp(value, -99, 99) * 100) / 100;
      if (delta) clean.set(index, delta);
    });
    return {title: event.title, text: event.text, withdraw: event.withdraw, raw: event.raw, effects: clean};
  });

  const count = plans.length;
  const duration = durationOf(scene, context);
  const time = clamp(num(context?.time, 0), 0, duration);
  const start = duration * .06;
  const span = duration * .9;
  const step = span / count;
  const startAt = index => start + index * step;
  const finish = start + span;
  const applyFrac = .42;
  const done = time >= finish;
  let active = -1;
  for (let index = 0; index < count; index++) if (time >= startAt(index)) active = index;
  const local = active >= 0 ? clamp((time - startAt(active)) / Math.max(step, 1e-6)) : 0;
  const appliedCount = done ? count : active < 0 ? 0 : active + (local >= applyFrac - 1e-9 ? 1 : 0);
  const phase = done ? 'done' : active < 0 ? 'waiting' : local < applyFrac ? 'revealing' : 'applying';

  for (let index = 0; index < count; index++) cueSpan(context, duration, startAt(index), step);
  cueSpan(context, duration, finish, duration - finish);

  const hotEvent = active >= 0 && !done && appliedCount > active ? active : -1;
  const hotMix = Math.round(22 - 8 * clamp((local - applyFrac) / (1 - applyFrac)));
  const appliedInterventions = plans.slice(0, appliedCount).filter(plan => plan.withdraw).length;
  const totals = labels.map((_, metricIndex) => {
    let sum = 0;
    for (let index = 0; index < appliedCount; index++) sum += plans[index].effects.get(metricIndex) || 0;
    return Math.round(clamp(sum, -9999, 9999) * 100) / 100;
  });

  const gridStyle = 'grid-template-columns:minmax(0,1.7fr) repeat(' + labels.length + ',minmax(0,1fr))';
  const headerHtml = '<div class="va-em-row va-em-headrow" style="' + gridStyle + '" role="row">' +
    '<div class="va-em-colhead va-em-first" role="columnheader">事件 ↓ / 指标 →</div>' +
    labels.map((label, index) => '<div class="va-em-colhead" role="columnheader" data-metric-index="' + index +
      '" title="' + esc(label) + '">' + esc(label) + '</div>').join('') + '</div>';
  const sumHtml = '<div class="va-em-row va-em-sumrow" style="' + gridStyle + '" role="row" data-summary="true">' +
    '<div class="va-em-sumlabel" role="rowheader">Σ 累计</div>' +
    labels.map((label, index) => {
      const hot = hotEvent >= 0 && plans[hotEvent].effects.has(index);
      const changed = appliedCount > 0 && plans.slice(0, appliedCount).some(plan => plan.effects.has(index));
      const style = hot ? ' style="background:color-mix(in srgb,var(--va-accent) ' + (hotMix + 4) + '%,var(--va-paper));color:var(--va-accent)"' : '';
      return '<div class="va-em-cell va-em-sumcell" role="cell" data-metric-index="' + index + '" data-total="' + round(totals[index]) +
        '" data-hot="' + hot + '" data-changed="' + changed + '"' + style + ' title="' + esc(label + ' 累计 ' + fmtSigned(totals[index])) + '">' +
        esc(fmtSigned(totals[index])) + '</div>';
    }).join('') + '</div>';

  const rowsHtml = plans.map((plan, index) => {
    const revealed = done || index <= active;
    const applied = index < appliedCount;
    const isActive = index === active && !done;
    const isHotRow = index === hotEvent;
    const state = !revealed ? 'pending' : applied ? 'applied' : 'revealing';
    let revealStyle = '';
    if (revealed && isActive && !applied) {
      const eased = 1 - (1 - clamp(local / applyFrac)) ** 3;
      revealStyle = ' style="opacity:' + round(.2 + .8 * eased) + ';transform:translateY(' + round((1 - eased) * 4) + 'px)"';
    }
    const eventCell = revealed
      ? '<div class="va-em-event"' + revealStyle + '><div class="va-em-event-head">' + itemIcon(plan.raw, {size: 12}) +
        '<span class="va-em-event-title" title="' + esc(plan.title) + '">' + esc(plan.title) + '</span>' +
        (plan.withdraw ? '<span class="va-em-badge">介入+1</span>' : '') + '</div>' +
        (plan.text ? '<div class="va-em-event-text">' + esc(plan.text) + '</div>' : '') + '</div>'
      : '<div class="va-em-event" data-placeholder="true"><span class="va-em-ghost">待记录 · 事件 ' + (index + 1) + '</span></div>';
    const cells = labels.map((label, metricIndex) => {
      const has = plan.effects.has(metricIndex);
      if (!applied) {
        return '<div class="va-em-cell" role="cell" data-metric-index="' + metricIndex + '" data-affected="false" data-hot="false">' +
          (revealed ? '·' : '') + '</div>';
      }
      const delta = plan.effects.get(metricIndex) || 0;
      const hot = isHotRow && has;
      const style = hot ? ' style="background:color-mix(in srgb,var(--va-accent) ' + hotMix + '%,var(--va-paper));color:var(--va-accent)"' : '';
      return '<div class="va-em-cell" role="cell" data-metric-index="' + metricIndex + '" data-affected="' + has + '" data-hot="' + hot +
        '" data-delta="' + round(delta) + '"' + style + ' title="' + esc(label + ' ' + fmtSigned(delta)) + '">' + (has ? esc(fmtSigned(delta)) : '·') + '</div>';
    }).join('');
    return '<div class="va-em-row va-em-eventrow" role="row" data-event-index="' + index + '" data-event-state="' + state +
      '" data-event-withdraw="' + plan.withdraw + '" data-event-active="' + isActive + '" style="' + gridStyle + '">' + eventCell + cells + '</div>';
  }).join('');

  const matrixHtml = '<div class="va-em-matrix" role="table" aria-label="事件×指标累计矩阵" data-row-count="' + count + '" data-col-count="' + labels.length + '">' +
    headerHtml + sumHtml + rowsHtml + '</div>';

  let status;
  if (phase === 'waiting') status = '等待第一个事件 · 每次只写回受影响的指标格';
  else if (phase === 'revealing') status = '事件 ' + (active + 1) + ' 发生：' + plans[active].title;
  else if (phase === 'applying') status = '写回 ' + plans[active].effects.size + ' 个指标格 · 其他格保持不变' +
    (plans[active].withdraw ? ' · 介入 +1' : '');
  else status = '历程结束 · 事件与指标已同步写回 · 介入 ' + appliedInterventions + ' 次';

  return css + '<div class="va-event-metric-matrix" data-event-metric-phase="' + phase + '" data-event-index="' + active +
    '" data-event-count="' + count + '" data-applied="' + appliedCount + '" data-interventions="' + appliedInterventions +
    '" data-metric-count="' + labels.length + '" role="group" aria-label="事件写回指标矩阵">' +
    '<div class="va-em-head"><span class="va-em-eyebrow">EVENT → METRIC MATRIX<i>模拟</i></span>' +
    '<span class="va-em-progress">事件 <b data-applied="' + appliedCount + '">' + appliedCount + '</b> / ' + count +
    ' · 介入 <b>' + appliedInterventions + '</b></span></div>' +
    matrixHtml +
    '<div class="va-em-foot"><span class="va-em-status">' + esc(status) + '</span><span class="va-em-hint">撤回类事件 → 介入+1</span></div>' +
    '</div>';
}
