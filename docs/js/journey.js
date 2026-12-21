/* One customer, one line from hello to drive-off. Every staff screen uses this, so they all say the same thing. */
'use strict';
const STAGES=['Meeting','Picking a car','Numbers','Waiting for finance','With finance','Signed','Delivery'];
const dur=m=>m<60?m+' min':Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m';
const carLeft=d=>{const g=ckGet(d);return CAR.filter(id=>!isOn(g,id)).map(id=>CKI[id].l)};
/* every open customer: where they are, since when, and who has them */
function journey(){const out=[];
  gLot().forEach(g=>{const cur=gCur(g),stage=cur.stage,ts=g.ts||{},t0=VSTEPS.filter(s=>s.stage>=stage&&ts[s.id]).map(s=>ts[s.id]);
    out.push({key:'g'+g.id,g,name:gName(g),sp:g.sp,sp2:'',stage,at:g.at,since:t0.length?Math.min(...t0):g.at,now:cur.l,has:first(g.sp)})});
  S.m.forEach((m,i)=>m.line.forEach((id,k)=>{const d=S.deals[id];if(!d)return;
    const stage=k?3:d.sg?5:4;out.push({key:'d'+id,id,d,m,i,g:S.g[d.gid],name:d.cu,sp:d.sp,sp2:d.sp2||'',stage,at:d.ga||d.at,since:k?d.at:d.sg||d.startAt||d.at,now:k?`#${k+1} in line for ${m.n}`:`${d.sg?'Signed with':'With'} ${m.n}`,has:m.n})}));
  Object.entries(S.post).forEach(([id,d])=>{const p=S.pull.find(x=>x.pid===+id),by=p&&S.pull.find(x=>x.pid===+id&&x.ok);
    out.push({key:'p'+id,id:+id,d,p,by,g:S.g[d.gid],name:d.cu,sp:d.sp,sp2:d.sp2||'',stage:6,at:d.ga||d.sent||d.at,since:d.at,
      now:d.dl==='home'?'Home delivery to schedule':d.dl==='express'?(by?'Car being staged':'Needs the car staged'):by||!p?'Car coming up':'Needs the car pulled up',has:first(by&&by.by||d.sp)})});
  return out}
/* what is holding this customer up: {sev 2 = act now, 1 = keep an eye on it, what, who, since} */
function holdUp(e){const t=now(),age=mins(t-e.since),g=e.g,d=e.d,f=(sev,what,who,since)=>({sev,what,who,since:since||e.since,e});
  if(e.stage<3){const a=g.ask;
    if(a&&!a.ok)return f(mins(t-a.at)>=5?2:1,isYes(a.s)?'Said yes: the desk needs to send them to finance':`${stepL(a.s)}: called the desk, nobody has answered`,'Desk',a.at);
    if(gCur(g).kind===2)return mins(t-gAt(g,YES))>=5?f(2,'Said yes but not sent to finance yet','Desk',gAt(g,YES)):null;
    return gStale(g)?f(mins(t-g.up)>=30?2:1,'No update on this guest',first(e.sp),g.up):null}
  if(e.stage===3)return !avail(e.i)&&e.m.s!=='in'?f(2,`In line for ${e.m.n}, who is ${e.m.s==='lunch'?'at lunch':'out'}`,'Desk'):age>=S.thr?f(2,`Waiting too long for ${e.m.n}`,e.m.n):null;
  if(e.stage===4)return age>=60?f(2,'Over an hour in finance',e.m.n):age>=20&&d.t==='finance'&&!isOn(ckGet(d),'binder')?f(1,'Insurance binder is still missing',first(e.sp)):age>=45?f(1,'Long time in finance',e.m.n):null;
  if(e.stage===5){const c=carLeft(d);return c.length&&age>=3?f(2,`Signed, but the car isn’t ready: ${c.slice(0,2).join(', ').toLowerCase()}${c.length>2?' +'+(c.length-2)+' more':''}`,first(e.sp)):age>=20?f(1,'Signed, not finished',e.m.n):null}
  if(d.dl!=='home'&&e.p&&!e.by&&age>=3)return f(2,e.now,first(e.sp));
  return age>=(d.dl==='home'?120:30)?f(1,d.dl==='home'?'Home delivery still open':'Still here after the deal was done',first(e.sp)):null}
function floorHolds(list){const t=now(),out=list.map(holdUp).filter(Boolean);
  S.alerts.filter(a=>!a.ok).forEach(a=>out.push({sev:mins(t-a.at)>=3?2:1,name:a.mgr,what:'Finance needs the desk',who:'Desk',since:a.at}));
  if(isOpen()&&!S.m.some((m,i)=>avail(i)))out.push({sev:2,name:'Finance',what:'No finance manager is available right now',who:'Desk',since:0});
  return out.sort((a,b)=>b.sev-a.sev||a.since-b.since)}
/* the seven steps as a bar, with the current one named */
const jbar=stage=>`<div class="jb"><div class="gst" role="img" aria-label="Step ${stage+1} of 7: ${STAGES[stage]}">${STAGES.map((_,k)=>`<i class="${k<stage?'d':k===stage?'c':''}"></i>`).join('')}</div><span><b>${STAGES[stage]}</b> · step ${stage+1} of 7</span></div>`;
/* how many people are at each step */
function floorStrip(list){return `<div class="fs">${STAGES.map((l,k)=>{const at=list.filter(e=>e.stage===k),bad=at.filter(e=>(holdUp(e)||{}).sev===2).length;
  return `<span class="${at.length?'':'z'}"><b class="num">${at.length}</b><small>${l}</small>${bad?`<em>${bad} stuck</em>`:''}</span>`}).join('')}</div>`}
/* ===== the manager closes it out: one place to push a customer along or close them out when the salesperson didn't =====
   Desk tiles and the GM view use it. Everything a manager does here is logged with their name, and a guest closed out by a
   manager is marked (g.cbm) so the salesperson's grade shows it wasn't logged by them. */
const MLEFT=[['back','Coming back'],['look','Just looking'],['pay','Payment'],['credit','Credit'],['else','Bought elsewhere'],['other','Other / not sure']];
let mgrOpen=null; // which customer's close-out choices are open on this screen
function mgrActs(e){if(!e)return '';const g=e.g,d=e.d,open=mgrOpen===e.key;
  if(e.stage<3&&g){const ck=gK(g),nx=VSTEPS.find((s,k)=>k>ck&&!gAt(g,s.id)&&s.kind!==2),stale=gStale(g);
    return `<div class="mact${stale?' stale':''}" data-mk="${e.key}">${stale?`<span class="mst">No update in ${dur(mins(now()-(g.up||g.at)))}</span>`:''}
      <div class="mbtns"><button type="button" data-ma="here" data-mk="${e.key}">Still here</button>${nx?`<button type="button" data-ma="step" data-ms="${nx.id}" data-mk="${e.key}">Mark: ${esc(nx.l)}</button>`:''}<button type="button" class="${open?'on':''}" data-ma="close" data-mk="${e.key}">They left</button></div>
      ${open?`<div class="mwhy"><span class="meta">Why did ${esc(first(g.fn)||'they')} leave?</span><div class="chips">${MLEFT.map(([k,l])=>`<button type="button" data-ma="left" data-ml="${k}" data-mk="${e.key}">${l}</button>`).join('')}</div></div>`:''}</div>`}
  if(e.stage===6){const q=S.gq[e.id];
    return `<div class="mact" data-mk="${e.key}"><div class="mbtns">${q?`<button type="button" data-ma="gong" data-mk="${e.key}">🔔 ${esc((q.e&&q.e.c)||'They')} rang the gong</button>`:''}<button type="button" data-ma="off" data-mk="${e.key}">${d.dl==='home'?'Delivered':'Drove off'}</button></div></div>`}
  return ''}
/* who: the manager on this screen. Returns a line for the toast. */
function mgrDo(b,who){const k=b.dataset.mk,a=b.dataset.ma,e=journey().find(x=>x.key===k);if(!e)return '';const by=who||'A manager';let msg='';
  if(a==='close'){mgrOpen=mgrOpen===k?null:k;return ''}
  if(a==='off'){if(!twoTap(b,'Tap again: they drove off'))return '';act(()=>droveOff(e.id,by));return `${e.name} drove off. It’s on the board.`}
  if(a==='gong'){act(()=>ringGong(String(e.id),''));return 'Gong rung on every screen.'}
  const id=e.g&&e.g.id;if(!id)return '';
  if(a==='here'){gupd(id,g=>{g.dk={a:'check',by,at:now()};addLog(`${by} checked on ${short(gName(g))} · asked ${first(g.sp)} to update the sheet`)});msg=`${first(e.sp)} gets a nudge to update ${first(e.name)}’s sheet.`}
  else if(a==='step'){const s=b.dataset.ms;gupd(id,g=>{g.ts=g.ts||{};if(!g.ts[s])g.ts[s]=now();if(g.ask&&!g.ask.ok)gAnswer(g,by);addLog(`${by} marked ${stepL(s)} for ${short(gName(g))}`)});msg=`Marked: ${stepL(s)}.`}
  else if(a==='left'){const why=b.dataset.ml;mgrOpen=null;gupd(id,g=>{if(g.st!=='lot')return;g.st='gone';g.left=why;g.cbm=by;g.ask=null;g.dk=null;g.end=now();if(typeof gLearn==='function')gLearn(g);addLog(`${by} closed out ${short(gName(g))} · ${GLEFT[why]} · ${first(g.sp)}`)});msg=`${e.name} closed out: ${GLEFT[why]}. ${first(e.sp)} still owns the follow-up.`}
  return msg}
