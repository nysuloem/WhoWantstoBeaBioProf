import WebSocket from 'ws';

export const VOICE_MODEL=process.env.OPENAI_VOICE_MODEL||'gpt-realtime-2.1-mini';
export const VOICE=process.env.OPENAI_VOICE||'cedar';
const ACCENT='Speak entirely in English with a natural, noticeable but understated Argentine Spanish (Rioplatense) accent. Maintain consistent English pronunciation, Argentine vowel shaping and melodic phrasing in a clear, confident university quiz-host delivery. Keep scientific terms intelligible. Do not exaggerate the accent or switch to Spanish.';
export function narrationText(q,part){
 const lines=[q.question,...q.options.map((o,i)=>String.fromCharCode(65+i)+'. '+o)];return part===undefined?lines.join('\n'):lines[part];
}
export function pcmWav(pcm){
 const h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(pcm.length+36,4);h.write('WAVE',8);
 h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);
 h.writeUInt32LE(24000,24);h.writeUInt32LE(48000,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);
 h.write('data',36);h.writeUInt32LE(pcm.length,40);return Buffer.concat([h,pcm]);
}
// Only public question text and shuffled options are sent. Never send the answer key.
export async function generateNarration(q,{Socket=WebSocket,key=process.env.OPENAI_API_KEY,part}={}){
 if(!key)throw Error('No OpenAI key configured.');
 const script=narrationText(q,part);
 return new Promise((resolve,reject)=>{
  let ws,done=false,timeout,bytes=0;const chunks=[];
  function finish(err,buffer){if(done)return;done=true;clearTimeout(timeout);if(ws&&ws.readyState<2)ws.close();if(err)reject(err);else resolve(buffer)}
  timeout=setTimeout(()=>finish(Error('Narration timed out.')),45000);
  ws=new Socket('wss://api.openai.com/v1/realtime?model='+encodeURIComponent(VOICE_MODEL),{headers:{Authorization:'Bearer '+key}});
  const send=x=>ws.send(JSON.stringify(x));
  ws.on('error',()=>finish(Error('Unable to connect to OpenAI narration.')));
  ws.on('close',()=>{if(!done)finish(Error('Narration ended unexpectedly.'))});
  ws.on('message',data=>{try{
   const e=JSON.parse(data.toString());
   if(e.type==='session.created')send({type:'session.update',session:{type:'realtime',model:VOICE_MODEL,output_modalities:['audio'],instructions:'You are an AI voice for an original university biology quiz. Read the provided script exactly, clearly, with a confident natural announcer delivery and a short pause between each option. Do not answer, hint, add commentary, or paraphrase. '+ACCENT,audio:{output:{format:{type:'audio/pcm',rate:24000},voice:VOICE}}}});
   else if(e.type==='session.updated')send({type:'response.create',response:{conversation:'none',output_modalities:['audio'],input:[],instructions:'Read the following script aloud verbatim, including every letter and answer choice. Say absolutely nothing else. '+ACCENT+'\n'+script}});
   else if(e.type==='response.output_audio.delta'){const b=Buffer.from(e.delta,'base64');bytes+=b.length;if(bytes>48000*90)return finish(Error('Narration exceeded length limit.'));chunks.push(b)}
   else if(e.type==='response.done'){if(e.response?.status!=='completed'||!bytes)return finish(Error('OpenAI narration was incomplete.'));finish(null,pcmWav(Buffer.concat(chunks)))}
   else if(e.type==='error')finish(Error('OpenAI narration failed: '+String(e.error?.code||'API error')));
  }catch{finish(Error('Invalid narration response.'))}});
 });
}
