/* Admin: names, hours, store settings, inventory, screen links and reports. */
'use strict';
let adminDirty=false;
const ago=s=>{const m=Math.round((Date.now()/1000-s)/60);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' hr ago':Math.round(m/1440)+' days ago'};
function invStatus(){const el=$('invst');if(!el)return;const mt=invMeta||{};
  el.innerHTML=`<b>${INV.length} vehicles</b> on the list`+(mt.src==='website'?' · from the website':mt.src==='upload'?' · from a CSV file':'')+(mt.at?' · updated '+ago(mt.at/1000):'')
    +(mt.err?`<br><span style="color:var(--bad)">${esc(mt.err)}</span>`:'')}
const invToast=(t,w)=>{const el=$('invt');if(el)el.innerHTML=`<div class="toast ${w?'warn':''}">${t}</div>`};
const pinPost=(a,body)=>api(a,{...body,pin:S.pin});
function admin(){
  if(!unlocked)return lockBox('admin','Admin',admin);
  const st=v=>['in','lunch','off'].map(x=>`<option value="${x}" ${v===x?'selected':''}>${x==='in'?'In':x==='lunch'?'Lunch':'Out today'}</option>`).join('');
  $('admin').innerHTML=`<h2 style="font-size:26px;font-weight:900">Admin</h2><p class="note">Changes show on every screen as soon as you save.</p>
  <form id="af"><div class="grid">
  <div class="card"><h3>Finance managers</h3>
    <table><thead><tr><th>Name</th><th>Office</th><th>Status</th><th></th></tr></thead><tbody>
    ${S.m.map((m,i)=>`<tr><td><input aria-label="Finance manager ${i+1} name" data-f="${i}" value="${esc(m.n)}"></td><td style="width:18%"><input aria-label="${esc(m.n)} office" data-fo="${i}" value="${esc(m.o)}"></td><td style="width:30%"><select aria-label="Finance manager ${i+1} status" data-fs="${i}">${st(m.s)}</select></td><td style="width:44px"><button type="button" class="x" style="width:40px" aria-label="Remove ${esc(m.n)}" data-mx="${i}">✕</button></td></tr>`).join('')}
    </tbody></table>
    <button type="button" class="ghost" id="madd" style="width:100%;margin-top:10px">+ Add a finance manager</button>
    <p class="meta">The office shows on the customer TV when it's a customer's turn. Removing someone moves everyone after them up one phone link (manager.html#2 becomes manager.html#1), so update NFC stickers after a removal.</p>
    <details style="margin-top:6px"><summary style="cursor:pointer;min-height:40px;display:flex;align-items:center;font-weight:800">Working hours</summary>
      <p class="meta" style="margin-top:0">Outside these hours a manager gets no new deals and doesn't build up catch-up turns. A manager can tap "I'm working today" on their phone for an extra shift.</p>
      ${S.m.map((m,i)=>`<details style="border-top:1px solid var(--line);padding:4px 0"><summary style="cursor:pointer;min-height:40px;display:flex;align-items:center;justify-content:space-between;gap:8px"><b>${esc(m.n)}</b><span class="meta" style="font-size:12px">${DAYS.map((d,k)=>m.h[k]?d[0]:'').join('')||'No days set'}</span></summary>
        ${DAYS.map((d,k)=>{const p=String(m.h[k]||'').split('-').map(Number),a=p.length===2?p[0]:'',b=p.length===2?p[1]:'';
          const opt=(sel,list,off)=>(off?`<option value="">Off</option>`:'')+(sel!==''&&!list.includes(sel)?list.concat([sel]).sort((x,y)=>x-y):list).map(v=>`<option value="${v}" ${sel===v?'selected':''}>${hh(v)}</option>`).join('');
          return `<div style="display:grid;grid-template-columns:44px 1fr 1fr;gap:6px;align-items:center;margin:4px 0"><b style="font-size:14px">${d}</b><select aria-label="${esc(m.n)} ${d} start" data-hs="${i}-${k}">${opt(a,[6,7,8,8.5,9,9.5,10,11,12,13,14,15,16,17],1)}</select><select aria-label="${esc(m.n)} ${d} end" data-he="${i}-${k}">${opt(b===''?S.close:b,[12,13,14,15,16,17,17.5,18,18.5,19,19.5,20,20.5,21,22],0)}</select></div>`}).join('')}
      </details>`).join('')}
    </details></div>
  <div class="card"><h3>Desk managers</h3>
    <table><thead><tr><th>Name</th><th>Team</th></tr></thead><tbody>
    ${S.d.map((d,i)=>`<tr><td><input aria-label="Desk manager ${i+1} name" data-d="${i}" value="${esc(d.n)}"></td><td style="width:30%"><select aria-label="Desk manager ${i+1} team" data-dt="${i}"><option ${d.t==='A'?'selected':''}>A</option><option ${d.t==='B'?'selected':''}>B</option></select></td><td style="width:44px"><button type="button" class="x" style="width:40px" aria-label="Remove ${esc(d.n)}" data-dx="${i}">✕</button></td></tr>`).join('')}
    <tr><td colspan="3"><button type="button" class="ghost" id="dadd" style="width:100%">+ Add a desk manager</button></td></tr>
    </tbody></table></div>
  <div class="card"><h3>Store settings</h3>
    <label for="store">Dealership name</label><input id="store" value="${esc(S.store)}">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label for="oh">Sales opens</label><select id="oh">${[7,8,9,10].map(v=>`<option value="${v}" ${S.open===v?'selected':''}>${hr(v)}</option>`).join('')}</select></div><div><label for="ch">Sales closes</label><select id="ch">${[18,19,20,21].map(v=>`<option value="${v}" ${S.close===v?'selected':''}>${hr(v)}</option>`).join('')}</select></div></div>
    <label for="goal">Monthly delivery goal (sales board)</label><input id="goal" type="number" min="10" max="2000" value="${S.goal}">
    <label for="rev">Google review link (for the QR codes)</label><input id="rev" spellcheck="false" placeholder="Paste the store's review link" value="${esc(S.rev)}">
    <div class="meta" style="font-size:12px">${S.rev?'':'Not set yet. The QR opens the store on Google Maps until you paste the review link from your Google Business Profile.'}</div>
    <label for="capurl">Credit application link</label><input id="capurl" type="url" inputmode="url" placeholder="https://… (the link customers use to apply)" value="${esc(S.capUrl||'')}">
    <div class="meta" style="font-size:12px;margin-top:4px">Shows as a QR code on the guest sheet and on the customer’s phone page, plus an Open on this iPad button.</div>
    <label for="gong">The gong</label><select id="gong">${[['both','Salesperson rings it (rings itself after 3 min)'],['tap','Only the salesperson rings it'],['auto','Rings itself at Deal done']].map(([v,l])=>`<option value="${v}" ${S.gong===v?'selected':''}>${l}</option>`).join('')}</select>
    <label for="fx">Floor screen animations</label><select id="fx">${[['full','Full 3D'],['lite','Light (for slow TVs)'],['off','Off']].map(([v,l])=>`<option value="${v}" ${S.fx===v?'selected':''}>${l}</option>`).join('')}</select>
    <label for="thr">Flag a customer as waiting long after</label><select id="thr">${[10,15,20,30].map(v=>`<option ${S.thr===v?'selected':''} value="${v}">${v} minutes</option>`).join('')}</select>
    <label for="tpin">Tablet unlock code</label><input id="tpin" inputmode="numeric" pattern="[0-9]*" maxlength="6" type="password" placeholder="${S.tpin?'Set · type a new one to change':'Not set · uses the Admin PIN'}"><div class="meta" style="font-size:12px;margin-top:4px">When a customer has the iPad, staff hold the Impex logo for 2 seconds and type this code to get back to the sheet. Give it to the sales team, not customers.</div>
    <label for="npin">Change PIN (leave blank to keep)</label><input id="npin" inputmode="numeric" type="password" placeholder="New PIN"><div class="meta" style="font-size:12px">Everyone's passwords are in the Google Sheet, on the Passwords tab. If it has one for Fairness, Admin and Demo, that is used instead of this PIN.</div></div>
  </div>
  <details class="card" style="margin-top:16px"><summary style="cursor:pointer;min-height:40px;display:flex;align-items:center"><h3>Salespeople (${S.sp.length})</h3></summary>
    <p class="meta">Name, team and month-to-date units. Units go up on their own when finance taps Deal done. Teams can change any time; the sales board's team battle follows them.</p>
    <div class="sprow sp4 meta" style="font-size:12px;font-weight:800"><span>Name</span><span>Team</span><span>Units</span><span></span></div>
    ${S.sp.map((x,k)=>`<div class="sprow sp4"><input aria-label="Salesperson ${k+1} name" data-spn="${k}" value="${esc(x.n)}"><select aria-label="${esc(x.n)} team" data-spt="${k}">${['','A','B'].map(t=>`<option value="${t}" ${x.t===t?'selected':''}>${t?'Team '+t:'No team'}</option>`).join('')}</select><input aria-label="${esc(x.n)} units" data-spu="${k}" type="number" step="0.5" min="0" value="${x.u}"><button type="button" class="x" aria-label="Remove ${esc(x.n)}" data-spx="${esc(x.n)}">✕</button></div>`).join('')}
    <div class="sprow" style="margin-top:10px"><input id="spadd" placeholder="Add a salesperson" aria-label="New salesperson name"><span></span><button type="button" class="x" id="spaddb" aria-label="Add">+</button></div>
  </details>
  <button class="go" style="max-width:380px;margin-top:16px">Save changes</button><div id="atoast"></div></form>
  <div class="card amsgc" style="margin-top:16px"><h3>Messages and spiffs</h3><p class="meta" style="margin-top:2px">Post to the sales board, the customer TV, the managers’ screens or the salespeople’s tablets. Pin spiffs and important messages to the sales board.</p><div id="amsg"></div><div id="amsgt"></div></div>
  <div class="grid" style="margin-top:20px">
  <div class="card"><h3>Inventory</h3><div class="meta" id="invst"></div>
    ${WEB?'<button type="button" class="ghost" id="invr" style="width:100%;margin-top:12px">Pull from the website now</button>':''}
    <label for="invf">Or load a CSV export from the DMS</label><input type="file" id="invf" accept=".csv,text/csv">
    <div class="meta" style="font-size:12px">Needs a Stock # column. Year, Make, Model, Trim, Color, Miles and VIN are picked up if present.</div>
    ${WEB?`<details><summary style="cursor:pointer;min-height:40px;display:flex;align-items:center;font-weight:800">Website connection</summary>
      <label for="ia">Algolia app ID</label><input id="ia" spellcheck="false" value="${esc(invMeta&&invMeta.app||'')}">
      <label for="ik">Search-only API key</label><input id="ik" spellcheck="false" placeholder="${invMeta&&invMeta.key?'Saved (leave blank to keep)':''}">
      <label for="ii">Index name</label><input id="ii" spellcheck="false" value="${esc(invMeta&&invMeta.idx||'')}">
      <button type="button" class="go" id="invs" style="margin-top:10px">Save and pull</button></details>`:''}
    <div id="invt"></div></div>
  <div class="card links"><h3>Screen links</h3><p class="meta">${WEB?'Open each link once on its screen. It connects that device to the board; after that it stays connected. Keep these links inside the store.':'This device is not connected yet, so these links only open practice mode. Open the setup link from the Apps Script first.'} Write each manager's phone link to their door's NFC sticker.</p>
    ${[['GM view','gm'],['Desk (everyone)','desk'],...S.d.map(d=>[d.n+"'s desk (Team "+d.t+')','desk',encodeURIComponent(d.n.toLowerCase())]),['Lobby TV','tv','full'],['Sales board','board','full'],['Salespeople (guest sheet + deliveries)','guests'],...S.m.map((m,i)=>[m.n+"'s phone",'manager',i+1]),...S.m.map((m,i)=>[m.n+"'s office screen",'office',i+1])].map(([n,p,arg])=>`<div class="rowk" style="flex-wrap:wrap"><b>${esc(n)}</b><code>${esc(pageURL(p,arg))}</code></div>`).join('')}
    </div>
  <div class="card"><h3>Day and month</h3>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button type="button" class="ghost" id="nday">New day</button><button type="button" class="ghost" id="nmon">New month</button></div>
    <p class="meta">Both happen on their own after midnight. New day clears lines and today's counts; turn order carries over. New month also zeroes sales units.</p>
    ${WEB?'':`<label for="spd">Practice clock (runs while this page is open)</label><select id="spd"><option value="1">Real time</option><option value="30" ${speed===30?'selected':''}>30× fast (1 sec = 30 sec)</option></select>`}
    <button type="button" class="ghost" id="rall" style="width:100%;margin-top:12px">Reset everything</button></div></div>
  ${reportsBox()}
  <button class="ghost" style="margin-top:16px" id="alock">Lock</button>`;
  $('rper').onchange=e=>{repPeriod=e.target.value;admin()};
  document.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>reports(b.dataset.rep));
  $('af').addEventListener('input',()=>{adminDirty=true});
  $('af').onsubmit=e=>{e.preventDefault();
    const q=s=>[...document.querySelectorAll(s)];
    const fm=q('[data-f]').map(x=>x.value.trim()),fo=q('[data-fo]').map(x=>x.value.trim()),fs=q('[data-fs]').map(x=>x.value),dn=q('[data-d]').map(x=>x.value.trim()),dt=q('[data-dt]').map(x=>x.value);
    const hrs=S.m.map((m,i)=>DAYS.map((_,k)=>{const a=document.querySelector(`[data-hs="${i}-${k}"]`),b=document.querySelector(`[data-he="${i}-${k}"]`);if(!a||!b)return m.h[k];return a.value&&+b.value>+a.value?a.value+'-'+b.value:''}));
    const spn=q('[data-spn]').map(x=>x.value.trim()),spu=q('[data-spu]').map(x=>Math.max(0,parseFloat(x.value)||0)),spt=q('[data-spt]').map(x=>x.value),gong=$('gong').value,fx=$('fx').value,capUrl=$('capurl').value.trim();
    const store=$('store').value.trim()||'Impex Auto Sales',thr=+$('thr').value,op=+$('oh').value,cl=+$('ch').value,np=$('npin').value.trim(),goal=Math.max(10,Math.min(2000,parseInt($('goal').value)||500)),rev=$('rev').value.trim(),tp=($('tpin').value||'').replace(/\D/g,'').slice(0,6);
    const meK=S.sp.findIndex(x=>x.n===P.spme);
    adminDirty=false;
    act(()=>{
      fm.forEach((n,i)=>{if(S.m[i])S.m[i].n=n||'Manager '+(i+1)});fo.forEach((o,i)=>{if(S.m[i])S.m[i].o=o.slice(0,6)});fs.forEach((s,i)=>{if(S.m[i])S.m[i].s=s});hrs.forEach((h,i)=>{if(S.m[i])S.m[i].h=h});
      dn.forEach((n,i)=>{if(S.d[i])S.d[i].n=n||'Desk '+(i+1)});dt.forEach((t,i)=>{if(S.d[i])S.d[i].t=t});
      spn.forEach((nn,k)=>{const r=S.sp[k];if(!r)return;nn=nn||r.n;
        if(nn!==r.n){[...Object.values(S.deals),...Object.values(S.post)].forEach(d=>{if(d.sp===r.n)d.sp=nn;if(d.sp2===r.n)d.sp2=nn});S.pull.forEach(p=>{if(p.sp===r.n)p.sp=nn});S.td.forEach(x=>{if(x.s===r.n)x.s=nn;if(x.s2===r.n)x.s2=nn});Object.values(S.g).forEach(g=>{if(g.sp===r.n)g.sp=nn});if(S.lr[r.n]){S.lr[nn]=S.lr[r.n];delete S.lr[r.n]}r.n=nn}});
      spu.forEach((u,k)=>{if(S.sp[k])S.sp[k].u=u});spt.forEach((t,k)=>{if(S.sp[k])S.sp[k].t=t});S.gong=gong;S.fx=fx;S.capUrl=/^https?:\/\//i.test(capUrl)?capUrl.slice(0,400):'';
      S.store=store;S.thr=thr;S.open=op;S.close=cl;S.goal=goal;S.rev=rev;if(np)S.pin=np;if(tp.length>=4)S.tpin=tp;addLog('Admin saved names and settings')});
    if(meK>=0&&S.sp[meK]){P.spme=S.sp[meK].n;saveP()}
    admin();$('atoast').innerHTML='<div class="toast">Saved.'+(np?' PIN changed.':'')+'</div>'};
  if($('spd'))$('spd').onchange=()=>{speed=+$('spd').value};
  $('madd').onclick=()=>{adminDirty=false;act(()=>{const i=S.m.length;S.m.push(newMgr('Manager '+(i+1),i));S.m[i].h=defHours(S.open,S.close);['skip','owed'].forEach(k=>['cash','finance'].forEach(t=>S[k][t].push(0)));addLog('Admin added a finance manager')});admin()};
  document.querySelectorAll('[data-mx]').forEach(b=>b.onclick=()=>{const i=+b.dataset.mx,m=S.m[i];
    if(S.m.length<2){$('atoast').innerHTML='<div class="toast warn">Keep at least one finance manager.</div>';return}
    if(m.line.length){$('atoast').innerHTML=`<div class="toast warn">${esc(m.n)} still has customers. Move them on the desk first.</div>`;return}
    if(!b.dataset.sure){b.dataset.sure=1;b.classList.add('sure','l');b.textContent='Sure?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.classList.remove('sure','l');b.textContent='✕'}},4000);return}
    adminDirty=false;act(()=>removeMgr(i));admin()});
  $('dadd').onclick=()=>{adminDirty=false;act(()=>{S.d.push({n:'Desk '+(S.d.length+1),t:S.d.filter(d=>d.t==='A').length<=S.d.filter(d=>d.t==='B').length?'A':'B'});addLog('Admin added a desk manager')});admin()};
  document.querySelectorAll('[data-dx]').forEach(b=>b.onclick=()=>{const i=+b.dataset.dx;if(S.d.length<2){$('atoast').innerHTML='<div class="toast warn">Keep at least one desk manager.</div>';return}
    if(!b.dataset.sure){b.dataset.sure=1;b.classList.add('sure','l');b.textContent='Sure?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.classList.remove('sure','l');b.textContent='✕'}},4000);return}
    adminDirty=false;act(()=>{const d=S.d.splice(i,1)[0];if(d)addLog('Admin removed desk manager '+d.n)});admin()});
  document.querySelectorAll('[data-spx]').forEach(b=>b.onclick=()=>{const n=b.dataset.spx;adminDirty=false;act(()=>{const k=S.sp.findIndex(x=>x.n===n);if(k>=0)S.sp.splice(k,1)});admin()});
  $('spaddb').onclick=()=>{const n=$('spadd').value.trim();if(n&&!S.sp.some(x=>x.n===n)){adminDirty=false;act(()=>{if(!S.sp.some(x=>x.n===n))S.sp.push(spRow(n,0))});admin()}};
  $('nday').onclick=()=>act(()=>{clearDay();addLog('New day started by admin')});
  $('nmon').onclick=()=>act(()=>{clearMonth();addLog('New month started by admin')});
  $('rall').onclick=e=>{const b=e.currentTarget;if(b.dataset.sure){act(()=>{S=fresh();S.day=dayKey(now());S.mon=S.day.slice(0,7)})}else{b.dataset.sure=1;b.textContent='Tap again to erase everything';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Reset everything'}},5000)}};
  $('alock').onclick=()=>{setUnlocked(false);adminDirty=false;admin()};
  invStatus();
  $('invf').onchange=async()=>{const f=$('invf').files[0];if(!f)return;
    const list=normInv(parseCSV(await f.text()));
    if(!list){invToast('That file has no Stock # column.',1);return}if(!list.length){invToast('No vehicles found in that file.',1);return}
    const csv=toCSV(list);
    if(WEB){try{const r=await pinPost('inventory',{csv});if(r.status!==200){invToast('The board refused the file ('+r.status+').',1);return}}catch(e){invToast('Could not reach the board.',1);return}}
    else{try{localStorage.setItem(IKEY,csv)}catch(e){invToast('That file is too big for this browser.',1);return}}
    await loadInv();invStatus();invToast(`Loaded ${list.length} vehicles.`)};
  const pullInv=async(a,body,fail)=>{invToast('Pulling from the website…');
    try{if((await pinPost(a,body)).status!==200)throw 0}catch(e){invToast(fail,1);return}
    await loadInv();invStatus();
    invToast(invMeta&&invMeta.err?'The pull did not finish. See the message above.':`Done: ${INV.length} vehicles.`,invMeta&&invMeta.err)};
  if($('invr'))$('invr').onclick=()=>pullInv('inventory/refresh',{},'Could not reach the board.');
  if($('invs'))$('invs').onclick=()=>pullInv('inventory/settings',{app:$('ia').value.trim(),key:$('ik').value.trim(),idx:$('ii').value.trim()},'Could not save to the board.');
}

function adminMsg(){const b=$('amsg');if(!b||b.contains(document.activeElement))return;const h=msgForm('Management');if(b.dataset.h===h)return;b.dataset.h=h;b.innerHTML=h;msgWire(b,(t,w)=>{$('amsgt').innerHTML=`<div class="toast ${w?'warn':''}">${t}</div>`})}
page({inv:'first',still:1,busy:()=>adminDirty,render(){run(record);invStatus();
  if(!adminDirty&&!$('admin').contains(document.activeElement))admin();run(adminMsg)}});
