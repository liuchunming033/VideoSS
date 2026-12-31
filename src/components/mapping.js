import {itemIcon} from '../visuals/index.js';
import {esc,arrow} from '../core/html.js';
export const render=(s,c)=>'<div class="va-mapping">'+s.items.map((x,i)=>c.enter('<div class="va-map-cell">'+itemIcon(x,{size:28})+esc(x.title)+'</div>'+arrow+'<div class="va-map-cell va-map-target">'+esc(x.text)+'</div>','va-map-row',{at:x.enterAt})).join('')+'</div>';
