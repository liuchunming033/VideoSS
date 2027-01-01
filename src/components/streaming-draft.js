import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// streaming-draft: a single fixed slot receives tokens one by one. A token with
// a `revision` is replaced in place (the old wording crosses out while the new
// wording fades in), completed sentences recede into a faded history strip, and
// the final text settles in the same slot. Pure function of context.time.

const END_CHARS = '。！？!?';

const css = `<style>
.va-streaming-draft{--va-sd-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-sd-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;flex:none;height:300px;max-height:100%;min-width:0;padding:11px 14px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:var(--va-sd-sans);text-align:left}
.va-streaming-draft *{box-sizing:border-box}
.va-streaming-draft .va-sd-head{display:flex;flex:none;align-items:center;justify-content:space-between;gap:10px;min-width:0}
.va-streaming-draft .va-sd-eyebrow{flex:none;color:var(--va-accent);font-size:10.5px;font-weight:750;line-height:1.3;letter-spacing:.09em}
.va-streaming-draft .va-sd-chips{display:flex;flex:none;gap:5px;white-space:nowrap}
.va-streaming-draft .va-sd-chip{padding:2px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 40%,var(--va-paper));border-radius:2px;color:var(--va-muted);font:600 9px/1.25 var(--va-sd-mono);letter-spacing:.04em}
.va-streaming-draft .va-sd-chip[data-active="true"]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 12%,var(--va-paper));color:var(--va-accent);font-weight:750}
.va-streaming-draft .va-sd-rail{display:flex;flex:none;align-items:center;gap:5px;min-width:0;margin-top:6px;overflow:hidden;white-space:nowrap}
.va-streaming-draft .va-sd-pill{display:inline-flex;flex:none;align-items:center;gap:3px;max-width:160px;min-width:0;padding:2px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 34%,var(--va-paper));border-radius:10px;background:var(--va-paper);color:var(--va-muted);font-size:9.5px;font-weight:600;line-height:1.25;overflow:hidden}
.va-streaming-draft .va-sd-pill .va-icon{flex:none;display:block}
.va-streaming-draft .va-sd-pill span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-streaming-draft .va-sd-pill[data-token-state="pending"]{opacity:.42}
.va-streaming-draft .va-sd-pill[data-token-state="draft"]{color:var(--va-ink);border-color:color-mix(in srgb,var(--va-rule) 55%,var(--va-paper))}
.va-streaming-draft .va-sd-pill[data-token-state="revising"],.va-streaming-draft .va-sd-pill[data-token-state="revised"]{color:var(--va-accent);border-color:color-mix(in srgb,var(--va-accent) 45%,var(--va-paper));background:color-mix(in srgb,var(--va-accent) 7%,var(--va-paper))}
.va-streaming-draft .va-sd-pill[data-token-state="final"]{color:var(--va-paper);border-color:var(--va-accent);background:var(--va-accent)}
.va-streaming-draft .va-sd-history{display:flex;flex:none;flex-direction:column;justify-content:flex-end;gap:3px;height:63px;margin-top:7px;padding:5px 10px 5px 11px;border-left:2px solid color-mix(in srgb,var(--va-rule) 30%,var(--va-paper));border-radius:0 4px 4px 0;background:color-mix(in srgb,var(--va-soft) 18%,var(--va-paper));overflow:hidden}
.va-streaming-draft .va-sd-hsent{min-width:0;color:var(--va-ink);font-size:11.5px;font-weight:500;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-streaming-draft .va-sd-hint{color:var(--va-muted);font-style:italic}
.va-streaming-draft .va-sd-stage{display:flex;flex:1 1 auto;align-items:center;min-height:0;min-width:0;margin-top:7px;padding:8px 14px;border:1px solid color-mix(in srgb,var(--va-rule) 36%,var(--va-paper));border-radius:5px;background:var(--va-paper);overflow:hidden}
.va-streaming-draft .va-sd-draft{width:100%;min-width:0;max-height:100%;overflow:hidden;color:var(--va-ink);font-size:19px;font-weight:600;line-height:1.55;letter-spacing:.01em;overflow-wrap:anywhere}
.va-streaming-draft .va-sd-draft[data-draft-state="draft"]{color:color-mix(in srgb,var(--va-ink) 84%,var(--va-muted))}
.va-streaming-draft .va-sd-draft[data-draft-state="final"]{font-weight:700}
.va-streaming-draft .va-sd-placeholder{color:var(--va-muted);font-size:14px;font-weight:500}
.va-streaming-draft .va-sd-final-tag{display:inline-block;margin-right:8px;padding:2px 6px;border:1px solid var(--va-accent);border-radius:2px;color:var(--va-accent);font:750 9px/1.2 var(--va-sd-mono);letter-spacing:.08em;vertical-align:3px}
.va-streaming-draft .va-sd-final-text{padding:1px 2px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 7%,transparent);-webkit-box-decoration-break:clone;box-decoration-break:clone}
.va-streaming-draft .va-sd-tok{display:inline;white-space:pre-wrap}
.va-streaming-draft .va-sd-tok[data-token-state="revised"]{padding:1px 2px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 10%,transparent);box-shadow:inset 0 -1px 0 color-mix(in srgb,var(--va-accent) 45%,transparent)}
.va-streaming-draft .va-sd-tok[data-token-state="revising"]{display:inline-grid;vertical-align:baseline}
.va-streaming-draft .va-sd-tok[data-token-state="revising"]>*{grid-area:1/1;min-width:0}
.va-streaming-draft .va-sd-old{color:var(--va-muted);text-decoration:line-through;text-decoration-thickness:1px}
.va-streaming-draft .va-sd-new{padding:1px 2px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 12%,transparent);color:var(--va-ink);text-decoration:none;box-shadow:inset 0 -1px 0 color-mix(in srgb,var(--va-accent) 55%,transparent)}
.va-streaming-draft .va-sd-cursor{display:inline-block;width:2px;height:1.05em;margin-left:2px;vertical-align:-2px;background:var(--va-accent)}
.va-streaming-draft .va-sd-foot{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;margin-top:8px;color:var(--va-muted);font-size:10px;line-height:1.3}
.va-streaming-draft .va-sd-phase{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-streaming-draft .va-sd-phase b{color:var(--va-ink);font-weight:750}
.va-streaming-draft .va-sd-meta{flex:none;font:600 9.5px/1.2 var(--va-sd-mono);white-space:nowrap}
</style>`;

function finite(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function cue(context, at, length, limit) {
  if (!context || typeof context.cue !== 'function') return;
  const max = finite(limit, 0);
  if (!(max > 0.05)) return;
  let start = clamp(finite(at, 0), 0, Math.max(0, max - 0.05));
  let duration = finite(length, 0);
  if (!(duration > 0)) return;
  start = Math.floor(start * 1000) / 1000;
  duration = Math.floor(Math.min(duration, max - start) * 1000) / 1000;
  if (duration < 0.001) return;
  try {
    context.cue({at: start, duration, preset: 'none'});
  } catch (error) {
    // Rendering stays a pure time function even if a host rejects an event.
  }
}

function tokenState(segment, time) {
  if (!segment.hasRevision || time < segment.revAt) return 'draft';
  if (time < segment.revAt + segment.revDur) return 'revising';
  return 'revised';
}

export function render(scene, context) {
  const s = scene && typeof scene === 'object' ? scene : {};
  const rawItems = (Array.isArray(s.items) ? s.items : []).filter(x => x && typeof x === 'object').slice(0, 8);
  const segments = rawItems.map((item, index) => {
    const original = item.text === undefined || item.text === null ? String(item.title ?? '') : String(item.text);
    const revision = item.revision === undefined || item.revision === null ? null : String(item.revision);
    return {
      index,
      icon: item.icon,
      title: item.title === undefined || item.title === null ? '' : String(item.title),
      original,
      revision,
      hasRevision: revision !== null && revision !== original,
      appearAt: 0,
      enterDur: 0.2,
      revAt: Infinity,
      revDur: 0
    };
  }).filter(segment => segment.original.length > 0 || (segment.revision !== null && segment.revision.length > 0));
  const ctx = context && typeof context === 'object' ? context : {};
  const duration = Math.max(0.2, finite(s.duration, 10));
  const time = clamp(finite(ctx.time, 0), 0, duration);
  const declaredFinal = typeof s.finalText === 'string' && s.finalText.trim() ? s.finalText.trim().slice(0, 600) : '';
  if (!segments.length && !declaredFinal) return '';
  const hasTokens = segments.length > 0;

  const lead = duration * 0.05;
  const streamEnd = duration * 0.64;
  const gap = hasTokens ? Math.max(0.05, (streamEnd - lead) / segments.length) : 0.1;
  const finalStart = hasTokens ? duration * 0.78 : 0;
  const finalDuration = Math.max(0.05, Math.min(0.7, duration - finalStart));
  segments.forEach(segment => {
    segment.appearAt = lead + segment.index * gap;
    segment.enterDur = clamp(Math.min(0.35, gap * 0.6), 0.05, 0.35);
    if (segment.hasRevision) {
      let revisionAt = segment.appearAt + Math.min(0.9, Math.max(0.2, gap * 0.45));
      revisionAt = Math.min(revisionAt, finalStart - 0.12);
      segment.revAt = Math.max(segment.appearAt + 0.05, revisionAt);
      segment.revDur = clamp(Math.min(0.5, Math.max(0.08, gap * 0.35), finalStart - segment.revAt), 0.06, 0.5);
    }
  });

  if (hasTokens) cue(ctx, 0, Math.min(0.4, duration * 0.2), duration);
  segments.forEach(segment => {
    cue(ctx, segment.appearAt, segment.enterDur, duration);
    if (segment.hasRevision) cue(ctx, segment.revAt, segment.revDur, duration);
  });
  cue(ctx, finalStart, Math.max(0.05, duration - finalStart), duration);

  const isFinal = !hasTokens || time >= finalStart;
  const appearedCount = segments.filter(segment => time >= segment.appearAt).length;
  const revisionStarted = segments.some(segment => segment.hasRevision && time >= segment.revAt);
  const revisingNow = segments.some(segment => segment.hasRevision && time >= segment.revAt && time < segment.revAt + segment.revDur);
  const streamingPhase = isFinal ? 'final' : revisionStarted ? 'revising' : 'streaming';
  const draftState = isFinal ? 'final' : revisionStarted ? 'revised' : 'draft';
  const finalProgress = isFinal ? clamp((time - finalStart) / finalDuration, 0, 1) : 0;
  const finalEase = 1 - (1 - finalProgress) ** 2;

  const fallbackFinal = segments.map(segment => (segment.hasRevision ? segment.revision : segment.original)).join('').trim();
  const finalText = declaredFinal || fallbackFinal || '—';

  // Group the visible segments into sentences. The last sentence stays in the
  // fixed draft slot; earlier sentences recede into the fading history strip.
  const sentences = [];
  let open = {parts: [], done: false, completedAt: null};
  for (const segment of segments) {
    if (time < segment.appearAt) continue;
    const state = tokenState(segment, time);
    const text = state === 'draft' ? segment.original : (segment.revision ?? segment.original);
    if (!text) continue;
    const pieces = [];
    let buffer = '';
    for (const char of text) {
      buffer += char;
      if (END_CHARS.includes(char)) {
        pieces.push({text: buffer, end: true});
        buffer = '';
      }
    }
    if (buffer) pieces.push({text: buffer, end: false});
    let first = true;
    for (const piece of pieces) {
      open.parts.push({segment, text: piece.text, end: piece.end, first});
      first = false;
      if (piece.end) {
        sentences.push({parts: open.parts, done: true, completedAt: segment.appearAt});
        open = {parts: [], done: false, completedAt: null};
      }
    }
  }
  if (open.parts.length) sentences.push({parts: open.parts, done: false, completedAt: null});
  const current = sentences.length ? sentences[sentences.length - 1] : null;
  const history = sentences.slice(0, -1).slice(-2);
  const sentenceNumber = current ? sentences.length : 0;

  function partMarkup(part) {
    const segment = part.segment;
    const state = tokenState(segment, time);
    const attributes = ' data-token-index="' + segment.index + '" data-token-state="' + state + '"';
    if (state === 'revising') {
      const progress = clamp((time - segment.revAt) / segment.revDur, 0, 1);
      const eased = 1 - (1 - progress) ** 2;
      return '<span class="va-sd-tok"' + attributes + '>' +
        (part.first ? '<del class="va-sd-old" style="opacity:' + round(1 - eased) + '">' + esc(segment.original) + '</del>' : '') +
        '<ins class="va-sd-new" style="opacity:' + round(eased) + '">' + esc(part.text) + '</ins></span>';
    }
    const enter = clamp((time - segment.appearAt) / Math.max(0.05, segment.enterDur), 0, 1);
    const enterEase = 1 - (1 - enter) ** 2;
    const opacity = round(0.45 + 0.55 * enterEase);
    return '<span class="va-sd-tok"' + attributes + ' style="opacity:' + opacity + '">' + esc(part.text) + '</span>';
  }

  const historyMarkup = history.length ? history.map((sentence, index) => {
    const age = sentence.completedAt === null ? 0 : Math.max(0, time - sentence.completedAt);
    let opacity = clamp(0.78 - 0.16 * age, 0.26, 0.78);
    if (isFinal) opacity *= 0.82;
    return '<div class="va-sd-hsent" data-history-index="' + index + '" style="opacity:' + round(opacity) + '">' +
      sentence.parts.map(part => esc(part.text)).join('') + '</div>';
  }).join('') : '<div class="va-sd-hsent va-sd-hint" style="opacity:.55">前序句子完成后会在这里淡出</div>';

  let draftStateNow = isFinal ? 'final' : 'draft';
  let draftContent;
  if (isFinal) {
    draftContent = '<span class="va-sd-final-tag">FINAL</span><span class="va-sd-final-text" style="opacity:' +
      round(0.4 + 0.6 * finalEase) + '">' + esc(finalText) + '</span>';
  } else if (current) {
    draftStateNow = current.parts.some(part => {
      const state = tokenState(part.segment, time);
      return state === 'revised' || state === 'revising';
    }) ? 'revised' : 'draft';
    const cursorOpacity = Math.floor(time * 2) % 2 === 0 ? 0.9 : 0.25;
    draftContent = current.parts.map(partMarkup).join('') +
      '<span class="va-sd-cursor" aria-hidden="true" style="opacity:' + cursorOpacity + '"></span>';
  } else {
    const cursorOpacity = Math.floor(time * 2) % 2 === 0 ? 0.9 : 0.25;
    draftContent = '<span class="va-sd-placeholder">等待首个 token…</span>' +
      '<span class="va-sd-cursor" aria-hidden="true" style="opacity:' + cursorOpacity + '"></span>';
  }

  const pills = segments.filter(segment => segment.title || segment.icon).map(segment => {
    const state = isFinal ? 'final' : time < segment.appearAt ? 'pending' : tokenState(segment, time);
    const label = segment.title || ('T' + (segment.index + 1));
    const shortLabel = label.length > 16 ? label.slice(0, 15) + '…' : label;
    return '<span class="va-sd-pill" data-token-index="' + segment.index + '" data-token-state="' + state + '">' +
      itemIcon(segment, {size: 12}) + '<span title="' + esc(label) + '">' + esc(shortLabel) + '</span></span>';
  }).join('');

  let phaseText;
  if (isFinal) phaseText = '<b>定稿</b> 整段文本在原位置确认';
  else if (revisingNow) phaseText = '<b>修订</b> 原位替换已吐出的 token';
  else if (revisionStarted) phaseText = '<b>修订完成</b> 等待最终确认';
  else if (appearedCount >= segments.length) phaseText = '<b>草稿已吐完</b> 等待最终确认';
  else phaseText = '<b>草稿</b> 同一位置逐段吐出 token';
  const meta = '第 ' + sentenceNumber + ' 句 · token ' + appearedCount + ' / ' + segments.length;
  const chip = (state, label) => '<span class="va-sd-chip" data-state="' + state + '" data-active="' +
    (draftState === state ? 'true' : 'false') + '">' + label + '</span>';

  return css +
    '<div class="va-streaming-draft" role="group" aria-label="流式文本的暂定与定稿" data-streaming-phase="' + streamingPhase +
    '" data-draft-state="' + draftState + '" data-token-count="' + segments.length + '" data-tokens-shown="' + appearedCount +
    '" data-sentence-index="' + sentenceNumber + '" data-final="' + (isFinal ? 'true' : 'false') + '">' +
    '<div class="va-sd-head"><span class="va-sd-eyebrow">STREAMING DRAFT</span><span class="va-sd-chips">' +
      chip('draft', 'DRAFT · 草稿') + chip('revised', 'REVISED · 修订') + chip('final', 'FINAL · 定稿') + '</span></div>' +
    (pills ? '<div class="va-sd-rail" aria-label="token 序列">' + pills + '</div>' : '') +
    '<div class="va-sd-history" aria-label="历史句">' + historyMarkup + '</div>' +
    '<div class="va-sd-stage"><div class="va-sd-draft" data-draft-state="' + draftStateNow + '" data-sentence-done="' +
      (current && current.done ? 'true' : 'false') + '">' + draftContent + '</div></div>' +
    '<div class="va-sd-foot"><span class="va-sd-phase">' + phaseText + '</span><span class="va-sd-meta">' + meta + '</span></div>' +
    '</div>';
}
