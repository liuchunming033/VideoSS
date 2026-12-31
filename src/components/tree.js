import {itemIcon} from '../visuals/index.js';
import {esc} from '../core/html.js';
export const render=(s,c)=>'<div class="va-tree">'+s.items.map(x=>c.enter(itemIcon(x,{size:21})+esc(x.title),'',{at:x.enterAt,preset:'fade-in'})).join('')+'</div>';
