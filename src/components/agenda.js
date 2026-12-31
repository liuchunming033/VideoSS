import {tile} from '../core/html.js';
export const render=(s,c)=>'<div class="va-grid va-g2">'+s.items.map((x,i)=>tile(c,x,i)).join('')+'</div>';
