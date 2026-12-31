import fs from 'node:fs';
import path from 'node:path';
import {compileComposition} from '../src/index.js';
import {makePlayer} from './player-template.js';
const [input,output='dist/composition.html']=process.argv.slice(2);
if(!input){console.error('Usage: npm run render -- examples/agent-engineering.json dist/my-video.html');process.exit(1)}
const c=JSON.parse(fs.readFileSync(input,'utf8'));const movie=compileComposition(c);
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,makePlayer(c));console.log('Export:',output,'duration:',movie.duration,'s, scenes:',movie.segments.length);
