/* Impex Floor Tool Kit · an AKRD product (AK Randall Digital, akrandall.com).
   The payment explorer: the guest slides the price, money down, trade and rate and watches the monthly payment move.
   It's there to explain how payments work (term, rate, down, trade) before the desk builds real numbers, so every
   figure is labeled an estimate. Used on the tablet (guest mode) and on the guest's own phone (hi.html).
   pcHtml(st) -> markup · pcBind(root, st, onUse) wires it up · onUse({mo, down, mor}) when they keep a payment.
   Example rates by credit band live in PCRATE: set them to what the store's lenders are doing. */
'use strict';
const PCRATE={Excellent:6.9,Good:9.4,Fair:13.9,Rebuilding:18.9,'Not sure':11.9};
const PCTERMS=[36,48,60,72,84];
const pcMoney=(n,c)=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0});
const pcNum=v=>{const n=parseFloat(String(v==null?'':v).replace(/[^0-9.]/g,''));return isNaN(n)?0:n};
/* the monthly payment on a simple-interest car loan */
function pcPay(amt,apr,n){if(amt<=0)return 0;const r=apr/1200;return r?amt*r/(1-Math.pow(1+r,-n)):amt/n}
const pcFin=s=>Math.max(0,s.price-s.down-s.trade+s.owe);
function pcState(seed){seed=seed||{};const cr=PCRATE[seed.credit]?seed.credit:'Not sure';
  return {price:Math.round(pcNum(seed.price)||25000),down:Math.round(pcNum(seed.down)),trade:Math.round(pcNum(seed.trade)),owe:Math.round(pcNum(seed.owe)),term:72,credit:cr,apr:PCRATE[cr],open:false,used:0}}
const pcBucket=m=>m<300?'Under $300':m<400?'$300–400':m<500?'$400–500':m<600?'$500–600':'$600+';
function pcCalc(s){const amt=pcFin(s),mo=pcPay(amt,s.apr,s.term),int=mo*s.term-amt;
  const per1k=pcPay(1000,s.apr,s.term);
  const longer=PCTERMS.find(t=>t>s.term),lm=longer?pcPay(amt,s.apr,longer):0,lint=longer?lm*longer-amt:0;
  return {amt,mo,int,per1k,longer,lm,lint,terms:PCTERMS.map(t=>({t,m:pcPay(amt,s.apr,t)}))}}
const pcSl=(k,lab,v,min,max,step,fmt)=>`<div class="pcs"><label for="pc_${k}"><span>${lab}</span><b id="pcv_${k}">${fmt(v)}</b></label><input type="range" id="pc_${k}" data-pc="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
function pcHtml(s){const c=pcCalc(s),mx=Math.max(...c.terms.map(x=>x.m),1);
  return `<details class="pc"${s.open?' open':''}><summary><span>💡 See how payments work</span><small>Slide the numbers and watch the payment change</small></summary>
  <div class="pcbig"><span>Estimated payment</span><b id="pc_mo">${pcMoney(Math.round(c.mo))}<small>/mo</small></b><span class="pcsub" id="pc_sub">${pcMoney(Math.round(c.amt))} financed · ${s.term} months · ${s.apr.toFixed(1)}% APR</span></div>
  ${pcSl('price','Price of the car (with tax and fees)',s.price,5000,90000,500,pcMoney)}
  ${pcSl('down','Money down',s.down,0,20000,250,pcMoney)}
  ${pcSl('trade','Trade-in value',s.trade,0,50000,250,pcMoney)}
  <div class="pcs pcowe"${s.trade>0?'':' hidden'}>${pcSl('owe','Still owe on the trade',s.owe,0,60000,250,pcMoney).replace(/^<div class="pcs">|<\/div>$/g,'')}</div>
  <div class="pcs"><span class="pcl">How long</span><div class="pcterms" id="pc_terms">${c.terms.map(x=>`<button type="button" data-pct="${x.t}" aria-pressed="${x.t===s.term}"><i style="height:${Math.max(8,Math.round(x.m/mx*54))}px"></i><b>${pcMoney(Math.round(x.m))}</b><span>${x.t} mo</span></button>`).join('')}</div></div>
  <div class="pcs"><span class="pcl">Your credit (your best guess)</span><div class="pcchips">${Object.keys(PCRATE).map(k=>`<button type="button" data-pcc="${k}" aria-pressed="${k===s.credit}">${k}</button>`).join('')}</div></div>
  ${pcSl('apr','Example rate (APR)',s.apr,0,25,0.1,v=>(+v).toFixed(1)+'%')}
  <ul class="pctips" id="pc_tips">${pcTips(s,c)}</ul>
  <button type="button" class="go pcuse" data-pcuse="1">${s.used?'✓ Saved: '+pcMoney(s.used)+'/mo is my comfortable payment':'This payment feels comfortable'}</button>
  <div id="pc_next"></div>
  <p class="pcfine">An estimate to help you plan, not an offer. Your real rate and payment depend on the lender’s approval, the car, and taxes and fees.</p></details>`}
function pcTips(s,c){const t=[];
  if(c.per1k>0)t.push(`Every $1,000 more down lowers the payment about <b>${pcMoney(Math.round(c.per1k))}</b> a month.`);
  if(c.longer)t.push(`Stretching to ${c.longer} months: about <b>${pcMoney(Math.round(c.mo-c.lm))}</b> less a month, but about <b>${pcMoney(Math.round(c.lint-c.int))}</b> more interest overall.`);
  if(c.amt>0)t.push(`Interest over ${s.term} months: about <b>${pcMoney(Math.round(c.int))}</b>.`);
  if(s.trade>0&&s.owe>s.trade)t.push(`You owe ${pcMoney(s.owe-s.trade)} more than the trade is worth. That amount gets added to the new loan.`);
  return t.map(x=>`<li>${x}</li>`).join('')}
/* update the numbers in place while they slide (no redraw, so the slider never jumps out from under a finger) */
function pcRefresh(root,s){const c=pcCalc(s),q=id=>root.querySelector('#'+id),mx=Math.max(...c.terms.map(x=>x.m),1);
  q('pc_mo').innerHTML=pcMoney(Math.round(c.mo))+'<small>/mo</small>';q('pc_sub').textContent=`${pcMoney(Math.round(c.amt))} financed · ${s.term} months · ${s.apr.toFixed(1)}% APR`;
  ['price','down','trade','owe'].forEach(k=>{const e=q('pcv_'+k);if(e)e.textContent=pcMoney(s[k])});const a=q('pcv_apr');if(a)a.textContent=s.apr.toFixed(1)+'%';
  const ow=root.querySelector('.pcowe');if(ow)ow.hidden=!(s.trade>0);
  root.querySelectorAll('[data-pct]').forEach((b,k)=>{const x=c.terms[k];b.setAttribute('aria-pressed',x.t===s.term);b.querySelector('i').style.height=Math.max(8,Math.round(x.m/mx*54))+'px';b.querySelector('b').textContent=pcMoney(Math.round(x.m))});
  root.querySelectorAll('[data-pcc]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pcc===s.credit));
  q('pc_tips').innerHTML=pcTips(s,c);const u=root.querySelector('[data-pcuse]');if(u&&s.used&&Math.round(c.mo)!==s.used){s.used=0;u.textContent='This payment feels comfortable'}}
/* wire one explorer: root holds the markup; listeners are added once per root */
function pcBind(root,s,onUse,onAct){if(!root||root.dataset.pcb)return;root.dataset.pcb=1;
  root.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pcpay],[data-pcol],[data-pcapp]');if(!b||!root.contains(b)||!onAct)return;
    if(b.dataset.pcapp){onAct({capp:'Sent'});return} /* the link still opens */
    e.preventDefault();e.stopPropagation();if(b.dataset.pcpay)onAct({pay:b.dataset.pcpay});else onAct({olok:b.dataset.pcol})},true);
  root.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.pcolr&&onAct){const r=parseFloat(String(e.target.value).replace(/[^0-9.]/g,''));if(r>0&&r<40){s.apr=Math.round(r*10)/10;s.credit='';const a=root.querySelector('#pc_apr');if(a)a.value=s.apr;pcRefresh(root,s)}onAct({olrate:r>0&&r<40?String(Math.round(r*100)/100):''})}},true);
  root.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('pc'))s.open=e.target.open},true);
  root.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.pc;if(!k)return;s[k]=+e.target.value;if(k==='apr')s.credit=Object.keys(PCRATE).find(c=>PCRATE[c]===s.apr)||s.credit;pcRefresh(root,s)});
  root.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pct],[data-pcc],[data-pcuse]');if(!b||!root.contains(b))return;e.preventDefault();e.stopPropagation();
    if(b.dataset.pct){s.term=+b.dataset.pct}
    else if(b.dataset.pcc){s.credit=b.dataset.pcc;s.apr=PCRATE[s.credit];const r=root.querySelector('#pc_apr');if(r)r.value=s.apr}
    else{const c=pcCalc(s),mo=Math.round(c.mo);s.used=mo;b.textContent='✓ Saved: '+pcMoney(mo)+'/mo is my comfortable payment';onUse&&onUse({mo,down:s.down,mor:pcBucket(mo),calc:`${pcMoney(mo)}/mo · ${pcMoney(s.price)} · ${pcMoney(s.down)} down${s.trade?' · trade '+pcMoney(s.trade)+(s.owe?' owes '+pcMoney(s.owe):''):''} · ${s.term} mo · ${s.apr.toFixed(1)}%`});return}
    pcRefresh(root,s)},true)}
/* ===== the next step: how they'll pay, and the credit application =====
   ctx = {pay:'Finance'|'Cash'|'Outside lender'|'', capUrl, capp:''|'Sent'|'Yes', olok:''|'Yes'|'Not yet', olrate}
   The page answers through onAct({pay}|{capp}|{olok}|{olrate}) and redraws this block with pcNext. */
function pcNextHtml(s,x){x=x||{};const c=pcCalc(s),app=x.capUrl?`<a class="pcapp" href="${x.capUrl.replace(/"/g,'&quot;')}" target="_blank" rel="noopener" data-pcapp="1"><b>See your real rate</b><span>Start the secure credit application</span></a>`:'';
  const done=x.capp==='Yes'?'<p class="pcdone">✓ Application in. Your salesperson will have your real numbers soon.</p>':x.capp==='Sent'?'<p class="pcdone">Application started. When you finish it, your salesperson gets real numbers.</p>':'';
  const ask=`<div class="pcs"><span class="pcl">How are you planning to pay?</span><div class="pcchips">${[['Finance','Finance with Impex'],['Outside lender','My bank or credit union'],['Cash','Cash']].map(([v,l])=>`<button type="button" data-pcpay="${v}" aria-pressed="${x.pay===v}">${l}</button>`).join('')}</div></div>`;
  let body='';
  if(!x.pay)body='<p class="pcwhy">This helps your salesperson bring the right numbers.</p>';
  else if(x.pay==='Finance')body=`<p class="pcwhy">${s.used?'That payment is a guess until a lender sees your application.':'The example rate is a guess.'} The application turns it into your real rate and real payment, so there are fewer surprises at the finance desk.</p>${done||app||'<p class="pcwhy">Ask your salesperson for the secure application link.</p>'}`;
  else if(x.pay==='Outside lender'){const r=+x.olrate||0,their=r?Math.round(pcPay(c.amt,r,s.term)):0;
    body=`<div class="pcs"><span class="pcl">Already approved?</span><div class="pcchips">${['Yes','Not yet'].map(v=>`<button type="button" data-pcol="${v}" aria-pressed="${x.olok===v}">${v}</button>`).join('')}</div></div>
    ${x.olok==='Yes'?`<div class="pcs"><label for="pc_olr"><span>The rate they gave you (APR)</span></label><input id="pc_olr" data-pcolr="1" inputmode="decimal" placeholder="7.9" value="${x.olrate||''}"></div>`:''}
    ${their?`<p class="pcwhy">At ${r}% for ${s.term} months that’s about <b>${pcMoney(their)}</b> a month on ${pcMoney(Math.round(c.amt))}. Our lenders compete for your loan, so let us try to beat it. If we can’t, you keep your own.</p>`:`<p class="pcwhy">Bring your approval or rate. Our lenders compete for your loan, and if we can beat it, you save. If we can’t, you keep your own.</p>`}
    ${done||(app?app.replace('See your real rate','See if we can beat it'):'')}`}
  else body='<p class="pcwhy">Paying cash keeps it simple: your salesperson will walk you through the out-the-door price. The payment numbers above are just for comparison.</p>';
  return `<div class="pcnext"><b class="pch">Your next step</b>${ask}${body}</div>`}
function pcNext(root,s,x){const el=root&&root.querySelector('#pc_next');if(!el||document.activeElement&&document.activeElement.id==='pc_olr'&&el.contains(document.activeElement))return;const h=pcNextHtml(s,x);if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
/* the look, shared by the tablet and the phone page */
(function(){if(document.getElementById('pccss'))return;const st=document.createElement('style');st.id='pccss';st.textContent=`
.pc{border:1px solid var(--line);border-radius:18px;padding:4px 14px 14px;background:rgba(255,255,255,.03)}.pc>summary{cursor:pointer;list-style:none;padding:12px 0;display:flex;flex-direction:column;gap:2px}.pc>summary::-webkit-details-marker{display:none}
.pc>summary span{font-weight:900;font-size:18px}.pc>summary small{color:var(--mut);font-size:14px}
.pcbig{display:flex;flex-direction:column;align-items:center;gap:2px;padding:14px 10px;margin:2px 0 12px;border-radius:16px;background:rgba(248,212,59,.08);border:1px solid rgba(248,212,59,.35);text-align:center}
.pcbig>span:first-child{color:var(--soft);font-weight:700;font-size:14px}.pcbig b{font-size:46px;font-weight:900;line-height:1.05;color:var(--yel);font-variant-numeric:tabular-nums}.pcbig b small{font-size:18px;color:var(--mut)}.pcsub{color:var(--mut);font-size:13.5px}
.pcs{display:flex;flex-direction:column;gap:6px;margin:12px 0}.pcs label{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-weight:700;color:var(--soft);font-size:15px}.pcs label b{color:var(--ink);font-size:18px;font-variant-numeric:tabular-nums}
.pcs input[type=range]{width:100%;height:36px;accent-color:var(--yel);margin:0;padding:0;min-height:0;border:0;background:none}
.pcl{font-weight:700;color:var(--soft);font-size:15px}
.pc button{font:inherit;cursor:pointer;border:1px solid var(--line);background:rgba(0,0,0,.25);color:var(--ink);border-radius:12px;font-weight:700}
.pcterms{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;align-items:end}.pcterms button{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;min-height:112px;padding:8px 2px;border-radius:12px}
.pcterms i{display:block;flex:none;width:60%;border-radius:6px 6px 2px 2px;background:var(--line);transition:height .25s;animation:none}.pcterms b{font-size:14px;font-variant-numeric:tabular-nums}.pcterms span{font-size:12px;color:var(--mut)}
.pcterms button[aria-pressed=true]{border-color:var(--yel);background:rgba(248,212,59,.12)}.pcterms button[aria-pressed=true] i{background:var(--yel)}
.pcchips{display:flex;flex-wrap:wrap;gap:6px}.pcchips button{min-height:42px;font-size:15px}.pcchips button[aria-pressed=true]{background:var(--yel);border-color:var(--yel);color:#0b1433}
.pctips{margin:6px 0 12px;padding-left:20px;color:var(--soft);font-size:15px;line-height:1.45}.pctips li{margin:4px 0}.pctips b{color:var(--ink)}
.pcs[hidden]{display:none}.pcnext{margin:14px 0 0;padding:14px;border-radius:16px;border:1px solid var(--line);background:rgba(0,0,0,.2)}.pch{display:block;font-size:17px;font-weight:900;margin-bottom:4px}
.pcwhy{margin:8px 0;color:var(--soft);font-size:15px;line-height:1.45}.pcwhy b{color:var(--ink)}.pcdone{margin:8px 0 0;color:var(--ok);font-weight:800}
.pcapp{display:flex;flex-direction:column;align-items:center;gap:2px;margin-top:8px;padding:14px;border-radius:14px;background:var(--ok);color:#06210f;text-decoration:none;text-align:center}.pcapp b{font-size:19px;font-weight:900}.pcapp span{font-size:14px;font-weight:700}
#pc_olr{width:100%;min-height:48px;padding:8px 12px;border-radius:12px;border:1px solid var(--line);background:rgba(0,0,0,.3);color:var(--ink);font:inherit;font-size:17px}
.pc .pcuse{width:100%;min-height:54px;background:var(--yel);border-color:var(--yel);color:#0b1433;font-weight:900}.pcfine{margin:10px 0 0;color:var(--mut);font-size:12.5px;line-height:1.4}
@media(prefers-reduced-motion:reduce){.pcterms i{transition:none}}`;document.head.appendChild(st)})();
