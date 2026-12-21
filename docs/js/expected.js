/* Showroom OS · an AKRD product (AK Randall Digital, akrandall.com).
   DriveCentric → guest sheet. The DC Dialer (a bookmark that runs inside DriveCentric) reads the open customer card
   and hands over a small packet: first and last name, how they came in, the car, the trade and one line on why
   they're coming. Never a phone number or email. DriveCentric stays the record; this only saves retyping.

   Three ways the packet arrives (all end up in exTake):
     1. The dialer opens this guest sheet in another tab and sends it straight across (postMessage).
     2. The dialer copies it, and the salesperson taps "Paste from DriveCentric" (or pastes into Quick fill).
     3. On a tablet, the same paste works if the packet was texted or AirDropped to it.
   Two kinds of packet:
     arrive  they're here now: the New guest form opens filled in, the salesperson taps Start the visit.
     expect  an appointment: they go on the Expected list (guest sheet and desk) until they show up.

   Packet text: "FTK1:" + base64url(JSON). Fields: v, mode, fn, ln, src, bbf, sk, ymm, tymm, qf, why, at, sp, k,
   tp (counts only, from DriveCentric's activity: c calls, t texts and e emails sent, r replies, a appointments, v visits, age days since the first one, last days since the last). */
'use strict';
const EXSRC=['fresh','internet','phone','back'],EXSRC1=['fresh','internet','phone'];
const exClean=t=>String(t==null?'':t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'').replace(/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g,'').replace(/\s+/g,' ').trim();
/* the touch counts: whole numbers only, nothing else gets through */
const tpClean=o=>{if(!o||typeof o!=='object')return null;const r={};['c','t','e','r','a','v','age','last'].forEach(k=>{const n=Math.round(+o[k]);if(n>=0&&n<10000)r[k]=n});return Object.keys(r).length?r:null};
const exCap=w=>exClean(w).replace(/(^|[\s'’-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).slice(0,30);
/* read a packet from pasted text or a message; returns a clean packet or null */
function exParse(x){let o=x;
  if(typeof x==='string'){const m=x.match(/FTK1:([A-Za-z0-9_-]{10,})/);if(!m)return null;
    try{const b=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'));o=JSON.parse(decodeURIComponent(escape(b)))}catch(e){return null}}
  if(!o||typeof o!=='object'||o.t!=='ftk-dc')return null;
  const fn=exCap(o.fn),ln=exCap(o.ln);if(!fn)return null;
  const at=+o.at>0?+o.at:0;
  const isScan=o.mode==='scan'&&typeof Blob!=='undefined'&&o.file instanceof Blob;
  return {mode:isScan?'scan':o.mode==='proposal'?'proposal':o.mode==='expect'&&at?'expect':'arrive',pr:o.mode==='proposal'?o.pr:null,file:isScan?o.file:null,fname:exClean(o.fname).slice(0,80),fn,ln,src:EXSRC.includes(o.src)?o.src:'internet',bbf:EXSRC1.includes(o.bbf)?o.bbf:'',
    sk:/^[A-Z0-9-]{3,12}$/i.test(o.sk||'')?String(o.sk).toUpperCase():'',ymm:exClean(o.ymm).slice(0,40),tymm:exClean(o.tymm).slice(0,40),
    qf:exClean(o.qf).slice(0,240),why:exClean(o.why).slice(0,160),tp:tpClean(o.tp),at,sp:exClean(o.sp).slice(0,40),k:exClean(o.k).slice(0,60)||(fn+' '+ln).toLowerCase()}}
/* the expected list: still coming (not arrived, not a no-show), soonest first */
const exAll=()=>Object.values(S.ex||{});
const exOpen=sp=>exAll().filter(x=>!x.arr&&!x.ns&&(!sp||x.sp===sp)).sort((a,b)=>a.at-b.at);
const exToday=sp=>{const end=new Date(now());end.setHours(23,59,59,999);return exOpen(sp).filter(x=>x.at<=end.getTime())};
const exName=x=>(x.fn+' '+(x.ln||'')).trim();
/* "4:30pm", "Tue 11am", or "late 20m" */
function exWhen(x){const t=now(),d=new Date(x.at),late=t-x.at;
  if(late>10*60000)return 'late '+(late<3600000?mins(late)+'m':Math.floor(late/3600000)+'h');
  const sameDay=d.toDateString()===new Date(t).toDateString();
  return (sameDay?'':DAYS[d.getDay()]+' ')+clock(x.at).replace(/\s?([AP])M/i,(m,a)=>a.toLowerCase()+'m')}
/* save an expected guest (an appointment set in DriveCentric). Same person twice updates the one already there. */
function exAdd(p,me){let id=0;act(()=>{const old=exOpen().find(x=>x.k===p.k);id=old?old.id:S.exseq++;
  S.ex[id]=Object.assign(old||{id,made:now()},{fn:p.fn,ln:p.ln,src:p.src,bbf:p.bbf,sk:p.sk,ymm:p.ymm,tymm:p.tymm,qf:p.qf,why:p.why,tp:p.tp||null,at:p.at,k:p.k,sp:S.sp.some(x=>x.n===p.sp)?p.sp:(me||p.sp||'')});
  addLog(`${first(S.ex[id].sp||'Someone')} expects ${short(exName(S.ex[id]))} at ${clock(p.at)}${old?' (updated)':''}`)});return id}
function exNoShow(id){act(()=>{const x=S.ex[id];if(!x)return;x.ns=now();addLog(`${short(exName(x))} didn't show (${first(x.sp)})`)})}
/* desk: one line of who's coming today */
function exDeskLine(){const L=exToday();if(!L.length)return '';
  return `<div class="exdesk"><span class="cap">Expected today</span>${L.map(x=>`<span class="exd${now()-x.at>10*60000?' late':''}"><b>${esc(short(exName(x)))}</b> ${esc(exWhen(x))} · ${esc(first(x.sp))}${x.ymm||x.sk?' · '+esc(x.ymm||x.sk):''}</span>`).join('')}</div>`}
