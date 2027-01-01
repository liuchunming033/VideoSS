import test from 'node:test';
import assert from 'node:assert/strict';
import {sceneCues,charTiming} from '../src/subtitles/cues.js';
import {alignScenes} from '../src/timeline/audio-sync.js';
import {staticMotion} from '../src/timeline/static.js';
import {RATE} from '../src/audio/ffmpeg.js';
import {catalog,compileComposition,validateScene} from '../src/index.js';

const chars=(text,step=.2)=>{let t=0;return [...text.replace(/[^\p{L}\p{N}]/gu,'')].map(c=>({text:c,start:(t+=step)-step,end:t-.05}))};

test('provider timestamps keep narration punctuation and spacing and break on sentences',()=>{
 const text='单号不匹配、退款没确认，工具调用超过基线一点五倍，直接判失败。标成 Bad Case，不进下一层。';
 const words=chars('单号不匹配退款没确认工具调用超过基线一点五倍直接判失败标成').concat([{text:'Bad',start:6.6,end:6.9},{text:'Case',start:6.9,end:7.3}],chars('不进下一层').map(w=>({...w,start:w.start+7.4,end:w.end+7.4})));
 const r=sceneCues(text,9,words);
 assert.equal(r.mode,'provider-timestamps');
 assert.deepEqual(r.cues.map(c=>c.text),['单号不匹配、退款没确认','工具调用超过基线一点五倍，直接判失败。','标成 Bad Case，不进下一层。']);
 for(let i=1;i<r.cues.length;i++)assert.ok(r.cues[i].start>=r.cues[i-1].end);
 assert.equal(charTiming(text,words).misses,0);
 // Timestamps for a different text fall back to word chunking rather than inventing alignment.
 assert.equal(sceneCues('完全不同的一句话。',3,chars('另外一些文字内容')).cues.map(c=>c.text).join(''),'另外一些文字内容');
});

test('cue words move reveals to the spoken moment with real timestamps, or estimate explicitly',()=>{
 const text='先看规则检查，再看模型评分，最后交给人工复核。';
 const scene={id:'s',component:'text-spotlight',duration:5,title:'t',narration:{text},items:[{title:'a',text:'x',cue:'规则检查',enterAt:0},{title:'b',text:'y',cue:'模型评分',enterAt:1},{title:'c',text:'z',cue:'人工复核',enterAt:2}]};
 assert.deepEqual(validateScene(scene),[]);
 const spec={schemaVersion:'1.0',title:'t',theme:'editorial',fps:30,scenes:[scene]};
 const words=chars(text,.25),pcm=Buffer.alloc(Math.round(6*RATE)*2);
 const real=alignScenes(spec,[{pcm,...sceneCues(text,6,words)}],.25);
 assert.equal(real.timeline[0].cueMode,'word-timestamps');
 assert.deepEqual(real.spec.scenes[0].items.map(x=>x.enterAt),[0.35,1.85,3.85]); // 第 3、9、17 个字（规、模、人）的开口时刻 − 0.15 s
 const est=alignScenes(spec,[{pcm,mode:'external-timestamps',cues:[{text,start:0,end:6}]}],.25);
 assert.equal(est.timeline[0].cueMode,'estimated-by-text-weight');
 assert.ok(est.spec.scenes[0].items[1].enterAt>est.spec.scenes[0].items[0].enterAt);
 const pipe=structuredClone(catalog.find(c=>c.id==='layer-pipeline').example);
 pipe.narration={text:'规则检查先拦失败，模型评分再打分，拿不准的交给人。'};pipe.callouts=pipe.callouts.map((c,i)=>({...c,cue:['先拦','再打分','交给人'][i]}));
 assert.deepEqual(validateScene(pipe),[]);
 const p=alignScenes({...spec,scenes:[pipe]},[{pcm,...sceneCues(pipe.narration.text,6,chars(pipe.narration.text,.25))}],.25);
 assert.deepEqual(p.spec.scenes[0].callouts.map(c=>c.at),[0.85,2.85,4.6]); // 先、再、交 的开口时刻 − 0.15 s
});

test('animation cues and scene-level timings follow measured narration',()=>{
 const text='先理解需求，再制定计划，最后执行验证。';
 const flow={id:'f',component:'flow',duration:4,title:'t',narration:{text},items:[{title:'理解',text:'a',cue:'理解'},{title:'计划',text:'b',cue:'计划'}],animations:[{},{preset:'fade-in',at:1,cue:'再制定'},{}]};
 assert.deepEqual(validateScene(flow),[]);
 const heat={...structuredClone(catalog.find(c=>c.id==='score-heatmap').example),id:'h',duration:10};
 const spec={schemaVersion:'1.0',title:'t',theme:'editorial',fps:30,scenes:[flow,heat]};
 const pcm=Buffer.alloc(Math.round(6*RATE)*2);
 const a=alignScenes(spec,[{pcm,...sceneCues(text,6,chars(text,.3))},{pcm:Buffer.alloc(Math.round(19.75*RATE)*2),mode:'none',cues:[]}],.25);
 assert.equal(a.spec.scenes[0].animations[1].at,1.5-.15);
 assert.deepEqual(a.spec.scenes[1].columnAt,[1.2,3.2,5.2]);
 assert.deepEqual(a.spec.scenes[1].highlights.map(h=>h.at),[13,16.6]);
 const bad=structuredClone(flow);bad.animations[1].cue='不存在';assert.match(validateScene(bad).join(' '),/animations\[1\]\.cue must appear/);
});

test('static-motion reports long gaps without new visual events and skips continuous components',()=>{
 const hook={id:'h',component:'hook',duration:14,title:'问题',items:[{title:'A',text:'a'},{title:'B',text:'b'}]};
 const pipe={id:'p',...structuredClone(catalog.find(c=>c.id==='layer-pipeline').example),duration:14};
 const movie=compileComposition({schemaVersion:'1.0',title:'t',theme:'editorial',fps:30,scenes:[hook,pipe]});
 const r=staticMotion(movie);
 assert.ok(r.staticSeconds>5,'hook reveals early and then holds');
 assert.equal(r.worst[0].sceneId,'h');
 assert.ok(!r.worst.some(x=>x.sceneId==='p'));
 assert.equal(r.limitSeconds,4);
});
