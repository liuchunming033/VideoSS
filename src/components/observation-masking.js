import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// observation-masking: two modes.
// - roles: the same observation stack under two viewer lanes; each row is
//   visible, masked (placeholder kept), or both, revealed in order.
// - truncate: context rows; marked rows keep head/tail and fold the middle
//   after a collapse cue, with the omitted character count.
const DEFAULTS = Object.freeze({head: 24, tail: 16, warning: '中间内容已省略，模型只能看到保留下来的头尾。'});
const chars = value => Array.from(String(value ?? ''));

function stateClass(name) { return name; }

function revealSchedule(duration, count, span) {
  const step = duration * span / Math.max(1, count);
  return Array.from({length: count}, (_, index) => index === 0 ? 0 : round(step * index));
}

function cueFor(context, at, duration) {
  return context.cue({at, duration: Math.min(Math.max(.01, duration), Math.max(.01, context.spec.duration - at)), preset: 'none'});
}

function rolesView(scene, context, items) {
  const duration = scene.duration;
  const views = Array.isArray(scene.views) ? scene.views.map(String) : ['Agent', '评测者'];
  const ats = revealSchedule(duration, items.length, .82);
  const cues = ats.map((at, index) => {
    const next = index < items.length - 1 ? ats[index + 1] : duration;
    const durationOfRow = index === 0 ? .01 : Math.min(.45, Math.max(.08, (next - at) * .7));
    return context.cue({at, duration: Math.min(durationOfRow, duration - at), preset: 'none'});
  });
  let active = -1;
  ats.forEach((at, index) => { if (context.time >= at) active = index; });
  const rows = items.map((item, index) => {
    const revealed = context.time >= ats[index];
    const visible = item.visible || 'both';
    const first = visible === 'both' || visible === 'first';
    const second = visible === 'both' || visible === 'second';
    const opacity = revealed ? cues[index].progress : 0;
    const cell = (allowed) => {
      if (!revealed) return '<span class="va-om-wait">待展开</span>';
      if (!allowed) return '<span class="va-om-masked"><i aria-hidden="true"></i>不可见 · 保留占位</span>';
      return '<span class="va-om-content">' + esc(item.text || '') + '</span>';
    };
    return '<div class="va-om-row" data-item-index="' + index + '" data-revealed="' + revealed +
      '" data-visible-first="' + first + '" data-visible-second="' + second + '"' +
      (index === active ? ' data-state="current"' : '') + ' style="opacity:' + round(opacity) + '">' +
      '<div class="va-om-obs"><span class="va-om-ord">' + String(index + 1).padStart(2, '0') + '</span>' +
      '<span class="va-om-title">' + (revealed ? esc(item.title) : '待展开') + '</span></div>' +
      '<div class="va-om-cell" data-view-index="0" data-visible="' + first + '">' + cell(first) + '</div>' +
      '<div class="va-om-cell" data-view-index="1" data-visible="' + second + '">' + cell(second) + '</div>' +
      '</div>';
  }).join('');
  const revealed = ats.filter(at => context.time >= at).length;
  return '<div class="va-observation-masking" data-masking-mode="roles" data-item-count="' + items.length +
    '" data-revealed-count="' + revealed + '" data-view-count="2" role="group" aria-label="双视角观察范围">' +
    '<div class="va-om-top"><span class="va-om-eyebrow">OBSERVATION MASKING</span>' +
    '<span class="va-om-topnote">同一事件 · 两个视角 · 不可见项保留占位</span></div>' +
    '<div class="va-om-table">' +
    '<div class="va-om-row va-om-headrow"><span class="va-om-obs">观察项</span>' +
    '<span class="va-om-viewhead">' + esc(views[0]) + '</span><span class="va-om-viewhead">' + esc(views[1]) + '</span></div>' +
    '<div class="va-om-rows">' + rows + '</div></div></div>';
}

function truncateView(scene, context, items) {
  const duration = scene.duration;
  const head = Number.isInteger(scene.headChars) ? scene.headChars : DEFAULTS.head;
  const tail = Number.isInteger(scene.tailChars) ? scene.tailChars : DEFAULTS.tail;
  const ats = revealSchedule(duration, items.length, .46);
  const collapseAt = typeof scene.collapseAt === 'number' ? scene.collapseAt : round(duration * .62);
  const collapseDur = round(Math.min(1.2, Math.max(.2, (duration - collapseAt) * .5)));
  const cues = ats.map((at, index) => {
    const next = index < items.length - 1 ? ats[index + 1] : collapseAt;
    const durationOfRow = index === 0 ? .01 : Math.min(.4, Math.max(.08, (next - at) * .7));
    return context.cue({at, duration: Math.min(durationOfRow, duration - at), preset: 'none'});
  });
  const collapseCue = context.cue({at: collapseAt, duration: Math.min(collapseDur, duration - collapseAt), preset: 'none'});
  const fold = clamp(collapseCue.progress);
  const fullOpacity = round(clamp(1 - fold * 2));
  const compactOpacity = round(clamp(fold * 2 - 1));
  const folded = fold >= .999;
  const truncateCount = items.filter(item => item.truncate === true).length;
  let omittedTotal = 0;
  const rows = items.map((item, index) => {
    const revealed = context.time >= ats[index];
    const opacity = revealed ? cues[index].progress : 0;
    const isTruncated = item.truncate === true;
    const charsOfText = chars(item.text);
    const keepHead = charsOfText.slice(0, head).join('');
    const keepTail = charsOfText.slice(-tail).join('');
    const omitted = isTruncated ? Math.max(0, charsOfText.length - head - tail) : 0;
    if (isTruncated) omittedTotal += omitted;
    const body = isTruncated
      ? '<div class="va-om-body"><span class="va-om-layer va-om-full" style="opacity:' + fullOpacity + '">' + esc(item.text) + '</span>' +
        '<span class="va-om-layer va-om-compact" style="opacity:' + compactOpacity + '"><span class="va-om-keep">' + esc(keepHead) + '</span>' +
        '<span class="va-om-fold">… 中段 ' + omitted + ' 字已省略 …</span><span class="va-om-keep">' + esc(keepTail) + '</span></span></div>'
      : '<div class="va-om-body"><span class="va-om-layer va-om-full">' + esc(item.text || '') + '</span></div>';
    const state = isTruncated ? (folded ? 'compact' : fold <= .001 ? 'full' : 'folding') : 'full';
    return '<div class="va-om-row va-om-context-row" data-item-index="' + index + '" data-revealed="' + revealed +
      '" data-truncate="' + isTruncated + '" data-state="' + state + '" data-omitted="' + omitted + '"' +
      (index === ats.reduce((last, at, i) => context.time >= at ? i : last, -1) ? ' data-current="true"' : '') +
      ' style="opacity:' + round(opacity) + '">' +
      '<span class="va-om-ord">' + String(index + 1).padStart(2, '0') + '</span>' +
      '<span class="va-om-title">' + (revealed ? itemIcon(item, {size: 12}) + esc(item.title) : '待展开') + '</span>' + (revealed ? body : '<span class="va-om-wait">待展开</span>') +
      '</div>';
  }).join('');
  const warning = scene.warning || DEFAULTS.warning;
  return '<div class="va-observation-masking" data-masking-mode="truncate" data-item-count="' + items.length +
    '" data-truncate-count="' + truncateCount + '" data-fold-progress="' + round(fold) + '" data-folded="' + folded +
    '" data-omitted-total="' + omittedTotal + '" data-head-chars="' + head + '" data-tail-chars="' + tail + '" role="group" aria-label="上下文截断与头尾保留">' +
    '<div class="va-om-top"><span class="va-om-eyebrow">OBSERVATION MASKING</span>' +
    '<span class="va-om-topnote">' + items.length + ' 条上下文 · ' + truncateCount + ' 条超限输出 · 头 ' + head + ' 字 / 尾 ' + tail + ' 字</span></div>' +
    '<div class="va-om-context">' + rows + '</div>' +
    '<div class="va-om-foot" style="opacity:' + round(fold) + '"><i aria-hidden="true">!</i><span>' + esc(warning) + '</span></div>' +
    '</div>';
}

const css = `<style>
.va-observation-masking{--va-om-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-om-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex-direction:column;flex:none;height:300px;max-height:100%;min-width:0;padding:12px 14px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));color:var(--va-ink);font-family:var(--va-om-sans);text-align:left}
.va-observation-masking *{box-sizing:border-box}
.va-observation-masking .va-om-top{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;min-height:16px;margin-bottom:7px}
.va-observation-masking .va-om-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em;white-space:nowrap}
.va-observation-masking .va-om-topnote{color:var(--va-muted);font-size:10.5px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-observation-masking[data-masking-mode="roles"] .va-om-table{display:flex;flex-direction:column;flex:1 1 auto;min-height:0}
.va-observation-masking[data-masking-mode="roles"] .va-om-headrow{padding:0 0 5px;margin-bottom:4px;border-bottom:1px solid var(--va-rule);font-size:10.5px;font-weight:700;color:var(--va-muted);flex:none}
.va-observation-masking[data-masking-mode="roles"] .va-om-row{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:stretch;flex:1 1 0;min-height:0;padding:4px 0;border-bottom:1px solid color-mix(in srgb,var(--va-rule) 42%,transparent)}
.va-observation-masking[data-masking-mode="roles"] .va-om-row:last-child{border-bottom:0}
.va-observation-masking[data-masking-mode="roles"] .va-om-rows{display:flex;flex:1 1 auto;flex-direction:column;min-height:0}
.va-observation-masking[data-masking-mode="roles"] .va-om-headrow{flex:none}
.va-observation-masking .va-om-obs{display:flex;align-items:flex-start;gap:6px;min-width:0;overflow:hidden}
.va-observation-masking .va-om-ord{flex:none;color:var(--va-muted);font:650 10px/1.4 var(--va-om-mono);font-variant-numeric:tabular-nums}
.va-observation-masking .va-om-title .va-icon{display:inline-block;vertical-align:-2px;margin-right:4px}
.va-observation-masking .va-om-title{min-width:0;color:var(--va-ink);font-size:12px;font-weight:700;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-observation-masking .va-om-viewhead{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-observation-masking[data-masking-mode="roles"] .va-om-cell{display:flex;align-items:center;min-width:0;min-height:0;padding:4px 7px;border-radius:3px;background:color-mix(in srgb,var(--va-paper) 70%,var(--va-soft));overflow:hidden}
.va-observation-masking[data-masking-mode="roles"] .va-om-cell[data-visible="true"]{border-left:2px solid color-mix(in srgb,var(--va-secondary) 56%,var(--va-paper))}
.va-observation-masking[data-masking-mode="roles"] .va-om-cell[data-visible="false"]{border-left:2px dashed color-mix(in srgb,var(--va-rule) 70%,var(--va-muted));background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--va-soft) 64%,var(--va-paper)) 0 6px,color-mix(in srgb,var(--va-paper) 86%,var(--va-soft)) 6px 12px)}
.va-observation-masking .va-om-content{display:-webkit-box;min-width:0;overflow:hidden;color:var(--va-ink);font-size:11px;font-weight:500;line-height:1.35;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-observation-masking .va-om-masked{display:inline-flex;align-items:center;gap:5px;min-width:0;color:var(--va-muted);font-size:10.5px;font-weight:650;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-observation-masking .va-om-masked i{flex:none;display:block;width:9px;height:9px;border:1px solid currentColor;border-radius:2px;background:repeating-linear-gradient(135deg,currentColor 0 1px,transparent 1px 3px)}
.va-observation-masking .va-om-wait{display:inline-block;color:var(--va-muted);font-size:10.5px;line-height:1.3}
.va-observation-masking[data-masking-mode="roles"] .va-om-row[data-state="current"] .va-om-title{color:var(--va-accent)}
.va-observation-masking[data-masking-mode="truncate"] .va-om-context{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-height:0;overflow:hidden}
.va-observation-masking[data-masking-mode="truncate"] .va-om-context-row{display:grid;grid-template-columns:22px 122px minmax(0,1fr);gap:8px;align-items:start;flex:1 1 0;min-height:0;padding:4px 7px;border-left:3px solid transparent;border-radius:0 4px 4px 0;background:color-mix(in srgb,var(--va-paper) 70%,var(--va-soft));overflow:hidden}
.va-observation-masking[data-masking-mode="truncate"] .va-om-context-row[data-current="true"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 6%,var(--va-paper))}
.va-observation-masking[data-masking-mode="truncate"] .va-om-context-row[data-truncate="true"][data-state="compact"]{border-left-color:var(--va-accent)}
.va-observation-masking[data-masking-mode="truncate"] .va-om-context-row .va-om-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px}
.va-observation-masking[data-masking-mode="truncate"] .va-om-body{position:relative;min-width:0;min-height:31px;overflow:hidden}
.va-observation-masking .va-om-layer{position:absolute;left:0;right:0;top:0;display:-webkit-box;overflow:hidden;white-space:normal;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:10.8px;line-height:1.36}
.va-observation-masking .va-om-full{color:var(--va-ink)}
.va-observation-masking .va-om-compact{color:var(--va-ink);font-family:var(--va-om-mono);font-size:10.5px}
.va-observation-masking .va-om-keep{white-space:pre-wrap;overflow-wrap:anywhere}
.va-observation-masking .va-om-fold{display:inline-block;margin:0 4px;padding:1px 4px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 16%,var(--va-paper));color:var(--va-accent);font:700 10px/1.35 var(--va-om-sans);white-space:nowrap}
.va-observation-masking .va-om-foot{display:flex;flex:none;align-items:center;gap:6px;min-height:19px;margin-top:5px;color:var(--va-accent);font-size:11px;font-weight:650;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-observation-masking .va-om-foot i{flex:none;display:grid;place-items:center;width:14px;height:14px;border-radius:50%;background:var(--va-accent);color:var(--va-paper);font:700 10px/1 var(--va-om-sans)}
</style>`;

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  if (!items.length) return '';
  const body = scene.mode === 'roles' ? rolesView(scene, context, items) : truncateView(scene, context, items);
  return css + body;
}
