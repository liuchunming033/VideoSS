import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {coverTones,coverTemplates,renderPoster,compileComposition,renderScene,catalog} from '../src/index.js';
const example=JSON.parse(fs.readFileSync(new URL('../examples/software3.0.json',import.meta.url),'utf8'));
for(const [tone,[accent,pale,gold]] of Object.entries(coverTones)){
 test('editorial body inherits the '+tone+' cover palette and masthead',()=>{
  const spec=structuredClone(example);
  spec.scenes[0].poster.tone=tone;
  const cover=renderPoster(spec,{ratio:'16:9'}).svg;
  const movie=compileComposition(spec);
  assert.ok(movie.renderFrame(0).html.includes(cover));
  for(const scene of movie.segments.slice(1)){
   const html=movie.renderAt(scene.end-.001).html;
   assert.ok(html.includes('--va-paper:#f6f3e9'));
   assert.ok(html.includes('--va-ink:#222a27'));
   assert.ok(html.includes('--va-accent:'+accent));
   assert.ok(html.includes('--va-soft:'+pale));
   assert.ok(html.includes('--va-highlight:'+gold));
   assert.ok(html.includes('行业研究')&&html.includes('AI 工程笔记'));
  }
 });
}
test('default template palette is inherited, explicit clean and night remain opt-outs',()=>{
 const spec=structuredClone(example);delete spec.scenes[0].poster.tone;
 assert.ok(compileComposition(spec).renderAt(10).html.includes('--va-accent:'+coverTones[coverTemplates.insight.tone][0]));
 for(const theme of ['clean','night']){
  spec.theme=theme;
  const html=compileComposition(spec).renderAt(10).html;
  assert.ok(html.includes('data-theme="'+theme+'"'));
  assert.ok(!html.includes('--va-accent:'+coverTones.insight[0]));
 }
});
test('all 18 scenes render standalone in default research editorial theme',()=>{
 for(const c of catalog){
  const f=renderScene(c.example,c.example.duration,{theme:'editorial'});
  assert.ok(f.html.includes('--va-accent:'+coverTones.research[0]));
 }
});
