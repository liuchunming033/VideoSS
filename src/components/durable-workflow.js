import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// durable-workflow: a run reaches a checkpoint, crashes, then resumes from the
// saved step instead of starting over. One instruction per step; prefix kept.
export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const n = items.length;
  if (n < 3) return '';
  const checkpoint = Number.isInteger(scene.checkpoint) ? scene.checkpoint : Math.max(1, Math.floor(n / 2));
  const d = scene.duration;
  const crashAt = round(d * .48), resumeAt = round(d * .62), finishAt = round(d * .94);
  context.cue({at: 0, duration: .01, preset: 'none'});
  context.cue({at: crashAt, duration: .1, preset: 'none'});
  context.cue({at: resumeAt, duration: round(finishAt - resumeAt), preset: 'none'});
  let phase = 'running', done = 0;
  if (context.time < crashAt) { phase = 'running'; done = Math.floor(clamp(context.time / crashAt) * checkpoint); }
  else if (context.time < resumeAt) { phase = 'crashed'; done = checkpoint; }
  else { phase = context.time >= finishAt ? 'done' : 'resuming'; done = checkpoint + Math.floor(clamp((context.time - resumeAt) / (finishAt - resumeAt)) * (n - checkpoint)); }
  done = Math.min(n, done);
  const rows = items.map((x, i) => {
    let state = 'pending';
    if (phase === 'crashed') state = i < checkpoint ? 'retained' : i === checkpoint ? 'failed' : 'pending';
    else if (phase === 'resuming') state = i < checkpoint ? 'retained' : i < done ? 'done' : i === done ? 'active' : 'pending';
    else if (phase === 'done') state = i < checkpoint ? 'retained' : 'done';
    else state = i < done ? 'done' : i === done ? 'active' : 'pending';
    const labels = {pending: '待执行', active: '重跑中', done: '完成', retained: '已保留', failed: '中断'};
    return '<div class="va-dw-step" data-step-index="' + i + '" data-step-state="' + state + '">' +
      '<span class="va-dw-num">' + String(i + 1).padStart(2, '0') + '</span>' + itemIcon(x, {size: 13}) +
      '<strong>' + esc(x.title) + '</strong>' + (x.text ? '<span class="va-dw-text">' + esc(x.text) + '</span>' : '') +
      '<span class="va-dw-state">' + labels[state] + '</span></div>';
  }).join('');
  const phaseLabel = phase === 'running' ? '执行中' : phase === 'crashed' ? '运行中断 · 等待恢复' : phase === 'resuming' ? '从检查点续跑' : '完成 · 已续跑';
  return '<style>' +
    '.va-durable-workflow{display:flex;flex-direction:column;gap:9px;flex:none;height:300px;max-height:100%;min-width:0;padding:12px 14px 11px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}.va-durable-workflow *{box-sizing:border-box}' +
    '.va-durable-workflow .va-dw-head{display:flex;flex:none;justify-content:space-between;gap:10px;align-items:baseline}.va-durable-workflow .va-dw-eyebrow{color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em}.va-durable-workflow .va-dw-phase{color:var(--va-muted);font-size:11px;font-weight:650}.va-durable-workflow[data-workflow-phase="crashed"] .va-dw-phase{color:var(--va-accent)}.va-durable-workflow[data-workflow-phase="done"] .va-dw-phase{color:var(--va-secondary)}' +
    '.va-durable-workflow .va-dw-steps{display:grid;flex:1;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;min-height:0}.va-durable-workflow .va-dw-step{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0;min-height:0;padding:7px 7px;border-top:3px solid color-mix(in srgb,var(--va-rule) 52%,var(--va-paper));border-radius:3px;background:var(--va-paper);overflow:hidden}.va-durable-workflow .va-dw-num{color:var(--va-muted);font:650 9.5px/1.2 ui-monospace,monospace}.va-durable-workflow .va-dw-step strong{font-size:12px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}.va-durable-workflow .va-dw-text{font-size:10.5px;color:var(--va-muted);line-height:1.3;overflow-wrap:anywhere}.va-durable-workflow .va-dw-state{margin-top:auto;padding:1px 5px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:9.5px;font-weight:700;line-height:1.25;white-space:nowrap}' +
    '.va-durable-workflow .va-dw-step[data-step-state="done"]{border-top-color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 7%,var(--va-paper))}.va-durable-workflow .va-dw-step[data-step-state="retained"]{border-top-color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 10%,var(--va-paper))}.va-durable-workflow .va-dw-step[data-step-state="active"]{border-top-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}.va-durable-workflow .va-dw-step[data-step-state="failed"]{border-top-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 14%,var(--va-paper))}.va-durable-workflow .va-dw-step[data-step-state="failed"] .va-dw-state,.va-durable-workflow .va-dw-step[data-step-state="active"] .va-dw-state{color:var(--va-accent);border-color:var(--va-accent)}.va-durable-workflow .va-dw-step[data-step-state="retained"] .va-dw-state,.va-durable-workflow .va-dw-step[data-step-state="done"] .va-dw-state{color:var(--va-secondary);border-color:color-mix(in srgb,var(--va-secondary) 50%,var(--va-paper))}' +
    '.va-durable-workflow .va-dw-foot{display:flex;flex:none;align-items:center;gap:9px;padding:6px 9px;border:1px dashed color-mix(in srgb,var(--va-rule) 70%,var(--va-paper));border-radius:4px;color:var(--va-muted);font-size:11px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.va-durable-workflow[data-workflow-phase="crashed"] .va-dw-foot{border-color:var(--va-accent);color:var(--va-accent)}.va-durable-workflow .va-dw-foot b{color:var(--va-ink);font-weight:750}' +
    '</style>' +
    '<div class="va-durable-workflow" data-workflow-phase="' + phase + '" data-checkpoint="' + checkpoint + '" data-step-count="' + n + '" data-done-count="' + done + '" role="group" aria-label="持久执行、挂起与续跑">' +
    '<div class="va-dw-head"><span class="va-dw-eyebrow">DURABLE WORKFLOW</span><span class="va-dw-phase">' + phaseLabel + '</span></div>' +
    '<div class="va-dw-steps">' + rows + '</div>' +
    '<div class="va-dw-foot"><span data-foot-kind="' + phase + '">' + (phase === 'crashed' ? '中断发生在第 ' + (checkpoint + 1) + ' 步；已保存前 ' + checkpoint + ' 步' : phase === 'resuming' ? '从第 ' + (checkpoint + 1) + ' 步续跑' : phase === 'done' ? '恢复完成' : '执行至存档点') + '</span><span>保留 <b>' + checkpoint + '</b> 步 · 重跑 <b>' + Math.max(0, n - checkpoint) + '</b> 步</span></div></div>';
}
