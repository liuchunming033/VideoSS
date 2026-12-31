import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {command,probe} from '../audio/ffmpeg.js';
const script=fileURLToPath(new URL('./capture.py',import.meta.url));
function args(v){return [script,...(v.browserExecutable?['--browser',v.browserExecutable]:[])]}
export function checkBrowser(v){return command(v.python,[...args(v),'--doctor'],{timeout:30000})}
export function captureFrames(player,folder,frames,v){
 command(v.python,[...args(v),'--input',player,'--out',folder,'--frames',String(frames),'--width',String(v.width)],{timeout:Math.max(120000,frames*3000)});
 for(let i=0;i<frames;i++)if(!fs.existsSync(path.join(folder,'frame-'+String(i).padStart(6,'0')+'.png')))throw Error('Capture missing frame '+i);
}
export function muxFrames({folder,fps,frames,audio,subtitle,out},v){
 const a=['-v','error','-nostdin','-n','-framerate',String(fps),'-start_number','0','-i',path.join(folder,'frame-%06d.png')];
 if(audio)a.push('-i',audio);if(subtitle)a.push('-i',subtitle);
 a.push('-map','0:v:0');
 if(audio)a.push('-map','1:a:0','-c:a','aac','-b:a','160k');
 if(subtitle)a.push('-map',(audio?'2':'1')+':s:0','-c:s','mov_text','-metadata:s:s:0','language=zho');
 a.push('-frames:v',String(frames),'-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',out);
 command(v.ffmpeg,a,{timeout:Math.max(120000,frames*1000)});
 const p=probe(out,v),video=p.streams.find(x=>x.codec_type==='video');
 if(!video||Math.abs(Number(p.format.duration)-frames/fps)>.15||Number(video.nb_frames)!==frames||video.width!==v.width||video.height!==v.height||!!p.streams.find(x=>x.codec_type==='audio')!==!!audio||!!p.streams.find(x=>x.codec_type==='subtitle')!==!!subtitle)throw Error('MP4 stream or duration verification failed');
 return {duration:Number(p.format.duration),width:video.width,height:video.height,frames,videoCodec:video.codec_name,audio:!!audio,subtitle:!!subtitle};
}
