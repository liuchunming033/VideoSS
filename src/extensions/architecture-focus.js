import {esc} from '../core/html.js';

/*
 * Optional enhancement layer for the existing `architecture-focus` component.
 *
 * scene.extension.type:
 *   'architecture-focus' (canonical) — mode 'leak'
 *   'architecture-leak'  (alias)
 *
 * Mode 'leak': one boundary is removed and the same diagram lights its leak
 * path segment by segment. All drawn nodes/edges stay on screen (same graph).
 *
 * Supported fields (all optional):
 *   mode: 'leak'
 *   nodes: array<string | { id, title|label|name, zone, boundary|gate|removed }>
 *          fallback: scene.items, then a small generic request→boundary→service→data chain
 *   edges: array<{ from, to, label? }> (from/to are node ids or indices)
 *          fallback: scene.links, then a chain in node order
 *   path: array<node id|index> that forms the leak path
 *          fallback: first source-to-sink walk over the edges, else all nodes in order
 *   breach: node id|index of the boundary that gets removed
 *          fallback: node flagged boundary/gate/removed, else the middle of the path
 *   label: strip headline
 *   boundaryLabel / leakLabel: words used in the stage badge
 *
 * Data hooks on the root: data-ext-type="architecture-focus", data-ext-mode,
 * data-ext-stage ("sealed"|"removed"|"leaking"|"leaked"), data-ext-revealed
 * (fully lit path segments), data-ext-path-length, data-ext-breach (node id),
 * data-ext-breach-index, data-ext-leaked. Per node: data-ext-node-index,
 * data-ext-node-state; per edge: data-ext-edge-state, data-ext-lit.
 * Returns '' when the type does not match.
 */

const VIEW_W = 600;
const VIEW_H = 90;
const NODE_H = 25;
const SEALED_END = .36;
const REMOVED_END = .52;
const DEFAULT_NODES = [
  {label: '请求方', zone: 'outside'},
  {label: '隔离边界', zone: 'boundary', boundary: true},
  {label: '内部服务', zone: 'inside'},
  {label: '数据', zone: 'inside'}
];

const CSS = `
.va-ext-architecture-focus{display:grid;grid-template-rows:auto minmax(0,1fr);gap:3px;box-sizing:border-box;width:100%;flex:0 1 auto;min-height:0;height:120px;max-height:100%;min-width:0;padding:6px 12px;overflow:hidden;border:1px solid var(--va-rule);border-radius:4px;background:var(--va-paper);color:var(--va-ink);font:11px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif}
.va-ext-architecture-focus *{box-sizing:border-box}
.va-ext-architecture-focus .va-ext-architecture-head{display:flex;align-items:center;gap:7px;min-width:0}
.va-ext-architecture-focus .va-ext-architecture-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:750}
.va-ext-architecture-focus .va-ext-architecture-legend{flex:none;display:inline-flex;align-items:center;gap:4px;color:var(--va-muted);font-size:10px;white-space:nowrap}
.va-ext-architecture-focus .va-ext-architecture-legend::before{content:"";width:14px;height:0;border-top:2px dashed var(--va-accent);opacity:.7}
.va-ext-architecture-focus .va-ext-architecture-badge{flex:none;margin-left:auto;padding:1px 7px;border:1px solid var(--va-rule);border-radius:99px;color:var(--va-muted);background:var(--va-paper);font-size:10px;font-weight:650;white-space:nowrap}
.va-ext-architecture-focus .va-ext-architecture-badge[data-ext-stage=removed],.va-ext-architecture-focus .va-ext-architecture-badge[data-ext-stage=leaking],.va-ext-architecture-focus .va-ext-architecture-badge[data-ext-stage=leaked]{border-color:var(--va-accent);color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-ext-architecture-focus .va-ext-architecture-map{display:block;width:100%;height:100%;min-height:0;overflow:visible}
.va-ext-architecture-focus .va-ext-architecture-node-rect{fill:var(--va-paper);stroke:var(--va-rule);stroke-width:1}
.va-ext-architecture-focus .va-ext-architecture-node-text{fill:var(--va-ink);font-size:10.5px;font-weight:600;text-anchor:middle;dominant-baseline:central}
.va-ext-architecture-focus .va-ext-architecture-node[data-ext-node-state=sealed] .va-ext-architecture-node-rect{fill:var(--va-soft);stroke:var(--va-accent);stroke-width:1.4;stroke-dasharray:3 2}
.va-ext-architecture-focus .va-ext-architecture-node[data-ext-node-state=sealed] .va-ext-architecture-node-text{fill:var(--va-accent);font-weight:750}
.va-ext-architecture-focus .va-ext-architecture-node[data-ext-node-state=removed] .va-ext-architecture-node-rect{fill:var(--va-paper);stroke:var(--va-accent);stroke-width:1.4;stroke-dasharray:4 3}
.va-ext-architecture-focus .va-ext-architecture-node[data-ext-node-state=removed] .va-ext-architecture-node-text{fill:var(--va-accent);text-decoration:line-through}
.va-ext-architecture-focus .va-ext-architecture-node[data-ext-node-state=lit] .va-ext-architecture-node-rect{fill:color-mix(in srgb,var(--va-accent) 15%,var(--va-paper));stroke:var(--va-accent);stroke-width:1.5}
.va-ext-architecture-focus .va-ext-architecture-node[data-ext-node-state=lit] .va-ext-architecture-node-text{fill:var(--va-accent);font-weight:750}
.va-ext-architecture-focus .va-ext-architecture-edge-line{fill:none;stroke:var(--va-rule);stroke-width:1.3}
.va-ext-architecture-focus .va-ext-architecture-edge-head{fill:var(--va-rule)}
.va-ext-architecture-focus .va-ext-architecture-edge[data-ext-edge-state=idle] .va-ext-architecture-edge-line{stroke:color-mix(in srgb,var(--va-accent) 55%,var(--va-rule));stroke-dasharray:3 3}
.va-ext-architecture-focus .va-ext-architecture-edge[data-ext-edge-state=idle] .va-ext-architecture-edge-head{fill:color-mix(in srgb,var(--va-accent) 55%,var(--va-rule))}
.va-ext-architecture-focus .va-ext-architecture-edge[data-ext-edge-state=lit] .va-ext-architecture-edge-line{stroke:var(--va-accent);stroke-width:2.2}
.va-ext-architecture-focus .va-ext-architecture-edge[data-ext-edge-state=lit] .va-ext-architecture-edge-head{fill:var(--va-accent)}
.va-ext-architecture-focus .va-ext-architecture-edge[data-ext-edge-state=context] .va-ext-architecture-edge-line{stroke:var(--va-rule);opacity:.7}
.va-ext-architecture-focus .va-ext-architecture-edge[data-ext-edge-state=context] .va-ext-architecture-edge-head{fill:var(--va-muted);opacity:.6}
.va-ext-architecture-focus .va-ext-architecture-edge-label{fill:var(--va-muted);font-size:9px;text-anchor:middle;paint-order:stroke;stroke:var(--va-paper);stroke-width:3;stroke-linejoin:round}
.va-ext-architecture-focus .va-ext-architecture-boundary{stroke:var(--va-accent);stroke-width:1.1;stroke-dasharray:4 3;opacity:.65}
.va-ext-architecture-focus .va-ext-architecture-boundary[data-ext-state=removed]{opacity:.12;stroke:var(--va-rule)}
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
  const label = text(object.title) || text(object.label) || text(object.name) || (typeof raw === 'string' ? raw : '') || `节点 ${index + 1}`;
  const zone = text(object.zone) || text(object.layer) || text(object.kind) || '';
  const flagText = zone.toLowerCase();
  const boundary = object.boundary === true || object.gate === true || object.firewall === true
    || flagText === 'boundary' || flagText === '边界';
  return {
    id: text(object.id) || String(index),
    label,
    zone,
    boundary,
    removed: object.removed === true || object.breached === true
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

function defaultPath(nodes, edges) {
  if (!nodes.length) return [];
  const out = new Map();
  const indegree = new Array(nodes.length).fill(0);
  edges.forEach(edge => {
    if (!out.has(edge.from)) out.set(edge.from, []);
    out.get(edge.from).push(edge.to);
    indegree[edge.to] += 1;
  });
  let start = indegree.findIndex(value => value === 0);
  if (start < 0) start = 0;
  const path = [start];
  const seen = new Set([start]);
  let cursor = start;
  for (let guard = 0; guard <= nodes.length; guard += 1) {
    const next = (out.get(cursor) || []).find(candidate => !seen.has(candidate));
    if (next === undefined) break;
    path.push(next);
    seen.add(next);
    cursor = next;
  }
  return path.length >= 2 ? path : nodes.map((_, index) => index);
}

function layout(nodes, path) {
  const inPath = new Set(path);
  const others = nodes.map((_, index) => index).filter(index => !inPath.has(index));
  const positions = new Array(nodes.length);
  const place = (list, y) => {
    const count = list.length;
    if (!count) return;
    const slot = count > 1 ? (VIEW_W - 48) / (count - 1) : 0;
    list.forEach((nodeIndex, order) => {
      positions[nodeIndex] = {
        x: count > 1 ? 24 + order * slot : VIEW_W / 2,
        y,
        width: count > 1 ? Math.max(44, Math.min(124, slot - 14)) : 150
      };
    });
  };
  place(others, 20);
  place(path, others.length ? 64 : VIEW_H / 2);
  return positions;
}

function edgeMarkup(from, to, label, state, opacity) {
  const a = from;
  const b = to;
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const startInset = Math.min(a.width / 2, Math.max(0, length / 2 - 4));
  const endInset = Math.min(b.width / 2, Math.max(0, length / 2 - 4));
  const x1 = a.x + ux * startInset;
  const y1 = a.y + uy * startInset;
  const x2 = b.x - ux * endInset;
  const y2 = b.y - uy * endInset;
  const baseX = x2 - ux * 7;
  const baseY = y2 - uy * 7;
  const px = -uy;
  const py = ux;
  const points = [[x2, y2], [baseX + px * 3.4, baseY + py * 3.4], [baseX - px * 3.4, baseY - py * 3.4]]
    .map(point => `${round(point[0])},${round(point[1])}`).join(' ');
  const isLit = state === 'lit';
  return `<g class="va-ext-architecture-edge" data-ext-edge-state="${state}" data-ext-lit="${isLit}"${opacity !== undefined && opacity < 1 ? ` style="opacity:${round(opacity).toFixed(2)}"` : ''}>` +
    `<line class="va-ext-architecture-edge-line" x1="${round(x1)}" y1="${round(y1)}" x2="${round(baseX)}" y2="${round(baseY)}"></line>` +
    `<polygon class="va-ext-architecture-edge-head" points="${points}"></polygon>` +
    (label ? `<text class="va-ext-architecture-edge-label" x="${round((x1 + x2) / 2)}" y="${round((y1 + y2) / 2 - 5)}">${esc(clip(label, 14))}</text>` : '') +
    '</g>';
}

export function render(scene, context) {
  const sceneObject = scene && typeof scene === 'object' ? scene : {};
  const ext = sceneObject.extension;
  if (!ext || typeof ext !== 'object') return '';
  const type = text(ext.type).trim();
  if (type !== 'architecture-focus' && type !== 'architecture-leak') return '';
  const mode = 'leak';

  const time = Number(context && context.time);
  const p = clamp01((Number.isFinite(time) ? time : 0) / durationOf(sceneObject, context));

  const rawNodes = Array.isArray(ext.nodes) ? ext.nodes : Array.isArray(sceneObject.items) ? sceneObject.items : DEFAULT_NODES;
  const nodes = rawNodes.slice(0, 8).map(nodeOf);
  if (!nodes.length) return '';

  let rawEdges = Array.isArray(ext.edges) ? ext.edges : Array.isArray(sceneObject.links) ? sceneObject.links : [];
  let edges = [];
  rawEdges.forEach(raw => {
    if (!raw || typeof raw !== 'object') return;
    const from = resolveRef(raw.from ?? raw.source ?? raw.a, nodes);
    const to = resolveRef(raw.to ?? raw.target ?? raw.b, nodes);
    if (from < 0 || to < 0 || from === to) return;
    if (edges.some(edge => edge.from === from && edge.to === to)) return;
    edges.push({from, to, label: text(raw.label) || text(raw.relation) || ''});
  });
  if (!edges.length) {
    for (let index = 0; index < nodes.length - 1; index += 1) {
      edges.push({from: index, to: index + 1, label: ''});
    }
  }
  if (!edges.length) return '';

  let path = [];
  if (Array.isArray(ext.path)) {
    const seen = new Set();
    ext.path.forEach(ref => {
      const index = resolveRef(ref, nodes);
      if (index >= 0 && !seen.has(index)) {
        seen.add(index);
        path.push(index);
      }
    });
  }
  if (path.length < 2) path = defaultPath(nodes, edges);

  const pathSet = new Set(path);
  let breach = resolveRef(ext.breach ?? ext.boundary ?? ext.removed, nodes);
  if (breach < 0 || !pathSet.has(breach)) {
    breach = path.find(index => nodes[index].boundary || nodes[index].removed);
    if (breach === undefined) breach = path.length >= 3 ? path[Math.floor((path.length - 1) / 2)] : path[0];
  }

  // Path edges are the directed pairs along `path`; unmatched context edges stay visible.
  const pairs = [];
  for (let index = 0; index < path.length - 1; index += 1) {
    const from = path[index];
    const to = path[index + 1];
    const found = edges.find(edge => edge.from === from && edge.to === to);
    pairs.push({from, to, label: found ? found.label : '', found});
  }
  const used = new Set(pairs.map(pair => pair.found).filter(Boolean));
  const contextEdges = edges.filter(edge => !used.has(edge));
  const positions = layout(nodes, path);

  const removedAt = p >= SEALED_END;
  const leaking = p >= REMOVED_END;
  const leakProgress = leaking ? clamp01((p - REMOVED_END) / (1 - REMOVED_END)) : 0;
  const litCount = leaking ? Math.min(pairs.length, Math.floor(leakProgress * pairs.length + 1e-9)) : 0;
  const stage = leaking ? (litCount >= pairs.length ? 'leaked' : 'leaking') : removedAt ? 'removed' : 'sealed';
  const boundaryLabel = text(ext.boundaryLabel) || '边界';
  const leakLabel = text(ext.leakLabel) || '外泄路径';
  const label = text(ext.label) || '撤除一条边界 · 同图点亮外泄路径';

  const reached = new Set();
  if (leaking && litCount > 0) {
    for (let index = 0; index <= Math.min(litCount, path.length - 1); index += 1) reached.add(path[index]);
  }

  const contextMarkup = contextEdges.map(edge =>
    edgeMarkup(positions[edge.from], positions[edge.to], edge.label, 'context')
  ).join('');

  const pathMarkup = pairs.map((pair, index) => {
    const segment = leaking ? clamp01(leakProgress * pairs.length - index) : 0;
    const lit = segment > 0;
    const state = lit ? 'lit' : 'idle';
    return edgeMarkup(positions[pair.from], positions[pair.to], pair.label, state, lit && segment < 1 ? .25 + .75 * segment : 1);
  }).join('');

  const boundaryX = positions[breach].x;
  const boundaryLine = `<line class="va-ext-architecture-boundary" data-ext-state="${removedAt ? 'removed' : 'sealed'}" x1="${round(boundaryX)}" y1="2" x2="${round(boundaryX)}" y2="${VIEW_H - 2}"></line>`;

  const nodeMarkup = nodes.map((node, index) => {
    const position = positions[index];
    let state = 'idle';
    if (index === breach) state = removedAt ? 'removed' : 'sealed';
    else if (reached.has(index)) state = 'lit';
    const maxChars = Math.max(4, Math.floor((position.width - 12) / 10.5));
    return `<g class="va-ext-architecture-node" data-ext-node-index="${index}" data-ext-node-state="${state}" data-ext-boundary="${index === breach}"${index === breach ? ` data-ext-breach="${esc(node.id)}"` : ''}>` +
      `<title>${esc(node.label)}${node.zone ? ` · ${esc(node.zone)}` : ''}</title>` +
      `<rect class="va-ext-architecture-node-rect" x="${round(position.x - position.width / 2)}" y="${round(position.y - NODE_H / 2)}" width="${round(position.width)}" height="${NODE_H}" rx="4"></rect>` +
      `<text class="va-ext-architecture-node-text" x="${round(position.x)}" y="${round(position.y + 0.5)}">${esc(clip(node.label, maxChars))}</text>` +
      '</g>';
  }).join('');

  const badge = stage === 'sealed' ? `${boundaryLabel}完好`
    : stage === 'removed' ? `${boundaryLabel}撤除`
      : stage === 'leaking' ? `${leakLabel} ${litCount}/${pairs.length}`
        : `${leakLabel}全通 ${litCount}/${pairs.length}`;
  const aria = `${label}：${nodes.filter((_, index) => index === breach).map(node => node.label).join('')}${removedAt ? '已撤除' : '完好'}，${leakLabel}点亮 ${litCount}/${pairs.length} 段`;

  return `<style>${CSS}</style><div class="va-ext-architecture-focus" data-ext-type="architecture-focus" data-ext-mode="${mode}" data-ext-stage="${stage}" data-ext-revealed="${litCount}" data-ext-path-length="${pairs.length}" data-ext-nodes="${nodes.length}" data-ext-breach="${esc(nodes[breach].id)}" data-ext-breach-index="${breach}" data-ext-leaked="${stage === 'leaked'}" role="group" aria-label="${esc(aria)}">` +
    '<div class="va-ext-architecture-head">' +
    `<strong class="va-ext-architecture-title" title="${esc(label)}">${esc(label)}</strong>` +
    `<span class="va-ext-architecture-legend">虚线 = ${esc(boundaryLabel)}</span>` +
    `<span class="va-ext-architecture-badge" data-ext-stage="${stage}">${esc(badge)}</span>` +
    '</div>' +
    `<svg class="va-ext-architecture-map" viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(aria)}">` +
    `<title>${esc(aria)}</title>` +
    boundaryLine + contextMarkup + pathMarkup + nodeMarkup +
    '</svg>' +
    '</div>';
}
