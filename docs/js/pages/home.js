/* Home: pick your screen. */
'use strict';
function home(){
  const a=(p,arg,n,sub)=>`<a href="${p}.html${arg?'#'+arg:''}"><b>${esc(n)}</b>${sub?`<span>${esc(sub)}</span>`:''}</a>`;
  const h=`<h2 style="font-size:26px;font-weight:900">Pick your screen</h2><p class="note">${WEB?'This device is connected to the board. Bookmark your screen so it opens straight to it.':'This device is not connected, so every screen opens in practice mode with made-up names. Open its setup link from Admin to connect it.'}</p>
  <div class="home"><div class="card"><span class="cap">Sales</span>${a('guests','','Guest sheet','Start a guest, call the desk')}${a('sales','','Deliveries','Your customers in finance and the delivery checklist')}</div>
  <div class="card"><span class="cap">Desk</span>${a('desk','','Desk','On the lot, send to finance, finance floor')}</div>
  <div class="card"><span class="cap">Finance</span>${S.m.map((m,i)=>`<div class="pair">${a('manager',i+1,m.n,'Phone')}${a('office',i+1,'Office '+m.o,'Office screen')}</div>`).join('')}</div>
  <div class="card"><span class="cap">On the wall</span>${a('tv','full','Customer TV','Lobby screen')}${a('board','full','Sales board','Sales floor only')}</div>
  <div class="card"><span class="cap">Managers · PIN</span>${a('gm','','GM view','The whole floor, live')}${a('fairness','','Fairness')}${a('admin','','Admin','Names, hours, inventory, links, reports')}${a('demo','','Demo','Pretend store for presentations')}</div></div>`;
  const el=$('home');if(el.dataset.h===h)return;el.dataset.h=h;el.innerHTML=h}
page({render:home});
