import {esc} from '../core/html.js';

/*
 * Optional enhancement layer for the existing `duplicate-fold` component.
 * Rendered below the host component; never required by the host render().
 *
 * scene.extension.type:
 *   'duplicate-fold'    canonical; pick a capability with `mode`
 *   'duplicate-invalid' alias for mode 'invalid'
 *   'duplicate-blocks'  alias for mode 'blocks'
 *
 * Supported fields (all optional, unknown values fall back safely):
 *   mode: 'invalid' (default) — any example/test overlap marks the whole batch invalid
 *         'blocks'           — split by title block and keep only hit blocks
 *   examples / tests: arrays of string | { title, text, value, key, block, hit, set }
 *   items: override for scene.items (same record shape)
 *   label: strip headline
 *   unit: count unit, default '条'
 *   invalidLabel / cleanLabel: invalid-mode verdict words, default 'INVALID' / '通过'
 *   keepLabel / dropLabel: blocks-mode verdict words, default '保留' / '剔除'
 *
 * Data hooks on the root: data-ext-type="duplicate-fold", data-ext-mode,
 * data-ext-stage, data-ext-verdict, data-ext-invalid, data-ext-total,
 * data-ext-overlap, data-ext-hits, data-ext-keys-linked (invalid mode),
 * data-ext-blocks, data-ext-hit-blocks, data-ext-kept, data-ext-dropped,
 * data-ext-revealed (blocks mode). Returns '' when the type does not match.
 */

const MAX_KEYS = 6;
const MAX_BLOCKS = 6;
const INVALID_MATCH = .24;
const INVALID_VERDICT = .62;
const BLOCK_REVEAL_START = .04;
const BLOCK_REVEAL_END = .42;
const BLOCK_MARK = .44;
const BLOCK_VERDICT = .68;

const CSS = `
.va-ext-duplicate-fold{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:6px;box-sizing:border-box;width:100%;flex:0 1 auto;min-height:0;height:120px;max-height:100%;min-width:0;padding:8px 14px;overflow:hidden;border:1px solid var(--va-rule);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:12px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}
.va-ext-duplicate-fold *{box-sizing:border-box}
.va-ext-duplicate-fold .va-ext-duplicate-head{display:flex;align-items:center;gap:6px;min-width:0}
.va-ext-duplicate-fold .va-ext-duplicate-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:750;letter-spacing:.01em}
.va-ext-duplicate-fold .va-ext-duplicate-metric{flex:none;display:inline-flex;align-items:baseline;gap:3px;padding:1px 6px;border:1px solid var(--va-rule);border-radius:99px;color:var(--va-muted);font-size:10.5px;white-space:nowrap}
.va-ext-duplicate-fold .va-ext-duplicate-metric b{color:var(--va-accent);font:700 11.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-ext-duplicate-fold .va-ext-duplicate-stamp{flex:none;margin-left:auto;padding:2px 8px;border:1.5px solid var(--va-rule);border-radius:3px;color:var(--va-muted);background:var(--va-paper);font-weight:800;font-size:10.5px;letter-spacing:.06em;white-space:nowrap}
.va-ext-duplicate-fold .va-ext-duplicate-stamp[data-ext-verdict=invalid],.va-ext-duplicate-fold .va-ext-duplicate-stamp[data-ext-verdict=kept]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 9%,var(--va-paper));transform:rotate(-1.2deg)}
.va-ext-duplicate-fold .va-ext-duplicate-stamp[data-ext-verdict=clean]{border-color:var(--va-secondary);color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 8%,var(--va-paper))}
.va-ext-duplicate-fold .va-ext-duplicate-keys,.va-ext-duplicate-fold .va-ext-duplicate-blocks{display:flex;align-items:center;gap:6px;min-width:0;min-height:0;overflow:hidden}
.va-ext-duplicate-fold .va-ext-duplicate-key{flex:0 0 auto;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:3px 8px;border:1px dashed var(--va-rule);border-radius:3px;color:var(--va-muted);background:var(--va-paper);font:600 11px/1.3 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-duplicate-fold .va-ext-duplicate-key[data-ext-found=true]{border-style:solid;border-color:color-mix(in srgb,var(--va-accent) 55%,var(--va-rule));color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-ext-duplicate-fold .va-ext-duplicate-key.va-ext-duplicate-empty{border-style:dashed;color:var(--va-muted);font-family:inherit}
.va-ext-duplicate-fold .va-ext-duplicate-key.va-ext-duplicate-empty[data-ext-found=true]{border-color:var(--va-secondary);color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 7%,var(--va-paper))}
.va-ext-duplicate-fold .va-ext-duplicate-more{flex:none;color:var(--va-muted);font-size:10.5px}
.va-ext-duplicate-fold .va-ext-duplicate-block{flex:0 1 auto;display:inline-flex;align-items:baseline;gap:5px;min-width:0;max-width:230px;padding:3px 8px;border:1px solid var(--va-rule);border-left:3px solid color-mix(in srgb,var(--va-muted) 35%,var(--va-paper));border-radius:3px;background:color-mix(in srgb,var(--va-soft) 45%,var(--va-paper));color:var(--va-muted);opacity:.4;white-space:nowrap}
.va-ext-duplicate-fold .va-ext-duplicate-block[data-ext-state=scanning],.va-ext-duplicate-fold .va-ext-duplicate-block[data-ext-state=kept],.va-ext-duplicate-fold .va-ext-duplicate-block[data-ext-state=dropped]{opacity:1}
.va-ext-duplicate-fold .va-ext-duplicate-block strong{min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:650;color:var(--va-ink);font-size:11.5px}
.va-ext-duplicate-fold .va-ext-duplicate-block small{flex:none;color:var(--va-muted);font-size:10px}
.va-ext-duplicate-fold .va-ext-duplicate-block em{flex:none;font-style:normal;font-weight:750;font-size:10px;letter-spacing:.03em}
.va-ext-duplicate-fold .va-ext-duplicate-block[data-ext-state=kept]{border-color:color-mix(in srgb,var(--va-accent) 50%,var(--va-rule));border-left-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper));color:var(--va-accent)}
.va-ext-duplicate-fold .va-ext-duplicate-block[data-ext-state=kept] strong{color:var(--va-accent)}
.va-ext-duplicate-fold .va-ext-duplicate-block[data-ext-state=dropped]{border-style:dashed;background:var(--va-paper)}
.va-ext-duplicate-fold .va-ext-duplicate-block[data-ext-state=dropped] strong{color:var(--va-muted);text-decoration:line-through}
.va-ext-duplicate-fold .va-ext-duplicate-rail{display:flex;align-items:center;gap:4px;min-width:0;color:var(--va-muted);font-size:10.5px}
.va-ext-duplicate-fold .va-ext-duplicate-step{display:inline-flex;align-items:center;gap:4px;padding:1px 5px;border-radius:2px;white-space:nowrap}
.va-ext-duplicate-fold .va-ext-duplicate-step::before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.35}
.va-ext-duplicate-fold .va-ext-duplicate-step[data-ext-state=active]{color:var(--va-ink);background:var(--va-soft);box-shadow:inset 0 -2px 0 var(--va-accent);font-weight:650}
.va-ext-duplicate-fold .va-ext-duplicate-step[data-ext-state=active]::before{background:var(--va-accent);opacity:1}
.va-ext-duplicate-fold .va-ext-duplicate-step[data-ext-state=done]{color:var(--va-secondary)}
.va-ext-duplicate-fold .va-ext-duplicate-arrow{color:var(--va-rule);font-style:normal;font-weight:700}
.va-ext-duplicate-fold .va-ext-duplicate-hint{margin-left:auto;flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:10.5px}
`;

const text = value => typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';

function clip(value, length) {
  const chars = Array.from(String(value == null ? '' : value));
  return chars.length > length ? chars.slice(0, Math.max(1, length - 1)).join('') + '…' : chars.join('');
}

const normalize = value => String(value == null ? '' : value).trim().replace(/\s+/g, ' ').toLowerCase();

function prefixOf(title) {
  const match = /^(.+?)(?:[:：/|·—]|\s[-–]\s)/u.exec(title || '');
  return match ? match[1].trim() : '';
}

function recordOf(raw, index) {
  const object = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const title = text(object.title) || text(object.label) || text(object.name) || (typeof raw === 'string' ? raw : '');
  const body = text(object.text) || text(object.detail) || text(object.excerpt) || '';
  const key = text(object.value) || text(object.key) || title || body;
  const setRaw = normalize(object.set || object.split || object.role || '');
  const set = setRaw === 'example' || setRaw === 'examples' || setRaw === 'train' || setRaw === '训练'
    ? 'example'
    : setRaw === 'test' || setRaw === 'tests' || setRaw === 'eval' || setRaw === '测试'
      ? 'test'
      : object.example === true ? 'example' : object.test === true ? 'test' : '';
  const hit = object.hit === true || object.contaminated === true || object.overlap === true
    || object.leak === true || object.duplicate === true;
  const block = text(object.block) || text(object.group) || text(object.chunk);
  return {
    key,
    title: title || body || key || `记录 ${index + 1}`,
    body,
    set,
    hit,
    block: block || prefixOf(title) || title || body || '未分块'
  };
}

function durationOf(scene, context) {
  const own = Number(scene && scene.duration);
  if (Number.isFinite(own) && own > 0) return own;
  const fromContext = Number(context && context.duration);
  return Number.isFinite(fromContext) && fromContext > 0 ? fromContext : 1;
}

const clamp01 = value => Math.max(0, Math.min(1, value));

function stepRail(steps, activeIndex, hint) {
  return '<div class="va-ext-duplicate-rail" aria-label="检查阶段">' +
    steps.map(([key, label], index) => {
      const state = index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'todo';
      return `<span class="va-ext-duplicate-step" data-ext-step="${key}" data-ext-state="${state}"${state === 'active' ? ' aria-current="step"' : ''}>${esc(label)}</span>`;
    }).join('<i class="va-ext-duplicate-arrow" aria-hidden="true">→</i>') +
    `<span class="va-ext-duplicate-hint">${esc(hint)}</span>` +
    '</div>';
}

function headMarkup(label, metrics, verdict, stamp) {
  return '<div class="va-ext-duplicate-head">' +
    `<strong class="va-ext-duplicate-title" title="${esc(label)}">${esc(label)}</strong>` +
    metrics.map(([name, value]) => `<span class="va-ext-duplicate-metric"><b>${esc(String(value))}</b>${esc(name)}</span>`).join('') +
    `<span class="va-ext-duplicate-stamp" data-ext-verdict="${verdict}">${esc(stamp)}</span>` +
    '</div>';
}

export function render(scene, context) {
  const sceneObject = scene && typeof scene === 'object' ? scene : {};
  const ext = sceneObject.extension;
  if (!ext || typeof ext !== 'object') return '';
  const type = text(ext.type).trim();
  let mode = '';
  if (type === 'duplicate-fold') mode = ext.mode === 'blocks' ? 'blocks' : 'invalid';
  else if (type === 'duplicate-blocks') mode = 'blocks';
  else if (type === 'duplicate-invalid') mode = 'invalid';
  else return '';

  const time = Number(context && context.time);
  const p = clamp01((Number.isFinite(time) ? time : 0) / durationOf(sceneObject, context));
  const unit = text(ext.unit) || '条';
  const rawItems = Array.isArray(ext.items) ? ext.items : Array.isArray(sceneObject.items) ? sceneObject.items : [];
  const hasSets = Array.isArray(ext.examples) && Array.isArray(ext.tests);

  let blockSource;
  let allRecords;
  let overlapKeys;
  let hitOf;
  let stats;
  let total;

  if (hasSets) {
    const examples = ext.examples.map(recordOf);
    const tests = ext.tests.map(recordOf);
    const exampleKeys = new Set(examples.map(record => normalize(record.key)).filter(Boolean));
    const testKeys = new Set(tests.map(record => normalize(record.key)).filter(Boolean));
    overlapKeys = [...testKeys].filter(key => exampleKeys.has(key));
    // Explicit hit/contaminated flags are treated as overlap keys as well.
    tests.forEach(record => {
      const key = normalize(record.key);
      if (record.hit && key && !overlapKeys.includes(key)) overlapKeys.push(key);
    });
    const overlapSet = new Set(overlapKeys);
    hitOf = record => overlapSet.has(normalize(record.key)) || record.hit;
    stats = [['示例', examples.length], ['测试', tests.length], ['重合', overlapKeys.length]];
    total = examples.length + tests.length;
    blockSource = tests;
    allRecords = examples.concat(tests);
  } else {
    const records = rawItems.map(recordOf);
    allRecords = records;
    const marksSet = records.some(record => record.set);
    if (marksSet) {
      const examples = records.filter(record => record.set === 'example');
      const tests = records.filter(record => record.set !== 'example');
      const exampleKeys = new Set(examples.map(record => normalize(record.key)).filter(Boolean));
      const testKeys = new Set(tests.map(record => normalize(record.key)).filter(Boolean));
      overlapKeys = [...testKeys].filter(key => exampleKeys.has(key));
      records.forEach(record => {
        const key = normalize(record.key);
        if (record.hit && key && !overlapKeys.includes(key)) overlapKeys.push(key);
      });
      stats = [['示例', examples.length], ['测试', tests.length], ['重合', overlapKeys.length]];
    } else {
      const counts = new Map();
      records.forEach(record => {
        const key = normalize(record.key);
        counts.set(key, (counts.get(key) || 0) + 1);
      });
      const keys = [...counts.keys()].filter(Boolean);
      overlapKeys = keys.filter(key => counts.get(key) > 1);
      records.forEach(record => {
        const key = normalize(record.key);
        if (record.hit && key && !overlapKeys.includes(key)) overlapKeys.push(key);
      });
      stats = [['唯一键', keys.length], ['记录', records.length], ['重合键', overlapKeys.length]];
    }
    total = records.length;
    hitOf = record => overlapKeys.includes(normalize(record.key)) || record.hit;
    blockSource = records;
  }

  const displayName = new Map();
  allRecords.forEach(record => {
    const key = normalize(record.key);
    if (key && !displayName.has(key)) displayName.set(key, record.key);
  });
  const hitCount = blockSource.filter(hitOf).length;

  if (mode === 'invalid') {
    const stage = p < INVALID_MATCH ? 'scan' : p < INVALID_VERDICT ? 'match' : 'verdict';
    const matchProgress = clamp01((p - INVALID_MATCH) / (INVALID_VERDICT - INVALID_MATCH));
    const revealed = Math.min(overlapKeys.length, Math.floor(matchProgress * overlapKeys.length + 1e-9));
    const judged = p >= INVALID_VERDICT;
    const invalid = judged && overlapKeys.length > 0;
    const verdict = invalid ? 'invalid' : judged ? 'clean' : 'pending';
    const matchStarted = p >= INVALID_MATCH;
    const invalidLabel = text(ext.invalidLabel) || 'INVALID';
    const cleanLabel = text(ext.cleanLabel) || '通过';
    const label = text(ext.label) || '示例 × 测试重合检查';
    const stamp = verdict === 'invalid' ? `整批 ${invalidLabel}` : verdict === 'clean' ? `整批 ${cleanLabel}` : '判定中';

    const shownKeys = overlapKeys.slice(0, MAX_KEYS);
    const keys = overlapKeys.length
      ? shownKeys.map((key, index) =>
        `<span class="va-ext-duplicate-key" data-ext-key-index="${index}" data-ext-found="${index < revealed}" title="${esc(displayName.get(key) || key)}">${esc(clip(displayName.get(key) || key, 18))}</span>`
      ).join('') + (overlapKeys.length > MAX_KEYS ? `<span class="va-ext-duplicate-more">+${overlapKeys.length - MAX_KEYS}</span>` : '')
      : `<span class="va-ext-duplicate-key va-ext-duplicate-empty" data-ext-found="${matchStarted}">${matchStarted ? '未发现重合' : '等待比对'}</span>`;

    const hint = stage === 'scan' ? '逐条扫描候选，尚未比对'
      : stage === 'match' ? `按内容键比对，已命中 ${revealed} / ${overlapKeys.length}`
        : invalid ? '任一条重合即整批失效' : '未检出重合，整批通过';
    const activeStep = stage === 'scan' ? 0 : stage === 'match' ? 1 : 2;

    return `<style>${CSS}</style><div class="va-ext-duplicate-fold" data-ext-type="duplicate-fold" data-ext-mode="invalid" data-ext-stage="${stage}" data-ext-verdict="${verdict}" data-ext-invalid="${invalid}" data-ext-total="${total}" data-ext-overlap="${overlapKeys.length}" data-ext-hits="${hitCount}" data-ext-revealed="${revealed}" data-ext-keys-linked="${overlapKeys.length}" role="group" aria-label="${esc(label)}">` +
      headMarkup(label, stats, verdict, stamp) +
      `<div class="va-ext-duplicate-keys" aria-label="重合键">${keys}</div>` +
      stepRail([['scan', '扫描'], ['match', '比对'], ['verdict', '判定']], activeStep, hint) +
      '</div>';
  }

  // blocks mode: keep only title blocks that hit the comparison set.
  const blockMap = new Map();
  blockSource.forEach(record => {
    const name = record.block || '未分块';
    if (!blockMap.has(name)) blockMap.set(name, {name, total: 0, hits: 0, sample: ''});
    const block = blockMap.get(name);
    block.total += 1;
    if (hitOf(record)) {
      block.hits += 1;
      if (!block.sample) block.sample = record.title;
    }
  });
  const blocks = [...blockMap.values()];
  const kept = blocks.filter(block => block.hits > 0).length;
  const dropped = blocks.length - kept;

  const revealProgress = clamp01((p - BLOCK_REVEAL_START) / (BLOCK_REVEAL_END - BLOCK_REVEAL_START));
  const revealed = Math.min(blocks.length, Math.floor(revealProgress * blocks.length + 1e-9));
  const marked = p >= BLOCK_MARK;
  const verdictReached = p >= BLOCK_VERDICT;
  const verdict = verdictReached ? (kept > 0 ? 'kept' : 'none') : 'pending';
  const stage = p < BLOCK_MARK ? 'scan' : p < BLOCK_VERDICT ? 'mark' : 'verdict';
  const keepLabel = text(ext.keepLabel) || '保留';
  const dropLabel = text(ext.dropLabel) || '剔除';
  const label = text(ext.label) || '按标题分块 · 命中块保留';
  const stamp = verdict === 'pending' ? '判定中' : verdict === 'kept' ? '命中块保留' : '无命中块';

  const shownBlocks = blocks.slice(0, MAX_BLOCKS).map((block, index) => {
    const isRevealed = index < revealed;
    const state = !isRevealed ? 'pending' : marked ? (block.hits > 0 ? 'kept' : 'dropped') : 'scanning';
    const tail = marked
      ? `<em>${esc(block.hits > 0 ? keepLabel : dropLabel)}</em>`
      : isRevealed ? `<small>命中 ${block.hits}</small>` : '';
    return `<span class="va-ext-duplicate-block" data-ext-block-index="${index}" data-ext-hit="${block.hits > 0}" data-ext-state="${state}" title="${esc(block.name)} · ${block.total} ${esc(unit)} · ${block.hits} 命中">` +
      `<strong>${esc(clip(block.name, 14))}</strong><small>×${block.total}</small>${tail}</span>`;
  }).join('') +
    (blocks.length > MAX_BLOCKS ? `<span class="va-ext-duplicate-more">+${blocks.length - MAX_BLOCKS} 块</span>` : '') +
    (blocks.length ? '' : '<span class="va-ext-duplicate-key va-ext-duplicate-empty" data-ext-found="true">未提供标题分块</span>');

  const hint = stage === 'scan' ? '按标题分块，等待命中标记'
    : stage === 'mark' ? `命中块 ${marked ? kept : 0} / ${blocks.length}`
      : kept > 0 ? `保留 ${kept} 块，剔除 ${dropped} 块` : '没有命中块';
  const activeStep = stage === 'scan' ? 0 : stage === 'mark' ? 1 : 2;

  return `<style>${CSS}</style><div class="va-ext-duplicate-fold" data-ext-type="duplicate-fold" data-ext-mode="blocks" data-ext-stage="${stage}" data-ext-verdict="${verdict}" data-ext-blocks="${blocks.length}" data-ext-hit-blocks="${marked ? kept : 0}" data-ext-kept="${verdictReached ? kept : 0}" data-ext-dropped="${verdictReached ? dropped : 0}" data-ext-revealed="${revealed}" data-ext-overlap="${overlapKeys.length}" role="group" aria-label="${esc(label)}">` +
    headMarkup(label, [['总块', blocks.length], ['命中块', marked ? kept : 0], ['剔除', verdictReached ? dropped : 0]], verdict, stamp) +
    `<div class="va-ext-duplicate-blocks" aria-label="标题分块">${shownBlocks}</div>` +
    stepRail([['scan', '分块'], ['mark', '命中'], ['verdict', '裁决']], activeStep, hint) +
    '</div>';
}
