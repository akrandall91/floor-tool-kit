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

let type='',dlv='lot',reqv=-1,dsrc='',dbbf='',dxt={};
/* facts that change what gets collected (see CK in process.js) */
const DXT={dd:'Done deal',oos:'Lives out of state',own:'Their own bank'};
/* desk */
document.querySelectorAll('#seg button').forEach(b=>b.onclick=()=>{type=b.dataset.t;document.querySelectorAll('#seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));goes()});
combo($('sk'),$('skl'),stockFind,()=>vinfo());
$('sk').addEventListener('change',vinfo);
function deskChips(){
  chips($('srcc'),Object.entries(GSRC).map(([v,l])=>({v,l})),dsrc,v=>{dsrc=dsrc===v?'':v;if(dsrc!=='back')dbbf='';deskChips()});
  $('bbfc').hidden=dsrc!=='back';if(dsrc==='back')chips($('bbfc'),Object.entries(GSRC1).map(([v,l])=>({v,l:'First: '+l})),dbbf,v=>{dbbf=v;deskChips()});
  chips($('dlc'),DLK.map(k=>({v:k,l:DL[k].label})),dlv,v=>{dlv=v;if(v==='ship')dxt.oos=1;deskChips()});
  if($('xtc')){chips($('xtc'),Object.entries(DXT).map(([v,l])=>({v,l:(dxt[v]?'✓ ':'')+l})),'',v=>{dxt[v]=dxt[v]?0:1;deskChips()});$('xtc').querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',!!dxt[Object.keys(DXT)[k]]))}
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
  const dm=myDesk()||S.d[+$('sm').value||0]||S.d[0];$('dwho').textContent=dm.n+' · Team '+dm.t;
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
  gPending=0;rqPass=0;$('cu').value='';$('sk').value='';$('hide').checked=false;setTimeout(()=>$('cu').focus(),0);dlv='lot';reqv=-1;dsrc='';dbbf='';dxt={};$('sp2').value='';vinfo();deskChips();goes();
}
$('f').onsubmit=e=>{
  e.preventDefault();
  if(!type){deskToast('Pick Cash or Finance.',1);return}
  if(!$('sp').value){deskToast('Pick the salesperson.',1);return}
  const di=+$('sm').value||0,sk=$('sk').value.trim().toUpperCase(),v=IMAP.get(sk),sp=$('sp').value,s2=$('sp2').value;
  const typed=$('cu').value.trim().toLowerCase(),same=gLot().filter(g=>gName(g).toLowerCase()===typed); // typed by hand: still the same guest
  const d={gid:(same.find(g=>g.id===gPending)||(same.length===1?same[0]:{})).id||0,cu:$('cu').value.trim(),sm:S.d[di].n,team:S.d[di].t,sp,sp2:s2&&s2!==sp?s2:'',sk,v:v?vtxt(v):'',vn:v?[v.y,v.mk,v.md].filter(Boolean).join(' '):'',t:type,hide:$('hide').checked,dl:dlv,req:reqv,src:dsrc,bbf:dsrc==='back'?dbbf:'',dd:dxt.dd?1:0,oos:dxt.oos||dlv==='ship'?1:0,own:dxt.own?1:0};
  d.ck=Object.assign({},(S.g[d.gid]||{}).ck0||{});d.ko=defOwners(d); // ticks from the guest sheet's What to collect
  P.recent=[sp,...P.recent.filter(x=>x!==sp)].slice(0,5);P.desk=d.sm;saveP();
  /* the same check when the name is typed in by hand */
  {const g=S.g[d.gid],m=g?rqMiss(g):[];if(m.length&&rqPass!==g.id&&!(demoOn()&&S.demo.tour)){deskToast(`<b>${esc(short(d.cu))}</b> isn’t ready for finance. Missing: ${esc(rqNames(g,m,20))}. <button type="button" class="ghost" id="rqany">Send anyway</button>`,1);$('rqany').onclick=()=>{rqPass=g.id;$('f').requestSubmit()};return}}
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
      return `<button type="button" class="cu ${k?'w':''} ${dInView(d)?'':'oth'}" data-k="d${d.id}" data-v="${k}|${d.sg?1:0}|${cr}" data-ed="${d.id}" aria-expanded="${open}"><span class="r"><b>${k?'#'+k+' ':''}${esc(d.cu)}</b>${k?`<span class="pill ${tcl(d.t)}">${TY(d.t)}</span>`:`<span class="pill ${cr===CAR.length?'pok':''}" title="Car prep">Car ${cr}/${CAR.length}</span>`}</span>
        <small>${k?'':TY(d.t)+' · '}${esc(d.sk)} · ${esc(first(d.sp))}${d.sp2?' + '+esc(first(d.sp2)):''} · ${DL[d.dl||'lot'].label}${!k?' · '+mins(t-(d.startAt||d.at))+' min':''}${d.sg?' · <b style="color:var(--ok)">Signed</b>':''}</small></button>
        ${rqMiss(d).length||open?`<div class="rqfl">${rqDesk('d'+d.id)}</div>`:''}${open?editBox(d,i):''}`};
    return `<div class="mg ${i===nx?'nx':''} ${away?'away':''} ${dView()!=='all'&&myDesk()&&ds.length&&!ds.some(dInView)?'oth':''} ${rt()-m.flash<2600?'fl':''}"><div class="mgh"><span class="av ${ds.length?'on':''}">${esc(ini(m.n))}</span><b>${esc(m.n)}</b><span class="pill ${pc}">${st}</span></div>
      ${ds.map((d,k)=>cust(d,k)).join('')}
      ${ds.length?'':`<span class="meta" style="font-size:13px">${offS?'Not on shift: '+esc(nextShift(i)||'')+'.':m.s==='lunch'?'At lunch. Catches up on missed turns when back.':away?'Out today.':'Open until '+esc(shiftToday(i).split('–')[1]||'close')+'. The next deal can go here.'}</span>`}${offS&&ds.length?'<span class="meta" style="font-size:12px">Shift over: finishing these, no new deals.</span>':''}</div>`}).join('');
  el.innerHTML=h;motion(el);rqWire(el,(myDesk()||S.d[+$('sm').value||0]||S.d[0]).n,floor);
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
const tgL=tg=>{const a=['ext','int','tires'].map(k=>+tg[k]||0).filter(Boolean),m=a.length?a.reduce((x,y)=>x+y,0)/a.length:0;return !m?'':m>=4.6?'A':m>=4?'A−':m>=3.6?'B+':m>=3.2?'B':m>=2.8?'B−':m>=2.4?'C+':m>=2?'C':'D'};
const TEMPL3={hot:'Hot',warm:'Warm',cold:'Cold'};
/* what makes a guest need a manager now */
function deskNeeds(g){const r=[],w=gWaits(g),f=gF(g);if(w.some(x=>x.late))r.push(w.find(x=>x.late).l+' too long');
  if(gAt(g,'to')&&!gAt(g,YES)&&!(g.ask&&g.ask.ok))r.push('T.O. called');
  if(has(f.objs)&&f.beat!=='Yes'&&gAt(g,'nums')&&!gAt(g,YES)&&!r.length)r.push('Open objection');
  if(gTrend(g)<0&&!gAt(g,YES))r.push('Cooling off');
  {const no=rqIds(g).filter(id=>rqSt(g,id)==='no'&&!rqOk(g,id));if(no.length)r.push('Can’t get: '+rqNames(g,no,2))}return r}
/* ===== each desk manager's own screen: their team's guests and deals, or just the ones they've taken, or everyone =====
   Team = the salesperson's team from Admin. Without salesperson teams, it's the team of the desk manager who took the guest's first call.
   A guest nobody has taken yet shows on every screen, and another team's guest who has waited on the desk 3+ minutes shows too, marked, so nobody falls through. */
const myDesk=()=>S.d.find(d=>d.n===P.desk)||null;
const useSpT=()=>S.sp.some(x=>x.t);
function gTeam(g){if(useSpT())return (S.sp.find(x=>x.n===g.sp)||{}).t||'';const by=g.dsk||(g.dk&&g.dk.by)||(g.ask&&g.ask.ok&&g.ask.by)||'',d=S.d.find(x=>x.n===by);return d?d.t:''}
const dView=()=>myDesk()?(P.dview||'team'):'all';
function gTaken(g,me){return g.dsk===me.n||(g.dk&&g.dk.by===me.n)||(g.ask&&g.ask.ok&&g.ask.by===me.n)}
function gInView(g){const v=dView(),me=myDesk();if(v==='all'||!me)return 1;if(v==='mine'){if(gTaken(g,me))return 1;const t=gTeam(g);return !g.dsk&&g.ask&&!g.ask.ok&&(!t||t===me.t)?1:0} /* yours, plus new calls from your team nobody has taken */const t=gTeam(g);return !t||t===me.t?1:0}
const gHelp=g=>g.ask&&!g.ask.ok&&now()-g.ask.at>3*60000; // waited on the desk 3+ minutes: every desk sees it
const dInView=d=>{const v=dView(),me=myDesk();if(v==='all'||!me)return true;if(v==='mine')return d.sm===me.n;return d.team===me.t||(useSpT()&&[d.sp,d.sp2].some(n=>n&&(S.sp.find(x=>x.n===n)||{}).t===me.t))};
function dViewBar(){const me=myDesk(),v=dView();
  return `<div class="dview"><label for="dme">This screen</label><select id="dme"><option value="">Pick your name</option>${S.d.map(d=>`<option ${d.n===P.desk?'selected':''}>${esc(d.n)}</option>`).join('')}</select>
    ${me?`<div class="seg" role="radiogroup" aria-label="Show">${[['team','Team '+esc(me.t)],['mine','Mine'],['all','Everyone']].map(([k,l])=>`<button type="button" data-dv="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</div>`:'<span class="meta" style="font-size:13px">Pick your name to see your team’s guests and deals.</span>'}</div>`}
function lot(){const el=$('lot');if(!el||rqTyping()&&el.contains(document.activeElement))return;const t=now(),ALL=gLot(),L0=ALL.filter(g=>gInView(g)||gHelp(g)),hid=ALL.length-L0.length,L=L0.sort((a,b)=>(deskNeeds(b).length>0)-(deskNeeds(a).length>0)||gOrder(a)-gOrder(b)||a.at-b.at);
  const asks=L.filter(g=>g.ask&&!g.ask.ok);const help=g=>!gInView(g)&&gHelp(g);{const k=asks.map(g=>g.id+':'+g.ask.at);if(gSeenAsk&&k.some(x=>!gSeenAsk.includes(x)))ping('desk',[200,100,200]);gSeenAsk=k}
  const hot=L.filter(g=>heatBand(gHeatScore(g).s)==='hot').length,nd=L.filter(g=>deskNeeds(g).length).length,avg=L.length?Math.round(L.reduce((s,g)=>s+(t-g.at),0)/L.length/60000):0;
  const desk=(myDesk()||S.d[+($('sm')&&$('sm').value)||0]||S.d[0]||{n:'Desk'}).n;
  const h=`${dViewBar()}<div class="lothd"><span class="cap">On the lot${dView()==='team'&&myDesk()?' · Team '+esc(myDesk().t):dView()==='mine'?' · yours':''}</span><span class="lots"><b class="num">${L.length}</b> guests${hot?` · <b style="color:var(--bad)">${hot} hot</b>`:''}${asks.length?` · <b style="color:var(--yel)">${asks.length} called the desk</b>`:''}${nd?` · <b style="color:var(--bad)">${nd} need you</b>`:''}${L.length?` · avg ${avg} min`:''}${hid?` · <span class="meta">${hid} with the other team</span>`:''}</span></div>
  ${typeof exDeskLine==='function'?exDeskLine():''}
  ${L.length?`<div class="tiles">${L.map(g=>{const tc=GTEMP[g.temp]||GTEMP.warm,a=g.ask,v=g.sk&&IMAP.get(g.sk),n=g.notes&&g.notes[g.notes.length-1],f=gF(g),hs=gHeatScore(g),b=heatBand(hs.s),tr=gTrend(g),w=gWaits(g),need=deskNeeds(g),sc=gScore(g),dk=g.dk;
    const cur=gCur(g),yes=cur.kind===2;
    return `<div class="tile t3 b-${b}${tr>0?' up':tr<0?' down':''}${need.length?' lift':''}${a&&!a.ok?' ask':''}${yes?' yes':''}" data-k="t${g.id}" data-v="${cur.id}|${b}|${tr}|${a?a.s+'-'+a.ok:''}|${n?n.t:''}|${dk?dk.at:''}|${need.join()}" style="--tc:${b==='hot'?'var(--bad)':b==='warm'?'var(--yel)':'var(--cash)'}">
      ${tr<0?'<i class="frost" aria-hidden="true"></i>':''}
      ${help(g)?`<div class="needs"><span>Team ${esc(gTeam(g)||'?')} · waiting on the desk ${mins(t-g.ask.at)}m</span></div>`:''}<div class="tt"><b>${g.src==='back'?'↺ ':''}${esc(gName(g))}</b><span class="num">${mins(t-g.at)}m</span></div>
      <div class="meta" style="font-size:12px">${esc(first(g.sp))} · ${g.src==='back'?'<b style="color:var(--yel)">BE-BACK</b>'+(GSRC1[f.bbf]?' · first came in as '+esc(GSRC1[f.bbf].toLowerCase()):''):esc(GSRC[g.src]||'')}${g.cfAt?' · 📱 answered on their phone':''}</div>
      ${need.length?`<div class="needs">${need.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}
      <dl class="dk3"><dt>Here for</dt><dd>${esc(gReason(g)||'Not asked yet')}${f.saw?`<br><q>${esc(f.saw)}</q>`:''}</dd>
        <dt>Car</dt><dd>${v?esc(vname(v)):esc(f.ymm||'Not picked')}${f.pay?` · ${esc(f.pay==='Cash'?'Cash'+(f.total?' '+f.total:''):[f.mo?f.mo+'/mo':f.mor,f.down&&f.down+' down'].filter(Boolean).join(', ')||f.pay)}`:''}${f.hastrade==='Yes'?' · trade: '+esc(f.tymm||'yes'):''}</dd>${typeof ppDesk==='function'?ppDesk(g):''}
        <dt>Doing</dt><dd>${w.length?w.map(x=>`<span class="${x.late?'late':''}">${esc(x.l)} ${mins(x.m)}m</span>`).join(' · '):esc(cur.l)+` <span class="meta">${mins(t-(g.up||g.at))}m ago</span>`}</dd>
        <dt>Saying</dt><dd>${has(f.objs)?esc(f.objs.join(', ')):''}${f.objx?`<q>${esc(f.objx)}</q>`:n?`<q>${esc(n.x)}</q>`:has(f.objs)?'':'<span class="meta">Nothing logged</span>'}</dd></dl>
      ${gSteps(g)}<div class="tl"><span class="hb3 b-${b}"><i style="width:${hs.s*10}%"></i>${b==='hot'?'Hot':b==='warm'?'Warm':'Cold'}${tr>0?' ↑':tr<0?' ↓':''}</span><span class="pill" title="Visit score">${sc}/${CHK.length}</span>${f.tg?`<span class="pill" title="Their own grade">Trade graded ${tgL(f.tg)}</span>`:''}${f.capp==='Yes'?'<span class="pill pok">Credit app ✓</span>':f.capp==='Sent'?'<span class="pill">Credit app started</span>':''}${f.who&&f.who!=='Just them'?`<span class="pill pw">${esc(f.who)}${f.whohere==='At home'?' · not here':''}</span>`:''}</div>
      ${a&&!a.ok?(isYes(a.s)?rqSend(g):`<button type="button" class="gack" data-ga="${g.id}">${esc(stepL(a.s))} · On my way</button>`):a&&a.ok&&!dk?`<span class="ok">${esc(first(a.by))} is on it</span>${yes?rqSend(g):''}`:yes?rqSend(g):''}
      ${a&&!a.ok?'':`<div class="dka">${[['way','On my way'],['nums','Send numbers'],['hold','Hold, I’m coming']].map(([k,l])=>`<button type="button" data-dka="${k}" data-g="${g.id}" class="${dk&&dk.a===k?'on':''}">${l}</button>`).join('')}</div>`}
      ${dk?`<span class="meta" style="font-size:12px">${esc(first(dk.by))}: ${esc({way:'on the way',nums:'send the numbers',hold:'hold, coming',check:'asked for an update'}[dk.a])} · ${mins(t-dk.at)}m ago</span>`:''}
      ${rqDesk('g'+g.id)}
      ${mgrActs({key:'g'+g.id,g,stage:cur.stage,name:gName(g),sp:g.sp})}
      <details class="why3"><summary>Why ${b}</summary><span class="meta">${esc(TEMPL3[g.temp]||'')} from ${esc(first(g.sp))}${hs.why.length?' · '+esc(hs.why.join(', ')):''}</span></details>
    </div>`}).join('')}</div>`:'<div class="meta" style="font-size:14px">Nobody on the lot yet. Guests show up here the moment a salesperson starts one.</div>'}`;
  if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;motion(el);
  {const s=$('dme');if(s)s.onchange=()=>{P.desk=s.value;saveP();const k=S.d.findIndex(d=>d.n===P.desk);if(k>=0&&$('sm'))$('sm').value=String(k);el.dataset.h='';render()}}
  el.querySelectorAll('[data-dv]').forEach(b=>b.onclick=()=>{P.dview=b.dataset.dv;saveP();el.dataset.h='';render()});
  rqWire(el,desk,()=>{el.dataset.h='';render()});
  el.querySelectorAll('[data-ma]').forEach(b=>b.onclick=()=>{const m=mgrDo(b,desk);if(m)ptoast(m);el.dataset.h='';render()});
  el.querySelectorAll('[data-dka]').forEach(b=>b.onclick=()=>{const id=+b.dataset.g,a=b.dataset.dka;gupd(id,g=>{if(g.dk&&g.dk.a===a){g.dk=null;return}g.dk={a,by:desk,at:now()};if(g.ask&&!g.ask.ok)gAnswer(g,desk);addLog(`${desk} → ${short(gName(g))}: ${b.textContent}`)});ptoast('Sent to '+first((S.g[id]||{}).sp||'the salesperson')+'.')});
  el.querySelectorAll('[data-ga]').forEach(b=>b.onclick=()=>{const id=+b.dataset.ga;gupd(id,g=>{if(gAnswer(g,desk)){addLog(`${desk} heading to ${short(gName(g))} · ${stepL(g.ask.s)}`)}})});
  el.querySelectorAll('[data-gf]').forEach(b=>b.onclick=()=>{const g=S.g[+b.dataset.gf];if(!g)return;if(rqMiss(g).length&&rqPass!==g.id&&!(demoOn()&&S.demo.tour)){rqGate=g.id;el.dataset.h='';render();return}gupd(g.id,x=>gAnswer(x,desk));
    gPending=g.id;$('cu').value=gName(g);dsrc=srcOf(g.src)||'';dbbf=gF(g).bbf||'';{const pr=typeof ppLatest==='function'&&ppLatest(g);dxt={dd:g.dd?1:0,oos:pr&&pr.deal&&pr.deal.oos?1:0,own:gF(g).pay==='Outside lender'?1:0}}if(S.sp.some(x=>x.n===g.sp))$('sp').value=g.sp;if(g.sk){$('sk').value=g.sk;vinfo()}deskChips();
    deskToast(`Sending <b>${esc(gName(g))}</b>. ${g.sk?'Pick cash or finance and send.':'Add the stock #, pick cash or finance and send.'}`);setTimeout(()=>{if(!g.sk)$('sk').focus()},MOT?450:0);$('f').scrollIntoView({behavior:MOT?'smooth':'auto',block:'start'});$('f').classList.remove('m-chg');void $('f').offsetWidth;$('f').classList.add('m-chg')});
}
let gPending=0;

/* desk: the whole floor in one line, and everyone whose deal is done but who hasn't driven off */
function delivering(){const list=journey();put('dfs',floorStrip(list),'dstrip');
  const L=list.filter(e=>e.stage===6&&dInView(e.d)),el=$('dlv'),t=now();el.hidden=!L.length;
  const h=`<div class="lothd"><span class="cap">Delivery</span><span class="lots"><b class="num">${L.length}</b> deal done, not finished</span></div><div class="tiles">${L.map(e=>{const bad=holdUp(e),c=CAR.length-carLeft(e.d).length;
    return `<div class="tile" data-k="p${e.id}" data-v="${e.now}|${c}" style="--tc:${bad&&bad.sev===2?'var(--bad)':'var(--ok)'}"><div class="tt"><b>${esc(e.name)}</b><span class="num">${mins(t-e.since)}m</span></div>
      <div class="meta" style="font-size:12px">${esc(first(e.sp))}${e.sp2?' + '+esc(first(e.sp2)):''} · ${esc(e.d.vn||e.d.sk)} · ${DL[e.d.dl||'lot'].label}</div>
      <div class="tl"><b>${esc(e.now)}</b>${e.by?`<span class="ok">${esc(first(e.by.by))} has it</span>`:''}<span class="pill ${c===CAR.length?'pok':''}">Car ${c}/${CAR.length}</span></div><button type="button" class="ghost" data-off="${e.id}" style="min-height:38px;font-size:13px">${e.d.dl==='home'?'Delivered':'Drove off'}</button></div>`}).join('')}</div>`;
  if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;motion(el);
  el.querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{if(twoTap(b,'Tap again to confirm'))act(()=>droveOff(+b.dataset.off,'Desk'))})}



/* post a message or spiff from the desk */
function deskMsg(){const b=$('dmsgb');if(!b||b.contains(document.activeElement))return;const who=(S.d[+$('sm').value]||{}).n||P.desk||'Desk';
  const h=msgForm(who);if(b.dataset.h===h)return;b.dataset.h=h;b.innerHTML=h;msgWire(b,(t,w)=>{$('dmsgt').innerHTML=`<div class="toast ${w?'warn':''}">${t}</div>`})}

page({signedIn(n){const d=S.d.find(x=>x.n.trim().toLowerCase()===n);if(d){P.desk=d.n;saveP()}},
  /* desk.html#carla opens Carla's own screen (Admin > Screen links has one per desk manager) */
  route(){const n=decodeURIComponent(hashArg||'').trim().toLowerCase(),d=n&&S.d.find(x=>x.n.trim().toLowerCase()===n);if(d&&P.desk!==d.n){P.desk=d.n;if(!P.dview)P.dview='team';saveP()}if(d&&$('sm')){const k=S.d.indexOf(d);if(k>=0)$('sm').value=String(k)}},
  sound:1,awake:1,inv:1,every:()=>1,busy:()=>!!$('cu').value.trim(),render(){run(record);run(()=>rqDeskPing(gLot().filter(gInView).map(g=>['g'+g.id,g]).concat(Object.values(S.deals).filter(dInView).map(d=>['d'+d.id,d]))));run(deskSide);run(floor);run(lot);run(delivering);run(vinfo);run(deskMsg)}});
