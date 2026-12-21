/* Salesperson tablet: the guest sheet. Several guests at once, a coach for the next move, every answer collected,
   a visit replay when they leave, and "My numbers" so each visit teaches the next one. Names only. */
'use strict';
/* The tablet lock: while a customer has the iPad (their questions, or the numbers reveal) there is no visible way back to the sheet.
   Staff hold the logo 2 seconds and type the tablet unlock code (Admin). Back and reload keep them on the customer screen. */
const LOCK=(()=>{try{return JSON.parse(sessionStorage.getItem('ftkLock')||'null')||{}}catch(e){return {}}})();
let gSel=null,gNew=false,gView=location.hash==='#numbers'?'nums':'guests',gLeave=false,gRP=null,gGM=+LOCK.gm||0,gNF={src:'fresh'},gExp=null,gPK=null,gPS=+LOCK.ps||0,gPSr=+LOCK.r||0,gPSel=-1,gPSdone=0;
const gOpenSec=new Set();
/* the fast lane's questions, most useful first (field keys from guest-coach.js) */
const FASTQ=['here','bbwhy','kind','for','hastrade','pay','mor','who','today','tf'];
/* inside the Showtime wall (#follow) the tablet follows whoever greeted the newest guest */
const FOLLOW=()=>/follow/.test(location.hash)&&demoOn();
const ME=()=>{if(FOLLOW()){const g=gLot().sort((a,b)=>b.at-a.at)[0];return g?g.sp:(S.sp[0]||{}).n||''}return S.sp.some(x=>x.n===P.spme)?P.spme:''};
const TICON={hot:'🔥',warm:'☀️',cold:'❄️'};
const DKA={way:['On the way to you','is on the way'],nums:['Send the numbers','wants the numbers sent'],hold:['Hold them, I’m coming','says hold them, they’re coming'],check:['Still with them?','checked in: update the sheet, or tap They left']};
const fmin=m=>m<60?m+'m':Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m';
const myLot=me=>gLot().filter(g=>g.sp===me).sort((a,b)=>a.at-b.at);

function guests(){
  const el=$('gv'),me=ME();
  if(!me){if(el.dataset.h!=='pick'){el.dataset.h='pick';const sorted=S.sp.map(x=>x.n).sort((a,b)=>a.localeCompare(b));
    el.innerHTML=`<div class="gs"><header class="gsh"><div class="who"><div class="logo"><img src="${LOGO}" alt="Impex Auto Sales" style="height:26px"></div><span class="n"><b>Guest sheet</b><span>Pick your name once. This device remembers it.</span></span></div></header><main class="gsm"><label for="gme" style="margin-top:0">I am</label><select id="gme"><option value="">Pick your name</option>${sorted.map(n=>`<option>${esc(n)}</option>`).join('')}</select></main></div>`;
    $('gme').onchange=()=>{P.spme=$('gme').value;saveP();render()}}return}
  if(el.dataset.h!=='main'){el.dataset.h='main';el.innerHTML=`<div class="gs"><header class="gsh" id="gh"></header><main class="gsm"><div id="ggong"></div><div class="gsw" id="gsw"></div><div id="gbody"></div></main></div><div id="grp"></div><div id="ggm"></div><div id="gprop"></div><input type="file" id="ppfile" accept="image/*,application/pdf" hidden>`;wire()}
  head(me);exPending(me);
  if(gView==='nums'&&(gGM||gPS))gView='guests';
  if(gView==='nums'){put1('gsw','');put1('ggong','');nums(me);return}
  gongs(me);switcher(me);body(me);replay();guestMode();propView();pings(me);lockSync();
}
const put1=(id,h)=>{const e=$(id);if(e&&e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h;return true}return false};
const typing=root=>{const a=document.activeElement;return root&&root.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)};

function head(me){const lot=myLot(me),r=S.sp.find(x=>x.n===me)||{u:0},rk=rankMap()[me]||'',today=gAll().filter(g=>g.sp===me).map(gRow).concat(S.gx.filter(x=>x.sp===me)),fin=today.filter(g=>g.st==='fin'||g.left==='fin').length;
  put1('gh',`<div class="who"><span class="av on" style="background:#7fb8ff">${esc(ini(me))}</span><span class="n"><b>${esc(me)}</b><span>${lot.length} on the lot · ${fin} to finance today · ${fu(r.u)} units${rk?' · #'+rk:''}</span></span>${liveDot()}</div>${gView==='nums'?'<span class="cap" style="color:var(--yel)">My numbers · this month · only you and your managers see this</span>':''}`)}

/* the gong: deliveries waiting for this salesperson to ring them */
function gongs(me){const L=myGongs(me);put1('ggong',L.map(q=>{const e=q.e||{},left=S.gong==='both'?Math.max(0,3-mins(now()-q.at)):0;
  return `<button type="button" class="gongbtn" data-ring="${q.id}"><span class="mg3"><span class="mgong"><i></i></span><span class="mallet"></span></span><span class="gtx"><b>${e.c?esc(e.c)+' rings the gong':'Their gong'}</b><span>Tap when they ring it · ${esc(e.car||'Delivered')}${q.sp2?' · split with '+esc(first(q.sp===me?q.sp2:q.sp)):''}${S.gong==='both'?` · rings itself in ${left} min`:''}</span></span></button>`}).join(''))}

function switcher(me){const L=myLot(me),t=now(),X=exOpen(me);if(gExp&&!(S.ex[gExp]&&!S.ex[gExp].arr&&!S.ex[gExp].ns))gExp=null;if(gSel&&!(S.g[gSel]&&S.g[gSel].st==='lot'&&S.g[gSel].sp===me))gSel=null;if(!gSel&&!gNew&&!gExp&&L.length)gSel=L[L.length-1].id;
  put1('gsw',L.map(g=>{const w=gWaits(g),dk=(g.ask&&g.ask.ok)||g.dk,b=heatBand(gHeatScore(g).s);
    return `<button type="button" class="gchip t-${b}" data-sel="${g.id}" aria-current="${g.id===gSel&&!gNew}"><b>${g.src==='back'?'↺ ':''}${esc(g.fn?short(gName(g)):'New guest')}${dk?' <span class="dot">●</span>':''}${ppUnseen(g).length?' <span class="ppdot" title="Numbers are in">💲</span>':''}</b><small class="${w.some(x=>x.late)?'late':''}">${w.length?esc(w[0].l)+' '+fmin(mins(w[0].m)):esc(gCur(g).l)} · ${fmin(mins(t-g.at))}</small></button>`}).join('')
    +X.map(x=>`<button type="button" class="gchip exp${t-x.at>10*60000?' late':''}" data-exp="${x.id}" aria-current="${x.id===gExp}"><b>🕒 ${esc(short(exName(x)))}</b><small>${esc(exWhen(x))} · expected</small></button>`).join('')
    +`<button type="button" class="gchip add" data-new="1" aria-current="${gNew}">+ New guest</button>`)}

function body(me){const B=$('gbody');if(typing(B))return;let h;
  if(gNew)h=newForm();else if(gExp&&S.ex[gExp])h=expPanel(S.ex[gExp]);else if(gSel&&S.g[gSel])h=panel(S.g[gSel]);else h=empty(me);
  if(B.dataset.h===h)return;const y=scrollY;B.dataset.h=h;B.innerHTML=h;motion(B);scrollTo(0,y)}

function empty(me){const done=gAll().filter(g=>g.sp===me&&g.st!=='lot').sort((a,b)=>(b.end||b.up)-(a.end||a.up));
  return `<div class="gempty"><div class="road3d idle" aria-hidden="true"><div class="rd"><i></i></div></div><b>Nobody on the lot</b><span class="meta">Tap <b>+ New guest</b> when you say hello.</span></div>
  ${done.length?`<details class="card gdone" open><summary><b>Today</b><span class="meta">${done.length} finished · tap one to see its replay</span></summary>${done.map(g=>`<button type="button" class="rowk gd1" data-rp="${g.id}"><span><b>${esc(gName(g))}</b><br><span class="meta" style="font-size:12px">${g.st==='fin'?'Sent to finance':'Left · '+esc(GLEFT[g.left]||'')} · ${clock(g.end||g.up)}</span></span><span class="gsc num">${gScore(g)}/${CHK.length}</span></button>`).join('')}</details>`:''}`}

function newForm(){const pk=gNF.pk;return `<form class="card gnew" id="gnf" autocomplete="off"><div class="gnewh"><h3>New guest</h3><button type="button" class="ghost dcpaste" data-dcpaste="1">📋 Paste from DriveCentric</button></div>
  ${pk?`<div class="gban door dcban"><span class="dav">DC</span><b>Filled in from DriveCentric${gNF.exId?' · they were expected':''}</b>${pk.why?`<span class="meta">${esc(pk.why)}</span>`:''}</div>`:''}
  <div class="two"><div><label for="gfn">First name</label><input id="gfn" autocapitalize="words" required value="${esc(gNF.fn||'')}"></div><div><label for="gln">Last name</label><input id="gln" autocapitalize="words" value="${esc(gNF.ln||'')}"></div></div>
  <label>How did they come in?</label><div class="chips" id="gnsrc">${Object.entries(GSRC).map(([k,l])=>`<button type="button" data-nsrc="${k}" aria-pressed="${gNF.src===k}">${l}</button>`).join('')}</div>
  <label for="gqf0">Anything else? Say it all at once <span class="opt">(optional)</span></label><textarea id="gqf0" rows="2" placeholder="2022 CR-V stock 4471, trading a 2016 Civic 98k miles owes 6k, wants under $400/mo, wife decides too, hot">${esc(gNF.qf||'')}</textarea>
  <div class="meta" style="font-size:12px">Names only. Phone numbers and emails are dropped; they belong in DriveCentric.</div>
  <div class="two" style="margin-top:12px"><button type="button" class="ghost" data-cancel="1">Cancel</button><button class="go">Start the visit</button></div></form>`}

/* ===== an expected guest (appointment from DriveCentric) ===== */
function expPanel(x){const t=now(),v=x.sk&&IMAP.get(x.sk);
  return `<article class="card gexp" data-k="ex${x.id}"><span class="cap">Expected · from DriveCentric</span><h2>${esc(exName(x))}</h2>
    <span class="meta">${esc(srcLabel(x.src,x.bbf))} · ${new Date(x.at).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'})}${t-x.at>10*60000?` · <b style="color:var(--bad)">${esc(exWhen(x))}</b>`:''}</span>
    <dl class="dk3"><dt>Car</dt><dd>${v?esc(vname(v))+' · '+esc(x.sk):esc(x.ymm||x.sk||'Not set')}</dd>${x.tymm?`<dt>Trade</dt><dd>${esc(x.tymm)}</dd>`:''}${x.why?`<dt>Why</dt><dd>${esc(x.why)}</dd>`:''}</dl>
    <div class="two" style="margin-top:12px"><button type="button" class="ghost" data-exns="${x.id}">Didn’t show</button><button type="button" class="go" data-exarr="${x.id}">They’re here · start the visit</button></div></article>`}
/* a DriveCentric packet: open the New guest form filled in, or put them on the Expected list */
function exTake(p,me){if(!p)return false;
  if(p.mode==='proposal'){ptoast(ppTake(p));return true}
  if(p.mode==='scan'){scanTake(p);return true}
  if(p.mode==='expect'){exAdd(p,me);ptoast(`${exName(p)} is on the Expected list for ${clock(p.at)}.`);return true}
  /* already on the lot: open their card instead of a second new-guest form */
  {const here=Object.values(S.g).find(g=>g.st==='lot'&&ppKey(g.fn,g.ln)===ppKey(p.fn,p.ln));if(here){if(p.tp)gupd(here.id,x=>{x.tp=p.tp});gNew=false;gSel=here.id;$('gbody').dataset.h='';render();scrollTo({top:0});ptoast(`${gName(here)} is already on the lot with ${first(here.sp)}. Opened their card.`);return true}}
  gNew=true;gSel=null;gExp=null;gLeave=false;gNF={src:p.src,fn:p.fn,ln:p.ln,qf:p.qf,pk:p};if(document.activeElement)document.activeElement.blur();$('gbody').dataset.h='';render();scrollTo({top:0});ptoast('Filled in from DriveCentric. Check it and tap Start the visit.');return true}
function exFromList(x){return {src:x.src,fn:x.fn,ln:x.ln,qf:x.qf,exId:x.id,pk:{bbf:x.bbf,sk:x.sk,ymm:x.ymm,tymm:x.tymm,why:x.why,tp:x.tp||null}}}
/* the dialer sends packets from another tab; hold one until this device has picked its salesperson */
let gINV=0;
addEventListener('message',e=>{const d=e.data;if(!d||d.t!=='ftk-dc')return;
  /* the dialer's car list (DC Dialer v37): store it for every screen, once per send */
  if(d.mode==='inv'){try{e.source&&e.source.postMessage({t:'ftk-ack',k:d.k},'*')}catch(x){}if(gINV===d.k)return;gINV=d.k;invTakeDC(d.list).then(m=>{ptoast(m);render()}).catch(x=>ptoast('Couldn’t save the car list: '+(x&&x.message||x)));return}
  const p=exParse(d);if(!p)return;
  try{e.source&&e.source.postMessage({t:'ftk-ack',k:p.k},'*')}catch(x){}
  const id=p.mode+'|'+p.k+'|'+p.at+'|'+JSON.stringify(p.pr||'')+(p.file?'|'+p.fname+'|'+p.file.size:'');if(gPK&&gPK.id===id&&Date.now()-gPK.got<20000)return; // the dialer repeats until it hears back
  gPK=Object.assign(p,{id,got:Date.now(),done:0});if(typeof booted!=='undefined'&&booted)render()});
function exPending(me){if(!gPK||gPK.done||!me)return;gPK.done=1;exTake(gPK,me)}

/* ===== one guest ===== */
function panel(g){const t=now(),f=gF(g),nx=gNext(g),sc=gScore(g),hs=gHeatScore(g),b=heatBand(hs.s),tr=gTrend(g),w=gWaits(g),v=g.sk&&IMAP.get(g.sk);
  const ask=g.ask,dk=g.dk;
  const banner=ask&&!ask.ok?`<div class="gban wait"><b>${isYes(ask.s)?(ppCashYes(g)?'The desk is getting the paperwork ready':'The desk is getting finance ready'):'Desk called · '+esc(stepL(ask.s))}</b><span class="num">${fmin(mins(t-ask.at))}</span></div>`
    :dk?`<div class="gban door"><span class="dav">${esc(ini(dk.by))}</span><b>${esc(first(dk.by))} ${esc(DKA[dk.a][1])}</b><span class="num">${fmin(mins(t-dk.at))} ago</span><button type="button" class="x" data-dkok="1" aria-label="Got it">✓</button></div>`
    :ask&&ask.ok&&t-ask.at<15*60000?`<div class="gban door"><span class="dav">${esc(ini(ask.by))}</span><b>${esc(first(ask.by||'Desk'))} is on the way</b></div>`:'';
  /* the next step on the road */
  const ck=gK(g),nx1=VSTEPS.find((s,k)=>k>ck&&!gAt(g,s.id)),last=VSTEPS.length-1;
  const road=`<div class="road3d" aria-label="Visit: ${esc(VSTEPS[ck].l)}"><div class="rd"><i></i>${VSTEPS.map((s,k)=>`<span class="stp ${gAt(g,s.id)?'d':''} ${k===ck?'c':''} ${s.kind===1?'dk':''}" style="--x:${k/last}"></span>`).join('')}<span class="car3d" style="--x:${ck/last}"><i></i></span></div>
    <div class="rdl">${VSTEPS.map((s,k)=>`<span class="${k===ck?'c':''}">${esc(s.l)}</span>`).join('')}</div></div>`;
  const nextBtns=`<div class="gnext">${w.map(x=>`<button type="button" class="wbtn ${x.late?'late':''}" data-tx="${x.e}"><small>${esc(x.l)} · <b class="num">${fmin(mins(x.m))}</b>${x.late?' · check in':''}</small>${esc(waitDone(x.e))} · now</button>`).join('')}
    ${nx1?`<button type="button" class="go nbtn ${nx1.kind?'dk':''}" data-step="${nx1.id}">${esc(nx1.l)} · now${nx1.kind===1?'<small>Calls the desk</small>':nx1.kind===2?'<small>Tells the desk they said yes</small>':''}</button>`:''}</div>`;
  const ring=`<div class="ring3d" role="img" aria-label="Visit score ${sc} of ${CHK.length}">${CHK.map((c,k)=>`<i class="${c.done(g)?'on':''}" style="--a:${k/CHK.length}turn"></i>`).join('')}<b class="num">${sc}<small>/${CHK.length}</small></b></div>`;
  const coach=`<section class="coach2"><div class="cm"><span class="k">Next move</span><h3>${esc(nx.t)}</h3>${nx.i.ob?`<span class="ob">${esc(nx.i.ob)}</span>`:''}${nx.i.s?`<q>${esc(nx.i.s)}</q>`:`<span class="dir">${esc(nx.i.d)}</span>`}
      ${nx.i.y?`<details><summary>Why it works</summary><p>${esc(nx.i.y)}</p></details>`:''}
      ${nx.step&&!gAt(g,nx.step)?`<button type="button" class="cbtn" data-step="${nx.step}">${esc(stepL(nx.step))} · now</button>`:nx.sec?`<button type="button" class="cbtn ghost" data-goto="${nx.sec}">Fill it in</button>`:''}</div>
    <div class="cs">${ring}<details class="chk2"><summary>Checklist</summary><ul>${CHK.map(c=>`<li class="${c.done(g)?'ok':''}">${esc(c.l)}</li>`).join('')}</ul></details></div></section>`;
  const temp=`<div class="tsw t-${b}" role="radiogroup" aria-label="Your read">${['cold','warm','hot'].map(k=>`<button type="button" role="radio" aria-checked="${g.temp===k}" data-temp="${k}">${TICON[k]} ${TEMPL[k]}</button>`).join('')}</div>`;
  const secs=GSEC.map(s=>{const fl=s.f.filter(x=>gShown(g,x)),tips=TIPS[s.id]?TIPS[s.id](g):[],pk=s.peek(g);
    return `<details class="sec2" data-sec="${s.id}"${gOpenSec.has(s.id)?' open':''}><summary><h4>${esc(s.t)}</h4><span class="peek">${esc(pk||'')}</span>${pk?'<span class="okd">✓</span>':''}</summary><div class="sb">
      ${tips.length?`<div class="tip2"><span class="h">Say this</span>${tips.map(x=>`<div>${x.ob?`<b class="ob">${esc(x.ob)}</b> `:''}${x.s?`<q>${esc(x.s)}</q>`:`<span class="dir">${esc(x.d)}</span>`}${x.y?`<details><summary>Why</summary><p>${esc(x.y)}</p></details>`:''}</div>`).join('')}</div>`:''}
      ${fl.map(x=>field(g,x)).join('')}</div></details>`}).join('');
  /* the fast lane: the next few unanswered questions that matter most, one tap each. They drop off as they're answered */
  const fq=FASTQ.map(k=>GFLD[k]).filter(fl=>fl&&gShown(g,fl)&&!has(gGet(g,fl.k))&&!(fl.k==='mor'&&f.mo)&&!(fl.k==='kind'&&g.sk)).slice(0,3);
  const fast=fq.length?`<section class="fast" aria-label="Still need"><div class="fasth"><b>Still need</b><span class="meta">One tap each · the rest is below</span></div>${fq.map(fl=>field(g,fl)).join('')}</section>`:'';
  const notes=g.notes&&g.notes.length?`<div class="gnotes">${g.notes.slice(-3).map(n=>`<span><b>${clock(n.t)}</b> ${esc(n.x)}</span>`).join('')}</div>`:'';
  const leave=gLeave?`<div class="card gleave"><h3>They left</h3><label>Why?</label><div class="chips">${Object.entries(GLEFT).filter(([k])=>k!=='fin').map(([k,l])=>`<button type="button" data-lr="${k}" aria-pressed="${f._lr===k}">${l}</button>`).join('')}</div>
      <label>Follow up by</label><div class="chips">${['Call','Text','Email'].map(x=>`<button type="button" data-fu="${x}" aria-pressed="${f.fu===x}">${x}</button>`).join('')}</div>
      <label for="gappt">Coming back? Set the time <span class="opt">(optional)</span></label><input id="gappt" type="datetime-local" data-fld="appt" value="${esc(f.appt||'')}">
      <div class="two" style="margin-top:12px"><button type="button" class="ghost" data-leavex="1">Not yet</button><button type="button" class="go" data-leavego="1" ${f._lr?'':'disabled'}>Save and see the replay</button></div></div>`:'';
  const fromPhone=g.cfAt&&t-g.cfAt<10*60000?`<div class="gban door phn"><span class="dav">📱</span><b>${esc(g.fn||'They')} answered on their phone</b><span class="num">${fmin(mins(t-g.cfAt))} ago</span></div>`:'';
  return `<article class="gp" data-k="gp${g.id}" data-v="${ck}">
    <div class="gtop"><div><h2>${esc(gName(g)||'New guest')}</h2><span class="meta">${esc(GSRC[g.src]||'')}${gReason(g)?' · '+esc(gReason(g)):''}${v?' · '+esc(vname(v)):f.ymm?' · '+esc(f.ymm):''}</span></div><div class="gclock"><b class="num">${fmin(mins(t-g.at))}</b><small>on the lot</small></div></div>
    ${temp}<div class="heat t-${b}"><i style="width:${hs.s*10}%"></i><span>${b==='hot'?'Heating up':b==='warm'?'Warm':'Cooling'}${tr>0?' ↑':tr<0?' ↓':''}</span></div>
    ${propAlert(g)}${banner}${rqOpenN(g)?rqCard('g'+g.id):''}${fromPhone}${nextBtns}
    <div class="card sayit"><label for="gsay" style="margin-top:0">What did they say? <span class="opt">Type or dictate · fills the sheet and goes to the desk</span></label>${notes}<div class="gnote"><textarea id="gsay" rows="1" placeholder="Trading a 2016 Civic, owes 6k, wants under 400, wife decides" enterkeyhint="send" maxlength="240"></textarea><button type="button" class="go" data-say="1">Send</button></div></div>
    ${fast}${propCard(g)}${rqOpenN(g)?'':rqCard('g'+g.id)}${collectCard(g)}${coach}${road}
    <details class="tl2"><summary>Every step and time</summary><div class="gsteps">${VSTEPS.map((s,k)=>{const at=gAt(g,s.id);return k===0?'':`<button type="button" data-step="${s.id}" class="${at?'on':''}${s.kind===1?' dk':s.kind===2?' yes':''}" aria-pressed="${!!at}">${esc(s.l)}<small>${at?clock(at)+' · tap to undo':s.kind===1?'Calls the desk':s.kind===2?'Tells the desk':'Tap when it happens'}</small></button>`}).join('')}</div>
      <div class="tlist">${gTimeline(g).map(r=>`<span><b>${clock(r.t)}</b> ${esc(r.l)}</span>`).join('')}</div></details>
    <h3 class="gall">Everything else</h3>${secs}
    ${phoneCard(g)}
    <div class="gact"><button type="button" class="ghost" data-copy="1">${f.dc?'✓ Copied':'Copy for DriveCentric'}</button><button type="button" class="ghost" data-gm="1">Hand them the iPad</button><button type="button" class="ghost" data-leave="1">They left</button></div>
    ${leave}</article>`}

/* one question */
function field(g,fl,guest){const v=gGet(g,fl.k),lab=esc(guest&&fl.g?fl.g:fl.l),id=(guest?'gg_':'gf_')+fl.k;
  if(fl.c==='one'||fl.c==='many'){const arr=Array.isArray(v)?v:v?[v]:[],O=typeof fl.o==='function'?fl.o(g):fl.o;return `<div class="fld" data-fk="${fl.k}"><span class="lab">${lab}</span><div class="chips">${O.map(o=>`<button type="button" data-ch="${fl.k}" data-cv="${esc(o)}" aria-pressed="${arr.includes(o)}">${esc(o)}</button>`).join('')}</div></div>`}
  if(fl.c==='stock'){const veh=v&&IMAP.get(v);return `<div class="fld"><label for="${id}">${lab}</label><input id="${id}" data-fld="sk" value="${esc(v)}" autocapitalize="characters" spellcheck="false" list="ginv"><div class="veh${v&&!veh&&INV.length?' miss':''}">${veh?esc(vtxt(veh))+(veh.mi?' · '+(+veh.mi).toLocaleString()+' mi':'')+(veh.pr?' · $'+(+veh.pr).toLocaleString():''):v&&INV.length?'Not on the inventory list':''}</div></div>`}
  if(fl.c==='fit'){const F=invFit(g,guest?3:12),N=invFit.last,f=gF(g),seen=new Set((f.shown||[]).map(x=>String(x.x).split(' ')[0]));
    const row=({v,why})=>`<div class="fitrow"><div><b>${esc(vname(v))}</b><span class="meta">${esc(invLine(v))}${guest?'':' · '+esc(v.sk)}${+v.drop>0?' · <em class="fitdrop">price drop</em>':''}</span>${why.length?`<span class="fittags">${why.slice(0,4).map(t=>`<i class="on">${esc(t)}</i>`).join('')}</span>`:''}</div>
      ${guest?`<button type="button" class="ghost" data-fitsee="${esc(v.sk)}" aria-pressed="${seen.has(v.sk)}">${seen.has(v.sk)?'✓ Want to see':'I’d like to see it'}</button>`:`<div class="fitb"><button type="button" class="ghost" data-fitsee="${esc(v.sk)}" aria-pressed="${seen.has(v.sk)}">${seen.has(v.sk)?'✓ Shown':'Show them'}</button><button type="button" class="go" data-fit="${esc(v.sk)}">This one</button></div>`}</div>`;
    if(!F.length)return guest?'':`<div class="fld fit"><span class="lab">${lab}</span><span class="meta" style="font-size:13px">${invFit.last===0&&(has(f.kind)||has(f.mk)||has(f.must))?'Nothing on the lot matches all of that. Loosen one answer (brand or year) to see close matches.':'Tap what kind, what it’s for, or a brand, and matching cars from the lot show up here.'}</span></div>`;
    if(guest)return `<div class="fld fit"><span class="lab">We have ${N} on the lot that fit${N>3?'. Here are a few':''}</span>${F.map(row).join('')}</div>`;
    return `<div class="fld fit"><span class="lab">${N} on the lot fit</span>${F.slice(0,4).map(row).join('')}${F.length>4?`<details class="fitmore"><summary>See ${Math.min(N,12)-4} more${N>12?' (narrow it to see the rest)':''}</summary>${F.slice(4).map(row).join('')}</details>`:''}</div>`}
  if(fl.c==='shown'){const L=v||[];return `<div class="fld"><span class="lab">${lab}</span>${L.map((x,k)=>`<div class="shrow"><span>${esc(x.x)}</span><span class="pill ${x.r==='Loved it'?'pok':x.r==='Not it'?'pw':''}">${esc(x.r||'')}</span><button type="button" class="x" data-shx="${k}" aria-label="Remove ${esc(x.x)}">✕</button></div>`).join('')}
    <div class="shadd"><input id="gshx" placeholder="Stock # or model" list="ginv"><div class="chips">${['Loved it','It’s OK','Not it'].map(r=>`<button type="button" data-sh="${esc(r)}">${esc(r)}</button>`).join('')}</div></div></div>`}
  if(fl.c==='tg'){const tg=v;return tg?`<div class="fld"><span class="lab">${lab}</span>${tgCard(tg)}</div>`:`<div class="fld"><span class="lab">${lab}</span><span class="meta" style="font-size:13px">Not graded yet. Show them the QR below and they can grade it on their phone while you get the car.</span></div>`}
  if(fl.c==='capp'){const url=S.capUrl||'';return `<div class="fld capp"><span class="lab">${lab}</span>
    ${url?`<div class="cappw"><span class="qrimg cqr">${qrOf(url)}</span><div class="capb"><span class="meta" style="font-size:13px">They scan it with their phone camera, or you hand them the iPad.</span><a class="ghost" href="${esc(url)}" target="_blank" rel="noopener" data-capopen="1">Open on this iPad</a></div></div>`
      :'<span class="meta" style="font-size:13px">Add your credit application link in Admin > Store settings and a QR code shows up here.</span>'}
    <div class="chips">${[['Sent','Started it'],['Yes','Finished'],['No','Not today']].map(([k,l])=>`<button type="button" data-capp="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</div></div>`}
  if(fl.c==='area')return `<div class="fld"><label for="${id}">${lab}</label><textarea id="${id}" data-fld="${fl.k}" rows="2">${esc(v||'')}</textarea></div>`;
  return `<div class="fld"><label for="${id}">${lab}</label><input id="${id}" data-fld="${fl.k}" type="${fl.c==='dt'?'datetime-local':'text'}" value="${esc(v||'')}" placeholder="${guest?'':esc(fl.ph||'')}"></div>`}

/* ===== visit replay: what went well face up, what was missed face down until tapped ===== */
function replay(){const R=$('grp'),g=gRP&&S.g[gRP];if(!g){put1('grp','');return}if(R.dataset.h&&R.dataset.id==String(g.id))return;R.dataset.id=g.id;
  const ts=g.ts||{},tx=g.tx||{},end=g.end||now(),tm=(a,b,lim,l)=>a&&b?{l,m:mins(b-a),late:lim&&b-a>lim*60000,lim}:null;
  const times=[tm(g.at,ts.pick,15,'Hello to car picked'),tm(ts.drive,tx.tdBack,0,'Test drive'),tm(ts.trade,tx.apBack,15,'Appraisal wait'),tm(ts.nums,tx.pencil,10,'Desk wait'),{l:'Whole visit',m:mins(end-g.at)}].filter(Boolean);
  const G=gGrade(g),j=G.j,CL=gCoachLines(g,G),pl=gPlan(g);
  /* the whole visit, start to finish: before they came, on the lot, the desk, how it ended */
  const tp=j.tp,before=[g.src==='back'?'Be-back'+(j.bbf?' · first came in as '+(GSRC1[j.bbf]||'').toLowerCase():''):GSRC[g.src]||'',
    tp?`${tp.t||0} texts · ${tp.c||0} calls · ${tp.e||0} emails out · ${tp.r||0} replies${tp.age?' · lead '+tp.age+' days old':''}`:(g.src!=='fresh'?'No DriveCentric history came over (send them from the dialer next time)':''),
    j.appt?'Appointment · '+(j.early>=0?(j.early?j.early+' min early':'on time'):(-j.early)+' min late'):''].filter(Boolean);
  const lot=gTimeline(g).map(r=>clock(r.t)+' · '+r.l).concat([j.shown?j.shown+' car'+(j.shown>1?'s':'')+' shown':'',j.answers+' answers on the sheet',j.self?j.self+' things they did themselves':'',j.notes?j.notes+' notes to the desk':''].filter(Boolean));
  const desk=[j.calls+' desk call'+(j.calls===1?'':'s')+(j.ans!=null?' · answered in '+j.ans+' min avg':''),j.pencils?j.pencils+' pencil'+(j.pencils>1?'s':''):'No pencils',j.nos?'"Not yet" '+j.nos+'×'+(j.noWhy.length?': '+j.noWhy.join(', '):''):'',j.to?'Manager T.O.':'',j.objs.length?'Objections: '+j.objs.join(', '):''].filter(Boolean);
  const out=g.st==='fin'?'Said yes · sent to finance'+(g.sld?' · delivered':''):g.st==='gone'?'Left · '+(GLEFT[g.left]||''):'Still on the lot';
  const catH=Object.entries(G.cats).map(([c,[a,b]])=>`<div class="gcat"><span>${esc(c)}</span><i><i style="width:${Math.round(a/b*100)}%"></i></i><b class="num">${Math.round(a/b*100)}%</b></div>`).join('');
  const h=`<div class="rpbg"><div class="rp" role="dialog" aria-label="Visit replay"><button type="button" class="x rpx" data-rpx="1" aria-label="Close">✕</button>
    <span class="cap">Visit replay · the whole visit, graded</span><h2>${esc(gName(g))}</h2><span class="meta">${esc(out)} · ${fmin(mins(end-g.at))} on the lot</span>
    <div class="rptop"><div class="gletter g-${G.letter[0]}"><b>${G.letter}</b><small class="num">${G.pct}</small></div>
      <div style="flex:1;min-width:0"><div class="gcats">${catH}</div></div></div>
    ${CL.length?`<h3 class="rph">Your coach</h3><div class="gcoach">${CL.slice(0,4).map((x,k)=>`<div class="gcl ${x.k}" style="--i:${k}"><span class="ic" aria-hidden="true">${x.k==='win'?'💪':'🎯'}</span><span><b>${x.k==='win'?'Keep doing it: ':''}${esc(x.t)}</b><small>${esc(x.ev)}${x.s?' · '+esc(x.s):''}</small>${x.tip&&x.k==='miss'?`<em>${esc(x.tip)}</em>`:''}</span></div>`).join('')}</div>`:''}
    <h3 class="rph">Every point</h3><div class="hand">${G.items.map((c,k)=>`<button type="button" class="pcard ${c.ok?'up':'down'}" style="--i:${k}" ${c.ok?'':'data-flip="1"'} aria-label="${esc(c.l)}: ${c.ok?'done':'missed, tap to see what to say'}"><span class="fr"><b>${c.ok?'✓':''} ${esc(c.l)}</b><small>${esc(c.ev)}</small></span><span class="bk"><b>${esc(c.l)}</b><small>${esc(c.tip||c.ev)}</small></span></button>`).join('')}</div>
    <h3 class="rph">Start to finish</h3><div class="gjour">
      <div><span class="cap">Before they came</span>${before.map(x=>`<span>${esc(x)}</span>`).join('')||'<span class="meta">Walked in fresh</span>'}</div>
      <div><span class="cap">On the lot</span>${lot.map(x=>`<span>${esc(x)}</span>`).join('')}</div>
      <div><span class="cap">The desk</span>${desk.map(x=>`<span>${esc(x)}</span>`).join('')}</div>
      <div><span class="cap">How it ended</span><span>${esc(out)}</span>${j.fu||j.appt2?`<span>Next: ${esc(j.appt2?'back '+j.appt2.replace('T',' '):'follow up by '+j.fu.toLowerCase())}</span>`:''}</div></div>
    <h3 class="rph">Times</h3><div class="rpt">${times.map(x=>`<span class="${x.late?'late':''}"><b class="num">${fmin(x.m)}</b><small>${esc(x.l)}${x.lim?' · target '+x.lim+'m':''}</small></span>`).join('')}</div>
    ${pl?`<h3 class="rph">Follow-up plan</h3><ol class="plan2">${pl.map(p=>`<li><time>${esc(pdate(p.date))}</time><span><b>${esc(p.how)}</b> · ${esc(p.what)}</span></li>`).join('')}</ol>`:''}
    <div class="two" style="margin-top:14px"><button type="button" class="ghost" data-rpcopy="${g.id}">${gF(g).dc?'✓ Copied':'Copy for DriveCentric'}</button><button type="button" class="go" data-rpx="1">Done</button></div></div></div>`;
  R.dataset.h=h;R.innerHTML=h}

/* ===== the proposal: a card for the salesperson, a quiet reveal for the guest ===== */
/* the button that shows up when numbers come in and nobody has shown them yet */
function propAlert(g){const U=ppUnseen(g);if(!U.length)return '';const r=U.find(x=>x.chk===0)||U[0],chk=r.chk===0;
  if(chk)return `<button type="button" class="ppnew chk" data-propshow="${g.id}" data-pr="${r.id}" data-k="ppn${g.id}:${r.id}:c"><span class="ppnew1">💲 Numbers are in</span><span class="ppnew2">Read from ${r.scan&&r.scan.how==='pdf'?'the PDF':'the photo'}${r.veh?' · '+esc(r.veh):''}. Check them before ${esc(g.fn||'they')} sees them.</span><span class="ppnew3">Check →</span></button>`;
  return `<button type="button" class="ppnew" data-propshow="${g.id}" data-pr="${r.id}" data-k="ppn${g.id}:${r.id}"><span class="ppnew1">💲 Numbers are in</span><span class="ppnew2">${esc(ppLabel(r))}${r.veh?' · '+esc(r.veh):''}${U.length>1?' · +'+(U.length-1)+' more':''}</span><span class="ppnew3">Show ${esc(g.fn||'them')} →</span></button>`}
const PPSCANBTN=(g,more)=>`<button type="button" class="ghost ppscanb" data-ppscan="${g.id}">📷 Scan ${more?'another':'a'} proposal <span class="meta">photo or PDF</span></button>`;
/* What to collect: once they say yes (or came in as a done deal), the exact list for this deal,
   built from the same checklist finance and the sales phone use (CK in process.js). Ticks here carry into the deal when the desk sends it. */
function guestDeal(g){const f=gF(g);return {gid:g.id,t:f.pay==='Cash'||ppCashYes(g)?'cash':'finance',dl:'lot',dd:g.dd?1:0}}
function ppCashYes(g){const r=typeof ppLatest==='function'&&ppLatest(g);return !!(r&&(r.cash||ppPicked(r)&&ppPicked(r).cash))}
function collectCard(g){if(g.st!=='lot')return '';const yes=!!gAt(g,YES)||!!g.dd;
  if(!yes)return `<div class="ddrow"><button type="button" class="ghost" data-dd="1">Done deal? Skip to paperwork</button></div>`;
  const d=guestDeal(g),x=dealFacts(d),ck=g.ck0||{},its=CK.filter(c=>c.grp==='cust'&&c.own!=='f'&&!c.stip&&ckFits(d,c,x)),fin=CK.filter(c=>c.grp==='cust'&&c.own==='f'&&ckFits(d,c,x)),dn=its.filter(c=>ck[c.id]).length;
  return `<div class="card coll"><div class="hd"><h3>What to collect</h3><b class="num" style="color:${dn===its.length?'var(--ok)':'var(--yel)'}">${dn}/${its.length}</b></div>
    <span class="meta">${g.dd?'Done deal · ':''}${x.cash?'Cash':x.own?'Their own bank':'Financing with us'}${x.noTrade?'':' · trade-in'}${x.cosig?' · co-signer':''}${x.oos?' · out of state':''}</span>
    ${its.map(c=>`<button type="button" class="cit ${ck[c.id]?'on':''}" role="checkbox" aria-checked="${!!ck[c.id]}" data-ckk="${c.id}"><i>${ck[c.id]?'✓':''}</i>${esc(ckLabel(c.id,'lot',x))}</button>`).join('')}
    ${fin.length?`<span class="meta" style="font-size:12px">Finance collects: ${fin.map(c=>esc(ckLabel(c.id,'lot',x))).join(' · ')}</span>`:''}
    <span class="meta" style="font-size:12px">Look at the license and insurance card and tick them. Don’t photograph them into this sheet. ${g.dd?'<button type="button" class="lnk" data-dd="1">Not a done deal</button>':''}</span></div>`}
function propCard(g){const C=ppCars(g);if(!C.length)return `<div class="ppscanrow">${PPSCANBTN(g)}${SCANQ.busy===g.id?' <span class="meta">Reading…</span>':''}</div>`;const all=ppList(g),r0=C[0],n=r0.no,ob=n&&n.why&&n.why.length?PPNO.find(z=>z[0]===n.why[0]):null,tk=ob&&PLAY[ob[2]],yes=C.find(r=>r.pick);
  const line=r=>`<div class="pprl"><div><b>${C.length>1?esc(ppCarName(r))+' · ':''}${esc(ppLabel(r))}</b><span class="meta">${esc(ppState(r))} · ${clock(r.at)}</span></div><button type="button" class="ghost" data-propshow="${g.id}" data-pr="${r.id}">Show</button></div>`;
  return `<div class="card ppcard${yes?' picked':n?' notyet':''}" data-k="pp${g.id}" data-v="${all.length}|${yes?1:0}|${n?1:0}"><div><span class="cap">Numbers from DriveCentric${C.length>1?' · '+C.length+' cars':''}</span>
    <b>${yes?'🎉 They said yes to '+esc(ppOptTxt(ppPicked(yes)))+(C.length>1?' on the '+esc(ppCarName(yes)):''):n?'Not yet: '+esc(ppNoTxt(n)||'they want different numbers'):esc(ppLabel(r0))+(r0.veh?' · '+esc(r0.veh):'')}</b>
    <span class="meta">${yes?(ppPicked(yes).cash?'The desk is getting the paperwork ready. Stay with them.':'The desk is getting finance ready. Stay with them.'):n?`The desk was called for a T.O.${n.say?' · they said “'+esc(n.say)+'”':''}. The next pencil loads here by itself.`:r0.chk===0?'Read from '+(r0.scan&&r0.scan.how==='pdf'?'the PDF':'the photo')+'. Check the numbers before anyone shows them.':r0.prevNo?`Updated after they asked for ${esc(ppNoTxt(r0.prevNo))}.`:r0.shown?'Shown at '+clock(r0.shown)+'. No pick yet.':'Ready when you are.'}</span>
    ${tk&&!yes?`<div class="tip2"><span class="h">Say this</span><div><q>${esc(tk[0])}</q><details><summary>Why</summary><p>${esc(tk[1])}</p></details></div></div>`:''}
    ${C.length>1||all.length>1?C.map(line).join(''):''}
    ${all.length>C.length?`<details class="pphist"><summary>All pencils (${all.length})</summary>${all.slice().reverse().filter(r=>!C.includes(r)).map(line).join('')}</details>`:''}<div class="ppscanrow">${PPSCANBTN(g,1)}${SCANQ.busy===g.id?' <span class="meta">Reading…</span>':''}</div></div></div>`}
/* ===== reading a proposal photo or PDF (scan.js) ===== */
const SCANQ={q:Promise.resolve(),busy:0};
function scanTake(p){const g0=p.gid&&S.g[p.gid]||ppGuest(p.fn,p.ln);
  SCANQ.q=SCANQ.q.then(async()=>{SCANQ.busy=g0?g0.id:-1;render();const who=g0?g0.fn:p.fn;ptoast(`Reading ${who}’s proposal${p.fname?' ('+p.fname+')':''}…`);
    try{const r=await scanProposal(p.file,m=>{});
      if(!r.looks&&p.src!=='upload'){ptoast(`A file on ${who}’s profile didn’t look like a proposal, so it was skipped.`);return}
      const msg=ppTake({fn:p.fn||(g0&&g0.fn),ln:p.ln||(g0&&g0.ln),k:p.k,gid:g0&&g0.id,pr:Object.assign(r.pr,{scan:{name:p.fname||'',how:r.how}})});
      /* the file and the text it held (names, addresses, VINs) stay on this device only */
      if(ppLast)await scanKeep('g'+ppLast.gid+':'+ppLast.rid,p.file,r.raw);else await scanKeep('k:'+ppKey(p.fn||'',p.ln||'')+':'+(p.fname||''),p.file,r.raw);ptoast(r.looks?msg:`Couldn’t find numbers in that file. Open it and type them in.`)}
    catch(e){ptoast('Couldn’t read that file: '+(e&&e.message||e))}
    finally{SCANQ.busy=0;$('gbody')&&($('gbody').dataset.h='');render()}})}
/* staff check: the file next to the lines the scanner read, fixable before the guest sees anything */
function propCheck(g,p){const st=p.scan||{};return `<div class="gmv ppchk"><span class="cap">Staff only · ${esc(ppLabel(p))}</span><h1>Check ${esc(g.fn||'the')}’s numbers</h1>
  <p class="sub">Read from ${st.how==='pdf'?'the PDF':'the photo'}${st.name?' “'+esc(st.name)+'”':''}. Fix anything that’s off. ${esc(g.fn||'They')} won’t see any of this.</p>
  <div class="ppchk2"><div class="ppimg" id="ppimg" data-key="g${g.id}:${p.id}"><span class="meta">The file is on the device that read it.</span></div>
  <div><label for="pptx">One line each. Options as: $2,000 down · 72 mo · $412.33/mo</label><textarea id="pptx" rows="14">${esc(ppText(Object.assign({},p,{veh:p.veh,sk:p.sk})))}</textarea><div class="meta" id="ppprev">${esc(ppPrevTxt(p))}</div><div id="ppiss">${ppIssHtml(p)}</div></div></div>
  <div class="two"><button type="button" class="ghost" data-ppdel="1">Not a proposal · remove it</button><button type="button" class="ghost" data-ppsave="1">Save, show later</button></div>
  <button type="button" class="go ppgo" data-ppok="1">Looks right · show ${esc(g.fn||'them')}</button>
  <details class="pphist" id="pprawd" hidden><summary>What the scanner read</summary><pre class="ppraw" id="ppraw"></pre></details>
  <button type="button" class="ghost staff" data-propx="1">Back to the sheet</button></div>`}
const ppIssHtml=p=>{const I=ppIssues(p),d=p.deal||{};const tags=[d.trade?'Trade'+(d.tveh?': '+d.tveh:''):'Straight purchase',d.oos?'Out of state · no tax or tag':'NC deal · tax and tag'];
  return `<div class="ppdeal">${tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`+(I.length?`<ul class="ppiss">${I.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:`<p class="ppfine">✓ Everything adds up to the final price.</p>`)};
const ppPrevTxt=p=>`${p.opts.length} payment option${p.opts.length===1?'':'s'}${p.otd!=null?' · '+ppMoney(p.otd,p.otd%1!==0)+' out the door':''}${p.rows.length?' · '+p.rows.length+' price lines':''}${!p.opts.length&&!p.rows.length?' · nothing read yet: type the numbers in':''}`;
async function ppShowFile(){const el=$('ppimg');if(!el||el.dataset.done)return;el.dataset.done=1;const v=await scanGet(el.dataset.key);if(!v||!v.blob)return;const b=v.blob,u=URL.createObjectURL(b);if(v.raw&&$('ppraw')){$('ppraw').textContent=v.raw;$('pprawd').hidden=false}
  el.innerHTML=/pdf/i.test(b.type)?`<a class="ghost btnlink" href="${u}" target="_blank" rel="noopener">Open the PDF</a>`:`<a href="${u}" target="_blank" rel="noopener" title="Open full size"><img src="${u}" alt="The proposal file"></a>`}
/* the price, the way the proposal groups it: the final price up front, the rest one tap away */
function ppBreak(p){const G=ppGroups(p),d=p.deal||{},row=(r,k,cls)=>`<div class="pprow${cls?' '+cls:''}"><span>${esc(r[0].replace(/^Trade$/,'Trade allowance').replace(/^Price$/,'Selling price'))}</span><b class="num">${r[2]==='neg'?'−':''}${ppMoney(r[1],r[1]%1!==0)}</b></div>`;
  if(!p.rows.length&&p.otd==null)return '';const car=String(p.veh||'').replace(/^(19|20)\d{2}\s+/,'')||'car';
  const tv=G.trade.find(r=>/^trade$/i.test(r[0])),po=G.trade.find(r=>/payoff/i.test(r[0])),net=tv&&po?po[1]-tv[1]:null;
  const sec=(h,R,extra)=>R.length||extra?`<div class="ppsec"><h3>${h}</h3>${R.map(r=>row(r)).join('')}${extra||''}</div>`:'';
  return `<div class="card pptot" style="--i:0"><span>${p.otd!=null?'Final price':'Your numbers'}</span>${p.otd!=null?`<b class="num">${ppMoney(p.otd,p.otd%1!==0)}</b>`:''}
    <div class="pptags">${d.trade?`<span>Includes your trade${d.tveh?': '+esc(d.tveh):''}</span>`:''}${d.oos?'<span>Tax and tag are handled in your home state</span>':''}</div></div>
  <details class="ppbd" style="--i:1"><summary>See the breakdown</summary>
    ${sec('Your '+esc(car),G.car)}
    ${d.trade||G.trade.length?sec('Your trade'+(d.tveh?' · '+esc(d.tveh):''),G.trade,net!=null&&Math.abs(net)>0.005?`<div class="pprow net"><span>${net>0?'Still owed after its value':'Equity from your trade'}</span><b class="num">${ppMoney(Math.abs(net),Math.abs(net)%1!==0)}</b></div>`:''):''}
    ${G.sub?`<div class="pprow sub">${row(G.sub).replace(/^<div class="pprow">|<\/div>$/g,'')}</div>`:''}
    ${sec(G.fee.some(r=>ppIsTax(r[0]))?'Fees and taxes':'Fees',G.fee,d.oos?'<p class="meta">No North Carolina tax or tag: you’ll take care of those in your home state.</p>':'')}
    ${p.otd!=null?`<div class="pprow otd"><span>Final price</span><b class="num">${ppMoney(p.otd,p.otd%1!==0)}</b></div>`:''}
  </details>`}
/* the payment options: a term × due-at-signing grid like the printed proposal when they line up, otherwise cards */
function ppGridHtml(p,x){const O=p.opts,D=[...new Set(O.map(o=>o.d))].sort((a,b)=>a-b),T=[...new Set(O.map(o=>o.t))].sort((a,b)=>a-b),at=(t,d)=>O.findIndex(o=>o.t===t&&o.d===d),on=k=>gPSel===k||(gPSel<0&&x===O[k]);
  if(O.length>1&&D.length*T.length===O.length&&T.every(t=>D.every(d=>at(t,d)>=0)))
    return `<div class="ppgrid" style="--i:${p.rows.length+2};grid-template-columns:auto repeat(${D.length},1fr)"><span class="pgh">Due at signing</span>${D.map(d=>`<span class="pgh num">${ppMoney(d)}</span>`).join('')}
      ${T.map(t=>`<span class="pgt">${t} mo</span>${D.map(d=>{const k=at(t,d);return `<button type="button" class="ppcell" data-propopt="${k}" aria-pressed="${on(k)}" aria-label="${esc(ppOptTxt(O[k]))}"><b class="num">${ppMoney(O[k].m,1)}</b><small>/mo</small></button>`}).join('')}`).join('')}</div>`;
  return `<div class="ppopts">${O.map((o,k)=>`<button type="button" class="ppopt" data-propopt="${k}" aria-pressed="${on(k)}" style="--i:${p.rows.length+2+k}"><b class="num">${ppMoney(o.m,1)}<small>/mo</small></b><span>${o.t} months · ${ppMoney(o.d)} down</span></button>`).join('')}</div>`}
/* confetti for a yes: plain shapes in the store's colors, drawn once */
const CONF=Array.from({length:42},(_,k)=>`<i style="--x:${(k*37)%100}%;--d:${(k*53)%900}ms;--r:${(k*71)%360}deg;--c:${['#f8d43b','#7fb8ff','#2fd17a','#ffffff','#d93a2b'][k%5]};--s:${.7+((k*13)%7)/10}"></i>`).join('');
let gNo={why:[]};
function propView(){const M=$('gprop'),g=gPS&&S.g[gPS];let p=g&&(ppById(g,gPSr)||ppLatest(g));
  /* a newer pencil for the car they're looking at: switch to it */
  if(p){const nw=ppCars(g).find(c=>c.key===p.key);if(nw&&nw.id!==p.id){p=nw;gPSr=nw.id;gPSdone=0;gPSel=-1;const gid=g.id,rid=nw.id;setTimeout(()=>gupd(gid,x=>{const r=ppById(x,rid);if(r&&!r.shown&&r.chk!==0)r.shown=now()}),0)}else gPSr=p.id}
  if(!p){if(gPS){gPS=0}if(M&&M.dataset.h){M.dataset.h='';M.dataset.seen='';M.innerHTML=''}document.body.classList.toggle('gmode',!!gGM);return}
  document.body.classList.add('gmode');if(typing(M))return;
  const x=ppPicked(p),seen=gPS+':'+p.id+':'+gPSdone;if(M.dataset.seen!==seen){M.dataset.seen=seen;M.dataset.at=Date.now()}const anim=Date.now()-(+M.dataset.at||0)<4000?' anim':'';
  const staff=SLOCK('propx');let h;
  if(p.chk===0)gPSdone=9;if(gPSdone===9&&p.chk!==0)gPSdone=0;
  if(gPSdone===9)h=propCheck(g,p);
  else if(gPSdone===1&&x)h=`<div class="gmv ppv ppyes${anim}"><div class="ppconf" aria-hidden="true">${anim?CONF:''}</div><div class="ppyes1"><span class="ppok" aria-hidden="true">✓</span><h1>Let’s make it yours, ${esc(g.fn||'')}!</h1>
      ${p.veh?`<p class="sub">${esc(p.veh)}</p>`:''}<div class="ppsel">${x.cash?`<b class="num">${ppMoney(x.d,1)}</b><span>out the door</span>`:`<b class="num">${ppMoney(x.m,1)}<small>/mo</small></b><span>${x.t} months · ${ppMoney(x.d)} down</span>`}</div>
      <p class="sub">${esc(first(g.sp))} is getting your paperwork started. Sit tight, the fun part’s next.</p></div>${staff}</div>`;
  else if(gPSdone===2)h=`<div class="gmv ppv ppno${anim}"><h1>What would make it work?</h1><p class="sub">No pressure. Tell us what’s off and we’ll go back to work on it.</p>
      <div class="card"><div class="chips ppnoc">${PPNO.filter(([k])=>(p.opts.length?k!=='fin':!PPNOCASH.has(k))&&(k!=='trade'||p.deal&&p.deal.trade||gF(g).hastrade==='Yes')).map(([k,l])=>`<button type="button" data-pno="${k}" aria-pressed="${gNo.why.includes(k)}">${esc(l)}</button>`).join('')}</div>
      <div class="two"${p.opts.length?'':' hidden'}><div><label for="ppnmo">Monthly payment that works <span class="opt">(optional)</span></label><input id="ppnmo" inputmode="decimal" placeholder="$375" value="${esc(gNo.mo||'')}"></div><div><label for="ppndn">Down I can do <span class="opt">(optional)</span></label><input id="ppndn" inputmode="decimal" placeholder="$1,000" value="${esc(gNo.down||'')}"></div></div>
      <label for="ppnsay">Anything else? <span class="opt">(optional)</span></label><input id="ppnsay" maxlength="140" placeholder="${p.opts.length?'I was hoping to stay under $400':'I was hoping to be closer to $30,000 out the door'}" value="${esc(gNo.say||'')}"></div>
      <button type="button" class="go ppgo" data-pnosend="1">Send it to my salesperson</button><button type="button" class="ghost" data-pnoback="1">Back to the numbers</button>${staff}</div>`;
  else if(gPSdone===3)h=`<div class="gmv ppv${anim}"><div class="gdone2"><h2>Thanks for being straight with us.</h2><p class="sub">${esc(first(g.sp))} is taking this to the desk now${p.no&&ppNoTxt(p.no,1)?': '+esc(ppNoTxt(p.no,1)):''}.</p><p class="sub">New numbers will show up right here.</p></div>${staff}</div>`;
  else{
    h=`<div class="gmv ppv${anim}">${SLOCK('propx',1)}${(()=>{const C=ppReady(g);return C.length>1?`<div class="ppcars" role="tablist">${C.map(c=>`<button type="button" role="tab" data-prcar="${c.id}" aria-selected="${c.key===p.key}">${esc(ppCarName(c))}</button>`).join('')}</div>`:''})()}<h1>${p.prevNo?'We went back to work for you, ':'Your numbers, '}${esc(g.fn||'')}</h1>${p.prevNo?`<p class="sub">You asked for ${esc(ppNoTxt(p.prevNo,1))}. Here’s where we landed.</p>`:''}${p.veh||p.sk?`<p class="sub">${esc(p.veh||'')}${p.sk?' · Stock '+esc(p.sk):''}</p>`:''}
    ${ppBreak(p)}
    ${p.opts.length?`<h2 class="pph" style="--i:${p.rows.length+1}">Pick the one that works for you</h2>${ppGridHtml(p,x)}
      <button type="button" class="go ppgo" data-proppick="1" ${gPSel<0?'disabled':''}>${gPSel<0?'Tap an option':'This one'}</button>`:p.otd?`<button type="button" class="go ppgo" data-proppick="1" data-cash="1">This works for me</button>`:''}
    <button type="button" class="ghost ppnot" data-pno0="1">${p.opts.length?'None of these work yet':'This doesn’t work for me yet'}</button>
    ${p.rate?`<p class="meta" style="text-align:center">Rate shown on these numbers: ${esc(String(p.rate))}%</p>`:''}<p class="meta" style="text-align:center">Estimates to review together. Final terms depend on credit approval.</p></div>`}
  if(M.dataset.h===h)return;M.dataset.h=h;M.innerHTML=h;if(gPSdone===9)ppShowFile()}
/* ===== hand the tablet to the guest ===== */
/* the customer's phone: one QR that opens their own short page (hi.html) for this visit only */
function hiURL(g){const u=new URL('hi.html',location.href);u.hash='t='+g.mt+(WEB?'&u='+encodeURIComponent(WEB.u):'');return u.href}
function phoneCard(g){if(!g.mt)return '';const f=gF(g),n=Object.keys(g.cf||{}).length,url=hiURL(g);
  return `<details class="card phc"${n?'':' open'}><summary><span class="ic">📱</span><span><b>Their phone</b><small>${n?`${esc(g.fn||'They')} answered ${n} question${n===1?'':'s'}${f.tg?' and graded the trade':''}`:'They scan it while you get the car: what they want, grade their trade, budget, credit app'}</small></span></summary>
    <div class="phb"><span class="qrimg pqr">${qrOf(url)}</span><div><p class="meta">Only this visit, only their answers. No phone number or email. ${WEB?'':'(Practice mode: works on this device only. Connect the screens to use real phones.)'}</p>
    <a class="ghost" href="${esc(url)}" target="_blank" rel="noopener">Open it on this iPad</a></div></div></details>`}
/* their grade, in plain words */
const TGL=['','Rough','Fair','Good','Great','Like new'];
function tgCard(tg){const a=['ext','int','tires'].map(k=>+tg[k]||0).filter(Boolean),avg=a.length?a.reduce((x,y)=>x+y,0)/a.length:0,L=tgLetter(avg);
  return `<div class="tgc"><span class="tgl">${L}</span><div>${[['ext','Outside'],['int','Inside'],['tires','Tires']].map(([k,l])=>tg[k]?`<span>${l}: <b>${'★'.repeat(tg[k])}<span class="st0">${'★'.repeat(5-tg[k])}</span></b> ${TGL[tg[k]]}</span>`:'').join('')}
    <small>${[tg.lights&&'Lights: '+tg.lights,tg.acc&&'Accidents: '+tg.acc,tg.smoke&&'Smoke/pets: '+tg.smoke,tg.keys&&'Keys: '+tg.keys].filter(Boolean).map(esc).join(' · ')}</small>${tg.note?`<q>${esc(tg.note)}</q>`:''}</div></div>`}
const tgLetter=a=>!a?'–':a>=4.6?'A':a>=4?'A−':a>=3.6?'B+':a>=3.2?'B':a>=2.8?'B−':a>=2.4?'C+':a>=2?'C':'D';
/* the payment explorer's sliders, one set per guest, kept while the tablet is in their hands */
const GPC={};const gPC=g=>GPC[g.id]||(GPC[g.id]=pcState({down:gF(g).down,trade:gF(g).twant,credit:gF(g).credit}));
const gPCctx=g=>{const f=gF(g);return {pay:f.pay||'',capUrl:S.capUrl||'',capp:f.capp||'',olok:f.olok||'',olrate:f.olrate||''}};
function gPCbind(g){const el=$('gpc');if(!el)return;if(!el.firstChild)el.innerHTML=pcHtml(gPC(g));const id=g.id;
  pcBind(el,gPC(g),u=>{const id=g.id;gupd(id,x=>{gSet(x,'mor',u.mor);if(u.down>0)gSet(x,'down',pcMoney(u.down));if(!x.notes)x.notes=[];x.notes.push({t:now(),x:('Payment explorer: '+u.calc).slice(0,140)});if(x.notes.length>8)x.notes.shift()});ptoast('Saved. '+pcMoney(u.mo)+' a month goes to your salesperson.');setTimeout(()=>{const x=S.g[id];if(x)pcNext($('gpc'),gPC(x),gPCctx(x))},0)},
    a=>{gupd(id,x=>{if(a.pay)gSet(x,'pay',a.pay);if(a.capp&&!gF(x).capp)gSet(x,'capp','Sent');if('olok' in a)gSet(x,'olok',a.olok);if('olrate' in a)gSet(x,'olrate',a.olrate)});const x=S.g[id];if(x)pcNext($('gpc'),gPC(x),gPCctx(x))});
  pcNext(el,gPC(g),gPCctx(g))}
const GUESTQ=[['About you',['fn','ln']],['What you’re looking for',['here','kind','for','mk','seats','yr','must','fit','ymm','tf']],['Your current car',['hastrade','tymm']],['Budget (optional)',['pay','mor','credit']]];
function guestMode(){const M=$('ggm'),g=gGM&&S.g[gGM];if(!g){put1('ggm','');document.body.classList.remove('gmode');return}document.body.classList.add('gmode');if(typing(M))return;
  const q=k=>k==='fn'||k==='ln'?`<div class="fld"><label for="gg_${k}">${k==='fn'?'First name':'Last name'}</label><input id="gg_${k}" data-fld="${k}" value="${esc(g[k]||'')}" autocapitalize="words"></div>`:gShown(g,GFLD[k])?field(g,GFLD[k],1):'';
  put1('ggm',M.dataset.done?`<div class="gmv"><div class="gdone2"><h2>Thank you!</h2><p class="sub">Your salesperson will be right with you.</p></div>${SLOCK('gmx')}</div>`
    :`<div class="gmv">${SLOCK('gmx',1)}<h1>Welcome to Impex</h1><p class="sub">Help us find the right fit. No pressure, and skip anything you like.</p><p class="gpriv">Only your salesperson sees these answers. We never ask for your Social Security number, license number or card numbers on this screen.</p>
    ${GUESTQ.map(([t,ks])=>`<div class="card grp2"><h2>${esc(t)}</h2>${ks.map(q).join('')}${t.startsWith('Budget')?'<div id="gpc"></div>':''}</div>`).join('')}
    <button type="button" class="go" data-gmdone="1">I’m done</button></div>`);gPCbind(g)}

/* ===== my numbers: private to this salesperson (managers see everyone on the GM view) ===== */
const pct=(a,b)=>b?Math.round(a/b*100):0;
function storeLr(){const T=lrBlank();Object.values(S.lr||{}).forEach(r=>{if(r.mk!==(S.mon||dayKey(now()).slice(0,7)))return;const m=r.m;['v','fin','sold','sc','pf','lot','dw','dn','gr','gn'].forEach(k=>T[k]=(T[k]||0)+(m[k]||0));Object.entries(m.bh||{}).forEach(([id,a])=>{const t=(T.bh||(T.bh={}))[id]||(T.bh[id]=[0,0,0,0]);a.forEach((v,i)=>t[i]+=v)});Object.entries(m.ck||{}).forEach(([id,x])=>T.ck[id]=(T.ck[id]||0)+x);
  ['src','why','dr','ob','tp'].forEach(o=>Object.entries(m[o]||{}).forEach(([k,[a,b]])=>{const t=T[o][k]||(T[o][k]=[0,0]);t[0]+=a;t[1]+=b}))});return T}
function nums(me){const B=$('gbody');const r=S.lr[me],mk=S.mon||dayKey(now()).slice(0,7),m=r&&r.mk===mk?r.m:lrBlank(),T=storeLr(),sp=S.sp.find(x=>x.n===me)||{u:0},rk=rankMap()[me];
  const tiles=[[fu(sp.u),'Units this month',rk?'#'+rk+' on the floor':''],[m.v,'Visits logged',T.v?Math.round(m.v/Math.max(1,T.v)*100)+'% of the store’s':''],[pct(m.fin,m.v)+'%','Sent to finance',`Store ${pct(T.fin,T.v)}%`],[m.gn?GLET(Math.round(m.gr/m.gn)):'–','Avg visit grade',`Store ${T.gn?GLET(Math.round(T.gr/T.gn)):'–'} · ${m.pf} perfect`]];
  const rate=(a,id)=>a.v?(a.ck[id]||0)/a.v:0,gaps=CHK.map((c,k)=>({c,k,me:rate(m,c.id),st:rate(T,c.id)})).sort((a,b)=>(a.me-a.st)-(b.me-b.st));
  const ins=[];
  /* the habits that change the outcome for this salesperson's own guests (grade.js): do more of the ones that work, keep the ones that do */
  {const BI=bhInsights(m,T);BI.filter(x=>x.lift>=.15&&x.use<.8).slice(0,2).forEach(x=>ins.push(['🎯',`Do more: ${x.l.charAt(0).toLowerCase()+x.l.slice(1)}`,`When it happens, ${Math.round(x.w*100)}% of your guests go to finance. When it doesn’t, ${Math.round(x.wo*100)}%. It happened on ${Math.round(x.use*100)}% of your visits.`]));
    BI.filter(x=>x.lift>=.15&&x.use>=.8).slice(0,1).forEach(x=>ins.push(['💪',`It’s working: ${x.l.charAt(0).toLowerCase()+x.l.slice(1)}`,`${Math.round(x.w*100)}% to finance when it happens vs ${Math.round(x.wo*100)}% when it doesn’t. You do it on ${Math.round(x.use*100)}% of visits.`]));
    if(m.pn>=2)ins.push(['📲',`${(m.pc/m.pn).toFixed(1)} touches before a lead walks in`,'Texts, calls and emails in DriveCentric before the visit, from the leads you sent over with the dialer.'])}
  if(m.v>=3){const lo=gaps[0];if(lo.st-lo.me>.1)ins.push(['📉',`You ${lo.c.id==='drive'?'get the test drive':'cover “'+lo.c.l.toLowerCase()+'”'} on ${Math.round(lo.me*100)}% of visits`,`The store does it on ${Math.round(lo.st*100)}%. Try: ${lo.c.tip}`]);
    const y=m.dr.y||[0,0],n=m.dr.n||[0,0];if(y[0]&&n[0]){const a=pct(y[1],y[0]),b=pct(n[1],n[0]);if(a>b)ins.push(['🚗',`Your guests who drive go to finance ${a}% of the time`,`Without a drive it’s ${b}%. You offered it on ${pct(y[0],y[0]+n[0])}% of visits.`])}
    const ob=Object.entries(m.ob).filter(([,x])=>x[0]>=2).sort((a,b)=>a[1][1]/a[1][0]-b[1][1]/b[1][0]);if(ob[0])ins.push(['🧱',`“${ob[0][0]}” is beating you`,`${ob[0][1][0]} times this month, ${pct(ob[0][1][1],ob[0][1][0])}% still went to finance. Talk track: ${(PLAY[ob[0][0]]||['Agree, find the real reason, solve it.'])[0]}`]);
    const hi=gaps[gaps.length-1];if(hi.me-hi.st>.1)ins.push(['💪',`Your strength: ${hi.c.l.toLowerCase()}`,`${Math.round(hi.me*100)}% of your visits vs ${Math.round(hi.st*100)}% for the store.`])}
  const tbl=(o,names,lab)=>{const rows=Object.entries(o).sort((a,b)=>b[1][0]-a[1][0]);return rows.length?`<table class="nt"><thead><tr><th>${lab}</th><th>Visits</th><th>To finance</th></tr></thead><tbody>${rows.map(([k,[a,b]])=>`<tr><td>${esc((names&&names[k])||k)}</td><td class="num">${a}</td><td class="num">${pct(b,a)}%</td></tr>`).join('')}</tbody></table>`:'<span class="meta">Nothing yet.</span>'};
  const h=`<section class="nums"><div class="ntiles">${tiles.map(([b,l,s])=>`<div class="ntile"><b class="num">${b}</b><span>${esc(l)}</span><small>${esc(s)}</small></div>`).join('')}</div>
    ${m.v<3?`<div class="card"><b>Finish a few visits and this fills in.</b><p class="meta">Every guest you log teaches you something: which questions you skip, what works for your guests, which objections beat you. Only you and your managers see this.</p></div>`
      :`<div class="ins">${ins.slice(0,5).map(([i,t,s],k)=>`<div class="card in1" style="--i:${k}"><span class="ic">${i}</span><span><b>${esc(t)}</b><small>${esc(s)}</small></span></div>`).join('')}</div>`}
    <div class="card"><h3>Your habits vs the store</h3><p class="meta" style="margin-top:2px">How often each visit covers it. Yellow is you, the line is the store.</p>
      ${gaps.slice().sort((a,b)=>a.k-b.k).map(x=>`<div class="hab"><span>${esc(x.c.l)}</span><i><i style="width:${Math.round(x.me*100)}%"></i><em style="left:${Math.round(x.st*100)}%"></em></i><b class="num">${Math.round(x.me*100)}%</b></div>`).join('')}</div>
    <details class="card"><summary><h3>What works for your guests</h3></summary>
      <h4>Test drive</h4>${tbl(m.dr,{y:'Drove',n:'Didn’t drive'},'')}<h4>How they came in</h4>${tbl(m.src,GSRC,'')}<h4>Why they came in</h4>${tbl(m.why,null,'')}<h4>Your read</h4>${tbl(m.tp,TEMPL,'')}</details>
    <details class="card"><summary><h3>Objections</h3></summary>${tbl(m.ob,null,'Objection')}<p class="meta">“To finance” means the guest still went to finance after raising it.</p></details>
    <details class="card"><summary><h3>Time</h3></summary><p>Average visit: <b>${m.v?fmin(Math.round(m.lot/m.v)):'–'}</b> (store ${T.v?fmin(Math.round(T.lot/T.v)):'–'})</p><p>Average desk answer when you call: <b>${m.dn?fmin(Math.round(m.dw/m.dn/60000)):'–'}</b></p><p>Delivered from your logged visits: <b>${m.sold}</b></p></details>
    ${r&&r.p?`<p class="meta">Last month: ${r.p.v} visits · ${pct(r.p.fin,r.p.v)}% to finance · avg score ${r.p.v?(r.p.sc/r.p.v).toFixed(1):'–'}</p>`:''}</section>`;
  if(B.dataset.h!==h){B.dataset.h=h;B.innerHTML=h}}

/* sounds when the desk answers */
let gSeen=null;
function pings(me){const k=myLot(me).map(g=>[g.ask&&g.ask.ok?'a'+g.id+':'+g.ask.at:'',g.dk?'d'+g.id+':'+g.dk.at:'',g.cfAt?'c'+g.id+':'+g.cfAt:'',ppLatest(g)?'p'+g.id+':'+ppLatest(g).id:'',...rqKeys('g'+g.id,g),...ppList(g).filter(r=>r.pick).map(r=>'k'+g.id+':'+r.pick.at)]).flat().filter(Boolean),gq=myGongs(me).map(q=>q.id);
  if(gSeen&&gSeen.me===me){if(k.some(x=>!gSeen.k.includes(x)))ping('moment',[120,80,120]);if(gq.some(x=>!gSeen.gq.includes(x)))ping('deal',[200,100,200])}gSeen={me,k,gq}}

/* ===== taps and typing ===== */
const cur=()=>gGM&&S.g[gGM]?S.g[gGM]:S.g[gSel];
function setField(k,v){const g=cur();if(!g)return;gupd(g.id,x=>{if(k==='fn'||k==='ln')x[k]=capW(scrub(v)).slice(0,30);else gSet(x,k,k==='sk'?v:scrub(v))})}
let typeT=0;
function wire(){const root=$('gv').parentElement;
  root.addEventListener('click',e=>{const b=e.target.closest('button,[data-rp]');if(!b)return;const d=b.dataset,me=ME(),g=cur();
    if(rqTap(b,me,()=>{$('gbody').dataset.h='';render()}))return;
    if(d.view){gView=d.view;history.replaceState(null,'',d.view==='nums'?'#numbers':'#');$('gbody').dataset.h='';render();return}
    if(d.ring){if(b.classList.contains('rung'))return;b.classList.add('rung');ping('gong',[60,40,220]);setTimeout(()=>{act(()=>ringGong(d.ring,me));ptoast('Gong rung. The floor sees it.')},1300);return}
    if(d.sel){gSel=+d.sel;gNew=false;gLeave=false;render();scrollTo({top:0});return}
    if(d.exp){gExp=+d.exp;gNew=false;gSel=null;gLeave=false;render();scrollTo({top:0});return}
    if(d.exarr){const x=S.ex[+d.exarr];if(x){gNew=true;gExp=null;gSel=null;gNF=exFromList(x);$('gbody').dataset.h='';render();scrollTo({top:0})}return}
    if(d.exns){exNoShow(+d.exns);gExp=null;render();ptoast('Marked as a no-show. Follow up in DriveCentric.');return}
    if(d.dcpaste){(async()=>{let t='';try{t=await navigator.clipboard.readText()}catch(x){}const p=exParse(t);
      if(p){if(p.mode==='proposal')exTake(p,me);else if(p.mode==='expect'&&!confirm(`${exName(p)} has an appointment at ${clock(p.at)}. Start the visit now? (Cancel puts them on the Expected list.)`))exTake(p,me);else exTake(Object.assign(p,{mode:'arrive'}),me)}
      else ptoast('Nothing from DriveCentric on the clipboard. In DriveCentric, open the customer and use the dialer’s 🧾 Guest sheet button, or paste into the box below.')})();return}
    if(d.new){gNew=true;gSel=null;gExp=null;gNF={src:'fresh'};gLeave=false;render();setTimeout(()=>$('gfn')&&$('gfn').focus(),60);return}
    if(d.cancel){gNew=false;gNF={src:'fresh'};render();return}
    if(d.nsrc){gNF.src=d.nsrc;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
    if(d.rp){gRP=+d.rp;$('grp').dataset.h='';render();return}
    if(d.rpx){gRP=null;render();return}
    if(d.flip){b.classList.toggle('flip');return}
    if(d.rpcopy){const x=S.g[+d.rpcopy];if(x)copyG(x,b);return}
    if(d.gmx){gGM=0;$('ggm').dataset.done='';render();ptoast('Their answers are on the sheet.');return}
    if(d.gmdone){$('ggm').dataset.done='1';$('ggm').dataset.h='';render();return}
    if(d.propshow){gPS=+d.propshow;const g0=S.g[gPS];const u=g0&&ppUnseen(g0)[0];gPSr=+d.pr||(u&&u.id)||(g0&&ppLatest(g0)&&ppLatest(g0).id)||0;gPSel=-1;gPSdone=0;gNo={why:[]};const id=gPS,rid=gPSr,r0=g0&&ppById(g0,rid);if(r0&&r0.chk===0)gPSdone=9;else gupd(id,x=>{const r=ppById(x,rid);if(r&&!r.shown)r.shown=now()});render();scrollTo({top:0});return}
    if(d.ppscan){const f=$('ppfile');f.dataset.gid=d.ppscan;f.value='';f.click();return}
    if(d.ppok||d.ppsave){const id=gPS,rid=gPSr,tx=$('pptx').value,pr=ppParse(tx),car=ppCarLine(tx);if(!pr.opts.length&&!pr.rows.length){ptoast('Type at least the payment options before showing them.');return}
      if(document.activeElement)document.activeElement.blur();const c=ppClean(Object.assign(pr,car||{}));
      gupd(id,x=>{const r=ppById(x,rid);if(!r)return;Object.assign(r,{deal:c.deal||r.deal||null,rows:c.rows,opts:c.opts,otd:c.otd,rate:c.rate,cash:c.cash,veh:c.veh||r.veh,sk:c.sk||r.sk,chk:1,chkBy:first(ME()),chkAt:now()});if(d.ppsave)r.shown=0;else r.shown=now();gPrefill(x)});
      if(d.ppsave){gPS=0;gPSr=0;gPSdone=0;ptoast('Saved. The Numbers are in button will show them.');render();return}
      gPSdone=0;gPSel=-1;$('gprop').dataset.h='';render();scrollTo({top:0});return}
    if(d.ppdel){if(!confirm('Remove these scanned numbers?'))return;const id=gPS,rid=gPSr;gupd(id,x=>{x.pv=ppList(x).filter(r=>r.id!==rid)});gPS=0;gPSr=0;gPSdone=0;render();return}
    if(d.prcar){gPSr=+d.prcar;gPSel=-1;gPSdone=0;const id=gPS,rid=gPSr;gupd(id,x=>{const r=ppById(x,rid);if(r&&!r.shown)r.shown=now()});$('gprop').dataset.h='';render();scrollTo({top:0});return}
    if(d.propopt!=null&&d.propopt!==''){gPSel=+d.propopt;$('gprop').querySelectorAll('.ppopt,.ppcell').forEach(o=>o.setAttribute('aria-pressed',o===b));const go=$('gprop').querySelector('[data-proppick]');if(go){go.disabled=false;go.textContent='This one'}return}
    if(d.proppick){const id=gPS,i=gPSel,rid=gPSr,x0=S.g[id],r0=x0&&ppById(x0,rid);if(!r0)return;const cash=!r0.opts.length&&r0.otd;if(!cash&&!r0.opts[i])return;
      gupd(id,x=>{ppAccept(x,rid,cash?-1:i)});gPSdone=1;ping('accept',[80,60,80,60,200]);$('gprop').dataset.h='';render();scrollTo({top:0});return}
    if(d.pno0){gPSdone=2;$('gprop').dataset.h='';render();scrollTo({top:0});return}
    if(d.pno){const k=d.pno,i=gNo.why.indexOf(k);if(i>=0)gNo.why.splice(i,1);else gNo.why.push(k);b.setAttribute('aria-pressed',i<0);return}
    if(d.pnoback){gPSdone=0;$('gprop').dataset.h='';render();scrollTo({top:0});return}
    if(d.pnosend){const id=gPS,rid=gPSr,x0=S.g[id];if(!x0||!ppById(x0,rid))return;const n={why:gNo.why.slice(),mo:$('ppnmo').value,down:$('ppndn').value.trim(),say:scrub($('ppnsay').value)};
      if(!n.why.length&&!ppNum(n.mo)&&!n.down&&!n.say){ptoast('Tap what’s off, or type a payment that works.');return}
      if(document.activeElement)document.activeElement.blur();gupd(id,x=>{ppDecline(x,rid,n)});gPSdone=3;gNo={why:[]};$('gprop').dataset.h='';render();scrollTo({top:0});return}
    if(d.propx){gPS=0;gPSr=0;gPSel=-1;gPSdone=0;gNo={why:[]};render();return}
    if(!g)return;
    if(d.step){const id=d.step,st=VSTEP[id];if(!st)return;gupd(g.id,x=>{if(!x.ts)x.ts={};
        if(x.ts[id]&&b.closest('.gsteps')){delete x.ts[id];if(x.ask&&x.ask.s===id&&!x.ask.ok)x.ask=null;return}
        if(!x.ts[id])x.ts[id]=now();const kind=st.kind;
        if(kind&&!(x.ask&&!x.ask.ok&&x.ask.s===id)){x.ask={s:id,at:now(),ok:0,by:''};x.calls=(x.calls||0)+1;addLog(`${first(x.sp)} ${kind===2?'has '+short(gName(x))+' ready for finance':'called the desk: '+st.l+' with '+short(gName(x))}`)}gPrefill(x);if(kind===2)cheerYes(x)});
      ptoast(st.kind===2?'The desk sees they said yes. Stay with them.':st.kind===1?'Desk called. Stay with your guest.':st.l+' at '+clock(now()));return}
    if(d.tx){gupd(g.id,x=>{(x.tx||(x.tx={}))[d.tx]=now()});ptoast(waitDone(d.tx)+' at '+clock(now()));return}
    if(d.temp){gupd(g.id,x=>{x.temp=d.temp});return}
    if(d.dkok){gupd(g.id,x=>{x.dk=null});return}
    if(d.goto){gOpenSec.add(d.goto);$('gbody').dataset.h='';render();const s=document.querySelector(`[data-sec="${d.goto}"]`);if(s)s.scrollIntoView({behavior:MOT?'smooth':'auto',block:'start'});return}
    if(d.ch){const fl=GFLD[d.ch],v=d.cv;gupd(g.id,x=>{const cv=gGet(x,d.ch);
        if(fl.c==='many'){const a=(cv||[]).slice(),i=a.indexOf(v);if(i>=0)a.splice(i,1);else a.push(v);gSet(x,d.ch,a)}else gSet(x,d.ch,cv===v&&d.ch!=='src'&&d.ch!=='temp'?'':v)});
      if(gGM){$('ggm').dataset.h=''}return}
    if(d.sh){const inp=$('gshx'),t=inp&&inp.value.trim();if(!t){ptoast('Type a stock # or model first.');return}const iv=IMAP.get(t.toUpperCase()),lab=iv?iv.sk+' '+vname(iv):t;
      gupd(g.id,x=>{const L=(gF(x).shown||[]).slice();L.push({x:lab.slice(0,60),r:d.sh});gSet(x,'shown',L.slice(-6))});return}
    if(d.shx){gupd(g.id,x=>{const L=(gF(x).shown||[]).slice();L.splice(+d.shx,1);gSet(x,'shown',L)});return}
    if(d.note){const nt=$('gnt'),x=nt.value.trim();if(!x)return;nt.value='';gupd(g.id,q=>{if(!q.notes)q.notes=[];q.notes.push({t:now(),x:scrub(x).slice(0,140)});if(q.notes.length>8)q.notes.shift()});ptoast('Sent to the desk.');return}
    if(d.say){const ta=$('gsay'),raw=scrub(ta.value).slice(0,240);if(!raw){ta.focus();return}const U=qParse(raw);delete U.name;let got=[];
      gupd(g.id,x=>{got=Object.keys(U).length?qApply(x,U):[];if(!x.notes)x.notes=[];x.notes.push({t:now(),x:raw.slice(0,140)});if(x.notes.length>8)x.notes.shift();gPrefill(x)});ta.value='';ta.style.height='';ta.blur();
      GSEC.forEach(s=>{if(s.f.some(fl=>U[fl.k]!=null))gOpenSec.add(s.id)});$('gbody').dataset.h='';render();ptoast(got.length?'Sent to the desk · filled '+got.slice(0,4).join(', ')+(got.length>4?'…':''):'Sent to the desk.');return}
    if(d.qf){const ta=$('gqf'),U=qParse(ta.value);if(!Object.keys(U).length){ptoast('Didn’t catch anything. Try a year and model, a payment, or “trading”.');return}let got=[];
      gupd(g.id,x=>{got=qApply(x,U);const raw=scrub(ta.value);if(raw){if(!x.notes)x.notes=[];x.notes.push({t:now(),x:raw.slice(0,140)});if(x.notes.length>8)x.notes.shift()}});ta.value='';
      GSEC.forEach(s=>{if(s.f.some(fl=>U[fl.k]!=null))gOpenSec.add(s.id)});$('gbody').dataset.h='';render();ptoast('Filled '+got.length+': '+got.slice(0,5).join(', ')+(got.length>5?'…':''));return}
    if(d.copy){copyG(g,b);return}
    if(d.gm){gupd(g.id,x=>{x.ipad=(x.ipad||0)+1});gGM=g.id;$('ggm').dataset.done='';$('ggm').dataset.h='';render();scrollTo({top:0});return}
    if(d.leave){gLeave=!gLeave;render();if(gLeave)setTimeout(()=>document.querySelector('.gleave')&&document.querySelector('.gleave').scrollIntoView({behavior:MOT?'smooth':'auto'}),50);return}
    if(d.leavex){gLeave=false;render();return}
    if(d.lr){gupd(g.id,x=>{gSet(x,'_lr',d.lr)});return}
    if(d.ckk){gupd(g.id,x=>{x.ck0=x.ck0||{};if(x.ck0[d.ckk])delete x.ck0[d.ckk];else x.ck0[d.ckk]=1});return}
    if(d.dd){gupd(g.id,x=>{x.dd=x.dd?0:1;gPrefill(x)});return}
    if(d.fitsee){const v=IMAP.get(d.fitsee),lab=v?v.sk+' '+vname(v):d.fitsee;gupd(g.id,x=>{const L=(gF(x).shown||[]).slice(),i=L.findIndex(s=>String(s.x).split(' ')[0]===d.fitsee);if(i>=0)L.splice(i,1);else L.push({x:lab,r:gGM?'Wants to see':''});gSet(x,'shown',L)});if(gGM)$('ggm').dataset.h='';return}
    if(d.fit){const v=IMAP.get(d.fit);gupd(g.id,x=>{gSet(x,'sk',d.fit);if(v&&!gF(x).ymm)gSet(x,'ymm',vname(v));gPrefill(x)});ptoast((v?vname(v):d.fit)+' picked. Go get the keys.');return}
    if(d.capp){gupd(g.id,x=>{gSet(x,'capp',gF(x).capp===d.capp?'':d.capp)});return}
    if(d.capopen){gupd(g.id,x=>{if(!gF(x).capp)gSet(x,'capp','Sent')});return}
    if(d.fu){gupd(g.id,x=>{gSet(x,'fu',gF(x).fu===d.fu?'':d.fu)});return}
    if(d.leavego){const why=gF(g)._lr;if(!why)return;gupd(g.id,x=>{if(x.st!=='lot')return;x.st='gone';x.left=why;delete x.f._lr;x.ask=null;x.dk=null;x.end=now();gLearn(x);addLog(`${short(gName(x))} left · ${GLEFT[why]} · ${first(x.sp)}`)});
      gRP=g.id;gLeave=false;gSel=null;$('grp').dataset.h='';render();return}
  });
  root.addEventListener('submit',e=>{if(e.target.id!=='gnf')return;e.preventDefault();const NF=gNF,me=ME(),fn=capW(scrub($('gfn').value)).slice(0,30),ln=capW(scrub($('gln').value)).slice(0,30),qf=$('gqf0').value;if(!fn)return;
    let nid=0;act(()=>{const id=S.gseq++;nid=id;const t=now();const g=S.g[id]={id,mt:gToken(),fn,ln,sp:me,src:NF.src,why:'',sk:'',temp:'warm',notes:[],ts:{[VSTEPS[0].id]:t},tx:{},f:{},st:'lot',left:'',at:t,up:t,ask:null,calls:0};
      if(qf.trim()){const U=qParse(qf);delete U.name;qApply(g,U);g.notes.push({t,x:scrub(qf).slice(0,140)})}
      const pk=NF.pk;if(pk){if(g.src==='back'&&pk.bbf)g.f.bbf=pk.bbf;if(pk.sk&&!g.sk)gSet(g,'sk',pk.sk);if(pk.ymm)gSet(g,'ymm',pk.ymm); /* DriveCentric's car beats the quick-fill guess */if(pk.tymm&&!g.f.tymm){gSet(g,'hastrade','Yes');gSet(g,'tymm',pk.tymm)}if(pk.why)g.notes.push({t,x:('DriveCentric: '+scrub(pk.why)).slice(0,140)});if(pk.tp)g.tp=pk.tp;g.dc=1}
      const ex=NF.exId&&S.ex[NF.exId];if(ex){ex.arr=t;ex.gid=id;g.ex=ex.at}
      ppAttach(g);gPrefill(g);
      gHeat(g);g.vs=gVs(g);
      addLog(`${first(me)} greeted ${short(gName(g))} · ${GSRC[g.src]}`)});
    if(document.activeElement)document.activeElement.blur();gNew=false;gSel=nid;gNF={src:'fresh'};gOpenSec.clear();$('gbody').dataset.h='';render();ptoast('On the desk’s screen now.');PPMOVE.splice(0).forEach(m=>scanMove(m[0],m[1]))});
  root.addEventListener('toggle',e=>{const s=e.target.dataset&&e.target.dataset.sec;if(!s)return;if(e.target.open)gOpenSec.add(s);else gOpenSec.delete(s)},true);
  root.addEventListener('paste',e=>{if(!e.target.id||!/^(gqf0?|gsay)$/.test(e.target.id))return;const p=exParse((e.clipboardData||window.clipboardData).getData('text'));if(!p)return;e.preventDefault();exTake(p.mode==='proposal'?p:Object.assign(p,{mode:'arrive'}),ME())});
  const typed=e=>{const el=e.target;if(!el.dataset||!el.dataset.fld)return;clearTimeout(typeT);const k=el.dataset.fld,v=el.value;
    typeT=setTimeout(()=>setField(k,v),e.type==='change'||el.type==='datetime-local'?250:900)}; // a short wait on change lets a tap on a chip land before the sheet redraws
  root.addEventListener('input',typed);root.addEventListener('change',typed);
  root.addEventListener('change',e=>{if(e.target.id!=='ppfile')return;const f=e.target.files&&e.target.files[0],g=S.g[+e.target.dataset.gid];if(!f||!g)return;scanTake({fn:g.fn,ln:g.ln,k:ppKey(g.fn,g.ln),gid:g.id,file:f,fname:f.name,src:'upload'})});
  root.addEventListener('input',e=>{if(e.target.id!=='pptx')return;const pr=ppParse(e.target.value),el=$('ppprev'),is=$('ppiss');if(el)el.textContent=ppPrevTxt(pr);if(is)is.innerHTML=ppIssHtml(pr)});
  root.addEventListener('focusout',()=>setTimeout(()=>{if(!typing($('gv').parentElement))render()},400));
  root.addEventListener('keydown',e=>{if(e.target.id==='gsay'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();const b=document.querySelector('[data-say]');if(b)b.click()}});
  root.addEventListener('input',e=>{if(e.target.id!=='gsay')return;const t=e.target;t.style.height='auto';t.style.height=Math.min(140,t.scrollHeight)+'px'});
}
async function copyG(g,b){gupd(g.id,x=>{gSet(x,'dc','Yes')});const ok=await copyText(gCopy(S.g[g.id]||g));ptoast(ok?'Copied. Paste it into DriveCentric.':'Could not copy on this device.');if(ok&&b)b.textContent='✓ Copied'}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){
  const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}a.remove();return ok}}
/* the vehicle list for stock # typing */
function invList(){if($('ginv')||!INV.length)return;const d=document.createElement('datalist');d.id='ginv';d.innerHTML=INV.slice(0,800).map(v=>`<option value="${esc(v.sk)}">${esc(vname(v))}</option>`).join('');document.body.appendChild(d)}

addEventListener('beforeunload',e=>{}); // reload is allowed: the lock comes back from sessionStorage
document.addEventListener('contextmenu',e=>{if(document.body.classList.contains('glock')&&e.target.closest('.slock'))e.preventDefault()});
let slT=0;
function slockAsk(kind){const old=$('slockd');if(old)old.remove();const el=document.createElement('div');el.id='slockd';el.className='slockd';
  el.innerHTML=`<form role="dialog" aria-label="Staff unlock"><b>Staff only</b><input id="slockp" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]*" maxlength="6" placeholder="Unlock code" aria-label="Unlock code"><div class="two"><button type="button" class="ghost" id="slockc">Cancel</button><button class="go">Unlock</button></div><span class="meta" id="slocke"></span></form>`;
  document.body.appendChild(el);const inp=$('slockp');setTimeout(()=>inp.focus(),30);let tries=0;const shut=()=>el.remove();
  const tm=setTimeout(shut,20000); // left open by accident: it goes away on its own
  $('slockc').onclick=()=>{clearTimeout(tm);shut()};
  el.querySelector('form').onsubmit=e=>{e.preventDefault();const code=String(S.tpin||S.pin||'');
    if(code&&inp.value===code){clearTimeout(tm);shut();
      if(kind==='gmx'){gGM=0;$('ggm').dataset.done='';ptoast('Their answers are on the sheet.')}else{gPS=0;gPSr=0;gPSel=-1;gPSdone=0;gNo={why:[]}}
      render();return}
    inp.value='';tries++;$('slocke').textContent=tries>=3?'Ask your manager for the code.':'That’s not it.';if(tries>=5){clearTimeout(tm);shut()}}}
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-slock]');if(!b)return;clearTimeout(slT);b.classList.add('hold');
  slT=setTimeout(()=>{b.classList.remove('hold');if(navigator.vibrate)try{navigator.vibrate(30)}catch(x){}slockAsk(b.dataset.slock)},2000)});
['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,e=>{clearTimeout(slT);document.querySelectorAll('.slock.hold').forEach(x=>x.classList.remove('hold'))},true));

/* ===== the tablet lock (see LOCK at the top) ===== */
function SLOCK(kind,big){return `<button type="button" class="slock${big?' big':''}" data-slock="${kind}" aria-label="Impex Auto Sales"><img src="${LOGO}" alt="" draggable="false"></button>`}
const lockOn=()=>!!(gGM&&S.g[gGM])||!!(gPS&&gPSdone!==9&&S.g[gPS]);
function lockSync(){const on=lockOn(),v=on?JSON.stringify(gGM?{gm:gGM}:{ps:gPS,r:gPSr}):'';
  try{if(v)sessionStorage.setItem('ftkLock',v);else sessionStorage.removeItem('ftkLock')}catch(e){}
  if(on&&!(history.state&&history.state.ftkLock))history.pushState({ftkLock:1},'');
  if(on&&!document.body.classList.contains('glock')){const pp=$('pop');if(pp)pp.innerHTML=''} // nothing staff-only stays on screen when the customer takes the iPad // something to swallow the Back button
  document.body.classList.toggle('glock',on);if(!on&&TOASTQ.length){const m=TOASTQ.splice(0);ptoast(m.length>1?m[m.length-1]+` (+${m.length-1} more while the customer had the iPad)`:m[0])}}
addEventListener('popstate',()=>{if(lockOn())history.pushState({ftkLock:1},'')});
/* start the page last: everything above exists before the first draw */
page({route(){gView=/numbers/.test(location.hash)?'nums':'guests';if($('gbody'))$('gbody').dataset.h='';document.querySelectorAll('#sptab a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')===(gView==='nums'?'guests.html#numbers':'guests.html')))},
  who:()=>FOLLOW()?'':S.sp.some(x=>x.n===P.spme)?P.spme:'',notMe(){P.spme='';saveP()},
  sound:1,inv:1,busy:()=>gNew||typing($('gv')&&$('gv').parentElement),render(){run(invList);run(guests);run(spBadge)},
  every:()=>P.spme&&gLot().some(g=>g.sp===P.spme&&g.ask&&!g.ask.ok)?1:2}); // waiting on the desk: check every 3 s
