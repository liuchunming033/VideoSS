import {itemIcon} from '../visuals/index.js';
import {esc,pct} from '../core/html.js';
export const render=(s,c)=>'<div class="va-bars">'+s.items.map(x=>c.enter(p=>'<span>'+itemIcon(x,{size:23})+esc(x.title)+'</span><div class="va-bar"><i style="width:'+pct(x.value)*p+'%"></i></div><b>'+esc(x.value)+'%</b>','va-bar-row',{at:x.enterAt,duration:.8})).join('')+'</div>';
