import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {root} from '../scripts/bundle.js';import {collectStudioData} from '../scripts/studio.js';import {renderPoster,visualAssets,coverTones} from '../src/index.js';import {dir} from '../scripts/paths.js';
const read=(base,p)=>fs.readFileSync(path.join(base,p));
const json=(base,p)=>JSON.parse(read(base,p));
test('portable asset library resolves registered specs and rendered assets',()=>{
 const data=collectStudioData(),manifest=json(dir.library,'studio-manifest.json');
 assert.deepEqual(manifest.counts,data.manifest.counts);
 for(const cover of manifest.covers){
  assert.deepEqual(json(dir.library,cover.source),data.presets[cover.id]);
  assert.equal(read(dir.library,cover.preview).toString(),renderPoster(data.presets[cover.id],{ratio:'3:4'}).svg);
 }
 for(const entry of manifest.cases)assert.deepEqual(json(dir.library,entry.source),data.cases[entry.id]);
 for(const tone of Object.keys(coverTones))for(const icon of visualAssets)assert.ok(fs.existsSync(path.join(dir.library,manifest.icons,tone,icon.id+'.svg')));
 for(const entry of [manifest.entry,manifest.schema,manifest.icons,manifest.atlas,manifest.designTokens,manifest.componentCatalog,manifest.visualCatalog,...manifest.covers.flatMap(c=>[c.source,c.reference,c.preview]),...manifest.cases.flatMap(c=>[c.source,c.player,c.storyboard,c.preview].filter(Boolean))]){
  assert.ok(fs.existsSync(path.join(dir.library,entry)),entry);
 }
 assert.equal(fs.existsSync(path.join(root,'engine')),false);
 assert.equal(fs.existsSync(path.join(root,'public')),false);
});
import os from 'node:os';import {execFileSync} from 'node:child_process';
test('clean checkout rebuild propagates a modified cover spec to library and standalone without stale generated files',t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'videoss-clean-'));t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
 for(const name of ['src','examples','schemas','scripts','docs','package.json'])fs.cpSync(path.join(root,name),path.join(tmp,name),{recursive:true});
 assert.equal(fs.existsSync(path.join(tmp,'dist')),false);
 const filename=path.join(tmp,'examples/covers/paper.json'),spec=JSON.parse(fs.readFileSync(filename,'utf8'));const marker='统一构建验证';
 spec.title=marker;spec.scenes[0].title=marker;fs.writeFileSync(filename,JSON.stringify(spec));
 execFileSync(process.execPath,['scripts/build.js'],{cwd:tmp,stdio:'pipe'});
 const dest=path.join(tmp,'dist');
 const svg=fs.readFileSync(path.join(dest,'library/posters/paper-3x4.svg'),'utf8');
 assert.ok(svg.includes(marker));
 assert.equal(JSON.parse(fs.readFileSync(path.join(dest,'library/examples/covers/paper.json'),'utf8')).scenes[0].title,marker);
 assert.ok(fs.readFileSync(path.join(dest,'standalone/index.html'),'utf8').includes(marker));
 const stale=path.join(dest,'library/obsolete.html');fs.writeFileSync(stale,'stale');
 execFileSync(process.execPath,['scripts/build.js'],{cwd:tmp,stdio:'pipe'});assert.equal(fs.existsSync(stale),false);
});
