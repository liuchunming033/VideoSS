import {visualCatalog,visualGroups} from './catalog.js';
import {coverTones,editorialInk,iconMidtone} from '../themes/editorial.js';
const byId=new Map(visualCatalog.map(x=>[x.id,x]));
export {visualGroups};
export const visualAssets=Object.freeze(visualCatalog.map(({draw,...meta})=>Object.freeze(meta)));
export function hasIcon(id){return typeof id==='string'&&byId.has(id)}
// Search is deterministic lexical retrieval, not an external embedding service.
export function searchIcons(query='',{group='',limit=72}={}){
 const q=String(query).trim().toLowerCase();const terms=q.split(/\s+/).filter(Boolean);
 const items=visualAssets.filter(x=>!group||group===x.group);
 if(!terms.length)return items.slice(0,limit);
 return items.map(x=>{
  const fields=[x.id,x.name,x.groupName,...x.tags].map(v=>v.toLowerCase());
  let score=0;for(const term of terms){const best=Math.max(0,...fields.map(v=>v===term?10:v.includes(term)?5:term.includes(v)&&v.length>=2?2:0));if(!best)return {x,score:0};score+=best;}
  return {x,score};
 }).filter(e=>e.score>0).sort((a,b)=>b.score-a.score||a.x.id.localeCompare(b.x.id)).slice(0,limit).map(e=>e.x);
}
export function renderIcon(id,{tone='research',size=64,mode='fixed'}={}){
 const asset=byId.get(id);if(!asset)throw Error('Unknown icon: '+id);
 if(!Number.isFinite(size)||size<8||size>1024)throw Error('Invalid icon size');
 if(!Object.hasOwn(coverTones,tone))throw Error('Unknown icon tone');
 if(!['fixed','theme'].includes(mode))throw Error('Unknown icon color mode');
 const [accent,,gold]=coverTones[tone];const soft=iconMidtone(accent);
 const palette=mode==='theme'?['var(--va-ink, '+editorialInk+')','var(--va-icon-soft, '+soft+')','var(--va-icon-highlight, '+gold+')']:[editorialInk,soft,gold];
 return '<svg xmlns="http://www.w3.org/2000/svg" class="va-icon" data-icon="'+asset.id+'" width="'+size+'" height="'+size+'" viewBox="0 0 64 64" aria-hidden="true">'+asset.draw(...palette)+'</svg>';
}
export function itemIcon(item,{size=36}={}){return item.icon?renderIcon(item.icon,{size,mode:'theme'}):''}
