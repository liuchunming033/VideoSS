// Optional extension layer for the `token-merge` component.
// Supported scene.extension.type: "token-merge"
//
// Fields (all optional):
//   longestMatch | reference | left | a | tokensA | segmentsA:
//       tokens of the first segmentation. Each entry is a string or {text, id};
//       an object wrapper {label, tokens|segments|items} is accepted as well.
//   replay | merged | right | b | tokensB | segmentsB:
//       tokens of the second segmentation, same shape as above.
//   labels {left, right}, leftLabel, rightLabel: lane captions
//       (defaults: "最长匹配" / "合并记录重放").
//   at, stagger: seconds for the start and per-token scan step.
//   title, caption: header strings.
//
// When neither side is supplied, scene.initialTokens plus scene.items[].from/to are
// replayed into a merged segmentation; the initial segmentation becomes the left lane.
// Without scene data, two small illustrative segmentations with ids are shown.
// Only context.time drives the scan/diff states; a non-matching extension returns "".
import {esc} from '../core/html.js';

const TYPE = 'token-merge';
const TOKEN_CAP = 10;
const TONES = ['accent', 'secondary', 'highlight'];
const DEFAULT_LEFT = Object.freeze([
  {text: 'low', id: '3101'},
  {text: 'est', id: '3102'}
]);
const DEFAULT_RIGHT = Object.freeze([
  {text: 'lo', id: '7'},
  {text: 'west', id: '8'}
]);

const CSS = `<style>
.va-ext-token{height:120px;max-height:100%;width:100%;min-width:0;box-sizing:border-box;flex:0 1 auto;min-height:0;padding:6px 10px 7px;display:flex;flex-direction:column;gap:5px;overflow:hidden;background:var(--va-paper);color:var(--va-ink);border:1px solid var(--va-rule);border-top:2px solid var(--va-accent);border-radius:3px;font:400 10.5px/1.25 system-ui,-apple-system,"Noto Sans CJK SC",sans-serif;text-align:left}
.va-ext-token *{box-sizing:border-box}
.va-ext-token-head{display:flex;align-items:baseline;gap:8px;flex:none;min-width:0;height:16px;overflow:hidden}
.va-ext-token-head>b{font-size:11px;font-weight:700;color:var(--va-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%}
.va-ext-token-caption{color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-size:9.5px}
.va-ext-token-meta{margin-left:auto;color:var(--va-muted);white-space:nowrap;flex:none;font-variant-numeric:tabular-nums;font-size:9.5px}
.va-ext-token-rows{display:flex;flex-direction:column;justify-content:center;gap:4px;flex:1;min-height:0}
.va-ext-token-row{display:grid;grid-template-columns:minmax(80px,.9fr) minmax(0,5.5fr);gap:8px;align-items:center;min-width:0;min-height:0}
.va-ext-token-side{font-size:10px;font-weight:700;color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-left:2px solid var(--va-rule);padding-left:5px}
.va-ext-token-row[data-ext-side="left"] .va-ext-token-side{color:var(--va-accent);border-left-color:var(--va-accent)}
.va-ext-token-row[data-ext-side="right"] .va-ext-token-side{color:var(--va-secondary);border-left-color:var(--va-secondary)}
.va-ext-token-row[data-ext-active="1"] .va-ext-token-side{background:var(--va-soft)}
.va-ext-token-chips{display:flex;flex-wrap:wrap;gap:3px;min-width:0;align-content:center}
.va-ext-token-chip{position:relative;display:inline-flex;align-items:baseline;gap:4px;padding:3px 7px;border:1px solid var(--va-rule);border-radius:2px;background:var(--va-soft);color:var(--va-muted);white-space:nowrap;line-height:1.2;font-size:11px}
.va-ext-token-chip b{font-weight:700}
.va-ext-token-chip i{font-style:normal;font-size:8.5px;opacity:.8;font-variant-numeric:tabular-nums}
.va-ext-token-chip[data-ext-seen="1"][data-ext-tone="accent"]{background:var(--va-accent);border-color:var(--va-accent);color:var(--va-paper)}
.va-ext-token-chip[data-ext-seen="1"][data-ext-tone="secondary"]{background:var(--va-secondary);border-color:var(--va-secondary);color:var(--va-paper)}
.va-ext-token-chip[data-ext-seen="1"][data-ext-tone="highlight"]{background:var(--va-highlight);border-color:var(--va-highlight);color:var(--va-ink)}
.va-ext-token-chip[data-ext-active="1"]{box-shadow:0 0 0 2px var(--va-paper),0 0 0 3px var(--va-ink)}
.va-ext-token-chip[data-ext-diff="1"]::after{content:"≠";position:absolute;top:-6px;right:-5px;min-width:12px;height:12px;line-height:12px;text-align:center;border-radius:50%;background:var(--va-ink);color:var(--va-paper);font-size:9px;font-weight:700}
</style>`;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const str = (value, fallback) => value === undefined || value === null || value === '' ? fallback : String(value);
const first = (...values) => values.find(value => value !== undefined && value !== null);

function tokenList(raw) {
  if (!Array.isArray(raw)) return null;
  const tokens = [];
  for (const entry of raw) {
    if (tokens.length >= TOKEN_CAP) break;
    let text;
    let id = '';
    if (entry && typeof entry === 'object') {
      text = first(entry.text, entry.token, entry.value, entry.label);
      const idRaw = first(entry.id, entry.tokenId, entry.token_id, entry.tokenID);
      id = idRaw === undefined || idRaw === null ? '' : String(idRaw);
    } else if (entry !== undefined && entry !== null) {
      text = String(entry);
    }
    if (text === undefined || text === null) continue;
    text = String(text);
    if (!text) continue;
    tokens.push({text, id});
  }
  return tokens.length > 0 ? tokens : null;
}

function pickTokens(value) {
  if (value === undefined || value === null) return null;
  if (Array.isArray(value)) return tokenList(value);
  if (typeof value === 'object') return tokenList(first(value.tokens, value.segments, value.items, value.pieces));
  return null;
}

function firstTokens(candidates) {
  for (const candidate of candidates) {
    const tokens = pickTokens(candidate);
    if (tokens) return {tokens, raw: candidate};
  }
  return null;
}

function labelOf(value, fallback) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return str(first(value.label, value.name, value.title), fallback);
  }
  return fallback;
}

function deriveScenePair(scene) {
  const initial = Array.isArray(scene.initialTokens) ? tokenList(scene.initialTokens) : null;
  if (!initial) return null;
  const left = initial.map((token, index) => ({...token, id: token.id || String(index)}));
  let sequence = left.slice();
  let nextId = sequence.length;
  const records = Array.isArray(scene.items) ? scene.items : [];
  records.forEach(record => {
    const item = record && typeof record === 'object' ? record : {};
    const from = Array.isArray(item.from) ? item.from.map(String) : [];
    const mergedText = first(item.to, item.merged, item.result);
    if (from.length < 2 || mergedText === undefined || mergedText === null) return;
    let at = -1;
    for (let index = 0; index < sequence.length - 1; index++) {
      if (sequence[index].text === from[0] && sequence[index + 1].text === from[1]) {
        at = index;
        break;
      }
    }
    if (at < 0) return;
    const idRaw = first(item.id, item.mergeId, item.tokenId);
    const merged = {
      text: String(mergedText),
      id: idRaw === undefined || idRaw === null ? String(nextId++) : String(idRaw)
    };
    sequence = [...sequence.slice(0, at), merged, ...sequence.slice(at + 2)];
  });
  return {left, right: sequence};
}

function row(side, sideLabel, tokens, seen, activeRow, activeIndex, diffAt, diffRevealed) {
  const active = activeRow === side || activeRow === 'diff';
  const chips = tokens.map((token, index) => {
    const seenNow = index < seen;
    const marked = diffAt(index) && index < diffRevealed;
    const current = active && activeIndex === index;
    return `<span class="va-ext-token-chip" data-ext-side="${side}" data-ext-token="${index}"` +
      ` data-ext-token-id="${esc(token.id)}" data-ext-seen="${seenNow ? 1 : 0}"` +
      ` data-ext-diff="${marked ? 1 : 0}" data-ext-active="${current ? 1 : 0}"` +
      ` data-ext-tone="${TONES[index % TONES.length]}">` +
      `<b>${esc(token.text)}</b><i>id ${token.id ? esc(token.id) : '—'}</i></span>`;
  }).join('');
  return `<div class="va-ext-token-row" data-ext-side="${side}" data-ext-active="${active ? 1 : 0}">` +
    `<span class="va-ext-token-side" title="${esc(sideLabel)}">${esc(sideLabel)}</span>` +
    `<div class="va-ext-token-chips">${chips || '<span class="va-ext-token-side">—</span>'}</div></div>`;
}

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || Array.isArray(ext) || ext.type !== TYPE) return '';
  const safeScene = scene || {};
  const durationValue = Number(safeScene.duration);
  const duration = Number.isFinite(durationValue) && durationValue > 0 ? durationValue : 10;
  const rawTime = Number(context?.time);
  const time = Number.isFinite(rawTime) ? Math.max(0, rawTime) : 0;
  const labels = ext.labels && typeof ext.labels === 'object' ? ext.labels : {};

  const leftFound = firstTokens([ext.longestMatch, ext.reference, ext.left, ext.a,
    ext.tokensA, ext.segmentsA]);
  const rightFound = firstTokens([ext.replay, ext.merged, ext.right, ext.b,
    ext.tokensB, ext.segmentsB]);
  let left;
  let right;
  let source;
  if (leftFound || rightFound) {
    left = leftFound ? leftFound.tokens : rightFound.tokens;
    right = rightFound ? rightFound.tokens : leftFound.tokens;
    source = 'extension';
  } else {
    const pair = deriveScenePair(safeScene);
    if (pair) {
      left = pair.left;
      right = pair.right;
      source = 'items';
    } else {
      left = DEFAULT_LEFT;
      right = DEFAULT_RIGHT;
      source = 'default';
    }
  }
  const leftLabel = str(labels.left, labelOf(leftFound && leftFound.raw, str(ext.leftLabel, '最长匹配')));
  const rightLabel = str(labels.right, labelOf(rightFound && rightFound.raw, str(ext.rightLabel, '合并记录重放')));

  const steps = Math.max(1, left.length, right.length);
  const at = num(ext.at, duration * 0.08);
  const step = Math.max(0.04, num(ext.stagger, Math.max(0.06, (duration * 0.84 - at) / (steps * 3))));
  const span = steps * step;
  const leftEnd = at + span;
  const rightEnd = leftEnd + span;
  const diffEnd = rightEnd + span;
  const phase = time < at ? 'waiting' : time < leftEnd ? 'left'
    : time < rightEnd ? 'right' : time < diffEnd ? 'diff' : 'done';
  const clampIndex = value => clamp(Math.floor(value), 0, steps - 1);
  let activeRow = 'none';
  let activeIndex = -1;
  let leftSeen = 0;
  let rightSeen = 0;
  let diffRevealed = 0;
  let stepCount = 0;
  if (phase === 'left') {
    activeRow = 'left';
    activeIndex = clampIndex((time - at) / step);
    leftSeen = activeIndex + 1;
    stepCount = activeIndex;
  } else if (phase === 'right') {
    activeRow = 'right';
    activeIndex = clampIndex((time - leftEnd) / step);
    leftSeen = left.length;
    rightSeen = activeIndex + 1;
    stepCount = steps + activeIndex;
  } else if (phase === 'diff') {
    activeRow = 'diff';
    activeIndex = clampIndex((time - rightEnd) / step);
    leftSeen = left.length;
    rightSeen = right.length;
    diffRevealed = activeIndex + 1;
    stepCount = steps * 2 + activeIndex;
  } else if (phase === 'done') {
    leftSeen = left.length;
    rightSeen = right.length;
    diffRevealed = steps;
    stepCount = steps * 3;
  }
  const diffAt = index => {
    const leftToken = left[index];
    const rightToken = right[index];
    if (!leftToken || !rightToken) return true;
    return leftToken.text !== rightToken.text || leftToken.id !== rightToken.id;
  };
  const totalDiffs = Array.from({length: steps}, (_, index) => diffAt(index))
    .filter(Boolean).length;
  const diffsVisible = phase === 'done' ? totalDiffs
    : phase === 'diff' ? Array.from({length: Math.min(diffRevealed, steps)}, (_, index) => diffAt(index))
      .filter(Boolean).length : 0;

  const rows = row('left', leftLabel, left, leftSeen, activeRow, activeIndex, diffAt, diffRevealed) +
    row('right', rightLabel, right, rightSeen, activeRow, activeIndex, diffAt, diffRevealed);
  const title = str(ext.title, '两套切词对照');
  const caption = ext.caption ? `<span class="va-ext-token-caption">${esc(ext.caption)}</span>` : '';
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-step="${stepCount}"` +
    ` data-ext-active-row="${activeRow}" data-ext-active-index="${activeIndex}"` +
    ` data-ext-diffs="${diffsVisible}" data-ext-total-diffs="${totalDiffs}"` +
    ` data-ext-left-count="${left.length}" data-ext-right-count="${right.length}"`;
  return CSS + `<div class="va-ext-token" data-ext-type="${TYPE}" ${rootAttrs}>` +
    `<div class="va-ext-token-head"><b>${esc(title)}</b>${caption}` +
    `<span class="va-ext-token-meta">不同 ${diffsVisible}/${totalDiffs} · token ${left.length} ⇄ ${right.length}</span></div>` +
    `<div class="va-ext-token-rows">${rows}</div></div>`;
}
