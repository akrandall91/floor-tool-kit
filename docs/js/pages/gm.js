/* GM view: what needs attention, where every customer is, and how the day is going. Read only. */
'use strict';
let gmOpen=null;
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;
const soon=m=>m<1?'&lt;1 min':dur(m);
const tile=(label,v,sub,extra)=>`<div class="kpi"><span class="lbl">${label}</span><b>${v}</b><small>${sub||'&nbsp;'}</small>${extra||''}</div>`;
const bars=(rows,none)=>{const mx=Math.max(1,...rows.map(r=>r[1]));return rows.length?rows.map(([l,n])=>`<div class="hb"><span>${esc(l)}</span><i><i style="width:${n/mx*100}%"></i></i><b class="num">${n}</b></div>`).join(''):`<span class="meta">${none}</span>`};
const tally=(list,key,names)=>Object.entries(list.reduce((o,x)=>(o[x[key]]=(o[x[key]]||0)+1,o),{})).map(([k,n])=>[names[k]||names[srcOf(k)]||'Other',n]).sort((a,b)=>b[1]-a[1]);
function gm(){
  const t=now(),list=journey(),holds=floorHolds(list),mo=storeMonth();
  const day=gAll().map(gRow).concat(S.gx),gone=day.filter(g=>g.st==='gone'&&g.left!=='fin'),toFin=day.filter(g=>g.st==='fin'||g.left==='fin').length,ended=gone.length+toFin;
  const del=S.td.filter(x=>x.o==='d'),lost=S.td.length-del.length,calls=day.reduce((a,g)=>a+g.rn,0),wait=day.reduce((a,g)=>a+g.rw,0);
  const red=holds.filter(h=>h.sev===2).length,visit=avg(del.filter(x=>x.vt).map(x=>x.vt));
  const stat=m=>m.s==='lunch'?'Lunch':m.s==='off'?'Out':'';
  put('gmH',`<div class="gmh"><div><span class="cap">${new Date(t).toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'})}</span><h2>The floor right now</h2></div><span>${liveDot()}<b class="num">${clock(t)}</b></span></div>`,'gm');
  put('gmK',`<div class="kpis">${tile('Customers right now',list.length,`${list.filter(e=>e.stage<3).length} on the lot · ${list.filter(e=>e.stage>2&&e.stage<6).length} in finance · ${list.filter(e=>e.stage===6).length} delivery`)}
    ${tile('Guests today',day.length,ended?`${toFin} of ${ended} finished guests went to finance`:'Nobody has finished yet')}
    ${tile('Delivered today',S.wk[6],lost?`${lost} left from finance`:'None left from finance')}
    ${tile('This month',`${mo.units} <span>of ${mo.goal}</span>`,`On pace for ${mo.pace}`,`<i class="goal" role="img" aria-label="${mo.units} of ${mo.goal}"><i style="width:${Math.min(100,mo.units/mo.goal*100)}%"></i></i>`)}
    ${tile('Desk answers in',calls?soon(Math.round(wait/calls/60000)):'–',calls?`Average of ${calls} call${calls>1?'s':''}`:'No calls yet')}
    ${tile('Time in finance',del.length?soon(avg(del.map(x=>x.n))):'–',visit?`Hello to deal done: ${dur(visit)}`:'Average per deal')}</div>`,'gm');
  put('gmA',`<div class="card gma ${red?'red':''}"><div class="lothd"><h3>${holds.length?'Needs attention':'Nothing is stuck'}</h3><span class="meta">${holds.length?`${red?red+' to act on now':'Nothing urgent'}${holds.length-red?` · ${holds.length-red} to watch`:''}`:'Every customer is moving.'}</span></div>
    ${holds.map(h=>{const inner=`<span class="sv s${h.sev}">${h.sev===2?'! Now':'Watch'}</span><span class="n"><b>${esc(h.e?h.e.name:h.name)}</b><span>${esc(h.what)}</span></span><span class="ow"><small>Waiting on</small><b>${esc(h.who)}</b></span><b class="num tm">${h.since?dur(mins(t-h.since)):''}</b>`;return h.e?`<button type="button" class="ha" data-e="${h.e.key}">${inner}</button>`:`<div class="ha">${inner}</div>`}).join('')}</div>`,'gm');
  put('gmP',`<h3 class="gms">Where everyone is</h3><div class="pipe">${STAGES.map((l,k)=>{const at=list.filter(e=>e.stage===k).sort((a,b)=>a.since-b.since);
    return `<section class="${at.length?'':'z'}"><header><span>${l}</span><b class="num">${at.length}</b></header>${at.map(e=>{const hu=holdUp(e);return `<button type="button" class="pc1 ${hu?'s'+hu.sev:''}" data-e="${e.key}"><span class="r"><b>${esc(e.name)}</b><b class="num">${dur(mins(t-e.since))}</b></span><small>${esc(e.now)}</small><small>${esc(first(e.sp))}${e.sp2?' + '+esc(first(e.sp2)):''} · here ${dur(mins(t-e.at))}</small>${hu?`<em>${hu.sev===2?'! ':''}${esc(hu.what)}</em>`:''}</button>`}).join('')}</section>`}).join('')}</div>`,'gm');
  const sp=S.sp.map(x=>{const g=day.filter(q=>q.sp===x.n);return {n:x.n,lot:gLot().filter(q=>q.sp===x.n).length,g:g.length,f:g.filter(q=>q.st==='fin'||q.left==='fin').length,d:x.w[6],u:x.u,fin:list.filter(e=>e.stage>2&&(e.sp===x.n||e.sp2===x.n)).length}});
  const busy=sp.filter(x=>x.g||x.d||x.fin).sort((a,b)=>b.d-a.d||b.g-a.g||b.u-a.u),idle=sp.filter(x=>!busy.includes(x)).sort((a,b)=>b.u-a.u);
  put('gmT',`<div class="gm2"><div class="card"><h3>Finance</h3><div class="tw1"><table><thead><tr><th>Manager</th><th>Now</th><th>In line</th><th>Cash</th><th>Finance</th><th>Avg deal</th></tr></thead><tbody>
    ${S.m.map((m,i)=>{const d=S.deals[m.line[0]],a=avgMin(i);return `<tr><td><b>${esc(m.n)}</b></td><td>${d?`${esc(short(d.cu))} · ${dur(mins(t-(d.startAt||d.at)))}`:stat(m)||(avail(i)?'Open':'Off shift')}</td><td>${Math.max(0,m.line.length-1)}</td><td>${m.c}</td><td>${m.f}</td><td>${a?dur(a):'–'}</td></tr>`}).join('')}</tbody></table></div>
    <p class="meta">Desk teams today: A sent ${S.team.A.t}, B sent ${S.team.B.t}.</p></div>
    <div class="card"><h3>Salespeople today</h3><div class="tw1"><table><thead><tr><th>Name</th><th>On the lot</th><th>Guests</th><th>To finance</th><th>Delivered</th><th>Month</th></tr></thead><tbody>
    ${busy.map(x=>`<tr><td><b>${esc(x.n)}</b></td><td>${x.lot}</td><td>${x.g}</td><td>${x.f}</td><td>${fu(x.d)}</td><td>${fu(x.u)}</td></tr>`).join('')||'<tr><td colspan="6" class="meta">No activity yet today.</td></tr>'}</tbody></table></div>
    ${idle.length?`<p class="meta">No guests yet today: ${idle.map(x=>esc(short(x.n))).join(', ')}</p>`:''}</div>
    <div class="card"><h3>Why guests left</h3>${bars(tally(gone,'left',GLEFT),'Nobody has left without buying.')}</div>
    <div class="card"><h3>How they came in</h3>${bars(tally(day,'src',GSRC),'No guests yet today.')}</div>
    <div class="card"><h3>How we sold · this month</h3>${(()=>{const mk=S.mon||dayKey(now()).slice(0,7),sm=S.sm&&S.sm.mk===mk?S.sm:null;if(!sm||!Object.values(sm.c).some(Boolean))return '<span class="meta">Fills in as deals are delivered.</span>';
      return bars(Object.keys(GSRC).map(k=>[GSRC[k],sm.c[k]]).filter(x=>x[1]),'')+(sm.c.back?`<p class="meta" style="font-size:13px;margin-top:6px">Be-backs first came in as: ${Object.keys(GSRC1).map(k=>sm.bb[k]+' '+GSRC1[k].toLowerCase()).join(' · ')}</p>`:'')})()}</div>
    <div class="card"><h3>Latest activity</h3><div class="log">${S.log.slice(0,15).map(l=>`<span>${esc(l)}</span>`).join('')||'Nothing yet today.'}</div></div></div>`,'gm');
  $('gm').querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{gmOpen=b.dataset.e;gmCard()});
  if($('gmd').open)gmCard();
}
/* one customer's whole visit */
function gmCard(){const el=$('gmd'),e=journey().find(x=>x.key===gmOpen);
  if(!e){if(el.open)el.close();return}
  const {g,d}=e,t=now(),hu=holdUp(e),v=g&&g.sk&&IMAP.get(g.sk),tl=[];
  if(g)Object.entries(g.ts||{}).forEach(([id,at])=>{if(VSTEP[id])tl.push([at,stepL(id)])});
  if(d){const sent=e.stage===6?d.sent:d.at,st=e.stage===6?d.st:d.startAt;tl.push([sent,'Sent to finance']);if(st&&e.stage!==3)tl.push([st,'In with '+(e.stage===6?d.mg:e.m.n)]);if(d.sg)tl.push([d.sg,'Signed']);if(e.stage===6)tl.push([d.at,'Deal done'])}
  const ck=d&&ckGet(d),left=ck?CK.filter(c=>!ck.na[c.id]&&!isOn(ck,c.id)).map(c=>ckLabel(c.id,d.dl,ck.x)):[];
  const row=(l,x)=>x?`<div class="rowk"><span class="meta">${l}</span><b>${esc(x)}</b></div>`:'';
  const h=`<div class="lothd"><h2>${esc(e.name)}</h2><button type="button" class="ghost" id="gmx">Close</button></div>${jbar(e.stage)}
    ${hu?`<div class="toast warn">${esc(hu.what)} · waiting on ${esc(hu.who)}, ${dur(mins(t-hu.since))}</div>`:''}
    ${row('Right now',e.now)}${row('Here for',dur(mins(t-e.at)))}${row('Vehicle',d?d.v||d.vn||'Stock '+d.sk:v?vname(v):g.sk)}${row('Salesperson',e.sp+(e.sp2?' + '+e.sp2:''))}${row('Desk',d&&d.sm)}${row('Finance manager',d&&(e.stage===6?d.mg:e.m.n))}${row('Deal',d&&TY(d.t)+' · '+DL[d.dl||'lot'].label)}${g?row('Came in',[GSRC[g.src],GWHY[g.why]||gReason(g)].filter(Boolean).join(' · '))+row('Temperature',(GTEMP[g.temp]||GTEMP.warm)[0])+row('Desk calls',String(g.calls||0)):''}
    ${mgrActs(e)?`<h3>Close it out</h3>${mgrActs(e)}`:''}
    ${ck?`<h3>Still to do before they leave</h3><p class="meta">${left.length?left.map(esc).join(' · '):'Everything is done.'}</p>`:''}
    ${g&&g.notes&&g.notes.length?`<h3>What they said</h3>${g.notes.map(n=>`<p class="meta"><b>${clock(n.t)}</b> ${esc(n.x)}</p>`).join('')}`:''}
    <h3>Their visit</h3>${tl.sort((a,b)=>a[0]-b[0]).map(([at,l],k)=>`<div class="rowk"><span>${esc(l)}</span><span class="meta num">${clock(at)}${k?` · +${dur(mins(at-tl[k-1][0]))}`:''}</span></div>`).join('')}`;
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;$('gmx').onclick=()=>el.close();
    el.querySelectorAll('[data-ma]').forEach(b=>b.onclick=()=>{const a=b.dataset.ma,m=mgrDo(b,(S.d.find(x=>x.n===P.desk)||{}).n||'GM');if(m)ptoast(m);if(a==='off'&&!m)return;
      setTimeout(()=>{el.dataset.h='';if(journey().some(x=>x.key===gmOpen))gmCard();else el.close()},50)})}
  if(!el.open)el.showModal()}
$('gmd').onclick=e=>{if(e.target===$('gmd'))$('gmd').close()};
/* coaching: every salesperson's visit habits this month, against the store. Managers only (salespeople see their own on the tablet) */
let gmCoachOpen=false;
function gmCoach(){const mk=S.mon||dayKey(now()).slice(0,7),pc=(a,b)=>b?Math.round(a/b*100):null;
  const rows=S.sp.map(x=>{const r=S.lr[x.n],m=r&&r.mk===mk?r.m:null;return {n:x.n,t:x.t,u:x.u,m}}).filter(r=>r.m&&r.m.v);
  const T={v:0,fin:0,sc:0,ck:{},pf:0};rows.forEach(r=>{T.v+=r.m.v;T.fin+=r.m.fin;T.sc+=r.m.sc;T.pf+=r.m.pf;Object.entries(r.m.ck||{}).forEach(([id,c])=>T.ck[id]=(T.ck[id]||0)+c)});
  const cols=[['Drive','drive'],['Trade','trade'],['Budget','budget'],['Commit','commit'],['Decider','who'],['Next step','next'],['Logged','logged']];
  const cell=(v,st)=>v==null?'<td>–</td>':`<td class="num ${st!=null&&v<st-10?'lo':st!=null&&v>st+10?'hi':''}">${v}%</td>`;
  const h=`<details class="card gmc" ${gmCoachOpen?'open':''}><summary><h3>Coaching · this month</h3><span class="meta">${rows.length?`${T.v} visits logged · store avg score ${(T.sc/Math.max(1,T.v)).toFixed(1)}/${CHK.length} · ${pc(T.fin,T.v)}% to finance`:'Fills in as salespeople log visits on the guest sheet'}</span></summary>
    ${rows.length?`<div class="tw1"><table><thead><tr><th>Salesperson</th><th>Visits</th><th>Avg score</th><th>To finance</th>${cols.map(c=>`<th>${c[0]}</th>`).join('')}<th>Perfect</th><th>Units</th></tr></thead><tbody>
      ${rows.sort((a,b)=>b.m.v-a.m.v).map(r=>`<tr><td><b>${esc(r.n)}</b>${r.t?` <span class="meta">${r.t}</span>`:''}</td><td class="num">${r.m.v}</td><td class="num">${(r.m.sc/r.m.v).toFixed(1)}</td>${cell(pc(r.m.fin,r.m.v),pc(T.fin,T.v))}${cols.map(([,k])=>cell(pc(r.m.ck[k]||0,r.m.v),pc(T.ck[k]||0,T.v))).join('')}<td class="num">${r.m.pf}</td><td class="num">${fu(r.u)}</td></tr>`).join('')}
      <tr class="tot"><td>Store</td><td class="num">${T.v}</td><td class="num">${(T.sc/T.v).toFixed(1)}</td><td class="num">${pc(T.fin,T.v)}%</td>${cols.map(([,k])=>`<td class="num">${pc(T.ck[k]||0,T.v)}%</td>`).join('')}<td class="num">${T.pf}</td><td></td></tr></tbody></table></div>
      <p class="meta">Share of each salesperson's visits that covered it. Red is 10 points or more under the store, green 10 over. Each salesperson sees their own version under My numbers on the guest sheet.</p>`:''}</details>`;
  put('gmC',h,'gm');const d=document.querySelector('.gmc');if(d)d.ontoggle=()=>{gmCoachOpen=d.open}}
page({awake:1,inv:1,pin:1,every:()=>1,render(){run(gm);run(gmCoach)}});
