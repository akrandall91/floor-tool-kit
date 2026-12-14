/* Shared by the two salesperson pages (Guests and Deliveries). */
'use strict';
function myDeals(me){const out=[];
  S.m.forEach((m,i)=>m.line.forEach((id,k)=>{const d=S.deals[id];if(d&&(d.sp===me||d.sp2===me))out.push({id,d,live:true,m,k})}));
  Object.entries(S.post).forEach(([id,d])=>{if(d.sp===me||d.sp2===me)out.push({id:+id,d,live:false})});
  return out}
/* deliveries tab badge: how many of my customers are in finance or need the car */
function spBadge(){const a=document.querySelector('#sptab a[href="sales.html"]');if(!a||!P.spme)return;const n=S.pull.filter(p=>p.sp===P.spme&&!p.ok).length+myDeals(P.spme).filter(x=>x.live).length;const h=n?`Deliveries<i>${n}</i>`:'Deliveries';if(a.innerHTML!==h)a.innerHTML=h}
