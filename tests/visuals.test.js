import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {visualAssets,visualGroups,searchIcons,renderIcon,hasIcon,coverTones,catalog,renderScene,validateScene,compileComposition,renderPoster} from '../src/index.js';
import {bundle} from '../scripts/bundle.js';
test('72 unique original semantic IDs, 8 groups, complete metadata, schema in sync',()=>{
 assert.equal(visualAssets.length,72);assert.equal(visualGroups.length,8);assert.equal(new Set(visualAssets.map(x=>x.id)).size,72);
 const schema=JSON.parse(fs.readFileSync(new URL('../schemas/video-spec.schema.json',import.meta.url),'utf8'));
 assert.deepEqual(schema.$defs.item.properties.icon.enum,visualAssets.map(x=>x.id));
 for(const g of visualGroups)assert.equal(visualAssets.filter(x=>x.group===g.id).length,9);
 for(const x of visualAssets){assert.match(x.id,/^[a-z]+\.[a-z]+$/);assert.ok(x.tags.length>=3);assert.equal(x.origin,'original');assert.ok(hasIcon(x.id))}
});
test('lexical retrieval resolves bilingual concepts and filter; no fabricated match',()=>{
 assert.equal(searchIcons('knowledge.fact')[0].id,'knowledge.fact');
 assert.equal(searchIcons('RAG')[0].id,'ai.rag');
 assert.equal(searchIcons('知识技能',{group:'knowledge'})[0].id,'knowledge.skill');
 assert.equal(searchIcons('质量门禁')[0].id,'quality.gate');
 assert.equal(searchIcons('不存在的概念xyz').length,0);assert.equal(searchIcons('',{group:'ai'}).length,9);
});
test('every original icon renders deterministic safe SVG in four palettes',()=>{
 for(const x of visualAssets)for(const tone of Object.keys(coverTones)){
  const svg=renderIcon(x.id,{tone});
  assert.match(svg,/viewBox="0 0 64 64"/);
  assert.ok(svg.includes('data-icon="'+x.id+'"'));
  assert.equal(svg,renderIcon(x.id,{tone}));assert.doesNotMatch(svg,/<script|onload=|foreignObject|https?:\/\/(?!www.w3.org)|NaN|undefined/);
 }
 assert.notEqual(renderIcon('quality.metric',{tone:'research'}),renderIcon('quality.metric',{tone:'insight'}));
 assert.throws(()=>renderIcon('bad'));assert.throws(()=>renderIcon('ai.model',{size:-1}));assert.throws(()=>renderIcon('ai.model',{tone:'raw'}));
});
test('all registered scenes render registered inline icons and reject unknown IDs',()=>{
 for(const c of catalog){const s=structuredClone(c.example);s.items.forEach(x=>x.icon='quality.verification');
  assert.deepEqual(validateScene(s),[]);
  const h=renderScene(s,s.duration).html;assert.ok(h.includes('data-icon="quality.verification"'),s.component);
  s.items[0].icon='unknown';assert.ok(validateScene(s).some(e=>e.includes('.icon')));
 }
});
test('new cover uses icons in shared SVG at all ratios and identical video frame zero',()=>{
 const s=JSON.parse(fs.readFileSync(new URL('../examples/semantic-visuals.json',import.meta.url),'utf8'));
 for(const ratio of ['3:4','9:16','16:9'])assert.ok(renderPoster(s,{ratio}).svg.includes('data-icon="knowledge.fact"'));
 const m=compileComposition(s);assert.ok(m.renderFrame(0).html.includes(renderPoster(s,{ratio:'16:9'}).svg));
 assert.ok(m.renderAt(15).html.includes('data-icon="knowledge.skill"'));
});
test('offline bundle exposes search and render; generated studio script parses',()=>{
 const api=vm.runInNewContext(bundle(),{structuredClone});
 assert.equal(api.visualAssets.length,72);assert.equal(api.searchIcons('knowledge.fact')[0].id,'knowledge.fact');
 assert.ok(api.renderIcon('knowledge.fact').includes('data-icon="knowledge.fact"'));
 const html=fs.readFileSync(new URL('../dist/library/visual-studio.html',import.meta.url),'utf8');
 for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(s[1]);
});
