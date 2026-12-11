/* ================= layout fixes (loaded last) =================
   A phone could slide the whole scene sideways: a tray header was wider than the screen, and focusing one of its
   buttons scrolled #stage even though its overflow is hidden. Headers now wrap, #stage is clipped, and any stray
   page or stage scroll is put back. The "Fly home" ring is also smaller so it does not cover the view. */
{const s=document.createElement('style');s.textContent=
 '#stage{overflow:hidden;overflow:clip}'
 /* #stage + !important: the page already forces these headers onto one line */
 +'#stage .bkHd{flex-wrap:wrap!important;row-gap:6px}#stage .bkHd>b{flex:1 1 auto!important;min-width:0}#stage .bkHd>.b{flex:0 0 auto}'
 +'@media(max-width:560px){#stage .bkHd>b{flex:1 1 100%!important}#stage .bkHd>.b{flex:1 1 auto;padding-left:8px;padding-right:8px}}'
 /* the chips clear the star counters; on a phone the short message shows as a top banner, clear of every control */
 +'#dsChip{top:calc(100px + var(--sat))}#feChip{top:calc(146px + var(--sat))}'
 +'@media(max-width:560px) and (min-height:451px){#tag{top:calc(8px + var(--sat))!important;width:max-content;max-width:calc(100% - 24px)}}'
 /* sideways phone: shorter world panels (the notes stay in the guide), support card above the dock */
 +'@media(max-height:450px){#mwd .wFeat,#mwd #mwTry{display:none!important}#supD{bottom:72px!important;max-height:calc(100% - 80px)!important}}'
 /* short PC window: drop the Music World note so the panel stays below the left chips */
 +'@media(max-height:560px) and (min-width:561px){#mwd .wFeat{display:none!important}}';
 document.head.appendChild(s)}
addEventListener('scroll',e=>{const t=e.target===document?document.scrollingElement:e.target;
 if(t===stage||t===document.body||t===document.documentElement){if(t.scrollLeft)t.scrollLeft=0;if(t.scrollTop)t.scrollTop=0}},true);
{const _fs=flyStep;flyStep=function(dt){_fs(dt);if(rtFH.visible)rtFH.scale.setScalar(cam.aspect<.9?.55:.75)}}
/* the action button sits above an open world panel instead of on top of its buttons */
{let was=false;const _sa=santaStep;santaStep=function(dt){_sa(dt);const b=document.getElementById('bInt');if(!b)return;
 const t=!b.hidden&&getComputedStyle(b).position==='fixed'&&[...document.querySelectorAll('#bkd,#mwd,#cvd,#skd,#pld,#ppd,#dwd,#nkd')].find(e=>e.offsetHeight);
 if(t){was=true;b.style.bottom=(innerHeight-t.getBoundingClientRect().top+8)+'px';b.style.left='12px';b.style.right='auto'}
 else if(was){was=false;b.style.bottom=b.style.left=b.style.right=''}}}
