'use strict';
/* DEMO ENGINE (shared by the Demo page, the guided tour and the Showtime wall): a pretend store for presentations. The real board is set aside in S.real and put back exactly when the demo stops.
   The Demo page that pressed Start runs the pretend customers; every other screen just shows the board as usual. */
const DFN=['Maria','James','Kevin','Ana','Omar','Lena','Tasha','Bo','Nia','Eli','Rae','Dom','Grace','Victor','Jasmine','Marcus','Priscilla','Tony','Keisha','Luis','Hannah','Derek','Imani','Carlos','Brianna','Wes','Monica','Andre','Sofia','Terrell','Paige','Hector'];
const DLN=['Gonzalez','Thompson','Brooks','Lopez','Hill','Park','Reed','Carter','Wells','Stone','Kim','Price','Patel','Huang','Moore','Jackson','Rivera','Nguyen','Davis','Bell','Ward','Coleman','Ortiz','Hayes','Fox','Graham'];
const DCARS=[['2022','Chevrolet','Tahoe','Black'],['2021','Ford','F-150','Blue'],['2019','Toyota','RAV4','Gray'],['2024','Kia','Telluride','White'],['2022','Honda','CR-V','Red'],['2020','Jeep','Wrangler','Green'],['2023','Toyota','Camry','Silver'],['2021','Nissan','Rogue','Black'],['2020','Toyota','Tacoma','White'],['2022','Hyundai','Palisade','Blue'],['2019','BMW','X5','Black'],['2023','Ford','Bronco Sport','Orange']];
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const hsh=n=>{n=(n*2654435761)>>>0;return n%997};
function demoStart(spd){
  if(demoOn())return;
  const real=JSON.parse(JSON.stringify(S));delete real.demo;delete real.real;
  try{localStorage.setItem('impex-real-backup',JSON.stringify(real))}catch(e){}
  const D=JSON.parse(JSON.stringify(S));
  D.m.forEach(m=>{m.line=[];m.c=0;m.f=0;m.s='in';m.flash=0});D.deals={};D.post={};D.g={};D.gx=[];D.pull=[];D.alerts=[];D.td=[];D.log=[];D.over=[];D.durs=[];D.call=null;D.celeb=null;
  D.team.A.t=0;D.team.B.t=0;D.ptr={cash:0,finance:0};D.skip={cash:zn(D.m.length),finance:zn(D.m.length)};D.owed={cash:zn(D.m.length),finance:zn(D.m.length)};
  D.sp.forEach((x,k)=>{x.w=[0,1,2,3,4,5,6].map(j=>(hsh(k*7+j)%3===0)?1:0);x.w[6]=0;x.st=hsh(k)%4;x.pr=0;
    /* the month's shout-outs so far: closed solo, team saves, worked the plan */const u=Math.floor(x.u||0);x.so=Math.round(u*(.25+hsh(k+11)%40/100));x.sv=Math.min(u-x.so,Math.round(u*(hsh(k+13)%25)/100));x.pl=Math.round(u*(.3+hsh(k+17)%45/100))});
  D.wk=[38,41,0,36,44,47,0];D.seq=Math.max(S.seq||1,1)+500;
  const t=now();D.demo={on:1,by:myId,spd,hb:t,na:t+2500/spd,at:t};D.real=real;
  S=migrate(D);const r=rankMap();S.sp.forEach(x=>x.pr=r[x.n]);addLog('Demo started');
}
function demoStop(){if(!S||!S.demo)return; /* also ends a paused demo: while S.demo exists the sheet skips every report */const r=S.real||(()=>{try{return JSON.parse(localStorage.getItem('impex-real-backup'))}catch(e){return null}})();if(!r)return;S=migrate(r);delete S.demo;delete S.real}
/* pretend guests walk the lot, call the desk, and go to finance or leave */
function demoGuest(t){const id=S.gseq++,src=rnd(['fresh','fresh','fresh','internet','internet','phone','back']),c=INV.length?rnd(INV):null;
  S.g[id]={id,fn:rnd(DFN),ln:rnd(DLN),sp:rnd(S.sp).n,src,why:rnd(Object.keys(GWHY)),sk:c?c.sk:'',temp:rnd(['cold','warm','warm','hot']),notes:[],ts:{[VSTEPS[0].id]:t},tx:{},st:'lot',left:'',at:t,up:t,ask:null,calls:0,f:demoAnswers(src)};const g=S.g[id],m=Math.random;
  if(src!=='fresh'){g.tp={c:Math.floor(m()*4),t:1+Math.floor(m()*6),e:Math.floor(m()*3),r:Math.floor(m()*4),a:m()<.6?1:0,v:src==='back'?1:0,age:1+Math.floor(m()*9),last:Math.floor(m()*2)};if(m()<.6)g.ex=t-Math.floor(m()*10-3)*60000}
  if(m()<.5)g.ipad=1;if(m()<.6)g.f.dc='Yes';if(g.f.pay==='Finance'&&m()<.5)g.f.capp=rnd(['Sent','Yes']);gHeat(g);g.vs=gVs(g)}
/* pretend answers, so Showtime cards look like a real floor */
function demoAnswers(src){const f={},m=Math.random;
  if(src==='back')f.bbf=rnd(['fresh','internet','phone']);
  if(src==='back')f.bbwhy=[rnd(['Ready to buy','Bringing the decision-maker','More down / new budget','Has another offer'])];else f.here=[rnd(['Saw a car online','A car on the lot','Just browsing','Payment / numbers','Trade-in value'])];
  f.kind=[rnd(['SUV','SUV','Truck','Car / sedan','Minivan'])];f.for=[rnd(['Commute','Family / kids','Work','Road trips','First car'])];
  if(m()<.7)f.use=rnd(['Commute to Charlotte','Two kids and soccer practice','Work truck','First car for her son','Weekend trips']);
  if(m()<.6)f.must=[rnd(['AWD / 4x4','3rd row','Low miles','Good on gas','CarPlay / tech'])];
  f.tf=rnd(['Today','This week','This week','This month','Just looking']);f.hastrade=m()<.55?'Yes':'No';if(f.hastrade==='Yes')f.tymm=rnd(['2015 Honda Civic','2017 Nissan Altima','2014 Ford F-150','2016 Jeep Cherokee']);
  f.pay=m()<.75?'Finance':'Cash';if(f.pay==='Finance')f.mor=rnd(['$300–400','$400–500','$500–600']);f.who=rnd(['Just them','Just them','Spouse / partner','Parent']);if(m()<.6)f.today=rnd(['Yes','Maybe','No']);
  if(m()<.45){f.objs=[rnd(['Payment','Trade value','Need to think','Shop around','Price'])];f.objx=rnd(['“Can it get under 450?”','“Carvana offered me more.”','“I want to sleep on it.”','“The other lot had it cheaper.”'])}
  return f}
function demoLot(t,sec){gLot().forEach(g=>{const h=hsh(g.id+3),want=Math.min(VSTEPS.length-1,Math.floor((t-g.at)/sec(6+h%6))),k=gK(g),cur=VSTEPS[k];
  if(g.ask&&!g.ask.ok&&t-g.ask.at>sec(5+h%5))gAnswer(g,rnd(S.d).n);
  if(want>k){let s=VSTEPS[k+1];if(s.id==='to'&&h%3!==0)s=VSTEP[YES];
    if(s.id==='to'){g.pv=[{id:1,key:'car',n:1,veh:'',sk:g.sk,rows:[],opts:[],at:t,shown:t,chk:1,no:{why:[rnd(['mo','price','trade'])],at:t}}]}
    g.ts[s.id]=g.up=t;if(s.kind){g.ask={s:s.id,at:t,ok:0,by:''};g.calls++}g.vs=gVs(g)}
  else if(k>=VSTEP.trade.k&&h%4===0&&t-g.up>sec(5)){g.st='gone';g.left=rnd(['back','look','pay','credit']);g.ask=null;g.end=g.up=t;gLearn(g);addLog(`${short(gName(g))} left · ${GLEFT[g.left]} · ${first(g.sp)}`)}
  else if(cur.kind===2&&t-gAt(g,cur.id)>sec(8))demoArrive(t,g)})}
function demoArrive(t,g){
  const v=INV.length?rnd(INV):null,c=v?null:rnd(DCARS),spA=rnd(S.sp).n,split=Math.random()<.22,spB=split?rnd(S.sp.filter(x=>x.n!==spA)).n:'';const dm=rnd(S.d);
  const d={cu:rnd(DFN)+' '+rnd(DLN),sm:dm.n,team:dm.t,sp:spA,sp2:spB,sk:v?v.sk:'D'+(1000+S.seq),v:v?vtxt(v):c.join(' ').replace(/ (\w+)$/,' · $1'),vn:v?[v.y,v.mk,v.md].filter(Boolean).join(' '):c.slice(0,3).join(' '),
    t:Math.random()<.58?'finance':'cash',hide:Math.random()<.05,dl:(r=>r<.6?'lot':r<.85?'express':'home')(Math.random()),req:-1,id:S.seq++};
  if(g){d.gid=g.id;d.cu=gName(g);d.sp=g.sp;if(d.sp2===d.sp)d.sp2=''}
  d.ck={};d.ko=defOwners(d);if(assign(d)<0)S.seq--;else guestSent(d);
}
function demoPrep(d,t,sec,cap,start){ // the salesperson (or partners) work down the checklist while the customer is with finance
  const g=ckGet(d),noTrade=hsh(d.id||1)%5<3;let n=Math.min(cap,Math.floor((t-start)/sec(6+hsh((d.id||1)+3)%4)));
  for(const {id:k} of CK){if(n<=0)break;if(isOn(g,k))continue;if(TRADE_CK.includes(k)&&noTrade){g.co[k]='x';continue}g.cd[k]=1;if(g.co[k]==='-')g.co[k]=d.sp2&&Math.random()<.5?'b':'a';n--}
  ckPut(d,g)}
function demoStep(){
  const D=S.demo;if(!D||!D.on)return;const t=now(),sp=D.spd||1,sec=x=>x*1000/sp;
  const inF=S.m.reduce((a,m)=>a+m.line.length,0),open=S.m.filter((m,i)=>avail(i)).length;
  if(t>=(D.na||0)){if(S.sp.length&&inF&&gLot().length<7&&Math.random()<.65)demoGuest(t);else if(S.sp.length&&inF<Math.max(5,Math.min(14,open*2)))demoArrive(t);D.na=t+sec(12+Math.random()*14)}
  demoLot(t,sec);
  S.m.forEach((m,i)=>{
    m.line.forEach((id,k)=>{const d=S.deals[id];if(d)demoPrep(d,t,sec,k?6:11,d.at)});
    const id=m.line[0],d=S.deals[id];
    if(d&&d.startAt){const age=t-d.startAt,h=hsh(id);
      if(!d.sg&&age>sec(30+h%20)){d.sg=t;d.sgv=1;addLog(`${short(d.cu)} signed with ${m.n}`);cheer('signed',{did:id,sp:d.sp,sp2:d.sp2||'',c:d.hide?'':first(d.cu),name:tvName(d),mgr:m.n})}
      if(d.sg&&t-d.sg>sec(12+h%10)){if(h%11===0)left(i,id);else done(i,id)}}
    else if(!d&&m.s==='in'&&Math.random()<.004*sp&&S.m.filter(x=>x.s==='lunch').length<1){m.s='lunch';m.lu=t;addLog(m.n+' at lunch')}
    if(m.s==='lunch'&&t-(m.lu||0)>sec(45)){m.s='in';addLog(m.n+' back in')}
  });
  Object.entries(S.post).forEach(([pid,p])=>{const age=t-p.at;
    S.pull.forEach(x=>{if(x.pid==pid&&!x.ok&&age>sec(7)){x.ok=1;x.by=x.sp}});
    demoPrep(p,t,sec,15,p.at-sec(66));if(age>sec(45))droveOff(+pid,first(p.sp))});
  if(Math.random()<.008*sp&&!S.alerts.some(a=>!a.ok)){const b=S.m.filter(m=>m.line.length);if(b.length){const m=rnd(b);S.alerts.push({mgr:m.n,at:t});addLog(m.n+' asked for the desk')}}
  S.alerts.forEach(a=>{if(!a.ok&&t-a.at>sec(9))a.ok=1});S.alerts=S.alerts.filter(a=>t-a.at<sec(22));
  if(!(S.msgs||[]).some(m=>m.demo)){if(!S.msgs)S.msgs=[];const e=endOfDay(t);S.msgs.push(
    {id:'demospiff',demo:1,t:'spiff',title:'Any be-back delivered today',amt:'$100',txt:'Paid on funding',to:{board:1,tab:1},pin:1,by:rnd(S.d).n,at:t,end:e},
    {id:'demomsg',demo:1,t:'msg',txt:'All hands on the floor by 9 Saturday',to:{board:1,mgr:1,tab:1},pin:1,by:'Management',at:t,end:e},
    {id:'demotv',demo:1,t:'msg',txt:'Fresh coffee and snacks in the lounge',to:{tv:1},pin:0,by:'Management',at:t,end:e})}
  D.hb=t;
}
function demoTick(){ // only the screen that started it drives it (never during the guided tour). It checks on a scratch copy first and only saves when something changed.
  if(!demoOn()||S.demo.tour||S.demo.by!==myId||pend.length>2)return;
  const keep=S,before=JSON.stringify(S);let changed=false;
  try{S=JSON.parse(before);demoStep();delete S.demo.hb;const a=JSON.stringify(S);S=JSON.parse(before);delete S.demo.hb;changed=a!==JSON.stringify(S)}catch(e){console.error(e)}finally{S=keep}
  if(changed||now()-(S.demo.hb||0)>8000)act(demoStep);
}
