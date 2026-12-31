import {esc} from '../core/html.js';
import {round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// token-heatmap: every item is one token. Its value is a signed advantage-like
// score; the background is shaded by |value| / max(|min|,|max|) and coloured by
// sign. Tokens are revealed in reading order along a deterministic scan.
export function heatAt(duration, index, count) {
  if (index <= 0 || count <= 1) return 0;
  return round(duration * .66 * index / (count - 1));
}

function signed(value, decimals) {
  const fixed = Math.abs(value).toFixed(decimals);
  if (value > 0) return '+' + fixed;
  if (value < 0) return '−' + fixed;
  return fixed;
}

function plain(value, decimals) {
  const fixed = Number(value).toFixed(decimals);
  if (decimals === 0) return fixed;
  return fixed.replace(/0+$/, '').replace(/\.$/, '');
}

const css = `<style>
.va-token-heatmap{--va-thm-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-thm-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:grid;grid-template-columns:minmax(0,1fr) 242px;gap:18px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-thm-sans);text-align:left}
.va-token-heatmap *{box-sizing:border-box}
.va-token-heatmap .va-thm-paper{display:flex;align-items:center;min-width:0;min-height:0;padding:14px 18px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper))}
.va-token-heatmap .va-thm-text{width:100%;max-height:100%;overflow:hidden;line-height:1.8;overflow-wrap:anywhere}
.va-token-heatmap[data-size="xl"] .va-thm-text{font-size:24px}
.va-token-heatmap[data-size="lg"] .va-thm-text{font-size:21px}
.va-token-heatmap[data-size="md"] .va-thm-text{font-size:18px}
.va-token-heatmap[data-size="sm"] .va-thm-text{font-size:16px}
.va-token-heatmap[data-size="xs"] .va-thm-text{font-size:14px}
.va-token-heatmap .va-thm-token{position:relative;display:inline-block;margin:0 1px 1px 0;padding:1px 4px 2px;border-radius:4px;color:var(--va-ink);font-family:var(--va-thm-mono);font-weight:650;line-height:1.8;white-space:pre}
.va-token-heatmap .va-thm-token[data-revealed="false"]{color:color-mix(in srgb,var(--va-ink) 62%,var(--va-paper))}
.va-token-heatmap .va-thm-token[data-current="true"]{box-shadow:inset 0 -2px 0 var(--va-accent);color:var(--va-ink)}
.va-token-heatmap .va-thm-bg{position:absolute;left:0;right:0;top:3px;bottom:2px;z-index:0;display:block;border-radius:3px}
.va-token-heatmap .va-thm-token-text{position:relative;z-index:1}
.va-token-heatmap .va-thm-side{display:flex;flex-direction:column;min-width:0;min-height:0;padding:4px 0 2px}
.va-token-heatmap .va-thm-eyebrow{flex:none;color:var(--va-accent);font-size:11.5px;font-weight:750;line-height:1.3;letter-spacing:.06em}
.va-token-heatmap .va-thm-current{display:flex;flex:none;flex-direction:column;gap:2px;margin-top:10px;min-width:0}
.va-token-heatmap .va-thm-current-token{display:flex;align-items:center;gap:6px;min-width:0;color:var(--va-ink);font:750 30px/1.15 var(--va-thm-mono);letter-spacing:-.01em}
.va-token-heatmap .va-thm-current-token>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-token-heatmap .va-thm-current-token .va-icon{flex:none;display:block}
.va-token-heatmap .va-thm-current[data-polarity="negative"] .va-thm-current-token{color:var(--va-accent)}
.va-token-heatmap .va-thm-current[data-polarity="positive"] .va-thm-current-token{color:var(--va-secondary)}
.va-token-heatmap .va-thm-score-row{display:flex;align-items:baseline;gap:8px;margin-top:1px}
.va-token-heatmap .va-thm-current-score{color:var(--va-ink);font:750 25px/1.15 var(--va-thm-mono);font-variant-numeric:tabular-nums}
.va-token-heatmap .va-thm-badge{flex:none;padding:2px 6px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:10.5px;font-weight:700;line-height:1.2;white-space:nowrap}
.va-token-heatmap .va-thm-current[data-polarity="negative"] .va-thm-badge{border-color:var(--va-accent);color:var(--va-accent)}
.va-token-heatmap .va-thm-current[data-polarity="positive"] .va-thm-badge{border-color:var(--va-secondary);color:var(--va-secondary)}
.va-token-heatmap .va-thm-note{display:-webkit-box;flex:none;margin-top:8px;overflow:hidden;color:var(--va-muted);font-size:12.5px;font-weight:400;line-height:1.42;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-token-heatmap .va-thm-scale{margin-top:auto;flex:none}
.va-token-heatmap .va-thm-scale-labels{display:flex;justify-content:space-between;gap:6px;color:var(--va-muted);font:650 10.5px/1.2 var(--va-thm-mono);font-variant-numeric:tabular-nums}
.va-token-heatmap .va-thm-gradient{height:11px;margin-top:4px;border-radius:6px;background:linear-gradient(90deg,color-mix(in srgb,var(--va-accent) 52%,var(--va-paper)) 0%,color-mix(in srgb,var(--va-accent) 12%,var(--va-paper)) 28%,var(--va-paper) 50%,color-mix(in srgb,var(--va-secondary) 12%,var(--va-paper)) 72%,color-mix(in srgb,var(--va-secondary) 52%,var(--va-paper)) 100%)}
.va-token-heatmap .va-thm-legend{display:flex;align-items:center;gap:12px;margin-top:5px;color:var(--va-muted);font-size:11px;font-weight:600;line-height:1.2;white-space:nowrap}
.va-token-heatmap .va-thm-legend span{display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-token-heatmap .va-thm-legend i{flex:none;display:block;width:8px;height:8px;border-radius:2px}
.va-token-heatmap .va-thm-legend i.neg{background:var(--va-accent)}
.va-token-heatmap .va-thm-legend i.pos{background:var(--va-secondary)}
.va-token-heatmap .va-thm-legend .va-thm-legend-tail{margin-left:auto}
</style>`;

function sizeFor(characters) {
  if (characters <= 48) return 'xl';
  if (characters <= 88) return 'lg';
  if (characters <= 134) return 'md';
  if (characters <= 196) return 'sm';
  return 'xs';
}

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const count = items.length;
  if (count < 4) return '';
  const min = Number(scene.min), max = Number(scene.max);
  const scaleMax = Math.max(Math.abs(min), Math.abs(max)) || 1;
  const decimals = Number.isInteger(scene.decimals) ? scene.decimals : 2;
  const duration = scene.duration;
  const ats = items.map((_, index) => heatAt(duration, index, count));
  const gap = duration * .66 / Math.max(1, count - 1);
  const cues = ats.map((at, index) => context.cue({
    at,
    duration: Math.min(index === 0 ? .02 : Math.min(.45, Math.max(.05, gap * .85)), duration - at),
    preset: 'none'
  }));
  let cursor = 0;
  let revealedCount = 0;
  ats.forEach((at, index) => {
    if (context.time >= at) { cursor = index; revealedCount++; }
  });
  const negativeLabel = scene.negativeLabel || '负优势';
  const positiveLabel = scene.positiveLabel || '正优势';
  const totalChars = items.reduce((sum, item) => sum + Array.from(String(item.title)).length, 0);

  const tokens = items.map((item, index) => {
    const value = Number(item.value);
    const heat = round(Math.min(1, Math.abs(value) / scaleMax));
    const polarity = value > 0 ? 'positive' : value < 0 ? 'negative' : 'zero';
    const revealed = context.time >= ats[index];
    const brightness = revealed ? round(1 - (1 - cues[index].progress) ** 3) : 0;
    const colour = polarity === 'positive' ? 'var(--va-secondary)' : 'var(--va-accent)';
    return '<span class="va-thm-token" data-token-index="' + index + '" data-revealed="' + revealed +
      '" data-polarity="' + polarity + '" data-heat="' + heat + '" data-score="' + esc(value) +
      '" data-current="' + (index === cursor) + '" title="' + esc(signed(value, decimals)) + '">' +
      '<i class="va-thm-bg" aria-hidden="true" style="background:color-mix(in srgb,' + colour + ' ' + Math.round(heat * 50) +
      '%,var(--va-paper));opacity:' + (polarity === 'zero' ? 0 : brightness) + '"></i>' +
      '<span class="va-thm-token-text">' + esc(item.title) + '</span></span>';
  }).join('');

  const current = items[cursor];
  const currentValue = Number(current.value);
  const currentPolarity = currentValue > 0 ? 'positive' : currentValue < 0 ? 'negative' : 'zero';
  const currentLabel = currentPolarity === 'positive' ? positiveLabel : currentPolarity === 'negative' ? negativeLabel : '中性';
  const currentNote = current.text || '颜色越深，表示该 token 的优势绝对值越大。';
  const labels = '<span>−' + esc(plain(scaleMax, decimals)) + '</span><span>0</span><span>+' + esc(plain(scaleMax, decimals)) + '</span>';

  return css + '<div class="va-token-heatmap" data-token-heatmap-cursor="' + cursor + '" data-revealed-count="' + revealedCount +
    '" data-scale-max="' + scaleMax + '" data-size="' + sizeFor(totalChars) + '" role="group" aria-label="token 优势热力标注">' +
    '<div class="va-thm-paper"><div class="va-thm-text" aria-label="带热力的 token 文本">' + tokens + '</div></div>' +
    '<div class="va-thm-side">' +
    '<div class="va-thm-eyebrow">TOKEN 热力</div>' +
    '<div class="va-thm-current" data-polarity="' + currentPolarity + '" data-current-score="' + currentValue + '">' +
    '<span class="va-thm-current-token" title="' + esc(current.title) + '">' + itemIcon(current, {size: 18}) + '<span>' + esc(current.title) + '</span></span>' +
    '<span class="va-thm-score-row"><span class="va-thm-current-score">' + esc(signed(currentValue, decimals)) + '</span>' +
    '<span class="va-thm-badge">' + esc(currentLabel) + '</span></span></div>' +
    '<p class="va-thm-note">' + esc(currentNote) + '</p>' +
    '<div class="va-thm-scale"><div class="va-thm-scale-labels">' + labels + '</div>' +
    '<div class="va-thm-gradient" aria-hidden="true"></div>' +
    '<div class="va-thm-legend"><span><i class="neg" aria-hidden="true"></i>' + esc(negativeLabel) + '</span>' +
    '<span><i class="pos" aria-hidden="true"></i>' + esc(positiveLabel) + '</span>' +
    '<span class="va-thm-legend-tail">' + count + ' tokens</span></div></div>' +
    '</div></div>';
}
