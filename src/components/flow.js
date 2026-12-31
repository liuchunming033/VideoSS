import {tile,arrow} from '../core/html.js';
export const render=(s,c)=>'<div class="va-flow">'+s.items.map((x,i)=>(i?c.enter(arrow,'va-arrow-wrap',{preset:'fade-in'}):'')+tile(c,x,i,i===s.items.length-1)).join('')+'</div>';
