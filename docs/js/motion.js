/* Motion layer for every screen. The pages redraw by swapping HTML, which would replay or kill animations,
   so this file watches the page and animates only what actually changed:
   - the button you just tapped springs back, even after the page redraws it
   - cards that are new (a guest, a car suggestion, a deal tile, a TV card) settle in with a short 3D move
   - cards you can pick tilt in 3D under your finger
   - switching guests cross-fades with depth (View Transitions, where the browser has them)
   Only transform and opacity move. Anyone with Reduce Motion on gets none of it. */
'use strict';
(()=>{
  const RM=matchMedia('(prefers-reduced-motion: reduce)');
  const off=()=>RM.matches;

  /* ---- 1. the tapped button springs back after the redraw ---- */
  let tap=null;
  const sig=el=>{const a=[...el.attributes].filter(x=>x.name.startsWith('data-')||x.name==='aria-label'||x.name==='id');return a.length?el.tagName.toLowerCase()+a.map(x=>`[${x.name}="${CSS.escape(x.value)}"]`).join(''):null};
  addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button,[role=button],.gchip,.ppopt,.ppcell,a.go,a.ghost');if(!b)return;tap={s:sig(b),el:b,at:performance.now()}},true);
  const springTap=()=>{if(!tap||off()||performance.now()-tap.at>1500)return;let el=tap.el.isConnected?tap.el:null;
    if(!el&&tap.s){try{el=document.querySelector(tap.s)}catch(e){}}
    if(el){el.classList.remove('mtap');void el.offsetWidth;el.classList.add('mtap');el.addEventListener('animationend',()=>el.classList.remove('mtap'),{once:true})}tap=null};
  addEventListener('click',()=>requestAnimationFrame(()=>requestAnimationFrame(springTap)),true);

  /* ---- 2. new cards settle in (keyed, so a redraw doesn't replay them) ---- */
  const KEYED=[
    ['.gchip','data-g'],['.fitrow','[data-fit],[data-fitsee]'],['.tile','data-id'],['.exd',null],['.pp-car,.ppcars [data-prcar]','data-prcar'],
    ['.tcard','data-k'],['.alert','data-k'],['.cit','data-ckk'],['.dlv,.dl-card','data-id'],['.pencil,.ppver','data-pr'],['.ckrow,.ck','data-t']];
  const seen=new Map(KEYED.map(([s])=>[s,new Set()]));let first=true;
  const txt=el=>{const n=el.querySelector('b,h3,.n,.nm');return (n?n.textContent:el.textContent).replace(/[\d:·]+|\b(min|m|h|ago|now)\b/g,'').replace(/\s+/g,' ').trim().slice(0,40)}; // names, not ticking minutes
  const keyOf=(el,k)=>{if(!k)return txt(el);if(k.startsWith('['))
    {const c=el.querySelector(k);return c?[...c.attributes].filter(a=>a.name.startsWith('data-fit')).map(a=>a.value).join('|'):txt(el)}
    return el.getAttribute(k)||el.querySelector('['+k+']')?.getAttribute(k)||txt(el)};
  function markNew(){for(const [s,k] of KEYED){const S=seen.get(s);let n=0;
      document.querySelectorAll(s).forEach(el=>{const key=keyOf(el,k);if(!key)return;if(!S.has(key)){S.add(key);if(!first&&!off()&&!el.closest('.ppv')){el.style.animationDelay=(n++*60)+'ms';el.classList.add('mnew');el.addEventListener('animationend',()=>{el.classList.remove('mnew');el.style.animationDelay=''},{once:true})}}})}
    first=false}

  /* ---- 3. 3D tilt under the finger or mouse ---- */
  const TILT='.fitrow,.ppopt,.ppcell,.ppnew,.tile,.tcard,.coll .cit,.wbtn';
  const tag=()=>document.querySelectorAll(TILT).forEach(el=>{if(!el.classList.contains('tilt3d'))el.classList.add('tilt3d')});
  let tEl=null,raf=0,px=0,py=0;
  const tiltTo=()=>{raf=0;if(!tEl)return;const r=tEl.getBoundingClientRect();const x=(px-r.left)/r.width-.5,y=(py-r.top)/r.height-.5;
    const max=r.width>420?3:7;tEl.style.setProperty('--ry',(x*max).toFixed(2)+'deg');tEl.style.setProperty('--rx',(-y*max).toFixed(2)+'deg');tEl.style.setProperty('--tz','8px')};
  const leave=()=>{if(!tEl)return;const el=tEl;tEl=null;el.classList.remove('tilting');el.style.removeProperty('--rx');el.style.removeProperty('--ry');el.style.removeProperty('--tz')};
  addEventListener('pointermove',e=>{if(off())return;const el=e.target.closest&&e.target.closest('.tilt3d');if(el!==tEl){leave();if(!el)return;tEl=el;el.classList.add('tilting')}
    px=e.clientX;py=e.clientY;if(!raf)raf=requestAnimationFrame(tiltTo)},{passive:true});
  addEventListener('pointerleave',leave,true);addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()},true);addEventListener('pointercancel',leave,true);
  document.addEventListener('scroll',leave,{passive:true,capture:true});

  /* ---- 4. payment options deal out in order ---- */
  const stagger=()=>document.querySelectorAll('.ppgrid').forEach(g=>{let j=0;g.querySelectorAll('.ppcell').forEach(c=>{if(!c.style.getPropertyValue('--j'))c.style.setProperty('--j',j);j++})});

  /* ---- 5. switching guests: a depth cross-fade (only when you tapped a guest chip) ---- */
  let swap=0;addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.gchip,[data-g]'))swap=performance.now()},true);
  const wrap=()=>{if(typeof window.render!=='function'||window.render.__m||!document.startViewTransition)return;const orig=window.render;
    const w=function(...a){if(!off()&&performance.now()-swap<600&&document.getElementById('gbody')){swap=0;return document.startViewTransition(()=>orig.apply(this,a))}return orig.apply(this,a)};
    w.__m=1;window.render=w};

  /* watch the page: every redraw runs these once, on the next frame */
  let q=0;const run=()=>{q=0;markNew();tag();stagger()};
  new MutationObserver(()=>{if(!q)q=requestAnimationFrame(run)}).observe(document.documentElement,{childList:true,subtree:true});
  addEventListener('DOMContentLoaded',()=>{run();wrap()});addEventListener('load',()=>{wrap();run()});setTimeout(wrap,1500);
})();
