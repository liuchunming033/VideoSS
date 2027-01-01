import {esc} from '../core/html.js';

/*
 * Optional enhancement layer for the existing `mapping` component.
 *
 * scene.extension.type:
 *   'mapping'                   canonical; pick a capability with `mode`
 *   'mapping-representations'   alias for mode 'representations'
 *   'mapping-write-set'         alias for mode 'write-set'
 *
 * Mode 'representations' (default) — the same facts are shown as Markdown,
 * then as vectors, then as a graph, each occupying one third of the scene.
 *   fields: facts | items: array<string | { title, label, text, detail, subject, object,
 *           from, to, relation, predicate, vector }>
 *           fallback: scene.items, then a single placeholder fact
 *           label
 *   root data: data-ext-type="mapping", data-ext-mode="representations",
 *              data-ext-rep and data-ext-stage ("markdown"|"vector"|"graph"),
 *              data-ext-facts, data-ext-synthetic, data-ext-vector-source
 *   Vectors use fact.vector when supplied; otherwise a deterministic illustrative
 *   vector derived from the fact text is shown and marked "示意" / data-ext-synthetic="true".
 *
 * Mode 'write-set' — delegation contract whose write sets must not overlap.
 *   fields: delegations | items: array<string | { title, agent, name, writes | writeSet |
 *           targets | files: string[] }>, label, contractLabel, conflictLabel
 *           fallback: scene.items, then an empty placeholder
 *   root data: data-ext-mode="write-set", data-ext-stage ("reveal"|"check"|"verdict"),
 *              data-ext-verdict ("pending"|"contract"|"conflict"), data-ext-delegations,
 *              data-ext-targets, data-ext-overlaps, data-ext-revealed
 *
 * Returns '' when the type does not match.
 */

const MAX_FACTS = 3;
const MAX_GRAPH_NODES = 6;
const MAX_DELEGATIONS = 4;
const MAX_WRITES = 4;

const CSS = `
.va-ext-mapping{display:grid;grid-template-rows:auto minmax(0,1fr);gap:4px;box-sizing:border-box;width:100%;flex:0 1 auto;min-height:0;height:120px;max-height:100%;min-width:0;padding:8px 14px;overflow:hidden;border:1px solid var(--va-rule);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:12px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}
.va-ext-mapping *{box-sizing:border-box}
.va-ext-mapping .va-ext-mapping-head{display:flex;align-items:center;gap:6px;min-width:0}
.va-ext-mapping .va-ext-mapping-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:750}
.va-ext-mapping .va-ext-mapping-tabs{flex:none;display:inline-flex;align-items:center;gap:1px}
.va-ext-mapping .va-ext-mapping-tab{padding:2px 9px;border:1px solid transparent;border-bottom:2px solid transparent;border-radius:3px 3px 0 0;color:var(--va-muted);font-size:10.5px;font-weight:650;white-space:nowrap}
.va-ext-mapping .va-ext-mapping-tab[data-ext-active=true]{color:var(--va-accent);border-bottom-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-ext-mapping .va-ext-mapping-count{flex:none;margin-left:auto;display:inline-flex;align-items:baseline;gap:3px;padding:1px 7px;border:1px solid var(--va-rule);border-radius:99px;color:var(--va-muted);font-size:10px;white-space:nowrap}
.va-ext-mapping .va-ext-mapping-count b{color:var(--va-accent);font:700 11px/1 ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}
.va-ext-mapping .va-ext-mapping-badge{flex:none;padding:1px 8px;border:1px solid var(--va-rule);border-radius:99px;color:var(--va-muted);background:var(--va-paper);font-size:10px;font-weight:650;white-space:nowrap}
.va-ext-mapping .va-ext-mapping-badge[data-ext-tone=accent]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-ext-mapping .va-ext-mapping-badge[data-ext-tone=secondary]{border-color:var(--va-secondary);color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 8%,var(--va-paper))}
.va-ext-mapping .va-ext-mapping-card{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0;min-height:0;padding:5px 10px;overflow:hidden;border:1px solid var(--va-rule);border-radius:3px;background:color-mix(in srgb,var(--va-soft) 38%,var(--va-paper))}
.va-ext-mapping .va-ext-mapping-md{display:flex;align-items:baseline;gap:0;min-width:0;overflow:hidden;color:var(--va-ink);font:500 11px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre}
.va-ext-mapping .va-ext-mapping-md-line{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-ext-mapping .va-ext-mapping-md-line b{color:var(--va-accent);font-weight:700}
.va-ext-mapping .va-ext-mapping-md-more{flex:none;color:var(--va-muted);font:400 10px/1.5 system-ui,sans-serif}
.va-ext-mapping .va-ext-mapping-vec{display:flex;align-items:baseline;gap:8px;min-width:0;overflow:hidden;white-space:nowrap}
.va-ext-mapping .va-ext-mapping-vec strong{flex:0 1 auto;min-width:0;max-width:34%;overflow:hidden;text-overflow:ellipsis;font-size:11px;font-weight:650}
.va-ext-mapping .va-ext-mapping-vec code{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--va-accent);font:600 10.5px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-mapping .va-ext-mapping-vec small{flex:none;padding:0 4px;border-radius:2px;background:var(--va-soft);color:var(--va-muted);font-size:9px}
.va-ext-mapping .va-ext-mapping-graph{display:block;flex:1;width:100%;height:100%;min-height:0}
.va-ext-mapping .va-ext-mapping-gedge line{stroke:var(--va-muted);stroke-width:1.3}
.va-ext-mapping .va-ext-mapping-gedge polygon{fill:var(--va-muted)}
.va-ext-mapping .va-ext-mapping-gedge text{fill:var(--va-muted);font-size:9px;text-anchor:middle;paint-order:stroke;stroke:var(--va-paper);stroke-width:3;stroke-linejoin:round}
.va-ext-mapping .va-ext-mapping-gnode circle{fill:var(--va-accent)}
.va-ext-mapping .va-ext-mapping-gnode text{fill:var(--va-ink);font-size:10px;text-anchor:middle}
.va-ext-mapping .va-ext-mapping-more{flex:none;color:var(--va-muted);font-size:10px}
.va-ext-mapping .va-ext-mapping-sets{display:flex;align-items:stretch;gap:6px;min-width:0;min-height:0;overflow:hidden}
.va-ext-mapping .va-ext-mapping-set{flex:1 1 0;display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0;padding:4px 8px;overflow:hidden;border:1px solid var(--va-rule);border-top:2px solid var(--va-secondary);border-radius:3px;background:var(--va-paper)}
.va-ext-mapping .va-ext-mapping-set[data-ext-known=true]{border-top-color:var(--va-accent)}
.va-ext-mapping .va-ext-mapping-set strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:700}
.va-ext-mapping .va-ext-mapping-writes{display:flex;flex-wrap:nowrap;gap:4px;min-width:0;overflow:hidden}
.va-ext-mapping .va-ext-mapping-write{flex:0 0 auto;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 5px;border:1px solid var(--va-rule);border-radius:2px;color:var(--va-muted);font:600 9.5px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace}
.va-ext-mapping .va-ext-mapping-write[data-ext-marked=true]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 10%,var(--va-paper))}
.va-ext-mapping .va-ext-mapping-write.va-ext-mapping-empty{font-family:inherit;font-weight:500;border-style:dashed}
.va-ext-mapping .va-ext-mapping-foot{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-mapping .va-ext-mapping-foot b{color:var(--va-accent);font-weight:700}
.va-ext-mapping .va-ext-mapping-spacer{min-height:0}
`;

const text = value => typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
const clamp01 = value => Math.max(0, Math.min(1, value));
const normalize = value => String(value == null ? '' : value).trim().replace(/\s+/g, ' ').toLowerCase();

function clip(value, length) {
  const chars = Array.from(String(value == null ? '' : value));
  return chars.length > length ? chars.slice(0, Math.max(1, length - 1)).join('') + '…' : chars.join('');
}

function durationOf(scene, context) {
  const own = Number(scene && scene.duration);
  if (Number.isFinite(own) && own > 0) return own;
  const fromContext = Number(context && context.duration);
  return Number.isFinite(fromContext) && fromContext > 0 ? fromContext : 1;
}

// Deterministic illustrative embedding (FNV-1a); never used as a factual claim.
function hashString(value) {
  let hash = 2166136261;
  for (const char of String(value)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function syntheticVector(value, dimensions = 4) {
  const out = [];
  for (let index = 0; index < dimensions; index += 1) {
    const raw = hashString(`${value}#${index}`) % 2001;
    out.push(Math.round((raw / 1000 - 1) * 100) / 100);
  }
  return out;
}

function factOf(raw, index) {
  const object = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const title = text(object.title) || text(object.label) || text(object.name) || text(object.subject)
    || (typeof raw === 'string' ? raw : '') || `事实 ${index + 1}`;
  const body = text(object.text) || text(object.detail) || text(object.predicate) || text(object.relation) || '';
  const subject = text(object.subject) || text(object.from) || text(object.source) || title;
  const objectName = text(object.object) || text(object.to) || text(object.target) || body || title;
  const relation = text(object.relation) || text(object.predicate) || text(object.edge) || '';
  const explicitGraph = ['subject', 'from', 'source', 'object', 'to', 'target', 'relation', 'predicate', 'edge']
    .some(key => object[key] !== undefined && object[key] !== null && object[key] !== '');
  const rawVector = Array.isArray(object.vector) ? object.vector : Array.isArray(object.embedding) ? object.embedding : null;
  const vector = rawVector
    ? rawVector.map(Number).filter(Number.isFinite).map(value => Math.max(-1, Math.min(1, value))).slice(0, 6)
    : null;
  return {title, body, subject, object: objectName, relation, explicitGraph, vector};
}

function formatVector(vector) {
  return '[' + vector.map(value => value.toFixed(2)).join(', ') + ']';
}

function graphMarkup(facts) {
  const list = facts.slice(0, 4);
  const names = [];
  const nameIndex = new Map();
  const addNode = label => {
    const key = normalize(label);
    if (!key || nameIndex.has(key)) return nameIndex.get(key);
    if (names.length >= MAX_GRAPH_NODES) return -1;
    nameIndex.set(key, names.length);
    names.push(label);
    return names.length - 1;
  };
  const edges = [];
  const hasExplicit = facts.some(fact => fact.explicitGraph);
  if (hasExplicit) {
    list.forEach(fact => {
      const from = addNode(fact.subject);
      const to = addNode(fact.object);
      if (from >= 0 && to >= 0 && from !== to) edges.push({from, to, label: fact.relation || ''});
    });
  } else {
    list.forEach(fact => addNode(fact.title));
    list.slice(0, -1).forEach((fact, index) => {
      edges.push({from: index, to: index + 1, label: fact.relation || ''});
    });
  }
  if (!names.length) return '<svg class="va-ext-mapping-graph" viewBox="0 0 600 64" role="img" aria-label="图表示"><text x="300" y="36" text-anchor="middle" fill="currentColor" font-size="11">未提供图表示事实</text></svg>';
  const count = names.length;
  const xs = count > 1 ? names.map((_, index) => 40 + index * (520 / (count - 1))) : [300];
  const y = 22;
  const edgeMarkup = edges.map(edge => {
    const x1 = xs[edge.from];
    const x2 = xs[edge.to];
    const direction = x2 >= x1 ? 1 : -1;
    const startX = x1 + direction * 8;
    const endX = x2 - direction * 11;
    const points = `${(x2 - direction * 4).toFixed(1)},${y} ${(x2 - direction * 11).toFixed(1)},${y - 3.2} ${(x2 - direction * 11).toFixed(1)},${y + 3.2}`;
    const midX = (x1 + x2) / 2;
    return `<g class="va-ext-mapping-gedge" data-ext-from="${edge.from}" data-ext-to="${edge.to}">` +
      `<line x1="${startX.toFixed(1)}" y1="${y}" x2="${endX.toFixed(1)}" y2="${y}"></line>` +
      `<polygon points="${points}"></polygon>` +
      (edge.label ? `<text x="${midX.toFixed(1)}" y="12">${esc(clip(edge.label, 12))}</text>` : '') +
      '</g>';
  }).join('');
  const nodeMarkup = names.map((name, index) =>
    `<g class="va-ext-mapping-gnode" data-ext-node-index="${index}"><title>${esc(name)}</title>` +
    `<circle cx="${xs[index].toFixed(1)}" cy="${y}" r="4.5"></circle>` +
    `<text x="${xs[index].toFixed(1)}" y="52">${esc(clip(name, 12))}</text></g>`
  ).join('');
  return `<svg class="va-ext-mapping-graph" viewBox="0 0 600 64" preserveAspectRatio="xMidYMid meet" role="img" aria-label="同一组事实的图表示">${edgeMarkup}${nodeMarkup}</svg>`;
}

function delegationOf(raw, index) {
  const object = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const title = text(object.title) || text(object.agent) || text(object.name) || text(object.owner)
    || (typeof raw === 'string' ? raw : '') || `委派 ${index + 1}`;
  let writesRaw = [];
  for (const key of ['writes', 'writeSet', 'targets', 'files', 'paths']) {
    if (Array.isArray(object[key])) { writesRaw = object[key]; break; }
    if (typeof object[key] === 'string' && object[key].trim()) { writesRaw = object[key].split(/[,，、\s]+/); break; }
  }
  const writes = [];
  writesRaw.forEach(entry => {
    const value = entry && typeof entry === 'object'
      ? text(entry.path) || text(entry.target) || text(entry.file) || text(entry.name)
      : text(entry);
    if (value && !writes.includes(value)) writes.push(value);
  });
  return {title, writes};
}

export function render(scene, context) {
  const sceneObject = scene && typeof scene === 'object' ? scene : {};
  const ext = sceneObject.extension;
  if (!ext || typeof ext !== 'object') return '';
  const type = text(ext.type).trim();
  let mode = '';
  if (type === 'mapping') mode = ext.mode === 'write-set' ? 'write-set' : 'representations';
  else if (type === 'mapping-write-set') mode = 'write-set';
  else if (type === 'mapping-representations') mode = 'representations';
  else return '';

  const time = Number(context && context.time);
  const p = clamp01((Number.isFinite(time) ? time : 0) / durationOf(sceneObject, context));

  if (mode === 'write-set') {
    const rawDelegations = Array.isArray(ext.delegations) ? ext.delegations : Array.isArray(ext.items) ? ext.items : Array.isArray(sceneObject.items) ? sceneObject.items : [];
    const delegations = rawDelegations.map(delegationOf);
    const label = text(ext.label) || '写集不重叠的委派契约';
    const contractLabel = text(ext.contractLabel) || '写集不重叠';
    const conflictLabel = text(ext.conflictLabel) || '写集重叠';

    const targetMap = new Map();
    delegations.forEach((delegation, delegationIndex) => {
      delegation.writes.forEach(write => {
        const key = normalize(write);
        if (!key) return;
        if (!targetMap.has(key)) targetMap.set(key, {label: write, count: 0, owners: []});
        const target = targetMap.get(key);
        target.count += 1;
        target.owners.push(delegationIndex);
      });
    });
    const overlaps = [...targetMap.values()].filter(target => target.count > 1);
    const totalTargets = targetMap.size;

    const revealProgress = clamp01((p - .04) / .38);
    const revealed = Math.min(delegations.length, Math.floor(revealProgress * delegations.length + 1e-9));
    const checking = p >= .42;
    const judged = p >= .65;
    const verdict = judged ? (overlaps.length > 0 ? 'conflict' : 'contract') : 'pending';
    const stage = p < .42 ? 'reveal' : p < .65 ? 'check' : 'verdict';
    const tone = verdict === 'conflict' ? 'accent' : verdict === 'contract' ? 'secondary' : 'plain';
    const badge = verdict === 'conflict' ? conflictLabel : verdict === 'contract' ? contractLabel : '判定中';

    const displayed = delegations.slice(0, MAX_DELEGATIONS);
    const setsMarkup = displayed.map((delegation, index) => {
      const shown = index < revealed;
      const writes = delegation.writes.slice(0, MAX_WRITES).map(write => {
        const target = targetMap.get(normalize(write));
        const shared = Boolean(target && target.count > 1);
        return `<span class="va-ext-mapping-write" data-ext-write="${esc(write)}" data-ext-shared="${shared}" data-ext-marked="${checking && shared}" title="${esc(write)}${shared ? ' · 共享写目标' : ''}">${esc(clip(write, 16))}</span>`;
      }).join('') +
        (delegation.writes.length > MAX_WRITES ? `<span class="va-ext-mapping-more">+${delegation.writes.length - MAX_WRITES}</span>` : '') +
        (delegation.writes.length ? '' : '<span class="va-ext-mapping-write va-ext-mapping-empty">∅ 写集</span>');
      return `<div class="va-ext-mapping-set" data-ext-delegation-index="${index}" data-ext-known="${shown}" data-ext-shared="${delegation.writes.some(write => (targetMap.get(normalize(write)) || {}).count > 1)}" style="opacity:${shown ? '1' : '.35'}">` +
        `<strong title="${esc(delegation.title)}">${esc(clip(delegation.title, 16))}</strong>` +
        `<div class="va-ext-mapping-writes">${writes}</div>` +
        '</div>';
    }).join('') +
      (delegations.length > MAX_DELEGATIONS ? `<span class="va-ext-mapping-more">+${delegations.length - MAX_DELEGATIONS}</span>` : '') +
      (delegations.length ? '' : '<div class="va-ext-mapping-set" data-ext-delegation-index="0" data-ext-known="true"><strong>未提供委派与写集</strong><div class="va-ext-mapping-writes"><span class="va-ext-mapping-write va-ext-mapping-empty">∅</span></div></div>');

    const foot = stage === 'reveal' ? '逐个展开每个委派的写集'
      : stage === 'check' ? '检查同一写目标是否被多个委派声明'
        : overlaps.length > 0
          ? `共享写目标 ${overlaps.length} 个：${clip(overlaps.slice(0, 3).map(target => target.label).join('、'), 60)}`
          : '每个写目标只属于一个写入方';

    return `<style>${CSS}</style><div class="va-ext-mapping" data-ext-type="mapping" data-ext-mode="write-set" data-ext-stage="${stage}" data-ext-verdict="${verdict}" data-ext-delegations="${delegations.length}" data-ext-targets="${totalTargets}" data-ext-overlaps="${overlaps.length}" data-ext-revealed="${revealed}" role="group" aria-label="${esc(label)}">` +
      '<div class="va-ext-mapping-head">' +
      `<strong class="va-ext-mapping-title" title="${esc(label)}">${esc(label)}</strong>` +
      `<span class="va-ext-mapping-count">委派 <b>${delegations.length}</b></span>` +
      `<span class="va-ext-mapping-count">写目标 <b>${totalTargets}</b></span>` +
      `<span class="va-ext-mapping-count">重叠 <b>${overlaps.length}</b></span>` +
      `<span class="va-ext-mapping-badge" data-ext-tone="${tone}" data-ext-verdict="${verdict}">${esc(badge)}</span>` +
      '</div>' +
      `<div class="va-ext-mapping-sets" aria-label="委派写集">${setsMarkup}</div>` +
      `<div class="va-ext-mapping-foot" data-ext-stage="${stage}">${stage === 'verdict' && overlaps.length > 0 ? '<b>' + esc('冲突') + '</b> ' : ''}${esc(foot)}</div>` +
      '</div>';
  }

  // representations mode
  const rawFacts = Array.isArray(ext.facts) ? ext.facts : Array.isArray(ext.items) ? ext.items : Array.isArray(sceneObject.items) ? sceneObject.items : [];
  let facts = rawFacts.map(factOf);
  const hadFacts = facts.length > 0;
  if (!facts.length) {
    facts = [{title: '未提供可映射事实', body: 'items / facts', subject: '事实', object: '表示', relation: '', explicitGraph: false, vector: null}];
  }
  const label = text(ext.label) || '同一组事实 · 三种表示';
  const rep = p < 1 / 3 ? 'markdown' : p < 2 / 3 ? 'vector' : 'graph';
  const shownFacts = facts.slice(0, MAX_FACTS);

  let content = '';
  let synthetic = false;
  let vectorSource = 'provided';
  if (rep === 'markdown') {
    const lines = shownFacts.map((fact, index) =>
      `<code class="va-ext-mapping-md-line" data-ext-fact-index="${index}">${esc('- **' + clip(fact.title, 22) + '**: ' + clip(fact.body || fact.relation || '…', 56))}</code>`
    ).join('');
    content = `<div class="va-ext-mapping-card" data-ext-rep="markdown">${lines}${facts.length > shownFacts.length ? `<span class="va-ext-mapping-md-more">+${facts.length - shownFacts.length} 条事实</span>` : ''}</div>`;
  } else if (rep === 'vector') {
    const rows = shownFacts.map((fact, index) => {
      const isSynthetic = !fact.vector;
      synthetic = synthetic || isSynthetic;
      const vector = fact.vector || syntheticVector(`${fact.title}|${fact.body}`);
      return `<div class="va-ext-mapping-vec" data-ext-fact-index="${index}" data-ext-synthetic="${isSynthetic}">` +
        `<strong title="${esc(fact.title)}">${esc(clip(fact.title, 16))}</strong>` +
        `<code>${esc(formatVector(vector))}</code>` +
        (isSynthetic ? '<small>示意</small>' : '') +
        '</div>';
    }).join('');
    if (shownFacts.every(fact => fact.vector)) vectorSource = 'provided';
    else if (shownFacts.some(fact => fact.vector)) vectorSource = 'mixed';
    else vectorSource = 'synthetic';
    content = `<div class="va-ext-mapping-card" data-ext-rep="vector">${rows}${facts.length > shownFacts.length ? `<span class="va-ext-mapping-more">+${facts.length - shownFacts.length} 条事实</span>` : ''}</div>`;
  } else {
    content = `<div class="va-ext-mapping-card" data-ext-rep="graph">${graphMarkup(facts)}</div>`;
  }

  const tabs = [['markdown', 'Markdown'], ['vector', '向量'], ['graph', '图']].map(([key, name]) =>
    `<span class="va-ext-mapping-tab" data-ext-tab="${key}" data-ext-active="${rep === key}">${name}</span>`
  ).join('');

  return `<style>${CSS}</style><div class="va-ext-mapping" data-ext-type="mapping" data-ext-mode="representations" data-ext-rep="${rep}" data-ext-stage="${rep}" data-ext-facts="${hadFacts ? facts.length : 0}" data-ext-displayed="${shownFacts.length}" data-ext-synthetic="${synthetic}" data-ext-vector-source="${rep === 'graph' || rep === 'markdown' ? 'n/a' : vectorSource}" role="group" aria-label="${esc(label)}">` +
    '<div class="va-ext-mapping-head">' +
    `<strong class="va-ext-mapping-title" title="${esc(label)}">${esc(label)}</strong>` +
    `<span class="va-ext-mapping-tabs" aria-label="表示切换">${tabs}</span>` +
    `<span class="va-ext-mapping-count">事实 <b>${hadFacts ? facts.length : 0}</b></span>` +
    '</div>' +
    content +
    '</div>';
}
