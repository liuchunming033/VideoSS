import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,renderScene,validateScene} from '../src/index.js';

const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const html=(s,t)=>renderScene(s,t).html;

test('equation-steps keeps prior lines and switches the active derivation and glossary',()=>{
 const s=get('equation-steps');
 const first=html(s,0),later=html(s,7.3);
 assert.match(first,/data-step-index="0"/);assert.match(first,/class="va-equation-formula"/);
 assert.match(later,/class="va-equation-past"/);assert.match(later,/Σxᵢ² − nμ²/);
 assert.match(later,/data-step-index="3"/);
 assert.match(later,/class="va-equation-var" data-var-index="1" data-active="true"/);
 s.items[1].enterAt=0;assert.match(validateScene(s).join(' '),/strictly increasing/);
 const injected=get('equation-steps');injected.items[0].text='<script>alert(1)</script>';assert.match(html(injected,0),/&lt;script&gt;/);
});

test('data-funnel preserves exact stage counts and derived retention without increasing totals',()=>{
 const s=get('data-funnel');
 assert.doesNotMatch(html(s,0),/820,000/);
 const end=html(s,12);
 assert.match(end,/1,000,000/);assert.match(end,/438,000/);
 assert.match(end,/data-funnel-index="3" data-state="current" data-value="438000" data-retention="43.8" data-reduction="166000"/);
 s.items[2].value=s.items[1].value+1;assert.match(validateScene(s).join(' '),/must not increase/);
 s.items[1].value=1.5;assert.match(validateScene(s).join(' '),/integer/);
});

test('frame-transform reveals before, wipes to after and overlays bounded regions',()=>{
 const s=get('frame-transform');
 assert.match(html(s,0),/data-phase="before"/);
 const wipe=html(s,5);assert.match(wipe,/data-phase="wipe"/);assert.match(wipe,/clip-path:inset/);
 const end=html(s,12);assert.match(end,/data-phase="after"/);assert.match(end,/data-focus-visible="3"/);
 assert.match(end,/class="va-transform-region"/);
 s.wipeDirection='sideways';assert.match(validateScene(s).join(' '),/wipeDirection/);
 s.focusRegions[0].x=.9;assert.match(validateScene(s).join(' '),/must fit inside/);
 s.items[0].image='https://example.invalid/unsafe.png';assert.match(validateScene(s).join(' '),/embedded PNG/);
});

test('deadline-race uses a shared simulated clock and distinguishes on-time from late',()=>{
 const s=get('deadline-race');
 assert.match(html(s,0),/data-clock="0"/);assert.match(html(s,0),/data-status="running"/);
 const end=html(s,12);
 assert.match(end,/data-phase="settled"/);assert.match(end,/data-deadline-reached="true"/);
 assert.deepEqual([...end.matchAll(/class="va-enter va-deadline-row"[^>]*data-status="([^"]+)"/g)].map(m=>m[1]),['late','ontime','ontime','late']);
 s.deadline=-1;assert.match(validateScene(s).join(' '),/deadline must be/);
 s.deadline=8;s.items[1].enterAt=0;
 assert.match(validateScene(s).join(' '),/strictly increasing/);
});

test('duplicate-fold groups equal keys, collapses only non-canonical rows, and reports totals',()=>{
 const s=get('duplicate-fold');
 const end=html(s,12);
 assert.match(end,/data-phase="folded" data-before="6" data-after="3" data-duplicates="3"/);
 assert.equal([...end.matchAll(/data-canonical="true"/g)].length,3);
 assert.match(html(s,4),/data-phase="match"/);
 assert.match(html(s,1),/data-phase="scan"/);
 s.items[1].value=s.items[0].value;s.items[4].value=s.items[0].value;
 assert.equal([...html(s,12).matchAll(/data-canonical="true"/g)].length,2);
 s.items[1].title=s.items[0].title;assert.match(validateScene(s).join(' '),/titles must be unique/);
 s.items[0].value='';assert.match(validateScene(s).join(' '),/\.value/);
});

test('annotated-figure links revealed anchors and cards while keeping the source image embedded',()=>{
 const s=get('annotated-figure');
 assert.match(html(s,0),/data-annotated-phase="idle"/);
 const end=html(s,12);
 assert.match(end,/data-annotated-phase="complete"/);assert.match(end,/data-annotated-revealed="4"/);
 assert.equal([...end.matchAll(/class="va-annotated-leader"/g)].length,4);
 assert.match(end,/src="data:image\/png;base64,/);
 s.items[1].x=1.2;assert.match(validateScene(s).join(' '),/requires normalized x and y/);
 s.items[1].x=.5;s.image='https://example.invalid/unsafe.png';assert.match(validateScene(s).join(' '),/offline PNG/);
});

test('bars can compare signed differences and log-scale magnitudes without changing percent mode',()=>{
 const s=get('bars');
 s.barsMode='delta';s.baseline=50;s.unit='%';s.items=[{title:'基线',value:50},{title:'优化后',value:58},{title:'退化',value:43}];
 assert.deepEqual(validateScene(s),[]);
 const out=html(s,5);
 assert.match(out,/data-bars-mode="delta"/);assert.match(out,/data-delta="\+8"/);assert.match(out,/data-delta="−7"/);
 assert.match(out,/data-delta="0" data-sign="zero"/);
 s.barsMode='log';delete s.baseline;s.unit='条';s.items=[{title:'一档',value:1200},{title:'二档',value:120000},{title:'三档',value:12000000}];
 assert.deepEqual(validateScene(s),[]);
 const log=html(s,5);
 assert.match(log,/data-log-width="43.50"/);assert.match(log,/12,000,000条/);assert.match(log,/对数刻度/);
 s.items[0].value=0;assert.match(validateScene(s).join(' '),/positive number/);
 s.barsMode='delta';delete s.baseline;assert.match(validateScene(s).join(' '),/require a finite baseline/);
});

test('loop stateFlow reuses fixed weights while walking through successive hidden states',()=>{
 const s=get('loop');delete s.loopControl;
 s.stateFlow={fixedWeight:'同一组权重 θ',inputLabel:'输入 x'};
 s.items=[{title:'h₁ = fθ(x)',text:'读取输入'},{title:'h₂ = fθ(h₁)',text:'再次更新'},{title:'h₃ = fθ(h₂)',text:'输出前状态'}];
 assert.deepEqual(validateScene(s),[]);
 assert.match(html(s,0),/data-state-active="0"/);
 assert.match(html(s,6),/data-state-active="1"/);
 assert.match(html(s,10),/data-state-active="2"/);
 const out=html(s,10);
 assert.match(out,/固定模型参数/);assert.match(out,/同一组权重 θ/);assert.match(out,/↻ 复用/);
 assert.equal([...out.matchAll(/data-state="past"/g)].length,2);
 s.loopControl={};assert.match(validateScene(s).join(' '),/cannot be combined/);
 delete s.loopControl;delete s.stateFlow.fixedWeight;assert.match(validateScene(s).join(' '),/fixedWeight/);
});
