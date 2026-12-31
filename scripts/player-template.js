import fs from 'node:fs';
import path from 'node:path';
import {bundle,root,safeJson,safeScript} from './bundle.js';

const playerCss = 'body{margin:0;background:#1b252a;color:white;font:14px system-ui}main{max-width:1200px;margin:auto;padding:20px}#viewport{width:100%;aspect-ratio:16/9;position:relative;overflow:hidden;background:#fff}#mount{position:absolute;transform-origin:top left}.controls{display:flex;gap:12px;align-items:center;padding:15px 0}.controls input{flex:1;accent-color:#92c8bd}button{padding:8px 14px;border:1px solid #65797d;border-radius:6px;background:#2b494b;color:white;cursor:pointer}body.capture main{max-width:none;padding:0}body.capture .controls,body.capture h1{display:none}body.capture #viewport{width:960px;height:540px}body.capture #mount{transform:none!important}.chapter-nav{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.chapter-nav[hidden]{display:none}.chapter-nav button{font-size:12px;padding:5px 9px;background:#233236;border-color:#41585b;color:#c9d6d5}.chapter-nav button[aria-current=true]{background:#92c8bd;color:#122225;border-color:#92c8bd;font-weight:700}body.capture .chapter-nav{display:none}';

const clientScript = `
const API=API_BUNDLE;const data=DATA_SPEC;const movie=API.compileComposition(data);const $=id=>document.getElementById(id);
let t=0,run=0,playing=false,last=0;const chapterButtons=[];
function resize(){$("mount").style.transform="scale("+$("viewport").clientWidth/960+")"}
function syncNav(index){for(const button of chapterButtons)button.setAttribute("aria-current",Number(button.dataset.segment)===index?"true":"false")}
function show(seconds){const f=movie.renderAt(seconds);t=f.time;$("mount").innerHTML=f.html;$("seek").value=t;$("clock").textContent=t.toFixed(1)+" / "+movie.duration.toFixed(1)+" 秒";syncNav(f.sceneIndex);return f}
function pause(){run++;playing=false;$("play").textContent="播放"}
function play(){pause();if(t>=movie.duration)t=0;playing=true;$("play").textContent="暂停";const id=++run;last=performance.now();function tick(n){if(!playing||id!==run)return;show(t+(n-last)/1000);last=n;if(t<movie.duration)requestAnimationFrame(tick);else pause()}requestAnimationFrame(tick)}
if(data.chapterNav===true){const nav=$("chapter-nav");movie.segments.forEach((segment,index)=>{const button=document.createElement("button");button.type="button";button.dataset.segment=String(index);button.textContent=String(index+1).padStart(2,"0")+" · "+String(data.scenes[index].title).replace(/\\n/g," ");button.addEventListener("click",()=>{pause();show(segment.start)});nav.append(button);chapterButtons.push(button)});if(chapterButtons.length)nav.hidden=false}
$("title").textContent=data.title;$("seek").max=movie.duration;$("seek").oninput=e=>{pause();show(Number(e.target.value))};$("play").onclick=()=>playing?pause():play();$("restart").onclick=()=>{pause();show(0);play()};if(new URLSearchParams(location.search).has("capture"))document.body.classList.add("capture");new ResizeObserver(resize).observe($("viewport"));window.VideoAssets={duration:movie.duration,fps:movie.fps,seek(s){pause();return show(s)},seekFrame(n){pause();return show(n/movie.fps)},getScene(){return movie.renderAt(t)},play,pause};show(0);resize();
`;

export function makePlayer(composition){
 const css=fs.readFileSync(path.join(root,'src/style.css'),'utf8');
 const script=clientScript.replace('API_BUNDLE',()=>safeScript(bundle())).replace('DATA_SPEC',()=>safeJson(composition));
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>技术动画 · Composition Player</title><style>'+css+'\n'+playerCss+'</style><main><h1 id="title"></h1><nav id="chapter-nav" class="chapter-nav" aria-label="章节导航" hidden></nav><div id="viewport"><div id="mount"></div></div><div class="controls"><button id="play">播放</button><button id="restart">重播</button><input type="range" id="seek" aria-label="时间轴" min="0" step=".02"><span id="clock"></span></div></main><script>'+script+'</script></html>';
}
