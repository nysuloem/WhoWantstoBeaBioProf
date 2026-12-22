import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import QRCode from 'qrcode';
import {bank} from './questions.mjs';
import {generateNarration,VOICE_MODEL} from './narration.mjs';
const ROOT=path.dirname(fileURLToPath(import.meta.url)), DIR=process.env.DATA_DIR||path.join(ROOT,'data');
fs.mkdirSync(DIR,{recursive:true});
const read=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'))}catch(e){if(e.code==='ENOENT')return d;throw e}};
const save=(f,d)=>{const p=path.join(DIR,f);fs.writeFileSync(p+'.tmp',JSON.stringify(d));fs.renameSync(p+'.tmp',p)};
const LEVELS=['High School','Undergrad','Master’s Student','PhD Student','PhD Candidate','Post-Doctoral Fellow','Biology Professor'];
const pin=process.env.HOST_PIN||'demo', sessions=new Set(), players=new Map(), token=()=>crypto.randomBytes(24).toString('hex');
const norm=s=>String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
let history=read('history.json',[]), extra=read('questions.json',[]), generation=false;
const ANSWER_MS=30000, QUESTION_MODEL=process.env.OPENAI_MODEL||'gpt-6.2-sol';
let lockTimer,narrationCache=null;
let game={deadlineAt:null,cycle:1,level:0,phase:'lobby',q:null,hostAnswer:null,hostPhoto:'',sequence:0,winners:[],lastPlayers:[]};
const known=(q,rows)=>rows.some(r=>norm(q.question)===norm(r.question)||norm(q.fact)===norm(r.fact)|| (norm(q.correct)===norm(r.correct)&&similar(q.question,r.question)>.48));
function similar(a,b){const x=new Set(norm(a).split(' ').filter(w=>w.length>3)),y=new Set(norm(b).split(' ').filter(w=>w.length>3));return [...x].filter(w=>y.has(w)).length/Math.max(1,new Set([...x,...y]).size)}
const pool=()=>[...bank,...extra].filter(q=>!known(q,history));
const nextSlot=()=>game.phase==='lobby'?{cycle:game.cycle,level:game.level}:game.level===6?{cycle:game.cycle+1,level:0}:{cycle:game.cycle,level:game.level+1};
const fresh=()=>({fifty:false,plagiarize:false,survey:false});
const validPhoto=s=>typeof s==='string'&&s.length<220000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)?s:'';
const publicPlayer=p=>({id:p.id,name:p.name,photo:p.photo,status:p.status,answered:p.answer!==null});
function active(){return [...players.values()].filter(p=>p.status==='active')}
function counts(except){const a=[0,0,0,0];for(const p of active())if(p.id!==except&&Number.isInteger(p.answer))a[p.answer]++;return a}
function snapshot(p,host=false){
 lockExpired();
 const q=game.q,reveal=game.phase==='reveal',shown=['reading','open','locked','reveal'].includes(game.phase);
 let state={serverTime:Date.now(),deadlineAt:game.deadlineAt,levels:LEVELS,cycle:game.cycle,level:game.level,phase:game.phase,sequence:game.sequence,question:q?{id:q.id,category:q.category,question:q.question,options:shown||host?q.options:[],correct:reveal?q.correctIndex:undefined}:null,contestants:reveal?game.lastPlayers:active().map(publicPlayer),queued:[...players.values()].filter(p=>p.status==='queued').length,answered:reveal?game.lastPlayers.filter(p=>p.answered).length:active().filter(p=>p.answer!==null).length,hostPhoto:game.hostPhoto,winners:game.winners,hostAnswered:game.hostAnswer!==null};
 if(p)state.me={...publicPlayer(p),cycle:p.cycle,level:p.level,answer:p.answer,used:p.used,hidden:p.hidden,poll:p.used.survey?counts(p.id):null,signature:p.signature||'',result:p.result||'',hostAvailable:game.hostAnswer!==null};
 if(host)Object.assign(state,{hostAnswer:game.hostAnswer,remaining:LEVELS.map((_,i)=>pool().filter(q=>q.level===i).length),generation,usedQuestions:history.length,hasKey:!!process.env.OPENAI_API_KEY,questionModel:QUESTION_MODEL,voiceModel:VOICE_MODEL});
 return state;
}
function bad(message,status=400){throw Object.assign(new Error(message),{status})}
function prepare(){
 if(!['lobby','reveal'].includes(game.phase))bad('Finish this question first.');
 const slot=nextSlot(), candidates=pool().filter(q=>q.level===slot.level);
 if(!candidates.length)bad('No unused questions remain at this level. Generate more before continuing.');
 const q=shuffle(candidates)[0],options=shuffle([q.correct,...q.wrong]);
 history.push(q);save('history.json',history);
 clearTimeout(lockTimer);narrationCache=null;
 Object.assign(game,{...slot,phase:'reading',deadlineAt:null,q:{...q,id:token(),options,correctIndex:options.indexOf(q.correct)},hostAnswer:null,sequence:game.sequence+1,winners:[],lastPlayers:[]});
 for(const p of players.values())if(p.status==='queued'&&p.cycle===slot.cycle&&p.level===slot.level){p.status='active';p.answer=null;p.hidden=[];p.result='';}
}
function lockExpired(){if(game.phase==='open'&&game.deadlineAt!==null&&Date.now()>=game.deadlineAt){game.phase='locked';clearTimeout(lockTimer)}}
function startAnswers(id){
 if(game.phase!=='reading'||id!==game.q?.id)bad('This question is no longer waiting for narration.');
 game.phase='open';game.deadlineAt=Date.now()+ANSWER_MS;clearTimeout(lockTimer);lockTimer=setTimeout(lockExpired,ANSWER_MS);lockTimer.unref?.();
}
function reveal(){
 lockExpired();
 if(game.phase!=='locked')bad('Lock responses before revealing.');
 const next=nextSlot();game.lastPlayers=active().map(publicPlayer);game.winners=[];
 for(const p of active()){
  const correct=p.answer===game.q.correctIndex;
  p.result=correct?'correct':p.answer===null?'missed':'incorrect';
  if(!correct){p.status='dismissed';}
  else if(game.level===6){p.status='winner';game.winners.push(publicPlayer(p));}
  else{p.status='queued';Object.assign(p,next);}
 }
 game.phase='reveal';
}
function requireQuestion(p,b){lockExpired();if(!p||p.status!=='active'||game.phase!=='open'||b.questionId!==game.q?.id||p.answer!==null)bad('You cannot answer this question now.');}
async function generate(){
 if(generation)bad('Generation already running.');
 if(!process.env.OPENAI_API_KEY)bad('Set OPENAI_API_KEY on the server first.');
 generation=true;
 try {
 const existing=[...bank,...extra,...history];
 const prompt='Generate 21 original biology trivia questions, exactly 3 for each level 0 to 6, based ONLY on escalating rarity/knowledge difficulty, not multi-step reasoning. Cover ecology, physiology, evolution, cell biology, zoology, microbiology, genetics, botany, biochemistry and other branches. Each has one unambiguous correct answer and three credible wrong answers of similar length. Short standalone stems. Return JSON object {"questions":[{"level":0,"category":"Ecology","question":"...","correct":"...","wrong":["...","...","..."],"fact":"short canonical tested fact"}]}. Avoid disputed facts, clues in stems, obscure ambiguous wording, and any fact already asked. Existing facts / questions: '+JSON.stringify(existing.map(q=>[q.fact,q.question,q.correct]));
 const schema={type:'object',additionalProperties:false,required:['questions'],properties:{questions:{type:'array',items:{type:'object',additionalProperties:false,required:['level','category','question','correct','wrong','fact'],properties:{level:{type:'integer'},category:{type:'string'},question:{type:'string'},correct:{type:'string'},wrong:{type:'array',items:{type:'string'}},fact:{type:'string'}}}}}};
 const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:QUESTION_MODEL,input:prompt+' Carefully verify every correct answer and distractor; make higher levels genuinely harder but keep all questions readable aloud. Use no duplicate facts.',reasoning:{effort:'medium'},text:{format:{type:'json_schema',name:'biology_questions',strict:true,schema}},max_output_tokens:12000,store:false}),signal:AbortSignal.timeout(180000)});
 if(!r.ok)throw new Error('OpenAI request failed ('+r.status+').');
 const json=await r.json();if(json.status!=='completed')throw Error('Question generation did not complete.');
 const content=(json.output||[]).flatMap(o=>o.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('');const rows=JSON.parse(content).questions;
 let added=0;
 for(const q of rows){if(!Number.isInteger(q.level)||q.level<0||q.level>6||![q.question,q.correct,q.category,q.fact,...(Array.isArray(q.wrong)?q.wrong:[])].every(x=>typeof x==='string'&&x.trim()&&x.length<260)||q.wrong?.length!==3||new Set([q.correct,...q.wrong].map(norm)).size!==4||known(q,[...bank,...extra,...history]))continue;extra.push(q);added++}
 save('questions.json',extra);return {added};
 }finally{generation=false}
}
const body=async req=>{let s='';for await(const c of req){s+=c;if(s.length>400000)bad('Request too large',413)}try{return JSON.parse(s||'{}')}catch{bad('Invalid JSON')}};
const send=(res,data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost'),p=players.get(req.headers['x-player-token']),host=sessions.has(req.headers['x-host-token']);
 if(req.method==='GET'&&url.pathname==='/api/narration'){
  if(!host)bad('Host authorization required.',403);
  if(game.phase!=='reading'||url.searchParams.get('id')!==game.q?.id)bad('Question is no longer being introduced.');
  const q=game.q;if(!narrationCache||narrationCache.id!==q.id){const holder={id:q.id,promise:generateNarration(q)};narrationCache=holder;holder.promise.catch(()=>{if(narrationCache===holder)narrationCache=null})}
  const wav=await narrationCache.promise;res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wav.length,'Cache-Control':'no-store'});return res.end(wav);
 }
 if(req.method==='GET'&&url.pathname==='/api/state')return send(res,snapshot(p,host));
 if(req.method==='GET'&&url.pathname==='/api/qr'){const base=process.env.PUBLIC_URL||((req.headers['x-forwarded-proto']||'http')+'://'+(req.headers['x-forwarded-host']||req.headers.host));const target=new URL('/play',base).href;res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});return res.end(await QRCode.toBuffer(target,{width:300,margin:2,errorCorrectionLevel:'M'}))}
 if(req.method==='POST'&&url.pathname.startsWith('/api/')){
 const b=await body(req),action=url.pathname.slice(5);lockExpired();
 if(action==='login'){if(process.env.OPENAI_API_KEY&&(!process.env.HOST_PIN||pin==='demo'))bad('Set a private HOST_PIN before using the OpenAI API key.',503);if(b.pin!==pin)bad('Incorrect host PIN.',403);const t=token();sessions.add(t);return send(res,{token:t})}
 if(action==='join'){
  if(p)bad('You already have a player session.');
  const name=String(b.name||'').trim();if(!name||name.length>45)bad('Enter a name (up to 45 characters).');
  if(players.size>=1000)bad('Player capacity reached.');
  const t=token(),player={id:token().slice(0,10),name,photo:validPhoto(b.photo),status:'queued',...nextSlot(),answer:null,hidden:[],used:fresh()};players.set(t,player);return send(res,{token:t,state:snapshot(player)});
 }
 if(action==='rejoin'){if(!p||p.status!=='dismissed')bad('Only dismissed contestants can reapply.');Object.assign(p,{status:'queued',cycle:game.cycle+1,level:0,answer:null,hidden:[],used:fresh(),result:''});return send(res,snapshot(p))}
 if(action==='answer'){requireQuestion(p,b);if(!Number.isInteger(b.index)||b.index<0||b.index>3||p.hidden.includes(b.index))bad('Invalid answer.');p.answer=b.index;return send(res,snapshot(p))}
 if(action==='lifeline'){requireQuestion(p,b);if(!Object.hasOwn(p.used,b.kind)||p.used[b.kind])bad('Lifeline not available.');if(b.kind==='plagiarize'&&game.hostAnswer===null)bad('The professor has not submitted an answer yet.');p.used[b.kind]=true;if(b.kind==='fifty')p.hidden=shuffle([0,1,2,3].filter(i=>i!==game.q.correctIndex)).slice(0,2);if(b.kind==='plagiarize')p.answer=game.hostAnswer;return send(res,snapshot(p))}
 if(action==='sign'){if(p?.status!=='winner')bad('Appointment not available.');const name=String(b.signature||'').trim();if(!name||name.length>60)bad('Enter your signature.');p.signature=name;return send(res,snapshot(p))}
 if(!host)bad('Host authorization required.',403);
 if(action==='prepare')prepare();
 else if(action==='open'||action==='narrationDone'){startAnswers(b.questionId)}
 else if(action==='lock'){if(game.phase!=='open')bad('Answers are not open.');game.phase='locked';clearTimeout(lockTimer)}
 else if(action==='reveal')reveal();
 else if(action==='hostAnswer'){if(game.phase!=='open'||b.questionId!==game.q?.id||game.hostAnswer!==null||!Number.isInteger(b.index)||b.index<0||b.index>3)bad('Professor answer is not available.');game.hostAnswer=b.index}
 else if(action==='hostPhoto')game.hostPhoto=validPhoto(b.photo);
 else if(action==='generate')return send(res,await generate());
 else bad('Unknown action',404);
 return send(res,snapshot(null,true));
 }
 if(req.method!=='GET')bad('Not found',404);
 let file=['/','/stage','/play','/host'].includes(url.pathname)?'index.html':url.pathname.slice(1);
 if(!/^[a-zA-Z0-9._-]+$/.test(file)||!mime[path.extname(file)])bad('Not found',404);
 const full=path.join(ROOT,'public',file);if(!fs.existsSync(full))bad('Not found',404);
 res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-cache'});fs.createReadStream(full).pipe(res);
 }catch(e){console.error(e.message);if(!res.headersSent)send(res,{error:e.status?e.message:'Server error: '+e.message},e.status||500);else res.end()}});
const port=Number(process.env.PORT)||3000;
server.listen(port,'0.0.0.0',()=>console.log('Bio Prof listening on '+port+(pin==='demo'?' (DEMO PIN: demo — set HOST_PIN for deployment)':'')));
