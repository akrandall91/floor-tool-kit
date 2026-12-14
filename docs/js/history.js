/* reports: the desk, Fairness and Admin pages keep a deal history on this device and export it as CSV */
'use strict';
const HKEY='impex-history',HSKEY='impex-history-open';let HIST=null;
/* deals this tab last saw in finance: kept between pages, so one that finishes while you change pages still gets its end time */
let hSnap=(()=>{try{return JSON.parse(sessionStorage.getItem(HSKEY))}catch(e){return null}})();
addEventListener('pagehide',()=>{try{if(hSnap)sessionStorage.setItem(HSKEY,JSON.stringify(hSnap))}catch(e){}});
addEventListener('storage',e=>{if(e.key===HKEY)HIST=null}); // another window on this device saved history: read it again
function hLoad(){if(HIST)return HIST;try{HIST=JSON.parse(localStorage.getItem(HKEY)||'[]')}catch(e){HIST=[]}return HIST}
function hSave(){try{localStorage.setItem(HKEY,JSON.stringify(HIST.slice(-5000)))}catch(e){}}
function record(){
  if(demoOn())return;
  hLoad();const t=now(),open={},byId=new Map(HIST.filter(h=>!h.end).map(h=>[h.id+'@'+h.sent,h]));
  S.m.forEach(m=>m.line.forEach((id,k)=>{const d=S.deals[id];if(d)open[id]={d,mgr:m.n,cur:k===0}}));
  let changed=false;
  Object.entries(open).forEach(([id,{d,mgr}])=>{
    const key=id+'@'+(d.at||0);let h=byId.get(key);
    if(!h){h={id:+id,sent:d.at||t,day:dayKey(d.at||t),cu:d.cu,sk:d.sk||'',car:d.v||'',type:d.t,firstType:d.t,dl:d.dl||'lot',sp:d.sp||'',sp2:d.sp2||'',desk:d.sm||'',team:d.team||'',mgr,firstMgr:mgr,req:!!d.over,start:d.startAt||0,end:0,out:''};HIST.push(h);byId.set(key,h);changed=true}
    if(h.type!==d.t){h.type=d.t;changed=true}
    if(h.mgr!==mgr){h.mgr=mgr;changed=true}
    if(d.startAt&&h.start!==d.startAt){h.start=d.startAt;changed=true}
    if(d.sg&&h.signed!==d.sg){h.signed=d.sg;changed=true}});
  if(hSnap)Object.keys(hSnap).forEach(id=>{if(open[id])return;const {d}=hSnap[id];const h=byId.get(id+'@'+(d.at||0));if(!h)return;
    const fin=S.td.find(x=>x.id===+id),done=!!S.post[id]||!!fin&&fin.o==='d'||S.pull.some(p=>p.sk===(d.sk||'')&&p.cu===short(d.cu)&&Math.abs(p.at-t)<600000);
    const undone=S.log.some(l=>l.includes('undid '+short(d.cu)));
    if(undone){HIST.splice(HIST.indexOf(h),1)}else{if(d.startAt)h.start=d.startAt;h.end=fin?fin.a:t;h.out=done?'Delivered':'Left';}changed=true});
  hSnap=open;if(changed)hSave();
}
const csvCell=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function download(name,rows){const txt=rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+txt],{type:'text/csv'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
let repPeriod='month';
function inPeriod(h){const d=new Date(h.sent),n=new Date(now()),k=dayKey(h.sent);
  if(repPeriod==='today')return k===dayKey(now());
  if(repPeriod==='week'){const w=new Date(n);w.setHours(0,0,0,0);w.setDate(w.getDate()-((w.getDay()+6)%7));return d>=w}
  if(repPeriod==='month')return k.slice(0,7)===dayKey(now()).slice(0,7);
  if(repPeriod==='last'){const l=new Date(n.getFullYear(),n.getMonth()-1,1);return k.slice(0,7)===dayKey(l.getTime()).slice(0,7)}
  return true}
const minsOf=h=>h.start&&h.end?Math.round((h.end-h.start)/60000):'';
const waitOf=h=>h.start&&h.sent?Math.max(0,Math.round((h.start-h.sent)/60000)):'';
const totalOf=h=>h.end&&h.sent?Math.round((h.end-Math.min(h.sent,h.start||h.sent))/60000):'';
const avgOf=(r,f)=>{const v=r.map(f).filter(x=>x!=='');return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):''};
function reports(kind){hLoad();const rows=HIST.filter(inPeriod),tag=repPeriod+'-'+dayKey(now());
  if(kind==='deals')return download(`impex-deals-${tag}.csv`,[['Date','Sent to finance','Customer','Stock #','Vehicle','Type','Started as','Delivery','Salesperson','Split with','Desk manager','Team','Finance manager','First assigned to','Requested','Called in','Signed','Finished','Minutes waiting','Minutes with finance','Total minutes','Outcome']].concat(rows.map(h=>[h.day,clock(h.sent),h.cu,h.sk,h.car,h.type,h.firstType,DL[h.dl]?DL[h.dl].label:h.dl,h.sp,h.sp2,h.desk,h.team,h.mgr,h.firstMgr,h.req?'Yes':'',h.start?clock(h.start):'',h.signed?clock(h.signed):'',h.end?clock(h.end):'',waitOf(h),minsOf(h),totalOf(h),h.out||'In progress'])));
  if(kind==='managers')return download(`impex-finance-managers-${tag}.csv`,[['Finance manager','Cash','Finance','Total','Delivered','Left','Switched type','Requested','Average minutes waiting','Average minutes with finance','Average total minutes','Cash this month (board)','Finance this month (board)','Owed cash turns','Owed finance turns']].concat(S.m.map((m,i)=>{const r=rows.filter(h=>h.mgr===m.n);
    return [m.n,r.filter(h=>h.type==='cash').length,r.filter(h=>h.type==='finance').length,r.length,r.filter(h=>h.out==='Delivered').length,r.filter(h=>h.out==='Left').length,r.filter(h=>h.type!==h.firstType).length,r.filter(h=>h.req).length,avgOf(r,waitOf),avgOf(r,minsOf),avgOf(r,totalOf),m.mc,m.mf,S.owed.cash[i]||0,S.owed.finance[i]||0]})));
  if(kind==='sales')return download(`impex-salespeople-${tag}.csv`,[['Salesperson','Deals sent to finance','Delivered','Cash','Finance','Home delivery','Express pickup','Units this month (board)']].concat(S.sp.map(x=>{const r=rows.filter(h=>h.sp===x.n||h.sp2===x.n);
    return [x.n,r.length,r.filter(h=>h.out==='Delivered').length,r.filter(h=>h.type==='cash').length,r.filter(h=>h.type==='finance').length,r.filter(h=>h.dl==='home').length,r.filter(h=>h.dl==='express').length,Math.round(x.u*10)/10]})));
  if(kind==='daily'){const days=[...new Set(rows.map(h=>h.day))].sort();return download(`impex-daily-${tag}.csv`,[['Date','Deals','Cash','Finance','Delivered','Left','On the lot','Express pickup','Home delivery','Average minutes waiting','Average minutes with finance','Average total minutes','Longest wait']].concat(days.map(k=>{const r=rows.filter(h=>h.day===k);
    return [k,r.length,r.filter(h=>h.type==='cash').length,r.filter(h=>h.type==='finance').length,r.filter(h=>h.out==='Delivered').length,r.filter(h=>h.out==='Left').length,r.filter(h=>h.dl==='lot').length,r.filter(h=>h.dl==='express').length,r.filter(h=>h.dl==='home').length,avgOf(r,waitOf),avgOf(r,minsOf),avgOf(r,totalOf),Math.max(0,...r.map(waitOf).filter(x=>x!==''))]})))}
}
function reportsBox(){hLoad();const n=HIST.filter(inPeriod).length,f=HIST.length?dayKey(HIST[0].sent):'';
  const opt=(v,l)=>`<option value="${v}" ${repPeriod===v?'selected':''}>${l}</option>`;
  return `<div class="card" style="margin-top:16px"><h3>Reports</h3>
  <label for="rper">Period</label><select id="rper">${opt('today','Today')}${opt('week','This week')}${opt('month','This month')}${opt('last','Last month')}${opt('all','Everything saved')}</select>
  <div class="meta">${n} deal${n===1?'':'s'} in this period${f?` · history on this device since ${f}`:''}. Files open in Excel or Google Sheets.</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
  <button type="button" class="ghost" data-rep="deals">Every deal</button><button type="button" class="ghost" data-rep="managers">Finance managers</button>
  <button type="button" class="ghost" data-rep="sales">Salespeople</button><button type="button" class="ghost" data-rep="daily">Day by day</button></div>
  <div class="meta" style="margin-top:8px">The desk tablet keeps the history, so leave it on the desk page during the day. Export at least once a month as a backup.</div></div>`}
