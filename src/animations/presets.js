export const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
export const round=v=>Math.round(v*1000)/1000;
export const presets=Object.freeze({
  'fade-up':p=>({opacity:p,transform:'translateY('+round((1-p)*18)+'px)'}),
  'fade-in':p=>({opacity:p,transform:'none'}),
  'slide-left':p=>({opacity:p,transform:'translateX('+round((1-p)*24)+'px)'}),
  'scale-in':p=>({opacity:p,transform:'scale('+round(0.94+0.06*p)+')'}),
  'wipe':p=>({opacity:1,transform:'none',clipPath:'inset(0 '+round(100*(1-p))+'% 0 0)'}),
  'none':p=>({opacity:p>0?1:0,transform:'none'})
});
export function progress(time,at,duration=.55){const x=clamp((time-at)/duration);return 1-(1-x)**3}
export function motionStyle(name,time,at,duration=.55){
  const fn=presets[name];if(!fn)throw new Error('Unknown animation: '+name);
  const raw=fn(progress(time,at,duration));
  return Object.entries(raw).map(([key,value])=>key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+':'+roundIfNum(value)).join(';');
}
const roundIfNum=x=>typeof x==='number'?round(x):x;
