import {itemIcon} from '../visuals/index.js';
import {esc,pct} from '../core/html.js';
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const format=(value,decimals)=>{
 if(Number.isInteger(value))return String(value).replace(/\B(?=(\d{3})+(?!\d))/g,',');
 const d=decimals??Math.min(3,Math.max(1,(String(value).split('.')[1]||'').length));
 return value.toFixed(d).replace(/\B(?=(\d{3})+(?!\d))(?=\.|$)/g,',');
};
export const render=(s,c)=>{
 if(!s.barsMode||s.barsMode==='percent')return '<div class="va-bars">'+s.items.map(x=>c.enter(p=>'<span>'+itemIcon(x,{size:23})+esc(x.title)+'</span><div class="va-bar"><i style="width:'+pct(x.value)*p+'%"></i></div><b>'+esc(x.value)+'%</b>','va-bar-row',{at:x.enterAt,duration:.8})).join('')+'</div>';
 const unit=esc(s.unit??'');
 if(s.barsMode==='delta'){
  const base=s.baseline;
  const maxAbs=Math.max(...s.items.map(x=>Math.abs(x.value-base)),0);
  return '<div class="va-bars va-bars-delta" data-bars-mode="delta" style="--va-delta-max:'+maxAbs+'">'+s.items.map(x=>{
   const diff=Number((x.value-base).toPrecision(12));
   const span=maxAbs?Math.abs(diff)/maxAbs*50:0;
   const sign=diff>0?'+':diff<0?'−':'±';
   const delta=sign+format(Math.abs(diff),x.decimals)+unit;
   const fill=x.value>base?'left:50%;width:'+(span*100)+'%':x.value<base?'right:50%;width:'+(span*100)+'%':'left:50%;width:0';
   return c.enter(p=>'<span>'+itemIcon(x,{size:23})+esc(x.title)+'<small>基线 '+format(base,x.decimals)+unit+'</small></span><div class="va-delta-track" aria-hidden="true"><i class="va-delta-axis"></i><i class="va-delta-fill" data-sign="'+(diff>0?'positive':diff<0?'negative':'zero')+'" style="'+fill+';transform:scaleX('+p+')"></i></div><b>'+format(x.value,x.decimals)+unit+' <em data-delta="'+(diff>0?'+':diff<0?'−':'0')+(diff===0?'':Math.abs(diff))+'" data-sign="'+(diff>0?'positive':diff<0?'negative':'zero')+'">'+delta+'</em></b>','va-bar-row va-bar-delta',{at:x.enterAt,duration:.8});
  }).join('')+'<p class="va-bars-note">相对基线 '+format(base)+unit+' 的差值 · 条长按最大绝对差缩放</p></div>';
 }
 const max=Math.max(...s.items.map(x=>x.value));
 const logMax=Math.log10(max);
 return '<div class="va-bars va-bars-log" data-bars-mode="log">'+s.items.map(x=>{
  const width=logMax?clamp(Math.log10(x.value)/logMax,0,1)*100:0;
  return c.enter(p=>'<span>'+itemIcon(x,{size:23})+esc(x.title)+'</span><div class="va-bar"><i data-log-width="'+width.toFixed(2)+'" style="width:'+width*p+'%"></i></div><b data-value="'+x.value+'">'+format(x.value,x.decimals)+unit+'</b>','va-bar-row',{at:x.enterAt,duration:.8});
 }).join('')+'<p class="va-bars-note">对数刻度 · 条长按数量级压缩，标签保留原始值</p></div>';
};
