import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bio-prof-'));
const port=18923,base='http://127.0.0.1:'+port;
let proc;
const start=async()=>{proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port),DATA_DIR:dir,HOST_PIN:'testing'},stdio:'ignore'});for(let i=0;i<60;i++){try{await fetch(base+'/api/state');return}catch{await new Promise(r=>setTimeout(r,100))}}throw Error('server did not start')};
const stop=async()=>{if(proc&&!proc.killed){proc.kill();await new Promise(r=>proc.once('close',r))}};
const post=async(action,body={},h={},expected=200)=>{const r=await fetch(base+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json',...h},body:JSON.stringify(body)});assert.equal(r.status,expected,action);return r.json()};
const get=async(h={})=>(await fetch(base+'/api/state',{headers:h})).json();
const key=()=>JSON.parse(fs.readFileSync(path.join(dir,'history.json'))).at(-1).correct;
test('live admission, lifelines, elimination, advancement, win and persistent retirement', async()=>{
try{
 await start();
 const h={'x-host-token':(await post('login',{pin:'testing'})).token};
 const player=async(name)=>({'x-player-token':(await post('join',{name})).token});
 const a=await player('Alice'),b=await player('Bob');
 await post('prepare',{},h);
 let state=await get(a);assert.equal(state.me.status,'active');assert.equal(state.phase,'reading');assert.equal(state.question.options.length,4);assert.equal(state.deadlineAt,null);
 await post('answer',{questionId:state.question.id,index:0},a,400);
 await post('narrationDone',{questionId:'old-question'},h,400);
 await post('narrationDone',{questionId:state.question.id},a,403);
 const c=await player('Charlie');assert.equal((await get(c)).me.level,1);
 const open=await post('narrationDone',{questionId:state.question.id},h);assert.ok(open.deadlineAt-open.serverTime>=29950&&open.deadlineAt-open.serverTime<=30000);
 await post('narrationDone',{questionId:state.question.id},h,400);state=await get(a);assert.equal(state.question.correct,undefined);
 assert.equal((await get(h)).question.correct,undefined);
 const id=state.question.id, correct=state.question.options.indexOf(key()),wrong=(correct+1)%4;
 await post('answer',{questionId:id,index:wrong},b);
 const survey=await post('lifeline',{questionId:id,kind:'survey'},a);assert.equal(survey.me.poll[wrong],1);
 const fifty=await post('lifeline',{questionId:id,kind:'fifty'},a);assert.equal(fifty.me.hidden.length,2);assert.ok(!fifty.me.hidden.includes(correct));
 await post('lifeline',{questionId:id,kind:'fifty'},a,400);
 await post('lifeline',{questionId:id,kind:'plagiarize'},a,400);
 await post('hostAnswer',{questionId:id,index:correct},h);
 await post('lifeline',{questionId:id,kind:'plagiarize'},a);
 await post('answer',{questionId:id,index:wrong},a,400);
 await post('lock',{},h);await post('reveal',{},h);
 assert.equal((await get(b)).me.status,'dismissed');await post('rejoin',{},b);assert.equal((await get(b)).me.cycle,2);assert.equal((await get(b)).me.level,0);
 for(let level=1;level<=6;level++){
 await post('prepare',{},h);state=await get(a);await post('open',{questionId:state.question.id},h);state=await get(a);
 assert.equal(state.level,level);assert.equal(state.me.used.fifty,true);
 const correct=state.question.options.indexOf(key());
 await post('answer',{questionId:state.question.id,index:correct},a);
 if(level===1){assert.equal((await get(c)).me.status,'active');await post('answer',{questionId:state.question.id,index:correct},c)}
 await post('lock',{},h);await post('reveal',{},h);
 }
 assert.equal((await get(a)).me.status,'winner');assert.equal((await get()).winners[0].name,'Alice');
 assert.equal((await post('sign',{signature:'Alice'},a)).me.signature,'Alice');
 const history=JSON.parse(fs.readFileSync(path.join(dir,'history.json')));
 assert.equal(history.length,7);assert.equal(new Set(history.map(q=>q.question)).size,7);
 const qr=await fetch(base+'/api/qr');assert.equal(qr.status,200);assert.equal(qr.headers.get('content-type'),'image/png');
 await stop();await start();
 const h2={'x-host-token':(await post('login',{pin:'testing'})).token};
 const late=await player('Late tester');await post('prepare',{},h2);const nextState=await get(h2),next=nextState.question.question;
 assert.ok(!history.some(q=>q.question===next));
 // A contestant joining during the introduction starts the next academic level.
 await post('narrationDone',{questionId:nextState.question.id},h2);
 await new Promise(r=>setTimeout(r,30100));
 const timedOut=await get(h2);assert.equal(timedOut.phase,'locked');
 await post('hostAnswer',{questionId:nextState.question.id,index:0},h2,400);
 await post('answer',{questionId:nextState.question.id,index:0},late,400);
 await post('lifeline',{questionId:nextState.question.id,kind:'fifty'},late,400);
}finally{await stop();fs.rmSync(dir,{recursive:true,force:true})}
});
