/* Showroom OS · an AKRD product (AK Randall Digital, akrandall.com).
   The visit grade: everything that happened with a guest, from the first text in DriveCentric to the drive home,
   graded against what works, and what the salesperson's own month says works for their guests.
     gJourney(g)  the facts: contacts before the visit, every touch point on the lot, timing, the desk, the outcome
     gGrade(g)    points for each thing a strong visit does, with the evidence ("car picked in 6 min")
     BEH          habits tracked per salesperson with how often the guest went to finance with and without them,
                  so the coach talks about what is working for this salesperson's own guests.
   Names only, never contact details. g.tp (counts of calls, texts and replies) comes from the DC Dialer. */
'use strict';
const gTp=g=>{const t=g&&g.tp;return t&&typeof t==='object'?t:null};
function gJourney(g){const f=gF(g),ts=g.ts||{},tx=g.tx||{},pre=g.pre||{},end=g.end||now(),tp=gTp(g),L=typeof ppList==='function'?ppList(g):(g.pv||[]);
  const m=(a,b)=>a&&b&&b>=a?Math.round((b-a)/60000):null;
  const nos=L.filter(r=>r.no||r.prevNo),shown=(f.shown||[]).length,ans=Object.keys(f).filter(k=>typeof GFLD==='undefined'?!/^(_|dc$|shown$|vs$)/.test(k):GFLD[k]&&!/^_/.test(k)).length;
  const late=GWAIT.filter(w=>ts[w.s]&&w.lim&&((tx[w.e]||end)-ts[w.s])>w.lim*60000).map(w=>w.l);
  const self=(g.cf?Object.keys(g.cf).length:0)+(g.ipad||0)+(f.tg?1:0)+(f.capp==='Yes'||f.capp==='Sent'?1:0);
  const pc=tp?(+tp.c||0)+(+tp.t||0)+(+tp.e||0):0;
  return {src:g.src,bbf:f.bbf||'',tp,pc,rep:tp?+tp.r||0:0,appt:!!g.ex,early:g.ex?Math.round((g.ex-g.at)/60000):null,
    toCar:pre.pick?null:m(g.at,ts.pick),drove:!!ts.drive,drive:m(ts.drive,tx.tdBack),trade:f.hastrade||'',appr:m(ts.trade,tx.apBack),
    toNums:m(g.at,tx.pencil||null),calls:g.calls||0,ans:g.rn?Math.round(g.rw/g.rn/60000*10)/10:null,pencils:L.length,shownNums:L.filter(r=>r.shown).length,
    nos:nos.length,noWhy:[...new Set(nos.flatMap(r=>((r.no||r.prevNo||{}).why||[])))],to:!!ts.to,yesAfterNo:!!(L.some(r=>r.acc)&&nos.length),
    answers:ans,shown,notes:(g.notes||[]).length,self,objs:f.objs||[],handled:f.beat==='Yes'||!!f.handled,late,
    lot:m(g.at,end),st:g.st,left:g.left||'',fu:f.fu||'',appt2:f.appt||'',logged:!!f.dc,yes:!!ts[YES]||g.st==='fin',dm:!f.who||f.who==='Just them'||f.whohere==='Here with them'||f.whohere==='On FaceTime / phone'}}
/* what a strong visit does. w = weight; app(j,g) = does it apply to this guest; ok(j,g); ev(j,g) = the evidence, in plain words */
const GRADE=[
 {id:'pre',cat:'Before the visit',l:'Worked them before they came in',w:2,app:(j,g)=>!!j.tp&&g.src!=='fresh',ok:j=>j.pc>=2&&j.rep>0,
   ev:j=>`${[j.tp.t&&j.tp.t+' text'+(j.tp.t>1?'s':''),j.tp.c&&j.tp.c+' call'+(j.tp.c>1?'s':''),j.tp.e&&j.tp.e+' email'+(j.tp.e>1?'s':'')].filter(Boolean).join(', ')||'No outreach logged'}${j.rep?' · they replied '+j.rep+'×':' · no replies'}${j.tp.age?' · over '+j.tp.age+' day'+(j.tp.age>1?'s':''):''}`,
   tip:'Two or three real touches before the visit (a video of the car, the numbers question) is what gets a lead to show up ready.'},
 {id:'appt',cat:'Before the visit',l:'Came in on an appointment',w:1,app:(j,g)=>g.src!=='fresh',ok:j=>j.appt,ev:j=>j.appt?(j.early>=0?'Arrived '+(j.early?j.early+' min early':'on time'):'Arrived '+(-j.early)+' min late'):'No appointment set',
   tip:'Set a time, not a "come by whenever". Guests with a time show up and buy at about twice the rate.'},
 {id:'name',cat:'Connection',l:'Got their name',w:1,app:()=>true,ok:(j,g)=>!!g.fn,ev:(j,g)=>g.fn?'Called them '+g.fn:'No name'},
 {id:'reason',cat:'Connection',l:'Found out why they came',w:1,app:()=>true,ok:(j,g)=>has(gF(g).here)||has(gF(g).bbwhy),ev:(j,g)=>gReason(g)||'Never asked'},
 {id:'needs',cat:'Connection',l:'Asked what they need',w:2,app:()=>true,ok:(j,g)=>{const f=gF(g);return has(f.kind)||has(f.for)||!!f.use||has(f.must)},ev:j=>j.answers+' answers on the sheet',tip:CHK.find(c=>c.id==='needs').tip},
 {id:'who',cat:'Connection',l:'Found the decision-maker',w:1,app:()=>true,ok:(j,g)=>!!gF(g).who,ev:(j,g)=>gF(g).who?gF(g).who+(gF(g).whohere?' · '+gF(g).whohere.toLowerCase():''):'Never asked',tip:CHK.find(c=>c.id==='who').tip},
 {id:'car',cat:'The car',l:'One car picked, fast',w:2,app:()=>true,ok:(j,g)=>!!(g.sk||gF(g).ymm)&&(j.toCar==null||j.toCar<=15)&&j.shown<=4,
   ev:(j,g)=>!(g.sk||gF(g).ymm)?'No car picked':(j.toCar!=null?'Picked in '+j.toCar+' min':'Picked before the visit')+(j.shown?' · '+j.shown+' shown':''),tip:CHK.find(c=>c.id==='car').tip},
 {id:'drive',cat:'The car',l:'Test drive',w:2,app:()=>true,ok:j=>j.drove,ev:j=>j.drove?(j.drive!=null?j.drive+' min drive':'Drove it'):'No drive',tip:CHK.find(c=>c.id==='drive').tip},
 {id:'order',cat:'The car',l:'Drove it before the numbers',w:1,app:(j,g)=>j.drove&&gNumsUp(g)&&!g.dd,ok:(j,g)=>!gSkips(g).includes('Test drive'),ev:(j,g)=>gSkips(g).includes('Test drive')?'Numbers came first':'Drove first',tip:'Drive first, then numbers. With no attachment to the car, all that’s left to talk about is price.'},
 {id:'trade',cat:'Money',l:'Asked about a trade',w:1,app:()=>true,ok:j=>!!j.trade,ev:(j,g)=>j.trade==='Yes'?(gF(g).tymm||'Has a trade')+(j.appr!=null?' · appraised in '+j.appr+' min':''):j.trade==='No'?'No trade':'Never asked',tip:CHK.find(c=>c.id==='trade').tip},
 {id:'budget',cat:'Money',l:'Knew their budget',w:1,app:()=>true,ok:(j,g)=>{const f=gF(g);return !!(f.mo||f.mor||f.pay==='Cash'||f.total)},ev:(j,g)=>{const f=gF(g);return f.pay==='Cash'?'Cash'+(f.total?' · '+f.total:''):f.mo||f.mor||'Never asked'},tip:CHK.find(c=>c.id==='budget').tip},
 {id:'capp',cat:'Money',l:'Credit app started',w:1,app:(j,g)=>gF(g).pay==='Finance',ok:(j,g)=>!!gF(g).capp&&gF(g).capp!=='No',ev:(j,g)=>({Sent:'Started',Yes:'Finished',No:'Not today'})[gF(g).capp]||'Not offered',tip:'Real numbers end the payment guessing. Offer the credit app on their phone while the desk works.'},
 {id:'commit',cat:'Money',l:'Asked the soft commitment',w:1,app:()=>true,ok:(j,g)=>!!gF(g).today,ev:(j,g)=>gF(g).today?'Buys today if it works: '+gF(g).today:'Never asked',tip:CHK.find(c=>c.id==='commit').tip},
 {id:'nums',cat:'The desk',l:'Showed real numbers',w:2,app:(j,g)=>j.yes||j.drove||!!g.sk,ok:j=>j.shownNums>0||j.st==='fin',ev:j=>j.pencils?j.pencils+' pencil'+(j.pencils>1?'s':'')+(j.toNums!=null?' · first numbers at '+j.toNums+' min':''):'No numbers shown',tip:'A guest who never sees numbers can’t say yes. Take it to the desk once they’ve driven it.'},
 {id:'to',cat:'The desk',l:'Turned the "not yet" over',w:2,app:j=>j.nos>0,ok:j=>j.to,ev:j=>'Said not yet'+(j.noWhy.length?' ('+j.noWhy.join(', ')+')':'')+(j.to?' · T.O. done':' · no T.O.')+(j.yesAfterNo?' · saved':''),tip:'Every "not yet" gets a manager. A fresh face with a new option saves deals the first pencil lost.'},
 {id:'pace',cat:'The desk',l:'No long silent waits',w:1,app:()=>true,ok:j=>!j.late.length,ev:j=>j.late.length?'Ran long: '+j.late.join(', ').toLowerCase():'Every wait in time'+(j.ans!=null?' · desk answered in '+j.ans+' min avg':''),tip:'Check in during every wait over 10 minutes. Silence is when guests walk.'},
 {id:'self',cat:'Customer experience',l:'Got them involved',w:1,app:()=>true,ok:j=>j.self>0,ev:j=>j.self?j.self+' thing'+(j.self>1?'s':'')+' they did themselves (phone, iPad, trade grade, credit app)':'Never handed them the iPad or the phone link',tip:'Hand them the iPad or the QR. Guests who answer for themselves feel in control and stay longer.'},
 {id:'next',cat:'Follow-through',l:'Left with a next step',w:2,app:j=>j.st==='gone',ok:j=>!!(j.fu||j.appt2),ev:j=>j.appt2?'Coming back '+j.appt2.replace('T',' '):j.fu?'Follow up by '+j.fu.toLowerCase():'No next step',tip:CHK.find(c=>c.id==='next').tip},
 {id:'openq',cat:'Follow-through',l:'Knew the question they left with',w:1,app:j=>j.st==='gone'&&j.left!=='else',ok:(j,g)=>!!gF(g).openq,ev:(j,g)=>gF(g).openq?'“'+gF(g).openq+'”':'Never asked',tip:'What question should I have answered by then? It gives your follow-up something useful to say.'},
 {id:'closed',cat:'Follow-through',l:'Closed it out yourself',w:1,app:j=>j.st==='gone',ok:(j,g)=>!g.cbm,ev:(j,g)=>g.cbm?'Closed out by '+g.cbm:'You closed it out',tip:'Tap They left the moment they go, with the reason. A guest left open on the sheet makes the desk chase you and loses the follow-up.'},
 {id:'logged',cat:'Follow-through',l:'Logged in DriveCentric',w:1,app:()=>true,ok:j=>j.logged,ev:j=>j.logged?'Copied to DriveCentric':'Not logged',tip:CHK.find(c=>c.id==='logged').tip}];
const GLET=p=>p>=93?'A':p>=88?'A−':p>=83?'B+':p>=78?'B':p>=73?'B−':p>=68?'C+':p>=60?'C':p>=50?'D':'F';
function gGrade(g){const j=gJourney(g),items=GRADE.filter(x=>x.app(j,g)).map(x=>({id:x.id,cat:x.cat,l:x.l,w:x.w,ok:!!x.ok(j,g),ev:x.ev(j,g),tip:x.tip||''}));
  const max=items.reduce((a,x)=>a+x.w,0),got=items.reduce((a,x)=>a+(x.ok?x.w:0),0),pct=max?Math.round(got/max*100):0,cats={};
  items.forEach(x=>{const c=cats[x.cat]||(cats[x.cat]=[0,0]);c[1]+=x.w;if(x.ok)c[0]+=x.w});
  return {j,items,pct,letter:GLET(pct),cats}}
/* habits, kept per salesperson: [visits with it, of those to finance, visits without, of those to finance]. null = doesn't apply */
const BEH=[
 ['drive','You get the test drive',j=>j.drove],
 ['order','They drive before they see numbers',(j,g)=>gNumsUp(g)&&!g.dd?!gSkips(g).includes('Test drive'):null],
 ['full','You skip no steps before numbers',(j,g)=>gNumsUp(g)&&!g.dd?!gSkips(g).length:null],
 ['prio','You ask if payment or vehicle matters more',(j,g)=>gF(g).pay==='Cash'?null:!!gF(g).prio],
 ['fast','A car picked in 15 minutes',j=>j.toCar==null?null:j.toCar<=15],
 ['to','A T.O. on every "not yet"',j=>j.nos?j.to:null],
 ['capp','The credit app started',(j,g)=>gF(g).pay==='Finance'?!!gF(g).capp&&gF(g).capp!=='No':null],
 ['self','Guests do part of it themselves',j=>j.self>0],
 ['dm','The decision-maker is there',j=>j.dm],
 ['appt','They came on an appointment',(j,g)=>g.src==='fresh'?null:j.appt],
 ['pre','2+ touches and a reply before the visit',(j,g)=>j.tp&&g.src!=='fresh'?j.pc>=2&&j.rep>0:null],
 ['needs','You ask what they need',(j,g)=>{const f=gF(g);return has(f.kind)||has(f.for)||!!f.use||has(f.must)}],
 ['budget','You find the budget',(j,g)=>{const f=gF(g);return !!(f.mo||f.mor||f.pay==='Cash'||f.total)}],
 ['nowait','No wait runs long',j=>!j.late.length],
 ['few','Three cars or fewer shown',j=>j.shown?j.shown<=3:null]];
/* called by gLearn when a visit ends (guest-steps.js) */
function gGradeLearn(m,g,fin){const G=gGrade(g);g.gr=G.pct;g.gl=G.letter;m.gr=(m.gr||0)+G.pct;m.gn=(m.gn||0)+1;const bh=m.bh||(m.bh={});
  BEH.forEach(([id,,t])=>{let v=null;try{v=t(G.j,g)}catch(e){}if(v==null)return;const a=bh[id]||(bh[id]=[0,0,0,0]);if(v){a[0]++;a[1]+=fin}else{a[2]++;a[3]+=fin}});
  if(G.j.tp){m.pc=(m.pc||0)+G.j.pc;m.pn=(m.pn||0)+1}}
const bhRate=(a,w)=>w?(a[0]?a[1]/a[0]:null):(a[2]?a[3]/a[2]:null);
/* what the month says: habits that change the outcome for this salesperson's guests, biggest first */
function bhInsights(m,T){const out=[];Object.entries(m.bh||{}).forEach(([id,a])=>{const B=BEH.find(x=>x[0]===id);if(!B||a[0]<2||a[2]<2)return;const w=bhRate(a,1),wo=bhRate(a,0),use=a[0]/(a[0]+a[2]);
    out.push({id,l:B[1],w,wo,lift:w-wo,use,n:a[0]+a[2]})});
  return out.sort((x,y)=>Math.abs(y.lift)-Math.abs(x.lift))}
/* the coach on the replay: this visit's misses, each tied to what the month shows for this salesperson (or the store) */
function gCoachLines(g,G){const r=S.lr&&S.lr[g.sp],m=r?r.m:null,T=typeof storeLr==='function'?storeLr():null,lines=[];
  const stat=id=>{for(const [src,who] of [[m,'your'],[T,'the store’s']]){const a=src&&src.bh&&src.bh[id];if(a&&a[0]>=2&&a[2]>=2){const w=bhRate(a,1),wo=bhRate(a,0);if(w-wo>=.1)return `This month ${Math.round(w*100)}% of ${who} guests went to finance when it happened, ${Math.round(wo*100)}% when it didn’t.`}}return ''};
  const map={drive:'drive',order:'order',car:'fast',to:'to',capp:'capp',self:'self',who:'dm',appt:'appt',pre:'pre',needs:'needs',budget:'budget',pace:'nowait'};
  G.items.filter(x=>!x.ok).sort((a,b)=>b.w-a.w).forEach(x=>{const s=map[x.id]?stat(map[x.id]):'';lines.push({k:'miss',t:x.l,ev:x.ev,s,tip:x.tip})});
  G.items.filter(x=>x.ok&&map[x.id]).forEach(x=>{const s=stat(map[x.id]);if(s)lines.push({k:'win',t:x.l,ev:x.ev,s})});
  return lines}
