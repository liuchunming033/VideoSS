import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// prefix-cache: an ordered prompt/KV block sequence plus 1–3 changes.
// A change keeps the longest common prefix cached and invalidates/recomputes
// everything from the first differing block onward. Pure function of time.
export function changeAt(duration, index, count) {
  if (count <= 0) return 0;
  if (index <= 0) return round(duration * .18);
  return round(duration * (.18 + .68 * index / count));
}

function applyChange(sequence, change, nextId) {
  const cleared = sequence.map(token => ({...token, diff: null}));
  if (change.mode === 'append') {
    const next = [...cleared, {id: nextId, title: change.title, text: change.text || '', icon: null, diff: 'new'}];
    return {sequence: next, firstMiss: sequence.length, nextId: nextId + 1};
  }
  if (change.mode === 'insert') {
    const next = cleared.slice();
    next.splice(change.index, 0, {id: nextId, title: change.title, text: change.text || '', icon: null, diff: 'new'});
    return {sequence: next, firstMiss: change.index, nextId: nextId + 1};
  }
  const next = cleared.slice();
  next[change.index] = {...next[change.index], title: change.title, text: change.text || '', diff: 'changed'};
  return {sequence: next, firstMiss: change.index, nextId};
}

const css = `<style>
.va-prefix-cache{--va-pc-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-pc-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:grid;grid-template-columns:minmax(0,1fr) 236px;gap:18px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-pc-sans);text-align:left}
.va-prefix-cache *{box-sizing:border-box}
.va-prefix-cache .va-pc-main{display:flex;flex-direction:column;min-width:0;min-height:0;padding:12px 14px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 24%,var(--va-paper))}
.va-prefix-cache .va-pc-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;min-height:16px}
.va-prefix-cache .va-pc-head-title{color:var(--va-muted);font-size:11px;font-weight:750;letter-spacing:.06em;white-space:nowrap}
.va-prefix-cache .va-pc-legend{display:flex;align-items:center;gap:12px;color:var(--va-muted);font-size:10.5px;font-weight:600;white-space:nowrap}
.va-prefix-cache .va-pc-legend span{display:inline-flex;align-items:center;gap:4px}
.va-prefix-cache .va-pc-legend i{display:block;width:8px;height:8px;border-radius:2px}
.va-prefix-cache .va-pc-legend i.hit{background:var(--va-secondary)}
.va-prefix-cache .va-pc-legend i.miss{background:var(--va-accent)}
.va-prefix-cache .va-pc-list{display:flex;flex:1 1 auto;flex-direction:column;justify-content:center;gap:4px;min-height:0;min-width:0;overflow:hidden}
.va-prefix-cache .va-pc-block{position:relative;display:grid;grid-template-columns:22px minmax(0,1fr) auto;align-items:center;gap:7px;min-width:0;min-height:0;padding:4px 8px 5px 7px;border-left:3px solid transparent;border-radius:0 4px 4px 0;background:color-mix(in srgb,var(--va-paper) 72%,var(--va-soft));overflow:hidden}
.va-prefix-cache .va-pc-block[data-block-state="hit"]{border-left-color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 7%,var(--va-paper))}
.va-prefix-cache .va-pc-block[data-block-state="recompute"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-prefix-cache .va-pc-ord{flex:none;color:var(--va-muted);font:650 10px/1.2 var(--va-pc-mono);font-variant-numeric:tabular-nums}
.va-prefix-cache .va-pc-copy{display:flex;align-items:baseline;gap:6px;min-width:0;overflow:hidden;white-space:nowrap}
.va-prefix-cache .va-pc-title{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-ink);font-size:12.5px;font-weight:700;line-height:1.35}
.va-prefix-cache .va-pc-title .va-icon{flex:none;display:block}
.va-prefix-cache .va-pc-text{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-muted);font-size:10.5px;font-weight:400;line-height:1.3}
.va-prefix-cache .va-pc-diff{flex:none;margin-left:2px;padding:1px 4px;border:1px solid var(--va-accent);border-radius:2px;color:var(--va-accent);font-size:9.5px;font-weight:750;line-height:1.15}
.va-prefix-cache .va-pc-badge{flex:none;padding:2px 6px;border:1px solid color-mix(in srgb,var(--va-rule) 60%,var(--va-paper));border-radius:2px;color:var(--va-muted);font-size:10px;font-weight:700;line-height:1.2;white-space:nowrap}
.va-prefix-cache .va-pc-block[data-block-state="hit"] .va-pc-badge{border-color:color-mix(in srgb,var(--va-secondary) 45%,var(--va-paper));color:var(--va-secondary)}
.va-prefix-cache .va-pc-block[data-block-state="recompute"] .va-pc-badge{border-color:var(--va-accent);color:var(--va-accent)}
.va-prefix-cache .va-pc-fill{position:absolute;left:3px;bottom:0;height:2px;background:var(--va-accent);opacity:.72}
.va-prefix-cache .va-pc-side{display:flex;flex-direction:column;min-width:0;min-height:0;padding:4px 0 2px}
.va-prefix-cache .va-pc-eyebrow{flex:none;color:var(--va-accent);font-size:11px;font-weight:750;line-height:1.3;letter-spacing:.08em}
.va-prefix-cache .va-pc-phase{flex:none;margin-top:6px;color:var(--va-ink);font-size:19px;font-weight:750;line-height:1.25}
.va-prefix-cache .va-pc-change{flex:none;margin-top:4px;min-height:16px;color:var(--va-muted);font-size:11.5px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-prefix-cache .va-pc-metrics{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px;flex:none}
.va-prefix-cache .va-pc-metric{padding:8px 9px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 45%,var(--va-paper));border-radius:4px;background:var(--va-paper)}
.va-prefix-cache .va-pc-metric span{display:block;color:var(--va-muted);font-size:10.5px;font-weight:600;line-height:1.2}
.va-prefix-cache .va-pc-metric b{display:block;margin-top:3px;font:750 24px/1 var(--va-pc-mono);font-variant-numeric:tabular-nums}
.va-prefix-cache .va-pc-metric[data-kind="hit"] b{color:var(--va-secondary)}
.va-prefix-cache .va-pc-metric[data-kind="recompute"] b{color:var(--va-accent)}
.va-prefix-cache .va-pc-rule{flex:none;margin-top:10px;padding-top:8px;border-top:1px solid var(--va-rule);color:var(--va-muted);font-size:11px;line-height:1.45}
.va-prefix-cache .va-pc-rule b{color:var(--va-ink);font-weight:700}
.va-prefix-cache .va-pc-side-note{flex:none;margin-top:auto;color:var(--va-muted);font-size:10.5px;line-height:1.3}
</style>`;

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const changes = Array.isArray(scene.changes) ? scene.changes : [];
  if (items.length < 2 || !changes.length) return '';
  const duration = scene.duration;
  const ats = changes.map((change, index) => change.at ?? changeAt(duration, index, changes.length));
  const durs = ats.map((at, index) => {
    const next = index < changes.length - 1 ? ats[index + 1] : duration;
    return round(Math.min(1.6, Math.max(.2, (next - at) * .55), duration - at));
  });
  ats.forEach((at, index) => context.cue({at, duration: durs[index], preset: 'none'}));

  let sequence = items.map((item, index) => ({id: index, title: item.title, text: item.text || '', icon: item.icon, diff: null}));
  const states = [{sequence: sequence.map(token => ({...token})), firstMiss: null, change: null}];
  let nextId = sequence.length;
  for (const change of changes) {
    const out = applyChange(sequence, change, nextId);
    sequence = out.sequence;
    nextId = out.nextId;
    states.push({sequence: sequence.map(token => ({...token})), firstMiss: out.firstMiss, change});
  }

  let active = -1;
  ats.forEach((at, index) => { if (context.time >= at) active = index; });
  const currentState = active < 0 ? states[0] : states[active + 1];
  const progress = active < 0 ? 1 : clamp((context.time - ats[active]) / durs[active]);
  const settled = active < 0 || progress >= 1;
  const phase = active < 0 ? 'ready' : settled ? 'settled' : 'recomputing';
  const change = active < 0 ? null : changes[active];
  const hitCount = active < 0 ? currentState.sequence.length : currentState.firstMiss;
  const recomputeCount = active < 0 ? 0 : currentState.sequence.length - currentState.firstMiss;

  const showText = currentState.sequence.length <= 6;
  const rows = currentState.sequence.map((token, index) => {
    const state = active >= 0 && !settled && index >= currentState.firstMiss ? 'recompute' : 'hit';
    const badge = state === 'recompute' ? '重算中' : active >= 0 ? '命中' : '已缓存';
    const fill = state === 'recompute' ? round(progress * 100) : 100;
    const diff = token.diff === 'new' ? '<span class="va-pc-diff">新增</span>' : token.diff === 'changed' ? '<span class="va-pc-diff">改写</span>' : '';
    return '<div class="va-pc-block" data-block-index="' + index + '" data-block-state="' + state +
      '" data-diff="' + (token.diff || 'none') + '" data-title="' + esc(token.title) + '">' +
      '<span class="va-pc-ord">' + String(index + 1).padStart(2, '0') + '</span>' +
      '<span class="va-pc-copy"><span class="va-pc-title">' + itemIcon(token, {size: 12}) + esc(token.title) + '</span>' + diff +
      (showText && token.text ? '<span class="va-pc-text">' + esc(token.text) + '</span>' : '') + '</span>' +
      '<span class="va-pc-badge">' + badge + '</span>' +
      (state === 'recompute' ? '<i class="va-pc-fill" aria-hidden="true" style="width:' + fill + '%"></i>' : '') +
      '</div>';
  }).join('');

  const modeLabel = !change ? '等待变更' : change.mode === 'append' ? '追加新块' : change.mode === 'insert' ? '前插新块' : '改写块';
  const phaseTitle = active < 0 ? '缓存已建立' : settled ? '重算完成' : change.mode === 'append' ? '追加新块 · 后缀重算' : change.mode === 'insert' ? '前插新块 · 后缀失效' : '改写块 · 后缀失效';
  const changeText = change ? '第 ' + (active + 1) + ' / ' + changes.length + ' 次变更 · ' + modeLabel + '：' + change.title : '全部块已缓存，等待下一次请求';
  const side = '<aside class="va-pc-side">' +
    '<div class="va-pc-eyebrow">PREFIX CACHE</div>' +
    '<div class="va-pc-phase">' + phaseTitle + '</div>' +
    '<div class="va-pc-change" title="' + esc(changeText) + '">' + esc(changeText) + '</div>' +
    '<div class="va-pc-metrics"><div class="va-pc-metric" data-kind="hit"><span>前缀命中</span><b data-hit-count="' + hitCount + '">' + hitCount + '</b></div>' +
    '<div class="va-pc-metric" data-kind="recompute"><span>需要重算</span><b data-recompute-count="' + recomputeCount + '">' + recomputeCount + '</b></div></div>' +
    '<div class="va-pc-rule"><b>前缀缓存规则：</b>从第一个差异块起，后面的块全部失效，只重算后缀。</div>' +
    '<div class="va-pc-side-note">相同前缀直接复用；前插或改写都会让后续块重算。</div>' +
    '</aside>';

  return css + '<div class="va-prefix-cache" data-prefix-cache-phase="' + phase + '" data-change-index="' + active +
    '" data-change-mode="' + (change ? change.mode : 'none') + '" data-block-count="' + currentState.sequence.length +
    '" data-hit-count="' + hitCount + '" data-recompute-count="' + recomputeCount + '" data-first-miss="' + (currentState.firstMiss ?? -1) +
    '" role="group" aria-label="前缀缓存命中与重算">' +
    '<div class="va-pc-main"><div class="va-pc-head"><span class="va-pc-head-title">前缀块序列</span>' +
    '<span class="va-pc-legend"><span><i class="hit" aria-hidden="true"></i>命中</span><span><i class="miss" aria-hidden="true"></i>重算</span></span></div>' +
    '<div class="va-pc-list">' + rows + '</div></div>' + side + '</div>';
}
