import {esc} from '../core/html.js';
import {clamp, round} from '../animations/presets.js';
import {itemIcon} from '../visuals/index.js';

// graph-explore: a scored search tree. Starting at the root, only the current
// node's children are expanded; the highest-scoring child (ties prefer the
// optional `chosen` flag, then item order) is selected and expanded next.
// Edges, nodes and the path panel are pure functions of scene time.
function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const formatScore = value => {
  const n = num(value, 0);
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
};

const css = `<style>
.va-graph-explore{--va-ge-sans:system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;--va-ge-mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;display:grid;grid-template-columns:minmax(0,1fr) 210px;gap:16px;flex:none;height:300px;max-height:100%;min-width:0;color:var(--va-ink);font-family:var(--va-ge-sans);text-align:left}
.va-graph-explore *{box-sizing:border-box}
.va-graph-explore .va-ge-canvas{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;padding:2px 10px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:6px;background:color-mix(in srgb,var(--va-soft) 22%,var(--va-paper));overflow:hidden}
.va-graph-explore .va-ge-svg{display:block;width:100%;height:100%;max-height:100%;overflow:visible}
.va-graph-explore .va-ge-edge{stroke:color-mix(in srgb,var(--va-rule) 34%,var(--va-paper));stroke-width:1.4;fill:none}
.va-graph-explore .va-ge-edge[data-edge-state="pending"]{opacity:0}
.va-graph-explore .va-ge-edge[data-edge-state="candidate"]{stroke:color-mix(in srgb,var(--va-accent) 55%,var(--va-paper));stroke-width:1.6;stroke-dasharray:4 4}
.va-graph-explore .va-ge-edge[data-edge-state="path"]{stroke:var(--va-accent);stroke-width:2.4}
.va-graph-explore .va-ge-node circle{fill:var(--va-paper);stroke:color-mix(in srgb,var(--va-rule) 48%,var(--va-paper));stroke-width:1.6}
.va-graph-explore .va-ge-node .va-ge-name{fill:var(--va-ink);font-family:var(--va-ge-sans);font-size:12px;font-weight:650}
.va-graph-explore .va-ge-node .va-ge-score{fill:var(--va-muted);font-family:var(--va-ge-mono);font-size:10px;font-weight:650}
.va-graph-explore .va-ge-node[data-node-state="frontier"] circle{fill:color-mix(in srgb,var(--va-highlight,var(--va-soft)) 46%,var(--va-paper));stroke:var(--va-accent);stroke-width:2}
.va-graph-explore .va-ge-node[data-node-state="frontier"] .va-ge-score{fill:var(--va-accent);font-weight:800}
.va-graph-explore .va-ge-node[data-node-state="current"] circle,.va-graph-explore .va-ge-node[data-node-state="chosen"] circle{fill:var(--va-accent);stroke:var(--va-accent);stroke-width:2.6}
.va-graph-explore .va-ge-node[data-node-state="current"] .va-ge-name,.va-graph-explore .va-ge-node[data-node-state="chosen"] .va-ge-name{fill:var(--va-accent);font-weight:800}
.va-graph-explore .va-ge-node[data-node-state="current"] .va-ge-score{fill:var(--va-accent);font-weight:800}
.va-graph-explore .va-ge-node[data-node-state="chosen"] .va-ge-score{fill:var(--va-ink);font-weight:800}
.va-graph-explore .va-ge-node[data-node-state="rejected"]{opacity:.55}
.va-graph-explore .va-ge-node[data-node-state="pending"]{opacity:0}
.va-graph-explore .va-ge-core{fill:var(--va-paper);stroke:none}
.va-graph-explore .va-ge-tick{fill:var(--va-paper);font-family:var(--va-ge-sans);font-size:11px;font-weight:800}
.va-graph-explore .va-ge-side{display:flex;flex-direction:column;min-width:0;min-height:0;padding:4px 0 1px}
.va-graph-explore .va-ge-eyebrow{flex:none;color:var(--va-accent);font-size:11px;font-weight:750;line-height:1.3;letter-spacing:.08em}
.va-graph-explore .va-ge-phase-title{flex:none;margin-top:5px;min-height:21px;color:var(--va-ink);font-size:17px;font-weight:750;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-graph-explore .va-ge-path{display:flex;flex-direction:column;gap:3px;flex:1 1 auto;min-height:0;margin-top:8px;overflow:hidden}
.va-graph-explore .va-ge-step{display:flex;align-items:center;gap:5px;flex:none;min-width:0;min-height:22px;padding:2px 6px;border-left:2px solid color-mix(in srgb,var(--va-rule) 38%,var(--va-paper));border-radius:0 3px 3px 0;background:color-mix(in srgb,var(--va-paper) 62%,var(--va-soft))}
.va-graph-explore .va-ge-step[data-step-state="done"]{border-left-color:var(--va-accent)}
.va-graph-explore .va-ge-step-no{flex:none;color:var(--va-muted);font:650 9.5px/1.2 var(--va-ge-mono)}
.va-graph-explore .va-ge-step-title{display:flex;align-items:center;gap:3px;flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;color:var(--va-ink);font-size:11px;font-weight:650;line-height:1.3}
.va-graph-explore .va-ge-step-title .va-icon{flex:none;display:block}
.va-graph-explore .va-ge-step-title span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.va-graph-explore .va-ge-step[data-step-state="pending"] .va-ge-step-title{color:var(--va-muted);font-weight:500}
.va-graph-explore .va-ge-step-score{flex:none;color:var(--va-muted);font:650 10px/1.2 var(--va-ge-mono);font-variant-numeric:tabular-nums}
.va-graph-explore .va-ge-step[data-step-state="done"] .va-ge-step-score{color:var(--va-ink)}
.va-graph-explore .va-ge-final{flex:none;margin-top:8px;padding:6px 9px 7px;border:1px solid color-mix(in srgb,var(--va-rule) 42%,var(--va-paper));border-radius:4px;background:var(--va-paper)}
.va-graph-explore .va-ge-final[data-complete="true"]{border-color:var(--va-accent);background:color-mix(in srgb,var(--va-accent) 8%,var(--va-paper))}
.va-graph-explore .va-ge-final-label{display:block;color:var(--va-muted);font-size:9.5px;font-weight:750;line-height:1.2;letter-spacing:.06em}
.va-graph-explore .va-ge-final-value{display:flex;align-items:baseline;gap:6px;min-width:0;margin-top:3px;color:var(--va-ink);font-size:13px;font-weight:750;line-height:1.3}
.va-graph-explore .va-ge-final-value b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.va-graph-explore .va-ge-final-value span{flex:none;color:var(--va-accent);font:750 13px/1.2 var(--va-ge-mono);font-variant-numeric:tabular-nums}
.va-graph-explore .va-ge-final-empty{min-height:17px;margin-top:3px;color:var(--va-muted);font-size:11px;font-weight:600;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.va-graph-explore .va-ge-rule{flex:none;margin-top:7px;color:var(--va-muted);font-size:10.5px;line-height:1.38}
</style>`;

export function render(scene, context) {
  const duration = num(scene.duration, 0);
  if (!(duration > 0)) return '';
  const source = (Array.isArray(scene.items) && scene.items.length ? scene.items
    : Array.isArray(scene.nodes) ? scene.nodes : []);
  const nodes = source.slice(0, 6).filter(item => item && typeof item === 'object').map((item, index) => ({
    title: String(item.title ?? ('节点 ' + (index + 1))),
    value: clamp(num(item.value, 0), -1e6, 1e6),
    rawParent: item.parent,
    chosen: Boolean(item.chosen),
    icon: item.icon,
    id: item.id
  }));
  const count = nodes.length;
  if (count < 2) return '';

  nodes.forEach((node, index) => {
    let parent = -1;
    const raw = node.rawParent;
    if (typeof raw === 'number' && Number.isInteger(raw)) {
      if (raw >= 0 && raw < count && raw !== index) parent = raw;
    } else if (typeof raw === 'string' && raw.trim()) {
      const numeric = Number(raw);
      if (Number.isInteger(numeric) && numeric >= 0 && numeric < count && numeric !== index) parent = numeric;
      else {
        const found = nodes.findIndex(other => other.id !== undefined && String(other.id) === raw);
        const byTitle = found >= 0 ? found : nodes.findIndex(other => other.title === raw);
        if (byTitle >= 0 && byTitle !== index) parent = byTitle;
      }
    }
    node.parent = parent;
  });
  // Break cycles by detaching any node whose ancestor chain never terminates.
  nodes.forEach((node, index) => {
    let cursor = node.parent;
    let steps = 0;
    while (cursor >= 0 && steps <= count) { cursor = nodes[cursor].parent; steps++; }
    if (steps > count) nodes[index].parent = -1;
  });
  const children = nodes.map(() => []);
  nodes.forEach((node, index) => { if (node.parent >= 0) children[node.parent].push(index); });
  const roots = nodes.map((node, index) => node.parent < 0 ? index : -1).filter(index => index >= 0);
  let root = roots[0] ?? 0;
  if (scene.root !== undefined) {
    const wanted = typeof scene.root === 'number' ? scene.root : nodes.findIndex(node => node.id !== undefined && String(node.id) === String(scene.root) || node.title === String(scene.root));
    if (Number.isInteger(wanted) && wanted >= 0 && wanted < count && nodes[wanted].parent < 0) root = wanted;
  }
  if (nodes[root].parent >= 0) { nodes[root].parent = -1; roots.push(root); }

  const depth = new Array(count).fill(-1);
  depth[root] = 0;
  const queue = [root];
  const reachable = [];
  while (queue.length) {
    const current = queue.shift();
    reachable.push(current);
    for (const child of children[current]) {
      if (depth[child] < 0) { depth[child] = depth[current] + 1; queue.push(child); }
    }
  }
  const kidsOf = index => children[index].filter(child => depth[child] >= 0);
  const leaves = reachable.filter(index => kidsOf(index).length === 0);
  const width = 580;
  const height = 226;
  const padX = 46;
  const xPos = new Array(count).fill(width / 2);
  let leafCursor = 0;
  const place = index => {
    const kids = kidsOf(index);
    if (!kids.length) {
      xPos[index] = leaves.length <= 1 ? width / 2 : padX + leafCursor * (width - padX * 2) / (leaves.length - 1);
      leafCursor++;
      return xPos[index];
    }
    const values = kids.map(place);
    xPos[index] = values.reduce((sum, value) => sum + value, 0) / values.length;
    return xPos[index];
  };
  place(root);
  const maxDepth = reachable.reduce((maximum, index) => Math.max(maximum, depth[index]), 0);
  const top = 38;
  const spanY = 148;
  const yPos = index => maxDepth === 0 ? 112 : top + depth[index] * spanY / maxDepth;

  // Greedy best-child descent; ties prefer the optional chosen flag.
  const moves = [];
  const path = [root];
  let cursor = root;
  for (let guard = 0; guard < count; guard++) {
    const kids = kidsOf(cursor);
    if (!kids.length) break;
    let best = kids[0];
    for (const kid of kids.slice(1)) {
      const diff = nodes[kid].value - nodes[best].value;
      if (diff > 1e-9 || (Math.abs(diff) <= 1e-9 && nodes[kid].chosen && !nodes[best].chosen)) best = kid;
    }
    moves.push({from: cursor, to: best, kids});
    path.push(best);
    cursor = best;
  }
  const moveCount = moves.length;
  const available = duration * 0.86;
  const segment = available / Math.max(1, moveCount);
  moves.forEach((move, index) => {
    move.start = round(index * segment);
    move.selectAt = round(index * segment + segment * 0.48);
    move.advanceAt = round(index * segment + segment * 0.82);
  });
  const time = clamp(num(context && context.time, 0), 0, duration);
  const cue = at => {
    const start = round(clamp(at, 0, Math.max(0, duration - 0.001)));
    context.cue({at: start, duration: Math.min(0.25, Math.max(1e-6, duration - start)), preset: 'none'});
  };
  if (!moveCount) cue(0);
  moves.forEach((move, index) => {
    cue(move.start);
    cue(move.selectAt);
    if (index === moveCount - 1) cue(move.advanceAt);
  });

  let completed = 0;
  moves.forEach((move, index) => { if (time >= move.advanceAt) completed = index + 1; });
  let selected = 0;
  moves.forEach((move, index) => { if (time >= move.selectAt) selected = index + 1; });
  let phase = 'complete';
  if (moveCount && completed < moveCount) {
    const move = moves[completed];
    phase = time < move.start ? 'descending' : time < move.selectAt ? 'expanding' : time < move.advanceAt ? 'selecting' : 'descending';
  }
  const phaseTitle = phase === 'expanding' ? '扩展子节点，列出候选'
    : phase === 'selecting' ? '比较分数，选中最高分'
    : phase === 'descending' ? '沿选中节点继续下钻' : '搜索完成，输出最终选中';
  const pathIndex = new Map(path.map((index, step) => [index, step]));
  // For a non-path node, remember the move in which it was revealed as a candidate.
  const candidateMove = new Map();
  moves.forEach((move, index) => { move.kids.forEach(kid => { if (!pathIndex.has(kid)) candidateMove.set(kid, index); }); });
  const stateOf = index => {
    if (depth[index] < 0) return 'pending';
    const step = pathIndex.get(index);
    if (step !== undefined) {
      if (step === 0) return moveCount === 0 || time >= moves[0].advanceAt ? 'chosen' : 'current';
      const incoming = moves[step - 1];
      if (time < incoming.start) return 'pending';
      if (time < incoming.selectAt) return 'frontier';
      if (time < incoming.advanceAt) return 'current';
      if (step < moveCount && time < moves[step].advanceAt) return 'current';
      return 'chosen';
    }
    const reveal = candidateMove.get(index);
    if (reveal === undefined) return 'pending';
    const move = moves[reveal];
    if (time < move.start) return 'pending';
    return time < move.selectAt ? 'frontier' : 'rejected';
  };

  const edgeHtml = [];
  const nodeHtml = [];
  for (const index of reachable) {
    const node = nodes[index];
    const x = xPos[index];
    const y = yPos(index);
    if (index !== root) {
      const parent = node.parent;
      const state = stateOf(index);
      const edgeState = state === 'pending' ? 'pending' : pathIndex.has(index) && state !== 'frontier' ? 'path' : state === 'pending' ? 'pending' : 'candidate';
      const py = yPos(parent);
      edgeHtml.push('<line class="va-ge-edge" data-edge-state="' + edgeState + '" data-edge-from="' + parent + '" data-edge-to="' + index +
        '" x1="' + round(xPos[parent]) + '" y1="' + round(py + 10) + '" x2="' + round(x) + '" y2="' + round(y - 10) + '"></line>');
    }
  }
  for (const index of reachable) {
    const node = nodes[index];
    const x = xPos[index];
    const y = yPos(index);
    const state = stateOf(index);
    const shortTitle = node.title.length > 9 ? node.title.slice(0, 8) + '…' : node.title;
    const labelRight = x < width - 110;
    const labelX = round(x + (labelRight ? 14 : -14));
    const anchor = labelRight ? 'start' : 'end';
    nodeHtml.push('<g class="va-ge-node" data-node-index="' + index + '" data-node-state="' + state + '" data-node-depth="' + depth[index] +
      '" data-score="' + round(node.value) + '" data-parent="' + node.parent + '" data-chosen-path="' + pathIndex.has(index) + '">' +
      '<title>' + esc(node.title + ' · 分数 ' + formatScore(node.value)) + '</title>' +
      '<circle cx="' + round(x) + '" cy="' + round(y) + '" r="9"></circle>' +
      (state === 'chosen' ? '<text class="va-ge-tick" x="' + round(x) + '" y="' + round(y + 3.5) + '" text-anchor="middle">✓</text>' : '') +
      (state === 'current' ? '<circle class="va-ge-core" cx="' + round(x) + '" cy="' + round(y) + '" r="3.2"></circle>' : '') +
      '<text class="va-ge-name" x="' + labelX + '" y="' + round(y + 3) + '" text-anchor="' + anchor + '">' + esc(shortTitle) + '</text>' +
      '<text class="va-ge-score" x="' + labelX + '" y="' + round(y + 16) + '" text-anchor="' + anchor + '">' + formatScore(node.value) + '</text></g>');
  }

  const steps = path.map((index, step) => {
    const done = step === 0 || (step <= selected && (step < moveCount ? time >= moves[step - 1].selectAt : true));
    const node = nodes[index];
    return '<div class="va-ge-step" data-step-index="' + step + '" data-step-state="' + (done ? 'done' : 'pending') + '">' +
      '<span class="va-ge-step-no">' + String(step + 1).padStart(2, '0') + '</span>' +
      '<span class="va-ge-step-title">' + (done ? itemIcon(node, {size: 12}) + '<span>' + esc(node.title) + '</span>' : '<span>待比较</span>') + '</span>' +
      '<span class="va-ge-step-score">' + (done ? formatScore(node.value) : '—') + '</span></div>';
  }).join('');
  const complete = !moveCount || completed >= moveCount;
  const finalNode = nodes[path[path.length - 1]];
  const finalHtml = complete
    ? '<div class="va-ge-final" data-complete="true"><span class="va-ge-final-label">最终选中 · 得分</span>' +
      '<div class="va-ge-final-value"><b>' + esc(finalNode.title) + '</b><span>' + formatScore(finalNode.value) + '</span></div></div>'
    : '<div class="va-ge-final" data-complete="false"><span class="va-ge-final-label">最终选中</span>' +
      '<div class="va-ge-final-empty">继续比较，尚未到达叶子节点…</div></div>';

  return css + '<div class="va-graph-explore" data-graph-explore-phase="' + phase + '" data-path-length="' + path.length +
    '" data-node-count="' + reachable.length + '" data-final-node="' + esc(finalNode.title) + '" data-final-score="' + round(finalNode.value) +
    '" role="group" aria-label="带分数的搜索树：逐层扩枝并选择最高分节点">' +
    '<div class="va-ge-canvas"><svg class="va-ge-svg" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="搜索树节点与分数">' +
    '<g class="va-ge-edges">' + edgeHtml.join('') + '</g><g class="va-ge-nodes">' + nodeHtml.join('') + '</g></svg></div>' +
    '<aside class="va-ge-side"><div class="va-ge-eyebrow">TREE SEARCH</div>' +
    '<div class="va-ge-phase-title">' + phaseTitle + '</div>' +
    '<div class="va-ge-path">' + steps + '</div>' + finalHtml +
    '<div class="va-ge-rule">每步只扩展当前节点：选分数最高的子节点继续，同分时优先 chosen 标记，直到叶子。</div></aside></div>';
}
