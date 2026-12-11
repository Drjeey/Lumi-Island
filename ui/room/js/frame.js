/* ---------- frame ---------- */
const spr=(s,dt)=>{const n=Math.ceil(dt/.008),h=dt/n;for(let i=0;i<n;i++){s.v+=(s.k*(s.tg-s.x)-s.d*(RM?1.5:1)*s.v)*h;s.x+=s.v*h}};
const qs={x:0,v:0};let last=performance.now(),slT=0;
function frame(now){requestAnimationFrame(frame);try{step(now)}catch(err){if(!frame.e){frame.e=1;console.error(err)}}}
function step(now){const dt=Math.min(.05,(now-last)/1000)*TS.v;last=now;T+=dt;
if(!$('#tPause').checked)dayT=(dayT+dt/DAY)%1;if(T-slT>.5){slT=T;document.body.classList.toggle('nt',cur.n>.5);if(document.activeElement!==$('#tSl'))$('#tSl').value=dayT.toFixed(3);const h=(6+24*dayT)%24,hh=Math.floor(h),mm=Math.floor((h-hh)*60);$('#clock').textContent=label(dayT)+' · '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')}
if(!S.intro&&T>.9){S.intro=true;wave()}
/* idle sleep */
if(!S.asleep&&!KING.active&&!KING.cine&&!S.hop&&!S.path.length&&T-S.lastInput>30&&T>(S.noNapUntil||0)&&FS.mode!=='focus'&&FS.mode!=='break')nap();
if(S.asleep&&T>S.nextZ){S.nextZ=T+1.3;spawn('z',S.x+.6,1.4,S.z,{size:.42,vy:.35,vx:.05,life:2.4,grow:.35,top:true})}
S.dim+=((S.asleep?1:0)-S.dim)*(1-Math.exp(-dt*1.6));
/* camera */
const kc=1-Math.exp(-dt*8);CAM.az+=(CAM.tAz-CAM.az)*kc;CAM.el+=(CAM.tEl-CAM.el)*kc;CAM.z+=((T<GL.until?Math.min(CAM.tZ,GL.zoom):CAM.tZ)-CAM.z)*kc;CAM.vo+=(CAM.voT-CAM.vo)*kc;if(Math.abs(CAM.vo-CAM.vL)>.3){CAM.vL=CAM.vo;const vw=stage.clientWidth,vh=stage.clientHeight;cam.setViewOffset(vw,vh,0,CAM.vo,vw,vh);cam.updateProjectionMatrix()}
{const gl=T<GL.until,vl=S.loc==='village',br=S.loc==='bridge',cx=gl?GL.x:vl?VX:br?S.x:0,Rv=vl?VR:HR,fw=CAM.fw=gl||KING.cam?0:br?1:vl?clamp((CAM.zf-CAM.z)/.15,0,1)*.7:clamp((CAM.zf*.93-CAM.z)/(CAM.zf*.45),0,1);if(T-CAM.panT>4){CAM.px*=Math.exp(-dt*.6);CAM.pz*=Math.exp(-dt*.6)}let tx=gl?GL.x:cx+(S.x-cx)*fw+CAM.px,tz=gl?GL.z:S.z*fw+CAM.pz+(KING.cam&&vl?-2.3:0);if(!gl&&!br){const dx=tx-cx,l=Math.hypot(dx,tz),m=Rv*.9;if(l>m){tx=cx+dx*m/l;tz=tz*m/l}}const ty=gl?GL.y:vl?(KING.cam?1.1:.4):lerp(-.5,.5,fw),kf=gl?kc:1-Math.exp(-dt*(T<(CAM.snap||0)?10:fw>.3?2.6:8));camT.x+=(tx-camT.x)*kf;camT.y+=(ty-camT.y)*kc;camT.z+=(tz-camT.z)*kf}
if(!CAM.base)CAM.base=CAM.d0;CAM.base+=((S.loc==='village'?CAM.d0v:CAM.d0)-CAM.base)*kc;const dist=CAM.base*CAM.z;scene.fog.near=dist+30;scene.fog.far=dist+95;cam.position.set(camT.x+dist*Math.sin(CAM.az)*Math.cos(CAM.el),camT.y+dist*Math.sin(CAM.el),camT.z+dist*Math.cos(CAM.az)*Math.cos(CAM.el));cam.lookAt(camT);cam.position.y+=FEEL.nudge.x;
/* day */
sample(dayT);festEnv();const dm=1-.3*S.dim;hemi.color.copy(cur.hs);hemi.groundColor.copy(cur.hg);hemi.intensity=cur.hi*dm;key.color.copy(cur.key);key.intensity=cur.ki*dm;
skyC.copy(cur.sky).multiplyScalar(1-.18*S.dim);scene.fog.color.copy(skyC);cloudM.color.copy(cloudDay).lerp(cloudNight,cur.n);cloudM.emissive.copy(cloudM.color);
glowL.intensity=cur.n*.9;glowL.position.set(S.x,1.5,S.z+1.1);
stars.material.opacity=clamp((cur.n-.5)*2,0,1)*(1-.3*S.dim);const fF=sm(clamp((cur.n-.4)/.5,0,1));
ffs.forEach(f=>{const u=f.userData,a=T*(RM?.1:.25)+u.ph;f.visible=fF>.02;if(!f.visible)return;f.position.set(u.bx+Math.sin(a*1.3)*.7,u.by+Math.sin(a*2)*.25,u.bz+Math.cos(a)*.7);f.material.opacity=fF*(.35+.65*Math.pow(.5+.5*Math.sin(T*1.8+u.ph*3),2))});
clouds.forEach(c=>{c.position.x+=c.userData.sp*dt*(RM?.3:1);if(c.position.x>52)c.position.x=-52;c.position.y+=Math.sin(T*.4+c.userData.ph)*.0008});
/* keyboard move */
if(!S.menu&&!S.sit&&S.loc!=='bridge'&&!S.hop&&!S.path.length){const ux=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),uy=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);if(ux||uy){const s=Math.sin(CAM.az),c=Math.cos(CAM.az);let dx=-s*uy+c*ux,dz=-c*uy-s*ux;const l=Math.hypot(dx,dz);dx/=l;dz/=l;S.onArrive=null;hopTo(S.x+dx,S.z+dz,{step:1.1,dur:.34,h:.45});S.lastInput=T}}
/* hop state */
let hopY=0,airLean=0;
if(S.hop){const H=S.hop,t=T-H.t0;if(H.ph==='wind'){qs.t=-.26;if(t>=H.wind){H.ph='air';H.t0=T;S.q.v+=3*(RM?.5:1)}}
if(H.ph==='air'){const u=clamp((T-H.t0)/H.dur,0,1);S.x=lerp(H.fx,H.tx,u);S.z=lerp(H.fz,H.tz,u);hopY=H.h*4*u*(1-u);const dx=H.tx-H.fx,dz=H.tz-H.fz,l=Math.hypot(dx,dz)||1;airLean=-((dx*Math.cos(CAM.az)-dz*Math.sin(CAM.az))/l)*.2*Math.sin(u*PI);if(u>=1){land(H);hopY=0}}}
else if(S.path.length)startHop();
if(!S.hop&&S.hopStand){const u=(T-S.hopStand.t0)/S.hopStand.d;if(u>=1)S.hopStand=null;else hopY=S.hopStand.h*4*u*(1-u)}
const hopping=S.hop&&S.hop.ph==='air';
/* squash and stretch */
const qT=S.hop?(S.hop.ph==='wind'?-.26:hopping?.16*Math.sin(clamp((T-S.hop.t0)/S.hop.dur,0,1)*PI):0):(Math.sin(T*(S.asleep?1:1.7))*(S.asleep?.03:.018)+(T<S.petUntil?Math.sin(T*9)*.05:0)-(S.sit?.17:0)+(T<(S.windUntil||0)?-.24:0));
{const n=Math.ceil(dt/.008),h=dt/n,k=190,d=RM?16:10.5;for(let i=0;i<n;i++){S.q.v+=(k*(qT-S.q.x)-d*S.q.v)*h;S.q.x+=S.q.v*h}}
const sy=1+S.q.x,sxz=1/Math.sqrt(Math.max(.3,sy));sqG.scale.set(sxz,sy,sxz);
{const n=Math.ceil(dt/.008),h=dt/n,tg=airLean+Math.sin(T*.9)*.03+(T<S.petUntil?Math.sin(T*7)*.06:0)+(KING.gust||0)+aimLean();for(let i=0;i<n;i++){S.lean.v+=(120*(tg-S.lean.x)-9*S.lean.v)*h;S.lean.x+=S.lean.v*h}}
tiltG.rotation.z=S.lean.x+(S.rollA||0);tiltG.rotation.x=-clamp(CAM.el*.7,.3,.75);
{const tsc=S.x<HE?1:S.x>VX-VR?.55:lerp(1,.55,(S.x-HE)/(VX-VR-HE));S.sc+=(tsc-S.sc)*(1-Math.exp(-dt*8))}const lbst=S.lbst=clamp(28/(1.15*S.sc*Math.max(1,stage.clientHeight)/(2*CAM.base*CAM.z*.2867)),1,3);lumi.scale.setScalar(LS*S.sc*lbst);hopG.position.y=hopY;yawG.rotation.y=CAM.az;lumi.position.set(S.x,0,S.z);
gRing.position.set(S.x,.009,S.z);{const ap=CAM.base*CAM.z;gRing.scale.setScalar(clamp(ap/32,1,2.6)*1.5*S.sc);gRing.material.opacity=clamp((ap-34)/28,0,.75)*(1-.6*S.dim)}lShadow.position.x=S.x+.02;lShadow.position.z=S.z+.03;const sh=1-.35*clamp(hopY/.7,0,1);lShadow.scale.set(2.6*sh*S.sc*lbst,1.4*sh*S.sc*lbst,1);lShadow.material.opacity=.9*sh;
/* petting */
if(T<S.petUntil){flash('happy',.3);setPose('cheeks',.3);if(T>S.nextHeart){S.nextHeart=T+.14;spawn('heart',S.x+(Math.random()-.5)*1.1,1.2+Math.random()*.3,S.z+.3,{size:.4,vy:.75,vx:(Math.random()-.5)*.2,life:1.3,top:true});if(Math.random()<.3)sfx.giggle()}}
/* expression */
const ex=T<S.exprUntil?S.expr:S.asleep?'sleep':FS.mode==='focus'?'calm':'idle',tg=Object.assign({},D,EXPR[ex]),ke=1-Math.exp(-dt*12);for(const k in D)P[k]+=(tg[k]-P[k])*ke;
if(T>S.nextBlink){S.blinkT=T;S.nextBlink=T+3+Math.random()*3}
const bu=(T-S.blinkT)/.16,bl=bu>=0&&bu<1?1-Math.sin(bu*PI)*.95:1;
if(T-look.t>3){look.tx=0;look.ty=0}
look.x+=(look.tx-look.x)*(1-Math.exp(-dt*8));look.y+=(look.ty-look.y)*(1-Math.exp(-dt*8));
const aw=clamp(P.away,0,1),lx=lerp(look.x,P.lx,aw),ly=lerp(look.y,P.ly,aw),pv=1-clamp(P.aw,0,1);
eyes.forEach(E=>{const wk=E.s>0?clamp(P.wk||0,0,1):0,pe=pv*(1-wk);place(E.h,E.s*.31+lx*.07,.1+ly*.06+P.low,0);E.pill.scale.set(P.wide*pe+1e-4,P.wide*P.open*bl*pe+1e-4,1);E.arc.scale.setScalar(Math.max(P.aw,wk)+1e-4);E.arc.rotation.z=PI*(wk>P.aw?0:P.sr);E.arc.position.y=lerp(-.06,.08,wk>P.aw?0:P.sr)});
blush.forEach(B=>{place(B.h,B.s*.62+lx*.03,-.2,.03);B.m.material.opacity=clamp(P.blush,0,1)});
place(mouthH,lx*.04,-.3+P.low,.01);mouth.scale.set(.02+.05*Math.min(1,P.mouth*1.1),.012+.095*P.mouth,.03);mouth.visible=P.mouth>.03;
/* hands */
let pn=T<S.poseUntil?S.pose:FS.mode==='focus'?'hold':(S.hop||T<S.landT+.18)?'pop':'tuck';if(S.asleep)pn='tuck';
hands.forEach(H=>{const g=(HP[pn]||HP.tuck)(T-S.poseT0,H.sd),s=H.sp;s.x.tg=g.x;s.y.tg=g.y;s.z.tg=g.z;s.r.tg=g.rz;s.s.tg=g.s;for(const k in s)spr(s[k],dt);const sc=Math.max(0,s.s.x);H.g.visible=sc>.04;H.g.position.set(s.x.x,s.y.x,s.z.x+.18);H.g.rotation.z=s.r.x;H.g.scale.setScalar(sc)});
/* trees */
{const u=(T*.5)%1;rip.scale.set(1.3*u+.2,.92*u*1.15+.15,1);rip.material.opacity=.8*(1-u)*(RM?.4:1)}
trees.forEach(t=>{const u=T-t.t0;t.w.rotation.z=u<1.6?Math.sin(u*18)*.12*Math.exp(-u*3):0});
stage2(dt);festival(dt);
/* particles */
parts.forEach(p=>{if(!p.on)return;p.age+=dt;const u=p.age/p.life;if(u>=1){p.on=false;p.s.visible=false;return}p.vy-=p.g*dt;p.s.position.x+=p.vx*dt;p.s.position.y=Math.max(.02,p.s.position.y+p.vy*dt);p.s.position.z+=p.vz*dt;p.s.material.opacity=p.a*(1-u*u);const sc=p.size*(1+p.grow*p.age);p.s.scale.set(sc,sc,1)});
feet.forEach(f=>{if(!f.m.visible)return;const u=(T-f.t0)/5;if(u>=1){f.m.visible=false;return}f.m.material.opacity=.7*(1-u)});
{const u=(T-markT)/.6;if(u>=0&&u<1){mark.visible=true;mark.scale.setScalar(1+u*1.6);mark.material.opacity=.7*(1-u)}else mark.visible=false}
renderer.render(scene,cam)}
requestAnimationFrame(frame);
