// Original synthesized musical cues; no samples or existing game-show music.
let context, master, timer, phase='', playing=false, cursor=0, stopAt=0;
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
  }else if(phase==='open'){
   const beat=Math.round(cursor/.46)%8,notes=[45,52,48,55,43,50,46,53];
   tone(hz(notes[(beat+8)%8]),cursor,.35,.024,'triangle');
   tone(hz(33),cursor,.43,.018,'sine');cursor+=.46;
  }else break;
 }
}
function stopLoop(){
 clearInterval(timer);timer=undefined;
 if(context&&master){master.gain.cancelScheduledValues(context.currentTime);master.gain.setTargetAtTime(0,context.currentTime,.07)}
}
export function setAudioPhase(next){
 if(next===phase)return;phase=next;if(!playing||!context)return;
 stopLoop();
 if(!['question','open'].includes(phase))return;
 master=context.createGain();master.gain.value=.68;master.connect(context.destination);
 cursor=context.currentTime+.04;stopAt=cursor+3.6;tick();timer=setInterval(tick,75);
}
export function muteAudio(){playing=false;stopLoop()}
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
 playing=true;phase='';setAudioPhase(next);return true;
}
