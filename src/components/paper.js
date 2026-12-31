import {itemIcon} from '../visuals/index.js';
import {esc,tile} from '../core/html.js';
export const render=(s,c)=>'<div class="va-grid va-g2">'+tile(c,s.items[0],0,true)+c.enter(itemIcon(s.items[1],{size:28})+'<small>证据 / REFERENCE</small><h5>'+esc(s.items[1].title)+'</h5><p>'+esc(s.items[1].text)+'</p>'+(s.items[1].image?'<img class="va-evidence-image" src="'+esc(s.items[1].image)+'" alt="'+esc(s.items[1].alt||s.items[1].title)+'">':'')+'<small>'+esc(s.items[1].citation||'示例占位，请提供真实来源')+'</small>','va-evidence')+'</div>';
