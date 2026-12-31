import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {root} from './bundle.js';import {dir,release} from './paths.js';import {zipDirectories} from './zip.js';
const output=path.join(root,'releases');
fs.rmSync(output,{recursive:true,force:true});
execFileSync(process.execPath,['scripts/build.js'],{cwd:root,stdio:'inherit'});
const tests=fs.readdirSync(path.join(root,'tests')).filter(x=>x.endsWith('.test.js')).map(x=>'tests/'+x);
execFileSync(process.execPath,['--test',...tests],{cwd:root,stdio:'inherit'});
const notices=['LICENSE','ASSETS.md'].map(name=>({name,file:path.join(root,name)}));
const target=(suffix,dirs)=>{const file=path.join(output,'VideoSS-V'+release+'-'+suffix+'.zip');zipDirectories(file,dirs,notices);console.log('Package:',file)};
target('library',[{source:dir.library,prefix:'library/'},{source:dir.standalone,prefix:'standalone/'}]);
target('standalone',[{source:dir.standalone}]);
target('website',[{source:dir.website}]);

target('skill',[{source:path.join(root,'skills/videoss'),prefix:'videoss/'}]);
