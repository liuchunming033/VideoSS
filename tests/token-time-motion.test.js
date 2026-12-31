import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,renderScene,validateScene} from '../src/index.js';

const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const html=(s,t)=>renderScene(s,t).html;

test('token-merge merges adjacent tokens in order and hides future merge rules',()=>{
 const s=get('token-merge');
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 assert.match(start,/data-token-merge-phase="ready"/);
 assert.match(start,/data-token-count="6"/);
 assert.equal([...start.matchAll(/class="va-tm-chip"/g)].length,6);
 assert.doesNotMatch(start,/lowest/);
 const afterFirst=html(s,2.2);
 assert.match(afterFirst,/data-token-merge-step="0"/);
 assert.match(afterFirst,/data-token-count="5"/);
 assert.match(afterFirst,/data-token="lo" data-state="merged"/);
 assert.doesNotMatch(afterFirst,/data-token="l"/);
 const afterSecond=html(s,4.5);
 assert.match(afterSecond,/data-token-merge-step="1"/);
 assert.match(afterSecond,/data-token-count="4"/);
 assert.match(afterSecond,/data-token="we" data-state="merged"/);
 assert.match(afterSecond,/data-token="lo" data-state="kept"/);
 const end=html(s,13);
 assert.match(end,/data-token-merge-phase="done"/);
 assert.match(end,/data-token-count="1"/);
 assert.match(end,/data-token="lowest" data-state="merged"/);
 assert.equal([...end.matchAll(/class="va-tm-chip"/g)].length,1);

 const missing=get('token-merge');
 missing.items[1].from=['x','e'];missing.items[1].to='xe';
 assert.match(validateScene(missing).join(' '),/adjacent/);
 const wrong=get('token-merge');
 wrong.items[0].to='xx';assert.match(validateScene(wrong).join(' '),/must equal from\[0\] \+ from\[1\]/);
 const timing=get('token-merge');
 timing.items[0].enterAt=2;timing.items[1].enterAt=2;
 assert.match(validateScene(timing).join(' '),/strictly increasing/);
});

test('denoise-steps crossfades embedded step images, counts steps and fades the latent grid',()=>{
 const s=get('denoise-steps');
 assert.deepEqual(validateScene(s),[]);
 assert.equal(s.items.every(item=>/^data:image\/jpeg;base64,/.test(item.image)),true);
 const start=html(s,0);
 assert.match(start,/data-denoise-step="0"/);
 assert.match(start,/data-denoise-phase="playing"/);
 assert.match(start,/data-step-count="4"/);
 assert.equal([...start.matchAll(/class="va-dn-img"/g)].length,4);
 assert.match(start,/data-image-index="0" data-state="current"/);
 assert.match(start,/data-grid-cols="8" data-grid-rows="6"/);
 const middle=html(s,5);
 assert.match(middle,/data-image-index="0" data-state="past"/);
 assert.match(middle,/data-image-index="1" data-state="past"/);
 assert.match(middle,/data-image-index="2" data-state="current"/);
 assert.match(middle,/data-image-index="3" data-state="pending"/);
 const end=html(s,10);
 assert.match(end,/data-denoise-phase="done"/);
 assert.match(end,/data-denoise-step="3"/);
 assert.match(end,/data-image-index="3" data-state="current"/);
 assert.equal([...end.matchAll(/class="va-dn-img"[^>]*data-state="current"/g)].length,1);
 assert.equal([...end.matchAll(/class="va-dn-pip"[^>]*data-state="current"/g)].length,1);

 const first=get('denoise-steps');first.items[0].enterAt=1;
 assert.match(validateScene(first).join(' '),/first denoise step/);
 const grid=get('denoise-steps');grid.grid.columns=2;
 assert.match(validateScene(grid).join(' '),/grid requires integer columns 3–12 and rows 3–9/);
 const remote=get('denoise-steps');remote.items[1].image='https://example.com/a.jpg';
 assert.match(validateScene(remote).join(' '),/embedded PNG, JPEG, WebP or GIF/);
});

test('token-heatmap shades signed token scores and reveals tokens in reading order',()=>{
 const s=get('token-heatmap');
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 assert.match(start,/data-token-heatmap-cursor="0"/);
 assert.match(start,/data-revealed-count="1"/);
 assert.equal([...start.matchAll(/class="va-thm-token"/g)].length,12);
 assert.match(start,/data-token-index="10" data-revealed="false" data-polarity="negative" data-heat="0.95"/);
 assert.match(start,/data-token-index="4" data-revealed="false" data-polarity="positive" data-heat="0.9"/);
 const middle=html(s,5);
 assert.match(middle,/data-token-heatmap-cursor="8"/);
 assert.match(middle,/data-revealed-count="9"/);
 assert.match(middle,/data-polarity="negative" data-current-score="-0.12"/);
 const end=html(s,10);
 assert.match(end,/data-token-heatmap-cursor="11"/);
 assert.match(end,/data-revealed-count="12"/);
 assert.equal([...end.matchAll(/data-revealed="true"/g)].length,12);
 assert.match(end,/data-polarity="zero" data-current-score="0"/);
 assert.match(end,/data-token-index="10" data-revealed="true" data-polarity="negative" data-heat="0.95"/);
 const whole=get('token-heatmap');whole.decimals=0;whole.min=-10;whole.max=10;
 assert.match(html(whole,10),/<div class="va-thm-scale-labels"><span>−10<\/span><span>0<\/span><span>\+10<\/span><\/div>/);

 const bad=get('token-heatmap');bad.items[0].value=2;
 assert.match(validateScene(bad).join(' '),/within \[min,max\]/);
 const range=get('token-heatmap');range.min=2;
 assert.match(validateScene(range).join(' '),/min < max/);
 const timing=get('token-heatmap');timing.items[0].enterAt=1;
 assert.match(validateScene(timing).join(' '),/does not use items\[\]\.enterAt|enterAt is not used/);
});

test('wake-cycle-timeline grows alternating run/asleep bands and marks each wake event',()=>{
 const s=get('wake-cycle-timeline');
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 assert.match(start,/data-wake-phase="running"/);
 assert.match(start,/data-wake-count="2"/);
 assert.match(start,/data-run-total="12"/);
 assert.match(start,/data-asleep-total="55"/);
 assert.match(start,/data-wake-index="0" data-segment-state="run" data-phase="current" data-fill="0"/);
 assert.match(start,/data-segment-state="asleep"[^>]*data-phase="pending"/);
 assert.equal([...start.matchAll(/data-wake-flag="\d+" data-revealed="false"/g)].length,2);
 assert.match(start,/0 token/);
 const middle=html(s,5);
 assert.match(middle,/data-wake-index="3" data-segment-state="asleep" data-phase="current"/);
 assert.match(middle,/data-wake-flag="2" data-revealed="true"/);
 const end=html(s,12);
 assert.match(end,/data-wake-phase="done"/);
 assert.match(end,/data-wake-index="4" data-segment-state="run" data-phase="current" data-fill="1"/);
 assert.equal([...end.matchAll(/data-fill="1"/g)].length,5);
 assert.equal([...end.matchAll(/data-wake-flag="\d+" data-revealed="true"/g)].length,2);

 const bad=get('wake-cycle-timeline');bad.items[2].state='asleep';
 assert.match(validateScene(bad).join(' '),/must alternate/);
 const onlyRun=get('wake-cycle-timeline');onlyRun.items.forEach(item=>item.state='run');
 assert.match(validateScene(onlyRun).join(' '),/both run and asleep|must alternate/);
 const tiny=get('wake-cycle-timeline');tiny.items[0].value=0;
 assert.match(validateScene(tiny).join(' '),/finite duration/);
});
