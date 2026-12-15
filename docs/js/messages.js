/* ===== Messages and spiffs from management =====
   Admin and desk managers post them. Each one picks where it shows: the sales board (and can be pinned there),
   the customer TV, the managers' screens (desk, finance, GM) and the salespeople's tablets. Spiffs carry an amount and an end date. */
'use strict';
const MTO={board:'Sales board',tv:'Customer TV',mgr:'Managers',tab:'Salespeople'};
const endOfDay=t=>{const d=new Date(t);d.setHours(23,59,59,0);return d.getTime()};
const msgList=()=>Array.isArray(S.msgs)?S.msgs:(S.msgs=[]);
const msgLive=m=>!m.off&&(!m.end||now()<m.end);
const msgsFor=where=>msgList().filter(m=>msgLive(m)&&m.to&&m.to[where]).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||b.at-a.at);
const msgEnds=m=>!m.end?'Until removed':new Date(m.end).toDateString()===new Date(now()).toDateString()?'Today':'Ends '+new Date(m.end).toLocaleDateString([],{weekday:'short',month:'numeric',day:'numeric'});
function msgTrim(){S.msgs=msgList().filter(m=>!(m.off||m.end&&now()-m.end>86400000)).slice(-30)}

/* the form, shared by Admin and the desk */
function msgForm(by){const L=msgList().filter(msgLive).sort((a,b)=>b.at-a.at);
  return `<div class="msgf" data-by="${esc(by||'')}">
   <div class="seg msgk" role="group" aria-label="Kind"><button type="button" data-mk="msg" aria-pressed="true">Message</button><button type="button" data-mk="spiff" aria-pressed="false">Spiff</button></div>
   <div class="mspiff" hidden><div style="display:grid;grid-template-columns:2fr 1fr;gap:8px"><div><label for="mst">Spiff</label><input id="mst" maxlength="60" placeholder="Any used truck delivered today"></div><div><label for="msa">Amount</label><input id="msa" maxlength="12" placeholder="$100"></div></div></div>
   <label for="msx">Message</label><textarea id="msx" rows="2" maxlength="200" placeholder="Saturday sale: all hands on the floor by 9"></textarea>
   <label>Show on</label><div class="chips mto">${Object.entries(MTO).map(([k,l])=>`<button type="button" data-mt="${k}" aria-pressed="${k==='board'}">${l}</button>`).join('')}</div>
   <div class="meta mtvw" hidden style="font-size:12px;color:var(--warn)">Customers will see this on the lobby TV. Keep it customer-friendly.</div>
   <label class="chk"><input type="checkbox" id="mpin">Pin it on the sales board</label>
   <label>Lasts</label><div class="chips mend">${[['today','Today'],['date','Until a date'],['open','Until removed']].map(([k,l])=>`<button type="button" data-me="${k}" aria-pressed="${k==='today'}">${l}</button>`).join('')}</div>
   <input type="date" id="med" hidden aria-label="Last day">
   <button type="button" class="go" id="mpost" style="margin-top:10px">Post it</button>
   ${L.length?`<div class="mlist"><span class="cap">Showing now</span>${L.map(m=>`<div class="mrow ${m.t}"><span><b>${m.t==='spiff'?'💰 '+esc(m.amt||'')+' '+esc(m.title||''):esc(m.txt)}</b>${m.t==='spiff'&&m.txt?`<small>${esc(m.txt)}</small>`:''}<small>${Object.keys(m.to||{}).filter(k=>m.to[k]).map(k=>MTO[k]).join(' · ')}${m.pin?' · 📌 pinned':''} · ${esc(msgEnds(m))} · ${esc(first(m.by||''))}</small></span>
     <button type="button" class="ghost" data-mpin="${m.id}">${m.pin?'Unpin':'Pin'}</button><button type="button" class="x" data-mdel="${m.id}" aria-label="Remove">✕</button></div>`).join('')}</div>`:''}</div>`}
function msgWire(root,toast){const f=root.querySelector('.msgf');if(!f)return;let kind='msg',end='today';const q=s=>f.querySelector(s);
  const tvWarn=()=>{q('.mtvw').hidden=q('[data-mt="tv"]').getAttribute('aria-pressed')!=='true'};
  f.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{kind=b.dataset.mk;f.querySelectorAll('[data-mk]').forEach(x=>x.setAttribute('aria-pressed',x===b));q('.mspiff').hidden=kind!=='spiff';
    q('label[for="msx"]').textContent=kind==='spiff'?'Details (optional)':'Message';if(kind==='spiff')q('#mpin').checked=true});
  f.querySelectorAll('[data-mt]').forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');tvWarn()});
  f.querySelectorAll('[data-me]').forEach(b=>b.onclick=()=>{end=b.dataset.me;f.querySelectorAll('[data-me]').forEach(x=>x.setAttribute('aria-pressed',x===b));q('#med').hidden=end!=='date'});
  q('#mpost').onclick=()=>{const txt=q('#msx').value.trim().slice(0,200),title=q('#mst').value.trim().slice(0,60),amt=q('#msa').value.trim().slice(0,12);
    const to={};f.querySelectorAll('[data-mt]').forEach(b=>{if(b.getAttribute('aria-pressed')==='true')to[b.dataset.mt]=1});
    if(kind==='spiff'?!title:!txt){toast(kind==='spiff'?'Name the spiff first.':'Type the message first.',1);return}
    if(!Object.keys(to).length){toast('Pick at least one place to show it.',1);return}
    let e=0;if(end==='today')e=endOfDay(now());else if(end==='date'){const v=q('#med').value;if(!v){toast('Pick the last day.',1);return}const [y,mo,d]=v.split('-').map(Number);e=new Date(y,mo-1,d,23,59,59).getTime()}
    act(()=>{msgTrim();S.msgs.push({id:Math.random().toString(36).slice(2,9),t:kind,txt,title,amt,to,pin:q('#mpin').checked?1:0,by:f.dataset.by||'Management',at:now(),end:e});addLog(`${f.dataset.by||'Management'} posted ${kind==='spiff'?'a spiff':'a message'}`)});
    toast('Posted. It’s on the screens now.');redrawMsg()};
  f.querySelectorAll('[data-mdel]').forEach(b=>b.onclick=()=>{act(()=>{const m=msgList().find(x=>x.id===b.dataset.mdel);if(m)m.off=1});redrawMsg()});
  f.querySelectorAll('[data-mpin]').forEach(b=>b.onclick=()=>{act(()=>{const m=msgList().find(x=>x.id===b.dataset.mpin);if(m)m.pin=m.pin?0:1});redrawMsg()})}
function redrawMsg(){try{document.activeElement&&document.activeElement.blur()}catch(e){}render()}

/* a slim bar on staff screens. Newest first; the rest one tap away */
const MWHERE={desk:'mgr',gm:'mgr',manager:'mgr',office:'mgr',guests:'tab',sales:'tab'};
function msgBar(){const el=document.getElementById('msgbar');if(!el)return;const w=MWHERE[curView]||'',L=w?msgsFor(w):[];
  const one=m=>`<span class="mb1 ${m.t}">${m.t==='spiff'?`<b>💰 ${esc(m.amt||'Spiff')}</b> ${esc(m.title||'')}${m.txt?' · '+esc(m.txt):''}`:`<b>📣</b> ${esc(m.txt)}`}<small>${esc(first(m.by||''))} · ${esc(msgEnds(m))}</small></span>`;
  const h=L.length?`<div class="mbar">${one(L[0])}${L.length>1?`<details><summary>+${L.length-1} more</summary>${L.slice(1).map(one).join('')}</details>`:''}</div>`:'';
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
