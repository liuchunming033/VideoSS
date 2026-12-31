import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {seedModel} from './providers/seed-tts.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function loadConfig(filename,provider){
 const base=read(path.join(root,'config/default.json'));
 const custom=filename?read(path.resolve(filename)):fs.existsSync(path.join(root,'config/local.json'))?read(path.join(root,'config/local.json')):{};
 const config={tts:{...base.tts,...custom.tts,...(provider?{provider}:{})},video:{...base.video,...custom.video}};
 const {tts:t,video:v}=config;
 // Only explicit allow-listed settings are accepted (no credentials in JSON).
 for(const [group,allowed] of Object.entries(base))for(const key of Object.keys(config[group]))if(!Object.hasOwn(allowed,key))throw Error('Unknown config field: '+group+'.'+key);
 if(!['none','seed-tts','external-audio'].includes(t.provider))throw Error('Unknown TTS provider');
 if(typeof t.model!=='string')throw Error('Invalid TTS model');
 if(t.provider==='seed-tts'){
  if(!t.model)t.model=seedModel;
  if(t.model!==seedModel)throw Error('This adapter supports Seed TTS 3.0 only');
 }
 if(typeof t.voice!=='string'||typeof t.language!=='string'||!t.language||typeof t.cacheDir!=='string'||!t.cacheDir)throw Error('Invalid TTS settings');
 if(!number(t.speed,.5,2)||!number(t.volume,.5,2)||!number(t.tailSeconds,0,5))throw Error('Invalid TTS speed/volume/tailSeconds');
 if(!Number.isInteger(v.width)||!Number.isInteger(v.height)||v.width<320||v.width>3840||v.width%2||v.height%2||v.width*9!==v.height*16)throw Error('Video resolution must be even 16:9 (320–3840 width)');
 for(const k of ['ffmpeg','ffprobe','python','browserExecutable'])if(typeof v[k]!=='string'||(!v[k]&&k!=='browserExecutable'))throw Error('Invalid executable setting: '+k);
 return config;
}
export function apiKey(env=process.env,envFile=path.join(root,'.env')){
 if(env.SEED_TTS_API_KEY?.trim())return env.SEED_TTS_API_KEY.trim();
 if(!fs.existsSync(envFile))return '';
 for(const line of fs.readFileSync(envFile,'utf8').split(/\r?\n/)){
  const m=line.match(/^\s*SEED_TTS_API_KEY\s*=\s*(.*?)\s*$/);if(m)return m[1].replace(/^(['"])(.*)\1$/,'$2').trim();
 }return '';
}
