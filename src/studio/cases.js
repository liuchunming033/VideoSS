// Studio browser module; composed by scripts/studio.js.
const caseEntries=Object.entries(CASES).map(([id,spec])=>({id,spec,movie:API.compileComposition(spec)}));
let chosenCase=caseEntries[0],caseTime=0,caseRun=0,casePlaying=false,caseLast=0;
function casePause(){casePlaying=false;caseRun++;$("casePlay").textContent="播放"}
function caseScale(){const w=$("caseViewport").clientWidth;if(w>0)$("caseMount").style.transform="scale("+w/960+")";for(const p of document.querySelectorAll("#casesView .case-thumb,#casesView .story-thumb")){const c=p.firstElementChild;if(c&&p.clientWidth>0)c.style.transform="scale("+p.clientWidth/960+")"}}
function caseThumb(movie,time,kind="case-thumb"){const t=el("div",kind),m=el("div","thumb-mount");m.innerHTML=movie.renderAt(time).html;t.append(m);return t}
function caseRenderList(){const list=$("caseList");list.replaceChildren();$("caseCount").textContent=caseEntries.length+" 个可运行案例";
 for(const e of caseEntries){const b=makeButton("",()=>caseSelect(e),"case-card"+(chosenCase.id===e.id?" active":""));b.setAttribute("aria-pressed",String(chosenCase.id===e.id));b.append(caseThumb(e.movie,0));const txt=el("div","case-text");txt.append(el("strong","",e.spec.title),el("small","",e.movie.duration+" 秒 · "+e.spec.scenes.length+" 场景 · "+(e.id==="all-components"?"组件全集":"技术解读")));b.append(txt);list.append(b)}}
function caseFrame(t){const m=chosenCase.movie;caseTime=Math.max(0,Math.min(m.duration,t));const f=m.renderAt(caseTime);$("caseMount").innerHTML=f.html;$("caseSeek").value=caseTime;$("caseClock").textContent=caseTime.toFixed(1)+" / "+m.duration+" 秒";$("caseSceneLabel").textContent="场景 "+(f.sceneIndex+1)+" / "+m.segments.length+" · "+chosenCase.spec.scenes[f.sceneIndex].title.replaceAll("\n"," ");
 for(const [id,c] of [["caseTrack","case-segment"],["caseStory","story-card"]])$(""+id).querySelectorAll("."+c).forEach((b,i)=>b.classList.toggle("active",i===f.sceneIndex));
 const w=$("caseViewport").clientWidth;if(w>0)$("caseMount").style.transform="scale("+w/960+")"}
function caseSelect(e){casePause();chosenCase=e;caseTime=0;caseRenderList();const {movie:m,spec:s}=e;
 $("caseTitle").textContent=s.title;$("caseMeta").textContent=m.duration+" 秒 · "+s.scenes.length+" 个场景 · "+m.fps+" fps · "+[...new Set(s.scenes.map(x=>x.component))].length+" 类组件";$("caseSeek").max=m.duration;
 $("caseTrack").replaceChildren();$("caseStory").replaceChildren();
 m.segments.forEach((seg,i)=>{
  const name=s.scenes[i].title.replaceAll("\n"," "),jump=()=>{casePause();caseFrame(seg.start)};
  const btn=makeButton(String(i+1),jump,"case-segment");btn.style.flex=(seg.end-seg.start)+" 1 0";btn.title=name;$("caseTrack").append(btn);
  const story=makeButton("",jump,"story-card");story.append(caseThumb(m,Math.max(seg.start,seg.end-.001),"story-thumb"));const meta=el("div","story-label");meta.append(el("span","","场景 "+(i+1)),el("span","",seg.start+"–"+seg.end+"s"));story.append(meta,el("strong","story-title",name));story.title=name;$("caseStory").append(story)
 });
 $("caseCode").textContent=JSON.stringify(s,null,2);$("caseCode").hidden=true;$("caseSpecToggle").textContent="查看 JSON";
 $("caseLoad").disabled=!s.scenes[0].template;$("caseLoad").title=s.scenes[0].template?"将完整案例载入当前 Video Spec":"此旧版示例首场景不使用新封面模板";msg("",false,"caseStatus");caseFrame(0);caseScale();
}
function casePlay(){casePause();if(caseTime>=chosenCase.movie.duration)caseFrame(0);casePlaying=true;$("casePlay").textContent="暂停";caseLast=performance.now();const token=++caseRun;function tick(n){if(token!==caseRun||!casePlaying||view!=="cases")return;caseFrame(caseTime+(n-caseLast)/1000);caseLast=n;if(caseTime<chosenCase.movie.duration)requestAnimationFrame(tick);else casePause()}requestAnimationFrame(tick)}
$("casesTab").onclick=()=>setView("cases");$("casePlay").onclick=()=>casePlaying?casePause():casePlay();$("caseRestart").onclick=()=>{casePause();caseFrame(0);casePlay()};$("caseSeek").oninput=()=>{casePause();caseFrame(Number($("caseSeek").value))};
$("caseCopy").onclick=()=>copy(JSON.stringify(chosenCase.spec,null,2),"caseStatus");$("caseDownload").onclick=()=>{download(chosenCase.id+".json",JSON.stringify(chosenCase.spec,null,2),"application/json");msg("已下载完整 Video Spec",false,"caseStatus")};
$("caseLoad").onclick=()=>{try{if(!confirm("将案例完整 Video Spec 载入封面工作台？当前未导出的修改将被替换。"))return;adopt(structuredClone(chosenCase.spec));setView("cover");msg("已载入案例，原案例未被修改。")}catch(e){msg(e.message,true,"caseStatus")}};
$("caseSpecToggle").onclick=()=>{$("caseCode").hidden=!$("caseCode").hidden;$("caseSpecToggle").textContent=$("caseCode").hidden?"查看 JSON":"收起 JSON"};
if(typeof ResizeObserver!=="undefined")new ResizeObserver(caseScale).observe($("caseViewport"));
