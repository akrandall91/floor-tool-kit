/* ===== Guest sheet: every showroom guest, from hello to finance =====
   Names only (first and last). No phone, no email: DriveCentric keeps those.
   Shared by every screen that shows guests. The tablet's coaching and questions live in guest-coach.js. */
'use strict';
/* how they came to be in the showroom. A be-back first came in as one of the other three, and that is kept too (f.bbf) */
const GSRC={fresh:'Fresh up',internet:'Internet lead',phone:'Phone up',back:'Be-back'};
const GSRC1={fresh:'Fresh up',internet:'Internet lead',phone:'Phone up'};
const OLDSRC={walk:'fresh',appt:'internet'}; // earlier names
const srcOf=x=>OLDSRC[x]||x;
const srcLabel=(src,bbf)=>{src=srcOf(src);return src==='back'?'Be-back'+(GSRC1[bbf]?' ('+GSRC1[bbf].toLowerCase()+')':''):GSRC[src]||''};
const GWHY={car:'A specific car',shop:'Shopping around',trade:'Trading in',pay:'Payment / numbers',other:'Something else'};
const GTEMP={cold:['Cold','#7fb8ff'],warm:['Warm','#f8d43b'],hot:['Hot','#ff8a6b']};
/* id, label, kind: 0 = step, 1 = tapping it calls the desk, 2 = ready for finance */
const GSTEP=[['greet','Greeted',0],['needs','Needs',0],['pick','Car picked',0],['drive','Test drive',0],['trade','Trade to appraisal',1],['nums','Numbers to desk',1],['to','Manager T.O.',1],['yes','Said yes',2]];
const GLEFT={back:'Coming back',look:'Just looking',pay:'Payment',credit:'Credit',else:'Bought elsewhere',other:'Other',fin:'Left from finance'};
/* the waits inside a step: [step that starts it, stamp that ends it, what it's called while open, minutes before it needs attention] */
const GWAIT=[[3,'tdBack','On the test drive',0,'Back from the drive'],[4,'apBack','Waiting on the appraisal',15,'Appraisal back'],[5,'pencil','Waiting on numbers',10,'Numbers back']];
const gName=g=>((g.fn||'')+' '+(g.ln||'')).trim();
const gAll=()=>Object.values(S.g||{});
const gLot=()=>gAll().filter(g=>g.st==='lot');
const gMine=me=>gAll().filter(g=>g.sp===me);
const gF=g=>g.f||{};
const has=v=>Array.isArray(v)?v.length>0:!!v;
const gOrder=g=>(g.ask&&!g.ask.ok?0:g.step===7?1:2)*10+(g.temp==='hot'?0:g.temp==='warm'?1:2);
const gStale=g=>g.st==='lot'&&now()-(g.up||g.at)>15*60000;
function gupd(id,fn){act(()=>{const g=S.g[id];if(!g)return;fn(g);g.up=now();gHeat(g)})}
function gSteps(g,big){return `<div class="gst${big?' big':''}" role="img" aria-label="${esc(GSTEP[g.step][1])}">${GSTEP.map((s,k)=>`<i class="${k<g.step?'d':k===g.step?'c':''}${s[2]===1?' dk':''}"></i>`).join('')}</div>`}
/* reason they came in, in words */
const gReason=g=>{const f=gF(g),r=g.src==='back'&&has(f.bbwhy)?f.bbwhy:f.here;return has(r)?r.join(', '):(GWHY[g.why]||'')};
/* open waits on a guest right now */
const gWaits=g=>{if(g.st!=='lot')return [];const t=now(),ts=g.ts||{},tx=g.tx||{};return GWAIT.filter(([s,e])=>ts[s]&&!tx[e]).map(([s,e,l,lim])=>({s,e,l,m:t-ts[s],late:lim&&t-ts[s]>lim*60000}))};

/* ===== the visit score: eleven things every good visit covers. [label, done?, what to say next time] ===== */
const CHK=[
 ['Name',g=>!!g.fn,'Welcome in, I’m ___. And you are? Use their name a few times; people relax when they’re known.'],
 ['Reason',g=>has(gF(g).here)||has(gF(g).bbwhy),'What brought you in today? Their reason sets the whole visit and tells the desk where to jump in.'],
 ['Needs',g=>!!gF(g).use||has(gF(g).must),'What will you use it for most? Anything that’s a must-have? Two minutes of questions saves twenty minutes of showing the wrong cars.'],
 ['Car',g=>!!(g.sk||gF(g).ymm),'Based on what you told me, I think this one fits. Showing one great match beats walking the whole lot.'],
 ['Test drive',g=>!!(g.ts&&g.ts[3]),'Want to take it for a quick spin? No commitment. The drive is where they picture owning it.'],
 ['Trade asked',g=>!!gF(g).hastrade,'Are you thinking of trading anything in, or keeping your current car? Trade equity can make the whole deal work.'],
 ['Budget',g=>{const f=gF(g);return !!(f.mo||f.mor||f.pay==='Cash')},'What monthly payment would feel comfortable, not stretched? Talk payment and down, not sticker.'],
 ['Commitment',g=>!!gF(g).today,'If the numbers make sense, is this the one you’d want? A soft “if” shows where they stand.'],
 ['Decision-maker',g=>!!gF(g).who,'Is anyone else part of the decision? Find them now, not at the end.'],
 ['Next step',g=>g.st==='fin'||!!(g.ts&&g.ts[7])||!!(gF(g).appt||gF(g).fu),'Never let a guest leave without a next step: a time, a reason, and who’s calling.'],
 ['Logged',g=>!!gF(g).dc,'Tap Copy for DriveCentric and paste it into their notes before the next up.']];
const gScore=g=>CHK.filter(c=>c[1](g)).length;

/* ===== heat: the salesperson's read, moved by what is actually happening. 0 to 10 ===== */
function gHeatScore(g){const f=gF(g);let s={hot:7,warm:5,cold:2.5}[g.temp]??4.5;const why=[];
  const add=(n,w)=>{s+=n;why.push((n>0?'+ ':'− ')+w)};
  if(f.tf==='Today')add(1,'buying today');else if(f.tf==='Just looking')add(-1.5,'just looking');
  if(f.today==='Yes')add(.5,'buys today if the numbers work');else if(f.today==='No')add(-1,'won’t buy today');
  if(g.ts&&g.ts[3])add(.5,'drove the car');
  if(f.capp==='Yes')add(.5,'credit app done');
  const ob=f.objs||[];if(ob.some(o=>o==='Shop around'||o==='Need to think'))add(-1,'wants to shop or think');
  if(ob.length>1)add(-.5,ob.length+' objections');
  if(f.beat==='Yes')add(.5,'objection handled');
  if(gWaits(g).some(w=>w.late))add(-1.5,'waiting too long');
  if(g.ts&&g.ts[7])add(1,'said yes');
  if(g.src==='back')add(1,'came back');
  if((f.bbwhy||[]).includes('Ready to buy'))add(1,'came back ready to buy');
  if((f.here||[]).includes('Just browsing'))add(-1,'just browsing');
  if(f.who&&f.who!=='Just them'&&f.whohere==='At home')add(-.5,'decision-maker not here');
  return {s:Math.max(0,Math.min(10,s)),why}}
const heatBand=s=>s>=6.5?'hot':s>=4?'warm':'cold';
/* keep a short history so screens can tell heating up from cooling off */
function gHeat(g){if(g.st!=='lot')return;const s=Math.round(gHeatScore(g).s*10)/10,h=g.hh||(g.hh=[]);if(!h.length||h[h.length-1][1]!==s){h.push([now(),s]);if(h.length>12)h.shift()}}
function gTrend(g){const h=g.hh||[];if(h.length<2)return 0;const nowS=gHeatScore(g).s,t=now(),old=h.find(([at])=>t-at<=25*60000)||h[0];const d=nowS-old[1];return d>=1?1:d<=-1?-1:0}

/* ===== learning: every finished visit feeds the salesperson's month, so they can see what works for them ===== */
const lrBlank=()=>({v:0,fin:0,sold:0,ck:zn(CHK.length),sc:0,pf:0,lot:0,dw:0,dn:0,src:{},why:{},dr:{},ob:{},tp:{}});
function lrRow(n){if(!n)return null;const L=S.lr||(S.lr={});const mk=S.mon||dayKey(now()).slice(0,7);let r=L[n];
  if(!r)r=L[n]={mk,m:lrBlank()};if(r.mk!==mk){r.p=r.m;r.pk=r.mk;r.m=lrBlank();r.mk=mk}return r}
function gLearn(g){if(!g||g.lrn||!g.sp)return;g.lrn=1;const r=lrRow(g.sp);if(!r)return;const m=r.m,f=gF(g),fin=g.st==='fin'?1:0,ck=CHK.map(c=>c[1](g)?1:0),sc=ck.reduce((a,b)=>a+b,0);
  m.v++;m.fin+=fin;ck.forEach((v,k)=>m.ck[k]+=v);m.sc+=sc;m.lot+=mins((g.end||now())-g.at);
  const bump=(o,k)=>{if(!k)return;const a=o[k]||(o[k]=[0,0]);a[0]++;a[1]+=fin};
  bump(m.src,g.src);((g.src==='back'?f.bbwhy:f.here)||[]).forEach(x=>bump(m.why,x));bump(m.dr,g.ts&&g.ts[3]?'y':'n');(f.objs||[]).forEach(o=>bump(m.ob,o));bump(m.tp,g.temp);
  if(g.rn){m.dw+=g.rw||0;m.dn+=g.rn}
  if(sc===CHK.length){m.pf++;if(typeof pushEv==='function')pushEv({k:'perfect',sp:g.sp,c:first(g.fn)})}}
/* the deal a guest turned into was delivered */
function gSold(g){if(!g||g.sld)return;g.sld=1;const r=lrRow(g.sp);if(r)r.m.sold++}

/* the customer's own phone: a private link per guest (QR on the tablet). Names only, answers only. */
const gToken=()=>{let s='';const a='abcdefghjkmnpqrstuvwxyz23456789';const r=crypto&&crypto.getRandomValues?crypto.getRandomValues(new Uint8Array(18)):[...Array(18)].map(()=>Math.random()*256|0);r.forEach(x=>s+=a[x%a.length]);return s};
/* how the month was sold: fresh ups, internet leads, phone ups, and be-backs (by how they first came in) */
function soldBy(d){const mk=S.mon||dayKey(now()).slice(0,7);if(!S.sm||S.sm.mk!==mk)S.sm={mk,c:{fresh:0,internet:0,phone:0,back:0},bb:{fresh:0,internet:0,phone:0}};
  const src=srcOf(d.src);if(!src||S.sm.c[src]==null)return;S.sm.c[src]++;if(src==='back'&&S.sm.bb[d.bbf]!=null)S.sm.bb[d.bbf]++}
