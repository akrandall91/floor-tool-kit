/* Finance manager buttons, shared by the phone and the office screen. */
'use strict';
function mgrAct(b,i,cid){const a=b.dataset.a,m=S.m[i],cur=S.deals[cid];
  if(a==='done'&&!twoTap(b,'Tap again to finish '+(cur?first(cur.cu):'')))return;
  if(a==='left'&&!twoTap(b,'Tap again: left','l'))return;
  if(a==='done'){const sp=cur?first(cur.sp):'';act(()=>done(i,cid));ptoast(cur?`Done. ${first(cur.cu)} is on the TV and ${sp} is getting the car.`:'Done.')}
  else if(a==='left'){act(()=>left(i,cid));ptoast('Customer left. Your turn is credited back.')}
  else if(a==='flip'){act(()=>flip(i,cid));ptoast('Switched. The rotation is evened out.')}
  else if(a==='sign'){act(()=>{const d=S.deals[cid];if(d){d.sg=now();addLog(`${short(d.cu)} signed with ${m.n}`)}});ptoast('Marked signed. It shows on the TV.')}
  else if(a==='unsign'){act(()=>{const d=S.deals[cid];if(d)delete d.sg})}
  else if(a==='hand'){let n=0;act(()=>{n=handoff(i)});ptoast(n?`Handed off ${n} customer${n>1?'s':''}.`:'No one else is in to take them.')}
  else if(a==='desk'){act(()=>deskCall(m))}}
