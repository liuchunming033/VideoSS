import fs from 'node:fs';
import path from 'node:path';
import {dir,read,json,release,write,writeJSON,copy,clean} from './paths.js';
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const studioTabIds={COVER:'coverTab',COMPONENTS:'componentTab',ASSETS:'assetTab',GUIDE:'guideTab',CASES:'casesTab'};
export function buildWebsite(manifest=json('dist/library/studio-manifest.json')){
 const config=json('apps/website/config.json'),out=dir.website;
 const repositoryUrl=new URL(config.repositoryUrl);
 if(repositoryUrl.protocol!=='https:')throw Error('Website repository URL must use HTTPS');
 clean(out);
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
  return html.replaceAll('<!-- ENGINE_BRAND -->',escape(config.engineBrand)).replaceAll('<!-- ENGINE_FULL_NAME -->',escape(config.engineFullName)).replaceAll('<!-- BRAND_POSITION -->',escape(config.brandPosition)).replaceAll('<!-- VERSION -->',escape(release)).replaceAll('<!-- HERO_TITLE -->',escape(homeTitle)).replaceAll('<!-- REPOSITORY_URL -->',escape(repositoryUrl.href)).replaceAll('春和 Studio',escape(config.brand)).replaceAll('https://liuchunming.cn/',escape(config.homeUrl));
 };
 const siteHeader=transform(read('apps/website/header.html')).trim();
 const siteFooter=transform(read('apps/website/footer.html')).trim();
 const surround=(html,active,base='',studio=false)=>{
  const header=siteHeader.replaceAll('<!-- SITE_BASE -->',base)
   .replaceAll('<!-- STUDIO_BASE -->',studio?'':base+'studio.html')
   .replace(/<!-- NAV_([A-Z]+) -->/g,(_,section)=>{
    if(studio&&Object.hasOwn(studioTabIds,section))return ' id="'+studioTabIds[section]+'"';
    return section===active?' aria-current="page"':'';
   });
  return html.replace('<!-- SITE_STYLE -->','<link rel="stylesheet" href="'+base+'assets/chrome.css">')
   .replace('<!-- SITE_HEADER -->',()=>header)
   .replace('<!-- SITE_FOOTER -->',()=>siteFooter);
 };
 const casePage=asset=>{
  // Wrap the existing player or storyboard without changing its content or script.
  const html=read('dist/library/'+asset)
   .replace('</style><main','</style><!-- SITE_STYLE --><!-- SITE_HEADER --><main')
   .replace('</main><script>','</main><!-- SITE_FOOTER --><script>');
  write(out,'catalog/'+asset,surround(html,'CASES','../'));
 };
 let home=surround(transform(read('apps/website/index.html')),'HOME').replace('<!-- COVERS -->',covers).replace('<!-- ICONS -->',glyphs);
 // Actual counts on the stats bar are padded only for the small numerical display.
 home=home.replace(/<strong>(\d)<\/strong>/g,'<strong>0$1</strong>');
 if(/<!-- (?:COUNT_|HERO_|PREVIEW_|COVERS|ICONS|VERSION)/.test(home))throw Error('Unresolved website placeholder');
 write(out,'index.html',home);
 write(out,'production.html',surround(transform(read('apps/website/production.html')),'PRODUCTION'));
 copy(out,'assets/site.css','apps/website/site.css');copy(out,'assets/chrome.css','apps/website/chrome.css');copy(out,'assets/favicon.svg','apps/website/favicon.svg');
 fromLib('assets/case.svg',featured.preview);
 for(const f of ['component-catalog.json','visual-catalog.json','design-tokens.json','video-spec.schema.json'])fromLib('catalog/'+f,f);
 const copySpec=c=>{const source='catalog/'+c.source;fromLib(source,c.source);return source};
 const webManifest={...manifest,siteUrl:config.siteUrl,brand:{studio:config.brand,engine:config.engineBrand,fullName:config.engineFullName,position:config.brandPosition},entry:'studio.html',home:'index.html',covers:manifest.covers.map(c=>({...c,source:copySpec(c),reference:'assets/references/'+c.id+'.png',preview:'assets/covers/'+c.id+'.svg'})),cases:manifest.cases.map(c=>{const {player,storyboard,preview,...base}=c;casePage(player);casePage(storyboard);if(preview)fromLib('catalog/'+preview,preview);return {...base,source:copySpec(c),player:'catalog/'+player,storyboard:'catalog/'+storyboard,...(preview?{preview:'catalog/'+preview}:{})}}),designTokens:'catalog/design-tokens.json',componentCatalog:'catalog/component-catalog.json',visualCatalog:'catalog/visual-catalog.json',schema:'catalog/video-spec.schema.json',icons:'catalog/icons/',atlas:'catalog/semantic-visual-atlas.svg'};
 // All published catalog paths are real assets, including full icon catalog, not only homepage icons.
 fs.cpSync(path.join(dir.library,'icons'),path.join(out,'catalog/icons'),{recursive:true});
 fromLib(webManifest.atlas,'semantic-visual-atlas.svg');
 writeJSON(out,'catalog/studio-manifest.json',webManifest);
 const card={...json('integration/work-card.json'),title:config.brand+' · '+config.engineBrand+' 可视化创作工作台',description:config.brandPosition+'：'+manifest.counts.covers+' 类封面模板、'+manifest.counts.components+' 类基础动画组件、'+manifest.counts.icons+' 个原创语义图标、视觉规范与 '+manifest.counts.cases+' 个视频案例，支持 Video Spec 同源生产。',url:config.siteUrl,image:new URL('assets/covers/'+config.heroCovers[1]+'.svg',config.siteUrl).href,version:release};
 delete card.status;writeJSON(out,'work-card.json',card);
 let studio=fs.readFileSync(path.join(dir.standalone,'index.html'),'utf8');
 studio=studio.replace('<title>AI 技术视频视觉资产中心</title>','<title>'+escape(config.brand)+' · '+escape(config.engineBrand)+' 可视化创作工作台</title><link rel="icon" href="assets/favicon.svg"><!-- SITE_STYLE -->');
 studio=studio.replace(/<header><div class="identity">[^\n]*?(<div class="header-actions" id="coverActions">[^\n]*?<\/div>)<\/header>\s*<nav class="nav">[^\n]*?<\/nav>/,(_,actions)=>
  '<!-- SITE_HEADER -->'+actions.replace('class="header-actions"','class="header-actions va-site-workspace-actions"'));
 studio=studio.replace('<dialog id="refs"','<!-- SITE_FOOTER --><dialog id="refs"');
 studio=studio.replace('setView(validViews.includes(initialView)?initialView:"guide");','const requestedTemplate=typeof location!=="undefined"?new URLSearchParams(location.search).get("template"):null;if(requestedTemplate&&Object.hasOwn(PRESETS,requestedTemplate))loadTemplate(requestedTemplate);setView(validViews.includes(initialView)?initialView:"cover");');
 write(out,'studio.html',surround(studio,null,'',true));copy(out,'favicon.svg','apps/website/favicon.svg');write(out,'robots.txt','User-agent: *\nAllow: /\n');
 console.log('Built website: dist/website/index.html');
 return webManifest;
}
