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
test('18 independently registered assets have unique ids and valid examples',()=>{
 assert.equal(catalog.length,18);assert.equal(new Set(catalog.map(c=>c.id)).size,18);
 for(const c of catalog){assert.deepEqual(validateScene(c.example),[],c.id);assert.ok(c.minItems<=c.example.items.length&&c.example.items.length<=c.maxItems)}
});
for(const c of catalog)test('scene '+c.id+' renders deterministic frames in all 3 themes',()=>{
 for(const theme of Object.keys(themes)){
  for(const t of [0,c.example.duration/2,c.example.duration]){
   const a=renderScene(c.example,t,{theme}),b=renderScene(c.example,t,{theme});
   assert.equal(a.html,b.html);assert.match(a.html,/class="va-stage"/);assert.ok(a.timeline.length>0);
   assert.ok(a.timeline.every(e=>e.at>=0&&e.at+e.duration<=c.example.duration+1e-9));
   assert.doesNotMatch(a.html,/NaN|undefined/);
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
 const all=JSON.parse(fs.readFileSync(path.join(root,'examples/all-components.json'),'utf8'));const m=compileComposition(all);assert.equal(m.segments.length,18);for(const s of m.segments){assert.equal(m.renderAt(s.start).sceneIndex,s.index);assert.match(m.renderAt((s.end+s.start)/2).html,/va-stage/)}
});
test('standalone browser bundle exports same API output',()=>{
 const api=vm.runInNewContext(bundle(),{structuredClone});assert.equal(api.catalog.length,18);assert.equal(api.compileComposition(example).renderAt(8).html,compileComposition(example).renderAt(8).html);const page=makePlayer(example);assert.match(page,/window.VideoAssets/);assert.match(page,/seekFrame/);for(const script of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
});
test('generated deliverable scripts parse',()=>{
 for(const filename of ['catalog.html','agent-engineering.html','all-components.html']){
  const h=fs.readFileSync(path.join(root,'dist/library',filename),'utf8');
  const scripts=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);new vm.Script(scripts[0][1]);
 }
});
