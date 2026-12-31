import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {synthesizeSeed} from './providers/seed-tts.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
export const providers=Object.freeze(['none','external-audio','seed-tts']);
export const cacheKey=(t,text)=>sha(JSON.stringify({adapter:'seed-tts-3.0-http-v1',model:t.model,voice:t.voice,language:t.language,speed:t.speed,volume:t.volume,text}));
export async function cachedSeed(t,text,key,{allowNetwork=false,fetchImpl=fetch}={}){
 const id=cacheKey(t,text),base=path.resolve(t.cacheDir),folder=path.join(base,id);
 try{const audio=fs.readFileSync(path.join(folder,'audio.mp3')),m=JSON.parse(fs.readFileSync(path.join(folder,'meta.json'),'utf8'));if(m.sha256===sha(audio)&&Array.isArray(m.words)&&audio.length)return {audio,words:m.words,cacheHit:true,id}}catch{}
 if(!allowNetwork)throw Error('Seed TTS cache miss. Explicit --allow-network is required to send text and incur possible charges.');
 const result=await synthesizeSeed(t,text,key,{fetchImpl});
 fs.mkdirSync(base,{recursive:true});const temp=fs.mkdtempSync(path.join(base,'.stage-'));
 try{
  fs.writeFileSync(path.join(temp,'audio.mp3'),result.audio);
  fs.writeFileSync(path.join(temp,'meta.json'),JSON.stringify({sha256:sha(result.audio),words:result.words}));
  if(fs.existsSync(folder)){// Invalid entries are not silently overwritten; caller can remove corrupted cache.
   throw Error('Existing cache is invalid or was created concurrently; retry or remove the specific cache entry');
  }fs.renameSync(temp,folder);
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
 return {...result,cacheHit:false,id};
}
