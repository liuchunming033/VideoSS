import {esc} from '../core/html.js';

/*
 * Optional enhancement layer for the existing `loop` component.
 *
 * scene.extension.type:
 *   'loop'              canonical; pick a capability with `mode`
 *   'loop-keep-discard' alias for mode 'keep-discard'
 *   'loop-stop-hook'    alias for mode 'stop-hook'
 *
 * Mode 'keep-discard' (default) — the ring unfolds into a straight rail of
 * keep/discard decisions, revealed one by one.
 *   fields: decisions | items: array<string | { title, label, text, keep, discard, action }>
 *           fallback: scene.items, then two generic keep/discard placeholders
 *           label, keepLabel ('KEEP'), discardLabel ('DISCARD')
 *   root data: data-ext-type="loop", data-ext-mode="keep-discard", data-ext-stage
 *              ("ring"|"unfolding"|"line"|"decided"), data-ext-revealed,
 *              data-ext-total, data-ext-keep, data-ext-discard
 *
 * Mode 'stop-hook' — stop-hook test → failed output fed back → retry, and hand
 * off to a human after the attempt limit.
 *   fields: items: array<string | { title, text }> (item 0 = test, item 1 = feedback)
 *           fallback: scene.items, then generic labels
 *           maxAttempts (default 3, clamped 1..6), passed / resolved (boolean),
 *           passedAttempt (default maxAttempts), failureText, label,
 *           testLabel, feedbackLabel, retryLabel, handoffLabel, passLabel
 *   root data: data-ext-mode="stop-hook", data-ext-stage
 *              ("test"|"feedback"|"retry"|"handoff"|"passed"), data-ext-attempt,
 *              data-ext-max, data-ext-outcome ("running"|"handoff"|"passed")
 *
 * Returns '' when the type does not match.
 */

const KEEP_UNFOLD_START = .16;
const KEEP_UNFOLD_END = .42;
const KEEP_REVEAL_START = .44;
const KEEP_REVEAL_END = .9;
const MAX_DECISIONS = 6;

const CSS = `
.va-ext-loop{display:grid;grid-template-rows:auto minmax(0,1fr);gap:4px;box-sizing:border-box;width:100%;flex:0 1 auto;min-height:0;height:120px;max-height:100%;min-width:0;padding:8px 14px;overflow:hidden;border:1px solid var(--va-rule);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:12px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}
.va-ext-loop *{box-sizing:border-box}
.va-ext-loop .va-ext-loop-head{display:flex;align-items:center;gap:6px;min-width:0}
.va-ext-loop .va-ext-loop-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:750}
.va-ext-loop .va-ext-loop-count{flex:none;display:inline-flex;align-items:baseline;gap:3px;padding:1px 7px;border:1px solid var(--va-rule);border-radius:99px;color:var(--va-muted);font-size:10px;white-space:nowrap}
.va-ext-loop .va-ext-loop-count b{color:var(--va-ink);font:700 11px/1 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-ext-loop .va-ext-loop-count[data-ext-kind=keep] b{color:var(--va-accent)}
.va-ext-loop .va-ext-loop-count[data-ext-kind=discard] b{color:var(--va-muted)}
.va-ext-loop .va-ext-loop-badge{flex:none;margin-left:auto;padding:1px 8px;border:1px solid var(--va-rule);border-radius:99px;color:var(--va-muted);background:var(--va-paper);font-size:10px;font-weight:650;white-space:nowrap}
.va-ext-loop .va-ext-loop-badge[data-ext-tone=accent]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-ext-loop .va-ext-loop-body{position:relative;display:flex;align-items:center;gap:8px;min-width:0;min-height:0;padding-left:72px}
.va-ext-loop .va-ext-loop-rail{position:absolute;left:26px;right:0;top:50%;height:2px;margin-top:-1px;border-radius:1px;background:var(--va-rule);transform-origin:left center}
.va-ext-loop .va-ext-loop-ring{position:absolute;left:0;top:50%;z-index:2;width:58px;height:58px;overflow:visible;transform-origin:center center}
.va-ext-loop .va-ext-loop-ring-track{fill:none;stroke:var(--va-rule);stroke-width:4}
.va-ext-loop .va-ext-loop-ring-arc{fill:none;stroke:var(--va-accent);stroke-width:2;stroke-dasharray:6 5}
.va-ext-loop .va-ext-loop-ring-dot{fill:var(--va-muted)}
.va-ext-loop .va-ext-loop-ring-dot[data-ext-decision=keep]{fill:var(--va-accent)}
.va-ext-loop .va-ext-loop-ring-text{fill:var(--va-ink);font-size:13px;font-weight:700;text-anchor:middle;dominant-baseline:central}
.va-ext-loop .va-ext-loop-decisions{position:relative;z-index:1;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;flex:1;min-width:0}
.va-ext-loop .va-ext-loop-decision{display:flex;flex-direction:column;justify-content:center;gap:1px;box-sizing:border-box;min-width:0;height:56px;padding:5px 9px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid var(--va-accent);border-radius:3px;background:var(--va-paper);color:var(--va-ink)}
.va-ext-loop .va-ext-loop-decision[data-ext-decision=discard]{border-left-color:var(--va-muted);border-style:dashed;border-left-style:solid}
.va-ext-loop .va-ext-loop-decision em{flex:none;align-self:flex-start;padding:0 5px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 13%,var(--va-paper));color:var(--va-accent);font:750 9px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.06em}
.va-ext-loop .va-ext-loop-decision[data-ext-decision=discard] em{background:var(--va-soft);color:var(--va-muted)}
.va-ext-loop .va-ext-loop-decision strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;font-weight:700}
.va-ext-loop .va-ext-loop-decision[data-ext-decision=discard] strong{color:var(--va-muted);text-decoration:line-through}
.va-ext-loop .va-ext-loop-decision small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-loop .va-ext-loop-more{position:relative;z-index:1;flex:none;color:var(--va-muted);font-size:10px}
.va-ext-loop .va-ext-loop-hook{display:flex;align-items:stretch;gap:5px;min-width:0;min-height:0}
.va-ext-loop .va-ext-loop-hook-step{flex:1 1 0;display:flex;flex-direction:column;justify-content:center;gap:1px;box-sizing:border-box;min-width:0;padding:5px 8px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid var(--va-rule);border-radius:3px;background:var(--va-paper);opacity:.5}
.va-ext-loop .va-ext-loop-hook-step em{font-style:normal;color:var(--va-muted);font:700 9px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.06em}
.va-ext-loop .va-ext-loop-hook-step strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:700}
.va-ext-loop .va-ext-loop-hook-step small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:9.5px}
.va-ext-loop .va-ext-loop-hook-step[data-ext-state=active]{opacity:1;border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 6%,var(--va-paper));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-accent) 28%,transparent)}
.va-ext-loop .va-ext-loop-hook-step[data-ext-state=active] em{color:var(--va-accent)}
.va-ext-loop .va-ext-loop-hook-step[data-ext-state=done]{opacity:.92;border-left-color:var(--va-secondary)}
.va-ext-loop .va-ext-loop-hook-step[data-ext-step=pass][data-ext-state=active]{border-left-color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 7%,var(--va-paper));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--va-secondary) 30%,transparent)}
.va-ext-loop .va-ext-loop-hook-step[data-ext-step=pass][data-ext-state=active] em{color:var(--va-secondary)}
.va-ext-loop .va-ext-loop-hook-arrow{flex:none;align-self:center;color:var(--va-rule);font:700 11px/1 system-ui,sans-serif;font-style:normal}
`;

const text = value => typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
const clamp01 = value => Math.max(0, Math.min(1, value));
const clampInt = (value, min, max, fallback) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(number)));
};

function clip(value, length) {
  const chars = Array.from(String(value == null ? '' : value));
  return chars.length > length ? chars.slice(0, Math.max(1, length - 1)).join('') + '…' : chars.join('');
}

function durationOf(scene, context) {
  const own = Number(scene && scene.duration);
  if (Number.isFinite(own) && own > 0) return own;
  const fromContext = Number(context && context.duration);
  return Number.isFinite(fromContext) && fromContext > 0 ? fromContext : 1;
}

function decisionOf(raw, index) {
  const object = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const title = text(object.title) || text(object.label) || text(object.name) || (typeof raw === 'string' ? raw : '') || `判定 ${index + 1}`;
  const body = text(object.text) || text(object.reason) || text(object.detail) || '';
  const action = text(object.action).toLowerCase();
  let keep = true;
  if (object.keep === false || object.discard === true || action === 'discard' || action === 'drop' || action === '丢') keep = false;
  else if (object.keep === true || object.discard === false || action === 'keep') keep = true;
  return {title, body, keep};
}

function loopDecisionMarkup(decisions) {
  const displayed = decisions.slice(0, MAX_DECISIONS);
  const total = displayed.length;
  const count = decisions.length;
  const keepCount = decisions.filter(decision => decision.keep).length;
  const discardCount = count - keepCount;
  return {displayed, total, count, keepCount, discardCount};
}

export function render(scene, context) {
  const sceneObject = scene && typeof scene === 'object' ? scene : {};
  const ext = sceneObject.extension;
  if (!ext || typeof ext !== 'object') return '';
  const type = text(ext.type).trim();
  let mode = '';
  if (type === 'loop') mode = ext.mode === 'stop-hook' ? 'stop-hook' : 'keep-discard';
  else if (type === 'loop-stop-hook') mode = 'stop-hook';
  else if (type === 'loop-keep-discard') mode = 'keep-discard';
  else return '';

  const time = Number(context && context.time);
  const p = clamp01((Number.isFinite(time) ? time : 0) / durationOf(sceneObject, context));

  if (mode === 'stop-hook') {
    const maxAttempts = clampInt(ext.maxAttempts ?? ext.attempts ?? ext.maxRetries, 1, 6, 3);
    const passed = ext.passed === true || ext.resolved === true || text(ext.outcome).toLowerCase() === 'passed';
    const passedAttempt = passed ? clampInt(ext.passedAttempt, 1, maxAttempts, maxAttempts) : maxAttempts;
    const rawSteps = Array.isArray(ext.items) ? ext.items : Array.isArray(sceneObject.items) ? sceneObject.items : [];
    const stepOf = (raw, index) => {
      if (typeof raw === 'string') return {title: raw, text: ''};
      const object = raw && typeof raw === 'object' ? raw : {};
      return {title: text(object.title) || text(object.label) || '', text: text(object.text) || text(object.detail) || ''};
    };
    const testStep = stepOf(rawSteps[0], 0);
    const feedbackStep = stepOf(rawSteps[1], 1);

    const q = p * maxAttempts;
    const attempt = p >= 1 ? maxAttempts : Math.min(maxAttempts, Math.floor(q) + 1);
    const unit = p >= 1 ? 1 : q - (attempt - 1);
    let stage;
    if (passed && p >= passedAttempt / maxAttempts) stage = 'passed';
    else if (p >= 1) stage = 'handoff';
    else if (unit < .38) stage = 'test';
    else if (unit < .7) stage = 'feedback';
    else stage = 'retry';
    const finished = stage === 'passed' || stage === 'handoff';
    const outcome = stage === 'passed' ? 'passed' : stage === 'handoff' ? 'handoff' : 'running';
    // Once the hook passes at attempt k, the strip stops counting at k.
    const shownAttempt = passed ? Math.min(attempt, passedAttempt) : attempt;
    const activeStep = stage === 'test' ? 0 : stage === 'feedback' ? 1 : stage === 'retry' ? 2 : 3;
    const label = text(ext.label) || '停止钩子测试 · 原文回灌';
    const testLabel = testStep.title || text(ext.testLabel) || '停止钩子测试';
    const feedbackLabel = feedbackStep.title || text(ext.feedbackLabel) || '失败原文回灌';
    const retryLabel = text(ext.retryLabel) || '重试';
    const finalLabel = outcome === 'passed' ? text(ext.passLabel) || '测试通过' : text(ext.handoffLabel) || '交给人';
    const failureText = feedbackStep.text || text(ext.failureText) || 'stderr / 失败输出';
    const retriesDone = Math.max(0, shownAttempt - 1);
    const steps = [
      {key: 'test', tag: 'TEST', title: testLabel, text: testStep.text || '断言失败'},
      {key: 'feedback', tag: 'FEEDBACK', title: feedbackLabel, text: failureText},
      {key: 'retry', tag: 'RETRY', title: retryLabel, text: stage === 'retry' ? `↶ 第 ${shownAttempt} 次重试` : `${retriesDone} / ${maxAttempts} 次已重试`},
      {key: outcome === 'passed' ? 'pass' : 'handoff', tag: outcome === 'passed' ? 'PASS' : 'HANDOFF', title: finalLabel, text: outcome === 'passed' ? '停止钩子通过' : '达到上限后交接'}
    ];
    const stepsMarkup = steps.map((step, index) => {
      const state = index < activeStep ? 'done' : index === activeStep ? 'active' : 'todo';
      const arrow = index < steps.length - 1 ? '<i class="va-ext-loop-hook-arrow" aria-hidden="true">→</i>' : '';
      return `<div class="va-ext-loop-hook-step" data-ext-step="${step.key}" data-ext-state="${state}"${state === 'active' ? ' aria-current="step"' : ''}>` +
        `<em>${esc(step.tag)}</em><strong title="${esc(step.title)}">${esc(clip(step.title, 18))}</strong><small title="${esc(step.text)}">${esc(clip(step.text, 26))}</small></div>${arrow}`;
    }).join('');
    const stageBadge = outcome === 'passed' ? '测试通过' : outcome === 'handoff' ? '达到上限 · 交人' : stage === 'test' ? '钩子测试' : stage === 'feedback' ? '原文回灌' : '重试';

    return `<style>${CSS}</style><div class="va-ext-loop" data-ext-type="loop" data-ext-mode="stop-hook" data-ext-stage="${stage}" data-ext-attempt="${shownAttempt}" data-ext-max="${maxAttempts}" data-ext-retries="${retriesDone}" data-ext-outcome="${outcome}" data-ext-passed="${passed}" role="group" aria-label="${esc(label)}">` +
      '<div class="va-ext-loop-head">' +
      `<strong class="va-ext-loop-title" title="${esc(label)}">${esc(label)}</strong>` +
      `<span class="va-ext-loop-count">第 <b>${shownAttempt}</b> / ${maxAttempts} 轮</span>` +
      `<span class="va-ext-loop-badge" data-ext-tone="${finished ? 'accent' : 'plain'}" data-ext-stage="${stage}">${esc(stageBadge)}</span>` +
      '</div>' +
      `<div class="va-ext-loop-hook" aria-label="停止钩子失败回灌链路">${stepsMarkup}</div>` +
      '</div>';
  }

  // keep-discard mode
  const rawDecisions = Array.isArray(ext.decisions) ? ext.decisions : Array.isArray(ext.items) ? ext.items : Array.isArray(sceneObject.items) ? sceneObject.items : [];
  let decisions = rawDecisions.map(decisionOf);
  if (!decisions.length) decisions = [{title: '保留有效片段', keep: true}, {title: '丢弃冗余片段', keep: false}];
  const {displayed, total, count, keepCount, discardCount} = loopDecisionMarkup(decisions);
  const keepLabel = text(ext.keepLabel) || 'KEEP';
  const discardLabel = text(ext.discardLabel) || 'DISCARD';
  const label = text(ext.label) || '圆环展开为 KEEP / DISCARD 直线';

  const unfoldProgress = clamp01((p - KEEP_UNFOLD_START) / (KEEP_UNFOLD_END - KEEP_UNFOLD_START));
  const railProgress = clamp01((p - KEEP_UNFOLD_START * .75) / (KEEP_UNFOLD_END - KEEP_UNFOLD_START * .75));
  const revealAt = index => KEEP_REVEAL_START + (total > 1 ? index / (total - 1) : 0) * (KEEP_REVEAL_END - KEEP_REVEAL_START);
  let revealed = 0;
  displayed.forEach((_, index) => { if (p >= revealAt(index)) revealed += 1; });
  const stage = p < KEEP_UNFOLD_START ? 'ring' : p < KEEP_REVEAL_START ? 'unfolding' : revealed >= total ? 'decided' : 'line';
  const tone = stage === 'decided' ? 'accent' : 'plain';
  const badge = stage === 'ring' ? '圆环' : stage === 'unfolding' ? '展开中' : stage === 'line' ? `逐条判定 ${revealed}/${total}` : '直线落定';

  const ringDots = displayed.map((decision, index) => {
    const angle = -Math.PI / 2 + (index / Math.max(1, total)) * Math.PI * 2;
    const cx = 32 + 22 * Math.cos(angle);
    const cy = 32 + 22 * Math.sin(angle);
    return `<circle class="va-ext-loop-ring-dot" data-ext-decision="${decision.keep ? 'keep' : 'discard'}" cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="2.4"></circle>`;
  }).join('');
  const ring = `<svg class="va-ext-loop-ring" viewBox="0 0 64 64" style="opacity:${(1 - unfoldProgress).toFixed(2)};transform:translateY(-50%) scaleY(${(1 - .82 * unfoldProgress).toFixed(3)})" role="img" aria-label="循环圆环">` +
    '<circle class="va-ext-loop-ring-track" cx="32" cy="32" r="22"></circle>' +
    '<circle class="va-ext-loop-ring-arc" cx="32" cy="32" r="22"></circle>' +
    ringDots +
    '<text class="va-ext-loop-ring-text" x="32" y="32">↻</text>' +
    '</svg>';

  const decisionsMarkup = displayed.map((decision, index) => {
    const shown = p >= revealAt(index);
    const revealProgress = clamp01((p - revealAt(index)) / .08);
    const tag = decision.keep ? keepLabel : discardLabel;
    return `<div class="va-ext-loop-decision" data-ext-decision="${decision.keep ? 'keep' : 'discard'}" data-ext-shown="${shown}" data-ext-index="${index}" style="opacity:${revealProgress.toFixed(2)};transform:translateY(${((1 - revealProgress) * 6).toFixed(2)}px)">` +
      `<em>${esc(tag)}</em>` +
      `<strong title="${esc(decision.title)}">${esc(clip(decision.title, 18))}</strong>` +
      (decision.body ? `<small title="${esc(decision.body)}">${esc(clip(decision.body, 24))}</small>` : '') +
      '</div>';
  }).join('') + (count > total ? `<span class="va-ext-loop-more">+${count - total}</span>` : '');

  return `<style>${CSS}</style><div class="va-ext-loop" data-ext-type="loop" data-ext-mode="keep-discard" data-ext-stage="${stage}" data-ext-revealed="${revealed}" data-ext-total="${count}" data-ext-displayed="${total}" data-ext-keep="${keepCount}" data-ext-discard="${discardCount}" role="group" aria-label="${esc(label)}">` +
    '<div class="va-ext-loop-head">' +
    `<strong class="va-ext-loop-title" title="${esc(label)}">${esc(label)}</strong>` +
    `<span class="va-ext-loop-count" data-ext-kind="keep">${esc(keepLabel)} <b>${keepCount}</b></span>` +
    `<span class="va-ext-loop-count" data-ext-kind="discard">${esc(discardLabel)} <b>${discardCount}</b></span>` +
    `<span class="va-ext-loop-badge" data-ext-tone="${tone}" data-ext-stage="${stage}">${esc(badge)}</span>` +
    '</div>' +
    '<div class="va-ext-loop-body">' +
    `<span class="va-ext-loop-rail" aria-hidden="true" style="opacity:${stage === 'ring' ? '.25' : '1'};transform:scaleX(${railProgress.toFixed(3)})"></span>` +
    ring +
    `<div class="va-ext-loop-decisions" aria-label="保留与丢弃判定">${decisionsMarkup}</div>` +
    '</div>' +
    '</div>';
}
