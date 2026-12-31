import {itemIcon} from '../visuals/index.js';
import {esc} from '../core/html.js';
export const render=(s,c)=>'<div class="va-grid va-g'+Math.min(3,s.items.length)+'">'+s.items.map(x=>c.enter(p=>itemIcon(x,{size:32})+'<div class="va-big">'+esc(Number((Number(x.value)*p).toFixed(x.decimals??0)))+esc(x.unit??'%')+'</div><p><b>'+esc(x.title)+'</b> · '+esc(x.text)+'</p>','va-metric',{at:x.enterAt,duration:.9})).join('')+'</div>';
