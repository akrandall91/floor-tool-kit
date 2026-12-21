/* Showroom OS · an AKRD product (AK Randall Digital, akrandall.com).
   Shared by every screen: the board's data, saving and live updates, sound, small helpers and page start-up.
   Each page loads this, then the shared parts it needs, then its own script, which ends by calling page({...}). */
'use strict';
const AKRD_URL='https://akrandall.com',KEY='impex-fi-v1',PKEY='impex-fi-prefs',IKEY='impex-fi-inv',LOGO='logo.png';
/* every screen: file name, name in the menu */
const PAGES=[['gm','GM view'],['desk','Desk'],['manager','Manager phone'],['office','Office'],['guests','Guest sheet'],['sales','Salesperson'],['tv','Customer TV'],['board','Sales board'],['fairness','Fairness'],['admin','Admin'],['demo','▶ Demo']];
const ROSTER=[["Quintinn Phillips",12.5],["Rick Lanier",11],["Geoffrey Taylor",11],["Rouhi Alameddine",10.5],["Kimi Eichel",10.5],["Gaige Hawotte",9],["Gus Fuentes",8.5],["Preston McKinnon",8.5],["Casey Smith",8.5],["Nour Ibrahim",7],["Juan Suarez",7],["Trey Clark",7],["Shaun Ball",6.5],["Erika Amador",6.5],["Andrew Randall",6],["Ruben Garcia",6],["Bryan Gomez",6],["Cristhian Serna",5.5],["Brandon Helms",5],["Joshua Parrish",5],["Jacob Nigh",5],["Javan Waden",5],["Samuel Batts",4.5],["Jose Jimenez",4],["Kelvin Alexander",4],["Michael Allen",4],["Ali Hamze",3],["Shafan Asif",2],["Christian Burke",2]]; // [name, units this month, team (A, B or blank)]: starts practice mode and an empty Sheet. Teams are set in Admin.
const FIN=['Devin','Priya','Jordan','Alexis','Sam','Renee'];
const DESK=[['Carla','A'],['Mike','A'],['Tony','A'],['Dana','B'],['Luis','B'],['Beth','B']];
const zn=n=>Array(n).fill(0),z7=()=>zn(7);
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const defHours=(o,c)=>DAYS.map((_,k)=>k===0?'':(o||9)+'-'+(c||20));
const spRow=(n,u,t)=>({n,u,w:z7(),st:0,pr:0,t:t||''});
const newMgr=(n,i)=>({n,s:'in',line:[],c:0,f:0,mc:0,mf:0,flash:0,o:i+1,h:defHours(),ov:''});
const fresh=()=>({m:FIN.map(newMgr),d:DESK.map(([n,t])=>({n,t})),
  ptr:{cash:0,finance:0},skip:{cash:zn(FIN.length),finance:zn(FIN.length)},deals:{},seq:1,log:[],over:[],durs:[],
  team:{A:{t:0,mo:0},B:{t:0,mo:0}},alerts:[],call:null,celeb:null,off:0,thr:20,sp:ROSTER.map(([n,u,t])=>spRow(n,u,t)),owed:{cash:zn(FIN.length),finance:zn(FIN.length)},pull:[],store:'Impex Auto Sales',pin:'1234',open:9,close:20,day:'',mon:'',
  td:[],post:{},wk:z7(),goal:500,rev:'',g:{},gx:[],gseq:1,sv:[],
  gong:'both',fx:'full',ev:[],gq:{},lr:{},ex:{},exseq:1,pp:{}}); // pp: proposals from DriveCentric waiting for their guest to arrive (proposal.js) // ex: expected guests sent from the DC Dialer (expected.js)
function migrate(s){if(!s||typeof s!=='object'||!Array.isArray(s.m))return migrateProc(fresh());const f=fresh();for(const k in f)if(s[k]==null)s[k]=f[k];
  s.m.forEach((m,i)=>{if(m.o==null)m.o=i+1;if(!Array.isArray(m.h)||m.h.length!==7)m.h=defHours(s.open,s.close);if(m.ov==null)m.ov=''});
  const n=s.m.length;['skip','owed'].forEach(k=>['cash','finance'].forEach(t=>{let a=Array.isArray(s[k][t])?s[k][t]:[];a=a.slice(0,n);while(a.length<n)a.push(0);s[k][t]=a}));
  ['cash','finance'].forEach(t=>{if(!(s.ptr[t]>=0&&s.ptr[t]<n))s.ptr[t]=0});
  if(!Array.isArray(s.d)||!s.d.length)s.d=f.d;
  s.sp.forEach(x=>{if(!Array.isArray(x.w)||x.w.length!==7)x.w=z7();if(x.st==null)x.st=0;if(x.pr==null)x.pr=0;if(x.t==null)x.t=''});
  if(!s.sp.length)s.sp=ROSTER.map(([n,u,t])=>spRow(n,u,t));
  Object.values(s.g||{}).forEach(g=>{if(g.src==='walk')g.src='fresh';else if(g.src==='appt')g.src='internet'});
  if(!Array.isArray(s.ev))s.ev=[];if(typeof s.gq!=='object'||Array.isArray(s.gq))s.gq={};if(typeof s.lr!=='object'||Array.isArray(s.lr))s.lr={};if(typeof s.ex!=='object'||Array.isArray(s.ex))s.ex={};if(!(s.exseq>0))s.exseq=1;if(typeof s.pp!=='object'||Array.isArray(s.pp))s.pp={};
  if(!Array.isArray(s.wk)||s.wk.length!==7)s.wk=z7();if(!Array.isArray(s.td))s.td=[];if(typeof s.post!=='object'||Array.isArray(s.post))s.post={};if(typeof s.g!=='object'||Array.isArray(s.g))s.g={};
  return migrateProc(s)} // steps, checklist and visit score: saved by id (process.js)

let P={};try{P=JSON.parse(localStorage.getItem(PKEY))||{}}catch(e){}
if(!Array.isArray(P.recent))P.recent=[];if(P.me==null)P.me=0;if(P.spme==null)P.spme='';if(!P.open)P.open={car:1,cust:1,hand:0};
const saveP=()=>{try{localStorage.setItem(PKEY,JSON.stringify(P))}catch(e){}};
let S;try{S=migrate(JSON.parse(localStorage.getItem(KEY)))}catch(e){S=fresh()}
if(S.me!=null){P.me=S.me;delete S.me}if(S.spme!=null){if(!P.spme)P.spme=S.spme;delete S.spme}saveP();

const $=id=>document.getElementById(id);
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const short=n=>{const p=String(n).trim().split(/\s+/);return p.length>1?p[0]+' '+p[p.length-1][0]+'.':p[0]};
const first=n=>String(n||'').trim().split(/\s+/)[0];
const ini=n=>(String(n||'?').trim()[0]||'?').toUpperCase();
const tvName=d=>d.hide?'Guest':short(d.cu);
const tvCar=d=>d.hide?'':(d.vn||'');
const model=d=>{const p=String(d.vn||'').split(' ');return p.length>2?p.slice(2).join(' '):(p[1]||'car')};
const TY=t=>t==='cash'?'Cash':'Finance',tcl=t=>t==='cash'?'pc':'pf';

/* sound: browsers only allow it after one tap, so screens that need it show a button until then */
let AC=null,soundOn=false;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(AC.state==='suspended')AC.resume().catch(()=>{});return AC}
function tone(seq,vol,type){const a=audio();if(!a||a.state!=='running')return false;const t0=a.currentTime;
  seq.forEach(([f,at,len])=>{len=len||.45;const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t0+at);g.gain.exponentialRampToValueAtTime(vol||.2,t0+at+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+at+len);o.connect(g).connect(a.destination);o.start(t0+at);o.stop(t0+at+len+.05)});return true}
const SOUNDS={call:[[660,0,.5],[880,.22,.5]],deal:[[523,0,.35],[659,.15,.35],[784,.3,.6]],desk:[[880,0,.25],[880,.3,.25],[880,.6,.25]],pull:[[784,0,.3],[988,.18,.5]],
  celeb:[[523,0,.25],[659,.18,.25],[784,.36,.25],[1047,.54,.9],[784,.9,.25],[1047,1.08,1.2]],accept:[[392,0],[523,.12],[659,.24],[784,.36],[1047,.5,.8]],signed:[[523,0],[784,.18],[1047,.36]],
  car:[[440,0],[440,.25],[660,.5],[880,.75,.7]],moment:[[784,0],[1047,.14]],tick:[[1047,0,.12]]};
/* a struck gong: low, slightly out-of-tune partials that ring out for a few seconds */
function gongSound(vol){const a=audio();if(!a||a.state!=='running')return;const t0=a.currentTime,v=vol||.35;
  [[98,1,5.5],[147.6,.55,4.2],[196.9,.42,3.6],[263.1,.3,3],[331.7,.22,2.4],[412.4,.15,1.8],[527,.09,1.3]].forEach(([f,g0,len])=>{const o=a.createOscillator(),g=a.createGain();
    o.type='sine';o.frequency.setValueAtTime(f*1.03,t0);o.frequency.exponentialRampToValueAtTime(f,t0+.4);
    g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(v*g0,t0+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+len);o.connect(g).connect(a.destination);o.start(t0);o.stop(t0+len+.05)});
  const n=a.createBufferSource(),b=a.createBuffer(1,a.sampleRate*.08,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);
  const ng=a.createGain();ng.gain.value=v*.5;n.buffer=b;n.connect(ng).connect(a.destination);n.start(t0)}
function ping(k,buzz){if(k==='gong'){gongSound();if(buzz&&navigator.vibrate)try{navigator.vibrate(buzz)}catch(e){}return}tone(SOUNDS[k],.2,k==='celeb'||k==='car'?'triangle':'sine');if(buzz&&navigator.vibrate)try{navigator.vibrate(buzz)}catch(e){}}
function sndBtn(){let b=$('snd');const need=PAGE.sound&&!soundOn;
  if(need&&!b){b=document.createElement('button');b.id='snd';b.className='snd';b.type='button';b.textContent='🔔 Tap to turn on sound';document.body.appendChild(b)}
  else if(!need&&b)b.remove()}
function unlockSound(){const a=audio();if(!a)return;const ok=()=>{soundOn=a.state==='running';sndBtn()};if(a.state==='running')ok();else a.resume().then(ok).catch(()=>{})}
document.addEventListener('pointerdown',unlockSound,{capture:true});document.addEventListener('keydown',unlockSound,{capture:true});

/* keep screens awake */
let wake=null;
async function keepAwake(){if(!('wakeLock' in navigator)||document.visibilityState!=='visible')return;
  try{if(PAGE.awake&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){}}

/* new version on GitHub Pages: reload by itself when nobody is typing.
   Compares the files this page loaded (from the browser's cache) with what the website has now. */
const FILES=[location.pathname,...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(x=>x.src||x.href).filter(u=>u.startsWith(location.origin))];
const stamp=async(u,o)=>{const r=await fetch(u,o);return r.ok?(r.headers.get('ETag')||r.headers.get('Last-Modified')||'').replace('W/',''):''};
let newBuild=false,loadedStamps=null;
async function checkBuild(){
  try{if(!loadedStamps)loadedStamps=await Promise.all(FILES.map(u=>stamp(u,{cache:'force-cache'})));
    const live=await Promise.all(FILES.map(u=>stamp(u,{method:'HEAD',cache:'no-store'})));
    if(live.some((x,k)=>x&&loadedStamps[k]&&x!==loadedStamps[k]))newBuild=true}catch(e){}
  tryReload()}
function tryReload(){if(!newBuild||pend.length||inflight||PAGE.busy&&PAGE.busy())return;const a=document.activeElement;
  if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)&&a.value)return;newBuild=false;
  Promise.all(FILES.map(u=>fetch(u,{cache:'reload'}).catch(()=>{}))).finally(()=>location.reload())}

let V=0,remoteV=0,skew=0,pend=[],inflight=false,connOk=true;
/* The board lives in a Google Sheet, reached through a Google Apps Script web app.
   Each device is connected once by opening a setup link (?c=...). Admin > Screen links gives links that already carry it.
   Without a setup link (WEB is null) the page is in practice mode: everything stays in this browser. */
const WKEY='impex-web',WQ=new URLSearchParams(location.search);
let WEB=null;try{WEB=JSON.parse(localStorage.getItem(WKEY)||'null')}catch(e){}
if(WQ.get('c')){try{const c=JSON.parse(atob(WQ.get('c').replace(/-/g,'+').replace(/_/g,'/')));if(c&&c.u&&c.k){if(/\/dev$/.test(c.u)){WEB=null;localStorage.removeItem(WKEY);window.DEVLINK=1}else{WEB=c;localStorage.setItem(WKEY,JSON.stringify(c))}}}catch(e){}
  WQ.delete('c');history.replaceState(null,'',location.pathname+(WQ.toString()?'?'+WQ:'')+location.hash)}
const pageURL=(name,arg)=>new URL('.',location.href).href+name+'.html'+webLink()+(arg?'#'+arg:''); // a link that also connects the device
const webLink=()=>WEB?'?c='+btoa(JSON.stringify(WEB)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''):'';
/* one call to the Apps Script: a = action, body = what to save (leave out to read). The answer carries its own status. */
let netMax=25000; // a request that hangs on bad Wi-Fi is dropped and tried again, so it can't hold up later taps
async function api(a,body){
  const q={k:WEB.k,a},signal=AbortSignal.timeout(netMax);
  const r=body?await fetch(WEB.u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...body,...q}),signal})
    :await fetch(WEB.u+'?'+new URLSearchParams(q),{cache:'no-store',signal});
  return r.ok?r.json():{status:r.status}}
const rt=()=>Date.now()+(WEB?skew:0);
const now=()=>WEB?rt():Date.now()+S.off;
const saveLocal=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
function trim(hard){const n=hard?12:30;if(S.log.length>n)S.log.length=n;if(S.over.length>(hard?10:30))S.over.length=hard?10:30;if(S.pull.length>(hard?8:20))S.pull.length=hard?8:20;
  if(S.td.length>(hard?25:70))S.td.length=hard?25:70;if(S.alerts.length>12)S.alerts=S.alerts.slice(-12);if(S.ev.length>(hard?12:30))S.ev=S.ev.slice(-(hard?12:30));for(const k in S.gq)if(now()-S.gq[k].at>6*3600000)delete S.gq[k];
  for(const k in S.ex){const x=S.ex[k],done=x.arr||x.ns;if(done?now()-done>12*3600000:now()-(x.at||x.made)>36*3600000)delete S.ex[k]}
  for(const k in S.pp)if(now()-(S.pp[k].at||0)>8*3600000)delete S.pp[k];
  const t=now();for(const k in S.post)if(t-S.post[k].at>6*3600000)delete S.post[k];for(const k in S.g){const g=S.g[k];if(g.st!=='lot'&&t-(g.up||g.at)>(hard?3600000:4*3600000)){S.gx.push(gRow(g));delete S.g[k]}}}
/* the part of a guest the day's numbers need; kept in S.gx after the full guest is cleared off the board */
const gRow=g=>({sp:g.sp,src:g.src,st:g.st,left:g.left||'',at:g.at,end:g.end||0,rw:g.rw||0,rn:g.rn||0});
function act(fn){
  try{fn()}catch(e){console.error(e)}
  trim(false);
  if(!WEB){saveLocal();render();return}
  pend.push(fn);render();flush();
}
let trimmed=0,tried=[];
/* Each save carries an id, and the board keeps the last few. If a save landed but its answer got lost, the retry finds its id there and isn't applied twice. */
async function flush(){
  if(inflight||!pend.length)return;inflight=true;const n=pend.length,id=Math.random().toString(36).slice(2,9);
  tried.push([id,n]);S.sv=[id,...S.sv].slice(0,20);
  try{
    const r=await api('state',{base:V,s:S});
    if(r.status===200){V=r.v;pend.splice(0,n);tried=[];setConn(true);trimmed=0}
    else if(r.status===409){V=r.v;S=migrate(r.s);pend.splice(0,Math.max(0,...tried.filter(x=>S.sv.includes(x[0])).map(x=>x[1])));tried=[];pend.forEach(f=>{try{f()}catch(e){console.error(e)}});trim(false);setConn(true);render();inflight=false;setTimeout(flush,60+Math.random()*240);return}
    else if(r.status===413){inflight=false;if(trimmed<1){trimmed++;trim(true);setTimeout(flush,200);return} // too big: drop old history lists, then try again
      pend=[];tried=[];trimmed=0;ptoast('The board is too full to save. Ask the admin to start a new day.');pull();return}
    else{inflight=false;setConn(false);setTimeout(flush,800+Math.random()*1500);return}
  }catch(e){inflight=false;setConn(false);setTimeout(flush,3000);return}
  inflight=false;if(pend.length)flush();else if(remoteV>V)pull();
}
async function pull(){
  if(inflight||pend.length)return;
  const v0=V;
  try{const t0=Date.now(),j=await api('state'),t1=Date.now();
    if(j.status===403)$('wait').textContent='This screen’s setup link no longer works. Open a new one from Admin > Screen links.';
    if(j.status!==200)throw 0;
    if(j.now)skew=j.now-(t0+t1)/2;
    if(inflight||pend.length||V!==v0)return; // something was saved while this was on its way, so it may be out of date
    V=j.v;remoteV=Math.max(remoteV,V);setConn(true);
    const seed=Array.isArray(j.seed)&&j.seed.length?j.seed:ROSTER;
    if(j.s){S=migrate(j.s);if(!S.sp.length&&seed.length)act(()=>{if(!S.sp.length)S.sp=seed.map(([n,u,t])=>spRow(n,+u||0,t))});else render()}else{S.sp=seed.map(([n,u,t])=>spRow(n,+u||0,t));clearDay();act(()=>{})}
    loaded();
  }catch(e){setConn(false);clearTimeout(retryT);retryT=setTimeout(pull,1500+Math.random()*3000)}
}
let retryT=0,loaded;
const firstLoad=new Promise(r=>{loaded=r});
/* Live updates: each screen checks a tiny version number and loads the board only when it changed.
   The check runs every 3 s; PAGE.every says how many of those to wait (default 2). Hidden pages don't check at all. */
let lastInv=0,pollN=0;
async function poll(){
  if(inflight||pend.length||document.visibilityState==='hidden')return;
  if(++pollN%(PAGE.every?PAGE.every():2))return;
  try{const j=await api('v');if(j.status!==200)throw 0;setConn(true);remoteV=Math.max(remoteV,+j.v||0);
    if(j.v>V)setTimeout(pull,Math.random()*(PAGE.spread||1200));if(j.pw!==gateRev){if(gateRev!==undefined)recheckGate();gateRev=j.pw}if(PAGE.inv&&j.inv!==lastInv){if(lastInv)loadInv().then(render);lastInv=j.inv}}
  catch(e){setConn(false)}
}
function startPolling(){
  setTimeout(()=>setInterval(poll,3000),Math.random()*3000);
  let sr=0;setInterval(()=>{sr++;if(inflight||pend.length||document.visibilityState==='hidden')return;if(remoteV>V||sr%10===0)pull()},30000);
}
let connFails=0;
function setConn(ok){connFails=ok?0:connFails+1;if(!ok&&connFails<3)return;
  const was=connOk;connOk=ok;const c=$('conn');if(was!==ok)render();if(!c)return; // only pages with the top bar have it
  c.className='conn '+(WEB?(ok?'live':'bad'):'');
  c.innerHTML='<i></i>'+(WEB?(ok?'Live':'Reconnecting… changes will send when it is back'):window.DEVLINK?'Not connected: that setup link ends in /dev (Google’s test address). Run setupLink again with the /exec address, see SETUP.md':'Practice mode · not connected. Open this screen’s setup link from Admin');}
const liveDot=()=>WEB?(connOk?'<span class="conn live"><i></i>Live</span>':'<span class="conn bad"><i></i>Reconnecting</span>'):'<span class="conn"><i></i>Practice mode</span>';


/* Moving between pages in the same tab: keep the board for a few minutes so the next page opens at once, then refresh it.
   The version number goes with it, so a save from the next page is still checked against the live board. */
const LASTKEY='impex-last';
addEventListener('pagehide',()=>{try{if(WEB&&booted&&!pend.length&&!inflight)sessionStorage.setItem(LASTKEY,JSON.stringify({at:Date.now(),k:WEB.k,v:V,s:S,skew}));else sessionStorage.removeItem(LASTKEY)}catch(e){}});
function resume(){try{const c=JSON.parse(sessionStorage.getItem(LASTKEY));if(!c||c.k!==WEB.k||Date.now()-c.at>5*60000)return;S=migrate(c.s);V=remoteV=c.v;skew=c.skew;loaded()}catch(e){}}
/* never leave a page with a tap that hasn't reached the board */
document.addEventListener('click',async e=>{const a=e.target.closest&&e.target.closest('a[href]');
  if(!a||!WEB||!(pend.length||inflight)||e.ctrlKey||e.metaKey||e.shiftKey||a.target||a.getAttribute('href')[0]==='#')return;
  e.preventDefault();ptoast('Saving…');const t=Date.now();while((pend.length||inflight)&&Date.now()-t<10000)await new Promise(r=>setTimeout(r,60));
  if(pend.length||inflight)ptoast('Not saved yet. Check the Wi-Fi, then try again.');else location.href=a.href});
addEventListener('beforeunload',e=>{if(WEB&&(pend.length||inflight)){e.preventDefault();e.returnValue=''}});

const clock=ms=>new Date(ms).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const mins=ms=>Math.max(0,Math.floor(ms/60000));
const isOpen=()=>{const h=new Date(now()).getHours();return h>=S.open&&h<S.close};
const hr=h=>(h%12||12)+(h<12?'am':'pm');
/* shifts: m.h[day] = "9-18" (24-hour clock) or "" for a day off; m.ov = a date they picked up an extra shift */
const shiftOf=(m,ms)=>{const d=new Date(ms),hs=String(m.h&&m.h[d.getDay()]||'');const p=hs.split('-').map(Number);return p.length===2&&p[1]>p[0]?p:null};
function onShift(i){if(demoOn())return true;const m=S.m[i],t=now();if(m.ov===dayKey(t))return true;const p=shiftOf(m,t);if(!p)return false;const h=new Date(t).getHours()+new Date(t).getMinutes()/60;return h>=p[0]&&h<p[1]}
const avail=i=>S.m[i].s==='in'&&onShift(i);
const hh=h=>{const w=Math.floor(h),mm=Math.round((h-w)*60);return (w%12||12)+(mm?':'+String(mm).padStart(2,'0'):'')+(w<12||w===24?'am':'pm')};
function nextShift(i){const m=S.m[i],t=now();for(let k=0;k<8;k++){const d=new Date(t+k*864e5),p=shiftOf(m,d.getTime());if(!p)continue;const h=new Date(t).getHours()+new Date(t).getMinutes()/60;if(k===0&&h>=p[1])continue;if(k===0&&h>=p[0])return '';return (k===0?'in at ':k===1?'back tomorrow at ':'back '+DAYS[d.getDay()]+' at ')+hh(p[0])}return 'no hours set'}
const shiftToday=i=>{const p=shiftOf(S.m[i],now());return p?hh(p[0])+'–'+hh(p[1]):'off today'};
const addLog=t=>{S.log.unshift(clock(now())+' · '+t);S.log.length=Math.min(S.log.length,30)};
let myId=(()=>{try{let v=sessionStorage.getItem('impex-id');if(!v){v=Math.random().toString(36).slice(2,9);sessionStorage.setItem('impex-id',v)}return v}catch(e){return Math.random().toString(36).slice(2,9)}})();
const demoOn=()=>!!(S&&S.demo&&S.demo.on);
const curView=document.body.dataset.page;
let speed=1,hashArg='';

/* Passwords: set in the Google Sheet's Passwords tab and checked by the Apps Script, never sent here.
   PAGE.who says whose screen this is; a device types each person's password once and keeps a token, which stops
   working when the password changes. Fairness, Admin and Demo use lockBox below instead, and ask again after 15 minutes. */
const GATE={sales:'guests',fairness:'admin',demo:'admin',tour:'admin',showtime:'admin'}[curView]||curView,GKEY='impex-gate';
let gateRev,openedFor=null;
const who=()=>PAGE.who?PAGE.who():'',gateKey=()=>GATE+(PAGE.who?'|'+who():'');
const gateGet=k=>{try{return (JSON.parse(localStorage.getItem(GKEY))||{})[k]}catch(e){}};
function gateSet(k,tok){try{const g=JSON.parse(localStorage.getItem(GKEY))||{};if(tok===undefined)delete g[k];else g[k]=tok;localStorage.setItem(GKEY,JSON.stringify(g))}catch(e){}}
const gateMsg=r=>r.status===429?'Too many wrong tries. Wait 10 minutes, or set a new one in the Sheet.':r.status===401?'Wrong password.':'Could not check it. Try again.';
/* show the screen for whoever it is now, after their password if they have one */
async function enter(){const k=openedFor=gateKey(),b=document.body.classList;b.remove('ready');if($('gate'))$('gate').remove();
  if(WEB&&!['home','admin'].includes(GATE)&&!(PAGE.who&&!who())&&!(demoOn()&&b.contains('tour')))await gate(k); // screens inside the guided tour or Showtime wall skip passwords while a demo runs
  if(openedFor!==k)return;b.add('ready');render();fit()}
async function gate(k){let old=false;
  if(gateGet(k)!==undefined){recheckGate();return} // opened here before: open now, check in the background
  for(;;){if(openedFor!==k)return;
    try{const r=await api('gate',{scr:GATE,who:who()});
      old=r.status===404||r.status===400; // the Apps Script is an older version that doesn't know this screen
      if(old&&!PAGE.pin||r.status===200&&r.open){gateSet(k,'');return}
      if(old||r.status===200)break;
      if(r.status===500)$('wait').textContent='The password check failed. '+(r.err||'')}catch(e){}
    await new Promise(r=>setTimeout(r,3000))}
  if(openedFor!==k)return;
  await new Promise(open=>{$('wait').hidden=true;
    document.body.insertAdjacentHTML('beforeend',`<form class="card" id="gate" style="max-width:380px;margin:30px auto"><h2 style="font-size:24px">${esc(who()||document.title.split(' · ')[0])}</h2><p class="note">This device remembers the password.</p>
      <label for="gpw">Password</label><input id="gpw" type="password" autocomplete="current-password" required><button class="go" style="margin-top:12px">Open</button><div class="meta" id="gmsg" role="status"></div>
      <button type="button" class="ghost" id="gback" style="width:100%;margin-top:12px">${PAGE.notMe?'Not me':'All screens'}</button></form>`);
    $('gpw').focus();
    $('gback').onclick=()=>{if(PAGE.notMe){PAGE.notMe();render()}else location.href='index.html'};
    $('gate').onsubmit=async e=>{e.preventDefault();$('gmsg').textContent='Checking…';let r={};const pw=$('gpw').value;
      if(old)r={status:pw===S.pin?200:401,open:pw===S.pin,tok:'pin'};else try{r=await api('gate',{scr:GATE,who:who(),pw})}catch(x){}
      if(openedFor!==k)return;
      if(r.status===200&&r.open){gateSet(k,r.tok);if(r.who&&PAGE.signedIn)PAGE.signedIn(r.who);$('gate').remove();$('wait').hidden=false;open()}else $('gmsg').textContent=gateMsg(r)}});
}
async function recheckGate(){try{const k=gateKey();
  if(GATE==='home'||PAGE.who&&!who())return;
  if(GATE!=='admin'){const r=await api('gate',{scr:GATE,who:who(),tok:gateGet(k)||''});if(r.status!==200||r.open||gateKey()!==k)return;gateSet(k)}
  else if(unlocked)setUnlocked(false);else return;
  while(pend.length||inflight)await new Promise(r=>setTimeout(r,200));
  location.reload()}catch(e){}}

/* manager password: one unlock covers Fairness, Admin and Demo in this tab for 15 minutes of moving between them */
const UKEY='impex-unlocked';
let unlocked=(()=>{try{return Date.now()-(+sessionStorage.getItem(UKEY)||0)<15*60000}catch(e){return false}})();
function setUnlocked(on){unlocked=on;try{if(on)sessionStorage.setItem(UKEY,Date.now());else sessionStorage.removeItem(UKEY)}catch(e){}}
function lockBox(id,title,next){
  if($('pin-'+id))return; // already showing: don't wipe a PIN someone is typing
  $(id).innerHTML=`<div class="card" style="max-width:380px;margin:30px auto"><h2 style="font-size:24px">${title}</h2><p class="note">Behind the manager password.</p>
  <form><label for="pin-${id}">Password or PIN</label><input id="pin-${id}" type="password" autocomplete="off"><button class="go" style="margin-top:12px">Open</button><div class="meta pe"></div></form></div>`;
  $(id).querySelector('form').onsubmit=async e=>{e.preventDefault();const pw=$('pin-'+id).value,msg=$(id).querySelector('.pe');let r={status:404};
    if(WEB){msg.textContent='Checking…';try{r=await api('gate',{scr:'admin',pw})}catch(x){r={}}}
    if(r.status===404||r.pin)r={status:pw===S.pin?200:401,open:pw===S.pin}; // no password in the Sheet: use the PIN from Admin
    if(r.status===200&&r.open){setUnlocked(true);next()}else msg.textContent=gateMsg(r)};
}

/* two-tap buttons (Deal done, Customer left, Remove) */
/* the second tap counts even if the screen redrew the button between taps (live updates can land mid-tap) */
const TWO={};
function twoTap(b,label,cls){const k=label+'|'+JSON.stringify(Object.assign({},b.dataset,{sure:''}));if(b.dataset.sure||Date.now()-(TWO[k]||0)<4000){delete TWO[k];return true}TWO[k]=Date.now();b.dataset.sure=1;b.classList.add('sure');if(cls)b.classList.add(cls);const t0=b.innerHTML;b.textContent=label;
  setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.classList.remove('sure','l');b.innerHTML=t0}},4000);return false}
function put(id,html,parent){let e=$(id);if(!e){e=document.createElement('div');e.id=id;e.style.display='contents';$(parent).appendChild(e)}if(e.dataset.h!==html){e.dataset.h=html;e.innerHTML=html}}
/* while a customer has the iPad (guests.js lockOn), staff messages wait: they can name other customers */
let toastT=0;const TOASTQ=[];function ptoast(msg){if(typeof lockOn==='function'&&lockOn()){TOASTQ.push(msg);if(TOASTQ.length>5)TOASTQ.shift();return}const p=$('pop');p.innerHTML=`<div class="ptoast" role="status">${esc(msg)}</div>`;clearTimeout(toastT);toastT=setTimeout(()=>{p.innerHTML=''},3500)}

/* ===== Motion: only things that are new or changed move, so screens stay calm while they refresh ===== */
const MOT=!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const seenK=new WeakMap();
function motion(root){if(!root)return;const prev=seenK.get(root),next=new Map();
  root.querySelectorAll('[data-k]').forEach(e=>{const k=e.dataset.k,v=e.dataset.v||'';next.set(k,v);if(!prev||!MOT)return;
    if(!prev.has(k))e.classList.add('m-in');else if(prev.get(k)!==v)e.classList.add('m-chg')});
  seenK.set(root,next)}

function demoTag(){const el=$('demotag');if(!el)return;const on=demoOn();el.hidden=!on;if(!on)return;
  if(S.demo.tour){el.className='';el.textContent='GUIDED TOUR';return}
  const stale=now()-(S.demo.hb||0)>30000;el.className=stale?'stale':'';el.textContent=stale?'DEMO PAUSED · open the Demo page to go on':'DEMO';}

/* screens that are a fixed picture (TV, sales board, office) scale to fit any display */
function fit(){document.querySelectorAll('.stage').forEach(s=>{const w=+s.dataset.w,h=+s.dataset.h;
  const k=Math.min(innerWidth/w,innerHeight/h);s.style.width=w+'px';s.style.height=h+'px';s.style.transform=`scale(${k})`})}
addEventListener('resize',fit);
let menuT=0;document.addEventListener('pointermove',()=>{if(!$('menu')||$('menu').hidden)return;document.body.classList.add('showmenu');clearTimeout(menuT);menuT=setTimeout(()=>document.body.classList.remove('showmenu'),2500)});

/* page start-up. A page calls page({...}) once, with:
     render  draw the screen (runs after every change)      route  read the part of the address after #, kept in hashArg
     tick    runs every second, gets the second count        every  how often to check for changes (see poll)
     inv     needs the vehicle list; 'first' waits for it    busy   true while someone has unsaved typing
     who     whose screen it is, for their password          notMe  go back to picking a name
     signedIn  told which desk manager's password was used
     pin     ask for the PIN from Admin when the Apps Script can't check a password
     sound, awake, still (no 30-second redraw), spread */
let PAGE={},booted=false;
const run=(f,...a)=>{if(f)try{f(...a)}catch(e){console.error(e)}};
function render(){if(!booted)return;if(gateKey()!==openedFor){enter();return}if(!document.body.classList.contains('ready'))return;run(PAGE.render);run(demoTag);if(typeof msgBar==='function')run(msgBar)}
function route(){const h=location.hash.slice(1).split('/');hashArg=h.find(x=>x&&x!=='full')||'';const full=h.includes('full');
  document.body.classList.toggle('kiosk',full);document.body.classList.toggle('tour',h.includes('tour'));document.body.classList.remove('showmenu');
  run(PAGE.route);if($('menu'))$('menu').hidden=full||!!hashArg;
  render();fit()}
function frame(){const b=document.body;
  if(b.classList.contains('chrome'))b.insertAdjacentHTML('afterbegin',`<header class="top"><a class="logo" href="index.html" aria-label="All screens"><img src="${LOGO}" alt="Impex Auto Sales"></a>
    <div class="t"><b>Showroom OS <span class="akby">by <span class="akrd-m">AKRD</span></span></b><span class="conn" id="conn" role="status"><i></i>Starting…</span></div>
    <nav id="nav">${curView==='home'?'':PAGES.map(([p,l])=>`<a href="${p}.html" class="${p===curView?'on':''}"${p==='demo'?' style="color:var(--yel)"':''}>${l}</a>`).join('')}</nav></header>`);
  else if(!document.querySelector('.sptab'))b.insertAdjacentHTML('beforeend','<a id="menu" href="index.html">◂ All screens</a>');
  b.insertAdjacentHTML('beforeend','<p class="note" id="wait" role="status">Connecting to the board…</p><div id="demotag" hidden></div><div id="pop"></div>');
  /* every screen says whose product this is: a quiet mark on the fixed screens, a footer line on the rest */
  const st=document.querySelector('.stage');
  if(st)st.insertAdjacentHTML('beforeend',`<a class="akrd-st" href="${AKRD_URL}" target="_blank" rel="noopener" tabindex="-1">Showroom OS · an <b>AKRD</b> product</a>`);
  else{document.querySelector('section.v').insertAdjacentHTML('beforebegin','<div id="msgbar" aria-live="polite"></div>');document.querySelector('section.v').insertAdjacentHTML('afterend',`<footer class="akrd-ft"><span class="akrd-m">AKRD</span><span>Showroom OS is an AKRD product · designed and built by <a href="${AKRD_URL}" target="_blank" rel="noopener">AK Randall Digital</a></span></footer>`)}}
async function page(p){
  PAGE=p;frame();setConn(true);
  if(WEB){resume();pull();await firstLoad;startPolling()} // pull keeps retrying, so a connected screen never falls back to practice mode
  if(PAGE.inv){const l=loadInv();if(PAGE.inv==='first')await l;else l.then(render)}
  booted=true;route();roll();
  if(PAGE.sound)unlockSound();sndBtn();keepAwake();
  let last=Date.now(),ticks=0;
  setInterval(()=>{const r=Date.now();if(!WEB){S.off+=(speed-1)*(r-last);if(speed>1)saveLocal()}last=r;
    ticks++;run(PAGE.tick,ticks);
    if(ticks%30===0){roll();if(PAGE.still)demoTag();else render()}
    if(WEB&&PAGE.inv&&ticks%600===0)loadInv().then(render);
    if(WEB&&ticks%120===5)checkBuild();if(newBuild&&ticks%5===0)tryReload()},1000);
}
addEventListener('hashchange',()=>{if(booted)route()});
document.addEventListener('click',()=>{if(document.body.classList.contains('kiosk')&&!document.fullscreenElement&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(fit).catch(()=>{})});
/* practice mode: windows of the same browser share one board, so a demo can run across several windows */
window.addEventListener('storage',e=>{if(WEB||e.key!==KEY||!e.newValue)return;try{S=migrate(JSON.parse(e.newValue));render()}catch(x){}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){keepAwake();if(WEB)pull()}});
