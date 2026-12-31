import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// wake-cycle-timeline: 2–6 strictly alternating run / asleep segments drawn as
// one proportional timeline. Segment widths follow their durations; each run
// that follows an asleep segment is marked as an event-triggered wake-up.
const defaults = Object.freeze({
  unit: 's',
  runLabel: 'Run',
  asleepLabel: 'Asleep',
  zeroLabel: '0 token',
  wakeLabel: '事件唤醒'
});

function number(value) {
  if (!Number.isFinite(value)) return '0';
  return Number.isInteger(value) ? String(value) : String(round(value));
}

const css = `<style>
.va-wake{--va-wk-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-wk-cols:1fr 1fr;display:flex;flex-direction:column;gap:8px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-wk-sans);text-align:left}
.va-wake *{box-sizing:border-box}
.va-wake .va-wk-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:14px;min-width:0;min-height:18px}
.va-wake .va-wk-kicker{flex:none;color:var(--va-accent);font-size:11.5px;font-weight:750;line-height:1.3;letter-spacing:.05em;white-space:nowrap}
.va-wake .va-wk-sum{min-width:0;color:var(--va-muted);font-size:11.5px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.va-wake .va-wk-sum b{color:var(--va-ink);font-weight:750}
.va-wake .va-wk-sum i{font-style:normal;color:var(--va-rule);margin:0 4px}
.va-wake .va-wk-band{display:grid;grid-template-columns:var(--va-wk-cols);gap:0;flex:1 1 auto;min-width:0;min-height:0;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 52%,var(--va-paper));border-radius:7px;background:var(--va-paper)}
.va-wake .va-wk-seg{position:relative;display:flex;flex-direction:column;gap:4px;min-width:0;min-height:0;padding:10px 11px 12px;overflow:hidden;border-right:1px solid var(--va-paper);background:var(--va-paper);color:var(--va-ink)}
.va-wake .va-wk-seg:last-child{border-right:0}
.va-wake .va-wk-seg[data-segment-state="run"]{border-top:3px solid var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 8%,var(--va-paper))}
.va-wake .va-wk-seg[data-segment-state="asleep"]{border-top:3px dashed color-mix(in srgb,var(--va-rule) 70%,var(--va-muted));background:color-mix(in srgb,var(--va-soft) 62%,var(--va-paper))}
.va-wake .va-wk-seg[data-phase="pending"]{opacity:.58}
.va-wake .va-wk-seg[data-phase="current"]{background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 30%,var(--va-paper));box-shadow:inset 0 0 0 1.5px var(--va-accent)}
.va-wake .va-wk-seg[data-phase="past"]{opacity:.94}
.va-wake .va-wk-seg-top{display:flex;align-items:baseline;justify-content:space-between;gap:6px;min-width:0;white-space:nowrap}
.va-wake .va-wk-state{display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:10.5px;font-weight:750;line-height:1.25;letter-spacing:.07em;text-transform:uppercase}
.va-wake .va-wk-state .va-icon{flex:none;display:block}
.va-wake .va-wk-state>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-wake .va-wk-seg[data-segment-state="run"] .va-wk-state{color:var(--va-secondary)}
.va-wake .va-wk-seg[data-segment-state="asleep"] .va-wk-state{color:var(--va-muted)}
.va-wake .va-wk-dur{flex:none;color:var(--va-muted);font:650 11px/1.25 var(--va-wk-mono,ui-monospace,monospace);font-variant-numeric:tabular-nums}
.va-wake .va-wk-title{display:-webkit-box;min-width:0;overflow:hidden;color:var(--va-ink);font-size:13.5px;font-weight:750;line-height:1.26;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-wake .va-wk-seg[data-phase="current"] .va-wk-title{color:var(--va-accent)}
.va-wake .va-wk-note{display:-webkit-box;min-width:0;overflow:hidden;color:var(--va-muted);font-size:11px;font-weight:400;line-height:1.35;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-wake .va-wk-zero{color:var(--va-muted);font-weight:750}
.va-wake .va-wk-fill{position:absolute;left:0;bottom:0;display:block;height:4px;background:var(--va-accent);opacity:.85}
.va-wake .va-wk-flags{display:grid;grid-template-columns:var(--va-wk-cols);gap:0;flex:none;min-width:0;height:46px}
.va-wake .va-wk-flagcell{position:relative;min-width:0}
.va-wake .va-wk-flag{position:absolute;left:0;top:0;display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}
.va-wake .va-wk-flag i{display:block;flex:none;width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:8px solid var(--va-accent)}
.va-wake .va-wk-flag b{padding:2px 6px;border:1px solid color-mix(in srgb,var(--va-accent) 55%,var(--va-paper));border-radius:2px;background:color-mix(in srgb,var(--va-paper) 86%,var(--va-highlight,var(--va-soft)));color:var(--va-accent);font-size:10.5px;font-weight:750;line-height:1.25}
.va-wake .va-wk-foot{display:flex;flex:none;align-items:center;gap:16px;min-width:0;min-height:16px;color:var(--va-muted);font-size:11px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden}
.va-wake .va-wk-key{display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-wake .va-wk-key i{display:block;flex:none;width:14px;height:8px;border-radius:2px}
.va-wake .va-wk-key i.run{background:var(--va-secondary)}
.va-wake .va-wk-key i.asleep{background:var(--va-soft);border:1px dashed color-mix(in srgb,var(--va-rule) 70%,var(--va-muted))}
.va-wake .va-wk-end{margin-left:auto;flex:none;color:var(--va-muted)}
</style>`;

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const count = items.length;
  if (count < 2) return '';
  const duration = scene.duration;
  const unit = scene.unit ?? defaults.unit;
  const runLabel = scene.runLabel || defaults.runLabel;
  const asleepLabel = scene.asleepLabel || defaults.asleepLabel;
  const zeroLabel = scene.zeroLabel || defaults.zeroLabel;
  const wakeLabel = scene.wakeLabel || defaults.wakeLabel;
  const values = items.map(item => Math.max(0, Number(item.value) || 0));
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  let cumulative = 0;
  const starts = [];
  const cues = items.map((item, index) => {
    const start = duration * cumulative / total;
    starts.push(start);
    cumulative += values[index];
    const end = duration * Math.min(1, cumulative / total);
    return context.cue({at: start, duration: Math.max(.001, Math.min(end - start, duration - start)), preset: 'none'});
  });
  let active = 0;
  starts.forEach((start, index) => { if (context.time >= start) active = index; });
  const phase = context.time >= duration - 1e-6 ? 'done' : 'running';
  const fillFor = index => {
    if (index < active) return 1;
    if (index > active) return 0;
    return phase === 'done' ? 1 : clamp(cues[index].progress);
  };

  let runTotal = 0, asleepTotal = 0;
  items.forEach((item, index) => {
    if (item.state === 'run') runTotal += values[index]; else asleepTotal += values[index];
  });
  let wakeCount = 0;
  items.forEach((item, index) => {
    if (index > 0 && item.state === 'run' && items[index - 1]?.state === 'asleep') wakeCount++;
  });
  const columns = items.map((_, index) => 'minmax(100px, ' + round(Math.max(.01, values[index])) + 'fr)').join(' ');

  const segments = items.map((item, index) => {
    const state = item.state === 'run' ? 'run' : 'asleep';
    const statePhase = index < active ? 'past' : index === active ? 'current' : 'pending';
    const fill = fillFor(index);
    const note = (state === 'asleep' ? '<b class="va-wk-zero">' + esc(zeroLabel) + '</b>' + (item.text ? ' · ' : '') : '') + esc(item.text || '');
    return '<div class="va-wk-seg" data-wake-index="' + index + '" data-segment-state="' + state + '" data-phase="' + statePhase +
      '" data-fill="' + round(fill) + '">' +
      '<div class="va-wk-seg-top"><span class="va-wk-state">' + itemIcon(item, {size: 12}) + '<span>' + esc(state === 'run' ? runLabel : asleepLabel) + '</span></span>' +
      '<span class="va-wk-dur">' + number(values[index]) + esc(unit) + '</span></div>' +
      '<strong class="va-wk-title">' + esc(item.title) + '</strong>' +
      '<span class="va-wk-note">' + note + '</span>' +
      '<i class="va-wk-fill" aria-hidden="true" style="width:' + round(fill * 100) + '%"></i></div>';
  }).join('');

  const flags = items.map((item, index) => {
    const wake = index > 0 && item.state === 'run' && items[index - 1]?.state === 'asleep';
    if (!wake) return '<div class="va-wk-flagcell" aria-hidden="true"></div>';
    const reveal = index < active ? 1 : index > active ? 0 : phase === 'done' ? 1 : clamp(cues[index].progress);
    return '<div class="va-wk-flagcell" data-wake-flag="' + index + '" data-revealed="' + (reveal > 0) + '">' +
      '<span class="va-wk-flag" style="opacity:' + round(reveal) + '"><i aria-hidden="true"></i><b>' + esc(wakeLabel) + '</b></span></div>';
  }).join('');

  return css + '<div class="va-wake" data-wake-phase="' + phase + '" data-wake-count="' + wakeCount +
    '" data-run-total="' + round(runTotal) + '" data-asleep-total="' + round(asleepTotal) +
    '" data-segment-count="' + count + '" style="--va-wk-cols:' + columns + '" role="group" aria-label="Run 与 Asleep 交替时间轴">' +
    '<div class="va-wk-head"><span class="va-wk-kicker">' + esc(runLabel) + ' / ' + esc(asleepLabel) + ' 时间轴</span>' +
    '<span class="va-wk-sum" title="' + esc(runLabel + ' ' + number(runTotal) + unit + ' · ' + asleepLabel + ' ' + number(asleepTotal) + unit + ' · ' + wakeLabel + ' ×' + wakeCount) + '">' +
    '<b>' + esc(runLabel) + '</b> ' + number(runTotal) + esc(unit) +
    '<i>·</i><b>' + esc(asleepLabel) + '</b> ' + number(asleepTotal) + esc(unit) +
    '<i>·</i><b>' + esc(wakeLabel) + '</b> ×' + wakeCount + '</span></div>' +
    '<div class="va-wk-band">' + segments + '</div>' +
    '<div class="va-wk-flags">' + flags + '</div>' +
    '<div class="va-wk-foot"><span class="va-wk-key"><i class="run" aria-hidden="true"></i>' + esc(runLabel) + '</span>' +
    '<span class="va-wk-key"><i class="asleep" aria-hidden="true"></i>' + esc(asleepLabel) + ' · ' + esc(zeroLabel) + '</span>' +
    '<span class="va-wk-end">' + (phase === 'done' ? '时间轴完成' : '按时间推进') + '</span></div>' +
    '</div>';
}
