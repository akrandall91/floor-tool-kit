/* One icon set for every screen. The pages still write a plain emoji where they want an icon (easy to read in the code);
   this swaps each one for a matching line icon before it's painted. Menus, boxes you type in and anything copied out keep plain text. */
'use strict';
(()=>{
  const P={
    target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>',
    plan:'<rect x="5" y="4.5" width="14" height="16" rx="2.5"/><path d="M9 3h6v3H9zM9 11h6M9 15h4"/>',
    team:'<circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="10" r="2.4"/><path d="M3 19c.4-3.2 2.6-5 5.5-5s5.1 1.8 5.5 5M15.5 14.600c2.9-.3 4.9 1.3 5.5 4.1"/>',
    flame:'<path d="M12 3c.6 3.6 5.5 5.4 5.5 10.500A5.5 5.5 0 0 1 12 21a5.5 5.5 0 0 1-5.5-5.700c0-2.4 1.3-3.7 2.3-5 .3 1.5 1 2.2 1.9 2.500C10.3 9.4 10.4 5.8 12 3z"/>',
    bell:'<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.5 2h-15zM10 21h4M12 3v2"/>',
    spark:'<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l2.5 2.500M15.5 15.500L18 18M18 6l-2.5 2.500M8.5 15.500L6 18"/>',
    cash:'<path d="M12 3v18M16.5 7.500C15.5 6 14 5.5 12 5.500c-2.5 0-4.5 1.1-4.5 3.2 0 4.6 9.5 2 9.5 6.6 0 2.2-2.2 3.2-5 3.2-2.3 0-4.2-.8-5-2.5"/>',
    camera:'<path d="M4 8.500h3.500L9 6h6l1.5 2.500H20v10.500H4z"/><circle cx="12" cy="13.5" r="3.3"/>',
    mobile:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
    bolt:'<path d="M13 3L5.5 13.500H11L10 21l8-11h-5.500z"/>',
    pen:'<path d="M4 20l1.2-4.500L16 4.700l3.3 3.300L8.5 18.800zM13.7 7l3.3 3.3"/>',
    pin:'<path d="M9 4h6l-1 6 3 3.500H7L10 10zM12 13.500V21"/>',
    horn:'<path d="M4 10v4h3l9 4.500v-13L7 10zM8 14l1.2 5h2.300L10.5 15M19 9.500c1 1.5 1 3.5 0 5"/>',
    flag:'<path d="M6 21V4M6 5c4-2 7 2 12 0v8.500c-5 2-8-2-12 0"/>',
    bulb:'<path d="M9.5 17c0-2.3-3-3.5-3-7.500a5.5 5.5 0 0 1 11 0c0 4-3 5.2-3 7.500zM10 20.500h4"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.600L7 7M17 17l1.4 1.400M18.4 5.600L17 7M7 17l-1.4 1.4"/>',
    cold:'<path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.5 4.500L12 7l2.5-2.500M9.5 19.500L12 17l2.5 2.5"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.500V12l3 2"/>',
    down:'<path d="M4 6l6 6 3-3 7 8M20 12v5h-5"/>',
    car:'<path d="M3.5 16.500v-4l2-1L8 7h7.500l3 4.3 2 1.200v4zM6 11.300h12.2"/><circle cx="7.5" cy="16.8" r="1.7"/><circle cx="16.7" cy="16.8" r="1.7"/>',
    wall:'<path d="M4 6h16v12H4zM4 10h16M4 14h16M12 6v4M8 10v4M16 10v4M12 14v4"/>',
    slip:'<path d="M6 3.500h12V20l-2-1.300L14 20l-2-1.300L10 20l-2-1.300L6 20zM9 8.500h6M9 12.500h6"/>',
    compass:'<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.500l-2 5-5 2 2-5z"/>',
    film:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8.5 5v14M15.5 5v14M4 9.500h4.500M4 14.500h4.500M15.5 9.500H20M15.5 14.500H20"/>',
    key:'<circle cx="8" cy="15.5" r="4"/><path d="M11 12.500L19.5 4M16 7.500l2.5 2.500M13.5 10l1.7 1.7"/>',
    walk:'<circle cx="13" cy="4.7" r="1.7"/><path d="M12.5 8.500L11 14l3.5 2.500V21M11 14l-2.5 6.500M12.5 8.500L8.5 11v2.500M12.5 8.500l2 3 2.5 1"/>',
    laptop:'<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 18.500h18"/>',
    call:'<path d="M6 4h3.500l1.5 4.5-2 1.500c1 2.2 2.8 4 5 5l1.5-2 4.5 1.500V18c0 1.5-1 2.3-2.3 2.200C10.5 19.7 4.3 13.5 3.8 6.3 3.7 5 4.5 4 6 4z"/>'};
  const M={'🎯':'target','📋':'plan','🤝':'team','🔥':'flame','🔔':'bell','🎉':'spark','💲':'cash','💰':'cash','📷':'camera','📱':'mobile','📲':'mobile','💪':'bolt','⚡':'bolt','✍':'pen','📌':'pin','📣':'horn','🏁':'flag','💡':'bulb','☀':'sun','❄':'cold','🕒':'clock','📉':'down','🚗':'car','🧱':'wall','🧾':'slip','🧭':'compass','🎬':'film','🔑':'key','🚶':'walk','💻':'laptop','📞':'call'};
  const RX=new RegExp('('+Object.keys(M).join('|')+')\\uFE0F?','u'),SK=/^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|TITLE)$/;
  const svg=k=>{const t=document.createElement('template');t.innerHTML=`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${P[k]}</svg>`;return t.content.firstChild};
  function swap(n){const p=n.parentNode;if(!p||SK.test(p.nodeName)||p.isContentEditable||!RX.test(n.data))return;
    const f=document.createDocumentFragment();let s=n.data,m;while(m=RX.exec(s)){if(m.index)f.append(s.slice(0,m.index));f.append(svg(M[m[1]]));s=s.slice(m.index+m[0].length)}if(s)f.append(s);p.replaceChild(f,n)}
  function scan(r){if(r.nodeType===3)return swap(r);if(r.nodeType!==1||SK.test(r.nodeName))return;const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())if(RX.test(w.currentNode.data))L.push(w.currentNode);L.forEach(swap)}
  new MutationObserver(R=>R.forEach(r=>r.addedNodes.forEach(scan))).observe(document.documentElement,{childList:true,subtree:true});
  if(document.body)scan(document.body);addEventListener('DOMContentLoaded',()=>scan(document.body));
})();
