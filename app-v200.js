
"use strict";
(()=>{
const app=document.getElementById("app");
const S={
 data:{},lang:localStorage.getItem("ll2.lang")||"Español",level:localStorage.getItem("ll2.level")||"A1",
 unit:null,session:[],pos:0,given:null,words:[],recorder:null,chunks:[],mode:"lesson"
};
const files={
 index:"lesson_index_v200.json",mobile:"mobile_activities_v140.json",teach:"teaching_blocks_pro_1_0.json"
};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const simp=s=>String(s??"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[¿?¡!.,;:]/g,"").replace(/\s+/g," ");
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch{return d}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const stat=()=>read("ll2.stats",{xp:0,hearts:5,streak:0,lastDay:null,lessons:0});
function saveStat(x){write("ll2.stats",x)}
async function load(k){if(S.data[k])return S.data[k];const r=await fetch("./data/"+files[k]);if(!r.ok)throw new Error("Falta "+files[k]);return S.data[k]=await r.json()}
function top(title,back=false){
 return `<div class="top">${back?`<button data-action="back">←</button>`:""}<h1>${esc(title)}</h1><div class="xpbar">${statsMini()}</div></div>`;
}
function statsMini(){const s=stat();return `<span class="heart">♥ ${s.hearts}</span><span class="xp">★ ${s.xp}</span><span class="streak">🔥 ${s.streak}</span>`}
function unitKey(u=S.unit){return `ll2.unit.${S.lang}.${S.level}.${u}`}
function unitProg(u=S.unit){return read(unitKey(u),{best:0,completed:0,seen:0})}
function saveUnit(p,u=S.unit){write(unitKey(u),p)}
function todayKey(){return new Date().toISOString().slice(0,10)}
function touchStreak(){
 const s=stat(),today=todayKey();
 if(s.lastDay!==today){
   if(s.lastDay){
     const d=(new Date(today)-new Date(s.lastDay))/86400000;
     s.streak=d<=1?s.streak+1:1;
   }else s.streak=1;
   s.lastDay=today; saveStat(s);
 }
}
function awardXP(n){const s=stat();s.xp+=n;saveStat(s)}
function loseHeart(){const s=stat();s.hearts=Math.max(0,s.hearts-1);saveStat(s)}
function restoreHeart(){const s=stat();s.hearts=Math.min(5,s.hearts+1);saveStat(s)}
function addMistake(x,g){
 let a=read("ll2.mistakes",[]),id=[S.lang,S.level,S.unit,x.prompt,x.answer].join("|"),m=a.find(v=>v.id===id);
 if(m){m.count++;m.last=Date.now();m.given=g}else a.push({id,lang:S.lang,level:S.level,unit:S.unit,prompt:x.prompt,answer:x.answer,given:g,count:1,last:Date.now()});
 write("ll2.mistakes",a);
}
async function home(){
 touchStreak();
 app.innerHTML=top("Language Learning PRO")+`
 <section class="card hero"><div class="badge">PRO 2.0 · MICROAPRENDIZAGEM</div><h2>Aprende. Pratica. Revê. Avança.</h2>
 <p class="muted">Sessões curtas, feedback imediato e revisão adaptativa.</p></section>
 <div class="grid2">
   <button class="primary" data-action="lang" data-value="Español">🇪🇸 Español</button>
   <button class="primary" data-action="lang" data-value="English">🇬🇧 English</button>
 </div>
 <section class="card"><div class="grid3">
  <div><div class="stat">${stat().xp}</div><div class="tiny">XP</div></div>
  <div><div class="stat">${stat().streak}</div><div class="tiny">dias seguidos</div></div>
  <div><div class="stat">${stat().lessons}</div><div class="tiny">lições</div></div>
 </div></section>
 <div class="grid2"><button data-action="continue">▶ Continuar</button><button data-action="daily">⚡ Sessão diária</button></div>`;
}
async function chooseLevel(){
 app.innerHTML=top(S.lang,true)+`<section class="card"><div class="badge">NÍVEL</div><h2>Escolhe o teu nível</h2>
 <div class="grid3">${["A1","A2","B1","B2","C1","C2"].map(l=>`<button data-action="level" data-value="${l}">${l}</button>`).join("")}</div></section>`;
}
async function path(){
 await load("index");
 const units=S.data.index.languages[S.lang][S.level]||[];
 let firstOpen=0;
 for(let i=0;i<units.length;i++){if(unitProg(units[i].title).completed>0)firstOpen=i+1}
 firstOpen=Math.min(firstOpen,units.length-1);
 app.innerHTML=top(`${S.lang} · ${S.level}`)+`<section class="card"><div class="badge">PERCURSO</div><h2>Unidades</h2><div class="path">${
 units.map((u,i)=>{
   const p=unitProg(u.title),done=p.completed>0,current=i===firstOpen,locked=i>firstOpen;
   return `<div class="path-node">
    <div class="path-dot ${done?"done":current?"current":"locked"}">${done?"✓":i+1}</div>
    <div class="path-body"><b>${esc(u.title)}</b><small>${p.completed?`Concluída · melhor ${p.best}%`:(locked?"Bloqueada":"Pronta para começar")}</small></div>
    <button data-action="unit" data-unit="${esc(u.title)}" ${locked?"disabled":""}>${done?"Rever":"Começar"}</button>
   </div>`;
 }).join("")}</div></section>`;
}
async function unitIntro(title){
 S.unit=title;
 await load("teach");
 const t=(S.data.teach.languages[S.lang][S.level]||[]).find(x=>x.title===title);
 const chunks=(t?.chunks||[]).slice(0,8);
 app.innerHTML=top(`${S.level} · ${title}`,true)+`<section class="card">
 <div class="badge">ANTES DA LIÇÃO</div><h2>${esc(title)}</h2>
 <p>${esc(t?.can_do||"Objetivo comunicativo da unidade.")}</p>
 ${chunks.length?`<div class="wordbank">${chunks.map(x=>`<span class="chip">${esc(x)}</span>`).join("")}</div>`:""}
 </section>
 <div class="grid2"><button data-action="listen-preview">🔊 Ouvir exemplo</button><button data-action="start-lesson" class="primary">Começar lição</button></div>`;
}
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
async function startLesson(unit=S.unit,mode="lesson"){
 await load("mobile");S.unit=unit;S.mode=mode;
 let pool=[...(S.data.mobile.languages[S.lang][unit]||[])];
 if(!pool.length){app.innerHTML=top(unit,true)+`<div class="card">Sem atividades nesta unidade.</div>`;return}
 // Prioritise variety by kind.
 const kinds=["choice","listen_choice","tap_words","dictation","speak","short","fix"];
 let chosen=[];
 for(const k of kinds){const xs=shuffle(pool.filter(x=>x.kind===k));if(xs.length)chosen.push(xs[0])}
 const rest=shuffle(pool.filter(x=>!chosen.includes(x)));
 chosen=shuffle([...chosen,...rest]).slice(0,10);
 S.session=chosen;S.pos=0;S.given=null;S.words=[];
 renderQuestion();
}
function renderQuestion(){
 const x=S.session[S.pos];if(!x)return finishLesson();
 S.given=null;S.words=[];
 const pct=Math.round(S.pos/S.session.length*100);
 let body="";
 if(x.passage)body+=`<div class="card"><div class="badge">TEXTO</div><p>${esc(x.passage)}</p></div>`;
 if(x.audio_text)body+=`<button class="primary" data-action="speak-audio">🔊 Ouvir</button>`;
 if(["choice","listen_choice"].includes(x.kind)&&x.options?.length){
   body+=x.options.map((o,i)=>`<button class="choice" data-action="choose" data-index="${i}" data-value="${encodeURIComponent(o)}">${esc(o)}</button>`).join("");
 }else if(x.kind==="tap_words"&&x.answer){
   const words=shuffle(String(x.answer).split(/\s+/));
   body+=`<div id="answerline" class="answerline"></div><div class="wordbank">${words.map((w,i)=>`<button class="chip" data-action="word" data-index="${i}" data-value="${encodeURIComponent(w)}">${esc(w)}</button>`).join("")}</div>`;
 }else if(x.kind==="speak"){
   body+=`<button class="primary" data-action="record">🎙 Começar a falar</button><button data-action="stop-record">⏹ Terminar</button><div id="recording"></div>`;
 }else{
   body+=`<textarea id="answerText" placeholder="${S.lang==="Español"?"Escribe tu respuesta…":"Write your answer…"}"></textarea>`;
 }
 app.innerHTML=top(S.unit,true)+`<div class="lesson-wrap"><div class="lesson-head"><div class="progress"><div style="width:${pct}%"></div></div><b>${S.pos+1}/${S.session.length}</b></div>
 <section class="card qcard"><div class="badge">${kindLabel(x.kind)}</div><div class="qprompt">${esc(x.prompt||"Responde.")}</div>${body}<div id="feedback"></div></section>
 <div class="actionbar"><button data-action="skip">Saltar</button>${x.audio_text?`<button data-action="repeat">🔊 Repetir</button>`:"<span></span>"}<button class="primary wide" data-action="check">Verificar</button></div></div>`;
}
function kindLabel(k){return ({choice:"ESCOLHE",listen_choice:"OUVE E ESCOLHE",tap_words:"ORDENA",dictation:"DITADO",speak:"FALA",short:"ESCREVE",fix:"CORRIGE"})[k]||"PRÁTICA"}
function check(){
 const x=S.session[S.pos],fb=document.getElementById("feedback");
 let g=S.given;const t=document.getElementById("answerText");if(!g&&t)g=t.value;
 if(x.kind==="speak"){
   if(!S.given){fb.innerHTML=`<div class="feedback no">Grava primeiro a tua resposta.</div>`;return}
   awardXP(5);fb.innerHTML=`<div class="feedback ok">✓ Resposta oral concluída · +5 XP</div><button class="primary" data-action="next">Continuar →</button>`;return;
 }
 if(!String(g||"").trim()){fb.innerHTML=`<div class="feedback no">Responde primeiro.</div>`;return}
 if(x.answer===null||x.answer===undefined||String(x.answer)===""){
   const txt=String(g).trim(),random=!/[aeiouáéíóúüAEIOU]/.test(txt)||txt.length<3;
   if(random){fb.innerHTML=`<div class="feedback no">A resposta não parece válida. Tenta uma frase natural.</div>`;return}
   awardXP(5);fb.innerHTML=`<div class="feedback ok">✓ Resposta registada · +5 XP</div>${x.model_answer?`<div class="feedback">Exemplo: ${esc(x.model_answer)}</div>`:""}<button class="primary" data-action="next">Continuar →</button>`;return;
 }
 const accepted=(x.accepted_answers?.length?x.accepted_answers:[x.answer]).map(simp),sg=simp(g);
 const ok=accepted.includes(sg)||accepted.some(a=>a.length>4&&(sg.includes(a)||a.includes(sg)));
 if(ok){awardXP(10);fb.innerHTML=`<div class="feedback ok">✓ Muito bem! · +10 XP</div><button class="primary" data-action="next">Continuar →</button>`}
 else{loseHeart();addMistake(x,g);fb.innerHTML=`<div class="feedback no">✗ Resposta: ${esc(x.answer)}</div><button class="primary" data-action="next">Continuar →</button>`}
}
function next(){S.pos++;renderQuestion()}
function finishLesson(){
 const p=unitProg(),before=p.completed;p.completed++;p.seen+=S.session.length;
 const s=stat();s.lessons++;if(s.hearts===0)s.hearts=3;saveStat(s);
 // Session accuracy estimate from mistakes in current unit is deliberately simple.
 p.best=Math.max(p.best,70);saveUnit(p);
 app.innerHTML=top("Lição concluída")+`<section class="card hero"><div class="badge">CONCLUÍDA</div><h2>Boa sessão!</h2><div class="grid3">
 <div><div class="stat">+${S.session.length*5}</div><div class="tiny">XP base</div></div>
 <div><div class="stat">${stat().hearts}</div><div class="tiny">corações</div></div>
 <div><div class="stat">${stat().streak}</div><div class="tiny">sequência</div></div>
 </div></section><div class="grid2"><button data-action="path">Voltar ao percurso</button><button class="primary" data-action="review">Rever erros</button></div>`;
}
async function review(){
 const m=read("ll2.mistakes",[]).filter(x=>x.lang===S.lang).sort((a,b)=>b.count-a.count);
 app.innerHTML=top("Revisão adaptativa")+`<section class="card"><div class="badge">ERROS A REVER</div><h2>${m.length?m.length:"Nenhum"} itens</h2>
 ${m.slice(0,20).map(x=>`<div style="padding:12px 0;border-bottom:1px solid var(--line)"><b>${esc(x.prompt)}</b><div class="tiny">Resposta esperada: ${esc(x.answer)}</div></div>`).join("")||"<p>Sem erros pendentes.</p>"}</section>
 ${m.length?`<button class="primary" data-action="review-session">Começar revisão</button>`:""}`;
}
async function reviewSession(){
 await load("mobile");
 const mistakes=read("ll2.mistakes",[]).filter(x=>x.lang===S.lang);
 if(!mistakes.length)return review();
 let items=[];
 for(const m of mistakes.slice(0,10)){
   const pool=S.data.mobile.languages[m.lang]?.[m.unit]||[];
   const hit=pool.find(x=>x.prompt===m.prompt)||pool.find(x=>String(x.answer)===String(m.answer));
   if(hit)items.push(hit);
 }
 if(!items.length)return review();
 S.unit=mistakes[0].unit;S.session=items;S.pos=0;S.mode="review";renderQuestion();
}
async function daily(){
 await load("index");
 const units=S.data.index.languages[S.lang][S.level]||[];
 const open=units.filter((u,i)=>i===0||unitProg(units[i-1].title).completed>0);
 const u=open[Math.max(0,open.length-1)]||units[0];
 if(!u)return path();S.unit=u.title;startLesson(u.title,"daily");
}
async function practice(){daily()}
async function profile(){
 const s=stat();
 app.innerHTML=top("Perfil")+`<section class="card"><div class="badge">ESTATÍSTICAS</div><div class="grid3">
 <div><div class="stat">${s.xp}</div><div class="tiny">XP</div></div><div><div class="stat">${s.streak}</div><div class="tiny">sequência</div></div><div><div class="stat">${s.lessons}</div><div class="tiny">lições</div></div></div></section>
 <section class="card"><b>${esc(S.lang)} · ${esc(S.level)}</b><p class="muted">O progresso fica guardado neste dispositivo.</p><button data-action="reset-hearts">Restaurar corações</button></section>`;
}
function continueLast(){path()}
function speakText(text){
 if(!("speechSynthesis"in window))return alert("Voz indisponível.");
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=S.lang==="Español"?"es-ES":"en-GB";u.rate=S.level==="A1"?.88:1;speechSynthesis.speak(u);
}
async function startRec(){
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});S.chunks=[];S.recorder=new MediaRecorder(stream);
  S.recorder.ondataavailable=e=>{if(e.data.size)S.chunks.push(e.data)};
  S.recorder.onstop=()=>{const blob=new Blob(S.chunks,{type:S.recorder.mimeType||"audio/webm"}),url=URL.createObjectURL(blob);S.given="[gravação]";const r=document.getElementById("recording");if(r)r.innerHTML=`<audio controls src="${url}"></audio>`;stream.getTracks().forEach(t=>t.stop())};
  S.recorder.start();
 }catch(e){alert("Não foi possível usar o microfone.")}
}
function stopRec(){if(S.recorder&&S.recorder.state!=="inactive")S.recorder.stop()}
function back(){history.length>1?history.back():home()}

document.addEventListener("click",async e=>{
 const b=e.target.closest("[data-action],[data-nav]");if(!b)return;
 const a=b.dataset.action||b.dataset.nav;
 try{
 switch(a){
  case"home":return home();case"path":return path();case"practice":return practice();case"review":return review();case"profile":return profile();
  case"back":return back();case"lang":S.lang=b.dataset.value;localStorage.setItem("ll2.lang",S.lang);return chooseLevel();
  case"level":S.level=b.dataset.value;localStorage.setItem("ll2.level",S.level);return path();
  case"unit":return unitIntro(b.dataset.unit);case"start-lesson":return startLesson();
  case"continue":return continueLast();case"daily":return daily();case"review-session":return reviewSession();
  case"choose":S.given=decodeURIComponent(b.dataset.value);document.querySelectorAll(".choice").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");return;
  case"word":S.words.push(decodeURIComponent(b.dataset.value));S.given=S.words.join(" ");b.disabled=true;document.getElementById("answerline").innerHTML=S.words.map(w=>`<span class="chip">${esc(w)}</span>`).join("");return;
  case"check":return check();case"next":return next();case"skip":return next();
  case"repeat":case"speak-audio":return speakText(S.session[S.pos]?.audio_text||"");
  case"listen-preview":return speakText(S.unit||"");
  case"record":return startRec();case"stop-record":return stopRec();
  case"reset-hearts":restoreHeart();return profile();
 }
 }catch(err){console.error(err);app.innerHTML=top("Erro")+`<section class="card"><h2>Ocorreu um erro</h2><pre style="white-space:pre-wrap">${esc(err.stack||err.message||err)}</pre><button data-action="home">Voltar ao início</button></section>`}
});

if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw-v200.js",{updateViaCache:"none"}).catch(()=>{});
home();
})();
