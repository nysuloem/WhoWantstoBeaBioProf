import {audioEnabled,setAudioPhase,startAudio,muteAudio,primeMusic} from './audio.js';
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const route=location.pathname.slice(1)||'home',mode=route==='host'?'professor':route,key=mode==='stage'?'bio-stage':mode==='professor'?'bio-host':'bio-player';
let credential=localStorage.getItem(key)||'',state=null,errorTimer,photo='',busy=false,lastMarkup='',qrURL='/api/qr?v=2',requestSerial=0,latestApplied=0;
let wantsAudio=true,audioStarting=false,pendingAnswer=null;
const headers=()=>({'Content-Type':'application/json',...(credential?{[['professor','stage'].includes(mode)?'x-host-token':'x-player-token']:credential}:{}),...(mode==='stage'&&credential&&audioEnabled()?{'x-stage-ready':'1'}:{})});
function toast(msg){const el=$('#toast');el.textContent=msg;el.style.display='block';clearTimeout(errorTimer);errorTimer=setTimeout(()=>el.style.display='none',4500)}
async function api(action,data={}){const r=await fetch('/api/'+action,{method:'POST',headers:headers(),body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw new Error(j.error||'Request failed');return j}
const stagePhase=()=>state?.phase==='reading'?'question':state?.phase||'lobby';
async function activateStageAudio(interactive=false){
 if(audioStarting||(!wantsAudio&&!interactive))return;
 audioStarting=true;
 try{
  if(interactive){
   wantsAudio=true;
   // Capture the gesture before a network request can consume it.
   const starting=startAudio(stagePhase());
   if(!state?.stageAuthorized){
    const stagePin=prompt('Enter your Professor PIN to authorize the stage host.');if(stagePin===null){await starting;muteAudio();return}
    try{setToken((await api('login',{pin:stagePin,role:'stage'})).token)}catch(e){await starting;muteAudio();throw e}
   }
   if(!await starting&&!await startAudio(stagePhase()))toast('Your browser blocked sound. Click Enable audio to allow it.');
  }else{
   if(!state?.stageAuthorized){
    // Reuse the professor's existing authenticated session only on this same browser.
    const professorToken=localStorage.getItem('bio-host');
    if(professorToken){const r=await fetch('/api/stageSession',{method:'POST',headers:{'Content-Type':'application/json','x-host-token':professorToken},body:'{}'});if(r.ok){const x=await r.json();setToken(x.token);await poll()}}
   }
   if(state?.stageAuthorized&&wantsAudio)await startAudio(stagePhase());
  }
 }catch(e){if(interactive)toast(e.message)}
 finally{audioStarting=false;await poll()}
}
function setToken(t){credential=t;localStorage.setItem(key,t)}
function render(html){if(html===lastMarkup)return;lastMarkup=html;app.innerHTML=html;if(mode==='stage')fitStageText()}
// Preserve fixed TV panel positions while fitting unusually long generated trivia.
function fitStageText(){
 const prompt=app.querySelector('.broadcast .prompt'),choices=[...app.querySelectorAll('.broadcast .stage-choice:not(.unrevealed)')];
 function fit(el,text){
  if(!el||!text)return Infinity;
  el.style.removeProperty('font-size');
  const style=getComputedStyle(el),available=el.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  let size=parseFloat(style.fontSize);
  for(let i=0;i<24&&text.getBoundingClientRect().height>available+.5;i++){size*=.94;el.style.fontSize=size+'px'}
  return size;
 }
 if(prompt)fit(prompt,prompt.firstElementChild);
 const min=Math.min(...choices.map(el=>fit(el,el.lastElementChild)));
 if(Number.isFinite(min))choices.forEach(el=>{el.style.fontSize=min+'px'});
}
if(mode==='stage')window.addEventListener('resize',fitStageText);
const brand=()=>'<div class="brand"><img class="game-logo" src="/logo.webp" alt="Who Wants to Be a Biology Prof?"></div>';
const avatar=(p)=>p.photo?'<img class="avatar" src="'+esc(p.photo)+'" alt="">':'<div class="avatar">'+esc(p.name.split(/\s+/).map(n=>n[0]).slice(0,2).join('').toUpperCase())+'</div>';
const lifelineHelp='<div class="join-lifelines"><h3>Your three lifelines</h3><p><b>50:50</b> — removes two incorrect answers.</p><p><b>Plagiarize</b> — copies Prof. Brown’s submitted answer.</p><p><b>Survey</b> — see a live poll of other contestants’ answers.</p><small>Use each lifeline once per game.</small></div>';
const LIFE_LABELS={fifty:'50:50',plagiarize:'Plagiarize',survey:'Survey'};
const resultBadge=p=>'<div class="answer-result '+(p.correct?'right':'wrong')+'">'+(p.answer===null?'No answer':String.fromCharCode(65+p.answer))+' '+(p.correct?'✓':'✕')+'</div>'+((p.lifelines||[]).length?'<div class="lifeline-result">'+p.lifelines.map(k=>esc(LIFE_LABELS[k])).join(' · ')+'</div>':'');
const resultPerson=p=>'<div class="person result-person">'+avatar(p)+'<span class="name">'+esc(p.name)+'</span>'+resultBadge(p)+'</div>';
const person=p=>'<div class="person">'+avatar(p)+'<span class="name">'+esc(p.name)+(p.answered?' ✓':'')+'</span></div>';
const phaseLabel={lobby:'Waiting to begin',reading:'Question introduction',open:'Answer now',locked:'Answers locked',reveal:'Answer revealed'};
let clockOffset=0,lastNarration='',voiceAudio=null,voiceURL='',voiceReading=false,voicePlaying=false,voiceAttempt=0,voiceAbort=null;
const secondsLeft=()=>state?.phase==='locked'?0:state?.deadlineAt?Math.max(0,Math.min((state.answerDuration||30000)/1000,Math.ceil((state.deadlineAt-Date.now()-clockOffset)/1000))):30;
function timerMarkup(big=false){return '<div class="countdown '+(big?'countdown-stage':'countdown-small')+'" data-timer aria-label="Seconds remaining"><div class="countdown-value" data-seconds>30</div></div>'}
function phoneTimer(s){return '<div class="phone-clock '+(s.phase==='reading'?'waiting-clock':'')+'">'+timerMarkup()+'</div>'}
function confirmation(s,index,role){
 if(!pendingAnswer||pendingAnswer.id!==s.question?.id||pendingAnswer.role!==role||s.phase!=='open'||index!==null){pendingAnswer=null;return ''}
 const i=pendingAnswer.index;
 return '<div class="confirm-backdrop"><section class="final-confirm" role="dialog" aria-modal="true" aria-label="Final answer confirmation"><h2>Final answer?</h2><p><b>'+String.fromCharCode(65+i)+':</b> '+esc(s.question.options[i])+'</p><div class="confirm-buttons"><button data-action="cancel-answer">Change answer</button><button class="primary" data-action="confirm-answer">Final Answer</button></div></section></div>';
}
function refreshPhone(){lastMarkup='';if(mode==='professor')professor(state);else if(mode==='play')play(state)}
function updateCountdown(){
 const n=secondsLeft(), fraction=state?.phase==='locked'?0:state?.deadlineAt?Math.max(0,Math.min(1,(state.deadlineAt-Date.now()-clockOffset)/(state.answerDuration||30000))):1;
 document.querySelectorAll('[data-timer]').forEach(el=>{el.style.setProperty('--remaining',(fraction*360)+'deg');el.style.setProperty('--timer-color',n<=5?'#ff5c71':n<=10?'#f8ba50':'#70c8ff');el.querySelector('[data-seconds]').textContent=n;});
}
function clearVoice(){
 voiceAttempt++;if(voiceAbort){voiceAbort();voiceAbort=null}voicePlaying=false;
 if(voiceAudio){voiceAudio.pause();voiceAudio=null}
 if(voiceURL){URL.revokeObjectURL(voiceURL);voiceURL=''}
 if('speechSynthesis' in window)window.speechSynthesis.cancel();
 voiceReading=false;
}
async function speakBrowser(text){
 if(!('speechSynthesis' in window))throw Error('No browser voice available.');
 return new Promise((resolve,reject)=>{
  const u=new SpeechSynthesisUtterance(text);u.rate=.94;u.lang='en-CA';u.onend=resolve;u.onerror=()=>reject(Error('Browser narration stopped.'));
  window.speechSynthesis.speak(u);
 });
}
async function narrateIfReady(s){
 if(s.phase!=='reading'){if(voiceReading)clearVoice();return}
 if(!s.stageLeader||!audioEnabled()){if(voiceReading){clearVoice();lastNarration=''}return}
 if(!s.question||lastNarration===s.question.id)return;
 const q=s.question,lines=[s.narrationQuestion||q.question,...(s.narrationOptions||[]).map((v,i)=>String.fromCharCode(65+i)+'. '+v)];
 if(lines.length!==5)return;
 lastNarration=q.id;voiceReading=true;const attempt=++voiceAttempt;
 const current=()=>attempt===voiceAttempt&&state?.question?.id===q.id&&state.phase==='reading'&&audioEnabled();
 const clips=new Map();
 function preload(part){if(part>4||!s.hasKey||clips.has(part))return;clips.set(part,fetch('/api/narration?id='+encodeURIComponent(q.id)+'&part='+part,{headers:headers(),cache:'no-store'}).then(r=>r.ok?r.blob():null).catch(()=>null))}
 async function playClip(blob,text){
  if(blob){
   try{
    voiceURL=URL.createObjectURL(blob);voiceAudio=new Audio(voiceURL);
    await new Promise((resolve,reject)=>{voiceAbort=()=>reject(Error('Narration interrupted'));voiceAudio.onended=resolve;voiceAudio.onerror=()=>reject(Error('Playback failed'));voiceAudio.play().catch(reject)});
    return;
   }catch(e){if(!current())throw e}
   finally{voiceAbort=null;voiceAudio?.pause();voiceAudio=null;if(voiceURL)URL.revokeObjectURL(voiceURL);voiceURL=''}
  }
  if(current())await speakBrowser(text);
 }
 try{
  const first=q.options.length?Math.min(4,q.options.length):0;
  preload(first);preload(first+1);
  if(first===0){const lead=Math.max(0,(s.questionRevealAt||s.phaseAt+10000)-(Date.now()+clockOffset));if(lead)await new Promise(r=>setTimeout(r,lead));if(!current())return;await poll()}
  for(let part=first;part<5;part++){
   const blob=clips.has(part)?await clips.get(part):null;
   if(!current())return;
   preload(part+2);
   if(part){const seq=++requestSerial;const next=await api('narrationStep',{questionId:q.id,part});if(!current())return;latestApplied=Math.max(latestApplied,seq);if(next.serverTime>=state.serverTime){state=next;stage(next)}}
   voicePlaying=true;setAudioPhase('narrating',q.id);await playClip(blob,lines[part]);
  }
  if(current()){await api('narrationDone',{questionId:q.id});await poll()}
 }catch(e){if(current()){toast('Narration unavailable. The game will continue automatically.');try{await api('narrationFailed',{questionId:q.id})}catch{}}}
 finally{if(attempt===voiceAttempt){clearVoice();lastMarkup='';if(state)stage(state)}}
}
function stage(s){
 setAudioPhase(s.phase==='reading'?(voicePlaying?'narrating':'question'):s.phase,s.question?.id||'');
 const q=s.question,reveal=s.phase==='reveal',options=q?.options||[],contestants=s.contestants;
 const timer=s.phase==='open'||s.phase==='locked',introHidden=s.phase==='reading'&&!q?.question;
 const ladder=s.levels.map((l,i)=>({l,i})).reverse().map(({l,i})=>'<div class="rung '+(i===s.level?'current':i<s.level?'past':'')+'"><span class="rung-number">'+(i+1)+'</span><span>'+esc(l)+'</span></div>').join('');
 const pageSize=s.pageSize||12,pageMs=s.pageMs||4000,elapsed=Math.max(0,Date.now()+clockOffset-s.phaseAt),pages=Math.max(1,Math.ceil(contestants.length/pageSize)),page=reveal?Math.min(pages-1,Math.floor(elapsed/pageMs)):Math.floor(elapsed/pageMs)%pages;
 const people=contestants.length?contestants.slice(page*pageSize,(page+1)*pageSize).map(reveal?resultPerson:person).join(''):'<span class="empty-cast">Will you be the next Biology Professor?<br>Scan to compete.</span>';
 const celebrate=reveal&&s.winners.length&&elapsed>=s.revealDisplayMs,winnerPage=celebrate?Math.min(Math.ceil(s.winners.length/pageSize)-1,Math.floor((elapsed-s.revealDisplayMs)/pageMs)):0;
 const legend='<div class="life-legend"><div><b>50:50</b><span>Remove two wrong answers</span></div><div><b>Plagiarize</b><span>Copy Prof. Brown’s answer</span></div><div><b>Survey</b><span>See how others have answered</span></div><small>Each lifeline can be used once per game.</small></div>';
 render('<div class="stage broadcast"><div class="broadcast-main"><header class="broadcast-head"><div class="show-logo"><img class="game-logo" src="/logo.webp" alt="Who Wants to Be a Biology Prof?"></div><div class="stage-header-clock">'+(timer?timerMarkup(true):'')+'</div></header><div class="broadcast-cast '+(reveal?'revealing':'')+'"><section class="student-cast"><div class="faces">'+people+'</div>'+(pages>1?'<div class="cast-page">'+(page+1)+' / '+pages+' · '+contestants.length+' contestants</div>':'')+'</section><figure class="stage-duo"><div class="stage-duo-photo"><img src="/host-and-professor.webp" alt="Dr. Jason Brown seated with virtual host Dr. Mauricio Terebiznik"></div><figcaption class="duo-caption"><div class="duo-person"><strong>Dr. Jason Brown</strong><span>Teaching Stream Biology Professor</span><div class="duo-result">'+(reveal&&s.professorResult?resultBadge(s.professorResult):s.hostAnswered?'<span class="duo-locked">Answer locked ✓</span>':'<span class="duo-stakes">Job on the line</span>')+'</div></div><div class="duo-person"><strong>Dr. Mauricio Terebiznik</strong><span>Our virtual host</span></div></figcaption></figure></div><div class="question-area '+(introHidden?'intro-hidden':'')+'"><div class="prompt"><span>'+(q?esc(q.question):esc(s.notice||(s.startsAt?'The search for the next Biology Professor is about to begin…':'UTSC is looking for a new Teaching Stream Biology Professor to replace Dr. Jason Brown. Will it be you?')))+'</span></div><div class="stage-options">'+[0,1,2,3].map(i=>'<div class="stage-choice '+(reveal?(i===q.correct?'correct':'dim'):options[i]===undefined?'unrevealed':'')+'">'+(options[i]===undefined?'':'<span class="letter">'+String.fromCharCode(65+i)+':</span><span>'+esc(options[i])+'</span>')+'</div>').join('')+'</div></div><footer class="broadcast-controls"><span class="stage-count">'+(s.phase==='open'?s.answered+' / '+contestants.length+' answered':'')+'</span><span class="voice-disclosure">Fictional Winter Expo challenge · AI narration · virtual host</span><button class="stage-sound" data-stage-audio>'+ (audioEnabled()?'Mute audio':'Enable audio')+'</button>'+'</footer></div><aside class="broadcast-side">'+legend+'<div class="ladder">'+ladder+'</div><a class="qrblock" href="/play" target="_blank" rel="noopener" aria-label="Open contestant sign-in"><img src="'+qrURL+'" alt="Scan this QR code to join the game anytime"><span>Scan to Join Anytime</span></a></aside>'+(celebrate?'<div class="celebrate"><h1>Congratulations!</h1><div class="celebration-names">'+s.winners.slice(winnerPage*pageSize,(winnerPage+1)*pageSize).map(person).join('')+'</div><h2>Congratulations, Professor'+(s.winners.length===1?'':'s')+'! You’ve earned a shot at Dr. Brown’s job.</h2></div>':'')+'</div>');
 updateCountdown();
 narrateIfReady(s);
}
function login(){
 render('<div class="shell"><div class="brand"><img class="game-logo" src="/logo.webp" alt="Who Wants to Be a Biology Prof?"></div><form class="panel" id="login"><h2>Dr. Jason Brown</h2><p>Teaching Stream Biology Professor</p><label class="inputs">Host password<input type="password" name="pin" required autocomplete="current-password"></label><button class="primary">Join as Dr. Jason Brown</button></form><a class="button" href="/stage" target="_blank">Open stage display ↗</a></div>');
}
function professor(s){
 const q=s.question,open=s.phase==='open',reveal=s.phase==='reveal',answered=s.hostAnswer!==null;
 const message=!q?'Waiting for students to join.':answered?(reveal?(q.correct===s.hostAnswer?'Correct answer!':'The correct answer is highlighted.'):open?'Answer locked. Students can now Plagiarize your answer.':'Answer locked. Waiting for the result.'):(s.phase==='reading'?'The 30-second timer begins after narration.':s.phase==='open'?'Choose your answer.':reveal?'The next question will begin automatically.':'Waiting for the answer reveal.');
 render('<div class="shell">'+brand()+'<section class="panel professor-question"><div class="eyebrow">Prof. Brown · '+esc(s.levels[s.level])+' · '+phaseLabel[s.phase]+'</div>'+(q?.question?phoneTimer(s)+'<h2>'+esc(q.question)+'</h2>':q?'':'<h2>Ready to play?</h2>')+'<div class="player-options">'+(q?.options||[]).map((o,i)=>'<button class="choice '+(s.hostAnswer===i?'selected ':'')+(reveal&&q.correct===i?'correct':'')+'" data-host-answer="'+i+'" '+(!open||answered?'disabled':'')+'><span class="letter">'+String.fromCharCode(65+i)+':</span>'+esc(o)+'</button>').join('')+'</div><div class="status">'+esc(message)+'</div></section><section class="panel"><a href="/stage" target="_blank" class="button">Open stage display ↗</a><button data-action="logout">Sign out</button></section></div>'+confirmation(s,s.hostAnswer,'professor'));
}
const admission=(level,name)=>[name+', you have been accepted to our undergraduate program!',name+', you have been accepted to complete an undergraduate research thesis!',name+', you have been accepted to our Master’s program!',name+', you have been accepted to our PhD program!',name+', you have advanced to PhD candidacy!',name+', you have been offered a postdoctoral fellowship!',name+', you have been invited to a faculty interview!'][level];
const professorEntry='<section class="professor-entry"><a class="button" href="/professor">Join as Dr. Jason Brown</a><small>Host password required</small></section>';
function join(){render('<div class="shell">'+brand()+'<form class="panel" id="join"><div class="eyebrow">Biology Winter Expo · Fictional challenge</div><h1>Can you replace Dr. Brown?</h1><p>UTSC is looking for a new Teaching Stream Biology Professor to replace Dr. Jason Brown. Will it be you?</p><label class="inputs">Your name<input name="name" maxlength="45" required placeholder="First name or preferred name" autocomplete="given-name"></label><label class="inputs">Selfie (optional)<input type="file" id="selfie" accept="image/*" capture="user"></label><img class="photoPreview" id="photo-preview" hidden alt="Your optional photo"><small>Your name and optional photo will appear on the public Expo stage. Only upload a photo of yourself if you agree to it being displayed.</small>'+lifelineHelp+'<button class="primary">Join the next question</button></form>'+professorEntry+'</div>')}
function surveyChart(counts){
 const total=counts.reduce((sum,n)=>sum+n,0);
 return '<section class="survey-chart" aria-label="Live survey of other contestants"><h3>Survey</h3><div class="survey-columns">'+counts.map((n,i)=>{
  const pct=total?Math.round(100*n/total):0;
  return '<div class="survey-column" aria-label="'+String.fromCharCode(65+i)+': '+pct+' percent"><div class="survey-track" style="--pct:'+pct+'%"><div class="survey-meter"><strong>'+pct+'%</strong><i></i></div></div><span class="survey-letter">'+String.fromCharCode(65+i)+'</span></div>';
 }).join('')+'</div><small>'+ (total?total+' other contestant'+(total===1?'':'s')+' answered':'No other answers yet')+'</small></section>';
}
function play(s){const p=s.me;if(!p){join();return}
 let inside='';
 if(p.status==='left')inside='<div class="panel"><h2>Ready to play again?</h2><p>You were disconnected from the game.</p><button class="primary" data-action="rejoin">Join again</button></div>';
 else if(p.status==='winner')inside='<div class="panel contract"><div class="eyebrow">Department of Biological Sciences · Winter Expo</div><h1>Offer of Teaching Stream Biology Professor Appointment</h1><p>Dear Professor '+esc(p.name)+',</p><p>In recognition of your extraordinary biological knowledge, you have beaten the Winter Expo challenge and demonstrated the knowledge to succeed Dr. Jason Brown as an honorary <b>Teaching Stream Biology Professor</b>.</p><p>Your duties: ask great questions, inspire future biologists, make discoveries and never stop being curious.</p>'+(p.signature?'<h3>Accepted by '+esc(p.signature)+'</h3><button data-action="print">Print / save your contract</button>':'<form id="sign" class="stack"><label class="inputs">Your signature<input name="signature" maxlength="60" required placeholder="Type your name"></label><button class="primary">Accept appointment</button></form>')+'<small class="muted">Fictional Winter Expo appointment — not an actual employment offer or departmental decision.</small><button data-action="rejoin">Play again</button></div>';
 else if(p.status==='dismissed')inside='<div class="panel"><div class="eyebrow">Academic standing</div><h1>We regret to inform you…</h1><p>'+esc(p.name)+', you are being asked to leave the program. '+(p.result==='missed'?'No answer was submitted.':'Your answer was incorrect.')+'</p><p>You may reapply to join the next available question.</p><div class="education-result"><small>Highest completed qualification</small><h2>'+esc(p.highestEducation||'High School')+'</h2></div><button class="primary" data-action="rejoin">Reapply</button></div>';
 else if(p.status==='queued')inside='<div class="panel"><div class="eyebrow">Admission confirmed</div><h1>'+esc(admission(p.level,p.name))+'</h1>'+(p.result==='correct'?'<p class="success">Correct answer! Congratulations on advancing.</p>':'')+'<div class="status">Waiting for '+esc(s.levels[p.level])+' · Cycle '+p.cycle+'</div></div>';
 else {const q=s.question,open=s.phase==='open',choices=q?.options||[], locked=p.answer!==null;
 inside='<div class="panel phone-question"><div class="eyebrow">'+esc(s.levels[s.level])+' · '+phaseLabel[s.phase]+'</div>'+'<h3>Lifelines</h3><div class="life">'+[['fifty','50:50'],['plagiarize','Plagiarize'],['survey','Survey']].map(([k,l])=>'<button class="'+(p.used[k]?'used':'')+'" data-life="'+k+'" '+(!open||locked||p.used[k]||(k==='plagiarize'&&!p.hostAvailable)?'disabled':'')+'>'+l+'</button>').join('')+'</div>'+(q?.question?phoneTimer(s)+'<h2>'+esc(q.question)+'</h2>':'')+'<div class="player-options">'+choices.map((o,i)=>'<button class="choice '+(p.hidden.includes(i)&&!locked?'hidden ':'')+(p.answer===i?'selected':'')+'" data-answer="'+i+'" '+(!open||locked||p.hidden.includes(i)?'disabled':'')+'><span class="letter">'+String.fromCharCode(65+i)+':</span>'+esc(o)+'</button>').join('')+'</div>'+(locked?'<div class="status">Answer locked. Waiting for the automatic reveal.</div>':s.phase==='reading'?'<div class="status">The timer starts after the narration.</div>':'')+(p.poll?surveyChart(p.poll):'')+'</div>';
 }
 render('<div class="shell">'+brand()+inside+'<button class="leave-game" data-action="leave">Leave game</button>'+(!['active','queued'].includes(p.status)?professorEntry:'')+'</div>'+(p.status==='active'?confirmation(s,p.answer,'player'):(pendingAnswer=null,'')));
}
function home(){render('<div class="home"><div class="panel">'+brand()+'<div class="eyebrow">UTSC · Biology Winter Expo</div><h1>Can you take Dr. Brown’s job?</h1><p>UTSC is looking for a new Teaching Stream Biology Professor to replace Dr. Jason Brown. Will it be you?</p><small>Fictional Winter Expo challenge</small><a class="button primary" href="/play">Join as contestant</a><a class="button" href="/stage">Stage display</a><a class="button" href="/professor">Join as Prof. Brown</a></div></div>')}
async function poll(){const seq=++requestSerial;try{const r=await fetch('/api/state',{headers:headers(),cache:'no-store'});if(!r.ok)throw new Error('Unable to connect');const s=await r.json();if(seq<latestApplied||busy||(state&&s.serverTime<state.serverTime))return;latestApplied=seq;state=s;clockOffset=s.serverTime-Date.now();updateCountdown();if(mode==='stage')stage(s);else if(mode==='professor'){if(credential&&s.professor)professor(s);else login()}else if(mode==='play')play(s);updateCountdown()}catch(e){if(!state)toast(e.message)}}
async function resize(file){if(!file)return ''; const bitmap=await createImageBitmap(file);const cv=document.createElement('canvas');cv.width=cv.height=256;const size=Math.min(bitmap.width,bitmap.height);cv.getContext('2d').drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,256,256);bitmap.close();return cv.toDataURL('image/jpeg',.78)}
document.addEventListener('change',async e=>{try{if(e.target.id==='selfie'){photo=await resize(e.target.files[0]);const preview=$('#photo-preview');preview.src=photo;preview.hidden=!photo}}catch(e){toast(e.message)}});
document.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;try{const d=new FormData(e.target);if(e.target.id==='login'){setToken((await api('login',{pin:d.get('pin'),role:'professor'})).token)}if(e.target.id==='join'){setToken((await api('join',{name:d.get('name'),photo})).token)}if(e.target.id==='sign')await api('sign',{signature:d.get('signature')});}catch(e){toast(e.message)}finally{busy=false;await poll()}});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled||busy)return;const d=b.dataset;if(Object.hasOwn(d,'stageAudio')){
  if(audioStarting)return;
  if(audioEnabled()&&state?.stageAuthorized){wantsAudio=false;muteAudio();clearVoice();lastNarration='';await poll()}
  else await activateStageAudio(true);
  return
 }if(!d.action&&d.answer===undefined&&d.hostAnswer===undefined&&!d.life)return;
 if(d.answer!==undefined||d.hostAnswer!==undefined){
  if(state?.phase!=='open')return;
  pendingAnswer={id:state.question.id,index:Number(d.answer??d.hostAnswer),role:d.hostAnswer!==undefined?'professor':'player'};
  refreshPhone();return
 }
 if(d.action==='cancel-answer'){pendingAnswer=null;refreshPhone();return}
 if(d.action==='confirm-answer'){
  const choice=pendingAnswer;pendingAnswer=null;
  if(!choice||state?.phase!=='open'||choice.id!==state.question?.id){refreshPhone();return}
  busy=true;b.disabled=true;try{await api(choice.role==='professor'?'hostAnswer':'answer',{index:choice.index,questionId:choice.id})}catch(e){toast(e.message)}finally{busy=false;lastMarkup='';await poll()}return
 }if(d.action==='print'){window.print();return}if(d.action==='logout'){localStorage.removeItem(key);credential='';login();return}busy=true;b.disabled=true;try{if(d.answer!==undefined){await api('answer',{index:Number(d.answer),questionId:state.question.id})}else if(d.hostAnswer!==undefined)await api('hostAnswer',{index:Number(d.hostAnswer),questionId:state.question.id});else if(d.life){if(d.life==='plagiarize'&&!confirm('Copy and lock the professor’s answer?'))return;await api('lifeline',{kind:d.life,questionId:state.question.id})}else if(d.action){if(d.action==='leave'){await api('leave');localStorage.removeItem(key);credential='';}else await api(d.action);}}catch(e){toast(e.message)}finally{busy=false;lastMarkup='';await poll()}});
if(mode==='home')home();else{
 if(mode==='stage'){
  primeMusic();
  poll().then(()=>activateStageAudio());
  // If autoplay is blocked, the first ordinary interaction on an authorized
  // stage unlocks sound. An explicit mute is respected until re-enabled.
  document.addEventListener('click',e=>{
   if(e.target.closest('[data-stage-audio]')||!wantsAudio||audioEnabled()||!state?.stageAuthorized||audioStarting)return;
   activateStageAudio();
  });
 }else poll();
 setInterval(poll,550);setInterval(updateCountdown,100)
}
