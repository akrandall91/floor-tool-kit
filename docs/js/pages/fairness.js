'use strict';
/* fairness */
function fair(){
  if(!unlocked)return lockBox('fair','Fairness',fair);
  const max=Math.max(1,...S.m.map(m=>m.mc+m.mf));
  $('fair').innerHTML=`<h2 style="font-size:26px;font-weight:900">Fairness</h2><p class="note">Turn order carries over day to day, so judge by month to date.</p>
  <div class="card"><table><thead><tr><th>Finance manager</th><th>Cash today</th><th>Fin today</th><th>Cash month</th><th>Fin month</th><th>Month total</th><th></th></tr></thead><tbody>
  ${S.m.map(m=>`<tr><td><b>${esc(m.n)}</b></td><td>${m.c}</td><td>${m.f}</td><td>${m.mc}</td><td>${m.mf}</td><td>${m.mc+m.mf}</td><td><div class="barw"><i style="width:${(m.mc+m.mf)/max*100}%"></i></div></td></tr>`).join('')}
  </tbody></table></div>
  <div class="grid" style="margin-top:16px">
  <div class="card"><h3>Deals by desk team</h3>${['A','B'].map(t=>`<div class="rowk"><b>Team ${t}</b><span class="meta">${S.d.filter(d=>d.t===t).map(d=>esc(d.n)).join(', ')}</span><span><span class="pill pc">Today ${S.team[t].t}</span> <span class="pill pf">Month ${S.team[t].mo}</span></span></div>`).join('')}</div>
  <div class="card"><h3>Overrides</h3><div class="log">${S.over.length?S.over.map(o=>`<span>${esc(o)}</span>`).join(''):'No overrides this month.'}</div></div></div>
  <button class="ghost" style="margin-top:16px" id="lock">Lock</button>`;
  $('lock').onclick=()=>{setUnlocked(false);fair()};
}

page({render(){run(record);run(fair)}});
