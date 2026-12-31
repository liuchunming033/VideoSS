import {itemIcon} from '../visuals/index.js';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pad=n=>String(Math.floor(n)).padStart(2,'0');
export const clock=t=>pad(t/60)+':'+pad(t%60);
export function tile(ctx,x,i,em=false,extra={}) {
 const body=itemIcon(x)+'<span class="va-tiny"'+(x.label?' data-explicit':'')+'>'+esc(x.label||String(i+1).padStart(2,'0'))+'</span><h5>'+esc(x.title)+'</h5><p>'+esc(x.text)+'</p>';
 return ctx.enter(body,'va-tile'+(em?' va-em':''),{...extra,at:x.enterAt??extra.at});
}
export const arrow='<span class="va-arrow" aria-hidden="true">→</span>';
export const pct=x=>Math.max(0,Math.min(100,Number(x)));
