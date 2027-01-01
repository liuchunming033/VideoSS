import {hasIcon} from '../visuals/index.js';
import {extensionComponents} from '../extensions/index.js';
import {components} from '../components/registry.js';
import {themes} from '../themes/index.js';
import {presets} from '../animations/presets.js';
import {coverTemplates,coverTones,coverRatios} from '../components/covers/index.js';
import {spotlightAt} from '../components/text-spotlight.js';
import {equationStepAt} from '../components/equation-steps.js';
import {funnelAt} from '../components/data-funnel.js';
import {annotationSchedule} from '../components/annotated-figure.js';
import {dialAt} from '../components/parameter-dials.js';
import {mergeAt} from '../components/token-merge.js';
import {denoiseAt} from '../components/denoise-steps.js';
import {changeAt} from '../components/prefix-cache.js';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
function checkText(errors,v,path,max,required=false){
 if(v===undefined&&!required)return;
 if(typeof v!=='string'||v.length>max||(required&&!v.trim()))errors.push(path+' must be '+(required?'nonempty ':'')+'text (max '+max+')');
}
function checkLines(errors, value, path, max, lines, required=true){
 checkText(errors,value,path,max,required);
 if(typeof value==='string'&&value.split(/\r\n|\r|\n/).length>lines)errors.push(path+' must be at most '+lines+' lines');
}
const matrixStates=['pending','pass','fail'];
const versionedMatrix=s=>s.component==='test-matrix'&&s.matrixVersions!==undefined;
const timedReview=s=>versionedMatrix(s)||['architecture-focus','content-retention'].includes(s.component);
function checkDeepDive(errors,s){
 const items=Array.isArray(s.items)?s.items:[];
 if(timedReview(s)&&s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(s.matrixVersions!==undefined&&s.component!=='test-matrix')errors.push('matrixVersions requires a test-matrix scene');
 if(s.component==='architecture-focus'&&s.links!==undefined){
  if(!Array.isArray(s.links)||s.links.length>12)errors.push('links requires up to 12 directed connections');
  else{
   const seen=new Set();
   for(const [i,edge] of s.links.entries()){
    if(!object(edge)||Object.keys(edge).some(k=>!['from','to','label'].includes(k))||!Number.isInteger(edge.from)||!Number.isInteger(edge.to)||!finite(edge.from,0,items.length-1)||!finite(edge.to,0,items.length-1)||edge.from===edge.to){errors.push(`links[${i}] requires different valid from/to node indexes`);continue;}
    const key=`${edge.from}:${edge.to}`;if(seen.has(key))errors.push(`links[${i}] duplicates a directed connection`);seen.add(key);
    checkLines(errors,edge.label,`links[${i}].label`,16,1,false);
   }
  }
 }
 if(s.component==='content-retention'){
  const v=s.roundLabels;
  if(!Array.isArray(v)||v.length<2||v.length>5)errors.push('roundLabels requires 2–5 rounds');
  else{v.forEach((label,i)=>checkLines(errors,label,`roundLabels[${i}]`,12,1));if(new Set(v).size!==v.length)errors.push('roundLabels must be unique');}
 }
 if(versionedMatrix(s)){
  const v=s.matrixVersions;
  if(!Array.isArray(v)||v.length<3||v.length>5)errors.push('matrixVersions requires 3–5 versions');
  else for(const [i,version] of v.entries()){
   if(!object(version)||Object.keys(version).some(k=>!['label','detail'].includes(k)))errors.push(`matrixVersions[${i}] must be a version object`);
   else{checkLines(errors,version.label,`matrixVersions[${i}].label`,16,1);checkLines(errors,version.detail,`matrixVersions[${i}].detail`,72,2,false);}
  }
  if(s.matrixLabels!==undefined)errors.push('matrixLabels is only used in the two-version mode');
  if(s.focusIndex!==undefined&&(!Number.isInteger(s.focusIndex)||!finite(s.focusIndex,0,items.length-1)))errors.push('focusIndex must reference a test case');
 }
}
function checkDeepDiveItem(errors,s,x,p){
 if(!timedReview(s))return;
 if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 checkLines(errors,x.title,p+'.title',16,1);
 if(s.component==='architecture-focus')checkLines(errors,x.text,p+'.text',80,3);
 if(s.component==='content-retention'){
  checkLines(errors,x.text,p+'.text',26,1);
  if(x.pinned!==undefined&&typeof x.pinned!=='boolean')errors.push(p+'.pinned must be boolean');
  if(!Array.isArray(x.history)||x.history.length!==s.roundLabels?.length)errors.push(p+'.history requires one state per round');
  else for(const [j,h] of x.history.entries()){
   const at=`${p}.history[${j}]`;
   if(!object(h)||Object.keys(h).some(k=>!['status','value'].includes(k))||!['kept','changed','lost'].includes(h.status))errors.push(at+' must be kept, changed or lost');
   else if(x.pinned&&h.status!=='kept')errors.push(at+' pinned facts must be kept');
   else if(h.status==='changed'){checkLines(errors,h.value,at+'.value',26,1);if(typeof h.value==='string'&&h.value.trim()===x.text?.trim?.())errors.push(at+' changed value must differ from the original');}
   else if(h.value!==undefined)errors.push(at+'.value only applies to changed facts');
  }
 }
 if(versionedMatrix(s)){
  checkLines(errors,x.text,p+'.text',48,2,false);checkLines(errors,x.detail,p+'.detail',84,2,false);
  if(!Array.isArray(x.results)||x.results.length!==s.matrixVersions?.length||x.results.some(r=>!matrixStates.includes(r)))errors.push(p+'.results requires one pass, fail or pending state per version');
 }
}
function checkExplainerScene(errors,s){
 const items=Array.isArray(s.items)?s.items:[];
 if(s.component==='text-spotlight'&&items.length>=2){
  let previous=-1;
  for(const [i,x] of items.entries()){
   const at=x?.enterAt??spotlightAt(s.duration,i,items.length);
   if(!(at>previous)){errors.push('text-spotlight enterAt cues must be strictly increasing');break;}
   previous=at;
  }
 }
 if(s.component==='retrieval-ranking'){
  const q=s.queryTerms;
  if(!Array.isArray(q)||q.length<1||q.length>3)errors.push('queryTerms requires 1–3 unique terms');
  else{
   q.forEach((term,i)=>checkLines(errors,term,'queryTerms['+i+']',12,1));
   if(new Set(q.map(v=>typeof v==='string'?v.trim():v)).size!==q.length)errors.push('queryTerms must be unique');
  }
  if(new Set(items.map(item=>typeof item?.title==='string'?item.title.trim():null)).size!==items.length)errors.push('Candidate titles must be unique');
 }
 if(s.loopControl!==undefined){
  const v=s.loopControl;
  if(s.component!=='loop'||!object(v))errors.push('loopControl requires a loop scene and an object');
  else{
   if(!Number.isInteger(v.budget)||!finite(v.budget,1,5))errors.push('loopControl.budget must be an integer from 1 to 5');
   if(!Number.isInteger(v.rounds)||!finite(v.rounds,1,v.budget))errors.push('loopControl.rounds must be an integer from 1 to budget');
   if(!['success','exhausted'].includes(v.outcome)||(v.outcome==='exhausted'&&v.rounds!==v.budget))errors.push('loopControl.outcome must be success, or exhausted with all rounds used');
   for(const k of ['successLabel','exhaustedLabel'])checkLines(errors,v[k],'loopControl.'+k,24,1);
   if(Object.keys(v).some(k=>!['budget','rounds','outcome','successLabel','exhaustedLabel'].includes(k)))errors.push('Unknown loopControl field');
  }
  }
 if(s.stateFlow!==undefined){
  const v=s.stateFlow;
  if(s.component!=='loop'||!object(v))errors.push('stateFlow requires a loop scene and an object');
  else{
   if(v.fixedWeight===undefined)checkLines(errors,v.fixedWeight,'stateFlow.fixedWeight',26,1,true);else checkLines(errors,v.fixedWeight,'stateFlow.fixedWeight',26,1);
   checkLines(errors,v.inputLabel,'stateFlow.inputLabel',24,1,false);
   if(Object.keys(v).some(k=>!['fixedWeight','inputLabel'].includes(k)))errors.push('Unknown stateFlow field');
   if(s.loopControl!==undefined)errors.push('loopControl and stateFlow cannot be combined on one loop scene');
  }
 }
 if(s.component==='bars'){
  if(s.barsMode!==undefined&&!['percent','delta','log'].includes(s.barsMode))errors.push('barsMode must be percent, delta or log');
  checkLines(errors,s.unit,'unit',10,1,false);
  if(s.barsMode==='delta'&&!finite(s.baseline,-1e15,1e15))errors.push('delta bars require a finite baseline');
  if(s.barsMode==='log'&&s.baseline!==undefined&&(!finite(s.baseline,1e-9,1e18)||s.baseline<=0))errors.push('log bars baseline must be positive');
 }
 if(s.barsMode!==undefined&&s.component!=='bars')errors.push('barsMode only applies to bars');
 if((s.component==='text-spotlight'||s.component==='retrieval-ranking'||s.component==='loop'&&(s.loopControl!==undefined||s.stateFlow!==undefined))&&s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
}
function checkExplainerItem(errors,s,x,p){
 if(s.component==='text-spotlight'){
  checkLines(errors,x.title,p+'.title',48,1);
  checkLines(errors,x.text,p+'.text',105,3);
 }else if(s.component==='retrieval-ranking'){
  checkLines(errors,x.title,p+'.title',22,1);
  checkLines(errors,x.text,p+'.text',40,1,false);
  const v=x.scores;
  if(!Array.isArray(v)||v.length!==(Array.isArray(s.queryTerms)?s.queryTerms.length:0)||!v.some(n=>n!==null)||v.some(n=>n!==null&&(!finite(n,0,10000)||n<=0)))errors.push(p+'.scores needs one null or positive score (up to 10000) per query term and at least one hit');
 }else if(s.component==='loop'&&s.loopControl!==undefined){
  checkLines(errors,x.title,p+'.title',12,1);
  checkLines(errors,x.text,p+'.text',24,1,false);
 }else if(s.component==='loop'&&s.stateFlow!==undefined){
  checkLines(errors,x.title,p+'.title',16,1);
  checkLines(errors,x.text,p+'.text',32,1,false);
 }
 if((s.component==='retrieval-ranking'||s.component==='loop'&&(s.loopControl!==undefined||s.stateFlow!==undefined))&&x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
}
const embeddedRaster=v=>typeof v==='string'&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(v);
const researchOwnTiming=['equation-steps','data-funnel','frame-transform','deadline-race','duplicate-fold','annotated-figure'];
function checkResearchScene(errors,s){
 const items=Array.isArray(s.items)?s.items:[];
 if(researchOwnTiming.includes(s.component)&&s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(s.component==='equation-steps'){
  if(s.variables!==undefined){
   if(!Array.isArray(s.variables)||s.variables.length<1||s.variables.length>4)errors.push('variables requires 1–4 symbol definitions');
   else s.variables.forEach((v,i)=>{
    const at=`variables[${i}]`;
    if(!object(v)||Object.keys(v).some(k=>!['symbol','meaning'].includes(k))){errors.push(at+' requires symbol and meaning');return;}
    checkLines(errors,v.symbol,at+'.symbol',10,1,true);checkLines(errors,v.meaning,at+'.meaning',40,1,true);
   });
  }
  if(items.length>=2){
   let prev=-1;
   for(const [i,x] of items.entries()){
    const at=x?.enterAt??equationStepAt(s.duration,i,items.length);
    if(!(at>prev)){errors.push('equation-steps enterAt cues must be strictly increasing');break;}prev=at;
   }
  }
 }
 if(s.component==='data-funnel'){
  checkLines(errors,s.unit,'unit',8,1,false);
  if(items.length>=2){
   let prev=-1;
   for(const [i,x] of items.entries()){
    const at=x?.enterAt??funnelAt(s.duration,i,items.length);
    if(!(at>prev)){errors.push('data-funnel enterAt cues must be strictly increasing');break;}prev=at;
    if(i>0&&Number.isFinite(x?.value)&&x.value>items[i-1].value)errors.push('data-funnel values must not increase between stages');
   }
  }
 }
 if(s.component==='frame-transform'){
  if(s.wipeDirection!==undefined&&!['left-to-right','right-to-left'].includes(s.wipeDirection))errors.push('wipeDirection must be left-to-right or right-to-left');
  if(s.focusRegions!==undefined){
   if(!Array.isArray(s.focusRegions)||s.focusRegions.length<1||s.focusRegions.length>3)errors.push('focusRegions must contain 1–3 entries when provided');
   else s.focusRegions.forEach((r,i)=>{
    const at=`focusRegions[${i}]`;
    if(!object(r)||Object.keys(r).some(k=>!['x','y','w','h','label'].includes(k))||!['x','y','w','h'].every(k=>finite(r[k],0,1))){errors.push(at+' requires normalized x, y, w, h in [0,1]');return;}
    if(r.w<=.01||r.h<=.01||r.x+r.w>1+1e-9||r.y+r.h>1+1e-9)errors.push(at+' must fit inside the image with w,h > 0.01');
    checkLines(errors,r.label,at+'.label',14,1,true);
   });
  }
 }
 if(s.component==='duplicate-fold'){
  checkLines(errors,s.foldLabel,'foldLabel',16,1,false);checkLines(errors,s.unit,'unit',8,1,false);
  if(new Set(items.map(x=>typeof x?.title==='string'?x.title.trim():null)).size!==items.length)errors.push('duplicate-fold record titles must be unique');
 }
 if(s.component==='deadline-race'){
  if(!finite(s.deadline,0,1e6))errors.push('deadline must be a finite number from 0 to 1000000');
  checkLines(errors,s.unit,'unit',8,1,false);checkLines(errors,s.deadlineLabel,'deadlineLabel',24,1,false);
  if(items.length>=2){
   let prev=-1;const spread=Math.min(.45,s.duration-.9);
   for(const [i,x] of items.entries()){
    const at=x?.enterAt??Number((spread*i/items.length).toFixed(6));
    if(!(at>prev)){errors.push('deadline-race enterAt cues must be strictly increasing');break;}prev=at;
   }
  }
 }
 if(s.component==='annotated-figure'){
  if(!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s.image??''))errors.push('image must be an offline PNG, JPEG or WebP data URL');
  checkLines(errors,s.imageAlt,'imageAlt',100,1,false);
  try{annotationSchedule(s.duration,items)}catch(e){errors.push(e.message)}
 }
}
function checkResearchItem(errors,s,x,p){
 if(s.component==='equation-steps'){
  checkLines(errors,x.title,p+'.title',72,1);
  checkLines(errors,x.text,p+'.text',96,2);
  checkLines(errors,x.label,p+'.label',10,1,false);
 }else if(s.component==='data-funnel'){
  checkLines(errors,x.title,p+'.title',14,1);
  checkLines(errors,x.text,p+'.text',52,1,false);
  if(!Number.isInteger(x.value)||!finite(x.value,1,1e15))errors.push(p+'.value must be an integer from 1 to 1e15');
 }else if(s.component==='frame-transform'){
  checkLines(errors,x.title,p+'.title',16,1);
  checkLines(errors,x.alt,p+'.alt',50,1);
  if(!embeddedRaster(x.image))errors.push(p+'.image must be an embedded PNG, JPEG, WebP or GIF data URL');
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }else if(s.component==='duplicate-fold'){
  checkLines(errors,x.title,p+'.title',20,1);
  checkLines(errors,x.value,p+'.value',30,1);
  checkLines(errors,x.text,p+'.text',42,1,false);
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }else if(s.component==='deadline-race'){
  checkLines(errors,x.title,p+'.title',18,1);
  checkLines(errors,x.text,p+'.text',48,1,false);
  if(!finite(x.value,0,1e6))errors.push(p+'.value must be a finite number from 0 to 1000000');
 }else if(s.component==='annotated-figure'){
  checkLines(errors,x.title,p+'.title',12,1);
  checkLines(errors,x.text,p+'.text',40,1,false);
  if(!finite(x.x,0,1)||!finite(x.y,0,1))errors.push(p+' requires normalized x and y coordinates from 0 to 1');
 }
}
const narrativeComponents=['threshold-range','parameter-dials','evidence-gap-matrix','backprop-span'];
const gapStatuses=['reported','absent','unverified','na'];
function checkNarrativeScene(errors,s){
 const items=Array.isArray(s.items)?s.items:[];
 if(narrativeComponents.includes(s.component)&&s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(s.component==='threshold-range'){
  if(!finite(s.min,-1e15,1e15)||!finite(s.max,-1e15,1e15)||!(s.max>s.min))errors.push('min and max must be finite numbers with min < max');
  checkLines(errors,s.unit,'unit',8,1,false);
  if(s.interval!==undefined){
   const v=s.interval;
   if(!object(v)||Object.keys(v).some(k=>!['from','to','label'].includes(k))||!finite(v.from,s.min,s.max)||!finite(v.to,s.min,s.max)||!(v.to>v.from))errors.push('interval requires from < to within [min,max]');
   else checkLines(errors,v.label,'interval.label',18,1,false);
  }
  let prev=-1;
  for(const [i,x] of items.entries()){
   const at=x?.enterAt??Math.min(s.duration*i/items.length,(s.duration-.9)*i/Math.max(1,items.length-1));
   if(!(at>prev)){errors.push('threshold-range enterAt cues must be strictly increasing');break;}prev=at;
  }
 }
 if(s.component==='parameter-dials'){
  let prev=-1;
  for(const [i,x] of items.entries()){
   const at=x?.enterAt??dialAt(s.duration,i,items.length);
   if(!(at>prev)){errors.push('parameter-dials enterAt cues must be strictly increasing');break;}prev=at;
  }
 }
 if(s.component==='evidence-gap-matrix'){
  const sources=s.sources;
  if(!Array.isArray(sources)||sources.length<2||sources.length>4)errors.push('sources requires 2–4 column labels');
  else{
   sources.forEach((v,i)=>checkLines(errors,v,`sources[${i}]`,14,1,true));
   if(new Set(sources.map(v=>typeof v==='string'?v.trim():v)).size!==sources.length)errors.push('sources must be unique');
  }
 }
 if(s.component==='backprop-span'){
  if(!Number.isInteger(s.gradientStart)||!finite(s.gradientStart,0,Math.max(0,items.length-1)))errors.push('gradientStart must reference an existing layer index');
  for(const k of ['forwardLabel','gradientLabel'])checkLines(errors,s[k],k,16,1,false);
  checkLines(errors,s.frozenLabel,'frozenLabel',12,1,false);
  if(items.some(x=>x?.enterAt!==undefined))errors.push('backprop-span does not use items[].enterAt');
 }
}
function checkNarrativeItem(errors,s,x,p){
 if(s.component==='threshold-range'){
  checkLines(errors,x.title,p+'.title',16,1);
  checkLines(errors,x.text,p+'.text',36,1,false);
  if(!finite(x.value,s.min,s.max))errors.push(p+'.value must be a finite number within [min,max]');
 }
 if(s.component==='parameter-dials'){
  checkLines(errors,x.title,p+'.title',14,1);
  checkLines(errors,x.text,p+'.text',28,1,false);
  checkLines(errors,x.unit,p+'.unit',8,1,false);
  if(!finite(x.min,-1e15,1e15)||!finite(x.max,-1e15,1e15)||!(x.max>x.min))errors.push(p+' requires finite min < max');
  if(!finite(x.value,x.min,x.max))errors.push(p+'.value must be a finite number within [min,max]');
 }
 if(s.component==='evidence-gap-matrix'){
  checkLines(errors,x.title,p+'.title',18,1);
  checkLines(errors,x.text,p+'.text',28,1,false);
  if(!Array.isArray(x.cells)||x.cells.length!==s.sources?.length||x.cells.some(v=>!gapStatuses.includes(v)))errors.push(p+'.cells requires one reported, absent, unverified or na status per source');
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }
 if(s.component==='backprop-span'){
  checkLines(errors,x.title,p+'.title',12,1);
  checkLines(errors,x.text,p+'.text',26,1,false);
 }
}

const tokenTimeComponents=['token-merge','denoise-steps','token-heatmap','wake-cycle-timeline'];
function checkTokenTimeScene(errors,s){
 const items=Array.isArray(s.items)?s.items:[];
 if(tokenTimeComponents.includes(s.component)&&s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(s.component==='token-merge'){
  const initial=s.initialTokens;
  if(!Array.isArray(initial)||initial.length<2||initial.length>16)errors.push('initialTokens requires 2–16 tokens');
  else{
   let ok=true;
   initial.forEach((t,i)=>{if(typeof t!=='string'||!t||t.length>12||/[\r\n]/.test(t)){errors.push(`initialTokens[${i}] must be single-line text (max 12)`);ok=false;}});
   if(ok){
    let sequence=initial.slice();
    for(const [i,item] of items.entries()){
     const from=item?.from,to=item?.to;
     if(!Array.isArray(from)||from.length!==2||from.some(v=>typeof v!=='string'||!v||v.length>10||/[\r\n]/.test(v))){errors.push(`items[${i}].from requires two single-line tokens (max 10)`);break;}
     if(typeof to!=='string'||!to||to.length>20||/[\r\n]/.test(to)){errors.push(`items[${i}].to must be single-line text (max 20)`);break;}
     if(to!==from[0]+from[1]){errors.push(`items[${i}].to must equal from[0] + from[1]`);break;}
     let at=-1;for(let j=0;j<sequence.length-1;j++){if(sequence[j]===from[0]&&sequence[j+1]===from[1]){at=j;break;}}
     if(at<0){errors.push(`items[${i}].from pair must be adjacent in the current token sequence`);break;}
     sequence.splice(at,2,to);
    }
   }
  }
  if(items.length>=2){
   let prev=-1;
   for(const [i,item] of items.entries()){
    const at=item?.enterAt??mergeAt(s.duration,i,items.length);
    if(!(at>prev)){errors.push('token-merge enterAt cues must be strictly increasing');break;}
    prev=at;
   }
  }
 }
 if(s.component==='denoise-steps'){
  if(items[0]?.enterAt!==undefined)errors.push('the first denoise step is visible at frame 0; omit items[0].enterAt');
  let prev=-1;
  for(const [i,item] of items.entries()){
   const at=i===0?0:(item?.enterAt??denoiseAt(s.duration,i,items.length));
   if(!(at>prev)){errors.push('denoise-steps enterAt cues must be strictly increasing');break;}
   prev=at;
  }
  if(s.grid!==undefined){
   const grid=s.grid;
   if(!object(grid)||Object.keys(grid).some(k=>!['columns','rows','label'].includes(k))||!Number.isInteger(grid.columns)||!Number.isInteger(grid.rows)||!finite(grid.columns,3,12)||!finite(grid.rows,3,9))errors.push('grid requires integer columns 3–12 and rows 3–9');
   else checkLines(errors,grid.label,'grid.label',16,1,false);
  }
 }
 if(s.component==='token-heatmap'){
  if(!finite(s.min,-1e6,1e6)||!finite(s.max,-1e6,1e6)||!(s.max>s.min))errors.push('token-heatmap requires finite min < max within ±1e6');
  if(s.decimals!==undefined&&(!Number.isInteger(s.decimals)||!finite(s.decimals,0,3)))errors.push('decimals must be integer 0–3');
  checkLines(errors,s.negativeLabel,'negativeLabel',12,1,false);
  checkLines(errors,s.positiveLabel,'positiveLabel',12,1,false);
  if(items.reduce((sum,item)=>sum+String(item?.title??'').length,0)>260)errors.push('token-heatmap total token text must be at most 260 characters');
 }
 if(s.component==='wake-cycle-timeline'){
  checkLines(errors,s.unit,'unit',8,1,false);
  for(const key of ['runLabel','asleepLabel','zeroLabel','wakeLabel'])checkLines(errors,s[key],key,12,1,false);
  if(items.length>=2&&items.every(item=>['run','asleep'].includes(item?.state))){
   if(!items.some(item=>item.state==='run')||!items.some(item=>item.state==='asleep'))errors.push('wake-cycle-timeline requires both run and asleep segments');
   for(let i=1;i<items.length;i++)if(items[i].state===items[i-1].state){errors.push('wake-cycle-timeline segments must alternate between run and asleep');break;}
  }
 }
}
function checkTokenTimeItem(errors,s,x,p){
 if(s.component==='token-merge'){
  checkLines(errors,x.title,p+'.title',28,1);
  checkLines(errors,x.text,p+'.text',48,1,false);
 }
 if(s.component==='denoise-steps'){
  checkLines(errors,x.title,p+'.title',16,1);
  checkLines(errors,x.text,p+'.text',48,1,false);
  checkLines(errors,x.label,p+'.label',10,1,false);
  if(!embeddedRaster(x.image))errors.push(p+'.image must be an embedded PNG, JPEG, WebP or GIF data URL');
  checkLines(errors,x.alt,p+'.alt',60,1,true);
 }
 if(s.component==='token-heatmap'){
  checkLines(errors,x.title,p+'.title',24,1);
  checkLines(errors,x.text,p+'.text',40,1,false);
  if(!finite(x.value,s.min,s.max))errors.push(p+'.value must be a finite number within [min,max]');
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }
 if(s.component==='wake-cycle-timeline'){
  checkLines(errors,x.title,p+'.title',16,1);
  checkLines(errors,x.text,p+'.text',44,1,false);
  if(!['run','asleep'].includes(x.state))errors.push(p+'.state must be run or asleep');
  if(!finite(x.value,0.01,1e6))errors.push(p+'.value must be a finite duration from 0.01 to 1000000');
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }
}

const newBatch2Components=['quota-rebalance','veto-gate','durable-workflow','version-invalidation','memory-lifecycle'];
function checkNewBatch2Scene(errors,s){
 if(newBatch2Components.includes(s.component)&&s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(s.component==='quota-rebalance'){
  let before=0,after=0;
  for(const x of (Array.isArray(s.items)?s.items:[])){before+=Number(x?.value);after+=Number(x?.after)}
  if(!(before>0))errors.push('quota-rebalance values must sum to a positive total');
  if(Math.abs(before-after)>1e-6)errors.push('quota-rebalance items[].after must preserve the same total as items[].value');
  if(s.at!==undefined&&!finite(s.at,0,s.duration-.2))errors.push('quota-rebalance at must fall within [0, duration-0.2]');
 }
 if(s.component==='veto-gate'){
  const g=s.gate;
  if(!object(g))errors.push('veto-gate requires gate {label, triggered}');
  else{
   checkLines(errors,g.label,'gate.label',16,1,true);checkLines(errors,g.text,'gate.text',40,1,false);
   if(typeof g.triggered!=='boolean')errors.push('gate.triggered must be boolean');
  }
 }
 if(s.component==='durable-workflow'){
  const n=Array.isArray(s.items)?s.items.length:0;
  if(!Number.isInteger(s.checkpoint)||!finite(s.checkpoint,1,Math.max(0,n-1)))errors.push('durable-workflow checkpoint must be an integer from 1 to items.length-1');
 }
 if(s.component==='version-invalidation'){
  checkLines(errors,s.change,'change',48,1,true);checkLines(errors,s.version,'version',16,1,false);
 }
 if(s.component==='memory-lifecycle'){
  let keep=0,total=0;
  for(const x of (Array.isArray(s.items)?s.items:[])){total+=Number(x?.value);if(x?.keep)keep+=Number(x?.value)}
  if(!Number.isInteger(s.capacity)||!finite(s.capacity,1,1e9))errors.push('memory-lifecycle capacity must be a positive integer');
  else if(keep>s.capacity)errors.push('memory-lifecycle capacity must hold every keep:true entry');
 }
 if(newBatch2Components.includes(s.component)&&Array.isArray(s.items)&&s.items.some(x=>x?.enterAt!==undefined))errors.push('This component does not use items[].enterAt');
}
function checkExtensionScene(errors,s){
 if(s.extension===undefined)return;
 if(!object(s.extension)){errors.push('extension must be an object');return}
 if(!extensionComponents.includes(s.component))errors.push('extension is only supported on the 23 extended components');
 if(typeof s.extension.type!=='string'||!s.extension.type.trim()||s.extension.type.length>40)errors.push('extension.type must be a non-empty string of at most 40 characters');
 if(s.animations?.length)errors.push('extension layers set their own cue timing; omit animations');
}
const newP2Components=['receding-plan','prompt-patch','bootstrap-ci','streaming-draft','video-patches','cross-frame-attention','filmstrip-review','merge-versions','command-files','weight-inspect','speculative-decode','event-metric-matrix','sampling-loop','queue-batch','graph-explore','trajectory-filter'];
function checkNewP2Scene(errors,s){
 const items=Array.isArray(s.items)?s.items:[];
 if(newP2Components.includes(s.component)&&s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(newP2Components.includes(s.component)&&items.some(x=>x?.enterAt!==undefined))errors.push('This component does not use items[].enterAt');
 if(s.component==='receding-plan'){
  if(s.phaseAt!==undefined){
   if(!Array.isArray(s.phaseAt)||s.phaseAt.length>3||s.phaseAt.some(t=>!finite(t,.2,s.duration-.2)))errors.push('phaseAt must hold up to 3 observation times inside the scene');
   else if(s.phaseAt.some((t,i)=>i&&t<=s.phaseAt[i-1]))errors.push('phaseAt must be strictly increasing');
  }
  if(s.observations!==undefined&&(!Array.isArray(s.observations)||s.observations.length>3))errors.push('observations accepts up to 3 short notes');
  else if(Array.isArray(s.observations))s.observations.forEach((v,i)=>checkLines(errors,v,`observations[${i}]`,60,1,true));
 }
 if(s.component==='prompt-patch'){
  if(!finite(s.weight,0,10))errors.push('weight must be a number from 0 to 10');
  if(s.feedback!==undefined){
   if(!Array.isArray(s.feedback)||s.feedback.length>4)errors.push('feedback accepts 1–4 receipts');
   else s.feedback.forEach((f,i)=>{const q=`feedback[${i}]`;if(!object(f)){errors.push(q+' must be an object');return}if(!finite(f.at,0,s.duration-.2))errors.push(q+'.at outside timeline');if(Number.isInteger(f.line)&&!finite(f.line,0,items.length-1))errors.push(q+'.line outside items');if(Array.isArray(f.lines)&&f.lines.some(v=>!Number.isInteger(v)||v<0||v>=items.length))errors.push(q+'.lines outside items');if(typeof f.text!=='string'||!f.text.trim())errors.push(q+'.text is required')});
  }
 }
 if(s.component==='bootstrap-ci'){
  if(s.questions!==undefined){if(!Array.isArray(s.questions)||s.questions.length>8)errors.push('questions accepts up to 8 labels');else s.questions.forEach((v,i)=>checkText(errors,v,`questions[${i}]`,20,true))}
  if(s.samples!==undefined){
   if(!Array.isArray(s.samples)||s.samples.length>60)errors.push('samples accepts up to 60 preset draws');
   else s.samples.forEach((draw,i)=>{if(!Array.isArray(draw)||!draw.length||draw.some(v=>!Number.isInteger(v)||v<0||v>=(Array.isArray(s.questions)?s.questions.length:8)))errors.push(`samples[${i}] must contain valid question indices`)});
  }
  const n=Array.isArray(s.questions)?s.questions.length:4;
  items.forEach((x,i)=>{if(x?.scores!==undefined){if(!Array.isArray(x.scores)||x.scores.length!==n||x.scores.some(v=>!finite(v,0,100)))errors.push(`items[${i}].scores must give one 0–100 score per question`)}});
  if(s.interval!==undefined&&!finite(s.interval,0,100))errors.push('interval must be 0–100');if(s.confidence!==undefined&&!finite(s.confidence,.01,.999))errors.push('confidence must be between 0.01 and 0.999');
  if(s.observation!==undefined&&!finite(s.observation,-100,100))errors.push('observation must be a finite difference');
 }
 if(s.component==='streaming-draft')checkLines(errors,s.finalText,'finalText',120,3,false);
 if(s.component==='video-patches'){
  if(s.frames!==undefined&&(!Array.isArray(s.frames)||s.frames.length<2||s.frames.length>4))errors.push('frames requires 2–4 labels');else if(Array.isArray(s.frames))s.frames.forEach((v,i)=>checkLines(errors,v,`frames[${i}]`,12,1,true));
  for(const k of ['gridCols','gridRows'])if(s[k]!==undefined&&(!Number.isInteger(s[k])||!finite(s[k],2,6)))errors.push(k+' must be an integer from 2 to 6');
  if(s.channels!==undefined&&(!Number.isInteger(s.channels)||!finite(s.channels,1,8)))errors.push('channels must be an integer from 1 to 8');
  if(s.tokens!==undefined&&(!Number.isInteger(s.tokens)||!finite(s.tokens,1,64)))errors.push('tokens must be an integer from 1 to 64');
 }
 if(s.component==='cross-frame-attention'){
  for(const k of ['gridCols','gridRows'])if(s[k]!==undefined&&(!Number.isInteger(s[k])||!finite(s[k],2,12)))errors.push(k+' must be an integer from 2 to 12');
  const cols=s.gridCols??8,rows=s.gridRows??4;
  items.forEach((x,i)=>{for(const k of ['anchor','target']){const v=x?.[k];if(!object(v)||!Number.isInteger(v.x)||!Number.isInteger(v.y)||!finite(v.x,0,cols-1)||!finite(v.y,0,rows-1))errors.push(`items[${i}].${k} must place an integer cell inside the grid`)}});
 }
 if(s.component==='filmstrip-review'){
  if(s.marks!==undefined){if(!Array.isArray(s.marks)||s.marks.length>6)errors.push('marks accepts up to 6 review flags');else s.marks.forEach((m,i)=>{if(Number.isInteger(m)){if(!finite(m,0,items.length-1))errors.push(`marks[${i}] index outside items`)}else if(object(m)){if(!Number.isInteger(m.index)||!finite(m.index,0,items.length-1))errors.push(`marks[${i}].index outside items`);checkLines(errors,m.label,`marks[${i}].label`,24,1,false)}else errors.push(`marks[${i}] must be an index or {index,label}`)})}
 }
 if(s.component==='command-files'){
  if(s.commands!==undefined){if(!Array.isArray(s.commands)||s.commands.length!==items.length)errors.push('commands must give one command per item');else s.commands.forEach((v,i)=>checkLines(errors,v,`commands[${i}]`,60,1,true))}
 }
 if(s.component==='weight-inspect'){
  if(s.matrix!==undefined){if(!Array.isArray(s.matrix)||s.matrix.length<2||s.matrix.length>8||s.matrix.some(row=>!Array.isArray(row)||row.length<2||row.length>8||row.some(v=>!finite(v,-1e6,1e6))))errors.push('matrix must be a 2–8 by 2–8 numeric grid')}
  if(s.scatter!==undefined){if(!Array.isArray(s.scatter)||s.scatter.length>80||s.scatter.some(x=>!object(x)||!finite(x.x,0,1)||!finite(x.y,0,1)))errors.push('scatter accepts up to 80 points with x and y in 0–1')}
  if(s.bars!==undefined){if(!Array.isArray(s.bars)||s.bars.length<1||s.bars.length>8||s.bars.some(x=>!object(x)||!finite(x.before,-1e6,1e6)||!finite(x.after,-1e6,1e6)))errors.push('bars accepts 1–8 before/after pairs')}
  if(s.trials!==undefined&&(!Number.isInteger(s.trials)||!finite(s.trials,1,1e9)))errors.push('trials must be a positive integer');
 }
 if(s.component==='speculative-decode'&&s.speed!==undefined&&!finite(s.speed,.1,20))errors.push('speed must be between 0.1 and 20');
 if(s.component==='event-metric-matrix'){
  if(!Array.isArray(s.metrics)||s.metrics.length<2||s.metrics.length>6)errors.push('metrics requires 2–6 metric labels');
  else s.metrics.forEach((v,i)=>checkLines(errors,v,`metrics[${i}]`,12,1,true));
  const known=new Set(Array.isArray(s.metrics)?s.metrics:[]);
  items.forEach((x,i)=>{if(!Array.isArray(x?.effects)||!x.effects.length)errors.push(`items[${i}].effects requires at least one metric effect`);else x.effects.forEach((e,j)=>{const q=`items[${i}].effects[${j}]`;if(typeof e==='string'){if(!known.has(e))errors.push(q+' references an unknown metric')}else if(object(e)){if(!known.has(e.metric))errors.push(q+'.metric references an unknown metric');if(!Number.isInteger(e.delta)||!finite(e.delta,-9,9))errors.push(q+'.delta must be an integer from -9 to 9')}else errors.push(q+' must be a metric label or {metric,delta}')})});
  if(items.some(x=>x?.kind!==undefined&&x.kind!=='withdraw'))errors.push('items[].kind may only be withdraw');
 }
 if(s.component==='sampling-loop'){
  if(!Array.isArray(s.temperatures)||s.temperatures.length!==2||s.temperatures.some(v=>!finite(v,.01,5)))errors.push('temperatures requires two numbers from 0.01 to 5');
  if(s.rounds!==undefined&&(!Number.isInteger(s.rounds)||!finite(s.rounds,1,6)))errors.push('rounds must be an integer from 1 to 6');
  if(s.feedback!==undefined&&!finite(s.feedback,-3,3))errors.push('feedback must be between -3 and 3');
  checkLines(errors,s.prompt,'prompt',60,1,false);
 }
 if(s.component==='queue-batch'){
  if(s.arrivals!==undefined){if(!Array.isArray(s.arrivals)||s.arrivals.length!==items.length)errors.push('arrivals must give one arrival per item');else s.arrivals.forEach((a,i)=>{if(Number.isInteger(a)){if(!finite(a,0,s.duration))errors.push(`arrivals[${i}] outside timeline`)}else if(object(a)){if(a.index!==undefined&&!Number.isInteger(a.index))errors.push(`arrivals[${i}].index must be an integer`);if(a.at!==undefined&&!finite(a.at,0,s.duration))errors.push(`arrivals[${i}].at outside timeline`)}else errors.push(`arrivals[${i}] must be an index or {index,at}`)})}
 }
 if(s.component==='graph-explore'){
  items.forEach((x,i)=>{if(x?.parent!==undefined&&typeof x.parent!=='string'&&!Number.isInteger(x.parent))errors.push(`items[${i}].parent must be an id, title or index`);if(x?.value!==undefined&&!finite(x.value,-1e9,1e9))errors.push(`items[${i}].value must be numeric`);if(x?.chosen!==undefined&&typeof x.chosen!=='boolean')errors.push(`items[${i}].chosen must be boolean`)});
  const roots=items.filter(x=>x?.parent===undefined);if(roots.length!==1)errors.push('graph-explore requires exactly one root item without parent');
 }
 if(s.component==='trajectory-filter'){
  items.forEach((x,i)=>{if(!Array.isArray(x?.steps)||x.steps.length<1||x.steps.length>12)errors.push(`items[${i}].steps requires 1–12 steps`);else x.steps.forEach((st,j)=>{const q=`items[${i}].steps[${j}]`;if(!object(st)){errors.push(q+' must be an object');return}if(!['think','act'].includes(st.kind))errors.push(q+'.kind must be think or act');checkLines(errors,st.label,q+'.label',24,1,true);if(st.error!==undefined&&typeof st.error!=='boolean')errors.push(q+'.error must be boolean')});if(typeof x?.pass!=='boolean')errors.push(`items[${i}].pass must be boolean`)});
 }
}
function checkNewP2Item(errors,s,x,p){
 if(!newP2Components.includes(s.component))return;
 if(s.component==='receding-plan'){checkLines(errors,x.title,p+'.title',24,1,true);checkLines(errors,x.text,p+'.text',60,1,false);if(x.state!==undefined&&!['done','active','planned'].includes(x.state))errors.push(p+'.state must be done, active or planned')}
 if(s.component==='prompt-patch'){checkLines(errors,x.title,p+'.title',20,1,true);checkLines(errors,x.text,p+'.text',70,2,true);checkLines(errors,x.before,p+'.before',70,2,false);if(x.mode!==undefined&&!['keep','add','replace'].includes(x.mode))errors.push(p+'.mode must be keep, add or replace')}
 if(s.component==='bootstrap-ci'){checkLines(errors,x.title,p+'.title',20,1,true);checkLines(errors,x.text,p+'.text',60,1,false);if(x.scores!==undefined&&(!Array.isArray(x.scores)||x.scores.some(v=>!finite(v,0,100))))errors.push(p+'.scores must be audit scores from 0 to 100')}
 if(s.component==='streaming-draft'){checkLines(errors,x.title,p+'.title',20,1,true);checkLines(errors,x.text,p+'.text',60,1,true);checkLines(errors,x.revision,p+'.revision',60,1,false)}
 if(s.component==='video-patches'){checkLines(errors,x.title,p+'.title',28,1,true);checkLines(errors,x.text,p+'.text',40,1,false)}
 if(s.component==='cross-frame-attention'){checkLines(errors,x.title,p+'.title',24,1,true)}
 if(s.component==='filmstrip-review'){checkLines(errors,x.title,p+'.title',24,1,true);checkLines(errors,x.text,p+'.text',48,1,false);if(x.status!==undefined&&!['ok','issue','fixed'].includes(x.status))errors.push(p+'.status must be ok, issue or fixed')}
 if(s.component==='merge-versions'){checkLines(errors,x.title,p+'.title',28,1,true);for(const k of ['base','a','b'])checkLines(errors,x[k],p+'.'+k,60,1,true);checkLines(errors,x.text,p+'.text',60,1,false);if(x.conflict!==undefined&&typeof x.conflict!=='boolean')errors.push(p+'.conflict must be boolean')}
 if(s.component==='command-files'){checkLines(errors,x.title,p+'.title',56,1,true);checkLines(errors,x.text,p+'.text',240,4,true);if(x.kind!==undefined&&!['create','read','hit'].includes(x.kind))errors.push(p+'.kind must be create, read or hit')}
 if(s.component==='weight-inspect'){checkLines(errors,x.title,p+'.title',24,1,true);checkLines(errors,x.text,p+'.text',50,1,false)}
 if(s.component==='speculative-decode'){checkLines(errors,x.draft,p+'.draft',24,1,true);checkLines(errors,x.correct,p+'.correct',24,1,true)}
 if(s.component==='event-metric-matrix'){checkLines(errors,x.title,p+'.title',26,1,true);checkLines(errors,x.text,p+'.text',60,1,false)}
 if(s.component==='sampling-loop'){checkLines(errors,x.title,p+'.title',20,1,true);if(!finite(x.value,-100,100))errors.push(p+'.value must be a finite logit from -100 to 100')}
 if(s.component==='queue-batch'){checkLines(errors,x.title,p+'.title',24,1,true);checkLines(errors,x.text,p+'.text',48,1,false);if(x.priority!==undefined&&typeof x.priority!=='boolean'&&x.priority!=='high')errors.push(p+'.priority must be boolean or high');if(x.batch!==undefined&&typeof x.batch!=='boolean')errors.push(p+'.batch must be boolean')}
 if(s.component==='graph-explore'){checkLines(errors,x.title,p+'.title',20,1,true)}
 if(s.component==='trajectory-filter'){checkLines(errors,x.title,p+'.title',28,1,true);checkLines(errors,x.text,p+'.text',48,1,false)}
}
function checkNewBatch2Item(errors,s,x,p){
 if(!object(x))return;
 if(s.component==='quota-rebalance'){
  checkLines(errors,x.title,p+'.title',12,1,true);checkLines(errors,x.text,p+'.text',28,1,false);
  if(!finite(x.value,0,1e9))errors.push(p+'.value must be a finite number from 0 to 1e9');
  if(!finite(x.after,0,1e9))errors.push(p+'.after must be a finite number from 0 to 1e9');
 }
 if(s.component==='veto-gate'){
  checkLines(errors,x.title,p+'.title',16,1,true);checkLines(errors,x.text,p+'.text',38,1,false);
  if(!finite(x.value,0,100))errors.push(p+'.value must be 0–100');
 }
 if(s.component==='durable-workflow'){
  checkLines(errors,x.title,p+'.title',18,1,true);checkLines(errors,x.text,p+'.text',30,1,false);
 }
 if(s.component==='version-invalidation'){
  checkLines(errors,x.title,p+'.title',18,1,true);checkLines(errors,x.text,p+'.text',30,1,false);
  if(!['rerun','regrade','reuse'].includes(x.action))errors.push(p+'.action must be rerun, regrade or reuse');
 }
 if(s.component==='memory-lifecycle'){
  checkLines(errors,x.title,p+'.title',16,1,true);checkLines(errors,x.text,p+'.text',24,1,false);
  if(!Number.isInteger(x.value)||!finite(x.value,1,1e9))errors.push(p+'.value must be a positive integer token count');
  if(typeof x.keep!=='boolean')errors.push(p+'.keep must be boolean');
 }
}
const newP1Components=['prefix-cache','observation-masking','retrieval-hop','index-build'];
function checkNewP1Scene(errors,s){
 const items=Array.isArray(s.items)?s.items:[];
 if(newP1Components.includes(s.component)&&s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(s.component==='prefix-cache'){
  if(!Array.isArray(s.changes)||s.changes.length<1||s.changes.length>3)errors.push('changes requires 1–3 entries');
  else{
   let length=items.length,prev=-1;
   s.changes.forEach((ch,i)=>{
    const at=`changes[${i}]`;
    if(!object(ch)){errors.push(at+' must be an object');return}
    if(!['append','insert','replace'].includes(ch.mode))errors.push(at+'.mode must be append, insert or replace');
    checkLines(errors,ch.title,at+'.title',16,1,true);checkLines(errors,ch.text,at+'.text',32,1,false);
    if(ch.mode==='append'){if(ch.index!==undefined)errors.push(at+'.index is not used for append');length++}
    else if(ch.mode==='insert'){if(!Number.isInteger(ch.index)||ch.index<0||ch.index>length)errors.push(at+'.index must insert within the current sequence');else length++}
    else if(ch.mode==='replace'){if(!Number.isInteger(ch.index)||ch.index<0||ch.index>=length)errors.push(at+'.index must reference an existing block')}
    const t=ch.at??changeAt(s.duration,i,s.changes.length);
    if(!finite(t,0,s.duration-.2))errors.push(at+'.at must fall within [0, duration-0.2]');
    if(!(t>prev))errors.push('prefix-cache change times must be strictly increasing');else prev=t;
   });
  }
  if(items.some(x=>x?.enterAt!==undefined))errors.push('prefix-cache does not use items[].enterAt');
 }
 if(s.component==='observation-masking'){
  if(!['roles','truncate'].includes(s.mode))errors.push('mode must be roles or truncate');
  if(s.mode==='roles'){
   if(!Array.isArray(s.views)||s.views.length!==2)errors.push('views requires two role labels in roles mode');
   else s.views.forEach((v,i)=>checkLines(errors,v,`views[${i}]`,10,1,true));
   if(s.headChars!==undefined||s.tailChars!==undefined||s.collapseAt!==undefined||s.warning!==undefined)errors.push('headChars, tailChars, collapseAt and warning only apply in truncate mode');
   if(items.some(x=>x?.truncate===true))errors.push('truncate is not used in roles mode');
  }else if(s.mode==='truncate'){
   if(s.views!==undefined)errors.push('views only applies in roles mode');
   if(s.headChars!==undefined&&(!Number.isInteger(s.headChars)||!finite(s.headChars,4,80)))errors.push('headChars must be an integer from 4 to 80');
   if(s.tailChars!==undefined&&(!Number.isInteger(s.tailChars)||!finite(s.tailChars,4,80)))errors.push('tailChars must be an integer from 4 to 80');
   checkLines(errors,s.warning,'warning',60,1,false);
   if(s.collapseAt!==undefined&&!finite(s.collapseAt,s.duration*.5,s.duration-.2))errors.push('collapseAt must be between half the duration and duration-0.2');
   if(!items.some(x=>x?.truncate===true))errors.push('truncate mode requires at least one item with truncate: true');
   const head=Number.isInteger(s.headChars)?s.headChars:24,tail=Number.isInteger(s.tailChars)?s.tailChars:16;
   items.forEach((x,i)=>{if(x?.truncate===true){const n=Array.from(String(x.text??'')).length;if(n<=head+tail)errors.push(`items[${i}].text is too short to truncate (needs more than head+tail characters)`)}});
   if(items.some(x=>x?.visible!==undefined))errors.push('visible only applies in roles mode');
  }
  if(items.some(x=>x?.enterAt!==undefined))errors.push('observation-masking does not use items[].enterAt');
 }
 if(s.component==='retrieval-hop'){
  checkLines(errors,s.answer,'answer',60,1,false);checkLines(errors,s.answerLabel,'answerLabel',10,1,false);
  for(let i=0;i<items.length-1;i++){
   const e=items[i]?.entity;
   if(typeof e!=='string'||!e.trim())errors.push(`items[${i}].entity is required for every non-final hop`);
   else if(!String(items[i]?.text??'').includes(e))errors.push(`items[${i}].entity must appear in its evidence text`);
  }
  if(items.some(x=>x?.enterAt!==undefined))errors.push('retrieval-hop does not use items[].enterAt');
 }
 if(s.component==='index-build'){
  const allTerms=[];items.forEach(x=>{if(Array.isArray(x?.tokens))allTerms.push(...x.tokens)});
  if(s.update!==undefined){
   const u=s.update;
   if(!object(u)||Object.keys(u).some(k=>!['mode','title','tokens','index'].includes(k))||!['append','replace'].includes(u.mode))errors.push('update requires mode, title and tokens');
   else{
    checkLines(errors,u.title,'update.title',16,1,true);
    if(!Array.isArray(u.tokens)||u.tokens.length<2||u.tokens.length>6)errors.push('update.tokens requires 2–6 terms');
    else u.tokens.forEach((v,i)=>checkLines(errors,v,`update.tokens[${i}]`,10,1,true));
    if(u.mode==='replace'){if(!Number.isInteger(u.index)||!finite(u.index,0,items.length-1))errors.push('update.index must reference an existing document')}
    else if(u.index!==undefined)errors.push('update.index is not used for append');
    if(Array.isArray(u.tokens))allTerms.push(...u.tokens);
   }
  }
  if(new Set(allTerms).size>10)errors.push('index-build supports at most 10 unique terms across documents and update');
  if(items.some(x=>x?.enterAt!==undefined))errors.push('index-build does not use items[].enterAt');
 }
}
function checkNewP1Item(errors,s,x,p){
 if(s.component==='prefix-cache'){
  checkLines(errors,x.title,p+'.title',16,1,true);checkLines(errors,x.text,p+'.text',32,1,false);
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }
 if(s.component==='observation-masking'){
  checkLines(errors,x.title,p+'.title',16,1,true);
  if(s.mode==='roles'){
   checkLines(errors,x.text,p+'.text',48,1,true);
   if(!['both','first','second'].includes(x.visible))errors.push(p+'.visible must be both, first or second');
   if(x.truncate!==undefined)errors.push(p+'.truncate only applies in truncate mode');
  }else{
   checkLines(errors,x.text,p+'.text',160,3,false);
   if(x.truncate!==undefined&&typeof x.truncate!=='boolean')errors.push(p+'.truncate must be boolean');
   if(x.visible!==undefined)errors.push(p+'.visible only applies in roles mode');
  }
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }
 if(s.component==='retrieval-hop'){
  checkLines(errors,x.title,p+'.title',30,1,true);checkLines(errors,x.text,p+'.text',80,1,true);checkLines(errors,x.entity,p+'.entity',20,1,false);
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }
 if(s.component==='index-build'){
  checkLines(errors,x.title,p+'.title',16,1,true);
  if(!Array.isArray(x.tokens)||x.tokens.length<2||x.tokens.length>6)errors.push(p+'.tokens requires 2–6 terms');
  else x.tokens.forEach((v,i)=>checkLines(errors,v,`${p}.tokens[${i}]`,10,1,true));
  if(x.enterAt!==undefined)errors.push(p+'.enterAt is not used for this component');
 }
}
function checkMotionScene(errors,s){
 if(s.component==='code-results'){
  if(!object(s.snippet))errors.push('snippet requires before and after');
  else for(const key of ['before','after'])checkLines(errors,s.snippet[key],'snippet.'+key,100,2);
 }
 if(s.component==='context-timeline'&&(!Number.isInteger(s.capacity)||!finite(s.capacity,1,1e9)))errors.push('capacity must be an integer from 1 to 1000000000');
 if(s.component==='test-matrix'&&!versionedMatrix(s)){
  if(!Array.isArray(s.matrixLabels)||s.matrixLabels.length!==2)errors.push('matrixLabels requires two row labels');
  else for(const label of s.matrixLabels)checkText(errors,label,'matrixLabels entry',16,true);
 }
}
function checkMotionItem(errors,s,x,i,p){
 switch(s.component){
  case 'panel-replay':
   checkText(errors,x.title,p+'.title',20,true);
   checkLines(errors,x.text,p+'.text',105,5);
   break;
  case 'code-results':
   checkText(errors,x.title,p+'.title',18,true);
   checkLines(errors,x.value,p+'.value',24,1);
   break;
  case 'context-timeline':
   checkText(errors,x.title,p+'.title',18,true);
   if(!Number.isInteger(x.value)||!finite(x.value,0,s.capacity))errors.push(p+'.value must be an integer from 0 to capacity');
   if(!Number.isInteger(x.retained)||!finite(x.retained,0,x.value))errors.push(p+'.retained must be an integer from 0 to value');
   break;
  case 'rollback-compare':
   checkText(errors,x.title,p+'.title',20,true);
   checkText(errors,x.label,p+'.label',18,true);
   checkText(errors,x.value,p+'.value',18,true);
   if(i===1&&x.enterAt!==undefined)errors.push(p+'.enterAt only applies to the first lane');
   break;
   case 'test-matrix':
    if(versionedMatrix(s))break;
   checkText(errors,x.title,p+'.title',14,true);
   for(const key of ['baseline','status'])if(!matrixStates.includes(x[key]))errors.push(p+'.'+key+' must be pending, pass or fail');
   break;
  case 'diagnostic-table':
   checkText(errors,x.title,p+'.title',20,true);
   checkText(errors,x.text,p+'.text',34,true);
   checkText(errors,x.value,p+'.value',34,true);
   checkLines(errors,x.detail,p+'.detail',135,3);
   break;
 }
}
const reviewTitles = Object.freeze({
 'document-journey':16, 'branching-runs':12, 'evidence-trace':24, 'coverage-zoom':14,
 'run-metrics':12, 'trend-lines':20, 'mapping-fan-in':22, 'judge-calibration':15,
 'score-wiring':20, 'holdout-reveal':20, 'recap-wall':18
});
function checkReviewScene(errors,s){
 if(!Object.hasOwn(reviewTitles,s.component))return;
 checkLines(errors,s.title,'title',36,2);
 if(['document-journey','coverage-zoom','recap-wall'].includes(s.component)&&s.focusIndex!==undefined&&
    (!Number.isInteger(s.focusIndex)||!finite(s.focusIndex,0,(s.items?.length??0)-1))){
  errors.push('focusIndex must reference an existing item');
 }
 if(s.component==='trend-lines'){
  const labels=s.axisLabels;
  if(!Array.isArray(labels)||labels.length<2||labels.length>7)errors.push('axisLabels requires 2–7 labels');
  else labels.forEach((label,index)=>checkLines(errors,label,'axisLabels['+index+']',7,1));
 }
}
function checkReviewItem(errors,s,x,i,p){
 if(!Object.hasOwn(reviewTitles,s.component))return;
 checkLines(errors,x.title,p+'.title',reviewTitles[s.component],1);
 switch(s.component){
  case 'document-journey':
   if(!Number.isInteger(x.value)||!finite(x.value,1,999))errors.push(p+'.value must be a page count from 1–999');
   if(x.supplement!==undefined&&typeof x.supplement!=='boolean')errors.push(p+'.supplement must be boolean');
   checkLines(errors,x.text,p+'.text',60,2,false);
   break;
  case 'branching-runs':
   if(!Array.isArray(x.steps)||x.steps.length<2||x.steps.length>4)errors.push(p+'.steps requires 2–4 entries');
   else x.steps.forEach((step,index)=>checkLines(errors,step,p+'.steps['+index+']',14,1));
   if(!matrixStates.includes(x.status))errors.push(p+'.status must be pending, pass or fail');
   break;
  case 'evidence-trace':
   checkLines(errors,x.text,p+'.text',46,2);
   checkLines(errors,x.detail,p+'.detail',65,2);
   break;
  case 'coverage-zoom':
   if(!Number.isInteger(x.value)||!finite(x.value,1,1000))errors.push(p+'.value must be a test count from 1–1000');
   if(!matrixStates.includes(x.status))errors.push(p+'.status must be pending, pass or fail');
   checkLines(errors,x.text,p+'.text',58,2,false);
   break;
  case 'run-metrics':
   if(!Array.isArray(x.results)||x.results.length<2||x.results.length>6||
      x.results.length!==s.items[0]?.results?.length||x.results.some(value=>value!=='pass'&&value!=='fail')){
    errors.push(p+'.results must contain the same 2–6 pass/fail outcomes as the other rows');
   }
   break;
  case 'trend-lines':
   if(!Array.isArray(x.samples)||x.samples.length<2||x.samples.length>7||x.samples.length!==s.axisLabels?.length||
      x.samples.some(value=>!finite(value,0,100)))errors.push(p+'.samples requires one 0–100 value per axis label');
   break;
  case 'mapping-fan-in':
   checkLines(errors,x.value,p+'.value',23,1);
   break;
  case 'judge-calibration':
   if(!Array.isArray(x.labels)||x.labels.length!==3)errors.push(p+'.labels requires two human labels and a model label');
   else x.labels.forEach((label,index)=>checkLines(errors,label,p+'.labels['+index+']',12,1));
   break;
  case 'score-wiring':
   if(!finite(x.value,0,100))errors.push(p+'.value must be 0–100');
   if(typeof x.included!=='boolean')errors.push(p+'.included must be boolean');
   break;
  case 'holdout-reveal':
   if(!Number.isInteger(x.value)||!finite(x.value,1,1000))errors.push(p+'.value must be a sample count from 1–1000');
   if(i===0){
    checkLines(errors,x.text,p+'.text',58,2,false);
    if(x.enterAt!==undefined||x.score!==undefined)errors.push(p+'.enterAt and score only apply to the held-out set');
   }else if(!finite(x.score,0,100))errors.push(p+'.score must be 0–100');
   break;
  case 'recap-wall':
   checkLines(errors,x.text,p+'.text',36,2,false);
   break;
 }
}
// layer-pipeline / score-heatmap：自带时间调度（callouts[].at、columnAt、highlights[].at），不接受 animations 与 items[].enterAt。
const pipelineHeat=['layer-pipeline','score-heatmap'];
function checkPipelineHeatScene(errors,s){
 if(!pipelineHeat.includes(s.component))return;
 const items=Array.isArray(s.items)?s.items:[];
 if(s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(items.some(x=>x?.enterAt!==undefined))errors.push('This component does not use items[].enterAt');
 const late=s.duration-.6;
 if(s.component==='layer-pipeline'){
  checkLines(errors,s.inputLabel,'inputLabel',8,1,false);checkLines(errors,s.outputLabel,'outputLabel',8,1,false);
  items.forEach((x,i)=>{
   const p='items['+i+']';if(!object(x))return;
   if(Object.keys(x).some(k=>!['title','text','divert','share','label','scoring','icon'].includes(k)))errors.push(p+' has an unknown layer-pipeline field');
   checkLines(errors,x.title,p+'.title',12,1);checkLines(errors,x.text,p+'.text',14,1,false);checkLines(errors,x.label,p+'.label',10,1,false);
   if(x.divert!==undefined&&!['reject','escalate'].includes(x.divert))errors.push(p+'.divert must be reject or escalate');
   if(x.share!==undefined&&(x.divert===undefined||!finite(x.share,.02,.5)))errors.push(p+'.share must be 0.02–0.5 and requires divert');
   if(x.label!==undefined&&x.divert!=='reject')errors.push(p+'.label names the reject tray and requires divert:"reject"');
   if(x.scoring!==undefined&&typeof x.scoring!=='boolean')errors.push(p+'.scoring must be boolean');
  });
  const esc=items.map((x,i)=>x?.divert==='escalate'?i:-1).filter(i=>i>=0);
  if(esc.length>1)errors.push('layer-pipeline allows at most one escalate layer');
  if(esc.length&&items.length){
   const last=items.length-1;
   if(esc[0]===last||items[last]?.divert!==undefined)errors.push('with divert:"escalate", the last item is the review layer and must not divert');
   if(items.length<3&&esc[0]!==0)errors.push('escalate requires at least one lane layer before the review layer');
  }
  if(s.focus!==undefined&&(!Number.isInteger(s.focus)||!finite(s.focus,0,items.length-1)))errors.push('focus must be an item index');
  if(s.callouts!==undefined){
   if(!Array.isArray(s.callouts)||s.callouts.length<1||s.callouts.length>4)errors.push('callouts requires 1–4 entries');
   else{let prev=-1;s.callouts.forEach((c,i)=>{
    const p='callouts['+i+']';
    if(!object(c)||Object.keys(c).some(k=>!['target','text','at','place','cue'].includes(k))){errors.push(p+' requires target, text, at and optional place / cue');return;}
    if(!Number.isInteger(c.target)||!finite(c.target,0,items.length-1))errors.push(p+'.target must be an item index');
    checkLines(errors,c.text,p+'.text',16,1);
    if(!finite(c.at,0,late))errors.push(p+'.at must be within the scene (leave 0.6 s)');
    else{if(!(c.at>prev))errors.push('callouts[].at must be strictly increasing');prev=c.at;}
    if(c.place!==undefined&&(c.place!=='tray'||items[c.target]?.divert!=='reject'))errors.push(p+'.place:"tray" requires a reject layer target');
   });}
  }
 }else{
  const cols=s.scoreColumns;
  if(!Array.isArray(cols)||cols.length<1||cols.length>5){errors.push('scoreColumns requires 1–5 column labels');return;}
  cols.forEach((c,i)=>checkLines(errors,c,'scoreColumns['+i+']',10,1));
  let min=1,max=5;
  if(s.scale!==undefined){
   if(!object(s.scale)||Object.keys(s.scale).some(k=>!['min','max','label'].includes(k))||!Number.isInteger(s.scale.min)||!Number.isInteger(s.scale.max)||!finite(s.scale.min,0,100)||!finite(s.scale.max,0,100)||!(s.scale.max>s.scale.min)||s.scale.max-s.scale.min>10)errors.push('scale requires integer min < max within 0–100 (span ≤ 10)');
   else{min=s.scale.min;max=s.scale.max;checkLines(errors,s.scale.label,'scale.label',12,1,false);}
  }
  checkLines(errors,s.emptyLabel,'emptyLabel',4,1,false);
  let any=false;
  items.forEach((x,i)=>{
   const p='items['+i+']';if(!object(x))return;
   if(Object.keys(x).some(k=>!['title','scores','icon'].includes(k)))errors.push(p+' has an unknown score-heatmap field');
   checkLines(errors,x.title,p+'.title',8,1);
   if(!Array.isArray(x.scores)||x.scores.length!==cols.length)errors.push(p+'.scores must have one entry per column');
   else x.scores.forEach((v,j)=>{if(v===null)return;any=true;if(!Number.isInteger(v)||!finite(v,min,max))errors.push(p+'.scores['+j+'] must be an integer within the scale or null');});
  });
  if(items.length&&!any)errors.push('score-heatmap needs at least one score');
  if(s.columnAt!==undefined){
   if(!Array.isArray(s.columnAt)||s.columnAt.length!==cols.length)errors.push('columnAt requires one time per column');
   else{let prev=-1;for(const a of s.columnAt){if(!finite(a,0,s.duration-.9)||!(a>prev)){errors.push('columnAt must be strictly increasing within the scene');break;}prev=a;}}
  }
  if(s.weakFocus!==undefined&&(!object(s.weakFocus)||Object.keys(s.weakFocus).some(k=>!['at','above','cue'].includes(k))||!finite(s.weakFocus.at,0,late)||!finite(s.weakFocus.above,min,max)))errors.push('weakFocus requires at within the scene and above within the scale');
  if(s.highlights!==undefined){
   if(!Array.isArray(s.highlights)||s.highlights.length<1||s.highlights.length>4)errors.push('highlights requires 1–4 entries');
   else{let prev=-1;s.highlights.forEach((h,i)=>{
    const p='highlights['+i+']';
    if(!object(h)||Object.keys(h).some(k=>!['row','col','text','tone','at','cue'].includes(k))){errors.push(p+' requires row, col, tone, at and optional text / cue');return;}
    if(!Number.isInteger(h.row)||!finite(h.row,0,items.length-1)||!Number.isInteger(h.col)||!finite(h.col,0,cols.length-1))errors.push(p+' must point to an existing cell');
    if(!['weak','watch'].includes(h.tone))errors.push(p+'.tone must be weak or watch');
    checkLines(errors,h.text,p+'.text',8,1,false);
    if(!finite(h.at,0,late))errors.push(p+'.at must be within the scene (leave 0.6 s)');
    else{if(!(h.at>prev))errors.push('highlights[].at must be strictly increasing');prev=h.at;}
   });}
  }
 }
}
// cue：口播里的关键词。配音有逐字时间戳时，video CLI 把 items[].enterAt / callouts[].at / highlights[].at / weakFocus.at
// 改为该词开口的时刻；没有时间戳时按字数比例估算。cue 必须出现在本场 narration.text 里。
const normCue=s=>String(s??'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function checkCues(errors,s){
 const hay=normCue(s.narration?.text);
 const check=(cue,p)=>{
  if(cue===undefined)return false;
  checkLines(errors,cue,p,40,1);
  if(typeof cue!=='string'||!normCue(cue))return true;
  if(!hay)errors.push(p+' requires narration.text');
  else if(!hay.includes(normCue(cue)))errors.push(p+' must appear in narration.text');
  return true;
 };
 const items=Array.isArray(s.items)?s.items:[];
 const cued=items.map((x,i)=>object(x)&&check(x.cue,'items['+i+'].cue')).some(Boolean);
 for(const key of ['callouts','highlights'])if(Array.isArray(s[key]))s[key].forEach((c,i)=>object(c)&&check(c.cue,key+'['+i+'].cue'));
 if(object(s.weakFocus))check(s.weakFocus.cue,'weakFocus.cue');
 if(Array.isArray(s.animations))s.animations.forEach((a,i)=>object(a)&&check(a.cue,'animations['+i+'].cue'));
 if(cued){
  // items[].cue 只能用在接受 enterAt 的组件上：模拟对齐后的场景再校验一次。
  const probe=structuredClone(s);let t=0;
  for(const x of probe.items)if(object(x)){if(x.cue!==undefined){x.enterAt=Math.min(t,Math.max(0,probe.duration-.9));t+=.01}delete x.cue}
  const e=validateScene(probe);
  if(e.some(m=>/enterAt is not used|does not use items\[\]\.enterAt/.test(m)))errors.push('items[].cue requires a component that accepts items[].enterAt');
 }
}
const attentionEmbedding=['causal-attention','embedding-space'];
function checkAttentionEmbeddingScene(errors,s){
 if(!attentionEmbedding.includes(s.component))return;
 const items=Array.isArray(s.items)?s.items:[];
 if(s.animations?.length)errors.push('This component sets its own cue timing; omit animations');
 if(items.some(x=>x?.enterAt!==undefined))errors.push('This component does not use items[].enterAt');
 if(s.component==='causal-attention'){
  if(s.weights!==undefined){
   if(!Array.isArray(s.weights)||s.weights.length!==items.length)errors.push('weights must have one row per item');
   else s.weights.forEach((row,i)=>{
    if(!Array.isArray(row)||row.length!==i+1)errors.push(`weights[${i}] must contain ${i+1} visible attention weights`);
    else if(row.some(v=>!finite(v,0,100)))errors.push(`weights[${i}] must contain numbers from 0 to 100`);
    else if(Math.abs(row.reduce((sum,v)=>sum+v,0)-100)>.5)errors.push(`weights[${i}] must sum to 100`);
   });
  }
  if(s.rowAt!==undefined){
   if(!Array.isArray(s.rowAt)||s.rowAt.length!==items.length)errors.push('rowAt must have one time per item');
   else{let prev=-1;s.rowAt.forEach((t,i)=>{if(!finite(t,0,s.duration-.5))errors.push(`rowAt[${i}] must fall within the scene`);if(!(t>prev))errors.push('rowAt times must be strictly increasing');else prev=t})}
  }
  for(const key of ['layer','layers'])if(s[key]!==undefined&&(!Number.isInteger(s[key])||!finite(s[key],1,12)))errors.push(key+' must be an integer from 1 to 12');
  if(Number.isInteger(s.layer)&&Number.isInteger(s.layers)&&s.layer>s.layers)errors.push('layer cannot exceed layers');
  checkLines(errors,s.head,'head',20,1,false);
 }
 if(s.component==='embedding-space'){
  if(s.threshold!==undefined&&!finite(s.threshold,-1,1))errors.push('threshold must be between -1 and 1');
  checkLines(errors,s.axisLabels?.[0],'axisLabels[0]',14,1,false);checkLines(errors,s.axisLabels?.[1],'axisLabels[1]',14,1,false);
  if(s.axisLabels!==undefined&&(!Array.isArray(s.axisLabels)||s.axisLabels.length!==2))errors.push('axisLabels requires two labels');
  if(s.background!==undefined){
   if(!Array.isArray(s.background)||s.background.length>60)errors.push('background accepts up to 60 points');
   else s.background.forEach((p,i)=>{if(!object(p)||!finite(p.x,0,1)||!finite(p.y,0,1))errors.push(`background[${i}] requires x and y from 0 to 1`)});
  }
  items.forEach((x,i)=>{if(!object(x))return;const p=`items[${i}]`;
   checkLines(errors,x.id,p+'.id',12,1,false);checkLines(errors,x.cluster,p+'.cluster',10,1,false);
   if(!Array.isArray(x.vector)||x.vector.length<3||x.vector.length>8||x.vector.some(v=>!finite(v,-100,100)))errors.push(p+'.vector requires 3–8 numbers from -100 to 100');
   if((x.x!==undefined||x.y!==undefined)&&(x.x===undefined||x.y===undefined))errors.push(p+' needs both x and y when either is set');
   if(x.x!==undefined&&!finite(x.x,0,1))errors.push(p+'.x must be from 0 to 1');
   if(x.y!==undefined&&!finite(x.y,0,1))errors.push(p+'.y must be from 0 to 1');
  });
 }
}
function checkAttentionEmbeddingItem(errors,s,x,p){
 if(!attentionEmbedding.includes(s.component))return;
 if(s.component==='causal-attention')checkLines(errors,x.title,p+'.title',16,1,true);
 if(s.component==='embedding-space')checkLines(errors,x.title,p+'.title',14,1,true);
}
export function validateScene(s){
 const errors=[];
 if(!object(s))return ['scene must be an object'];
 const component=Object.hasOwn(components,s.component)?components[s.component]:null;
 if(!component)errors.push('component is not registered');
 if(!finite(s.duration,2,60))errors.push('duration must be 2–60 seconds');
 checkText(errors,s.id,'id',80);
 checkText(errors,s.title,'title',80,true);
 for(const k of ['headline','kicker','subtitle','source'])checkText(errors,s[k],k,k==='source'?180:120);
  checkMotionScene(errors,s);
  checkReviewScene(errors,s);
  checkExplainerScene(errors,s);
  checkDeepDive(errors,s);
  checkResearchScene(errors,s);
  checkNarrativeScene(errors,s);
  checkTokenTimeScene(errors,s);
  checkNewP1Scene(errors,s);
  checkNewBatch2Scene(errors,s);
  checkNewP2Scene(errors,s);
  checkExtensionScene(errors,s);
  checkPipelineHeatScene(errors,s);
  checkAttentionEmbeddingScene(errors,s);
  checkCues(errors,s);
  const max=s.component==='test-matrix'&&!versionedMatrix(s)?7:component?.max;
  if(!Array.isArray(s.items)||!component||s.items.length<component.min||s.items.length>max)errors.push('items count invalid'+(component?' (expected '+component.min+'–'+max+')':''));
 if(Array.isArray(s.items))s.items.forEach((x,i)=>{
   const p='items['+i+']';
   if(!object(x)){errors.push(p+' must be an object');return}
   if(x.icon!==undefined&&!hasIcon(x.icon))errors.push(p+'.icon must be a registered semantic visual ID');
   checkText(errors,x.title,p+'.title',s.component==='code'?650:100,s.component!=='speculative-decode');
   checkText(errors,x.text,p+'.text',s.component==='code'?250:180);
   for(const k of ['label','unit','citation','alt'])checkText(errors,x[k],p+'.'+k,k==='citation'?160:50);
   if(x.enterAt!==undefined&&(!finite(x.enterAt,0,s.duration-.9)))errors.push(p+'.enterAt outside timeline');
    const plainPercent=s.component==='chart'||(s.component==='bars'&&(!s.barsMode||s.barsMode==='percent'));
    if(plainPercent&&!finite(x.value,0,100))errors.push(p+'.value must be 0–100');
    if(s.component==='bars'&&s.barsMode==='delta'&&!finite(x.value,-1e15,1e15))errors.push(p+'.value must be a finite number within ±1e15');
    if(s.component==='bars'&&s.barsMode==='log'&&(!finite(x.value,1e-9,1e18)||x.value<=0))errors.push(p+'.value must be a positive number within 1e18');
   if(s.component==='metric'&&!finite(x.value,-1e9,1e9))errors.push(p+'.value must be finite number');
   if(s.component==='table'&&typeof x.value!=='string'&&!(typeof x.value==='number'&&Number.isFinite(x.value)))errors.push(p+'.value must be text or a number');
   if(x.decimals!==undefined&&(!Number.isInteger(x.decimals)||!finite(x.decimals,0,3)))errors.push(p+'.decimals must be integer 0–3');
    checkMotionItem(errors,s,x,i,p);
    checkReviewItem(errors,s,x,i,p);
    checkExplainerItem(errors,s,x,p);
    checkDeepDiveItem(errors,s,x,p);
    checkResearchItem(errors,s,x,p);
    checkNarrativeItem(errors,s,x,p);
    checkTokenTimeItem(errors,s,x,p);
    checkNewP1Item(errors,s,x,p);
    checkNewBatch2Item(errors,s,x,p);
    checkNewP2Item(errors,s,x,p);
    checkAttentionEmbeddingItem(errors,s,x,p);
   if(x.image!==undefined&&!(typeof x.image==='string'&&(/^(?:https:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(x.image)||/^(?:\.\/)?[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp|gif)$/i.test(x.image)&&!x.image.includes('..'))))errors.push(p+'.image must be a relative image path, HTTPS image URL or raster data URL');
 });
 if(s.template!==undefined){
  if(s.component!=='cover'||!Object.hasOwn(coverTemplates,s.template))errors.push('unknown editorial cover template');
  else{
   if(typeof s.title==='string'&&s.title.split('\n').length>2)errors.push('cover title requires no more than 2 lines');
   const expected={course:[2,4],concept:[4,4],paper:[2,4],insight:[2,4],engineering:[4,4]}[s.template];
   if(!Array.isArray(s.items)||s.items.length<expected[0]||s.items.length>expected[1])errors.push('cover items count invalid for template');
  }
  if(s.animations?.length)errors.push('editorial cover is a static hold; use a following animated scene');
  if(s.poster!==undefined&&!object(s.poster))errors.push('poster must be an object');
  else if(s.poster){
   const p=s.poster;
   if(p.tone!==undefined&&!Object.hasOwn(coverTones,p.tone))errors.push('unknown poster tone');
   for(const k of ['lead','brand','series','footer','center'])checkText(errors,p[k],'poster.'+k,80);
   if(p.keywords!==undefined&&(!Array.isArray(p.keywords)||p.keywords.length>4||p.keywords.some(x=>typeof x!=='string'||x.length>35)))errors.push('poster.keywords must be at most 4 short strings');
   if(p.aspectRatios!==undefined&&(!Array.isArray(p.aspectRatios)||!p.aspectRatios.length||p.aspectRatios.some(r=>!Object.hasOwn(coverRatios,r))))errors.push('poster.aspectRatios invalid');
  }
 }
 if(s.narration!==undefined){
  const n=s.narration;
  if(!object(n))errors.push('narration must be an object');
  else{
   checkText(errors,n.text,'narration.text',10000,true);
   if(Object.keys(n).some(k=>!['text','audio','cues'].includes(k)))errors.push('unknown narration property');
   if(n.audio!==undefined&&(typeof n.audio!=='string'||!n.audio.trim()))errors.push('narration.audio must be a local audio path');
   if(n.cues!==undefined&&(!Array.isArray(n.cues)||n.cues.some(c=>!object(c)||typeof c.text!=='string'||!c.text.trim()||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end<=c.start)))errors.push('invalid narration.cues');
  }
 }
 if(s.columns!==undefined&&(!Array.isArray(s.columns)||s.columns.length!==3||s.columns.some(x=>typeof x!=='string'||x.length>30)))errors.push('columns requires exactly 3 text headers');
 if(s.animations!==undefined){
   if(!Array.isArray(s.animations)||s.animations.length>30)errors.push('animations requires array of up to 30 entries');
   else s.animations.forEach((a,i)=>{
     if(!object(a)){errors.push('animations['+i+'] must be object');return}
     if(a.preset!==undefined&&!Object.hasOwn(presets,a.preset))errors.push('animations['+i+'].preset unknown');
     if(a.at!==undefined&&!finite(a.at,0,s.duration))errors.push('animations['+i+'].at invalid');
     if(a.duration!==undefined&&!finite(a.duration,.05,10))errors.push('animations['+i+'].duration invalid');
     if(a.at!==undefined&&a.at+(a.duration??.55)>s.duration)errors.push('animations['+i+'] exceeds scene duration');
   });
 }
 return errors;
}
export function validateComposition(c){
 const errors=[];
 if(!object(c))return ['composition must be an object'];
 if(c.schemaVersion!=='1.0')errors.push('schemaVersion must be 1.0');
 checkText(errors,c.title,'title',100,true);
 checkText(errors,c.brand,'brand',40);
 if(c.chapterNav!==undefined&&typeof c.chapterNav!=='boolean')errors.push('chapterNav must be boolean');
 if(!Object.hasOwn(themes,c.theme))errors.push('unknown theme');
 if(!Number.isInteger(c.fps)||!finite(c.fps,1,60))errors.push('fps must be integer 1–60');
 if(!Array.isArray(c.scenes)||c.scenes.length===0||c.scenes.length>500)return [...errors,'scenes must be 1–500 entries'];
 const ids=new Set();
 c.scenes.forEach((s,i)=>{errors.push(...validateScene(s).map(e=>'scenes['+i+']: '+e));if(s?.id){if(ids.has(s.id))errors.push('duplicate scene id: '+s.id);ids.add(s.id)}});
 return errors;
}
export function assertScene(s){const errors=validateScene(s);if(errors.length)throw Error(errors.join('\n'));return s}
export function assertComposition(c){const errors=validateComposition(c);if(errors.length)throw Error(errors.join('\n'));return c}
