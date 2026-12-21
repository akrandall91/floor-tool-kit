'use strict';
/* sales board HUD (for the sales floor, not the customer TV) */
const HUDSECS=9;
let hudTab=0,hudT=0,lastSold=null,soldUntil=0,soldNote='';
function board(){
  const t=now(),dt=new Date(t),rk=rankShown();
  /* the board counts a delivery when they drive off (deals.js shownU): until then it's "delivering" */
  const SP=S.sp.map(x=>Object.assign({},x,{u:shownU(x),w:x.w.slice(0,6).concat(shownW6(x)),pd:pendU(x.n)}));
  const list=SP.slice().sort((a,b)=>b.u-a.u||b.w[6]-a.w[6]||a.n.localeCompare(b.n));
  const dels=S.td.filter(x=>x.o==='d'&&!S.post[x.id]),today=dels.length,{units:month,goal,pace}=storeMonth(),latest=dels[0];
  const onWay=Object.entries(S.post).map(([id,d])=>({id,...d})).sort((a,b)=>b.at-a.at);
  if(latest&&lastSold!==null&&latest.a!==lastSold){soldUntil=Date.now()+6000;const r=SP.find(x=>x.n===latest.s);const pr=r?r.pr:0,nr=rk[latest.s];soldNote=pr&&nr<pr?'Up to #'+nr+' on the board':r&&r.w[6]>=2?fu(r.w[6])+' today, on fire':r?fu(r.u)+' for the month':''}
  lastSold=latest?latest.a:0;
  const strk=x=>x.st+(x.w[6]>0?1:0),sh=n=>short(n);
  const days=[...Array(7)].map((_,k)=>new Date(t-(6-k)*864e5).toLocaleDateString([],{weekday:'short'}).slice(0,2));
  const cl3=climbNow();
  const lead=list.slice(0,6).map((x,k)=>{const r=rk[x.n],cc=cl3&&cl3.n===x.n?` climb3d" style="--from:${Math.min(5,cl3.from-cl3.to)}`:cl3&&cl3.passed.includes(x.n)?' passed3d':'',climb=x.pr&&x.u>0?x.pr-r:0,hot=x.w[6]>=2,sub=x.w[6]?fu(x.w[6])+' today'+(strk(x)>1?' · '+strk(x)+'-day streak':''):strk(x)>1?strk(x)+'-day streak':'';
    const ahead=k?list[k-1]:null,mx=Math.max(3,...x.w);
    return `<div class="lr ${k===0?'first':''}${cc}"><div class="a"><span class="rk num ${r===1?'t1':r<=3?'t3':''}">${r}</span><span class="nm"><b>${esc(x.n)}</b><span>${sub||'&nbsp;'}</span></span>${x.pd?'<span class="pend">🔑 delivering</span>':''}${hot?'<span class="hot">🔥 HOT</span>':''}${climb>0?`<span class="climb num">▲${climb}</span>`:''}<span class="u num">${fu(x.u)}</span></div>
    ${k===0?`<div class="wk"><div class="wkb">${x.w.map((v,j)=>`<span><i style="height:${Math.max(4,Math.round(v/mx*48))}px;${j===6?'background:var(--yel)':''}"></i>${days[j]}</span>`).join('')}</div><div style="display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--soft)"><span><b class="num" style="color:var(--yel)">${fu(x.w[6])}</b> today · <b class="num">${fu(x.w.reduce((a,b)=>a+b,0))}</b> this week</span><span>${strk(x)>1?strk(x)+' days in a row with a delivery':'No streak going yet'}</span><span style="color:var(--mut)">${list[1]?'Leading by '+fu(x.u-list[1].u):'Leading the store'}</span></div></div>`:''}</div>`}).join('');
  const hotL=list.filter(x=>x.w[6]>=2),sl=list.slice().sort((a,b)=>strk(b)-strk(a))[0],cl=list.map(x=>({x,c:x.pr&&x.u>0?x.pr-rk[x.n]:0})).sort((a,b)=>b.c-a.c)[0];
  const mom=[hotL.length?[String(fu(hotL[0].w[6])),hotL.slice(0,3).map(x=>sh(x.n)).join(', ')+(hotL.length>1?' are':' is')+' hot',hotL.slice(0,3).map(x=>fu(x.w[6])).join(' and ')+' delivered today','var(--warnbg)','var(--warn)']:[String(today),today?'Who gets the next one?':'First one of the day is up for grabs',today?today+' delivered so far today':'Who takes it?','var(--warnbg)','var(--warn)'],
    sl&&strk(sl)>1?[String(strk(sl)),sh(sl.n)+': '+strk(sl)+' days in a row','Longest streak on the floor','#14335a','#7fb8ff']:['–','No streaks yet','A delivery today starts one','#14335a','#7fb8ff'],
    cl&&cl.c>0?['▲',sh(cl.x.n)+' climbed '+cl.c+' spot'+(cl.c>1?'s':''),'Now #'+rk[cl.x.n]+' for the month','var(--okbg)','var(--ok)']:list[0]?['#1',sh(list[0].n)+' leads with '+fu(list[0].u),list[1]?fu(list[0].u-list[1].u)+' ahead of #2':'','var(--okbg)','var(--ok)']:['','','','','']];
  const A=dels.filter(x=>x.tm==='A').length,B=today-A;
  const races=[];for(let k=1;k<list.length&&races.length<4;k++){const g=list[k-1].u-list[k].u;if(g<=1&&list[k].u>0)races.push([sh(list[k].n)+(g?' is '+fu(g)+' behind ':' is tied with ')+sh(list[k-1].n),'For #'+rk[list[k-1].n]+' · one delivery '+(g?(g<1?'takes it':'ties it'):'takes it')])}
  const sw=S.wk,smax=Math.max(1,...sw);
  const inF=[];S.m.forEach(m=>m.line.forEach((id,k)=>{const d=S.deals[id];if(d)inF.push({sp:short(d.sp),mg:m.n,k,mn:mins(t-(k?d.at:(d.startAt||d.at)))})}));
  const tabs=['Team battle','Closers','How we sold','Close races','This week','Roster'];
  let tab='';
  if(hudTab===0)tab=towers(dels);
  else if(hudTab===1)tab=closers(SP);
  else if(hudTab===2)tab=howSold(dels);
  else if(hudTab===3)tab=`<div style="display:flex;flex-direction:column;gap:10px;animation:rise .35s">${(races.length?races:[['No close races right now','Everyone has some daylight']]).map(([a,b])=>`<div style="padding:14px;border-radius:14px;background:#16264f"><b style="font-size:18px;display:block">${esc(a)}</b><span class="meta">${esc(b)}</span></div>`).join('')}</div>`;
  else if(hudTab===4)tab=`<div style="display:flex;flex-direction:column;gap:10px;animation:rise .35s"><div style="display:flex;gap:10px;align-items:flex-end;height:180px">${sw.map((v,k)=>`<span style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px"><b class="num" style="font-size:13px">${v}</b><i style="width:100%;height:${Math.max(6,Math.round(v/smax*130))}px;border-radius:8px 8px 3px 3px;background:${k===6?'var(--yel)':'var(--line2)'};display:block"></i><span class="meta" style="font-size:12px">${days[k]}</span></span>`).join('')}</div><span style="color:var(--soft)">Store deliveries, last 7 days</span></div>`;
  else tab=`<div style="columns:2;column-gap:16px;animation:rise .35s">${list.map(x=>`<div style="display:flex;justify-content:space-between;font-size:14px;padding:4px 2px;border-bottom:1px solid var(--line);break-inside:avoid"><span>${rk[x.n]}. ${esc(sh(x.n))}</span><b class="num">${fu(x.u)}</b></div>`).join('')}</div>`;
  const tick=dels.slice(0,20).map(x=>`<span><b style="font-weight:900">${esc(first(x.s))}${x.s2?' + '+esc(first(x.s2)):''}</b> · ${esc(x.v||'Delivered')} · ${clock(x.a)}</span><span aria-hidden="true" style="font-weight:900">◆</span>`).join('');
  const hdr=`<header><div class="logo"><img src="${LOGO}" alt="Impex Auto Sales"></div><div style="display:flex;flex-direction:column;gap:2px"><span class="cap" style="font-size:13px;letter-spacing:.18em">Sales floor</span><b style="font-size:22px;font-weight:800;font-stretch:115%">${dt.toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'})}</b></div><span style="flex:1"></span>
    <div style="display:flex;align-items:center;gap:36px"><div style="display:flex;flex-direction:column;align-items:flex-end"><span class="cap">Delivered today</span><b class="num" style="font-size:56px;line-height:1;font-weight:900;font-stretch:120%;color:var(--yel)">${today}</b></div>
    <div style="display:flex;flex-direction:column;gap:8px;width:300px"><div style="display:flex;justify-content:space-between" class="cap"><span>Month</span><span class="num" style="color:var(--ink)">${month} / ${goal}</span></div><div style="height:14px;border-radius:99px;background:#1b2a58;overflow:hidden"><div style="height:100%;width:${Math.min(100,Math.round(month/goal*100))}%;border-radius:99px;background:repeating-linear-gradient(115deg,#f8d43b 0 14px,#ffe27a 14px 28px);background-size:56px 100%;animation:stripe 1.2s linear infinite"></div></div><span style="font-size:13px;color:var(--mut)">On pace for <b class="num" style="color:var(--ok)">${pace}</b> · goal ${goal}</span></div>
    <b class="num" style="font-size:30px;font-weight:700;min-width:130px;text-align:right">${clock(t)}</b></div></header>`;
  const mn=`<main><section class="panel" style="gap:10px"><div style="display:flex;justify-content:space-between;align-items:baseline"><h2>Leaderboard · month</h2><span class="meta" style="font-size:12px">Split deals count half</span></div>${lead}</section>
  <section style="display:flex;flex-direction:column;gap:20px;min-height:0">
    ${onWay.length?`<div class="onway"><span class="cap">Delivering now · counts when they drive off</span>${onWay.slice(0,3).map(d=>`<span><b>${esc(first(d.sp))}${d.sp2?' + '+esc(first(d.sp2)):''}</b> · ${esc(d.hide?'Guest':short(d.cu))} · ${esc(carShort(d.vn||d.v)||'')}${S.gq[d.id]?' · <em>gong next</em>':''}</span>`).join('')}</div>`:''}
    ${latest?`<div class="latest ${Date.now()<soldUntil+4000?'fresh':''}"><span class="cap" style="color:#0b1433;letter-spacing:.2em">Just delivered · ${clock(latest.a)}</span><b>${esc(latest.s)}${latest.s2?' + '+esc(first(latest.s2)):''}</b><span style="font-size:22px;font-weight:600">${esc(latest.v||'')}</span><span class="n num">#${today} today</span></div>`
      :`<div class="latest"><span class="cap" style="color:#0b1433;letter-spacing:.2em">Today</span><b>First delivery of the day is up for grabs</b><span style="font-size:20px;font-weight:600">Every delivery lands here the moment the customer drives off.</span></div>`}
    ${pinnedPanel()}
    <div class="panel"><h2>Momentum</h2>${mom.filter(x=>x[1]).map(([ic,ti,su,bg,fg])=>`<div class="mo"><span class="ic" style="background:${bg};color:${fg}">${esc(ic)}</span><span><b>${esc(ti)}</b><span>${esc(su)}</span></span></div>`).join('')}</div></section>
  <section style="display:flex;flex-direction:column;gap:20px;min-height:0"><div class="panel" style="flex:1"><div class="htabs">${tabs.map((l,k)=>`<span class="${k===hudTab?'on':''}">${l}</span>`).join('')}</div><div class="tprog"><i style="width:100%;transform-origin:left center;animation:mprogl ${HUDSECS}s linear both" data-tab="${hudTab}"></i></div>${tab}</div>
    <div class="panel" style="gap:8px;max-height:250px;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:baseline"><h2>On the floor now</h2></div><div class="f3">${[[gLot().length,'On the lot'],[inF.length,'In finance'],[Object.keys(S.post).length,'Delivery']].map(([n,l])=>`<span><b class="num">${n}</b><small>${l}</small></span>`).join('')}</div>${inF.slice(0,4).map(f=>`<div style="display:flex;justify-content:space-between;font-size:15px"><span>${esc(f.sp)} <span style="color:var(--dim)">${f.k?'waiting for':'with'} ${esc(f.mg)}</span></span><span class="num meta">${f.mn} min</span></div>`).join('')||'<span class="meta">Nobody right now.</span>'}${inF.length>4?`<span class="meta">+${inF.length-4} more</span>`:''}</div></section></main>`;
  const ftr=`<footer class="ticker"><b>TODAY</b><div class="tw">${tick?`<div class="tr" style="animation-duration:${Math.max(24,dels.slice(0,20).length*7)}s">${tick}${tick}</div>`:'<span style="font-size:18px;font-weight:800;padding:0 24px">No deliveries yet today. Let’s get the first one on the board.</span>'}</div></footer>`;
  const so='';
  put('bH',hdr,'board');put('bM',mn,'board');put('bF',ftr,'board');put('bS',so,'board');fxLoop();
}


/* ===== team battle: two towers, one block per delivery today, by the salesperson's team (desk team if no teams are set) ===== */
function towers(dels){const teamOf=n=>(S.sp.find(x=>x.n===n)||{}).t||'',useSp=S.sp.some(x=>x.t);
  const cnt={A:0,B:0};dels.forEach(x=>{const ns=x.s2?[x.s,x.s2]:[x.s];ns.forEach(n=>{const t=useSp?teamOf(n):x.tm;if(cnt[t]!=null)cnt[t]+=1/ns.length})});
  const mo={A:0,B:0};if(useSp)S.sp.forEach(x=>{if(mo[x.t]!=null)mo[x.t]+=shownU(x)});else{mo.A=S.team.A.mo;mo.B=S.team.B.mo}
  const bh=Math.max(cnt.A,cnt.B)<=6?30:Math.max(cnt.A,cnt.B)<=10?20:13;
  const tw=(t,col)=>{const n=Math.round(cnt[t]*2)/2,full=Math.floor(n),half=n-full>0,blocks=[...Array(Math.min(full,16))].map((_,k)=>`<i class="blk" style="--k:${k};--c:${col}"></i>`).join('')+(half?`<i class="blk half" style="--k:${full};--c:${col}"></i>`:'');
    return `<div class="tower"><div class="stack" style="--h:${bh}px">${blocks}<span class="base" style="--c:${col}"></span></div><b class="num" style="color:${col}">${fu(n)}</b><span class="cap">Team ${t}</span><small class="meta">${fu(Math.round(mo[t]*2)/2)} this month</small></div>`};
  const a=cnt.A,b=cnt.B;
  return `<div class="towers" style="animation:rise .35s">${tw('A','#f8d43b')}<div class="vs"><span>VS</span><small>${a===b?'Dead even':(a>b?'Team A':'Team B')+' by '+fu(Math.abs(a-b))}</small></div>${tw('B','#3f8ee0')}</div>
    <span class="meta" style="font-size:13px">${useSp?'Teams from Admin > Salespeople. Split deals count half.':'Set salesperson teams in Admin to battle by salesperson. Showing desk teams for now.'}</span>`}

/* ===== floor moments: the gong, perfect visits, first delivery, be-backs. Played one at a time from S.ev ===== */
let fxSeen=null,fxQ=[],fxNow=null,fxEnd=0,climb=null,fxT=0;
const climbNow=()=>climb&&Date.now()<climb.until?climb:null;
/* every screen plays a moment at its go time (deals.js cheer); a board that heard late plays it right away */
const FXK=['gong','perfect','msg','yes','signed','out','off'];
const fxGo=e=>e.go||e.at||0;
function fxLoop(){const lvl=S.fx||'full';msgScan();if(fxSeen===null){fxSeen=new Set(S.ev.map(e=>e.id));return}
  S.ev.forEach(e=>{if(!fxSeen.has(e.id)){fxSeen.add(e.id);if(FXK.includes(e.k)&&rt()-fxGo(e)<(e.k==='yes'||e.k==='signed'?30000:120000))fxQ.push(e)}});
  fxQ.sort((a,b)=>fxGo(a)-fxGo(b));
  if(fxNow&&Date.now()<fxEnd)return;if(fxNow){$('bX')&&($('bX').innerHTML='');fxNow=null}
  if(!fxQ.length||lvl==='off'){fxQ=lvl==='off'?[]:fxQ;return}
  const wait=fxGo(fxQ[0])-rt();if(wait>0){clearTimeout(fxT);fxT=setTimeout(fxLoop,wait+20);return}
  const e=fxQ.shift();
  /* the small ones step aside when a big one is waiting right behind them */
  if((e.k==='yes'||e.k==='signed')&&fxQ.some(x=>x.k==='gong'||x.k==='off')&&rt()-fxGo(e)>4000)return fxLoop();
  fxNow=e;const parts=[];
  if(e.k==='gong'&&e.first)parts.push(['first',3200]);
  parts.push([e.k,{gong:9000,msg:7500,off:10500,out:6500,yes:6000,signed:5000}[e.k]||5200]);
  if(e.k==='gong'&&e.bb)parts.push(['bb',3600]);
  fxEnd=Date.now()+parts.reduce((a,p)=>a+p[1],0);playParts(e,parts,lvl)}
function playParts(e,parts,lvl){let box=$('bX');if(!box){box=document.createElement('div');box.id='bX';$('board').appendChild(box)}
  const [k,ms]=parts.shift();box.className='fx3 '+(lvl==='lite'?'lite':'');box.innerHTML=scene(k,e);
  if(k==='gong')gongRun(box,e);else if(k==='off')offRun(box,e);else if(k==='perfect'||k==='first')ping('celeb');else if(k==='msg'||k==='out')ping('moment');else if(k==='yes')ping('accept');else if(k==='signed')ping('signed');
  setTimeout(()=>{if(parts.length)playParts(e,parts,lvl);else{box.innerHTML='';fxNow=null;fxEnd=0;board();fxLoop()}},ms)}
const nm2=e=>esc(e.sp)+(e.sp2?' <i>+</i> '+esc(e.sp2):'');
function odo(v){return `<span class="odo">${String(fu(v)).split('').map(c=>/\d/.test(c)?`<span class="dr"><span class="ds" style="transform:translateY(-${c}em)">${[0,1,2,3,4,5,6,7,8,9].map(d=>`<i>${d}</i>`).join('')}</span></span>`:`<span class="dp">${c}</span>`).join('')}</span>`}
const BCONF=()=>Array.from({length:40},(_,k)=>`<i class="conf" style="left:${(k*47+11)%1880}px;background:${['#f8d43b','#3f8ee0','#2fd17a','#ffffff','#ffb35c'][k%5]};animation-duration:${3+(k%5)*.5}s;animation-delay:${-(k%9)*.4}s"></i>`).join('');
function scene(k,e){
  if(k==='msg'){const m=e.m;return `<div class="msgfx"><div class="mcard ${m.t}"><span class="cap">${m.t==='spiff'?'💰 New spiff':'📣 From management'}</span>${m.t==='spiff'?`<span class="mamt">${esc(m.amt||'')}</span><b>${esc(m.title||'')}</b>${m.txt?`<span>${esc(m.txt)}</span>`:''}`:`<b>${esc(m.txt)}</b>`}<small>${esc(first(m.by||''))} · ${esc(msgEnds(m))}</small></div></div>`}
  if(k==='first')return `<div class="spot"><div class="beam"></div><div class="spt"><span class="cap">First delivery of the day</span><b>${esc(e.sp)}</b></div></div>`;
  if(k==='bb')return `<div class="bbm"><span class="boom">⟲</span><div class="spt"><span class="cap">Be-back turned into a sale</span><b>${esc(e.sp)}</b><span>They came back. You closed it.</span></div></div>`;
  if(k==='perfect')return `<div class="pfx"><div class="coin"><span class="cf">11<small>/11</small></span><span class="cb">★</span></div><div class="spt"><span class="cap">Perfect visit</span><b>${esc(e.sp)}</b><span>Every box checked${e.c?' with '+esc(e.c):''}. That’s the standard.</span></div></div>`;
  /* the build-up: yes → signed → out of finance → the gong → drove off */
  if(k==='yes')return `<div class="byes">${BCONF()}<span class="bstamp">SAID YES</span><div class="spt"><span class="cap">${esc(e.c||'Their customer')}${e.car?' · '+esc(e.car):''}</span><b>${esc(e.sp)}</b><span>Finance is next.</span></div></div>`;
  if(k==='signed')return `<div class="bsig"><svg aria-hidden="true" width="900" height="210" viewBox="0 0 760 200"><path d="M30 140c40-90 80-110 90-70s-30 80 10 60 50-120 90-100-20 110 20 90 40-60 70-50 0 50 40 40 60-90 100-80-10 70 30 60 80-40 120-30 60 20 110 10" fill="none" stroke="#f8d43b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" style="stroke-dasharray:1400;animation:draw 1.5s ease-in-out both"/></svg><div class="spt"><span class="cap">Signed with ${esc(e.mgr||'finance')}</span><b>${esc(e.c||'Their customer')}</b><span>${esc(e.sp)}’s deal · the gong is coming</span></div></div>`;
  if(k==='out')return `<div class="bout"><div class="gglow"></div><div class="gong3d mini"><div class="gface"><span class="gring"></span></div><div class="gedge"></div></div><div class="spt"><span class="cap">Out of finance · gong time</span><b>${esc(e.name||e.c||'Our customer')}</b><span>On the way out${e.car?' in the '+esc(e.car):''} with ${nm2(e)}. Get to the gong.</span></div><div class="bdrum"><i></i><i></i><i></i><i></i><i></i></div></div>`;
  if(k==='off'){const u1=(e.u1||[0])[0],u0=(e.u0||[u1])[0],r0=(e.r0||[0])[0],r1=(e.r1||[0])[0],up=r0&&r1&&r1<r0;
    const tags=[up?`▲ Up to #${r1}`:r1===1?'#1 on the floor':r1?'#'+r1+' on the floor':'',e.passed&&e.passed.length?'Passed '+e.passed.map(n=>esc(short(n))).join(', '):'',e.tied&&e.tied.length?'Tied '+e.tied.map(n=>esc(short(n))).join(', '):'',e.solo?'🎯 Closed it solo · no T.O.':'',e.save?'🤝 Team save · the T.O. turned it':'',e.gl?'📋 Worked the plan · '+esc(e.gl)+' visit':'',e.hot>=2?'🔥 '+fu(e.hot)+' today · heating up':'',e.st>1?e.st+'-day streak':''].filter(Boolean);
    return `<div class="boff">${BCONF()}<div class="spt"><span class="cap">Drove off · ${esc(e.c||'Delivered')}${e.car?' · '+esc(e.car):''}</span><b>${nm2(e)}</b></div>
      <div class="gu">${odo(u0)}<span class="gul">units this month</span></div><div class="btags">${tags.map((x,i)=>`<span style="--i:${i}">${x}</span>`).join('')}</div>
      ${e.nxt&&e.gap>0?`<span class="bnext">${fu(e.gap)} behind ${esc(short(e.nxt))} for #${Math.max(1,r1-1)}</span>`:''}</div>`}
  return `<div class="gscene"><div class="gglow"></div>
    <div class="gstand"><span class="gpost l"></span><span class="gpost r"></span><span class="gbar"></span><span class="grope l"></span><span class="grope r"></span>
      <div class="gong3d"><div class="gface"><span class="gring"></span><span class="gname">${e.c?esc(e.name||e.c):'Welcome home'}</span><span class="gcar">${esc(e.car||'')}</span>${e.src?`<span class="gsrc">${esc(srcLabel(e.src,e.bbf))}</span>`:''}</div><div class="gedge"></div></div></div>
    <div class="gmal"><span></span></div><div class="gwave"></div><div class="gwave w2"></div>
    <div class="ginfo"><span class="cap">${e.c?esc(e.c)+' rang the gong':'The gong'}</span><b class="gcust">${e.c?esc(e.c)+' is on the way home':'On the way home'}</b><span class="gsold">Sold by ${nm2(e)}</span>${e.solo||e.gl?`<span class="gshout">${[e.solo?'🎯 Closed it solo':'',e.save?'🤝 Team save':'',e.gl?'📋 Worked the plan · '+esc(e.gl):''].filter(Boolean).join(' · ')}</span>`:''}<span class="gnot2">It hits the leaderboard when they drive off.</span></div></div>`}
function gongRun(box){setTimeout(()=>{ping('gong');const h=document.querySelector('.hud');if(h&&!box.classList.contains('lite')){h.classList.remove('shake');void h.offsetWidth;h.classList.add('shake')}},950)}
/* drove off: the units roll up, then the row climbs past whoever it passed */
function offRun(box,e){ping('celeb');const u1=(e.u1||[0])[0];
  const set=v=>{const digs=[...String(fu(v))].filter(c=>/\d/.test(c));const cols=box.querySelectorAll('.ds');
    if(cols.length!==digs.length){const o=box.querySelector('.gu .odo');if(o)o.outerHTML=odo(v);return}cols.forEach((c,i)=>c.style.transform=`translateY(${-digs[i]}em)`)};
  setTimeout(()=>set(u1),1400);
  const r0=(e.r0||[0])[0],r1=(e.r1||[0])[0];
  if(r0&&r1&&r1<r0){climb={n:e.sp,from:r0,to:r1,passed:(e.passed||[]).slice(),until:Date.now()+10500+5000};setTimeout(board,10000)}}

/* ===== closers: closed it without a manager T.O., used the T.O. right and saved it, and worked the plan (B or better visits) and got the car sold ===== */
function closers(SP){const mk=S.mon||dayKey(now()).slice(0,7),gr=n=>{const r=S.lr&&S.lr[n];const m=r&&r.mk===mk?r.m:null;return m&&m.gn?Math.round(m.gr/m.gn):null};
  const solo=SP.filter(x=>x.so>0).sort((a,b)=>b.so-a.so||b.u-a.u).slice(0,5),plan=SP.map(x=>({x,g:gr(x.n)})).filter(o=>o.x.pl>0||(o.g!=null&&o.g>=78&&o.x.u>0)).sort((a,b)=>(b.x.pl||0)-(a.x.pl||0)||(b.g||0)-(a.g||0)).slice(0,5);
  const col=(h,sub,rows)=>`<div class="clcol"><b class="clh">${h}</b><span class="meta" style="font-size:13px">${sub}</span>${rows||'<span class="meta">Nobody yet this month. Be the first.</span>'}</div>`;
  return `<div class="cls" style="animation:rise .35s">${col('🎯 Closers','Sold it with no manager T.O.',solo.map((x,k)=>`<div class="clr" style="--i:${k}"><span>${esc(short(x.n))}<small>of ${fu(x.u)}</small></span><b class="num">${fu(Math.round(x.so*10)/10)}</b></div>`).join(''))}
    ${col('🤝 Team saves','A not-yet, a T.O., then a yes',SP.filter(x=>x.sv>0).sort((a,b)=>b.sv-a.sv||b.u-a.u).slice(0,5).map((x,k)=>`<div class="clr" style="--i:${k}"><span>${esc(short(x.n))}<small>saves</small></span><b class="num">${fu(Math.round(x.sv*10)/10)}</b></div>`).join(''))}
    ${col('📋 Working the plan','B-or-better visits that sold',plan.map((o,k)=>`<div class="clr" style="--i:${k}"><span>${esc(short(o.x.n))}<small>${o.g!=null?'avg visit '+GLET(o.g):''}</small></span><b class="num">${fu(Math.round((o.x.pl||0)*10)/10)}</b></div>`).join(''))}</div>`}

/* ===== how we sold: fresh ups, internet leads, phone ups and be-backs, today and this month. It's there to keep everyone working all four ===== */
const SRCI={fresh:'🚶',internet:'💻',phone:'📞',back:'↺'};
function howSold(dels){const td={fresh:0,internet:0,phone:0,back:0};let none=0;dels.forEach(x=>{const k=srcOf(x.src);if(td[k]!=null)td[k]++;else none++});
  const mk=S.mon||dayKey(now()).slice(0,7),sm=S.sm&&S.sm.mk===mk?S.sm:{c:{fresh:0,internet:0,phone:0,back:0},bb:{fresh:0,internet:0,phone:0}};
  const mx=Math.max(1,...Object.values(sm.c)),bb=sm.bb,bbt=bb.fresh+bb.internet+bb.phone;
  const msg=sm.c.back?`${sm.c.back} be-back${sm.c.back===1?'':'s'} sold this month. The follow-up call is working.`
    :sm.c.internet?`${sm.c.internet} internet lead${sm.c.internet===1?'':'s'} sold this month. Keep working your leads.`
    :sm.c.phone?`${sm.c.phone} phone up${sm.c.phone===1?'':'s'} sold this month. Every call is a car.`:'Every source sells. Work the floor, the phones, your leads and your be-backs.';
  return `<div class="hsold" style="animation:rise .35s">${Object.keys(GSRC).map((k,i)=>`<div class="hs1" style="--i:${i}"><span class="hsi">${SRCI[k]}</span><b class="num">${td[k]}</b><span class="hsl">${GSRC[k]}</span><span class="hsm"><i style="height:${Math.round(sm.c[k]/mx*100)}%"></i></span><small>${sm.c[k]} this month</small></div>`).join('')}</div>
   ${bbt?`<div class="meta" style="font-size:14px;margin-top:8px">Be-backs first came in as: ${Object.keys(GSRC1).filter(k=>bb[k]).map(k=>`<b>${bb[k]}</b> ${GSRC1[k].toLowerCase()}`).join(' · ')}</div>`:''}
   <div class="hsmsg">${esc(msg)}</div>${none?`<div class="meta" style="font-size:12px">${none} today not marked. The desk can pick it when sending to finance.</div>`:''}`}


/* ===== pinned on the sales board: spiffs and messages from management ===== */
function pinnedPanel(){const L=msgsFor('board').filter(m=>m.pin||m.t==='spiff'),O=msgsFor('board').filter(m=>!m.pin&&m.t!=='spiff');const all=[...L,...O].slice(0,3);if(!all.length)return '';
  return `<div class="panel pinp"><h2>📌 From management</h2>${all.map(m=>m.t==='spiff'
    ?`<div class="spf"><span class="amt">${esc(m.amt||'SPIFF')}</span><span><b>${esc(m.title||'')}</b><small>${m.txt?esc(m.txt)+' · ':''}${esc(msgEnds(m))}</small></span></div>`
    :`<div class="pmsg"><b>${esc(m.txt)}</b><small>${esc(first(m.by||''))} · ${esc(msgEnds(m))}</small></div>`).join('')}${L.length+O.length>3?`<small class="meta">+${L.length+O.length-3} more</small>`:''}</div>`}
let msgSeenB=null;
function msgScan(){const L=msgsFor('board');if(msgSeenB===null)msgSeenB=new Set(L.filter(m=>now()-(m.at||0)>20000).map(m=>m.id));L.forEach(m=>{if(!msgSeenB.has(m.id)){msgSeenB.add(m.id);fxQ.push({k:'msg',m,id:'m'+m.id})}})}

page({awake:1,sound:1,render(){run(gongSweep);run(board)},tick(){hudT++;if(hudT>=HUDSECS){hudT=0;hudTab=(hudTab+1)%6;board()}else if(hudT%5===0)board()}});
