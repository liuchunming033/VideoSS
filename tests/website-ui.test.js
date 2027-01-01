import fs from 'node:fs';
import test from 'node:test';
import path from 'node:path';
const root=path.resolve('.');
import vm from 'node:vm';
import assert from 'node:assert/strict';
test('published branded workspace supports template deep link and five functional pages',()=>{
const html=fs.readFileSync(path.resolve('dist/website/studio.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class Mock{
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.style={setProperty:(k,v)=>this.style[k]=v};this.className='';this.classList={toggle:(x,on)=>{let a=this.className.split(' ').filter(Boolean);if(on&&!a.includes(x))a.push(x);if(on===false)a=a.filter(y=>y!==x);this.className=a.join(' ')}};this.value='';this.innerHTML='';this.textContent='';this.disabled=false;}
 set id(v){map.set(v,this)}
 append(...x){this.children.push(...x)}
 replaceChildren(...x){this.children=x}
 setAttribute(k,v){this[k]=v}
 querySelector(sel){return this.children.find(x=>("."+x.className.split(" ")[0])===sel)}
 querySelectorAll(sel){return this.children.filter(x=>sel==='button'?x.tag==='button':('.'+x.className.split(' ')[0])===sel)}
 showModal(){this.open=true}
 close(){this.open=false}
}
const map=new Map([...html.matchAll(/id="([a-zA-Z][a-zA-Z0-9]+)"/g)].map(m=>[m[1],new Mock()]));
const ratios=['3:4','9:16','16:9'].map(r=>{const m=new Mock('button');m.dataset.ratio=r;return m});map.get('ratios').append(...ratios);
map.get("componentTheme").value="editorial";map.get("componentViewport").clientWidth=480;
const document={querySelectorAll:()=>[],getElementById:id=>{if(!map.has(id))throw Error('missing '+id);return map.get(id)},createElement:t=>new Mock(t),documentElement:new Mock(),body:new Mock()};
const ctx=vm.createContext({document,structuredClone,location:{hash:'#cover',search:'?template=engineering'},URLSearchParams,performance:{now:()=>0},requestAnimationFrame:()=>1,Option:class{constructor(t,v){this.text=t;this.value=v}},console});
const result=vm.runInContext(script+';({getSpec:()=>spec,scene,adopt,loadTemplate,setView,syncPreview,componentFrame,componentMenu,caseFrame,getCase:()=>chosenCase,getGuideTone:()=>guideTone})',ctx);
assert.equal(result.scene().template,'engineering');
result.loadTemplate('paper');
result.setView('guide');
assert.equal(map.get('guideView').hidden,false);
assert.equal(map.get('guidePalettes').children.length,4);
assert.equal(map.get('guideRatios').children.length,3);
assert.equal(map.get('guideMotions').children.length,6);
map.get('guidePalettes').children[3].onclick();assert.equal(result.getGuideTone(),'insight');
const untouched=JSON.stringify(result.getSpec());
result.setView('cases');assert.equal(map.get('casesView').hidden,false);
assert.equal(map.get('caseList').children.length,6);
assert.equal(map.get('caseStory').children.length,5);
result.caseFrame(12);assert.ok(map.get('caseMount').innerHTML.includes('va-stage'));
assert.equal(Number(map.get('caseSeek').value),12);
map.get('caseList').children[3].onclick();assert.equal(result.getCase().id,'all-components');
 assert.equal(map.get('caseStory').children.length,80);
map.get('caseTrack').children[3].onclick();assert.ok(Number(map.get('caseSeek').value)>0);
map.get('caseSpecToggle').onclick();assert.equal(map.get('caseCode').hidden,false);
assert.equal(JSON.stringify(result.getSpec()),untouched);
result.setView('components');
assert.equal(map.get('componentView').hidden,false);
assert.equal(map.get('workspace').hidden,true);
assert.ok(map.get('componentMount').innerHTML.includes('va-stage'));
assert.equal(map.get('componentId').textContent,'architecture');
assert.equal(map.get('componentTabs').children.length,6);
assert.equal(map.get('componentList').children.length,14);
map.get('componentTabs').children[0].onclick();assert.equal(map.get('componentList').children.length,80);
map.get('componentTabs').children[2].onclick();assert.equal(map.get('componentList').children.length,14);
 map.get('componentSearch').value='流程';map.get('componentSearch').oninput();assert.ok(map.get('componentCount').textContent.includes('/ 80'));
map.get('componentSearch').value='柱状图';map.get('componentSearch').oninput();assert.equal(map.get('componentId').textContent,'chart');assert.equal(map.get('componentList').children.length,1);
result.componentFrame(3);assert.equal(Number(map.get('componentSeek').value),3);
map.get('componentTheme').value='night';map.get('componentTheme').onchange();assert.ok(map.get('componentMount').innerHTML.includes('data-theme="night"'));
const before=JSON.stringify(result.getSpec());result.setView('cover');assert.equal(map.get('workspace').hidden,false);assert.equal(JSON.stringify(result.getSpec()),before);
result.setView('components');assert.equal(map.get('componentId').textContent,'chart');result.setView('cover');
assert.equal(map.get('assetGrid').children.length,72);
assert.ok(map.get('artboard').innerHTML.includes('strategy.goal'));
map.get('query').value='质量门禁';map.get('query').oninput();assert.ok(map.get('assetGrid').children.length>0);map.get('assetGrid').children[0].onclick();assert.equal(result.scene().items[0].icon,'quality.gate');
assert.ok(map.get('artboard').innerHTML.includes('quality.gate'));
map.get('clearIcon').onclick();assert.equal(result.scene().items[0].icon,undefined);
ratios[2].onclick();assert.ok(map.get('artboard').innerHTML.includes('width="1920"'));
map.get('assetTone').value='quality';map.get('assetTone').onchange();assert.equal(result.scene().poster.tone,'quality');
result.loadTemplate('concept');assert.equal(result.scene().items.length,4);assert.equal(map.get('addNode').disabled,true);
result.setView('assets');assert.ok(map.get('workspace').className.includes('full-library'));
const previous=result.scene().items[0].icon;map.get('assetGrid').children[0].onclick();assert.equal(result.scene().items[0].icon,previous);
result.setView('cover');map.get('title').value='';map.get('title').oninput();assert.equal(map.get('savePng').disabled,true);
const spec=JSON.parse(fs.readFileSync(path.join(root,'examples/software3.0.json'),'utf8'));result.adopt(spec);assert.equal(result.getSpec().scenes.length,5);result.loadTemplate('paper');assert.equal(result.getSpec().scenes.length,5);
assert.equal(map.get('savePng').disabled,false);
});
