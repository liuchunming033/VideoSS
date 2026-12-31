import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';import {root} from '../scripts/bundle.js';import {catalog,visualAssets,renderPoster} from '../src/index.js';
const skill=path.join(root,'skills/videoss'),sample=path.join(skill,'assets/video-spec.json'),cli=path.join(root,'scripts/agent.js');
const run=(args,opts={})=>spawnSync(process.execPath,[cli,...args],{cwd:root,encoding:'utf8',...opts});
const result=r=>{assert.equal(r.status,0,r.stderr||r.stdout);return JSON.parse(r.stdout)};
const tmp=t=>{const p=fs.mkdtempSync(path.join(os.tmpdir(),'videoss-agent-'));t.after(()=>fs.rmSync(p,{recursive:true,force:true}));return p};
test('project skill has valid frontmatter, references and runnable original example',()=>{
 const content=fs.readFileSync(path.join(skill,'SKILL.md'),'utf8');assert.match(content,/^---\nname: videoss\ndescription: .+\n---\n/);
 for(const m of content.matchAll(/\]\(([^)]+)\)/g))assert.ok(fs.existsSync(path.join(skill,m[1])),m[1]);
 assert.match(fs.readFileSync(path.join(skill,'agents/openai.yaml'),'utf8'),/\$videoss/);
 const r=result(run(['validate','--spec',sample,'--seconds','30']));assert.equal(r.valid,true);assert.equal(r.duration,30);assert.equal(r.manualReview.status,'pending');
 });
test('storyboard planning template names the planned animation component beside its registered ID',()=>{
 const content=fs.readFileSync(path.join(skill,'assets/storyboard.md'),'utf8');
 const headers=content.split('\n').find(line=>line.startsWith('| 场景 ID')).split('|').map(x=>x.trim()).filter(Boolean);
 assert.ok(headers.includes('计划使用的动画组件名称'));assert.ok(headers.includes('组件 ID'));
 assert.ok(headers.indexOf('计划使用的动画组件名称')===headers.indexOf('组件 ID')+1);
 assert.match(fs.readFileSync(path.join(skill,'SKILL.md'),'utf8'),/计划使用的动画组件名称/);
 assert.match(fs.readFileSync(path.join(skill,'references/production-workflow.md'),'utf8'),/计划使用的动画组件名称/);
 const guide=fs.readFileSync(path.join(root,'apps/website/production.html'),'utf8');
 assert.match(guide,/逐场注明计划使用的动画组件名称和对应组件 ID/);
});
test('project-specific visuals require a delivery promotion-candidate record',()=>{
 const guide=fs.readFileSync(path.join(skill,'SKILL.md'),'utf8');
 const template=fs.readFileSync(path.join(skill,'assets/promotion-candidates.md'),'utf8');
 assert.match(guide,/## 项目专用效果与入库候选/);
 assert.match(guide,/promotion-candidates\.md/);
 assert.match(guide,/只有用户明确确认后才|只在用户明确确认后|用户明确确认后/);
 for(const field of ['状态','解决的问题','可复用场景','建议通用参数','验证证据','用户确认'])assert.match(template,new RegExp(field));
 assert.match(fs.readFileSync(path.join(skill,'references/review-checklist.md'),'utf8'),/入库候选/);
});
test('Agent asset search and describe use the current registries without duplicate catalog',()=>{
 const meta=result(run(['info']));assert.equal(meta.engineVersion,'1.0.0');assert.equal(meta.counts.components,catalog.length);assert.equal(meta.counts.icons,visualAssets.length);
 const icons=result(run(['search','--type','icon','--query','知识','--limit','4']));assert.ok(icons.count>0&&icons.count<=4);for(const a of icons.results)assert.ok(visualAssets.some(v=>v.id===a.id));
 const comp=result(run(['describe','--type','component','--id','architecture']));assert.deepEqual(comp,catalog.find(x=>x.id==='architecture'));
 assert.equal(result(run(['describe','--type','cover','--id','paper'])).spec.scenes[0].template,'paper');
 assert.equal(result(run(['describe','--type','case','--id','software3.0'])).spec.scenes.length,5);
 assert.equal(result(run(['describe','--type','design'])).version,'1.0.0');
 assert.equal(result(run(['search','--type','icon','--query','zzzz-nonexistent','--limit','1'])).count,0);
});
test('full Skill production emits real player, storyboard, three SVGs, Spec and digest manifest',t=>{
 const p=tmp(t),out=path.join(p,'production'),r=result(run(['produce','--spec',sample,'--out',out,'--seconds','30']));
 assert.equal(r.duration,30);assert.equal(r.sceneCount,4);assert.equal(r.mp4,false);assert.equal(r.audio,false);assert.equal(r.visualReview,'pending');
 const spec=JSON.parse(fs.readFileSync(sample,'utf8'));assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out,'video-spec.json'),'utf8')),spec);
 for(const a of r.artifacts){const bytes=fs.readFileSync(path.join(out,a.file));assert.equal(bytes.length,a.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256)}
 for(const ratio of ['3:4','9:16','16:9'])assert.equal(fs.readFileSync(path.join(out,'posters','cover-'+ratio.replace(':','x')+'.svg'),'utf8'),renderPoster(spec,{ratio}).svg);
 const report=JSON.parse(fs.readFileSync(path.join(out,'review.json'),'utf8'));assert.equal(report.valid,true);assert.equal(report.samples.length,12);assert.equal(report.manualReview.status,'pending');
 assert.match(fs.readFileSync(path.join(out,'video.html'),'utf8'),/window.VideoAssets/);
 const repeat=run(['produce','--spec',sample,'--out',out]);assert.equal(repeat.status,1);assert.match(repeat.stderr,/already exists/);
});
test('validation rejects incorrect duration, unknown asset and nonembedded image; no failed output',t=>{
 const p=tmp(t),bad=path.join(p,'bad.json'),out=path.join(p,'out');
 const wrong=run(['validate','--spec',sample,'--seconds','55']);assert.equal(wrong.status,2);assert.match(wrong.stdout,/Duration mismatch/);
 const spec=JSON.parse(fs.readFileSync(sample,'utf8'));spec.scenes[1].items[0].icon='unknown.icon';fs.writeFileSync(bad,JSON.stringify(spec));
 const r=run(['produce','--spec',bad,'--out',out]);assert.equal(r.status,2);assert.match(r.stdout,/registered semantic visual ID/);assert.ok(!fs.existsSync(out));
 delete spec.scenes[1].items[0].icon;spec.scenes[1].items[0].image='https://example.invalid/unavailable.png';fs.writeFileSync(bad,JSON.stringify(spec));
 const external=run(['produce','--spec',bad,'--out',out]);assert.equal(external.status,2);assert.match(external.stdout,/not embedded/);assert.ok(!fs.existsSync(out));
 assert.equal(run(['search','--type','icon','--limit','abc']).status,1);
});
test('template init, icon, poster and timeline frame commands produce real files',t=>{
 const p=tmp(t),draft=path.join(p,'draft.json'),icon=path.join(p,'icon.svg'),frame=path.join(p,'frame.html'),posters=path.join(p,'poster');
 assert.equal(result(run(['init','--template','concept','--out',draft])).status,'draft-reference');assert.equal(JSON.parse(fs.readFileSync(draft,'utf8')).scenes[0].template,'concept');
 assert.equal(run(['init','--template','concept','--out',draft]).status,1);
 result(run(['icon','--id','knowledge.fact','--out',icon]));assert.match(fs.readFileSync(icon,'utf8'),/<svg/);
 const f=result(run(['frame','--spec',sample,'--time','12','--out',frame]));assert.equal(f.scene,'scene-002');assert.match(fs.readFileSync(frame,'utf8'),/va-stage/);
 result(run(['poster','--spec',sample,'--out',posters]));assert.ok(fs.existsSync(path.join(posters,'posters/cover-16x9.svg')));
});
test('lightweight skill wrapper can call checkout using --root from another working directory',t=>{
 const p=tmp(t),wrap=path.join(p,'videoss');fs.cpSync(skill,wrap,{recursive:true});
 const runner=path.join(wrap,'scripts/videoss.mjs');
 const r=spawnSync(process.execPath,[runner,'--root',root,'info'],{cwd:p,encoding:'utf8'});assert.equal(result(r).engineVersion,'1.0.0');
 assert.equal(spawnSync(process.execPath,[runner,'--root',p,'info'],{cwd:p,encoding:'utf8'}).status,1);
});
test('optional repo-scoped installer copies only skill and refuses overwrite',t=>{
 const p=tmp(t);for(const f of ['package.json','scripts/install-skill.js','scripts/bundle.js','skills/videoss'])fs.cpSync(path.join(root,f),path.join(p,f),{recursive:true});
 const installer=path.join(p,'scripts/install-skill.js');
 for(const target of ['codex','claude']){const a=spawnSync(process.execPath,[installer,target],{cwd:p,encoding:'utf8'});assert.equal(a.status,0,a.stderr);const local=path.join(p,target==='codex'?'.agents/skills/videoss':'.claude/skills/videoss');assert.ok(fs.existsSync(path.join(local,'SKILL.md')));assert.ok(!fs.existsSync(path.join(local,'src')));assert.equal(spawnSync(process.execPath,[installer,target],{cwd:p}).status,1)}
});
