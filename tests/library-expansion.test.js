import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catalog,renderScene,validateScene} from '../src/index.js';

const p2='receding-plan prompt-patch bootstrap-ci streaming-draft video-patches cross-frame-attention filmstrip-review merge-versions command-files weight-inspect speculative-decode event-metric-matrix sampling-loop queue-batch graph-explore trajectory-filter'.split(' ');
const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const render=(s,t)=>renderScene(s,t).html;

test('all 16 new P2 components validate, progress over time and keep item icons',()=>{
 for(const id of p2){
  const s=get(id);assert.deepEqual(validateScene(s),[],id);
  const a=render(s,0),b=render(s,s.duration*.55),c=render(s,s.duration);
  assert.match(a,new RegExp('data-component="'+id+'"'),id);
  assert.match(a,/va-stage/);
  assert.notEqual(a,b,id+' should change during the scene');
  assert.ok(a!==c||b!==c,id+' should have a visible final state');
  assert.doesNotMatch(a+'\n'+b+'\n'+c,/\bundefined\b|\bNaN\b/,id);
  const icon=get(id);icon.items.forEach(x=>{if(x&&typeof x==='object')x.icon='quality.verification'});
  const withIcon=render(icon,icon.duration*.55);
  assert.ok(withIcon.includes('data-icon="quality.verification"'),id+' should render a registered item icon');
 }
});

test('all 23 existing components accept an opt-in extension layer without changing their base',()=>{
 const spec=JSON.parse(fs.readFileSync(new URL('../examples/all-additions.json',import.meta.url),'utf8'));
 const scenes=spec.scenes.filter(s=>s.extension);
 assert.equal(scenes.length,23);
 const components=new Set(scenes.map(s=>s.component));
 assert.equal(components.size,23);
 for(const s of scenes){
  assert.deepEqual(validateScene(s),[],s.component);
  const base=structuredClone(s);delete base.extension;
  const decorated=render(s,s.duration*.55),plain=render(base,s.duration*.55);
  assert.ok(decorated.includes('va-extension-layout'),s.component);
  assert.ok(decorated.includes('data-ext-type'),s.component);
  assert.ok(decorated.includes(plain.split('<div class="va-extension-layout">')[0].split('</style>').pop().slice(0,80)),s.component+' should keep the base render');
  assert.doesNotMatch(decorated,/\bundefined\b|\bNaN\b/,s.component);
  assert.notEqual(render(s,0),decorated,s.component+' extension should progress');
 }
});

test('extension and recipe example compositions are complete and valid',()=>{
 const additions=JSON.parse(fs.readFileSync(new URL('../examples/all-additions.json',import.meta.url),'utf8'));
 const recipes=JSON.parse(fs.readFileSync(new URL('../examples/combination-recipes.json',import.meta.url),'utf8'));
 assert.equal(additions.scenes.filter(s=>!s.extension).length,25);
 assert.equal(recipes.scenes.length,27);
 for(const s of additions.scenes)assert.deepEqual(validateScene(s),[],s.id);
 for(const s of recipes.scenes)assert.deepEqual(validateScene(s),[],s.id);
 const recipeIds=['shadow-mode','program-evolution','eval-tamper','judge-endstate','context-pressure','sampling-scale','stop-hook-rework','candidate-choice','token-probability'];
 for(const id of recipeIds)assert.ok(recipes.scenes.some(s=>s.id.startsWith(id+'-')),id);
});
