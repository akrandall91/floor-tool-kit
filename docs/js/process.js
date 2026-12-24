/* The floor's processes in one place: the visit steps, the visit score and the delivery checklist.
   Every item has a permanent id. Guests and deals save by id, never by position, so an item can be renamed,
   moved or added without touching anything already saved. Loaded before core.js on every page.
   An id never changes once it ships: the Sheet's Events tab and the monthly numbers are kept by id. */
'use strict';

/* ===== visit steps (the salesperson's road, from hello to "said yes") =====
   kind   0 = a step, 1 = tapping it calls the desk, 2 = said yes: the desk sends them to finance (exactly one step)
   stage  where the step puts the guest on the floor line: 0 Meeting, 1 Picking a car, 2 Numbers (see STAGES in journey.js)
   wait   a timer the step starts: e = the stamp that ends it, l = its name while open, lim = minutes before it's late (0 = never),
          done = the button that ends it */
const VSTEPS=[
 {id:'greet',l:'Greeted',kind:0,stage:0},
 {id:'needs',l:'Needs',kind:0,stage:0},
 {id:'pick',l:'Car picked',kind:0,stage:1},
 {id:'drive',l:'Test drive',kind:0,stage:1,wait:{e:'tdBack',l:'On the test drive',lim:0,done:'Back from the drive'}},
 {id:'trade',l:'Trade to appraisal',kind:1,stage:1,wait:{e:'apBack',l:'Waiting on the appraisal',lim:15,done:'Appraisal back'}},
 {id:'nums',l:'Numbers to desk',kind:1,stage:2,wait:{e:'pencil',l:'Waiting on numbers',lim:10,done:'Numbers back'}},
 {id:'to',l:'Manager T.O.',kind:1,stage:2},
 {id:'yes',l:'Said yes',kind:2,stage:2}];
const VSTEP=Object.fromEntries(VSTEPS.map((s,k)=>[s.id,Object.assign({k},s)]));
const YES=VSTEPS.find(s=>s.kind===2).id;
const GWAIT=VSTEPS.filter(s=>s.wait).map(s=>Object.assign({s:s.id},s.wait));
const stepL=id=>(VSTEP[id]||{l:''}).l;
const isYes=id=>!!VSTEP[id]&&VSTEP[id].kind===2;
const waitDone=e=>(GWAIT.find(w=>w.e===e)||{done:''}).done;
/* when a guest reached a step (0 = not yet), and the furthest step they've reached, by its place in the list */
const gAt=(g,id)=>(g&&g.ts&&g.ts[id])||0;
/* Fill in what's already known (from DriveCentric or a proposal) so the checklist ring and the road move:
   the car, the trade (yes or no, and what it is), and the steps that have clearly happened (car picked, trade appraised, numbers back).
   Steps get today's time only when they were blank; g.pre says which ones came in this way, so timing reports can skip them. */
function gPrefill(g){if(!g)return;const f=g.f||{},t=now(),pre=g.pre=g.pre||{};g.ts=g.ts||{};const L=typeof ppList==='function'?ppList(g):[],r=L[L.length-1];
  /* a step filled in this way already happened, so its wait ("Waiting on numbers", "Waiting on the appraisal") is closed too */
  const stamp=id=>{if(!g.ts[id]){g.ts[id]=t;pre[id]=1;const w=GWAIT.find(x=>x.s===id);if(w)(g.tx||(g.tx={}))[w.e]=g.tx[w.e]||t}};
  if(g.sk||f.ymm)stamp('pick');
  /* moving on closes what came before: if the appraisal or numbers started, they're back from the drive; if numbers are in, the appraisal is back */
  const tx=g.tx||(g.tx={}),k=gK(g);GWAIT.forEach(w=>{const i=VSTEP[w.s].k;if(g.ts[w.s]&&!tx[w.e]&&i<k&&!(w.s==='nums'))tx[w.e]=t});
  /* a done deal already said yes; take it back if it turns out not to be one */
  if(g.dd)stamp(YES);else if(pre[YES]){delete g.ts[YES];delete pre[YES]}
  if(r){const d=r.deal||{};if(!r.veh&&!f.ymm&&!g.sk){}else if(r.veh&&!f.ymm)gSet(g,'ymm',r.veh);
    if(d.trade){if(f.hastrade!=='Yes')gSet(g,'hastrade','Yes');if(d.tveh&&!f.tymm)gSet(g,'tymm',d.tveh);if(d.tval!=null){stamp('trade');if(!tx.apBack)tx.apBack=t}}
    /* the car on the newest pencil is the car they're working on now */
    if(r.sk&&r.sk!==g.sk&&r.chk!==0){gSet(g,'sk',r.sk);if(r.veh)gSet(g,'ymm',r.veh)}
    else if(!f.hastrade&&r.rows&&r.rows.length)gSet(g,'hastrade','No');
    if(r.chk!==0&&(r.opts.length||r.otd))stamp('nums')}
  if(typeof gVs==='function')g.vs=gVs(g)}
const gK=g=>{const ts=(g&&g.ts)||{};let k=0;VSTEPS.forEach((s,i)=>{if(ts[s.id])k=i});return k};
const gCur=g=>VSTEPS[gK(g)];

/* ===== the visit score: eleven things every good visit covers. done(g) = covered; tip = what to say next time ===== */
const CHK=[
 {id:'name',l:'Name',done:g=>!!g.fn,tip:'Welcome in, I’m ___. And you are? Use their name a few times; people relax when they’re known.'},
 {id:'reason',l:'Reason',done:g=>has(gF(g).here)||has(gF(g).bbwhy),tip:'What brought you in today? Their reason sets the whole visit and tells the desk where to jump in.'},
 {id:'needs',l:'Needs',done:g=>!!gF(g).use||has(gF(g).must),tip:'What will you use it for most? Anything that’s a must-have? Two minutes of questions saves twenty minutes of showing the wrong cars.'},
 {id:'car',l:'Car',done:g=>!!(g.sk||gF(g).ymm),tip:'Based on what you told me, I think this one fits. Showing one great match beats walking the whole lot.'},
 {id:'drive',l:'Test drive',done:g=>!!gAt(g,'drive'),tip:'Let’s take it out for ten minutes. Every customer drives, even the sure ones. Set it up yourself and don’t wait to be asked.'},
 {id:'trade',l:'Trade asked',done:g=>!!gF(g).hastrade,tip:'Are you thinking of trading anything in, or keeping your current car? Trade equity can make the whole deal work.'},
 {id:'budget',l:'Budget',done:g=>{const f=gF(g);return !!(f.mo||f.mor||f.pay==='Cash')},tip:'What monthly payment would feel comfortable, not stretched? Talk payment and down, not sticker.'},
 {id:'commit',l:'Commitment',done:g=>!!gF(g).today,tip:'If the numbers make sense, is this the one you’d want? A soft “if” shows where they stand.'},
 {id:'who',l:'Decision-maker',done:g=>!!gF(g).who,tip:'Is anyone else part of the decision? Find them now, not at the end.'},
 {id:'next',l:'Next step',done:g=>g.st==='fin'||!!gAt(g,YES)||!!(gF(g).appt||gF(g).fu),tip:'Never let a guest leave without a next step: a time, and the question you’ll have answered by then.'},
 {id:'logged',l:'Logged',done:g=>!!gF(g).dc,tip:'Tap Copy for DriveCentric and paste it into their notes before the next up.'}];
/* the ids of what this visit covered, saved on the guest (g.vs) so the Sheet can report it without knowing the rules */
const gVs=g=>CHK.filter(c=>c.done(g)).map(c=>c.id);

/* ===== delivery checklist: what to collect and do for this deal =====
   grp  car = the car (all of these make the car "ready"), cust = from the customer, ship = shipping it out of state, hand = at delivery
   own  default owner: a = salesperson, p = porter, f = finance, - = open.  act = a shortcut button on the salesperson's phone
   when(x) only for deals it fits; x is the deal's facts from dealFacts() in deals.js:
        x.fin financing with us · x.cash cash · x.own their own bank · x.noTrade no trade-in · x.owes still owes on the trade
        x.cosig co-signer · x.oos customer lives out of state · x.ship shipping out of state · x.dd done deal · x.stip lender stips finance asked for
   An item that doesn't fit isn't shown or counted. Sales owns what comes from the customer and the car; finance owns funding and title work. */
const CK=[
 {id:'detail',l:'Cleanup / detail',grp:'car',own:'p'},
 {id:'gas',l:'Gas filled',grp:'car',own:'-'},
 {id:'keys',l:'Two keys / fobs',grp:'car',own:'a'},
 {id:'tag',l:'Plates or temp tag on',grp:'car',own:'a'},
 {id:'mats',l:'Floor mats and owner’s manual in',grp:'car',own:'a'},
 {id:'walk',l:'Final walk-around for dings',grp:'car',own:'a'},
 {id:'binder',l:'Insurance binder',grp:'cust',own:'a',act:'Mark sent'},
 {id:'dl',l:'Driver’s license copy',grp:'cust',own:'a'},
 {id:'cosig',l:'Co-signer’s license and insurance',grp:'cust',own:'a',when:x=>x.cosig},
 {id:'trade',l:'Trade title or payoff info',grp:'cust',own:'a',when:x=>!x.noTrade},
 {id:'tkeys',l:'Trade keys and registration',grp:'cust',own:'a',when:x=>!x.noTrade},
 {id:'olap',l:'Their bank’s approval letter or check',grp:'cust',own:'a',when:x=>x.own},
 {id:'funds',l:'Payment for the full amount (certified funds)',grp:'cust',own:'f',when:x=>x.cash},
 {id:'down',l:'Down payment collected',grp:'cust',own:'f',when:x=>x.fin},
 {id:'stinc',l:'Proof of income (pay stubs)',grp:'cust',own:'a',stip:1,when:x=>!!x.stip.stinc},
 {id:'stres',l:'Proof of residence (utility bill)',grp:'cust',own:'a',stip:1,when:x=>!!x.stip.stres},
 {id:'stref',l:'References',grp:'cust',own:'a',stip:1,when:x=>!!x.stip.stref},
 {id:'stbank',l:'Bank statements',grp:'cust',own:'a',stip:1,when:x=>!!x.stip.stbank},
 {id:'stphone',l:'Phone bill in their name',grp:'cust',own:'a',stip:1,when:x=>!!x.stip.stphone},
 {id:'oosx',l:'Their state’s title and registration forms',grp:'cust',own:'f',when:x=>x.oos},
 {id:'sdocs',l:'Deal docs sent to sign (e-sign or overnight)',grp:'ship',own:'f',when:x=>x.ship},
 {id:'sback',l:'Signed docs back',grp:'ship',own:'f',when:x=>x.ship},
 {id:'sfund',l:'Funding or payment received',grp:'ship',own:'f',when:x=>x.ship},
 {id:'stitle',l:'Title work sent to their state’s DMV',grp:'ship',own:'f',when:x=>x.ship},
 {id:'sphoto',l:'Condition photos before it loads',grp:'ship',own:'a',when:x=>x.ship},
 {id:'strans',l:'Transport booked: company and pickup date',grp:'ship',own:'a',when:x=>x.ship},
 {id:'sload',l:'Picked up by the transporter',grp:'ship',own:'a',when:x=>x.ship},
 {id:'pair',l:'Pair their phone',grp:'hand',own:'a',when:x=>!x.ship},
 {id:'tour',l:'Show 3 favorite features',grp:'hand',own:'a',when:x=>!x.ship},
 {id:'photo',l:'Delivery photo and review ask',grp:'hand',own:'a',act:'Show QR',when:x=>!x.ship},
 {id:'svc',l:'Book the first service',grp:'hand',own:'a',when:x=>!x.ship},
 {id:'last',l:'Car ready for the customer',grp:'hand',own:'a'}];
/* the lender's stips finance can ask for (they land on the salesperson's list) */
const STIPS=CK.filter(c=>c.stip).map(c=>[c.id,c.l]);
const CKI=Object.fromEntries(CK.map(c=>[c.id,c]));
const NCK=CK.length,CAR=CK.filter(c=>c.grp==='car').map(c=>c.id),TRADE_CK=['trade','tkeys'];
const GRPN={car:'The car',cust:'From the customer',ship:'Shipping it',hand:'At delivery'};
/* the last item depends on how the car goes home */
const LASTL={lot:'Car parked out front, running and cool',express:'Stage the car at Express Pickup',home:'Set the home delivery time',ship:'Customer confirmed it arrived'};
/* labels that change with the deal (x = dealFacts, when known) */
const ckLabel=(id,dl,x)=>id==='last'?LASTL[dl||'lot']:x&&id==='tag'&&(x.ship||x.oos)?'Temp tag or transit permit for their state':x&&id==='dl'&&x.ship?'Driver’s license copy received':x&&id==='trade'&&x.owes?'Trade payoff info: lender and account number':(CKI[id]||{l:id}).l;

/* ===== bringing older boards up to date =====
   Before ids, steps, checklist items and visit-score counts were saved by their position in these lists.
   Never reorder these three: they only translate old saves. */
const OLD_STEPS=['greet','needs','pick','drive','trade','nums','to','yes'];
const OLD_CK=['detail','gas','keys','tag','mats','walk','binder','dl','trade','tkeys','pair','tour','photo','svc','last'];
const OLD_CHK=['name','reason','needs','car','drive','trade','budget','commit','who','next','logged'];
const isNum=k=>/^\d+$/.test(String(k));
/* Runs every time a board is loaded, so a save from a screen still on the old version folds in too. */
function migrateProc(s){
  Object.values(s.g||{}).forEach(g=>{
    if(g.ts&&typeof g.ts==='object')Object.keys(g.ts).forEach(k=>{if(!isNum(k))return;const id=OLD_STEPS[+k],v=g.ts[k];delete g.ts[k];
      if(id&&v&&(!g.ts[id]||v<g.ts[id]))g.ts[id]=v});
    if(g.ask&&isNum(g.ask.s))g.ask.s=OLD_STEPS[+g.ask.s]||VSTEPS[0].id;
    delete g.step; // worked out from g.ts now (gK)
    if(typeof gF==='function'&&typeof has==='function')try{g.vs=gVs(g)}catch(e){}});
  const ck=d=>{if(!d)return;const cs=typeof d.cd==='string'&&d.cd.length===OLD_CK.length,os=typeof d.co==='string'&&d.co.length===OLD_CK.length;
    if(cs||os){const dn=d.ck||(d.ck={}),ow=d.ko||(d.ko={});OLD_CK.forEach((id,i)=>{if(cs&&d.cd[i]==='1')dn[id]=1;if(os&&ow[id]==null)ow[id]=d.co[i]})}
    delete d.cd;delete d.co;
    if(!d.ck||typeof d.ck!=='object')d.ck={};if(!d.ko||typeof d.ko!=='object')d.ko={}};
  Object.values(s.deals||{}).forEach(ck);Object.values(s.post||{}).forEach(ck);
  Object.values(s.lr||{}).forEach(r=>['m','p'].forEach(w=>{const m=r&&r[w];if(!m||!m.ck||typeof m.ck!=='object')return;
    const o={};Object.keys(m.ck).forEach(k=>{const id=isNum(k)?OLD_CHK[+k]:k,v=+m.ck[k];if(id&&isFinite(v))o[id]=(o[id]||0)+v});m.ck=o}));
  /* the names of every step, checklist item and visit-score point, saved with the board so the Sheet can label its rows */
  s.pl={s:VSTEPS.map(x=>[x.id,x.l,x.wait?x.wait.e:'',x.wait?x.wait.done:'']),c:CK.map(c=>[c.id,c.l]),v:CHK.map(c=>[c.id,c.l])};
  return s}
