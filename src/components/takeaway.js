import {tile} from '../core/html.js';
export const render=(s,c)=>'<div class="va-grid va-g'+Math.min(3,s.items.length)+'">'+s.items.map((x,i)=>tile(c,x,i,i===s.items.length-1)).join('')+'</div>';
