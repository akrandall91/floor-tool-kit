/* Impex Floor Tool Kit · an AKRD product (AK Randall Digital, akrandall.com).
   The proposal reveal. The desk builds the numbers in DriveCentric; the DC Dialer reads that proposal and sends it here
   (mode "proposal" in the same FTK1 packet as expected.js). Every time the proposal changes in DriveCentric, a new version
   replaces the old one on that guest. The salesperson hands the tablet over, the numbers fade in, and the guest taps the
   option they like. Their pick shows on the desk card and the salesperson's tablet.
   g.prop = {v, at, veh, sk, rows:[[label, amount, kind]], otd, rate, opts:[{d,t,m}], pick:{i,at}|null}
   kind: '' normal line, 'neg' takes money off (trade, rebate, down), 'sub' a subtotal. Amounts are numbers. */
'use strict';
const ppMoney=(n,c)=>n==null||n===''||isNaN(n)?'':'$'+(+n).toLocaleString('en-US',{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0});
const ppNum=v=>{const n=parseFloat(String(v==null?'':v).replace(/[$,\s]/g,''));return isNaN(n)?null:Math.round(n*100)/100};
/* clean what came from the dialer: numbers only where numbers go, short labels, no phone or email */
function ppClean(o){if(!o||typeof o!=='object')return null;
  const rows=(Array.isArray(o.rows)?o.rows:[]).slice(0,24).map(r=>[exClean(r&&r[0]).slice(0,40),ppNum(r&&r[1]),['neg','sub'].includes(r&&r[2])?r[2]:'']).filter(r=>r[0]&&r[1]!=null);
  const opts=(Array.isArray(o.opts)?o.opts:[]).slice(0,12).map(x=>({d:ppNum(x&&x.d)||0,t:Math.round(ppNum(x&&x.t)||0),m:ppNum(x&&x.m)})).filter(x=>x.m>0&&x.t>0);
  if(!rows.length&&!opts.length)return null;
  return {veh:exClean(o.veh).slice(0,60),sk:/^[A-Z0-9-]{3,12}$/i.test(o.sk||'')?String(o.sk).toUpperCase():'',rows,opts,otd:ppNum(o.otd),rate:ppNum(o.rate)}}
const ppSame=(a,b)=>JSON.stringify([a.rows,a.opts,a.otd,a.rate])===JSON.stringify([b.rows,b.opts,b.otd,b.rate]);
const ppOptTxt=x=>`${ppMoney(x.m,1)}/mo · ${x.t} months · ${ppMoney(x.d)} down`;
const ppKey=(fn,ln)=>((fn||'')+' '+(ln||'')).trim().toLowerCase();
/* find the guest a proposal is for: same first and last name on the lot (newest first), or the same first name if only one */
function ppGuest(fn,ln){const L=gLot().sort((a,b)=>b.at-a.at),k=ppKey(fn,ln);
  return L.find(g=>ppKey(g.fn,g.ln)===k)||(()=>{const f=L.filter(g=>(g.fn||'').toLowerCase()===String(fn||'').toLowerCase());return f.length===1?f[0]:null})()}
/* put a proposal on a guest. Same numbers again: nothing changes. New numbers: next version, and the old pick is cleared. */
function ppSet(g,pr){const t=now(),old=g.prop;
  if(old&&ppSame(old,pr)){old.at=t;return false}
  g.prop=Object.assign({},pr,{v:(old?old.v:0)+1,at:t,pick:null,no:null,acc:0,prevNo:old&&(old.no||old.prevNo)||null});
  if(g.ts&&g.ts.nums&&!(g.tx&&g.tx.pencil))(g.tx||(g.tx={})).pencil=t; // numbers are back from the desk
  if(!g.sk&&pr.sk)g.sk=pr.sk;
  addLog(`Numbers ${g.prop.v>1?'updated (v'+g.prop.v+')':'ready'} for ${short(gName(g))}`);return true}
/* a proposal packet from the dialer. Returns a line for the toast. */
function ppTake(p){const pr=ppClean(p.pr);if(!pr)return 'The proposal came over empty. Check it in the dialer.';
  const g=ppGuest(p.fn,p.ln);let msg='';
  act(()=>{const x=g&&S.g[g.id];
    if(x){const ch=ppSet(x,pr);x.up=now();msg=ch?`Numbers v${x.prop.v} for ${gName(x)} are on the sheet.`:`${gName(x)}'s numbers haven't changed.`;return}
    S.pp[p.k]=Object.assign(pr,{at:now(),fn:p.fn,ln:p.ln});msg=`${p.fn} isn't on the lot yet. The numbers will attach when you start their visit.`});
  return msg}
/* when a visit starts, pick up numbers that arrived before the guest did */
function ppAttach(g){const k=ppKey(g.fn,g.ln),pr=S.pp&&S.pp[k];if(!pr)return;delete S.pp[k];const c=ppClean(pr);if(c)ppSet(g,c)}
/* the line on the desk card */
function ppDesk(g){const p=g.prop;if(!p)return '';const x=p.pick&&p.opts[p.pick.i];
  return `<dt>Numbers</dt><dd>v${p.v}${x?` · <b style="color:var(--ok)">🎉 yes to ${esc(ppOptTxt(x))}</b>`:p.no?` · <b style="color:var(--bad)">not yet: ${esc(ppNoTxt(p.no)||'wants different numbers')}</b>${p.no.say?`<br><q>${esc(p.no.say)}</q>`:''}`:p.shown?' · shown, no pick yet':' · not shown yet'}${p.prevNo&&!p.no&&!x?` <span class="meta">(last time: ${esc(ppNoTxt(p.prevNo))})</span>`:''}</dd>`}
/* the text for DriveCentric */
function ppCopy(g){const p=g.prop;if(!p)return [];const x=p.pick&&p.opts[p.pick.i];
  return ['','PROPOSAL (v'+p.v+')',...p.rows.map(r=>`${r[0]}: ${r[2]==='neg'?'-':''}${ppMoney(r[1],r[1]%1!==0)}`),...(p.otd!=null?['Out the door: '+ppMoney(p.otd,p.otd%1!==0)]:[]),...p.opts.map(o=>'Option: '+ppOptTxt(o)),x?'GUEST SAID YES: '+ppOptTxt(x)+' at '+clock(p.pick.at):p.no?'NOT YET: '+(ppNoTxt(p.no)||'wants different numbers')+(p.no.say?' · "'+p.no.say+'"':''):'Guest has not picked an option yet']}

/* ===== they said yes, or not yet ===== */
/* what a guest can say isn't working, and the objection it counts as on the sheet */
const PPNO=[['mo','Lower monthly payment','Payment','lower payment','a lower payment'],['down','Less money down','Down payment','less down','less money down'],['trade','More for my trade','Trade value','more for trade','more for your trade'],['price','Lower price','Price','lower price','a lower price'],['rate','Better rate','Rate','better rate','a better rate'],['term','Different term length','Payment','different term','a different term'],['think','I need to think it over','Need to think','needs to think','time to think it over'],['who','Want to talk with someone first','Talk to spouse','talk to someone first','time to talk it over'],['car','Not sure about the car','Vehicle','unsure about the car','another look at the car']];
const PPNOL=Object.fromEntries(PPNO.map(x=>[x[0],x]));
/* what they asked for, for staff ("$375/mo · more for trade") or for the guest ("a $375 payment and more for your trade") */
function ppNoTxt(n,guest){if(!n)return '';const a=[],hasMo=!!n.mo,hasDn=n.down!=null&&n.down!=='';
  if(hasMo)a.push(guest?'a '+ppMoney(n.mo)+' payment':ppMoney(n.mo)+'/mo');if(hasDn)a.push(guest?ppMoney(n.down)+' down':ppMoney(n.down)+' down');
  (n.why||[]).filter(k=>PPNOL[k]&&!(k==='mo'&&hasMo)&&!(k==='down'&&hasDn)).forEach(k=>a.push(PPNOL[k][guest?4:3]));
  return guest?(a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a.join('')):a.join(' · ')}
const ppStamp=(x,id)=>{if(!x.ts)x.ts={};if(!x.ts[id])x.ts[id]=now()};
function ppNote(x,t){if(!x.notes)x.notes=[];x.notes.push({t:now(),x:t.slice(0,140)});if(x.notes.length>8)x.notes.shift()}
/* yes: the pick, the Said yes step, and a call to the desk to get finance ready */
function ppAccept(x,i){const p=x.prop,o=p&&p.opts[i];if(!o)return false;const t=now();
  p.pick={i,at:t};p.acc=t;p.no=null;ppStamp(x,'pick');ppStamp(x,YES);
  if(!(x.ask&&!x.ask.ok&&x.ask.s===YES)){x.ask={s:YES,at:t,ok:0,by:''};x.calls=(x.calls||0)+1}
  ppNote(x,'Said yes to '+ppOptTxt(o));addLog(`🎉 ${short(gName(x))} said yes: ${ppOptTxt(o)} · ${first(x.sp)}`);return true}
/* not yet: what's off, what would work, and a call to the desk for a T.O. */
function ppDecline(x,n){const p=x.prop;if(!p)return false;const t=now();
  p.no={why:(n.why||[]).filter(k=>PPNOL[k]).slice(0,6),mo:ppNum(n.mo),down:n.down===''||n.down==null?null:ppNum(n.down),say:exClean(n.say).slice(0,140),at:t};p.pick=null;p.acc=0;
  if(!x.f)x.f={};const ob=new Set(x.f.objs||[]);p.no.why.forEach(k=>ob.add(PPNO.find(z=>z[0]===k)[2]));if(ob.size)x.f.objs=[...ob];if(p.no.say&&!x.f.objx)x.f.objx=p.no.say;
  ppStamp(x,'to');x.ask={s:'to',at:t,ok:0,by:''};x.calls=(x.calls||0)+1;
  ppNote(x,'Not yet on v'+p.v+': '+(ppNoTxt(p.no)||'wants different numbers')+(p.no.say?' · "'+p.no.say+'"':''));
  addLog(`${short(gName(x))} wants different numbers (${ppNoTxt(p.no)||'not yet'}) · ${first(x.sp)} called the desk`);return true}
