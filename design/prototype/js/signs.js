/* ================= Island signs (v3): small quiet name tags over the places you can go =================
   Flat, translucent, no tails. Home-island doors (Book World, Music World, Lumi's Nook) and the World Map boat
   get a tag; each bridge islet gets one too. A tag whose place is off-screen sticks to the screen edge with an
   arrow pointing the way. Tapping a tag = tapping the place. Hidden whenever something else is on screen. */
const SGN=[
 {id:'books',e:'\u{1F4D6}',n:'Books',p:()=>new THREE.Vector3(BK_GATE.x,2.3,BK_GATE.z),go:()=>goFor('home',BK_GATE.x+1.2,BK_GATE.z+1.4,bkGate),ok:()=>typeof BK==='undefined'||!BK.in},
 {id:'music',e:'\u{1F3B5}',n:'Music',p:()=>new THREE.Vector3(MW_GATE.x,2.3,MW_GATE.z),go:()=>goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate),ok:()=>typeof MW==='undefined'||!MW.in},
 {id:'nook',e:'\u{1F6CB}️',n:'Nook',p:()=>new THREE.Vector3(NK_DOOR.x,2.5,NK_DOOR.z),go:()=>goFor('home',NK_DOOR.x+2.2,NK_DOOR.z,nkGate),ok:()=>true},
 {id:'boat',e:'⛵',n:'World map',p:()=>new THREE.Vector3(WM_BOAT.x,4.3,WM_BOAT.z),go:()=>goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen),ok:()=>true}];
if(typeof BRG!=='undefined')BRG.forEach(w=>SGN.push({id:'br-'+w.id,e:w.e,n:w.n.replace(/ (Cove|Village|Planet|World)$/,m=>m),edge:true,p:()=>w.head,go:()=>brCross(w),ok:()=>true}));
{const css=document.createElement('style');css.textContent='#sgn{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}.sgnP{position:absolute;left:0;top:0;pointer-events:auto;cursor:pointer;display:flex;align-items:center;gap:4px;padding:0 9px;min-height:28px;border:0;border-radius:14px;background:rgba(255,255,255,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font:600 11px/1 system-ui,sans-serif;color:#3d3431;white-space:nowrap;transition:opacity .25s;opacity:0;visibility:hidden;will-change:transform}.sgnP.on{opacity:1;visibility:visible}.sgnP:active{background:rgba(255,255,255,.95)}.sgnP:focus-visible{outline:3px solid #8B5CFF}.sgnP i{font-style:normal;font-size:12px;opacity:.7}@media(pointer:coarse){.sgnP{min-height:36px}}';document.head.appendChild(css)}
const sgnEl=document.createElement('div');sgnEl.id='sgn';sgnEl.setAttribute('role','group');sgnEl.setAttribute('aria-label','Places to go');stage.appendChild(sgnEl);
SGN.forEach(s=>{const b=document.createElement('button');b.type='button';b.className='sgnP';b.setAttribute('aria-label','Go to '+s.n);b.innerHTML='<span>'+s.e+' '+s.n+'</span><i></i>';
 b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();s.go()});sgnEl.appendChild(b);s.el=b;s.ar=b.querySelector('i')});
const _sgV=new THREE.Vector3();
const _santaSg=santaStep;santaStep=function(dt){_santaSg(dt);
 const quiet=S.loc!=='home'||S.menu||!wmEl.hidden||S.sit||(FS&&(FS.mode==='focus'||FS.mode==='break'))||(typeof KING!=='undefined'&&(KING.active||KING.cine))||(typeof SAN!=='undefined'&&SAN.active)||(typeof TOUR!=='undefined'&&TOUR.on)||document.body.classList.contains('nook');
 const r=stage.getBoundingClientRect(),TOP=110,BOT=130;
 SGN.forEach((s,i)=>{let show=!quiet&&s.ok(),ar='';if(show){_sgV.copy(s.p());if(!RM)_sgV.y+=Math.sin(T*1.6+i)*.05;_sgV.project(cam);
   const behind=_sgV.z>1,w=s.el.offsetWidth,h=s.el.offsetHeight;let x=(_sgV.x*.5+.5)*r.width,y=(-_sgV.y*.5+.5)*r.height-h-4;
   const off=behind||x<w/2+4||x>r.width-w/2-4||y<TOP||y>r.height-BOT;
   if(off&&!s.edge)show=false;
   else if(off){const cx=r.width/2,cy=r.height/2;let dx=x-cx,dy=y-cy;if(behind){dx=-dx;dy=-dy}const k=Math.min((r.width/2-w/2-8)/Math.max(Math.abs(dx),1e-3),(r.height/2-BOT-h)/Math.max(Math.abs(dy),1e-3),(cy-TOP-h/2)/Math.max(Math.abs(dy),1e-3));
    x=clamp(cx+dx*k,w/2+8,r.width-w/2-8);y=clamp(cy+dy*k,TOP,r.height-BOT);ar=Math.abs(dx)>Math.abs(dy)*.8?(dx>0?'›':'‹'):(dy>0?'⌄':'⌃')}
   if(show){s.x=x;s.y=y;s.w=w;s.h=h;s.ar.textContent=ar}}
  s.vis=show;s.el.classList.toggle('on',show)});
 /* spread tags that landed in the same row so they never sit on top of each other */
 const vs=SGN.filter(s=>s.vis).sort((a,b)=>a.y-b.y||a.x-b.x);
 for(let i=0;i<vs.length;i++){const b=vs[i];for(let t=0;t<14;t++){const a=vs.slice(0,i).find(q=>Math.abs(q.y-b.y)<b.h+4&&Math.abs(q.x-b.x)<(q.w+b.w)/2+6);if(!a)break;if(!b.edge){b.y=a.y+a.h+4;continue}const nx=a.x+(a.w+b.w)/2+6;if(nx<=r.width-b.w/2-6)b.x=nx;else{b.x=clamp(b.x-(a.w+b.w)/2-6,b.w/2+6,r.width-b.w/2-6);b.y+=b.h+4}}}
 vs.forEach(s=>{s.el.style.transform='translate('+Math.round(s.x-s.w/2)+'px,'+Math.round(s.y)+'px)'})};
window.signsDebug={SGN};
