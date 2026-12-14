'use strict';
/* DEMO: a pretend store for presentations. The real board is set aside in S.real and put back exactly when the demo stops.
   The Demo page that pressed Start runs the pretend customers; every other screen just shows the board as usual. */
const DFN=['Maria','James','Kevin','Ana','Omar','Lena','Tasha','Bo','Nia','Eli','Rae','Dom','Grace','Victor','Jasmine','Marcus','Priscilla','Tony','Keisha','Luis','Hannah','Derek','Imani','Carlos','Brianna','Wes','Monica','Andre','Sofia','Terrell','Paige','Hector'];
const DLN=['Gonzalez','Thompson','Brooks','Lopez','Hill','Park','Reed','Carter','Wells','Stone','Kim','Price','Patel','Huang','Moore','Jackson','Rivera','Nguyen','Davis','Bell','Ward','Coleman','Ortiz','Hayes','Fox','Graham'];
const DCARS=[['2022','Chevrolet','Tahoe','Black'],['2021','Ford','F-150','Blue'],['2019','Toyota','RAV4','Gray'],['2024','Kia','Telluride','White'],['2022','Honda','CR-V','Red'],['2020','Jeep','Wrangler','Green'],['2023','Toyota','Camry','Silver'],['2021','Nissan','Rogue','Black'],['2020','Toyota','Tacoma','White'],['2022','Hyundai','Palisade','Blue'],['2019','BMW','X5','Black'],['2023','Ford','Bronco Sport','Orange']];
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const hsh=n=>{n=(n*2654435761)>>>0;return n%997};
const DEMO_ORDER=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14];
function demoStart(spd){
  if(demoOn())return;
  const real=JSON.parse(JSON.stringify(S));delete real.demo;delete real.real;
  try{localStorage.setItem('impex-real-backup',JSON.stringify(real))}catch(e){}
  const D=JSON.parse(JSON.stringify(S));
  D.m.forEach(m=>{m.line=[];m.c=0;m.f=0;m.s='in';m.flash=0});D.deals={};D.post={};D.g={};D.gx=[];D.pull=[];D.alerts=[];D.td=[];D.log=[];D.over=[];D.durs=[];D.call=null;D.celeb=null;
  D.team.A.t=0;D.team.B.t=0;D.ptr={cash:0,finance:0};D.skip={cash:zn(D.m.length),finance:zn(D.m.length)};D.owed={cash:zn(D.m.length),finance:zn(D.m.length)};
  D.sp.forEach((x,k)=>{x.w=[0,1,2,3,4,5,6].map(j=>(hsh(k*7+j)%3===0)?1:0);x.w[6]=0;x.st=hsh(k)%4;x.pr=0});
  D.wk=[38,41,0,36,44,47,0];D.seq=Math.max(S.seq||1,1)+500;
  const t=now();D.demo={on:1,by:myId,spd,hb:t,na:t+2500/spd,at:t};D.real=real;
  S=migrate(D);const r=rankMap();S.sp.forEach(x=>x.pr=r[x.n]);addLog('Demo started');
}
function demoStop(){if(!demoOn())return;const r=S.real||(()=>{try{return JSON.parse(localStorage.getItem('impex-real-backup'))}catch(e){return null}})();if(!r)return;S=migrate(r);delete S.demo;delete S.real}
/* pretend guests walk the lot, call the desk, and go to finance or leave */
function demoGuest(t){const id=S.gseq++,src=rnd(['walk','walk','walk','phone','appt','back']),c=INV.length?rnd(INV):null;
  S.g[id]={id,fn:rnd(DFN),ln:rnd(DLN),sp:rnd(S.sp).n,src,why:rnd(Object.keys(GWHY)),sk:c?c.sk:'',temp:rnd(['cold','warm','warm','hot']),notes:[],step:0,ts:{0:t},st:'lot',left:'',at:t,up:t,ask:null,calls:0}}
function demoLot(t,sec){gLot().forEach(g=>{const h=hsh(g.id+3),step=Math.min(7,Math.floor((t-g.at)/sec(6+h%6)));
  if(g.ask&&!g.ask.ok&&t-g.ask.at>sec(5+h%5))gAnswer(g,rnd(S.d).n);
  if(step>g.step){g.step++;g.ts[g.step]=g.up=t;if(GSTEP[g.step][2]){g.ask={s:g.step,at:t,ok:0,by:''};g.calls++}}
  else if(g.step>=4&&h%4===0&&t-g.up>sec(5)){g.st='gone';g.left=rnd(['back','look','pay','credit']);g.ask=null;g.end=g.up=t;addLog(`${short(gName(g))} left · ${GLEFT[g.left]} · ${first(g.sp)}`)}
  else if(g.step===7&&t-g.ts[7]>sec(8))demoArrive(t,g)})}
function demoArrive(t,g){
  const v=INV.length?rnd(INV):null,c=v?null:rnd(DCARS),spA=rnd(S.sp).n,split=Math.random()<.22,spB=split?rnd(S.sp.filter(x=>x.n!==spA)).n:'';const dm=rnd(S.d);
  const d={cu:rnd(DFN)+' '+rnd(DLN),sm:dm.n,team:dm.t,sp:spA,sp2:spB,sk:v?v.sk:'D'+(1000+S.seq),v:v?vtxt(v):c.join(' ').replace(/ (\w+)$/,' · $1'),vn:v?[v.y,v.mk,v.md].filter(Boolean).join(' '):c.slice(0,3).join(' '),
    t:Math.random()<.58?'finance':'cash',hide:Math.random()<.05,dl:(r=>r<.6?'lot':r<.85?'express':'home')(Math.random()),req:-1,id:S.seq++};
  if(g){d.gid=g.id;d.cu=gName(g);d.sp=g.sp;if(d.sp2===d.sp)d.sp2=''}
  d.cd='0'.repeat(NCK);d.co=defOwners(d);if(assign(d)<0)S.seq--;else guestSent(d);
}
function demoPrep(d,t,sec,cap,start){ // the salesperson (or partners) work down the checklist while the customer is with finance
  const g=ckGet(d),noTrade=hsh(d.id||1)%5<3;let n=Math.min(cap,Math.floor((t-start)/sec(6+hsh((d.id||1)+3)%4)));let cd=g.cd,co=g.co;
  for(const k of DEMO_ORDER){if(n<=0)break;if(isOn({cd,co},k))continue;if((k===8||k===9)&&noTrade){co=setCh(co,k,'x');continue}cd=setCh(cd,k,'1');if(co[k]==='-')co=setCh(co,k,d.sp2&&Math.random()<.5?'b':'a');n--}
  d.cd=cd;d.co=co}
function demoStep(){
  const D=S.demo;if(!D||!D.on)return;const t=now(),sp=D.spd||1,sec=x=>x*1000/sp;
  const inF=S.m.reduce((a,m)=>a+m.line.length,0),open=S.m.filter((m,i)=>avail(i)).length;
  if(t>=(D.na||0)){if(S.sp.length&&inF&&gLot().length<7&&Math.random()<.65)demoGuest(t);else if(S.sp.length&&inF<Math.max(5,Math.min(14,open*2)))demoArrive(t);D.na=t+sec(12+Math.random()*14)}
  demoLot(t,sec);
  S.m.forEach((m,i)=>{
    m.line.forEach((id,k)=>{const d=S.deals[id];if(d)demoPrep(d,t,sec,k?6:11,d.at)});
    const id=m.line[0],d=S.deals[id];
    if(d&&d.startAt){const age=t-d.startAt,h=hsh(id);
      if(!d.sg&&age>sec(30+h%20)){d.sg=t;addLog(`${short(d.cu)} signed with ${m.n}`)}
      if(d.sg&&t-d.sg>sec(12+h%10)){if(h%11===0)left(i,id);else done(i,id)}}
    else if(!d&&m.s==='in'&&Math.random()<.004*sp&&S.m.filter(x=>x.s==='lunch').length<1){m.s='lunch';m.lu=t;addLog(m.n+' at lunch')}
    if(m.s==='lunch'&&t-(m.lu||0)>sec(45)){m.s='in';addLog(m.n+' back in')}
  });
  Object.entries(S.post).forEach(([pid,p])=>{const age=t-p.at;
    S.pull.forEach(x=>{if(x.pid==pid&&!x.ok&&age>sec(7)){x.ok=1;x.by=x.sp}});
    demoPrep(p,t,sec,15,p.at-sec(66));if(age>sec(45))droveOff(+pid,first(p.sp))});
  if(Math.random()<.008*sp&&!S.alerts.some(a=>!a.ok)){const b=S.m.filter(m=>m.line.length);if(b.length){const m=rnd(b);S.alerts.push({mgr:m.n,at:t});addLog(m.n+' asked for the desk')}}
  S.alerts.forEach(a=>{if(!a.ok&&t-a.at>sec(9))a.ok=1});S.alerts=S.alerts.filter(a=>t-a.at<sec(22));
  D.hb=t;
}
function demoTick(){ // only the Demo page that started it drives it. It checks on a scratch copy first and only saves when something changed.
  if(!demoOn()||S.demo.by!==myId||pend.length>2)return;
  const keep=S,before=JSON.stringify(S);let changed=false;
  try{S=JSON.parse(before);demoStep();delete S.demo.hb;const a=JSON.stringify(S);S=JSON.parse(before);delete S.demo.hb;changed=a!==JSON.stringify(S)}catch(e){console.error(e)}finally{S=keep}
  if(changed||now()-(S.demo.hb||0)>8000)act(demoStep);
}
const DSCREENS=[['GM view','gm','',1400,900,'The whole floor, live'],['Desk tablet','desk','',1280,820,'Send a deal by hand while the demo runs'],['Customer TV','tv','full',1280,720,'Celebrations, your turn, car prep'],['Sales board','board','full',1280,720,'SOLD, leaderboard, momentum'],
  ['Manager phone','manager','1',420,860,'Rings, Signed, Deal done'],['Office screen','office','1',1280,800,'Checklist and fairness'],['Salesperson phone','sales','follow',420,860,'Follows the newest customer’s salesperson']];
function demoPanel(){
  if(!unlocked)return lockBox('demo','Demo',demoPanel);
  const on=demoOn(),mine=on&&S.demo.by===myId,stale=on&&!mine&&now()-(S.demo.hb||0)>30000;
  const h=`<h2 style="font-size:26px;font-weight:900">Demo</h2><p class="note">Runs a pretend store on every screen so you can show the system live. Your real board is set aside first and put back exactly when you stop.</p>
  <div class="grid"><div class="card">
    ${on?`<div class="sig" style="background:${stale?'var(--warnbg)':'var(--okbg)'};color:${stale?'var(--warn)':'var(--ok)'}">${mine?'Demo running from this screen':stale?'Demo paused: the screen running it was closed':'Demo running from another screen'} · started ${clock(S.demo.at)}</div>
      ${!mine?'<button type="button" class="ghost" id="dtake" style="width:100%;margin-top:10px">Run it from this screen</button>':''}
      <label>Speed</label><div class="seg"><button type="button" data-sp="1" aria-pressed="${S.demo.spd===1}">Presentation</button><button type="button" data-sp="3" aria-pressed="${S.demo.spd===3}">Fast</button></div>
      <button type="button" class="go" id="dstop" style="margin-top:14px;background:var(--acc);color:#fff">Stop demo and put the real board back</button>
      <p class="meta" style="margin-top:8px">Anything you do on the screens during the demo (sending a deal, renaming someone) is thrown away when it stops.</p>`
    :`<label style="margin-top:0">Speed</label><div class="seg"><button type="button" data-sp="1" aria-pressed="true">Presentation</button><button type="button" data-sp="3" aria-pressed="false">Fast</button></div>
      <div class="meta" style="font-size:13px;margin-top:6px">Presentation: a new customer about every 20 seconds, about 1½ minutes with finance. Fast is 3× that.</div>
      ${S.m.some(m=>m.line.length)||gLot().length?`<div class="toast warn">There are real customers on the lot or in line right now. Finish with them before a demo.</div>`:`<button type="button" class="go" id="dstart" style="margin-top:14px">▶ Start demo</button>`}
      ${(()=>{try{return localStorage.getItem('impex-real-backup')?'<p class="meta" style="margin-top:10px">A copy of the real board from the last demo is kept on this screen too.</p>':''}catch(e){return ''}})()}`}
  </div>
  <div class="card"><h3>Open the screens</h3><p class="meta">Each opens in its own window. Drag them where you want them. ${WEB?'Connected phones and TVs show the demo too.':'Running from this computer: every window here shares the same pretend store.'}</p>
    <div class="dlinks">${DSCREENS.map(([n,,,,,sub],k)=>`<button type="button" data-open="${k}"><b>${n}</b><span>${sub}</span></button>`).join('')}</div>
    <p class="meta" style="margin-top:10px">This page runs the pretend customers. Keep it open while you present (it can sit behind the others); if you leave it, the demo pauses until you come back.</p></div></div>`;
  const el=$('demo');if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h;
  let spd=on?S.demo.spd:1;
  el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{spd=+b.dataset.sp;el.querySelectorAll('[data-sp]').forEach(x=>x.setAttribute('aria-pressed',x===b));if(on)act(()=>{if(S.demo)S.demo.spd=spd})});
  if($('dstart'))$('dstart').onclick=()=>{act(()=>demoStart(spd));el.dataset.h=''};
  if($('dstop'))$('dstop').onclick=e=>{const b=e.currentTarget;if(!twoTap(b,'Tap again to stop and restore'))return;act(demoStop);el.dataset.h=''};
  if($('dtake'))$('dtake').onclick=()=>{act(()=>{if(S.demo)S.demo.by=myId,S.demo.hb=now()});el.dataset.h=''};
  el.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const [,pg,arg,w,ht]=DSCREENS[+b.dataset.open];window.open(pg+'.html'+(arg?'#'+arg:''),'impex-'+pg,`width=${w},height=${ht}`)});
}

page({inv:1,render:demoPanel,tick(n){if(n%2===0)demoTick()}});
