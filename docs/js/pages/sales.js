'use strict';
/* salesperson phone */
let seenPull=null,seenRq=null,spSel=null,mineOnly=false,qrOpen=null;
function sales(){
  const el=$('spv');if(el.contains(document.activeElement)&&document.activeElement.dataset.rqv)return;const sorted=S.sp.map(x=>x.n).sort((a,b)=>a.localeCompare(b));
  let me=sorted.includes(P.spme)?P.spme:'';
  if(hashArg==='follow'){const all=[...Object.values(S.deals),...Object.values(S.post)].sort((a,b)=>(b.at||0)-(a.at||0));const pk=S.pull.find(p=>!p.ok);const f=pk?pk.sp:all[0]&&all[0].sp;if(f&&sorted.includes(f)){if(f!==P.spme){spSel=null}me=f}}
  if(!me){if(el.dataset.h!=='pick'){el.dataset.h='pick';el.innerHTML=`<header class="phh"><div class="who"><div class="logo"><img src="${LOGO}" alt="Impex Auto Sales" style="height:26px"></div><span class="n"><b>My deliveries</b><span>Pick your name once. This phone remembers it.</span></span></div></header><main class="phm"><label for="spme" style="margin-top:0">I am</label><select id="spme"><option value="">Pick your name</option>${sorted.map(n=>`<option>${esc(n)}</option>`).join('')}</select>
    <p class="meta">You'll see each customer you have in finance, the delivery checklist, and a ring when it's time to pull the car up.</p></main>`;
    $('spme').onchange=()=>{P.spme=$('spme').value;saveP();render()}}return}
  if(hashArg==='follow'&&me!==P.spme){P.spme=me;saveP()}
  const r=S.sp.find(x=>x.n===me)||{u:0},rk=rankMap()[me]||'–';
  const pulls=S.pull.filter(p=>p.sp===me&&!p.ok);
  {const k=pulls.map(p=>p.at);if(seenPull&&seenPull.me===me&&k.some(x=>!seenPull.k.includes(x)))ping('pull',[400,150,400]);seenPull={me,k}}
  const mine=myDeals(me);if(spSel==null||!mine.some(x=>x.id===spSel)){const p=pulls[0];spSel=p&&p.pid&&mine.some(x=>x.id===p.pid)?p.pid:mine.length?mine[0].id:null}
  const c=mine.find(x=>x.id===spSel);
  {const k=mine.flatMap(x=>rqKeys('d'+x.id,x.d));if(seenRq&&seenRq.me===me&&k.some(x=>!seenRq.k.includes(x)))ping('moment',[120,80,120]);seenRq={me,k}}
  const stat=x=>!x.live?(S.pull.some(p=>p.pid===x.id&&!p.ok)?'Deliver now':'Delivering'):x.k?'Waiting':'In finance';
  let h=`<header class="phh"><div class="who"><span class="av on" style="background:#7fb8ff">${esc(ini(me))}</span><span class="n"><b>${esc(me)}</b><span>${fu(r.u)} this month · #${rk} on the board</span></span>${liveDot()}</div>
    ${mine.length?`<div class="ctabs" role="tablist" aria-label="Your customers">${mine.map(x=>`<button type="button" role="tab" aria-selected="${x.id===spSel}" data-k="t${x.id}" data-v="${stat(x)}" data-c="${x.id}"><b>${esc(short(x.d.cu))}</b><span>${x.d.sp2?'Split · ':''}${stat(x)}</span></button>`).join('')}</div>`:''}</header><main class="phm">`;
  h+=myGongs(me).map(q=>`<button type="button" class="gongbtn" data-ring="${q.id}" style="margin:12px 16px 0;width:calc(100% - 32px)"><span class="mg3"><span class="mgong"><i></i></span><span class="mallet"></span></span><span class="gtx"><b>${(q.e||{}).c?esc(q.e.c)+' rings the gong':'Their gong'}</b><span>Tap when they ring it · ${esc((q.e||{}).car||'Delivered')}${S.gong==='both'?' · rings itself in '+Math.max(0,3-mins(now()-q.at))+' min':''}</span></span></button>`).join('');
  h+=pulls.map(p=>`<div class="pullc"><small>DEAL DONE · ${esc(p.mgr)}</small><b>${p.dl==='home'?'Schedule the home delivery for '+esc(p.cu):p.dl==='express'?'Stage '+esc(p.cu)+'’s car for Express Pickup':'Pull the car up for '+esc(p.cu)}</b><span style="font-size:13px;font-weight:700">${esc(p.v||p.sk)}${S.pull.some(q=>q.at===p.at&&q.sp!==me)?' · Sent to both of you. First to tap takes it.':''}</span><button type="button" data-ok="${p.at}">On it</button></div>`).join('');
  h+=S.pull.filter(p=>p.sp===me&&p.ok&&p.by&&p.by!==me&&now()-p.at<900000).map(p=>`<div class="meta">${esc(p.by)} is on it: ${esc(p.cu)}'s car.</div>`).join('');
  if(!c)h+=`<div class="clear" style="background:var(--card);border-color:var(--line)"><b>No customers in finance</b><span class="meta">When the desk sends one of yours, the checklist shows up here.</span></div>`;
  else{const d=c.d,g=ckGet(d),dn=ckCount(g),NCK=CK.length-Object.keys(g.na).length,C=2*Math.PI*24,split=!!d.sp2,myC=d.sp===me?'a':'b',partner=split?(d.sp===me?d.sp2:d.sp):'';
    const stage=!c.live?4:c.k?0:d.sg?3:1,labels=['Waiting','With finance','Signed','Car ready','Done'];
    const cr=CAR.every(id=>isOn(g,id));
    h+=`<section class="cust"><div class="hd"><div><b>${esc(d.cu)}</b><span>${esc(d.v||d.vn||'Stock '+d.sk)}</span></div>
      <span class="ringw"><svg width="58" height="58" viewBox="0 0 58 58" role="img" aria-label="${dn} of ${NCK} checklist items done"><circle cx="29" cy="29" r="24" fill="none" stroke="#22336a" stroke-width="7"/><circle cx="29" cy="29" r="24" fill="none" stroke="${dn===NCK?'#2fd17a':'#f8d43b'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(dn/NCK*C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 29 29)"/></svg><span class="num">${dn}/${NCK}</span></span></div>
      <div class="tags"><span class="pill ${tcl(d.t)}">${TY(d.t)}</span><span class="pill">${DL[d.dl||'lot'].label}</span><span class="pill">Stock ${esc(d.sk)}</span></div>
      ${jbar(!c.live?6:c.k?3:d.sg?5:4)}
      <div class="stg">${labels.slice(1).map((l,k)=>{const on=k===2?cr:k===3?!c.live:k+1<=stage;return `<span class="${on?'d':k+1===stage+1?'c':''}"><i></i>${l}</span>`}).join('')}</div>
      <span class="meta" style="font-size:13px">${c.live?(c.k?`Waiting for ${esc(c.m.n)} · #${c.k+1} in line · ${mins(now()-d.at)} min`:`With ${esc(c.m.n)} · ${mins(now()-(d.startAt||d.at))} min in${d.sg?' · signed':''}`):`Finished with ${esc(d.mg)} at ${clock(d.at)}`}</span></section>`;
    h+=rqCard('d'+c.id);
    if(split){const own=w=>CK.map(c=>c.id).filter(id=>g.co[id]===w),openN=CK.filter(c=>g.co[c.id]==='-'&&!isOn(g,c.id)).length;
      h+=`<section class="splitc"><b style="font-size:15px">Split deal with ${esc(partner)}</b>
        ${[['a',d.sp,'#7fb8ff'],['b',d.sp2,'#c9a2ff']].map(([w,n,col])=>{const its=own(w),dd=its.filter(k=>isOn(g,k)).length;return `<div class="bar"><span style="width:56px;font-weight:800;color:${col}">${esc(first(n))}</span><i><i style="width:${its.length?Math.round(dd/its.length*100):0}%;background:${col}"></i></i><span class="num" style="width:40px;text-align:right">${dd}/${its.length}</span></div>`}).join('')}
        <div class="bar"><span style="width:56px;font-weight:800;color:var(--mut)">Open</span><span class="meta" style="font-size:13px">${openN?openN+' task'+(openN>1?'s':'')+' nobody has claimed yet':'Every task has an owner'}</span></div>
        <div class="g3"><button type="button" data-sx="even">Split evenly</button><button type="button" data-sx="take">I'll take the open ones</button><button type="button" data-sx="mine" aria-pressed="${mineOnly}">Just mine</button></div>
        <span style="font-size:12px;color:var(--dim)">Tap the name on any task to hand it off. ${esc(first(partner))} sees every change.</span></section>`}
    Object.keys(GRPN).forEach(gr=>{const all=CK.filter(c=>c.grp===gr&&!g.na[c.id]).map(c=>c.id);if(!all.length)return;const its=all.filter(k=>!(split&&mineOnly)||g.co[k]===myC||(g.co[k]==='-'&&!isOn(g,k))),dd=all.filter(k=>isOn(g,k)).length,op=!!P.open[gr];
      h+=`<section class="grp"><button type="button" data-g="${gr}" aria-expanded="${op}"><b>${GRPN[gr]}</b><span class="num" style="font-size:13px;font-weight:800;color:${dd===all.length?'var(--ok)':'var(--yel)'}">${dd}/${all.length}</span><span aria-hidden="true" style="color:var(--mut)">${op?'▲':'▼'}</span></button>
        ${op?`<div class="its">${its.map(k=>{const on=isOn(g,k),o=g.co[k],ol=o==='a'||o==='b'?(o===myC&&split?'Me':ownerName(d,o)):ownerName(d,o);
          return `<div class="it ${on?'on':''}" data-k="c${c.id}-${k}" data-v="${on?1:0}|${o}"><button type="button" class="bx" role="checkbox" aria-checked="${on}" aria-label="${esc(ckLabel(k,d.dl,g.x))}" ${o==='f'?'aria-disabled="true" data-fin="1"':`data-t="${k}"`}>${on?'✓':''}</button>
          <span class="tx"><b>${esc(ckLabel(k,d.dl,g.x))}</b>${CKI[k].stip&&!on?'<em class="stipt">Lender asked</em>':''}<span>${o==='x'?'Not needed':o==='f'?(on?'Done · finance':CKI[k].stip?'':'Finance handles this'):on?'Done'+(o!=='-'?' · '+esc(ownerName(d,o)):''):o==='p'?'Porter':o==='-'?(split?'Either of you':'Open'):'Assigned to '+esc(o===myC?'you':ownerName(d,o))}</span></span>
          ${CKI[k].act&&!on?`<button type="button" class="act" data-x="${k}">${esc(CKI[k].act)}</button>`:''}
          ${o!=='x'&&o!=='f'?`<button type="button" class="own" data-o="${k}" aria-label="Assigned to ${esc(ownerName(d,o))}. Tap to change." style="${o==='p'?'color:var(--ok);border-color:var(--ok)':o===myC?'color:#7fb8ff;border-color:#7fb8ff':o==='a'||o==='b'?'color:#c9a2ff;border-color:#c9a2ff':''}">${esc(ol)}</button>`:''}</div>`}).join('')}
          ${gr==='cust'&&!g.na[TRADE_CK[0]]?`<button type="button" class="act" data-nt="1" style="align-self:flex-start;margin-top:4px">${g.co[TRADE_CK[0]]==='x'?'They do have a trade-in':'No trade-in'}</button>`:''}</div>`:''}</section>`});
    if(!c.live)h+=`<button type="button" class="go" data-dv="${c.id}">Delivered · they drove off</button>`;
  }
  h+='</main>';
  if(c)h+=`<i hidden data-id="${c.id}"></i>`; // same customer sent again: new buttons
  if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;motion(el);
  el.querySelectorAll('[data-ring]').forEach(b=>b.onclick=()=>{if(b.classList.contains('rung'))return;b.classList.add('rung');ping('gong',[60,40,220]);setTimeout(()=>{act(()=>ringGong(b.dataset.ring,me));ptoast('Gong rung. The floor sees it.')},1300)});
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{spSel=+b.dataset.c;sales()});
  el.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{const at=+b.dataset.ok,mp=S.pull.find(p=>p.at===at&&p.sp===me);let taken='';act(()=>{const grp=S.pull.filter(p=>Math.abs(p.at-at)<50&&mp&&p.cu===mp.cu&&p.sk===mp.sk);const had=grp.find(p=>p.ok&&p.by&&p.by!==me);if(had){taken=had.by;return}grp.forEach(p=>{p.ok=1;p.by=me})});ptoast(taken?first(taken)+' already has it.':'Thanks. The desk and the TV can see you’re on it.')});
  el.querySelectorAll('.rqcard button').forEach(b=>b.onclick=()=>rqTap(b,me,()=>{el.dataset.h='';sales()}));
  if(!c)return;
  const id=c.id,upd=fn=>act(()=>{const d=dealRef(id);if(!d)return;const g=ckGet(d);fn(d,g);ckPut(d,g)});
  const myC=c.d.sp===me?'a':'b';
  el.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const gr=b.dataset.g;P.open[gr]=P.open[gr]?0:1;saveP();sales()});
  el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const k=b.dataset.t;if(!CKI[k])return;const wantOn=b.getAttribute('aria-checked')!=='true';let carNow=false;upd((d,g)=>{if(!!g.cd[k]===wantOn)return;
    if(!wantOn){delete g.cd[k];return}g.cd[k]=1;if(g.co[k]==='-')g.co[k]=myC;
    if(CAR.includes(k)&&CAR.every(j=>isOn(g,j)))carNow=true});if(carNow)ptoast('Car is ready. Finance and the TV can see it.')});
  el.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const k=b.dataset.o,d0=dealRef(id),g0=d0&&ckGet(d0);if(!g0||!CKI[k])return;const order=d0.sp2?['a','b','p','-']:['a','p','-'];const to=order[(order.indexOf(g0.co[k])+1)%order.length],from=g0.co[k];upd((d,g)=>{if(g.co[k]!==from)return;g.co[k]=to});
    const d=dealRef(id);ptoast(to==='p'?'Given to the porter.':to==='-'?'Left open.':to===myC?'It’s yours.':first(to==='a'?d.sp:d.sp2)+' has it now. It’s on their phone.')});
  el.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{const k=b.dataset.x;if(k==='photo'){qrOpen=id;showQR(c.d,me);return}if(!CKI[k])return;upd((d,g)=>{g.cd[k]=1});if(k==='binder')ptoast(`${c.live?c.m.n:'Finance'} can see the insurance binder is in.`)});
  el.querySelectorAll('[data-nt]').forEach(b=>b.onclick=()=>{const d0=dealRef(id),none=!!d0&&ckGet(d0).co[TRADE_CK[0]]!=='x';upd((d,g)=>{if((g.co[TRADE_CK[0]]==='x')===none)return;TRADE_CK.forEach(k=>{g.co[k]=none?'x':(d.sp2?'-':'a');if(!none)delete g.cd[k]})})});
  el.querySelectorAll('[data-sx]').forEach(b=>b.onclick=()=>{const x=b.dataset.sx;if(x==='mine'){mineOnly=!mineOnly;sales();return}let n=0;
    upd((d,g)=>{const cntOf=w=>Object.values(g.co).filter(c=>c===w).length;CK.forEach(({id:k})=>{if(g.co[k]!=='-'||isOn(g,k))return;n++;const w=x==='take'?myC:(cntOf('a')<=cntOf('b')?'a':'b');g.co[k]=w})});
    ptoast(n?(x==='take'?`You took ${n} open task${n>1?'s':''}.`:'Open tasks split evenly.'):'Nothing open to take.')});
  el.querySelectorAll('[data-dv]').forEach(b=>b.onclick=()=>{if(!twoTap(b,'Tap again: they drove off'))return;const id2=+b.dataset.dv;act(()=>droveOff(id2,me));ptoast('Delivered. Nice work.');spSel=null});
}

function showQR(d,me){const p=$('pop');p.innerHTML=`<div class="qrfull" role="dialog" aria-label="Review QR code"><small style="font-weight:900;letter-spacing:.14em">THANK YOU, ${esc(first(d.cu).toUpperCase())}</small><b>Scan to review<br>Impex on Google</b><div class="q">${qrOf(reviewURL())}</div>
  <span style="font-weight:700">Point your phone camera here. Mention ${esc(first(me))} if we earned it.</span><button type="button" class="d" id="qrd">Done, they scanned it</button><button type="button" id="qrc" style="text-decoration:underline">Close</button></div>`;
  $('qrc').onclick=()=>{p.innerHTML=''};$('qrd').onclick=()=>{p.innerHTML='';act(()=>{const x=dealRef(qrOpen);if(!x)return;const g=ckGet(x);g.cd.photo=1;ckPut(x,g)});ptoast('Review ask done. Nice work.')}}

page({who:()=>hashArg==='follow'&&demoOn()?'':S.sp.some(x=>x.n===P.spme)?P.spme:'',notMe(){P.spme='';saveP()},
  sound:1,spread:1800,render(){run(sales);run(spBadge)},
  every:()=>P.spme&&(myDeals(P.spme).length||S.pull.some(p=>p.sp===P.spme&&!p.ok))?2:4}); // nobody in finance: check every 12 s
