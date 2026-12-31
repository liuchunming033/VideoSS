import {esc,clock} from '../core/html.js';
import {themeStyle} from '../themes/index.js';
import {editorialBrand} from '../themes/editorial.js';
import {clamp} from '../animations/presets.js';
export function stage(spec,body,{theme='editorial',tone='research',series='',brand=theme==='editorial'?editorialBrand:'ENGINEERING NOTES',footer='',chapter='',time=0,totalTime=time,totalDuration=spec.duration}={}){
 const name=spec.component,editorial=theme==='editorial';
 const header=editorial?
 '<header class="va-top"><strong>'+esc(series||spec.kicker||'技术解读')+'</strong><span>'+esc(brand)+'</span></header>':
 '<header class="va-top"><strong>'+esc(brand)+'</strong><span class="va-chapter">'+esc(chapter||spec.kicker||'技术解读')+'</span><span>'+clock(totalTime)+' / '+clock(totalDuration)+'</span></header>';
 const foot=editorial?
 '<div class="va-bottom"><span>'+esc(spec.subtitle||footer)+'</span><small>AI / TECH</small></div>':
 '<div class="va-bottom">'+esc(spec.subtitle)+'</div><div class="va-progress" style="width:'+clamp(totalTime/totalDuration)*100+'%"></div>';
 return '<section class="va-stage" data-component="'+esc(name)+'" data-theme="'+esc(theme)+'" style="'+themeStyle(theme,tone)+'">'+header+'<div class="va-scene">'+(!['cover','hook'].includes(name)?'<h4>'+esc(spec.title)+'</h4>':'')+'<div class="va-content">'+body+'</div></div><div class="va-source">'+esc(spec.source)+'</div>'+foot+'</section>';
}
