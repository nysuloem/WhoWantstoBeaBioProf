import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import QRCode from 'qrcode';
import {studentJoinURL} from './join-url.mjs';
import {bank} from './questions.mjs';
import {generateNarration,VOICE_MODEL} from './narration.mjs';
const ROOT=path.dirname(fileURLToPath(import.meta.url)), DIR=process.env.RAILWAY_VOLUME_MOUNT_PATH||process.env.DATA_DIR||path.join(ROOT,'data');
fs.mkdirSync(DIR,{recursive:true});
const read=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'))}catch(e){if(e.code==='ENOENT')return d;throw e}};
const save=(f,d)=>{const p=path.join(DIR,f);fs.writeFileSync(p+'.tmp',JSON.stringify(d));fs.renameSync(p+'.tmp',p)};
const LEVELS=['Undergrad','Undergrad Thesis Student','Master’s Student','PhD Student','PhD Candidate','Post-Doctoral Fellow','Biology Professor'];
const pin=process.env.HOST_PIN||'demo', sessions=new Map(), players=new Map(), token=()=>crypto.randomBytes(24).toString('hex');
const norm=s=>String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
let history=read('history.json',[]), extra=read('questions-v2.json',[]), legacy=read('questions.json',[]), generation=false;
// If an earlier configuration used a different available directory, recover its history.
if(process.env.DATA_DIR&&path.resolve(process.env.DATA_DIR)!==path.resolve(DIR)){
 for(const [file,rows] of [['history.json',history],['questions-v2.json',extra],['questions.json',legacy]]){
  try{const old=JSON.parse(fs.readFileSync(path.join(process.env.DATA_DIR,file),'utf8'));let changed=false;
   for(const q of old)if(!rows.some(r=>norm(r.question)===norm(q.question))){rows.push(q);changed=true}
   if(changed)save(file,rows);
  }catch(e){if(e.code!=='ENOENT')console.error('Unable to recover prior '+file+': '+e.message)}
 }
}
console.log('Question archive: '+history.length+' retired questions; using '+DIR);
const duration=(key,def)=>process.env.NODE_ENV==='test'&&Number(process.env[key])>0?Number(process.env[key]):def;
const ANSWER_MS=duration('TEST_ANSWER_MS',30000), LOCK_MS=duration('TEST_LOCK_MS',1400), REVEAL_MS=duration('TEST_REVEAL_MS',5500), WIN_MS=duration('TEST_WIN_MS',10000), JOIN_MS=duration('TEST_JOIN_MS',6000), PRESENCE_MS=duration('TEST_PRESENCE_MS',30000), STAGE_TTL=duration('TEST_STAGE_TTL',8000), INTRO_MAX=duration('TEST_INTRO_MAX',115000), LEAD_MS=duration('TEST_LEAD_MS',10000);
const CAPACITY=1000, PAGE_SIZE=12, PAGE_MS=duration('TEST_REVEAL_MS',4000);
const QUESTION_MODEL=process.env.OPENAI_MODEL||'gpt-6.2-sol';
let narrationCache=null,stageLease=null,stageSeenAt=0,generateNextAt=0;
let advancing=false;
let game={deadlineAt:null,phaseAt:Date.now(),cycle:1,level:0,phase:'lobby',q:null,hostAnswer:null,hostPhoto:read('professor-photo.json',''),sequence:0,winners:[],lastPlayers:[],notice:'',lobbyStartAt:null,readingFallbackAt:null,revealedOptions:0};
const known=(q,rows,strictAnswer=false)=>rows.some(r=>norm(q.question)===norm(r.question)||norm(q.fact)===norm(r.fact)|| (norm(q.correct)===norm(r.correct)&&(strictAnswer||similar(q.question,r.question)>.30||similar(q.fact,r.fact)>.34))||similar(q.question,r.question)>.83||similar(q.fact,r.fact)>.84);
function similar(a,b){const x=new Set(norm(a).split(' ').filter(w=>w.length>3)),y=new Set(norm(b).split(' ').filter(w=>w.length>3));return [...x].filter(w=>y.has(w)).length/Math.max(1,new Set([...x,...y]).size)}
const pool=()=>[...bank,...extra].filter(q=>!known(q,history,true));
const nextSlot=()=>game.phase==='lobby'?{cycle:game.cycle,level:0}:game.level===6?{cycle:game.cycle+1,level:0}:{cycle:game.cycle,level:game.level+1};
const eligible=()=>[...players.values()].filter(p=>['active','queued'].includes(p.status));
function entrySlot(){
 if(game.phase==='reveal'&&!eligible().some(p=>p.cycle===nextSlot().cycle&&p.level===nextSlot().level))return {cycle:game.cycle+1,level:0};
 return nextSlot();
}
const stageLive=()=>stageLease&&Date.now()-stageSeenAt<STAGE_TTL;
const readingEstimate=q=>duration('TEST_INTRO_MS',Math.max(6500,Math.min(38000,3500+([q.question,...q.options].join(' ').trim().split(/\s+/).length/2.45)*1000)));
function phase(name){game.phase=name;game.phaseAt=Date.now()}
function resetLobby(){
 const nextCycle=game.phase==='lobby'?game.cycle:game.cycle+1;
 for(const p of eligible()){if(p.status==='queued'){p.cycle=nextCycle;p.level=0}}
 Object.assign(game,{cycle:nextCycle,level:0,phase:'lobby',phaseAt:Date.now(),q:null,deadlineAt:null,hostAnswer:null,winners:[],lastPlayers:[],lobbyStartAt:null,notice:'',readingFallbackAt:null,revealedOptions:0});narrationCache=null;
}
function expirePlayers(){
 const now=Date.now();
 for(const [t,p] of players){if(['active','queued'].includes(p.status)&&now-p.lastSeen>PRESENCE_MS){p.status='left';p.result='left'}else if(!['active','queued'].includes(p.status)&&now-p.lastSeen>86400000)players.delete(t)}
}
function touchStage(auth,req){
 if(auth?.role!=='stage'||req.headers['x-stage-ready']!=='1')return;
 if(!stageLive()||stageLease===auth.token){stageLease=auth.token;stageSeenAt=Date.now()}
}

const completedDegree=lastCorrectLevel=>lastCorrectLevel>=4?'PhD':lastCorrectLevel>=2?'Master’s':lastCorrectLevel>=1?'Undergrad':'High School';
const fresh=()=>({fifty:false,plagiarize:false,survey:false});
const validPhoto=s=>typeof s==='string'&&s.length<220000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)?s:'';
const publicPlayer=p=>({id:p.id,name:p.name,photo:p.photo?'/api/portrait?id='+p.id:'',status:p.status,answered:p.answer!==null});
const resultPlayer=p=>({...publicPlayer(p),answer:p.answer,lifelines:[...p.roundLifelines],correct:p.answer===game.q.correctIndex});
function active(){return [...players.values()].filter(p=>p.status==='active')}
function counts(except){const a=[0,0,0,0];for(const p of active())if(p.id!==except&&Number.isInteger(p.answer))a[p.answer]++;return a}
function snapshot(p,auth=null){
 tick();
 const q=game.q,reveal=game.phase==='reveal',questionRevealAt=game.phase==='reading'?game.phaseAt+LEAD_MS:null,shown=['reading','open','locked','reveal'].includes(game.phase)&&(questionRevealAt===null||Date.now()>=questionRevealAt);
 const stageView=!p&&auth?.role!=='professor';
 let state={serverTime:Date.now(),phaseAt:game.phaseAt,questionRevealAt,revealDisplayMs:game.revealDisplayMs,pageSize:PAGE_SIZE,pageMs:PAGE_MS,capacity:CAPACITY,answerDuration:ANSWER_MS,deadlineAt:game.deadlineAt,notice:game.notice,startsAt:game.lobbyStartAt,levels:LEVELS,cycle:game.cycle,level:game.level,phase:game.phase,sequence:game.sequence,question:q?{id:q.id,category:shown?q.category:'',question:shown?q.question:'',options:shown?q.options.slice(0,game.phase==='reading'?(game.revealedOptions||0):4):[],correct:reveal?q.correctIndex:undefined}:null,contestants:stageView?(reveal?game.lastPlayers:game.phase==='lobby'?eligible().map(publicPlayer):active().map(publicPlayer)):[],queued:[...players.values()].filter(p=>p.status==='queued').length,answered:reveal?game.lastPlayers.filter(p=>p.answered).length:active().filter(p=>p.answer!==null).length,hostPhoto:stageView&&game.hostPhoto?'/api/hostPortrait?v='+crypto.createHash('sha1').update(game.hostPhoto).digest('hex').slice(0,12):'',winners:stageView?game.winners:[],professorResult:reveal?{answer:game.hostAnswer,correct:game.hostAnswer===q.correctIndex}:undefined,hostAnswered:game.hostAnswer!==null};
 if(p)state.me={...publicPlayer(p),cycle:p.cycle,level:p.level,answer:p.answer,used:p.used,hidden:p.hidden,poll:p.roundLifelines.includes('survey')?counts(p.id):null,signature:p.signature||'',result:p.result||'',highestEducation:completedDegree(p.lastCorrectLevel),lastCorrectLevel:p.lastCorrectLevel,hostAvailable:game.hostAnswer!==null};
 if(auth?.role==='professor')Object.assign(state,{professor:true,hostAnswer:game.hostAnswer});
 if(auth?.role==='stage')Object.assign(state,{stageAuthorized:true,stageLeader:stageLive()&&stageLease===auth.token,hasKey:!!process.env.OPENAI_API_KEY,narrationOptions:game.phase==='reading'?q?.options:undefined,narrationQuestion:game.phase==='reading'?q?.question:undefined});
 return state;
}
function bad(message,status=400){throw Object.assign(new Error(message),{status})}
function prepare(){
 const slot=nextSlot(), candidates=pool().filter(q=>q.level===slot.level);
 if(!candidates.length){game.notice=process.env.OPENAI_API_KEY?'Preparing fresh questions…':'No unused questions remain. Configure the OpenAI API key.';ensurePool(true);return false}
 const generated=candidates.filter(q=>extra.includes(q));
 const q=shuffle(generated.length?generated:candidates)[0],options=shuffle([q.correct,...q.wrong]);
 const retired=[...history,q];save('history.json',retired);history=retired;
 narrationCache=null;
 Object.assign(game,{...slot,phase:'reading',phaseAt:Date.now(),deadlineAt:null,q:{...q,id:token(),options,correctIndex:options.indexOf(q.correct)},hostAnswer:null,sequence:game.sequence+1,winners:[],lastPlayers:[],notice:'',lobbyStartAt:null,readingFallbackAt:null,revealedOptions:0});
 for(const p of players.values())if(p.status==='queued'&&p.cycle===slot.cycle&&p.level===slot.level){p.status='active';p.answer=null;p.hidden=[];p.roundLifelines=[];p.result=''}
 ensurePool();return true;
}
function lockExpired(){
 if(game.phase!=='open')return;
 const students=active();
 if((game.deadlineAt!==null&&Date.now()>=game.deadlineAt)||(game.hostAnswer!==null&&students.length>0&&students.every(p=>p.answer!==null)))phase('locked');
}
function startAnswers(id){
 if(game.phase!=='reading'||id!==game.q?.id)bad('This question is no longer waiting for narration.');
 game.revealedOptions=4;phase('open');game.deadlineAt=Date.now()+ANSWER_MS;game.readingFallbackAt=null;
}
function tick(){
 if(advancing)return;advancing=true;
 try{
  expirePlayers();
  const now=Date.now(),joined=eligible();
  if(!joined.length){
   if(game.phase==='reveal'&&now-game.phaseAt<game.revealDuration)return;
   if(game.phase!=='lobby'||game.lobbyStartAt!==null)resetLobby();
   return;
  }
  if(game.phase==='lobby'){
   if(game.lobbyStartAt===null)game.lobbyStartAt=now+JOIN_MS;
   if(now>=game.lobbyStartAt)prepare();
   return;
  }
  if(game.phase==='reading'){
   const elapsed=now-game.phaseAt-LEAD_MS;
   if(elapsed<0)return;
   if(!stageLive()||game.readingFallbackAt!==null){
    const total=game.readingFallbackAt!==null?Math.max(1,game.readingFallbackAt-game.phaseAt-LEAD_MS):readingEstimate(game.q);
    const lines=[game.q.question,...game.q.options].map(t=>Math.max(2,t.split(/\s+/).length+2));
    let cursor=0;const words=lines.reduce((a,b)=>a+b,0);
    for(let i=0;i<4;i++){cursor+=lines[i];if(elapsed>=total*cursor/words)game.revealedOptions=Math.max(game.revealedOptions||0,i+1)}
   }
   if(elapsed>=INTRO_MAX||game.readingFallbackAt!==null&&now>=game.readingFallbackAt||!stageLive()&&elapsed>=readingEstimate(game.q))startAnswers(game.q.id);
   return;
  }
  if(game.phase==='open')lockExpired();
  if(game.phase==='locked'&&now-game.phaseAt>=LOCK_MS){reveal();return}
  if(game.phase==='reveal'&&now-game.phaseAt>=game.revealDuration){
   const slot=nextSlot();
   if(joined.some(p=>p.status==='queued'&&p.cycle===slot.cycle&&p.level===slot.level))prepare();
   else resetLobby(); // No eligible contestants for the next level.
  }
 }catch(e){console.error('Game progression:',e.message);game.notice='Game is waiting for the next question.'}
 finally{advancing=false}
}
setInterval(tick, duration('TEST_TICK_MS',200)).unref();
function reveal(){
 lockExpired();
 if(game.phase!=='locked')bad('Lock responses before revealing.');
 const next=nextSlot();game.lastPlayers=active().map(resultPlayer);game.winners=[];
 for(const p of active()){
  const correct=p.answer===game.q.correctIndex;
  p.result=correct?'correct':p.answer===null?'missed':'incorrect';
  if(correct)p.lastCorrectLevel=Math.max(p.lastCorrectLevel??-1,game.level);
  if(!correct){p.status='dismissed';}
  else if(game.level===6){p.status='winner';game.winners.push(publicPlayer(p));}
  else{p.status='queued';Object.assign(p,next);}
 }
 game.revealDisplayMs=Math.max(REVEAL_MS,Math.ceil(game.lastPlayers.length/PAGE_SIZE)*PAGE_MS);game.revealDuration=game.revealDisplayMs+(game.winners.length?Math.max(WIN_MS,Math.ceil(game.winners.length/PAGE_SIZE)*PAGE_MS):0);phase('reveal');
}
function requireQuestion(p,b){tick();if(!p||p.status!=='active'||game.phase!=='open'||b.questionId!==game.q?.id||p.answer!==null)bad('You cannot answer this question now.');}
async function generate(){
 if(generation)bad('Generation already running.');
 if(!process.env.OPENAI_API_KEY)bad('Set OPENAI_API_KEY on the server first.');
 generation=true;
 try {
 const existing=[...bank,...extra,...legacy,...history];
 const prompt='Generate 21 original biology trivia questions, exactly 3 for each level 0 to 6, based ONLY on escalating rarity and specificity of biological knowledge, not multi-step reasoning, length, or technical jargon. The ladder is 0 Undergrad (solid university introductory biology, never high-school recall); 1 Undergrad Thesis Student (upper-year specialist facts and research methods); 2 Master’s Student (specific mechanisms, organisms and discoveries beyond standard introductory courses); 3 PhD Student (specialist graduate knowledge); 4 PhD Candidate (less commonly taught specialist facts); 5 Post-Doctoral Fellow (advanced cross-disciplinary research knowledge); 6 Biology Professor (genuinely challenging, uncommon but established facts even a biologist might not know outside their own discipline). Increase difficulty noticeably at EACH step, especially between levels 0 and 1 and between levels 1 and 2. Prefer classic short television-style trivia with interesting biological facts and plausible same-category distractors. Avoid easy stem cues and tautological options. Cover ecology, physiology, evolution, cell biology, zoology, microbiology, genetics, botany, biochemistry and other branches. Each has one unambiguous correct answer and three credible wrong answers of similar length. Short standalone stems. Return JSON object {"questions":[{"level":0,"category":"Ecology","question":"...","correct":"...","wrong":["...","...","..."],"fact":"short canonical tested fact"}]}. Avoid disputed facts, clues in stems, obscure ambiguous wording, and any fact already asked. Existing facts / questions: '+JSON.stringify(existing.map(q=>[q.fact,q.question,q.correct]));
 const schema={type:'object',additionalProperties:false,required:['questions'],properties:{questions:{type:'array',items:{type:'object',additionalProperties:false,required:['level','category','question','correct','wrong','fact'],properties:{level:{type:'integer'},category:{type:'string'},question:{type:'string'},correct:{type:'string'},wrong:{type:'array',items:{type:'string'}},fact:{type:'string'}}}}}};
 const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:QUESTION_MODEL,input:prompt+' Carefully verify every correct answer and distractor; make higher levels genuinely harder but keep all questions readable aloud. Treat paraphrases, reversed questions about the same fact, and previously used correct answers as duplicates. Never reuse them.',reasoning:{effort:'medium'},text:{format:{type:'json_schema',name:'biology_questions',strict:true,schema}},max_output_tokens:12000,store:false}),signal:AbortSignal.timeout(180000)});
 if(!r.ok)throw new Error('OpenAI request failed ('+r.status+').');
 const json=await r.json();if(json.status!=='completed')throw Error('Question generation did not complete.');
 const content=(json.output||[]).flatMap(o=>o.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('');const rows=JSON.parse(content).questions;
 let added=0;
 for(const q of rows){if(!Number.isInteger(q.level)||q.level<0||q.level>6||![q.question,q.correct,q.category,q.fact,...(Array.isArray(q.wrong)?q.wrong:[])].every(x=>typeof x==='string'&&x.trim()&&x.length<260)||q.wrong?.length!==3||new Set([q.correct,...q.wrong].map(norm)).size!==4||known(q,history,true)||known(q,[...bank,...extra,...legacy]))continue;extra.push(q);added++}
 save('questions-v2.json',extra);return {added};
 }finally{generation=false}
}
function ensurePool(force=false){
 if(!process.env.OPENAI_API_KEY||generation||!eligible().length||Date.now()<generateNextAt)return;
 const available=extra.filter(q=>!known(q,history,true));if(!force&&LEVELS.every((_,i)=>available.filter(q=>q.level===i).length>2))return;
 generateNextAt=Date.now()+90000;
 generate().then(({added})=>{console.log('Question reserve replenished:',added);if(added)game.notice=''}).catch(e=>{console.error('Question generation:',e.message);generateNextAt=Date.now()+180000;});
}
const body=async req=>{let s='';for await(const c of req){s+=c;if(s.length>400000)bad('Request too large',413)}try{return JSON.parse(s||'{}')}catch{bad('Invalid JSON')}};
const send=(res,data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),p=players.get(req.headers['x-player-token']),auth=sessions.get(req.headers['x-host-token']);
 if(p)p.lastSeen=Date.now();touchStage(auth,req);tick();
 if(req.method==='GET'&&url.pathname==='/api/narration'){
  if(auth?.role!=='stage'||stageLease!==auth.token||!stageLive())bad('Active stage authorization required.',403);
  if(game.phase!=='reading'||url.searchParams.get('id')!==game.q?.id)bad('Question is no longer being introduced.');
  const q=game.q,part=Number(url.searchParams.get('part')??0);
  if(!Number.isInteger(part)||part<0||part>4)bad('Invalid narration part.');
  if(!narrationCache||narrationCache.id!==q.id)narrationCache={id:q.id,clips:new Map()};
  const holder=narrationCache;
  if(!holder.clips.has(part)){const promise=generateNarration(q,{part});holder.clips.set(part,promise);promise.catch(()=>holder.clips.delete(part))}
  const wav=await holder.clips.get(part);res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wav.length,'Cache-Control':'no-store'});return res.end(wav);
 }
 if(req.method==='GET'&&['/api/portrait','/api/hostPortrait'].includes(url.pathname)){
  const photo=url.pathname==='/api/hostPortrait'?game.hostPhoto:[...players.values()].find(x=>x.id===url.searchParams.get('id'))?.photo;
  if(!photo)bad('Portrait unavailable.',404);
  const [,format,data]=photo.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/);const bytes=Buffer.from(data,'base64');
  res.writeHead(200,{'Content-Type':'image/'+format,'Cache-Control':'private, max-age=3600','Content-Length':bytes.length});return res.end(bytes);
 }
 if(req.method==='GET'&&url.pathname==='/api/health')return send(res,{ok:true,retiredQuestions:history.length,persistentVolume:!!process.env.RAILWAY_VOLUME_MOUNT_PATH,generatedQuestions:extra.length});
 if(req.method==='GET'&&url.pathname==='/api/state')return send(res,snapshot(p,auth));
 if(req.method==='GET'&&url.pathname==='/api/qr'){const target=studentJoinURL(process.env,req.headers);const png=await QRCode.toBuffer(target,{width:420,margin:4,errorCorrectionLevel:'M'});res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public, max-age=300'});return res.end(png)}
 if(req.method==='POST'&&url.pathname.startsWith('/api/')){
 const b=await body(req),action=url.pathname.slice(5);tick();
 if(action==='login'){if(process.env.OPENAI_API_KEY&&(!process.env.HOST_PIN||pin==='demo'))bad('Set a private HOST_PIN before using the OpenAI API key.',503);if(b.pin!==pin)bad('Incorrect Professor PIN.',403);const t=token(),role=b.role==='stage'?'stage':'professor';sessions.set(t,{role,token:t});return send(res,{token:t,role})}
 if(action==='stageSession'){
  if(auth?.role!=='professor')bad('Professor authorization required.',403);
  const t=token();sessions.set(t,{role:'stage',token:t});return send(res,{token:t,role:'stage'});
 }
 if(action==='join'){
  if(p&&p.status!=='left')bad('You already have a player session.');
  if(p&&p.status==='left')players.delete(req.headers['x-player-token']);
  const name=String(b.name||'').trim();if(!name||name.length>45)bad('Enter a name (up to 45 characters).');
  if(eligible().length>=CAPACITY)bad('Player capacity reached.');
  const t=token(),player={id:token().slice(0,10),name,photo:validPhoto(b.photo),status:'queued',...entrySlot(),lastCorrectLevel:-1,lastSeen:Date.now(),answer:null,hidden:[],roundLifelines:[],used:fresh()};players.set(t,player);return send(res,{token:t,state:snapshot(player)});
 }
 if(action==='rejoin'){
  if(!p||!['dismissed','winner','left'].includes(p.status))bad('You are already playing.');
  if(eligible().length>=CAPACITY)bad('Player capacity reached.');
  const slot=entrySlot();
  Object.assign(p,{status:'queued',...slot,lastCorrectLevel:-1,lastSeen:Date.now(),answer:null,hidden:[],roundLifelines:[],used:fresh(),result:'',signature:''});return send(res,snapshot(p))
 }
 if(action==='leave'){if(p){p.status='left';p.result='left';players.delete(req.headers['x-player-token'])}tick();return send(res,{ok:true})}

 if(action==='answer'){requireQuestion(p,b);if(!Number.isInteger(b.index)||b.index<0||b.index>3||p.hidden.includes(b.index))bad('Invalid answer.');p.answer=b.index;return send(res,snapshot(p))}
 if(action==='lifeline'){requireQuestion(p,b);if(!Object.hasOwn(p.used,b.kind)||p.used[b.kind])bad('Lifeline not available.');if(b.kind==='plagiarize'&&game.hostAnswer===null)bad('The professor has not submitted an answer yet.');p.used[b.kind]=true;p.roundLifelines.push(b.kind);if(b.kind==='fifty')p.hidden=shuffle([0,1,2,3].filter(i=>i!==game.q.correctIndex)).slice(0,2);if(b.kind==='plagiarize')p.answer=game.hostAnswer;return send(res,snapshot(p))}
 if(action==='sign'){if(p?.status!=='winner')bad('Appointment not available.');const name=String(b.signature||'').trim();if(!name||name.length>60)bad('Enter your signature.');p.signature=name;return send(res,snapshot(p))}
 if(['narrationDone','narrationFailed','narrationStep'].includes(action)){
  if(auth?.role!=='stage'||stageLease!==auth.token||!stageLive())bad('Active stage authorization required.',403);
  if(game.phase!=='reading'||b.questionId!==game.q?.id)bad('This question is no longer waiting for narration.');
  if(action==='narrationStep'){
   if(Date.now()<game.phaseAt+LEAD_MS)bad('Wait for the musical introduction.');
   if(!Number.isInteger(b.part)||b.part<1||b.part>4||b.part>(game.revealedOptions||0)+1)bad('Reveal answer options in order.');
   game.revealedOptions=Math.max(game.revealedOptions||0,b.part);
  }else if(action==='narrationDone'){if(game.revealedOptions!==4)bad('Reveal all four options first.');startAnswers(b.questionId);}
  else game.readingFallbackAt=Math.max(Date.now()+duration('TEST_FALLBACK_MS',3500),game.phaseAt+LEAD_MS+readingEstimate(game.q));
  return send(res,snapshot(null,auth));
 }
 if(auth?.role!=='professor')bad('Professor authorization required.',403);
 if(action==='hostAnswer'){
  if(game.phase!=='open'||b.questionId!==game.q?.id||game.hostAnswer!==null||!Number.isInteger(b.index)||b.index<0||b.index>3)bad('Professor answer is not available.');
  game.hostAnswer=b.index;
 }else if(action==='hostPhoto'){game.hostPhoto=validPhoto(b.photo);save('professor-photo.json',game.hostPhoto)}
 else bad('Unknown action',404);
 return send(res,snapshot(null,auth));
 }
 if(req.method!=='GET')bad('Not found',404);
 if(url.pathname==='/answer-reveal.mp3'){
  const bytes=Buffer.from(fs.readFileSync(path.join(ROOT,'public','answer-reveal.b64'),'utf8'),'base64');
  res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':bytes.length,'Cache-Control':'no-cache'});return res.end(bytes);
 }
 let file=['/','/stage','/play','/host','/professor'].includes(url.pathname)?'index.html':url.pathname.slice(1);
 if(!/^[a-zA-Z0-9._-]+$/.test(file)||!mime[path.extname(file)])bad('Not found',404);
 const full=path.join(ROOT,'public',file);if(!fs.existsSync(full))bad('Not found',404);
 res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-cache'});fs.createReadStream(full).pipe(res);
 }catch(e){console.error(e.message);if(!res.headersSent)send(res,{error:e.status?e.message:'Server error: '+e.message},e.status||500);else res.end()}});
const port=Number(process.env.PORT)||3000;
server.listen(port,'0.0.0.0',()=>console.log('Bio Prof listening on '+port+(pin==='demo'?' (DEMO PIN: demo — set HOST_PIN for deployment)':'')));
