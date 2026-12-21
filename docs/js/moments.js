/* The big moments, drawn once for the customer TV, the sales board and the phones.
   One idea runs through all of them: the customer's card (their name, their car drawn in light) and one line of light, the road.
     yes      the line sweeps across and the card settles in
     signed   the signature writes itself
     out      the room dims and the gong waits
     gong     the only full takeover: gold, light and rings
     off/bye  the car drives away down the line of light
   Only transform and opacity move, and there is no live blur, so smart TV browsers keep up. Styles are in css/glass.css. */
'use strict';
const MOCAR={
 sedan:['M12 94V84c2-10 14-14 36-17l50-7c26-22 52-33 98-33 44 0 66 13 92 32l62 8c24 4 38 11 38 25v4h-48a28 28 0 0 0-56 0H116a28 28 0 0 0-56 0H16z','M112 60c22-18 44-25 76-25v25zM199 35c32 0 50 9 70 25h-70z',88,312],
 suv:['M40 94V56c0-10 3-16 10-22l12-16c5-6 12-8 24-8h128c16 0 26 5 36 16l26 28 58 7c18 3 26 12 26 27v6h-38a30 30 0 0 0-60 0H140a30 30 0 0 0-60 0H44z','M66 50l14-26c2-4 5-5 10-5h42v31zM142 19h68c14 0 22 4 30 13l16 18H142z',110,292,351,42],
 truck:['M10 94V58h124l7-32c1-4 3-6 9-6h64c16 0 26 5 38 18l20 18 82 6c24 3 36 12 36 28v6h-44a28 28 0 0 0-56 0H112a28 28 0 0 0-56 0H12z','M150 54l5-22c1-3 2-4 5-4h50c12 0 20 4 30 14l12 12z',84,318],
 van:['M12 94V34c0-10 6-16 18-16h194c26 0 42 8 60 24l24 18 56 8c18 3 24 12 24 24v4h-44a28 28 0 0 0-56 0H114a28 28 0 0 0-56 0H16z','M34 54V34c0-4 2-6 6-6h54v26zM105 28h66v26h-66zM182 28h42c20 0 32 6 46 18l10 8h-98z',86,316]};
const moBody=s=>{s=String(s||'');return /f-?\s?[1-3]50|silverado|sierra|\bram\b|tundra|tacoma|ranger|colorado|canyon|frontier|titan|ridgeline|gladiator|maverick|truck|pickup/i.test(s)?'truck'
  :/odyssey|sienna|pacifica|caravan|carnival|sedona|transit|promaster|express|quest|van\b/i.test(s)?'van'
  :/camry|corolla|civic|accord|altima|sentra|maxima|versa|elantra|sonata|jetta|passat|malibu|impala|cruze|fusion|focus|charger|300\b|optima|forte|k5|mazda ?[36]|a[3-8]\b|c-?class|e-?class|[1-8]\d{2}i?\b|model [3s]|avalon|legacy|impreza|mustang|camaro|challenger|corvette|miata|yaris|prius|sedan|coupe/i.test(s)?'sedan':'suv'};
/* the car, drawn with light. cls: 'draw' writes the outline in, 'mgo' is the one that drives */
function moCar(name,cls){const [b,w,a,z,h=380,t=12]=MOCAR[moBody(name)];return `<svg class="mcar ${cls||''}" viewBox="0 0 400 124" aria-hidden="true"><path class="mb" d="${b}"/><path class="mw" d="${w}"/><path class="ml" pathLength="100" d="${b}"/><g class="mr"><circle cx="${a}" cy="97" r="21"/><circle cx="${a}" cy="97" r="11"/><circle cx="${z}" cy="97" r="21"/><circle cx="${z}" cy="97" r="11"/></g><path class="mh" d="M${h} 77h8"/><path class="mt" d="M${t} 70h8"/></svg>`}
const moSize=n=>{n=String(n||'').length;return n>18?64:n>13?80:n>9?98:116};
const MOSIG='<svg class="msig" viewBox="0 0 760 200" aria-hidden="true"><path pathLength="100" d="M30 140c40-90 80-110 90-70s-30 80 10 60 50-120 90-100-20 110 20 90 40-60 70-50 0 50 40 40 60-90 100-80-10 70 30 60 80-40 120-30 60 20 110 10"/></svg>';
const moDust=(n,w)=>`<div class="mdust">${Array.from({length:n||26},(_,k)=>`<i style="left:${(k*61+17)%(w||1600)}px;--d:${(k*37)%50/10}s;--t:${5+(k*13)%40/10}s;--s:${3+(k*7)%5}px"></i>`).join('')}</div>`;
const moGong=()=>'<div class="mgong"><i class="mg0"></i><i class="mg1"></i><i class="mg2"></i></div>';
/* the card. o: cap, name, sub, line, foot, art */
const moCard=(o,cls)=>`<div class="mcd ${cls||''}"><span class="mshine"></span><div class="mtx"><small>${o.cap||''}</small><b style="--fs:${moSize(o.name)}px">${esc(o.name||'')}</b>${o.sub?`<em>${o.sub}</em>`:''}${o.line?`<p>${o.line}</p>`:''}${o.foot||''}</div>${o.art?`<div class="mart">${o.art}</div>`:''}</div>`;
function moScene(k,o){const car=o.car||'',beam='<i class="mbeam"></i>';
  if(k==='yes')return `<div class="mo2 k-yes">${beam}${moCard({...o,art:moCar(car,'draw')})}</div>`;
  if(k==='signed')return `<div class="mo2 k-signed">${moCard({...o,art:MOSIG})}</div>`;
  if(k==='out')return `<div class="mo2 k-out"><div class="mwait"><i></i><i></i><i></i>${moGong()}</div>${moCard(o,'bare')}</div>`;
  if(k==='gong')return `<div class="mo2 k-gong"><i class="mflash"></i>${moDust(30)}<div class="mring"><i></i><i></i><i></i>${moGong()}</div>${moCard({...o,foot:(car?`<div class="mfoot">${moCar(car,'draw')}</div>`:'')+(o.foot||'')},'bare')}</div>`;
  if(k==='off')return `<div class="mo2 k-off">${beam}<div class="mdrive"><i class="mtrail"></i>${moCar(car,'mgo')}</div>${moCard(o,'bare mid')}</div>`;
  if(k==='car')return `<div class="mo2 k-car">${beam}${moCard(o,'bare mid')}<div class="mdrive in">${moCar(car,'mgo')}</div></div>`;
  return `<div class="mo2 k-word">${beam}${moCard(o,'mid')}</div>`}
