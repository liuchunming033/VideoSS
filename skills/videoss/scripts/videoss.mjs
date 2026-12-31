// Project skill adapter: resolves an existing checkout without copying the engine.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const args=process.argv.slice(2);let explicit;
if(args[0]==='--root'){explicit=args[1];if(!explicit){console.error('--root needs a path');process.exit(1)}args.splice(0,2)}
const isRoot=p=>{try{return JSON.parse(fs.readFileSync(path.join(p,'package.json'),'utf8')).name==='@local/videoss'&&fs.existsSync(path.join(p,'scripts/agent.js'))}catch{return false}};
function find(start){let p=path.resolve(start);while(true){if(isRoot(p))return p;const parent=path.dirname(p);if(parent===p)return null;p=parent}}
const root=explicit?(isRoot(path.resolve(explicit))?path.resolve(explicit):null):find(process.cwd())||find(path.dirname(fileURLToPath(import.meta.url)));
if(!root){console.error('VideoSS checkout not found. Supply --root /actual/VideoSS');process.exit(1)}
const media=args[0]==='video';if(media)args.shift();
const result=spawnSync(process.execPath,[path.join(root,media?'scripts/video.js':'scripts/agent.js'),...args],{stdio:'inherit',cwd:process.cwd()});
if(result.error)console.error(result.error.message);process.exitCode=result.status??1;
