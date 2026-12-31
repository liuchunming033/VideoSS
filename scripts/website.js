import fs from 'node:fs';
import path from 'node:path';
import {dir,read,json,release,write,writeJSON,copy,clean} from './paths.js';
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function buildWebsite(manifest=json('dist/library/studio-manifest.json')){
 const config=json('apps/website/config.json'),out=dir.website;clean(out);
 const fromLib=(name,source)=>write(out,name,fs.readFileSync(path.join(dir.library,source)));
 for(const id of [...config.heroCovers,...config.previewCovers])if(!manifest.covers.some(c=>c.id===id))throw Error('Unknown showcase cover '+id);
 const featured=manifest.cases.find(c=>c.id===config.featuredCase);
 if(!featured?.preview)throw Error('Featured case needs a registered cover: '+config.featuredCase);
 for(const c of manifest.covers){fromLib('assets/covers/'+c.id+'.svg',c.preview);fromLib('assets/references/'+c.id+'.png',c.reference)}
 for(const id of config.featuredIcons)fromLib('assets/icons/'+id+'.svg','icons/insight/'+id+'.svg');
 const covers=manifest.covers.map(c=>'<a href="studio.html?template='+escape(c.id)+'#cover"><img loading="lazy" src="assets/covers/'+escape(c.id)+'.svg" alt="'+escape(c.name)+'封面"><h3>'+escape(c.name)+'</h3><p>'+escape(config.coverNotes[c.id]||'技术视觉模板')+'</p></a>').join('');
 const glyphs=config.featuredIcons.map(id=>'<div><img src="assets/icons/'+escape(id)+'.svg" alt="'+escape(id)+'"></div>').join('');
 const homeTitle=json('dist/library/'+manifest.covers.find(c=>c.id===config.heroCovers[1]).source).title;
 const transform=html=>{
  for(const [key,value] of Object.entries(manifest.counts))html=html.replaceAll('<!-- COUNT_'+key.toUpperCase()+' -->',String(value));
  for(const [i,id] of config.heroCovers.entries())html=html.replaceAll('<!-- HERO_'+i+' -->',escape(id));
  for(const [i,id] of config.previewCovers.entries())html=html.replaceAll('<!-- PREVIEW_'+i+' -->',escape(id));
  return html.replaceAll('<!-- ENGINE_BRAND -->',escape(config.engineBrand)).replaceAll('<!-- ENGINE_FULL_NAME -->',escape(config.engineFullName)).replaceAll('<!-- BRAND_POSITION -->',escape(config.brandPosition)).replaceAll('<!-- VERSION -->',escape(release)).replaceAll('<!-- HERO_TITLE -->',escape(homeTitle)).replaceAll('春和 Studio',escape(config.brand)).replaceAll('https://liuchunming.cn/',escape(config.homeUrl));
 };
 let home=transform(read('apps/website/index.html')).replace('<!-- COVERS -->',covers).replace('<!-- ICONS -->',glyphs);
 // Actual counts on the stats bar are padded only for the small numerical display.
 home=home.replace(/<strong>(\d)<\/strong>/g,'<strong>0$1</strong>');
 if(/<!-- (?:COUNT_|HERO_|PREVIEW_|COVERS|ICONS|VERSION)/.test(home))throw Error('Unresolved website placeholder');
 write(out,'index.html',home);
 write(out,'docs.html',transform(read('apps/website/docs.html')));
 copy(out,'assets/site.css','apps/website/site.css');copy(out,'assets/favicon.svg','apps/website/favicon.svg');
 fromLib('assets/case.svg',featured.preview);
 copy(out,'assets/asset-system.svg','docs/images/asset-system.svg');copy(out,'assets/unified-workflow.svg','docs/images/unified-workflow.svg');
 for(const f of ['component-catalog.json','visual-catalog.json','design-tokens.json','video-spec.schema.json'])fromLib('catalog/'+f,f);
 const copySpec=c=>{const source='catalog/'+c.source;fromLib(source,c.source);return source};
 const webManifest={...manifest,siteUrl:config.siteUrl,brand:{studio:config.brand,engine:config.engineBrand,fullName:config.engineFullName,position:config.brandPosition},entry:'studio.html',home:'index.html',covers:manifest.covers.map(c=>({...c,source:copySpec(c),reference:'assets/references/'+c.id+'.png',preview:'assets/covers/'+c.id+'.svg'})),cases:manifest.cases.map(c=>{const {player,storyboard,preview,...base}=c;for(const asset of [player,storyboard,preview].filter(Boolean))fromLib('catalog/'+asset,asset);return {...base,source:copySpec(c),player:'catalog/'+player,storyboard:'catalog/'+storyboard,...(preview?{preview:'catalog/'+preview}:{})}}),designTokens:'catalog/design-tokens.json',componentCatalog:'catalog/component-catalog.json',visualCatalog:'catalog/visual-catalog.json',schema:'catalog/video-spec.schema.json',icons:'catalog/icons/',atlas:'catalog/semantic-visual-atlas.svg'};
 // All published catalog paths are real assets, including full icon catalog, not only homepage icons.
 fs.cpSync(path.join(dir.library,'icons'),path.join(out,'catalog/icons'),{recursive:true});
 fromLib(webManifest.atlas,'semantic-visual-atlas.svg');
 writeJSON(out,'catalog/studio-manifest.json',webManifest);
 const card={...json('integration/work-card.json'),title:config.brand+' · '+config.engineBrand+' 可视化创作工作台',description:config.brandPosition+'：'+manifest.counts.covers+' 类封面模板、'+manifest.counts.components+' 类基础动画组件、'+manifest.counts.icons+' 个原创语义图标、视觉规范与 '+manifest.counts.cases+' 个视频案例，支持 Video Spec 同源生产。',url:config.siteUrl,image:new URL('assets/covers/'+config.heroCovers[1]+'.svg',config.siteUrl).href,version:release};
 delete card.status;writeJSON(out,'work-card.json',card);
 let studio=fs.readFileSync(path.join(dir.standalone,'index.html'),'utf8');
 studio=studio.replace('<title>AI 技术视频视觉资产中心</title>','<title>'+escape(config.brand)+' · '+escape(config.engineBrand)+' 可视化创作工作台</title><link rel="icon" href="assets/favicon.svg">');
 studio=studio.replace('<div class="mark" aria-hidden="true">AI</div><div><h1>技术视频视觉资产中心</h1><small>编辑出版风格 · 统一视觉资产</small></div>','<a class="mark" href="index.html" aria-label="'+escape(config.brand)+' 首页">春</a><div><h1>'+escape(config.brand)+'</h1><small>'+escape(config.brandPosition)+'</small></div>');
 studio=studio.replace('<nav class="nav">','<nav class="nav"><a class="site-jump" href="index.html">← 首页</a>');
 studio=studio.replace('<span class="right-note muted">','<a class="site-jump" href="docs.html">使用文档</a><span class="right-note muted">');
 studio=studio.replace('</style>','.site-jump{display:flex;align-items:center;text-decoration:none;color:var(--accent);white-space:nowrap;font-weight:650;padding:8px 0;font-size:12px}.mark{text-decoration:none}.site-jump:hover{text-decoration:underline}</style>');
 studio=studio.replace('setView(validViews.includes(initialView)?initialView:"guide");','const requestedTemplate=typeof location!=="undefined"?new URLSearchParams(location.search).get("template"):null;if(requestedTemplate&&Object.hasOwn(PRESETS,requestedTemplate))loadTemplate(requestedTemplate);setView(validViews.includes(initialView)?initialView:"cover");');
 write(out,'studio.html',studio);copy(out,'favicon.svg','apps/website/favicon.svg');write(out,'robots.txt','User-agent: *\nAllow: /\n');
 console.log('Built website: dist/website/index.html');
 return webManifest;
}
