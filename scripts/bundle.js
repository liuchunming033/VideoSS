// Tiny bundler limited to this project's named static imports/exports. No network dependencies.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function bundle(){
 const modules=new Map();
 function visit(file){
  const id=path.relative(root,file).split(path.sep).join('/');
  if(modules.has(id))return id;
  modules.set(id,'');
  let code=fs.readFileSync(file,'utf8'),exports=[];
  code=code.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm,(_,names,rel)=>{
   const dep=visit(path.resolve(path.dirname(file),rel));
   return 'const {'+names.split(',').map(n=>n.trim().replace(/\s+as\s+/,':')).join(',')+'}=require('+JSON.stringify(dep)+');';
  });
  code=code.replace(/\bexport\s+(const|function|let|class)\s+(\w+)/g,(_,type,name)=>{exports.push(name);return type+' '+name});
  code=code.replace(/\bexport\s*\{([^}]+)\};?/g,(_,names)=>{exports.push(...names.split(',').map(x=>x.trim()));return ''});
  modules.set(id,code+'\nreturn {'+[...new Set(exports)].join(',')+'};');
  return id;
 }
 const entry=visit(path.join(root,'src/index.js'));
 return '(()=>{const modules={'+[...modules].map(([id,code])=>JSON.stringify(id)+':(require)=>{\n'+code+'\n}').join(',\n')+'};const cache={};function require(id){return cache[id]??(cache[id]=modules[id](require))}return require('+JSON.stringify(entry)+')})()';
}
export const safeScript=s=>s.replace(/<\/script/gi,'<\\/script');
export const safeJson=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
