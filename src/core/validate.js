import {hasIcon} from '../visuals/index.js';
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
  const max=s.component==='test-matrix'&&!versionedMatrix(s)?7:component?.max;
  if(!Array.isArray(s.items)||!component||s.items.length<component.min||s.items.length>max)errors.push('items count invalid'+(component?' (expected '+component.min+'–'+max+')':''));
 if(Array.isArray(s.items))s.items.forEach((x,i)=>{
   const p='items['+i+']';
   if(!object(x)){errors.push(p+' must be an object');return}
   if(x.icon!==undefined&&!hasIcon(x.icon))errors.push(p+'.icon must be a registered semantic visual ID');
   checkText(errors,x.title,p+'.title',s.component==='code'?650:100,true);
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
