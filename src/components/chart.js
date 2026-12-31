import {itemIcon} from '../visuals/index.js';
import {esc,pct} from '../core/html.js';
export const render=(s,c)=>'<div class="va-chart"><div class="va-chart-axis">100%<br>75%<br>50%<br>25%<br>0%</div>'+s.items.map(x=>c.enter(p=>'<div class="va-pillar-track"><i style="height:'+pct(x.value)*p+'%"><b>'+esc(x.value)+'%</b></i></div><span>'+itemIcon(x,{size:20})+esc(x.title)+'</span>','va-pillar',{at:x.enterAt,duration:.8,preset:'fade-in'})).join('')+'</div>';
