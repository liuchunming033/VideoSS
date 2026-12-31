import fs from 'node:fs';
import path from 'node:path';
import {root} from './bundle.js';
import {compileComposition} from '../src/index.js';
import {esc} from '../src/core/html.js';
export function makeStoryboard(spec){
 const movie=compileComposition(spec);
 const css=fs.readFileSync(path.join(root,'src/style.css'),'utf8');
 const frames=movie.segments.map((seg,i)=>{
  const frame=movie.renderAt(i===0?0:seg.end-.001);
  return '<article><div class="frame"><div class="canvas">'+frame.html+'</div></div><div class="caption"><strong>'+esc(spec.scenes[i].title.replaceAll('\n',' '))+'</strong><span>'+seg.start+'–'+seg.end+' 秒</span></div></article>';
 }).join('');
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>技术解读 · 封面同源风格分镜</title><style>'+css+
 'body{font-family:"Noto Sans CJK SC",system-ui,sans-serif;margin:0;background:#efede5;color:#222a27}main{max-width:1240px;margin:auto;padding:35px 24px 50px}header.intro{border-bottom:1px solid #885536;margin-bottom:24px;padding-bottom:18px}h1{font:700 32px "Noto Serif CJK SC",serif;color:#885536;margin:0 0 10px}.intro p{margin:0;font-size:15px;color:#555b51}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}article{min-width:0}.frame{aspect-ratio:16/9;position:relative;overflow:hidden;background:#f6f3e9;border:1px solid #d4c8b6}.canvas{position:absolute;transform-origin:top left}.caption{display:flex;align-items:start;justify-content:space-between;gap:14px;padding:10px 0 0;font-size:14px}.caption strong{font-weight:600}.caption span{color:#885536;white-space:nowrap}article:first-child{grid-column:1/-1;width:100%;max-width:900px;justify-self:center}@media(max-width:700px){.grid{grid-template-columns:1fr}main{padding:22px 12px}h1{font-size:25px}}</style><main><header class="intro"><h1>'+esc(spec.title)+'</h1><p>'+movie.duration+' 秒视频 · '+movie.segments.length+' 个场景完成态</p></header><div class="grid">'+frames+'</div></main><script>const ro=new ResizeObserver(entries=>{for(const {target} of entries)target.firstElementChild.style.transform="scale("+target.clientWidth/960+")"});for(const el of document.querySelectorAll(".frame"))ro.observe(el);</script></html>';
}
