/* ===== Guest sheet: walk-ins and phone-ups, from hello to finance =====
   Names only (first and last). No phone, no email: DriveCentric keeps those. */
'use strict';
const GSRC={walk:'Walk-in',phone:'Phone-up',appt:'Appointment',back:'Be-back'};
const GWHY={car:'A specific car',shop:'Shopping around',trade:'Trading in',pay:'Payment / numbers',other:'Something else'};
const GTEMP={cold:['Cold','#7fb8ff'],warm:['Warm','#f8d43b'],hot:['Hot','#ff8a6b']};
/* id, label, kind: 0 = step, 1 = tapping it calls the desk, 2 = ready for finance */
const GSTEP=[['greet','Greeted',0],['needs','Needs',0],['pick','Picked a car',0],['drive','Test drive',0],['trade','Trade walk',1],['nums','Numbers',1],['to','Manager T.O.',1],['yes','Said yes',2]];
const GLEFT={back:'Coming back',look:'Just looking',pay:'Payment',credit:'Credit',else:'Bought elsewhere',other:'Other',fin:'Left from finance'};
const gName=g=>(g.fn+' '+g.ln).trim();
const gAll=()=>Object.values(S.g||{});
const gLot=()=>gAll().filter(g=>g.st==='lot');
const gMine=me=>gAll().filter(g=>g.sp===me);
const gOrder=g=>(g.ask&&!g.ask.ok?0:g.step===7?1:2)*10+(g.temp==='hot'?0:g.temp==='warm'?1:2);
const gStale=g=>g.st==='lot'&&now()-(g.up||g.at)>15*60000;
function gupd(id,fn){act(()=>{const g=S.g[id];if(!g)return;fn(g);g.up=now()})}
function gSteps(g,big){return `<div class="gst${big?' big':''}" role="img" aria-label="${esc(GSTEP[g.step][1])}">${GSTEP.map((s,k)=>`<i class="${k<g.step?'d':k===g.step?'c':''}${s[2]===1?' dk':''}"></i>`).join('')}</div>`}
