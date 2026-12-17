'use strict';
/* manager phone */
let seenLine=null,incT=0,doorLocked=false;
function phone(){
  if(P.me>=S.m.length)P.me=0;
  const i=P.me,m=S.m[i],t=now();
  {const ids=m.line;
   if(seenLine&&seenLine.me===i){const nw=ids.filter(x=>!seenLine.ids.includes(x));if(nw.length){const d=S.deals[nw[nw.length-1]];ping(ids[0]===nw[0]?'call':'deal',[300,120,300]);
     if(d){const up=ids[0]===d.id;$('pop').innerHTML=`<button type="button" class="inc" id="inc"><span class="bell"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg></span><span><small>NEW DEAL · ${up?'UP NOW':'#'+ids.length+' IN LINE'}</small><b>${esc(d.cu)}</b><span style="font-size:13px;font-weight:700">${TY(d.t)}${d.vn?' · '+esc(d.vn):''}</span></span></button>`;
       $('inc').onclick=()=>{$('pop').innerHTML=''};clearTimeout(incT);incT=setTimeout(()=>{if($('inc'))$('pop').innerHTML=''},6000)}}}
   seenLine={me:i,ids:ids.slice()}}
  $('taps').hidden=doorLocked;
  $('taps').innerHTML=S.m.map((x,k)=>`<button type="button" class="${k===i?'on':''}" data-i="${k}">${esc(x.n)}</button>`).join('');
  document.querySelectorAll('#taps button').forEach(b=>b.onclick=()=>{P.me=+b.dataset.i;saveP();seenLine=null;render()});
  const cid=m.line[0],cur=S.deals[cid],rest=m.line.slice(1).map(id=>S.deals[id]).filter(Boolean),busy=m.line.length>0;
  const al=S.alerts.find(a=>a.mgr===m.n);
  let h=`<header class="phh"><div class="who"><span class="av on">${esc(ini(m.n))}</span><span class="n"><b>${esc(m.n)}</b><span>Office ${esc(m.o)} · ${esc(shiftToday(i))}${m.ov===dayKey(t)?' · extra shift':''}</span></span>${liveDot()}</div>
    <div class="radio" role="radiogroup" aria-label="Your status">${[['in','Available'],['lunch','Lunch'],['off','Out']].map(([v,l])=>`<button type="button" role="radio" class="${v==='in'?'okk':''}" aria-checked="${m.s===v}" data-st="${v}" ${v!=='in'&&busy&&m.s==='in'?'disabled':''}>${l}</button>`).join('')}</div>
    ${busy&&m.s==='in'?'<span style="font-size:12px;color:var(--mut)">Lunch and Out unlock when your line is empty.</span>':''}${m.s==='in'&&!onShift(i)?'<span style="font-size:12px;color:var(--warn)">Off shift: no new deals right now.</span>':''}</header><main class="phm">
    <div class="kp"><div><b class="num" style="color:var(--cash)">${m.c}</b><span>Cash today</span></div><div><b class="num" style="color:var(--yel)">${m.f}</b><span>Finance today</span></div><div><b class="num">${avgMin(i)?avgMin(i)+'m':'–'}</b><span>Avg deal</span></div></div>`;
  const offS=m.s==='in'&&!onShift(i);
  if(offS&&!cur)h+=`<div class="clear" style="background:var(--card);border-color:var(--line)"><b>You're off the schedule right now</b><span class="meta">Today: ${esc(shiftToday(i))}. You won't get new deals until you're ${esc(nextShift(i)||'on')}.</span><button type="button" class="go" data-ov="1" style="margin-top:8px">I'm working today</button></div>`;
  else if(m.s!=='in')h+=`<div class="clear" style="background:var(--card);border-color:var(--line)"><b>${m.s==='lunch'?'At lunch':'Out today'}</b><span class="meta">${m.s==='lunch'?"You're skipped in both rotations until you're back, and you catch up on the turns you missed.":"You're skipped for the rest of today. Being out doesn't build up catch-up turns."}</span><button type="button" class="go" data-st="in" style="margin-top:8px">I'm back</button></div>`;
  else if(cur){const g=ckGet(cur),cr=ckCount(g,CAR),bind=isOn(g,'binder');
    h+=`<section class="now" data-id="${cid}"><div style="display:flex;justify-content:space-between;align-items:center"><span class="cap">With you now</span><span class="num" style="font-size:14px;font-weight:800;color:${mins(t-(cur.startAt||cur.at))>=45?'var(--bad)':mins(t-(cur.startAt||cur.at))>=30?'var(--warn)':'var(--mut)'}">${mins(t-(cur.startAt||cur.at))} min</span></div>
    <span class="nm">${esc(cur.cu)}</span>
    ${jbar(cur.sg?5:4)}
    <div class="tags"><span class="pill ${tcl(cur.t)}">${TY(cur.t)}</span><span class="pill">Stock ${esc(cur.sk)}</span><span class="pill">${DL[cur.dl||'lot'].label}</span>${cur.hide?'<span class="pill">Guest on TV</span>':''}</div>
    ${cur.v?`<span style="font-size:16px">${esc(cur.v)}</span>`:''}
    <span class="meta">Sales: ${esc(cur.sp)}${cur.sp2?' + '+esc(cur.sp2):''} · Desk: ${esc(cur.sm)} (Team ${esc(cur.team)})</span>
    <div class="tags"><span class="pill ${cr===CAR.length?'pok':''}">Car ready ${cr}/${CAR.length}</span><span class="pill ${bind?'pok':cur.t==='finance'?'pw':''}">Insurance binder ${bind?'✓':'not yet'}</span></div>
    ${cur.sg?`<div class="sig">✓ Signed at ${clock(cur.sg)}<button type="button" data-a="unsign">Undo</button></div>`:`<button type="button" class="big ghost" data-a="sign" style="border-color:var(--ok);color:var(--ok)">Signed ✍︎ <span style="font-weight:600;font-size:14px">(shows on the TV)</span></button>`}
    <button type="button" class="big yb" data-a="done">Deal done</button>
    <div class="g2"><button type="button" data-a="left">Customer left</button><button type="button" data-a="flip">Switch to ${cur.t==='cash'?'finance':'cash'}</button></div>
    <button type="button" data-a="desk" style="border:1px solid ${al?'var(--warn)':'var(--line2)'};background:${al?'var(--warnbg)':'transparent'};color:${al?'var(--warn)':'var(--ink)'}">${al?(al.ok?'Desk is on the way · tap to clear':'Desk notified · tap to cancel'):'Need the desk'}</button></section>`}
  else h+=`<section class="clear"><svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#2fd17a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/></svg><b>Your line is clear</b><span class="meta">${(()=>{const c=placeInLine('cash',i),f=placeInLine('finance',i);return `Cash: you're #${c||'–'} · Finance: you're #${f||'–'}. Your phone will ring.`})()}</span></section>`;
  if(m.s==='in'){h+=`<section style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between"><span class="cap">Waiting for you</span><b class="num" style="color:var(--yel)">${rest.length}</b></div>
    ${rest.map((d,k)=>`<div class="wl"><span class="p num">${k+1}</span><span class="n"><b>${esc(d.cu)}</b><span>${esc(d.vn||d.sk)} · ${esc(first(d.sp))} · ${mins(t-d.at)} min · car ${6-carLeft(d).length}/6</span></span><span class="pill ${tcl(d.t)}">${TY(d.t)}</span></div>`).join('')||'<span class="meta" style="font-size:14px">Nobody waiting.</span>'}
    ${rest.length?'<button type="button" class="ghost" data-a="hand">Hand off my waiting customers</button>':''}</section>`;
    if(!cur)h+=`<button type="button" data-a="desk" style="border:1px solid ${al?'var(--warn)':'var(--line2)'};color:${al?'var(--warn)':'var(--ink)'}">${al?(al.ok?'Desk is on the way · tap to clear':'Desk notified · tap to cancel'):'Need the desk'}</button>`}
  h+=`<a href="office.html#${i+1}" style="font-size:13px;color:var(--mut);text-align:center;margin-top:6px">Open my office screen</a></main>`;
  const el=$('phone');if(el.dataset.h===h)return;el.dataset.h=h; // don't rebuild buttons under someone's thumb
  el.innerHTML=h;
  el.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{const s=b.dataset.st;if(s===m.s)return;if(s!=='in'&&m.line.length)return;act(()=>setStatus(i,s))});
  el.querySelectorAll('[data-ov]').forEach(b=>b.onclick=()=>{act(()=>{S.m[i].ov=dayKey(now());S.m[i].s='in';addLog(S.m[i].n+' picked up an extra shift today')});ptoast("You're in the rotation for the rest of today.")});
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>mgrAct(b,i,cid));
}
page({who:()=>(S.m[P.me]||S.m[0]).n,
  sound:1,awake:1,every:()=>1,render:phone,
  route(){const n=+hashArg-1;doorLocked=!!hashArg&&n>=0&&n<S.m.length;if(doorLocked){P.me=n;saveP()}}}); // manager.html#2 = the second manager's phone
