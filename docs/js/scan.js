/* Showroom OS · an AKRD product (AK Randall Digital, akrandall.com).
   The proposal scanner. The desk puts the pencil on the customer's DriveCentric profile as a photo or a PDF.
   This reads it: PDF text straight out of the file, and photos (or PDFs that are only a picture) through OCR.
   Everything runs here, on this device. Nothing is sent anywhere else. The tools load the first time it's used
   (from docs/vendor, a few MB, then the browser keeps them).
   scanFile(blob) -> {text, how:'pdf'|'ocr', pages}
   The file and everything the scanner read (names, addresses, phone numbers, VINs on the page) stay on this device only
   (IndexedDB, two days), for whoever checks the numbers. Only the numbers and the car go into the board. */
'use strict';
const SCAN={w:null,pdf:null,busy:0};
const scanAbs=p=>new URL(p,location.href).href;
function scanScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('Could not load '+src));document.head.appendChild(s)})}
async function scanOcrWorker(){if(SCAN.w)return SCAN.w;if(!window.Tesseract)await scanScript(scanAbs('vendor/tesseract/tesseract.min.js'));
  SCAN.w=await Tesseract.createWorker('eng',1,{workerPath:scanAbs('vendor/tesseract/worker.min.js'),corePath:scanAbs('vendor/tesseract/core'),langPath:scanAbs('vendor/tesseract/lang'),gzip:true});
  await SCAN.w.setParameters({preserve_interword_spaces:'1',user_defined_dpi:'300'});return SCAN.w}
async function scanPdfLib(){if(SCAN.pdf)return SCAN.pdf;const m=await import(scanAbs('vendor/pdfjs/pdf.min.mjs'));m.GlobalWorkerOptions.workerSrc=scanAbs('vendor/pdfjs/pdf.worker.min.mjs');return SCAN.pdf=m}
/* a picture, sized and grayed for OCR: about 2200px wide, contrast stretched */
async function scanCanvas(src){let bmp;try{bmp=await createImageBitmap(src)}catch(e){throw new Error('This picture type can’t be opened here (an iPhone HEIC photo?). Save it as a JPG or PDF and try again.')}
  const sc=Math.min(3,Math.max(1,2200/bmp.width)),c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);
  const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,c.width,c.height);
  const im=x.getImageData(0,0,c.width,c.height),d=im.data;const g=new Uint8Array(d.length/4);
  for(let i=0,j=0;i<d.length;i+=4,j++)g[j]=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000|0;
  scanBinarize(g,c.width,c.height);scanLines(g,c.width,c.height);
  for(let i=0,j=0;i<d.length;i+=4,j++){d[i]=d[i+1]=d[i+2]=g[j]}x.putImageData(im,0,0);return c}
/* black text on white, judged against the paper around each spot, so shadows and tinted paper don't matter */
function scanBinarize(g,W,H){const I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=g[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+row}}
  const r=Math.max(12,W/45|0);for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H,y+r+1);for(let x=0;x<W;x++){const x0=Math.max(0,x-r),x1=Math.min(W,x+r+1),n=(x1-x0)*(y1-y0),sum=I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0];
    g[y*W+x]=g[y*W+x]<sum/n*0.82?0:255}}}
/* table borders confuse OCR: whiten long straight black runs (ruled lines), leave the text alone */
function scanLines(g,W,H){const hMin=Math.max(80,W*0.12|0),vMin=Math.max(80,H*0.035|0),kill=new Uint8Array(g.length);
  for(let y=0;y<H;y++){let run=0;for(let x=0;x<=W;x++){const on=x<W&&g[y*W+x]===0;if(on)run++;else{if(run>=hMin)for(let z=x-run;z<x;z++)kill[y*W+z]=1;run=0}}}
  for(let x=0;x<W;x++){let run=0;for(let y=0;y<=H;y++){const on=y<H&&g[y*W+x]===0;if(on)run++;else{if(run>=vMin)for(let z=y-run;z<y;z++)kill[z*W+x]=1;run=0}}}
  for(let j=0;j<g.length;j++)if(kill[j])g[j]=255}
const scanScore=t=>{const p=ppParse(ppFixOcr(t));return p.opts.length*10+p.rows.length+(p.otd!=null?2:0)};
async function scanOcr(canvas,say){const w=await scanOcrWorker();say&&say('Reading the numbers…');let best='',bs=-1;
  for(const psm of ['3','11','6']){await w.setParameters({tessedit_pageseg_mode:psm});const {data}=await w.recognize(canvas,{},{text:true,blocks:true});
    const words=[];for(const bl of data.blocks||[])for(const pa of bl.paragraphs||[])for(const ln of pa.lines||[])for(const wd of ln.words||[])if(wd.text&&wd.text.trim()&&wd.confidence>20)words.push({x0:wd.bbox.x0,x1:wd.bbox.x1,y0:wd.bbox.y0,y1:wd.bbox.y1,s:wd.text});
    for(const t of [scanRows(words,canvas.width),data.text||'']){const sc=scanScore(t);if(sc>bs){bs=sc;best=t}}
  }
  return best}
/* Put words back into lines by where they sit on the page. Two-column pages (payment grid on the left, price lines
   on the right) come apart into separate lines at a wide gap; a label and its amount across a wide gap stay together. */
function scanRows(items,W){if(!items.length)return '';const hs=items.map(i=>i.y1-i.y0).sort((a,b)=>a-b),h=hs[hs.length>>1]||10,rows=[];
  for(const it of items.slice().sort((a,b)=>(a.y0+a.y1)-(b.y0+b.y1))){const yc=(it.y0+it.y1)/2;let r=rows.find(r=>Math.abs(r.yc-yc)<h*0.6);if(!r){r={yc,a:[]};rows.push(r)}r.a.push(it);r.yc=(r.yc*(r.a.length-1)+yc)/r.a.length}
  rows.sort((a,b)=>a.yc-b.yc);const gap=W*0.09,out=[];
  /* a new line starts only at a wide gap followed by words; amounts after a wide gap stay with their row (a label's value, a grid's next column) */
  for(const r of rows){r.a.sort((a,b)=>a.x0-b.x0);let cur=null;for(const it of r.a){const words=/[A-Za-z]{2}/.test(it.s)&&!/^(mo|mos|months?)$/i.test(it.s);
      if(cur&&(it.x0-cur.x1<=gap||!words)){cur.s+=' '+it.s;cur.x1=Math.max(cur.x1,it.x1)}else{cur={x0:it.x0,x1:it.x1,s:it.s};out.push(cur)}}}
  return out.map(c=>c.s).join('\n')}
async function scanPdfText(page){const tc=await page.getTextContent(),vp=page.getViewport({scale:1}),items=[];
  for(const it of tc.items){if(!it.str||!it.str.trim())continue;const x=it.transform[4],y=vp.height-it.transform[5],hh=Math.abs(it.height||it.transform[3]||10);items.push({x0:x,x1:x+(it.width||0),y0:y-hh,y1:y,s:it.str.trim()})}
  return scanRows(items,vp.width)}
async function scanFile(blob,say){const t=(blob.type||'').toLowerCase(),isPdf=t.includes('pdf')||/^%PDF/.test(await blob.slice(0,5).text());
  if(isPdf){say&&say('Opening the PDF…');const lib=await scanPdfLib(),doc=await lib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise,n=Math.min(doc.numPages,3);let text='',how='pdf',first=null;
    for(let i=1;i<=n;i++){const pg=await doc.getPage(i);const tx=await scanPdfText(pg);if(tx.replace(/\s/g,'').length>40){text+=tx+'\n';continue}
      /* a scanned PDF: draw the page and OCR it */
      const vp=pg.getViewport({scale:Math.min(3.5,2200/pg.getViewport({scale:1}).width)}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
      if(!first)first=c;text+=await scanOcr(await scanCanvas(await new Promise(r=>c.toBlob(r,'image/png'))),say)+'\n';how='ocr'}
    return {text,how,pages:n}}
  return {text:await scanOcr(await scanCanvas(blob),say),how:'ocr',pages:1}}
/* read a file into a proposal: the numbers, the car, and the text it came from */
async function scanProposal(blob,say){const r=await scanFile(blob,say);const fixed=r.how==='ocr'?ppFixOcr(r.text):ppFixOcr(r.text);const pr=ppParse(fixed),car=ppCarFrom(r.text);
  const money=(fixed.match(/\$\s?[\d,]+/g)||[]).length;
  Object.assign(pr,{veh:car.veh,sk:car.sk});pr.deal=ppDeal(r.text,pr);
  return {pr,raw:r.text,how:r.how,looks:money>=3||pr.opts.length>0}}
/* the scanned file stays on this device so whoever checks the numbers can look at it */
const scanDb=()=>new Promise((ok,no)=>{const q=indexedDB.open('ftk-scans',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function scanKeep(key,blob,raw){try{const db=await scanDb();await new Promise((ok,no)=>{const t=db.transaction('f','readwrite');t.objectStore('f').put({blob,raw:raw||'',at:Date.now()},key);t.oncomplete=ok;t.onerror=()=>no(t.error)});
    /* keep two days of scans */const t=db.transaction('f','readwrite'),st=t.objectStore('f');st.openCursor().onsuccess=e=>{const c=e.target.result;if(!c)return;if(Date.now()-(c.value.at||0)>2*86400000)c.delete();c.continue()}}catch(e){}}
/* a scan read before the guest was on the sheet waits under the name; it moves to the guest's pencil when the visit starts */
async function scanMove(from,to){const v=await scanGet(from);if(!v)return;await scanKeep(to,v.blob,v.raw);try{const db=await scanDb();db.transaction('f','readwrite').objectStore('f').delete(from)}catch(e){}}
async function scanGet(key){try{const db=await scanDb();return await new Promise(ok=>{const q=db.transaction('f').objectStore('f').get(key);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)})}catch(e){return null}}
