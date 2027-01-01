// Exact relative timestamps when provided; otherwise explicitly approximate by character weight.
const clean=s=>String(s).replace(/[\r\n]+/g,' ').replace(/[\u0000-\u001f]/g,' ').trim();
function chunkText(text,max=22){const out=[];let rest='';for(const c of Array.from(clean(text))){rest+=c;if(rest.length>=max||/[。！？；!?]/.test(c)){out.push(rest);rest=''}}if(rest)out.push(rest);return out}
// Align provider word timestamps to every letter/digit of the original narration.
// Punctuation is kept from the narration text because TTS timestamps usually drop it.
export const normText=s=>String(s??'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function charTiming(text,words=[]){
 const target=[...normText(text)],stream=[];
 for(const w of words)for(const ch of normText(w.text))stream.push({ch,start:w.start,end:w.end});
 const st=new Array(target.length),en=new Array(target.length);let j=0,misses=0;
 for(let i=0;i<target.length;i++){let k=-1;for(let d=0;d<4&&j+d<stream.length;d++)if(stream[j+d].ch===target[i]){k=j+d;break}
  if(k>=0){st[i]=stream[k].start;en[i]=stream[k].end;j=k+1}else misses++}
 for(let i=0;i<target.length;i++)if(st[i]===undefined){let a=i-1;while(a>=0&&st[a]===undefined)a--;let b=i+1;while(b<target.length&&st[b]===undefined)b++;
  const t0=a>=0?en[a]:0,t1=b<target.length?st[b]:(words.at(-1)?.end??t0);st[i]=t0+(t1-t0)*(i-a)/(b-a);en[i]=st[i]+.05}
 return {st,en,misses,chars:target.length};
}
// Sentence-first captions: always break after 。！？；, break before exceeding max visible characters at ，、：.
export function punctuationCues(text,timing,duration,max=18){
 const cues=[],parts=clean(text).match(/[^，。；：？！、,;:?!]+[，。；：？！、,;:?!]?/g)||[clean(text)];let idx=0,chunk='';
 const r=x=>Math.round(x*1000)/1000;
 const flush=()=>{const n=normText(chunk).length;if(!n){chunk='';return}
  cues.push({text:chunk.replace(/[，；：、,;:]$/,'').trim(),start:r(Math.max(0,timing.st[idx]-.05)),end:r(Math.min(duration,timing.en[idx+n-1]+.12))});idx+=n;chunk=''};
 for(const part of parts){if(normText(chunk+part).length>max&&normText(chunk).length)flush();chunk+=part;if(/[。；？！?!;]$/.test(part))flush()}
 flush();
 for(let i=1;i<cues.length;i++)if(cues[i].start<cues[i-1].end)cues[i-1].end=cues[i].start;
 return cues.filter(c=>c.end>c.start);
}
export function sceneCues(text,duration,words=[],explicit=[]){
 if(!text||duration<=0)return {mode:'none',cues:[]};
 if(explicit.length){
  let last=0;const cues=explicit.map(x=>{if(typeof x.text!=='string'||!x.text.trim()||!Number.isFinite(x.start)||!Number.isFinite(x.end)||x.start<last||x.end<=x.start||x.end>duration+.001)throw Error('Invalid external subtitle cue');last=x.end;return {text:clean(x.text),start:x.start,end:Math.min(duration,x.end)}});
  return {mode:'external-timestamps',cues};
 }
 if(words.length){const timing=charTiming(text,words);if(timing.chars&&timing.misses<=timing.chars*.2){const cues=punctuationCues(text,timing,duration);if(cues.length)return {mode:'provider-timestamps',cues,timing}}}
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
