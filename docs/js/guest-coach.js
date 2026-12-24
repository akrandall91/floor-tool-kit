/* ===== Guest sheet coaching: the questions, the talk tracks, the next move, quick fill, follow-up and DriveCentric copy =====
   Only the salesperson tablet loads this. Answers live on the guest as g.f (names only: no phone, email or address). */
'use strict';
const YN=['Yes','No'];
const isPh=g=>false; // phone ups are in the showroom now, like everyone else
const isLead=g=>g.src==='internet'||g.src==='phone';
/* fields. k = key in g.f (fn, ln, src, sk and temp live on the guest itself), c = one / many / text / area / stock / dt / shown */
const VKIND=['SUV','Truck','Car / sedan','Minivan','Sporty','Not sure'],VFOR=['Commute','Family / kids','Work','Towing / hauling','Road trips','First car','Just for fun'],VYR=['Any year','2018 or newer','2020 or newer','2022 or newer'];
/* brands on the lot right now (most cars first), narrowed to the kind they picked, plus "Open to anything" */
function invMakes(g){if(typeof INV==='undefined'||!INV.length)return ['Open to anything'];const kind=gF(g).kind||[],n={};
  INV.forEach(v=>{if(kind.length&&!kind.includes('Not sure')&&!kind.some(k=>invKindOk(v,k)))return;n[v.mk]=(n[v.mk]||0)+1});
  const top=Object.entries(n).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0]);(gF(g).mk||[]).forEach(m=>{if(!top.includes(m))top.push(m)});return top.concat('Open to anything')}
const GSEC=[
 {id:'why',t:'Why they’re here',peek:g=>gReason(g),f:[
  {k:'src',l:'How did they come in?',c:'one',o:Object.values(GSRC),top:1},
  {k:'bbf',l:'First came in as',c:'one',o:Object.values(GSRC1),when:g=>g.src==='back'},
  {k:'prev',l:'Who did they deal with before?',c:'text',ph:'Talked to Trey on the phone, BDC set it',when:g=>isLead(g)||g.src==='back'},
  {k:'here',l:'What brought them in today?',c:'many',o:['Saw a car online','A car on the lot','Just browsing','Trade-in value','Payment / numbers','Credit / approval','Test drive','Other'],when:g=>g.src!=='back',g:'What brings you in today?'},
  {k:'bbwhy',l:'Why did they come back?',c:'many',o:['Ready to buy','Bringing the decision-maker','More down / new budget','Has another offer','Another test drive','Trade appraisal','Other'],when:g=>g.src==='back'},
  {k:'saw',l:'What did they see or ask about?',c:'text',ph:'The black RAV4 on Facebook',when:g=>isLead(g)||g.src==='back'||(gF(g).here||[]).some(x=>/online|lot/i.test(x))},
  {k:'heard',l:'How did they hear about us?',c:'one',o:['Website','Facebook / Marketplace','Cars.com / AutoTrader','Drive-by','Referral','Repeat customer','Other']},
  {k:'heardx',l:'Who referred them?',c:'text',when:g=>gF(g).heard==='Referral'}]},
 {id:'car',t:'The car',peek:g=>{const v=g.sk&&IMAP.get(g.sk);return v?vname(v):gF(g).ymm||''},f:[
  {k:'sk',l:'Stock # (fills in the car)',c:'stock'},
  {k:'ymm',l:'Or what they have in mind',c:'text',ph:'An SUV under 30k, a Camry…',when:g=>!g.sk||!IMAP.get(g.sk),g:'Anything specific in mind?'},
  /* what they want, in taps: kind, use, brand, seats, how new. These drive "In stock that fits" (inventory.js invFit) */
  {k:'kind',l:'What kind?',c:'many',o:VKIND,g:'What kind of vehicle are you thinking?'},
  {k:'for',l:'Mostly for',c:'many',o:VFOR,g:'What will you use it for most?'},
  {k:'mk',l:'Brands they like',c:'many',o:g=>invMakes(g),when:g=>typeof INV!=='undefined'&&INV.length>0,g:'Any brands you like?'},
  {k:'seats',l:'Seats needed',c:'one',o:['5','7 or more'],when:g=>(gF(g).kind||[]).some(k=>/SUV|Minivan/.test(k))||(gF(g).for||[]).includes('Family / kids'),g:'How many people do you need to fit?'},
  {k:'yr',l:'How new?',c:'one',o:VYR,g:'How new are you hoping for?'},
  {k:'use',l:'Anything else about who drives it',c:'text',ph:'Her commute, 2 kids in car seats, a big dog'},
  {k:'must',l:'Must-haves',c:'many',o:['AWD / 4x4','3rd row','Leather','Sunroof','Low miles','Good on gas','Towing','CarPlay / tech','Other'],g:'Must-haves'},
  {k:'prio',l:'What matters more to them?',c:'one',o:['The payment','The vehicle'],when:g=>gF(g).pay!=='Cash'},
  {k:'fit',l:'In stock that fits',c:'fit',when:g=>typeof INV!=='undefined'&&!!INV.length&&!g.sk},
  {k:'fitx',l:'Does this car fit their week?',c:'one',o:['Fits','Not quite','Wrong car'],when:g=>!!(g.sk||gF(g).ymm)},
  {k:'fitw',l:'What might not work about it',c:'text',ph:'Car seats barely fit, 90 miles a day',when:g=>/Not|Wrong/.test(gF(g).fitx||'')},
  {k:'tf',l:'When are they buying?',c:'one',o:['Today','This week','This month','Just looking'],g:'When are you hoping to buy?'},
  {k:'shown',l:'Cars they looked at, and what they thought',c:'shown'}]},
 {id:'trade',t:'Trade-in',peek:g=>{const f=gF(g);return f.hastrade==='Yes'?(f.tymm||'Has a trade'):f.hastrade==='No'?'No trade':''},f:[
  {k:'hastrade',l:'Trading something in?',c:'one',o:YN,g:'Trading something in?'},
  {k:'tymm',l:'Year / make / model',c:'text',ph:'2016 Honda Civic',when:g=>gF(g).hastrade==='Yes',g:'What are you driving now?'},
  {k:'tmi',l:'Miles',c:'text',ph:'98,000',when:g=>gF(g).hastrade==='Yes'},
  {k:'cond',l:'Condition (their words)',c:'one',o:['Excellent','Good','Fair','Rough'],when:g=>gF(g).hastrade==='Yes'},
  {k:'owe',l:'Paid off or still owe?',c:'one',o:['Paid off','Still owe'],when:g=>gF(g).hastrade==='Yes'},
  {k:'oweamt',l:'About how much, and who with?',c:'text',ph:'$6,000 · Capital One',when:g=>gF(g).owe==='Still owe'},
  {k:'tpay',l:'Payment on it now',c:'text',ph:'$380',when:g=>gF(g).hastrade==='Yes'},
  {k:'twant',l:'What they think it’s worth',c:'text',ph:'$9,000',when:g=>gF(g).hastrade==='Yes'},
  {k:'kt',l:'Brought with them',c:'many',o:['Keys','Title','Payoff info'],when:g=>gF(g).hastrade==='Yes'},
  {k:'tg',l:'Their grade of the trade',c:'tg',when:g=>gF(g).hastrade==='Yes'||!!gF(g).tg}]},
 {id:'money',t:'Money',peek:g=>{const f=gF(g);return f.pay==='Cash'?'Cash'+(f.total?' · '+f.total:''):f.pay==='Outside lender'?'Own bank'+(f.olrate?' · '+f.olrate+'%':'')+(f.olok==='Yes'?' · approved':''):[f.mo?f.mo+'/mo':f.mor,f.down&&f.down+' down'].filter(Boolean).join(' · ')},f:[
  {k:'pay',l:'Paying by',c:'one',o:['Finance','Cash','Outside lender'],g:'Planning to'},
  {k:'mor',l:'Comfortable monthly range',c:'one',o:['Under $300','$300–400','$400–500','$500–600','$600+','Not sure'],when:g=>gF(g).pay!=='Cash',g:'Comfortable monthly payment'},
  {k:'mo',l:'Target payment',c:'text',ph:'$400',when:g=>gF(g).pay!=='Cash'},
  {k:'down',l:'Cash down',c:'text',ph:'$2,000',when:g=>gF(g).pay!=='Cash'},
  {k:'total',l:'Total budget',c:'text',ph:'$25,000',when:g=>gF(g).pay==='Cash'},
  {k:'olok',l:'Approved by their bank?',c:'one',o:['Yes','Not yet'],when:g=>gF(g).pay==='Outside lender'},
  {k:'olrate',l:'Rate their bank gave (APR)',c:'text',ph:'7.9',when:g=>gF(g).pay==='Outside lender'},
  {k:'credit',l:'Credit, in their words',c:'one',o:['Excellent','Good','Fair','Rebuilding','Not sure','Rather not say'],when:g=>gF(g).pay!=='Cash',g:'How would you describe your credit? (optional)'},
  {k:'capp',l:'Credit application',c:'capp',when:g=>gF(g).pay!=='Cash'}]},
 {id:'people',t:'Decision',peek:g=>{const f=gF(g);return [f.today&&'Today: '+f.today,f.who].filter(Boolean).join(' · ')},f:[
  {k:'who',l:'Who else decides?',c:'one',o:['Just them','Spouse / partner','Parent','Co-signer','Friend','Other']},
  {k:'whohere',l:'Where are they now?',c:'one',o:['Here with them','On FaceTime / phone','At home'],when:g=>gF(g).who&&gF(g).who!=='Just them'},
  {k:'today',l:'Buys today if the numbers work?',c:'one',o:['Yes','Maybe','No']},
  {k:'how',l:'How do they want to finish?',c:'one',o:['Here today','Come back in','From home']},
  {k:'stop',l:'What would stop them today?',c:'text',ph:'Payment over 450, wife hasn’t seen it'},
  {k:'temp',l:'Your read',c:'one',o:['Hot','Warm','Cold']}]},
 {id:'obj',t:'Objections',peek:g=>(gF(g).objs||[]).join(', '),f:[
  {k:'objs',l:'What they pushed back on',c:'many',o:['Price','Payment','Down payment','Trade value','Rate','Credit','Need to think','Talk to spouse','Shop around','Vehicle','Other']},
  {k:'objx',l:'Their exact words',c:'text',ph:'“I can get more for my Civic at Carvana”',when:g=>has(gF(g).objs)},
  {k:'handled',l:'How you handled it',c:'area',when:g=>has(gF(g).objs)},
  {k:'beat',l:'Did it land?',c:'one',o:['Yes','Still open'],when:g=>has(gF(g).objs)}]}];
const GFLD=Object.fromEntries(GSEC.flatMap(s=>s.f).map(f=>[f.k,f]));
const TEMPK={Hot:'hot',Warm:'warm',Cold:'cold'},TEMPL={hot:'Hot',warm:'Warm',cold:'Cold'};
const SRCK=Object.fromEntries(Object.entries(GSRC).map(([k,v])=>[v,k]));
/* read and write any field */
function gGet(g,k){if(k==='src')return GSRC[g.src]||'';if(k==='bbf')return GSRC1[gF(g).bbf]||'';if(k==='temp')return TEMPL[g.temp]||'';if(k==='sk')return g.sk||'';return gF(g)[k]}
function gSet(g,k,v){if(!g.f)g.f={};
  if(k==='src'){g.src=SRCK[v]||g.src;return}if(k==='bbf'){const b=Object.keys(GSRC1).find(x=>GSRC1[x]===v);if(b)g.f.bbf=b;else delete g.f.bbf;return}if(k==='temp'){g.temp=TEMPK[v]||g.temp;return}
  if(k==='sk'){g.sk=String(v||'').trim().toUpperCase().slice(0,14);return}
  if(Array.isArray(v)?!v.length:v===''||v==null)delete g.f[k];else g.f[k]=typeof v==='string'?v.slice(0,160):v}
const gShown=(g,fl)=>!fl.when||!!fl.when(g);

/* ===== talk tracks: low pressure, each with the reason it works ===== */
const PLAY={
 'Price':["Thanks for telling me straight. Is it the total or the payment that’s off?","One question gives you one thing to solve. Don’t go to the desk until you know what to ask for."],
 'Payment':["Let’s set a number you’re okay with and work back to a car that fits.","Solve it with the car, not with pressure. If the term changes, show them the total too."],
 'Down payment':["Thanks for telling me. Let me show you it with nothing down, next to some down. Which is closer to comfortable?","You gave them a choice, not a wall."],
 'Trade value':["Let me show you how we got there. What are you basing yours on?","People value what they own above what others would pay. Explain it, don’t argue."],
 'Rate':["Fair point. Here’s the total cost. If it’s too much, we can look at a less expensive car or more down.","You told the truth and left them in control."],
 'Credit':["You’re not the first. Bring proof of income and address, and I’ll update you even when there’s no news.","Kind and clear, with no false hope. Silence sounds like a no."],
 'Need to think':["That’s fair. Is it the car, the numbers or something else?","The first thing they say is rarely the whole reason. One question finds it."],
 'Talk to spouse':["Let’s call them together, so they can ask me anything.","The person who decides is now part of it, and the customer doesn’t have to sell it for you at home."],
 'Shop around':["Let’s put theirs next to ours, out the door, and compare every line.","A fair comparison builds trust, whichever way it lands. Never knock the other store."],
 'Vehicle':["That helps. What did it not do for you?","The reason tells you what to show next. Fixing the fit beats defending the wrong car."]};
const say=(s,y)=>({s,y}),dir=(d,y)=>({d,y});
const TIPS={
 why:g=>g.src==='internet'?[say('Thanks for reaching out online! You were looking at the ___, right? I have it pulled up for you.','Picking up where the online conversation left off shows them they were heard, and nobody has to start over.')]
  :g.src==='phone'?[say('Great to meet you in person! We talked about the ___ on the phone. Want to start with that one?','Honoring the phone conversation builds trust fast and keeps the promise that got them here.')]
  :g.src==='back'?[say('Good to see you again. You don’t have to start over. What’s the question you left with?','They came back, so pick up where you left off.'),dir('Check DriveCentric first: the car, the numbers and the question they left with.')]
  :[say('Welcome in! No rush at all. Looking at anything specific, or just getting ideas?','Permission to “just look” lowers their guard, so they actually talk to you.')],
 car:g=>{const f=gF(g),a=[];
  if(f.tf==='Just looking')a.push(say('Totally fine. My only goal today is to help you narrow it down, so when you’re ready it’s easy.','Taking the pressure off keeps them engaged instead of heading for the door.'));
  if(!f.use&&!has(f.must))a.push(say('What do you like most about what you drive now? What would you change?','Their answer tells you exactly what to show, and what to skip.'));
  if((g.sk||f.ymm)&&!gAt(g,'drive'))a.push(say('Let’s take it out for ten minutes. You’ll have this car long after today.','Every customer drives. Don’t wait to be asked, and don’t make it sound optional.'));
  return a},
 trade:g=>{const f=gF(g);return !f.hastrade?[say('Are you thinking of trading anything in, or keeping your current car?','An easy either/or. Never assume.')]
  :f.hastrade==='Yes'?[say('What do you think it’s worth?','You learn their number before the appraisal, so yours is no surprise.'),dir(gF(g).tg?'They graded it themselves on their phone. Walk it together and compare notes.':'Walk the car together and let them point out anything wrong first. Or show them the QR to grade it on their phone.','When they name the flaws, the appraisal feels fair instead of like a lowball.')]:[]},
 money:g=>{const f=gF(g),a=[];
  if(f.pay==='Cash')a.push(say('Cash keeps it simple. What total do you want to stay under, out the door?','They told you how they want to pay. Help them do it.'));
  else a.push(say('What monthly payment would feel comfortable, not stretched?','“Comfortable” invites an honest number instead of a lowball.'));
  if(f.credit==='Rebuilding')a.push(say('A lot of our buyers are rebuilding. That’s what we’re here for.','No shame means real answers, and real answers mean approvals.'));
  if(gNumsIn(g))a.push(dir('Put the sheet down, ask “How does that look to you?” and stop talking.','The first one to talk normally loses. Silence gives them room to think.'));
  if(f.pay==='Outside lender')a.push(say(`Let our lenders take a shot at it${f.olrate?'. Your bank said '+f.olrate+'%':''}. If we can’t beat it, you keep yours.`,'An outside approval is a number to beat, not a closed door. The credit app is how you find out.'));
  if(f.pay==='Finance'&&!f.capp)a.push(say('Want to see your real rate? The application takes a few minutes, right on your phone.','Real numbers end the payment guessing, and the deal moves before they cool off.'));
  return a},
 people:g=>{const f=gF(g),a=[say('If the numbers make sense, is this the one you’d want?','A soft “if” shows where they stand without putting them on the spot.')];
  if(!f.who)a.push(say('Is anyone else part of the decision?','Avoids the “I need to talk to my wife” surprise at the end.'));
  else if(f.who!=='Just them'&&f.whohere!=='Here with them')a.push(say('Would it help to FaceTime them so they can see it too?','Brings the decision-maker in now instead of losing the guest to “we’ll think about it.”'));
  if(f.today==='No'||f.today==='Maybe')a.push(say('No problem at all. What would you need to see to feel good about it?','Turns a no into a clear to-do list.'));
  return a},
 obj:g=>{const a=[dir('Agree first, find the real objection, then solve it.'),say('That makes sense. Other than that, is there anything else holding you back?','Separates the real objection from the smoke screen.')];
  (gF(g).objs||[]).forEach(o=>{if(PLAY[o])a.push({ob:o,s:PLAY[o][0],y:PLAY[o][1]})});return a}};

/* ===== the next move: the first thing on this list that isn't done yet ===== */
const RULES=[
 [g=>gWaits(g).some(w=>w.late),'Check in with your guest',null,say('You’ve waited too long, and I’m sorry. I’m going to find out exactly where it is and come right back.','Own the wait without excuses. “We’re really busy” tells them other people matter more.')],
 [g=>gNumsIn(g),'Show the numbers, then be quiet','money',say('Here’s the price, the payment and everything in between, on one sheet. How does that look to you?','Now stop talking. The first one to talk normally loses. If you fill the silence, you lower a number they may have been fine with.')],
 [g=>gNumsUp(g)&&!gAt(g,'drive')&&!g.dd&&!gAt(g,YES),'Go back and get the drive','car',say('You haven’t driven it yet, and that’s on me. Let’s do that now, then look at the numbers again.','They need the drive to decide. Owning it and going back saves some of these.'),'drive'],
 [g=>!g.fn,'Get their name','why',say('Welcome in, I’m ___. And you are?','Names first make it a conversation.')],
 [g=>g.src==='back'&&!has(gF(g).bbwhy),'Find out why they came back','why',say('Good to see you again! What brought you back in today?','The reason they came back is usually the reason they’ll buy. Let them say it.')],
 [g=>g.src==='back'&&!gF(g).bbf,'How did they first come in?','why',say('Remind me, did you first find us online, call in, or stop by?','Be-backs are sold from all three. Knowing which one shows the floor that following up pays off.')],
 [g=>isLead(g)&&!gF(g).saw,'Confirm what they asked about','why',say('You were asking about the ___, right? I have it pulled up.','Leads come in with a car in mind. Starting there honors the conversation that got them here.')],
 [g=>g.src!=='back'&&!has(gF(g).here),'Find out why they came in','why',say('What brought you in today? Did you see something online?','Their reason sets the whole visit, and it tells the desk where to jump in.')],
 [g=>!has(gF(g).kind)&&!has(gF(g).for)&&!g.sk,'Find out what kind and what for','car',say('Are you thinking SUV, truck or car? And what will it mostly be used for?','Two taps and the sheet pulls matching cars off the lot for you.')],
 [g=>has(gF(g).kind)&&!has(gF(g).mk)&&!g.sk&&typeof INV!=='undefined'&&INV.length,'Ask about brands','car',say('Any brands you love, or any you’d never drive?','Brand loyalty is real. It narrows the lot fast.')],
 [g=>!gF(g).use&&!has(gF(g).must)&&!has(gF(g).for),'Find out what they need','car',say('What will you use it for most? Anything that’s a must-have?','Two minutes of questions saves twenty minutes of showing the wrong cars.')],
 [g=>gF(g).pay!=='Cash'&&!gF(g).prio,'Ask what matters more','car',say('If you had to pick, does the payment or the vehicle matter more? Why?','Right car at the wrong payment still loses. Know this before you pick one.')],
 [g=>!g.sk&&!gF(g).ymm,'Narrow it to one car','car',say('Based on what you told me, I think this one fits. Want to take a look?','Showing one great match beats walking the whole lot.')],
 [g=>!gF(g).fitx&&!gAt(g,'drive'),'Check it against their week','car',say('Before we go further, tell me about your week. Where would this car have a hard time?','Even the car they picked can be the wrong one. Let them find the problem before they own it.')],
 [g=>gF(g).fitx==='Wrong car'&&!gAt(g,'drive'),'Change the car now','car',say('Let’s find one that does that. Here’s what you’d give up, and here’s what you’d get.','A lower payment can’t fix the wrong car. Name the trade-off before they find it.')],
 [g=>!gAt(g,'drive'),'Get the test drive','car',say('Let’s take it out for ten minutes. You’ll have this car long after today.','Every customer drives, even the sure ones. Don’t wait to be asked.'),'drive'],
 [g=>!gF(g).hastrade,'Ask about a trade','trade',say('Are you thinking of trading anything in, or keeping your current car?','Easy either/or. Trade equity can make the whole deal work.')],
 [g=>gF(g).hastrade==='Yes'&&!gF(g).twant,'Ask what their car is worth to them','trade',say('What do you think yours is worth?','Their number before the appraisal means no surprise later.')],
 [g=>gF(g).hastrade==='Yes'&&!gAt(g,'trade'),'Walk the trade together','trade',say('Mind if we take a look at yours together? Point out anything I should know.','When they name the flaws first, the appraisal feels fair.'),'trade'],
 [g=>gF(g).pay!=='Cash'&&!gF(g).mo&&!gF(g).mor,'Find a comfortable payment','money',say('What monthly payment would feel comfortable, not stretched?','Payment and down, not sticker price.')],
 [g=>!gF(g).who,'Check who else decides','people',say('Is anyone else part of the decision?','Find the other decision-maker now, not at the end.')],
 [g=>gF(g).who&&gF(g).who!=='Just them'&&gF(g).whohere==='At home','Bring the decision-maker in','people',say('Would it help to FaceTime them so they can see it too?','A quick video call beats “we’ll think about it.”')],
 [g=>!gF(g).today,'Ask the soft commitment question','people',say('If the numbers make sense, is this the one you’d want?','A soft “if” finds where they stand without pressure.')],
 [g=>has(gF(g).objs)&&gF(g).beat!=='Yes'&&!gF(g).handled,'Work the objection','obj',null],
 [g=>!gAt(g,'nums'),'Take it to the desk',null,say('Let me see what we can do on the numbers. There’s no obligation.','“No obligation” keeps them comfortable while you get the numbers.'),'nums'],
 [g=>!gF(g).dc,'Log it in DriveCentric',null,dir('Tap Copy for DriveCentric, paste it into their notes.')]];
function gNext(g){const r=RULES.find(([t])=>t(g));if(!r)return {t:'Great visit. Everything’s covered.',i:dir('Thank them by name and tell them exactly when you’ll be in touch, and what you’ll have answered by then.','Ending on a clear, kind promise is what they remember.')};
  let i=r[3];if(!i){const o=(gF(g).objs||[]).find(x=>PLAY[x]);i=o?{ob:o,s:PLAY[o][0],y:PLAY[o][1]}:say('That makes sense. Other than that, is there anything else holding you back?','Separates the real objection from the smoke screen.')}
  return {t:r[1],sec:r[2],i,step:r[4]}}

/* ===== follow-up plan: built from the result and the visit date ===== */
const CAD={
 open:[[0,'Text','Thank them for coming in, answer the question they left with, and confirm the next time'],[1,'Call','Follow up on what held them back with a new option or number'],[3,'Text','Bring something new about the car or their question. Don’t just check in'],[7,'Call','See where they are; invite them back in'],[14,'Email','New arrivals that fit what they want'],[30,'Call','Final check-in before long-term follow-up']],
 phone:[[0,'Text','Thank them, confirm the time they’re coming back, and send the car’s link'],[1,'Call','Confirm the day before or that morning'],[2,'Text','If they no-show: offer two new times']]};
function gPlan(g){if(g.st==='fin')return null;const base=new Date(g.at||now());return (gF(g).appt?CAD.phone:CAD.open).map(([d,how,what])=>{const t=new Date(base);t.setDate(t.getDate()+d);if(d===0&&gF(g).openq)what='Answer their question: “'+gF(g).openq+'”. Then confirm the next time';if(d===3&&(gF(g).objs||[]).some(o=>/Price|Payment|Down/.test(o)))what='Send one car that costs less, and say what they’d give up';return {date:t,day:d,how,what}})}
const pdate=d=>d.toLocaleDateString([],{weekday:'short',month:'numeric',day:'numeric'});

/* ===== names only: strip phone numbers and emails out of anything typed ===== */
const scrub=t=>String(t||'').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'').replace(/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g,'').replace(/[ \t]{2,}/g,' ').replace(/\s+,/g,',').trim();
const capW=w=>String(w||'').trim().replace(/\s+/g,' ').replace(/(^|[\s'’-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());

/* ===== quick fill: one sentence, typed or dictated, fills the sheet ===== */
const money=s=>{if(!s)return'';let t=String(s).replace(/[$,\s]/g,'').toLowerCase(),n=parseFloat(t);if(isNaN(n))return'';if(t.endsWith('k'))n*=1000;return '$'+Math.round(n).toLocaleString()};
const QSTOP=new Set('saw it its on seen she he they we likes liked trade trading traded with wants want stock stk owes owe owed hot warm cold budget down cash finance financing payment around under about for and miles mi looking paid at on is has credit test drive drove wife husband spouse who that from in to the a an his her my their per month mo'.split(' '));
const NOTNAME=new Set('Hot Warm Cold Cash Finance Fresh Walk Walk-in Internet Online Lead Phone Phone-up Called Came Appointment Appt Be-back Customer Guest Trade Trading Stock Wants Looking Interested Saw'.split(' '));
function qParse(raw){raw=scrub(raw);const t=' '+raw.replace(/\s+/g,' ')+' ',U={},m=re=>t.match(re);let x;
  if(/be[- ]?back|came back/i.test(t))U.src='Be-back';else if(/internet|online lead|web lead|\blead\b|email(?:ed)? (?:in|us)/i.test(t))U.src='Internet lead';else if(/phone[- ]?up|\bcalled\b|call[- ]in/i.test(t))U.src='Phone up';else if(/fresh[- ]?up|walk[- ]?in/i.test(t))U.src='Fresh up';
  if(x=m(/(?:name is|name's|this is|customer is|guest is)\s+([A-Z][\w'’-]+(?:\s+[A-Z][\w'’-]+){0,2})/))U.name=x[1];
  else{const t2=raw.replace(/^(?:fresh[- ]?up|walk[- ]?in|internet(?: lead)?|online lead|phone[- ]?up|phone|called(?: in)?|call[- ]in|be[- ]?back)\b[\s,:.-]*/i,'');const w=[];
    for(const word of t2.split(/\s+/)){const c=word.replace(/[,.;:]+$/,'');if(/^[A-Z][a-zA-Z'’-]+$/.test(c)&&!NOTNAME.has(c)){w.push(c);if(word!==c||w.length===3)break}else break}
    if(w.length)U.name=w.join(' ')}
  if(x=m(/\b(?:stock|stk)\s*(?:#|no\.?|number)?\s*:?\s*([A-Z0-9-]{3,})/i)||m(/#\s*([A-Z0-9-]{3,})/))U.sk=x[1].toUpperCase();
  let tradeIdx=-1;
  for(const a of t.matchAll(/\b((?:19|20)\d{2})\s+([A-Za-z][\w-]*)((?:\s+[A-Za-z0-9][\w-]*){0,5})/g)){const keep=[];
    /* stop at miles ("98k", "120000"), keep model numbers ("Model 3", "F-250") */
    for(const w of (a[2]+a[3]).trim().split(/\s+/)){if(QSTOP.has(w.toLowerCase())||/^\d+k$|^\d{4,}$/i.test(w))break;keep.push(w)}
    if(!keep.length||/^(or|and|newer|up|plus|and up)$/i.test(keep[0]))continue;const v=a[1]+' '+keep.join(' '),before=t.slice(Math.max(0,a.index-28),a.index);
    if(/trad|current|driving|drives|has an?|owns|their|his|her/i.test(before)){if(!U.tymm){U.tymm=v;U.hastrade='Yes';tradeIdx=a.index}}else if(!U.ymm)U.ymm=v}
  if(!U.tymm&&(x=m(/trad(?:e|ing)(?:[- ]in)?\s+(?:in\s+)?(?:a|an|my|his|her|their)?\s*([A-Za-z][\w-]+(?:\s+[A-Za-z0-9][\w-]+)?)/i))){const w=x[1].split(' ').filter(z=>!QSTOP.has(z.toLowerCase()));if(w.length){U.tymm=w.join(' ');U.hastrade='Yes';tradeIdx=x.index}}
  if(/no trade|not trading|without (?:a )?trade/i.test(t)){U.hastrade='No';delete U.tymm}
  if(x=m(/(\d{1,3}(?:,\d{3})+|\d{2,3}k|\d{4,6})\s*(?:mi\b|miles)/i)){const v=x[1].toLowerCase().endsWith('k')?(parseFloat(x[1])*1000).toLocaleString():x[1];if(tradeIdx>=0&&x.index>tradeIdx)U.tmi=v}
  /* "trading a 2014 Escape 120k owes 3k": a k-number right after the trade car is its miles */
  else if(tradeIdx>=0&&U.tymm&&(x=t.slice(tradeIdx).match(new RegExp(U.tymm.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*,?\\s*(\\d{2,3})k\\b','i')))&&+x[1]>=10)U.tmi=(+x[1]*1000).toLocaleString();
  if(x=m(/ow(?:e|es|ed|ing)\s*(?:about|around|like|roughly)?\s*(\$?\s?\d[\d,.]*k?)/i)){U.owe='Still owe';U.oweamt=money(x[1]);if(!U.hastrade)U.hastrade='Yes'}
  if(/paid off/i.test(t)){U.owe='Paid off';if(!U.hastrade)U.hastrade='Yes'}
  if(x=m(/(\$?\s?\d{2,4})\s*(?:\/\s*mo(?:nth)?\b|a month|per month|monthly|mo\b)/i)||m(/payment\s*(?:of|around|under|about|is|at)?\s*(\$?\s?\d{3,4})\b/i))U.mo=money(x[1]);
  if(x=m(/(\$?\s?\d[\d,.]*k?)\s+(?:cash\s+)?down\b/i)||m(/down(?:\s+payment)?\s*(?:of|is|:)?\s*(\$?\s?\d[\d,.]*k?)/i))U.down=money(x[1]);
  if(x=m(/(?:budget|spend|all in|out the door|otd)\s*(?:of|is|around|under|about)?\s*(\$?\s?\d[\d,.]*k?)/i))U.total=money(x[1]);
  if(/credit union|own bank|outside (?:lender|financing)|pre-?approved/i.test(t))U.pay='Outside lender';else if(/financ/i.test(t))U.pay='Finance';else if(/\bcash\b(?!\s+down)/i.test(t))U.pay='Cash';
  if(x=m(/\b(excellent|great|good|ok|okay|fair|bad|poor|rebuilding|no|low)\s+credit/i)||m(/\bcredit\s+(?:is\s+|score\s+is\s+|:\s*)?(?:kind of\s+|pretty\s+|really\s+)?(excellent|great|good|ok|okay|fair|bad|poor|rebuilding|low)\b/i)){const c=x[1].toLowerCase();U.credit={excellent:'Excellent',great:'Excellent',good:'Good',ok:'Good',okay:'Good',fair:'Fair'}[c]||'Rebuilding'}
  if(/just looking|browsing/i.test(t))U.tf='Just looking';else if(/this week/i.test(t))U.tf='This week';else if(/this month/i.test(t))U.tf='This month';else if(/\btoday\b/i.test(t))U.tf='Today';
  {const h=[];if(/online|website|facebook|marketplace|cars\.com|autotrader/i.test(t))h.push('Saw a car online');if(/just (looking|browsing)|browsing/i.test(t))h.push('Just browsing');if(/trade[- ]?in value|what.{0,20}trade.{0,10}worth/i.test(t))h.push('Trade-in value');if(h.length)U.here=h}
  if(/ready to buy/i.test(t))U.bbwhy=['Ready to buy'];
  if(x=m(/\b(hot|warm|cold)\b/i))U.temp=x[1][0].toUpperCase()+x[1].slice(1).toLowerCase();
  if(/\b(wife|husband|spouse|partner|fianc)/i.test(t))U.who='Spouse / partner';else if(/co-?sign/i.test(t))U.who='Co-signer';else if(/\b(mom|dad|mother|father|parent)/i.test(t))U.who='Parent';else if(/just (?:him|her|them)|decides alone/i.test(t))U.who='Just them';
  if(/facebook|marketplace/i.test(t))U.heard='Facebook / Marketplace';else if(/cars\.?com|autotrader/i.test(t))U.heard='Cars.com / AutoTrader';else if(/website|online|\bweb\b/i.test(t))U.heard='Website';else if(/referr/i.test(t))U.heard='Referral';else if(/drive[- ]?by|drove by/i.test(t))U.heard='Drive-by';else if(/repeat|bought (?:here )?before/i.test(t))U.heard='Repeat customer';
  const must=[];if(/awd|4x4|4wd|all[- ]wheel/i.test(t))must.push('AWD / 4x4');if(/3rd row|third row/i.test(t))must.push('3rd row');if(/leather/i.test(t))must.push('Leather');if(/sunroof|moonroof/i.test(t))must.push('Sunroof');if(/low mile/i.test(t))must.push('Low miles');if(/\bmpg\b|gas mileage|good on gas/i.test(t))must.push('Good on gas');if(/\btow/i.test(t))must.push('Towing');if(must.length)U.must=must;
  const ob=[];if(/price (?:is )?too high|too expensive|overpriced/i.test(t))ob.push('Price');if(/payment (?:is )?too high|payment too/i.test(t))ob.push('Payment');if(/think about it|sleep on it/i.test(t))ob.push('Need to think');if(/talk to (?:my |his |her )?(?:wife|husband|spouse|partner)/i.test(t))ob.push('Talk to spouse');if(/shop(?:ping)? around|compare|other dealer|carvana|carmax/i.test(t))ob.push('Shop around');if(/trade (?:value )?(?:too )?low|low on (?:the )?trade|more for (?:the |their |his |her )?(?:trade|car)/i.test(t))ob.push('Trade value');if(/\brate\b/i.test(t))ob.push('Rate');if(ob.length)U.objs=ob;
  /* what kind, what for, which brand */
  {const k=[];if(/\b(suv|crossover)s?\b/i.test(t))k.push('SUV');if(/\b(truck|pickup)s?\b/i.test(t)&&!/trad(e|ing)[^.]{0,25}truck/i.test(t))k.push('Truck');if(/\b(sedan|sedans)\b/i.test(t))k.push('Car / sedan');if(/\b(minivan|van)\b/i.test(t))k.push('Minivan');if(/\b(sports? car|fast|fun car|coupe)\b/i.test(t))k.push('Sporty');if(k.length)U.kind=k}
  {const f=[];if(/\bcommut/i.test(t))f.push('Commute');if(/\b(kids|family|car seats?)\b/i.test(t))f.push('Family / kids');if(/\b(work truck|for work|job site|contractor)\b/i.test(t))f.push('Work');if(/\b(tow|towing|haul|hauling|boat|camper|trailer)\b/i.test(t))f.push('Towing / hauling');if(/\broad ?trips?\b/i.test(t))f.push('Road trips');if(/\bfirst car\b/i.test(t))f.push('First car');if(f.length)U.for=f}
  if(typeof INV!=='undefined'&&INV.length){const mk=[...new Set(INV.map(v=>v.mk))].filter(b=>b&&new RegExp('\\b'+b.replace(/[-]/g,'[- ]?')+'s?\\b','i').test(t)&&!(U.tymm&&U.tymm.toLowerCase().includes(b.toLowerCase())&&!(U.ymm||'').toLowerCase().includes(b.toLowerCase())));if(mk.length)U.mk=mk}
  if(x=m(/\b(20[12]\d)\s*(?:or|and)\s*(?:newer|up)\b/i))U.yr=+x[1]>=2022?'2022 or newer':+x[1]>=2020?'2020 or newer':'2018 or newer';
  return U}
/* apply what quick fill found; returns the labels it filled */
function qApply(g,U){const out=[];
  if(U.name){const w=U.name.trim().split(/\s+/);if(!g.fn){g.fn=capW(w[0]).slice(0,30);out.push('First name')}if(w.length>1&&!g.ln){g.ln=capW(w.slice(1).join(' ')).slice(0,30);out.push('Last name')}}
  for(const [k,v] of Object.entries(U)){if(k==='name')continue;
    if(Array.isArray(v)){const cur=gGet(g,k)||[];gSet(g,k,[...new Set([...cur,...v])])}else gSet(g,k,v);
    out.push(k==='sk'?'Stock #':(GFLD[k]||{}).l||k)}
  return out}

/* ===== copy for DriveCentric: everything on the sheet, as text to paste into the notes ===== */
function gCopy(g){const f=gF(g),L=[],v=g.sk&&IMAP.get(g.sk);
  L.push(`GUEST: ${gName(g)} · ${srcLabel(g.src,gF(g).bbf)} · ${clock(g.at)}`,`Salesperson: ${g.sp}`);
  for(const s of GSEC){const rows=s.f.filter(fl=>gShown(g,fl)&&fl.k!=='src').map(fl=>{let val=gGet(g,fl.k);
      if(fl.c==='stock')val=val?(val+(v?' · '+vtxt(v):'')):'';if(fl.c==='shown')val=(val||[]).map(x=>x.x+(x.r?' ('+x.r+')':'')).join('; ');
      if(fl.c==='dt'&&val){const d=new Date(val);if(!isNaN(d))val=d.toLocaleString([],{weekday:'short',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})}
      val=Array.isArray(val)?val.join(', '):val;return val?`${fl.l}: ${val}`:''}).filter(Boolean);
    if(rows.length)L.push('',s.t.toUpperCase(),...rows)}
  if(g.notes&&g.notes.length)L.push('','WHAT THEY SAID',...g.notes.map(n=>`${clock(n.t)} ${n.x}`));
  const tl=gTimeline(g);if(tl.length>1)L.push('','VISIT',...tl.map(r=>`${clock(r.t)} ${r.l}`));
  if(typeof ppCopy==='function')L.push(...ppCopy(g));if(typeof rqCopy==='function')L.push(...rqCopy(g));
  const miss=CHK.filter(c=>!c.done(g));L.push('',`Visit score: ${gScore(g)}/${CHK.length}`+(miss.length?' · missed: '+miss.map(c=>c.l).join(', '):''));
  L.push(`Result: ${g.st==='fin'?'Sent to finance':g.st==='gone'?'Left · '+(GLEFT[g.left]||'other'):'Still on the lot'}${f.fu?' · follow up by '+f.fu:''}`);if(f.openq)L.push('Question they left with: '+f.openq);
  const pl=gPlan(g);if(pl&&g.st==='gone')L.push('','FOLLOW-UP PLAN',...pl.map(p=>`${pdate(p.date)} · ${p.how}: ${p.what}`));
  return L.join('\n')}
/* every stamp on the visit, in time order */
function gTimeline(g){const ts=g.ts||{},tx=g.tx||{},out=[];
  VSTEPS.forEach(s=>{if(ts[s.id])out.push({t:ts[s.id],l:s.l})});
  GWAIT.forEach(w=>{if(tx[w.e])out.push({t:tx[w.e],l:w.done})});
  if(g.end&&g.st!=='lot')out.push({t:g.end,l:g.st==='fin'?'Sent to finance':'Left'});
  return out.sort((a,b)=>a.t-b.t)}
