import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// trajectory-filter: every row is one Agent trajectory compressed into a strip
// of two-kind cells (think / act). A verifier checks rows one at a time: passing
// rows enter the next stage, failing rows expand down to the failing step.
function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const easeOut = p => 1 - (1 - clamp(p)) ** 3;
const kindOf = value => value === 'think' ? 'think' : 'act';
const kindLabel = kind => kind === 'think' ? '思考' : '行动';

function classify(raw, index) {
  const key = String(raw ?? '').trim().toLowerCase();
  if (!key) return index % 2 === 0 ? 'think' : 'act';
  if (key === 't' || /think|thought|reason|plan|reflect|思考|推理|规划|反思/.test(key)) return 'think';
  return 'act';
}

function readSteps(row) {
  const raw = Array.isArray(row.steps) ? row.steps.slice(0, 24) : [];
  if (!raw.length) {
    // Missing steps still render a compact, neutral strip of four cells.
    return Array.from({length: 4}, (_, index) => ({
      kind: index % 2 === 0 ? 'think' : 'act',
      label: '',
      error: false
    }));
  }
  return raw.map((step, index) => {
    if (typeof step === 'string') {
      return {kind: classify(step, index), label: step, error: false};
    }
    if (step && typeof step === 'object') {
      const label = step.label ?? step.title ?? step.text ?? '';
      return {
        kind: classify(step.kind ?? step.type, index),
        label: String(label),
        error: step.error === true || step.fail === true || step.failed === true
      };
    }
    return {kind: classify('', index), label: '', error: false};
  });
}

const css = `<style>
.va-trajectory-filter{--va-tf-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-tf-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:6px;flex:none;height:300px;max-height:100%;min-width:0;padding:10px 14px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:var(--va-tf-sans);text-align:left}
.va-trajectory-filter *{box-sizing:border-box}
.va-trajectory-filter .va-tf-head{display:flex;flex:none;align-items:center;justify-content:space-between;gap:10px;min-height:15px}
.va-trajectory-filter .va-tf-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em;white-space:nowrap}
.va-trajectory-filter .va-tf-head-right{display:flex;align-items:center;gap:12px;min-width:0;white-space:nowrap}
.va-trajectory-filter .va-tf-legend{display:flex;align-items:center;gap:8px;color:var(--va-muted);font-size:10px;font-weight:650}
.va-trajectory-filter .va-tf-legend span{display:inline-flex;align-items:center;gap:4px}
.va-trajectory-filter .va-tf-legend i{display:block;width:9px;height:9px;border-radius:2px}
.va-trajectory-filter .va-tf-legend i.think{background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 80%,var(--va-paper))}
.va-trajectory-filter .va-tf-legend i.act{background:color-mix(in srgb,var(--va-accent) 74%,var(--va-paper))}
.va-trajectory-filter .va-tf-tally{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:10.5px;font-weight:650;font-variant-numeric:tabular-nums}
.va-trajectory-filter .va-tf-rows{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-height:0;overflow:hidden}
.va-trajectory-filter .va-tf-row{display:flex;flex-direction:column;justify-content:center;flex:1 1 auto;min-width:0;padding:3px 8px;border-left:3px solid color-mix(in srgb,var(--va-rule) 35%,var(--va-paper));border-radius:0 4px 4px 0;background:var(--va-paper);overflow:hidden}
.va-trajectory-filter .va-tf-row[data-row-state="verifying"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 6%,var(--va-paper))}
.va-trajectory-filter .va-tf-row[data-row-state="passed"]{border-left-color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 7%,var(--va-paper))}
.va-trajectory-filter .va-tf-row[data-row-state="failed"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-trajectory-filter .va-tf-row-head{display:grid;grid-template-columns:minmax(96px,132px) minmax(0,1fr) 118px;align-items:center;gap:9px;min-width:0}
.va-trajectory-filter .va-tf-copy{display:flex;align-items:center;gap:5px;min-width:0}
.va-trajectory-filter .va-tf-ord{flex:none;color:var(--va-muted);font:650 9.5px/1.2 var(--va-tf-mono);font-variant-numeric:tabular-nums}
.va-trajectory-filter .va-tf-names{display:flex;flex-direction:column;gap:1px;min-width:0}
.va-trajectory-filter .va-tf-title{display:flex;align-items:center;gap:3px;min-width:0;color:var(--va-ink);font-size:12px;font-weight:700;line-height:1.3;white-space:nowrap;overflow:hidden}
.va-trajectory-filter .va-tf-title .va-icon{flex:none;display:block}
.va-trajectory-filter .va-tf-title span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-trajectory-filter .va-tf-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:10px;font-weight:400;line-height:1.3}
.va-trajectory-filter[data-count="4"] .va-tf-text,.va-trajectory-filter[data-count="5"] .va-tf-text{display:none}
.va-trajectory-filter .va-tf-bar{display:grid;gap:2px;align-items:center;min-width:0;height:14px}
.va-trajectory-filter .va-tf-cell{display:block;height:12px;min-width:2px;border-radius:2px;background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 80%,var(--va-paper))}
.va-trajectory-filter .va-tf-cell[data-step-kind="act"]{background:color-mix(in srgb,var(--va-accent) 74%,var(--va-paper))}
.va-trajectory-filter .va-tf-row[data-row-state="failed"] .va-tf-cell[data-step-error="true"]{position:relative;z-index:1;box-shadow:0 0 0 1px var(--va-paper),0 0 0 3px var(--va-accent)}
.va-trajectory-filter .va-tf-verdict{display:flex;align-items:center;gap:4px;min-width:0;color:var(--va-muted);font-size:10px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-trajectory-filter .va-tf-verdict[data-verdict="verifying"]{color:var(--va-ink)}
.va-trajectory-filter .va-tf-verdict[data-verdict="pass"]{color:var(--va-secondary)}
.va-trajectory-filter .va-tf-verdict[data-verdict="fail"]{color:var(--va-accent)}
.va-trajectory-filter .va-tf-vdot{flex:none;display:block;width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.45}
.va-trajectory-filter .va-tf-verdict[data-verdict="verifying"] .va-tf-vdot{opacity:1;box-shadow:0 0 0 3px color-mix(in srgb,var(--va-accent) 22%,transparent)}
.va-trajectory-filter .va-tf-expand{display:grid;grid-template-columns:minmax(96px,132px) minmax(0,1fr) 118px;gap:9px;min-width:0}
.va-trajectory-filter .va-tf-expand-body{min-width:0;overflow:hidden}
.va-trajectory-filter .va-tf-detail{display:flex;align-items:center;gap:5px;min-width:0;height:100%;padding:2px 0 1px;color:var(--va-muted);font-size:10px;line-height:1.3;white-space:nowrap;overflow:hidden}
.va-trajectory-filter .va-tf-detail b{flex:none;color:var(--va-accent);font-weight:750}
.va-trajectory-filter .va-tf-detail-kind{flex:none;padding:0 4px;border:1px solid color-mix(in srgb,var(--va-rule) 45%,var(--va-paper));border-radius:2px;font-size:9px;font-weight:700;line-height:1.35}
.va-trajectory-filter .va-tf-detail-text{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-trajectory-filter .va-tf-next{display:flex;flex:none;align-items:center;gap:6px;min-width:0;min-height:26px;padding:3px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:4px;background:var(--va-paper);overflow:hidden}
.va-trajectory-filter .va-tf-next-label{flex:none;color:var(--va-accent);font-size:10px;font-weight:750;letter-spacing:.05em;white-space:nowrap}
.va-trajectory-filter .va-tf-next-arrow{flex:none;color:var(--va-muted);font-size:12px;line-height:1}
.va-trajectory-filter .va-tf-next-chips{display:flex;align-items:center;gap:4px;min-width:0;overflow:hidden}
.va-trajectory-filter .va-tf-chip{flex:none;display:inline-block;max-width:112px;padding:1px 6px;border:1px solid color-mix(in srgb,var(--va-secondary) 45%,var(--va-paper));border-radius:2px;background:color-mix(in srgb,var(--va-secondary) 7%,var(--va-paper));color:var(--va-ink);font:650 10px/1.4 var(--va-tf-sans);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-trajectory-filter .va-tf-next-empty{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:10.5px;white-space:nowrap}
.va-trajectory-filter .va-tf-next-count{margin-left:auto;flex:none;color:var(--va-muted);font:650 10px/1.2 var(--va-tf-mono);font-variant-numeric:tabular-nums;white-space:nowrap}
</style>`;

export function render(scene, context) {
  const duration = num(scene.duration, 0);
  if (!(duration > 0)) return '';
  const source = Array.isArray(scene.items) && scene.items.length ? scene.items
    : Array.isArray(scene.rows) ? scene.rows : [];
  const rows = source.slice(0, 5).map((raw, index) => {
    const row = Array.isArray(raw) ? {title: '轨迹 ' + (index + 1), steps: raw, pass: false}
      : raw && typeof raw === 'object' ? raw : {title: String(raw ?? ('轨迹 ' + (index + 1)))};
    const steps = readSteps(row);
    const pass = row.pass === true;
    let failAt = steps.findIndex(step => step.error);
    if (failAt < 0) {
      if (row.failAt !== undefined) failAt = clamp(Math.round(num(row.failAt, steps.length - 1)), 0, steps.length - 1);
      else failAt = steps.length - 1;
    }
    return {
      title: String(row.title ?? ('轨迹 ' + (index + 1))),
      text: row.text === undefined || row.text === null ? '' : String(row.text),
      pass,
      failAt: clamp(failAt, 0, steps.length - 1),
      steps,
      icon: row.icon
    };
  });
  const count = rows.length;
  if (!count) return '';

  const verifyStart = duration * 0.22;
  const verifySpan = duration * 0.64;
  const rowSpan = verifySpan / count;
  const starts = rows.map((_, index) => verifyStart + index * rowSpan);
  const verdicts = starts.map(start => start + rowSpan * 0.62);
  const lastVerdict = verdicts[verdicts.length - 1];
  const settle = Math.min(0.45, rowSpan * 0.35);
  const time = clamp(num(context && context.time, 0), 0, duration);
  const cue = at => {
    const start = round(clamp(at, 0, Math.max(0, duration - 0.001)));
    context.cue({at: start, duration: Math.min(0.2, Math.max(1e-6, duration - start)), preset: 'none'});
  };
  cue(0);
  cue(verifyStart);
  rows.forEach((_, index) => { cue(starts[index]); cue(verdicts[index]); });

  const phase = time < verifyStart ? 'compress' : time < lastVerdict + settle ? 'verify' : 'done';
  const phaseLabel = phase === 'compress' ? '压缩轨迹' : phase === 'verify' ? 'verifier 逐行核验' : '筛选完成';
  const states = rows.map((row, index) => {
    if (time >= verdicts[index]) return row.pass ? 'passed' : 'failed';
    return time >= starts[index] ? 'verifying' : 'pending';
  });
  const passedCount = states.filter(state => state === 'passed').length;
  const failedCount = states.filter(state => state === 'failed').length;
  const checkedCount = passedCount + failedCount;

  const baseRow = count >= 4 ? 22 : 34;
  const extraPerFail = failedCount > 0
    ? round(clamp((220 - count * baseRow - (count - 1) * 4) / failedCount - 4, 0, 26))
    : 0;

  const rowsHtml = rows.map((row, index) => {
    const state = states[index];
    const stepCount = row.steps.length;
    const verified = state === 'passed' || state === 'failed';
    const scan = state === 'verifying'
      ? clamp((time - starts[index]) / Math.max(1e-6, verdicts[index] - starts[index]))
      : 1;
    const expanded = state === 'failed';
    const expand = expanded ? easeOut(clamp((time - verdicts[index]) / 0.3)) : 0;
    const cells = row.steps.map((step, stepIndex) => {
      let opacity = 1;
      if (time < verifyStart) {
        const revealAt = verifyStart * 0.92 * (index + (stepIndex + 1) / (stepCount + 1)) / count;
        opacity = clamp((time - revealAt + 0.12) / 0.12);
      } else if (state === 'verifying') {
        opacity = stepIndex < Math.ceil(scan * stepCount) ? 1 : 0.3;
      }
      const error = !row.pass && stepIndex === row.failAt;
      return '<i class="va-tf-cell" data-step-kind="' + kindOf(step.kind) + '" data-step-index="' + stepIndex +
        '" data-step-error="' + error + '" title="' + esc('第 ' + (stepIndex + 1) + ' 步 · ' + kindLabel(step.kind) + (step.label ? ' · ' + step.label : '')) +
        '" style="opacity:' + round(opacity) + '"></i>';
    }).join('');
    const verdict = state === 'pending' ? '<span class="va-tf-verdict" data-verdict="pending"><i class="va-tf-vdot"></i>待验证</span>'
      : state === 'verifying' ? '<span class="va-tf-verdict" data-verdict="verifying"><i class="va-tf-vdot"></i>逐行核验中…</span>'
      : state === 'passed' ? '<span class="va-tf-verdict" data-verdict="pass">✓ 通过 → 下一阶段</span>'
      : '<span class="va-tf-verdict" data-verdict="fail">✕ 失败 · 展开第 ' + (row.failAt + 1) + ' 步</span>';
    const failStep = row.steps[row.failAt];
    const detail = expanded
      ? '<div class="va-tf-expand"><span></span><div class="va-tf-expand-body" style="height:' + round(expand * extraPerFail) + 'px;opacity:' + round(expand) + '">' +
        '<div class="va-tf-detail"><b>✕ 第 ' + (row.failAt + 1) + ' 步</b><span class="va-tf-detail-kind">' + kindLabel(failStep.kind) + '</span>' +
        '<span class="va-tf-detail-text">' + esc(failStep.label || '该步返回了不可接受的中间结果') + '</span></div></div><span></span></div>'
      : '';
    return '<div class="va-tf-row" data-row-index="' + index + '" data-row-state="' + state + '" data-row-pass="' + row.pass +
      '" data-row-expanded="' + expanded + '" data-fail-step="' + (row.failAt + 1) + '" data-step-count="' + stepCount + '">' +
      '<div class="va-tf-row-head"><div class="va-tf-copy"><span class="va-tf-ord">' + String(index + 1).padStart(2, '0') + '</span>' +
      '<span class="va-tf-names"><span class="va-tf-title">' + itemIcon(row, {size: 12}) + '<span>' + esc(row.title) + '</span></span>' +
      (row.text ? '<span class="va-tf-text">' + esc(row.text) + '</span>' : '') + '</span></div>' +
      '<span class="va-tf-bar" style="grid-template-columns:repeat(' + stepCount + ',minmax(0,1fr))">' + cells + '</span>' + verdict + '</div>' + detail + '</div>';
  }).join('');

  const chips = rows.map((row, index) => {
    if (states[index] !== 'passed') return '';
    const enter = easeOut(clamp((time - verdicts[index]) / 0.3));
    return '<i class="va-tf-chip" data-chip-index="' + index + '" style="opacity:' + round(enter) + ';transform:translateX(' + round((1 - enter) * 10) + 'px)">' + esc(row.title) + '</i>';
  }).join('');

  return css + '<div class="va-trajectory-filter" data-trajectory-filter-phase="' + phase + '" data-row-count="' + count +
    '" data-passed-count="' + passedCount + '" data-failed-count="' + failedCount + '" data-checked-count="' + checkedCount +
    '" data-count="' + count + '" role="group" aria-label="Agent 轨迹分段条与验证筛选">' +
    '<div class="va-tf-head"><span class="va-tf-eyebrow">TRAJECTORY FILTER</span>' +
    '<span class="va-tf-head-right"><span class="va-tf-legend"><span><i class="think"></i>思考</span><span><i class="act"></i>行动</span></span>' +
    '<span class="va-tf-tally">' + phaseLabel + ' · ✓ ' + passedCount + ' · ✕ ' + failedCount + '</span></span></div>' +
    '<div class="va-tf-rows">' + rowsHtml + '</div>' +
    '<div class="va-tf-next" data-next-count="' + passedCount + '"><span class="va-tf-next-label">下一阶段</span><span class="va-tf-next-arrow">→</span>' +
    '<span class="va-tf-next-chips">' + (chips || '<span class="va-tf-next-empty">等待通过项进入…</span>') + '</span>' +
    '<span class="va-tf-next-count">已进入 ' + passedCount + ' / ' + count + '</span></div></div>';
}
