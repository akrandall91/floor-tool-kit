/* Showroom OS · an AKRD product (AK Randall Digital, akrandall.com).
   Reads proposal text into lines and payment options. The same reader the DC Dialer uses (dialer v34+), plus
   ppFixOcr for text that came off a photo or PDF scan (missing $ signs, S for $, run-together grids).
   ppParse(text) -> {rows:[[label, amount, kind]], opts:[{d,t,m}], otd, rate}
   ppText(p) -> the same thing as plain lines people can fix; ppParse reads those lines back. */
'use strict';
const ppN=v=>{const n=parseFloat(String(v==null?'':v).replace(/[$,\s]/g,''));return isNaN(n)?null:Math.round(n*100)/100;};
const ppM=(n,c)=>n==null?'':'$'+(+n).toLocaleString('en-US',{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0});
const MONEY=/-?\(?\$\s?-?[\d,]+(?:\.\d{1,2})?\)?/g;
const PPL=[[/^([a-z]+\s+)?price\b|^msrp|^retail/i,'Price',''],[/rebate|discount|incentive|savings/i,'',' neg'],[/^(trade|trade[- ]?in)(\s+(allowance|value|offer))?$|^trade allowance|^trade[- ]?in value|^acv\b/i,'Trade','neg'],[/pay ?of[ft]|lien/i,'Trade payoff',''],[/^(cash\s+)?down(\s+payment)?$|^down payment|^cash down/i,'Down','neg'],[/\btax(es)?\b|\bhut\b/i,'',''],[/doc(ument(ary)?)?\s*fee|dealer fee|admin|processing|title|tag|registration|license|dmv|filing|lojack|warranty|service contract|gap|etch|protection|maintenance|tire|wheel|appearance|add-?on|inspection|delivery|destination|shipping|transport|freight|accessor|recon|prep\b/i,'',''],[/amount financed|total financed|balance financed|sub ?-?total/i,'','sub']];
const OTDL=/final price|out[- ]the[- ]door|\botd\b|total (cash )?price|total (due|delivered)|cash price total|grand total|total sale|^total$/i;
const RATEL=/\bapr\b|interest rate|^rate$|^rate\b/i;
function ppParse(text){const L=ppJoinCols(String(text||'').split('\n').map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean));const rows=[],opts=[];let otd=null,rate=null,dn=null;const seen=new Set();const money=s=>(s.match(MONEY)||[]).map(x=>{const neg=/^-|\(|\$\s?-/.test(x);const n=ppN(x.replace(/[()]/g,''));return n==null?null:Math.abs(n)*(neg?-1:1);}).filter(x=>x!=null);
 /* the dialer's own lines: "$2,000 down · 72 mo · $412.33/mo" and "Label: $123" */ for(const s of L){const m=s.match(/^\$?([\d,]+(?:\.\d+)?)\s*down\s*[·|,-]\s*(\d{2,3})\s*(?:mo|months?)\s*[·|,-]\s*\$?([\d,]+(?:\.\d{1,2})?)/i);if(m){opts.push({d:ppN(m[1]),t:+m[2],m:ppN(m[3])});seen.add(s);}} let downs=null;
 /* a lone Due at Signing amount ("Due at" / "$4,000" / "Signing") is the grid header, not a price line */
 for(let k=0;k<L.length&&!downs;k++){const s=L[k];if(seen.has(s)||!/^(?:\$\s?[\d,]+(?:\.\d{2})?\s*)+$/.test(s))continue;const near=[-2,-1,1,2].map(j=>L[k+j]||'').join(' ');
   if(/due at|signing|\bdown\b/i.test(near)&&L.slice(k+1,k+8).some(x=>/^\d{2,3}\s*(mo|mos|months?)\b/i.test(x))){downs=money(s).map(Math.abs);seen.add(s)}}
for(let k=0;k<L.length;k++){const s=L[k];if(seen.has(s)||/^(car|trade vehicle|out of state|in state)\s*:/i.test(s))continue;
 /* a payment grid: a row of down payments, then one row per term */ const mv=money(s);const near=[-2,-1,1,2].map(j=>L[k+j]||'').join(' ');if(!downs&&mv.length>=1&&!/\/\s*mo|per month|monthly/i.test(s)&&(mv.length>=2&&/down|due at|signing|cash in/i.test(s+' '+(L[k-1]||''))||/^(?:(?:due at|signing|cash down|down|down payment)\s*)*(?:\$\s?[\d,]+(?:\.\d{2})?\s*)+(?:signing)?$/i.test(s)&&/due at|signing|\bdown\b/i.test(s+' '+near)&&!/\b(mo|mos|months?)\b/i.test(s))){downs=mv.map(Math.abs);seen.add(s);continue;}  const tm=s.match(/^(\d{2,3})\s*(?:mo|mos|months?)?\b(.*)$/i);if(downs&&tm&&+tm[1]>=12&&+tm[1]<=96){const cells=money(tm[2]);if(cells.length>=downs.length){cells.length=downs.length;cells.forEach((c,j)=>opts.push({d:downs[j],t:+tm[1],m:Math.abs(c)}));seen.add(s);/* a price line that sat on the same line in the PDF ("60 mo $995.82 Selling Price $38,940.00"): read it on its own */let rest=tm[2],n=0;rest=rest.replace(MONEY,x=>n++<downs.length?'':x).trim();if(/[A-Za-z]{3}/.test(rest)&&/\$/.test(rest))L.splice(k+1,0,rest);continue;}}  /* one option on a line: "72 months $412.33/mo" or "$412.33 per month for 72 months" */ const one=s.match(/(\d{2,3})\s*(?:mo|mos|months?)\b[^$]{0,20}\$\s?([\d,]+(?:\.\d{1,2})?)|\$\s?([\d,]+(?:\.\d{1,2})?)\s*(?:\/\s*mo|per month|a month|monthly)[^0-9]{0,24}(\d{2,3})\s*(?:mo|mos|months?)\b/i);if(one){const t=+(one[1]||one[4]),p=ppN(one[2]||one[3]);if(t>=12&&t<=96&&p>40&&p<5000){opts.push({d:null,t,m:p});seen.add(s);continue;}}  /* label + amount, on one line or the amount on the next line */ let lab=s.replace(MONEY,'').replace(/[:=]+\s*$/,'').replace(/\s+[-–]\s*$/,'').trim();let val=mv.length?mv[mv.length-1]:null;if(val==null&&k+1<L.length&&/^\(?-?\$\s?-?[\d,]+(\.\d{1,2})?\)?$/.test(L[k+1])){val=money(L[k+1])[0];seen.add(L[k+1]);k++;}  if(RATEL.test(lab)){const r=s.match(/(\d{1,2}(?:\.\d{1,3})?)\s*%/)||(L[k+1]||'').match(/^(\d{1,2}(?:\.\d{1,3})?)\s*%$/);if(r){rate=+r[1];continue;}} if(val==null||!lab||lab.length>40||/\/\s*mo|per month|payment|term|odometer|mile|\bvin\b|stock|^year\b/i.test(lab))continue;
 if(OTDL.test(lab)){otd=Math.abs(val);continue;} let hit=PPL.find(p=>p[0].test(lab));/* any other priced line between the selling price and the subtotal ("*Shipping", "Accessories") */if(!hit&&rows.some(r=>r[0]==='Price')&&!rows.some(r=>r[2]==='sub')&&/^\W*[A-Za-z][A-Za-z0-9 &/.'-]{2,34}$/.test(lab)&&!/miles|trim|exterior|interior|color|vin|stock|phone|email|signature|consultant/i.test(lab))hit=[null,'',''];if(!hit)continue;const name=hit[1]||lab.replace(/^\W+/,'').replace(/\b\w/,c=>c.toUpperCase()).slice(0,40);if(name==='Down')dn=Math.abs(val);const kind=(hit[2]||'').trim()||(val<0?'neg':'');if(!rows.some(r=>r[0]===name))rows.push([name,Math.abs(val),kind]);} opts.forEach(o=>{if(o.d==null)o.d=dn||0;});const uniq=[];opts.forEach(o=>{if(!uniq.some(u=>u.d===o.d&&u.t===o.t&&u.m===o.m))uniq.push(o);});const deal=ppDealLines(L);const cash=!uniq.length&&otd!=null&&L.some(x=>/cash price|cash deal|total cash/i.test(x));return Object.assign({rows,opts:uniq.slice(0,12),otd,rate},deal?{deal}:{},cash?{cash:1}:{});} function ppText(p){const dl=p.deal||{};return [...(p.veh||p.sk?['Car: '+[p.veh,p.sk&&'Stock '+p.sk].filter(Boolean).join(' · ')]:[]),...(dl.trade?['Trade vehicle: '+(dl.tveh||'yes')+(dl.tval!=null?' · value '+ppM(dl.tval):'')]:[]),...(dl.oos?['Out of state: yes (tax and tag paid in their home state)']:[]),...(p.cash?['Cash deal: no payments']:[]),...p.rows.map(r=>`${r[0]}: ${r[2]==='neg'?'-':''}${ppM(r[1],r[1]%1!==0)}`),...(p.otd!=null?['Out the door: '+ppM(p.otd,p.otd%1!==0)]:[]),...(p.rate!=null?['APR: '+p.rate+'%']:[]),...p.opts.map(o=>`${ppM(o.d)} down · ${o.t} mo · ${ppM(o.m,1)}/mo`)].join('\n');}

/* OCR often reads a payment grid one column at a time: the terms with the first column, then the other columns
   as their own block further down. Put those columns back on their rows (and the down payments back on the header). */
function ppJoinCols(L){const AM=/-?\$\s?[\d,]+(?:\.\d{2})?/g,onlyMoney=s=>!/[A-Za-z]/.test(s)&&(s.match(AM)||[]).length>0,cnt=s=>(s.match(AM)||[]).length;
  const T=[];L.forEach((s,i)=>{const m=s.match(/^(\d{2,3})\s*(?:mo|mos|months?)\b(.*)$/i);if(m&&+m[1]>=12&&+m[1]<=96&&!/[A-Za-z]/.test(m[2])&&cnt(m[2])>=1)T.push(i)});
  if(T.length<2)return L;const n=T.length,first=T[0],last=T[n-1];const c0=cnt(L[first]);if(T.some(i=>cnt(L[i])!==c0))return L;
  for(let j=last+1;j+n<=L.length;j++){const blk=L.slice(j,j+n);if(!blk.every(b=>onlyMoney(b)&&/\.\d{2}\b/.test(b)))continue; /* payments have cents; the down payments above them don't */const m=cnt(blk[0]);if(!blk.every(b=>cnt(b)===m))continue;
    const out=L.slice();T.forEach((ti,k)=>{out[ti]=out[ti]+' '+blk[k]});out.splice(j,n);
    /* the header: "Due at Signing $0" plus a money-only line of the other down payments just before the block */
    const h=[first-1,first-2].find(i=>i>=0&&/down|due at|signing/i.test(out[i]+' '+(out[i-1]||'')));const hx=j-1;
    if(h!=null&&hx>last&&onlyMoney(out[hx])&&cnt(out[hx])===m){out[h]=out[h]+' '+out[hx];out.splice(hx,1)}
    return out}
  return L}
/* "Car: 2024 Honda Prologue Elite · Stock 4HP1234" */
function ppCarLine(t){const m=String(t||'').match(/^Car:\s*(.+)$/im);if(!m)return null;const parts=m[1].split('·').map(x=>x.trim());const sk=(parts.find(x=>/^stock\s/i.test(x))||'').replace(/^stock\s*/i,'').toUpperCase();
  return {veh:exClean(parts.filter(x=>!/^stock\s/i.test(x)).join(' ')).slice(0,60),sk:/^[A-Z0-9-]{3,12}$/.test(sk)?sk:''}}
/* the car and stock # printed on a proposal, if there is one */
function ppCarFrom(text){const L=String(text||'').split('\n').map(x=>x.replace(/\s+/g,' ').trim());
  const yr=x=>(x.match(/\b((?:19|20)\d{2}\s+[A-Z][A-Za-z-]+(?:\s+[A-Za-z0-9-]+){1,4})/)||[])[1];const ok=v=>v&&v.length<60&&!/\$/.test(v);
  /* "1CT4470 • 1GCPKBEK1TZ234470": the stock number sits next to the VIN under the car being sold */
  /* also "Aaron Whitfield G00703B - 5TDXZ3DC6HS817489" when OCR joins the name column onto that line */
  const SV=/(?:^|\s)([A-Z0-9]*\d[A-Z0-9]*)\s*[•·|\-–—]\s*([A-Z0-9]{17})\b/i; // OCR reads 1 as I in VINs, so any letter
  let veh='',sk='';const sv=L.findIndex(x=>SV.test(x)&&x.match(SV)[1].length>=4&&x.match(SV)[1].length<=10);
  if(sv>=0){sk=L[sv].match(SV)[1].toUpperCase();for(let i=sv-1;i>=Math.max(0,sv-4);i--){const v=yr(L[i]);if(ok(v)){veh=v;break}}}
  if(!sk){const k=String(text||'').match(/stock\s*(?:#|no\.?|number)?\s*:?\s*([A-Z0-9-]{3,12})\b/i);if(k)sk=k[1].toUpperCase()}
  if(!veh){/* skip a car listed under the trade */const ti=L.findIndex(x=>/trade (info|in\b|vehicle)/i.test(x));veh=L.map((x,i)=>ti>=0&&i>ti&&i<=ti+3?'':yr(x)).find(ok)||''}
  return {veh:veh.replace(/\s+(stock|vin|miles?|color)\b.*$/i,'').trim(),sk}}
/* clean up OCR text so the reader can use it */
function ppFixOcr(text){const AMT=/^\(?-?\d{1,3}(?:[,.]\d{3})*(?:\.\d{2})?\)?$/;
  return String(text||'').split('\n').map(line=>{let s=line.replace(/[|_]+/g,' ').replace(/\s+/g,' ').trim();
    s=s.replace(/^[^\w$(]+/,'').replace(/§(?=\s*(years?|yrs?|mo)\b)/gi,'5').replace(/\b([A-Z][a-z]{2,})([A-Z][a-z]{2,})\b/g,'$1 $2').replace(/(^|[\s(:-])[S§]\s?(?=\d)/g,'$1$').replace(/\$(\d{1,3})\.(\d{3})\s(\d{2})\b/g,'$$$1,$2.$3').replace(/\$(\d{1,3})[.,](\d{3})(\d{2})\b/g,'$$$1,$2.$3').replace(/(\d)\.(\d{3})\.(\d{2})\b/g,'$1,$2.$3').replace(/\$(\d{1,3})\.(\d{3})\b(?![.,]\d)/g,'$$$1,$2').replace(/\$\s+(?=\d)/g,'$').replace(/(\d),(\d{3})\.(\d{2})\b/g,'$1,$2.$3').replace(/(\d)\.(\d{3})(?=[.,]\d{2}\b)/g,'$1,$2');
    /* "$447.10" read as "3447.10" or "5428.65" in a row of payments */
    if((s.match(/\d\.\d{2}\b/g)||[]).length>=2)s=s.replace(/(^|[\s|(])[3589S](\d{3}\.\d{2})\b/g,(m,a,b)=>a+'$'+b);
    s=s.replace(/\s*\|\s*/g,' ');
    if(/down|due at|signing/i.test(s))s=s.replace(/(^|\s)(?:so|\$o|\$O|SO|s0)(?=\s|$)/g,'$1$$0');
    const toks=s.split(' ');const down=/\bdown\b|due at|signing/i.test(s)&&!/\/\s*mo|month/i.test(s);const lead=toks[0]&&/^\d{2,3}$/.test(toks[0])&&+toks[0]>=12&&+toks[0]<=96;const hasWord=/[A-Za-z]{2,}/.test(s);
    const $=t=>t[0]==='('?'($'+t.slice(1):'$'+t;
    return toks.map((t,i)=>{if(t.startsWith('$')||!AMT.test(t))return t;const dec=/\.\d{2}\)?$/.test(t),com=/,\d{3}/.test(t);
      if(down&&i>0)return $(t);                      // "Down 0 1,000 2,000"
      if(lead&&i>0&&dec)return $(t);                 // "72 447.10 428.65 410.20"
      if(hasWord&&(dec||com))return $(t);            // "Doc Fee 699.00"
      return t}).join(' ')}).join('\n')}

/* ===== how Impex proposals are put together =====
   Straight purchase: selling price (plus any add-ons) → sales sub total → registration, state taxes, doc fee, temp tag → final price.
   With a trade: trade allowance (what we give for it) comes off, the trade payoff goes on, before the sub total.
   Out of state (customer's address isn't in NC): no state taxes and no tag or registration; they handle tax and tag at home.
   ppDeal reads those facts off the page; ppIssues says what doesn't fit, so whoever checks the numbers knows where to look. */
const PPST='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
function ppDeal(text,pr){const L=String(text||'').split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean),deal={trade:false,tveh:'',tval:null,oos:false};
  const yr=x=>(x.match(/\b((?:19|20)\d{2}\s+[A-Z][A-Za-z-]+(?:\s+[A-Za-z0-9-]+){0,3})/)||[])[1];
  /* the trade block: "Trade Information" then the trade's year/model and "Value: $29,000.00" */
  const ti=L.findIndex(x=>/trade (information|info\b|vehicle|in info)/i.test(x));
  if(ti>=0){const W=L.slice(ti+1,ti+7);const v=W.map(yr).find(Boolean);const val=W.join(' ').match(/value\s*:?\s*\$?\s?([\d,]+(?:\.\d{2})?)/i);
    if(v&&!(pr&&pr.veh&&pr.veh.startsWith(v)))deal.tveh=v.replace(/\s+\d[A-Z0-9]{10,}.*$/,'').trim();if(val)deal.tval=ppN(val[1])}
  if(deal.tveh||(pr&&pr.rows.some(r=>/^trade/i.test(r[0]))))deal.trade=true;
  /* the customer's state from "Proposal Prepared For" (the dealership's own address above it is skipped) */
  const pi=L.findIndex(x=>/prepared for|customer information|buyer information|sold to/i.test(x));let st='';
  if(pi>=0)for(const x of L.slice(pi+1,pi+8)){const m=[...x.matchAll(/\b([A-Z]{2})[ ,]+\d{5}(?:-\d{4})?\b/g)].map(m=>m[1]).find(c=>PPST.includes(c));if(m){st=m;break}}
  if(st)deal.oos=st!=='NC';else if(pr&&pr.rows.length>2&&!pr.rows.some(r=>ppIsTax(r[0])||ppIsTag(r[0])))deal.oos=true; /* no address: no tax and no tag lines means out of state */
  return deal}
function ppDealLines(L){let d=null;for(const s of L){let m=s.match(/^trade vehicle\s*:\s*(.*)$/i);if(m){d=d||{trade:false,tveh:'',tval:null,oos:false};d.trade=!/^no\b/i.test(m[1]);const v=m[1].match(/value\s*\$?\s?([\d,]+(?:\.\d{2})?)/i);d.tval=v?ppN(v[1]):null;d.tveh=m[1].replace(/\s*·?\s*value.*$/i,'').replace(/^yes$/i,'').trim().slice(0,60);continue}
    m=s.match(/^(out of state|in state)\s*:\s*(.*)$/i);if(m){d=d||{trade:false,tveh:'',tval:null,oos:false};d.oos=/^out/i.test(m[1])&&!/^no\b/i.test(m[2])}}return d}
const ppIsTax=n=>/\btax/i.test(n),ppIsTag=n=>/\btag\b|registration|title|license|plate|dmv/i.test(n),ppIsFee=n=>/fee|tax|tag|title|registration|license|dmv|filing|inspection|plate/i.test(n)&&!/protect|lojack|warrant|contract|maint|gap/i.test(n);
/* split the lines the way the proposal groups them */
function ppGroups(p){const g={car:[],trade:[],sub:null,fee:[]};let pastSub=false;
  for(const r of p.rows){if(r[2]==='sub'){g.sub=r;pastSub=true;continue}if(/^trade/i.test(r[0]))g.trade.push(r);else if(pastSub||ppIsFee(r[0]))g.fee.push(r);else g.car.push(r)}return g}
const ppSv=r=>r[2]==='neg'?-r[1]:r[1];
/* do the lines add up? sub total = everything above it; final price = sub total + everything below it */
function ppMath(p){const out=[],R=p.rows,si=R.findIndex(r=>r[2]==='sub'),near=(a,b)=>Math.abs(a-b)<0.05;
  if(si>=0){const pre=R.slice(0,si).reduce((a,r)=>a+ppSv(r),0);if(!near(pre,R[si][1]))out.push(`The lines above ${R[si][0]} add up to ${ppM(pre,1)}, not ${ppM(R[si][1],1)}.`);
    if(p.otd!=null){const post=R[si][1]+R.slice(si+1).reduce((a,r)=>a+ppSv(r),0);if(!near(post,p.otd))out.push(`${R[si][0]} plus the fees comes to ${ppM(post,1)}, not the final price of ${ppM(p.otd,1)}.`)}}
  else if(p.otd!=null&&R.length){const t=R.reduce((a,r)=>a+ppSv(r),0);if(!near(t,p.otd))out.push(`The lines add up to ${ppM(t,1)}, not the final price of ${ppM(p.otd,1)}.`)}
  return out}
/* what doesn't fit an Impex proposal: shown on the check screen, never to the guest */
function ppIssues(p){const I=ppMath(p),R=p.rows,has=f=>R.some(r=>f(r[0])),hasAmt=f=>R.some(r=>f(r[0])&&r[1]>1&&!/temp(orary)? tag/i.test(r[0])),d=p.deal||{};
  if(!p.opts.length&&!(p.otd&&p.cash))I.push('No payment options read.');
  if(p.otd==null)I.push('No final price read.');
  if(!has(n=>/price/i.test(n)))I.push('No selling price read.');
  if(!has(n=>/doc/i.test(n)))I.push('No doc fee read. It’s on every deal.');
  if(d.trade){if(!has(n=>/^trade$/i.test(n)))I.push('There’s a trade, but no trade allowance (what we’re giving for it) was read.');if(!has(n=>/payoff/i.test(n)))I.push('No trade payoff read. Fine if the trade is paid off.')}
  if(d.oos){if(hasAmt(ppIsTax))I.push('Out of state, but tax is charged. Fine if we collect for their state; otherwise take it off.');if(hasAmt(ppIsTag))I.push('Out of state, but registration is charged. Fine if we register it for their state; otherwise take it off.')}
  else{if(!has(ppIsTax))I.push('No state taxes read. If they’re out of state, add the line “Out of state: yes”.');if(!has(ppIsTag))I.push('No tag or registration read.')}
  return I}
