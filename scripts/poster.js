import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {renderPoster} from '../src/index.js';
const args=process.argv.slice(2),png=args.includes('--png'),pos=args.filter(x=>x!=='--png');
const [input,output='dist/posters']=pos;
if(!input)throw Error('Usage: npm run poster -- examples/software3.0.json dist/posters [--png]');
const spec=JSON.parse(fs.readFileSync(input,'utf8'));const ratios=spec.scenes?.[0]?.poster?.aspectRatios||['3:4','16:9'];
fs.mkdirSync(output,{recursive:true});
for(const ratio of ratios){
 const {svg,template}=renderPoster(spec,{ratio}),base=path.join(output,template+'-'+ratio.replace(':','x'));
 fs.writeFileSync(base+'.svg',svg);
 if(png){const proc=spawnSync('inkscape',[base+'.svg','--export-type=png','--export-filename='+base+'.png'],{stdio:'inherit'});if(proc.error||proc.status!==0)throw Error('PNG export needs working Inkscape CLI; SVG already written. '+(proc.error?.message||'exit '+proc.status))}
 console.log('Export:',base+(png?'.png / .svg':'.svg'));
}
