/* The vehicle list. Used by the desk, the guest sheet, Admin and the demo. */
'use strict';
/* inventory: pulled from the dealer website by the Apps Script, or loaded from a CSV export */
let INV=[],IMAP=new Map(),invMeta=null;
function parseCSV(txt){const rows=[];let row=[],f='',q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;row.push(f);f='';if(row.some(x=>x.trim()))rows.push(row);row=[]}
    else f+=c}
  row.push(f);if(row.some(x=>x.trim()))rows.push(row);return rows}
const COLS={sk:/stock/i,y:/^(model ?)?year$|^yr$/i,mk:/^make$/i,md:/^model$|^model ?name$/i,tr:/^trim|^series/i,c:/ext.*col|^colou?r$|^exterior/i,mi:/mile|odom/i,pr:/price|internet|retail|asking/i,vin:/^vin/i,
  /* from DriveCentric (DC Dialer v37): */cond:/^cond|^new.?used$/i,body:/^body/i,drv:/^drive|drivetrain/i,mpg:/^mpg/i,int:/^int(erior)?( ?col)?/i,eng:/^engine/i,seen:/^(first )?seen|in ?stock ?since/i,drop:/^drop|price ?drop/i};
function normInv(rows){if(!rows.length)return [];const h=rows[0].map(x=>x.trim().replace(/^\uFEFF/,''));const ix={};
  for(const k in COLS)ix[k]=h.findIndex(x=>COLS[k].test(x));if(ix.sk<0)return null;
  return rows.slice(1).map(r=>{const g=k=>ix[k]>=0?String(r[ix[k]]||'').trim():'';
    return{sk:g('sk').toUpperCase(),y:g('y'),mk:g('mk'),md:g('md'),tr:g('tr'),c:g('c'),mi:g('mi').replace(/[^\d]/g,''),pr:g('pr').replace(/[^\d.]/g,''),vin:g('vin').toUpperCase(),cond:g('cond'),body:g('body'),drv:g('drv'),mpg:g('mpg'),int:g('int'),eng:g('eng'),seen:g('seen'),drop:g('drop').replace(/[^\d.]/g,'')}}).filter(v=>v.sk)}
const INVH='stock,year,make,model,trim,color,miles,price,vin,condition,body,drive,mpg,interior,engine,seen,drop';
const toCSV=list=>INVH+'\n'+list.map(v=>[v.sk,v.y,v.mk,v.md,v.tr,v.c,v.mi,v.pr,v.vin,v.cond,v.body,v.drv,v.mpg,v.int,v.eng,v.seen,v.drop].map(x=>x==null?'':String(x)).map(x=>/[",\n]/.test(x)?'"'+String(x).replace(/"/g,'""')+'"':x).join(',')).join('\n')+'\n';
function setInv(list){INV=list;IMAP=new Map(list.map(v=>[v.sk,v]))}
async function loadInv(){let txt='';
  if(WEB){try{const r=await api('inv');if(r.status===200)txt=r.csv}catch(e){}
    try{const r=await api('invstatus');if(r.status===200)invMeta=r}catch(e){}}
  else{try{txt=localStorage.getItem(IKEY)||''}catch(e){}}
  setInv(normInv(parseCSV(txt))||[]);if(!WEB)invMeta={n:INV.length,src:INV.length?'upload':'none'}}
const vname=v=>[v.y,v.mk,v.md,v.tr].filter(Boolean).join(' ');
const vtxt=v=>vname(v)+(v.c?' · '+v.c:'');

/* ===== matching cars to what the guest wants =====
   Tags come from what DriveCentric shows on its Inventory page (drive, mpg, engine, body) plus the model name.
   Leather, sunroof and CarPlay aren't on that page, so they never count against a car. */
const ROW3=/\b(highlander|pilot|tahoe|suburban|yukon|explorer|expedition|sequoia|telluride|palisade|atlas|traverse|durango|ascent|sienna|odyssey|pacifica|carnival|cx-?9|cx-?90|qx60|qx80|mdx|pathfinder|acadia|enclave|grand cherokee l|wagoneer|armada|navigator|escalade|x7|gls|q7|model x|land cruiser|4runner limited)\b/i;
function invBody(v){const s=v.mk+' '+v.md+' '+v.tr;if(/\b(promaster(?! city wagon)|transit(?! connect wagon)|express|savana|sprinter|nv200|nv ?(1500|2500|3500)|metris|cargo|mullen)\b/i.test(s))return 'cargo';if(v.body)return v.body.toLowerCase();return /\b(f-?150|f-?250|f-?350|super duty|silverado|sierra|ram|tundra|tacoma|frontier|ranger|colorado|canyon|titan|gladiator|ridgeline|maverick)\b/i.test(s)?'truck':/\b(sienna|odyssey|pacifica|carnival|caravan|sedona)\b/i.test(s)?'van':/\b(rav4|cr-?v|highlander|pilot|tahoe|suburban|yukon|explorer|expedition|4runner|pathfinder|rogue|murano|wrangler|grand cherokee|cherokee|compass|durango|traverse|equinox|blazer|trailblazer|escape|edge|bronco|telluride|sorento|sportage|palisade|santa fe|tucson|kona|atlas|tiguan|x[1-7]|q[3-8]|gx|rx|nx|model [xy]|wagoneer|trax|hr-?v|cx-?\d+|outback|forester|ascent|crosstrek|prologue|rogue|kicks|venza|sequoia|land cruiser|acadia|terrain|enclave|encore|envision|xt[456]|mdx|rdx|qx\d+|navigator|aviator|nautilus|corsair|escalade|range rover|defender|discovery|macan|cayenne|gla|glb|glc|gle|gls|seltos|soul|niro|ev9|ioniq ?5)\b/i.test(s)?'suv':/\b(sedan|camry|corolla|accord|civic|altima|sentra|malibu|elantra|sonata|k5|model 3|jetta|charger|prius|es|is|c-?class|3 series|maxima|versa|optima|forte|rio|accent|cruze|impala|fusion|focus|fiesta|taurus|avalon|mirage|lancer|passat|golf|a[3-8]|300|dart|cla|e-?class|gs|tlx|ilx|5 series|q50|q60|g37|cts|ats|xts|lacrosse|regal|verano|mazda ?[36]|legacy|impreza|wrx|leaf|bolt|insight|fit|yaris|model s|ioniq(?! ?5))\b/i.test(s)?'sedan':''}
function invTags(v){const s=(v.tr+' '+v.drv+' '+v.md+' '+v.eng).toLowerCase(),t=new Set(),mpg=+(String(v.mpg).match(/\d+/)||[0])[0];
  if(/awd|4wd|4x4|all.?wheel|four.?wheel|quattro|4matic|xdrive|sh-awd|all-?trac/.test(s))t.add('AWD / 4x4');
  if(ROW3.test(v.md+' '+v.tr))t.add('3rd row');
  if(mpg>=28||/hybrid|electric|\bev\b|plug-?in/.test(s)||/prius|model [3syx]|leaf|bolt|ioniq|prologue/i.test(v.md))t.add('Good on gas');
  if(invBody(v)==='truck'||/v8|diesel|powerstroke|duramax|cummins|ecoboost/.test(s))t.add('Towing');
  if(+v.mi&&+v.mi<50000)t.add('Low miles');
  if(/leather/.test(s))t.add('Leather');if(/sunroof|moonroof|panoram/.test(s))t.add('Sunroof');return t}
/* what a guest can likely spend: their "total" answer, else their monthly range and down over 60 months (rough, for sorting only) */
function invBudget(f){const n=x=>+String(x||'').replace(/[^\d.]/g,'')||0;if(n(f.total))return n(f.total);
  const hi=(String(f.mor||'').match(/\d+/g)||[]).map(Number).pop()||n(f.mo);return hi?hi*60+n(f.down):0}
const invKindOk=(v,k)=>{const b=invBody(v);return k==='SUV'?b==='suv':k==='Truck'?b==='truck':k==='Minivan'?b==='van':k==='Car / sedan'?b==='sedan'||(!b&&!/suv|truck|van/.test(b)):k==='Sporty'?b==='coupe'||/\b(mustang|camaro|challenger|charger|corvette|gt-?r|370z|z\b|wrx|sti|brz|86|supra|miata|mx-?5|type r|gti|m[2-8]\b|amg|rs ?\d|911|cayman|boxster)\b/i.test(v.md+' '+v.tr):true};
/* what each use implies: [tags that help, kinds that fit] */
const VFORT={'Commute':[['Good on gas'],['Car / sedan','SUV']],'Family / kids':[['3rd row'],['SUV','Minivan']],'Work':[['Towing'],['Truck']],'Towing / hauling':[['Towing'],['Truck']],'Road trips':[['Good on gas','AWD / 4x4'],['SUV','Car / sedan']],'First car':[['Good on gas','Low miles'],['Car / sedan']],'Just for fun':[[],['Sporty']]};
/* the cars on the lot that fit this guest, best first: {v,sc,tg,why}. n = how many to return; the full count is in invFit.last */
function invFit(g,max){invFit.last=0;if(!INV.length)return [];const f=gF(g),must=(f.must||[]).filter(m=>m!=='Other'),want=String(f.ymm||'').toLowerCase(),bud=invBudget(f);
  const kinds=(f.kind||[]).filter(k=>k!=='Not sure'),fors=f.for||[],mks=(f.mk||[]).filter(m=>m!=='Open to anything'),seats7=f.seats==='7 or more',yr=+(String(f.yr||'').match(/\d{4}/)||[0])[0];
  const soft=new Set(),softK=new Set();fors.forEach(x=>{const t=VFORT[x];if(t){t[0].forEach(y=>soft.add(y));t[1].forEach(y=>softK.add(y))}});
  const words=want.split(/[\s,]+/).filter(w=>w.length>2&&!/^(19|20)\d\d$/.test(w)&&!/^(under|around|with|and|the|for|an|a|something|like|want|wants|looking)$/.test(w));
  const asked=must.length+kinds.length+fors.length+mks.length+words.length+(seats7?1:0)+(yr?1:0)+(bud?1:0);if(!asked)return [];
  const out=[];for(const v of INV){if(/sold|pending/i.test(v.cond||''))continue;
    /* hard filters: what they said they want */
    if(kinds.length&&!kinds.some(k=>invKindOk(v,k)))continue;if(invBody(v)==='cargo'&&!fors.includes('Work')&&!kinds.includes('Truck'))continue; /* cargo vans only for work */if(mks.length&&!mks.some(m=>m.toLowerCase()===String(v.mk).toLowerCase()))continue;if(yr&&+v.y&&+v.y<yr)continue;
    const tg=invTags(v),hay=(v.y+' '+v.mk+' '+v.md+' '+v.tr+' '+invBody(v)+' '+v.c).toLowerCase(),why=[];if(seats7&&!tg.has('3rd row')&&invBody(v)!=='van')continue;
    let sc=0;const miss=must.filter(m=>!tg.has(m)&&!/leather|sunroof|carplay/i.test(m));if(miss.some(m=>/3rd row|towing|awd/i.test(m)))continue;
    must.forEach(m=>{if(tg.has(m)){sc+=3;why.push(m)}});sc-=miss.length*4;
    soft.forEach(t=>{if(tg.has(t)){sc+=2;if(!why.includes(t))why.push(t)}});if(!kinds.length&&softK.size&&[...softK].some(k=>invKindOk(v,k)))sc+=2;
    const wh=words.filter(w=>hay.includes(w)||(w==='suv'&&invBody(v)==='suv')||(w==='truck'&&invBody(v)==='truck')).length;sc+=wh*4;if(words.length&&!wh&&!kinds.length&&!mks.length&&!must.length&&!fors.length)continue; /* they typed a car: only cars that match it */
    const pr=+v.pr;if(bud&&pr){if(pr<=bud){sc+=pr>=bud*.6?2.5:1;why.push('In budget')}else if(pr>bud*1.2)continue;else sc-=1}
    /* between equal fits, newer and lower miles first, not just cheapest */
    const age=+v.y?Math.max(0,new Date().getFullYear()-+v.y):8,mi=+v.mi||0;sc+=Math.max(0,6-age)*.35-Math.min(4,mi/40000);
    if(+v.drop>0)sc+=1;
    out.push({v,sc,tg,why})}
  out.sort((a,b)=>b.sc-a.sc||(+a.v.mi||9e9)-(+b.v.mi||9e9));invFit.last=out.length;return out.slice(0,max||4)}
/* a short line for a car: price, miles, mpg, drive */
const invLine=v=>[v.pr&&'$'+(+v.pr).toLocaleString(),v.mi&&(+v.mi).toLocaleString()+' mi',v.mpg&&String(v.mpg).replace(/ ?mpg/i,' mpg'),/all|four|4wd|awd/i.test(v.drv||'')?(/four|4wd/i.test(v.drv)?'4WD':'AWD'):''].filter(Boolean).join(' · ');
/* OCR'd stock numbers: snap "1CTS565" to "1CT5565" when only look-alike characters differ */
function invSnap(sk){if(!sk||!INV.length||IMAP.has(sk))return sk;const n=x=>x.replace(/[SZ]/g,c=>({S:'5',Z:'2'})[c]).replace(/[IT]/g,'1').replace(/O/g,'0').replace(/B/g,'8');
  const k=n(sk),hit=INV.find(v=>v.sk.length===sk.length&&n(v.sk)===k);return hit?hit.sk:sk}
/* the DC Dialer sends DriveCentric's car list here; a connected screen stores it in the sheet for every screen */
async function invTakeDC(list){const L=(list||[]).filter(v=>v&&v.sk).map(v=>({sk:String(v.sk).toUpperCase().slice(0,14),y:String(v.y||''),mk:String(v.mk||''),md:String(v.md||''),tr:String(v.tr||'').slice(0,60),c:String(v.c||''),mi:String(v.mi||''),pr:String(v.pr||''),vin:String(v.vin||''),cond:String(v.cond||''),body:String(v.body||''),drv:String(v.drv||''),mpg:String(v.mpg||''),int:String(v.int||''),eng:String(v.eng||'').slice(0,40),seen:String(v.seen||''),drop:String(v.drop||'')}));
  if(L.length<2)return 'The car list came over empty.';const csv=toCSV(L);
  if(WEB){const r=await api('inv/dc',{csv});if(r.status!==200)return 'The sheet didn’t take the car list ('+r.status+'). Paste the new Code.gs and deploy a new version.';invMeta=r}
  else{try{localStorage.setItem(IKEY,csv)}catch(e){}}
  setInv(L);return `Inventory updated from DriveCentric: ${L.length} cars.`}
