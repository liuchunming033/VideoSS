import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// retrieval-hop: 2–4 ordered retrieval hops. Each hop keeps its query and
// evidence; the entity found in a hop is highlighted in the evidence and in the
// next hop's query. Previous rows stay visible, so provenance is never lost.
function mark(text, entity) {
  const source = String(text ?? '');
  const needle = String(entity ?? '');
  if (!needle) return esc(source);
  const parts = source.split(needle);
  return parts.map(esc).join('<mark class="va-rh-entity">' + esc(needle) + '</mark>');
}

function schedule(duration, count) {
  const span = duration * .8;
  const step = span / Math.max(1, count);
  const ats = Array.from({length: count}, (_, index) => round(step * index));
  const dur = round(Math.min(.6, Math.max(.12, step * .65)));
  return {ats, dur, answerAt: round(Math.min(duration - .3, ats[count - 1] + Math.min(dur, count === 1 ? duration : dur)))};
}

const css = `<style>
.va-retrieval-hop{--va-rh-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-rh-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:flex;flex:none;flex-direction:column;gap:7px;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-rh-sans);text-align:left}
.va-retrieval-hop *{box-sizing:border-box}
.va-retrieval-hop .va-rh-head{display:flex;flex:none;align-items:baseline;justify-content:space-between;gap:12px;min-height:15px}
.va-retrieval-hop .va-rh-eyebrow{color:var(--va-accent);font-size:11px;font-weight:750;letter-spacing:.07em}
.va-retrieval-hop .va-rh-progress{color:var(--va-muted);font:600 11px/1.2 var(--va-rh-mono);font-variant-numeric:tabular-nums;white-space:nowrap}
.va-retrieval-hop .va-rh-hops{display:flex;flex:1 1 auto;flex-direction:column;gap:7px;min-height:0}
.va-retrieval-hop .va-rh-hop{display:grid;grid-template-columns:minmax(0,.82fr) 22px minmax(0,1.5fr);align-items:center;gap:8px;flex:1 1 0;min-height:0;padding:7px 9px;border-left:3px solid transparent;border-radius:0 5px 5px 0;background:color-mix(in srgb,var(--va-paper) 72%,var(--va-soft));overflow:hidden}
.va-retrieval-hop .va-rh-hop[data-state="current"]{border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 7%,var(--va-paper))}
.va-retrieval-hop .va-rh-hop[data-revealed="true"]:not([data-state="current"]){border-left-color:color-mix(in srgb,var(--va-secondary) 60%,var(--va-paper))}
.va-retrieval-hop .va-rh-query{display:flex;align-items:flex-start;gap:6px;min-width:0}
.va-retrieval-hop .va-rh-qbadge{flex:none;display:grid;place-items:center;width:23px;height:20px;border-radius:3px;background:var(--va-accent);color:var(--va-paper);font:700 10px/1 var(--va-rh-mono);margin-top:1px}
.va-retrieval-hop .va-rh-hop[data-revealed="false"] .va-rh-qbadge{background:color-mix(in srgb,var(--va-rule) 64%,var(--va-paper));color:var(--va-muted)}
.va-retrieval-hop .va-rh-qtext .va-icon{display:inline-block;vertical-align:-2px;margin-right:3px}
.va-retrieval-hop .va-rh-qtext{display:-webkit-box;min-width:0;overflow:hidden;color:var(--va-ink);font-size:12.5px;font-weight:700;line-height:1.32;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-retrieval-hop .va-rh-arrow{display:grid;place-items:center;color:var(--va-accent);font:700 17px/1 var(--va-rh-sans);opacity:.75}
.va-retrieval-hop .va-rh-evidence{display:flex;flex-direction:column;gap:2px;min-width:0;line-height:1.3}
.va-retrieval-hop .va-rh-source{flex:none;color:var(--va-muted);font-size:9.5px;font-weight:750;letter-spacing:.08em}
.va-retrieval-hop .va-rh-evidence p{display:-webkit-box;min-width:0;margin:0;overflow:hidden;color:var(--va-ink);font-size:11.5px;font-weight:500;line-height:1.36;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-retrieval-hop .va-rh-entity{display:inline;padding:0 2px 1px;border-radius:2px;background:color-mix(in srgb,var(--va-gold,var(--va-highlight,var(--va-soft))) 72%,var(--va-paper));color:var(--va-ink);font-weight:750;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.va-retrieval-hop .va-rh-hop[data-state="pending"] .va-rh-evidence p,.va-retrieval-hop .va-rh-hop[data-state="pending"] .va-rh-arrow{opacity:.5}
.va-retrieval-hop .va-rh-bridge{display:inline-flex;align-self:flex-start;max-width:100%;align-items:center;gap:5px;padding:1px 6px;border:1px solid color-mix(in srgb,var(--va-accent) 50%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-paper) 86%,var(--va-highlight,var(--va-soft)));color:var(--va-accent);font-size:10.5px;font-weight:650;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-retrieval-hop .va-rh-bridge b{font-weight:750;overflow:hidden;text-overflow:ellipsis}
.va-retrieval-hop .va-rh-wait{color:var(--va-muted);font-size:11px;line-height:1.3}
.va-retrieval-hop .va-rh-answer{display:flex;flex:none;align-items:center;gap:9px;min-height:37px;padding:6px 11px;border:1px solid var(--va-accent);border-radius:4px;background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper));overflow:hidden}
.va-retrieval-hop .va-rh-answer-label{flex:none;padding:2px 6px;border-radius:2px;background:var(--va-accent);color:var(--va-paper);font-size:10px;font-weight:750;letter-spacing:.05em;white-space:nowrap}
.va-retrieval-hop .va-rh-answer-text{min-width:0;color:var(--va-ink);font-size:13.5px;font-weight:750;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
</style>`;

export function render(scene, context) {
  const items = Array.isArray(scene.items) ? scene.items : [];
  const count = items.length;
  if (count < 2) return '';
  const duration = scene.duration;
  const {ats, dur, answerAt} = schedule(duration, count);
  const cues = ats.map((at, index) => context.cue({
    at,
    duration: index === 0 ? .01 : Math.min(dur, duration - at),
    preset: 'none'
  }));
  const answer = scene.answer ? String(scene.answer) : '';
  const answerCue = context.cue({at: answerAt, duration: Math.min(.45, Math.max(.05, duration - answerAt)), preset: 'none'});
  let revealedCount = 0;
  ats.forEach(at => { if (context.time >= at) revealedCount++; });
  const active = revealedCount - 1;

  const rows = items.map((item, index) => {
    const revealed = context.time >= ats[index];
    const opacity = index === 0 ? 1 : revealed ? cues[index].progress : 0;
    const state = !revealed ? 'pending' : index === active ? 'current' : 'past';
    const previousEntity = index > 0 ? items[index - 1]?.entity : '';
    const query = revealed ? mark(item.title, previousEntity) : '待检索';
    const evidence = revealed
      ? '<span class="va-rh-source">检索结果</span><p>' + mark(item.text || '', item.entity) + '</p>' +
        (item.entity ? '<span class="va-rh-bridge"><span>抽出实体</span><b>' + esc(item.entity) + '</b><span>→ 下一跳</span></span>' : '')
      : '<span class="va-rh-wait">' + (index === 0 ? '等待第一跳查询' : '等待上一跳抽出实体') + '</span>';
    return '<div class="va-rh-hop" data-hop-index="' + index + '" data-state="' + state + '" data-revealed="' + revealed +
      '" data-entity="' + esc(item.entity || '') + '" style="opacity:' + round(opacity) + '">' +
      '<div class="va-rh-query"><span class="va-rh-qbadge">Q' + (index + 1) + '</span><span class="va-rh-qtext">' + (revealed ? itemIcon(item, {size: 12}) + ' ' : '') + query + '</span></div>' +
      '<span class="va-rh-arrow" aria-hidden="true">→</span>' +
      '<div class="va-rh-evidence">' + evidence + '</div></div>';
  }).join('');

  const phase = revealedCount >= count ? 'complete' : revealedCount === 0 ? 'idle' : 'in-progress';
  const answerVisible = Boolean(answer) && context.time >= answerAt;
  const answerOpacity = answer ? (answerVisible ? round(answerCue.progress) : 0) : 0;
  const answerHtml = answer
    ? '<div class="va-rh-answer" data-answer-visible="' + answerVisible + '" style="opacity:' + answerOpacity + '">' +
      '<span class="va-rh-answer-label">' + esc(scene.answerLabel || '答案') + '</span><span class="va-rh-answer-text">' + esc(answer) + '</span></div>'
    : '';
  return css + '<div class="va-retrieval-hop" data-retrieval-hop-count="' + count + '" data-retrieval-hop-revealed="' + revealedCount +
    '" data-retrieval-hop-phase="' + phase + '" data-answer-visible="' + answerVisible + '" role="group" aria-label="多跳检索实体接力">' +
    '<div class="va-rh-head"><span class="va-rh-eyebrow">RETRIEVAL HOPS</span>' +
    '<span class="va-rh-progress">已检索 ' + revealedCount + ' / ' + count + ' 跳</span></div>' +
    '<div class="va-rh-hops">' + rows + '</div>' + answerHtml + '</div>';
}
