import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,renderScene,validateScene} from '../src/index.js';
const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const html=(s,t)=>renderScene(s,t).html;

test('quota-rebalance keeps the total constant while categories exchange shares',()=>{
 const s=get('quota-rebalance');
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-quota-phase="before"/);
 const moving=html(s,5);assert.match(moving,/data-quota-phase="shifting"/);
 const end=html(s,s.duration);assert.match(end,/data-quota-phase="after"/);
 assert.match(end,/data-quota-total="100"/);
 const vals=[...end.matchAll(/data-segment-index="\d+" data-value="([^"]+)"/g)].map(m=>Number(m[1]));
 assert.equal(vals.reduce((a,b)=>a+b,0),100);
 assert.deepEqual(vals,[33,33,34]);
 const bad=get('quota-rebalance');bad.items[0].after=99;assert.match(validateScene(bad).join(' '),/preserve the same total/);
});

test('veto-gate keeps independent scores visible and reports hard veto',()=>{
 const s=get('veto-gate');
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-veto-gate-verdict="pending"/);
 const end=html(s,s.duration);assert.match(end,/data-veto-gate-verdict="fail"/);
 assert.match(end,/data-score-count="3"/);assert.match(end,/data-gate-triggered="true"/);
 assert.match(html(s,1.2),/data-veto-gate-verdict="pending"/);
 const bad=get('veto-gate');bad.gate.triggered='yes';assert.match(validateScene(bad).join(' '),/gate.triggered must be boolean/);
});

test('durable-workflow retains the completed checkpoint and resumes without redoing it',()=>{
 const s=get('durable-workflow');
 assert.deepEqual(validateScene(s),[]);
 const crash=html(s,5.5);assert.match(crash,/data-workflow-phase="crashed"/);
 assert.equal([...crash.matchAll(/class="va-dw-step"[^>]*data-step-state="retained"/g)].length,2);
 const resume=html(s,7);assert.match(resume,/data-workflow-phase="resuming"/);
 assert.match(resume,/data-checkpoint="2"/);
 const end=html(s,s.duration);assert.match(end,/data-workflow-phase="done"/);assert.match(end,/data-done-count="5"/);
 const bad=get('durable-workflow');bad.checkpoint=5;assert.match(validateScene(bad).join(' '),/checkpoint must be an integer/);
});

test('version-invalidation propagates explicit rerun, regrade and reuse actions',()=>{
 const s=get('version-invalidation');
 assert.deepEqual(validateScene(s),[]);
 const early=html(s,.1);assert.match(early,/data-vi-cursor="-1"/);
 const end=html(s,s.duration);assert.match(end,/data-vi-phase="complete"/);
 assert.match(end,/data-rerun="1" data-regrade="2" data-reuse="1"/);
 assert.equal([...end.matchAll(/data-revealed="true"/g)].length,4);
 const bad=get('version-invalidation');bad.items[0].action='skip';assert.match(validateScene(bad).join(' '),/action must be rerun/);
});

test('memory-lifecycle offloads only non-keep entries when capacity is exceeded',()=>{
 const s=get('memory-lifecycle');
 assert.deepEqual(validateScene(s),[]);
 const before=html(s,0);assert.match(before,/data-memory-phase="before"/);assert.match(before,/data-context-tokens="12600"/);
 const end=html(s,s.duration);assert.match(end,/data-memory-phase="after"/);
 assert.match(end,/data-offloaded-count="2"/);assert.match(end,/data-context-tokens="3800"/);
 assert.match(end,/data-state="stored"/);
 const bad=get('memory-lifecycle');bad.capacity=3000;assert.match(validateScene(bad).join(' '),/capacity must hold every keep/);
});
