// Exact relative timestamps when provided; otherwise explicitly approximate by character weight.
const clean=s=>String(s).replace(/[\r\n]+/g,' ').replace(/[\u0000-\u001f]/g,' ').trim();
function chunkText(text,max=22){const out=[];let rest='';for(const c of Array.from(clean(text))){rest+=c;if(rest.length>=max||/[。！？；!?]/.test(c)){out.push(rest);rest=''}}if(rest)out.push(rest);return out}
export function sceneCues(text,duration,words=[],explicit=[]){
 if(!text||duration<=0)return {mode:'none',cues:[]};
 if(explicit.length){
  let last=0;const cues=explicit.map(x=>{if(typeof x.text!=='string'||!x.text.trim()||!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start<last||x.end<=x.start||x.end>duration+.001)throw Error('Invalid external subtitle cue');last=x.end;return {text:clean(x.text),start:x.start,end:Math.min(duration,x.end)}});
  return {mode:'external-timestamps',cues};
 }
 const sorted=words.filter(x=>x.start<duration&&x.end>x.start).sort((a,b)=>a.start-b.start);
 if(sorted.length){const cues=[];let current=null,last=0;for(const w of sorted){const start=Math.max(last,w.start),end=Math.min(duration,w.end);if(end<=start)continue;const t=clean(w.text);if(!t)continue;
  if(current&&((current.text+t).length>22||start-current.end>.5)){cues.push(current);current=null}
  if(!current)current={text:t,start,end};else{current.text+=t;current.end=end}
  last=end;if(/[。！？；!?]$/.test(t)){cues.push(current);current=null}
 }if(current)cues.push(current);if(cues.length)return {mode:'provider-timestamps',cues};}
 const parts=chunkText(text),total=parts.reduce((n,p)=>n+Array.from(p).length,0);let chars=0;
 return {mode:'estimated-by-text-weight',cues:parts.map(t=>{const start=duration*chars/total;chars+=Array.from(t).length;return {text:t,start,end:duration*chars/total}})};
}
const stamp=(t,sep)=>{const ms=Math.max(0,Math.round(t*1000)),p=(n,l=2)=>String(n).padStart(l,'0');return p(Math.floor(ms/3600000))+':'+p(Math.floor(ms/60000)%60)+':'+p(Math.floor(ms/1000)%60)+sep+p(ms%1000,3)};
export function srt(cues){return cues.map((c,i)=>(i+1)+'\n'+stamp(c.start,',')+' --> '+stamp(c.end,',')+'\n'+clean(c.text).replaceAll('-->','→')+'\n').join('\n')}
export function vtt(cues){return 'WEBVTT\n\n'+cues.map(c=>stamp(c.start,'.')+' --> '+stamp(c.end,'.')+'\n'+clean(c.text).replaceAll('-->','→').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'\n').join('\n')}
