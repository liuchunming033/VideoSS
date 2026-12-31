import {itemIcon} from '../visuals/index.js';
import {esc} from '../core/html.js';
export const render=(s,c)=>'<div class="va-layers">'+s.items.map((x,i)=>c.enter('<b>'+itemIcon(x,{size:30})+esc(x.title)+'</b><span>'+esc(x.text)+'</span>','va-layer'+(i===1?' va-em':''),{at:x.enterAt})).join('')+'</div>';
