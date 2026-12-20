/* ===== The customer's own phone: a short, friendly page for one visit (opened from the QR on the salesperson's tablet) =====
   Link: hi.html#t=<this visit's private code>&u=<the store's Sheet link>. No board password lives here: the code opens only
   this guest's own questions, only while they're on the lot. Names only: no phone number, email or address is ever asked.
   With no &u= (practice mode) it works on the same device through the browser's storage. An AKRD product. */
'use strict';
const $h=id=>document.getElementById(id);
const escH=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HP=new URLSearchParams(location.hash.slice(1)),TOK=HP.get('t')||'',URL_=HP.get('u')||'',KEY='impex-fi-v1';
const LOGO='logo.png';
/* the questions they answer. Same options the salesperson sees, so answers drop straight into the sheet */
const STAR=['','Rough','Fair','Good','Great','Like new'];
const CARDS=[
 {id:'fit',t:'What are you looking for?',s:'Tap what fits. Skip anything.',q:[
   ['here','What brought you in today?','many',['Saw a car online','A car on the lot','Just browsing','Trade-in value','Payment / numbers','Credit / approval','Test drive','Other']],
   ['ymm','Any car in mind?','text','An SUV, a Camry, the black RAV4…'],
   ['kind','What kind of vehicle?','many',['SUV','Truck','Car / sedan','Minivan','Sporty','Not sure']],
   ['for','What will you use it for most?','many',['Commute','Family / kids','Work','Towing / hauling','Road trips','First car','Just for fun']],
   ['yr','How new are you hoping for?','one',['Any year','2018 or newer','2020 or newer','2022 or newer']],
   ['must','Must-haves','many',['AWD / 4x4','3rd row','Leather','Sunroof','Low miles','Good on gas','Towing','CarPlay / tech','Other']],
   ['use','Who drives it, and what for?','text','Commute, kids, work truck…'],
   ['tf','When are you hoping to buy?','one',['Today','This week','This month','Just looking']]]},
 {id:'trade',t:'Grade your trade',s:'Be honest. A fair grade now means no surprises at the appraisal.',q:[
   ['hastrade','Trading something in?','one',['Yes','No']],
   ['tymm','Year, make and model','text','2016 Honda Civic',f=>f.hastrade==='Yes'],
   ['tmi','About how many miles?','text','98,000',f=>f.hastrade==='Yes'],
   ['tg.ext','The outside','stars',null,f=>f.hastrade==='Yes'],
   ['tg.int','The inside','stars',null,f=>f.hastrade==='Yes'],
   ['tg.tires','The tires','stars',null,f=>f.hastrade==='Yes'],
   ['tg.lights','Any warning lights on?','one',['None','Check engine','Other light'],f=>f.hastrade==='Yes'],
   ['tg.acc','Any accidents?','one',['None','Minor','Major'],f=>f.hastrade==='Yes'],
   ['tg.smoke','Smoked in or pets?','one',['Neither','Pets','Smoked in'],f=>f.hastrade==='Yes'],
   ['tg.keys','How many keys?','one',['2 or more','1'],f=>f.hastrade==='Yes'],
   ['owe','Paid off or still owe?','one',['Paid off','Still owe','Lease'],f=>f.hastrade==='Yes'],
   ['twant','What do you think it’s worth?','text','$9,000',f=>f.hastrade==='Yes'],
   ['tg.note','Anything we should know about it?','text','New brakes, small dent on the back bumper…',f=>f.hastrade==='Yes']]},
 {id:'money',t:'Budget comfort',s:'Optional. This just helps us show the right cars.',q:[
   ['pay','Planning to','one',['Finance','Cash','Outside lender']],
   ['mor','Comfortable monthly payment','one',['Under $300','$300–400','$400–500','$500–600','$600+','Not sure'],f=>f.pay!=='Cash'],
   ['down','Cash down (if any)','text','$2,000',f=>f.pay!=='Cash'],
   ['calc','','calc',null],
   ['who','Anyone else part of the decision?','one',['Just me','Spouse / partner','Parent','Co-signer','Friend']]]},
 {id:'capp',t:'Credit application',s:'Secure, and right on your phone. It saves time when you’re ready.',when:(f,o)=>f.pay!=='Cash'&&!!o.capUrl,q:[]}];
let O=null,F={},card=0,sending=false,done=false;
const get=k=>{if(k.startsWith('tg.'))return (F.tg||{})[k.slice(3)];return F[k]};
const put=(k,v)=>{if(k.startsWith('tg.')){F.tg=F.tg||{};if(v===''||v==null)delete F.tg[k.slice(3)];else F.tg[k.slice(3)]=v;return}if(v===''||v==null||(Array.isArray(v)&&!v.length))delete F[k];else F[k]=v};
const SCRUB=t=>String(t||'').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'').replace(/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g,'').trim().slice(0,160);

/* ---------- talking to the store ---------- */
async function load(){
  if(URL_){const r=await fetch(URL_+'?'+new URLSearchParams({a:'me',t:TOK}),{cache:'no-store'});const j=await r.json();if(j.status!==200)throw j.status;return j}
  const s=JSON.parse(localStorage.getItem(KEY)||'null'),g=s&&Object.values(s.g||{}).find(x=>x.mt===TOK&&x.st==='lot');if(!g)throw 404;
  return {g:{fn:g.fn,sp:(g.sp||'').split(' ')[0],f:pick(g.f||{})},capUrl:s.capUrl||''}}
async function send(){
  if(URL_){const r=await fetch(URL_,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({a:'me',t:TOK,ans:F})});const j=await r.json();if(j.status!==200)throw j.status;return}
  const s=JSON.parse(localStorage.getItem(KEY)||'null'),g=s&&Object.values(s.g||{}).find(x=>x.mt===TOK&&x.st==='lot');if(!g)throw 404;
  meMerge(g,F,Date.now());localStorage.setItem(KEY,JSON.stringify(s));
  try{window.dispatchEvent(new StorageEvent('storage',{key:KEY,newValue:localStorage.getItem(KEY)}))}catch(e){}}
/* what the customer may see back: only their own answers */
const ALLOW=['here','kind','for','yr','ymm','must','use','tf','hastrade','tymm','tmi','owe','twant','tg','pay','mor','down','who','capp'];
function pick(f){const o={};ALLOW.forEach(k=>{if(f[k]!=null)o[k]=f[k]});return o}
/* same rules as the Sheet's script: clean, then fill in only what the salesperson hasn't */
function meMerge(g,ans,t){const c={};ALLOW.forEach(k=>{let v=ans[k];if(v==null)return;
    if(k==='tg'&&typeof v==='object'){const o={};['ext','int','tires'].forEach(x=>{const n=+v[x];if(n>=1&&n<=5)o[x]=Math.round(n)});['lights','acc','smoke','keys','note'].forEach(x=>{if(v[x])o[x]=SCRUB(v[x]).slice(0,x==='note'?160:30)});o.by='guest';o.at=t;v=o}
    else if(Array.isArray(v))v=v.slice(0,10).map(x=>SCRUB(x).slice(0,40)).filter(Boolean);else v=SCRUB(v);
    if(k==='who'&&v==='Just me')v='Just them';
    if((Array.isArray(v)&&v.length)||(typeof v==='string'&&v)||(typeof v==='object'&&!Array.isArray(v)))c[k]=v});
  g.f=g.f||{};for(const k in c){const cur=g.f[k];if(k==='tg'||cur==null||cur===''||(Array.isArray(cur)&&!cur.length))g.f[k]=c[k]}
  if(c.capp==='Yes')g.f.capp='Yes';g.cf=c;g.cfAt=t;g.up=t}

/* ---------- the page ---------- */
const visible=()=>CARDS.filter(c=>!c.when||c.when(F,O));
let HPC=null,HOL={olok:'',olrate:''}; // the payment explorer's sliders for this visit (paycalc.js); their bank's approval stays on this phone
function q(row){const [k,l,type,opt,when]=row;if(when&&!when(F))return '';const v=get(k);
  if(type==='calc'){if(typeof pcHtml!=='function')return '';if(!HPC)HPC=pcState({down:F.down,trade:F.twant});return `<div id="hpc">${pcHtml(HPC)}</div>`}
  if(type==='one'||type==='many'){const a=Array.isArray(v)?v:v?[v]:[];return `<div class="hq"><span class="hl">${escH(l)}</span><div class="hc">${opt.map(o=>`<button type="button" data-k="${k}" data-v="${escH(o)}" data-t="${type}" aria-pressed="${a.includes(o)}">${escH(o)}</button>`).join('')}</div></div>`}
  if(type==='stars'){const n=+v||0;return `<div class="hq"><span class="hl">${escH(l)} <b class="hsw">${n?STAR[n]:''}</b></span><div class="hst" role="radiogroup" aria-label="${escH(l)}">${[1,2,3,4,5].map(i=>`<button type="button" role="radio" aria-checked="${n===i}" aria-label="${STAR[i]}" data-k="${k}" data-v="${i}" data-t="star" class="${i<=n?'on':''}">★</button>`).join('')}</div></div>`}
  return `<div class="hq"><label class="hl" for="q_${k}">${escH(l)}</label><input id="q_${k}" data-k="${k}" value="${escH(v||'')}" placeholder="${escH(opt||'')}" autocomplete="off"></div>`}
function grade(){const t=F.tg||{},a=['ext','int','tires'].map(k=>+t[k]||0).filter(Boolean);if(!a.length)return '';const m=a.reduce((x,y)=>x+y,0)/a.length;
  const L=m>=4.6?'A':m>=4?'A−':m>=3.6?'B+':m>=3.2?'B':m>=2.8?'B−':m>=2.4?'C+':m>=2?'C':'D';return `<div class="hgr" aria-live="polite"><span class="hgl" data-l="${L}">${L}</span><span>Your grade so far</span></div>`}
function draw(){const app=$h('hi');document.body.classList.add('ready');if(!O){return}const V=visible();card=Math.min(card,V.length);
  if(done||card>=V.length){app.innerHTML=`<div class="hdone"><div class="hcheck">✓</div><h1>Thank you, ${escH(O.g.fn||'')}!</h1><p>${escH(O.g.sp||'Your salesperson')} has your answers${F.tg?' and your trade grade':''}. Sit back. They’ll be right with you.</p>
    <button type="button" class="hghost" id="hedit">Change an answer</button></div>`;$h('hedit').onclick=()=>{done=false;card=0;draw()};return}
  const c=V[card];app.innerHTML=`<div class="hprog">${V.map((x,i)=>`<i class="${i<card?'d':i===card?'c':''}"></i>`).join('')}</div>
   <section class="hcard" data-c="${c.id}"><h1>${escH(c.t)}</h1><p class="hs">${escH(c.s)}</p>${c.id==='trade'?grade():''}
    ${c.id==='capp'?`<a class="hgo" href="${escH(O.capUrl)}" target="_blank" rel="noopener" id="hcapp">Start the application</a><p class="hs" style="margin-top:14px">When you’re done, come back here:</p>
      <div class="hc">${['Started it','I finished it'].map((l,i)=>`<button type="button" data-k="capp" data-v="${i?'Yes':'Sent'}" data-t="one" aria-pressed="${F.capp===(i?'Yes':'Sent')}">${l}</button>`).join('')}</div>`:''}
    ${c.q.map(q).join('')}</section>
   <div class="hnav">${card?'<button type="button" class="hghost" id="hback">Back</button>':'<span></span>'}<button type="button" class="hgo" id="hnext">${card===V.length-1?`Send to ${escH(O.g.sp||'my salesperson')}`:'Next'}</button></div>`;
  if($h('hback'))$h('hback').onclick=()=>{card--;draw();scrollTo(0,0)};
  $h('hnext').onclick=async()=>{if(sending)return;sending=true;$h('hnext').textContent='Sending…';try{await send();card++;if(card>=visible().length)done=true}catch(e){toast('Couldn’t send. Check your signal and try again.')}sending=false;draw();scrollTo(0,0)};
  const pc=$h('hpc');if(pc){pcBind(pc,HPC,u=>{put('mor',u.mor);if(u.down)put('down',pcMoney(u.down));HPC.open=true;draw();toast('Saved. '+pcMoney(u.mo)+' a month is your comfortable payment.')},
    a=>{HPC.open=true;if(a.pay)put('pay',a.pay);if('olok' in a)HOL.olok=a.olok;if('olrate' in a)HOL.olrate=a.olrate;if(a.capp&&!F.capp){F.capp='Sent';send().catch(()=>{})}draw()});
    pcNext(pc,HPC,{pay:F.pay||'',capUrl:O.capUrl||'',capp:F.capp||'',olok:HOL.olok,olrate:HOL.olrate})}
  if($h('hcapp'))$h('hcapp').onclick=()=>{if(!F.capp){F.capp='Sent';send().catch(()=>{});setTimeout(draw,300)}}}
function toast(t){const e=$h('htoast');e.textContent=t;e.className='show';setTimeout(()=>e.className='',3200)}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const k=b.dataset.k,v=b.dataset.v,t=b.dataset.t;
  if(t==='many'){const a=(get(k)||[]).slice(),i=a.indexOf(v);if(i>=0)a.splice(i,1);else a.push(v);put(k,a)}
  else if(t==='star')put(k,+v);else put(k,get(k)===v?'':v);
  const y=scrollY;draw();scrollTo(0,y)});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k)put(k,SCRUB(e.target.value))});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k)put(k,SCRUB(e.target.value))}); // no redraw here, so a tap right after typing still lands
(async()=>{const app=$h('hi');
  if(!TOK){document.body.classList.add('ready');app.innerHTML='<div class="hdone"><h1>This link isn’t complete</h1><p>Ask your salesperson to show you the QR code again.</p></div>';return}
  try{O=await load();F=Object.assign({},O.g.f||{});if(F.who==='Just them')F.who='Just me';$h('hhi').textContent=`Hi ${O.g.fn||'there'}!`;$h('hsub').textContent=`While ${O.g.sp||'we'} gets things ready, a few quick taps help us find your perfect fit.`;draw()}
  catch(e){document.body.classList.add('ready');app.innerHTML=`<div class="hdone"><h1>${e===404?'This visit has wrapped up':'We couldn’t reach the store'}</h1><p>${e===404?'Thanks for coming in! If you’re still here, ask your salesperson for a fresh code.':'Check your signal and refresh the page.'}</p></div>`}})();
