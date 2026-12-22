import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {generateNarration,narrationText,pcmWav} from './narration.mjs';
const q={question:'What is DNA?',options:['A lipid','A protein','A nucleic acid','A salt'],correctIndex:2};
test('narration text excludes the answer key and PCM becomes a playable WAV',()=>{
 assert.equal(narrationText(q),'What is DNA?\nA. A lipid\nB. A protein\nC. A nucleic acid\nD. A salt');
 const wave=pcmWav(Buffer.alloc(8));assert.equal(wave.toString('ascii',0,4),'RIFF');assert.equal(wave.readUInt32LE(24),24000);assert.equal(wave.readUInt32LE(40),8);
});
test('Realtime request emits audio, accepts chunks only on completed response',async()=>{
 class FakeSocket extends EventEmitter{
  constructor(url,options){super();assert.match(url,/gpt-realtime-2.1-mini/);assert.equal(options.headers.Authorization,'Bearer fake');this.readyState=1;queueMicrotask(()=>this.emit('message',JSON.stringify({type:'session.created'})))}
  send(raw){const e=JSON.parse(raw);if(e.type==='session.update'){assert.deepEqual(e.session.output_modalities,['audio']);assert.match(e.session.instructions,/Argentine Spanish/);assert.match(e.session.instructions,/entirely in English/);queueMicrotask(()=>this.emit('message',JSON.stringify({type:'session.updated'})))}
  else {assert.equal(e.type,'response.create');assert.ok(e.response.instructions.includes(narrationText(q)));assert.ok(!e.response.instructions.includes('correctIndex'));assert.match(e.response.instructions,/Argentine Spanish/);assert.match(e.response.instructions,/entirely in English/);queueMicrotask(()=>{this.emit('message',JSON.stringify({type:'response.output_audio.delta',delta:Buffer.alloc(8).toString('base64')}));this.emit('message',JSON.stringify({type:'response.done',response:{status:'completed'}}))})}}
  close(){this.readyState=3;this.emit('close')}
 }
 const a=await generateNarration(q,{Socket:FakeSocket,key:'fake'});assert.equal(a.length,52);
});
