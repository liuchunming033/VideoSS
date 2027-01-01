import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {catalog,renderScene,compileComposition,validateScene,validateComposition,presets,themes} from '../src/index.js';
import {bundle,root} from '../scripts/bundle.js';
import {makePlayer} from '../scripts/player-template.js';
const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const example=JSON.parse(fs.readFileSync(path.join(root,'examples/agent-engineering.json'),'utf8'));
const legacyMatrix=()=>JSON.parse(fs.readFileSync(path.join(root,'examples/all-components.json'),'utf8')).scenes.find(s=>s.component==='test-matrix');
test('80 independently registered assets have unique ids and valid examples',()=>{
 assert.equal(catalog.length,80);assert.equal(new Set(catalog.map(c=>c.id)).size,80);
 for(const c of catalog){assert.deepEqual(validateScene(c.example),[],c.id);assert.ok(c.minItems<=c.example.items.length&&c.example.items.length<=c.maxItems)}
});
for(const c of catalog)test('scene '+c.id+' renders deterministic frames in all 3 themes',()=>{
 for(const theme of Object.keys(themes)){
  for(const t of [0,c.example.duration/2,c.example.duration]){
   const a=renderScene(c.example,t,{theme}),b=renderScene(c.example,t,{theme});
   assert.equal(a.html,b.html);assert.match(a.html,/class="va-stage"/);assert.ok(a.timeline.length>0);
   assert.ok(a.timeline.every(e=>e.at>=0&&e.at+e.duration<=c.example.duration+1e-9));
   assert.doesNotMatch(a.html.replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g,''),/NaN|undefined/);
  }
 }
});
test('scene animations are externally configurable and deterministic',()=>{
 const s=get('cards');s.animations=[{at:1,duration:1,preset:'slide-left'}];
 const a=renderScene(s,1.5);assert.deepEqual(a.timeline[0],{index:0,at:1,duration:1,preset:'slide-left'});assert.match(a.html,/translateX\(/);
 assert.notEqual(renderScene(s,0).html,renderScene(s,3).html);
});
test('all six animation presets can be applied',()=>{
 const s=get('cards');for(const preset of Object.keys(presets)){s.animations=[{at:.2,duration:.7,preset}];assert.equal(renderScene(s,.5).timeline[0].preset,preset)}
});
test('text markup escaped',()=>{const s=get('cards');s.title='<script>alert(1)</script>';s.items[0].text='<img onerror="alert(1)">';const h=renderScene(s,5).html;assert.doesNotMatch(h,/<script>|<img onerror/);assert.match(h,/&lt;script&gt;/)});
test('invalid dates and values, incorrect item counts, and bad timing rejected',()=>{
 const a=get('compare');a.items.pop();assert.throws(()=>renderScene(a,1),/items count/);
 const b=get('bars');b.items[0].value=101;assert.throws(()=>renderScene(b,1),/0–100/);
 const c=get('cards');c.duration=1;assert.throws(()=>renderScene(c,1),/duration/);
 const d=get('cards');d.animations=[{at:d.duration,duration:1}];assert.throws(()=>renderScene(d,1),/exceeds/);
 const e=get('paper');e.items[1].image='javascript:alert(1)';assert.throws(()=>renderScene(e,1),/image/);
 const f=get('cards');assert.throws(()=>renderScene(f,NaN),/finite/);
});
test('composition boundaries, frame seeking and end state',()=>{
 const m=compileComposition(example);assert.equal(m.duration,49);assert.equal(m.renderAt(0).sceneIndex,0);assert.equal(m.renderAt(6).sceneIndex,1);assert.equal(m.renderFrame(180).sceneIndex,1);assert.equal(m.renderAt(49).sceneIndex,5);assert.equal(m.renderAt(100).time,49);assert.equal(m.renderAt(-2).time,0);assert.equal(m.renderAt(8).html,m.renderFrame(240).html);assert.equal(m.segments.length,6);
});
test('compiled composition isolated from external modification',()=>{
 const copy=structuredClone(example);const m=compileComposition(copy),h=m.renderAt(2).html;copy.scenes[0].title='mutated';m.segments[0].end=0;assert.equal(m.renderAt(2).html,h)
});
test('composition validates duplicates and fps',()=>{
 const c=structuredClone(example);c.scenes[1].id=c.scenes[0].id;c.fps=0;assert.match(validateComposition(c).join(' '),/duplicate scene id/);assert.throws(()=>compileComposition(c),/fps/);
});
test('all examples compile and all segments searchable',()=>{
 const all=JSON.parse(fs.readFileSync(path.join(root,'examples/all-components.json'),'utf8'));const m=compileComposition(all);assert.deepEqual(m.segments.map(s=>s.component),catalog.map(c=>c.id));for(const s of m.segments){assert.equal(m.renderAt(s.start).sceneIndex,s.index);assert.match(m.renderAt((s.end+s.start)/2).html,/va-stage/)}
});
test('standalone browser bundle exports same API output',()=>{
 const api=vm.runInNewContext(bundle(),{structuredClone});assert.equal(api.catalog.length,80);assert.equal(api.compileComposition(example).renderAt(8).html,compileComposition(example).renderAt(8).html);const page=makePlayer(example);assert.match(page,/window.VideoAssets/);assert.match(page,/seekFrame/);for(const script of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
});
test('text spotlight keeps source in place while focus and notes follow chapter cues',()=>{
 const s=get('text-spotlight');
 const early=renderScene(s,0),late=renderScene(s,5.5);
 assert.match(early.html,/is-active" aria-current="true">s₀ = x₀/);
 assert.match(late.html,/is-active" aria-current="true">sₜ = αxₜ/);
 assert.match(late.html,/data-state="active">新观测和上次平滑值/);
 assert.match(late.html,/0 &lt; α &lt; 1/);
 assert.deepEqual(early.timeline.map(e=>e.at),[0,2.5,5.5,8.5]);
 s.items[1].enterAt=0;assert.match(validateScene(s).join(' '),/strictly increasing/);
});
test('retrieval ranking keeps document identities and resolves decimal ties in input order',()=>{
 const s=get('retrieval-ranking');
 assert.match(renderScene(s,1).html,/data-ranking-phase="match"/);
 assert.match(renderScene(s,5).html,/data-ranking-phase="score"/);
 assert.deepEqual([...renderScene(s,10).html.matchAll(/data-document-index="(\d+)" data-total="([\d.]+)" data-rank="(\d+)"/g)].map(m=>m.slice(1)),[['2','5.9','1'],['1','4.6','2'],['0','2.8','3'],['3','2.8','4']]);
 s.duration=60;s.queryTerms=['a','b'];s.items=[{title:'A',scores:[.1,.2]},{title:'B',scores:[null,.3]}];
 assert.match(renderScene(s,60).html,/data-document-id="A" data-document-index="0" data-total="0.3" data-rank="1"/);
 s.items[0].scores=[null,null];assert.match(validateScene(s).join(' '),/at least one hit/);
});
test('controlled loop exposes both exits, counts rounds, and retains legacy loop behavior',()=>{
 const s=get('loop');
 assert.match(renderScene(s,0).html,/data-round="1" data-remaining="2" data-outcome="running"/);
 assert.match(renderScene(s,10).html,/data-round="2" data-remaining="1" data-outcome="success"/);
 s.loopControl.outcome='exhausted';assert.match(validateScene(s).join(' '),/all rounds used/);
 s.loopControl.rounds=3;assert.match(renderScene(s,10).html,/data-round="3" data-remaining="0" data-outcome="exhausted"/);
 delete s.loopControl;assert.match(renderScene(s,10).html,/反馈 → 下一轮/);
});
test('generated deliverable scripts parse',()=>{
 for(const filename of ['catalog.html','agent-engineering.html','all-components.html','engineering-motion.html','evaluation-motion.html']){
  const h=fs.readFileSync(path.join(root,'dist/library',filename),'utf8');
  const scripts=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new vm.Script(scripts[0][1]);
 }
});

test('engineering motion scenes reveal the configured states at their cues',()=>{
 const replay=get('panel-replay');
 assert.doesNotMatch(renderScene(replay,0).html,/data-state="active"/);
 assert.match(renderScene(replay,3).html,/data-state="active"><h5>模型/);
 const code=get('code-results');
 assert.match(renderScene(code,0).html,/data-va-at="1.2" style="opacity:0/);
 assert.match(renderScene(code,7).html,/data-va-at="1.2" style="opacity:1/);
 const usage=get('context-timeline');
 assert.match(renderScene(usage,9).html,/1800 保留，2000 新增/);
 const rollback=get('rollback-compare');
 assert.match(renderScene(rollback,4).html,/回滚中/);
 const finished=renderScene(rollback,10).html;
 assert.match(finished,/已恢复/);
 assert.match(finished,/已修改/);
 const matrix=legacyMatrix();
 assert.doesNotMatch(renderScene(matrix,0).html,/data-state="(?:pass|fail)"/);
 assert.match(renderScene(matrix,2).html,/data-state="fail"/);
 const diagnosis=get('diagnostic-table');
 assert.doesNotMatch(renderScene(diagnosis,0).html,/va-motion-detail-row/);
 assert.match(renderScene(diagnosis,3.5).html,/工具日志/);
 assert.doesNotMatch(renderScene(diagnosis,3.5).html,/请求记录/);
});

test('engineering motion rejects malformed parameters and escapes detail text',()=>{
 const replay=get('panel-replay');
 replay.items[0].text='a\nb\nc\nd\ne\nf';
 assert.match(validateScene(replay).join(' '),/at most 5 lines/);
 const code=get('code-results');
 delete code.snippet;
 assert.match(validateScene(code).join(' '),/snippet/);
 const usage=get('context-timeline');
 usage.items[0].retained=usage.items[0].value+1;
 assert.match(validateScene(usage).join(' '),/retained/);
 const rollback=get('rollback-compare');
 rollback.items[1].enterAt=1;
 assert.match(validateScene(rollback).join(' '),/first lane/);
 const matrix=legacyMatrix();
 matrix.items[0].status='unknown';
 assert.match(validateScene(matrix).join(' '),/status/);
 const diagnosis=get('diagnostic-table');
 diagnosis.items[0].detail='<script>throw 1</script>';
 assert.match(renderScene(diagnosis,1).html,/&lt;script&gt;/);
});

test('evaluation motions derive visible results from the supplied data',()=>{
 const document=get('document-journey');
 assert.match(renderScene(document,4.95).html,/106 页/);
 assert.match(renderScene(document,9).html,/拆成任务、环境和验证三个部分/);
 const coverage=get('coverage-zoom');
 const coverageFrame=renderScene(coverage,9).html;
 assert.match(coverageFrame,/150 \/ 180 项已覆盖/);
 assert.match(coverageFrame,/旧格式解析路径尚未纳入本轮测试/);
 const matrix=get('run-metrics');
 const results=renderScene(matrix,9).html;
 for(const value of ['43.8%','75%','25%'])assert.ok(results.includes(value),value);
 const mapping=get('mapping-fan-in');
 assert.match(renderScene(mapping,9).html,/<b>北区<\/b><span>2 项/);
 const judge=get('judge-calibration');
 assert.match(renderScene(judge,9).html,/<b>66.7%<\/b><small>2 \/ 3/);
 const score=get('score-wiring');
 assert.match(renderScene(score,9).html,/<strong>75%<\/strong>/);
 assert.match(renderScene(score,9).html,/90% · 未计入/);
 const holdout=get('holdout-reveal');
 assert.match(renderScene(holdout,2).html,/va-review-holdout-result" style="opacity:0/);
 assert.match(renderScene(holdout,9).html,/opacity:1;transform:none"><span>汇总得分<\/span><b>83.3%/);
});

test('evaluation motions validate data boundaries and escape linked evidence',()=>{
 const invalid=[
  ['document-journey',s=>{s.focusIndex=9},/focusIndex/],
  ['branching-runs',s=>{s.items[0].steps=['only one']},/steps/],
  ['coverage-zoom',s=>{s.items[0].value=0},/value/],
  ['run-metrics',s=>{s.items[1].results.pop()},/same 2–6/],
  ['trend-lines',s=>{s.items[0].samples[0]=101},/samples/],
  ['mapping-fan-in',s=>{s.items[0].value=42},/value/],
  ['judge-calibration',s=>{s.items[0].labels.pop()},/labels/],
  ['score-wiring',s=>{s.items[0].included='true'},/included/],
  ['holdout-reveal',s=>{s.items[0].score=90},/held-out set/],
  ['recap-wall',s=>{s.items[0].image='file:///any.png'},/image/]
 ];
 for(const [id,change,pattern] of invalid){
  const scene=get(id);
  change(scene);
  assert.match(validateScene(scene).join(' '),pattern,id);
 }
 const evidence=get('evidence-trace');
 evidence.items[0].detail='<script>alert(1)</script>';
 const html=renderScene(evidence,1.5).html;
 assert.match(html,/&lt;script&gt;/);
 assert.doesNotMatch(html,/<script>/);
});

test('new component enum and review case match the registry',()=>{
 const schema=JSON.parse(fs.readFileSync(path.join(root,'schemas/video-spec.schema.json'),'utf8'));
 assert.deepEqual(schema.$defs.scene.properties.component.enum,catalog.map(c=>c.id));
 const review=JSON.parse(fs.readFileSync(path.join(root,'examples/evaluation-motion.json'),'utf8'));
 assert.deepEqual(validateComposition(review),[]);
 const compiled=compileComposition(review);
 assert.equal(compiled.segments.length,12);
 assert.deepEqual(compiled.segments.slice(1).map(s=>s.component),catalog.slice(catalog.findIndex(c=>c.id==='document-journey'),catalog.findIndex(c=>c.id==='recap-wall')+1).map(c=>c.id));
});
