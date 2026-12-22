import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bio-prof-'));
const port=18923,base='http://127.0.0.1:'+port;
let proc;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const start=async(overrides={})=>{
 proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,OPENAI_API_KEY:'',NODE_ENV:'test',PORT:String(port),DATA_DIR:dir,HOST_PIN:'testing',TEST_ANSWER_MS:'900',TEST_JOIN_MS:'150',TEST_LOCK_MS:'55',TEST_REVEAL_MS:'270',TEST_WIN_MS:'400',TEST_LEAD_MS:'220',TEST_INTRO_MS:'160',TEST_INTRO_MAX:'1800',TEST_TICK_MS:'15',TEST_PRESENCE_MS:'20000',...overrides},stdio:'ignore'});
 for(let i=0;i<60;i++){try{await fetch(base+'/api/state');return}catch{await sleep(75)}}throw Error('server did not start')
};
const stop=async()=>{if(proc&&!proc.killed){proc.kill();await new Promise(r=>proc.once('close',r))}};
const post=async(action,body={},h={},expected=200)=>{const r=await fetch(base+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json',...h},body:JSON.stringify(body)});assert.equal(r.status,expected,action+' '+(r.status!==expected?await r.clone().text():''));return r.json()};
const get=async(h={})=>(await fetch(base+'/api/state',{headers:h})).json();
const key=()=>JSON.parse(fs.readFileSync(path.join(dir,'history.json'))).at(-1).correct;
const waitFor=async(predicate,h={},timeout=5000)=>{const end=Date.now()+timeout;let s;while(Date.now()<end){s=await get(h);if(predicate(s))return s;await sleep(25)}throw Error('Timed out: '+JSON.stringify({phase:s?.phase,level:s?.level,cycle:s?.cycle}))};
const signIn=async(role)=>({'x-host-token':(await post('login',{pin:'testing',role})).token,...(role==='stage'?{'x-stage-ready':'1'}:{})});
const introduce=async(id,stage)=>{await waitFor(s=>s.question?.id===id&&!!s.question.question,stage);for(let part=1;part<=4;part++){const s=await post('narrationStep',{questionId:id,part},stage);assert.equal(s.question.options.length,part);assert.equal(s.deadlineAt,null)}return post('narrationDone',{questionId:id},stage)};
const player=async(name)=>({'x-player-token':(await post('join',{name})).token});

test('automatic game, professor-only participation, stage narration, lifelines and cutoff, late arrivals, winner, reset, restart',async()=>{
try{
 // Unused questions generated under the earlier, specialist-heavy prompt must
 // not take priority over the revised textbook bank at the first three levels.
 const oldEarly={level:0,category:'Test',question:'OLD SPECIALIST RESERVE',correct:'old reserve answer',wrong:['wrong 1','wrong 2','wrong 3'],fact:'old specialist fact'};
 fs.writeFileSync(path.join(dir,'questions-v2.json'),JSON.stringify([oldEarly]));
 await start();
 await post('login',{pin:'wrong-password',role:'professor'},{},403);
 const prof=await signIn('professor'),stage=await signIn('stage');await get(stage);
 assert.equal((await get(prof)).professor,true);await post('stageSession',{}, {},403);const delegated=await post('stageSession',{},prof);assert.equal((await get({'x-host-token':delegated.token})).stageAuthorized,true);assert.equal((await get({'x-host-token':delegated.token})).professor,undefined);assert.deepEqual((await get()).levels,['Undergrad','Undergrad Thesis Student','Master’s Student','PhD Student','PhD Candidate','Post-Doctoral Fellow','Biology Professor']);
 await sleep(220);assert.equal((await get()).phase,'lobby');assert.equal((await get()).level,0);
 await post('prepare',{},prof,404); // no producer controls
 const a=await player('Alice'),b=await player('Bob'),d=await player('Dana');
 let state=await waitFor(s=>s.phase==='reading'&&s.level===0,stage);
 const firstID=state.question.id;assert.notEqual(state.narrationQuestion,oldEarly.question);
 assert.equal(state.questionRevealAt-state.phaseAt,220);assert.equal(state.deadlineAt,null);assert.equal(state.question.question,'');assert.ok(state.narrationQuestion);assert.equal((await get(a)).question.question,'');assert.equal((await get(a)).narrationQuestion,undefined);await post('narrationStep',{questionId:firstID,part:1},stage,400);assert.equal(state.question.options.length,0);assert.equal(state.narrationOptions.length,4);assert.equal((await get(a)).narrationOptions,undefined);await post('narrationStep',{questionId:firstID,part:2},stage,400);await post('narrationDone',{questionId:firstID},stage,400);
 await post('answer',{questionId:firstID,index:0},a,400);
 await post('hostAnswer',{questionId:firstID,index:0},prof,400);
 await post('narrationDone',{questionId:firstID},prof,403);
 const c=await player('Charlie');assert.equal((await get(c)).me.level,1);
 const opened=await introduce(firstID,stage);assert.ok(opened.deadlineAt-opened.serverTime>800&&opened.deadlineAt-opened.serverTime<=900);
 assert.equal((await get(a)).question.correct,undefined);
 const correct=opened.question.options.indexOf(key()),wrong=(correct+1)%4;
 await post('answer',{questionId:firstID,index:wrong},b);await post('answer',{questionId:firstID,index:correct},d);
 const survey=await post('lifeline',{questionId:firstID,kind:'survey'},a);assert.equal(survey.me.poll[wrong],1);
 const fifty=await post('lifeline',{questionId:firstID,kind:'fifty'},a);assert.equal(fifty.me.hidden.length,2);assert.ok(!fifty.me.hidden.includes(correct));
 await post('lifeline',{questionId:firstID,kind:'fifty'},a,400);
 await post('lifeline',{questionId:firstID,kind:'plagiarize'},a,400);
 await post('hostAnswer',{questionId:firstID,index:correct},prof);assert.equal((await get(stage)).phase,'open');const lastSubmission=await post('lifeline',{questionId:firstID,kind:'plagiarize'},a);assert.equal(lastSubmission.phase,'locked');assert.ok(lastSubmission.deadlineAt-lastSubmission.serverTime>100);
 await post('answer',{questionId:firstID,index:wrong},a,400);
 const results=await waitFor(s=>s.phase==='reveal'&&s.level===0,stage);
 assert.deepEqual(results.contestants.find(p=>p.name==='Alice').lifelines,['survey','fifty','plagiarize']);
 assert.equal(results.contestants.find(p=>p.name==='Alice').answer,correct);assert.equal(results.contestants.find(p=>p.name==='Bob').answer,wrong);
 assert.equal(results.professorResult.answer,correct);assert.equal((await get(a)).contestants.length,0);
 assert.equal((await get(b)).me.status,'dismissed');assert.equal((await get(b)).me.highestEducation,'High School');
 await post('rejoin',{},b);assert.equal((await get(b)).me.cycle,1);assert.equal((await get(b)).me.level,1);assert.equal((await get(b)).me.lastCorrectLevel,-1);assert.deepEqual((await get(b)).me.used,{fifty:false,plagiarize:false,survey:false});
 for(let level=1;level<=6;level++){
  state=await waitFor(s=>s.phase==='reading'&&s.level===level,stage);await get(a);await get(b);
  const id=state.question.id;assert.notEqual(id,firstID);
  const opened=await introduce(id,stage),i=opened.question.options.indexOf(key());
  assert.equal((await get(a)).me.used.fifty,true);assert.equal((await get(a)).me.poll,null);
  await post('answer',{questionId:id,index:i},a);assert.equal((await get(stage)).phase,'open');
  if(level===1){assert.equal((await get(c)).me.status,'active');await post('answer',{questionId:id,index:(i+1)%4},c);await post('answer',{questionId:id,index:(i+1)%4},d);assert.equal((await get(b)).me.status,'active');await post('answer',{questionId:id,index:(i+1)%4},b)}
  // Professor may answer every question without any admission or elimination.
  if(level!==2){const last=await post('hostAnswer',{questionId:id,index:(i+1)%4},prof);assert.equal(last.phase,'locked');assert.ok(last.deadlineAt-last.serverTime>100)}else{assert.equal((await get(stage)).phase,'open')}
  await waitFor(s=>s.phase==='locked'&&s.level===level,stage);
  await post('hostAnswer',{questionId:id,index:i},prof,400);
  const round=await waitFor(s=>s.phase==='reveal'&&s.level===level,stage);assert.deepEqual(round.contestants.find(p=>p.name==='Alice').lifelines,[]);assert.equal((await get(a)).me.lastCorrectLevel,level);assert.equal((await get(a)).me.highestEducation,['High School','Undergrad','Master’s','Master’s','PhD','PhD','PhD'][level]);if(level===1){assert.equal((await get(c)).me.highestEducation,'High School');assert.equal((await get(d)).me.highestEducation,'High School')}
 }
 assert.equal((await get(a)).me.status,'winner');
 assert.equal((await post('sign',{signature:'Alice'},a)).me.signature,'Alice');
 const history=JSON.parse(fs.readFileSync(path.join(dir,'history.json')));
 assert.equal(history.length,7);assert.equal(new Set(history.map(q=>q.question)).size,7);
 await post('rejoin',{},b);assert.equal((await get(b)).me.level,0);assert.equal((await get(b)).me.cycle,2);
 const restarting=await waitFor(s=>s.phase==='reading'&&s.level===0&&s.cycle===2,stage);
 assert.equal((await get(b)).me.status,'active');
 await post('leave',{},b);assert.equal((await get()).phase,'lobby');
 assert.equal((await get()).level,0);
 await sleep(250);assert.equal((await get()).phase,'lobby');
 const qr=await fetch(base+'/api/qr');assert.equal(qr.status,200);assert.equal(qr.headers.get('content-type'),'image/png');
 const duo=await fetch(base+'/host-and-professor.webp');assert.equal(duo.status,200);assert.equal(duo.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await duo.arrayBuffer()),Buffer.from(fs.readFileSync('public/host-and-professor.b64','utf8'),'base64'));
 const app=await (await fetch(base+'/app.js')).text();assert.match(app,/href="\/professor">Join as Dr. Jason Brown/);assert.match(app,/Host password/);assert.match(app,/host-and-professor.webp/);
 const sound=await fetch(base+'/answer-reveal.mp3');assert.equal(sound.status,200);assert.equal(sound.headers.get('content-type'),'audio/mpeg');assert.deepEqual(Buffer.from(await sound.arrayBuffer()),Buffer.from(fs.readFileSync('public/answer-reveal.b64','utf8'),'base64'));
 await stop();await start({TEST_PRESENCE_MS:'700'});const archive=await (await fetch(base+'/api/health')).json();assert.equal(archive.retiredQuestions,JSON.parse(fs.readFileSync(path.join(dir,'history.json'))).length);assert.ok(archive.retiredQuestions>=7);
 const last=await player('Disconnect tester');const next=await waitFor(s=>s.phase==='reading'&&!!s.question?.question,last);
 assert.ok(!history.some(q=>q.question===next.question.question));
 // No stage connected: intro fallback opens and progresses without a producer.
 const open=await waitFor(s=>s.phase==='open',last);assert.ok(open.deadlineAt);
 // Simulate closing the phone browser: no further player heartbeats.
 await waitFor(s=>s.phase==='lobby'&&s.level===0);
 assert.equal((await get(last)).me.status,'left');
 // With no student joined, no additional questions are consumed.
 const used=JSON.parse(fs.readFileSync(path.join(dir,'history.json'))).length;
 await sleep(260);assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'history.json'))).length,used);
}finally{await stop();fs.rmSync(dir,{recursive:true,force:true})}
});
