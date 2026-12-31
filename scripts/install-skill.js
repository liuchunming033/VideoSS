// Install only the project's lightweight skill files, never into global/personal skills.
import fs from 'node:fs';import path from 'node:path';import {root} from './bundle.js';
const target=process.argv[2];const paths={codex:'.agents/skills/videoss',claude:'.claude/skills/videoss'};
if(process.argv.length!==3||!Object.hasOwn(paths,target)){console.error('Usage: npm run skill:install -- codex|claude');process.exit(1)}
const source=path.join(root,'skills/videoss'),dest=path.join(root,paths[target]);
if(fs.existsSync(dest)){console.error('Already exists: '+paths[target]+'; review or remove the old project copy explicitly before reinstalling. Canonical skill: skills/videoss');process.exit(1)}
fs.mkdirSync(path.dirname(dest),{recursive:true});fs.cpSync(source,dest,{recursive:true,errorOnExist:true,force:false});
console.log('Installed repo-scoped skill at '+paths[target]+'; no global settings changed.');
