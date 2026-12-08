/* ================= D3: flying (Dragon World, checkpoint 3) =================
   Ride [name] in the picker: Lumi walks to the dragon, hops on, the dragon takes off from its own mound, you steer over the
   sea of clouds, and "Land" brings you home to the mound (autopilot, so landing can never go wrong). Flying is gentle:
   no energy, no crashing, no fail. Things that bump you (tower, volcano, hut) just nudge you around them.
   Controls: floating stick (left half of the screen) or arrows / WASD, Flap button or Space, Dive button or C, Land button or L.
   Camera: third-person chase, smoothed, never rolls, widens to 62 degrees. Reduced motion: longer smoothing, softer banking.
   Boost, energy, rings and wind streams arrive in checkpoint 4. Design: design/dragon-world-design.md section 3 and 8. */
const FLY={on:0,pend:0,ph:'',t0:0,n:null,x:0,y:0,z:0,h:0,p:0,sp:0,bank:0,vy:0,ch:0,B:0,k:{},st:{x:0,y:0},bf:0,bd:0,landReq:0,
 cp:new THREE.Vector3(),ct:new THREE.Vector3(),from:new THREE.Vector3(),seat:new THREE.Vector3(),spot:new THREE.Vector3(),tmp:new THREE.Vector3(),tmp2:new THREE.Vector3(),
 lock:0,lim:100,ls:1,en:100,max:100,emp:0,isB:false,bs:0,bb:0,tb:0,trReq:0,roll:-9,rcd:0,hp:-1,saveT:0,hintT:0,hints:0,edge:0,shown:0};
const flyWrap=a=>{a%=PI*2;if(a>PI)a-=PI*2;if(a<-PI)a+=PI*2;return a};
const flyCss=document.createElement('style');
flyCss.textContent='#dwFly{position:absolute;inset:0;z-index:4;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}#dwFly[hidden]{display:none}#dwSt{position:absolute;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.26);border:3px solid rgba(255,255,255,.8);pointer-events:none;transform:translate(-50%,-50%);opacity:.4;transition:opacity .2s}#dwSt.on{opacity:1}#dwSk{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.92);box-shadow:0 3px 10px rgba(60,30,80,.3)}#dwFb{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:12px;width:196px;height:236px;z-index:6;pointer-events:none}#dwFb[hidden]{display:none}#dwFb button{position:absolute;pointer-events:auto;border:0;border-radius:50%;color:#3d3431;font:800 14px system-ui,sans-serif;box-shadow:0 5px 14px rgba(60,30,80,.3);touch-action:none;-webkit-user-select:none;user-select:none;cursor:pointer}#dwFb .bo{right:0;bottom:0;width:84px;height:84px;background:#FF9F7A;font-size:16px}#dwFb .dv{right:98px;bottom:6px;width:64px;height:64px;background:#9FD8FF}#dwFb .fl{right:8px;bottom:96px;width:72px;height:72px;background:#FFC24A;font-size:15px}#dwFb .tr{right:90px;bottom:100px;width:52px;height:52px;background:#E3D0FF;font-size:12px}#dwFb .ld{right:14px;bottom:176px;width:56px;height:56px;background:#FFE9DD;font-size:13px}#dwFb button.dn{filter:brightness(.92);transform:scale(.94)}#dwFb .ld.on{background:#B9EFC9}body.flying #dsChip,body.flying #feChip{display:none!important}#dwHud{position:absolute;left:14px;top:calc(100px + var(--sat,0px));z-index:5;display:flex;align-items:center;gap:8px;pointer-events:none}#dwHud[hidden]{display:none}#dwEn{--p:100;position:relative;width:54px;height:54px;border-radius:50%;background:conic-gradient(#FFB02E calc(var(--p)*1%),rgba(255,255,255,.45) 0);box-shadow:0 3px 10px rgba(60,30,80,.25)}#dwEn::after{content:"";position:absolute;inset:8px;border-radius:50%;background:rgba(255,255,255,.93)}#dwEn i{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:18px;color:#E08A00}#dwEn.emp{animation:dwPulse 1.2s ease-in-out infinite}#dwEn.fl{animation:dwFlash .5s}@keyframes dwPulse{50%{transform:scale(1.1)}}@keyframes dwFlash{40%{transform:scale(1.18);box-shadow:0 0 18px #FFE08A}}@media(prefers-reduced-motion:reduce){#dwEn.emp,#dwEn.fl{animation:none}}#dwGd{display:flex;align-items:center;gap:6px;border:0;pointer-events:auto;cursor:pointer;min-height:44px;background:rgba(255,255,255,.92);border-radius:16px;padding:6px 10px;font:700 13px system-ui,sans-serif;color:#3d3431;box-shadow:0 3px 10px rgba(60,30,80,.2)}#dwGd[hidden]{display:none}#dwGa{display:inline-block;font-size:18px;color:#E08A00;line-height:1}#dwTip{position:absolute;left:14px;right:14px;top:calc(204px + var(--sat,0px));z-index:6;display:flex;align-items:center;gap:8px;max-width:420px;background:rgba(255,255,255,.95);border-radius:16px;padding:6px 6px 6px 12px;font:600 13px/1.35 system-ui,sans-serif;color:#3d3431;box-shadow:0 4px 14px rgba(60,30,80,.22)}#dwTip[hidden]{display:none}#dwTip span{flex:1}#dwTip button{min-height:44px;min-width:48px;border:0;border-radius:12px;background:#FFE9DD;font:700 12px system-ui,sans-serif;color:#3d3431;cursor:pointer}@media(max-height:450px){#dwFb{width:180px;height:208px;bottom:6px}#dwFb .bo{width:70px;height:70px}#dwFb .dv{width:56px;height:56px;right:80px;bottom:4px}#dwFb .fl{width:64px;height:64px;right:4px;bottom:78px}#dwFb .tr{width:48px;height:48px;right:76px;bottom:84px}#dwFb .ld{width:52px;height:52px;right:10px;bottom:150px}#dwTip{top:calc(200px + var(--sat,0px));right:auto;max-width:46%}}';
document.head.appendChild(flyCss);
const flyEl=document.createElement('div');flyEl.id='dwFly';flyEl.hidden=true;flyEl.setAttribute('aria-hidden','true');flyEl.innerHTML='<div id="dwSt"><div id="dwSk"></div></div>';
$('#menu').parentElement.appendChild(flyEl);
const flyBtn=document.createElement('div');flyBtn.id='dwFb';flyBtn.hidden=true;flyBtn.setAttribute('role','group');flyBtn.setAttribute('aria-label','Flying controls');
flyBtn.innerHTML='<button type="button" class="bo" aria-label="Boost (hold)">Boost</button><button type="button" class="dv" aria-label="Dive (hold)">Dive</button><button type="button" class="fl" aria-label="Flap to climb (hold)">Flap</button><button type="button" class="tr" aria-label="Barrel roll trick">Trick</button><button type="button" class="ld" aria-label="Land at the nest">Land</button>';
$('#menu').parentElement.appendChild(flyBtn);
const flyHud=document.createElement('div');flyHud.id='dwHud';flyHud.hidden=true;flyHud.innerHTML='<div id="dwEn" role="img" aria-label="Energy"><i>✦</i></div><button type="button" id="dwGd" hidden aria-label="Guide arrow. Tap to pick where to go"><b id="dwGa" aria-hidden="true">▲</b><span id="dwGt"></span></button>';
$('#menu').parentElement.appendChild(flyHud);
const flyTip=document.createElement('div');flyTip.id='dwTip';flyTip.hidden=true;flyTip.setAttribute('role','status');flyTip.innerHTML='<span id="dwTipT"></span><button type="button" id="dwTipX">Skip tips</button>';
$('#menu').parentElement.appendChild(flyTip);
const flySt=$('#dwSt'),flySk=$('#dwSk'),flyBL=flyBtn.querySelector('.ld');
/* --- floating stick: appears under the first touch in the left 60% of the screen --- */
{let sid=null,c0=null;const R=60,rst=()=>{FLY.st.x=FLY.st.y=0;flySk.style.transform='';flySt.classList.remove('on')};
 flyEl.addEventListener('pointerdown',e=>{if(sid!=null)return;const r=flyEl.getBoundingClientRect();if(SV.dw.sw?e.clientX-r.left<r.width*.4:e.clientX-r.left>r.width*.6)return;sid=e.pointerId;try{flyEl.setPointerCapture(e.pointerId)}catch(x){}c0={x:e.clientX-r.left,y:e.clientY-r.top};flySt.style.left=c0.x+'px';flySt.style.top=c0.y+'px';flySt.classList.add('on');FLY.shown=1;e.preventDefault()});
 flyEl.addEventListener('pointermove',e=>{if(e.pointerId!==sid)return;const r=flyEl.getBoundingClientRect();let dx=e.clientX-r.left-c0.x,dy=e.clientY-r.top-c0.y;const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l}flySk.style.transform='translate('+dx+'px,'+dy+'px)';const dz=v=>Math.abs(v)<.12?0:v;FLY.st.x=dz(dx/R);FLY.st.y=dz(-dy/R)});
 const up=e=>{if(e.pointerId!==sid)return;sid=null;rst();flySt.style.left='';flySt.style.top=''};flyEl.addEventListener('pointerup',up);flyEl.addEventListener('pointercancel',up);flyEl.addEventListener('lostpointercapture',up)}
const flyHold=(b,k)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();FLY[k]=1;b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch(x){}});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>{FLY[k]=0;b.classList.remove('dn')}))};
flyHold(flyBtn.querySelector('.fl'),'bf');flyHold(flyBtn.querySelector('.dv'),'bd');flyHold(flyBtn.querySelector('.bo'),'bb');flyBtn.querySelector('.tr').addEventListener('click',()=>{FLY.trReq=1});
flyBL.addEventListener('click',()=>{FLY.landReq=1});
/* --- keyboard (captured, so the island walk keys do nothing while flying) --- */
const flyKey=e=>e.key.length===1?e.key.toLowerCase():e.key;
addEventListener('keydown',e=>{if(!DW.fly)return;const k=flyKey(e);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' ','c','l','f','g','Shift','Escape'].includes(k)){e.stopPropagation();e.preventDefault();FLY.k[k]=true;if(k==='l'&&!e.repeat)FLY.landReq=1;if(k==='f'&&!e.repeat)FLY.trReq=1;if(k==='g'&&!e.repeat&&typeof rtCycle==='function')rtCycle();try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(x){}}},true);
addEventListener('keyup',e=>{FLY.k[flyKey(e)]=false},true);addEventListener('blur',()=>{FLY.k={};FLY.bf=FLY.bd=0});
function flyInput(){const K=FLY.k;const sx=(K.ArrowRight||K.d?1:0)-(K.ArrowLeft||K.a?1:0)+FLY.st.x,sy=(K.ArrowUp||K.w?1:0)-(K.ArrowDown||K.s?1:0)+FLY.st.y;return{sx:clamp(sx,-1,1),sy:clamp(sy,-1,1),flap:!!(K[' ']||FLY.bf),dive:!!(K.c||FLY.bd),boost:!!(K.Shift||FLY.bb)}}
/* --- a soft shadow under the dragon (helps you read height) --- */
const flyShadow=new THREE.Mesh(new THREE.CircleGeometry(1,20),new THREE.MeshBasicMaterial({color:0x5A3F55,transparent:true,opacity:.28,depthWrite:false}));flyShadow.rotation.x=-PI/2;flyShadow.visible=false;scene.add(flyShadow);
/* --- mount: walk to the dragon, hop on --- */
function dwMount(n){if(DW.fly||FLY.pend||DW.busy)return;FLY.pend=1;DW.pend=1;const a=Math.atan2(n.lx,n.z),r=Math.hypot(n.lx,n.z)+3;
 goFor('roost',DWX+Math.sin(a)*r,Math.cos(a)*r,()=>{if(!FLY.pend)return;flyBegin(n)});
 setTimeout(()=>{if(FLY.pend&&!DW.fly){FLY.pend=0;DW.pend=0}},14000)}
function flySeat(n,out){out.set(0,1.0*n.base,.05).applyQuaternion(n.g.quaternion);out.x+=DWX+n.g.position.x;out.y+=n.g.position.y;out.z+=n.g.position.z;return out}
function flyBegin(n){FLY.pend=0;DW.pend=0;if(!DW.in||DW.fly)return;S.hop=null;S.path=[];S.onArrive=null;stopHold&&stopHold();
 FLY.n=n;FLY.on=1;DW.fly=1;FLY.ph='mount';FLY.t0=T;FLY.from.copy(lumi.position);FLY.ls=lumi.scale.x;FLY.landReq=0;FLY.k={};FLY.edge=0;FLY.max=DRAGON_CFG.energyMax*n.d.m.energy;FLY.en=FLY.max;FLY.emp=0;FLY.isB=false;FLY.bs=0;FLY.trReq=0;FLY.roll=-9;FLY.rcd=0;FLY.hp=-1;flyHud.hidden=false;
 dwSay(-1);n.wake=T+1;n.force=null;dwEl.hidden=true;dwPad.hidden=true;dwBub.hidden=true;document.body.classList.add('flying');
 flyEl.hidden=false;flyBtn.hidden=false;flyBL.textContent='Land';flyBL.classList.remove('on');lShadow.visible=false;gRing.visible=false;CAM.voT=0;
 $('#top h1').textContent='Flying with '+n.d.n;flash('happy',2);if(!RM)setPose('cheerUp',1);
 FLY.hints=SV.dw.fl===0?1:0;FLY.hintT=0;
 try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(e){}}
function flyEnd(n,spot,q){n.riding=false;n.g.rotation.order='XYZ';n.g.rotation.set(0,n.rot0,0);n.g.position.set(n.lx,.3,n.z);
 S.x=spot.x;S.z=spot.z;S.hop=null;S.path=[];S.onArrive=null;FLY.on=0;DW.fly=0;FLY.ph='';n.wake=T+2.6;flyShadow.visible=false;
 dwEl.hidden=false;dwRender();dwPadPos();flyEl.hidden=true;flyBtn.hidden=true;flyHud.hidden=true;flyTip.hidden=true;document.body.classList.remove('flying');lShadow.visible=true;gRing.visible=true;
 festUI();flash('happy',1.6);if(!RM)setPose('cheerUp',1.2);SV.dw.fl++;save();if(q)FLY.B=0;else card('Landed with '+n.d.n,RM?1.4:2)}
/* --- the flight model (all numbers are in DRAGON_CFG) --- */
function flyBond(n,dt){const id=n.d.id,b=SV.dw.bond[id]||0;if(b>=3)return;const nb=Math.min(3,b+dt/(b<1?180:b<2?300:420));SV.dw.bond[id]=nb;
 if(Math.floor(nb)>Math.floor(b)){card(n.d.n+' loves flying with you!',2.4);spawnBurst('heart',new THREE.Vector3(FLY.x,FLY.y+1.6,FLY.z),0xFFFFFF,{n:6,size:.35});save()}}
function flyStep(dt){
 const n=FLY.n;if(!FLY.on||!n){flyCam(dt);return}
 S.lastInput=T;CAM.voT=0;{const ws=lumi.scale.x,fs=LS*S.sc*.66,u=clamp((T-FLY.t0)/(FLY.ph==='mount'?.7:.8),0,1);lumi.scale.setScalar(FLY.ph==='mount'?lerp(ws,fs,sm(u)):FLY.ph==='dismount'?lerp(fs,ws,sm(u)):fs)}const C=DRAGON_CFG,m=n.d.m,cruise=C.cruise*m.cruise,g=n.g;let ph=FLY.ph;
 if(ph==='mount'){const u=clamp((T-FLY.t0)/.7,0,1);flySeat(n,FLY.seat);lumi.position.lerpVectors(FLY.from,FLY.seat,sm(u));lumi.position.y+=Math.sin(u*PI)*.9;n.wake=T+1;
  if(u>=1){FLY.ph=ph='takeoff';FLY.t0=T;n.riding=true;FLY.x=DWX+n.lx;FLY.z=n.z;FLY.y=.3;FLY.h=n.rot0;FLY.p=0;FLY.sp=1.5;FLY.ch=FLY.h;FLY.vy=0;FLY.bank=0;g.rotation.order='YXZ';FLY.cp.set(-99,0,0);FLY.B=0}
  flyCam(dt);return}
 if(FLY.lock)FLY.landReq=0;const inp=FLY.lock?{sx:0,sy:0,flap:false,dive:false,boost:false}:flyInput();let dh=0;
 if(ph==='takeoff'){const u=T-FLY.t0;FLY.sp+=(cruise*.85-FLY.sp)*Math.min(1,dt*1.6);FLY.vy=clamp((9.5-FLY.y)*1.5,1.8,7.5);FLY.p=Math.min(.7,Math.atan2(FLY.vy,Math.max(1,FLY.sp))*.8);
  if(u>1.7&&FLY.y>8.2){FLY.ph=ph='fly';FLY.hintT=T+.6}}
 else if(ph==='fly'){
  if(FLY.landReq){FLY.landReq=0;FLY.ph=ph='land';FLY.t0=T;flyBL.textContent='Keep flying';flyBL.classList.add('on')}
  else{
   dh=-inp.sx*C.turnRate*m.turn*(RM?.75:1)*PI/180*dt;
   const ok=!FLY.emp&&FLY.en>0,boost=inp.boost&&ok,flap=inp.flap&&ok;FLY.isB=boost;
   let spT=cruise+(inp.dive?C.dive*.5:0);if(boost)spT=C.boost*m.boost*(RM?.8:1);
   FLY.sp+=(spT-FLY.sp)*Math.min(1,dt*(spT>FLY.sp?(boost?3.2:1.6):2.4));
   const pt=(inp.dive?-.62:inp.sy>0?inp.sy*C.pitchUp*PI/180:inp.sy*C.pitchDown*PI/180)+(flap&&inp.sy<=0?.2:0);
   FLY.p+=(pt-FLY.p)*Math.min(1,dt*3.2);
   let vy=FLY.sp*Math.sin(FLY.p)+(flap?C.climb*m.climb:0);
   if(FLY.y>C.ceiling-6&&vy>0)vy*=clamp((C.ceiling-FLY.y)/6,0,1);
   if(FLY.emp)vy=-C.glideSink*m.glideSink+(inp.dive?Math.min(0,vy):0);
   FLY.vy=vy;
   /* energy: flap and boost cost it, gliding gives a little back; empty means a gentle glide and an automatic landing near the ground */
   if(boost)FLY.en-=C.drainBoost*dt;if(flap)FLY.en-=C.drainFlap*dt;if(!boost&&!flap)FLY.en+=C.regenGlide*dt;
   FLY.en=Math.min(FLY.max,FLY.en);
   if(FLY.en<=0){FLY.en=0;if(!FLY.emp){FLY.emp=1;tag('Out of energy. Gliding gently')}}else if(FLY.emp&&FLY.en>=12)FLY.emp=0;
   if(FLY.emp&&FLY.y<C.autoLandHeight){FLY.ph=ph='land';FLY.t0=T;flyBL.textContent='Keep flying';flyBL.classList.add('on');tag('Resting at the nest to refill')}
   if(FLY.trReq){FLY.trReq=0;if(T>=FLY.rcd){FLY.rcd=T+C.trickCooldown*m.trick;FLY.roll=T;spawnBurst('sparkle',new THREE.Vector3(FLY.x,FLY.y+1.2,FLY.z),0xFFD36A,{n:8,size:.2});sfx.plink&&sfx.plink();flyBond(n,2)}}}}
 else if(ph==='land'){FLY.en=Math.min(FLY.max,FLY.en+C.regenGround*dt);FLY.emp=0;FLY.isB=false;
  if(FLY.landReq){FLY.landReq=0;FLY.ph=ph='fly';flyBL.textContent='Land';flyBL.classList.remove('on')}
  else{const dx=FLY.x-(0),tx=DWX+n.lx,tz=n.z,ex=tx-FLY.x,ez=tz-FLY.z,d=Math.hypot(ex,ez);
   if(d>.8)dh=clamp(flyWrap(Math.atan2(ex,ez)-FLY.h),-2.2*dt,2.2*dt);
   const spT=clamp(d*.9,2.5,cruise);FLY.sp+=(spT-FLY.sp)*Math.min(1,dt*2.4);
   const yT=d>7?10:.3+Math.max(0,d-.4)*1.5;FLY.vy=clamp((yT-FLY.y)*(d>7?1.2:3),-6,d>7?5:6);FLY.p=clamp(Math.atan2(FLY.vy,Math.max(1,FLY.sp))*.7,-.5,.5);
   if(T-FLY.t0>50){FLY.x=tx;FLY.z=tz;FLY.y=Math.min(FLY.y,.9)}
   if(d<1.3&&FLY.y<1){FLY.ph=ph='dismount';FLY.t0=T;FLY.seat.copy(lumi.position);const a=n.rot0;FLY.spot.set(tx+Math.sin(a)*3.2,0,tz+Math.cos(a)*3.2);const q=blocked(FLY.spot.x,FLY.spot.z);FLY.spot.x=q[0];FLY.spot.z=q[1];flyBL.textContent='Land';flyBL.classList.remove('on')}}}
 /* dismount: the dragon settles on its mound, Lumi hops off */
 if(ph==='dismount'){FLY.en=Math.min(FLY.max,FLY.en+C.regenGround*dt);FLY.emp=0;FLY.isB=false;flyHudUpdate();const u=clamp((T-FLY.t0)/.8,0,1),k=Math.min(1,dt*6);FLY.x+=(DWX+n.lx-FLY.x)*k;FLY.z+=(n.z-FLY.z)*k;FLY.y+=(.3-FLY.y)*k;FLY.h+=flyWrap(n.rot0-FLY.h)*k;FLY.p*=1-k;FLY.bank*=1-k;FLY.sp=0;
  g.position.set(FLY.x-DWX,FLY.y,FLY.z);g.rotation.set(-FLY.p,FLY.h,FLY.bank);lumi.position.lerpVectors(FLY.seat,FLY.spot,sm(u));lumi.position.y+=Math.sin(u*PI)*.9;
  FLY.B=Math.max(0,FLY.B-dt/1.0);flyChase(dt);flyCam(dt);yawG.rotation.y=Math.atan2(cam.position.x-lumi.position.x,cam.position.z-lumi.position.z);
  if(u>=1){flyEnd(n,FLY.spot);flyBond(n,0);save()}return}
 /* shared movement */
 FLY.h+=dh;const hs=FLY.sp*Math.cos(FLY.p);FLY.x+=Math.sin(FLY.h)*hs*dt;FLY.z+=Math.cos(FLY.h)*hs*dt;FLY.y+=FLY.vy*dt;
 const floor=ph==='land'||ph==='takeoff'?.3:2.2;if(FLY.y<floor){FLY.y=floor;if(FLY.vy<0)FLY.vy=0}
 /* a soft edge: past 100 units the dragon is gently turned back toward the Roost */
 {const rx=FLY.x-DWX,rz=FLY.z,r=Math.hypot(rx,rz);if(r>FLY.lim&&ph==='fly'){const back=Math.atan2(-rx,-rz);FLY.h+=flyWrap(back-FLY.h)*clamp((r-FLY.lim)/20,0,1)*Math.min(1,dt*1.5);if(!FLY.edge||T-FLY.edge>6){FLY.edge=T;tag('The sky bends back toward the Roost')}}}
 /* things you can bump into just nudge you around them */
 if(ph==='fly'){for(const o of obst){if(o.loc!=='roost'||!o.h||FLY.y>o.h+1.2)continue;const dx=FLY.x-o.x,dz=FLY.z-o.z,d=Math.hypot(dx,dz),mm=o.r+1.6;if(d<mm){const push=Math.min(1,dt*6)*(mm-d),k=d>1e-3?1/d:0;FLY.x+=(d>1e-3?dx*k:1)*push;FLY.z+=(d>1e-3?dz*k:0)*push;FLY.sp*=1-.5*dt}}}
 /* bank into the turn, never roll the camera */
 const bt=(ph==='fly'?inp.sx:clamp(-dh/Math.max(.001,dt)/1.2,-1,1))*C.bank*(m.bank||1)*PI/180*(RM?.5:1);FLY.bank+=(bt-FLY.bank)*Math.min(1,dt*4);
 {const ru=clamp((T-FLY.roll)/.8,0,1),rollA=RM||ru>=1?0:-sm(ru)*PI*2;g.position.set(FLY.x-DWX,FLY.y,FLY.z);g.rotation.set(-FLY.p*.8,FLY.h,FLY.bank+rollA)}
 if(ph==='fly'||ph==='land')flyBond(n,dt);
 if(T-FLY.saveT>15){FLY.saveT=T;save()}
 /* Lumi sits on the dragon's back and looks toward the camera */
 flySeat(n,FLY.seat);lumi.position.copy(FLY.seat);
 /* shadow */
 {const over=Math.hypot(FLY.x-DWX,FLY.z)<DWR-.4,gy=over?.04:-18.9,hgt=Math.max(0,FLY.y-gy);flyShadow.visible=true;flyShadow.position.set(FLY.x,gy,FLY.z);flyShadow.scale.setScalar(1.5+Math.min(3,hgt*.04));flyShadow.material.opacity=Math.max(.06,.3-hgt*.006)}
 /* first-flight hints */
 if(FLY.hints&&ph==='fly'&&T>FLY.hintT){const i=FLY.hints++;const L=UXT?['Drag on the left side to steer','Hold Flap to climb, Dive to swoop','Tap Land when you want to go home']:['Arrow keys or WASD steer','Space flaps to climb, C dives','Press L to land at the nest'];if(i<=3){tag(L[i-1]);FLY.hintT=T+2.8}else FLY.hints=0}
 flyChase(dt);flyCam(dt);yawG.rotation.y=Math.atan2(cam.position.x-lumi.position.x,cam.position.z-lumi.position.z);
 flyHudUpdate();FLY.B=Math.min(1,FLY.B+dt/1.2);
 if(FLY.shown||ph!=='fly')flySt.style.opacity='';
}
function flyHudUpdate(){const e=document.getElementById('dwEn'),p=Math.round(FLY.en/FLY.max*100);if(p!==FLY.hp){FLY.hp=p;e.style.setProperty('--p',p)}e.classList.toggle('emp',!!FLY.emp)}
function flyEnergy(v){const was=FLY.en;FLY.en=Math.min(FLY.max,FLY.en+v);if(FLY.emp&&FLY.en>=12)FLY.emp=0;if(v>3&&FLY.en>was){const e=document.getElementById('dwEn');e.classList.remove('fl');void e.offsetWidth;e.classList.add('fl')}}
/* camera: chase position behind and above, smoothed; blended in from (and back out to) the island camera */
function flyChase(dt){const C=DRAGON_CFG,lag=RM?C.camLagRM:C.camLag;FLY.bs+=(((FLY.isB&&!RM)?1:0)-FLY.bs)*Math.min(1,dt/.4);FLY.ch+=flyWrap(FLY.h-FLY.ch)*(1-Math.exp(-dt/lag));
 const dist=C.camDist*(FLY.ph==='takeoff'?1.12:1)+1.6*FLY.bs,dx=FLY.x-Math.sin(FLY.ch)*dist,dz=FLY.z-Math.cos(FLY.ch)*dist,dy=Math.max(1,FLY.y+C.camHeight-FLY.p*2);
 if(FLY.cp.x<-98)FLY.cp.set(dx,dy,dz);else{const k=1-Math.exp(-dt*(RM?3:5.5));FLY.cp.x+=(dx-FLY.cp.x)*k;FLY.cp.y+=(dy-FLY.cp.y)*k;FLY.cp.z+=(dz-FLY.cp.z)*k}
 FLY.ct.set(FLY.x+Math.sin(FLY.ch)*4,FLY.y+1.3+clamp(FLY.p*3,-2,2),FLY.z+Math.cos(FLY.ch)*4)}
function flyCam(dt){if(!FLY.on&&FLY.B>0)FLY.B=Math.max(0,FLY.B-dt/1.0);
 if(FLY.B<=.001){if(FLY.fov){cam.fov=32;cam.far=200;cam.updateProjectionMatrix();FLY.fov=0}return}
 const e=sm(FLY.B);cam.position.lerp(FLY.cp,e);FLY.tmp.copy(camT).lerp(FLY.ct,e);cam.lookAt(FLY.tmp);
 const f=lerp(32,DRAGON_CFG.fov+(DRAGON_CFG.fovBoost-DRAGON_CFG.fov)*FLY.bs,e);if(Math.abs(f-cam.fov)>.02||cam.far<400){cam.fov=f;cam.far=420;cam.updateProjectionMatrix()}FLY.fov=1;
 scene.fog.near=lerp(scene.fog.near,90,e);scene.fog.far=lerp(scene.fog.far,330,e)}
const _sanFly=santaStep;santaStep=function(dt){_sanFly(dt);flyStep(dt)};
/* debug: flyDebug.start(i) begins a ride on dragon i without the walk; flyDebug.in(o) sets inputs; flyDebug.state() */
window.flyDebug={start:i=>{const n=DW.dr[i==null?0:i];flyBegin(n)},land:()=>{FLY.landReq=1},state:()=>({on:FLY.on,ph:FLY.ph,x:+(FLY.x-DWX).toFixed(1),y:+FLY.y.toFixed(1),z:+FLY.z.toFixed(1),h:+FLY.h.toFixed(2),sp:+FLY.sp.toFixed(1),B:+FLY.B.toFixed(2),bond:SV.dw.bond,fl:SV.dw.fl}),FLY,key:(k,v)=>{FLY.k[k]=v},stick:(x,y)=>{FLY.st.x=x;FLY.st.y=y}};
