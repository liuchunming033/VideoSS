import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,renderScene,validateScene} from '../src/index.js';
const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const html=(s,t)=>renderScene(s,t).html;

test('causal-attention reveals a lower-triangular mask and current-query weights row by row',()=>{
 const s=get('causal-attention');
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 assert.match(start,/data-causal-attention-phase="waiting"/);
 assert.match(start,/data-sequence-length="5" data-masked-cells="10"/);
 assert.equal([...start.matchAll(/class="va-ca-cell masked"/g)].length,10);
 const mid=html(s,5.4);
 assert.match(mid,/data-causal-attention-phase="attending" data-attention-row="2"/);
 assert.equal([...mid.matchAll(/data-attention-row="2"[^>]*data-current="true"/g)].length,3);
 const end=html(s,s.duration);
 assert.match(end,/data-causal-attention-phase="complete" data-attention-row="4"/);
 assert.match(end,/data-attention-row="4" data-attention-col="0" data-attention-weight="5"/);
 assert.match(end,/data-key-weight="36"/);
 assert.equal([...end.matchAll(/class="va-ca-cell masked"/g)].length,10);
 const icons=structuredClone(s);icons.items.forEach(x=>x.icon='quality.verification');
 assert.ok(html(icons,5).includes('data-icon="quality.verification"'));
});

test('embedding-space carries identities from ids through vectors into a similarity map',()=>{
 const s=get('embedding-space');
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-embedding-phase="lookup" data-focus-index="0" data-token-count="4" data-visible-count="0"/);
 const mid=html(s,6);
 assert.match(mid,/data-focus-index="1"/);
 assert.match(mid,/data-visible-count="2"/);
 assert.match(mid,/data-edge-count="1"/);
 assert.match(mid,/data-active-edges="1"/);
 assert.match(mid,/cos 0.98/);
 const end=html(s,s.duration);
 assert.match(end,/data-embedding-phase="complete" data-focus-index="3" data-token-count="4" data-visible-count="4" data-edge-count="2"/);
 assert.match(end,/data-active-edges="1"/);
 assert.equal([...end.matchAll(/data-vector-index="\d+"/g)].length,4);
 assert.match(end,/data-vector-value="0.18"/);
 assert.equal(html(s,s.duration),end);
});

test('causal-attention and embedding-space reject malformed weights and vectors',()=>{
 const badWeights=get('causal-attention');badWeights.weights[2]=[50,30];assert.match(validateScene(badWeights).join(' '),/weights\[2\] must contain 3/);
 const badSum=get('causal-attention');badSum.weights[1]=[10,20];assert.match(validateScene(badSum).join(' '),/must sum to 100/);
 const badRows=get('causal-attention');badRows.rowAt=[4,3,5,6,7];assert.match(validateScene(badRows).join(' '),/strictly increasing/);
 const badLayer=get('causal-attention');badLayer.layer=7;assert.match(validateScene(badLayer).join(' '),/layer cannot exceed layers/);
 const badVector=get('embedding-space');badVector.items[0].vector=[1,2];assert.match(validateScene(badVector).join(' '),/vector requires 3–8/);
 const badXY=get('embedding-space');delete badXY.items[0].y;assert.match(validateScene(badXY).join(' '),/needs both x and y/);
 const badThreshold=get('embedding-space');badThreshold.threshold=2;assert.match(validateScene(badThreshold).join(' '),/threshold must be between -1 and 1/);
});
