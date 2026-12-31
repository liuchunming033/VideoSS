import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {catalog,renderScene,validateScene,validateComposition} from '../src/index.js';
import {root} from '../scripts/bundle.js';
import {makePlayer} from '../scripts/player-template.js';

const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const html=(s,t)=>renderScene(s,t).html;

test('threshold-range sweeps markers onto one shared axis and classifies inside or outside the interval',()=>{
 const s=get('threshold-range');
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-threshold-phase="revealing"/);
 const end=html(s,12);
 assert.match(end,/data-threshold-phase="complete"/);
 assert.equal([...end.matchAll(/class="va-threshold-marker"/g)].length,3);
 assert.match(end,/data-marker-index="0"[^>]*data-value="0.2"[^>]*data-in-range="false"/);
 assert.match(end,/data-marker-index="1"[^>]*data-value="1"[^>]*data-in-range="true"/);
 assert.match(end,/data-marker-index="2"[^>]*data-value="2.8"[^>]*data-in-range="false"/);
 s.interval.to=-1;assert.match(validateScene(s).join(' '),/interval requires/);
 s.interval.to=2;s.items[0].value=4;assert.match(validateScene(s).join(' '),/within \[min,max\]/);
});

test('parameter-dials moves each needle from min to target while preserving final readings',()=>{
 const s=get('parameter-dials');
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-phase="pending"/);
 assert.match(html(s,0),/data-dial-index="0"[^>]*data-angle="-125"/);
 const mid=html(s,6);assert.match(mid,/data-phase="sweeping"/);
 assert.match(mid,/data-dial-index="2"[^>]*data-state="settled"[^>]*data-angle="75"/);
 const end=html(s,12);
 assert.match(end,/data-phase="settled"/);
 assert.equal([...end.matchAll(/data-state="settled"/g)].length>=4,true);
 assert.match(end,/data-dial-index="3"[^>]*data-value="14"[^>]*data-angle="-8.33"/);
 s.items[0].value=2;assert.match(validateScene(s).join(' '),/within \[min,max\]/);
 s.items[0].value=.5;s.items[1].min=1;s.items[1].max=1;assert.match(validateScene(s).join(' '),/min < max/);
});

test('evidence-gap-matrix scans sources and rows, revealing cells and keeping a status ledger',()=>{
 const s=get('evidence-gap-matrix');
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-gap-phase="scan"/);
 assert.match(html(s,0),/data-status-counts="7,5,2,1"/);
 const mid=html(s,6);assert.match(mid,/data-gap-phase="scan"/);
 assert.match(mid,/data-row-index="0"[^>]*data-status="reported"[^>]*data-revealed="true"/);
 const end=html(s,12);
 assert.match(end,/data-gap-phase="done"/);
 assert.equal([...end.matchAll(/data-revealed="true"/g)].length,15);
 assert.match(end,/data-row-index="4" data-col-index="2" data-status="na" data-revealed="true"/);
 s.sources.push(s.sources[0]);assert.match(validateScene(s).join(' '),/sources must be unique/);
 s.sources.pop();s.items[0].cells.pop();assert.match(validateScene(s).join(' '),/one reported/);
 s.items[0].cells.push('??');assert.match(validateScene(s).join(' '),/reported, absent/);
});

test('backprop-span separates forward coverage from gradient coverage and freezes earlier layers',()=>{
 const s=get('backprop-span');
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-backprop-phase="idle"/);
 const forward=html(s,6);
 assert.match(forward,/data-backprop-phase="forward"/);
 assert.equal([...forward.matchAll(/data-forward="1"/g)].length,6);
 assert.equal([...forward.matchAll(/data-gradient="1"/g)].length,0);
 const end=html(s,12);
 assert.match(end,/data-backprop-phase="settled"/);
 assert.match(end,/data-gradient-start="1"/);
 assert.match(end,/data-layer-index="0" data-forward="1" data-gradient="0" data-state="frozen"/);
 assert.equal([...end.matchAll(/data-gradient="1"/g)].length,5);
 assert.equal([...end.matchAll(/data-gradient="0"/g)].length,1);
 s.gradientStart=6;assert.match(validateScene(s).join(' '),/gradientStart/);
 s.gradientStart=1;s.items[0].enterAt=0;assert.match(validateScene(s).join(' '),/does not use items/);
});

test('chapter navigation is opt-in player chrome, validated at the composition level',()=>{
 const spec=JSON.parse(fs.readFileSync(path.join(root,'examples/visual-storytelling-motion.json'),'utf8'));
 assert.equal('chapterNav' in spec,false);
 assert.equal(validateComposition(spec).length,0);
 const enabled={...spec,chapterNav:true};
 assert.deepEqual(validateComposition(enabled),[]);
 assert.match(validateComposition({...spec,chapterNav:'yes'}).join(' '),/chapterNav must be boolean/);
 const page=makePlayer(enabled);
 assert.match(page,/id="chapter-nav"/);assert.match(page,/data\.chapterNav===true/);
 assert.match(page,/"chapterNav":true/);
 const script=page.match(/<script>([\s\S]*?)<\/script>/)[1];
 new vm.Script(script);
 assert.doesNotMatch(makePlayer(spec),/"chapterNav":true/);
});
