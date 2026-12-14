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
const COLS={sk:/stock/i,y:/^(model ?)?year$|^yr$/i,mk:/^make$/i,md:/^model$|^model ?name$/i,tr:/^trim|^series/i,c:/ext.*col|^colou?r$|^exterior/i,mi:/mile|odom/i,pr:/price|internet|retail|asking/i,vin:/^vin/i};
function normInv(rows){if(!rows.length)return [];const h=rows[0].map(x=>x.trim().replace(/^\uFEFF/,''));const ix={};
  for(const k in COLS)ix[k]=h.findIndex(x=>COLS[k].test(x));if(ix.sk<0)return null;
  return rows.slice(1).map(r=>{const g=k=>ix[k]>=0?String(r[ix[k]]||'').trim():'';
    return{sk:g('sk').toUpperCase(),y:g('y'),mk:g('mk'),md:g('md'),tr:g('tr'),c:g('c'),mi:g('mi').replace(/[^\d]/g,''),pr:g('pr').replace(/[^\d.]/g,''),vin:g('vin').toUpperCase()}}).filter(v=>v.sk)}
const INVH='stock,year,make,model,trim,color,miles,price,vin';
const toCSV=list=>INVH+'\n'+list.map(v=>[v.sk,v.y,v.mk,v.md,v.tr,v.c,v.mi,v.pr,v.vin].map(x=>/[",\n]/.test(x)?'"'+String(x).replace(/"/g,'""')+'"':x).join(',')).join('\n')+'\n';
function setInv(list){INV=list;IMAP=new Map(list.map(v=>[v.sk,v]))}
async function loadInv(){let txt='';
  if(WEB){try{const r=await api('inv');if(r.status===200)txt=r.csv}catch(e){}
    try{const r=await api('invstatus');if(r.status===200)invMeta=r}catch(e){}}
  else{try{txt=localStorage.getItem(IKEY)||''}catch(e){}}
  setInv(normInv(parseCSV(txt))||[]);if(!WEB)invMeta={n:INV.length,src:INV.length?'upload':'none'}}
const vname=v=>[v.y,v.mk,v.md,v.tr].filter(Boolean).join(' ');
const vtxt=v=>vname(v)+(v.c?' · '+v.c:'');
