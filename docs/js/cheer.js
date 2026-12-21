/* Showroom OS · an AKRD product (AK Randall Digital, akrandall.com).
   Celebrations on the phones, tablets, desk and finance screens. The TV and the sales board have their own big versions
   (pages/tv.js, pages/board.js); every screen plays the same moment at the same time (go, see cheer() in deals.js).
   Each screen plays it the way it needs: the salesperson whose deal it is gets the big one, everyone else a banner,
   and the gong is big everywhere. A screen a customer is holding stays quiet. */
'use strict';
const CHV=['sales','guests','desk','office','manager','gm'];
let chSeen=null,chQ=[],chOn=null,chEnd=0,chCD=null;const CHLOG=[]; // what played here and how late, for checking a screen
const chMe=()=>curView==='sales'?(P.spme||''):curView==='guests'&&typeof ME==='function'?ME():'';
const chFin=()=>curView==='office'||curView==='manager';
const chMine=(e,me)=>!!me&&(e.sp===me||e.sp2===me);
const chQuiet=()=>curView==='guests'&&((typeof lockOn==='function'&&lockOn())||document.body.classList.contains('gmode'));
const chWho=e=>esc(first(e.sp))+(e.sp2?' + '+esc(first(e.sp2)):'');
const chCust=e=>e.c?esc(e.c):'Their customer';
function chTick(){if(!CHV.includes(curView)||typeof S==='undefined'||!S||!document.body.classList.contains('ready'))return;
  if(chSeen===null){chSeen=new Set((S.ev||[]).map(e=>e.id));return}
  (S.ev||[]).forEach(e=>{if(chSeen.has(e.id))return;chSeen.add(e.id);if(!['yes','signed','out','gong','off'].includes(e.k))return;
    const go=e.go||e.at,t=rt();if(t-go>(e.k==='gong'||e.k==='off'?45000:25000))return; // old news by the time this screen heard
    if(e.dv===DEVID&&go>t+800)chCount(e,go);
    chQ.push(e)});
  chQ.sort((a,b)=>(a.go||a.at)-(b.go||b.at));
  if(chOn&&Date.now()<chEnd)return;if(chOn){chClose()}
  const e=chQ[0];if(!e)return;const go=e.go||e.at;if(go>rt())return;chQ.shift();
  if(rt()-go>(e.k==='gong'||e.k==='off'?45000:25000))return;
  if(chQuiet())return;CHLOG.push([e.k,rt()-go]);if(CHLOG.length>20)CHLOG.shift();chPlay(e)}
/* the screen that made the moment: a short count to the moment every screen plays it */
function chCount(e,go){if(chQuiet())return;const L={yes:'Telling every screen',signed:'Telling every screen',out:'The floor hears it',gong:'Ringing it on every screen',off:'Putting it on the board'}[e.k];
  let el=document.getElementById('chcd');if(!el){el=document.createElement('div');el.id='chcd';el.setAttribute('role','status');document.body.appendChild(el)}
  clearInterval(chCD);const draw=()=>{const s=Math.ceil((go-rt())/1000);if(s<=0){clearInterval(chCD);el.remove();return}el.innerHTML=`<span>${L}</span><b class="num">${s}</b>`};draw();chCD=setInterval(draw,200)}
function chClose(){const el=document.getElementById('cheer');if(el)el.remove();chOn=null;chEnd=0}
const CHCONF=()=>Array.from({length:34},(_,k)=>`<i style="--x:${(k*37)%100}%;--d:${(k*53)%700}ms;--r:${(k*71)%360}deg;--c:${['#f8d43b','#7fb8ff','#2fd17a','#ffffff','#d93a2b'][k%5]};--s:${.7+((k*13)%7)/10}"></i>`).join('');
const CHGONG=`<span class="chgong" aria-hidden="true"><span class="cgs"><i></i></span><span class="cgm"></span><span class="cgw"></span><span class="cgw w2"></span></span>`;
function chPlay(e){const me=chMe(),mine=chMine(e,me),fin=chFin(),passedMe=e.k==='off'&&!!me&&(e.passed||[]).includes(me);
  let size='ban',ic='🎉',t='',s='',btn='',snd='',buzz=null;
  if(e.k==='yes'){snd='accept';
    if(mine){size='big';t=`${chCust(e)} said YES!`;s=`${e.car?esc(e.car)+' · ':''}The desk has it. Stay with them; finance is next.`;buzz=[80,60,80,60,220]}
    else{t=`${chWho(e)}: ${chCust(e)} said yes`;s=fin?'Coming your way soon.':(e.car?'On the '+esc(e.car):'')}}
  else if(e.k==='signed'){ic='✍️';snd='signed';
    if(mine){size='big';t=`Signed!`;s=`${chCust(e)} signed with ${esc(e.mgr||'finance')}. Get the car ready; the gong is next.`;buzz=[60,40,160]}
    else{t=`${chCust(e)} signed with ${esc(e.mgr||'finance')}`;s=chWho(e)+'’s deal'}}
  else if(e.k==='out'){ic='🔔';snd='moment';
    const q=me&&typeof myGongs==='function'?myGongs(me).find(x=>+x.id===+e.did):null;
    if(mine){size='big';t='Gong time!';s=`${chCust(e)} is out of finance. Walk them to the gong and let them ring it.`;buzz=[120,80,120];
      if(q)btn=`<button type="button" class="go chring" data-chring="${q.id}">🔔 ${chCust(e)} rang it</button>`}
    else{t=`${chCust(e)} is coming out of finance`;s=`${chWho(e)}’s customer · the gong is next.`}}
  else if(e.k==='gong'){size='gong';snd='gong';buzz=[60,40,220];ic='';
    t=`${e.c?esc(e.c):'Our customer'} rang the gong!`;s=`${esc(e.cs||carShort(e.car)||'Their new car')} · with ${chWho(e)}${e.first?' · first delivery of the day':''}${e.bb?' · a be-back':''}`}
  else if(e.k==='off'){snd='celeb';ic='🏁';const r1=(e.r1||[0])[0],r0=(e.r0||[0])[0],u1=(e.u1||[0])[0];
    if(mine){size='big';t=`${fu(u1)} this month`;
      s=[r1&&r0&&r1<r0?`▲ Up to #${r1}`+(e.passed&&e.passed.length?' · passed '+e.passed.map(n=>esc(first(n))).join(', '):''):r1===1?'#1 on the floor':r1?'#'+r1+' on the floor':'',
        e.tied&&e.tied.length?'Tied with '+e.tied.map(n=>esc(first(n))).join(', '):'',
        e.solo?'🎯 Closed it solo, no T.O.'+(e.so>1?' · '+fu(e.so)+' this month':''):'',e.save?'🤝 Team save: the T.O. turned the not-yet'+(e.sv>1?' · '+fu(e.sv)+' saves this month':''):'',e.gl?'📋 Worked the plan: '+(/^[AF]/.test(e.gl)?'an ':'a ')+esc(e.gl)+' visit':'',e.hot>=2?`🔥 ${fu(e.hot)} today, you’re heating up`:'',e.st>1?e.st+'-day streak':'',e.nxt&&e.gap>0?`${fu(e.gap)} behind ${esc(first(e.nxt))}`:''].filter(Boolean).join('<br>');buzz=[60,40,60,40,200]}
    else if(passedMe){size='big';ic='⚡';t=`${esc(first(e.sp))} just passed you`;s=`They’re at ${fu(u1)}. One delivery takes it back.`}
    else{t=`${chWho(e)} delivered: ${fu(u1)} for the month`;s=e.solo?'🎯 Closed it solo, no T.O.':e.save?'🤝 Team save with the desk':e.gl?'📋 Worked the plan: '+(/^[AF]/.test(e.gl)?'an ':'a ')+esc(e.gl)+' visit':r1&&r0&&r1<r0?'Up to #'+r1+(e.passed&&e.passed.length?', passed '+e.passed.map(n=>esc(first(n))).join(', '):''):(e.hot>=2?'🔥 '+fu(e.hot)+' today':'')}}
  if(!t)return;
  const el=document.createElement('div');el.id='cheer';el.className='ch '+size+' k-'+e.k;
  el.innerHTML=size==='ban'?`<div class="chb" role="status"><span class="ci" aria-hidden="true">${ic}</span><span><b>${t}</b>${s?`<small>${s}</small>`:''}</span></div>`
    :`<div class="chc" role="alertdialog" aria-label="${t.replace(/<[^>]+>/g,'')}"><div class="chconf" aria-hidden="true">${size==='gong'||e.k!=='signed'?CHCONF():''}</div>${size==='gong'?CHGONG:`<span class="ci" aria-hidden="true">${ic}</span>`}<h2>${t}</h2>${s?`<p>${s}</p>`:''}${btn}<button type="button" class="chx" aria-label="Close">✕</button></div>`;
  document.body.appendChild(el);chOn=e;chEnd=Date.now()+(size==='ban'?4800:size==='gong'?7000:btn?12000:6500);
  el.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.chring){const id=b.dataset.chring;b.disabled=true;ping('gong',[60,40,220]);setTimeout(()=>{act(()=>ringGong(id,me))},900)}chClose()});
  if(snd)ping(snd,buzz||undefined)}
setInterval(chTick,400);
