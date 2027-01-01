import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,renderScene,validateScene} from '../src/index.js';

const get=id=>structuredClone(catalog.find(c=>c.id===id).example);
const html=(s,t)=>renderScene(s,t).html;

test('prefix-cache reuses the stable prefix and recomputes the changed suffix',()=>{
 const s=get('prefix-cache');
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 assert.match(start,/data-prefix-cache-phase="ready"/);
 assert.match(start,/data-hit-count="4" data-recompute-count="0"/);
 assert.equal([...start.matchAll(/class="va-pc-block"/g)].length,4);
 const first=html(s,2.2);
 assert.match(first,/data-prefix-cache-phase="recomputing" data-change-index="0" data-change-mode="append"/);
 assert.match(first,/data-hit-count="4" data-recompute-count="1"/);
 assert.match(first,/data-block-index="4" data-block-state="recompute" data-diff="new"/);
 const afterFirst=html(s,4.2);
 assert.match(afterFirst,/data-prefix-cache-phase="settled" data-change-index="0"/);
 assert.match(afterFirst,/data-hit-count="4" data-recompute-count="1"/);
 assert.equal([...afterFirst.matchAll(/class="va-pc-block"[^>]*data-block-state="hit"/g)].length,5);
 const second=html(s,6.3);
 assert.match(second,/data-prefix-cache-phase="recomputing" data-change-index="1" data-change-mode="insert"/);
 assert.match(second,/data-hit-count="1" data-recompute-count="5"/);
 assert.match(second,/data-block-index="1" data-block-state="recompute" data-diff="new"/);
 const end=html(s,12);
 assert.match(end,/data-prefix-cache-phase="settled" data-change-index="1"/);
 assert.equal([...end.matchAll(/class="va-pc-block"/g)].length,6);

 const badIndex=get('prefix-cache');badIndex.changes[1].index=99;
 assert.match(validateScene(badIndex).join(' '),/insert within the current sequence/);
 const appendIndex=get('prefix-cache');appendIndex.changes[0].index=1;
 assert.match(validateScene(appendIndex).join(' '),/not used for append/);
 const timing=get('prefix-cache');timing.changes[0].at=5;timing.changes[1].at=5;
 assert.match(validateScene(timing).join(' '),/strictly increasing/);
 const replace=get('prefix-cache');replace.changes=[{mode:'replace',index:2,title:'改写工具清单',text:'只读工具'},{mode:'append',title:'新问题'}];
 assert.deepEqual(validateScene(replace),[]);
 assert.match(html(replace,4.2),/data-block-index="2"[^>]*data-diff="changed"/);
});

test('observation-masking truncates head and tail and keeps the omitted count',()=>{
 const s=get('observation-masking');
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 const root=start.slice(start.indexOf('</style>')+8);
 assert.match(root,/data-masking-mode="truncate"/);
 assert.match(root,/data-folded="false"/);
 assert.match(root,/data-truncate-count="2"/);
 const omitted=s.items.filter(x=>x.truncate).reduce((sum,x)=>sum+Math.max(0,Array.from(x.text).length-s.headChars-s.tailChars),0);
 const end=html(s,10);
 const endRoot=end.slice(end.indexOf('</style>')+8);
 assert.match(endRoot,/data-folded="true"/);
 assert.match(endRoot,/data-fold-progress="1"/);
 assert.match(endRoot,new RegExp('data-omitted-total="'+omitted+'"'));
 assert.equal([...endRoot.matchAll(/data-state="compact"/g)].length,2);
 assert.match(endRoot,/中段 \d+ 字已省略/);
 assert.match(endRoot,/中间内容已省略/);

 const short=get('observation-masking');short.items[1].text='太短';
 assert.match(validateScene(short).join(' '),/too short to truncate/);
 const noTruncate=get('observation-masking');noTruncate.items.forEach(x=>delete x.truncate);
 assert.match(validateScene(noTruncate).join(' '),/truncate mode requires/);
 const badHead=get('observation-masking');badHead.headChars=3;
 assert.match(validateScene(badHead).join(' '),/headChars must be an integer from 4 to 80/);
});

test('observation-masking roles mode keeps masked rows in place for the viewer who cannot see them',()=>{
 const s={component:'observation-masking',id:'roles-demo',title:'两个视角看同一批观察',duration:8,mode:'roles',views:['Agent','评测者'],items:[
  {title:'工具返回',text:'只有 Agent 看到的工具输出。',visible:'first'},
  {title:'用户消息',text:'双方都可以看到的输入。',visible:'both'},
  {title:'应用外事件',text:'只有评测者看到的外部事件。',visible:'second'}
 ]};
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 assert.match(start,/data-masking-mode="roles"/);
 assert.match(start,/data-visible-first="true" data-visible-second="false"/);
 assert.match(start,/data-visible-first="false" data-visible-second="true"/);
 const end=html(s,8);
 assert.equal([...end.matchAll(/data-revealed="true"/g)].length,3);
 assert.equal([...end.matchAll(/class="va-om-masked"/g)].length,2);
 assert.match(end,/不可见 · 保留占位/);
 const bad=get('observation-masking');bad.mode='roles';delete bad.views;
 assert.match(validateScene(bad).join(' '),/views requires two role labels/);
 const badField=get('observation-masking');badField.mode='roles';badField.views=['A','B'];
 assert.match(validateScene(badField).join(' '),/headChars, tailChars, collapseAt and warning only apply/);
});

test('retrieval-hop keeps history while an extracted entity becomes the next query',()=>{
 const s=get('retrieval-hop');
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 assert.match(start,/data-retrieval-hop-revealed="1"/);
 assert.equal([...start.matchAll(/class="va-rh-hop"/g)].length,3);
 const mid=html(s,4.2);
 assert.match(mid,/data-retrieval-hop-revealed="2"/);
 assert.match(mid,/data-hop-index="1" data-state="current"/);
 assert.match(mid,/class="va-rh-entity">爱因斯坦/);
 assert.match(mid,/data-hop-index="0" data-state="past"/);
 const end=html(s,12);
 assert.match(end,/data-retrieval-hop-phase="complete"/);
 assert.match(end,/data-answer-visible="true"/);
 assert.match(end,/瑞典皇家科学院/);
 assert.equal([...end.matchAll(/class="va-rh-entity"/g)].length>=3,true);

 const missing=get('retrieval-hop');delete missing.items[0].entity;
 assert.match(validateScene(missing).join(' '),/entity is required/);
 const notInText=get('retrieval-hop');notInText.items[0].entity='牛顿';
 assert.match(validateScene(notInText).join(' '),/must appear in its evidence text/);
 const tooMany=get('retrieval-hop');tooMany.items.push({...tooMany.items[1]});tooMany.items.push({...tooMany.items[1]});
 assert.match(validateScene(tooMany).join(' '),/items count invalid/);
});

test('index-build grows postings in order and only marks affected terms during an update',()=>{
 const s=get('index-build');
 assert.deepEqual(validateScene(s),[]);
 const start=html(s,0);
 assert.match(start,/data-index-build-phase="building"/);
 assert.match(start,/data-scanned-events="0"/);
 assert.equal([...start.matchAll(/class="va-ib-token"[^>]*data-scanned="true"/g)].length,0);
 const mid=html(s,3.85);
 assert.match(mid,/data-index-build-phase="building"/);
 assert.match(mid,/data-unique-terms="3"/);
 assert.match(mid,/data-scanned-events="5"/);
 assert.match(mid,/data-term="发票" data-affected="false" data-postings="0:2,1:1"/);
 const update=html(s,7.7);
 assert.match(update,/data-index-build-phase="updating"/);
 assert.match(update,/data-updated="true"/);
 assert.match(update,/data-affected-terms="差旅,住宿,补贴"/);
 assert.match(update,/data-term="补贴" data-affected="true"/);
 const end=html(s,11);
 assert.match(end,/data-index-build-phase="done"/);
 assert.match(end,/data-unique-terms="6" data-scanned-events="11" data-total-events="11"/);
 assert.match(end,/data-term="差旅" data-affected="true" data-postings="0:1,2:1,3:1"/);
 assert.match(end,/data-term="发票" data-affected="false" data-postings="0:2,1:1"/);

 const tooMany=get('index-build');tooMany.items.push({title:'邮件 E',tokens:['甲','乙','丙','丁','戊','己']});
 assert.match(validateScene(tooMany).join(' '),/at most 10 unique terms/);
 const badIndex=get('index-build');badIndex.update={mode:'replace',index:9,title:'邮件 D',tokens:['差旅','住宿']};
 assert.match(validateScene(badIndex).join(' '),/update.index must reference/);
 const badTokens=get('index-build');badTokens.items[0].tokens=['发票'];
 assert.match(validateScene(badTokens).join(' '),/tokens requires 2–6 terms/);
});
