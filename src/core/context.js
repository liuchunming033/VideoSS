import {motionStyle,progress} from '../animations/presets.js';
import {esc} from './html.js';
export function createContext(spec,time){
 let index=0;const events=[];
 function next(options={}){
   const i=index++,custom=spec.animations?.[i]||{};
   const duration=custom.duration??options.duration??.55;
   const at=custom.at??options.at??Math.min(.5+i*.86,Math.max(0,spec.duration-duration-.15));
   if(at<0||duration<=0||at+duration>spec.duration+1e-9)throw Error('Animation '+i+' exceeds scene duration');
   const preset=custom.preset??options.preset??'fade-up';
   const event={index:i,at,duration,preset};events.push(event);
   return {...event,style:motionStyle(preset,time,at,duration),progress:progress(time,at,duration)};
 }
 function enter(content,cls='',options={}){
   const e=next(options),tag=options.tag||'div';
   const html=typeof content==='function'?content(e.progress):content;
   return '<'+tag+' class="va-enter '+esc(cls)+'" data-va-index="'+e.index+'" data-va-at="'+e.at+'" style="'+e.style+'">'+html+'</'+tag+'>';
 }
 return {spec,time,events,enter,cue:next};
}
