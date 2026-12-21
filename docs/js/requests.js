/* Before finance: everything the salesperson collects before the customer goes in.
   The list builds itself from the deal (rqAuto), and the desk can add to it: a desk manager taps what they need (proof of income, proof of residence, a picture of the miles...),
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
 {id:'cosig',l:'Co-signer’s license and insurance',g:'paper',ck:'cosig',tip:'Both, same as the buyer’s.'},
 {id:'olap',l:'Their bank’s approval letter or check',g:'paper',ck:'olap',tip:'Check the amount and the date it runs out.'},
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
const RQNA='Doesn’t apply',RQNO=['Not with them','Sending it later','They said no',RQNA];
const RQLATE=10; // minutes before an ask turns red

/* a key says whose list it is: g12 = guest 12 on the lot, d45 = deal 45 (in finance or out for delivery) */
const rqObj=k=>k[0]==='g'?S.g[+k.slice(1)]:dealRef(+k.slice(1));
const rqLabel=(id,r)=>(RQI[id]||{}).l||(r&&r.l)||id;
const rqShort=(id,r)=>{const q=RQI[id];return !q?(r&&r.l)||id:q.g==='paper'?q.a||q.l:(q.g==='trade'?'Trade ':'New car ')+(q.a||q.l).replace(/^[A-Z](?=[a-z])/,c=>c.toLowerCase())};
/* came in: ticked here, or ticked on the checklist it shares */
const rqCk=(o,id)=>{if(id==='capp'&&((o.f||{}).capp==='Yes'||((S.g[o.gid]||{}).f||{}).capp==='Yes'))return true;const c=(RQI[id]||{}).ck;return !!(c&&((o.ck0&&o.ck0[c])||(o.ck&&o.ck[c])))};
/* what this guest's deal always needs, worked out from how they pay, their trade and who's on the loan. It starts once there's a
   car, a trade walk or numbers, so most of it is in hand before they say yes. The desk doesn't have to ask for any of it.
   POI and POR aren't here on purpose: not every lender wants them, so the desk asks when they're needed. */
function guestDeal(g){const f=gF(g);return {gid:g.id,t:f.pay==='Cash'||ppCashYes(g)?'cash':'finance',dl:'lot',dd:g.dd?1:0}}
function ppCashYes(g){const r=typeof ppLatest==='function'&&ppLatest(g);return !!(r&&(r.cash||ppPicked(r)&&ppPicked(r).cash))}
const rqYes=g=>!!(gAt(g,YES)||g.dd);
function rqAuto(g){if(!g||g.st!=='lot'||!g.ts)return [];const yes=rqYes(g);if(!yes&&!['pick','trade','nums'].some(k=>g.ts[k]))return [];
  const x=dealFacts(guestDeal(g)),tr=yes?!x.noTrade:gF(g).hastrade==='Yes';
  return ['dl','ins',...(x.cosig?['cosig']:[]),...(x.own?['olap']:x.fin?['capp']:[]),...(tr?['tmi','tpic','tvin','ttl','treg']:[]),'bmi','bvin']}
/* one ask: saved once someone asked or answered, otherwise a blank from the automatic list */
const rqR=(o,id)=>(o.rq||{})[id]||{at:0,by:'',s:''};
const rqIds=o=>{if(!o)return [];const a=Object.keys(o.rq||{}).sort((x,y)=>o.rq[x].at-o.rq[y].at);return [...a,...rqAuto(o).filter(id=>!a.includes(id))]};
const rqSt=(o,id)=>{const r=(o.rq||{})[id];return !r&&!rqAuto(o).includes(id)?'':rqR(o,id).s==='got'||rqCk(o,id)?'got':rqR(o,id).s==='no'?'no':'ask'};
const rqOpenN=o=>rqIds(o).filter(id=>rqSt(o,id)==='ask').length;
/* still missing before finance: not in, or can't be had. "Doesn't apply" is settled. */
const rqOk=(o,id)=>rqSt(o,id)==='got'||rqSt(o,id)==='no'&&rqR(o,id).why===RQNA;
const rqMiss=o=>rqIds(o).filter(id=>!rqOk(o,id));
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
function rqAnswer(k,id,s,who,x){const t=now();rqUpd(k,o=>{const r=o.rq[id]||(o.rq[id]={at:t,by:'',s:''}),q=RQI[id]||{};
    if(s===''){r.s='';delete r.t;delete r.who;delete r.why;delete r.v}
    else{r.s=s;r.t=t;r.who=who;if(s==='no'){r.why=x||'';delete r.v}else{delete r.why;if(q.mi&&x)r.v=rqMi(x)}}
    if(q.ck){const f=k[0]==='g'?'ck0':'ck';o[f]=o[f]||{};if(s==='got')o[f][q.ck]=1;else delete o[f][q.ck]}
    /* the trade's miles are an answer on the guest sheet too */
    if(q.mi==='t'&&s==='got'&&r.v){const g=k[0]==='g'?o:S.g[o.gid];if(g){g.f=g.f||{};g.f.tmi=r.v.toLocaleString()}}})}
/* sent to finance: what the desk asked for goes with the deal, and comes back if the desk undoes it */
function rqToDeal(g,d){d.rq={};/* anything still missing goes along, so nobody loses track of it */const st0=g.st;g.st='lot';rqIds(g).forEach(id=>{const r=JSON.parse(JSON.stringify(rqR(g,id)));if(!r.at)r.at=now();if(rqSt(g,id)==='got')r.s='got';d.rq[id]=r});d.miss=rqMiss(g).length;g.st=st0;if(d.miss)addLog(`${short(d.cu)} went to finance with ${d.miss} still missing`);Object.keys(d.rq).forEach(id=>{const c=(RQI[id]||{}).ck;if(c&&CKI[c]&&CKI[c].stip){d.stip=d.stip||{};d.stip[c]=1}})}
function rqToGuest(d,g){if(d.rq&&Object.keys(d.rq).length)g.rq=JSON.parse(JSON.stringify(d.rq))}
/* for Copy for DriveCentric */
function rqCopy(g){const d=g.st==='fin'&&Object.values(S.deals).concat(Object.values(S.post)).find(x=>x.gid===g.id),o=d&&d.rq?d:g,L=rqIds(o);if(!L.length)return [];
  return ['','PAPERWORK AND PICTURES',...L.map(id=>{const r=rqR(o,id),s=rqSt(o,id),m=rqMiTxt(o,id,r);return `${rqLabel(id,r)}: ${s==='got'?'got it'+(m?', '+m:''):s==='no'?'could not get it'+(r.why?' ('+r.why.toLowerCase()+')':''):'still needed'}`})]}

/* ===== the desk's side ===== */
let rqFor='',rqSel=new Set(),rqTxt='',rqList='',rqGate=0,rqPass=0;
const rqTyping=()=>{const a=document.activeElement;return !!(a&&a.classList&&a.classList.contains('rqtxt'))};
const rqNames=(o,L,n)=>L.slice(0,n).map(id=>rqShort(id,rqR(o,id))).join(', ')+(L.length>n?` +${L.length-n}`:'');
function rqDesk(k){const o=rqObj(k);if(!o)return '';const ids=rqIds(o),t=now(),open=rqFor===k,sp=first(o.sp)||'the salesperson',miss=rqMiss(o),dn=ids.length-miss.length,n=rqSel.size+(rqTxt.trim()?1:0),lo=rqList===k;
  const chip=id=>{const r=rqR(o,id),s=rqSt(o,id),m=r.at?mins(t-r.at):0,mi=rqMiTxt(o,id,r);
    return `<button type="button" class="rqs ${s}${s==='ask'&&r.by&&m>=RQLATE?' late':''}${rqMiOff(o,id,r)?' diff':''}${rqOk(o,id)&&s==='no'?' na':''}" data-rqx="${k}" data-id="${id}" aria-label="${esc(rqLabel(id,r))}. Tap twice: not needed">${s==='got'?'✓ ':s==='no'?'✕ ':''}${esc(rqShort(id,r))}<small>${s==='got'?esc(mi):s==='no'?esc(r.why||'can’t get it'):r.by?'asked '+m+'m':''}</small></button>`};
  return `<div class="rqd">${ids.length?`<button type="button" class="rqbar${miss.length?'':' ok'}" data-rql="${k}" aria-expanded="${lo}"><span><b>${miss.length?'Before finance':'Ready for finance'}</b><b class="num">${dn}/${ids.length}</b></span><i><i style="width:${Math.round(dn/ids.length*100)}%"></i></i>${miss.length?`<small>Missing: ${esc(rqNames(o,miss,3))}</small>`:''}</button>${lo?`<div class="rqss">${ids.map(chip).join('')}</div>`:''}`:''}
    <button type="button" class="ghost rqopen" data-rqo="${k}" aria-expanded="${open}">${open?'Close':'Ask for something'+(ids.length?' else':'')}</button>
    ${open?`<div class="rqp"><div class="rqq">${RQSET.map(([l,a],i)=>`<button type="button" data-rqset="${i}" aria-pressed="${a.every(x=>rqSel.has(x))}">${esc(l)}</button>`).join('')}</div>
      ${RQG.map(([g,l])=>`<span class="cap">${esc(l)}</span><div class="chips">${RQ.filter(q=>q.g===g).map(q=>`<button type="button" data-rqc="${q.id}" aria-pressed="${rqSel.has(q.id)}">${q.pic?'<i aria-hidden="true">📷</i> ':''}${esc(q.g==='paper'?q.l:q.a||q.l)}${rqSt(o,q.id)==='ask'?` <small>${rqR(o,q.id).by?'asked':'on the list'}</small>`:rqSt(o,q.id)==='got'?' <small>✓ in</small>':''}</button>`).join('')}</div>`).join('')}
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
  el.querySelectorAll('[data-rql]').forEach(b=>b.onclick=()=>{rqList=rqList===b.dataset.rql?'':b.dataset.rql;redraw()});
  /* not enough in hand: finish the list first, or send anyway on purpose */
  el.querySelectorAll('[data-rqfin]').forEach(b=>b.onclick=()=>{const id=+b.dataset.id,g=S.g[id],w=b.dataset.rqfin;rqGate=0;if(!g)return redraw();
    if(w==='ask'){rqAsk('g'+id,rqMiss(g).filter(x=>RQI[x]),'',by);ptoast(first(g.sp)+' has the list.')}
    if(w==='any'){rqPass=id;redraw();const x=el.querySelector(`[data-gf="${id}"]`);if(x)x.click();return}redraw()});
  el.querySelectorAll('[data-rqx]').forEach(b=>b.onclick=()=>{const k=b.dataset.rqx,id=b.dataset.id;if(!twoTap(b,'Tap again: not needed'))return;
    if(rqAuto(rqObj(k)).includes(id)){rqAnswer(k,id,'no',by,RQNA);return redraw()}
    rqUpd(k,o=>{const c=(RQI[id]||{}).ck;if(c&&o.stip&&rqSt(o,id)!=='got')delete o.stip[c];delete o.rq[id]});redraw()})}
/* the button that sends a guest to finance: green when everything is in, a check first when it isn't */
function rqSend(g){const m=rqMiss(g);
  if(!m.length||rqPass===g.id||demoOn()&&S.demo.tour)return `<button type="button" class="gfin" data-gf="${g.id}">Send to finance</button>`;
  return rqGate===g.id?`<div class="rqgate" role="alertdialog" aria-label="Not ready for finance"><b>${m.length} still missing</b><span>${esc(rqNames(g,m,20))}</span><button type="button" class="go" data-rqfin="ask" data-id="${g.id}">Have ${esc(first(g.sp))} finish first</button><button type="button" class="ghost" data-rqfin="any" data-id="${g.id}">Send anyway</button></div>`
    :`<button type="button" class="gfin wait" data-gf="${g.id}">Not ready for finance · ${m.length} missing</button>`}
/* a sound at the desk when something comes in or can't be had */
let rqHeard=null;
function rqDeskPing(list){const k=list.flatMap(([key,o])=>Object.keys(o.rq||{}).filter(id=>o.rq[id].by&&rqSt(o,id)!=='ask').map(id=>key+id+rqSt(o,id)));if(rqHeard&&k.some(x=>!rqHeard.includes(x)))ping('moment');rqHeard=k}

/* ===== the salesperson's side: the guest sheet and the deliveries phone ===== */
let rqNo='';const rqTab={},rqOpenC={};
const RQSHOW=4; // more than this and the list splits into Papers / Their trade / Car they're buying
function rqCard(k){const o=rqObj(k),ids=rqIds(o);if(!ids.length)return '';const ask=ids.filter(id=>rqSt(o,id)==='ask'),dn=ids.filter(id=>rqSt(o,id)!=='ask'),miss=rqMiss(o),t=now(),lot=k[0]==='g',by=[...new Set(ask.map(id=>rqR(o,id).by).filter(Boolean))].map(first);
  /* before they've said yes, and with nothing the desk is waiting on, it's one line that opens */
  const small=lot&&!rqYes(o)&&!by.length,open=rqOpenC[k]!=null?rqOpenC[k]:!small&&ask.length;
  const gr=id=>(RQI[id]||{g:'else'}).g,tabs=ask.length>RQSHOW?[...RQG,['else','Something else']].map(([g,l])=>[g,l,ask.filter(id=>gr(id)===g)]).filter(x=>x[2].length):[];
  const urgent=ask.find(id=>rqR(o,id).by),tab=tabs.length?(tabs.find(x=>x[0]===rqTab[k])||tabs.find(x=>urgent&&x[0]===gr(urgent))||tabs[0]):null;
  const row=id=>{const r=rqR(o,id),q=RQI[id]||{},nk=k+id;return `<div class="rqi${r.by&&mins(t-r.at)>=RQLATE?' late':''}" data-k="rq${nk}" data-v="${r.at}"><div class="rqt"><b>${q.pic?'📷 ':''}${esc(rqLabel(id,r))}${r.by?` <span class="num">${esc(first(r.by))} asked · ${mins(t-r.at)}m</span>`:''}</b>${q.tip?`<span class="meta">${esc(q.tip)}</span>`:''}</div>
      ${rqNo===nk?`<div class="chips">${RQNO.map(w=>`<button type="button" data-rqwhy="${esc(w)}" data-rk="${k}" data-id="${id}">${w}</button>`).join('')}<button type="button" data-rqnox="1">Back</button></div>`
      :`<div class="rqb">${q.mi?`<input class="num" inputmode="numeric" maxlength="9" data-rqv="${nk}" aria-label="Miles on the dash" placeholder="Miles on the dash">`:''}<button type="button" class="go" data-rqgot="${id}" data-rk="${k}">Got it</button><button type="button" class="ghost" data-rqcant="${nk}">Can’t</button></div>`}</div>`};
  const x=lot?dealFacts(guestDeal(o)):null,fin=lot&&rqYes(o)?CK.filter(c=>c.grp==='cust'&&c.own==='f'&&ckFits(guestDeal(o),c,x)):[];
  return `<section class="card rqcard${miss.length?'':' done'}${small?' small':''}" data-k="rqc${k}" data-v="${ask.length}" aria-label="Before finance"><button type="button" class="hd" data-rqcard="${k}" data-now="${open?1:0}" aria-expanded="${!!open}"><span><h3>${!lot?'Still needed':miss.length?'Before finance':'Ready for finance'}</h3><span class="meta">${miss.length?(by.length?esc(by.join(' and '))+(by.length>1?' are':' is')+' waiting on some of this':small?'Get these while they look and drive':'Get these before they go in')+(x?` · ${x.cash?'cash':x.own?'their own bank':'financing'}${tradeOn(o,x)?' · trade':''}${x.cosig?' · co-signer':''}`:''):'Everything is in. The desk can see it.'}</span></span><b class="num" style="color:${miss.length?'var(--yel)':'var(--ok)'}">${ids.length-miss.length}/${ids.length} <i aria-hidden="true">${open?'▴':'▾'}</i></b></button>
    ${open?`${tabs.length?`<div class="rqtabs" role="tablist">${tabs.map(z=>`<button type="button" role="tab" aria-selected="${z===tab}" data-rqtab="${z[0]}" data-rk="${k}">${z[1]} <b class="num">${z[2].length}</b></button>`).join('')}</div>`:''}
    ${(tab?tab[2]:ask).map(row).join('')}
    ${dn.length?`<div class="rqdn">${dn.map(id=>{const r=rqR(o,id),s=rqSt(o,id),m=rqMiTxt(o,id,r);return `<button type="button" class="${s}${rqOk(o,id)&&s==='no'?' na':''}" data-rqundo="${id}" data-rk="${k}">${s==='got'?'✓':'✕'} ${esc(rqShort(id,r))}${m?' · '+esc(m):s==='no'&&r.why?' · '+esc(r.why.toLowerCase()):''}</button>`}).join('')}</div>`:''}
    <span class="meta rqdc">Pictures and papers go on their DriveCentric profile, never in this sheet.${fin.length?' Finance collects: '+fin.map(c=>esc(ckLabel(c.id,'lot',x).toLowerCase().replace(' collected',''))).join(', ')+'.':''}</span>`:''}</section>`}
const tradeOn=(o,x)=>rqYes(o)?!x.noTrade:gF(o).hastrade==='Yes';
/* returns true when the tap was one of ours */
function rqTap(b,me,redraw){const d=b.dataset,k=d.rk;
  if(d.rqcard){rqOpenC[d.rqcard]=d.now==='1'?0:1;redraw();return true}
  if(d.rqtab){rqTab[k]=d.rqtab;redraw();return true}
  if(d.rqcant){rqNo=d.rqcant;redraw();return true}
  if(d.rqnox){rqNo='';redraw();return true}
  if(d.rqwhy){rqNo='';rqAnswer(k,d.id,'no',me,d.rqwhy);ptoast('The desk can see why.');redraw();return true}
  if(d.rqgot){const q=RQI[d.rqgot]||{};let v='';if(q.mi){const i=document.querySelector(`[data-rqv="${k+d.rqgot}"]`);v=i?i.value:'';if(!rqMi(v)){if(i)i.focus();ptoast('Type the miles you see on the dash first.');return true}if(document.activeElement)document.activeElement.blur()}
    rqAnswer(k,d.rqgot,'got',me,v);const o=rqObj(k);ptoast(o&&!rqMiss(o).length?'That’s everything. Ready for finance.':'The desk can see it.');redraw();return true}
  if(d.rqundo){if(twoTap(b,'Tap again to undo')){rqAnswer(k,d.rqundo,'',me);redraw()}return true}
  return false}
const rqKeys=(k,o)=>Object.keys(o.rq||{}).filter(id=>o.rq[id].by&&rqSt(o,id)==='ask').map(id=>'q'+k+id+':'+o.rq[id].at);
