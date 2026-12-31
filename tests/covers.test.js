import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderPoster,coverTemplates,coverRatios,compileComposition,validateComposition} from '../src/index.js';
const load=name=>JSON.parse(fs.readFileSync(new URL('../examples/'+name+'.json',import.meta.url),'utf8'));
for(const template of Object.keys(coverTemplates)){
 test('editorial cover '+template+' supports all three ratios and matches first frame',()=>{
  const spec=load('covers/'+template);
  spec.scenes[0].poster.footer='Legacy footer label';
  assert.deepEqual(validateComposition(spec),[]);
  for(const [ratio,[w,h]] of Object.entries(coverRatios)){
   const poster=renderPoster(spec,{ratio});
   assert.equal(poster.width,w);assert.equal(poster.height,h);
   assert.ok(poster.svg.includes('viewBox="0 0 '+w+' '+h+'"'));
   assert.equal(poster.svg,renderPoster(spec,{ratio}).svg);
   assert.doesNotMatch(poster.svg,/Legacy footer label|AI \/ TECH/);
   assert.ok(!poster.svg.includes(' '+(h-109)+' L'));
  }
  const movie=compileComposition(spec);
  assert.ok(movie.renderFrame(0).html.includes(renderPoster(spec,{ratio:'16:9'}).svg));
  assert.equal(movie.renderFrame(0).html,movie.renderAt(2).html);
 });
}
test('cover validation catches unsupported values and motion',()=>{
 const s=load('software3.0');
 assert.throws(()=>renderPoster(s,{ratio:'4:5'}),/aspect ratio/);
 for(const update of [{template:'bad'},{items:[]},{poster:{tone:'bad'}},{poster:{aspectRatios:['4:5']}},{animations:[{at:0}]}]){
  const x=structuredClone(s);Object.assign(x.scenes[0],update);
  assert.ok(validateComposition(x).length);assert.throws(()=>renderPoster(x));
 }
 const x=structuredClone(s);x.scenes.shift();assert.throws(()=>renderPoster(x),/first scene/);
});
test('cover escapes untrusted title and keywords',()=>{
 const s=load('software3.0');s.scenes[0].title='<script>';s.scenes[0].poster.keywords=['<img>'];
 const {svg}=renderPoster(s);assert.doesNotMatch(svg,/<script>|<img>/);assert.match(svg,/&lt;script&gt;/);
});
test('unified example is 39 seconds with four-second cover hold',()=>{
 const m=compileComposition(load('software3.0'));
 assert.equal(m.duration,39);assert.equal(m.renderFrame(119).sceneIndex,0);assert.equal(m.renderFrame(120).sceneIndex,1);
});
