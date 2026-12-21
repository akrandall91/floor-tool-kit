'use strict';
const DSCREENS=[['GM view','gm','',1400,900,'The whole floor, live'],['Desk tablet','desk','',1280,820,'Send a deal by hand while the demo runs'],['Customer TV','tv','full',1280,720,'Great choice, gong time, keys in hand, drive safe'],['Sales board','board','full',1280,720,'Said yes, signed, the gong, the drive-off climb, closers'],
  ['Guest sheet','guests','follow',820,1180,'Say-it box, Still need, graded replays'],['Manager phone','manager','1',420,860,'Rings, Signed, Deal done'],['Office screen','office','1',1280,800,'Checklist and fairness'],['Salesperson phone','sales','follow',420,860,'Follows the newest customer’s salesperson']];
function demoPanel(){
  if(!unlocked)return lockBox('demo','Demo',demoPanel);
  const on=demoOn(),mine=on&&S.demo.by===myId,stale=on&&!mine&&now()-(S.demo.hb||0)>30000;
  const h=`<h2 style="font-size:26px;font-weight:900">Demo</h2><p class="note">Two ways to show Showroom OS. Both run on a pretend copy of the board; your real board is set aside first and put back exactly when you stop.</p>
  <div class="dhub"><a class="dchoice" href="tour.html"><span class="ic">🧭</span><b>Guided tour</b><span>Follow one customer from hello to drive-off. It opens each real screen in order, taps it the way your team would, and explains what it does and why. Best for training and first-time viewers.</span><em>Start the tour ▸</em></a>
    <a class="dchoice" href="showtime.html?start=1"><span class="ic">🎬</span><b>Showtime</b><span>The whole floor on one screen: sales board, customer TV, tablet, desk, GM view and finance phone, all live, with a busy pretend store running. Every yes, signature, gong and drive-off plays on every screen at once, and the sales board shouts out closers, team saves and people working the plan.</span><em>Open the wall ▸</em></a></div>
  <h3 style="font-size:18px;margin:4px 0 10px">Or run Showtime across separate windows and devices</h3>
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
