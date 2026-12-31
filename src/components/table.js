import {itemIcon} from '../visuals/index.js';
import {esc} from '../core/html.js';
export const render=(s,c)=>'<table class="va-table"><thead><tr>'+ (s.columns||['维度','工程活动','衡量标准']).map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+s.items.map(x=>c.enter('<td><b>'+itemIcon(x,{size:22})+esc(x.title)+'</b></td><td>'+esc(x.text)+'</td><td>'+esc(x.value)+'</td>','',{tag:'tr',at:x.enterAt,preset:'fade-in'})).join('')+'</tbody></table>';
