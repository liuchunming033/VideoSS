import {hasIcon} from '../visuals/index.js';
import {components} from '../components/registry.js';
import {themes} from '../themes/index.js';
import {presets} from '../animations/presets.js';
import {coverTemplates,coverTones,coverRatios} from '../components/covers/index.js';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
function checkText(errors,v,path,max,required=false){
 if(v===undefined&&!required)return;
 if(typeof v!=='string'||v.length>max||(required&&!v.trim()))errors.push(path+' must be '+(required?'nonempty ':'')+'text (max '+max+')');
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
 if(!Array.isArray(s.items)||!component||s.items.length<component.min||s.items.length>component.max)errors.push('items count invalid'+(component?' (expected '+component.min+'–'+component.max+')':''));
 if(Array.isArray(s.items))s.items.forEach((x,i)=>{
   const p='items['+i+']';
   if(!object(x)){errors.push(p+' must be an object');return}
   if(x.icon!==undefined&&!hasIcon(x.icon))errors.push(p+'.icon must be a registered semantic visual ID');
   checkText(errors,x.title,p+'.title',s.component==='code'?650:100,true);
   checkText(errors,x.text,p+'.text',s.component==='code'?250:180);
   for(const k of ['label','unit','citation','alt'])checkText(errors,x[k],p+'.'+k,k==='citation'?160:50);
   if(x.enterAt!==undefined&&(!finite(x.enterAt,0,s.duration-.9)))errors.push(p+'.enterAt outside timeline');
   if(['bars','chart'].includes(s.component)&&!finite(x.value,0,100))errors.push(p+'.value must be 0–100');
   if(s.component==='metric'&&!finite(x.value,-1e9,1e9))errors.push(p+'.value must be finite number');
   if(s.component==='table'&&typeof x.value!=='string'&&!(typeof x.value==='number'&&Number.isFinite(x.value)))errors.push(p+'.value must be text or a number');
   if(x.decimals!==undefined&&(!Number.isInteger(x.decimals)||!finite(x.decimals,0,3)))errors.push(p+'.decimals must be integer 0–3');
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
 if(!Object.hasOwn(themes,c.theme))errors.push('unknown theme');
 if(!Number.isInteger(c.fps)||!finite(c.fps,1,60))errors.push('fps must be integer 1–60');
 if(!Array.isArray(c.scenes)||c.scenes.length===0||c.scenes.length>500)return [...errors,'scenes must be 1–500 entries'];
 const ids=new Set();
 c.scenes.forEach((s,i)=>{errors.push(...validateScene(s).map(e=>'scenes['+i+']: '+e));if(s?.id){if(ids.has(s.id))errors.push('duplicate scene id: '+s.id);ids.add(s.id)}});
 return errors;
}
export function assertScene(s){const errors=validateScene(s);if(errors.length)throw Error(errors.join('\n'));return s}
export function assertComposition(c){const errors=validateComposition(c);if(errors.length)throw Error(errors.join('\n'));return c}
