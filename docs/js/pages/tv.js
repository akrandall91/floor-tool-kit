'use strict';
const TAGS=['Car Buying Made Simple.','7-Day Money Back Guarantee','Nationwide Home Delivery Available','Buy From Home · Express Pickup','We buy cars. Ask about your trade-in.','Serving Greensboro, Winston-Salem and Charlotte','Service & Parts 9am–6pm · 336-355-5333'];
const FUN=[
  ['Car trivia','The first speeding ticket was written in 1896.','A driver in England was going 8 mph. The limit was 2.'],
  ['Good to know','Your 7-Day Money Back Guarantee starts today.','Drive it for a week. If it isn’t the one, bring it back.'],
  ['What’s happening','Your finance specialist is preparing your paperwork.','They make sure every detail is right before you sign.'],
  ['Car trivia','Windshield wipers were invented by a woman.','Mary Anderson patented them in 1903 after a snowy streetcar ride.'],
  ['Good to know','Service and parts are right here.','Ask your salesperson to book your first service before you leave.'],
  ['Help us out','Loving the experience? Tell Google.','Scan the code at the top right. Mention your salesperson by name.'],
  ['Car trivia','The average car has about 30,000 parts.','Counting every screw. Every one of yours was checked.']];
/* customer TV: no wait times, no prices, no deal type */
let tvSeen=null,tvEvSeen=null,fxQ=[],fxCur=null,fxUntil=0,moment=null,momentUntil=0,spotI=0,tvPage=0,tvTick=0,funI=0,WX=null,wxAt=0;
/* the car-prep strip: [label, checklist id ('' = the whole car is ready), icon, ...] */
const PREPI=[['Wash','detail','M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z','just got a fresh wash','Detailed inside and out, ready to shine.','is getting a fresh wash'],
  ['Gas','gas','M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3M7 8h4','is fueled up','Filled up so you can drive straight home.','is getting gas'],
  ['Plates','tag','M3 7h18v10H3zM7 12h10','has its plates on','Tagged and road-legal.','is getting its plates'],
  ['Ready','','M5 12.5l4.5 4.5L19 7','is ready','Keys are waiting.','is almost ready']];
const DLI={lot:['M4 17h16v-3l-2-1-2-4H8l-2 4-2 1zM7 17v2M17 17v2','var(--okbg)','var(--ok)'],express:['M5 21V9l7-5 7 5v12M9 21v-6h6v6','#13325e','#7fb8ff'],home:['M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z','var(--warnbg)','var(--warn)'],ship:['M1 6h13v10H1zM14 10h4l3 3v3h-7zM5 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1','#2a2357','#b9a8ff']};
/* ship-out customers aren't in the showroom, so they're not on the TV */
function tvCustomers(){const out=[];S.m.forEach((m,i)=>m.line.forEach((id,k)=>{const d=S.deals[id];if(d&&d.dl!=='ship')out.push({id,d,m,k})}));
  return out.sort((a,b)=>(a.k?1+a.k:0)-(b.k?1+b.k:0)||a.d.at-b.d.at)}
function tvEvents(){
  const cs=tvCustomers(),ids=new Set(cs.map(c=>c.id)),seen={ids,sg:{},cd:{},ok:new Set(S.pull.filter(p=>p.ok).map(p=>p.cu+p.at)),call:S.call&&S.call.at,celeb:S.celeb&&S.celeb.at};
  cs.forEach(c=>{seen.sg[c.id]=!!c.d.sg;seen.cd[c.id]=ckGet(c.d).cd});Object.entries(S.post).forEach(([id,d])=>{seen.cd[id]=ckGet(d).cd});
  const fresh=x=>rt()-x<30000;
  /* the shared moments (deals.js cheer): every screen plays them at the same go time. The TV's versions are for customers: no units, no ranks */
  if(tvEvSeen===null)tvEvSeen=new Set(S.ev.map(e=>e.id));
  else S.ev.forEach(e=>{if(tvEvSeen.has(e.id))return;tvEvSeen.add(e.id);const age=rt()-(e.go||e.at),go=e.go||0;if(e.dl==='ship')return;
    if(e.k==='yes'&&age<30000){tvDid.add('y'+e.gid);fxQ.push({k:'accept',name:e.c||'',model:e.car||'',car:!!e.car,ms:6000,go})}
    else if(e.k==='signed'&&age<30000&&!tvDid.has('s'+e.did)){tvDid.add('s'+e.did);fxQ.push({k:'signed',name:e.name||e.c||'Guest',ms:5200,go})}
    else if(e.k==='out'&&age<40000)fxQ.push({k:'gongup',name:e.name||e.c||'',car:e.car||'',ms:6500,go})
    else if((e.k==='gong'||e.k==='off')&&age<60000){if(!tvDid.has('c'+e.did)){tvDid.add('c'+e.did);fxQ.push({k:'celeb',c:{name:e.name||e.c||'Guest',car:e.k==='gong'?e.car:e.car,dl:e.dl||'lot'},ms:15000,go,gong:e.k==='gong'})}
      else if(e.k==='off'&&e.c)fxQ.push({k:'bye',name:e.c,car:e.car||'',ms:5200,go})}});
  if(tvSeen){
    cs.forEach(c=>{if(!tvSeen.ids.has(c.id)&&!c.d.hide&&fresh(c.d.at)&&!(c.d.gid&&tvDid.has('y'+c.d.gid)))fxQ.push({k:'accept',name:short(c.d.cu),model:model(c.d),car:!!c.d.vn,ms:5200})});
    /* the tour and demo still drive the finale with S.celeb; on the floor it plays with the gong */
    if(demoOn()&&S.celeb&&S.celeb.at!==tvSeen.celeb&&rt()-S.celeb.at<20000&&!tvDid.has('c'+S.celeb.did)){tvDid.add('c'+S.celeb.did);fxQ.push({k:'celeb',c:S.celeb,ms:15000})}
    if(S.call&&S.call.at!==tvSeen.call&&fresh(S.call.at))fxQ.push({k:'turn',name:S.call.name,mgr:S.call.mgr,o:S.call.o,ms:6000});
    cs.forEach(c=>{if(c.d.sg&&tvSeen.sg[c.id]===false&&!tvDid.has('s'+c.id)){tvDid.add('s'+c.id);fxQ.push({k:'signed',name:tvName(c.d),ms:5200})}});
    const all=[...cs.map(c=>[c.id,c.d]),...Object.entries(S.post).map(([id,d])=>[+id,d])];
    all.forEach(([id,d])=>{const was=tvSeen.cd[id],nowc=ckGet(d).cd;if(!was||d.hide)return;
      const P2=PREPI.find(p=>p[1]&&nowc[p[1]]&&!was[p[1]]);const ready=carReady(d)&&CAR.some(k=>!was[k]);
      const p=ready?PREPI[3]:P2;if(p){moment={icon:p[2],title:short(d.cu)+'’s '+model(d)+' '+p[3],sub:p[4]};momentUntil=Date.now()+4200;ping('moment')}});
    S.pull.filter(p=>p.ok&&!tvSeen.ok.has(p.cu+p.at)&&rt()-p.at<3600000).forEach(p=>{const d=S.post[p.pid];if(!d||d.hide||p.dl==='home')return;if(fxQ.some(f=>f.pid===p.pid))return;fxQ.push({k:p.dl==='express'?'carExpress':'carLot',name:short(d.cu),model:model(d),pid:p.pid,ms:5600})});
  }
  tvSeen=seen}
function fxHTML(f){
  if(f.k==='accept')return `<div style="position:absolute;width:1500px;height:1500px;border-radius:50%;background:repeating-conic-gradient(#f8d43b1f 0 9deg,transparent 9deg 18deg);animation:spin 24s linear infinite"></div>
    <div class="col"><span style="font-size:140px;font-weight:900;font-stretch:125%;color:var(--ok);border:12px solid var(--ok);border-radius:24px;padding:4px 40px;animation:stamp .55s cubic-bezier(.2,.9,.3,1.2) both;line-height:1.1">GREAT CHOICE!</span>
    <span style="font-size:58px;font-weight:900;animation:rise .5s .45s both">${f.car?esc(f.name)+' picked the '+esc(f.model):'Welcome, '+esc(f.name)+'!'}</span>
    <span style="font-size:24px;color:var(--soft);animation:rise .5s .65s both">We're preparing everything now. Grab a coffee and watch your progress right here.</span></div>`;
  if(f.k==='turn')return `<div style="width:640px;height:640px;border-radius:50%;box-shadow:0 0 0 2400px #0b1433f5,inset 0 0 120px #f8d43b55;background:#16264f;animation:spotin .8s cubic-bezier(.2,.9,.3,1.05) both;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px">
    <span style="font-size:22px;letter-spacing:.35em;font-weight:800;color:var(--mut)">IT'S YOUR TURN</span><span style="font-size:${f.name.length>9?86:110}px;font-weight:900;font-stretch:120%;color:var(--yel);line-height:1">${esc(f.name)}</span>
    <span style="font-size:30px;font-weight:800">${esc(f.mgr)} is ready for you</span>${f.o?`<span style="font-size:24px;color:var(--soft);display:flex;align-items:center;gap:10px">Office ${esc(f.o)} <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#f8d43b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>`:''}</div>`;
  if(f.k==='signed')return `<div class="col" style="gap:10px"><svg aria-hidden="true" width="760" height="200" viewBox="0 0 760 200"><path d="M30 140c40-90 80-110 90-70s-30 80 10 60 50-120 90-100-20 110 20 90 40-60 70-50 0 50 40 40 60-90 100-80-10 70 30 60 80-40 120-30 60 20 110 10" fill="none" stroke="#f8d43b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" style="stroke-dasharray:1400;animation:draw 1.6s ease-in-out both"/><path d="M40 176h680" stroke="#2f4687" stroke-width="4" stroke-linecap="round"/></svg>
    <span style="font-size:140px;font-weight:900;font-stretch:122%;line-height:1;animation:pop .6s 1.3s cubic-bezier(.2,.9,.3,1.3) both">Signed!</span><span style="font-size:30px;color:var(--soft);animation:rise .5s 1.6s both">${esc(f.name)}, the hard part is done.</span></div>`;
  if(f.k==='carLot')return `<div class="col"><span style="font-size:22px;letter-spacing:.35em;font-weight:800;color:var(--mut);animation:rise .5s 1.2s both">PULLING UP NOW</span>
    <div style="position:relative;width:900px;height:220px"><div style="position:absolute;left:0;right:0;bottom:10px;height:8px;border-radius:99px;background:repeating-linear-gradient(90deg,#f8d43b 0 60px,transparent 60px 100px)"></div>
    <svg aria-hidden="true" width="420" height="180" viewBox="0 0 64 28" style="position:absolute;left:240px;bottom:18px;animation:carin 1.5s cubic-bezier(.2,.9,.3,1) both"><path d="M4 20h56v-4l-8-2-8-8H20l-8 8-8 2z" fill="#eef1f8"/><path d="M22 8h8v6H15zM33 8h9l6 6H33z" fill="#3f8ee0"/><circle cx="16" cy="22" r="5" fill="#0b1433" stroke="#eef1f8" stroke-width="1.5"/><circle cx="48" cy="22" r="5" fill="#0b1433" stroke="#eef1f8" stroke-width="1.5"/></svg></div>
    <span style="font-size:68px;font-weight:900;font-stretch:118%;line-height:1;animation:rise .5s 1.2s both">${esc(f.name)}, your ${esc(f.model)} is on its way up front</span></div>`;
  if(f.k==='carExpress')return `<div class="col"><span style="font-size:22px;letter-spacing:.35em;font-weight:800;color:var(--mut)">EXPRESS PICKUP</span>
    <div style="display:flex;gap:18px;align-items:flex-end">${[1,2,3].map(n=>`<div style="width:150px;height:240px;border:4px dashed ${n===2?'var(--yel)':'var(--line2)'};border-top:0;border-radius:0 0 14px 14px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:14px">${n===2?'<svg aria-hidden="true" width="90" height="150" viewBox="0 0 28 64" style="animation:park 1.3s cubic-bezier(.2,.9,.3,1) both"><rect x="3" y="4" width="22" height="56" rx="8" fill="#eef1f8"/><rect x="6" y="14" width="16" height="10" rx="3" fill="#3f8ee0"/><rect x="6" y="40" width="16" height="8" rx="3" fill="#3f8ee0"/></svg>':''}</div>`).join('')}</div>
    <span style="font-size:62px;font-weight:900;font-stretch:118%;line-height:1;animation:rise .5s 1s both">${esc(f.name)}, your ${esc(f.model)} is being staged</span><span style="font-size:26px;color:var(--ok);font-weight:800;animation:rise .5s 1.2s both">Ready for you at Express Pickup</span></div>`;
  if(f.k==='gongup')return `<div style="position:absolute;width:1300px;height:1300px;border-radius:50%;background:radial-gradient(circle,#f8d43b33,transparent 62%);animation:goutglow 1.6s ease-in-out infinite alternate"></div>
    <div class="col" style="gap:18px"><span style="font-size:22px;letter-spacing:.35em;font-weight:800;color:var(--mut)">ALL SIGNED · ON YOUR WAY OUT</span>
    <span style="font-size:${String(f.name).length>10?110:140}px;line-height:.95;font-weight:900;font-stretch:122%;color:var(--yel);animation:pop .7s cubic-bezier(.2,.9,.3,1.3)">Congratulations, ${esc(f.name||'friend')}!</span>
    <span style="font-size:44px;font-weight:800;animation:rise .5s .35s both">🔔 Time to ring the gong</span>
    <span style="font-size:24px;color:var(--soft);animation:rise .5s .55s both">Everyone at Impex celebrates every car that goes home.</span></div>`;
  if(f.k==='bye')return `<div class="col" style="gap:16px"><svg aria-hidden="true" width="420" height="180" viewBox="0 0 64 28" style="animation:carout 2.4s cubic-bezier(.6,0,.4,1) .4s both"><path d="M4 20h56v-4l-8-2-8-8H20l-8 8-8 2z" fill="#eef1f8"/><path d="M22 8h8v6H15zM33 8h9l6 6H33z" fill="#3f8ee0"/><circle cx="16" cy="22" r="5" fill="#0b1433" stroke="#eef1f8" stroke-width="1.5"/><circle cx="48" cy="22" r="5" fill="#0b1433" stroke="#eef1f8" stroke-width="1.5"/></svg>
    <span style="font-size:110px;font-weight:900;font-stretch:120%;line-height:1;color:var(--yel);animation:pop .6s cubic-bezier(.2,.9,.3,1.3)">Drive safe, ${esc(f.name)}!</span><span style="font-size:30px;color:var(--soft);animation:rise .5s .3s both">Enjoy your ${esc(f.car||'new car')}. Welcome to the Impex family.</span></div>`;
  if(f.k==='celeb'){const c=f.c,cols=['#f8d43b','#3f8ee0','#2fd17a','#ffffff','#ffb35c'],dl=DL[c.dl||'lot'],n=Math.round(S.sp.reduce((a,x)=>a+x.u,0));
    return `${Array.from({length:36},(_,k)=>`<i class="conf" style="left:${(k*44+13)%1600}px;background:${cols[k%5]};animation-duration:${3+(k%5)*.6}s;animation-delay:${-(k%9)*.45}s"></i>`).join('')}
    <div class="revc"><span class="qrimg" style="width:180px;height:180px">${qrOf(reviewURL())}</span><b style="font-size:20px">Loved it? Tell Google</b><span style="font-size:14px;font-weight:700">Scan to leave a review</span></div>
    <div class="col" style="gap:18px"><span style="font-size:22px;letter-spacing:.35em;font-weight:800;color:var(--mut)">${dl.head}</span>
    <span style="font-size:${c.name.length>10?110:150}px;line-height:.95;font-weight:900;font-stretch:122%;color:var(--yel);animation:pop .7s cubic-bezier(.2,.9,.3,1.3)">${c.name==='Guest'?'Welcome home!':esc(c.name)}</span>
    ${c.car?`<span style="font-size:46px;font-weight:800;animation:rise .5s .25s both">Enjoy your ${esc(c.car)}</span>`:''}
    <div style="display:flex;gap:14px;animation:rise .5s .4s both">${['Accepted','Paperwork','Signed','Keys'].map(j=>`<span class="pill pok" style="font-size:19px;padding:10px 16px">✓ ${j}</span>`).join('')}</div>
    <span style="font-size:24px;color:var(--soft);animation:rise .5s .55s both;line-height:1.5">${dl.line}<br>Your 7-Day Money Back Guarantee starts today.</span>
    ${n?`<span class="num" style="font-size:20px;font-weight:800;color:var(--yel);animation:rise .5s .7s both">Happy Impex customer #${n} this month</span>`:''}</div>`}
  return ''}
const WXT=c=>c===0?'Clear':c<=2?'Partly cloudy':c===3?'Cloudy':c<=48?'Foggy':c<=57?'Drizzle':c<=67?'Rain':c<=77?'Snow':c<=82?'Showers':c<=86?'Snow showers':'Storms';
async function weather(){if(Date.now()-wxAt<20*60000)return;wxAt=Date.now();
  try{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=36.07&longitude=-79.79&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,sunset&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=1');if(!r.ok)return;const j=await r.json();
    WX={t:Math.round(j.current.temperature_2m),s:WXT(j.current.weather_code),hi:Math.round(j.daily.temperature_2m_max[0]),lo:Math.round(j.daily.temperature_2m_min[0]),ss:j.daily.sunset[0]?clock(new Date(j.daily.sunset[0]).getTime()):''}}catch(e){}}
function tv(){
  tvEvents();
  fxQ.forEach(f=>{if(!f.q)f.q=Date.now()});
  // a moment that waited too long is old news: skip it. When several are waiting, each plays shorter so the TV keeps up.
  while(!fxCur&&fxQ.length&&Date.now()-fxQ[0].q>(fxQ[0].k==='celeb'?45000:20000))fxQ.shift();
  fxQ.sort((a,b)=>(a.go||0)-(b.go||0));
  if(!fxCur&&fxQ.length&&(fxQ[0].go||0)<=rt()){fxCur=fxQ.shift();fxUntil=Date.now()+fxCur.ms*(fxQ.length>=2?.55:fxQ.length===1?.8:1);if(fxCur.gong)ping('gong');ping({accept:'accept',turn:'call',signed:'signed',celeb:'celeb',carLot:'car',carExpress:'car',gongup:'moment',bye:'car'}[fxCur.k])}
  else if(!fxCur&&fxQ.length){clearTimeout(tvGoT);tvGoT=setTimeout(tv,Math.max(20,fxQ[0].go-rt()+20))}
  if(fxCur&&Date.now()>fxUntil){fxCur=null;if(fxQ.length)return tv()}
  if(moment&&Date.now()>momentUntil)moment=null;
  const t=now(),dt=new Date(t),cs=tvCustomers(),per=7,pages=Math.max(1,Math.ceil(cs.length/per));tvPage%=pages;if(cs.length)spotI%=cs.length;
  const sp=cs[spotI];
  let mainH;
  if(!cs.length)mainH=`<div class="idle2"><div class="logo"><img src="${LOGO}" alt="${esc(S.store)}"></div><b>Welcome to ${esc(S.store)}</b><div class="lane"></div>
    <span style="font-size:32px;font-weight:800;color:var(--yel);font-stretch:115%;animation:fade .8s" >${TAGS[Math.floor(tvTick/7)%TAGS.length]}</span><span style="font-size:20px;color:var(--mut)">${isOpen()?'When you’re with finance, your name shows up right here.':`Thanks for visiting. Sales opens at ${hr(S.open)} · 336-271-5987`}</span></div>`;
  else{const d=sp.d,g=ckGet(d),cr=carReady(d),dli=DLI[d.dl]||DLI.lot;
    const steps=[['Accepted',true],['In line',!sp.k],['With finance',!!d.sg],['Signed',!!d.sg],['Car ready',cr],['Keys',false]];
    let cur=steps.findIndex(s=>!s[1]);if(sp.k&&cur>1)cur=1;
    const title=sp.k?(sp.k===1?`You’re next with ${sp.m.n}`:`#${sp.k+1} in line for ${sp.m.n}`):d.sg?'Signed! Final details now':`With ${sp.m.n}${sp.m.o?' in office '+sp.m.o:''}`;
    const sub=sp.k?'While you wait, your car is getting ready. Watch it happen here.':d.sg?'A few more minutes and the keys are yours.':'Ask about protection plans and warranties.';
    const pk=PREPI.map(p=>p[1]?isOn(g,p[1]):cr),pcur=pk.findIndex(x=>!x),md=d.hide?'':model(d);
    const pline=d.hide||!d.vn?'We’re getting your car ready.':cr?`Your ${md} is ready and waiting.`:`Your ${md} ${PREPI[pcur].slice(5)[0]} right now.`;
    const f=FUN[funI%FUN.length];
    const rows=cs.slice(tvPage*per,tvPage*per+per).map(c=>{const st=c.k?(c.k===1?'Next · ':'#'+(c.k+1)+' · ')+c.m.n:(c.d.sg?'Signed · ':'With ')+c.m.n,col=c.k?'#7fb8ff':c.d.sg?'var(--ok)':'var(--yel)',pct=c.k?Math.max(8,30-c.k*8):c.d.sg?80:55;
      return `<div class="nr ${c===sp?'on':''}"><i style="background:${col}"></i><span class="b"><span class="t"><b>${esc(tvName(c.d))}</b><small style="color:${col}">${esc(st)}</small></span><span class="bar"><i style="width:${pct}%;background:${col}"></i></span></span></div>`}).join('');
    mainH=`<section class="spot"><div style="display:flex;align-items:center;justify-content:space-between"><span class="cap" style="font-size:13px;letter-spacing:.2em">Spotlight · ${sp.k?'Waiting for '+esc(sp.m.n):'With '+esc(sp.m.n)}</span><div class="dots">${cs.slice(0,12).map((_,k)=>`<i class="${k===spotI?'on':''}"></i>`).join('')}</div></div>
      <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:20px;animation:fade .6s" ><div style="display:flex;flex-direction:column;gap:8px;min-width:0"><span class="nm">${esc(tvName(d))}</span><span style="font-size:26px;font-weight:600">${d.hide||!d.vn?'Your new ride':esc(d.vn)}</span></div>
      <span class="pill" style="font-size:16px;padding:10px 16px;background:${dli[1]};color:${dli[2]}"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${dli[0]}"/></svg>${DL[d.dl||'lot'].pill}</span></div>
      <div class="jr">${steps.map((s,k)=>`<span class="${k===cur?'c':s[1]||k<cur?'d':''}"><i></i>${s[0]}</span>`).join('')}</div>
      <div class="nowb"><span class="ic"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0b1433" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg></span><span style="display:flex;flex-direction:column;gap:3px"><b style="font-size:24px">${esc(title)}</b><span style="font-size:17px;color:var(--soft)">${esc(sub)}</span></span></div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:16px;flex:1;min-height:0">
        <div style="padding:16px 18px;border-radius:18px;background:var(--bg2);display:flex;flex-direction:column;gap:12px"><span class="cap" style="font-size:13px">Your car right now</span>
          <div class="prep">${PREPI.map((p,k)=>`<span class="${pk[k]?'d':k===pcur?'c':''}"><i><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${pk[k]||k===pcur?'#0b1433':'#5d6a92'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${p[2]}"/></svg></i>${k===3?DL[d.dl||'lot'].last:p[0]}</span>`).join('')}</div><span style="font-size:16px;color:var(--soft)">${esc(pline)}</span></div>
        <div class="fun"><div style="display:flex;justify-content:space-between"><span style="font-size:13px;letter-spacing:.16em;text-transform:uppercase;font-weight:900">While you wait · ${esc(f[0])}</span><span class="num" style="font-size:13px;font-weight:800;opacity:.7">${funI%FUN.length+1} / ${FUN.length}</span></div><b style="font-size:25px;line-height:1.15">${esc(f[1])}</b><span style="font-size:16px;font-weight:600;line-height:1.35">${esc(f[2])}</span></div></div></section>
    <section class="names"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:22px">Find your name</b><span class="num meta">${cs.filter(c=>!c.k).length} with finance · ${cs.filter(c=>c.k).length} waiting</span></div>
      <div style="display:flex;flex-direction:column;gap:7px;flex:1;min-height:0">${rows}</div>
      <div class="dots">${pages>1?Array.from({length:pages},(_,k)=>`<i class="${k===tvPage?'on':''}"></i>`).join('')+`<span class="meta" style="font-size:12px;margin-left:6px">Page ${tvPage+1} of ${pages}</span>`:''}</div></section>`}
  const hdr=`<header><div class="logo"><img src="${LOGO}" alt="Impex Auto Sales"></div><div style="display:flex;flex-direction:column;gap:4px"><b style="font-size:32px;font-weight:900;font-stretch:118%;line-height:1">Welcome to the Impex family</b><span style="font-size:17px;color:var(--mut)">${cs.length?'Find your name. We’ll keep you posted the whole way.':'Car Buying Made Simple.'}</span></div><span style="flex:1"></span>
    ${WX?`<div class="wbox"><svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3.5" stroke="#f8d43b"/><path d="M9 2.5v1.2M3.7 4.7l.9.9M2.5 9h1.2M14.3 4.7l-.9.9" stroke="#f8d43b"/><path d="M8 19h10a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.4A3 3 0 0 0 8 19z" stroke="#cfd6ee" fill="#0b1433"/></svg><span style="display:flex;flex-direction:column"><b class="num" style="font-size:28px;line-height:1">${WX.t}°</b><span style="font-size:12px;color:var(--mut)">${esc(WX.s)}</span></span><span style="display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--soft);padding-left:10px;border-left:1px solid var(--line)"><span>Greensboro</span><span class="num">H ${WX.hi}° · L ${WX.lo}°</span>${WX.ss?`<span style="color:var(--dim)">Sunset ${WX.ss}</span>`:''}</span></div>`:''}
    <div class="qrbox"><span class="qrimg" style="width:66px;height:66px">${qrOf(reviewURL())}</span><span style="display:flex;flex-direction:column;gap:2px"><b style="font-size:14px">Review us</b><span style="font-size:12px;color:var(--mut)">Scan with<br>your camera</span></span></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px;min-width:150px"><b class="num" style="font-size:38px;font-weight:800">${clock(t)}</b><span style="font-size:14px;color:var(--mut)">${dt.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'})}</span></div></header>`;
  const TM=msgsFor('tv').map(m=>m.t==='spiff'?[m.title,m.txt].filter(Boolean).join(' · '):m.txt),TT=[...TM,...TAGS];
  const ftr=`<footer><div style="flex:1;overflow:hidden"><div class="tr">${[...TT,...TT].map(x=>`<span>${esc(x)}</span><span aria-hidden="true" style="font-weight:900">◆</span>`).join('')}</div></div></footer>`;
  const mo=`${moment?`<div class="moment" role="status"><span class="ic"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0b1433" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${moment.icon}"/></svg></span><span style="display:flex;flex-direction:column;gap:2px"><b style="font-size:26px">${esc(moment.title)}</b><span style="font-size:17px;color:var(--soft)">${esc(moment.sub)}</span></span></div>`:''}`;
  const fx=`${fxCur?`<div class="fx" role="status" data-k="${fxCur.k}">${fxHTML(fxCur)}</div>`:''}`;
  put('tvH',hdr,'tv');put('tvM','<main>'+mainH+'</main>','tv');put('tvF',ftr,'tv');put('tvMo',mo,'tv');put('tvX',fx,'tv');put('tvMsg',tvMsgCard(),'tv');
}
/* a new message for customers slides in from the side for 12 seconds */
const tvDid=new Set();let tvGoT=0;
let tvMsgSeen=null,tvMsgNow=null,tvMsgUntil=0;
function tvMsgCard(){const L=msgsFor('tv');if(tvMsgSeen===null){tvMsgSeen=new Set(L.map(m=>m.id));return ''}
  const n=L.find(m=>!tvMsgSeen.has(m.id));if(n){tvMsgSeen.add(n.id);tvMsgNow=n;tvMsgUntil=Date.now()+12000;ping('moment')}
  if(!tvMsgNow||Date.now()>tvMsgUntil)return '';const m=tvMsgNow;
  return `<div class="tvmsg" role="status"><span class="cap">${m.t==='spiff'?'Today at Impex':'From the Impex team'}</span><b>${esc(m.t==='spiff'?m.title:m.txt)}</b>${m.t==='spiff'&&m.txt?`<span>${esc(m.txt)}</span>`:''}</div>`}
function tvTickFn(){tvTick++;const cs=tvCustomers().length;
  if(tvTick%10===0&&cs)spotI=(spotI+1)%cs;if(tvTick%8===0)tvPage++;if(tvTick%12===0)funI++;if(tvTick%600===1)weather().then(tv);tv()}

page({sound:1,awake:1,every:()=>1,render:tv,tick:tvTickFn});
weather().then(render);
