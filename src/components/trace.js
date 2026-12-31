import {itemIcon} from '../visuals/index.js';
import {esc} from '../core/html.js';
export const render=(s,c)=>'<div class="va-trace">'+s.items.map((x,i)=>c.enter((x.icon?itemIcon(x,{size:29}):'<span class="va-dot">'+(i+1)+'</span>')+'<b>'+esc(x.title)+'</b><span>'+esc(x.text)+'</span>','va-trace-row',{at:x.enterAt})).join('')+'</div>';
