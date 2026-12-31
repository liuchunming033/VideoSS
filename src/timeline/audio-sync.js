import {RATE} from '../audio/ffmpeg.js';
// Quantize all scenes to frame counts; use cumulative sample offsets to avoid drift.
export function alignScenes(spec,clips,tail){
 const out=structuredClone(spec),timeline=[],buffers=[],cues=[];let frames=0;
 for(const [i,s] of out.scenes.entries()){
  const clip=clips[i],duration=clip?.pcm.length/(RATE*2)||0;
  const n=Math.ceil((clip?Math.max(2,duration+tail):s.duration)*spec.fps-1e-9),start=frames/spec.fps,end=(frames+n)/spec.fps;
  if((frames+n)/spec.fps>900)throw Error("Media production limited to 15 minutes; split into chapters");
  if(n/spec.fps>60)throw Error('Scene '+i+' exceeds 60 seconds after alignment; split narration');
  const old=s.duration;s.duration=n/spec.fps;
  if(clip&&s.duration!==old){
   const scale=s.duration/old;
   for(const item of s.items)if(item.enterAt!==undefined)item.enterAt=Math.max(0,Math.min(s.duration-.9,item.enterAt*scale));
   for(const a of s.animations||[]){if(a.at!==undefined)a.at=Math.min(s.duration-.05,a.at*scale);if(a.duration!==undefined)a.duration=Math.max(.05,Math.min(10,s.duration-(a.at??0),a.duration*scale));else if(a.at!==undefined)a.at=Math.min(a.at,s.duration-.55)}
  }
  const samples=Math.round((frames+n)*RATE/spec.fps)-Math.round(frames*RATE/spec.fps),pcm=Buffer.alloc(samples*2);
  if(clip){if(clip.pcm.length>pcm.length)throw Error('Audio would be truncated');clip.pcm.copy(pcm);for(const c of clip.cues)cues.push({...c,start:start+c.start,end:Math.min(end,start+c.end),sceneId:s.id??'scene-'+(i+1),mode:clip.mode})}
  buffers.push(pcm);timeline.push({sceneId:s.id??'scene-'+(i+1),startFrame:frames,endFrame:frames+n,start,end,plannedSeconds:old,actualAudioSeconds:duration,subtitleMode:clip?.mode||'none',cacheHit:clip?.cacheHit??null});frames+=n;
 }
 return {spec:out,timeline,cues,pcm:Buffer.concat(buffers),frames,duration:frames/spec.fps};
}
