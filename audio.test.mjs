import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startAudio,setAudioPhase,muteAudio} from './public/audio.js';

test('correct-answer cue plays once per revealed question and respects mute',async()=>{
 const played=[],stopped=[];
 const oldFetch=globalThis.fetch,oldWindow=globalThis.window;
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
 class AudioContext {
  state='running';currentTime=0;destination={};
  async decodeAudioData(){return {duration:3.672}}
  createGain(){return {gain:{value:0,cancelScheduledValues(){},setTargetAtTime(){}},connect(){},disconnect(){}}}
  createBufferSource(){return {connect(){},start(){played.push(this)},stop(){stopped.push(this)}}}
 }
 globalThis.window={AudioContext};
 try{
  assert.equal(await startAudio('lobby'),true);
  setAudioPhase('reveal','first');await flush();assert.equal(played.length,1);
  setAudioPhase('reveal','first');await flush();assert.equal(played.length,1);
  muteAudio();assert.equal(stopped.length,1);
  setAudioPhase('reveal','second');await flush();assert.equal(played.length,1);
  await startAudio('locked');setAudioPhase('reveal','second');await flush();assert.equal(played.length,2);
  setAudioPhase('reveal','second');await flush();assert.equal(played.length,2);
  setAudioPhase('reveal','third');await flush();assert.equal(played.length,3);
 }finally{muteAudio();globalThis.fetch=oldFetch;globalThis.window=oldWindow}
});
