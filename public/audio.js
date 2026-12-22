// User-supplied question cue with an original synthesized fallback.
let context, master, timer, phase='', playing=false, cursor=0, stopAt=0, soundtrack, musicBuffer, musicBytes, musicLoading;
let cueId='',revealCueId='',revealSource,revealGain,revealBytes,revealLoading,revealBuffer,revealDecoding;
function primeReveal(){
 if(!revealLoading)revealLoading=fetch('/answer-reveal.mp3').then(r=>{if(!r.ok)throw Error('Reveal audio unavailable');return r.arrayBuffer()}).then(b=>revealBytes=b).catch(()=>null);
 return revealLoading;
}
function decodeReveal(){
 if(!revealDecoding)revealDecoding=primeReveal().then(async()=>{if(context&&revealBytes)revealBuffer=await context.decodeAudioData(revealBytes.slice(0));return revealBuffer}).catch(()=>null);
 return revealDecoding;
}
function stopReveal(){if(revealSource){try{revealSource.stop()}catch{}revealSource=null}if(revealGain){try{revealGain.disconnect()}catch{}revealGain=null}}
function playReveal(id){
 if(!id||revealCueId===id)return;
 revealCueId=id;
 decodeReveal().then(buffer=>{
  if(!buffer||!playing||phase!=='reveal'||cueId!==id)return;
  stopReveal();revealGain=context.createGain();revealGain.gain.value=.65;revealGain.connect(context.destination);
  const source=context.createBufferSource();revealSource=source;source.buffer=buffer;source.connect(revealGain);source.onended=()=>{if(revealSource===source){revealSource=null;revealGain?.disconnect();revealGain=null}};source.start();
 });
}
const activePhase=p=>['question','narrating','open'].includes(p);
export function primeMusic(){
 primeReveal();
 if(!musicLoading)musicLoading=fetch('/question-music.mp3').then(r=>{if(!r.ok)throw Error('Music unavailable');return r.arrayBuffer()}).then(b=>musicBytes=b).catch(()=>null);
 return musicLoading;
}
async function decodeMusic(){await primeMusic();if(context&&musicBytes&&!musicBuffer){try{musicBuffer=await context.decodeAudioData(musicBytes.slice(0))}catch{}}}
function musicGain(){if(master&&context&&soundtrack)master.gain.setTargetAtTime(phase==='open'?.40:phase==='narrating'?.18:.45,context.currentTime,.09)}
export const audioEnabled=()=>playing;
function tone(hz,start,duration,volume=.035,type='sine'){
 const osc=context.createOscillator(),gain=context.createGain();osc.type=type;osc.frequency.value=hz;
 gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.025);
 gain.gain.exponentialRampToValueAtTime(.0001,start+duration);osc.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+duration+.03);
}
const hz=n=>440*2**((n-69)/12);
function tick(){
 if(!playing||!context)return;
 const now=context.currentTime;
 while(cursor<now+.14){
  if(phase==='question'){
   if(cursor>=stopAt)break;
   const beat=Math.round((cursor-(stopAt-3.6))/.45), notes=[45,52,57,60,64,60,57,52];
   tone(hz(notes[Math.min(7,Math.max(0,beat))]),cursor,.52,.033,'triangle');
   if(beat%2===0)tone(hz(33),cursor,.7,.022,'sine');cursor+=.45;
  }else if(phase==='open'||phase==='narrating'){
   const beat=Math.round(cursor/.46)%8,notes=[45,52,48,55,43,50,46,53];
   tone(hz(notes[(beat+8)%8]),cursor,.35,.024,'triangle');
   tone(hz(33),cursor,.43,.018,'sine');cursor+=.46;
  }else break;
 }
}
function stopLoop(){
 clearInterval(timer);timer=undefined;
 if(soundtrack){try{soundtrack.stop(context.currentTime+.12)}catch{}soundtrack=null}
 if(context&&master){master.gain.cancelScheduledValues(context.currentTime);master.gain.setTargetAtTime(0,context.currentTime,.07)}
}
export function setAudioPhase(next,id=''){
 const sameQuestion=!!id&&id===cueId;
 if(next===phase&&(!id||sameQuestion))return;
 const keep=activePhase(phase)&&activePhase(next)&&(sameQuestion||!id);
 phase=next;if(id)cueId=id;
 if(!playing||!context)return;
 if(keep&&soundtrack){musicGain();return}
 if(keep&&timer){cursor=Math.max(cursor,context.currentTime+.025);return}
 stopLoop();stopReveal();
 if(phase==='reveal'){playReveal(cueId);return}
 if(!activePhase(phase))return;
 master=context.createGain();master.connect(context.destination);
 if(musicBuffer){
  master.gain.value=phase==='open'?.40:phase==='narrating'?.18:.45;
  soundtrack=context.createBufferSource();soundtrack.buffer=musicBuffer;soundtrack.loop=true;
  soundtrack.loopStart=Math.min(4,musicBuffer.duration/2);soundtrack.loopEnd=musicBuffer.duration;
  soundtrack.connect(master);soundtrack.start(0,phase==='open'||phase==='narrating'?soundtrack.loopStart:0);
 }else{
  master.gain.value=.55;cursor=context.currentTime+.04;stopAt=cursor+3.6;tick();timer=setInterval(tick,75);
  decodeMusic().then(()=>{if(playing&&activePhase(phase)&&!soundtrack&&musicBuffer){const p=phase, id=cueId;phase='';setAudioPhase(p,id)}})
 }
}
export function muteAudio(){playing=false;stopLoop();stopReveal()}
export async function startAudio(next){
 if(playing)return true;
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('This browser does not support stage sound.');
 context||=new Audio();
 // Some browsers leave resume() pending until a user gesture. Never let that
 // promise block the stage UI, or claim readiness while audio is suspended.
 if(context.state!=='running'){
  await Promise.race([context.resume().catch(()=>{}),new Promise(r=>setTimeout(r,500))]);
  if(context.state!=='running')return false;
 }
 playing=true;phase='';decodeMusic();decodeReveal();setAudioPhase(next);return true;
}
