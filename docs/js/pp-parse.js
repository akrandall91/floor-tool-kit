/* Impex Floor Tool Kit · an AKRD product (AK Randall Digital, akrandall.com).
   Reads proposal text into lines and payment options. The same reader the DC Dialer uses (dialer v34+), plus
   ppFixOcr for text that came off a photo or PDF scan (missing $ signs, S for $, run-together grids).
   ppParse(text) -> {rows:[[label, amount, kind]], opts:[{d,t,m}], otd, rate}
   ppText(p) -> the same thing as plain lines people can fix; ppParse reads those lines back. */
'use strict';
const ppN=v=>{const n=parseFloat(String(v==null?'':v).replace(/[$,\s]/g,''));return isNaN(n)?null:Math.round(n*100)/100;};
const ppM=(n,c)=>n==null?'':'$'+(+n).toLocaleString('en-US',{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0});
const MONEY=/-?\(?\$\s?-?[\d,]+(?:\.\d{1,2})?\)?/g;
const PPL=[[/^([a-z]+\s+)?price\b|^msrp|^retail/i,'Price',''],[/rebate|discount|incentive|savings/i,'',' neg'],[/^(trade|trade[- ]?in)(\s+(allowance|value|offer))?$|^trade allowance|^trade[- ]?in value|^acv\b/i,'Trade','neg'],[/pay ?of[ft]|lien/i,'Trade payoff',''],[/^(cash\s+)?down(\s+payment)?$|^down payment|^cash down/i,'Down','neg'],[/sales tax|^tax(es)?\b|highway use tax|\bhut\b/i,'',''],[/doc(ument(ary)?)?\s*fee|dealer fee|admin|processing|title|tag|registration|license|dmv|filing|lojack|warranty|service contract|gap|etch|protection|maintenance|tire|wheel|appearance|add-?on|inspection|delivery|destination/i,'',''],[/amount financed|total financed|balance financed|^sub ?total/i,'','sub']];
const OTDL=/out[- ]the[- ]door|\botd\b|total (cash )?price|total (due|delivered)|cash price total|grand total|total sale|^total$/i;
const RATEL=/\bapr\b|interest rate|^rate$|^rate\b/i;
function ppParse(text){const L=String(text||'').split('\n').map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean);const rows=[],opts=[];let otd=null,rate=null,dn=null;const seen=new Set();const money=s=>(s.match(MONEY)||[]).map(x=>{const neg=/^-|\(|\$\s?-/.test(x);const n=ppN(x.replace(/[()]/g,''));return n==null?null:Math.abs(n)*(neg?-1:1);}).filter(x=>x!=null);
 /* the dialer's own lines: "$2,000 down · 72 mo · $412.33/mo" and "Label: $123" */ for(const s of L){const m=s.match(/^\$?([\d,]+(?:\.\d+)?)\s*down\s*[·|,-]\s*(\d{2,3})\s*(?:mo|months?)\s*[·|,-]\s*\$?([\d,]+(?:\.\d{1,2})?)/i);if(m){opts.push({d:ppN(m[1]),t:+m[2],m:ppN(m[3])});seen.add(s);}} let downs=null;
for(let k=0;k<L.length;k++){const s=L[k];if(seen.has(s))continue;
 /* a payment grid: a row of down payments, then one row per term */ const mv=money(s);if(!downs&&mv.length>=2&&/down/i.test(s+' '+(L[k-1]||''))&&!/\/\s*mo|per month|monthly/i.test(s)){downs=mv.map(Math.abs);seen.add(s);continue;}  const tm=s.match(/^(\d{2,3})\s*(?:mo|mos|months?)?\b(.*)$/i);if(downs&&tm&&+tm[1]>=12&&+tm[1]<=96){const cells=money(tm[2]);if(cells.length===downs.length){cells.forEach((c,j)=>opts.push({d:downs[j],t:+tm[1],m:Math.abs(c)}));seen.add(s);continue;}}  /* one option on a line: "72 months $412.33/mo" or "$412.33 per month for 72 months" */ const one=s.match(/(\d{2,3})\s*(?:mo|mos|months?)\b[^$]{0,20}\$\s?([\d,]+(?:\.\d{1,2})?)|\$\s?([\d,]+(?:\.\d{1,2})?)\s*(?:\/\s*mo|per month|a month|monthly)[^0-9]{0,24}(\d{2,3})\s*(?:mo|mos|months?)\b/i);if(one){const t=+(one[1]||one[4]),p=ppN(one[2]||one[3]);if(t>=12&&t<=96&&p>40&&p<5000){opts.push({d:null,t,m:p});seen.add(s);continue;}}  /* label + amount, on one line or the amount on the next line */ let lab=s.replace(MONEY,'').replace(/[:=]+\s*$/,'').replace(/\s+[-–]\s*$/,'').trim();let val=mv.length?mv[mv.length-1]:null;if(val==null&&k+1<L.length&&/^\(?-?\$\s?-?[\d,]+(\.\d{1,2})?\)?$/.test(L[k+1])){val=money(L[k+1])[0];seen.add(L[k+1]);k++;}  if(RATEL.test(lab)){const r=s.match(/(\d{1,2}(?:\.\d{1,3})?)\s*%/)||(L[k+1]||'').match(/^(\d{1,2}(?:\.\d{1,3})?)\s*%$/);if(r){rate=+r[1];continue;}} if(val==null||!lab||lab.length>40||/\/\s*mo|per month|payment|term|odometer|mile|vin|stock|year/i.test(lab))continue;
 if(OTDL.test(lab)){otd=Math.abs(val);continue;} const hit=PPL.find(p=>p[0].test(lab));if(!hit)continue;const name=hit[1]||lab.replace(/^\W+/,'').replace(/\b\w/,c=>c.toUpperCase()).slice(0,40);if(name==='Down')dn=Math.abs(val);const kind=(hit[2]||'').trim()||(val<0?'neg':'');if(!rows.some(r=>r[0]===name))rows.push([name,Math.abs(val),kind]);} opts.forEach(o=>{if(o.d==null)o.d=dn||0;});const uniq=[];opts.forEach(o=>{if(!uniq.some(u=>u.d===o.d&&u.t===o.t&&u.m===o.m))uniq.push(o);});return {rows,opts:uniq.slice(0,12),otd,rate};} function ppText(p){return [...(p.veh||p.sk?['Car: '+[p.veh,p.sk&&'Stock '+p.sk].filter(Boolean).join(' · ')]:[]),...p.rows.map(r=>`${r[0]}: ${r[2]==='neg'?'-':''}${ppM(r[1],r[1]%1!==0)}`),...(p.otd!=null?['Out the door: '+ppM(p.otd,p.otd%1!==0)]:[]),...(p.rate!=null?['APR: '+p.rate+'%']:[]),...p.opts.map(o=>`${ppM(o.d)} down · ${o.t} mo · ${ppM(o.m,1)}/mo`)].join('\n');}

/* "Car: 2024 Honda Prologue Elite · Stock 4HP1234" */
function ppCarLine(t){const m=String(t||'').match(/^Car:\s*(.+)$/im);if(!m)return null;const parts=m[1].split('·').map(x=>x.trim());const sk=(parts.find(x=>/^stock\s/i.test(x))||'').replace(/^stock\s*/i,'').toUpperCase();
  return {veh:exClean(parts.filter(x=>!/^stock\s/i.test(x)).join(' ')).slice(0,60),sk:/^[A-Z0-9-]{3,12}$/.test(sk)?sk:''}}
/* the car and stock # printed on a proposal, if there is one */
function ppCarFrom(text){const L=String(text||'').split('\n').map(x=>x.replace(/\s+/g,' ').trim());
  const v=L.map(x=>(x.match(/\b((?:19|20)\d{2}\s+[A-Z][A-Za-z-]+(?:\s+[A-Za-z0-9-]+){1,4})/)||[])[1]).find(x=>x&&x.length<60&&!/\$/.test(x));
  const k=String(text||'').match(/stock\s*(?:#|no\.?|number)?\s*:?\s*([A-Z0-9-]{3,12})\b/i);
  return {veh:v?v.replace(/\s+(stock|vin|miles?|color)\b.*$/i,'').trim():'',sk:k?k[1].toUpperCase():''}}
/* clean up OCR text so the reader can use it */
function ppFixOcr(text){const AMT=/^\(?-?\d{1,3}(?:[,.]\d{3})*(?:\.\d{2})?\)?$/;
  return String(text||'').split('\n').map(line=>{let s=line.replace(/[|_]+/g,' ').replace(/\s+/g,' ').trim();
    s=s.replace(/^[^\w$(]+/,'').replace(/\b([A-Z][a-z]+)([A-Z][a-z]+)\b/g,'$1 $2').replace(/(^|[\s(:-])[S§]\s?(?=\d)/g,'$1$').replace(/\$(\d{1,3})\.(\d{3})\s(\d{2})\b/g,'$$$1,$2.$3').replace(/\$(\d{1,3})[.,](\d{3})(\d{2})\b/g,'$$$1,$2.$3').replace(/(\d)\.(\d{3})\.(\d{2})\b/g,'$1,$2.$3').replace(/\$\s+(?=\d)/g,'$').replace(/(\d),(\d{3})\.(\d{2})\b/g,'$1,$2.$3').replace(/(\d)\.(\d{3})(?=[.,]\d{2}\b)/g,'$1,$2');
    /* "$447.10" read as "3447.10" or "5428.65" in a row of payments */
    if((s.match(/\d\.\d{2}\b/g)||[]).length>=2)s=s.replace(/(^|[\s|(])[3589S](\d{3}\.\d{2})\b/g,(m,a,b)=>a+'$'+b);
    s=s.replace(/\s*\|\s*/g,' ');
    const toks=s.split(' ');const down=/\bdown\b/i.test(s)&&!/\/\s*mo|month/i.test(s);const lead=toks[0]&&/^\d{2,3}$/.test(toks[0])&&+toks[0]>=12&&+toks[0]<=96;const hasWord=/[A-Za-z]{2,}/.test(s);
    const $=t=>t[0]==='('?'($'+t.slice(1):'$'+t;
    return toks.map((t,i)=>{if(t.startsWith('$')||!AMT.test(t))return t;const dec=/\.\d{2}\)?$/.test(t),com=/,\d{3}/.test(t);
      if(down&&i>0)return $(t);                      // "Down 0 1,000 2,000"
      if(lead&&i>0&&dec)return $(t);                 // "72 447.10 428.65 410.20"
      if(hasWord&&(dec||com))return $(t);            // "Doc Fee 699.00"
      return t}).join(' ')}).join('\n')}
