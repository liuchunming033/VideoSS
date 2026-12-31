import {tile,arrow} from '../core/html.js';
// 2–6 steps: direction is indicated by numbered cards, a return track closes the loop.
export const render=(s,c)=>'<div class="va-loop"><div class="va-grid va-g3">'+s.items.map((x,i)=>tile(c,x,i,i===s.items.length-1)).join('')+'</div>'+c.enter('<span>↶</span><span>反馈 → 下一轮</span><span>↺</span>','va-return',{preset:'wipe'})+'</div>';
