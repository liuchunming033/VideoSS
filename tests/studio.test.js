import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {spawn} from 'node:child_process';
import {root} from '../scripts/bundle.js';
import {collectStudioData} from '../scripts/studio.js';
import {designTokens} from '../src/studio/design.js';
import {catalog,visualAssets,coverTones,compileComposition,renderPoster} from '../src/index.js';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const release=JSON.parse(read('package.json')).version;
const data=collectStudioData();
test('studio manifest is generated from five views and current registries',()=>{
 const manifest=JSON.parse(read('dist/library/studio-manifest.json'));
 assert.deepEqual(manifest.counts,data.manifest.counts);
 assert.equal(manifest.version,release);
 assert.deepEqual(manifest.pages.map(p=>p.id),['cover','components','assets','guide','cases']);
 assert.deepEqual(manifest.counts,{covers:5,components:catalog.length,icons:visualAssets.length,tones:Object.keys(coverTones).length,cases:4});
 for(const p of [...manifest.cases,...manifest.covers])assert.ok(fs.existsSync(path.join(root,'dist/library',p.source)));
 assert.equal(manifest.entry,'../standalone/index.html');
});
test('exported visual design tokens match canonical engine palette and ratio constants',()=>{
 assert.deepEqual(JSON.parse(read('dist/library/design-tokens.json')),designTokens);
 assert.equal(designTokens.version,release);
 assert.deepEqual(designTokens.tones,coverTones);
 assert.equal(designTokens.bodyCanvas.width,960);
 assert.equal(designTokens.bodyCanvas.height,540);
});
test('all registered studio covers render in three dimensions and case timelines compile',()=>{
 for(const s of Object.values(data.presets))for(const ratio of ['3:4','9:16','16:9']){
  const p=renderPoster(s,{ratio});assert.ok(p.svg.includes('data-icon='));
 }
 for(const c of data.manifest.cases){const m=compileComposition(data.cases[c.id]);assert.equal(m.duration,c.seconds);
  for(const seg of m.segments){const f=m.renderAt(seg.end-.001);assert.ok(f.html.includes('va-stage'))}
 }
});
test('built studio is self-contained with a valid browser script and all five views',()=>{
 const html=read('dist/standalone/index.html');const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(script);
 assert.doesNotMatch(html,/\/\* (?:STUDIO_SCRIPT|STUDIO_CSS|ASSET_CSS|ASSET_COUNTS) \*\//);
 assert.doesNotMatch(html,/<script\s+src=|<link[^>]+rel=["']stylesheet/);
 for(const page of ['workspace','componentView','guideView','casesView','assetTab'])assert.ok(html.includes('id="'+page+'"'));
});
test('preview serves the standalone studio and the asset library',async t=>{
 const start=async mode=>{
 const p=spawn(process.execPath,['scripts/serve.js',...mode],{cwd:root,env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});
 t.after(()=>{p.kill()});
 let output='';const port=await new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error('dev server startup timeout')),5000);
  p.stdout.on('data',buf=>{output+=buf;const match=output.match(/http:\/\/127\.0\.0\.1:(\d+)/);if(match){clearTimeout(timeout);resolve(match[1])}});
  p.once('error',err=>{clearTimeout(timeout);reject(err)});p.once('exit',code=>{clearTimeout(timeout);reject(Error('server exited '+code))});
 });
 return {p,base:'http://127.0.0.1:'+port};
 };
 const studio=await start([]);
 const home=await fetch(studio.base+'/');
 assert.equal(home.status,200);
 assert.equal(await home.text(),read('dist/standalone/index.html'));
 const library=await start(['library']);
 const catalog=await fetch(library.base+'/');
 assert.equal(catalog.status,200);
 assert.equal(await catalog.text(),read('dist/library/catalog.html'));
 const manifest=await fetch(library.base+'/studio-manifest.json');
 assert.deepEqual((await manifest.json()).counts,data.manifest.counts);
});
