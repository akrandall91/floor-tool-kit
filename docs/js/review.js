/* Google review QR code. Used by the customer TV and the delivery checklist. */
'use strict';
const reviewURL=()=>S.rev||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Impex Auto Sales 3518 S Holden Rd Greensboro NC');
function qrSVG(text){try{if(!window.qrcode)return '';const q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){return ''}}
let qrCache={};const qrOf=t=>qrCache[t]||(qrCache[t]=qrSVG(t));
