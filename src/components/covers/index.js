import {renderIcon} from '../../visuals/index.js';
import {esc} from '../../core/html.js';
import {coverTones,editorialPaper,editorialInk,editorialSerif,editorialSans,editorialBrand} from '../../themes/editorial.js';
export {coverTones};
export const coverTemplates=Object.freeze({
 course:{name:'系列课程',tone:'research',diagram:'grid'},
 concept:{name:'技术概念',tone:'engineering',diagram:'network'},
 paper:{name:'论文及白皮书解读',tone:'research',diagram:'evidence'},
 insight:{name:'行业研究',tone:'insight',diagram:'timeline'},
 engineering:{name:'工程实战',tone:'engineering',diagram:'loop'}
});
export const coverRatios=Object.freeze({'3:4':[1080,1440],'9:16':[1080,1920],'16:9':[1920,1080]});
const serif=editorialSerif,sans=editorialSans;
const estimate=s=>[...s].reduce((n,ch)=>n+(/[\u3000-\uffff]/u.test(ch)?1:/[MW@%]/.test(ch)?.92:/[ilI .:]/.test(ch)?.32:.6),0);
const fit=(s,w,max,min=16)=>Math.max(min,Math.min(max,Math.floor(w/Math.max(1,estimate(s))*0.94)));
const text=(s,x,y,size,color,opts={})=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-family="'+(opts.serif?serif:sans)+'" font-weight="'+(opts.bold?700:400)+'" text-anchor="'+(opts.anchor||'start')+'">'+esc(s)+'</text>';
const rect=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
const line=(x,y,X,Y,color,w=3)=>'<path d="M'+x+' '+y+' L'+X+' '+Y+'" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>';
const arrow=(x,y,X,Y,color)=>{const a=Math.atan2(Y-y,X-x);return line(x,y,X,Y,color,4)+[-.5,.5].map(o=>line(X,Y,X-15*Math.cos(a+o),Y-15*Math.sin(a+o),color,4)).join('')};
function graphic(type,items,center,accent,pale,gold,tone){
 const tile=(item,x,y,w,h,{fill=pale,side=false}={})=>{
  const size=item.icon?Math.min(side?116:132,side?h-28:h-65,w-24):0;
  const iconX=x+(side?18:(w-size)/2),iconY=y+(side?(h-size)/2:16);
  const left=x+(side&&size?size+32:12),right=x+w-12;
  const labelX=(left+right)/2,labelY=size&&!side?y+h-16:y+h/2+9;
  const width=right-left,font=fit(item.title,width,side?36:30,14);
  const label=text(item.title,labelX,labelY,font,accent,{anchor:'middle',bold:true});
  const sized=estimate(item.title)*font>width?label.replace('<text ','<text textLength="'+width+'" lengthAdjust="spacingAndGlyphs" '):label;
  return rect(x,y,w,h,fill,14)+(size?'<g transform="translate('+iconX+' '+iconY+')">'+renderIcon(item.icon,{tone,size})+'</g>':'')+sized;
 };
 const n=items.length;
 if(type==='grid'){
  const columns=n===3?3:2;
  const rows=Math.ceil(n/columns),gap=16;
  const w=(836-(columns-1)*gap)/columns,h=(356-(rows-1)*gap)/rows;
  return items.map((item,i)=>tile(item,32+(i%columns)*(w+gap),32+Math.floor(i/columns)*(h+gap),w,h,{side:columns===2,fill:i===n-1?gold:pale})).join('');
 }
 if(type==='network'||type==='loop'){
  const points=[[35,27],[641,27],[641,245],[35,245]];
  const links=type==='network'?points.map(([x,y])=>line(450,210,x+112,y+74,pale,3)).join(''):
   arrow(280,101,620,101,pale)+arrow(753,185,753,231,pale)+arrow(620,319,280,319,pale)+arrow(147,231,147,185,pale);
  return links+items.map((item,i)=>tile(item,...points[i],224,148)).join('')+
   tile({title:center||(type==='network'?'自主交付':'生产单元')},324,164,252,92,{fill:gold});
 }
 const gap=16,w=(836-(n-1)*gap)/n;
 if(type==='timeline'){
  const track=line(32+w/2,355,868-w/2,355,pale,3);
  return track+items.map((item,i)=>{
   const x=32+i*(w+gap),fill=i===n-1?gold:pale;
   return tile(item,x,56,w,248,{fill})+line(x+w/2,304,x+w/2,355,fill,3)+rect(x+w/2-8,347,16,16,fill,8);
  }).join('');
 }
 return items.map((item,i)=>tile(item,32+i*(w+gap),66+(i%2)*38,w,248,{fill:i===0?gold:pale})).join('');
}
// Same pure geometry is used for static SVG/PNG and the opening video frame.
export function renderCoverSvg(scene,{ratio='3:4'}={}){
 if(!Object.hasOwn(coverRatios,ratio))throw Error('Unsupported cover aspect ratio: '+ratio);
 if(!Object.hasOwn(coverTemplates,scene.template))throw Error('Unknown cover template');
 const t=coverTemplates[scene.template],p=scene.poster||{},tone=p.tone||t.tone;
 if(!Object.hasOwn(coverTones,tone))throw Error('Unknown cover tone');
 const [accent,pale,gold]=coverTones[tone], [W,H]=coverRatios[ratio],land=ratio==='16:9',paper=editorialPaper,ink=editorialInk;
 const left=85,right=W-80,tw=land?840:920,top=land?190:188;
 const title=String(scene.title),rows=title.split('\n');
 if(rows.length>2||rows.some(x=>!x.trim()))throw Error('Cover title requires one or two nonempty lines');
 const labels=scene.items,lead=p.lead||'',brand=p.brand||editorialBrand,series=p.series||t.name,sub=p.keywords?.join(' · ')||scene.subtitle||'';
 const hs=Math.min(land?120:144,...rows.map(x=>fit(x,tw,land?120:144,42)));
 if(rows.some(x=>estimate(x)*hs>tw*1.03))throw Error('Cover title too long; shorten title');
 const yy=top+80+hs*.88,dy=land?190:Math.round(H*.54),dh=land?640:Math.round(H*.355),dx=land?1000:left,dw=land?840:920;
 let svg=rect(0,0,W,H,paper)+rect(0,0,18,H,accent)+text(series,left,96,fit(series,tw-220,36),accent)+text(brand,right,96,fit(brand,220,28),ink,{anchor:'end'})+line(left,128,right,128,accent);
 svg+=text(lead,left,top+44,fit(lead,tw,51),ink,{serif:true,bold:true});
 rows.forEach((r,i)=>svg+=text(r,left,yy+i*hs*1.2,hs,accent,{serif:true,bold:true}));
 const subY=yy+(rows.length-1)*hs*1.2+95;
 svg+=text(sub,left,subY,fit(sub,tw,34,20),ink);
 const scale=Math.min(dw/900,dh/420);
 svg+=rect(dx,dy,dw,dh,accent,10)+'<g transform="translate('+(dx+(dw-900*scale)/2)+' '+(dy+(dh-420*scale)/2)+') scale('+scale+')">'+graphic(t.diagram,labels,p.center,accent,pale,gold,tone)+'</g>';
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(title.replaceAll('\n',' '))+'">'+svg+'</svg>',width:W,height:H,template:scene.template,ratio};
}
