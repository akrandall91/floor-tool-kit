/* What the desk asks for: a desk manager taps what they need (proof of income, proof of residence, a picture of the miles...),
   the salesperson gets it as a short list, and the desk sees each one come in.

   Saved on the guest (g.rq) while they're on the lot, then on the deal (d.rq) once they go to finance:
     rq[id] = {at, by, s: '' waiting | 'got' | 'no', t: when it was answered, who, v: the miles read, why: why not, l: the words for a typed-in ask}
   Pictures and papers never come into Showroom OS. They go on the customer's DriveCentric profile; only the tick and the miles are kept here.

   ck   the same thing on the delivery checklist (process.js), so one tick counts in both places
   mi   the salesperson types the miles they read: 't' = the trade, 'b' = the car they're buying */
'use strict';
const RQ=[
 {id:'poi',l:'Proof of income',a:'POI',g:'paper',ck:'stinc',tip:'Recent pay stubs, or whatever the lender asked for.'},
 {id:'por',l:'Proof of residence',a:'POR',g:'paper',ck:'stres',tip:'Utility bill or lease with the address they live at now.'},
 {id:'dl',l:'Driver’s license',g:'paper',ck:'dl',tip:'Front and back. Check that it hasn’t expired.'},
 {id:'ins',l:'Insurance',g:'paper',ck:'binder',tip:'Their card, or the binder for the new car.'},
 {id:'capp',l:'Credit app',g:'paper',tip:'Send the store link, or do it with them on the iPad.'},
 {id:'ref',l:'References',g:'paper',ck:'stref',tip:'Names and numbers go in DriveCentric, not here.'},
 {id:'bank',l:'Bank statements',g:'paper',ck:'stbank',tip:'The pages the lender asked for.'},
 {id:'phone',l:'Phone bill',g:'paper',ck:'stphone',tip:'In their name.'},
 {id:'tmi',l:'Trade: picture of the miles',a:'Miles',g:'trade',mi:'t',pic:1,tip:'Key on, whole dash in the shot, so warning lights show too.'},
 {id:'tpic',l:'Trade: pictures inside and out',a:'Pictures',g:'trade',pic:1,tip:'Four corners, interior, tires and any damage.'},
 {id:'tvin',l:'Trade: picture of the VIN',a:'VIN',g:'trade',pic:1,tip:'Door jamb sticker or the corner of the windshield.'},
 {id:'ttl',l:'Trade: title or payoff info',a:'Title or payoff',g:'trade',ck:'trade',tip:'Title if it’s paid off. If they still owe: the lender and a payoff.'},
 {id:'treg',l:'Trade: registration and keys',a:'Registration + keys',g:'trade',ck:'tkeys',tip:'Ask about the second key now, not at delivery.'},
 {id:'bmi',l:'Car they’re buying: picture of the miles',a:'Miles',g:'buy',mi:'b',pic:1,tip:'Key on, so the odometer is easy to read.'},
 {id:'bpic',l:'Car they’re buying: pictures',a:'Pictures',g:'buy',pic:1,tip:'Get anything they pointed out.'},
 {id:'bvin',l:'Car they’re buying: stock tag and VIN',a:'Stock tag + VIN',g:'buy',pic:1,tip:'So the paperwork is on the right car.'},
 {id:'bwe',l:'Car they’re buying: anything promised',a:'Anything promised',g:'buy',tip:'Second key, touch-up, mats. Tell the desk what they were told.'}];
const RQI=Object.fromEntries(RQ.map(r=>[r.id,r]));
const RQG=[['paper','Papers'],['trade','Their trade'],['buy','Car they’re buying']];
/* one tap picks the usual group */
const RQSET=[['Lender papers',['poi','por','dl','ins']],['Whole trade',['tmi','tpic','tvin','ttl','treg']],['Both miles',['tmi','bmi']]];
const RQNO=['Not with them','Sending it later','They said no','Doesn’t apply'];
const RQLATE=10; // minutes before an ask turns red

/* a key says whose list it is: g12 = guest 12 on the lot, d45 = deal 45 (in finance or out for delivery) */
const rqObj=k=>k[0]==='g'?S.g[+k.slice(1)]:dealRef(+k.slice(1));
const rqLabel=(id,r)=>(RQI[id]||{}).l||(r&&r.l)||id;
const rqShort=(id,r)=>{const q=RQI[id];return !q?(r&&r.l)||id:q.g==='paper'?q.a||q.l:(q.g==='trade'?'Trade ':'New car ')+(q.a||q.l).replace(/^[A-Z](?=[a-z])/,c=>c.toLowerCase())};
/* came in: ticked here, or ticked on the checklist it shares */
const rqCk=(o,id)=>{const c=(RQI[id]||{}).ck;return !!(c&&((o.ck0&&o.ck0[c])||(o.ck&&o.ck[c])))};
const rqSt=(o,id)=>{const r=(o.rq||{})[id];return !r?'':r.s==='got'||rqCk(o,id)?'got':r.s==='no'?'no':'ask'};
const rqIds=o=>Object.keys((o&&o.rq)||{}).sort((a,b)=>o.rq[a].at-o.rq[b].at);
const rqOpenN=o=>rqIds(o).filter(id=>rqSt(o,id)==='ask').length;
const rqMi=v=>{const n=+String(v||'').replace(/[^\d]/g,'');return n>0&&n<1000000?n:0};
/* the miles the lot list has for the car they're buying, to compare with what's on the dash */
const rqListed=o=>{const v=typeof IMAP!=='undefined'&&o.sk&&IMAP.get(o.sk);return v?rqMi(v.mi):0};
function rqMiTxt(o,id,r){if(!r||!r.v)return '';const n=rqMi(r.v),L=(RQI[id]||{}).mi==='b'?rqListed(o):0,df=L?n-L:0;
  return n.toLocaleString()+' mi'+(L&&Math.abs(df)>=100?` · listed ${L.toLocaleString()}`:'')}
const rqMiOff=(o,id,r)=>{const L=(RQI[id]||{}).mi==='b'&&r&&r.v?rqListed(o):0;return !!L&&Math.abs(rqMi(r.v)-L)>=100};

function rqUpd(k,fn){const f=o=>{if(!o.rq)o.rq={};fn(o)};if(k[0]==='g')gupd(+k.slice(1),f);else act(()=>{const o=rqObj(k);if(o)f(o)})}
/* a typed-in ask never carries a phone number or an email */
const rqScrub=t=>String(t||'').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'').replace(/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g,'').replace(/\s{2,}/g,' ').trim();
/* the desk asks. ids = things from RQ, txt = something typed in */
function rqAsk(k,ids,txt,by){const t=now(),own='x'+Math.random().toString(36).slice(2,7);
  rqUpd(k,o=>{ids.forEach(id=>{if(!RQI[id])return;const c=RQI[id].ck;
      /* asked again: it's needed again, even if it was ticked before */
      if(c){if(o.ck0)delete o.ck0[c];if(o.ck)delete o.ck[c];if(k[0]==='d'&&CKI[c]&&CKI[c].stip){o.stip=o.stip||{};o.stip[c]=1}}
      o.rq[id]={at:t,by,s:''}});
    if(txt)o.rq[own]={at:t,by,s:'',l:txt};
    const n=ids.length+(txt?1:0);addLog(`${by} asked ${first(o.sp)} for ${n===1?(txt||rqLabel(ids[0])):n+' things'} · ${short(k[0]==='g'?gName(o):o.cu)}`)})}
/* the salesperson answers: got it (with the miles when it's an odometer), can't get it, or undo */
function rqAnswer(k,id,s,who,x){const t=now();rqUpd(k,o=>{const r=o.rq[id];if(!r)return;const q=RQI[id]||{};
    if(s===''){r.s='';delete r.t;delete r.who;delete r.why;delete r.v}
    else{r.s=s;r.t=t;r.who=who;if(s==='no'){r.why=x||'';delete r.v}else{delete r.why;if(q.mi&&x)r.v=rqMi(x)}}
    if(q.ck){const f=k[0]==='g'?'ck0':'ck';o[f]=o[f]||{};if(s==='got')o[f][q.ck]=1;else delete o[f][q.ck]}
    /* the trade's miles are an answer on the guest sheet too */
    if(q.mi==='t'&&s==='got'&&r.v){const g=k[0]==='g'?o:S.g[o.gid];if(g){g.f=g.f||{};g.f.tmi=r.v.toLocaleString()}}})}
/* sent to finance: what the desk asked for goes with the deal, and comes back if the desk undoes it */
function rqToDeal(g,d){if(!g.rq)return;d.rq=JSON.parse(JSON.stringify(g.rq));Object.keys(d.rq).forEach(id=>{const c=(RQI[id]||{}).ck;if(c&&CKI[c]&&CKI[c].stip){d.stip=d.stip||{};d.stip[c]=1}})}
function rqToGuest(d,g){if(d.rq)g.rq=JSON.parse(JSON.stringify(d.rq))}
/* for Copy for DriveCentric */
function rqCopy(g){const d=g.st==='fin'&&Object.values(S.deals).concat(Object.values(S.post)).find(x=>x.gid===g.id),o=d&&d.rq?d:g,L=rqIds(o);if(!L.length)return [];
  return ['','DESK ASKED FOR',...L.map(id=>{const r=o.rq[id],s=rqSt(o,id),m=rqMiTxt(o,id,r);return `${rqLabel(id,r)}: ${s==='got'?'got it'+(m?', '+m:''):s==='no'?'could not get it'+(r.why?' ('+r.why.toLowerCase()+')':''):'still needed'}`})]}

/* ===== the desk's side ===== */
let rqFor='',rqSel=new Set(),rqTxt='';
const rqTyping=()=>{const a=document.activeElement;return !!(a&&a.classList&&a.classList.contains('rqtxt'))};
function rqDesk(k){const o=rqObj(k);if(!o)return '';const ids=rqIds(o),t=now(),open=rqFor===k,sp=first(o.sp)||'the salesperson',left=rqOpenN(o),n=rqSel.size+(rqTxt.trim()?1:0);
  const chip=id=>{const r=o.rq[id],s=rqSt(o,id),m=mins(t-r.at),mi=rqMiTxt(o,id,r);
    return `<button type="button" class="rqs ${s}${s==='ask'&&m>=RQLATE?' late':''}${rqMiOff(o,id,r)?' diff':''}" data-rqx="${k}" data-id="${id}" aria-label="${esc(rqLabel(id,r))}. Tap twice to take it off">${s==='got'?'✓ ':s==='no'?'✕ ':''}${esc(rqShort(id,r))}<small>${s==='got'?esc(mi):s==='no'?esc(r.why||'can’t get it'):m+'m'}</small></button>`};
  return `<div class="rqd">${ids.length?`<div class="rqsum"><span>${left?`<b>${left}</b> still out`:'<b class="ok">All in</b>'}</span><div class="rqss">${ids.map(chip).join('')}</div></div>`:''}
    <button type="button" class="ghost rqopen" data-rqo="${k}" aria-expanded="${open}">${open?'Close':ids.length?'Ask for more':'Ask for something'}</button>
    ${open?`<div class="rqp"><div class="rqq">${RQSET.map(([l,a],i)=>`<button type="button" data-rqset="${i}" aria-pressed="${a.every(x=>rqSel.has(x))}">${esc(l)}</button>`).join('')}</div>
      ${RQG.map(([g,l])=>`<span class="cap">${esc(l)}</span><div class="chips">${RQ.filter(q=>q.g===g).map(q=>`<button type="button" data-rqc="${q.id}" aria-pressed="${rqSel.has(q.id)}">${q.pic?'<i aria-hidden="true">📷</i> ':''}${esc(q.g==='paper'?q.l:q.a||q.l)}${rqSt(o,q.id)==='ask'?' <small>asked</small>':rqSt(o,q.id)==='got'?' <small>✓ in</small>':''}</button>`).join('')}</div>`).join('')}
      <label class="cap" for="rqtxt">Something else</label><input id="rqtxt" class="rqtxt" maxlength="60" placeholder="Second key, wife’s license…" value="${esc(rqTxt)}">
      <button type="button" class="go" data-rqgo="${k}" ${n?'':'disabled'}>${n?`Ask ${esc(sp)} for ${n}`:'Pick what you need'}</button></div>`:''}</div>`}
/* wires every rqDesk inside el. by = the desk manager's name, redraw = draws the area again */
function rqWire(el,by,redraw){
  el.querySelectorAll('[data-rqo]').forEach(b=>b.onclick=()=>{const k=b.dataset.rqo;rqFor=rqFor===k?'':k;rqSel=new Set();rqTxt='';redraw()});
  el.querySelectorAll('[data-rqc]').forEach(b=>b.onclick=()=>{const id=b.dataset.rqc;if(rqSel.has(id))rqSel.delete(id);else rqSel.add(id);redraw()});
  el.querySelectorAll('[data-rqset]').forEach(b=>b.onclick=()=>{const a=RQSET[+b.dataset.rqset][1],all=a.every(x=>rqSel.has(x));a.forEach(x=>all?rqSel.delete(x):rqSel.add(x));redraw()});
  el.querySelectorAll('.rqtxt').forEach(i=>{const go=()=>{const b=el.querySelector('[data-rqgo]'),n=rqSel.size+(rqTxt.trim()?1:0),o=b&&rqObj(b.dataset.rqgo);if(b){b.disabled=!n;b.textContent=n?`Ask ${first((o||{}).sp)} for ${n}`:'Pick what you need'}};
    i.oninput=()=>{rqTxt=i.value;go()};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=el.querySelector('[data-rqgo]');if(b&&!b.disabled)b.click()}}});
  el.querySelectorAll('[data-rqgo]').forEach(b=>b.onclick=()=>{const k=b.dataset.rqgo,o=rqObj(k),ids=[...rqSel],tx=rqScrub(rqTxt).slice(0,60);if(document.activeElement)document.activeElement.blur();
    rqFor='';rqSel=new Set();rqTxt='';if(!o||!ids.length&&!tx)return redraw();rqAsk(k,ids,tx,by);ptoast('Sent to '+first(o.sp)+'.');redraw()});
  el.querySelectorAll('[data-rqx]').forEach(b=>b.onclick=()=>{const k=b.dataset.rqx,id=b.dataset.id;if(!twoTap(b,'Tap again to take it off'))return;
    rqUpd(k,o=>{const c=(RQI[id]||{}).ck;if(c&&o.stip&&rqSt(o,id)!=='got')delete o.stip[c];delete o.rq[id]});redraw()})}
/* a sound at the desk when something comes in or can't be had */
let rqHeard=null;
function rqDeskPing(list){const k=list.flatMap(([key,o])=>rqIds(o).filter(id=>rqSt(o,id)!=='ask').map(id=>key+id+rqSt(o,id)));if(rqHeard&&k.some(x=>!rqHeard.includes(x)))ping('moment');rqHeard=k}

/* ===== the salesperson's side: the guest sheet and the deliveries phone ===== */
let rqNo='',rqAll='';
const RQSHOW=4; // how many the salesperson sees before 'Show more'
function rqCard(k){const o=rqObj(k),ids=rqIds(o);if(!ids.length)return '';const ask=ids.filter(id=>rqSt(o,id)==='ask'),dn=ids.filter(id=>rqSt(o,id)!=='ask'),t=now(),by=[...new Set(ids.map(id=>o.rq[id].by))].map(first);
  const row=id=>{const r=o.rq[id],q=RQI[id]||{},nk=k+id;return `<div class="rqi${mins(t-r.at)>=RQLATE?' late':''}" data-k="rq${nk}" data-v="${r.at}"><div class="rqt"><b>${q.pic?'📷 ':''}${esc(rqLabel(id,r))} <span class="num">${mins(t-r.at)}m</span></b>${q.tip?`<span class="meta">${esc(q.tip)}</span>`:''}</div>
      ${rqNo===nk?`<div class="chips">${RQNO.map(w=>`<button type="button" data-rqwhy="${esc(w)}" data-rk="${k}" data-id="${id}">${w}</button>`).join('')}<button type="button" data-rqnox="1">Back</button></div>`
      :`<div class="rqb">${q.mi?`<input class="num" inputmode="numeric" maxlength="9" data-rqv="${nk}" aria-label="Miles on the dash" placeholder="Miles on the dash">`:''}<button type="button" class="go" data-rqgot="${id}" data-rk="${k}">Got it</button><button type="button" class="ghost" data-rqcant="${nk}">Can’t</button></div>`}</div>`};
  return `<section class="card rqcard${ask.length?'':' done'}" data-k="rqc${k}" data-v="${ask.length}" aria-label="The desk needs"><div class="hd"><h3>${ask.length?esc(by.join(' and '))+(by.length>1?' need':' needs')+' '+(ask.length===1?'this':'these '+ask.length):'Everything the desk asked for'}</h3><b class="num" style="color:${ask.length?'var(--yel)':'var(--ok)'}">${dn.length}/${ids.length}</b></div>
    ${(rqAll===k?ask:ask.slice(0,RQSHOW)).map(row).join('')}
    ${rqAll!==k&&ask.length>RQSHOW?`<button type="button" class="ghost rqmore" data-rqall="${k}">Show ${ask.length-RQSHOW} more</button>`:''}
    ${dn.length?`<div class="rqdn">${dn.map(id=>{const r=o.rq[id],s=rqSt(o,id),m=rqMiTxt(o,id,r);return `<button type="button" class="${s}" data-rqundo="${id}" data-rk="${k}">${s==='got'?'✓':'✕'} ${esc(rqShort(id,r))}${m?' · '+esc(m):s==='no'&&r.why?' · '+esc(r.why.toLowerCase()):''}</button>`}).join('')}</div>`:''}
    ${ask.length?'<span class="meta rqdc">Pictures and papers go on their DriveCentric profile, never in this sheet.</span>':''}</section>`}
/* returns true when the tap was one of ours */
function rqTap(b,me,redraw){const d=b.dataset,k=d.rk;
  if(d.rqall){rqAll=d.rqall;redraw();return true}
  if(d.rqcant){rqNo=d.rqcant;redraw();return true}
  if(d.rqnox){rqNo='';redraw();return true}
  if(d.rqwhy){rqNo='';rqAnswer(k,d.id,'no',me,d.rqwhy);ptoast('The desk can see why.');redraw();return true}
  if(d.rqgot){const q=RQI[d.rqgot]||{};let v='';if(q.mi){const i=document.querySelector(`[data-rqv="${k+d.rqgot}"]`);v=i?i.value:'';if(!rqMi(v)){if(i)i.focus();ptoast('Type the miles you see on the dash first.');return true}if(document.activeElement)document.activeElement.blur()}
    rqAnswer(k,d.rqgot,'got',me,v);const o=rqObj(k);ptoast(o&&!rqOpenN(o)?'That’s everything. The desk can see it.':'The desk can see it.');redraw();return true}
  if(d.rqundo){if(twoTap(b,'Tap again to undo')){rqAnswer(k,d.rqundo,'',me);redraw()}return true}
  return false}
const rqKeys=(k,o)=>rqIds(o).filter(id=>rqSt(o,id)==='ask').map(id=>'q'+k+id+':'+o.rq[id].at);
