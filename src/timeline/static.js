import {components} from '../components/registry.js';
// Static-motion review: time where narration plays but no new visual event starts for longer than `limit` seconds.
// Events are the engine timeline (enterAt / cue / animation starts) of each scene; components registered with
// continuous:true keep moving between events and are not counted. This is a pacing heuristic, not visual acceptance.
export function staticMotion(movie,{limit=4,scenes=[]}={}){
 const r=x=>Math.round(x*100)/100;let total=0;const rows=[];
 for(const seg of movie.segments){
  const d=seg.end-seg.start;
  if(components[seg.component]?.continuous){rows.push({sceneId:seg.sceneId,component:seg.component,staticSeconds:0,continuous:true});continue}
  if(seg.component==='cover'&&scenes[seg.index]?.template){rows.push({sceneId:seg.sceneId,component:seg.component,staticSeconds:r(Math.max(0,d-limit)),cover:true});total+=Math.max(0,d-limit);continue}
  const points=[0,...seg.timeline.map(e=>e.at).filter(t=>t>0&&t<d),d].sort((a,b)=>a-b);
  let s=0;for(let i=1;i<points.length;i++)s+=Math.max(0,points[i]-points[i-1]-limit);
  total+=s;rows.push({sceneId:seg.sceneId,component:seg.component,staticSeconds:r(s)});
 }
 const worst=rows.filter(x=>x.staticSeconds>0).sort((a,b)=>b.staticSeconds-a.staticSeconds).slice(0,5);
 return {limitSeconds:limit,staticSeconds:r(total),staticPercent:movie.duration?r(100*total/movie.duration):0,worst,method:'gaps between scene timeline events beyond the limit; continuous components excluded'};
}
