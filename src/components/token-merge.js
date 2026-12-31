import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// token-merge: 2–5 ordered merges of adjacent tokens. Every step's `from` pair
// must exist next to each other in the current sequence and `to` must be their
// concatenation. All chip positions and transitions are pure functions of time.
const GAP = 10;
const TRACK_MAX = 556;
const REVEAL_MIN = .22;
const REVEAL_MAX = 1.2;

// Default cue for step i: leave a short opening hold and a closing hold, then
// distribute the remaining merges evenly across the scene.
export function mergeAt(duration, index, count) {
  if (index <= 0 || count <= 1) return round(duration * .06);
  return round(duration * .06 + duration * .86 * index / count);
}

function chipWidth(text) {
  const length = Math.max(1, Array.from(String(text)).length);
  return Math.max(42, length * 17 + 22);
}

function layout(sequence) {
  let x = 0;
  return sequence.map(token => {
    const positioned = {...token, x};
    x += token.w + GAP;
    return positioned;
  });
}

function trackWidth(positions) {
  if (!positions.length) return 0;
  const last = positions[positions.length - 1];
  return last.x + last.w;
}

function easeOut(p) { return 1 - (1 - p) ** 3; }
function smooth(p, from, to) {
  const x = clamp((p - from) / (to - from));
  return x * x * (3 - 2 * x);
}

function fontFor(text) {
  const length = Array.from(String(text)).length;
  if (length >= 10) return 15;
  if (length >= 7) return 17;
  if (length >= 4) return 19;
  return 21;
}

function chipHtml(token, state, extra = '') {
  return '<span class="va-tm-chip" data-token-id="' + token.id + '" data-token="' + esc(token.text) +
    '" data-state="' + state + '" style="left:' + round(token.x) + 'px;width:' + round(token.w) + 'px;' + extra + '">' +
    '<span class="va-tm-chip-text" style="font-size:' + fontFor(token.text) + 'px">' + esc(token.text) + '</span></span>';
}

const css = `<style>
.va-token-merge{--va-tm-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-tm-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:grid;grid-template-columns:minmax(0,1fr) 238px;gap:16px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-tm-sans);text-align:left}
.va-token-merge *{box-sizing:border-box}
.va-token-merge .va-tm-main{display:flex;flex-direction:column;min-width:0;min-height:0;padding:13px 16px 11px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 26%,var(--va-paper))}
.va-token-merge .va-tm-kicker{flex:none;color:var(--va-accent);font-size:11.5px;font-weight:750;line-height:1.3;letter-spacing:.05em;font-variant-numeric:tabular-nums}
.va-token-merge .va-tm-rule{display:flex;flex:none;align-items:center;gap:7px;margin-top:3px;min-width:0;color:var(--va-ink);font:750 22px/1.25 var(--va-tm-mono);letter-spacing:-.01em}
.va-token-merge .va-tm-rule>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-token-merge .va-tm-rule .va-icon{flex:none;display:block}
.va-token-merge .va-tm-note{flex:none;margin-top:3px;min-height:16px;color:var(--va-muted);font-size:12px;font-weight:400;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-token-merge .va-tm-lane{display:flex;flex:1 1 auto;align-items:center;justify-content:center;min-height:0;min-width:0}
.va-token-merge .va-tm-viewport{position:relative;flex:none;height:64px}
.va-token-merge .va-tm-track{position:absolute;left:0;top:0;height:64px}
.va-token-merge .va-tm-chip{position:absolute;top:5px;display:flex;align-items:center;justify-content:center;height:54px;border:1px solid color-mix(in srgb,var(--va-rule) 60%,var(--va-ink));border-radius:9px;background:var(--va-paper);color:var(--va-ink);box-shadow:0 2px 0 color-mix(in srgb,var(--va-rule) 30%,transparent);font-family:var(--va-tm-mono);font-weight:750;line-height:1;white-space:nowrap;overflow:hidden}
.va-token-merge .va-tm-chip-text{display:block;max-width:100%;padding:0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-token-merge .va-tm-chip[data-state="merging"]{z-index:1;border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 13%,var(--va-paper));color:var(--va-accent)}
.va-token-merge .va-tm-chip[data-state="incoming"],.va-token-merge .va-tm-chip[data-state="merged"]{z-index:2;border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 17%,var(--va-paper));color:var(--va-accent);box-shadow:0 2px 0 color-mix(in srgb,var(--va-accent) 34%,transparent)}
.va-token-merge .va-tm-chip[data-state="kept"]{z-index:0}
.va-token-merge .va-tm-caption{display:flex;flex:none;justify-content:space-between;gap:10px;color:var(--va-muted);font-size:11.5px;font-weight:600;line-height:1.3;font-variant-numeric:tabular-nums}
.va-token-merge .va-tm-caption b{color:var(--va-ink);font-weight:750}
.va-token-merge .va-tm-log{display:flex;flex-direction:column;min-width:0;min-height:0;padding:13px 12px 10px;border-left:2px solid var(--va-rule);background:color-mix(in srgb,var(--va-paper) 82%,var(--va-soft))}
.va-token-merge .va-tm-log-title{flex:none;margin-bottom:7px;color:var(--va-muted);font-size:11px;font-weight:750;letter-spacing:.08em}
.va-token-merge .va-tm-log-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;min-height:0;overflow:hidden}
.va-token-merge .va-tm-log-row{display:flex;align-items:baseline;gap:7px;min-width:0;padding:5px 7px;border-left:2px solid transparent;border-radius:0 3px 3px 0}
.va-token-merge .va-tm-log-row[data-state="pending"]{border-left:1px dashed color-mix(in srgb,var(--va-rule) 60%,transparent);color:var(--va-muted)}
.va-token-merge .va-tm-log-row[data-state="current"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 36%,var(--va-paper))}
.va-token-merge .va-tm-log-row[data-state="done"]{color:var(--va-muted)}
.va-token-merge .va-tm-log-n{flex:none;font:650 10.5px/1.2 var(--va-tm-mono);color:var(--va-muted);font-variant-numeric:tabular-nums}
.va-token-merge .va-tm-log-row[data-state="current"] .va-tm-log-n{color:var(--va-accent)}
.va-token-merge .va-tm-log-text{min-width:0;font:650 12.5px/1.25 var(--va-tm-mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-token-merge .va-tm-log-row[data-state="pending"] .va-tm-log-text{font-weight:400}
.va-token-merge .va-tm-log-mark{flex:none;margin-left:auto;font-size:10.5px;font-weight:750;line-height:1.2}
.va-token-merge .va-tm-log-row[data-state="done"] .va-tm-log-mark{color:var(--va-secondary)}
</style>`;

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const initial = Array.isArray(scene.initialTokens) ? scene.initialTokens : [];
  const count = items.length;
  if (!count || !initial.length) return '';
  const duration = scene.duration;
  const ats = items.map((item, index) => item.enterAt ?? mergeAt(duration, index, count));
  const durs = ats.map((at, index) => {
    const next = index < count - 1 ? ats[index + 1] : duration;
    return round(Math.min(REVEAL_MAX, Math.max(REVEAL_MIN, (next - at) * .66)));
  });
  const cues = ats.map((at, index) => context.cue({at, duration: durs[index], preset: 'none'}));

  // Build each token sequence by applying the declared merges left to right.
  let sequence = initial.map((text, index) => ({id: index, text: String(text), w: chipWidth(text)}));
  const states = [layout(sequence)];
  const steps = [];
  let nextId = sequence.length;
  items.forEach(item => {
    const from = Array.isArray(item.from) ? item.from.map(String) : [];
    let at = -1;
    for (let j = 0; j < sequence.length - 1; j++) {
      if (sequence[j].text === from[0] && sequence[j + 1].text === from[1]) { at = j; break; }
    }
    if (at < 0) at = Math.max(0, sequence.length - 2);
    const left = sequence[at], right = sequence[at + 1];
    const merged = {id: nextId++, text: String(item.to), w: left.w + GAP + right.w};
    sequence = [...sequence.slice(0, at), merged, ...sequence.slice(at + 2)];
    states.push(layout(sequence));
    steps.push({pair: [left.id, right.id], merged: merged.id});
  });

  let step = -1;
  ats.forEach((at, index) => { if (context.time >= at) step = index; });
  let phase = 'ready';
  let progress = 0;
  if (step >= 0) {
    progress = clamp((context.time - ats[step]) / durs[step]);
    phase = progress < 1 ? 'merging' : step === count - 1 ? 'done' : 'merged';
  }
  const activeIndex = Math.max(0, step);
  let chips = '';
  let total = 0;
  let tokensShown = 0;
  let caption = '';
  let currentMerged = null;
  if (step < 0) {
    const state = states[0];
    chips = state.map(token => chipHtml(token, 'kept')).join('');
    total = trackWidth(state);
    tokensShown = state.length;
    caption = '<span>初始切分 · <b>' + tokensShown + '</b> 个 token</span><span>' + (items[0]?.text ? esc(items[0].text) : '') + '</span>';
  } else {
    const previous = states[step], next = states[step + 1], stepInfo = steps[step];
    total = trackWidth(next);
    tokensShown = next.length;
    currentMerged = stepInfo.merged;
    if (progress < 1) {
      const eased = easeOut(progress);
      const left = previous.find(token => token.id === stepInfo.pair[0]);
      const right = previous.find(token => token.id === stepInfo.pair[1]);
      const merged = next.find(token => token.id === stepInfo.merged);
      const center = left.x + merged.w / 2;
      const pieces = previous.map(token => {
        if (token.id === stepInfo.pair[0] || token.id === stepInfo.pair[1]) {
          const dx = (center - (token.x + token.w / 2)) * eased;
          const opacity = 1 - smooth(progress, .35, .8);
          const scale = 1 - .1 * eased;
          return chipHtml(token, 'merging', 'transform:translateX(' + round(dx) + 'px) scale(' + round(scale) + ');transform-origin:center;opacity:' + round(opacity) + ';');
        }
        return chipHtml(token, 'kept');
      }).join('');
      const mergedOpacity = smooth(progress, .45, .9);
      const mergedScale = .88 + .12 * eased;
      chips = pieces + chipHtml(merged, 'incoming', 'transform:scale(' + round(mergedScale) + ');transform-origin:center;opacity:' + round(mergedOpacity) + ';');
      caption = '<span>token 数 <b>' + previous.length + '</b> → <b>' + next.length + '</b></span><span>' + esc(items[step].title) + '</span>';
    } else {
      chips = next.map(token => chipHtml(token, token.id === currentMerged ? 'merged' : 'kept')).join('');
      caption = '<span>当前切分 · <b>' + tokensShown + '</b> 个 token</span><span>' + esc(items[step].title) + '</span>';
    }
  }
  const scale = Math.min(1, TRACK_MAX / Math.max(1, total));

  const stepLabel = step < 0 ? '准备合并 · 共 ' + count + ' 步' : phase === 'done' ? '合并完成 · 共 ' + count + ' 步' : '第 ' + (step + 1) + ' / ' + count + ' 步';
  const ruleTitle = items[activeIndex]?.title ?? '';
  const ruleNote = items[activeIndex]?.text ?? '';
 const ruleIcon = itemIcon(items[activeIndex] ?? {}, {size: 16});
  const log = items.map((item, index) => {
    const done = index < step || (index === step && progress >= 1);
    const state = done ? 'done' : index === step ? 'current' : 'pending';
    const visible = index <= step;
    const mark = done ? '✓' : state === 'current' ? '合并中' : '';
    return '<li class="va-tm-log-row" data-log-index="' + index + '" data-state="' + state + '">' +
      '<span class="va-tm-log-n">' + String(index + 1).padStart(2, '0') + '</span>' +
      '<span class="va-tm-log-text">' + (visible ? esc(item.title) : '待揭示') + '</span>' +
      '<span class="va-tm-log-mark">' + mark + '</span></li>';
  }).join('');

  return css + '<div class="va-token-merge" data-token-merge-step="' + step + '" data-token-merge-phase="' + phase +
    '" data-token-count="' + tokensShown + '" data-step-count="' + count + '" role="group" aria-label="token 合并过程">' +
    '<div class="va-tm-main">' +
    '<div class="va-tm-kicker">' + stepLabel + '</div>' +
    '<div class="va-tm-rule" title="' + esc(ruleTitle) + '">' + ruleIcon + '<span>' + esc(ruleTitle) + '</span></div>' +
    '<div class="va-tm-note" title="' + esc(ruleNote) + '">' + esc(ruleNote) + '</div>' +
    '<div class="va-tm-lane"><div class="va-tm-viewport" style="width:' + round(total * scale) + 'px;height:64px">' +
    '<div class="va-tm-track" style="width:' + round(total) + 'px;transform:scale(' + round(scale) + ');transform-origin:left top">' + chips + '</div></div></div>' +
    '<div class="va-tm-caption">' + caption + '</div>' +
    '</div>' +
    '<aside class="va-tm-log" aria-label="合并记录"><div class="va-tm-log-title">合并记录</div><ol class="va-tm-log-list">' + log + '</ol></aside>' +
    '</div>';
}
