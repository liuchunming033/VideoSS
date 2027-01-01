import {RATE} from '../audio/ffmpeg.js';
import {normText} from '../subtitles/cues.js';
const LEAD=.15,r3=x=>Math.round(x*1000)/1000;
// Narration cue words move reveals to the moment they are spoken: items[].cue → enterAt;
// callouts[].cue / highlights[].cue / weakFocus.cue → at. Real word timestamps when available,
// otherwise an explicit character-proportion estimate recorded as cueMode.
function cueTimes(scene,clip,audioSeconds){
 const text=scene.narration?.text,hay=normText(text);if(!text||!hay)return 'none';
 const timing=clip.timing,mode=timing?'word-timestamps':'estimated-by-text-weight';
 const when=cue=>{const i=hay.indexOf(normText(cue));if(i<0)return null;return timing?timing.st[i]:audioSeconds*i/hay.length};
 let used=false;const itemMax=scene.duration-.9,atMax=scene.duration-.6;
 let prev=-Infinity;
 for(const item of scene.items||[]){if(typeof item.cue!=='string')continue;const t=when(item.cue);if(t===null)continue;used=true;item.enterAt=r3(Math.min(itemMax,Math.max(0,t-LEAD,prev+.4)));prev=item.enterAt}
 for(const key of ['callouts','highlights']){let last=-Infinity;for(const c of Array.isArray(scene[key])?scene[key]:[]){if(typeof c?.cue!=='string')continue;const t=when(c.cue);if(t===null)continue;used=true;c.at=r3(Math.min(atMax,Math.max(0,t-LEAD,last+.3)));last=c.at}}
 for(const an of scene.animations||[]){if(typeof an?.cue!=='string')continue;const t=when(an.cue);if(t===null)continue;used=true;an.at=r3(Math.min(scene.duration-(an.duration??.55),Math.max(0,t-LEAD)))}
 if(typeof scene.weakFocus?.cue==='string'){const t=when(scene.weakFocus.cue);if(t!==null){used=true;scene.weakFocus.at=r3(Math.min(atMax,Math.max(0,t-LEAD)))}}
 return used?mode:'none';
}
// Quantize all scenes to frame counts; use cumulative sample offsets to avoid drift.
export function alignScenes(spec,clips,tail){
 const out=structuredClone(spec),timeline=[],buffers=[],cues=[];let frames=0;
 for(const [i,s] of out.scenes.entries()){
  const clip=clips[i],duration=clip?.pcm.length/(RATE*2)||0;
  const n=Math.ceil((clip?Math.max(2,duration+tail):s.duration)*spec.fps-1e-9),start=frames/spec.fps,end=(frames+n)/spec.fps;
  if((frames+n)/spec.fps>900)throw Error("Media production limited to 15 minutes; split into chapters");
  if(n/spec.fps>60)throw Error('Scene '+i+' exceeds 60 seconds after alignment; split narration');
  const old=s.duration;s.duration=n/spec.fps;
  let cueMode='none';
  if(clip&&s.duration!==old){
   const scale=s.duration/old;
   for(const item of s.items)if(item.enterAt!==undefined)item.enterAt=Math.max(0,Math.min(s.duration-.9,item.enterAt*scale));
   if(Array.isArray(s.columnAt))s.columnAt=s.columnAt.map(x=>r3(Math.min(s.duration-.9,x*scale)));
   for(const key of ['callouts','highlights'])for(const c of Array.isArray(s[key])?s[key]:[])if(typeof c?.at==='number')c.at=r3(Math.min(s.duration-.6,c.at*scale));
   if(typeof s.weakFocus?.at==='number')s.weakFocus.at=r3(Math.min(s.duration-.6,s.weakFocus.at*scale));
   for(const a of s.animations||[]){if(a.at!==undefined)a.at=Math.min(s.duration-.05,a.at*scale);if(a.duration!==undefined)a.duration=Math.max(.05,Math.min(10,s.duration-(a.at??0),a.duration*scale));else if(a.at!==undefined)a.at=Math.min(a.at,s.duration-.55)}
  }
  if(clip)cueMode=cueTimes(s,clip,duration);
  const samples=Math.round((frames+n)*RATE/spec.fps)-Math.round(frames*RATE/spec.fps),pcm=Buffer.alloc(samples*2);
  if(clip){if(clip.pcm.length>pcm.length)throw Error('Audio would be truncated');clip.pcm.copy(pcm);for(const c of clip.cues)cues.push({...c,start:start+c.start,end:Math.min(end,start+c.end),sceneId:s.id??'scene-'+(i+1),mode:clip.mode})}
  buffers.push(pcm);timeline.push({sceneId:s.id??'scene-'+(i+1),startFrame:frames,endFrame:frames+n,start,end,plannedSeconds:old,actualAudioSeconds:duration,subtitleMode:clip?.mode||'none',cacheHit:clip?.cacheHit??null,cueMode});frames+=n;
 }
 return {spec:out,timeline,cues,pcm:Buffer.concat(buffers),frames,duration:frames/spec.fps};
}
