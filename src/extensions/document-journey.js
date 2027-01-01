// Optional extension layer for the `document-journey` component.
// Supported scene.extension.type: "document-journey"
//
// Fields (all optional):
//   variant: "granularity" (default) | "chunks".
//   at, stagger, reveal: seconds for row/block reveal.
//   title, caption: header strings.
//   variant "granularity":
//     sections [{title|label, entries|toc|headings, area|pages|value}] (up to 5 rows);
//     tolerance: maximum allowed difference between the entry share and the area share
//                (default 0.2); rows above it are flagged "粒度≠面积".
//   variant "chunks":
//     blocks (or chunks): [{title|heading, text|snippet, hit|matched|retain|keep,
//                           hitScore|score|relevance}]; hitThreshold default 0.5;
//     filterAt, filterDuration: seconds for the keep-hit filtering phase.
//
// sections/blocks fall back to scene.items, then to illustrative defaults. The compact
// layer only reads scene.extension, scene.items and context.time; it returns "" for any
// other extension type.
import {esc} from '../core/html.js';

const TYPE = 'document-journey';
const SECTION_CAP = 5;
const BLOCK_CAP = 6;
const DEFAULT_SECTIONS = Object.freeze([
  {title: '背景', entries: 8, area: 10},
  {title: '方法', entries: 2, area: 40},
  {title: '结果', entries: 5, area: 30},
  {title: '附录', entries: 5, area: 20}
]);
const DEFAULT_BLOCKS = Object.freeze([
  {title: '摘要', text: '研究问题与主要结论', hit: true},
  {title: '方法', text: '实验设置与步骤', hit: false},
  {title: '结果', text: '命中问题的表格', hit: true},
  {title: '讨论', text: '解释与局限', hit: false},
  {title: '附录', text: '补充材料', hit: true}
]);

const CSS = `<style>
.va-ext-doc{height:120px;max-height:100%;width:100%;min-width:0;box-sizing:border-box;flex:0 1 auto;min-height:0;padding:6px 10px 7px;display:flex;flex-direction:column;gap:5px;overflow:hidden;background:var(--va-paper);color:var(--va-ink);border:1px solid var(--va-rule);border-top:2px solid var(--va-accent);border-radius:3px;font:400 10.5px/1.25 system-ui,-apple-system,"Noto Sans CJK SC",sans-serif;text-align:left}
.va-ext-doc *{box-sizing:border-box}
.va-ext-doc-head{display:flex;align-items:baseline;gap:8px;flex:none;min-width:0;height:16px;overflow:hidden}
.va-ext-doc-head>b{font-size:11px;font-weight:700;color:var(--va-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%}
.va-ext-doc-caption{color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-size:9.5px}
.va-ext-doc-legend{display:inline-flex;align-items:center;gap:3px;color:var(--va-muted);font-size:9px;white-space:nowrap;flex:none}
.va-ext-doc-legend i{display:inline-block;width:7px;height:7px;border-radius:2px;background:var(--va-secondary)}
.va-ext-doc-legend i[data-ext-legend="area"]{background:var(--va-accent)}
.va-ext-doc-meta{margin-left:auto;color:var(--va-muted);white-space:nowrap;flex:none;font-variant-numeric:tabular-nums;font-size:9.5px}
.va-ext-doc-rows{display:flex;flex-direction:column;justify-content:center;gap:3px;flex:1;min-height:0;overflow:hidden}
.va-ext-doc-row{display:grid;grid-template-columns:minmax(58px,.9fr) minmax(0,4fr) 62px;gap:8px;align-items:center;min-width:0;min-height:0;flex:1;overflow:hidden}
.va-ext-doc-rowtitle{font-size:10px;color:var(--va-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-doc-bars{display:flex;flex-direction:column;gap:2px;min-width:0}
.va-ext-doc-bar{display:flex;align-items:center;gap:4px;height:7px;min-width:0}
.va-ext-doc-bar>span{position:relative;flex:1;min-width:0;height:5px;border-radius:1px;background:var(--va-soft);overflow:hidden}
.va-ext-doc-bar i{display:block;height:100%;border-radius:1px;background:var(--va-accent)}
.va-ext-doc-bar[data-ext-measure="entries"] i{background:var(--va-secondary)}
.va-ext-doc-bar em{flex:none;width:24px;font-style:normal;font-size:8.5px;line-height:1.1;color:var(--va-muted);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden}
.va-ext-doc-flag{font-size:9px;line-height:1.15;color:var(--va-accent);text-align:right;white-space:nowrap;overflow:hidden}
.va-ext-doc-blocks{display:flex;gap:5px;flex:1;min-height:0;align-items:stretch;overflow:hidden}
.va-ext-doc-block{flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:5px 7px;border:1px solid var(--va-rule);border-top:2px solid var(--va-rule);background:var(--va-soft);color:var(--va-ink);overflow:hidden}
.va-ext-doc-block[data-ext-hit="1"]{border-top-color:var(--va-secondary)}
.va-ext-doc-block[data-ext-state="dropping"]{border-style:dashed}
.va-ext-doc-blockhead{display:flex;align-items:center;gap:4px;min-width:0}
.va-ext-doc-blockhead b{font-size:10.5px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.va-ext-doc-hitmark{flex:none;font-style:normal;font-size:8.5px;line-height:1.2;padding:0 3px;border:1px solid var(--va-secondary);border-radius:2px;color:var(--va-secondary)}
.va-ext-doc-snippet{font-size:9px;line-height:1.3;color:var(--va-muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.va-ext-doc-block small{font-size:8.5px;line-height:1.2;color:var(--va-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-ext-doc-block[data-ext-hit="1"] small{color:var(--va-secondary)}
.va-ext-doc-empty{flex:1;align-self:center;text-align:center;font-size:10px;color:var(--va-muted);border:1px dashed var(--va-rule);padding:10px}
</style>`;

const clamp01 = value => Math.max(0, Math.min(1, value));
const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const str = (value, fallback) => value === undefined || value === null || value === '' ? fallback : String(value);
const first = (...values) => values.find(value => value !== undefined && value !== null);
const dec = (value, digits = 3) => Number.isFinite(value) ? value.toFixed(digits) : '0';
const durationOf = scene => {
  const value = Number(scene?.duration);
  return Number.isFinite(value) && value > 0 ? value : 10;
};
const timeOf = context => {
  const value = Number(context?.time);
  return Number.isFinite(value) ? Math.max(0, value) : 0;
};
const pickNumber = (...values) => {
  for (const value of values) {
    if (value === undefined || value === null || value === '') continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};
const shortNumber = value => {
  if (!Number.isFinite(value)) return '—';
  return Math.abs(value - Math.round(value)) < 1e-9 ? String(Math.round(value)) : String(Math.round(value * 10) / 10);
};

function shell(ext, variant, rootAttrs, title, meta, body, legend = '') {
  const caption = ext.caption ? `<span class="va-ext-doc-caption">${esc(ext.caption)}</span>` : '';
  return CSS + `<div class="va-ext-doc" data-ext-type="${TYPE}" data-ext-variant="${variant}" ${rootAttrs}>` +
    `<div class="va-ext-doc-head"><b>${esc(title)}</b>${caption}${legend}` +
    `<span class="va-ext-doc-meta">${meta}</span></div>${body}</div>`;
}

function renderGranularity(ext, scene, time, duration) {
  const extSections = Array.isArray(ext.sections) ? ext.sections : Array.isArray(ext.areas) ? ext.areas : null;
  let raw = DEFAULT_SECTIONS;
  let source = 'default';
  if (extSections && extSections.length > 0) {
    raw = extSections;
    source = 'extension';
  } else if (Array.isArray(scene.items) && scene.items.length > 0) {
    raw = scene.items;
    source = 'items';
  }
  const n = Math.min(SECTION_CAP, raw.length);
  const sections = raw.slice(0, n).map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {};
    const numericEntry = typeof entry === 'number' && Number.isFinite(entry) ? entry : null;
    const title = str(first(item.title, item.label, item.name), `节 ${index + 1}`);
    const entriesRaw = pickNumber(item.entries, item.toc, item.headings);
    const areaRaw = pickNumber(item.area, item.pages, item.value, item.size);
    return {
      title,
      entries: Math.max(0, entriesRaw === null ? 1 : entriesRaw),
      area: Math.max(0, areaRaw === null ? (numericEntry === null ? 1 : numericEntry) : areaRaw)
    };
  });
  const count = Math.max(1, sections.length);
  const totalEntries = sections.reduce((sum, section) => sum + section.entries, 0) || 1;
  const totalArea = sections.reduce((sum, section) => sum + section.area, 0) || 1;
  const tolerance = Math.abs(num(ext.tolerance, 0.2));
  sections.forEach(section => {
    section.shareEntries = section.entries / totalEntries;
    section.shareArea = section.area / totalArea;
    section.mismatch = Math.abs(section.shareEntries - section.shareArea) > tolerance + 1e-9;
  });
  const at = num(ext.at, duration * 0.06);
  const stagger = Math.max(0.02, num(ext.stagger, Math.max(0.05, (duration * 0.86 - at) / count)));
  const reveal = Math.max(0.02, num(ext.reveal, Math.max(0.05, Math.min(0.55, stagger * 0.8))));
  let started = 0;
  let active = -1;
  for (let index = 0; index < count; index++) {
    if (time >= at + index * stagger) {
      started = index + 1;
      active = index;
    }
  }
  const settled = time >= at + Math.max(0, count - 1) * stagger + reveal;
  const phase = time < at ? 'waiting' : settled ? 'settled' : 'scanning';
  let shownMismatches = 0;
  const totalMismatches = sections.filter(section => section.mismatch).length;
  const rows = sections.map((section, index) => {
    const start = at + index * stagger;
    const p = clamp01((time - start) / reveal);
    const state = time < start ? 'pending' : p >= 1 ? 'done' : 'active';
    const flagged = p >= 1 && section.mismatch;
    if (flagged) shownMismatches++;
    return `<div class="va-ext-doc-row" data-ext-row="${index}" data-ext-state="${state}"` +
      ` data-ext-mismatch="${section.mismatch ? 1 : 0}" data-ext-entries="${esc(String(section.entries))}"` +
      ` data-ext-area="${esc(String(section.area))}" data-ext-share-entries="${dec(section.shareEntries)}"` +
      ` data-ext-share-area="${dec(section.shareArea)}" style="opacity:${dec(0.35 + 0.65 * p, 2)}">` +
      `<span class="va-ext-doc-rowtitle" title="${esc(section.title)}">${esc(section.title)}</span>` +
      `<span class="va-ext-doc-bars">` +
      `<span class="va-ext-doc-bar" data-ext-measure="entries"><span><i style="width:${dec(section.shareEntries * 100 * p, 2)}%"></i></span><em>${esc(shortNumber(section.entries))}</em></span>` +
      `<span class="va-ext-doc-bar" data-ext-measure="area"><span><i style="width:${dec(section.shareArea * 100 * p, 2)}%"></i></span><em>${esc(shortNumber(section.area))}</em></span>` +
      `</span>` +
      `<span class="va-ext-doc-flag" data-ext-flag="${flagged ? 1 : 0}">${flagged ? '粒度≠面积' : ''}</span></div>`;
  }).join('');
  const legend = '<span class="va-ext-doc-legend"><i data-ext-legend="entries"></i>目录 <i data-ext-legend="area"></i>面积</span>';
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-total="${count}"` +
    ` data-ext-revealed="${started}" data-ext-active="${active}"` +
    ` data-ext-mismatches="${shownMismatches}" data-ext-total-mismatches="${totalMismatches}"`;
  return shell(ext, 'granularity', rootAttrs, str(ext.title, '目录粒度 vs 面积'),
    `不一致 ${shownMismatches}/${totalMismatches}`, `<div class="va-ext-doc-rows">${rows}</div>`, legend);
}

function renderChunks(ext, scene, time, duration) {
  const extBlocks = Array.isArray(ext.blocks) ? ext.blocks
    : Array.isArray(ext.chunks) ? ext.chunks
    : Array.isArray(ext.hits) ? ext.hits : null;
  let raw = DEFAULT_BLOCKS;
  let source = 'default';
  if (extBlocks && extBlocks.length > 0) {
    raw = extBlocks;
    source = 'extension';
  } else if (Array.isArray(scene.items) && scene.items.length > 0) {
    raw = scene.items;
    source = 'items';
  }
  const threshold = num(ext.hitThreshold, 0.5);
  const blocks = raw.slice(0, BLOCK_CAP).map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {};
    const title = str(first(item.title, item.heading, item.label, item.name), `块 ${index + 1}`);
    const text = str(first(item.text, item.snippet, item.summary, item.body), '');
    let hit;
    if (item.hit !== undefined && item.hit !== null) hit = Boolean(item.hit);
    else if (item.matched !== undefined && item.matched !== null) hit = Boolean(item.matched);
    else if (item.retain !== undefined && item.retain !== null) hit = Boolean(item.retain);
    else if (item.keep !== undefined && item.keep !== null) hit = Boolean(item.keep);
    else {
      const score = pickNumber(item.hitScore, item.score, item.relevance);
      hit = score === null ? true : score >= threshold;
    }
    return {title, text, hit};
  });
  const n = Math.max(1, blocks.length);
  const at = num(ext.at, duration * 0.06);
  const filterAt = Math.max(at + 0.05, num(ext.filterAt, duration * 0.5));
  const filterDuration = Math.max(0.05, num(ext.filterDuration, duration * 0.25));
  const stagger = Math.max(0.02, num(ext.stagger, Math.max(0.04, (filterAt - at) / n)));
  const reveal = Math.max(0.02, num(ext.reveal, Math.max(0.04, Math.min(0.4, stagger * 0.8))));
  const filterP = clamp01((time - filterAt) / filterDuration);
  const filterEnd = filterAt + filterDuration;
  const phase = time < at ? 'waiting' : time < filterAt ? 'scanning'
    : time < filterEnd ? 'filtering' : 'done';
  let started = 0;
  let active = -1;
  blocks.forEach((block, index) => {
    if (time >= at + index * stagger) started++;
  });
  if (phase === 'scanning') {
    for (let index = n - 1; index >= 0; index--) {
      if (time >= at + index * stagger) {
        active = index;
        break;
      }
    }
  } else if (phase === 'filtering') {
    active = blocks.findIndex((block, index) => !block.hit && time >= at + index * stagger);
  }
  const totalHits = blocks.filter(block => block.hit).length;
  let kept = 0;
  let filtered = 0;
  blocks.forEach((block, index) => {
    if (time < at + index * stagger) return;
    if (block.hit) kept++;
    else if (filterP >= 1) filtered++;
  });
  const visibleBlocks = blocks.map((block, index) => ({block, index}))
    .filter(({block}) => block.hit || filterP < 1);
  const cards = visibleBlocks.map(({block, index}) => {
    const start = at + index * stagger;
    const p = clamp01((time - start) / reveal);
    const revealed = time >= start;
    let state;
    if (!revealed) state = 'pending';
    else if (block.hit) state = 'kept';
    else if (filterP <= 0) state = 'shown';
    else if (filterP >= 1) state = 'dropped';
    else state = 'dropping';
    const fade = block.hit ? 1 : 1 - filterP;
    const opacity = clamp01((0.35 + 0.65 * p) * fade);
    const grow = block.hit ? 1 : Math.max(0.12, 1 - filterP * 0.88);
    const status = !revealed ? '待扫描'
      : block.hit ? '保留'
      : filterP <= 0 ? '未命中'
      : filterP >= 1 ? '已过滤' : '移除中';
    return `<div class="va-ext-doc-block" data-ext-block="${index}" data-ext-hit="${block.hit ? 1 : 0}"` +
      ` data-ext-state="${state}" style="flex-grow:${dec(grow, 2)};opacity:${dec(opacity, 2)}">` +
      `<span class="va-ext-doc-blockhead"><b title="${esc(block.title)}">${esc(block.title)}</b>` +
      (block.hit && revealed ? '<i class="va-ext-doc-hitmark">命中</i>' : '') + `</span>` +
      `<span class="va-ext-doc-snippet" title="${esc(block.text)}">${esc(block.text)}</span>` +
      `<small>${status}</small></div>`;
  }).join('');
  const body = `<div class="va-ext-doc-blocks">${cards || '<span class="va-ext-doc-empty">无命中块保留</span>'}</div>`;
  const rootAttrs = `data-ext-phase="${phase}" data-ext-source="${source}" data-ext-total="${n}"` +
    ` data-ext-revealed="${started}" data-ext-active="${active}" data-ext-hit-count="${totalHits}"` +
    ` data-ext-kept="${kept}" data-ext-filtered="${filtered}" data-ext-visible="${visibleBlocks.length}"` +
    ` data-ext-filter="${dec(filterP, 2)}"`;
  return shell(ext, 'chunks', rootAttrs, str(ext.title, '按标题切块 · 保留命中'),
    `命中 ${kept}/${totalHits} · 过滤 ${filtered}`, body);
}

export function render(scene, context) {
  const ext = scene && scene.extension;
  if (!ext || typeof ext !== 'object' || Array.isArray(ext) || ext.type !== TYPE) return '';
  const safeScene = scene || {};
  const time = timeOf(context);
  const duration = durationOf(safeScene);
  const variant = str(ext.variant, 'granularity').toLowerCase();
  if (variant === 'chunks') return renderChunks(ext, safeScene, time, duration);
  return renderGranularity(ext, safeScene, time, duration);
}
