import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {catalog} from '../src/index.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

test('expansion preview navigation gives every new, extended and recipe scene its own start time',()=>{
 execFileSync(process.execPath,[path.join(root,'scripts/build-expansion-preview.js')],{cwd:root,stdio:'pipe'});
 const html=fs.readFileSync(path.join(root,'dist/library/library-expansion-preview.html'),'utf8');
 const entries=[...html.matchAll(/class="entry" data-time="([0-9.]+)" data-label="([^"]*)"/g)].map(m=>({time:Number(m[1]),label:m[2]}));
 const componentNames=catalog.map(c=>c.name);
 assert.equal(componentNames.length,78);
 assert.equal(new Set(componentNames).size,78);
 assert.equal(entries.length,75);
 assert.equal(new Set(entries.map(e=>e.time)).size,75);
 assert.equal(new Set(entries.map(e=>e.label)).size,75);
 const newComponentEntries=entries.slice(0,25);
 assert.deepEqual(newComponentEntries.slice(0,4).map(e=>e.time),[0,12,22,34]);
 assert.match(newComponentEntries[0].label,/前缀缓存/);
 assert.equal(newComponentEntries.at(-1).label,'Agent 轨迹分段条与验证筛选');
 const extensionEntries=entries.slice(25,48);
 assert.equal(new Set(extensionEntries.map(e=>e.time)).size,23);
 assert.ok(extensionEntries.every(e=>e.label.includes(' · ')));
});
