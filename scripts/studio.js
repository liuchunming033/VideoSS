import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle,root,safeScript,safeJson} from './bundle.js';
import {catalog,visualAssets,coverTemplates,coverTones,compileComposition,renderPoster} from '../src/index.js';
import {studioCoverSources,studioCaseSources,studioPages} from '../src/studio/registry.js';
import {designTokens} from '../src/studio/design.js';
import {dir,release,write,writeJSON} from './paths.js';
const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
const json=(p)=>JSON.parse(read(p));
const orderedModules=['app.js','components.js','guides.js','cases.js','bootstrap.js'];
export function collectStudioData(){
 const presets={},refs={},cases={},caseCatalog=[];
 for(const source of studioCoverSources){
  const spec=json(source.file);
  if(spec.scenes[0].template!==source.id)throw Error('Cover registry mismatch: '+source.id);
  spec.scenes[0].items.forEach((item,index)=>{if(source.icons[index])item.icon=source.icons[index]});
  if(source.tone)spec.scenes[0].poster.tone=source.tone;
  for(const ratio of ['3:4','9:16','16:9'])renderPoster(spec,{ratio});
  presets[source.id]=spec;
  refs[source.id]='data:image/png;base64,'+fs.readFileSync(path.join(root,source.reference)).toString('base64');
 }
 for(const source of studioCaseSources){
  const spec=json(source.file),movie=compileComposition(spec);
  cases[source.id]=spec;
  caseCatalog.push({id:source.id,title:spec.title,source:source.file,seconds:movie.duration,scenes:spec.scenes.length,fps:movie.fps,components:[...new Set(spec.scenes.map(x=>x.component))],coverTemplate:spec.scenes[0].template??null});
 }
 const manifest={version:release,entry:'../standalone/index.html',pages:studioPages,counts:{covers:Object.keys(presets).length,components:catalog.length,icons:visualAssets.length,tones:Object.keys(coverTones).length,cases:caseCatalog.length},covers:studioCoverSources.map(({id,file,reference})=>({id,name:coverTemplates[id].name,source:file,reference})),cases:caseCatalog,designTokens:'design-tokens.json',componentCatalog:'component-catalog.json',visualCatalog:'visual-catalog.json'};
 return {presets,refs,cases,manifest};
}
export function buildStudio(data=collectStudioData()){
 const {presets,refs,cases,manifest}=data;
 const script=[
  'const API='+bundle()+';',
  'const PRESETS='+safeJson(presets)+';',
  'const REFS='+safeJson(refs)+';',
  'const CASES='+safeJson(cases)+';',
  'const DESIGN='+safeJson(designTokens)+';',
  ...orderedModules.map(name=>read('src/studio/'+name))
 ].join('\n');
 const {covers,components,icons}=manifest.counts;
 const html=read('src/studio/index.template.html')
  .replace('/* STUDIO_CSS */',()=>read('src/studio/studio.css'))
  .replace('/* ASSET_CSS */',()=>read('src/style.css'))
  .replace('/* STUDIO_SCRIPT */',()=>safeScript(script))
  .replace('/* ASSET_COUNTS */',()=>covers+' 类封面 · '+components+' 类动画 · '+icons+' 个图标')
  .replace('/* ICON_COUNT */',()=>String(icons));
 write(dir.standalone,'index.html',html);
 console.log('Built standalone studio dist/standalone/index.html');
 return manifest;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))buildStudio();
