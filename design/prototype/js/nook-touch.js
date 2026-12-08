/* ================= N1b: touching Lumi (body zones, gestures, cuddle view) =================
   Built for fingers first. Touching Lumi in the Nook takes the gesture over from the normal pet/poke code:
   - slow drag = stroke (head, cheek, belly, body, feet each react differently)
   - quick back-and-forth = tickle     - quick tap = boop / pat / high five (by zone), three or more quick pokes = statue, many = a playful huff
   - press and hold (still) = hug      - drag her upward = pick her up; drop her on a corner and she goes there
   When you touch her the camera glides to a close-up (the "cuddle view") so she is big under a thumb and the panel steps aside;
   it eases back after a few quiet seconds. Every gesture also has a plain button (Pat, Rub, Hug, Tickle, Lift) for people who
   cannot or would rather not do gestures. Nothing needs hover. Reduced motion softens squash and hops through the shared helpers. */
const NTH={on:0,id:-1,t0:0,x0:0,y0:0,px:0,py:0,pt:0,tr:0,sp:0,zone:'',acc:0,rev:0,rvT:0,dir:0,mode:'press',hugT:0,lastTk:0,lastTap:-9,lastZone:'',lh:0,lhT:0,cuddle:0,idle:0,wasMin:0,pokes:[],rubAcc:0,rubT:0,strokeT:0,hugN:0,btns:0};
const _ntP=new THREE.Vector3();
const _ntC=new THREE.Vector3(),_ntU=new THREE.Vector3();
/* the exact body hit, or (for a fat finger) a touch within 34 px of her middle, turned into a body point */
function ntHitP(e){setNdc(e);ray.setFromCamera(ndc,cam);const h=ray.intersectObject(proxy)[0];if(h)return tiltG.worldToLocal(_ntP.copy(h.point)).clone();
 const r=cv.getBoundingClientRect();proxy.getWorldPosition(_ntC);const c=_ntC.clone().project(cam),u=_ntC.clone();u.y+=1;u.project(cam);
 const cx=(c.x*.5+.5)*r.width+r.left,cy=(-c.y*.5+.5)*r.height+r.top,ppu=Math.abs((-u.y*.5+.5)*r.height+r.top-cy)/Math.max(.01,lumi.scale.x*1.0);
 const dx=e.clientX-cx,dy=e.clientY-cy;if(Math.hypot(dx,dy)>34)return null;return new THREE.Vector3(clamp(dx/ppu,-1.2,1.2),clamp(-dy/ppu,-1,1),.5)}
function ntZone(p){if(!p)return'';if(p.z<-.2)return'back';if(p.y<-.72)return'foot';if(p.y<-.2)return'belly';if(Math.abs(p.x)>.95)return'hand';if(Math.abs(p.x)>.6&&p.y<.45)return'cheek';return'head'}
const NT_TOUCH=typeof UXT!=='undefined'?UXT:false;
/* --- cuddle view: close-up camera, panel steps aside --- */
function ntCuddle(on){if(on){NTH.idle=T;if(NTH.cuddle)return;NTH.cuddle=1;NTH.wasMin=nkEl.classList.contains('min');nkEl.classList.add('min');$('#nkHide').textContent='Show';NTH.btnsOn(1)}
 else if(NTH.cuddle){NTH.cuddle=0;NTH.btnsOn(0);nkCam();if(!NTH.wasMin){nkEl.classList.remove('min');$('#nkHide').textContent='Hide'}}}
function ntFollow(){const sd=innerHeight<450&&((typeof NWT!=='undefined'&&NWT.open)||(typeof NY!=='undefined'&&NY.open)),sh=innerHeight<450?(sd?1.5:(typeof FED!=='undefined'&&FED.open)||(typeof NCR!=='undefined'&&NCR.open)||(typeof NPL!=='undefined'&&NPL.open)||(typeof NY!=='undefined'&&NY.open)?2.6:1.5):0,sx=sd?1.9:0;GL.until=T+1e9;GL.x=S.x+sx;GL.z=S.z+sh;GL.y=.75;GL.zoom=CAM.tZ=innerWidth<innerHeight*.8?.22:(innerHeight<450?.2:.22);camT.set(S.x+sx,.75,S.z+sh);CAM.tAz=0;CAM.tEl=.4}
/* --- the gestures, as plain functions (the buttons call them too) --- */
function ntHaptic(ms){try{if(!RM&&navigator.vibrate)navigator.vibrate(ms)}catch(e){}}
function ntStroke(zone){const z=zone||'head';if(NM.huff){NM.huff=0;nmReact('melt');nmFirst('melt','Lumi forgave you');return}
 S.petUntil=T+.8;nmDo(z==='belly'?'rub':'stroke');nmFirst('pet-'+z,'stroking '+({head:'her head',cheek:'her cheek',belly:'her belly',hand:'her hand',foot:'her toes',back:'her back'}[z]||'Lumi'));
 if(T-NTH.strokeT<1.4)return;NTH.strokeT=T;NTH.idle=T;nmReact(z==='hand'?'stroke_body':'stroke_'+(z==='back'?'body':z))}
function ntTickle(){if(T-NTH.lastTk<1.1)return;NTH.lastTk=T;S.petUntil=T+1;nmDo('tickle');nmFirst('tickle','a tickle');nmReact('tickle');ntHaptic(12)}
function ntTap(zone){const z=zone||'head';NTH.idle=T;
 NTH.pokes=NTH.pokes.filter(t=>T-t<4);NTH.pokes.push(T);const n=NTH.pokes.length;
 if(NM.huff){NM.huff=0;nmReact('melt');return}
 if(n>=6){NTH.pokes=[];NM.huff=1;NM.huffT=T+9;nmReact('huff');nmFirst('huff','a playful huff');return}
 if(n===3&&z!=='hand'){nmReact('statue');return}
 nmDo(z==='hand'?'hi5':z==='foot'?'foot':z==='head'?'pat':'poke');nmFirst('tap-'+z,{head:'a pat',belly:'a boop',cheek:'a cheek poke',hand:'a high five',foot:'a foot tap',back:'a back tap'}[z]);nmReact('tap_'+z)}
function ntHug(on){if(on){NTH.hugN=0;NTH.hugT=0;NTH.mode='hug';nmFirst('hug','a hug');ntHaptic(14)}else if(NTH.mode==='hug'){NTH.mode='';if(nmLvl()>=2&&NTH.hugN>0){nmReact('hugback');nmFirst('hugback','a hug back')}else nkSay('Aww')}}
function ntHugTick(){if(T<NTH.hugT)return;NTH.hugT=T+2.4;NTH.hugN++;nmDo('hug');kick(-.35);nmReact('hug',{quiet:NTH.hugN>1&&Math.random()<.5})}
function ntLift(on){if(on){NTH.mode='lift';nmDo('lift');nmFirst('lift','being picked up');nmReact('lift');ntHaptic(10)}}
function ntDrop(e){NTH.mode='';const dropped=NTH.lh>.3;NTH.lh=0;if(!dropped)return;setNdc(e);ray.setFromCamera(ndc,cam);
 if(ray.ray.intersectPlane(gp,hit)&&groundOK(hit)){let best=null,bd=2.3;NK_ST.forEach(s=>{const d=Math.hypot(hit.x-(NKX+s.x),hit.z-s.z);if(d<bd){bd=d;best=s}});
  const q=blocked(hit.x,hit.z);S.x=q[0];S.z=q[1];S.hop=null;S.path=[];hopSmall();nmReact('drop');if(best)setTimeout(()=>NK.in&&nkGo(best.id),550)}else nmReact('drop')}
/* --- pointer handling (capture phase, so it runs before the normal handler) --- */
cv.addEventListener('pointerdown',e=>{if(!NK.in||NK.busy||NTH.on||S.menu)return;const p=ntHitP(e);if(!p)return;e.stopImmediatePropagation();e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(x){}
 wake();NTH.on=1;NTH.id=e.pointerId;NTH.t0=T;NTH.x0=NTH.px=e.clientX;NTH.y0=NTH.py=e.clientY;NTH.pt=T;NTH.tr=0;NTH.sp=0;NTH.acc=0;NTH.rev=0;NTH.dir=0;NTH.mode='press';NTH.zone=ntZone(p);NTH.lastZone=NTH.zone;ntCuddle(1);ntFollow()},true);
cv.addEventListener('pointermove',e=>{if(!NTH.on||e.pointerId!==NTH.id)return;e.stopImmediatePropagation();
 const dx=e.clientX-NTH.px,dy=e.clientY-NTH.py,d=Math.hypot(dx,dy),dt=Math.max(.001,T-NTH.pt);if(d<1)return;NTH.px=e.clientX;NTH.py=e.clientY;NTH.pt=T;NTH.tr+=d;NTH.sp+=(d/dt-NTH.sp)*.35;NTH.idle=T;
 if(NTH.mode==='lift'){NTH.lh=clamp((NTH.y0-e.clientY)/170,0,1)*1.7;return}
 if(NTH.mode==='hug'){if(NTH.tr>40){ntHug(0);NTH.mode='stroke'}else return}
 const p=ntHitP(e);if(p)NTH.lastZone=NTH.zone=ntZone(p);
 /* pick up: start on the body and drag clearly upward */
 if(NTH.mode!=='lift'&&NTH.mode!=='tickle'&&NTH.y0-e.clientY>100&&Math.abs(e.clientX-NTH.x0)<.5*(NTH.y0-e.clientY)&&NTH.sp<900){ntLift(1);NTH.lh=clamp((NTH.y0-e.clientY)/170,0,1)*1.7;return}
 if(Math.abs(dx)>2.5){const s=Math.sign(dx);if(NTH.dir&&s!==NTH.dir){NTH.rev=(T-NTH.rvT<.5)?NTH.rev+1:1;NTH.rvT=T}NTH.dir=s}
 if(T-NTH.rvT>.6)NTH.rev=0;
 if(NTH.rev>=4&&NTH.sp>500){NTH.mode='tickle';ntTickle();return}
 if(p&&NTH.sp<700){S.petUntil=T+.7;S.lean.v+=dx*.02;NTH.acc+=d;NTH.mode='stroke';if(NTH.acc>=64){NTH.acc=0;ntStroke(NTH.zone)}}},true);
const ntUp=e=>{if(!NTH.on||e.pointerId!==NTH.id)return;e.stopImmediatePropagation();NTH.on=0;NTH.id=-1;const was=NTH.mode;
 if(was==='hug')ntHug(0);else if(was==='lift')ntDrop(e);
 else if(e.type!=='pointercancel'&&NTH.tr<12&&T-NTH.t0<.4){ntTap(NTH.zone)}
 NTH.idle=T;if(was!=='lift')NTH.mode=''};
cv.addEventListener('pointerup',ntUp,true);cv.addEventListener('pointercancel',ntUp,true);
/* --- buttons for the same gestures (shown in the cuddle view) --- */
const ntBar=document.createElement('div');ntBar.id='nkAct';ntBar.hidden=true;ntBar.setAttribute('role','group');ntBar.setAttribute('aria-label','Ways to cuddle Lumi');$('#menu').parentElement.appendChild(ntBar);
{const css=document.createElement('style');css.textContent='#nkAct{position:absolute;left:50%;transform:translateX(-50%);bottom:86px;z-index:6;display:flex;gap:8px}#nkAct[hidden]{display:none}#nkAct button{min-height:44px;min-width:56px;border:0;border-radius:22px;padding:0 14px;background:rgba(255,255,255,.95);font:700 14px system-ui,sans-serif;color:#3d3431;box-shadow:0 3px 10px rgba(60,30,80,.25);cursor:pointer;touch-action:manipulation}#nkAct button:active{transform:scale(.95)}@media(max-height:450px){#nkAct{bottom:68px}}';document.head.appendChild(css)}
[['Pat',()=>ntTap('head')],['Rub',()=>{ntStroke('belly')}],['Hug',()=>{ntHug(1);NTH.hugT=0;ntHugTick();setTimeout(()=>ntHug(0),1600)}],['Tickle',()=>{NTH.lastTk=0;ntTickle()}]].forEach(([n,f])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>{wake();NTH.idle=T;f()};ntBar.appendChild(b)});
NTH.btnsOn=function(on){NTH.btns=on;ntBar.hidden=!on};
/* --- per frame --- */
const _santaNT=santaStep;santaStep=function(dt){_santaNT(dt);if(!NK.in){if(NTH.cuddle){NTH.cuddle=0;NTH.on=0;NTH.mode='';NTH.lh=0}return}
 if(NTH.on&&NTH.mode==='press'&&NTH.tr<12&&T-NTH.t0>.45)ntHug(1);
 if(NTH.mode==='hug')ntHugTick();
 if(NTH.cuddle){ntFollow();if(!NTH.on&&T-NTH.idle>(RM?12:9))ntCuddle(0)}
 /* lift: Lumi follows the finger upward, feet dangle; eased so a quick release is gentle */
 const lt=NTH.mode==='lift'?NTH.lh:0;NTH.lhT+=(lt-NTH.lhT)*Math.min(1,dt*(lt>NTH.lhT?14:9));if(NTH.lhT>.02){lumi.position.y+=NTH.lhT;NK.feet.forEach(f=>{f.g.position.y=-1.08;f.g.position.z=.2;f.g.rotation.x=RM?0:Math.sin(T*9+f.sd)*.35})}};
window.touchDebug={NTH,stroke:ntStroke,tap:ntTap,tickle:ntTickle,hug:ntHug,tick:ntHugTick,cuddle:ntCuddle,zone:ntZone};
