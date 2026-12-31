import {itemIcon} from '../visuals/index.js';
import {esc} from '../core/html.js';
export const render=(s,c)=>c.enter(esc(s.items[0].title),'va-code',{preset:'fade-in'})+c.enter('<p>'+itemIcon(s.items[0],{size:24})+esc(s.items[0].text)+'</p>','va-caption-box');
