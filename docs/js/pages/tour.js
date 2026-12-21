/* ===== GUIDED TOUR: one customer, hello to drive-off, every screen explained in order =====
   Runs on a pretend copy of the board (the demo engine sets the real board aside and puts it back when the tour ends).
   Each step shows the real screen in a device frame, taps it like a person would, points at what matters and says why.
   Every step's changes to the board are written as functions (m), so Back, chapters and Restart rebuild the same story exactly. */
'use strict';
const T={on:false,k:0,applied:0,base:null,X:{},token:0,auto:false,quick:false,voice:false,frames:{},cur:null,busy:false,prev:null};
const TKEY='impex-tour';
const wait=ms=>{const tk=T.token;return new Promise((res,rej)=>setTimeout(()=>tk===T.token?res():rej('stop'),T.quick?ms*.45:ms))};
const cast=()=>{const sp=S.sp.find(x=>x.n==='Andrew Randall')||S.sp[0]||{n:'Salesperson'},dm=S.d[0]||{n:'Desk',t:'A'};return {SP:sp.n,DM:dm.n,DMT:dm.t}};

/* ---------- screens: page, device, native size ---------- */
const SCR={
 tablet:{u:'guests.html#tour',dev:'tablet',w:820,h:1180,who:'Salesperson · tablet'},
 hiphone:{u:()=>'hi.html#t=tourmarialopez01'+(WEB?'&u='+encodeURIComponent(WEB.u):''),dev:'phone',w:420,h:860,who:'Maria’s own phone'},
 nums:{u:'guests.html#numbers/tour',dev:'tablet',w:820,h:1180,who:'Salesperson · tablet · My numbers'},
 desk:{u:'desk.html#tour',dev:'laptop',w:1440,h:960,who:'Desk manager · computer'},
 tv:{u:'tv.html#full/tour',dev:'tv',w:1280,h:720,who:'Customer TV · lobby'},
 board:{u:'board.html#full/tour',dev:'tv',w:1600,h:900,who:'Sales board · on the floor'},
 mgr:{u:()=>'manager.html#'+(T.X.FM+1)+'/tour',dev:'phone',w:420,h:860,who:'Finance manager · phone'},
 sales:{u:'sales.html#tour',dev:'phone',w:420,h:860,who:'Salesperson · Deliveries'},
 gm:{u:'gm.html#tour',dev:'laptop',w:1440,h:960,who:'GM and managers · computer'},
 admin:{u:'admin.html#tour',dev:'laptop',w:1440,h:960,who:'Admin · computer'}};

/* ---------- the story ---------- */
const QUICK='Saw the RAV4 on Facebook, trading a 2016 Civic 98k miles owes 6k, wants around $420/mo, wife decides too, warm';
const G=()=>S.g[T.X.G];
const stampStep=(g,k)=>{if(!g.ts)g.ts={};if(!g.ts[k])g.ts[k]=now();const kind=VSTEP[k].kind;if(kind){g.ask={s:k,at:now(),ok:0,by:''};g.calls=(g.calls||0)+1;addLog(`${first(g.sp)} ${kind===2?'has '+short(gName(g))+' ready for finance':'called the desk: '+VSTEP[k].l+' with '+short(gName(g))}`)}g.up=now();gHeat(g);g.vs=gVs(g)};
const setF=(g,o)=>{if(!g.f)g.f={};Object.assign(g.f,o);g.up=now();gHeat(g)};
const STEPS=[
 {ch:'Hello',t:'One customer, start to finish',scr:'tv',
  d:'We’ll follow one customer, Maria Lopez, from the moment she walks in until she drives off. Every screen she touches and every person who helps her, in order.',
  y:'Showroom OS connects the salesperson, the desk, finance, the delivery crew and the customer through one record. Nobody types anything twice, and everyone sees the same thing at the same time.',
  async play(c){c.say('This is the lobby TV, between customers. It only ever shows friendly things: who’s up, celebrations and the review QR. No prices and no wait times, ever.');await wait(2500)}},
 {ch:'Hello',t:'Maria walks in',scr:'tablet',
  d:()=>`Maria is an internet lead with an appointment: she messaged about a RAV4. ${T.X.SP} starts her visit (or sends her over from DriveCentric with the DC Dialer, which also brings how many texts, calls and replies she’s had, counts only). Every guest is a Fresh up, Internet lead, Phone up or Be-back. Phone and email stay in DriveCentric.`,
  y:'Starting the guest takes seconds, so salespeople actually do it, and the desk knows someone is on the lot from the first hello.',
  m:[S0=>{const {SP}=T.X,t=now(),id=S.gseq++;T.X.G=id;const g=S.g[id]={id,mt:'tourmarialopez01',fn:'Maria',ln:'Lopez',sp:SP,src:'internet',why:'',sk:'',temp:'warm',notes:[{t,x:QUICK}],step:0,ts:{0:t},tx:{},f:{},st:'lot',left:'',at:t,up:t,ask:null,calls:0,tp:{c:1,t:4,e:1,r:3,a:1,v:0,age:3,last:0},ex:t+3*60000};
    const U=qParse(QUICK);delete U.name;qApply(g,U);if(T.X.car)g.sk=T.X.car.sk;else if(!g.f.ymm)g.f.ymm='2025 Toyota RAV4 LE';gHeat(g);addLog(`${first(SP)} greeted Maria L. · Internet lead`)}],
  async play(c){await c.show('tablet');await c.tap('[data-new]','Tap + New guest',true);await c.type('#gfn','Maria');await c.type('#gln','Lopez');await c.tap('[data-nsrc="internet"]','Internet lead: she messaged about the RAV4 online',true);
    c.say('Quick fill: say or type everything she said in one sentence. The sheet sorts it into the right questions.');await c.type('#gqf0',QUICK,18);await c.spot('#gqf0','Quick fill',1800);
    await c.tap('#gnf .go','Start the visit');c.commit();c.fx(`gNew=false;gSel=${T.X.G};gOpenSec.clear();gOpenSec.add('why');$('gbody').dataset.h='';render()`);await wait(900);
    await c.spot('.gtop','Her visit is live. The desk can already see her.',2600)}},
 {ch:'Hello',t:'A coach in their pocket',scr:'tablet',
  d:'The Next move card always shows the one thing to do now, the exact words to say, and why it works. It changes as the visit moves.',
  y:'New salespeople sound like veterans, and veterans stop skipping steps. The coach never pushes: every line is low pressure, on purpose.',
  async play(c){await c.show('tablet');await c.spot('.coach2','Next move: what to say, and why it works',3600);
    await c.spot('.ring3d','Visit score: the 11 things every good visit covers. Tiles flip up as they’re done.',3600);
    await c.spot('.heat','Heat: the salesperson’s read, moved by what actually happens',3000)}},
 {ch:'Hello',t:'Say it once, tap what’s missing',scr:'tablet',
  d:'The sheet isn’t a form to live in. Type or dictate what she says into one box: it fills the right answers and goes to the desk. Then Still need shows the two or three answers that matter most that are still blank, one tap each. Everything else waits below.',
  y:'This is the ammo. The desk knows what she wants before they walk over, and every answer feeds the coach and the grade. Less typing means it actually gets used.',
  m:[S0=>{const g=G();setF(g,{saw:'The RAV4 on Facebook Marketplace',use:'Her commute and two kids',kind:['SUV'],for:['Commute','Family / kids'],must:['AWD / 4x4','CarPlay / tech'],tf:'This week'});g.notes.push({t:now(),x:'Her commute and two kids, needs AWD and CarPlay, buying this week'});g.ts.needs=now()},
     S0=>{setF(G(),{here:['Saw a car online']})}],
  async play(c){await c.show('tablet');c.fx(`gOpenSec.clear();$('gbody').dataset.h='';render()`);await wait(500);
    await c.spot('.sayit','What did they say? One box, typed or dictated',2400);await c.type('#gsay','Her commute and two kids, needs AWD and CarPlay, buying this week',20,true);
    await c.tap('[data-say]','Send: fills the sheet and goes to the desk');c.commit();c.fx(`const t=$('gsay');if(t)t.value='';document.activeElement&&document.activeElement.blur();$('gbody').dataset.h='';render()`);await wait(800);
    await c.spot('.fast','Still need: the few answers that matter most, one tap each',2800);await c.tap('.fast [data-ch="here"][data-cv="Saw a car online"]','She saw it online');c.commit();
    c.fx(`$('gbody').dataset.h='';render()`);await wait(700);await c.spot('.ring3d','The score climbs as she answers',2200)}},
 {ch:'Hello',t:'Her phone, while you get the car',scr:'hiphone',
  d:()=>`${first(T.X.SP)} shows Maria a QR code. On her own phone she taps what she’s looking for, grades her own trade, and can start the credit application. Her answers land on the tablet and the desk card.`,
  y:'Customers stay engaged instead of waiting, and a trade the customer graded themselves makes the appraisal conversation fair and easy. Only her first name is ever on that page.',
  m:[S0=>{const g=G();setF(g,{hastrade:'Yes',tymm:'2016 Honda Civic',tmi:'98,000',tg:{ext:4,int:4,tires:3,lights:'None',acc:'None',smoke:'Neither',keys:'2 or more',note:'New brakes last spring',by:'guest',at:now()}});
    g.cf={tg:g.f.tg,tmi:'98,000',must:g.f.must};g.cfAt=now();g.notes.push({t:now(),x:'Filled in her own answers on her phone'})}],
  async play(c){await c.show('tablet');c.fx(`$('gbody').dataset.h='';render()`);await wait(400);await c.spot('.phc','One QR, just for this visit',2600);
    await c.show('hiphone');await wait(600);await c.spot('.hcard','Maria’s own phone: “Hi Maria!”',2400);await c.tap('[data-k="must"][data-v="Leather"]','She adds a must-have',true);
    c.fx(`card=1;draw()`);await wait(700);await c.spot('.hcard h1','Grade your trade',1800);
    for(const [k,v] of [['tg.ext','4'],['tg.int','4'],['tg.tires','3']]){await c.tap(`[data-k="${k}"][data-v="${v}"]`,'',true);await wait(250)}
    await c.spot('.hgr','Her grade, live',2200);await c.tap('[data-k="tg.acc"][data-v="None"]','No accidents',true);
    c.commit();c.fx(`done=true;draw()`);await wait(900);await c.spot('.hdone','Sent to Andrew',1800);
    await c.show('tablet');c.fx(`gOpenSec.add('trade');$('gbody').dataset.h='';render()`);await wait(600);await c.spot('.tgc','Her grade, on the tablet',2800)}},
 {ch:'The desk',t:'The desk sees her right away',scr:'desk',
  d:()=>`${T.X.DM}, the desk manager, sees a card for Maria the moment she’s started: why she’s here, the car, what’s happening and what she’s saying.`,
  y:'Managers get involved earlier and smarter. Cards that need a manager lift to the top on their own: long waits, cooling off, open objections and T.O.s.',
  async play(c){await c.show('desk');await c.spot(`[data-k="t${T.X.G}"]`,'Maria’s card, live from the tablet',3000);
    await c.spot(`[data-k="t${T.X.G}"] .dk3`,'Here for · Car · Doing · Saying',3200);
    await c.spot(`[data-k="t${T.X.G}"] .dka`,'One tap rings the salesperson’s tablet',3000)}},
 {ch:'The desk',t:'Test drive',scr:'tablet',
  d:'The visit is a road. Each tap moves the car one stop. During the test drive a live timer runs, and the desk sees it too.',
  y:'Guests who drive buy far more often, so the coach pushes for the drive. Timing every stop shows where visits really stall.',
  m:[S0=>{stampStep(G(),'pick')},S0=>{stampStep(G(),'drive')},S0=>{shiftPast(14*60000)},S0=>{const g=G();g.tx.tdBack=now();g.up=now();gHeat(g)}],
  async play(c){await c.show('tablet');await c.tap('.gnext [data-step="pick"]','Car picked');c.commit();await wait(900);
    await c.tap('.gnext [data-step="drive"]','Test drive · now');c.commit();await wait(900);await c.spot('.road3d','The car moves down the road',2400);
    await c.later(14,'Maria is out on the drive');c.commit();await wait(900);await c.spot('.wbtn','Live timer: 14 minutes on the drive',2600);
    await c.tap('.wbtn','Back from the drive');c.commit();await wait(800)}},
 {ch:'The desk',t:'The trade walk calls the desk',scr:'tablet',
  d:()=>`${T.X.SP} logs her trade, then taps Trade to appraisal. That one tap calls the desk, so ${first(T.X.SP)} can stay with Maria instead of walking to the tower.`,
  y:'Keeping the salesperson with the customer is the whole point. The desk answers from their screen and the tablet shows who’s coming.',
  m:[S0=>{setF(G(),{hastrade:'Yes',tymm:'2016 Honda Civic',tmi:'98,000',cond:'Good',owe:'Still owe',oweamt:'$6,000',twant:'$9,000'})},S0=>{stampStep(G(),'trade')},
     S0=>{const g=G();gAnswer(g,T.X.DM);addLog(`${T.X.DM} heading to Maria L. · Trade to appraisal`)},S0=>{shiftPast(9*60000)},S0=>{const g=G();g.tx.apBack=now();g.up=now();gHeat(g)}],
  async play(c){await c.show('tablet');c.fx(`gOpenSec.add('trade');$('gbody').dataset.h='';render()`);await wait(500);
    await c.spot('[data-sec="trade"]','Trade: what it is, what she owes, and what she thinks it’s worth',2600);c.commit();await wait(600);
    await c.tap('.gnext [data-step="trade"]','Trade to appraisal · calls the desk');c.commit();await wait(900);await c.spot('.gban','The desk has been called',2200);
    await c.show('desk');await c.spot(`[data-k="t${T.X.G}"]`,'The card pulses on the desk',2000);await c.tap(`[data-k="t${T.X.G}"] .gack`,'On my way');c.commit();await wait(900);
    await c.show('tablet');await c.spot('.gban','The tablet shows who’s coming',2600);
    await c.later(9,'The appraisal comes back');c.commit();await c.tap('.wbtn','Appraisal back');c.commit();await wait(700)}},
 {ch:'The desk',t:'Money, decision and the objection',scr:'tablet',
  d:'Payment range, down payment, who else decides and whether they’re here, and the objection in her exact words. The coach answers the objection with a talk track.',
  y:'“Talk to my husband” and “payment’s too high” stop being surprises at the end. The coach suggests a FaceTime with the other decision-maker before it becomes a be-back.',
  m:[S0=>{setF(G(),{pay:'Finance',mor:'$400–500',mo:'$420',down:'$2,000',credit:'Good',who:'Spouse / partner',whohere:'On FaceTime / phone',today:'Yes',objs:['Payment'],objx:'“Can we get it closer to 400?”'});G().temp='hot';gHeat(G())}],
  async play(c){await c.show('tablet');c.fx(`gOpenSec.add('money');gOpenSec.add('people');gOpenSec.add('obj');$('gbody').dataset.h='';render()`);await wait(500);
    await c.spot('[data-sec="money"]','Money: comfortable payment, not sticker price',2400);c.commit();c.fx(`$('gbody').dataset.h='';render()`);await wait(700);
    await c.spot('[data-sec="people"]','Her husband decides too, and he’s on FaceTime',2600);
    await c.spot('[data-sec="obj"] .tip2','The talk track for “payment”',3200);await c.spot('.tsw','Now she’s hot',2000)}},
 {ch:'The desk',t:'Numbers to the desk',scr:'tablet',
  d:()=>`${first(T.X.SP)} taps Numbers to desk. The desk is called again, and a timer runs until the first pencil comes back. Over 10 minutes, it turns red and the coach says to check in.`,
  y:'Desk waits are where customers walk. Now they’re timed, visible and coached, and the GM view shows the average for the day.',
  m:[S0=>{stampStep(G(),'nums')},S0=>{const g=G();gAnswer(g,T.X.DM);g.dk={a:'nums',by:T.X.DM,at:now()};addLog(`${T.X.DM} → Maria L.: Send numbers`)},S0=>{shiftPast(7*60000)},S0=>{const g=G();g.tx.pencil=now();g.dk=null;g.up=now();gHeat(g)}],
  async play(c){await c.show('tablet');await c.tap('.gnext [data-step="nums"]','Numbers to desk · calls the desk');c.commit();await wait(800);
    await c.show('desk');await c.tap(`[data-k="t${T.X.G}"] .gack`,'Desk answers');c.commit();await wait(900);
    await c.later(7,'The first pencil comes back');c.commit();await c.show('tablet');await c.spot('.wbtn','Waiting on numbers: 7 minutes',2200);await c.tap('.wbtn','Numbers back');c.commit();await wait(700)}},
 {ch:'Finance',t:'She says yes',scr:'tablet',
  d:()=>`${first(T.X.SP)} taps Said yes. On the desk, Maria’s card turns into a Send to finance button that fills in the form for ${T.X.DM}.`,
  y:'No re-typing between the lot and finance: name, salesperson and car carry over. The guest and the deal stay linked all the way to drive-off.',
  m:[S0=>{stampStep(G(),YES)},S0=>{const {SP,DM,DMT}=T.X,v=T.X.car,g=G();const d={gid:g.id,cu:'Maria Lopez',sm:DM,team:DMT,sp:SP,sp2:'',sk:v?v.sk:'DEMO1',v:v?vtxt(v):'2025 Toyota RAV4 LE · Gray',vn:v?[v.y,v.mk,v.md].filter(Boolean).join(' '):'2025 Toyota RAV4',t:'finance',hide:false,dl:'lot',req:-1,id:S.seq++};
    d.ck={};d.ko=defOwners(d);T.X.D=d.id;const i=assign(d);T.X.FM=i<0?0:i;if(i>=0)guestSent(S.deals[d.id])}],
  async play(c){await c.show('tablet');await c.tap(`.gnext [data-step="${YES}"]`,'Said yes');c.commit();await wait(900);
    await c.show('desk');await c.tap(`[data-k="t${T.X.G}"] .gfin`,'Send to finance',true);await wait(500);
    await c.tap('#seg [data-t="finance"]','Finance deal',true);await c.spot('#goes','The rotation shows who gets it, before you send',3000);
    await c.tap('#f .go','Send to finance');c.commit();c.fx(`$('cu').value='';$('sk').value='';gPending=0;type='';document.querySelectorAll('#seg button').forEach(x=>x.setAttribute('aria-pressed','false'));render()`);await wait(900);
    await c.spot('#floor','Maria is now with finance',2400)}},
 {ch:'Finance',t:'Every screen celebrates the yes',scr:'board',
  d:()=>`The moment Maria says yes, every screen celebrates at the same time, each in its own way: SAID YES on the sales board, a big “Maria said YES!” on ${first(T.X.SP)}’s phone and tablet, a banner on everyone else’s, a heads-up for finance, and “Great choice!” for Maria on the lobby TV.`,
  y:'The whole floor feels every deal, not just the person who closed it. Screens wait a few seconds so they all hit together instead of one by one.',
  async play(c){const car=T.X.car?T.X.car.md:'RAV4',sp=T.X.SP;await c.show('board');c.fx(`fxQ=[];fxNow=null;playParts({k:'yes',sp:${JSON.stringify(sp)},c:'Maria',car:${JSON.stringify(car)}},[['yes',6000]],S.fx||'full')`);await wait(5600);
    await c.show('tv');c.fx(`fxQ=[];fxCur=null;fxQ.push({k:'accept',name:'Maria',model:${JSON.stringify(car)},car:true,ms:6000});tv()`);await wait(5200)}},
 {ch:'Finance',t:'Fair rotation for finance',scr:'desk',
  d:()=>`Maria went to ${S.m[T.X.FM]?S.m[T.X.FM].n:'the next finance manager'} because it was their turn for a finance deal. Cash and finance rotate separately, so every finance manager gets an equal share of both.`,
  y:'If the desk sends one out of turn (a customer asks for someone), it’s logged and evened out automatically. Lunch and shifts are handled too. No more arguments about who got what.',
  async play(c){await c.show('desk');await c.spot('#upnext','Up next for cash and for finance',3000);await c.spot('#even','Today’s count: everyone stays even',3000)}},
 {ch:'Finance',t:'The lobby TV keeps her posted',scr:'tv',
  d:()=>`The lobby TV puts Maria in the spotlight: who she’s with, which office, and her car getting washed and gassed. Customers never see wait times, prices or the word “approved”.`,
  y:'Customers feel looked after while they wait, instead of forgotten. Wording stays gentle so no one is embarrassed.',
  async play(c){await c.show('tv');c.say('Her name, her finance manager and office, and her car being prepped, in big friendly type.');await wait(4200)}},
 {ch:'Finance',t:'The finance manager’s phone',scr:'mgr',
  d:()=>`${S.m[T.X.FM]?S.m[T.X.FM].n:'The finance manager'}’s phone rang the moment the desk sent her. Signed puts a signature across every screen. Deal done starts the build-up: “Gong time!” on ${first(T.X.SP)}’s phone and “Congratulations, Maria! Time to ring the gong” on the lobby TV.`,
  y:'Two taps from finance move the whole floor: the TV, the salesperson’s delivery checklist, the sales board and the reports. The build-up makes the gong the moment everyone waits for.',
  m:[S0=>{shiftPast(30*60000)},S0=>{const d=S.deals[T.X.D];if(d){d.startAt=d.startAt||now();d.sg=now();d.sgv=1;addLog(`Maria L. signed with ${S.m[T.X.FM].n}`);cheer('signed',{did:T.X.D,sp:d.sp,c:'Maria',name:'Maria L.',mgr:S.m[T.X.FM].n})}},S0=>{if(S.deals[T.X.D])done(T.X.FM,T.X.D)}],
  async play(c){await c.show('mgr');await c.spot('.mph, main, body','Maria is up now on this phone',2200);await c.later(30,'Paperwork with finance');c.commit();
    await c.tap('[data-a="sign"]','Signed');c.commit();await wait(900);await c.tap('[data-a="done"]','Deal done (tap twice to be sure)');c.commit();await wait(900);
    const car=T.X.car?T.X.car.md:'RAV4';await c.show('tv');c.fx(`fxQ=[];fxCur=null;fxQ.push({k:'gongup',name:'Maria L.',car:${JSON.stringify(car)},ms:6000});tv()`);await wait(5200)}},
 {ch:'Delivery',t:'Time to ring the gong',scr:'sales',
  d:()=>`${first(T.X.SP)}’s phone says Gong time, with a Ring the gong button, and the Deliveries list shows pull the car up for Maria. Maria rings the real gong on her way out; ${first(T.X.SP)} taps it so every screen rings with her. In Admin you choose who rings it: the salesperson, the board after 3 minutes, or finance’s Deal done.`,
  y:'The store already has a real gong. Now the floor screens ring with it, so every delivery gets its moment and everyone sees who’s climbing.',
  async play(c){await c.show('sales');await c.spot('.pullc','Pull the car up for Maria',2600);await c.spot('.gongbtn','Maria rings the gong: tap when she does',2600)}},
 {ch:'Delivery',t:'The gong',scr:'board',
  d:()=>`The gong rings on every screen at the same moment: the sales board swings it with Maria’s name stamped in (it’s her moment; ${first(T.X.SP)} gets credit underneath), every phone and tablet rings, and the lobby TV congratulates Maria. The units and the climb come when she drives off.`,
  y:'Recognition in front of the whole floor, the second it happens. Perfect visits, first delivery of the day and be-backs turned into sales get their own moments too.',
  m:[S0=>{const id=Object.keys(S.gq).find(k=>S.gq[k].sp===T.X.SP)||String(T.X.D);ringGong(id,T.X.SP)}],
  async play(c){await c.show('board');c.fx(`fxQ=[];fxNow=null;fxEnd=0;$('bX')&&($('bX').innerHTML='')`);await wait(800);c.commit();c.say('The gong rings on every screen at the same moment.');await wait(10500)}},
 {ch:'Delivery',t:'The delivery checklist',scr:'sales',
  d:'Cleanup, gas, two keys, plates, insurance binder, pairing her phone. The salesperson (or a split partner, or the porter) checks each one off, and finance can see it from their office screen.',
  y:'No more “who gassed it?”. Nothing gets missed at delivery, which is the moment customers remember most.',
  m:CAR.map(k=>S0=>{const p=S.post[T.X.D];if(p){const g=ckGet(p);g.cd[k]=1;ckPut(p,g)}}).concat([S0=>{S.pull.forEach(x=>{if(x.pid===T.X.D){x.ok=1;x.by=x.by||T.X.SP}})}]),
  async play(c){await c.show('sales');for(const k of CAR){await c.tap(`[data-t="${k}"]`,CKI[k].l);c.commit();await wait(350)}
    c.commit();await wait(600);await c.spot('.ctabs, main','The car is ready',2000)}},
 {ch:'Delivery',t:'Her moment on the TV',scr:'tv',
  d:'The lobby TV celebrates Maria and her new car, then shows the store’s Google review QR code.',
  y:'Other customers waiting in the lobby see people driving home happy. And reviews are asked for at the happiest moment.',
  async play(c){await c.show('tv');await wait(400);c.fx(`fxQ=[];fxCur=null;if(S.celeb)fxQ.push({k:'celeb',c:S.celeb,ms:15000});tv()`);c.say('Keys in hand.');await wait(8000)}},
 {ch:'Delivery',t:'She drives off',scr:'sales',
  d:()=>`${first(T.X.SP)} taps Delivered. That’s when the delivery counts: ${first(T.X.SP)}’s phone shows the new total, the climb and the shout-outs, and anyone who just got passed hears about it on their own phone.`,
  y:'The Guests tab in the Google Sheet gets one row per visit with every answer, so the store can study what works.',
  m:[S0=>{droveOff(T.X.D,T.X.SP)}],
  async play(c){await c.show('sales');await c.tap('[data-dv]','Delivered · they drove off');await c.tap('[data-dv]','Tap again to confirm');c.commit();await wait(1200);await c.spot('#cheer .chc, body','Units, the climb and the shout-outs, on their own phone',3400)}},
 {ch:'Delivery',t:'The climb on the sales board',scr:'board',
  d:()=>`On the sales board, ${first(T.X.SP)}’s units roll up, the row climbs past everyone it passed, and the shout-outs land: 🎯 Closed it solo (no manager T.O. needed), 🤝 Team save (a not-yet the T.O. turned into a yes), 📋 Worked the plan (a B-or-better visit), 🔥 heating up and streaks.`,
  y:'Recognition goes to the right things: closers, people who use the desk well, and people who follow the process and get results. The Closers tab ranks all three for the month.',
  async play(c){await c.show('board');c.fx(`const e=S.ev.filter(x=>x.k==='off').pop();if(e){fxQ=[];fxNow=null;playParts(e,[['off',10500]],S.fx||'full')}`);await wait(10000);
    c.fx(`$('bX')&&($('bX').innerHTML='');fxNow=null;hudTab=1;hudT=0;board()`);await wait(600);await c.spot('.cls','Closers · Team saves · Working the plan',3600)}},
 {ch:'Learning',t:'Visit replay',scr:'tablet',
  d:'After every guest, the whole visit is graded, start to finish: the texts and calls before she came in, the appointment, every touch on the lot, the desk calls, the pencils, the T.O., and how it ended. The coach ties each miss to what this salesperson’s own month shows works.',
  y:'Coaching about real things: “when you get the test drive, 71% of your guests go to finance; when you don’t, 18%.” It takes ten seconds and it’s private.',
  async play(c){await c.show('tablet');c.fx(`gRP=${T.X.G};$('grp').dataset.h='';render()`);await wait(1600);await c.spot('.rptop','The grade, by part of the visit',2800);
    await c.spot('.gcoach, .hand','Your coach: the misses that matter, with your own numbers',3000);
    const down=c.q('.pcard.down');if(down){await c.tap('.pcard.down','Tap a missed point for what to say',true);await wait(1600)}
    await c.spot('.gjour','Start to finish: before she came, on the lot, the desk, how it ended',3200)}},
 {ch:'Learning',t:'My numbers',scr:'nums',
  d:()=>`${first(T.X.SP)}’s own month: their habits against the store, what works for their guests, and which objections beat them. Only they and their managers can see it.`,
  y:'Salespeople can actually learn from their own visits, privately, with numbers instead of opinions.',
  async play(c){await c.show('nums');await c.spot('.ntiles','Their month at a glance',2400);await c.spot('.ins','Plain-English lessons from their own visits',3600);await c.spot('.nums .card:nth-of-type(1), .hab','Every habit: yellow is them, the line is the store',3600)}},
 {ch:'Learning',t:'Coaching for managers',scr:'gm',
  d:'The GM view shows the whole floor live, what’s stuck, and a Coaching table: every salesperson’s habits this month, with anyone 10 points under the store in red.',
  y:'One-on-ones get specific: “you ask about the trade on 52% of visits, the store does 80%”.',
  async play(c){await c.show('gm');await c.spot('.kpis','The floor right now',2400);c.fx(`gmCoachOpen=true;const d=document.querySelector('.gmc');if(d)d.open=true`);await wait(600);await c.spot('.gmc','Coaching: every salesperson against the store',4000)}},
 {ch:'Running it',t:'Post to the floor',scr:'desk',
  d:()=>`${first(T.X.DM)} on the desk (or anyone in Admin) can post to any screen: a message or a spiff, shown on the sales board, the customer TV, the managers’ screens or the salespeople’s tablets. Pin it, and pick how long it lasts.`,
  y:'Management talks to the whole floor in ten seconds, without a group text, and it shows exactly where it should. Customer TV posts are for customers, so pay and spiffs stay off it.',
  async play(c){await c.show('desk');c.fx(`const d=$('dmsg');if(d){d.open=true;d.scrollIntoView({block:'center'})}`);await wait(700);
    await c.tap('#dmsgb [data-mk="spiff"]','Spiff',true);c.fx(`const f=document.querySelector('#dmsgb .msgf');f.querySelector('#mst').value='Any be-back delivered today';f.querySelector('#msa').value='$100';f.querySelector('#msx').value='Paid on funding'`);await wait(900);
    await c.tap('#dmsgb [data-mt="tab"]','Also on the salespeople’s tablets',true);await c.spot('#dmsgb #mpin','Spiffs pin to the sales board',2200);await c.spot('#dmsgb [data-me]','Today, until a date, or until removed',2200);await c.spot('#dmsgb #mpost','Post it',1800)}},
 {ch:'Running it',t:'Pinned on the sales board',scr:'board',
  d:'The spiff drops onto the sales board once, full screen, then stays pinned in From management until it ends. It also sits at the top of every salesperson’s tablet. A message to the lobby TV slides in for customers, then rides the ticker.',
  y:'Everyone on the floor knows what’s paying today, and nobody can say they didn’t hear about it.',
  m:[S0=>{if(!S.msgs)S.msgs=[];S.msgs.push({id:'tourspiff',t:'spiff',txt:'Paid on funding',title:'Any be-back delivered today',amt:'$100',to:{board:1,tab:1},pin:1,by:T.X.DM,at:now(),end:endOfDay(now())})}],
  async play(c){await c.show('board');await wait(900);c.commit();c.say('New spiff on the board.');await wait(8200);await c.spot('.pinp','Pinned until it ends',3000)}},
 {ch:'Running it',t:'Set it up your way',scr:'admin',
  d:'Admin holds the salespeople and their teams (change them any time), finance and desk managers, hours, the gong setting, and an animation setting for slow smart TVs.',
  y:'The store runs it, not IT. Everything lives in a Google Sheet the store owns.',
  async play(c){await c.show('admin');await c.spot('#gong','Who rings the gong',2600);await c.spot('#fx','Light animations for slow TVs',2200);c.fx(`document.querySelectorAll('details.card').forEach(d=>{if(/Salespeople/.test(d.textContent))d.open=true})`);await wait(400);await c.spot('[data-spt="0"]','Teams: change any time',2600)}},
 {ch:'Running it',t:'That’s the whole floor',scr:'board',
  d:'One customer, every screen, every person, one record. Start Showtime to put the whole floor on screen at once with a busy pretend store.',
  y:'Showroom OS is an AKRD product, designed and built by AK Randall Digital.',
  async play(c){await c.show('board');c.say('Thanks for taking the tour.');await wait(2000)}}];

/* move every time on the board into the past, so the story can jump ahead ("14 minutes later") on any screen */
function shiftPast(ms){
  const m=v=>typeof v==='number'&&v>1e12?v-ms:v;
  Object.values(S.g).forEach(g=>{['at','up','end','ex','yv'].forEach(k=>g[k]=m(g[k]));['ts','tx'].forEach(k=>{if(g[k])for(const x in g[k])g[k][x]=m(g[k][x])});
    if(g.ask)g.ask.at=m(g.ask.at);if(g.dk)g.dk.at=m(g.dk.at);(g.notes||[]).forEach(n=>n.t=m(n.t));(g.hh||[]).forEach(h=>h[0]=m(h[0]))});
  Object.values(S.deals).forEach(d=>['at','startAt','sg','ga'].forEach(k=>d[k]=m(d[k])));
  Object.values(S.post).forEach(d=>['at','sent','st','sg','ga'].forEach(k=>d[k]=m(d[k])));
  S.pull.forEach(p=>p.at=m(p.at));S.td.forEach(x=>x.a=m(x.a));Object.values(S.gq).forEach(q=>q.at=m(q.at));if(S.call)S.call.at=m(S.call.at)}

/* seeded month of visits, so My numbers and Coaching have something to teach from (the tour's pretend store only) */
function seedLearning(){const mk=S.mon||dayKey(now()).slice(0,7),{SP}=T.X;
  S.sp.forEach((x,k)=>{const h=n=>hsh(k*31+n)/997,v=8+Math.floor(h(1)*18),me=x.n===SP,m=lrBlank();m.v=v;
    const base=[.98,.9,.72,.85,.62,.78,.7,.6,.66,.8,.55];
    m.ck={};CHK.forEach((c,j)=>m.ck[c.id]=Math.round(v*Math.max(.15,Math.min(1,base[j]+(h(j+5)-.5)*.35+(me?[0,0,-.32,0,.25,0,0,0,-.3,0,0][j]:0)))));
    m.sc=Object.values(m.ck).reduce((a,c)=>a+c,0);m.fin=Math.round(v*(.32+h(30)*.25));m.sold=Math.round(m.fin*.78);m.pf=Math.floor(h(31)*3);m.lot=v*(70+Math.floor(h(32)*40));m.dn=v;m.dw=v*(5+h(33)*8)*60000;
    const dy=Math.round(v*(me?.8:.6)),dyf=Math.round(dy*.6);m.dr={y:[dy,dyf],n:[v-dy,Math.max(0,m.fin-dyf)]};
    m.src={walk:[Math.round(v*.6),Math.round(m.fin*.55)],back:[Math.round(v*.2),Math.round(m.fin*.35)],phone:[v-Math.round(v*.6)-Math.round(v*.2),Math.max(0,m.fin-Math.round(m.fin*.55)-Math.round(m.fin*.35))]};
    m.ob={'Payment':[4,2],'Trade value':[3,me?0:2],'Need to think':[3,1]};m.tp={hot:[Math.round(v*.3),Math.round(v*.3*.7)],warm:[Math.round(v*.5),Math.round(v*.5*.35)],cold:[v-Math.round(v*.3)-Math.round(v*.5),0]};
    m.why={'Saw a car online':[Math.round(v*.5),Math.round(m.fin*.6)],'A car on the lot':[Math.round(v*.3),Math.round(m.fin*.3)]};
    m.gn=v;m.gr=v*Math.round(70+h(40)*22+(me?6:0));
    const bh=(id,use,w,wo)=>{const a=Math.round(v*use);m.bh=m.bh||{};m.bh[id]=[a,Math.round(a*w),v-a,Math.round((v-a)*wo)]};
    bh('drive',me?.55:.7,.62,.18);bh('to',me?.5:.75,.55,.2);bh('self',me?.4:.5,.58,.3);bh('appt',.5,.6,.32);bh('fast',.7,.5,.28);
    x.so=Math.min(x.u,Math.round(x.u*(.3+h(41)*.4)));x.sv=Math.min(x.u-x.so,Math.round(x.u*h(42)*.3));x.pl=Math.min(x.u,Math.round(x.u*(.35+h(43)*.4)));
    S.lr[x.n]={mk,m}})}

/* ---------- start, rebuild, end ---------- */
function tourStart(){const keepP={spme:P.spme,me:P.me};try{sessionStorage.setItem(TKEY+'-p',JSON.stringify(keepP))}catch(e){}
  act(()=>{demoStart(1);S.demo.tour=1;S.gong='tap';if(S.fx==='off')S.fx='full';S.m.forEach(m=>{m.s='in';m.flash=0});S.wk[6]=2;S.ev=[];S.gq={};
    T.X={...cast(),car:INV.find(v=>/rav4/i.test(v.md))||INV.find(v=>/suv|rav|cr-v|rogue|equinox/i.test(v.md))||INV[0]||null};seedLearning();
    S.demo.tx=T.X});
  T.base=JSON.stringify(S);T.on=true;T.applied=0;P.spme=T.X.SP;saveP();save();}
function save(){try{sessionStorage.setItem(TKEY,JSON.stringify({k:T.k,base:T.base,X:T.X,quick:T.quick,voice:T.voice}))}catch(e){}}
function restore(){try{const o=JSON.parse(sessionStorage.getItem(TKEY));if(o&&o.base&&demoOn()&&S.demo.tour){Object.assign(T,{k:o.k,base:o.base,X:o.X,quick:o.quick,voice:o.voice,on:true,applied:-1});return true}}catch(e){}return false}
function rebuild(k){act(()=>{S=migrate(JSON.parse(T.base));for(let j=0;j<k;j++)(STEPS[j].m||[]).forEach(f=>f(S))});T.applied=k;syncAll()}
function tourEnd(){T.token++;T.on=false;stopVoice();act(()=>{delete S.demo.tour;demoStop()});
  try{const p=JSON.parse(sessionStorage.getItem(TKEY+'-p'));if(p){P.spme=p.spme;P.me=p.me;saveP()}sessionStorage.removeItem(TKEY);sessionStorage.removeItem(TKEY+'-p')}catch(e){}
  Object.values(T.frames).forEach(f=>f.remove());T.frames={};location.href='demo.html'}
/* in practice mode every frame hears changes through the browser; when connected, ask each one to fetch right away */
function syncAll(){if(!WEB)return;setTimeout(()=>Object.values(T.frames).forEach(f=>{try{f.contentWindow.pull()}catch(e){}}),400)}

/* ---------- the stage: device frames, taps and spotlights ---------- */
function frameFor(key){const sc=SCR[key],u=typeof sc.u==='function'?sc.u():sc.u,id=key+'|'+u;let f=T.frames[id];
  if(!f){f=document.createElement('iframe');f.src=u;f.title=sc.who;f.width=sc.w;f.height=sc.h;f.dataset.key=key;f.setAttribute('tabindex','-1');$('tdev').querySelector('.scr').appendChild(f);T.frames[id]=f}return f}
async function show(key){const sc=SCR[key],dev=$('tdev'),f=frameFor(key);
  if(T.cur!==f){dev.className='tdev '+sc.dev+' swap';void dev.offsetWidth;Object.values(T.frames).forEach(x=>x.classList.toggle('on',x===f));T.cur=f;fitDev();setTimeout(()=>dev.classList.remove('swap'),700)}
  $('twho').textContent=sc.who;$('twho').dataset.dev=sc.dev;
  for(let n=0;n<60;n++){try{if(f.contentDocument&&f.contentDocument.body&&f.contentDocument.body.classList.contains('ready'))break}catch(e){}await wait(120)}
  try{f.contentWindow.render&&f.contentWindow.render()}catch(e){}await wait(500)}
function fitDev(){const f=T.cur;if(!f)return;const key=f.dataset.key,sc=SCR[key],box=$('tstage'),pad=sc.dev==='tv'||sc.dev==='laptop'?60:40,bez=sc.dev==='phone'?28:sc.dev==='tablet'?40:sc.dev==='laptop'?36:24;
  const k=Math.min((box.clientWidth-pad-bez)/sc.w,(box.clientHeight-pad-bez-(sc.dev==='laptop'?24:0))/sc.h,1);const scr=$('tdev').querySelector('.scr');
  scr.style.width=sc.w*k+'px';scr.style.height=sc.h*k+'px';Object.values(T.frames).forEach(x=>{x.style.transform=`scale(${x.dataset.key===key?k:Math.min(1,k)})`});T.k2=k}
addEventListener('resize',()=>{fitDev();clearSpot()});
const fdoc=()=>{try{return T.cur.contentDocument}catch(e){return null}};
function q(sel){const d=fdoc();if(!d)return null;for(const s of sel.split(/,\s*/)){const e=d.querySelector(s);if(e)return e}return null}
async function find(sel){for(let n=0;n<25;n++){const e=q(sel);if(e)return e;await wait(160)}return null}
function rectOf(e){const fr=T.cur.getBoundingClientRect(),st=$('tstage').getBoundingClientRect(),r=e.getBoundingClientRect(),k=T.k2||1;return {x:fr.left-st.left+r.left*k,y:fr.top-st.top+r.top*k,w:r.width*k,h:r.height*k}}
async function into(e){try{e.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(x){}await wait(450)} // nearest: fixed screens like the sales board never scroll out of frame
function clearSpot(){$('tspot').className='tspot';$('tlab').className='tlab'}
async function spot(sel,label,ms){const e=await find(sel);if(!e){if(label)tsay(label);await wait(Math.min(ms||1500,1500));return}await into(e);const r=rectOf(e),sp=$('tspot'),lb=$('tlab'),st=$('tstage');
  const pad=8,x=Math.max(4,r.x-pad),y=Math.max(4,r.y-pad),w=Math.min(st.clientWidth-x-4,r.w+pad*2),h=Math.min(st.clientHeight-y-4,r.h+pad*2);
  sp.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;sp.className='tspot on';
  if(label){lb.textContent=label;const below=y+h+70<st.clientHeight;lb.style.cssText=`left:${Math.min(Math.max(8,x),st.clientWidth-340)}px;top:${below?y+h+12:Math.max(8,y-58)}px`;lb.className='tlab on'+(below?'':' up');tsay(label)}
  await wait(ms||2200);clearSpot()}
async function tap(sel,label,real){const e=await find(sel);if(label)tsay(label);if(!e){await wait(500);return}await into(e);const r=rectOf(e),f=$('tfinger');
  f.style.cssText=`left:${r.x+r.w/2}px;top:${r.y+r.h/2}px`;f.className='tfinger on';await wait(380);f.className='tfinger on press';
  if(real){try{e.click()}catch(x){}}await wait(420);f.className='tfinger'}
async function type(sel,text,ms,keep){const e=await find(sel);if(!e)return;await into(e);try{e.focus()}catch(x){}const w=T.cur.contentWindow;let v='';
  for(const ch of text){v+=ch;e.value=v;e.dispatchEvent(new w.Event('input',{bubbles:true}));await wait(ms||45)}if(!keep){/* leave focus for the next field */}}
function fx(code){try{const d=fdoc();if(d&&d.activeElement&&d.activeElement.blur)d.activeElement.blur();T.cur.contentWindow.eval(code)}catch(e){console.warn('tour fx',e)}}
async function later(min,what){const L=$('tlater');L.innerHTML=`<span class="clk"><i></i></span><b>${min} minutes later</b><small>${esc(what)}</small>`;L.className='tlater on';tsay(`${min} minutes later: ${what}`);await wait(1900);L.className='tlater'}
function tsay(t){const el=$('tnow');el.textContent=t;el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}

/* ---------- reading aloud ---------- */
function speak(t){if(!T.voice||!('speechSynthesis' in window))return Promise.resolve();return new Promise(res=>{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.02;u.onend=res;u.onerror=res;speechSynthesis.speak(u)}catch(e){res()}})}
function stopVoice(){try{speechSynthesis.cancel()}catch(e){}}

/* ---------- running a step ---------- */
const txt=v=>typeof v==='function'?v():v;
async function go(k){k=Math.max(0,Math.min(STEPS.length-1,k));T.token++;const tk=T.token;stopVoice();clearSpot();
  if(T.applied!==k)rebuild(k);T.k=k;save();const st=STEPS[k];let mi=0;
  const commit=()=>{const f=(st.m||[])[mi++];if(f){act(()=>f(S));syncAll()}};
  panel();T.busy=true;
  const ctx={show,spot,tap,type,fx,later,say:tsay,commit,q};
  const talk=speak(txt(st.t)+'. '+txt(st.d));
  try{await st.play(ctx);while(mi<(st.m||[]).length)commit();T.applied=k+1;T.busy=false;panel();
    await talk;if(T.auto&&tk===T.token){await wait(T.voice?1200:Math.max(3500,txt(st.d).split(' ').length*230));if(tk===T.token&&k<STEPS.length-1)go(k+1);else if(k===STEPS.length-1){T.auto=false;panel()}}}
  catch(e){if(e!=='stop')console.error(e)}finally{if(tk===T.token)T.busy=false}}

/* ---------- the narration panel ---------- */
const CHS=[...new Set(STEPS.map(s=>s.ch))];
function panel(){const st=STEPS[T.k],chIx=CHS.indexOf(st.ch);
  $('tch').innerHTML=CHS.map((c,i)=>`<button type="button" data-ch="${i}" class="${i===chIx?'on':i<chIx?'done':''}">${i+1}. ${esc(c)}</button>`).join('');
  $('tcount').textContent=`Step ${T.k+1} of ${STEPS.length}`;$('tbar').style.width=((T.k+1)/STEPS.length*100)+'%';
  const card=$('tcard'),h=`<span class="tchip">${esc(st.ch)}</span><h2>${esc(txt(st.t))}</h2><p>${esc(txt(st.d))}</p><details class="twhy"><summary>Why it matters</summary><p>${esc(txt(st.y))}</p></details>`;
  if(card.dataset.h!==h){card.dataset.h=h;card.innerHTML=h;card.classList.remove('in');void card.offsetWidth;card.classList.add('in')}
  $('tback').disabled=T.k===0;$('tnext').textContent=T.k===STEPS.length-1?'Finish':'Next ▸';$('tplay').textContent=T.auto?'❚❚ Pause':'▶ Play';$('tplay').setAttribute('aria-pressed',T.auto);
  $('tquick').setAttribute('aria-pressed',T.quick);$('tvoice').setAttribute('aria-pressed',T.voice);$('tend').hidden=T.k!==STEPS.length-1;}

function intro(){const on=demoOn(),mine=on&&S.demo.tour;
  $('tour').innerHTML=`<div class="tintro"><div class="ti"><img src="${LOGO}" alt="Impex Auto Sales" style="height:40px;width:auto"><span class="cap" style="color:var(--yel)">Guided tour</span>
    <h1>Follow one customer from hello to drive-off</h1><p>About 9 minutes. The tour opens each real screen in order, taps it the way your team would, and explains what it does and why it matters. Use Back and Next at your own pace, or press Play and let it run.</p>
    <ul><li><b>Guest sheet</b> on the salesperson’s tablet</li><li><b>Desk</b> and the finance <b>rotation</b></li><li><b>Customer TV</b> and the <b>finance manager’s phone</b></li><li>Celebrations on <b>every screen at once</b>: yes, signed, the <b>gong</b>, the <b>drive-off climb</b></li><li><b>Closers</b>, team saves and working the plan on the <b>sales board</b></li><li>The <b>graded visit</b>, <b>My numbers</b> and <b>Coaching</b></li></ul>
    ${on&&!mine?`<div class="toast warn">A Showtime demo is running. Stop it on the Demo page first.</div><a class="go" href="demo.html" style="display:flex;align-items:center;justify-content:center;text-decoration:none">Go to the Demo page</a>`
     :S.m.some(m=>m.line.length)||gLot().length?`<div class="toast warn">There are real customers on the lot or in finance right now. Run the tour when the floor is clear.</div>`
     :`<button type="button" class="go" id="tstart">▶ Start the tour</button>`}
    <p class="meta">Your real board is set aside first and put back exactly when the tour ends.${WEB?' Connected screens in the store will show the tour while it runs.':''}</p>
    <span class="akrd-tag">An <b>AKRD</b> product</span></div></div>`;
  if($('tstart'))$('tstart').onclick=()=>{tourStart();build();go(0)}}

function build(){$('tour').innerHTML=`<div class="tw">
  <aside class="tn"><div class="th"><img src="${LOGO}" alt="Impex Auto Sales"><span><b>Guided tour</b><small>Showroom OS · <span class="akrd-m">AKRD</span></small></span></div>
    <div class="tprog"><i id="tbar"></i></div><div class="tcount" id="tcount"></div>
    <nav class="tch" id="tch" aria-label="Chapters"></nav>
    <article class="tcard" id="tcard" aria-live="polite"></article>
    <div class="tnowbox"><span class="cap">On screen now</span><div id="tnow" class="tnow"></div></div>
    <div class="tctl"><button type="button" class="ghost" id="tback">◂ Back</button><button type="button" class="ghost" id="tplay" aria-pressed="false">▶ Play</button><button type="button" class="go" id="tnext">Next ▸</button></div>
    <div class="topt"><button type="button" id="tquick" aria-pressed="false">Quick pace</button><button type="button" id="tvoice" aria-pressed="false">Read aloud</button><button type="button" id="trestart">Restart</button><button type="button" id="tstop">End tour</button></div>
    <div id="tend" hidden class="tendbox"><a class="go" href="showtime.html" id="tshow">▶ Start Showtime</a><button type="button" class="ghost" id="tfin">End tour and put the real board back</button></div>
  </aside>
  <main class="tstage" id="tstage"><div class="twho" id="twho"></div><div class="tdev" id="tdev"><div class="cam"></div><div class="scr"></div><div class="base"></div></div>
    <div class="tspot" id="tspot"></div><div class="tlab" id="tlab"></div><div class="tfinger" id="tfinger"></div><div class="tlater" id="tlater"></div></main></div>`;
  $('tback').onclick=()=>{T.auto=false;go(T.k-1)};$('tnext').onclick=()=>{if(T.k===STEPS.length-1){$('tend').hidden=false;$('tend').scrollIntoView({behavior:'smooth'});return}go(T.k+1)};
  $('tplay').onclick=()=>{T.auto=!T.auto;panel();if(T.auto&&!T.busy)go(T.applied>T.k?T.k+1:T.k)};
  $('tquick').onclick=()=>{T.quick=!T.quick;save();panel()};$('tvoice').onclick=()=>{T.voice=!T.voice;if(!T.voice)stopVoice();save();panel()};
  $('trestart').onclick=()=>{T.auto=false;go(0)};
  $('tstop').onclick=e=>{if(twoTap(e.currentTarget,'Tap again to end'))tourEnd()};$('tfin').onclick=tourEnd;
  $('tshow').onclick=e=>{e.preventDefault();T.token++;stopVoice();act(()=>{delete S.demo.tour;demoStop()});try{const p=JSON.parse(sessionStorage.getItem(TKEY+'-p'));if(p){P.spme=p.spme;P.me=p.me;saveP()}sessionStorage.removeItem(TKEY)}catch(x){}location.href='showtime.html?start=1'};
  $('tch').onclick=e=>{const b=e.target.closest('[data-ch]');if(!b)return;T.auto=false;go(STEPS.findIndex(s=>s.ch===CHS[+b.dataset.ch]))};
  addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;if(e.key==='ArrowRight')$('tnext').click();else if(e.key==='ArrowLeft')$('tback').click();else if(e.key===' '){e.preventDefault();$('tplay').click()}})}

let started=false;
function tour(){if(!unlocked)return lockBox('tour','Guided tour',()=>{started=false;tour()});if(started)return;started=true;
  if(demoOn()&&S.demo.tour&&restore()){build();go(T.k)}else intro()}
page({inv:'first',still:1,render(){run(tour);if(T.on&&!T.busy&&$('tcard'))panel()}});
