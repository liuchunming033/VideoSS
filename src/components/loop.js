import {esc,tile} from '../core/html.js';
import {itemIcon} from '../visuals/index.js';
// 2–6 steps: direction is indicated by numbered cards, a return track closes the loop.
export function render(s,c){
 if(s.stateFlow){
  const {fixedWeight,inputLabel}=s.stateFlow;
  const cues=s.items.map((_,i)=>{const at=s.duration*(i/s.items.length);return {...c.cue({at,duration:Math.min(.05,s.duration*(1/s.items.length)),preset:'none'}),index:i};});
  const active=Math.max(0,cues.findLastIndex(cue=>c.time>=cue.at));
  const steps=s.items.map((x,i)=>{
   const state=i===active?'current':i<active?'past':'future';
   const at=cues[i].at;
   return '<div class="va-state-step" data-state="'+state+'" data-state-index="'+i+'"'+(i===active?' aria-current="step"':'')+'><span class="va-state-number">h<sub>'+(i+1)+'</sub></span><strong>'+(x.icon?itemIcon(x,{size:17}):'')+esc(x.title)+'</strong>'+(x.text?'<p>'+esc(x.text)+'</p>':'')+'</div>'+(i<s.items.length-1?'<span class="va-state-reuse" aria-hidden="true">↻ 复用</span>':'');
  }).join('');
  return '<div class="va-state-flow" data-state-phase="run" data-state-active="'+active+'" data-fixed-weight="'+esc(fixedWeight)+'"><div class="va-state-header"><div class="va-state-fixed"><small>固定模型参数</small><strong>'+esc(fixedWeight)+'</strong><span>每次循环都不变</span></div><div class="va-state-input"><small>输入</small><strong>'+esc(inputLabel||'x₀')+'</strong><span>每一轮都可重新读取</span></div><div class="va-state-sequence" aria-label="状态演化顺序">'+(active+1)+' / '+s.items.length+' 次状态</div></div><div class="va-state-rail">'+steps+'</div><div class="va-state-footer"><span class="va-state-arrow">↻ 同一次变换反复执行</span><span>改变的是隐藏状态 h<sub>t</sub>，不是权重</span></div></div>';
 }
 if(!s.loopControl)return '<div class="va-loop"><div class="va-grid va-g3">'+s.items.map((x,i)=>tile(c,x,i,i===s.items.length-1)).join('')+'</div>'+c.enter('<span>↶</span><span>反馈 → 下一轮</span><span>↺</span>','va-return',{preset:'wipe'})+'</div>';
 const {budget,rounds,outcome,successLabel,exhaustedLabel}=s.loopControl;
 const end=s.duration*.84;
 const total=rounds*s.items.length;
 for(let i=0;i<total;i++)c.cue({at:end*i/total,duration:.05,preset:'none'});
 c.cue({at:end,duration:.05,preset:'none'});
 const finished=c.time>=end;
 const cursor=Math.min(total-1,Math.max(0,Math.floor((c.time/end)*total+1e-9)));
 const round=Math.floor(cursor/s.items.length)+1;
 const active=finished?-1:cursor%s.items.length;
 const remaining=budget-round;
 const steps=s.items.map((x,i)=>'<div class="va-loop-step" data-active="'+(i===active)+'"'+(i===active?' aria-current="step"':'')+'><strong>'+itemIcon(x,{size:16})+esc(x.title)+'</strong>'+(x.text?'<span>'+esc(x.text)+'</span>':'')+'</div>').join('<span class="va-loop-arrow" aria-hidden="true">→</span>');
 const exit=(status,label)=>'<div class="va-loop-exit" data-selected="'+(finished&&outcome===status)+'"><span>'+(status==='success'?'达成后退出':'额度耗尽后退出')+'</span><strong>'+esc(label)+'</strong></div>';
 return '<div class="va-loop-control" data-round="'+round+'" data-remaining="'+remaining+'" data-outcome="'+(finished?outcome:'running')+'"><div class="va-loop-budget"><span>第 <b>'+round+'</b> 轮 / 最多 '+budget+' 轮</span><span class="va-loop-meter" aria-hidden="true">'+Array.from({length:budget},(_,i)=>'<i data-used="'+(i<round)+'"></i>').join('')+'</span><span>剩余 <b>'+remaining+'</b> 轮</span></div><div class="va-loop-rail">'+steps+'</div><div class="va-loop-return" data-running="'+!finished+'">↶ 条件未满足且还有额度 → 下一轮</div><div class="va-loop-exits">'+exit('success',successLabel)+exit('exhausted',exhaustedLabel)+'</div></div>';
}
