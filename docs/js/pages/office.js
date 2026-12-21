'use strict';
/* manager office screen */
let offSel=null,offFilter=0;
function office(){
  const i=Math.min(S.m.length-1,Math.max(0,(+hashArg||P.me+1)-1)),m=S.m[i],t=now();
  $('otaps').hidden=!!hashArg;$('otaps').innerHTML=hashArg?'':S.m.map((x,k)=>`<button type="button" data-o="${k+1}">${esc(x.n)}</button>`).join('');
  document.querySelectorAll('#otaps [data-o]').forEach(b=>b.onclick=()=>{location.hash='#'+b.dataset.o});
  const list=[];m.line.forEach((id,k)=>{const d=S.deals[id];if(d)list.push({id,d,st:k?'wait':'cur',pos:k})});
  S.td.filter(x=>x.m===i).forEach(x=>list.push({id:x.id,x,d:S.post[x.id],st:x.o==='d'?'done':'left'}));
  const show=[()=>true,e=>e.st==='cur'||e.st==='wait',e=>e.st==='done'||e.st==='left'][offFilter];
  if(offSel==null||!list.some(e=>e.id===offSel))offSel=list.length?list[0].id:null;
  const sub=e=>e.st==='cur'?'With you now':e.st==='wait'?'Waiting · #'+e.pos+' in line':e.st==='done'?`Done ${clock(e.x.a)} · ${e.x.n} min`:`Left ${clock(e.x.a)}`;
  const bar=e=>e.st==='cur'?'var(--yel)':e.st==='wait'?'#3f8ee0':e.st==='done'?'var(--ok)':'var(--faint)';
  const nmOf=e=>e.d?e.d.cu:e.x.c,tyOf=e=>e.d?e.d.t:(e.x.t==='c'?'cash':'finance');
  const sel=list.find(e=>e.id===offSel);
  let det='<div class="meta" style="margin:auto;text-align:center;font-size:18px">No deals yet today.<br>Your next customer shows up here.</div>';
  if(sel){const d=sel.d,g=d?ckGet(d):null,dn=g?ckCount(g):0,NCK=g?CK.length-Object.keys(g.na).length:0,tm=sel.st==='cur'?mins(t-(d.startAt||d.at)):sel.x?sel.x.n:0;
    const need=d&&d.t==='finance'&&!isOn(g,'binder');
    det=`<div style="display:flex;flex-direction:column;gap:14px;animation:rise .3s">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><div style="display:flex;flex-direction:column;gap:6px"><span class="cap">${sub(sel)}</span><span style="font-size:34px;font-weight:900;font-stretch:112%;line-height:1">${esc(nmOf(sel))}</span><span style="font-size:16px">${esc(d?(d.v||d.vn):sel.x.v)}</span></div>
    ${sel.st==='cur'||sel.x?`<span class="num" style="font-size:28px;font-weight:900;color:${sel.st==='cur'&&tm>=45?'var(--bad)':sel.st==='cur'&&tm>=30?'var(--warn)':'var(--mut)'}">${tm} min</span>`:''}</div>
    <div class="tags"><span class="pill ${tcl(tyOf(sel))}" style="font-size:13px">${TY(tyOf(sel))}</span>${d?`<span class="pill">Stock ${esc(d.sk)}</span><span class="pill">${DL[d.dl||'lot'].label}</span><span class="pill">Sales: ${esc(d.sp)}${d.sp2?' + '+esc(first(d.sp2)):''}</span>${d.sm?`<span class="pill">Desk: ${esc(d.sm)}</span>`:''}${d.sg?'<span class="pill pok">Signed '+clock(d.sg)+'</span>':''}`:`<span class="pill">Sales: ${esc(sel.x.s)}</span>`}</div>
    ${sel.st==='cur'||sel.st==='wait'?jbar(sel.st==='wait'?3:d.sg?5:4):sel.st==='done'&&d?jbar(6):''}
    ${g?`<div style="background:var(--bg2);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between"><b>Delivery checklist · ${esc(first(d.sp))}${d.sp2?' + '+esc(first(d.sp2)):''}</b><b class="num" style="color:${dn===NCK?'var(--ok)':'var(--yel)'}">${dn} of ${NCK}</b></div>
      <div class="prog"><i style="width:${Math.round(dn/NCK*100)}%;background:${dn===NCK?'var(--ok)':'var(--yel)'}"></i></div>
      <div class="ckg">${CK.filter(c=>!g.na[c.id]).map(c=>g.co[c.id]==='f'?`<button type="button" class="ckf ${isOn(g,c.id)?'on':''}" data-fk="${c.id}" aria-pressed="${isOn(g,c.id)}"><i>${isOn(g,c.id)?'✓':''}</i>${esc(ckLabel(c.id,d.dl,g.x))} · you</button>`:`<span class="${isOn(g,c.id)?'on':''}"><i>${isOn(g,c.id)?'✓':''}</i>${esc(ckLabel(c.id,d.dl,g.x))}</span>`).join('')}</div>
      ${d.t==='finance'&&!g.x.own&&sel.st!=='done'?`<div class="stipr"><span class="meta" style="font-size:12px">Lender asked for (lands on ${esc(first(d.sp))}’s list):</span>${STIPS.map(([k,l])=>`<button type="button" data-sp="${k}" aria-pressed="${!!(d.stip||{})[k]}">${esc(l)}</button>`).join('')}</div>`:''}
      ${(sel.st==='cur'||sel.st==='wait')&&rqMiss(d).length?`<span style="font-size:14px;color:var(--warn);font-weight:800">Still coming from ${esc(first(d.sp))}: ${esc(rqNames(d,rqMiss(d),6))}</span>`:''}${sel.st==='cur'||sel.st==='wait'?(need?'<span style="font-size:13px;color:var(--warn);font-weight:700">Waiting on the insurance binder before you can fund this one.</span>':CAR.some(id=>!isOn(g,id))?`<span style="font-size:13px;color:var(--mut)">Car isn’t fully ready yet. ${esc(first(d.sp))} sees the same list.</span>`:''):''}</div>`:''}
    ${sel.st==='cur'?`<div style="display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr 1fr;gap:8px">
      <button type="button" class="yb" data-a="done" style="min-height:52px;font-size:16px">Deal done</button>
      ${d.sg?'<button type="button" class="ob" data-a="unsign" style="font-size:13px;color:var(--ok)">Signed ✓</button>':'<button type="button" class="ob" data-a="sign" style="font-size:13px">Signed</button>'}
      <button type="button" class="ob" data-a="left" style="font-size:13px">Customer left</button><button type="button" class="ob" data-a="flip" style="font-size:13px">Switch to ${d.t==='cash'?'finance':'cash'}</button>
      <button type="button" class="ob" data-a="desk" style="font-size:13px;${S.alerts.some(a=>a.mgr===m.n)?'color:var(--warn);border-color:var(--warn)':''}">${S.alerts.some(a=>a.mgr===m.n)?'Desk called':'Need the desk'}</button></div>`:''}</div>`}
  const pc=placeInLine('cash',i),pf=placeInLine('finance',i);
  const ins=S.m.filter((_,k)=>avail(k)||k===i),avC=ins.reduce((a,x)=>a+x.mc,0)/Math.max(1,ins.length),avF=ins.reduce((a,x)=>a+x.mf,0)/Math.max(1,ins.length),mx=Math.max(1,...S.m.map(x=>Math.max(x.mc,x.mf)));
  const waits=m.line.slice(1).map(id=>S.deals[id]).filter(Boolean).map(d=>mins(t-d.at)),even=Math.abs(m.mc-avC)<=1.5&&Math.abs(m.mf-avF)<=1.5;
  const h=`<header><div class="logo"><img src="${LOGO}" alt="Impex Auto Sales"></div><span class="av on" style="width:40px;height:40px;font-size:18px">${esc(ini(m.n))}</span>
    <span style="display:flex;flex-direction:column"><b style="font-size:20px;font-weight:900;font-stretch:112%">${esc(m.n)}'s deals</b><span class="meta" style="font-size:13px">Office ${esc(m.o)} · ${new Date(t).toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'})}</span></span><span style="flex:1"></span>
    ${[[m.c,'Cash today','var(--cash)'],[m.f,'Finance today','var(--yel)'],[Math.max(0,m.line.length-1),'Waiting','var(--ink)']].map(([v,l,c])=>`<span style="display:flex;flex-direction:column;align-items:flex-end;padding:0 8px"><b class="num" style="font-size:24px;color:${c}">${v}</b><span class="meta" style="font-size:12px">${l}</span></span>`).join('')}
    <span class="num" style="font-size:22px;font-weight:800;padding-left:12px;border-left:1px solid var(--line)">${clock(t)}</span></header>
  <main><section class="panel" style="padding:14px;gap:10px"><div class="htabs" role="tablist">${['All','Open','Finished'].map((l,k)=>`<span role="tab" aria-selected="${offFilter===k}" class="${offFilter===k?'on':''}" data-f="${k}" style="cursor:pointer">${l}</span>`).join('')}</div>
    <div style="display:flex;flex-direction:column;gap:6px;overflow:auto;min-height:0">${list.filter(show).map(e=>`<button type="button" class="dl ${e.id===offSel?'on':''}" data-s="${e.id}"><i style="background:${bar(e)}"></i><span class="n"><b>${esc(nmOf(e))}</b><span>${sub(e)}</span></span><span class="pill ${tcl(tyOf(e))}">${TY(tyOf(e))}</span></button>`).join('')||'<span class="meta">Nothing here.</span>'}</div></section>
  <section class="panel" style="background:var(--card2);border-color:var(--line2);padding:20px 22px;overflow:auto">${det}</section>
  <section style="display:flex;flex-direction:column;gap:14px;min-height:0">
    <div class="panel"><span class="cap">Your turns this month</span>${[['Cash',m.mc,avC,'var(--cash)'],['Finance',m.mf,avF,'var(--yel)']].map(([l,v,a,c])=>`<div style="display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between;font-size:14px"><b style="color:${c}">${l}</b><span class="num"><b>${v}</b> <span class="meta" style="font-size:13px">· floor avg ${Math.round(a*10)/10}</span></span></div><div class="prog"><i style="width:${Math.round(v/mx*100)}%;background:${c}"></i></div></div>`).join('')}
      <span style="font-size:13px;color:${even?'var(--ok)':'var(--warn)'};font-weight:700">${even?'Even with the floor.':'The rotation is evening this out.'} Delivery type never changes who's next.</span></div>
    <div class="panel"><span class="cap">Next in the rotation</span><span>Cash: <b style="color:var(--cash)">${m.s!=='in'?'away':pc?"you're #"+pc:'–'}</b></span><span>Finance: <b style="color:var(--yel)">${m.s!=='in'?'away':pf?"you're #"+pf:'–'}</b></span></div>
    <div class="panel"><span class="cap">Today's pace</span><span class="num">Average deal <b>${avgMin(i)||'–'} min</b></span><span class="num">Longest wait in your line <b>${waits.length?Math.max(...waits)+' min':'–'}</b></span><span class="meta" style="font-size:12px">Staff only. Customers never see times.</span></div>
  </section></main>`;
  const el=$('office');const key=h+m.line[0]; // same customer sent again: new buttons
  if(el.dataset.h===key)return;el.dataset.h=key;el.innerHTML=h;
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{offFilter=+b.dataset.f;office()});
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{offSel=+b.dataset.s;office()});
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const cid=m.line[0];mgrAct(b,i,cid)});
  /* finance's own checklist items and the lender's stips */
  const did=sel&&sel.d&&sel.id;
  el.querySelectorAll('[data-fk]').forEach(b=>b.onclick=()=>{const k=b.dataset.fk;act(()=>{const d=dealRef(did);if(!d)return;const g=ckGet(d);if(g.cd[k])delete g.cd[k];else g.cd[k]=1;ckPut(d,g)})});
  el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{const k=b.dataset.sp;act(()=>{const d=dealRef(did);if(!d)return;d.stip=d.stip||{};if(d.stip[k])delete d.stip[k];else d.stip[k]=1})});
}

page({who:()=>(S.m[P.me]||S.m[0]).n,
  sound:1,awake:1,render:office,
  route(){const n=+hashArg-1;if(hashArg&&n>=0&&n<S.m.length){P.me=n;saveP()}}}); // office.html#2 = the second manager's office
