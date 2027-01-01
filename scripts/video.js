import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {release} from './paths.js';
import {loadConfig,apiKey} from '../src/tts/config.js';
import {cachedSeed,cacheKey} from '../src/tts/index.js';
import {decodePCM,wav,RATE,command} from '../src/audio/ffmpeg.js';
import {sceneCues,srt,vtt} from '../src/subtitles/cues.js';
import {alignScenes} from '../src/timeline/audio-sync.js';
import {staticMotion} from '../src/timeline/static.js';
import {checkBrowser,captureFrames,muxFrames} from '../src/export/mp4.js';
import {makeAudioPreview} from '../src/export/preview.js';
import {validateComposition,compileComposition,renderPoster,coverRatios} from '../src/index.js';
import {makePlayer} from './player-template.js';
import {makeStoryboard} from './storyboard.js';
const json=x=>JSON.stringify(x,null,2)+'\n',emit=x=>process.stdout.write(json(x));
const hash=b=>createHash('sha256').update(b).digest('hex');
const die=s=>{throw Error(s)};
const need=(o,k)=>o[k]||die('--'+k+' is required');
const readJSON=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const rm=p=>fs.rmSync(p,{recursive:true,force:true});
function validateSpec(spec){
 const errors=validateComposition(spec);if(errors.length)die(errors.join('; '));
 if(spec.scenes[0].component!=='cover'||!spec.scenes[0].template)die('First scene needs a registered cover template');
 for(const [i,s] of spec.scenes.entries()){
  for(const item of s.items)if(item.image&&!/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(item.image))die('Scene '+i+' image must be embedded for offline export');
  if(s.narration!==undefined){
   const n=s.narration;if(!n||typeof n!=='object'||typeof n.text!=='string'||!n.text.trim()||n.text.length>10000||Object.keys(n).some(k=>!['text','audio','cues'].includes(k)))die('Invalid narration at scene '+i);
   if(n.audio!==undefined&&(typeof n.audio!=='string'||!n.audio.trim()))die('Invalid narration audio path');
   if(n.cues!==undefined&&(!Array.isArray(n.cues)||n.cues.some(c=>!c||typeof c.text!=='string'||!c.text.trim()||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end<=c.start)))die('Invalid narration cues');
  }
 }
 compileComposition(spec);
}
function makeStage(target){if(fs.existsSync(target))die('Output exists; choose a new directory');fs.mkdirSync(path.dirname(target),{recursive:true});return fs.mkdtempSync(path.join(path.dirname(target),'.videoss-video-'))}
function writeFiles(stage,files){for(const [name,data] of Object.entries(files)){const p=path.join(stage,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data)}}
function finalize(stage,target){if(fs.existsSync(target))die('Output exists; choose a new directory');fs.renameSync(stage,target)}
function filesManifest(stage){const rows=[];function walk(folder){for(const x of fs.readdirSync(folder).sort()){const p=path.join(folder,x);if(fs.statSync(p).isDirectory())walk(p);else if(x!=='manifest.json'){const data=fs.readFileSync(p);rows.push({file:path.relative(stage,p).split(path.sep).join('/'),bytes:data.length,sha256:hash(data)})}}}walk(stage);return rows}
function exportMP4(stage,player,manifest,config){
 const folder=path.join(stage,'.frames');try{captureFrames(player,folder,manifest.frames,config.video);
  return muxFrames({folder,fps:manifest.fps,frames:manifest.frames,audio:manifest.audio?path.join(stage,'narration.wav'):null,subtitle:manifest.subtitles?path.join(stage,'subtitles.srt'):null,out:path.join(stage,'video.mp4')},config.video);
 }finally{rm(folder)}
}
function chooseSample(spec,id){
 const index=spec.scenes.findIndex(s=>id===undefined?!!s.narration:s.id===id);
 const selected=spec.scenes[index];if(!selected?.narration)die('Sample needs a scene with narration.text; use --scene with an existing narrated scene ID');
 const sampleSpec=structuredClone(spec);
 if(index===0)sampleSpec.scenes=[sampleSpec.scenes[0]];
 else{const cover=sampleSpec.scenes[0];delete cover.narration;cover.duration=2;sampleSpec.scenes=[cover,sampleSpec.scenes[index]]}
 return {sampleSpec,sample:{index,sceneId:selected.id??null,title:selected.title}};
}
async function approvedSeed(o,spec,t){
 const directory=need(o,'approved-sample'),entry=readJSON(path.join(path.resolve(directory),'manifest.json'));
 const s=entry.sample;
 if(entry.provider!=='seed-tts'||entry.scope!=='sample'||entry.audio!==true||!s||!Number.isInteger(s.index)||s.index<0)die('Expected a Seed TTS sample manifest; audition a new sample first');
 const index=s.sceneId===null?s.index:spec.scenes.findIndex(scene=>scene.id===s.sceneId);
 const scene=spec.scenes[index];
 if(!scene?.narration||cacheKey(t,scene.narration.text)!==s.cacheKey)die('Sample no longer matches scene text or synthesis settings; audition a new sample first');
 let result;
 try{result=await cachedSeed(t,scene.narration.text,'',{allowNetwork:false})}
 catch{die('Approved sample audio is not in the verified cache; restore its cache or audition a new sample first')}
 if(hash(result.audio)!==s.audioSha256)die('Cached audio differs from the auditioned sample; restore its cache or audition a new sample first');
 return {index,result};
}
async function produce(o,config,mode){
 const source=path.resolve(need(o,'spec')),target=path.resolve(need(o,'out')),full=readJSON(source),t=config.tts,v=config.video;
 validateSpec(full);
 if(fs.existsSync(target))die('Output exists; choose a new directory');
 if(mode==='sample'&&t.provider==='none')die('Audio sample requires --provider seed-tts or external-audio');
 if(o['allow-network']&&t.provider!=='seed-tts')die('--allow-network is only valid with Seed TTS');
 if(o['approved-sample']&&(mode!=='produce'||t.provider!=='seed-tts'))die('--approved-sample is only valid for Seed TTS produce');
 const choice=mode==='sample'?chooseSample(full,o.scene):null,spec=choice?.sampleSpec??full,sample=choice?.sample;
 if(choice)validateSpec(spec);
 if(t.provider==='seed-tts'&&(!t.voice||t.voice==='YOUR_VOICE_ID'))die('Configure Seed TTS 3.0 voice in local config');
 const approval=mode==='produce'&&t.provider==='seed-tts'&&(o['allow-network']||o['approved-sample'])?await approvedSeed(o,full,t):null;
 if(o.mp4){command(v.ffmpeg,['-version']);command(v.ffprobe,['-version']);checkBrowser(v)}
 const narrations=spec.scenes.filter(s=>s.narration);
 if(compileComposition(spec).duration>900)die('Media production limited to 15 minutes; split into chapters');
 if(t.provider!=='none'&&!narrations.length)die('No narration.text found; prepare narration before synthesis');
 if(t.provider!=='none')command(v.ffmpeg,['-version']);
 // Validate all external audio references before expensive processing.
 if(t.provider==='external-audio')for(const s of narrations){const p=s.narration.audio;if(!p||!/\.(wav|mp3|m4a|ogg|flac|aac|opus)$/i.test(p)||/^https?:/i.test(p)||!fs.existsSync(path.resolve(path.dirname(source),p))||!fs.statSync(path.resolve(path.dirname(source),p)).isFile())die('Missing or unsupported external local narration audio for '+(s.id||s.title))}
 const stage=makeStage(target);
 try{
  const clips=[];let clipSeconds=0;
  for(const [i,s] of spec.scenes.entries()){
   const n=s.narration;if(!n||t.provider==='none'){clips.push(null);continue}
   let pcm,words=[],cacheHit=null;
   if(t.provider==='external-audio')pcm=decodePCM(path.resolve(path.dirname(source),n.audio),v);
    else{const result=approval?.index===i?approval.result:await cachedSeed(t,n.text,o['allow-network']?apiKey():'',{allowNetwork:!!o['allow-network']});
     words=result.words;cacheHit=result.cacheHit;if(sample)Object.assign(sample,{cacheKey:result.id,audioSha256:hash(result.audio)});
     const raw=path.join(stage,'.scene-'+i+'.mp3');fs.writeFileSync(raw,result.audio);try{pcm=decodePCM(raw,v)}finally{fs.unlinkSync(raw)}}
   const duration=pcm.length/(RATE*2);clipSeconds+=duration;if(clipSeconds>900)die('Media production limited to 15 minutes; split into chapters');const cue=sceneCues(n.text,duration,words,t.provider==='external-audio'?(n.cues||[]):[]);
   clips.push({pcm,...cue,cacheHit});
  }
  const aligned=alignScenes(spec,clips,t.tailSeconds);validateSpec(aligned.spec);
  // Avoid disclosing absolute source paths in portable output.
  const portable=structuredClone(aligned.spec);for(const s of portable.scenes)if(s.narration)delete s.narration.audio;
  const player=makePlayer(portable),audio=clips.some(Boolean),subtitles=aligned.cues.length>0;
   const manifest={version:release,scope:sample?'sample':'full',...(sample?{sample}:{}),provider:t.provider,model:t.provider==='seed-tts'?t.model:null,voice:t.provider==='seed-tts'?t.voice:null,format:'html-animation',preview:audio?'preview.html':'video.html',mp4:false,audio,subtitles,visualReview:'pending',fps:portable.fps,duration:aligned.duration,frames:aligned.frames,sceneCount:portable.scenes.length,subtitleModes:[...new Set(aligned.timeline.map(x=>x.subtitleMode))]};
  const files={'video-spec.json':json(portable),'timeline.json':json({duration:aligned.duration,frames:aligned.frames,scenes:aligned.timeline}),'video.html':player,'storyboard.html':makeStoryboard(portable),'subtitles.srt':srt(aligned.cues),'subtitles.vtt':vtt(aligned.cues),
   'review.json':json({visualReview:'pending',audioReview:'pending',staticMotion:staticMotion(compileComposition(portable),{scenes:portable.scenes}),cueModes:[...new Set(aligned.timeline.map(x=>x.cueMode))],timeline:'quantized to frames and cumulative 48kHz samples',subtitleModes:manifest.subtitleModes,warning:manifest.subtitleModes.includes('estimated-by-text-weight')?'Estimated captions require review; no ASR or forced alignment performed':null})};
  for(const ratio of Object.keys(coverRatios))files['posters/cover-'+ratio.replace(':','x')+'.svg']=renderPoster(portable,{ratio}).svg;
  if(audio){files['narration.wav']=wav(aligned.pcm);files['preview.html']=makeAudioPreview(player,aligned.cues)}
  writeFiles(stage,files);
  if(o.mp4){manifest.mp4Info=exportMP4(stage,path.join(stage,'video.html'),manifest,config);manifest.mp4=true;manifest.format='mp4'}
  manifest.artifacts=filesManifest(stage);fs.writeFileSync(path.join(stage,'manifest.json'),json(manifest));finalize(stage,target);emit({output:target,...manifest});
 }finally{rm(stage)}
}
function exportPrepared(o,config){
 const source=path.resolve(need(o,'project')),target=path.resolve(need(o,'out'));
 if(fs.existsSync(target))die('Output exists; choose a new directory');
 const m=readJSON(path.join(source,'manifest.json')),spec=readJSON(path.join(source,'video-spec.json'));validateSpec(spec);
 if(typeof m.audio!=='boolean'||typeof m.subtitles!=='boolean'||!Number.isInteger(m.frames)||m.frames<1||m.fps!==spec.fps||Math.abs(compileComposition(spec).duration-m.frames/m.fps)>.001)die('Invalid prepared manifest/frame count');
 for(const name of ['video-spec.json',...(m.audio?['narration.wav']:[]),...(m.subtitles?['subtitles.srt']:[])]){
  const entry=m.artifacts?.find(a=>a.file===name);if(!entry||entry.sha256!==hash(fs.readFileSync(path.join(source,name))))die('Prepared artifact failed hash check: '+name)
 }
 checkBrowser(config.video);command(config.video.ffmpeg,['-version']);command(config.video.ffprobe,['-version']);
 const stage=makeStage(target);
 try{fs.writeFileSync(path.join(stage,'video.html'),makePlayer(spec));for(const name of [...(m.audio?['narration.wav']:[]),...(m.subtitles?['subtitles.srt']:[])])fs.copyFileSync(path.join(source,name),path.join(stage,name));
  const info=exportMP4(stage,path.join(stage,'video.html'),m,config);fs.writeFileSync(path.join(stage,'manifest.json'),json({version:release,format:'mp4',visualReview:'pending',...info,artifacts:filesManifest(stage)}));finalize(stage,target);emit({output:target,...info});
 }finally{rm(stage)}
}
 const help={usage:'npm run video -- doctor|sample|produce|export',commands:{doctor:'[--config FILE] (checks ffmpeg, ffprobe, Python Chromium launch; no cloud calls)',sample:'--spec FILE --out NEW_DIR --provider seed-tts|external-audio [--scene ID] [--config FILE] [--allow-network] (one narrated scene; defaults to first)',produce:'--spec FILE --out NEW_DIR [--config FILE] [--provider none|external-audio|seed-tts] [--allow-network --approved-sample SAMPLE_DIR] [--mp4]',export:'--project PREPARED_DIR --out NEW_DIR [--config FILE] (no TTS network calls)'}};
try{
  const {values:o,positionals:p}=parseArgs({args:process.argv.slice(2),options:{spec:{type:'string'},out:{type:'string'},config:{type:'string'},provider:{type:'string'},project:{type:'string'},scene:{type:'string'},'approved-sample':{type:'string'},'allow-network':{type:'boolean'},mp4:{type:'boolean'},help:{type:'boolean'}},allowPositionals:true,strict:true});
 const mode=p[0]||'help';if(o.help||mode==='help'){emit(help)}else{
  const allowed={doctor:['config'],sample:['spec','out','config','provider','scene','allow-network'],produce:['spec','out','config','provider','allow-network','approved-sample','mp4'],export:['project','out','config']};
 if(p.length!==1||!Object.hasOwn(allowed,mode)||Object.keys(o).some(x=>!allowed[mode].includes(x)))die('Invalid command/options; use help');
 const c=loadConfig(o.config,o.provider);
 if(mode==='doctor'){const checks={};for(const [id,f] of Object.entries({ffmpeg:()=>command(c.video.ffmpeg,['-version']),ffprobe:()=>command(c.video.ffprobe,['-version']),chromium:()=>checkBrowser(c.video)})){try{f();checks[id]='available'}catch{checks[id]='unavailable'}}
 emit({checks,seedKeyConfigured:!!apiKey(),seedVoiceConfigured:!!c.tts.voice&&c.tts.voice!=='YOUR_VOICE_ID',provider:c.tts.provider,cloudLiveTest:false});}
  else if(mode==='produce'||mode==='sample')await produce(o,c,mode);else exportPrepared(o,c);
 }
}catch(e){process.stderr.write(json({error:e.message}));process.exitCode=1}
