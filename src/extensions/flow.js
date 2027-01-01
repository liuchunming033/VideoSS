import {esc} from '../core/html.js';

/*
 * Optional enhancement layer for the existing `flow` component.
 *
 * scene.extension.type:
 *   'flow'               canonical; pick a capability with `mode`
 *   'flow-ownership'     alias for mode 'ownership'
 *   'flow-propagation'   alias for mode 'propagation'
 *
 * Mode 'ownership' (default) — each column gets a binary tag: Agent or human.
 *   fields: items: array<string | { title, label, name, text, detail, owner|ownership|
 *           assignee|assign, human?, agent? }>
 *           owners | ownership | assignments: optional per-index owner list ('agent'|'human')
 *           fallback: scene.items, then one placeholder column
 *           agentLabel ('归 Agent'), humanLabel ('留给人'), label
 *   root data: data-ext-type="flow", data-ext-mode="ownership", data-ext-stage
 *              ("labeling"|"labeled"), data-ext-revealed, data-ext-total,
 *              data-ext-agent, data-ext-human; per column data-ext-owner,
 *              data-ext-assigned, data-ext-inferred.
 *
 * Mode 'propagation' — a failed dependency spreads along directed edges.
 *   fields: items: array<string | { id, title, label, text, failed?, broken? }>
 *           edges: array<{ from, to, label? }> (node ids or indices)
 *           fallback edges: scene.links, then a chain in node order
 *           failed | broken | roots: node id/index or array of them
 *           fallback roots: nodes flagged failed/broken, else node 0
 *           label
 *   root data: data-ext-mode="propagation", data-ext-stage
 *              ("propagating"|"propagated"), data-ext-roots, data-ext-failed,
 *              data-ext-revealed, data-ext-max-depth, data-ext-depth;
 *              per node data-ext-failed, data-ext-root, data-ext-distance.
 *
 * Returns '' when the type does not match.
 */

const MAX_OWNERSHIP = 6;
const MAX_PROPAGATION = 8;
const VIEW_W = 600;
const VIEW_H = 90;
const NODE_H = 25;
const PROP_START = .12;
const PROP_END = .85;

const CSS = `
.va-ext-flow{display:grid;grid-template-rows:auto minmax(0,1fr);gap:4px;box-sizing:border-box;width:100%;flex:0 1 auto;min-height:0;height:120px;max-height:100%;min-width:0;padding:8px 14px;overflow:hidden;border:1px solid var(--va-rule);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:12px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif}
.va-ext-flow *{box-sizing:border-box}
.va-ext-flow .va-ext-flow-head{display:flex;align-items:center;gap:7px;min-width:0}
.va-ext-flow .va-ext-flow-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:750}
.va-ext-flow .va-ext-flow-legend{flex:0 0 auto;margin-left:auto;display:inline-flex;align-items:center;gap:8px;color:var(--va-muted);font-size:10px;white-space:nowrap}
.va-ext-flow .va-ext-flow-key{display:inline-flex;align-items:center;gap:4px}
.va-ext-flow .va-ext-flow-key::before{content:"";width:8px;height:8px;border-radius:2px;background:var(--va-muted)}
.va-ext-flow .va-ext-flow-key[data-ext-owner=agent]::before{background:var(--va-accent)}
.va-ext-flow .va-ext-flow-key[data-ext-owner=human]::before{background:var(--va-secondary)}
.va-ext-flow .va-ext-flow-key[data-ext-kind=failed]::before{background:var(--va-accent)}
.va-ext-flow .va-ext-flow-key[data-ext-kind=healthy]::before{background:var(--va-rule)}
.va-ext-flow .va-ext-flow-badge{flex:none;padding:1px 8px;border:1px solid var(--va-rule);border-radius:99px;color:var(--va-muted);background:var(--va-paper);font-size:10px;font-weight:650;white-space:nowrap}
.va-ext-flow .va-ext-flow-badge[data-ext-tone=accent]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-ext-flow .va-ext-flow-rail{display:flex;align-items:stretch;gap:5px;min-width:0;min-height:0;overflow:hidden}
.va-ext-flow .va-ext-flow-arrow{flex:none;align-self:center;color:var(--va-rule);font:700 11px/1 system-ui,sans-serif;font-style:normal}
.va-ext-flow .va-ext-flow-node{position:relative;flex:1 1 0;display:flex;flex-direction:column;justify-content:center;gap:2px;min-width:0;padding:5px 8px;overflow:hidden;border:1px solid var(--va-rule);border-top:3px solid var(--va-rule);border-radius:3px;background:var(--va-paper);opacity:.62}
.va-ext-flow .va-ext-flow-node[data-ext-assigned=true]{opacity:1}
.va-ext-flow .va-ext-flow-node[data-ext-assigned=true][data-ext-owner=agent]{border-top-color:var(--va-accent)}
.va-ext-flow .va-ext-flow-node[data-ext-assigned=true][data-ext-owner=human]{border-top-color:var(--va-secondary)}
.va-ext-flow .va-ext-flow-node strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;font-weight:700}
.va-ext-flow .va-ext-flow-node small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--va-muted);font-size:10px}
.va-ext-flow .va-ext-flow-tag{align-self:flex-start;padding:0 6px;border:1px dashed var(--va-rule);border-radius:99px;background:var(--va-paper);color:var(--va-muted);font-size:9.5px;font-weight:700;white-space:nowrap}
.va-ext-flow .va-ext-flow-node[data-ext-tag=agent] .va-ext-flow-tag{border:1px solid var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 10%,var(--va-paper))}
.va-ext-flow .va-ext-flow-node[data-ext-tag=human] .va-ext-flow-tag{border:1px solid var(--va-secondary);color:var(--va-secondary);background:color-mix(in srgb,var(--va-secondary) 10%,var(--va-paper))}
.va-ext-flow .va-ext-flow-more{flex:none;align-self:center;color:var(--va-muted);font-size:10px}
.va-ext-flow .va-ext-flow-graph{display:block;width:100%;height:100%;min-height:0}
.va-ext-flow .va-ext-flow-edge-line{fill:none;stroke:var(--va-rule);stroke-width:1.3}
.va-ext-flow .va-ext-flow-edge-head{fill:var(--va-rule)}
.va-ext-flow .va-ext-flow-edge[data-ext-edge-state=failed] .va-ext-flow-edge-line{stroke:var(--va-accent);stroke-width:2.2}
.va-ext-flow .va-ext-flow-edge[data-ext-edge-state=failed] .va-ext-flow-edge-head{fill:var(--va-accent)}
.va-ext-flow .va-ext-flow-edge-label{fill:var(--va-muted);font-size:9px;text-anchor:middle;paint-order:stroke;stroke:var(--va-paper);stroke-width:3;stroke-linejoin:round}
.va-ext-flow .va-ext-flow-gnode-rect{fill:var(--va-paper);stroke:var(--va-rule);stroke-width:1}
.va-ext-flow .va-ext-flow-gnode-text{fill:var(--va-ink);font-size:10.5px;font-weight:600;text-anchor:middle;dominant-baseline:central}
.va-ext-flow .va-ext-flow-gnode[data-ext-failed=true] .va-ext-flow-gnode-rect{fill:color-mix(in srgb,var(--va-accent) 15%,var(--va-paper));stroke:var(--va-accent);stroke-width:1.5}
.va-ext-flow .va-ext-flow-gnode[data-ext-failed=true] .va-ext-flow-gnode-text{fill:var(--va-accent);font-weight:750}
.va-ext-flow .va-ext-flow-gnode[data-ext-root=true] .va-ext-flow-gnode-rect{stroke-dasharray:3 2}
`;

const text = value => typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
const clamp01 = value => Math.max(0, Math.min(1, value));
const round = value => Math.round(Number(value) * 10) / 10;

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

function nodeOf(raw, index) {
  const object = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    id: text(object.id) || String(index),
    title: text(object.title) || text(object.label) || text(object.name) || (typeof raw === 'string' ? raw : '') || `步骤 ${index + 1}`,
    text: text(object.text) || text(object.detail) || text(object.note) || '',
    raw: object,
    flagged: object.failed === true || object.broken === true || object.fail === true
  };
}

function resolveRef(ref, nodes) {
  const value = ref && typeof ref === 'object' ? (ref.id ?? ref.node ?? ref.index) : ref;
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < nodes.length) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const trimmed = value.trim();
    const byId = nodes.findIndex(node => node.id === trimmed);
    if (byId >= 0) return byId;
    if (/^\d+$/.test(trimmed)) {
      const numeric = Number(trimmed);
      if (numeric >= 0 && numeric < nodes.length) return numeric;
    }
  }
  return -1;
}

function edgeListOf(rawList, nodes) {
  const edges = [];
  rawList.forEach(raw => {
    if (!raw || typeof raw !== 'object') return;
    const from = resolveRef(raw.from ?? raw.source ?? raw.a, nodes);
    const to = resolveRef(raw.to ?? raw.target ?? raw.b, nodes);
    if (from < 0 || to < 0 || from === to) return;
    if (edges.some(edge => edge.from === from && edge.to === to)) return;
    edges.push({from, to, label: text(raw.label) || text(raw.relation) || ''});
  });
  return edges;
}

function ownerOf(node, index, ext) {
  const list = [ext.owners, ext.ownership, ext.assignments].find(Array.isArray);
  let value;
  let explicit = false;
  if (list && list[index] !== undefined && list[index] !== null) {
    const entry = list[index];
    value = entry && typeof entry === 'object' ? (entry.owner ?? entry.assignee ?? entry.agent) : entry;
    explicit = value !== undefined && value !== null && value !== '';
  }
  if (!explicit) {
    const raw = node.raw || {};
    for (const key of ['owner', 'ownership', 'assignee', 'assign', 'assignedTo']) {
      if (raw[key] !== undefined && raw[key] !== null && raw[key] !== '') {
        value = raw[key];
        explicit = true;
        break;
      }
    }
    if (!explicit) {
      if (raw.human === true) { value = 'human'; explicit = true; }
      else if (raw.agent === true) { value = 'agent'; explicit = true; }
    }
  }
  const kind = text(value).trim().toLowerCase();
  const human = kind === 'human' || kind === 'user' || kind === 'person' || kind === '人' || kind === '人工' || kind === '留给人';
  return {owner: human ? 'human' : 'agent', explicit};
}

export function render(scene, context) {
  const sceneObject = scene && typeof scene === 'object' ? scene : {};
  const ext = sceneObject.extension;
  if (!ext || typeof ext !== 'object') return '';
  const type = text(ext.type).trim();
  let mode = '';
  if (type === 'flow') mode = ext.mode === 'propagation' ? 'propagation' : 'ownership';
  else if (type === 'flow-propagation') mode = 'propagation';
  else if (type === 'flow-ownership') mode = 'ownership';
  else return '';

  const time = Number(context && context.time);
  const p = clamp01((Number.isFinite(time) ? time : 0) / durationOf(sceneObject, context));

  if (mode === 'ownership') {
    const rawNodes = Array.isArray(ext.items) ? ext.items : Array.isArray(sceneObject.items) ? sceneObject.items : [];
    const allNodes = rawNodes.length ? rawNodes.slice(0, 12).map(nodeOf) : [nodeOf('未提供流程节点', 0)];
    const displayed = allNodes.slice(0, MAX_OWNERSHIP);
    const total = allNodes.length;
    const agentLabel = text(ext.agentLabel) || '归 Agent';
    const humanLabel = text(ext.humanLabel) || '留给人';
    const label = text(ext.label) || '逐列二元色标 · 归 Agent / 留给人';
    const assignAt = index => .08 + (displayed.length > 1 ? index / (displayed.length - 1) : 0) * .74;

    const owners = allNodes.map((node, index) => ownerOf(node, index, ext));
    const agentCount = owners.filter(entry => entry.owner === 'agent').length;
    const humanCount = owners.length - agentCount;
    let revealed = 0;
    const nodesMarkup = displayed.map((node, index) => {
      const owner = owners[index];
      const shown = p >= assignAt(index);
      if (shown) revealed += 1;
      const tagProgress = clamp01((p - assignAt(index)) / .1);
      const arrow = index < displayed.length - 1 ? '<i class="va-ext-flow-arrow" aria-hidden="true">→</i>' : '';
      const tagText = shown ? (owner.owner === 'agent' ? agentLabel : humanLabel) : '待标注';
      return `<div class="va-ext-flow-node" data-ext-node-index="${index}" data-ext-owner="${owner.owner}" data-ext-assigned="${shown}" data-ext-inferred="${!owner.explicit}" data-ext-tag="${shown ? owner.owner : 'pending'}">` +
        `<strong title="${esc(node.title)}">${esc(clip(node.title, 14))}</strong>` +
        (node.text ? `<small title="${esc(node.text)}">${esc(clip(node.text, 20))}</small>` : '') +
        `<span class="va-ext-flow-tag" style="opacity:${(.45 + .55 * tagProgress).toFixed(2)}">${esc(tagText)}</span>` +
        '</div>' + arrow;
    }).join('') + (total > displayed.length ? `<span class="va-ext-flow-more">+${total - displayed.length}</span>` : '');

    const stage = p >= .9 ? 'labeled' : 'labeling';
    const badge = stage === 'labeled' ? '逐列标注完成' : `已标注 ${revealed}/${displayed.length}`;

    return `<style>${CSS}</style><div class="va-ext-flow" data-ext-type="flow" data-ext-mode="ownership" data-ext-stage="${stage}" data-ext-revealed="${revealed}" data-ext-total="${total}" data-ext-displayed="${displayed.length}" data-ext-agent="${agentCount}" data-ext-human="${humanCount}" role="group" aria-label="${esc(label)}">` +
      '<div class="va-ext-flow-head">' +
      `<strong class="va-ext-flow-title" title="${esc(label)}">${esc(label)}</strong>` +
      `<span class="va-ext-flow-legend"><span class="va-ext-flow-key" data-ext-owner="agent">${esc(agentLabel)}</span><span class="va-ext-flow-key" data-ext-owner="human">${esc(humanLabel)}</span></span>` +
      `<span class="va-ext-flow-badge" data-ext-tone="${stage === 'labeled' ? 'accent' : 'plain'}" data-ext-stage="${stage}">${esc(badge)}</span>` +
      '</div>' +
      `<div class="va-ext-flow-rail" aria-label="逐列归属标注">${nodesMarkup}</div>` +
      '</div>';
  }

  // propagation mode
  const rawNodes = Array.isArray(ext.items) ? ext.items : Array.isArray(sceneObject.items) ? sceneObject.items : [];
  const nodes = rawNodes.length ? rawNodes.slice(0, MAX_PROPAGATION).map(nodeOf) : [nodeOf('未提供流程节点', 0)];
  const count = nodes.length;
  let edges = edgeListOf(Array.isArray(ext.edges) ? ext.edges : Array.isArray(sceneObject.links) ? sceneObject.links : [], nodes);
  if (!edges.length) {
    for (let index = 0; index < count - 1; index += 1) edges.push({from: index, to: index + 1, label: ''});
  }

  let rootRefs;
  const rawRoots = Array.isArray(ext.failed) ? ext.failed : Array.isArray(ext.broken) ? ext.broken : Array.isArray(ext.roots) ? ext.roots : null;
  if (rawRoots) rootRefs = rawRoots;
  else {
    const single = ext.failed ?? ext.broken ?? ext.roots;
    if (single !== undefined && single !== null && typeof single !== 'boolean') rootRefs = [single];
    else rootRefs = nodes.map((node, index) => node.flagged ? index : -1).filter(index => index >= 0);
  }
  const roots = [];
  (rootRefs || []).forEach(ref => {
    const index = resolveRef(ref, nodes);
    if (index >= 0 && !roots.includes(index)) roots.push(index);
  });
  if (!roots.length) roots.push(0);
  const rootSet = new Set(roots);

  const distance = new Array(count).fill(-1);
  const queue = [];
  roots.forEach(index => { distance[index] = 0; queue.push(index); });
  while (queue.length) {
    const current = queue.shift();
    edges.forEach(edge => {
      if (edge.from === current && distance[edge.to] < 0) {
        distance[edge.to] = distance[current] + 1;
        queue.push(edge.to);
      }
    });
  }
  const maxDepth = distance.reduce((max, value) => value > max ? value : max, 0);

  const spread = clamp01((p - PROP_START) / (PROP_END - PROP_START));
  const threshold = spread * maxDepth;
  const isFailed = index => distance[index] >= 0 && distance[index] <= threshold + 1e-9;
  const failedCount = nodes.reduce((sum, _, index) => sum + (isFailed(index) ? 1 : 0), 0);
  const litEdges = edges.filter(edge => distance[edge.from] >= 0 && distance[edge.to] === distance[edge.from] + 1 && distance[edge.to] <= threshold + 1e-9);
  const litCount = litEdges.length;
  const stage = p >= PROP_END ? 'propagated' : 'propagating';
  const depthShown = Math.floor(threshold + 1e-9);
  const label = text(ext.label) || '依赖失效沿边传播';

  const xs = count > 1 ? nodes.map((_, index) => 24 + index * ((VIEW_W - 48) / (count - 1))) : [VIEW_W / 2];
  const widths = count > 1 ? nodes.map(() => Math.max(44, Math.min(118, (VIEW_W - 48) / (count - 1) - 14))) : [150];
  const y = VIEW_H / 2;

  const edgesMarkup = edges.map(edge => {
    const fromX = xs[edge.from];
    const toX = xs[edge.to];
    const widthFrom = widths[edge.from];
    const widthTo = widths[edge.to];
    const direction = toX >= fromX ? 1 : -1;
    const x1 = fromX + direction * (widthFrom / 2);
    const x2 = toX - direction * (widthTo / 2);
    const arrowX = x2 - direction * 7;
    const points = `${round(x2)},${round(y)} ${round(arrowX)},${round(y - 3.2)} ${round(arrowX)},${round(y + 3.2)}`;
    const lit = litEdges.includes(edge);
    return `<g class="va-ext-flow-edge" data-ext-from="${edge.from}" data-ext-to="${edge.to}" data-ext-edge-state="${lit ? 'failed' : 'idle'}" data-ext-lit="${lit}">` +
      `<line class="va-ext-flow-edge-line" x1="${round(x1)}" y1="${round(y)}" x2="${round(arrowX)}" y2="${round(y)}"></line>` +
      `<polygon class="va-ext-flow-edge-head" points="${points}"></polygon>` +
      (edge.label ? `<text class="va-ext-flow-edge-label" x="${round((fromX + toX) / 2)}" y="${round(y - 8)}">${esc(clip(edge.label, 12))}</text>` : '') +
      '</g>';
  }).join('');

  const nodesMarkup = nodes.map((node, index) => {
    const failed = isFailed(index);
    const width = widths[index];
    const maxChars = Math.max(4, Math.floor((width - 12) / 10.5));
    return `<g class="va-ext-flow-gnode" data-ext-node-index="${index}" data-ext-failed="${failed}" data-ext-root="${rootSet.has(index)}" data-ext-distance="${distance[index]}">` +
      `<title>${esc(node.title)}${distance[index] >= 0 ? ` · 传播距离 ${distance[index]}` : ''}</title>` +
      `<rect class="va-ext-flow-gnode-rect" x="${round(xs[index] - width / 2)}" y="${round(y - NODE_H / 2)}" width="${round(width)}" height="${NODE_H}" rx="4"></rect>` +
      `<text class="va-ext-flow-gnode-text" x="${round(xs[index])}" y="${round(y + 0.5)}">${esc(clip(node.title, maxChars))}</text>` +
      '</g>';
  }).join('');

  const badge = stage === 'propagated' ? `失效节点 ${failedCount} / ${count}` : `沿边传播 ${depthShown}/${maxDepth} 层`;
  const aria = `${label}：${roots.length} 个故障源，已失效 ${failedCount} 个节点，点亮 ${litCount} 条依赖边`;

  return `<style>${CSS}</style><div class="va-ext-flow" data-ext-type="flow" data-ext-mode="propagation" data-ext-stage="${stage}" data-ext-roots="${roots.length}" data-ext-failed="${failedCount}" data-ext-revealed="${litCount}" data-ext-max-depth="${maxDepth}" data-ext-depth="${round(threshold * 100) / 100}" data-ext-nodes="${count}" role="group" aria-label="${esc(aria)}">` +
    '<div class="va-ext-flow-head">' +
    `<strong class="va-ext-flow-title" title="${esc(label)}">${esc(label)}</strong>` +
    '<span class="va-ext-flow-legend"><span class="va-ext-flow-key" data-ext-kind="failed">失效</span><span class="va-ext-flow-key" data-ext-kind="healthy">正常</span></span>' +
    `<span class="va-ext-flow-badge" data-ext-tone="${stage === 'propagated' ? 'accent' : 'plain'}" data-ext-stage="${stage}">${esc(badge)}</span>` +
    '</div>' +
    `<svg class="va-ext-flow-graph" viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(aria)}">` +
    `<title>${esc(aria)}</title>${edgesMarkup}${nodesMarkup}</svg>` +
    '</div>';
}
