'use strict';
function gCopy(g){const v=g.sk&&IMAP.get(g.sk),t=now();
  const steps=GSTEP.map((s,k)=>g.ts&&g.ts[k]?s[1]+' '+clock(g.ts[k]):'').filter(Boolean).join(', ');
  return [`Guest: ${gName(g)} · ${GSRC[g.src]||''}`,`Here for: ${GWHY[g.why]||''}${g.sk?` (stock ${g.sk}${v?' '+vname(v):''})`:''}`,
    `Temperature: ${(GTEMP[g.temp]||GTEMP.warm)[0]}`,`Visit: ${steps} · ${mins((g.end||t)-g.at)} min on the lot`,
    g.notes&&g.notes.length?`Notes: ${g.notes.map(n=>n.x).join(' / ')}`:'',
    `Result: ${g.st==='fin'?'Sent to finance':g.st==='gone'?'Left: '+(GLEFT[g.left]||'other'):'Still on the lot'}`,`Salesperson: ${g.sp}`].filter(Boolean).join('\n')}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){
  const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}a.remove();return ok}}
/* salesperson: the guest sheet */
let gForm=false,gOpen=null,gLeave=null,gSeenAck=null,gNew={src:'walk',why:'car',temp:'warm'};
function guests(){
  const el=$('gv');
  const sorted=S.sp.map(x=>x.n).sort((a,b)=>a.localeCompare(b));const me=sorted.includes(P.spme)?P.spme:'';
  if(!me){if(el.dataset.h!=='pick'){el.dataset.h='pick';el.innerHTML=`<header class="phh"><div class="who"><div class="logo"><img src="${LOGO}" alt="Impex Auto Sales" style="height:26px"></div><span class="n"><b>Guest sheet</b><span>Pick your name once. This device remembers it.</span></span></div></header><main class="phm"><label for="gme" style="margin-top:0">I am</label><select id="gme"><option value="">Pick your name</option>${sorted.map(n=>`<option>${esc(n)}</option>`).join('')}</select></main>`;
    $('gme').onchange=()=>{P.spme=$('gme').value;saveP();render()}}return}
  if(el.dataset.h==='pick'||!$('gvl')){el.dataset.h='';el.innerHTML='<header class="phh" id="gvh"></header><main class="phm"><div id="gvf"></div><div id="gvl" style="display:flex;flex-direction:column;gap:12px"></div></main>'}
  const mine=gMine(me),lot=mine.filter(g=>g.st==='lot').sort((a,b)=>gOrder(a)-gOrder(b)||a.at-b.at),done=mine.filter(g=>g.st!=='lot').sort((a,b)=>b.up-a.up);
  const r=S.sp.find(x=>x.n===me)||{u:0};
  const hh=`<div class="who"><span class="av on" style="background:#7fb8ff">${esc(ini(me))}</span><span class="n"><b>${esc(me)}</b><span>${lot.length} on the lot · ${done.filter(g=>g.st==='fin').length} to finance today · ${fu(r.u)} this month</span></span>${liveDot()}</div>`;
  if($('gvh').dataset.h!==hh){$('gvh').dataset.h=hh;$('gvh').innerHTML=hh}
  /* acks from the desk ring the salesperson's phone */
  {const k=lot.filter(g=>g.ask&&g.ask.ok).map(g=>g.id+':'+g.ask.at);if(gSeenAck&&gSeenAck.me===me&&k.some(x=>!gSeenAck.k.includes(x)))ping('moment',[120,80,120]);gSeenAck={me,k}}
  gFormDraw(me);
  const L=$('gvl');if(L.contains(document.activeElement)&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;
  const t=now();
  let h=lot.map(g=>{const op=gOpen===g.id,tc=(GTEMP[g.temp]||GTEMP.warm),v=g.sk&&IMAP.get(g.sk),ask=g.ask;
    return `<section class="gc${ask&&!ask.ok?' ask':''}" data-k="g${g.id}" data-v="${g.step}|${g.temp}|${ask?ask.s+'-'+ask.ok:''}" style="--tc:${tc[1]}">
      <button type="button" class="gch" data-go="${g.id}" aria-expanded="${op}"><span class="gn"><b>${esc(gName(g))}</b><span>${esc(GSRC[g.src]||'')} · ${esc(GWHY[g.why]||'')}${v?' · '+esc(vname(v)):g.sk?' · '+esc(g.sk):''}</span></span><span class="gt"><span class="tdot" style="background:${tc[1]}"></span><b class="num">${mins(t-g.at)}</b><small>min</small></span></button>
      ${gSteps(g)}<div class="gsl"><b>${esc(GSTEP[g.step][1])}</b>${ask?(ask.ok?`<span class="ok">${esc(first(ask.by||'Desk'))} is on the way</span>`:`<span class="wait">${ask.s===7?'Desk is getting finance ready':'Desk called · '+esc(GSTEP[ask.s][1])} · ${mins(t-ask.at)} min</span>`):''}</div>
      ${op?gDetail(g):''}</section>`}).join('');
  h+=journey().filter(e=>e.stage>2&&(e.sp===me||e.sp2===me)).map(e=>`<a class="gc" href="sales.html" data-k="${e.key}" data-v="${e.stage}|${e.now}" style="--tc:var(--ok);text-decoration:none;color:inherit"><span class="gch"><span class="gn"><b>${esc(e.name)}</b><span>${esc(e.now)}${e.d.vn?' · '+esc(e.d.vn):''}</span></span><span class="gt"><b class="num">${mins(t-e.since)}</b><small>min</small></span></span>${jbar(e.stage)}</a>`).join('');
  if(!lot.length&&!gForm)h+=`<div class="clear" style="background:var(--card);border-color:var(--line)"><b>Nobody on the lot</b><span class="meta">Tap <b>New guest</b> when you say hello.</span></div>`;
  if(done.length)h+=`<details class="card gdone"><summary><b>Today</b><span class="meta">${done.length} finished · copy any of them into DriveCentric</span></summary>${done.map(g=>`<div class="rowk" data-k="d${g.id}"><span><b>${esc(gName(g))}</b><br><span class="meta" style="font-size:12px">${g.st==='fin'?'Sent to finance':'Left · '+esc(GLEFT[g.left]||'')} · ${clock(g.end||g.up)}</span></span><button type="button" class="ghost" data-cp="${g.id}" style="min-height:38px;font-size:13px">Copy</button></div>`).join('')}</details>`;
  if(L.dataset.h===h)return;const wasOpen=L.querySelector('.gdone')&&L.querySelector('.gdone').open;L.dataset.h=h;L.innerHTML=h;if(wasOpen&&L.querySelector('.gdone'))L.querySelector('.gdone').open=true;
  motion(L);
  L.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const id=+b.dataset.go;gOpen=gOpen===id?null:id;gLeave=null;L.dataset.h='';guests()});
  L.querySelectorAll('[data-cp]').forEach(b=>b.onclick=async()=>{const g=S.g[+b.dataset.cp];if(g&&await copyText(gCopy(g)))ptoast('Copied. Paste it into DriveCentric.');else ptoast('Could not copy on this device.')});
  if(gOpen==null||!S.g[gOpen])return;const id=gOpen;
  L.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{const k=+b.dataset.sp,kind=GSTEP[k][2];let msg='';
    gupd(id,g=>{if(!g.ts)g.ts={};if(!g.ts[k])g.ts[k]=now();if(k>g.step)g.step=k;
      if(kind&&!(g.ask&&!g.ask.ok&&g.ask.s===k)){g.ask={s:k,at:now(),ok:0,by:''};g.calls=(g.calls||0)+1;addLog(`${first(g.sp)} ${kind===2?'has '+short(gName(g))+' ready for finance':'called the desk: '+GSTEP[k][1]+' with '+short(gName(g))}`)}});
    msg=kind===2?'The desk sees they said yes. Stay with them.':kind===1?'Desk called. Stay with your guest.':'Updated.';ptoast(msg)});
  L.querySelectorAll('[data-tp]').forEach(b=>b.onclick=()=>gupd(id,g=>{g.temp=b.dataset.tp}));
  const nt=$('gnt'+id);if(nt){const save=()=>{const x=nt.value.trim();if(!x)return;nt.value='';gupd(id,g=>{if(!g.notes)g.notes=[];if(g.notes.length&&g.notes[g.notes.length-1].x===x)return;g.notes.push({t:now(),x:x.slice(0,140)});if(g.notes.length>6)g.notes.shift()});ptoast('Note sent to the desk.')};
    $('gns'+id).onclick=save;nt.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save()}}}
  const cp=L.querySelector('[data-cpo]');if(cp)cp.onclick=async()=>{const g=S.g[id];if(g&&await copyText(gCopy(g)))ptoast('Copied. Paste it into DriveCentric.');else ptoast('Could not copy on this device.')};
  const lv=L.querySelector('[data-lv]');if(lv)lv.onclick=()=>{gLeave=gLeave?null:id;L.dataset.h='';guests()};
  L.querySelectorAll('[data-lr]').forEach(b=>b.onclick=()=>{const why=b.dataset.lr;gupd(id,g=>{if(g.st!=='lot')return;g.st='gone';g.left=why;g.ask=null;g.end=now();addLog(`${short(gName(g))} left · ${GLEFT[why]} · ${first(g.sp)}`)});gOpen=null;gLeave=null;ptoast('Saved. Copy it into DriveCentric from Today.')});
}
function gDetail(g){const id=g.id;
  return `<div class="gd">
    <div class="gsteps">${GSTEP.map((s,k)=>k===0?'':`<button type="button" data-sp="${k}" class="${g.ts&&g.ts[k]?'on':''}${s[2]===1?' dk':s[2]===2?' yes':''}" aria-pressed="${!!(g.ts&&g.ts[k])}">${esc(s[1])}${s[2]===1?'<small>Calls the desk</small>':s[2]===2?'<small>Tells the desk</small>':''}</button>`).join('')}</div>
    <div class="radio" role="radiogroup" aria-label="Temperature">${Object.entries(GTEMP).map(([k,[l]])=>`<button type="button" role="radio" aria-checked="${g.temp===k}" data-tp="${k}">${l}</button>`).join('')}</div>
    ${g.notes&&g.notes.length?`<div class="gnotes">${g.notes.slice(-3).map(n=>`<span><b>${clock(n.t)}</b> ${esc(n.x)}</span>`).join('')}</div>`:''}
    <div class="gnote"><input id="gnt${id}" placeholder="What are they saying?" aria-label="What are they saying?" maxlength="140" enterkeyhint="send"><button type="button" class="ghost" id="gns${id}">Send</button></div>
    <div class="g2"><button type="button" data-cpo="1">Copy for DriveCentric</button><button type="button" data-lv="1" aria-expanded="${gLeave===id}">They left</button></div>
    ${gLeave===id?`<div class="chips gleft">${Object.entries(GLEFT).filter(([k])=>k!=='fin').map(([k,l])=>`<button type="button" data-lr="${k}">${l}</button>`).join('')}</div>`:''}
  </div>`}
function gFormDraw(me){const F=$('gvf');const want=gForm?'open':'closed';if(F.dataset.st===want)return;F.dataset.st=want;
  if(!gForm){F.innerHTML='<button type="button" class="go" id="gadd">+ New guest</button>';$('gadd').onclick=()=>{gForm=true;gFormDraw(me);setTimeout(()=>$('gfn')&&$('gfn').focus(),50)};return}
  const ch=(name,obj)=>`<div class="chips" data-ch="${name}">${Object.entries(obj).map(([k,l])=>`<button type="button" data-cv="${k}" aria-pressed="${gNew[name]===k}">${Array.isArray(l)?l[0]:l}</button>`).join('')}</div>`;
  F.innerHTML=`<form class="cust gform" id="gf" autocomplete="off">
    <div class="g2" style="gap:8px"><div><label for="gfn" style="margin-top:0">First name</label><input id="gfn" required autocapitalize="words"></div><div><label for="gln" style="margin-top:0">Last name</label><input id="gln" autocapitalize="words"></div></div>
    <label>How they came in</label>${ch('src',GSRC)}
    <label>Here for</label>${ch('why',GWHY)}
    <label for="gsk">Stock # <span style="font-weight:600">(if they have one in mind)</span></label><input id="gsk" autocapitalize="characters" spellcheck="false"><div id="gskv" class="veh" aria-live="polite"></div>
    <label>Temperature</label>${ch('temp',GTEMP)}
    <label for="gnote0">What are they saying?</label><input id="gnote0" maxlength="140" placeholder="Wants AWD, payment under 450">
    <div class="g2" style="margin-top:12px"><button type="button" class="ghost" id="gcx">Cancel</button><button class="go" style="min-height:48px">Start</button></div></form>`;
  F.querySelectorAll('[data-ch]').forEach(c=>c.querySelectorAll('button').forEach(b=>b.onclick=()=>{gNew[c.dataset.ch]=b.dataset.cv;c.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}));
  $('gsk').oninput=()=>{const v=IMAP.get($('gsk').value.trim().toUpperCase());$('gskv').textContent=v?vtxt(v):''};
  $('gcx').onclick=()=>{gForm=false;gFormDraw(me)};
  $('gf').onsubmit=e=>{e.preventDefault();const fn=$('gfn').value.trim(),ln=$('gln').value.trim(),sk=$('gsk').value.trim().toUpperCase(),n0=$('gnote0').value.trim(),nw={...gNew};if(!fn)return;
    let nid=0;act(()=>{const id=S.gseq++;nid=id;const t=now();S.g[id]={id,fn:fn.slice(0,30),ln:ln.slice(0,30),sp:me,src:nw.src,why:nw.why,sk,temp:nw.temp,notes:n0?[{t,x:n0.slice(0,140)}]:[],step:0,ts:{0:t},st:'lot',left:'',at:t,up:t,ask:null,calls:0};
      addLog(`${first(me)} greeted ${short(fn+' '+ln)} · ${GSRC[nw.src]}`)});
    gForm=false;gOpen=nid;gNew.temp='warm';gFormDraw(me);$('gvl').dataset.h='';guests();ptoast('On the desk’s screen now.')};
}

page({who:()=>S.sp.some(x=>x.n===P.spme)?P.spme:'',notMe(){P.spme='';saveP()},
  sound:1,inv:1,busy:()=>gForm,render(){run(guests);run(spBadge)},
  every:()=>P.spme&&gLot().some(g=>g.sp===P.spme&&g.ask&&!g.ask.ok)?1:2}); // waiting on the desk: check every 3 s
