/* ================= Island signs (v8): quiet markers, names only when you need them =================
   Research-backed declutter (hide by default, reveal on proximity or hover, tiny markers for secondary items):
   - the five bridge islets get a small round icon (they are the main way to other worlds)
   - doors on the island (Books, Music, Nook, World map) show NOTHING until Lumi walks close or the pointer is over
     them; the 3D landmark already says what it is
   - an islet's icon grows into a name pill when Lumi is near, the pointer is over it, it has keyboard focus, and for
     the first few seconds of a visit so a newcomer sees the names once
   - an islet that is off screen shows nothing (pins stuck to the edge looked like glitches when zoomed in)
   Tags are real buttons (hidden ones stay reachable by keyboard and show on focus). Tapping = tapping the place. */
const SGN=[
 {id:'books',e:'\u{1F4D6}',n:'Book World',p:()=>new THREE.Vector3(BK_GATE.x,2.3,BK_GATE.z),go:()=>goFor('home',BK_GATE.x+1.2,BK_GATE.z+1.4,bkGate),ok:()=>typeof BK==='undefined'||!BK.in,r:5.5},
 {id:'music',e:'\u{1F3B5}',n:'Music World',p:()=>new THREE.Vector3(MW_GATE.x,2.3,MW_GATE.z),go:()=>goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate),ok:()=>typeof MW==='undefined'||!MW.in,r:5.5},
 {id:'nook',e:'\u{1F6CB}️',n:"Lumi's Nook",p:()=>new THREE.Vector3(NK_DOOR.x,2.5,NK_DOOR.z),go:()=>goFor('home',NK_DOOR.x+2.2,NK_DOOR.z,nkGate),ok:()=>true,r:5.5},
 {id:'boat',e:'⛵',n:'World map',p:()=>new THREE.Vector3(WM_BOAT.x,4.3,WM_BOAT.z),go:()=>goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen),ok:()=>true,r:5.5}];
if(typeof BRG!=='undefined')BRG.forEach(w=>SGN.push({id:'br-'+w.id,e:w.e,n:w.n,edge:true,bw:w,p:()=>w.head,go:()=>brCross(w),ok:()=>true,r:8.5}));
{const css=document.createElement('style');css.textContent='#sgn{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}.sgnP{position:absolute;left:0;top:0;display:flex;align-items:center;justify-content:center;gap:5px;min-width:30px;min-height:30px;padding:0 6px;border:0;border-radius:15px;background:rgba(255,255,255,.62);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font:600 11px/1 system-ui,sans-serif;color:#3d3431;white-space:nowrap;cursor:pointer;transition:opacity .3s;opacity:0;visibility:hidden;pointer-events:none;will-change:transform}.sgnP.on,.sgnP.dm{visibility:visible}.sgnP.on{opacity:1;pointer-events:auto}.sgnP.dm:focus-visible{opacity:1;pointer-events:auto}.sgnP:active{background:rgba(255,255,255,.95)}.sgnP:focus-visible{outline:3px solid #8B5CFF;opacity:1}.sgnP .e{font-size:15px;line-height:1}.sgnP .n{display:none}.sgnP.ex,.sgnP:focus-visible{background:rgba(255,255,255,.92);padding:0 10px}.sgnP.ex .n,.sgnP:focus-visible .n{display:inline}.sgnP i{font-style:normal;font-size:12px;opacity:.7}.sgnP i:empty{display:none}@media(pointer:coarse){.sgnP{min-height:36px;min-width:36px}}';document.head.appendChild(css)}
const sgnEl=document.createElement('div');sgnEl.id='sgn';sgnEl.setAttribute('role','group');sgnEl.setAttribute('aria-label','Places to go');stage.appendChild(sgnEl);
SGN.forEach(s=>{const b=document.createElement('button');b.type='button';b.className='sgnP';b.title=s.n;b.setAttribute('aria-label','Go to '+s.n);b.innerHTML='<span class="e">'+s.e+'</span><span class="n">'+s.n+'</span><i></i>';
 b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('click',e=>{e.stopPropagation();s.go()});sgnEl.appendChild(b);s.el=b;s.ar=b.querySelector('i')});
/* pointer over the canvas wakes the nearest door or islet name */
const SGH={id:'',x:0,y:0};
cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons){SGH.id='';return}const r=stage.getBoundingClientRect();SGH.x=e.clientX-r.left;SGH.y=e.clientY-r.top;SGH.on=1});
cv.addEventListener('pointerleave',()=>{SGH.on=0});
const _sgV=new THREE.Vector3();
const _santaSg=santaStep;santaStep=function(dt){_santaSg(dt);
 const quiet=S.loc!=='home'||S.menu||!wmEl.hidden||S.sit||(FS&&(FS.mode==='focus'||FS.mode==='break'))||(typeof KING!=='undefined'&&(KING.active||KING.cine))||(typeof SAN!=='undefined'&&SAN.active)||(typeof TOUR!=='undefined'&&TOUR.on)||document.body.classList.contains('nook');
 const r=stage.getBoundingClientRect(),TOP=98,BOT=22,peek=T<8&&!RM||T<3;let hot=null,hd=44;
 SGN.forEach((s,i)=>{s.vis=false;if(quiet||!s.ok())return;_sgV.copy(s.p());if(!RM)_sgV.y+=Math.sin(T*1.6+i)*.05;_sgV.project(cam);
  const behind=_sgV.z>1,w=s.el.offsetWidth,h=s.el.offsetHeight;let x=(_sgV.x*.5+.5)*r.width,y=(-_sgV.y*.5+.5)*r.height-h-4,ar='';
  const off=behind||x<w/2+4||x>r.width-w/2-4||y<TOP||y>r.height-BOT-h;
  if(off)return; /* zoomed in or panned away: no floating pins, the place is simply not in view */
  if(off){const cx=r.width/2,cy=r.height/2;let dx=x-cx,dy=y-cy;if(behind){dx=-dx;dy=-dy}const k=Math.min((cx-w/2-8)/Math.max(Math.abs(dx),1e-3),(cy-BOT-h)/Math.max(Math.abs(dy),1e-3),(cy-TOP)/Math.max(Math.abs(dy),1e-3));
   x=clamp(cx+dx*k,w/2+8,r.width-w/2-8);y=clamp(cy+dy*k,TOP,r.height-BOT-h);ar=Math.abs(dx)>Math.abs(dy)*.8?(dx>0?'›':'‹'):(dy>0?'⌄':'⌃')}
  s.x=x;s.y=y;s.w=w;s.h=h;s.off=off;s.ar.textContent=ar;s.vis=true;
  const q=s.bw?{x:s.bw.cx,z:s.bw.cz}:s.p();s.near=Math.hypot(S.x-q.x,S.z-q.z)<s.r;
  if(SGH.on&&!off){const d=Math.hypot(SGH.x-x,SGH.y-(y+h/2));if(d<hd){hd=d;hot=s}}});
 /* who shows, and who shows a name */
 SGN.forEach(s=>{const foc=document.activeElement===s.el;const hv=hot===s,show=s.vis&&(s.edge||s.near||hv||foc),ex=s.vis&&(s.near||hv||foc||(s.edge&&peek));
  s.el.classList.toggle('on',!!show);s.el.classList.toggle('dm',!!(s.vis&&!show));s.el.classList.toggle('ex',!!ex&&!!s.vis);s.shown=show&&s.vis;s.exp=ex});
 /* spread tags that share a row so they never sit on top of each other */
 const vs=SGN.filter(s=>s.vis).sort((a,b)=>a.y-b.y||a.x-b.x);
 for(let i=0;i<vs.length;i++){const b=vs[i];if(!b.el.classList.contains('on'))continue;b.w=b.el.offsetWidth;for(let t=0;t<14;t++){const a=vs.slice(0,i).find(q=>q.el.classList.contains('on')&&Math.abs(q.y-b.y)<b.h+4&&Math.abs(q.x-b.x)<(q.w+b.w)/2+6);if(!a)break;if(!b.edge){b.y=a.y+a.h+4;continue}const nx=a.x+(a.w+b.w)/2+6;if(nx<=r.width-b.w/2-6)b.x=nx;else{b.x=clamp(b.x-(a.w+b.w)/2-6,b.w/2+6,r.width-b.w/2-6);b.y+=b.h+4}}}
 vs.forEach(s=>{s.el.style.transform='translate('+Math.round(s.x-s.el.offsetWidth/2)+'px,'+Math.round(s.y)+'px)'})};
window.signsDebug={SGN};
