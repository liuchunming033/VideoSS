import {esc,tile} from '../core/html.js';
export const render=(s,c)=>c.enter('<div class="va-statement">'+esc(s.title)+'</div>')+'<div class="va-grid va-g2">'+s.items.map((x,i)=>tile(c,x,i,i===1)).join('')+'</div>';
