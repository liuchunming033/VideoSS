// Agent-facing deterministic CLI. All asset and rendering data come from the current checkout.
import {staticMotion} from '../src/timeline/static.js';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
import {root} from './bundle.js';
import {release,read} from './paths.js';
import {collectStudioData} from './studio.js';
import {designTokens} from '../src/studio/design.js';
import {catalog,visualAssets,searchIcons,renderIcon,coverTones,coverTemplates,coverRatios,validateComposition,compileComposition,renderPoster} from '../src/index.js';
import {makePlayer} from './player-template.js';
import {makeStoryboard} from './storyboard.js';
import {esc} from '../src/core/html.js';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=v=>JSON.stringify(v,null,2)+'\n';
const emit=v=>process.stdout.write(json(v));
const die=s=>{throw Error(s)};
const need=(opts,key)=>opts[key]||die('--'+key+' is required');
const readSpec=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const options={type:{type:'string'},query:{type:'string'},id:{type:'string'},group:{type:'string'},limit:{type:'string'},spec:{type:'string'},out:{type:'string'},template:{type:'string'},seconds:{type:'string'},tone:{type:'string'},size:{type:'string'},time:{type:'string'}};
const permitted={
 info:[],search:['type','query','group','limit'],describe:['type','id'],init:['template','out'],validate:['spec','seconds'],review:['spec','seconds'],produce:['spec','out','seconds'],poster:['spec','out'],icon:['id','out','tone','size'],frame:['spec','out','time']
};
const numeric=(value,name,min,max,integer=false)=>{const n=Number(value);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))die('Invalid '+name);return n};
function freshFile(filename,content){const out=path.resolve(filename);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,content,{flag:'wx'});return out}
function catalogData(type){
 if(type==='component')return catalog;
 if(type==='icon')return visualAssets;
 const data=collectStudioData();
 if(type==='cover')return data.manifest.covers;
 if(type==='case')return data.manifest.cases;
 die('Unknown asset type: '+type);
}
function lexical(items,q,limit){
 const terms=q.toLowerCase().trim().split(/\s+/).filter(Boolean);
 return items.map(x=>{const source=JSON.stringify(x).toLowerCase();return {x,score:terms.reduce((n,t)=>n+(source.includes(t)?1:0),0)}}).filter(x=>!terms.length||x.score===terms.length).sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.x);
}
const isEditorialCover=s=>s?.scenes?.[0]?.component==='cover'&&!!s.scenes[0].template;
const manualChecks=[
 '核对事实、引文、来源、版权以及数据是否为真实信息；示意数据必须明确标注。',
 '在真实浏览器检查每个场景开头、中点和结束态；文字不裁切、图形不重叠、读序清晰。',
 '检查 3:4、9:16、16:9 封面和视频 16:9 首帧；确认主题和品牌一致。',
 '确认旁白、字幕、时序与动画节奏；当前 HTML 动画未包含自动配音或 MP4。',
 '经人工或具备视觉能力的 Agent 审核后，才能标记视觉验收完成。'
];
function inspect(spec,seconds,{requireCover=false}={}){
 const errors=validateComposition(spec),warnings=[],checks=[],frames=[];
 if(seconds!==undefined){const expected=numeric(seconds,'seconds',2,30000);if(Array.isArray(spec?.scenes)&&!errors.length){const duration=spec.scenes.reduce((n,s)=>n+s.duration,0);if(Math.abs(duration-expected)>.001)errors.push('Duration mismatch: '+duration+'s vs '+expected+'s')}}
 if(requireCover&&!isEditorialCover(spec))errors.push('Full production requires an editorial cover as first scene');
 if(!errors.length)for(const [i,s] of spec.scenes.entries())for(const [j,item] of s.items.entries()){
  if(item.image&&!/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(item.image)){
   const message='scenes['+i+'].items['+j+'].image is not embedded; offline portability not verified';
   if(requireCover)errors.push(message);else warnings.push(message);
  }
 }
 checks.push({id:'engine-structure',status:errors.length?'failed':'passed'});
 let movie;
 if(!errors.length)try{
  movie=compileComposition(spec);
  for(const seg of movie.segments){
   for(const t of [seg.start,seg.start+(seg.end-seg.start)/2,Math.max(seg.start,seg.end-.001)]){
    const result=movie.renderAt(t);if(!result.html.includes('va-stage'))die('Missing frame markup');
    frames.push({scene:seg.sceneId,time:t,sceneIndex:result.sceneIndex});
   }
  }
  checks.push({id:'render-sampling',status:'passed',frames:frames.length});
  const motion=staticMotion(movie,{scenes:spec.scenes});checks.push({id:'static-motion',status:motion.staticPercent>10?'warning':'passed',...motion});
  if(motion.staticPercent>10)warnings.push('Over '+motion.limitSeconds+' s without a new visual event for '+motion.staticPercent+'% of the runtime; split long narration or add cued reveals');
  if(isEditorialCover(spec)){
   const poster=renderPoster(spec,{ratio:'16:9'}).svg;
   if(!movie.renderAt(0).html.includes(poster))die('16:9 poster differs from first frame');
   for(const ratio of Object.keys(coverRatios))renderPoster(spec,{ratio});
   checks.push({id:'cover-first-frame',status:'passed',ratios:Object.keys(coverRatios)});
  }else{checks.push({id:'cover-first-frame',status:'not-applicable'});warnings.push('No editorial cover: poster output is not available')}
 }catch(e){errors.push(e.message);checks.push({id:'render-or-cover',status:'failed'})}
 return {movie,report:{engineVersion:release,valid:errors.length===0,scope:'engine validation and render sampling, not visual or factual review',errors,warnings,checks,duration:movie?.duration??null,fps:movie?.fps??null,scenes:movie?.segments??[],samples:frames,manualReview:{status:'pending',checks:manualChecks}}};
}
function verifyScripts(html){for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(s[1])}
function writeBundle(out,files){
 const target=path.resolve(out);if(fs.existsSync(target))die('Output directory already exists; choose a new path: '+target);
 const parent=path.dirname(target);fs.mkdirSync(parent,{recursive:true});const stage=fs.mkdtempSync(path.join(parent,'.videoss-stage-'));
 try{for(const [name,body] of Object.entries(files)){const dest=path.join(stage,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,body)}
  if(fs.existsSync(target))die('Output directory already exists: '+target);
  fs.renameSync(stage,target);
 }finally{fs.rmSync(stage,{recursive:true,force:true})}
 return target;
}
function requireValid(result){if(!result.report.valid){emit(result.report);process.exitCode=2;return false}return true}
function posters(spec){return Object.fromEntries(Object.keys(coverRatios).map(r=>['posters/cover-'+r.replace(':','x')+'.svg',renderPoster(spec,{ratio:r}).svg]))}
function produce(opts){
 const input=need(opts,'spec'),out=need(opts,'out'),spec=readSpec(input),result=inspect(spec,opts.seconds,{requireCover:true});
 if(!requireValid(result))return;
 const player=makePlayer(spec),story=makeStoryboard(spec);verifyScripts(player);verifyScripts(story);
 const files={'video-spec.json':json(spec),'video.html':player,'storyboard.html':story,...posters(spec),
 'review.json':json(result.report),'review-checklist.md':'# 视觉与内容验收（待人工确认）\n\n'+manualChecks.map(x=>'- [ ] '+x).join('\n')+'\n'};
 const artifacts=Object.entries(files).map(([file,content])=>({file,bytes:Buffer.byteLength(content),sha256:hash(content)}));
 const manifest={engineVersion:release,title:spec.title,duration:result.movie.duration,fps:spec.fps,sceneCount:spec.scenes.length,format:'html-animation',visualReview:'pending',mp4:false,audio:false,artifacts};
 files['manifest.json']=json(manifest);
 const target=writeBundle(out,files);emit({output:target,...manifest});
}
const help={usage:'npm run agent -- <command> [options]',commands:{
 info:'打印当前资产数、入口和规范',search:'--type icon|component|cover|case --query text [--group group] [--limit N]',describe:'--type icon|component|cover|case|design [--id ID]',init:'--template paper --out projects/video-spec.json（参考草稿）',validate:'--spec file [--seconds N]',review:'--spec file [--seconds N]（机器检查，视觉待确认）',produce:'--spec file --out NEW_DIR [--seconds N]（封面+HTML+分镜）',poster:'--spec file --out NEW_DIR（三画幅 SVG）',icon:'--id ID --out FILE [--tone insight] [--size 192]',frame:'--spec file --time N --out FILE（静态画面）'}};
try{
 const {values:o,positionals}=parseArgs({args:process.argv.slice(2),options,allowPositionals:true,strict:true});
 const command=positionals[0]||'info';if(command==='help'||command==='--help'){emit(help)}else{
  if(positionals.length>1||!Object.hasOwn(permitted,command))die('Unknown command or extra arguments; use help');
  for(const key of Object.keys(o))if(!permitted[command].includes(key))die('--'+key+' not valid for '+command);
  switch(command){
   case 'info':{const {manifest}=collectStudioData();emit({engineVersion:release,root,counts:manifest.counts,skill:'skills/videoss/SKILL.md',schema:'schemas/video-spec.schema.json',catalogs:'dist/library/',commands:help.commands});break}
   case 'search':{const type=need(o,'type'),limit=numeric(o.limit??'20','limit',1,500,true),q=o.query??'';if(o.group&&type!=='icon')die('--group supported for icon only');const matches=type==='icon'?searchIcons(q,{group:o.group??'',limit}):lexical(catalogData(type),q,limit);emit({type,query:q,count:matches.length,results:matches});break}
   case 'describe':{const type=need(o,'type');if(type==='design'){emit(designTokens);break}const id=need(o,'id'),value=catalogData(type).find(x=>x.id===id);if(!value)die('Unknown '+type+' ID: '+id);
    const data=['cover','case'].includes(type)?collectStudioData():null;
    emit({...value,...(type==='cover'?{spec:data.presets[id]}:type==='case'?{spec:data.cases[id]}:{})});break}
   case 'init':{const id=need(o,'template'),all=collectStudioData().presets,spec=Object.hasOwn(all,id)?all[id]:null;if(!spec)die('Unknown template: '+id);const out=freshFile(need(o,'out'),json(spec));emit({output:out,template:id,status:'draft-reference',message:'Replace original sample content, add body scenes, then validate. Do not deliver as custom content.'});break}
   case 'validate':case 'review':{const result=inspect(readSpec(need(o,'spec')),o.seconds);emit(result.report);if(!result.report.valid)process.exitCode=2;break}
   case 'produce':produce(o);break;
   case 'poster':{const spec=readSpec(need(o,'spec')),result=inspect(spec,undefined,{requireCover:true});if(requireValid(result)){const target=writeBundle(need(o,'out'),posters(spec));emit({output:target,ratios:Object.keys(coverRatios),format:'svg'})}break}
   case 'icon':{const svg=renderIcon(need(o,'id'),{tone:o.tone??'research',size:numeric(o.size??'192','size',8,1024)});emit({output:freshFile(need(o,'out'),svg),id:o.id});break}
   case 'frame':{const spec=readSpec(need(o,'spec')),result=inspect(spec);if(!requireValid(result))break;const t=numeric(need(o,'time'),'time',0,result.movie.duration);const frame=result.movie.renderAt(t);const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+esc(spec.title)+'</title><style>'+read('src/style.css')+'body{margin:0;background:#efede5}.va-stage{margin:auto}</style>'+frame.html+'</html>';emit({output:freshFile(need(o,'out'),html),time:t,scene:frame.sceneId,visualReview:'pending'});break}
  }
 }
}catch(e){process.stderr.write(json({error:e.message}));process.exitCode=1}
