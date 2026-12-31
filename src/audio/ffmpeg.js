import fs from 'node:fs';import {spawnSync} from 'node:child_process';
export const RATE=48000;
export function command(bin,args,options={}){
 const r=spawnSync(bin,args,{encoding:'utf8',maxBuffer:8*1024*1024,...options});
 if(r.error||r.status!==0)throw Error(bin+' failed: '+(r.error?.message||String(r.stderr||'').slice(-1200)||'exit '+r.status));return r.stdout;
}
export function decodePCM(file,config){
 // Local file only, no network protocol. Bound decoded length to 61s (scene cap is 60).
 const r=spawnSync(config.ffmpeg,['-v','error','-nostdin','-protocol_whitelist','file,pipe','-i',file,'-map','0:a:0','-t','61','-ac','1','-ar',String(RATE),'-f','s16le','pipe:1'],{maxBuffer:7*1024*1024});
 if(r.error||r.status!==0||!r.stdout||!r.stdout.length||r.stdout.length%2)throw Error('Audio decode failed: '+(r.error?.message||String(r.stderr||'').slice(-500)));
 if(r.stdout.length>=61*RATE*2)throw Error('Audio exceeds scene limit; split narration into shorter scenes');
 return r.stdout;
}
export function wav(pcm){const h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(RATE,24);h.writeUInt32LE(RATE*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);return Buffer.concat([h,pcm])}
export function probe(file,config){return JSON.parse(command(config.ffprobe,['-v','error','-show_streams','-show_format','-of','json',file]))}
