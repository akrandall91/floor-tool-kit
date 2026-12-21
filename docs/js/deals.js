/* The finance floor, shared by every screen: rotation and fairness, the delivery checklist, finishing deals, and the new day. */
'use strict';
const DL={lot:{label:'On the lot',sp:'Pull the car up!',tv:'Your car is being pulled up front now.',pill:'Driving home today',head:'KEYS IN HAND · CONGRATULATIONS',line:'Your car is out front. Drive safe, and welcome to the family.',last:'Out front'},
  express:{label:'Express Pickup',sp:'Express Pickup: stage the car.',tv:'Your car will be ready for Express Pickup.',pill:'Express Pickup',head:'ALL SET · CONGRATULATIONS',line:'Your car will be waiting for you at Express Pickup.',last:'Staged'},
  home:{label:'Home delivery',sp:'Home delivery: get it scheduled.',tv:'We will deliver it right to your door.',pill:'Home delivery',head:'ALL SIGNED · CONGRATULATIONS',line:'We’ll bring it right to your door. Watch for our call or text.',last:'Scheduled'}};
DL.ship={label:'Ship out of state',sp:'Ship-out: book the transport.',tv:'We’ll ship it right to you.',pill:'Shipping to you',head:'ALL SIGNED · CONGRATULATIONS',line:'Your car is on its way. Watch for our call or text.',last:'Delivered'};
const DLK=['lot','express','home','ship'];
/* the delivery checklist itself (CK, CAR, ckLabel) is in process.js */
let undo=null;

/* fairness: +1 = this manager got a deal of type t outside their turn (they skip their next one),
   -1 = they lost one (they get the next one). Keeps cash and finance equal for every manager. */
function credit(t,i,k){if(k>0){if(S.owed[t][i]>0)S.owed[t][i]--;else S.skip[t][i]++}else{if(S.skip[t][i]>0)S.skip[t][i]--;else S.owed[t][i]++}}
function pick(t,consume){
  const sk=consume?S.skip[t]:S.skip[t].slice(),n=S.m.length;
  if(!S.m.some((_,i)=>avail(i)))return -1;
  const minLine=Math.min(...S.m.map((m,i)=>avail(i)?m.line.length:99));
  for(let k=0;k<n;k++){const i=(S.ptr[t]+k)%n;if(avail(i)&&S.owed[t][i]>0&&S.m[i].line.length<=minLine){if(consume)S.owed[t][i]--;return i}}
  for(let k=0;k<n*6;k++){const i=(S.ptr[t]+k)%n;if(!avail(i)){if(consume&&S.m[i].s!=='off'&&onShift(i))credit(t,i,-1);continue}if(sk[i]>0){sk[i]--;continue}
    if(consume)S.ptr[t]=(i+1)%n;return i}
  return -1;
}
/* where manager i sits in the upcoming order for type t (1 = next). Runs the real picker on a scratch copy. */
function placeInLine(t,i){if(!avail(i))return 0;const keep=JSON.stringify({p:S.ptr,s:S.skip,o:S.owed,l:S.m.map(m=>m.line),c:S.m.map(m=>[m.c,m.f,m.mc,m.mf])});let pos=0;
  try{for(let k=1;k<=12;k++){const j=pick(t,true);if(j<0)break;if(j===i){pos=k;break}S.m[j].line=S.m[j].line.concat([-1])}}finally{const o=JSON.parse(keep);S.ptr=o.p;S.skip=o.s;S.owed=o.o;S.m.forEach((m,k)=>{m.line=o.l[k];[m.c,m.f,m.mc,m.mf]=o.c[k]})}
  return pos}

function call(i){const d=S.deals[S.m[i].line[0]];if(!d)return;d.startAt=now();S.call={name:tvName(d),mgr:S.m[i].n,o:S.m[i].o,at:rt()}}

function assign(d){
  const t=d.t,before={skip:S.skip[t].slice(),owed:S.owed[t].slice(),ptr:S.ptr[t]};let i,overTxt='';
  if(d.req>=0&&avail(d.req)){i=d.req;credit(t,i,1);d.over=true;
    overTxt=`${clock(now())} · ${short(d.cu)} requested ${S.m[i].n} (${t}), counted as their turn · desk: ${d.sm}`;S.over.unshift(overTxt)}
  else i=pick(t,true);
  if(i<0)return -1;
  d.at=now();S.deals[d.id]=d;const m=S.m[i];m.line.push(d.id);
  if(t==='cash'){m.c++;m.mc++}else{m.f++;m.mf++}
  S.team[d.team].t++;S.team[d.team].mo++;m.flash=rt();
  addLog(`${short(d.cu)} (${d.sk?d.sk+', ':''}${t}) → ${m.n}${d.over?' · requested':''} · desk ${d.sm}`);
  if(m.line.length===1)call(i);
  undo={id:d.id,i,t,team:d.team,overTxt,until:rt()+60000,ptr:before.ptr,ptrAfter:S.ptr[t],
    dskip:before.skip.map((x,k)=>x-S.skip[t][k]),dowed:before.owed.map((x,k)=>x-S.owed[t][k])};
  return i;
}
function undoIt(u){const m=S.m[u.i],d=S.deals[u.id];if(!d||!m.line.includes(u.id))return false;
  const wasCur=m.line[0]===u.id;m.line=m.line.filter(x=>x!==u.id);cnt(m,d.t,-1);
  S.team[u.team].t=Math.max(0,S.team[u.team].t-1);S.team[u.team].mo=Math.max(0,S.team[u.team].mo-1);
  if(S.ptr[d.t]===u.ptrAfter)S.ptr[d.t]=u.ptr;
  u.dskip.forEach((x,k)=>S.skip[d.t][k]+=x);u.dowed.forEach((x,k)=>S.owed[d.t][k]+=x);
  if(u.overTxt){const k=S.over.indexOf(u.overTxt);if(k>=0)S.over.splice(k,1)}
  backToLot(d);delete S.deals[u.id];if(wasCur){if(S.call&&S.call.mgr===m.n)S.call=null;if(m.line.length)call(u.i)}
  addLog(`Desk undid ${short(d.cu)} → ${m.n}`);return true}

/* delivery checklist, stored on each deal by item id: ck = done ({id:1}), ko = owner (a sp, b split partner, p porter, - open, x not needed).
   ckGet hands back a working copy {cd, co} with every item filled in; change it, then ckPut it back on the deal. */
const defOwner=(d,c)=>c.own==='p'?'p':c.own==='f'?'f':c.own==='-'?'-':(d.sp2?'-':'a');
/* what the checklist needs to know about a deal: from the desk (cash or finance, delivery, done deal, out of state),
   the guest sheet (how they pay, trade, co-signer) and the proposal (trade, out of state). See CK in process.js. */
function dealFacts(d){const g=d&&d.gid&&(S.g[d.gid]||null),f=g&&typeof gF==='function'?gF(g):{},pr=g&&typeof ppLatest==='function'?ppLatest(g):null,pd=pr&&pr.deal||{};
  const own=f.pay==='Outside lender'||!!d.own,fin=d.t==='finance'&&!own,ppTrade=!!pd.trade||!!(pr&&pr.rows&&pr.rows.some(r=>/^trade/i.test(r[0])));
  return {fin,own,cash:d.t==='cash'&&!own,noTrade:f.hastrade==='No'&&!ppTrade||!!pr&&!ppTrade&&f.hastrade!=='Yes',owes:f.owe==='Still owe'||!!(pr&&pr.rows&&pr.rows.some(r=>/payoff/i.test(r[0])&&r[1]>0)),
    cosig:f.who==='Co-signer',oos:!!d.oos||!!pd.oos,ship:d.dl==='ship',dd:!!d.dd,stip:d.stip||{}}}
const ckFits=(d,c,x)=>!c.when||c.when(x||dealFacts(d));
const ckList=d=>{const x=dealFacts(d);return CK.filter(c=>ckFits(d,c,x))};
const ckN=d=>ckList(d).length;
const defOwners=d=>Object.fromEntries(CK.map(c=>[c.id,defOwner(d,c)]));
/* items that don't fit this deal come back as 'x' (not needed) and are never saved that way, so they come back if the deal changes */
function ckGet(d){const dn=d.ck||{},ow=d.ko||{},cd={},co={},na={},x=dealFacts(d);CK.forEach(c=>{if(dn[c.id])cd[c.id]=1;if(!ckFits(d,c,x)){co[c.id]='x';na[c.id]=1}else co[c.id]=ow[c.id]||defOwner(d,c)});return {cd,co,na,x}}
const ckPut=(d,g)=>{d.ck=g.cd;const ko={};Object.keys(g.co).forEach(k=>{if(!(g.na&&g.na[k]))ko[k]=g.co[k]});d.ko=ko};
const isOn=(g,id)=>g.cd[id]===1||g.co[id]==='x';
const ckCount=(g,ids)=>(ids||CK.map(c=>c.id).filter(id=>!(g.na&&g.na[id]))).filter(id=>isOn(g,id)).length;
const carReady=d=>{const g=ckGet(d);return CAR.every(id=>isOn(g,id))};
const ownerName=(d,c)=>c==='a'?first(d.sp):c==='b'?first(d.sp2):c==='p'?'Porter':c==='f'?'Finance':c==='x'?'Not needed':'Open';
const dealRef=id=>S.deals[id]||S.post[id];

function clearDay(){S.m.forEach(m=>{m.line=[];m.c=0;m.f=0;m.s='in'});S.deals={};S.team.A.t=0;S.team.B.t=0;S.log=[];S.alerts=[];S.call=S.celeb=null;S.durs=[];S.td=[];S.post={};S.pull=[];S.g={};S.gx=[]}
function clearMonth(){S.m.forEach(m=>{m.mc=0;m.mf=0});S.team.A.mo=0;S.team.B.mo=0;S.over=[];S.sp.forEach(x=>{x.u=0;x.so=0;x.pl=0;x.sv=0});S.owed={cash:zn(S.m.length),finance:zn(S.m.length)};S.skip={cash:zn(S.m.length),finance:zn(S.m.length)}}
const dayKey=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const rankMap=()=>{const us=[...new Set(S.sp.map(x=>x.u))].sort((a,b)=>b-a);const r={};S.sp.forEach(x=>r[x.n]=us.indexOf(x.u)+1);return r};
/* The sales board counts a delivery when the customer drives off, so the climb plays at that moment.
   A deal finance finished is "on its way" (S.post) until then; it counts anyway once it leaves S.post (drove off, the 6-hour clean-up, or a new day). */
const pendU=n=>Object.values(S.post||{}).reduce((a,d)=>a+(d.sp===n||d.sp2===n?(d.sp2?.5:1):0),0);
const shownU=x=>Math.max(0,Math.round((x.u-pendU(x.n))*10)/10);
const shownW6=x=>Math.max(0,Math.round((x.w[6]-pendU(x.n))*10)/10);
const rankShown=()=>{const us=[...new Set(S.sp.map(shownU))].sort((a,b)=>b-a);const r={};S.sp.forEach(x=>r[x.n]=us.indexOf(shownU(x))+1);return r};
/* "2026 Dodge Durango GT RWD" → "Durango" */
const carShort=v=>{const p=String(v||'').replace(/^(19|20)\d{2}\s+/,'').split(/\s+/);return p.length>1?p[1]:p[0]||''};

/* ===== celebrations: one moment, every screen at once =====
   A moment goes into S.ev with go: the time every screen plays it (CHEER_LEAD after the tap, so screens that check
   every few seconds all have it by then). The screen that made it counts down to go; one that hears late plays it right away.
   yes     the customer said yes                  signed  signed with finance
   out     finance is done: the build-up to the gong       gong  the gong: the big one, on the way out
   off     they drove off: the sales board counts it, with the climb */
const CHEER_LEAD=6500;
const DEVID=Math.random().toString(36).slice(2,8); // this page, this load: frames and windows opened from it share sessionStorage, so it isn't kept there
/* the guided tour plays each moment right away, and gives it a fixed id so Back and Restart (which rebuild the board) don't replay it */
function cheer(k,o,after){const t=rt(),tour=S.demo&&S.demo.tour;pushEv(Object.assign({k},o,{go:tour?t:t+CHEER_LEAD+(after||0),dv:DEVID},tour?{tid:'t'+k+(o.did||o.gid||'')}:{}))}
/* once per guest: the yes is celebrated where it happens (the iPad, a tap on the sheet, or the desk sending them to finance) */
function cheerYes(g){if(!g||g.yv)return;g.yv=now();const f=g.f||{},L=typeof ppList==='function'?ppList(g):[],p=L.find(r=>r.pick)||L[L.length-1];
  cheer('yes',{gid:g.id,sp:g.sp||'',c:first(g.fn)||'',car:carShort((p&&p.veh)||f.ymm||''),src:g.src||''})}
/* new day: shift the 7-day counts, keep streaks (a day the store sold nothing, like a closed Sunday, doesn't break one) */
function shiftDays(fromKey,toKey){let n=Math.round((new Date(toKey+'T12:00')-new Date(fromKey+'T12:00'))/864e5);if(!(n>0))return;n=Math.min(n,7);
  const storeSold=S.wk[6]>0;
  S.sp.forEach(x=>{if(storeSold)x.st=x.w[6]>0?x.st+1:0;for(let k=0;k<n;k++){x.w.shift();x.w.push(0)}});
  for(let k=0;k<n;k++){S.wk.shift();S.wk.push(0)}}
function roll(){if(demoOn())return;const k=dayKey(now());if(S.day===k)return;if(S.day&&S.m.some(m=>m.line.length))return;
  act(()=>{const k2=dayKey(now());if(S.day===k2)return;
    if(S.day){const nm=S.mon!==k2.slice(0,7);
      /* anyone still open on the lot from yesterday gets closed out (counted in the salesperson's month, marked as not closed by them) */
      gLot().forEach(g=>{g.st='gone';g.left=g.left||'other';g.cbm='End of day';g.ask=null;g.end=g.up||now();if(typeof gLearn==='function')gLearn(g)});
      shiftDays(S.day,k2);if(nm)clearMonth();clearDay();addLog('New day started automatically'+(nm?' · new month':''))}
    const r=rankMap();S.sp.forEach(x=>x.pr=r[x.n]);
    S.day=k2;S.mon=k2.slice(0,7)})}

/* a guest and their deal stay linked (deal.gid), so nobody drops off the board between the lot, finance and delivery */
function guestSent(d){const g=d.gid&&S.g[d.gid];if(!g)return;const t=now();gAnswer(g,d.sm);g.ask=null;g.dk=null;g.st='fin';g.end=g.up=t;if(!g.ts)g.ts={};g.ts[YES]=g.ts[YES]||t;d.ga=g.at;d.gb=g.src==='back'?1:0;if(!d.src){d.src=srcOf(g.src);d.bbf=gF(g).bbf||''}if(typeof rqToDeal==='function')rqToDeal(g,d);if(typeof gLearn==='function')gLearn(g);
  /* the shout-outs: closed without a manager T.O., and worked the plan (a B or better visit) */
  d.solo=g.ts&&g.ts.to?0:1;
  /* a team save: they said not yet, the salesperson brought the manager in (T.O.), and it became a yes */
  {const L=typeof ppList==='function'?ppList(g):(g.pv||[]);d.save=g.ts&&g.ts.to&&L.some(r=>r.no||r.prevNo)?1:0}if(g.gr!=null){d.gp=g.gr;d.gl=g.gl}cheerYes(g)}
function backToLot(d){const g=d.gid&&S.g[d.gid];if(g&&g.st==='fin'){g.st='lot';g.end=0;g.up=now();if(typeof rqToGuest==='function')rqToGuest(d,g)}}
/* a desk manager answers a guest's call: keeps how long it took */
function gAnswer(g,by){if(!g.ask||g.ask.ok)return false;g.ask.ok=1;g.ask.by=by;if(!g.dsk&&by&&S.d.some(d=>d.n===by))g.dsk=by; /* the first desk manager to take a guest's call keeps them */g.rw=(g.rw||0)+now()-g.ask.at;g.rn=(g.rn||0)+1;return true}
function droveOff(id,by){const d=S.post[id];if(!d)return;addLog(`${short(d.cu)} drove off · ${first(d.sp)}`);
  const sps=d.sp2?[d.sp,d.sp2]:[d.sp],row=n=>S.sp.find(x=>x.n===n),rk0=rankShown(),u0=sps.map(n=>row(n)?shownU(row(n)):0);
  delete S.post[id];S.pull.forEach(p=>{if(p.pid===id){p.ok=1;p.by=p.by||by}});
  const rk1=rankShown(),me=d.sp,passed=S.sp.filter(x=>!sps.includes(x.n)&&rk0[x.n]<rk0[me]&&rk1[x.n]>rk1[me]).map(x=>x.n),tied=S.sp.filter(x=>!sps.includes(x.n)&&rk0[x.n]<rk0[me]&&rk1[x.n]===rk1[me]).map(x=>x.n),r=row(me)||{w:z7(),st:0};
  const next=S.sp.filter(x=>rk1[x.n]===rk1[me]-1)[0];
  cheer('off',{did:id,sp:d.sp,sp2:d.sp2||'',c:d.hide?'':first(d.cu),car:carShort(d.vn||d.v),u0,u1:sps.map(n=>row(n)?shownU(row(n)):0),r0:sps.map(n=>rk0[n]||0),r1:sps.map(n=>rk1[n]||0),
    passed:passed.slice(0,4),tied:tied.slice(0,3),hot:shownW6(r),st:r.st+(r.w[6]>0?1:0),n:S.td.filter(x=>x.o==='d'&&!S.post[x.id]).length,gap:next?Math.round((shownU(next)-shownU(r))*10)/10:0,nxt:next?next.n:'',dl:d.dl||'lot',seen:d.gong?1:0,solo:d.solo||0,save:d.save||0,sv:Math.round((r.sv||0)*10)/10,gl:d.gl||'',so:Math.round((r.so||0)*10)/10,pl:Math.round((r.pl||0)*10)/10})}
/* store units this month, and where that pace ends up */
function storeMonth(){const dt=new Date(now()),units=Math.round(S.sp.reduce((a,x)=>a+x.u,0)),dim=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate();return {units,goal:S.goal||500,pace:Math.round(units/Math.max(1,dt.getDate())*dim)}}

/* finance actions */
const tdRow=r=>{['h','s2','v','vt','src','bbf'].forEach(k=>{if(!r[k])delete r[k]});return r};
function closeAlerts(m){S.alerts=S.alerts.filter(a=>a.mgr!==m.n)}
function done(i,id){const m=S.m[i];if(m.line[0]!==id)return;m.line.shift();const d=S.deals[id];if(!d)return;const t=now();
  if(d.startAt&&t-d.startAt>120000){S.durs.push(t-d.startAt);S.durs=S.durs.slice(-20)}
  S.celeb={name:tvName(d),car:tvCar(d),dl:d.dl||'lot',at:rt(),did:id};addLog(`${m.n} finished ${short(d.cu)}`);
  const rk0=rankMap();if(typeof gSold==='function')gSold(S.g[d.gid]);
  const sps=d.sp2?[d.sp,d.sp2]:[d.sp],plan=d.gp>=78;sps.forEach(n=>{const r=S.sp.find(x=>x.n===n);if(r){r.u+=1/sps.length;r.w[6]=Math.round((r.w[6]+1/sps.length)*10)/10;if(d.gid&&d.solo)r.so=(r.so||0)+1/sps.length;if(d.save)r.sv=(r.sv||0)+1/sps.length;if(plan)r.pl=(r.pl||0)+1/sps.length}
    S.pull.unshift({sp:n,cu:short(d.cu),mgr:m.n,sk:d.sk,v:d.v||'',dl:d.dl||'lot',at:t,pid:id})});
  S.wk[6]++;
  {const rk1=rankMap(),e={did:id,sp:d.sp,sp2:d.sp2||'',car:d.vn||'',cs:carShort(d.vn||d.v),c:d.hide?'':first(d.cu),name:tvName(d),dl:d.dl||'lot',u:sps.map(n=>(S.sp.find(x=>x.n===n)||{u:0}).u),r0:sps.map(n=>rk0[n]||0),r1:sps.map(n=>rk1[n]||0),n:S.wk[6],first:S.wk[6]===1?1:0,bb:d.gb||d.src==='back'?1:0,src:d.src||'',bbf:d.bbf||'',solo:d.gid&&d.solo?1:0,save:d.save?1:0,gl:plan?d.gl:''};
    /* the build-up: out of finance, gong next. Auto gong rings right after it */
    cheer('out',{did:id,sp:d.sp,sp2:d.sp2||'',c:e.c,name:e.name,car:e.cs,mgr:m.n,dl:e.dl,gong:S.gong});
    if((demoOn()&&!S.demo.tour)||S.gong==='auto')cheer('gong',e,7000);else S.gq[id]={at:t,sp:d.sp,sp2:d.sp2||'',e}}
  S.td.unshift(tdRow({id,c:short(d.cu),h:d.hide?1:0,m:i,t:d.t[0],o:'d',a:t,n:mins(t-(d.startAt||d.at)),s:d.sp,s2:d.sp2||'',v:String(d.vn||'').slice(0,28),tm:d.team,vt:d.ga?mins(t-d.ga):0,src:d.src||'',bbf:d.bbf||''}));if(typeof soldBy==='function')soldBy(d);
  const g=ckGet(d);S.post[id]={cu:d.cu,hide:d.hide,sp:d.sp,sp2:d.sp2||'',sk:d.sk,vn:d.vn||'',v:d.v||'',dl:d.dl||'lot',ck:g.cd,ko:g.co,rq:d.rq||{},stip:d.stip||{},mg:m.n,t:d.t,at:t,sg:d.sg||t,gid:d.gid||0,ga:d.ga||0,sent:d.at,st:d.startAt||d.at,sm:d.sm||'',solo:d.gid&&d.solo?1:0,save:d.save?1:0,gl:d.gp>=78?d.gl:''};
  S.pull=S.pull.filter(x=>!x.ok||t-x.at<3600000).slice(0,20);delete S.deals[id];closeAlerts(m);
  if(m.line.length)call(i)}
function removeMgr(i){const m=S.m[i];if(!m||m.line.length||S.m.length<2)return;const n=S.m.length;
  S.m.splice(i,1);['skip','owed'].forEach(k=>['cash','finance'].forEach(t=>S[k][t].splice(i,1)));
  ['cash','finance'].forEach(t=>{if(S.ptr[t]>i)S.ptr[t]--;S.ptr[t]=S.ptr[t]%(n-1)});
  S.td.forEach(x=>{if(x.m>i)x.m--;else if(x.m===i)x.m=-1});S.alerts=S.alerts.filter(a=>a.mgr!==m.n);
  addLog('Admin removed finance manager '+m.n)}
function setStatus(i,s){S.m[i].s=s;addLog(`${S.m[i].n} ${s==='in'?'back in':s==='lunch'?'at lunch':'out for the day'}`)}
function flip(i,id){const m=S.m[i],d=S.deals[id];if(!d||m.line[0]!==id)return;
  const was=d.t;if(d.t==='cash'){d.t='finance';m.c--;m.mc--;m.f++;m.mf++}else{d.t='cash';m.f--;m.mf--;m.c++;m.mc++}
  credit(was,i,-1);credit(d.t,i,1);
  addLog(`${short(d.cu)} switched to ${d.t} (stays with ${m.n}, rotation evened out)`)}
function cnt(m,t,k){if(t==='cash'){m.c+=k;m.mc+=k}else{m.f+=k;m.mf+=k}}
function left(i,id){const m=S.m[i];if(m.line[0]!==id)return;m.line.shift();const d=S.deals[id];if(!d)return;
  {const g=S.g[d.gid];if(g){g.st='gone';g.left='fin';g.end=g.up=now()}}
  cnt(m,d.t,-1);credit(d.t,i,-1);delete S.deals[id];closeAlerts(m);
  S.td.unshift(tdRow({id,c:short(d.cu),h:d.hide?1:0,m:i,t:d.t[0],o:'l',a:now(),n:mins(now()-(d.startAt||d.at)),s:d.sp,s2:d.sp2||'',v:'',tm:d.team}));
  addLog(`${short(d.cu)} left / deal fell apart with ${m.n} · ${m.n} gets the next ${d.t} deal`);
  if(m.line.length)call(i)}
function place(id,from,to,why,byRotation){const d=S.deals[id],a=S.m[from],b=S.m[to];
  a.line=a.line.filter(x=>x!==id);cnt(a,d.t,-1);b.line.push(id);cnt(b,d.t,1);b.flash=rt();
  credit(d.t,from,-1);if(!byRotation)credit(d.t,to,1);
  if(b.line.length===1)call(to);if(a.line.length&&!S.deals[a.line[0]].startAt)call(from);addLog(why)}
function handoff(i){const m=S.m[i],rest=m.line.slice(1),keep=m.s;m.s='handoff';
  let moved=0;rest.forEach(id=>{const d=S.deals[id],j=pick(d.t,true);if(j>=0){place(id,i,j,`${short(d.cu)} handed off from ${m.n} to ${S.m[j].n}`,true);moved++}});
  m.s=keep;return moved}
function deskCall(m){const a=S.alerts.find(x=>x.mgr===m.n);if(a){S.alerts=S.alerts.filter(x=>x!==a);addLog(`${m.n} cancelled the desk call`)}else{S.alerts.push({mgr:m.n,at:now()});addLog(`${m.n} asked for the desk`)}}
const fu=u=>Number.isInteger(u)?String(u):u.toFixed(1);
const avgMin=i=>{const r=S.td.filter(x=>x.m===i&&x.o==='d'&&x.n>2);return r.length?Math.round(r.reduce((a,x)=>a+x.n,0)/r.length):0};

/* ===== the gong: every delivery rings it once =====
   S.gong: 'auto' rings when finance taps Deal done; 'tap' waits for the salesperson to ring it;
   'both' waits up to 3 minutes for the salesperson, then rings by itself. Floor screens play S.ev. */
function pushEv(e){const id=e.tid||Math.random().toString(36).slice(2,8);delete e.tid;S.ev.push({...e,at:rt(),id});if(S.ev.length>30)S.ev.shift()}
function ringGong(id,by){const q=S.gq[id];if(!q)return false;delete S.gq[id];if(S.post[id])S.post[id].gong=1;cheer('gong',Object.assign({},q.e,{by:by||''}));addLog(`${(q.e&&q.e.name)||'The customer'} rang the gong · ${short(q.sp)}${q.sp2?' + '+short(q.sp2):''}${by?'':' (rang itself)'}`);return true}
const gongDue=()=>S.gong==='both'?Object.keys(S.gq).filter(k=>now()-S.gq[k].at>180000):[];
function gongSweep(){if(gongDue().length)act(()=>gongDue().forEach(k=>ringGong(k,'')))}
const myGongs=me=>Object.entries(S.gq).filter(([,q])=>q.sp===me||q.sp2===me).map(([id,q])=>({id,...q}));
