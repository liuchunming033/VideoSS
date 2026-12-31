import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {spawn} from 'node:child_process';
const root=path.resolve('dist/website'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('all static local page links and images exist',()=>{for(const f of ['index.html','studio.html','production.html']){const html=read(f);const src=f==='studio.html'?html.split('<script>')[0]:html;for(const m of src.matchAll(/(?:href|src)="([^"]+)"/g)){const v=m[1];if(/^(https?:|#|data:)/.test(v))continue;assert.ok(fs.existsSync(path.join(root,v.split(/[?#]/)[0])),f+' '+v)}}});
test('published manifest resolves actual cover and case specs and catalogs',()=>{const m=JSON.parse(read('catalog/studio-manifest.json'));assert.equal(m.covers.length,5);assert.equal(m.cases.length,6);for(const p of [m.home,m.entry,m.designTokens,m.componentCatalog,m.visualCatalog,...m.covers.flatMap(c=>[c.source,c.reference]),...m.cases.map(c=>c.source)])assert.ok(fs.existsSync(path.join(root,p)),p)});
test('studio browser script compiles and includes brand, template links and all five tabs',()=>{const s=read('studio.html');new vm.Script(s.match(/<script>([\s\S]*?)<\/script>/)[1]);for(const id of ['coverTab','componentTab','assetTab','guideTab','casesTab'])assert.ok(s.includes('id="'+id+'"'));assert.ok(s.includes('春和 Studio'));assert.ok(s.includes('new URLSearchParams(location.search)'));for(const id of ['course','concept','paper','insight','engineering'])assert.ok(read('index.html').includes('studio.html?template='+id+'#cover'))});
test('HTTP serves homepage, workspace and video workflow with real assets',async()=>{const port=0;const p=spawn(process.execPath,['scripts/serve.js'],{env:{...process.env,PORT:String(port)}});try{const actualPort=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('server startup')),4000);p.stdout.once('data',b=>{clearTimeout(timer);resolve(Number(String(b).match(/127\.0\.0\.1:(\d+)/)[1]))});p.once('error',reject)});for(const [url,type] of [['/','text/html'],['/studio.html?template=paper','text/html'],['/production.html','text/html'],['/assets/covers/paper.svg','image/svg+xml'],['/catalog/studio-manifest.json','application/json']]){const r=await fetch('http://127.0.0.1:'+actualPort+url);assert.equal(r.status,200);assert.ok(r.headers.get('content-type').startsWith(type));await r.arrayBuffer()}assert.equal((await fetch('http://127.0.0.1:'+actualPort+'/not-found')).status,404)}finally{p.kill()}});
test('VideoSS endorsement is consistent across website, workspace, guide and work card',()=>{
 const config=JSON.parse(fs.readFileSync('apps/website/config.json','utf8'));
 for(const file of ['index.html','studio.html','production.html'])assert.ok(read(file).includes(config.brandPosition),file);
 assert.ok(read('index.html').includes(config.engineFullName));
 for(const file of ['index.html','production.html','studio.html']){
  const header=read(file).split('</header>')[0];
  assert.ok(header.includes('href="'+config.repositoryUrl+'" aria-label="VideoSS GitHub 源码"'),file);
 }
 const manifest=JSON.parse(read('catalog/studio-manifest.json')),card=JSON.parse(read('work-card.json'));
 assert.equal(manifest.brand.engine,'VideoSS');assert.equal(manifest.brand.fullName,'Video Spec System');
 assert.ok(card.description.startsWith(config.brandPosition));
 assert.equal(fs.existsSync(path.join(root,'docs.html')),false);
 for(const file of ['index.html','production.html'])assert.doesNotMatch(read(file),/<!-- (?:ENGINE_|BRAND_)/);
});

test('video production starts with a draft and hands off to a local Agent',()=>{
 const guide=read('production.html');
 const config=JSON.parse(fs.readFileSync('apps/website/config.json','utf8'));
 const hero=read('index.html').split('<section class="hero">')[1].split('</section>')[0];
 assert.ok(hero.includes('<a class="btn primary" href="'+config.repositoryUrl+'">在 GitHub 获取 VideoSS'));
 assert.match(hero,/<a class="btn secondary" href="production.html">查看制作指南/);
 assert.ok(read('studio.html').includes('href="production.html">制作指南'));
 assert.match(guide,/把稿子交给本地 Coding Agent/);
 assert.match(guide,/data-va-copy="va-install-prompt"/);
 assert.match(guide,/data-va-copy="va-draft-prompt"/);
 assert.match(guide,/data-va-copy="va-export-prompt"/);
 assert.match(guide,/已有 Video Spec？把 JSON 文件和想调整的地方一起发给本地 Agent/);
 assert.equal(fs.existsSync(path.join(root,'spec-editor.html')),false);
 assert.equal(fs.existsSync(path.join(root,'assets/spec-editor.js')),false);
 assert.doesNotMatch(guide,/type="file"|spec-editor\.html/);
 new vm.Script(guide.match(/<script>([\s\S]*?)<\/script>/)[1]);
});

test('all website pages share homepage navigation and footer',()=>{
 const manifest=JSON.parse(read('catalog/studio-manifest.json'));
 const pages=[manifest.home,manifest.entry,'production.html',...manifest.cases.flatMap(c=>[c.player,c.storyboard])];
 const chrome=(html,tag)=>{
  const match=html.match(new RegExp('<'+tag+' class="va-site-'+tag+'">[\\s\\S]*?<\\/'+tag+'>','g'));
  assert.equal(match?.length,1,tag);
  return match[0]
   .replace(/ (?:aria-current|id)="[^"]*"/g,'')
   .replaceAll('href="../','href="')
   .replaceAll('href="#','href="studio.html#');
 };
 const home=read(manifest.home);
 for(const page of pages){
  const html=read(page);
  for(const tag of ['header','footer'])assert.equal(chrome(html,tag),chrome(home,tag),page+' '+tag);
  assert.match(html,/<link rel="stylesheet" href="(?:\.\.\/)?assets\/chrome\.css">/,page);
 }
});
