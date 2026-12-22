import {audioEnabled,setAudioPhase,toggleAudio} from './audio.js';
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mode=location.pathname.slice(1)||'home', key=['host','stage'].includes(mode)?'bio-host':'bio-player';
let credential=localStorage.getItem(key)||'',state=null,errorTimer,photo='',busy=false,lastMarkup='',qrURL='/api/qr',requestSerial=0,latestApplied=0;
const headers=()=>({'Content-Type':'application/json',...(credential?{[['host','stage'].includes(mode)?'x-host-token':'x-player-token']:credential}:{})});
function toast(msg){const el=$('#toast');el.textContent=msg;el.style.display='block';clearTimeout(errorTimer);errorTimer=setTimeout(()=>el.style.display='none',4500)}
async function api(action,data={}){const r=await fetch('/api/'+action,{method:'POST',headers:headers(),body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw new Error(j.error||'Request failed');return j}
function setToken(t){credential=t;localStorage.setItem(key,t)}
function render(html){if(html===lastMarkup)return;lastMarkup=html;app.innerHTML=html}
const brand=()=>'<div class="brand"><div class="seal">BP</div><div>WHO WANTS TO BE<br>A BIOLOGY PROF?</div></div>';
const avatar=(p)=>p.photo?'<img class="avatar" src="'+esc(p.photo)+'" alt="">':'<div class="avatar">'+esc(p.name.split(/\s+/).map(n=>n[0]).slice(0,2).join('').toUpperCase())+'</div>';
const person=p=>'<div class="person">'+avatar(p)+'<span class="name">'+esc(p.name)+(p.answered?' ✓':'')+'</span></div>';
const phaseLabel={lobby:'Waiting to begin',reading:'Question introduction',open:'Answer now',locked:'Answers locked',reveal:'Answer revealed'};
let clockOffset=0,lastNarration='',voiceAudio=null,voiceURL='',voiceReading=false,voicePlaying=false,narrationFailed=false,voiceAttempt=0,voiceAbort=null;
const secondsLeft=()=>state?.phase==='locked'?0:state?.deadlineAt?Math.max(0,Math.min(30,Math.ceil((state.deadlineAt-Date.now()-clockOffset)/1000))):30;
function timerMarkup(big=false){return '<div class="countdown '+(big?'countdown-stage':'countdown-small')+'" data-timer aria-label="Seconds remaining"><div class="countdown-value" data-seconds>30</div></div>'}
function updateCountdown(){
 const n=secondsLeft(), fraction=state?.phase==='locked'?0:state?.deadlineAt?Math.max(0,Math.min(1,(state.deadlineAt-Date.now()-clockOffset)/30000)):1;
 document.querySelectorAll('[data-timer]').forEach(el=>{el.style.setProperty('--remaining',(fraction*360)+'deg');el.style.setProperty('--timer-color',n<=5?'#ff5c71':n<=10?'#f8ba50':'#70c8ff');el.querySelector('[data-seconds]').textContent=n;});
}
function clearVoice(){
 voiceAttempt++;if(voiceAbort){voiceAbort();voiceAbort=null}voicePlaying=false;
 if(voiceAudio){voiceAudio.pause();voiceAudio=null}
 if(voiceURL){URL.revokeObjectURL(voiceURL);voiceURL=''}
 if('speechSynthesis' in window)window.speechSynthesis.cancel();
 voiceReading=false;
}
async function speakBrowser(q){
 if(!('speechSynthesis' in window))throw Error('No browser voice available. Start the timer manually.');
 return new Promise((resolve,reject)=>{
  const text=[q.question,...q.options.map((v,i)=>String.fromCharCode(65+i)+'. '+v)].join('. ');
  const u=new SpeechSynthesisUtterance(text);u.rate=.94;u.lang='en-CA';u.onend=resolve;u.onerror=()=>reject(Error('Browser narration stopped.'));
  window.speechSynthesis.speak(u);
 });
}
async function narrateIfReady(s){
 if(s.phase!=='reading'){if(voiceReading)clearVoice();return}
 if(!s.remaining||!audioEnabled()||!s.question||lastNarration===s.question.id)return;
 const q=s.question;lastNarration=q.id;narrationFailed=false;voiceReading=true;const attempt=++voiceAttempt;
 try{
  if(s.hasKey){
   try{
    const response=await fetch('/api/narration?id='+encodeURIComponent(q.id),{headers:headers(),cache:'no-store'});
    if(!response.ok)throw Error('OpenAI narration unavailable');
    const blob=await response.blob();
    if(attempt!==voiceAttempt||state?.question?.id!==q.id||state.phase!=='reading'||!audioEnabled())return;
    voicePlaying=true;setAudioPhase('narrating');
    voiceURL=URL.createObjectURL(blob);voiceAudio=new Audio(voiceURL);
    await new Promise((resolve,reject)=>{voiceAbort=()=>reject(Error('Narration interrupted'));voiceAudio.onended=resolve;voiceAudio.onerror=()=>reject(Error('Unable to play narration'));voiceAudio.play().catch(reject)});
   }catch(err){
    if(attempt!==voiceAttempt||state?.question?.id!==q.id||state.phase!=='reading'||!audioEnabled())return;
    toast('AI narration unavailable; using the device voice.');
    voicePlaying=true;setAudioPhase('narrating');await speakBrowser(q);
   }
  }else{voicePlaying=true;setAudioPhase('narrating');await speakBrowser(q)}
  if(attempt===voiceAttempt&&state?.question?.id===q.id&&state.phase==='reading'&&audioEnabled()){await api('narrationDone',{questionId:q.id});await poll()}
 }catch(e){if(attempt===voiceAttempt){narrationFailed=true;toast('Narration interrupted. Retry on the stage or start the timer manually.')}}
 finally{if(attempt===voiceAttempt){clearVoice();lastMarkup='';if(state)stage(state)}}
}
function stage(s){
 setAudioPhase(s.phase==='reading'?(voicePlaying?'narrating':'question'):s.phase);
 const q=s.question,reveal=s.phase==='reveal',options=q?.options||[],contestants=s.contestants;
 const timer=s.phase==='open'||s.phase==='locked';
 const ladder=s.levels.map((l,i)=>({l,i})).reverse().map(({l,i})=>'<div class="rung '+(i===s.level?'current':i<s.level?'past':'')+'"><span class="rung-number">'+(i+1)+'</span><span>'+esc(l)+'</span></div>').join('');
 const people=contestants.length?contestants.slice(0,24).map(person).join(''):'<span class="empty-cast">Scan to join</span>';
 render('<div class="stage broadcast"><div class="broadcast-main"><header class="broadcast-head"><div class="show-logo" aria-label="Who Wants to Be a Biology Prof?"><div class="bio-emblem"><span>B<span class="bio-accent">P</span></span></div><div class="logo-wordmark"><small>WHO WANTS TO BE A</small><strong>BIOLOGY PROF?</strong></div></div></header><div class="broadcast-cast"><section class="student-cast"><div class="faces">'+people+(contestants.length>24?'<span class="empty-cast">+'+(contestants.length-24)+'</span>':'')+'</div></section><div class="timer-slot">'+(timer?timerMarkup(true):'')+'</div><section class="hostspot">'+(s.hostPhoto?'<img class="avatar" src="'+esc(s.hostPhoto)+'" alt="Jason Brown">':'<div class="avatar">JB</div>')+'<h2>Jason Brown</h2></section></div><div class="question-area"><div class="prompt">'+(q?esc(q.question):'Who wants to be a Biology Prof?')+'</div><div class="stage-options">'+[0,1,2,3].map(i=>'<div class="stage-choice '+(reveal?(i===q.correct?'correct':'dim'):'')+'"><span class="letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(options[i]||'')+'</span></div>').join('')+'</div></div><footer class="broadcast-controls"><span class="stage-count">'+(s.phase==='open'?s.answered+' / '+contestants.length+' answered':'')+'</span><span class="voice-disclosure">AI host</span><button class="stage-sound" data-stage-audio>'+ (audioEnabled()?'Mute audio':'Enable audio')+'</button>'+(narrationFailed&&s.phase==='reading'?'<button class="stage-sound" data-retry-voice>Retry voice</button>':'')+'</footer></div><aside class="broadcast-side"><div class="ladder">'+ladder+'</div><div class="qrblock"><img src="'+qrURL+'" alt="Scan this QR code to join the game"><span>SCAN TO JOIN</span></div></aside>'+(s.winners.length?'<div class="celebrate"><h1>Congratulations!</h1><div class="celebration-names">'+s.winners.slice(0,12).map(person).join('')+'</div><h2>Welcome, Professor'+(s.winners.length===1?'':'s')+'!</h2></div>':'')+'</div>');
 updateCountdown();
 narrateIfReady(s);
}
function login(){render('<div class="shell host">'+brand()+'<form class="panel" id="login"><h2>Host login</h2><label class="inputs">Host PIN<input type="password" name="pin" required autocomplete="current-password"></label><button class="primary">Sign in</button><a href="/stage">Open stage display</a></form></div>')}
function host(s){const q=s.question;const action={lobby:['prepare','Present question'],reading:['open','Start 30s manually (if narration is unavailable)'],open:['lock','Lock answers early'],locked:['reveal','Reveal correct answer'],reveal:['prepare',s.level===6?'Begin next academic journey':'Present next question']}[s.phase];
render('<div class="shell host">'+brand()+'<div class="toolbar" style="margin-top:18px"><a class="button" href="/stage" target="_blank">Open stage display ↗</a><a class="button" href="/play" target="_blank">Open contestant view ↗</a><button data-action="logout">Sign out</button></div><div class="hostgrid"><section class="panel"><div class="eyebrow">Cycle '+s.cycle+' · '+esc(s.levels[s.level])+' · '+phaseLabel[s.phase]+'</div>'+(s.phase==='open'?timerMarkup():'')+(s.phase==='reading'?'<small>Open the stage in this browser, enable audio, and wait for the AI host. The timer begins after narration ends.</small>':'')+'<h2>'+esc(q?.question||'Ready to start?')+'</h2><div class="player-options">'+(q?.options||[]).map((o,i)=>'<button class="choice '+(s.hostAnswer===i?'selected ':'')+(s.phase==='reveal'&&q.correct===i?'correct':'')+'" data-host-answer="'+i+'" '+(s.phase!=='open'||s.hostAnswer!==null?'disabled':'')+'><span class="letter">'+String.fromCharCode(65+i)+'</span>'+esc(o)+'</button>').join('')+'</div><p class="muted">'+(s.hostAnswer!==null?'Your answer is locked.':s.phase==='open'?'Choose your answer independently so contestants may use Plagiarize.':'')+'</p><button class="primary" data-action="'+action[0]+'">'+action[1]+'</button><div class="status">'+s.answered+' of '+s.contestants.length+' answered · '+s.queued+' queued</div><label class="inputs">Upload your stage portrait<input type="file" id="hostphoto" accept="image/*"></label></section><aside class="panel"><h2>Unused questions</h2><div class="mini-ladder">'+s.levels.map((l,i)=>'<div class="'+(i===s.level?'current':'')+'"><span>'+esc(l)+'</span><b>'+s.remaining[i]+'</b></div>').join('')+'</div><small>'+s.usedQuestions+' retired · '+esc(s.questionModel)+'</small><button data-action="generate" '+(!s.hasKey||s.generation?'disabled':'')+'>'+(s.generation?'Generating…':'Generate 21 fresh questions')+'</button>'+(!s.hasKey?'<small>Set OPENAI_API_KEY on the server to enable question generation.</small>':'')+'<h3>Joined contestants</h3><div class="faces">'+s.contestants.map(person).join('')+'</div></aside></div></div>');
}
const admission=(level,name)=>[name+', you have been admitted to High School!',name+', you have been accepted to our undergraduate program!',name+', you have been accepted to our Master’s program!',name+', you have been accepted to our PhD program!',name+', you have advanced to PhD candidacy!',name+', you have been offered a postdoctoral fellowship!',name+', you have been invited to a faculty interview!'][level];
function join(){render('<div class="shell">'+brand()+'<form class="panel" id="join"><div class="eyebrow">Biology Winter Expo</div><h1>Start your academic journey</h1><label class="inputs">Your name<input name="name" maxlength="45" required placeholder="First name or preferred name" autocomplete="given-name"></label><label class="inputs">Selfie (optional)<input type="file" id="selfie" accept="image/*" capture="user"></label><img class="photoPreview" id="photo-preview" hidden alt="Your optional photo"><small>Your name and optional photo will appear on the public Expo stage. Only upload a photo of yourself if you agree to it being displayed.</small><button class="primary">Join the next question</button></form></div>')}
function play(s){const p=s.me;if(!p){join();return}
 let inside='';
 if(p.status==='winner')inside='<div class="panel contract"><div class="eyebrow">Department of Biological Sciences · Winter Expo</div><h1>Offer of Faculty Appointment</h1><p>Dear Professor '+esc(p.name)+',</p><p>In recognition of your extraordinary biological knowledge, we are delighted to offer you the honorary position of <b>Professor of Biology</b>.</p><p>Your duties: ask great questions, inspire future biologists, make discoveries and never stop being curious.</p>'+(p.signature?'<h3>Accepted by '+esc(p.signature)+'</h3><button data-action="print">Print / save your contract</button>':'<form id="sign" class="stack"><label class="inputs">Your signature<input name="signature" maxlength="60" required placeholder="Type your name"></label><button class="primary">Accept appointment</button></form>')+'<small class="muted">Commemorative only — not an actual offer of employment.</small></div>';
 else if(p.status==='dismissed')inside='<div class="panel"><div class="eyebrow">Academic standing</div><h1>We regret to inform you…</h1><p>'+esc(p.name)+', you are being asked to leave the program. '+(p.result==='missed'?'No answer was submitted.':'Your answer was incorrect.')+'</p><p>You may reapply and begin again at High School in the next academic journey.</p><button class="primary" data-action="rejoin">Reapply to High School</button></div>';
 else if(p.status==='queued')inside='<div class="panel"><div class="eyebrow">Admission confirmed</div><h1>'+esc(admission(p.level,p.name))+'</h1>'+(p.result==='correct'?'<p class="success">Correct answer! Congratulations on advancing.</p>':'')+'<div class="status">Waiting for '+esc(s.levels[p.level])+' · Cycle '+p.cycle+'</div></div>';
 else {const q=s.question,open=s.phase==='open',choices=q?.options||[], locked=p.answer!==null;
 inside='<div class="panel"><div class="eyebrow">'+esc(s.levels[s.level])+' · '+phaseLabel[s.phase]+'</div>'+(s.phase==='open'?timerMarkup():'')+'<h2>'+esc(q?.question||'Get ready!')+'</h2><div class="player-options">'+choices.map((o,i)=>'<button class="choice '+(p.hidden.includes(i)&&!locked?'hidden ':'')+(p.answer===i?'selected':'')+'" data-answer="'+i+'" '+(!open||locked||p.hidden.includes(i)?'disabled':'')+'><span class="letter">'+String.fromCharCode(65+i)+'</span>'+esc(o)+'</button>').join('')+'</div>'+(locked?'<div class="status">Answer locked. Awaiting the professor’s reveal.</div>':s.phase==='reading'?'<div class="status">Listen to the question. The timer starts after the narration.</div>':'')+'<h3>Lifelines</h3><div class="life">'+[['fifty','50:50'],['plagiarize','Plagiarize'],['survey','Survey']].map(([k,l])=>'<button class="'+(p.used[k]?'used':'')+'" data-life="'+k+'" '+(!open||locked||p.used[k]||(k==='plagiarize'&&!p.hostAvailable)?'disabled':'')+'>'+l+'</button>').join('')+'</div>'+(p.poll?'<div class="poll"><small>Live survey of other contestants who have answered</small>'+p.poll.map((v,i)=>{const n=p.poll.reduce((a,b)=>a+b,0),pct=n?Math.round(100*v/n):0;return '<div class="pollrow"><b>'+String.fromCharCode(65+i)+'</b><div class="bar"><i style="width:'+pct+'%"></i></div><span>'+pct+'%</span></div>'}).join('')+'</div>':'')+'</div>';
 }
 render('<div class="shell">'+brand()+inside+'</div>');
}
function home(){render('<div class="home"><div class="panel">'+brand()+'<div class="eyebrow">UTSC · Biology Winter Expo</div><h1>Make your way to the faculty.</h1><a class="button primary" href="/play">Join as contestant</a><a class="button" href="/stage">Stage display</a><a class="button" href="/host">Host console</a></div></div>')}
async function poll(){const seq=++requestSerial;try{const r=await fetch('/api/state',{headers:headers(),cache:'no-store'});if(!r.ok)throw new Error('Unable to connect');const s=await r.json();if(seq<latestApplied||busy)return;latestApplied=seq;state=s;clockOffset=s.serverTime-Date.now();updateCountdown();if(mode==='stage')stage(s);else if(mode==='host'){if(credential&&s.remaining)host(s);else login()}else if(mode==='play')play(s);updateCountdown()}catch(e){if(!state)toast(e.message)}}
async function resize(file){if(!file)return ''; const bitmap=await createImageBitmap(file);const cv=document.createElement('canvas');cv.width=cv.height=256;const size=Math.min(bitmap.width,bitmap.height);cv.getContext('2d').drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,256,256);bitmap.close();return cv.toDataURL('image/jpeg',.78)}
document.addEventListener('change',async e=>{try{if(e.target.id==='selfie'){photo=await resize(e.target.files[0]);const preview=$('#photo-preview');preview.src=photo;preview.hidden=!photo}if(e.target.id==='hostphoto'){await api('hostPhoto',{photo:await resize(e.target.files[0])});await poll()}}catch(e){toast(e.message)}});
document.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;try{const d=new FormData(e.target);if(e.target.id==='login'){setToken((await api('login',{pin:d.get('pin')})).token)}if(e.target.id==='join'){setToken((await api('join',{name:d.get('name'),photo})).token)}if(e.target.id==='sign')await api('sign',{signature:d.get('signature')});}catch(e){toast(e.message)}finally{busy=false;await poll()}});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled||busy)return;const d=b.dataset;if(Object.hasOwn(d,'stageAudio')){try{const enabled=await toggleAudio(state?.phase==='reading'?'question':state?.phase||'lobby');if(!enabled){clearVoice();lastNarration='';}lastMarkup='';stage(state)}catch(e){toast(e.message)}return}if(Object.hasOwn(d,'retryVoice')){clearVoice();lastNarration='';narrationFailed=false;stage(state);return}if(!d.action&&d.answer===undefined&&d.hostAnswer===undefined&&!d.life)return;if(d.action==='print'){window.print();return}if(d.action==='logout'){localStorage.removeItem(key);credential='';login();return}busy=true;b.disabled=true;try{if(d.answer!==undefined){await api('answer',{index:Number(d.answer),questionId:state.question.id})}else if(d.hostAnswer!==undefined)await api('hostAnswer',{index:Number(d.hostAnswer),questionId:state.question.id});else if(d.life){if(d.life==='plagiarize'&&!confirm('Copy and lock the professor’s answer?'))return;await api('lifeline',{kind:d.life,questionId:state.question.id})}else if(d.action){if(d.action==='generate'){toast('Generating fresh questions…');const r=await api(d.action);toast('Added '+r.added+' new questions.')}else await api(d.action,d.action==='open'?{questionId:state.question.id}:{});}}catch(e){toast(e.message)}finally{busy=false;lastMarkup='';await poll()}});
if(mode==='home')home();else{poll();setInterval(poll,550);setInterval(updateCountdown,100)}
