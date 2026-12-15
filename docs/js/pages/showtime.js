/* ===== SHOWTIME: the whole floor on one screen, with a busy pretend store running =====
   Every cell is the real screen. This page drives the pretend customers while it's open. Click a screen to bring it forward. */
'use strict';
const WALL=[['board','Sales board','board.html#full/tour',1600,900],['tv','Customer TV','tv.html#full/tour',1280,720],['tab','Salesperson tablet','guests.html#follow/tour',820,1180],
  ['desk','Desk','desk.html#tour',1440,960],['gm','GM view','gm.html#tour',1440,960],['phone','Finance phone','manager.html#1/tour',420,860],['dlv','Deliveries','sales.html#follow/tour',420,860]];
let wallBuilt=false,focusK=null;
/* TVs keep their 16:9 picture; every other screen keeps its real width and grows taller to fill its cell, like a real device */
function wallFit(){document.querySelectorAll('.wcell').forEach(c=>{const f=c.querySelector('iframe'),box=c.querySelector('.wscr');if(!f)return;const row=WALL.find(x=>x[0]===c.dataset.k),w=row[3],h=row[4],tv=/#full/.test(row[2]);
  if(tv){const k=Math.min(box.clientWidth/w,box.clientHeight/h);f.width=w;f.height=h;f.style.transform=`translate(${(box.clientWidth-w*k)/2}px,${(box.clientHeight-h*k)/2}px) scale(${k})`}
  else{const k=box.clientWidth/w;f.width=w;f.height=Math.max(h*.6,Math.round(box.clientHeight/k));f.style.transform=`scale(${k})`}})}
addEventListener('resize',wallFit);
function wallBar(){const on=demoOn()&&!S.demo.tour,mine=on&&S.demo.by===myId;
  return `<div class="wl"><img src="${LOGO}" alt="Impex Auto Sales"><b>Showtime</b><span class="meta">${on?(mine?'Pretend store running from this screen':'Running from another screen'):'Not running'}</span></div>
   <div class="wr">${on?`${mine?'':'<button type="button" class="ghost" id="wtake">Run it from here</button>'}<div class="seg"><button type="button" data-sp="1" aria-pressed="${S.demo.spd===1}">Presentation</button><button type="button" data-sp="3" aria-pressed="${S.demo.spd===3}">Fast</button></div><button type="button" class="ghost" id="wstop">Stop and put the real board back</button>`
     :`<button type="button" class="go" id="wstart" style="width:auto;min-height:44px;padding:0 22px">▶ Start the pretend store</button>`}<a class="ghost wlink" href="tour.html">Guided tour</a><a class="ghost wlink" href="demo.html">Demo page</a><span class="akrd-tag">An <b>AKRD</b> product</span></div>`}
function showtime(){if(!unlocked)return lockBox('showtime','Showtime',()=>{wallBuilt=false;showtime()});
  if(!wallBuilt){wallBuilt=true;$('showtime').innerHTML=`<div class="wall"><header class="wbar" id="wbar"></header><div class="wgrid" id="wgrid">${WALL.map(([k,l,u,w,h])=>`<section class="wcell c-${k}" data-k="${k}"><span class="wlab">${l}</span><div class="wscr"><iframe src="${u}" width="${w}" height="${h}" title="${l}" tabindex="-1"></iframe></div><button type="button" class="wcatch" aria-label="Bring ${l} forward"></button><button type="button" class="wclose" aria-label="Back to the wall">✕ Back to the wall</button></section>`).join('')}</div></div>`;
    $('wgrid').onclick=e=>{const c=e.target.closest('.wcell');if(!c||(c.classList.contains('big')&&!e.target.closest('.wclose')))return;focusK=focusK===c.dataset.k?null:c.dataset.k;$('wgrid').dataset.focus=focusK||'';document.querySelectorAll('.wcell').forEach(x=>x.classList.toggle('big',x.dataset.k===focusK));setTimeout(wallFit,520)};
    setTimeout(wallFit,60);
    if(new URLSearchParams(location.search).get('start')&&!demoOn()&&!S.m.some(m=>m.line.length)&&!gLot().length)act(()=>demoStart(1))}
  const h=wallBar(),b=$('wbar');if(b.dataset.h===h)return;b.dataset.h=h;b.innerHTML=h;
  if($('wstart'))$('wstart').onclick=()=>{if(S.m.some(m=>m.line.length)||gLot().length){ptoast('Real customers are on the board. Finish with them first.');return}act(()=>demoStart(1))};
  if($('wstop'))$('wstop').onclick=e=>{if(twoTap(e.currentTarget,'Tap again to stop'))act(demoStop)};
  if($('wtake'))$('wtake').onclick=()=>act(()=>{S.demo.by=myId;S.demo.hb=now()});
  b.querySelectorAll('[data-sp]').forEach(x=>x.onclick=()=>act(()=>{if(S.demo)S.demo.spd=+x.dataset.sp}))}
page({inv:1,still:1,render:showtime,tick(n){if(n%2===0)demoTick();if(n%10===0&&$('wbar'))showtime()}});
