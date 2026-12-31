import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {root} from '../scripts/bundle.js';import {collectStudioData} from '../scripts/studio.js';import {renderPoster,visualAssets,coverTones} from '../src/index.js';import {dir} from '../scripts/paths.js';
const read=(base,p)=>fs.readFileSync(path.join(base,p));
const json=(base,p)=>JSON.parse(read(base,p));
test('asset registry is the single source behind website and library specs, covers and icon bytes',()=>{
 const data=collectStudioData(),lib=json(dir.library,'studio-manifest.json'),web=json(dir.website,'catalog/studio-manifest.json');
 assert.deepEqual(web.counts,lib.counts);assert.deepEqual(lib.counts,data.manifest.counts);
 for(const c of web.covers){const l=lib.covers.find(x=>x.id===c.id);assert.deepEqual(json(dir.website,c.source),data.presets[c.id]);assert.deepEqual(read(dir.website,c.source),read(dir.library,l.source));assert.deepEqual(read(dir.website,c.preview),read(dir.library,l.preview));assert.equal(read(dir.website,c.preview).toString(),renderPoster(data.presets[c.id],{ratio:'3:4'}).svg);assert.deepEqual(read(dir.website,c.reference),read(dir.library,l.reference))}
 for(const c of web.cases){
  const l=lib.cases.find(x=>x.id===c.id);
  assert.deepEqual(read(dir.website,c.source),read(dir.library,l.source));
  if(c.preview)assert.deepEqual(read(dir.website,c.preview),read(dir.library,l.preview));
  for(const field of ['player','storyboard']){
   const unwrapped=read(dir.website,c[field]).toString()
    .replace('<link rel="stylesheet" href="../assets/chrome.css">','')
    .replace(/<header class="va-site-header">[\s\S]*?<\/header>/,'')
    .replace(/<footer class="va-site-footer">[\s\S]*?<\/footer>/,'');
   assert.equal(unwrapped,read(dir.library,l[field]).toString());
  }
 }
 for(const tone of Object.keys(coverTones))for(const icon of visualAssets)assert.deepEqual(read(dir.website,'catalog/icons/'+tone+'/'+icon.id+'.svg'),read(dir.library,'icons/'+tone+'/'+icon.id+'.svg'));
 for(const field of ['designTokens','componentCatalog','visualCatalog','schema','atlas'])assert.deepEqual(read(dir.website,web[field]),read(dir.library,lib[field]));
 assert.match(read(dir.website,'index.html').toString(),new RegExp('<strong>'+String(web.counts.icons).padStart(2,'0')+'</strong>'));
 assert.match(json(dir.website,'work-card.json').description,new RegExp(String(web.counts.icons)+' 个原创语义图标'));
});
test('portable library manifest paths and website manifest paths resolve, with no nested engine duplicate',()=>{
 for(const [base,name] of [[dir.library,'studio-manifest.json'],[dir.website,'catalog/studio-manifest.json']]){
  const m=json(base,name);
  for(const p of [m.entry,m.schema,m.icons,m.atlas,m.designTokens,m.componentCatalog,m.visualCatalog,...m.covers.flatMap(c=>[c.source,c.reference,c.preview]),...m.cases.flatMap(c=>[c.source,c.player,c.storyboard,c.preview].filter(Boolean))])assert.ok(fs.existsSync(path.join(base,p)),p)
 }
 assert.equal(fs.existsSync(path.join(root,'engine')),false);
 assert.equal(fs.existsSync(path.join(root,'public')),false);
});
import os from 'node:os';import {execFileSync} from 'node:child_process';
test('clean checkout rebuild propagates a modified cover spec to site and standalone without stale generated files',t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'videoss-clean-'));t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
 for(const name of ['src','examples','schemas','scripts','apps','docs','integration','package.json'])fs.cpSync(path.join(root,name),path.join(tmp,name),{recursive:true});
 assert.equal(fs.existsSync(path.join(tmp,'dist')),false);
 const filename=path.join(tmp,'examples/covers/paper.json'),spec=JSON.parse(fs.readFileSync(filename,'utf8'));const marker='统一构建验证';
 spec.title=marker;spec.scenes[0].title=marker;fs.writeFileSync(filename,JSON.stringify(spec));
 execFileSync(process.execPath,['scripts/build.js'],{cwd:tmp,stdio:'pipe'});
 const dest=path.join(tmp,'dist');
 const svg=fs.readFileSync(path.join(dest,'website/assets/covers/paper.svg'),'utf8');
 assert.ok(svg.includes(marker));assert.equal(svg,fs.readFileSync(path.join(dest,'library/posters/paper-3x4.svg'),'utf8'));
 assert.equal(JSON.parse(fs.readFileSync(path.join(dest,'website/catalog/examples/covers/paper.json'),'utf8')).scenes[0].title,marker);
 assert.ok(fs.readFileSync(path.join(dest,'standalone/index.html'),'utf8').includes(marker));
 const stale=path.join(dest,'website/obsolete.html');fs.writeFileSync(stale,'stale');
 execFileSync(process.execPath,['scripts/build.js'],{cwd:tmp,stdio:'pipe'});assert.equal(fs.existsSync(stale),false);
});
