import {components} from '../components/registry.js';
import {createContext} from './context.js';
import {assertScene,assertComposition} from './validate.js';
import {stage} from '../layouts/stage.js';
import {clamp} from '../animations/presets.js';
import {renderCoverSvg,coverTemplates} from '../components/covers/index.js';
export function renderScene(spec,time=0,options={}){
 assertScene(spec);if(!Number.isFinite(time))throw Error('time must be finite');
 const t=clamp(time,0,spec.duration);
 if(spec.component==='cover'&&spec.template){
  const poster=renderCoverSvg(spec,{ratio:'16:9'});
  // Static cover hold: the exported 16:9 SVG equals frame 0 at full resolution.
  return {html:'<section class="va-stage" data-component="cover" style="overflow:hidden"><div style="width:960px;height:540px;overflow:hidden"><div style="width:1920px;height:1080px;transform:scale(.5);transform-origin:top left">'+poster.svg+'</div></div></section>',timeline:[],time:t,duration:spec.duration};
 }
 const ctx=createContext(spec,t);
 const body=components[spec.component].render(spec,ctx);
 if(spec.animations?.length>ctx.events.length)throw Error('Too many animation overrides for component '+spec.component);
 return {html:stage(spec,body,{...options,time:t}),timeline:ctx.events,time:t,duration:spec.duration};
}
export function compositionDuration(c){return c.scenes.reduce((sum,s)=>sum+s.duration,0)}
export function compileComposition(c){
 assertComposition(c);
 // Isolate caller mutations and validate every scene before rendering any frame.
 const spec=structuredClone(c);const opening=spec.scenes[0];
 const cover=opening.component==='cover'&&opening.template?opening:null;
 const identity=spec.theme==='editorial'&&cover?{
  tone:cover.poster?.tone||coverTemplates[cover.template].tone,
  series:cover.poster?.series||coverTemplates[cover.template].name,
  brand:cover.poster?.brand||'AI 工程笔记',
  footer:cover.poster?.footer||''
 }:{};
 let end=0;const segments=spec.scenes.map((s,index)=>{
  const start=end;end+=s.duration;
  const timeline=renderScene(s,s.duration,{theme:spec.theme,...identity}).timeline;
  return {index,start,end,sceneId:s.id??'scene-'+(index+1),component:s.component,timeline};
 });
 const duration=end;
 function renderAt(seconds){
   if(!Number.isFinite(seconds))throw Error('time must be finite');
   const t=clamp(seconds,0,duration);
   const seg=segments.find(s=>t<s.end)||segments[segments.length-1];
   const result=renderScene(spec.scenes[seg.index],t-seg.start,{theme:spec.theme,brand:spec.brand,...identity,chapter:String(seg.index+1).padStart(2,'0')+' / '+spec.scenes[seg.index].title,totalTime:t,totalDuration:duration});
   return {...result,time:t,sceneTime:result.time,duration,sceneIndex:seg.index,sceneId:seg.sceneId};
 }
 return {duration,fps:spec.fps,segments:structuredClone(segments),renderAt,renderFrame(frame){if(!Number.isInteger(frame)||frame<0)throw Error('frame must be a nonnegative integer');return renderAt(frame/spec.fps)}};
}
