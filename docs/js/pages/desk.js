/* Desk: everyone on the lot, send a deal to finance, and the finance floor. */
'use strict';
function stockFind(q){q=q.toUpperCase().trim();if(!q)return [];const w=q.split(/\s+/),out=[];
  for(const v of INV){const hay=(v.sk+' '+v.y+' '+v.mk+' '+v.md+' '+v.tr+' '+v.c+' '+v.vin.slice(-8)).toUpperCase();
    if(w.every(x=>hay.includes(x))){out.push(v);if(out.length>=60)break}}
  out.sort((a,b)=>(b.sk.startsWith(q)-a.sk.startsWith(q))||a.sk.localeCompare(b.sk));
  return out.slice(0,8).map(v=>({v:v.sk,h:`<b>${esc(v.sk)}</b> ${esc(vname(v))}${v.c?` <span class="meta">· ${esc(v.c)}</span>`:''}`}))}
function vinfo(){const el=$('vinfo');if(!el)return;const sk=$('sk').value.trim().toUpperCase();if(!sk){el.innerHTML='';return}const v=IMAP.get(sk);
  el.innerHTML=v?`<div class="veh"><b>${esc(vtxt(v))}</b>${v.mi?` · ${(+v.mi).toLocaleString()} mi`:''}</div>`
    :INV.length?'<div class="veh miss">Not on the inventory list. You can still send it.</div>':''}

function combo(inp,box,source,onPick){let items=[],ix=-1;
  const close=()=>{box.hidden=true;ix=-1;inp.setAttribute('aria-expanded','false')};
  const show=()=>{items=source(inp.value);if(!items.length){close();return}
    box.innerHTML=items.map((it,k)=>`<button type="button" role="option" tabindex="-1" data-k="${k}" class="${k===ix?'hi':''}">${it.h}</button>`).join('');
    box.hidden=false;inp.setAttribute('aria-expanded','true')};
  const choose=k=>{inp.value=items[k].v;close();if(onPick)onPick(items[k])};
  inp.addEventListener('input',()=>{ix=-1;show();if(onPick)onPick(null)});
  inp.addEventListener('focus',show);
  inp.addEventListener('keydown',e=>{if(box.hidden)return;
    if(e.key==='ArrowDown'){ix=Math.min(ix+1,items.length-1);show();e.preventDefault()}
    else if(e.key==='ArrowUp'){ix=Math.max(ix-1,0);show();e.preventDefault()}
    else if(e.key==='Enter'&&ix>=0){e.preventDefault();choose(ix)}
    else if(e.key==='Escape')close()});
  box.addEventListener('mousedown',e=>e.preventDefault());
  box.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)choose(+b.dataset.k)});
  inp.addEventListener('blur',()=>setTimeout(close,150))}
function chips(el,opts,val,on){el.innerHTML=opts.map(o=>`<button type="button" aria-pressed="${o.v===val}" data-v="${esc(o.v)}">${esc(o.l)}</button>`).join('');
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>on(b.dataset.v))}

let type='',dlv='lot',reqv=-1;
/* desk */
document.querySelectorAll('#seg button').forEach(b=>b.onclick=()=>{type=b.dataset.t;document.querySelectorAll('#seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));goes()});
combo($('sk'),$('skl'),stockFind,()=>vinfo());
$('sk').addEventListener('change',vinfo);
function deskChips(){
  chips($('dlc'),DLK.map(k=>({v:k,l:DL[k].label})),dlv,v=>{dlv=v;deskChips()});
  chips($('reqc'),[{v:'-1',l:'Use the rotation'},...S.m.map((m,i)=>({v:String(i),l:m.n+(avail(i)?'':' (away)')}))],String(reqv),v=>{reqv=+v;deskChips();goes()});
  chips($('sprecent'),P.recent.filter(n=>S.sp.some(x=>x.n===n)).map(n=>({v:n,l:n})),$('sp').value,v=>{$('sp').value=v;deskChips()});
}
function goes(){const el=$('goes');if(!el)return;
  if(!type){el.innerHTML='Pick <b>Cash</b> or <b>Finance</b> to see who it goes to.';return}
  const i=reqv>=0&&avail(reqv)?reqv:pick(type,false);
  el.innerHTML=i<0?'<b>No finance manager is in right now.</b>':`Goes to <b>${esc(S.m[i].n)}</b> <span class="meta">${reqv>=0&&avail(reqv)?'(requested, counts as their turn)':'(next for '+type+')'}</span>`}
function deskOpts(){
  const busy=['sm','sp','sp2'].includes(document.activeElement&&document.activeElement.id);
  if(!busy){
    const g=t=>`<optgroup label="Team ${t}">`+S.d.map((d,i)=>d.t===t?`<option value="${i}">${esc(d.n)}</option>`:'').join('')+'</optgroup>';
    const v=$('sm').value;$('sm').innerHTML=g('A')+g('B');
    if(v&&S.d[+v])$('sm').value=v;else{const k=S.d.findIndex(d=>d.n===P.desk);if(k>=0)$('sm').value=String(k)}
    const sorted=S.sp.map(x=>x.n).sort((a,b)=>a.localeCompare(b));
    const o=sorted.map(n=>`<option>${esc(n)}</option>`).join('');
    const rec=P.recent.filter(n=>sorted.includes(n));
    const a1=$('sp').value,a2=$('sp2').value;
    $('sp').innerHTML='<option value="">Pick salesperson</option>'+(rec.length?`<optgroup label="Recent">${rec.map(n=>`<option>${esc(n)}</option>`).join('')}</optgroup><optgroup label="Everyone">${o}</optgroup>`:o);$('sp').value=a1;
    $('sp2').innerHTML='<option value="">No split</option>'+o;$('sp2').value=a2;
  }
  const dm=S.d[+$('sm').value||0]||S.d[0];$('dwho').textContent=dm.n+' · Team '+dm.t;
  deskChips();goes();
}
$('sm').onchange=()=>{const d=S.d[+$('sm').value];if(d){P.desk=d.n;saveP()}deskOpts()};
$('sp').onchange=deskChips;
function deskToast(html,warn){const t=$('toast');if(t)t.innerHTML=`<div class="toast ${warn?'warn':''}">${html}</div>`}
function send(base){
  act(()=>{const d={...base,id:S.seq++};const i=assign(d);
    if(i<0){S.seq--;deskToast('No finance manager is in right now.',1);return}
    const m=S.m[i];guestSent(S.deals[d.id]);
    deskToast(`<b>${esc(short(d.cu))}</b> → <b>${esc(m.n)}</b>, ${m.line.length===1?'up now':'#'+m.line.length+' in line'}. ${esc(m.n)}’s phone is ringing. <button type="button" class="ghost" id="undo">Undo</button>`);
    $('undo').onclick=()=>{const u=undo;if(!u||rt()>u.until){deskToast('Undo window has passed (60 seconds).',1);return}
      let ok=false;act(()=>{ok=undoIt(u)});undo=null;deskToast(ok?'Undone.':'That customer already moved or finished. Tap them on the floor to fix it.',!ok)}});
  gPending=0;$('cu').value='';$('sk').value='';$('hide').checked=false;setTimeout(()=>$('cu').focus(),0);dlv='lot';reqv=-1;$('sp2').value='';vinfo();deskChips();goes();
}
$('f').onsubmit=e=>{
  e.preventDefault();
  if(!type){deskToast('Pick Cash or Finance.',1);return}
  if(!$('sp').value){deskToast('Pick the salesperson.',1);return}
  const di=+$('sm').value||0,sk=$('sk').value.trim().toUpperCase(),v=IMAP.get(sk),sp=$('sp').value,s2=$('sp2').value;
  const typed=$('cu').value.trim().toLowerCase(),same=gLot().filter(g=>gName(g).toLowerCase()===typed); // typed by hand: still the same guest
  const d={gid:(same.find(g=>g.id===gPending)||(same.length===1?same[0]:{})).id||0,cu:$('cu').value.trim(),sm:S.d[di].n,team:S.d[di].t,sp,sp2:s2&&s2!==sp?s2:'',sk,v:v?vtxt(v):'',vn:v?[v.y,v.mk,v.md].filter(Boolean).join(' '):'',t:type,hide:$('hide').checked,dl:dlv,req:reqv};
  d.cd='0'.repeat(NCK);d.co=defOwners(d);
  P.recent=[sp,...P.recent.filter(x=>x!==sp)].slice(0,5);P.desk=d.sm;saveP();
  const dup=Object.values(S.deals).find(x=>x.sk===d.sk&&S.m.some(m=>m.line.includes(x.id)));
  if(dup){deskToast(`Stock ${esc(d.sk)} is already in line with ${esc(short(dup.cu))}. <button type="button" class="ghost" id="anyway">Send anyway</button>`,1);
    $('anyway').onclick=()=>send(d);return}
  send(d);
};

let seenAlerts,openEdit=null;
function deskSide(){
  const live=S.alerts.filter(a=>!a.ok);const na=live.length;if(seenAlerts!==undefined&&na>seenAlerts)ping('desk',[200,100,200]);seenAlerts=na;
  $('alerts').innerHTML=live.map(a=>{const m=S.m.find(x=>x.n===a.mgr),d=m&&S.deals[m.line[0]];return `<div class="alert" role="alert" data-k="a${a.at}"><b>${esc(a.mgr)} needs the desk</b><span>${d?esc(d.cu)+' · ':''}${clock(a.at)}${m?' · office '+esc(m.o):''}</span><button type="button" data-at="${a.at}" data-mg="${esc(a.mgr)}">On my way</button></div>`}).join('');
  document.querySelectorAll('#alerts button').forEach(b=>b.onclick=()=>{const at=+b.dataset.at,mg=b.dataset.mg;act(()=>{S.alerts.forEach(a=>{if(a.at===at&&a.mgr===mg)a.ok=1});addLog('Desk heading to '+mg)})});
  const nc=pick('cash',false),nf=pick('finance',false);
  $('upnext').innerHTML=`<div class="rowk"><span class="pill pc">Cash</span><b>${nc<0?'Nobody in':esc(S.m[nc].n)}</b></div><div class="rowk"><span class="pill pf">Finance</span><b>${nf<0?'Nobody in':esc(S.m[nf].n)}</b></div>`;
  const cs=S.m.filter((_,i)=>avail(i)).map(m=>m.c),fs=S.m.filter((_,i)=>avail(i)).map(m=>m.f),sp=a=>a.length?Math.max(...a)-Math.min(...a):0;
  $('even').innerHTML=S.m.map(m=>`<div class="rowk num"><span>${esc(m.n)}${m.s!=='in'?' <span class="meta">· '+(m.s==='lunch'?'lunch':'out')+'</span>':''}</span><span><b style="color:var(--cash)">${m.c}</b> / <b style="color:var(--yel)">${m.f}</b></span></div>`).join('')
    +`<div class="meta" style="margin-top:6px;font-size:13px">${sp(cs)<=1&&sp(fs)<=1?'Everyone is even.':'The rotation is catching up the ones behind.'}</div>`;
  $('log').innerHTML=S.log.length?S.log.slice(0,14).map(l=>`<span data-k="${esc(l)}">${esc(l)}</span>`).join(''):'<span>Nothing yet today.</span>';motion($('log'));motion($('alerts'));
  const tot=S.m.reduce((a,m)=>a+m.c+m.f,0),inF=S.m.reduce((a,m)=>a+m.line.length,0),wt=S.m.reduce((a,m)=>a+Math.max(0,m.line.length-1),0);
  $('dstats').innerHTML=`<span><b class="num">${tot}</b><small>Deals today</small></span><span><b class="num" style="color:var(--yel)">${inF}</b><small>In finance</small></span><span><b class="num" style="color:var(--cash)">${wt}</b><small>Waiting</small></span><span>${liveDot()}<small>${clock(now())}</small></span>`;
  deskOpts();
}
function floor(){
  const el=$('floor');if(el.contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName))return;
  const nx=type?pick(type,false):-1,t=now();
  const h=S.m.map((m,i)=>{const ds=m.line.map(id=>S.deals[id]).filter(Boolean),offS=m.s==='in'&&!onShift(i),away=m.s!=='in'||offS;
    const st=offS?'OFF SHIFT':away?(m.s==='lunch'?'LUNCH':'OUT'):ds.length?'WITH A CUSTOMER':'OPEN';
    const pc=away?'':ds.length?'pf':'pok';
    const cust=(d,k)=>{const g=ckGet(d),cr=ckCount(g,CAR),open=openEdit===d.id;
      return `<button type="button" class="cu ${k?'w':''}" data-k="d${d.id}" data-v="${k}|${d.sg?1:0}|${cr}" data-ed="${d.id}" aria-expanded="${open}"><span class="r"><b>${k?'#'+k+' ':''}${esc(d.cu)}</b>${k?`<span class="pill ${tcl(d.t)}">${TY(d.t)}</span>`:`<span class="pill ${cr===6?'pok':''}" title="Car prep">Car ${cr}/6</span>`}</span>
        <small>${k?'':TY(d.t)+' · '}${esc(d.sk)} · ${esc(first(d.sp))}${d.sp2?' + '+esc(first(d.sp2)):''} · ${DL[d.dl||'lot'].label}${!k?' · '+mins(t-(d.startAt||d.at))+' min':''}${d.sg?' · <b style="color:var(--ok)">Signed</b>':''}</small></button>
        ${open?editBox(d,i):''}`};
    return `<div class="mg ${i===nx?'nx':''} ${away?'away':''} ${rt()-m.flash<2600?'fl':''}"><div class="mgh"><span class="av ${ds.length?'on':''}">${esc(ini(m.n))}</span><b>${esc(m.n)}</b><span class="pill ${pc}">${st}</span></div>
      ${ds.map((d,k)=>cust(d,k)).join('')}
      ${ds.length?'':`<span class="meta" style="font-size:13px">${offS?'Not on shift: '+esc(nextShift(i)||'')+'.':m.s==='lunch'?'At lunch. Catches up on missed turns when back.':away?'Out today.':'Open until '+esc(shiftToday(i).split('–')[1]||'close')+'. The next deal can go here.'}</span>`}${offS&&ds.length?'<span class="meta" style="font-size:12px">Shift over: finishing these, no new deals.</span>':''}</div>`}).join('');
  el.innerHTML=h;motion(el);
  el.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{const id=+b.dataset.ed;openEdit=openEdit===id?null:id;floor()});
  el.querySelectorAll('[data-sv]').forEach(b=>b.onclick=()=>{const id=+b.dataset.sv,cu=$('ec'+id).value.trim(),sk=$('es'+id).value.trim().toUpperCase(),to=+$('mv'+id).value;
    b.blur();openEdit=null;act(()=>{const d=S.deals[id],i=S.m.findIndex(m=>m.line.includes(id));if(!d||i<0)return;
      d.cu=cu||d.cu;if(sk&&sk!==d.sk){d.sk=sk;const v=IMAP.get(sk);d.v=v?vtxt(v):'';d.vn=v?[v.y,v.mk,v.md].filter(Boolean).join(' '):''}
      if(to!==i){place(id,i,to,`Desk moved ${short(d.cu)} from ${S.m[i].n} to ${S.m[to].n}`);S.over.unshift(`${clock(now())} · Desk moved ${short(d.cu)} (${d.t}) from ${S.m[i].n} to ${S.m[to].n}`)}
      else addLog(`Desk edited ${short(d.cu)}`)})});
  el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const id=+b.dataset.rm;
    if(!b.dataset.sure){b.dataset.sure=1;b.classList.add('sure','l');b.textContent='Tap again to remove';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.classList.remove('sure','l');b.textContent='Remove'}},4000);return}
    openEdit=null;act(()=>{const i=S.m.findIndex(m=>m.line.includes(id)),d=S.deals[id];if(i<0||!d)return;const m=S.m[i],wasCur=m.line[0]===id;
      m.line=m.line.filter(x=>x!==id);cnt(m,d.t,-1);backToLot(d);delete S.deals[id];addLog(`Desk removed ${short(d.cu)} from ${m.n}`);if(wasCur&&m.line.length)call(i)})});
}
function editBox(d,i){return `<div class="edit"><div class="two"><div><label for="ec${d.id}">Customer</label><input id="ec${d.id}" value="${esc(d.cu)}"></div><div><label for="es${d.id}">Stock #</label><input id="es${d.id}" value="${esc(d.sk)}" autocapitalize="characters"></div></div>
  <label for="mv${d.id}">Move to</label><select id="mv${d.id}">${S.m.map((m,j)=>`<option value="${j}" ${j===i?'selected':''}>${esc(m.n)}${avail(j)?'':' (away)'}</option>`).join('')}</select>
  <div class="meta" style="font-size:12px;margin:6px 0">${esc(d.cu)} · ${TY(d.t)} · sales ${esc(d.sp)}${d.sp2?' + '+esc(d.sp2):''} · desk ${esc(d.sm)}${d.v?'<br>'+esc(d.v):''}</div>
  <div class="two"><button type="button" class="go" style="min-height:44px;font-size:15px" data-sv="${d.id}">Save</button><button type="button" class="ghost" data-rm="${d.id}">Remove</button></div></div>`}
/* desk: everyone on the lot, live */
let gSeenAsk;
function lot(){const el=$('lot');if(!el)return;const t=now(),L=gLot().sort((a,b)=>gOrder(a)-gOrder(b)||a.at-b.at);
  const asks=L.filter(g=>g.ask&&!g.ask.ok);{const k=asks.map(g=>g.id+':'+g.ask.at);if(gSeenAsk&&k.some(x=>!gSeenAsk.includes(x)))ping('desk',[200,100,200]);gSeenAsk=k}
  const hot=L.filter(g=>g.temp==='hot').length,avg=L.length?Math.round(L.reduce((s,g)=>s+(t-g.at),0)/L.length/60000):0;
  const desk=(S.d[+($('sm')&&$('sm').value)||0]||S.d[0]||{n:'Desk'}).n;
  const h=`<div class="lothd"><span class="cap">On the lot</span><span class="lots"><b class="num">${L.length}</b> guests${hot?` · <b style="color:var(--bad)">${hot} hot</b>`:''}${asks.length?` · <b style="color:var(--yel)">${asks.length} need the desk</b>`:''}${L.length?` · avg ${avg} min`:''}</span></div>
  ${L.length?`<div class="tiles">${L.map(g=>{const tc=GTEMP[g.temp]||GTEMP.warm,a=g.ask,v=g.sk&&IMAP.get(g.sk),n=g.notes&&g.notes[g.notes.length-1];
    return `<div class="tile${a&&!a.ok?' ask':''}${g.step===7?' yes':''}" data-k="t${g.id}" data-v="${g.step}|${g.temp}|${a?a.s+'-'+a.ok:''}|${n?n.t:''}" style="--tc:${tc[1]}">
      <div class="tt"><b>${esc(gName(g))}</b><span class="num">${mins(t-g.at)}m</span></div>
      <div class="meta" style="font-size:12px">${esc(first(g.sp))} · ${esc(GSRC[g.src]||'')} · ${esc(GWHY[g.why]||'')}${v?' · '+esc(vname(v)):g.sk?' · '+esc(g.sk):''}</div>
      ${gSteps(g)}<div class="tl"><span class="pill" style="background:transparent;border:1px solid ${tc[1]};color:${tc[1]}">${tc[0]}</span><b>${esc(GSTEP[g.step][1])}</b>${gStale(g)?`<span class="pill pw">No update ${mins(t-(g.up||g.at))}m</span>`:''}</div>
      ${n?`<q>${esc(n.x)}</q>`:''}
      ${a&&!a.ok?(a.s===7?`<button type="button" class="gfin" data-gf="${g.id}">Send to finance</button>`:`<button type="button" class="gack" data-ga="${g.id}">${esc(GSTEP[a.s][1])} · On my way</button>`):a&&a.ok?`<span class="ok">${esc(first(a.by))} is on it</span>${g.step===7?`<button type="button" class="gfin" data-gf="${g.id}">Send to finance</button>`:''}`:g.step===7?`<button type="button" class="gfin" data-gf="${g.id}">Send to finance</button>`:''}
    </div>`}).join('')}</div>`:'<div class="meta" style="font-size:14px">Nobody on the lot yet. Guests show up here the moment a salesperson starts one.</div>'}`;
  if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;motion(el);
  el.querySelectorAll('[data-ga]').forEach(b=>b.onclick=()=>{const id=+b.dataset.ga;gupd(id,g=>{if(gAnswer(g,desk)){addLog(`${desk} heading to ${short(gName(g))} · ${GSTEP[g.ask.s][1]}`)}})});
  el.querySelectorAll('[data-gf]').forEach(b=>b.onclick=()=>{const g=S.g[+b.dataset.gf];if(!g)return;gupd(g.id,x=>gAnswer(x,desk));
    gPending=g.id;$('cu').value=gName(g);if(S.sp.some(x=>x.n===g.sp))$('sp').value=g.sp;if(g.sk){$('sk').value=g.sk;vinfo()}deskChips();
    deskToast(`Sending <b>${esc(gName(g))}</b>. ${g.sk?'Pick cash or finance and send.':'Add the stock #, pick cash or finance and send.'}`);setTimeout(()=>{if(!g.sk)$('sk').focus()},MOT?450:0);$('f').scrollIntoView({behavior:MOT?'smooth':'auto',block:'start'});$('f').classList.remove('m-chg');void $('f').offsetWidth;$('f').classList.add('m-chg')});
}
let gPending=0;

/* desk: the whole floor in one line, and everyone whose deal is done but who hasn't driven off */
function delivering(){const list=journey();put('dfs',floorStrip(list),'dstrip');
  const L=list.filter(e=>e.stage===6),el=$('dlv'),t=now();el.hidden=!L.length;
  const h=`<div class="lothd"><span class="cap">Delivery</span><span class="lots"><b class="num">${L.length}</b> deal done, not finished</span></div><div class="tiles">${L.map(e=>{const bad=holdUp(e),c=CAR.length-carLeft(e.d).length;
    return `<div class="tile" data-k="p${e.id}" data-v="${e.now}|${c}" style="--tc:${bad&&bad.sev===2?'var(--bad)':'var(--ok)'}"><div class="tt"><b>${esc(e.name)}</b><span class="num">${mins(t-e.since)}m</span></div>
      <div class="meta" style="font-size:12px">${esc(first(e.sp))}${e.sp2?' + '+esc(first(e.sp2)):''} · ${esc(e.d.vn||e.d.sk)} · ${DL[e.d.dl||'lot'].label}</div>
      <div class="tl"><b>${esc(e.now)}</b>${e.by?`<span class="ok">${esc(first(e.by.by))} has it</span>`:''}<span class="pill ${c===6?'pok':''}">Car ${c}/6</span></div><button type="button" class="ghost" data-off="${e.id}" style="min-height:38px;font-size:13px">${e.d.dl==='home'?'Delivered':'Drove off'}</button></div>`}).join('')}</div>`;
  if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;motion(el);
  el.querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{if(twoTap(b,'Tap again to confirm'))act(()=>droveOff(+b.dataset.off,'Desk'))})}

page({signedIn(n){const d=S.d.find(x=>x.n.trim().toLowerCase()===n);if(d){P.desk=d.n;saveP()}},
  sound:1,awake:1,inv:1,every:()=>1,busy:()=>!!$('cu').value.trim(),render(){run(record);run(deskSide);run(floor);run(lot);run(delivering);run(vinfo)}});
