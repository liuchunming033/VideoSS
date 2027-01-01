import {esc} from '../core/html.js';

/**
 * text-spotlight — optional extension strip (rendered below the main spotlight).
 *
 * scene.extension.type : 'cross-panel' | 'linked' | 'text-spotlight' | 'constraints' | 'constraint'
 * scene.extension.mode : 'cross-panel' (default for the component type) | 'constraints'
 *
 * Cross-panel fields:
 *   pairs|links [{left|prompt|clause|title, right|question|fragment|text|note, label?}]
 *   leftLabel, rightLabel   panel headings
 *   Fallback: scene.items[].title ↔ scene.items[].text. Active pair steps over time
 *   and both sides receive the same accent frame and linking arrow.
 *
 * Constraints fields:
 *   source|text|prompt  source sentence (fallback scene.prompt)
 *   constraints|clauses [{kind?, value, quote?}] (fallback scene.items)
 *   The strip extracts one constraint per beat and marks its quote in the source.
 */

const CROSS = new Set(['cross-panel', 'linked', 'text-spotlight']);
const CONSTRAINTS = new Set(['constraints', 'constraint']);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const text = value => typeof value === 'string' ? value : finite(value) ? String(value) : '';

function clean(value, fallback, limit) {
  const result = text(value).trim();
  return result ? result.slice(0, limit) : fallback;
}

function normalizePairs(scene, ext) {
  const raw = Array.isArray(ext.pairs) ? ext.pairs
    : Array.isArray(ext.links) ? ext.links
    : Array.isArray(scene.items) ? scene.items : [];
  return raw.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const left = clean(item.left ?? item.prompt ?? item.clause ?? item.title, '', 120);
    const right = clean(item.right ?? item.question ?? item.fragment ?? item.text ?? item.note, '', 120);
    if (!left && !right) return null;
    return {
      left: left || '—',
      right: right || '—',
      label: clean(item.label ?? item.tag ?? item.kind, '', 24)
    };
  }).filter(Boolean).slice(0, 3);
}

function samplePairs() {
  return [
    {left: '只用给定资料作答', right: '请基于给定资料说明', label: '一致'},
    {left: '只输出 JSON', right: '请用 Markdown 表格回答', label: '不一致'},
    {left: '回答不超过三句话', right: '请控制在三句以内', label: '一致'}
  ];
}

function normalizeConstraints(scene, ext) {
  const raw = Array.isArray(ext.constraints) ? ext.constraints
    : Array.isArray(ext.clauses) ? ext.clauses
    : Array.isArray(scene.items) ? scene.items : [];
  return raw.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const quote = clean(item.quote ?? item.span ?? item.title, '', 110);
    const value = clean(item.value ?? item.text ?? item.constraint, '', 60);
    const kind = clean(item.kind ?? item.label ?? item.type, '', 18);
    if (!quote && !value) return null;
    return {kind: kind || '约束', value: value || quote, quote: quote || value};
  }).filter(Boolean).slice(0, 5);
}

function sampleConstraints() {
  return {
    source: '只输出 JSON，不要解释；若资料不足，请明确列出缺失项。',
    constraints: [
      {kind: '格式', value: 'JSON', quote: '只输出 JSON'},
      {kind: '禁止', value: '不要解释', quote: '不要解释'},
      {kind: '缺失处理', value: '列出缺失项', quote: '若资料不足，请明确列出缺失项'}
    ]
  };
}

function clausesFromSource(source) {
  return source.split(/[；;。\n]+/).map(clause => clause.trim()).filter(Boolean).slice(0, 5)
    .map(clause => ({kind: '条款', value: clause.slice(0, 60), quote: clause.slice(0, 110)}));
}

function markQuote(source, quote, fallback) {
  for (const needle of [quote, fallback]) {
    const value = typeof needle === 'string' ? needle.trim() : '';
    if (!value) continue;
    const at = source.indexOf(value);
    if (at < 0) continue;
    return esc(source.slice(0, at)) +
      `<mark class="va-ext-ts-quote">${esc(value)}</mark>` +
      esc(source.slice(at + value.length));
  }
  return esc(source);
}

const css = `<style>
.va-ext-ts{box-sizing:border-box;display:flex;flex-direction:column;flex:none;width:100%;height:120px;max-height:100%;padding:7px 11px;overflow:hidden;border:1px solid var(--va-rule);border-left:3px solid var(--va-accent);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:11px/1.25 system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif;text-align:left}
.va-ext-ts *,.va-ext-ts *::before,.va-ext-ts *::after{box-sizing:border-box}
.va-ext-ts .va-ext-ts-head{display:flex;align-items:center;gap:6px;flex:none;height:15px;min-width:0;color:var(--va-muted);font-size:10px;line-height:1.2;white-space:nowrap}
.va-ext-ts .va-ext-ts-kicker{flex:none;color:var(--va-accent);font-weight:750;letter-spacing:.05em}
.va-ext-ts .va-ext-ts-meta{min-width:0;margin-left:auto;overflow:hidden;text-overflow:ellipsis;font-weight:600;font-variant-numeric:tabular-nums}
.va-ext-ts .va-ext-ts-progress{flex:1 1 auto;display:block;height:3px;min-width:16px;margin-left:4px;overflow:hidden;border-radius:2px;background:color-mix(in srgb,var(--va-rule) 24%,var(--va-paper))}
.va-ext-ts .va-ext-ts-progress i{display:block;height:100%;border-radius:2px;background:var(--va-accent)}
.va-ext-ts .va-ext-ts-tag{flex:none;padding:2px 4px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font-size:9px;font-weight:600;line-height:1}
.va-ext-ts .va-ext-ts-panels{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;margin-top:2px;overflow:hidden}
.va-ext-ts .va-ext-ts-colheads,.va-ext-ts .va-ext-ts-row{display:grid;grid-template-columns:minmax(0,1fr) 26px minmax(0,1fr);align-items:center;gap:6px;min-width:0}
.va-ext-ts .va-ext-ts-colheads{flex:none;height:14px;color:var(--va-muted);font-size:9px;font-weight:650;letter-spacing:.03em}
.va-ext-ts .va-ext-ts-colheads span:last-child{text-align:right}
.va-ext-ts .va-ext-ts-rows{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-height:0;overflow:hidden}
.va-ext-ts .va-ext-ts-row{flex:1 1 0;min-height:0}
.va-ext-ts .va-ext-ts-cell{display:flex;align-items:center;gap:5px;width:100%;height:100%;min-width:0;padding:0 7px;overflow:hidden;border:1px solid var(--va-rule);border-radius:3px;background:var(--va-paper);color:var(--va-muted);transition:none}
.va-ext-ts .va-ext-ts-row[data-state=past] .va-ext-ts-cell{background:color-mix(in srgb,var(--va-soft) 26%,var(--va-paper))}
.va-ext-ts .va-ext-ts-row[data-state=pending] .va-ext-ts-cell{border-style:dashed;opacity:.62}
.va-ext-ts .va-ext-ts-row[data-state=active] .va-ext-ts-cell{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 42%,var(--va-paper));color:var(--va-ink);box-shadow:inset 2px 0 0 var(--va-accent)}
.va-ext-ts .va-ext-ts-mark{flex:none;display:grid;place-items:center;min-width:18px;height:14px;padding:0 2px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font:700 8px/1 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:nowrap}
.va-ext-ts .va-ext-ts-row[data-state=active] .va-ext-ts-mark{border-color:var(--va-accent);background:var(--va-accent);color:var(--va-paper)}
.va-ext-ts .va-ext-ts-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:1.2}
.va-ext-ts .va-ext-ts-row[data-state=active] .va-ext-ts-text{font-weight:700}
.va-ext-ts .va-ext-ts-link{display:grid;place-items:center;height:100%;min-width:0;color:var(--va-rule)}
.va-ext-ts .va-ext-ts-link[data-state=active]{color:var(--va-accent)}
.va-ext-ts .va-ext-ts-link[data-state=past]{color:var(--va-muted);opacity:.6}
.va-ext-ts .va-ext-ts-link svg{display:block;width:24px;height:8px;overflow:visible}
.va-ext-ts .va-ext-ts-arrow{fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.va-ext-ts .va-ext-ts-body{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:10px;flex:1 1 auto;min-height:0;margin-top:3px;overflow:hidden}
.va-ext-ts .va-ext-ts-source{display:flex;flex-direction:column;justify-content:center;gap:5px;min-width:0;min-height:0;padding:4px 8px;overflow:hidden;border:1px solid var(--va-rule);border-radius:3px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper))}
.va-ext-ts .va-ext-ts-source-text{display:-webkit-box;margin:0;overflow:hidden;color:var(--va-muted);font-size:11.5px;line-height:1.45;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.va-ext-ts .va-ext-ts-quote{padding:0 2px;border-radius:2px;background:color-mix(in srgb,var(--va-accent) 17%,var(--va-paper));color:var(--va-ink);font-weight:700;box-shadow:inset 0 -1.5px 0 var(--va-accent)}
.va-ext-ts .va-ext-ts-chips{display:flex;flex-wrap:wrap;gap:3px;flex:none;min-width:0;overflow:hidden}
.va-ext-ts .va-ext-ts-chip{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 5px;border:1px dashed var(--va-rule);border-radius:99px;color:var(--va-muted);font-size:9px;font-weight:600;line-height:1.3}
.va-ext-ts .va-ext-ts-chip[data-state=done]{border-style:solid;background:var(--va-soft);color:var(--va-ink)}
.va-ext-ts .va-ext-ts-chip[data-state=active]{border-style:solid;border-color:var(--va-accent);background:var(--va-accent);color:var(--va-paper)}
.va-ext-ts .va-ext-ts-extract{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0;min-height:0;padding:4px 9px;overflow:hidden;border:1px solid color-mix(in srgb,var(--va-accent) 45%,var(--va-rule));border-radius:3px;background:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 32%,var(--va-paper))}
.va-ext-ts .va-ext-ts-kind{align-self:flex-start;padding:2px 5px;border-radius:2px;background:var(--va-accent);color:var(--va-paper);font-size:9px;font-weight:750;line-height:1.1;white-space:nowrap}
.va-ext-ts .va-ext-ts-value{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:750;line-height:1.25}
.va-ext-ts .va-ext-ts-srcquote{display:-webkit-box;min-width:0;overflow:hidden;color:var(--va-muted);font-size:10px;line-height:1.3;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}
</style>`;

function renderCross(scene, ext, context) {
  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  let pairs = normalizePairs(scene, ext);
  const sample = pairs.length === 0;
  if (sample) pairs = samplePairs();
  if (!pairs.length) return '';

  const activeIndex = Math.min(pairs.length - 1, Math.floor(progress * pairs.length));
  const local = clamp(progress * pairs.length - activeIndex, 0, 1);
  const complete = progress >= 1;
  const active = pairs[activeIndex];
  const leftLabel = clean(ext.leftLabel, 'prompt 条款', 24);
  const rightLabel = clean(ext.rightLabel, '问题片段', 24);

  const rows = pairs.map((pair, index) => {
    const state = index === activeIndex ? 'active' : index < activeIndex ? 'past' : 'pending';
    const isActive = state === 'active';
    const arrowStyle = isActive
      ? ` style="transform:translateX(${(local * 3).toFixed(2)}px);opacity:${(0.35 + 0.65 * local).toFixed(2)}"`
      : '';
    return `<div class="va-ext-ts-row" data-state="${state}" data-pair-index="${index}">` +
      `<div class="va-ext-ts-cell" data-side="left" data-state="${state}" title="${esc(pair.left)}"><span class="va-ext-ts-mark" aria-hidden="true">L${index + 1}</span><span class="va-ext-ts-text">${esc(pair.left)}</span></div>` +
      `<div class="va-ext-ts-link" data-state="${state}" aria-hidden="true"><svg viewBox="0 0 24 8"${arrowStyle}><path class="va-ext-ts-arrow" d="M1 4 H22 M18 1 L22 4 L18 7"/></svg></div>` +
      `<div class="va-ext-ts-cell" data-side="right" data-state="${state}" title="${esc(pair.right)}"><span class="va-ext-ts-mark" aria-hidden="true">R${index + 1}</span><span class="va-ext-ts-text">${esc(pair.right)}</span></div>` +
      `</div>`;
  }).join('');

  return css +
    `<div class="va-ext-ts" role="group" aria-label="跨面板联动高亮" data-ext-type="${esc(ext.type)}" data-ext-active="${activeIndex}" data-ext-state="${complete ? 'complete' : progress <= 0 ? 'idle' : 'active'}">` +
      `<div class="va-ext-ts-head"><span class="va-ext-ts-kicker">跨面板联动 · cross-panel</span>${sample ? '<span class="va-ext-ts-tag">示例数据</span>' : ''}` +
        `<span class="va-ext-ts-progress" aria-hidden="true"><i style="width:${(progress * 100).toFixed(1)}%"></i></span>` +
        `<span class="va-ext-ts-meta">${active.label ? `${esc(active.label)} · ` : ''}${activeIndex + 1} / ${pairs.length}</span></div>` +
      `<div class="va-ext-ts-panels">` +
        `<div class="va-ext-ts-colheads"><span>${esc(leftLabel)}</span><span></span><span>${esc(rightLabel)}</span></div>` +
        `<div class="va-ext-ts-rows">${rows}</div>` +
      `</div>` +
    `</div>`;
}

function renderConstraints(scene, ext, context) {
  const duration = finite(scene.duration) && scene.duration > 0 ? scene.duration : 4;
  const time = finite(context && context.time) ? context.time : 0;
  const progress = clamp(time / duration, 0, 1);

  let constraints = normalizeConstraints(scene, ext);
  let source = clean(ext.source ?? ext.text ?? ext.prompt ?? scene.prompt, '', 240);
  let sample = false;
  if (!constraints.length) {
    if (source) {
      constraints = clausesFromSource(source);
    }
    if (!constraints.length) {
      const demo = sampleConstraints();
      constraints = demo.constraints;
      source = demo.source;
      sample = true;
    }
  }
  if (!source) {
    // Quote-only input still gets a source panel; the quotes themselves are the source text.
    source = constraints.map(constraint => constraint.quote).filter(Boolean).join('；').slice(0, 240) ||
      constraints.map(constraint => constraint.value).filter(Boolean).join('；').slice(0, 240);
  }
  if (!source) {
    const demo = sampleConstraints();
    source = demo.source;
    sample = true;
  }
  if (!constraints.length) return '';

  const activeIndex = Math.min(constraints.length - 1, Math.floor(progress * constraints.length));
  const complete = progress >= 1;
  const active = constraints[activeIndex];

  const chips = constraints.map((constraint, index) => {
    const state = index === activeIndex ? 'active' : index < activeIndex ? 'done' : 'pending';
    return `<span class="va-ext-ts-chip" data-state="${state}" title="${esc(constraint.value)}">${esc(constraint.kind)}</span>`;
  }).join('');

  return css +
    `<div class="va-ext-ts" role="group" aria-label="用例约束抽取" data-ext-type="${esc(ext.type)}" data-ext-active="${activeIndex}" data-ext-state="${complete ? 'complete' : 'extracting'}">` +
      `<div class="va-ext-ts-head"><span class="va-ext-ts-kicker">约束抽取 · constraints</span>${sample ? '<span class="va-ext-ts-tag">示例数据</span>' : ''}` +
        `<span class="va-ext-ts-progress" aria-hidden="true"><i style="width:${(progress * 100).toFixed(1)}%"></i></span>` +
        `<span class="va-ext-ts-meta">已抽取 ${complete ? constraints.length : activeIndex} / ${constraints.length}</span></div>` +
      `<div class="va-ext-ts-body">` +
        `<div class="va-ext-ts-source">` +
          `<p class="va-ext-ts-source-text">${markQuote(source, active.quote, active.value)}</p>` +
          `<div class="va-ext-ts-chips">${chips}</div>` +
        `</div>` +
        `<div class="va-ext-ts-extract">` +
          `<span class="va-ext-ts-kind">${esc(active.kind)}</span>` +
          `<span class="va-ext-ts-value" title="${esc(active.value)}">${esc(active.value)}</span>` +
          `<span class="va-ext-ts-srcquote" title="${esc(active.quote)}">“${esc(active.quote)}”</span>` +
        `</div>` +
      `</div>` +
    `</div>`;
}

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object') return '';
  if (!CROSS.has(ext.type) && !CONSTRAINTS.has(ext.type)) return '';
  const mode = ext.mode === 'constraints' || ext.mode === 'constraint' ? 'constraints'
    : ext.mode === 'cross-panel' || ext.mode === 'linked' ? 'cross-panel'
    : CONSTRAINTS.has(ext.type) ? 'constraints' : 'cross-panel';
  return mode === 'constraints' ? renderConstraints(scene, ext, context) : renderCross(scene, ext, context);
}
