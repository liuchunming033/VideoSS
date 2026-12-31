import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {spawnSync} from 'node:child_process';import {Readable} from 'node:stream';
import {root} from '../scripts/bundle.js';import {seedRequest,parseSeedStream,synthesizeSeed} from '../src/tts/providers/seed-tts.js';
import {cachedSeed,cacheKey} from '../src/tts/index.js';import {loadConfig,apiKey} from '../src/tts/config.js';
import {wav,RATE,command,probe} from '../src/audio/ffmpeg.js';import {sceneCues,srt,vtt} from '../src/subtitles/cues.js';
import {alignScenes} from '../src/timeline/audio-sync.js';import {muxFrames} from '../src/export/mp4.js';
import {renderPoster} from '../src/index.js';
const tmp=t=>{const p=fs.mkdtempSync(path.join(os.tmpdir(),'videoss-media-'));t.after(()=>fs.rmSync(p,{recursive:true,force:true}));return p};
const config=loadConfig(undefined,'none'),demo=JSON.parse(fs.readFileSync(path.join(root,'examples/narrated-demo.json'),'utf8'));
const seedConfig=loadConfig(undefined,'seed-tts').tts;
const stream=events=>Readable.from([Buffer.from(events.map(x=>JSON.stringify(x)).join('\n')+'\n')]);
const final={event:'final',is_final:true,reason:'TTS_STREAM_FINAL_REASON_CLOSED'};
const ff=spawnSync(config.video.ffmpeg,['-version']).status===0&&spawnSync(config.video.ffprobe,['-version']).status===0;
const run=(args)=>spawnSync(process.execPath,[path.join(root,'scripts/video.js'),...args],{cwd:root,encoding:'utf8'});
const ok=r=>{assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout)};
test('Seed 3.0 contract uses documented endpoint/key/voice fields and parses split JSONL events',async()=>{
 const t={...seedConfig,voice:'voice/id'};
 const req=seedRequest(t,'测试','not-a-real-key');assert.match(req.url,/voice%2Fid\/streaming$/);assert.equal(req.options.headers['X-Api-Key'],'not-a-real-key');assert.equal(JSON.parse(req.options.body).model_id,'doubao-seed-tts-3.0');
 assert.ok(JSON.parse(req.options.body).enable_subtitle);
 const raw=Buffer.from([{event:'ready'},{event:'audio',audio:Buffer.from('abc').toString('base64')},{event:'alignment',words:[{word:'测试',startTime:0,endTime:.9}]},{event:'audio',audio:Buffer.from('def').toString('base64')},final].map(x=>JSON.stringify(x)).join('\n')+'\n');
 const out=await parseSeedStream(Readable.from([raw.subarray(0,23),raw.subarray(23,89),raw.subarray(89)]));assert.equal(out.audio.toString(),'abcdef');assert.deepEqual(out.words,[{text:'测试',start:0,end:.9}]);
 await assert.rejects(parseSeedStream(stream([{event:'audio',audio:'YWJj'}])),/incomplete/);
 await assert.rejects(parseSeedStream(stream([{event:'error'}])),/error event/);
 await assert.rejects(synthesizeSeed(t,'x','key',{fetchImpl:async()=>({ok:false,status:401})}),/401/);
});
test('Seed cache requires explicit network on miss and reuses verified response without key',async t=>{
 const dir=tmp(t),c={...seedConfig,voice:'test-voice',cacheDir:dir};let calls=0;
 const fetchImpl=async()=>{calls++;return {ok:true,body:stream([{event:'audio',audio:'YWJj'},final])}};
 await assert.rejects(cachedSeed(c,'文本','fake',{fetchImpl}),/allow-network/);assert.equal(calls,0);
 const first=await cachedSeed(c,'文本','fake',{allowNetwork:true,fetchImpl});assert.equal(first.cacheHit,false);assert.equal(calls,1);
 const again=await cachedSeed(c,'文本','',{fetchImpl});assert.equal(again.cacheHit,true);assert.equal(calls,1);assert.notEqual(cacheKey(c,'别的文本'),first.id);assert.notEqual(cacheKey({...c,speed:1.2},'文本'),first.id);
 assert.ok(!fs.readFileSync(path.join(dir,first.id,'meta.json'),'utf8').includes('fake'));
});
test('configuration local secret file is data, environment overrides, invalid JSON options rejected',t=>{
 const dir=tmp(t),env=path.join(dir,'.env'),file=path.join(dir,'config.json');
 fs.writeFileSync(env,'SEED_TTS_API_KEY="example-key"\n');assert.equal(apiKey({},env),'example-key');assert.equal(apiKey({SEED_TTS_API_KEY:' override '},env),'override');
 fs.writeFileSync(file,JSON.stringify({tts:{provider:'seed-tts',apiKey:'bad'}}));assert.throws(()=>loadConfig(file),/Unknown config field/);
 fs.writeFileSync(file,JSON.stringify({}));
 assert.equal(loadConfig(file).tts.model,'');
 assert.equal(loadConfig(file,'external-audio').tts.model,'');
 assert.equal(loadConfig(file,'seed-tts').tts.model,'doubao-seed-tts-3.0');
 fs.writeFileSync(file,JSON.stringify({tts:{model:'custom-model'}}));
 assert.equal(loadConfig(file,'external-audio').tts.model,'custom-model');
 assert.throws(()=>loadConfig(file,'seed-tts'),/Seed TTS 3\.0 only/);
});
test('timeline uses measured audio and integral frames/samples; timestamps shifted by cumulative starts',()=>{
 const data=structuredClone(demo);const clips=[{pcm:Buffer.alloc(3.123*RATE*2|0),mode:'provider-timestamps',cues:[{text:'一',start:0,end:1}]},null,{pcm:Buffer.alloc(2.5*RATE*2),mode:'estimated-by-text-weight',cues:[{text:'二',start:0,end:2.5}]},null];
 const a=alignScenes(data,clips,.25);assert.equal(a.frames,Math.round(a.duration*data.fps));assert.equal(a.pcm.length,Math.round(a.duration*RATE)*2);assert.equal(a.cues[1].start,a.timeline[2].start);assert.equal(a.timeline[0].actualAudioSeconds,3.123);assert.ok(a.timeline[0].end>=3.373);
 const estimated=sceneCues('这是一句。然后另一句。',4);assert.equal(estimated.mode,'estimated-by-text-weight');assert.equal(estimated.cues.at(-1).end,4);assert.match(srt(a.cues),/00:00:00,000/);assert.match(vtt(a.cues),/^WEBVTT/);
 assert.equal(sceneCues('文本',3,[{text:'文',start:.1,end:.7},{text:'本',start:.7,end:1}]).mode,'provider-timestamps');
 assert.throws(()=>sceneCues('x',2,[],[{text:'x',start:0,end:3}]),/Invalid external/);
});
test('none provider keeps visual production usable without API or FFmpeg, no false audio/mp4 claim',t=>{
 const dir=tmp(t),out=path.join(dir,'none');const m=ok(run(['produce','--spec',path.join(root,'examples/narrated-demo.json'),'--provider','none','--out',out]));
 assert.equal(m.audio,false);assert.equal(m.mp4,false);assert.equal(m.duration,30);assert.ok(fs.existsSync(path.join(out,'video.html')));assert.ok(!fs.existsSync(path.join(out,'narration.wav')));assert.ok(!fs.existsSync(path.join(out,'video.mp4')));
});
test('external audio end-to-end normalizes local fixture WAV, aligns real sample duration and produces playable preview/subtitle tracks',{skip:!ff},t=>{
 const dir=tmp(t),out=path.join(dir,'out'),input=path.join(dir,'spec.json');
 const spec=structuredClone(demo);
 for(const [i,s] of spec.scenes.entries()){const seconds=[2.5,3.1,4.2,2.3][i],audio='scene-'+i+'.wav';fs.writeFileSync(path.join(dir,audio),wav(Buffer.alloc(Math.round(seconds*RATE)*2)));s.narration.audio=audio}
 fs.writeFileSync(input,JSON.stringify(spec));const m=ok(run(['produce','--spec',input,'--provider','external-audio','--out',out]));
 assert.equal(m.audio,true);assert.equal(m.mp4,false);assert.equal(m.subtitles,true);assert.ok(m.subtitleModes.includes('estimated-by-text-weight'));assert.ok(m.duration<30);
 const a=probe(path.join(out,'narration.wav'),config.video);assert.ok(Math.abs(Number(a.format.duration)-m.duration)<.001);
 assert.ok(fs.readFileSync(path.join(out,'preview.html'),'utf8').includes('narration.wav'));assert.ok(fs.readFileSync(path.join(out,'subtitles.srt'),'utf8').includes('今天'));
 const portable=JSON.parse(fs.readFileSync(path.join(out,'video-spec.json'),'utf8'));assert.ok(!portable.scenes[0].narration.audio);assert.equal(fs.readFileSync(path.join(out,'posters/cover-16x9.svg'),'utf8'),renderPoster(portable,{ratio:'16:9'}).svg);
 assert.notEqual(run(['produce','--spec',input,'--provider','external-audio','--out',out]).status,0);
});
test('real FFmpeg mux of synthetic frame fixtures contains H264/AAC/mov_text streams (not HTML capture)',{skip:!ff},t=>{
 const dir=tmp(t),frames=6,frame=path.join(dir,'frame-');
 command(config.video.ffmpeg,['-v','error','-f','lavfi','-i','color=c=white:s=320x180:r=3','-frames:v',String(frames),'-threads','1','-start_number','0',frame+'%06d.png']);
 const audio=path.join(dir,'audio.wav'),subs=path.join(dir,'sub.srt');fs.writeFileSync(audio,wav(Buffer.alloc(2*RATE*2)));fs.writeFileSync(subs,'1\n00:00:00,000 --> 00:00:01,000\n测试\n');
 const info=muxFrames({folder:dir,fps:3,frames,audio,subtitle:subs,out:path.join(dir,'video.mp4')},{...config.video,width:320,height:180});
 assert.equal(info.videoCodec,'h264');assert.equal(info.audio,true);assert.equal(info.subtitle,true);assert.equal(info.frames,6);
});
