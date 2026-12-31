import {randomUUID} from 'node:crypto';
export const seedModel='doubao-seed-tts-3.0';
const endpoint='https://voice.cn-beijing.volces.com/api/v3/text-to-speech/';
export function seedRequest(config,text,key){
 if(!key)throw Error('Missing SEED_TTS_API_KEY (.env or process environment)');
 if(!config.voice||config.voice==='YOUR_VOICE_ID')throw Error('Configure an authorized Seed TTS 3.0 voice ID');
 return {url:endpoint+encodeURIComponent(config.voice)+'/streaming',options:{method:'POST',redirect:'error',headers:{'X-Api-Key':key,'Content-Type':'application/json','X-Request-Id':randomUUID()},body:JSON.stringify({text,model_id:config.model,language_code:config.language,output_format:{format:'mp3',sample_rate:24000,bit_rate:64000},voice_settings:{speed:config.speed,volume:config.volume},enable_subtitle:true,enable_inline_tag:false})}};
}
// Parse streaming JSONL across arbitrary TCP boundaries; require a terminal CLOSED event.
export async function parseSeedStream(stream){
 const decoder=new TextDecoder();let pending='',final=false,bytes=0;const chunks=[],words=[];
 function line(s){
  if(!s.trim())return;let e;try{e=JSON.parse(s)}catch{throw Error('Invalid Seed TTS JSONL response')}
  if(e.event==='error')throw Error('Seed TTS returned an error event; check voice, account and quota');
  if(e.event==='audio'){
   if(final||typeof e.audio!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(e.audio))throw Error('Invalid audio event');
   const raw=Buffer.from(e.audio,'base64');bytes+=raw.length;if(bytes>64*1024*1024)throw Error('TTS response exceeded 64 MiB');chunks.push(raw);
  }else if(e.event==='alignment'&&Array.isArray(e.words)){
   for(const x of e.words)if(x&&typeof x.word==='string'&&Number.isFinite(x.startTime)&&Number.isFinite(x.endTime)&&x.startTime>=0&&x.endTime>x.startTime)words.push({text:x.word,start:x.startTime,end:x.endTime});
  }else if(e.event==='final'){
   if(e.is_final!==true||e.reason!=='TTS_STREAM_FINAL_REASON_CLOSED')throw Error('Seed TTS did not complete successfully');final=true;
  }
 }
 for await(const chunk of stream){pending+=decoder.decode(chunk,{stream:true});let i;while((i=pending.indexOf('\n'))>=0){line(pending.slice(0,i));pending=pending.slice(i+1)}if(pending.length>8*1024*1024)throw Error('TTS JSONL event too large')}
 pending+=decoder.decode();line(pending);
 if(!final||!bytes)throw Error('Seed TTS response incomplete or empty');
 return {audio:Buffer.concat(chunks),words};
}
export async function synthesizeSeed(config,text,key,{fetchImpl=fetch}={}){
 const {url,options}=seedRequest(config,text,key);
 let response;try{response=await fetchImpl(url,{...options,signal:AbortSignal.timeout(120000)})}catch{throw Error('Seed TTS network failure or timeout; no silent fallback')}
 if(!response.ok||!response.body)throw Error('Seed TTS HTTP '+response.status+'; check credentials, voice and quota');
 return parseSeedStream(response.body);
}
