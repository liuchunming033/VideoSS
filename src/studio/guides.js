// Studio browser module; composed by scripts/studio.js.
const guideCopy={research:"论文、知识体系、技术原理",engineering:"Agent、Harness、工程实战",quality:"质量、评测、治理与安全",insight:"行业趋势、产品、战略规划"};
let guideTone="research",guideRun=0;
function guideRender(){
 const [accent,soft,gold]=API.coverTones[guideTone];const root=$("guideView");root.style.setProperty("--accent",accent);root.style.setProperty("--soft",soft);root.style.setProperty("--gold",gold);
 $("guidePalettes").replaceChildren();
 for(const [key,[a,b,g]] of Object.entries(API.coverTones)){
  const btn=makeButton("",()=>{guideTone=key;guideRender();guideMotionAll()},"palette-card"+(guideTone===key?" selected":""));btn.setAttribute("aria-pressed",String(guideTone===key));const sample=el("div","sample"),pic=el("div");pic.innerHTML=API.renderIcon("knowledge.repository",{tone:key,size:45});const label=el("div");label.append(el("h3","",TONES[key]),el("small","",guideCopy[key]));sample.append(pic,label);const chips=el("div","swatches");for(const col of [a,b,g]){const cell=el("div","chip"),sw=el("b");sw.style.background=col;cell.append(sw,el("span","",col));chips.append(cell)}btn.append(sample,chips);$("guidePalettes").append(btn)
 }
 $("guideBaseColors").replaceChildren(...["纸色 #F6F3E9","墨色 #222A27","强调色来自栏目 Token"].map(x=>el("span","",x)));
 $("guideRatios").replaceChildren();for(const ratio of Object.keys(API.coverRatios)){const s=structuredClone(PRESETS.paper);s.scenes[0].poster.tone=guideTone;const f=API.renderPoster(s,{ratio});const box=el("div","ratio-card"),img=el("div","ratio-art");img.innerHTML=f.svg;box.append(img,el("h3","",ratio),el("small","",f.width+"×"+f.height+(ratio==="16:9"?" · 视频首帧":" · 静态封面")));$("guideRatios").append(box)}
 $("guideIconsGrid").replaceChildren();for(const id of ["ai.model","agent.harness","knowledge.repository","relation.flow","quality.verification","strategy.roadmap"]){const x=API.visualAssets.find(a=>a.id===id),box=el("div","type-example"),glyph=el("div");glyph.innerHTML=API.renderIcon(id,{tone:guideTone,size:48});box.append(glyph,el("h3","",x.name),el("small","",id));$("guideIconsGrid").append(box)}
}
const motionNames={"fade-up":"渐现上移","fade-in":"淡入","slide-left":"由右至左","scale-in":"轻微缩放","wipe":"擦除揭示","none":"静态切入"};
function guideRenderMotions(){
 $("guideMotions").replaceChildren();for(const k of Object.keys(API.presets)){const b=makeButton("",()=>guideMotionOne(k),"motion-card");b.title="播放 "+k;const demo=el("div","motion-preview"),shape=el("div","motion-shape");shape.id="motion-"+k;shape.append(el("span","","示例节点"));demo.append(shape);b.append(demo,el("code","",k),el("small","",motionNames[k]));$("guideMotions").append(b)}
}
function guideMotionTime(keys,t){for(const k of keys){const shape=$("motion-"+k);if(shape)shape.style.cssText=API.motionStyle(k,t,0,.55)}}
function guideMotionOne(k){const run=++guideRun,start=performance.now(),keys=k?[k]:Object.keys(API.presets);guideMotionTime(Object.keys(API.presets),.55);guideMotionTime(keys,0);function tick(n){if(run!==guideRun||view!=="guide")return;const t=Math.min(.55,(n-start)/1000);guideMotionTime(keys,t);if(t<.55)requestAnimationFrame(tick)}requestAnimationFrame(tick)}
function guideMotionAll(){guideMotionOne(null)}
$("guideTab").onclick=()=>setView("guide");$("replayMotions").onclick=guideMotionAll;
for(const b of $("guideNav").querySelectorAll("button"))b.onclick=()=>{for(const x of $("guideNav").querySelectorAll("button"))x.classList.toggle("active",x===b);$(b.dataset.section).scrollIntoView({behavior:"smooth",block:"start"})};
$("copyTokens").onclick=()=>copy(JSON.stringify(DESIGN,null,2),"guideStatus");$("exportTokens").onclick=()=>{download("visual-design-tokens.json",JSON.stringify(DESIGN,null,2),"application/json");msg("设计规范已导出",false,"guideStatus")};
