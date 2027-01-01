import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// speculative-decode: a small model drafts tokens one by one, the target model
// checks every position in one parallel pass, positions are marked accept or
// replace, and the rejected suffix folds back to be recomputed. Pure time.
const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const txt = value => (typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value));
const floor3 = value => Math.floor(value * 1000) / 1000;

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

const VERDICT_LABEL = {
  pending: '待判定',
  accept: '✓ 接受',
  replace: '✕ 替换',
  folded: '↺ 折返'
};

const TARGET_LABEL = {
  pending: '待校验',
  match: '✓ 一致',
  mismatch: '✕ 分歧',
  discard: '↺ 弃用'
};

const css = `<style>
.va-speculative-decode{--va-sd-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-sd-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;gap:6px;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 13px 9px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 18%,var(--va-paper));color:var(--va-ink);font-family:var(--va-sd-sans);text-align:left;box-sizing:border-box}
.va-speculative-decode *{box-sizing:border-box}
.va-speculative-decode .va-sd-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;height:16px;min-width:0}
.va-speculative-decode .va-sd-eyebrow{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-accent);font-size:10.5px;font-weight:750;letter-spacing:.07em}
.va-speculative-decode .va-sd-eyebrow i{display:inline-block;margin-left:5px;padding:0 3px;border:1px solid color-mix(in srgb,var(--va-rule) 50%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:8.5px;font-style:normal;font-weight:700;letter-spacing:0;vertical-align:1px}
.va-speculative-decode .va-sd-metrics{display:flex;flex:none;align-items:baseline;gap:12px;min-width:0;white-space:nowrap;color:var(--va-muted);font-size:9.5px;font-weight:600}
.va-speculative-decode .va-sd-metrics b{color:var(--va-ink);font:750 13px/1 var(--va-sd-mono);font-variant-numeric:tabular-nums}
.va-speculative-decode .va-sd-metrics i{font-style:normal;font-size:9px;color:var(--va-muted)}
.va-speculative-decode[data-speculative-decode-phase="done"] .va-sd-metrics b{color:var(--va-accent)}
.va-speculative-decode .va-sd-arena{display:flex;flex:1 1 auto;flex-direction:column;gap:6px;min-height:0;min-width:0}
.va-speculative-decode .va-sd-lane{display:grid;grid-template-columns:66px minmax(0,1fr);align-items:stretch;gap:8px;flex:1 1 0;min-height:0;min-width:0;padding:5px 8px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:5px;background:color-mix(in srgb,var(--va-paper) 78%,var(--va-soft));overflow:hidden}
.va-speculative-decode .va-sd-lane-label{display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;white-space:nowrap}
.va-speculative-decode .va-sd-lane-label b{color:var(--va-ink);font-size:11px;font-weight:750;line-height:1.2}
.va-speculative-decode .va-sd-lane-label span{overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:9px;line-height:1.25}
.va-speculative-decode .va-sd-lane[data-lane="target"]{border-color:color-mix(in srgb,var(--va-accent) 28%,var(--va-paper))}
.va-speculative-decode .va-sd-lane[data-lane="verdict"]{border-color:color-mix(in srgb,var(--va-rule) 46%,var(--va-paper))}
.va-speculative-decode[data-speculative-decode-phase="drafting"] .va-sd-lane[data-lane="draft"],
.va-speculative-decode[data-speculative-decode-phase="verifying"] .va-sd-lane[data-lane="target"],
.va-speculative-decode[data-speculative-decode-phase="checking"] .va-sd-lane[data-lane="verdict"],
.va-speculative-decode[data-speculative-decode-phase="folding"] .va-sd-lane[data-lane="verdict"],
.va-speculative-decode[data-speculative-decode-phase="folding"] .va-sd-lane[data-lane="draft"],
.va-speculative-decode[data-speculative-decode-phase="redrafting"] .va-sd-lane[data-lane="draft"],
.va-speculative-decode[data-speculative-decode-phase="redrafting"] .va-sd-lane[data-lane="verdict"]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 6%,var(--va-paper))}
.va-speculative-decode .va-sd-tokens{position:relative;display:flex;align-items:stretch;gap:5px;min-width:0;min-height:0}
.va-speculative-decode .va-sd-token{position:relative;display:flex;flex:1 1 0;flex-direction:column;justify-content:center;gap:2px;min-width:0;min-height:0;padding:4px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:4px;background:var(--va-paper);overflow:hidden;white-space:nowrap}
.va-speculative-decode .va-sd-token-text{display:flex;align-items:center;min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-ink);font-size:11.5px;font-weight:700;line-height:1.25}
.va-speculative-decode .va-sd-token-text .va-icon{flex:none;display:block;margin-right:3px}
.va-speculative-decode .va-sd-token-words{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-speculative-decode .va-sd-token-sub{flex:none;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:8.5px;font-weight:700;line-height:1.2;letter-spacing:.02em}
.va-speculative-decode .va-sd-caret{display:inline-block;flex:none;width:5px;height:11px;margin-left:2px;background:var(--va-accent)}
.va-speculative-decode .va-sd-draft-token[data-token-state="pending"]{border-style:dashed;opacity:.5}
.va-speculative-decode .va-sd-draft-token[data-token-state="typing"]{border-color:var(--va-accent)}
.va-speculative-decode .va-sd-draft-token[data-folded="true"]{border-color:var(--va-highlight,var(--va-accent));border-style:dashed;background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 10%,var(--va-paper))}
.va-speculative-decode .va-sd-target-token[data-token-state="pending"]{border-style:dashed;opacity:.5}
.va-speculative-decode .va-sd-target-token[data-token-state="match"]{border-color:color-mix(in srgb,var(--va-secondary) 42%,var(--va-paper))}
.va-speculative-decode .va-sd-target-token[data-token-state="mismatch"]{border-color:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 72%,var(--va-paper));background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 12%,var(--va-paper))}
.va-speculative-decode .va-sd-target-token[data-token-state="discard"]{border-style:dashed;opacity:.56}
.va-speculative-decode .va-sd-target-token[data-token-state="match"] .va-sd-token-sub{color:var(--va-secondary)}
.va-speculative-decode .va-sd-target-token[data-token-state="mismatch"] .va-sd-token-sub{color:var(--va-accent)}
.va-speculative-decode .va-sd-verdict-token[data-token-state="pending"]{border-style:dashed;opacity:.55}
.va-speculative-decode .va-sd-verdict-token[data-token-state="accept"]{border-color:color-mix(in srgb,var(--va-secondary) 55%,var(--va-paper));background:color-mix(in srgb,var(--va-secondary) 8%,var(--va-paper))}
.va-speculative-decode .va-sd-verdict-token[data-token-state="accept"] .va-sd-verdict-label{color:var(--va-secondary)}
.va-speculative-decode .va-sd-verdict-token[data-token-state="replace"]{border-color:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 76%,var(--va-paper));background:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 16%,var(--va-paper))}
.va-speculative-decode .va-sd-verdict-token[data-token-state="replace"] .va-sd-verdict-label{color:var(--va-accent)}
.va-speculative-decode .va-sd-verdict-token[data-token-state="folded"],.va-speculative-decode .va-sd-verdict-token[data-token-state="redraft"]{border-style:dashed;border-color:color-mix(in srgb,var(--va-highlight,var(--va-accent)) 72%,var(--va-paper));background:transparent}
.va-speculative-decode .va-sd-verdict-token[data-token-state="folded"] .va-sd-verdict-label,.va-speculative-decode .va-sd-verdict-token[data-token-state="redraft"] .va-sd-verdict-label{color:var(--va-accent)}
.va-speculative-decode .va-sd-verdict-label{flex:none;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:8.5px;font-weight:750;line-height:1.2}
.va-speculative-decode .va-sd-foldzone{position:absolute;top:0;display:block;height:3px;border-radius:2px;background:var(--va-highlight,var(--va-accent));pointer-events:none}
.va-speculative-decode .va-sd-foot{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;height:18px;min-width:0;color:var(--va-muted);font-size:10px;line-height:1.3;white-space:nowrap}
.va-speculative-decode .va-sd-status{min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.va-speculative-decode .va-sd-fold{flex:none;color:var(--va-muted);font-size:9.5px}
.va-speculative-decode .va-sd-fold[data-fold-active="true"]{color:var(--va-accent);font-weight:750}
</style>`;

export function render(scene, context) {
  const rawItems = Array.isArray(scene?.items) ? scene.items.slice(0, 6) : [];
  const items = rawItems.map((value, index) => {
    const item = value && typeof value === 'object' ? value : {text: txt(value)};
    const draft = txt(item.draft ?? item.text ?? item.title).trim() || '…';
    const hasTarget = item.correct !== undefined || item.target !== undefined || item.final !== undefined || item.after !== undefined;
    const target = hasTarget ? txt(item.correct ?? item.target ?? item.final ?? item.after) : (item.accept === false ? null : draft);
    let accept;
    if (typeof item.accept === 'boolean') accept = item.accept;
    else if (target === null) accept = false;
    else accept = target === draft;
    return {...item, draft, target, accept};
  });
  const count = items.length;
  if (!count) return '';
  const firstReject = items.findIndex(item => !item.accept);
  const hasReject = firstReject >= 0;
  const acceptLength = hasReject ? firstReject : count;
  const suffixCount = hasReject ? Math.max(0, count - firstReject - 1) : 0;
  const foldable = hasReject && suffixCount > 0;
  const lastChecked = hasReject ? firstReject : count - 1;

  const speedRaw = num(scene?.speed, NaN);
  const speed = Number.isFinite(speedRaw) && speedRaw > 0 ? round(clamp(speedRaw, .1, 99)) : null;

  const duration = durationOf(scene, context);
  const time = clamp(num(context?.time, 0), 0, duration);
  const t1 = duration * .36;
  const t2 = duration * .5;
  const t3 = duration * .66;
  const t4 = duration * .82;
  const t5 = duration * .96;

  cueSpan(context, duration, 0, t1);
  cueSpan(context, duration, t1, t2 - t1);
  cueSpan(context, duration, t2, t3 - t2);
  if (foldable) {
    cueSpan(context, duration, t3, t4 - t3);
    cueSpan(context, duration, t4, t5 - t4);
    cueSpan(context, duration, t5, duration - t5);
  } else {
    cueSpan(context, duration, t3, duration - t3);
  }

  let phase;
  if (time < t1) phase = 'drafting';
  else if (time < t2) phase = 'verifying';
  else if (time < t3) phase = 'checking';
  else if (foldable) phase = time < t4 ? 'folding' : time < t5 ? 'redrafting' : 'done';
  else phase = 'done';

  const draftStart = t1 * .04;
  const draftSpan = t1 * .92;
  const draftSlice = draftSpan / count;
  const tokenStart = index => draftStart + index * draftSlice;
  const tokenEnd = index => tokenStart(index) + draftSlice;

  const markSpan = (t3 - t2) * .86;
  const markStart = t2 + (t3 - t2) * .05;
  const markAt = index => markStart + ((Math.min(Math.max(index, 0), lastChecked) + .6) / (lastChecked + 1)) * markSpan;
  const suffixSpan = (t5 - t4) * .84;
  const suffixStart = t4 + (t5 - t4) * .04;
  const redraftAt = index => suffixStart + ((Math.max(index - firstReject - 1, 0) + .5) / Math.max(suffixCount, 1)) * suffixSpan;

  let acceptedSoFar = 0;
  for (let index = 0; index < acceptLength; index++) if (time >= markAt(index)) acceptedSoFar++;

  const targetState = index => {
    if (time < t1) return 'pending';
    if (!hasReject || index < firstReject) return 'match';
    if (index === firstReject) return 'mismatch';
    return 'discard';
  };

  const verdict = items.map((item, index) => {
    if (!hasReject || index < firstReject) {
      return {state: time >= markAt(index) ? 'accept' : 'pending', text: item.draft, final: item.draft};
    }
    if (index === firstReject) {
      return {state: time >= markAt(index) ? 'replace' : 'pending', text: item.target ?? '?', final: item.target ?? '?'};
    }
    if (time < t3) return {state: 'pending', text: item.draft, final: item.target ?? '…'};
    if (time < redraftAt(index)) return {state: 'folded', text: item.draft, final: item.target ?? item.draft};
    return {state: 'accept', text: item.target ?? item.draft, final: item.target ?? item.draft};
  });

  const draftHtml = items.map((item, index) => {
    let state = 'pending';
    let text = '···';
    if (time >= tokenStart(index)) {
      const progress = clamp((time - tokenStart(index)) / Math.max(draftSlice, 1e-6));
      if (progress >= 1 || time >= t1) {
        state = 'draft';
        text = item.draft;
      } else {
        state = 'typing';
        text = item.draft.slice(0, Math.floor(progress * item.draft.length + 1e-9));
      }
    }
    const folded = foldable && index > firstReject && (phase === 'folding' || phase === 'redrafting' || phase === 'done');
    const icon = state === 'pending' ? '' : itemIcon(item, {size: 12});
    const label = state === 'pending' ? '待写' : state === 'typing' ? '起草中' : '草稿';
    return '<div class="va-sd-token va-sd-draft-token" data-token-index="' + index + '" data-token-state="' + state + '" data-folded="' + folded + '">' +
      '<span class="va-sd-token-text">' + icon + '<span class="va-sd-token-words">' + esc(text) + '</span>' +
      (state === 'typing' ? '<i class="va-sd-caret" aria-hidden="true"></i>' : '') + '</span>' +
      '<span class="va-sd-token-sub">' + label + '</span></div>';
  }).join('');

  const targetHtml = items.map((item, index) => {
    const state = targetState(index);
    const text = state === 'pending' ? '···' : item.target ?? '…';
    return '<div class="va-sd-token va-sd-target-token" data-token-index="' + index + '" data-token-state="' + state + '">' +
      '<span class="va-sd-token-text"><span class="va-sd-token-words">' + esc(text) + '</span></span>' +
      '<span class="va-sd-token-sub">' + TARGET_LABEL[state] + '</span></div>';
  }).join('');

  const verdictHtml = items.map((item, index) => {
    const state = verdict[index].state;
    const text = state === 'pending' ? '…' : verdict[index].text;
    return '<div class="va-sd-token va-sd-verdict-token" data-token-index="' + index + '" data-token-state="' + state + '">' +
      '<span class="va-sd-verdict-label">' + VERDICT_LABEL[state] + '</span>' +
      '<span class="va-sd-token-text"><span class="va-sd-token-words">' + esc(text) + '</span></span></div>';
  }).join('');

  let foldZone = '';
  if (foldable && (phase === 'folding' || phase === 'redrafting' || phase === 'done')) {
    const foldOpacity = phase === 'folding' ? clamp((time - t3) / Math.max(t4 - t3, 1e-6)) : phase === 'redrafting' ? 1 : .4;
    foldZone = '<i class="va-sd-foldzone" style="left:' + round((firstReject + 1) / count * 100) + '%;width:' +
      round(suffixCount / count * 100) + '%;opacity:' + round(foldOpacity) + '"></i>';
  }

  let rootTokenState = 'pending';
  if (phase === 'checking') {
    let last = -1;
    for (let index = 0; index <= lastChecked; index++) if (time >= markAt(index)) last = index;
    if (last >= 0) rootTokenState = hasReject && last === firstReject ? 'replace' : 'accept';
  } else if (phase === 'folding') {
    rootTokenState = 'folded';
  } else if (phase === 'redrafting') {
    let last = -1;
    for (let index = firstReject + 1; index < count; index++) if (time >= redraftAt(index)) last = index;
    rootTokenState = last >= 0 ? verdict[last].state : 'folded';
  } else if (phase === 'done') {
    rootTokenState = verdict[count - 1] ? verdict[count - 1].state : 'accept';
  }

  let status;
  if (phase === 'drafting') status = '小模型逐字写出 ' + count + ' 位草稿';
  else if (phase === 'verifying') status = '大模型一次前向，同时校验 ' + count + ' 位';
  else if (phase === 'checking') status = '逐位判定：接受前缀，替换首个分歧 · 已接受 ' + acceptedSoFar + ' / ' + count;
  else if (phase === 'folding') status = '第 ' + (firstReject + 2) + ' 位起 ' + suffixCount + ' 位后缀折返';
  else if (phase === 'redrafting') status = '草稿重算并回填后缀 · 接受长度保持 ' + acceptLength;
  else if (hasReject) status = '接受长度 ' + acceptLength + ' / ' + count + (suffixCount ? ' · 后缀重算 ' + suffixCount + ' 位' : ' · 末位已替换');
  else status = '全部接受 · 接受长度 ' + count + ' / ' + count;

  const foldText = !hasReject ? '无被拒后缀'
    : suffixCount > 0 ? '↺ 被拒后缀 ' + suffixCount + ' 位折返重算'
    : '↺ 末位被替换 · 无后缀';
  const foldActive = phase === 'folding' || phase === 'redrafting';
  const speedText = speed === null
    ? '并行校验 <b>' + count + '</b> 位'
    : '加速 <b>×' + speed + '</b><i>（示意）</i>';

  return css + '<div class="va-speculative-decode" data-speculative-decode-phase="' + phase + '" data-token-state="' + rootTokenState +
    '" data-accept-length="' + acceptedSoFar + '" data-token-count="' + count + '" data-first-reject="' + firstReject +
    '" data-fold-count="' + suffixCount + '" role="group" aria-label="草稿、并行校验与接受或替换">' +
    '<div class="va-sd-head"><span class="va-sd-eyebrow">SPECULATIVE DECODE<i>模拟</i></span>' +
    '<div class="va-sd-metrics"><span>接受长度 <b data-accept-length="' + acceptedSoFar + '">' + acceptedSoFar + '</b><i>/ ' + count + '</i></span>' +
    '<span>' + speedText + '</span></div></div>' +
    '<div class="va-sd-arena">' +
    '<div class="va-sd-lane" data-lane="draft"><div class="va-sd-lane-label"><b>小模型</b><span>逐字草稿</span></div>' +
    '<div class="va-sd-tokens">' + draftHtml + '</div></div>' +
    '<div class="va-sd-lane" data-lane="target"><div class="va-sd-lane-label"><b>大模型</b><span>一次并行校验</span></div>' +
    '<div class="va-sd-tokens">' + targetHtml + '</div></div>' +
    '<div class="va-sd-lane" data-lane="verdict"><div class="va-sd-lane-label"><b>判定</b><span>逐位接受 / 替换</span></div>' +
    '<div class="va-sd-tokens">' + foldZone + verdictHtml + '</div></div>' +
    '</div>' +
    '<div class="va-sd-foot"><span class="va-sd-status">' + esc(status) + '</span>' +
    '<span class="va-sd-fold" data-fold-active="' + foldActive + '">' + esc(foldText) + '</span></div>' +
    '</div>';
}
