// Optional extension layer for the `cards` component.
// Supported scene.extension.type: "cards"
//
// Fields (all optional):
//   cards | items | slides: Array<string | {title|name, label|tag|kicker, text|description}>
//       (up to 7 cards; scene.items is used when no array is supplied).
//   at: seconds of the first switch (default 0.06 * duration).
//   interval: seconds per focus card (default spreads one pass over the scene).
//   loop: boolean, default true; false stops at the last card.
//   startIndex | focusIndex: first focus index, default 0.
//   title, caption: header strings.
//
// The layer shows one focus card, previous/next previews and a bottom label/description
// that switch together with focus. Only context.time drives the state; a non-matching
// extension returns "".
import {esc} from '../core/html.js';

const TYPE = 'cards';
const CARD_CAP = 7;
const DEFAULT_CARDS = Object.freeze([
  {title: '输入', label: '起点', text: '当前问题与已知约束'},
  {title: '判断', label: '分岔', text: '比较可选路径'},
  {title: '证据', label: '支撑', text: '保留可复核的出处'},
  {title: '取舍', label: '权衡', text: '说明代价与边界'},
  {title: '结论', label: '落点', text: '形成可执行的下一步'}
]);

const CSS = `<style>
.va-ext-cards{height:120px;max-height:100%;width:100%;min-width:0;box-sizing:border-box;flex:0 1 auto;min-height:0;padding:6px 10px 7px;display:flex;flex-direction:column;gap:5px;overflow:hidden;background:var(--va-paper);color:var(--va-ink);border:1px solid var(--va-rule);border-top:2px solid var(--va-accent);border-radius:3px;font:400 10.5px/1.25 system-ui,-apple-system,"Noto Sans CJK SC",sans-serif;text-align:left}
.va-ext-cards *{box-sizing:border-box}
.va-ext-cards-head{display:flex;align-items:baseline;gap:8px;flex:none;min-width:0;height:16px;overflow:hidden}
.va-ext-cards-head>b{font-size:11px;font-weight:700;color:var(--va-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%}
.va-ext-cards-caption{color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-size:9.5px}
.va-ext-cards-meta{margin-left:auto;color:var(--va-muted);white-space:nowrap;flex:none;font-variant-numeric:tabular-nums;font-size:9.5px}
.va-ext-cards-stage{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.85fr) minmax(0,1fr);gap:6px;flex:1;min-height:0;align-items:stretch;overflow:hidden}
.va-ext-cards-side{min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:5px 8px;border:1px solid var(--va-rule);background:var(--va-paper);color:var(--va-muted);overflow:hidden}
.va-ext-cards-side small{font-size:8.5px;line-height:1.2;color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-cards-side b{font-size:11px;font-weight:600;line-height:1.25;color:var(--va-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-cards-focus{min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:6px 12px;border:1px solid var(--va-rule);border-top:3px solid var(--va-accent);background:var(--va-soft);color:var(--va-ink);text-align:center;overflow:hidden}
.va-ext-cards-focus b{font-size:17px;font-weight:700;line-height:1.2;color:var(--va-accent);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-cards-focus small{font-size:8.5px;line-height:1.2;color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.va-ext-cards-bottom{display:flex;align-items:center;gap:6px;flex:none;height:21px;min-width:0;overflow:hidden}
.va-ext-cards-tag{flex:none;max-width:22%;padding:1px 6px;border-radius:2px;background:var(--va-accent);color:var(--va-paper);font-size:9px;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-cards-desc{flex:1;min-width:0;font-size:10px;line-height:1.3;color:var(--va-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-cards-dots{display:flex;align-items:center;gap:3px;flex:none}
.va-ext-cards-dots i{display:block;width:5px;height:5px;border-radius:50%;background:var(--va-rule)}
.va-ext-cards-dots i[data-ext-on="1"]{width:11px;border-radius:3px;background:var(--va-accent)}
</style>`;

const clamp01 = value => Math.max(0, Math.min(1, value));
const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const str = (value, fallback) => value === undefined || value === null || value === '' ? fallback : String(value);
const first = (...values) => values.find(value => value !== undefined && value !== null);
const dec = (value, digits = 2) => Number.isFinite(value) ? value.toFixed(digits) : '0';

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || Array.isArray(ext) || ext.type !== TYPE) return '';
  const safeScene = scene || {};
  const durationValue = Number(safeScene.duration);
  const duration = Number.isFinite(durationValue) && durationValue > 0 ? durationValue : 10;
  const rawTime = Number(context?.time);
  const time = Number.isFinite(rawTime) ? Math.max(0, rawTime) : 0;
  const extCards = Array.isArray(ext.cards) ? ext.cards : Array.isArray(ext.items) ? ext.items
    : Array.isArray(ext.slides) ? ext.slides : null;
  let raw = DEFAULT_CARDS;
  let source = 'default';
  if (extCards && extCards.length > 0) {
    raw = extCards;
    source = 'extension';
  } else if (Array.isArray(safeScene.items) && safeScene.items.length > 0) {
    raw = safeScene.items;
    source = 'items';
  }
  const cards = raw.slice(0, CARD_CAP).map((entry, index) => {
    if (entry && typeof entry === 'object') {
      return {
        title: str(first(entry.title, entry.name, entry.heading, entry.label), `卡片 ${index + 1}`),
        label: str(first(entry.label, entry.tag, entry.kicker), ''),
        text: str(first(entry.text, entry.description, entry.body, entry.summary), '')
      };
    }
    return {title: str(entry, `卡片 ${index + 1}`), label: '', text: ''};
  });
  const n = Math.max(1, cards.length);
  const at = num(ext.at, duration * 0.06);
  const interval = Math.max(0.1, num(ext.interval, Math.max(0.2, (duration * 0.88 - at) / n)));
  const loop = ext.loop !== false;
  const startRaw = first(ext.startIndex, ext.focusIndex, ext.initialIndex);
  const startIndex = ((Math.trunc(num(startRaw, 0)) % n) + n) % n;
  const rawIndex = time < at ? 0 : Math.max(0, Math.floor((time - at) / interval + 1e-9));
  const focus = loop ? ((startIndex + rawIndex) % n + n) % n
    : Math.min(n - 1, startIndex + rawIndex);
  let phase;
  if (time < at) phase = 'waiting';
  else if (n <= 1) phase = 'settled';
  else if (!loop && rawIndex >= n - 1) phase = 'settled';
  else phase = 'rotating';
  let prev = -1;
  let next = -1;
  if (n > 1) {
    if (loop) {
      prev = (focus - 1 + n) % n;
      next = (focus + 1) % n;
    } else {
      prev = focus > 0 ? focus - 1 : -1;
      next = focus < n - 1 ? focus + 1 : -1;
    }
  }
  const stepStart = at + rawIndex * interval;
  const enter = time < at ? 0 : clamp01((time - stepStart) / Math.min(0.35, interval));
  const focusOpacity = time < at ? 0.55 : 0.55 + 0.45 * enter;
  const bottomOpacity = time < at ? 0.65 : 0.65 + 0.35 * enter;
  const preview = (role, index, caption) => {
    if (index < 0) {
      return `<div class="va-ext-cards-side" data-ext-role="${role}" data-ext-card="-1">` +
        `<small>${caption}</small><b>—</b></div>`;
    }
    return `<div class="va-ext-cards-side" data-ext-role="${role}" data-ext-card="${index}"` +
      ` style="opacity:0.62"><small>${caption}</small>` +
      `<b title="${esc(cards[index].title)}">${esc(cards[index].title)}</b></div>`;
  };
  const focusCard = cards[focus];
  const dots = cards.map((_, index) =>
    `<i data-ext-dot="${index}" data-ext-on="${index === focus ? 1 : 0}"></i>`).join('');
  const tag = focusCard.label ? `<span class="va-ext-cards-tag" title="${esc(focusCard.label)}">${esc(focusCard.label)}</span>` : '';
  const caption = ext.caption ? `<span class="va-ext-cards-caption">${esc(ext.caption)}</span>` : '';
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-total="${n}"` +
    ` data-ext-step="${loop ? rawIndex : Math.min(rawIndex, n - 1)}" data-ext-focus="${focus}"` +
    ` data-ext-prev="${prev}" data-ext-next="${next}" data-ext-loop="${loop ? 1 : 0}"` +
    ` data-ext-label="${esc(focusCard.label)}" data-ext-text="${esc(focusCard.text)}"`;
  return CSS + `<div class="va-ext-cards" data-ext-type="${TYPE}" ${rootAttrs}>` +
    `<div class="va-ext-cards-head"><b>${esc(str(ext.title, '单主项轮播'))}</b>${caption}` +
    `<span class="va-ext-cards-meta">焦点 ${focus + 1}/${n}</span></div>` +
    `<div class="va-ext-cards-stage">${preview('prev', prev, '上一项')}` +
    `<div class="va-ext-cards-focus" data-ext-role="focus" data-ext-card="${focus}"` +
    ` style="opacity:${dec(focusOpacity, 2)}"><b title="${esc(focusCard.title)}">${esc(focusCard.title)}</b>` +
    `<small>焦点卡</small></div>${preview('next', next, '下一项')}</div>` +
    `<div class="va-ext-cards-bottom" data-ext-label="${esc(focusCard.label)}" data-ext-focus="${focus}"` +
    ` style="opacity:${dec(bottomOpacity, 2)}">${tag}` +
    `<span class="va-ext-cards-desc" title="${esc(focusCard.text)}">${esc(focusCard.text || '—')}</span>` +
    `<span class="va-ext-cards-dots">${dots}</span></div></div>`;
}
