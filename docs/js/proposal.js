/* Showroom OS · an AKRD product (AK Randall Digital, akrandall.com).
   The proposal reveal. The desk builds the numbers in DriveCentric; the DC Dialer reads that proposal and sends it here
   (mode "proposal" in the same FTK1 packet as expected.js), on its own as soon as it's in the customer's DriveCentric profile.
   Every change is kept as a pencil: First pencil, Pencil 2… per car, and a different car starts its own run. The salesperson hands the tablet over, the numbers fade in, and the guest taps the
   option they like. Their pick shows on the desk card and the salesperson's tablet.
   g.pv = [{id, key, n, at, veh, sk, rows:[[label, amount, kind]], otd, rate, opts:[{d,t,m}], shown, pick:{i,at}|null, no, acc, prevNo}]
   kind: '' normal line, 'neg' takes money off (trade, rebate, down), 'sub' a subtotal. Amounts are numbers. */
'use strict';
const ppMoney=(n,c)=>n==null||n===''||isNaN(n)?'':'$'+(+n).toLocaleString('en-US',{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0});
const ppNum=v=>{const n=parseFloat(String(v==null?'':v).replace(/[$,\s]/g,''));return isNaN(n)?null:Math.round(n*100)/100};
/* clean what came from the dialer: numbers only where numbers go, short labels, no phone or email */
function ppClean(o){if(!o||typeof o!=='object')return null;
  const rows=(Array.isArray(o.rows)?o.rows:[]).slice(0,24).map(r=>[exClean(r&&r[0]).slice(0,40),ppNum(r&&r[1]),['neg','sub'].includes(r&&r[2])?r[2]:'']).filter(r=>r[0]&&r[1]!=null);
  const opts=(Array.isArray(o.opts)?o.opts:[]).slice(0,12).map(x=>({d:ppNum(x&&x.d)||0,t:Math.round(ppNum(x&&x.t)||0),m:ppNum(x&&x.m)})).filter(x=>x.m>0&&x.t>0);
  const scan=o.scan&&typeof o.scan==='object'?{name:exClean(o.scan.name).slice(0,80),how:o.scan.how==='pdf'?'pdf':'ocr',raw:''} /* the scanned text stays on the device that read it */:null;
  if(!rows.length&&!opts.length&&!scan)return null;
  const d=o.deal&&typeof o.deal==='object'?{trade:!!o.deal.trade,tveh:exClean(o.deal.tveh).slice(0,60),tval:ppNum(o.deal.tval),oos:!!o.deal.oos}:null;
  return Object.assign({deal:d,veh:exClean(o.veh).slice(0,60),sk:/^[A-Z0-9-]{3,12}$/i.test(o.sk||'')?String(o.sk).toUpperCase():'',rows,opts,otd:ppNum(o.otd),rate:ppNum(o.rate),cash:!!o.cash&&!opts.length},scan?{scan,chk:0}:{})}
const ppSame=(a,b)=>JSON.stringify([a.rows,a.opts,a.otd,a.rate,a.deal&&a.deal.oos])===JSON.stringify([b.rows,b.opts,b.otd,b.rate,b.deal&&b.deal.oos]);
const ppOptTxt=x=>x.cash?`${ppMoney(x.d,1)} out the door`:`${ppMoney(x.m,1)}/mo · ${x.t} months · ${ppMoney(x.d)} down`;
/* what they said yes to: a payment option, or (a cash-price proposal with no payments) the final price, pick.i = -1 */
const ppPicked=r=>!r||!r.pick?null:r.pick.i<0?{cash:1,d:r.otd}:r.opts[r.pick.i]||null;
const ppKey=(fn,ln)=>((fn||'')+' '+(ln||'')).trim().toLowerCase();
/* find the guest a proposal is for: same first and last name on the lot (newest first), or the same first name if only one */
function ppGuest(fn,ln){const L=gLot().sort((a,b)=>b.at-a.at),k=ppKey(fn,ln);
  return L.find(g=>ppKey(g.fn,g.ln)===k)||(()=>{const f=L.filter(g=>(g.fn||'').toLowerCase()===String(fn||'').toLowerCase());return f.length===1?f[0]:null})()}
/* ===== every pencil is kept =====
   g.pv is the guest's list of proposals, oldest first. Each car (stock #, or year/model) has its own run of pencils:
   the first one is "First pencil", then "Pencil 2", "Pencil 3"… A different car the guest is looking at starts its own run.
   Each record: {id, key, n, veh, sk, rows, opts, otd, rate, at, shown, pick, no, acc, prevNo}. */
const ppVKey=pr=>(pr.sk||String(pr.veh||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()||'car');
const ppLabel=r=>r?(r.n>1?'Pencil '+r.n:'First pencil'):'';
const ppCarName=r=>r?(r.veh||(r.sk?'Stock '+r.sk:'This car')):'';
/* older guests had one g.prop; move it into the list */
function ppMig(g){if(g&&g.prop&&!g.pv){const r=Object.assign({},g.prop,{id:1,n:g.prop.v||1,key:ppVKey(g.prop)});delete r.v;g.pv=[r];g.pvseq=1;delete g.prop}return g&&g.pv||[]}
const ppList=g=>ppMig(g);
const ppById=(g,id)=>ppList(g).find(r=>r.id===id)||null;
const ppLatest=g=>{const L=ppList(g);return L[L.length-1]||null};
/* the newest pencil for each car, newest car first */
function ppCars(g){const seen=new Set(),out=[];for(const r of ppList(g).slice().reverse())if(!seen.has(r.key)){seen.add(r.key);out.push(r)}return out}
const ppUnseen=g=>ppCars(g).filter(r=>!r.shown);
const ppReady=g=>ppCars(g).filter(r=>r.chk!==0); // checked numbers the guest can see
/* put a proposal on a guest. Same numbers again for that car: nothing changes. New numbers: the next pencil for that car. */
function ppSet(g,pr){const t=now(),L=ppMig(g)||[],key=ppVKey(pr),last=L.filter(r=>r.key===key).pop();
  if(last&&ppSame(last,pr)){last.at=t;return null}
  if(!g.pv)g.pv=L;const r=Object.assign({},pr,{id:(g.pvseq=(g.pvseq||0)+1),key,n:last?last.n+1:1,at:t,shown:0,pick:null,no:null,acc:0,prevNo:last&&(last.no||last.prevNo)||null,chk:pr.scan?0:1});
  g.pv.push(r);if(g.pv.length>12)g.pv.splice(0,g.pv.length-12);
  if(g.ts&&g.ts.nums&&!(g.tx&&g.tx.pencil))(g.tx||(g.tx={})).pencil=t; // numbers are back from the desk
  if(!g.sk&&pr.sk)g.sk=pr.sk;
  const cars=new Set(g.pv.map(x=>x.key)).size;
  addLog(`💲 ${ppLabel(r)} for ${short(gName(g))}${r.veh?' · '+r.veh:''}${cars>1&&r.n===1?' (another car)':''}`);gPrefill(g);return r}
/* a proposal packet from the dialer. Returns a line for the toast. */
let ppLast=null; // the guest and pencil the last ppTake put numbers on
function ppTake(p){const pr=ppClean(p.pr);ppLast=null;if(!pr)return 'The proposal came over empty. Check it in the dialer.';if(pr.sk&&typeof invSnap==='function')pr.sk=invSnap(pr.sk);
  const g=p.gid&&S.g[p.gid]||ppGuest(p.fn,p.ln);let msg='';
  {const n=x=>String(x||'').replace(/[SZ]/g,c=>({S:'5',Z:'2'})[c]).replace(/[IT]/g,'1').replace(/O/g,'0').replace(/B/g,'8');if(g&&g.sk&&pr.sk&&pr.sk!==g.sk&&pr.sk.length===g.sk.length&&n(pr.sk)===n(g.sk))pr.sk=g.sk}
  act(()=>{const x=g&&S.g[g.id];
    if(x){const r=ppSet(x,pr);x.up=now();if(r)ppLast={gid:x.id,rid:r.id};msg=r?`${ppLabel(r)} for ${gName(x)}${r.veh?' ('+r.veh+')':''} is on the sheet.${r.chk===0?' Check the numbers before you show them.':''}`:`${gName(x)}'s numbers haven't changed.`;return}
    const q=Array.isArray(S.pp[p.k])?S.pp[p.k]:S.pp[p.k]?[S.pp[p.k]]:[];q.push(Object.assign(pr,{at:now()}));S.pp[p.k]=q.slice(-6);
    msg=`${p.fn} isn't on the lot yet. The numbers will load when you start their visit.`});
  return msg}
/* when a visit starts, load numbers that arrived before the guest did */
const PPMOVE=[]; // scans waiting under a name that now belong to a guest's pencil (scanMove in scan.js)
function ppAttach(g){const k=ppKey(g.fn,g.ln),q=S.pp&&S.pp[k];if(!q)return;delete S.pp[k];(Array.isArray(q)?q:[q]).forEach(pr=>{const c=ppClean(pr);if(!c)return;const r=ppSet(g,c);if(r&&c.scan&&typeof scanMove==='function')PPMOVE.push(['k:'+k+':'+c.scan.name,'g'+g.id+':'+r.id])})}
/* where one pencil stands, in a few words */
function ppState(r){const x=ppPicked(r);return r.chk===0?'read from '+(r.scan&&r.scan.how==='pdf'?'a PDF':'a photo')+', needs a check':x?'🎉 yes to '+ppOptTxt(x):r.no?'not yet: '+(ppNoTxt(r.no)||'wants different numbers'):r.shown?'shown, no pick yet':'not shown yet'}
/* the lines on the desk card: the newest pencil for each car */
function ppDesk(g){const C=ppCars(g);if(!C.length)return '';
  return `<dt>Numbers</dt><dd>${C.map(r=>{const x=ppPicked(r);return `<div>${C.length>1?esc(ppCarName(r))+' · ':''}${ppLabel(r)} · ${x?`<b style="color:var(--ok)">${esc(ppState(r))}</b>`:r.no?`<b style="color:var(--bad)">${esc(ppState(r))}</b>${r.no.say?`<br><q>${esc(r.no.say)}</q>`:''}`:esc(ppState(r))}${r.prevNo&&!r.no&&!x?` <span class="meta">(last pencil: ${esc(ppNoTxt(r.prevNo))})</span>`:''}</div>`}).join('')}</dd>`}
/* the text for DriveCentric: the newest pencil for each car in full, and a line for each earlier pencil */
function ppCopy(g){const C=ppCars(g);if(!C.length)return [];const L=[];
  C.forEach(r=>{const x=ppPicked(r);L.push('','PROPOSAL · '+ppLabel(r).toUpperCase()+(r.veh?' · '+r.veh:'')+(r.sk?' · stock '+r.sk:''),...(r.deal&&r.deal.trade?['Trade: '+(r.deal.tveh||'yes')+(r.deal.tval!=null?' (value '+ppMoney(r.deal.tval)+')':'')]:[]),...(r.deal&&r.deal.oos?['Out of state: tax and tag paid in their home state']:[]),...r.rows.map(z=>`${z[0]}: ${z[2]==='neg'?'-':''}${ppMoney(z[1],z[1]%1!==0)}`),...(r.otd!=null?['Out the door: '+ppMoney(r.otd,r.otd%1!==0)]:[]),...r.opts.map(o=>'Option: '+ppOptTxt(o)),x?'GUEST SAID YES: '+ppOptTxt(x)+' at '+clock(r.pick.at):r.no?'NOT YET: '+(ppNoTxt(r.no)||'wants different numbers')+(r.no.say?' · "'+r.no.say+'"':''):'Guest has not picked an option yet')});
  const old=ppList(g).filter(r=>!C.includes(r));if(old.length)L.push('','EARLIER PENCILS',...old.map(r=>`${ppLabel(r)}${r.veh?' · '+r.veh:''} at ${clock(r.at)}: ${ppState(r).replace('🎉 ','')}`));
  return L}

/* ===== they said yes, or not yet ===== */
/* what a guest can say isn't working, and the objection it counts as on the sheet */
const PPNO=[['mo','Lower monthly payment','Payment','lower payment','a lower payment'],['down','Less money down','Down payment','less down','less money down'],['trade','More for my trade','Trade value','more for trade','more for your trade'],['price','Lower price','Price','lower price','a lower price'],['rate','Better rate','Rate','better rate','a better rate'],['term','Different term length','Payment','different term','a different term'],['think','I need to think it over','Need to think','needs to think','time to think it over'],['who','Want to talk with someone first','Talk to spouse','talk to someone first','time to talk it over'],['car','Not sure about the car','Vehicle','unsure about the car','another look at the car']];
PPNO.push(['fin','I’d like to see monthly payments','Wants payments','wants to see payments','monthly payments to look at']);
/* a cash-price proposal has no payment, down or term to change */
const PPNOCASH=new Set(['mo','down','rate','term']);
const PPNOL=Object.fromEntries(PPNO.map(x=>[x[0],x]));
/* what they asked for, for staff ("$375/mo · more for trade") or for the guest ("a $375 payment and more for your trade") */
function ppNoTxt(n,guest){if(!n)return '';const a=[],hasMo=!!n.mo,hasDn=n.down!=null&&n.down!=='';
  if(hasMo)a.push(guest?'a '+ppMoney(n.mo)+' payment':ppMoney(n.mo)+'/mo');if(hasDn)a.push(guest?ppMoney(n.down)+' down':ppMoney(n.down)+' down');
  (n.why||[]).filter(k=>PPNOL[k]&&!(k==='mo'&&hasMo)&&!(k==='down'&&hasDn)).forEach(k=>a.push(PPNOL[k][guest?4:3]));
  return guest?(a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a.join('')):a.join(' · ')}
const ppStamp=(x,id)=>{if(!x.ts)x.ts={};if(!x.ts[id])x.ts[id]=now()};
function ppNote(x,t){if(!x.notes)x.notes=[];x.notes.push({t:now(),x:t.slice(0,140)});if(x.notes.length>8)x.notes.shift()}
/* yes: the pick, the Said yes step, and a call to the desk to get finance ready */
function ppAccept(x,rid,i){const p=ppById(x,rid),o=p&&(i<0&&!p.opts.length&&p.otd?{cash:1,d:p.otd}:p.opts[i]);if(!o)return false;const t=now();
  ppList(x).forEach(r=>{if(r!==p&&r.pick){r.pick=null;r.acc=0}});p.pick={i,at:t};p.acc=t;p.no=null;ppStamp(x,'pick');ppStamp(x,YES);
  if(!(x.ask&&!x.ask.ok&&x.ask.s===YES)){x.ask={s:YES,at:t,ok:0,by:''};x.calls=(x.calls||0)+1}
  ppNote(x,'Said yes to '+ppOptTxt(o)+' ('+ppLabel(p)+(p.veh?', '+p.veh:'')+')');addLog(`🎉 ${short(gName(x))} said yes: ${ppOptTxt(o)}${p.veh?' · '+p.veh:''} · ${first(x.sp)}`);if(typeof cheerYes==='function')cheerYes(x);return true}
/* not yet: what's off, what would work, and a call to the desk for a T.O. */
function ppDecline(x,rid,n){const p=ppById(x,rid);if(!p)return false;const t=now();
  p.no={why:(n.why||[]).filter(k=>PPNOL[k]).slice(0,6),mo:ppNum(n.mo),down:n.down===''||n.down==null?null:ppNum(n.down),say:exClean(n.say).slice(0,140),at:t};p.pick=null;p.acc=0;
  if(!x.f)x.f={};const ob=new Set(x.f.objs||[]);p.no.why.forEach(k=>ob.add(PPNO.find(z=>z[0]===k)[2]));if(ob.size)x.f.objs=[...ob];if(p.no.say&&!x.f.objx)x.f.objx=p.no.say;
  ppStamp(x,'to');x.ask={s:'to',at:t,ok:0,by:''};x.calls=(x.calls||0)+1;
  ppNote(x,'Not yet on '+ppLabel(p)+(p.veh?' ('+p.veh+')':'')+': '+(ppNoTxt(p.no)||'wants different numbers')+(p.no.say?' · "'+p.no.say+'"':''));
  addLog(`${short(gName(x))} wants different numbers (${ppNoTxt(p.no)||'not yet'}) · ${first(x.sp)} called the desk`);return true}
