import {round} from '../animations/presets.js';
import {esc} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';

const width = 528, height = 280, nodeWidth = 138, nodeHeight = 66;
// Coordinates are shared by the overview, every focus frame, and the return.
const layouts = {
 2:[[86,140],[442,140]],
 3:[[86,78],[442,78],[264,205]],
 4:[[86,70],[442,70],[442,210],[86,210]],
 5:[[86,70],[264,70],[442,70],[442,210],[86,210]],
 6:[[86,70],[264,70],[442,70],[442,210],[264,210],[86,210]]
};

const css = `
.va-architecture-focus{display:grid;grid-template-columns:minmax(0,1.64fr) minmax(0,1fr);gap:16px;height:280px;max-height:100%;font:15px/1.4 system-ui,sans-serif;color:var(--va-ink)}
.va-architecture-focus .va-architecture-map{position:relative;min-height:0;isolation:isolate;border-radius:6px;background:radial-gradient(circle,color-mix(in srgb,var(--va-muted) 32%,transparent) .75px,transparent 1px) 0 0/16px 16px,linear-gradient(165deg,var(--va-paper),var(--va-soft));box-shadow:inset 0 0 0 1px var(--va-rule)}
.va-architecture-focus .va-architecture-wires{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.va-architecture-focus .va-architecture-edge{color:var(--va-secondary)}
.va-architecture-focus .va-architecture-edge[data-state=incident]{color:var(--va-accent)}
.va-architecture-focus .va-architecture-edge line{stroke:currentColor;stroke-width:1.5;vector-effect:non-scaling-stroke}
.va-architecture-focus .va-architecture-edge polygon{fill:currentColor}
.va-architecture-focus .va-architecture-edge-label{font-size:12px;font-weight:650;text-anchor:middle;dominant-baseline:central;fill:var(--va-ink);stroke:var(--va-paper);stroke-width:4;stroke-linejoin:round;paint-order:stroke}
.va-architecture-focus .va-architecture-node{position:absolute;transform:translate(-50%,-50%);display:flex;gap:6px;align-items:center;justify-content:center;padding:5px 7px;text-align:center;--va-node-line:color-mix(in srgb,var(--va-rule) var(--va-node-strength),var(--va-paper));border:1px solid var(--va-node-line);border-radius:4px;background:linear-gradient(var(--va-paper),color-mix(in srgb,var(--va-paper) 74%,var(--va-soft)));box-shadow:0 3px 0 var(--va-node-line);font:750 15px/1.2 system-ui,sans-serif;overflow-wrap:anywhere}
.va-architecture-focus .va-architecture-node[data-state=active]{border-color:var(--va-accent);box-shadow:0 3px 0 var(--va-accent);background:linear-gradient(var(--va-paper),var(--va-highlight,var(--va-soft)))}
.va-architecture-focus .va-architecture-node>*{opacity:var(--va-node-strength)}
.va-architecture-focus .va-architecture-node>.va-icon,.va-architecture-focus .va-architecture-detail .va-icon{display:block;flex:none}
.va-architecture-focus .va-architecture-node span{min-width:0}
.va-architecture-focus .va-architecture-reader{position:relative;min-width:0;min-height:0;border-block:1px solid var(--va-rule);background:linear-gradient(155deg,var(--va-paper),var(--va-soft));overflow:hidden}
.va-architecture-focus .va-architecture-summary,.va-architecture-focus .va-architecture-detail{position:absolute;inset:0;display:grid;align-content:center;gap:10px;padding:12px 20px}
.va-architecture-focus .va-architecture-summary{inset-inline:20px;padding-inline:0}
.va-architecture-focus .va-architecture-key{display:flex;gap:7px;align-items:center;color:var(--va-muted);font-weight:650;font-size:12px}
.va-architecture-focus .va-architecture-key::before{content:'';display:inline-block;width:18px;height:2px;background:var(--va-secondary)}
.va-architecture-focus .va-architecture-detail .va-architecture-key::before{background:var(--va-accent)}
.va-architecture-focus .va-architecture-summary strong,.va-architecture-focus .va-architecture-detail h5{font:750 26px/1.2 "Noto Serif CJK SC","Songti SC",Georgia,serif;color:var(--va-ink);overflow-wrap:anywhere}
.va-architecture-focus .va-architecture-detail h5{margin:0}
.va-architecture-focus .va-architecture-summary p,.va-architecture-focus .va-architecture-detail p{font:400 17px/1.43 system-ui,sans-serif;overflow-wrap:anywhere;margin:0}
.va-architecture-focus .va-architecture-summary p{color:var(--va-muted)}
.va-architecture-focus .va-architecture-identity{display:flex;gap:8px;align-items:center;min-width:0}
`;

function port([x,y], ux, uy, dx, dy) {
 const tx = ux ? (Math.sign(ux) * (nodeWidth / 2 + 3) - dx) / ux : Infinity;
 const ty = uy ? (Math.sign(uy) * (nodeHeight / 2 + 3) - dy) / uy : Infinity;
 const t = Math.min(tx,ty);
 return [x + dx + ux*t,y + dy + uy*t];
}

function makeWire(a,b,parallel) {
 const size = Math.hypot(b[0]-a[0],b[1]-a[1]);
 const ux = (b[0]-a[0])/size, uy = (b[1]-a[1])/size;
 const nx = -uy, ny = ux, offset = parallel ? 7 : 0;
 const [x1,y1] = port(a,ux,uy,nx*offset,ny*offset);
 const [x2,y2] = port(b,-ux,-uy,nx*offset,ny*offset);
 const points = [[x2,y2],[x2-ux*8+nx*4,y2-uy*8+ny*4],[x2-ux*8-nx*4,y2-uy*8-ny*4]];
 return {x1,y1,x2,y2,nx,ny,points:points.map(point=>point.map(round).join(',')).join(' ')};
}

function placeLabel(label,wire,occupied) {
 if (!label) return null;
 const half = Math.max(13,Array.from(label).length*6.2+4);
 // Prefer near the wire; omit colliding labels (the full relation stays in its SVG title).
 for (const along of [.5,.36,.64]) {
  for (const offset of [12,-12,25,-25]) {
   const x = wire.x1 + (wire.x2-wire.x1)*along + wire.nx*offset;
   const y = wire.y1 + (wire.y2-wire.y1)*along + wire.ny*offset;
   const box = {left:x-half,right:x+half,top:y-8,bottom:y+8};
   if (box.left<5 || box.right>width-5 || box.top<5 || box.bottom>height-5 || occupied.some(other=>box.left<other.right && box.right>other.left && box.top<other.bottom && box.bottom>other.top)) continue;
   occupied.push(box);
   return [round(x),round(y)];
  }
 }
 return null;
}

export function render(scene,c) {
 const {items,duration} = scene;
 const nodes = layouts[items.length];
 const slot = duration*.72/items.length;
 const cues = items.map((_,index)=>({...c.cue({at:duration*.14+slot*index,duration:slot*.32,preset:'fade-in'}),node:index}));
 cues.push({...c.cue({at:duration*.86,duration:duration*.07,preset:'fade-in'}),node:-1});
 const reached = cues.filter(cue=>cue.progress>0).sort((a,b)=>a.at-b.at || a.index-b.index);
 const current = reached.at(-1), previous = reached.at(-2)?.node ?? -1;
 const active = current?.node ?? -1;
 const phase = active>=0 ? 'focus' : current ? 'return' : 'overview';
 const progress = current?.progress ?? 1;
 const focus = nodes.map((_,index)=>(active===index ? progress : 0)+(previous===index ? 1-progress : 0));
 const dim = focus.reduce((sum,value)=>sum+value,0);
 const links = scene.links ?? [];
 const keys = new Set(links.map(({from,to})=>`${from}:${to}`));
 const occupied = nodes.map(([x,y])=>({left:x-nodeWidth/2-3,right:x+nodeWidth/2+3,top:y-nodeHeight/2-3,bottom:y+nodeHeight/2+3}));
 const wires = links.map(({from,to,label})=>{
  const wire = makeWire(nodes[from],nodes[to],keys.has(`${to}:${from}`));
  const position = placeLabel(label,wire,occupied);
  const strength = Math.min(1,focus[from]+focus[to]);
  const alpha = round(.80-.60*dim+.78*strength);
  const state = from===active || to===active ? 'incident' : phase==='focus' ? 'muted' : 'overview';
  const title = `${items[from].title} → ${items[to].title}${label ? `：${label}` : ''}`;
  return `<g class="va-architecture-edge" data-architecture-from="${from}" data-architecture-to="${to}" data-state="${state}" opacity="${Math.min(1,alpha)}"><title>${esc(title)}</title><line x1="${round(wire.x1)}" y1="${round(wire.y1)}" x2="${round(wire.x2)}" y2="${round(wire.y2)}"/><polygon points="${wire.points}"/>${position ? `<text class="va-architecture-edge-label" x="${position[0]}" y="${position[1]}">${esc(label)}</text>` : ''}</g>`;
 }).join('');
 const cards = nodes.map(([x,y],index)=>{
  const item = items[index];
  const state = index===active ? 'active' : phase==='focus' ? 'muted' : 'overview';
  const strength = round(100*(1-.69*(dim-focus[index])));
  return `<div class="va-architecture-node" data-architecture-node="${index}" data-state="${state}" style="left:${round(x/width*100)}%;top:${round(y/height*100)}%;width:${round(nodeWidth/width*100)}%;height:${round(nodeHeight/height*100)}%;--va-node-strength:${strength}%">${itemIcon(item,{size:20})}<span>${esc(item.title)}</span></div>`;
 }).join('');
 // Fade through the paper between paragraphs: two blocks of text never overlap.
 const shown = progress<.5 ? previous : active;
 const opacity = round(Math.abs(2*progress-1));
 const item = items[shown];
 const readerStyle = `opacity:${opacity}`;
 const reader = item ? `<div class="va-architecture-detail" data-architecture-detail="${shown}" style="${readerStyle}"><span class="va-architecture-key">节点详解</span><div class="va-architecture-identity">${itemIcon(item,{size:32})}<h5>${esc(item.title)}</h5></div><p>${esc(item.text)}</p></div>` : `<div class="va-architecture-summary" style="${readerStyle}"><span class="va-architecture-key">架构图</span><strong>系统全景</strong><p>${items.length} 个节点${links.length ? ` · ${links.length} 条有向连接` : ''}</p></div>`;
 return `<style>${css}</style><div class="va-architecture-focus" data-architecture-phase="${phase}" data-architecture-active="${active}"><div class="va-architecture-map"><svg class="va-architecture-wires" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">${wires}</svg>${cards}</div><div class="va-architecture-reader">${reader}</div></div>`;
}
