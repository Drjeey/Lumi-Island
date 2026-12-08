/* ================= D4: rings, the ring course and wind streams (Dragon World, checkpoint 4) =================
   Twelve big soft rings loop around the Roost (the first is the golden arch). Only the next ring glows; fly through it for
   +15 energy and a sparkle. Missing one is fine: the next ring just lights up. Each ring teaches one thing with a one-line tip
   (with a "Skip tips" button that is remembered). Wind streams are visible columns of swirling air: inside them energy
   refills fast and you are lifted. No timer, nothing can fail. Design: design/dragon-world-design.md section 4. */
const RG={cur:0,prev:new THREE.Vector3(),have:0,on:0,ph:'',gt:0,tipT:0,rings:[],streams:[],t:0};
const rgPol=(deg,r,y)=>new THREE.Vector3(DWX+Math.cos(deg*PI/180)*r,y,Math.sin(deg*PI/180)*r);
const RG_P=[new THREE.Vector3(DWX+10.8,2.6,3),rgPol(15,34,10),rgPol(45,34,11),rgPol(75,34,12),rgPol(105,38,28),rgPol(135,36,8),rgPol(165,46,12),rgPol(195,52,13),rgPol(225,46,12),rgPol(255,40,22),rgPol(290,36,15),rgPol(325,30,10)];
const RG_R=[2.4,3.6,3.6,3.6,3.2,3.2,3.4,3.4,3.4,3.2,3,3.6],RG_N=RG_P.length;
const RG_NRM=RG_P.map((p,i)=>i===0?new THREE.Vector3(1,0,0):RG_P[Math.min(i+1,RG_N-1)].clone().sub(RG_P[i-1]).normalize());
const RG_TIPS=()=>[
 'Fly through the golden ring to start the ring course. Follow the arrow.',
 'Steer through the rings. Easy!','Nice. Keep steering.','One more easy one.',
 UXT?'This ring is high. Hold Flap to climb.':'This ring is high. Hold Space to climb.',
 UXT?'This one is low. Hold Dive to swoop down.':'This one is low. Hold C to swoop down.',
 UXT?'Hold Boost for speed.':'Hold Shift to boost.',
 'Boost uses energy. The ring on the left shows how much is left.',
 'Flying through rings refills energy.',
 'A wind stream! Fly in the swirl to refill energy and rise.',
 UXT?'Barrel roll! Tap Trick.':'Barrel roll! Press F.',
 'Last ring! Then tap Land to go home.'];
const RG_COL={lit:0xFF9A1F,wait:0xFFD39A,done:0x7ED9A0,miss:0xFFB0A0};
/* --- the rings --- */
const RGG=new THREE.Group();RGG.visible=false;scene.add(RGG);
{const tg=new THREE.TorusGeometry(1,.12,8,40),dg=new THREE.CircleGeometry(.96,28);
 RG_P.forEach((p,i)=>{const g=new THREE.Group();g.position.copy(p);g.lookAt(p.clone().add(RG_NRM[i]));g.scale.setScalar(RG_R[i]);
  const m=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({color:RG_COL.wait,transparent:true,opacity:.5,depthWrite:false}));g.add(m);
  const d=new THREE.Mesh(dg,new THREE.MeshBasicMaterial({color:0xFFC857,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));g.add(d);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFF9A1F,transparent:true,opacity:0,depthWrite:false}));s.scale.setScalar(3.4);g.add(s);
  RGG.add(g);RG.rings.push({g,m,d,s,st:'wait',pop:-9})})}
function rgSet(i,st){const r=RG.rings[i];r.st=st;r.m.material.color.setHex(RG_COL[st]);r.m.material.opacity=st==='lit'?1:st==='done'?.6:.6}
function rgReset(){RG.cur=0;RG.have=0;RG.rings.forEach((r,i)=>rgSet(i,i===0?'lit':'wait'))}
/* --- wind streams: a soft swirl of air, refills energy and lifts --- */
const RG_S=[rgPol(150,41,0),rgPol(255,40,0),rgPol(180,22,0),rgPol(50,24,0)];
const RG_SR=4.6;
{const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');
 for(let i=0;i<9;i++){const px=(i/9)*64+((i*13)%7),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');x.strokeStyle=g;x.lineWidth=3+(i%3);x.beginPath();x.moveTo(px,0);x.quadraticCurveTo(px+14,64,px+4,128);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);RG.tex=t;
 const cg=new THREE.CylinderGeometry(RG_SR,RG_SR*.92,70,20,1,true),cg2=new THREE.CylinderGeometry(RG_SR*.6,RG_SR*.55,70,16,1,true),rg=new THREE.TorusGeometry(1,.05,6,24);
 const m1=new THREE.MeshBasicMaterial({map:t,color:0x7FD8F0,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide}),m2=m1.clone();m2.opacity=.38;
 const mr=new THREE.MeshBasicMaterial({color:0x7FD8F0,transparent:true,opacity:.5,depthWrite:false});
 RG_S.forEach(p=>{const g=new THREE.Group();g.position.set(p.x,15,p.z);const a=new THREE.Mesh(cg,m1),b=new THREE.Mesh(cg2,m2);g.add(a,b);const rs=[];
  for(let k=0;k<6;k++){const r=new THREE.Mesh(rg,mr);r.rotation.x=PI/2;r.scale.setScalar(RG_SR*.85);g.add(r);rs.push(r)}RGG.add(g);RG.streams.push({g,a,b,rs,x:p.x,z:p.z})})}
/* --- guide, tips --- */
const rgGd=$('#dwGd'),rgGa=$('#dwGa'),rgGt=$('#dwGt'),rgTipT=$('#dwTipT');
$('#dwTipX').onclick=()=>{SV.dw.tips=1;save();flyTip.hidden=true};
function rgTip(i){if(SV.dw.tips||!FLY.on){flyTip.hidden=true;return}rgTipT.textContent=RG_TIPS()[i];flyTip.hidden=false;RG.tipT=T+8}
function rgPass(ok){const i=RG.cur,r=RG.rings[i],p=RG_P[i],n=FLY.n;
 if(ok){rgSet(i,'done');r.pop=T;flyEnergy(15);spawnBurst('sparkle',p,0xFFD36A,{n:8,size:.28});sfx.plink&&sfx.plink();flyBond(n,3)}
 else{rgSet(i,'miss');tag('So close! On to the next ring')}
 if(i===RG_N-1){rgDone(ok);return}
 RG.cur=i+1;rgSet(RG.cur,'lit');rgTip(RG.cur)}
function rgDone(ok){const n=FLY.n;card('Ring course complete!',RM?1.6:2.6);if(typeof payOnce==='function')payOnce('dwcourse',3);SV.dw.cd++;flyBond(n,30);save();
 spawnBurst('heart',new THREE.Vector3(FLY.x,FLY.y+1.6,FLY.z),0xFFFFFF,{n:8,size:.34});
 setTimeout(()=>{if(FLY.on){rgReset();if(!SV.dw.tips){rgTipT.textContent='Course done! Fly it again any time, or tap Land to go home.';flyTip.hidden=false;RG.tipT=T+6}}},1800)}
/* --- per frame (runs after the flight step) --- */
{const _fs=flyStep;flyStep=function(dt){_fs(dt);rgStep(dt)}}
function rgStep(dt){
 RGG.visible=DW.in;if(!DW.in)return;RG.t+=dt;const t=T;
 /* ring looks */
 RG.rings.forEach((r,i)=>{const lit=r.st==='lit',pu=RM?0:Math.sin(t*4)*.5+.5,pp=clamp((t-r.pop)/.6,0,1);
  r.g.scale.setScalar(RG_R[i]*(1+(lit?.05*pu:0)+(pp<1?.35*Math.sin(pp*PI):0)));r.d.material.opacity=lit?.2+.12*pu:0;r.s.material.opacity=lit?.4+.15*pu:0;r.s.visible=lit});
 /* streams */
 if(!RM){RG.tex.offset.y-=dt*.45;RG.streams.forEach((s,i)=>{s.b.rotation.y-=dt*1.4;s.a.rotation.y+=dt*.5;s.rs.forEach((r,k)=>{const u=((t*.16+k/6+i*.2)%1);r.position.y=-35+u*70;r.material.opacity=.5;r.scale.setScalar(RG_SR*(.8+.15*Math.sin(u*PI)))})})}
 /* course state follows the flight */
 const fl=!!FLY.on&&!!FLY.n;
 if(fl&&!RG.on){RG.on=1;RG.ph='';rgReset();RG.have=0;flyTip.hidden=true}
 if(!fl&&RG.on){RG.on=0;rgGd.hidden=true;flyTip.hidden=true;RG.have=0}
 if(!fl)return;
 if(FLY.ph==='fly'&&RG.ph!=='fly'){RG.ph='fly';rgTip(RG.cur)}
 if(!flyTip.hidden&&t>RG.tipT)flyTip.hidden=true;
 /* passing through the glowing ring: the dragon crosses its plane inside its radius */
 const P=FLY.tmp2.set(FLY.x,FLY.y+.9,FLY.z);
 if(FLY.ph==='fly'){
  if(RG.have){const c=RG_P[RG.cur],nn=RG_NRM[RG.cur],s0=(RG.prev.x-c.x)*nn.x+(RG.prev.y-c.y)*nn.y+(RG.prev.z-c.z)*nn.z,s1=(P.x-c.x)*nn.x+(P.y-c.y)*nn.y+(P.z-c.z)*nn.z;
   if(s0!==s1&&s0*s1<=0){const u=s0/(s0-s1),hx=RG.prev.x+(P.x-RG.prev.x)*u,hy=RG.prev.y+(P.y-RG.prev.y)*u,hz=RG.prev.z+(P.z-RG.prev.z)*u,d=Math.hypot(hx-c.x,hy-c.y,hz-c.z),R=RG_R[RG.cur];
    if(d<=R+1)rgPass(true);else if(d<R*3.2)rgPass(false)}}
  RG.prev.copy(P);RG.have=1;
  /* wind streams: refill and lift */
  for(const s of RG.streams){if(Math.hypot(FLY.x-s.x,FLY.z-s.z)<RG_SR+.4&&FLY.y>-12&&FLY.y<50){flyEnergy(DRAGON_CFG.regenStream*dt);FLY.y=Math.min(DRAGON_CFG.ceiling-4,FLY.y+5.5*dt);if(!RG.sTip||t-RG.sTip>14){RG.sTip=t;if(RG.cur!==9)tag('Wind stream! Energy refills')}}}}
 else RG.have=0;
 /* guide: arrow toward the next ring */
 if(t>RG.gt){RG.gt=t+.1;const rt=typeof RT!=='undefined'&&RT.sel>=0?RT.defs[RT.sel]:null,c=rt?rt.land:RG_P[RG.cur],dx=c.x-FLY.x,dz=c.z-FLY.z,dist=Math.hypot(dx,dz),rel=flyWrap(Math.atan2(dx,dz)-FLY.h),dy=c.y-FLY.y;
  rgGd.hidden=FLY.ph==='dismount'||FLY.ph==='mount';rgGa.style.transform='rotate('+(-rel).toFixed(2)+'rad)';
  rgGt.textContent=(rt?'To '+rt.n+' · about '+Math.max(1,Math.round(dist/(DRAGON_CFG.cruise*FLY.n.d.m.cruise)))+' s':'Ring '+(RG.cur+1)+' of '+RG_N+' · '+(dist<30?'near':'far'))+(dy>7?' ↑':dy<-7?' ↓':'')}}
window.ringDebug={RG,pass:ok=>rgPass(ok!==false),reset:rgReset,tp:i=>{const p=RG_P[i];FLY.x=p.x-RG_NRM[i].x*6;FLY.y=p.y-.9;FLY.z=p.z-RG_NRM[i].z*6;FLY.h=Math.atan2(RG_NRM[i].x,RG_NRM[i].z);FLY.ch=FLY.h;RG.have=0}};
