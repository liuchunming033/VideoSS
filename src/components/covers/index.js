import {renderIcon} from '../../visuals/index.js';
import {esc} from '../../core/html.js';
import {coverTones,editorialPaper,editorialInk,editorialSerif,editorialSans,editorialBrand} from '../../themes/editorial.js';
export {coverTones};
export const coverTemplates=Object.freeze({
 course:{name:'系列课程',tone:'research',diagram:'flow'},
 concept:{name:'技术概念',tone:'engineering',diagram:'network'},
 paper:{name:'论文及白皮书解读',tone:'research',diagram:'stack'},
 insight:{name:'行业研究',tone:'insight',diagram:'flow'},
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
function graphic(type,labels,center,accent,pale,gold,tone){
 let out=rect(0,0,900,420,accent,10);
 const node=(x,y,w,h,item,fill=pale)=>{
  const s=typeof item==='string'?item:item.title,icon=typeof item==='object'&&item.icon;
  const size=Math.min(42,Math.floor(h*.56));
  if(icon){const offset=size+17,fs=fit(s,w-offset-24,30,14);
   return rect(x,y,w,h,fill,12)+'<g transform="translate('+(x+10)+' '+(y+(h-size)/2)+')">'+renderIcon(icon,{tone,size})+'</g>'+text(s,x+offset+(w-offset)/2,y+h/2+fs*.33,fs,accent,{anchor:'middle'});
  }
  return rect(x,y,w,h,fill,12)+text(s,x+w/2,y+h/2+10,fit(s,w-20,31,16),accent,{anchor:'middle'});
 };
 if(type==='flow'){
  const n=labels.length,gap=45,w=(800-gap*(n-1))/n;
  for(let i=0;i<n;i++){const x=50+i*(w+gap);out+=node(x,145,w,116,labels[i],i===n-1?gold:pale);if(i<n-1)out+=arrow(x+w+5,203,x+w+gap-5,203,pale)}
 }else if(type==='network'){
  const pts=[[185,82],[715,82],[185,338],[715,338]];
  pts.forEach(([x,y])=>out+=line(450,210,x,y,pale,5));
  pts.forEach(([x,y],i)=>out+=node(x-96,y-40,192,80,labels[i]||['知识','执行','控制','验证'][i]));
  out+=node(320,155,260,110,center||'自主交付',gold);
 }else if(type==='stack'){
  const n=labels.length,h=Math.min(76,Math.floor(340/n)-10),gap=13,top=(420-(n*h+(n-1)*gap))/2;
  labels.forEach((s,i)=>{const x=180-i*42;out+=node(x,top+i*(h+gap),900-2*x,h,s,i===0?gold:pale)})
 }else{
  const pts=[[85,58],[570,58],[570,275],[85,275]];
  pts.forEach(([x,y],i)=>out+=node(x,y,245,86,labels[i]||['规划','执行','验证','改进'][i]));
  out+=arrow(345,101,552,101,pale)+arrow(692,160,692,258,pale)+arrow(552,318,345,318,pale)+arrow(208,258,208,160,pale)+node(337,166,226,94,center||'生产单元',gold);
 }
 return out;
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
 const footer=H-83;svg+=line(left,footer-26,right,footer-26,accent,2)+text(p.footer||'',left,footer+32,fit(p.footer||'',tw,31),accent)+text('AI / TECH',right,footer+32,28,accent,{anchor:'end'});
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(title.replaceAll('\n',' '))+'">'+svg+'</svg>',width:W,height:H,template:scene.template,ratio};
}
