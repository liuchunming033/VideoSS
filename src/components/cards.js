import {tile} from '../core/html.js';
export const render=(s,c)=>'<div class="va-grid va-g'+Math.min(s.items.length,3)+'">'+s.items.map((x,i)=>tile(c,x,i,i===1)).join('')+'</div>';
