// Studio browser module; composed by scripts/studio.js.
let component=API.catalog.find(c=>c.id==="architecture"),compTime=component.example.duration,compRun=0,compPlaying=false,compLast=0,componentGroupFilter=null;
function componentQueryResults(){const q=$("componentSearch").value.trim().toLowerCase();return API.catalog.filter(c=>!q||q.split(/\s+/).every(t=>[c.id,c.name,c.group,c.description,c.example.title].some(x=>x.toLowerCase().includes(t))))}
function componentResults(){
 const q=$("componentSearch").value.trim();
 const items=componentQueryResults(),filter=componentGroupFilter??(q?"all":component.group);
 return filter==="all"?items:items.filter(c=>c.group===filter);
}
function componentMenu(){
 const q=$("componentSearch").value.trim(),all=componentQueryResults(),filter=componentGroupFilter??(q?"all":component.group);
 const items=filter==="all"?all:all.filter(c=>c.group===filter),tabs=$("componentTabs");tabs.replaceChildren();
 const groups=[...new Set(API.catalog.map(c=>c.group))];
 const tab=(value,label,count)=>{const pick=()=>{componentGroupFilter=value;const pool=(q?componentQueryResults():API.catalog).filter(c=>value==="all"||c.group===value);if(pool.length&&!pool.some(c=>c.id===component.id)){component=pool[0];componentConfigure(true)}componentMenu()};const b=makeButton("",pick,"component-tab"+(filter===value?" active":""));b.setAttribute("aria-pressed",String(filter===value));b.append(el("span","",label),el("small","",String(count)));tabs.append(b)};
 tab("all","全部",all.length);
 for(const g of groups){const count=all.filter(c=>c.group===g).length;if(q&&count===0)continue;tab(g,g,count)}
 $("componentCount").textContent=(q?'搜索“'+q+'” · ':'')+(filter==="all"?"全部分类":filter)+" · "+items.length+" / "+API.catalog.length+" 个基础组件";
 const root=$("componentList");root.replaceChildren();
 if(!items.length){root.append(el("div","empty","无匹配组件"));return}
 for(const c of items){
  const b=makeButton(c.name,()=>{component=c;if(!$("componentSearch").value.trim())componentGroupFilter=c.group;componentConfigure(true);componentMenu()},"component-chip"+(c.id===component.id?" active":""));
  b.title=c.name+" · "+c.id;b.setAttribute("aria-pressed",String(c.id===component.id));root.append(b);
 }
}
function componentOptions(){return {theme:$("componentTheme").value,tone:tone(),series:scene().poster?.series,brand:scene().poster?.brand}}
function componentResize(){const w=$("componentViewport").clientWidth;if(w>0)$("componentMount").style.transform="scale("+(w/960)+")"}
function componentFrame(sec){
 compTime=Math.max(0,Math.min(component.example.duration,sec));
 const f=API.renderScene(component.example,compTime,componentOptions());
 $("componentMount").innerHTML=f.html;$("componentSeek").value=compTime;
 $("componentClock").textContent=compTime.toFixed(1)+" / "+component.example.duration+" 秒";
 const cursor=$("componentTimeline").querySelector(".cursor");if(cursor)cursor.style.left=(compTime/component.example.duration*100)+"%";
 componentResize();
}
function componentPause(){compPlaying=false;compRun++;$("componentPlay").textContent="播放"}
function componentPlay(){
 componentPause();if(compTime>=component.example.duration)componentFrame(0);compPlaying=true;$("componentPlay").textContent="暂停";compLast=performance.now();const token=++compRun;
 function tick(n){if(!compPlaying||token!==compRun||view!=="components")return;componentFrame(compTime+(n-compLast)/1000);compLast=n;if(compTime<component.example.duration)requestAnimationFrame(tick);else componentPause()}
 requestAnimationFrame(tick)
}
function componentConfigure(reset=false){
 componentPause();const c=component,s=c.example,d=s.duration;
 $("componentName").textContent=c.name;$("componentDesc").textContent=c.description;$("componentId").textContent=c.id;$("componentGroup").textContent=c.group;$("componentRange").textContent=c.minItems+"–"+c.maxItems+" 项";$("componentDuration").textContent=d+" 秒";$("componentCode").textContent=JSON.stringify(s,null,2);$("componentSeek").max=d;
 const time=API.renderScene(s,d,componentOptions()).timeline,tl=$("componentTimeline");tl.replaceChildren();
 for(const ev of time){const block=el("span","event",String(ev.index+1));block.style.left=(ev.at/d*100)+"%";block.style.width=(ev.duration/d*100)+"%";block.title=ev.preset+" · "+ev.at.toFixed(2)+"s";tl.append(block)}tl.append(el("i","cursor"));
 $("componentMotions").replaceChildren(...[...new Set(time.map(x=>x.preset))].map(p=>el("span","",p)));
 componentFrame(reset?d:compTime);msg("",false,"componentStatus");
}
$("componentTab").onclick=()=>setView("components");
$("componentSearch").oninput=()=>{
 const q=$("componentSearch").value.trim();componentGroupFilter=q?"all":component.group;
 const items=componentResults();if(q&&items.length&&!items.some(x=>x.id===component.id)){component=items[0];componentConfigure(true)}componentMenu();
};
$("componentTheme").onchange=()=>componentConfigure(false);
$("componentPlay").onclick=()=>compPlaying?componentPause():componentPlay();
$("componentReplay").onclick=()=>{componentPause();componentFrame(0);componentPlay()};
$("componentSeek").oninput=()=>{componentPause();componentFrame(Number($("componentSeek").value))};
$("componentCopy").onclick=()=>copy(JSON.stringify(component.example,null,2),"componentStatus");
$("componentDownload").onclick=()=>{download(component.id+".json",JSON.stringify(component.example,null,2),"application/json");msg("已导出场景示例",false,"componentStatus")};
$("componentAll").onclick=()=>{download("component-catalog.json",JSON.stringify(API.catalog,null,2),"application/json");msg("已导出 "+API.catalog.length+" 类组件目录",false,"componentStatus")};
if(typeof ResizeObserver!=="undefined")new ResizeObserver(componentResize).observe($("componentViewport"));
