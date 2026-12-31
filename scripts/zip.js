// Portable ZIP writer (Deflate, UTF-8 names, CRC32); deterministic timestamps, no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import {deflateRawSync} from 'node:zlib';
const table=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0}
const crc32=b=>{let c=0xffffffff;for(const byte of b)c=table[(c^byte)&255]^(c>>>8);return (c^0xffffffff)>>>0};
const b16=(b,o,v)=>b.writeUInt16LE(v,o),b32=(b,o,v)=>b.writeUInt32LE(v>>>0,o);
function enumerate(source,prefix=''){const entries=[];for(const name of fs.readdirSync(source).sort()){const filename=path.join(source,name),key=prefix+name;const stat=fs.lstatSync(filename);if(stat.isDirectory())entries.push(...enumerate(filename,key+'/'));else if(stat.isFile())entries.push({name:key,file:filename})}return entries}
export function zipDirectories(output,dirs,files=[]){
 const entries=[...files,...dirs.flatMap(({source,prefix=''})=>enumerate(source,prefix))];
 const seen=new Set(),parts=[],central=[];let offset=0,centralSize=0;
 for(const e of entries){
  if(seen.has(e.name))throw Error('Duplicate ZIP entry: '+e.name);seen.add(e.name);
  const name=Buffer.from(e.name,'utf8'),raw=fs.readFileSync(e.file),packed=deflateRawSync(raw,{level:9}),crc=crc32(raw);
  if(raw.length>0xffffffff||offset>0xffffffff||name.length>65535)throw Error('ZIP64 not supported');
  const h=Buffer.alloc(30);b32(h,0,0x04034b50);b16(h,4,20);b16(h,6,0x800);b16(h,8,8);b16(h,12,33);b32(h,14,crc);b32(h,18,packed.length);b32(h,22,raw.length);b16(h,26,name.length);
  const c=Buffer.alloc(46);b32(c,0,0x02014b50);b16(c,4,20);b16(c,6,20);b16(c,8,0x800);b16(c,10,8);b16(c,14,33);b32(c,16,crc);b32(c,20,packed.length);b32(c,24,raw.length);b16(c,28,name.length);b32(c,42,offset);
  parts.push(h,name,packed);central.push(c,name);offset+=h.length+name.length+packed.length;centralSize+=c.length+name.length;
 }
 if(entries.length>65535||offset+centralSize>0xffffffff)throw Error('ZIP64 not supported');
 const end=Buffer.alloc(22);b32(end,0,0x06054b50);b16(end,8,entries.length);b16(end,10,entries.length);b32(end,12,centralSize);b32(end,16,offset);
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,Buffer.concat([...parts,...central,end]));
}
