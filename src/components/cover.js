import {itemIcon} from '../visuals/index.js';
import {esc} from '../core/html.js';
export const render=(s,c)=>'<div class="va-cover">'+c.enter('<strong>'+esc(s.headline||s.title)+'</strong>','',{preset:'fade-in'})+c.enter('<div class="va-statement">'+esc(s.title)+'</div>')+c.enter('<div class="va-tags">'+s.items.map(x=>'<span>'+itemIcon(x,{size:24})+esc(x.title)+'</span>').join('')+'</div>')+'</div>';
