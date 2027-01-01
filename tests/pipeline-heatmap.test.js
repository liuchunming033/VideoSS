import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,renderScene,validateScene,compileComposition} from '../src/index.js';
const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const html=(s,t)=>renderScene(s,t).html;

test('layer-pipeline flows samples through layers deterministically and reveals callouts on cue',()=>{
 const s=get('layer-pipeline');
 assert.deepEqual(validateScene(s),[]);
 assert.equal(html(s,3.3),html(s,3.3));
 assert.match(html(s,0),/data-callouts-visible="0"/);
 assert.match(html(s,2.6),/data-callouts-visible="1"/);
 const end=html(s,s.duration);
 assert.match(end,/data-callouts-visible="3"/);assert.match(end,/data-escalation="true"/);
 assert.match(end,/示意流量/);
 const outs=[0,4,8].map(t=>Number(html(s,t).match(/data-count-out="(\d+)"/)[1]));
 assert.ok(outs[0]<outs[1]&&outs[1]<outs[2],'completed count grows with time');
 assert.deepEqual(renderScene(s,s.duration).timeline.map(e=>e.at),[.2,2,4.5,7]);
 const focused={...get('layer-pipeline'),focus:1};
 assert.match(html(focused,1),/data-layer-index="1" data-layer-state="focus"/);
 assert.match(html(focused,1),/data-layer-index="0" data-layer-state="dim"/);
});

test('layer-pipeline rejects ambiguous routing, timing and unknown fields',()=>{
 const two=get('layer-pipeline');two.items[0].divert='escalate';assert.match(validateScene(two).join(' '),/at most one escalate/);
 const last=get('layer-pipeline');last.items[2].divert='reject';assert.match(validateScene(last).join(' '),/last item is the review layer/);
 const order=get('layer-pipeline');order.callouts[1].at=1;assert.match(validateScene(order).join(' '),/strictly increasing/);
 const tray=get('layer-pipeline');tray.callouts[0].place='tray';tray.callouts[0].target=1;assert.match(validateScene(tray).join(' '),/reject layer target/);
 const share=get('layer-pipeline');share.items[2].share=.3;assert.match(validateScene(share).join(' '),/requires divert/);
 const enter=get('layer-pipeline');enter.items[0].enterAt=1;assert.match(validateScene(enter).join(' '),/does not use items\[\]\.enterAt/);
 const unknown=get('layer-pipeline');unknown.items[0].color='red';assert.match(validateScene(unknown).join(' '),/unknown layer-pipeline field/);
 const esc=get('layer-pipeline');esc.callouts=[{target:0,text:'<script>',at:1}];assert.doesNotMatch(html(esc,esc.duration),/<script>/);
});

test('score-heatmap fills columns on cue, dims strong cells and marks weak cells',()=>{
 const s=get('score-heatmap');
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-filled="0"/);
 assert.match(html(s,1.3),/data-filled="4"/);
 const end=html(s,s.duration);
 assert.match(end,/data-filled="12"/);assert.match(end,/data-weak-focus="true"/);assert.match(end,/data-marks-visible="2"/);
 assert.match(end,/data-row="1" data-col="1" data-score="2" data-marked="true"/);
 assert.match(end,/data-row="2" data-col="2" data-score="none"/);
 assert.deepEqual(renderScene(s,0).timeline.map(e=>e.at),[.6,1.6,2.6,5,6.5,8.3]);
});

test('score-heatmap validates scale, shape and cue order',()=>{
 const range=get('score-heatmap');range.items[0].scores[0]=9;assert.match(validateScene(range).join(' '),/within the scale/);
 const shape=get('score-heatmap');shape.items[0].scores.pop();assert.match(validateScene(shape).join(' '),/one entry per column/);
 const cols=get('score-heatmap');cols.columnAt=[2,1,3];assert.match(validateScene(cols).join(' '),/strictly increasing/);
 const cell=get('score-heatmap');cell.highlights[0].row=9;assert.match(validateScene(cell).join(' '),/existing cell/);
 const tone=get('score-heatmap');tone.highlights[0].tone='red';assert.match(validateScene(tone).join(' '),/weak or watch/);
 const scale=get('score-heatmap');scale.scale={min:0,max:100};assert.match(validateScene(scale).join(' '),/span ≤ 10/);
 const ten={...get('score-heatmap'),scale:{min:0,max:10},items:[{title:'A',scores:[0,10,7]},{title:'B',scores:[3,null,8]}],highlights:undefined,weakFocus:undefined};
 delete ten.highlights;delete ten.weakFocus;assert.deepEqual(validateScene(ten),[]);
 assert.ok(compileComposition({schemaVersion:'1.0',title:'t',theme:'editorial',fps:30,scenes:[ten]}).duration>0);
});
