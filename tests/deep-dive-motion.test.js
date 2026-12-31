import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,renderScene,validateScene} from '../src/index.js';

const example=id=>structuredClone(catalog.find(c=>c.id===id).example);

test('architecture focus keeps the same topology at overview, focus and return',()=>{
 const s=example('architecture-focus');
 const frames=[0,3.8,8,16].map(t=>renderScene(s,t));
 assert.match(frames[0].html,/data-architecture-phase="overview"/);
 assert.match(frames[1].html,/data-architecture-phase="focus"/);
 assert.match(frames[3].html,/data-architecture-phase="return"/);
 for(const f of frames)assert.equal([...f.html.matchAll(/data-architecture-node="\d+"/g)].length,s.items.length);
 s.links.push({...s.links[0]});assert.match(validateScene(s).join(' '),/duplicates/);
 s.links[0].to=99;assert.match(validateScene(s).join(' '),/valid from\/to/);
});

test('content retention reveals facts without leaking future values and validates pinned facts',()=>{
 const s=example('content-retention');
 assert.doesNotMatch(renderScene(s,0).html,/暂停支付服务/);
 assert.match(renderScene(s,4).html,/暂停支付服务/);
 assert.match(renderScene(s,8).html,/恢复后更新公告/);
 assert.deepEqual(renderScene(s,0).timeline.map(e=>e.at),[0,4,8]);
 s.items[0].history[0]={status:'lost'};assert.match(validateScene(s).join(' '),/pinned facts must be kept/);
 s.items[0].history.pop();assert.match(validateScene(s).join(' '),/one state per round/);
});

test('versioned matrix holds case slots and distinguishes fixes from regressions',()=>{
 const s=example('test-matrix');
 for(const [i,total] of [11,19,27,40,49].entries()){
  const html=renderScene(s,i*3).html;
  assert.equal([...html.matchAll(/data-case-index="\d+"/g)].length,50);
  assert.match(html,new RegExp(`data-active-version="${i}"`));
  assert.deepEqual([...html.matchAll(/data-pass-count="(\d+)"/g)].map(m=>+m[1]).at(-1),total);
 }
 assert.match(renderScene(s,9).html,/data-regressed-count="1"/);
 s.items[0].results.pop();assert.match(validateScene(s).join(' '),/one pass, fail or pending state per version/);
 s.focusIndex=50;assert.match(validateScene(s).join(' '),/test case/);
});
