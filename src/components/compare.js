import {tile,arrow} from '../core/html.js';
export const render=(s,c)=>'<div class="va-flow">'+tile(c,s.items[0],0)+c.enter(arrow,'va-arrow-wrap',{preset:'fade-in'})+tile(c,s.items[1],1,true)+'</div>';
