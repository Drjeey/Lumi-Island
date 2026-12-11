/* ================= A6: Frost King exchange (abilities hit boss objects, helper wisps, breath and beam clash) ================= */
const KFX={n:0,hint:0};
const KB={st:'idle',t:0,next:0,dx:0,dz:1,clash:false,done:false};
const breathM=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xBFE6FF,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));breathM.rotation.x=-PI/2;breathM.renderOrder=5;breathM.visible=false;scene.add(breathM);
const brGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xDFF4FF,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,opacity:0}));brGlow.visible=false;brGlow.renderOrder=26;scene.add(brGlow);
const kingLive=()=>KING.active&&!KING.cine&&S.loc==='village';
/* phase 3 warmth from abilities (the hold on the King still works as before) */
function kingWarmth(a){KING.p3=Math.min(1,KING.p3+a);KING.p3max=Math.max(KING.p3max,KING.p3);KING.sq.v-=2;spawnBurst('sparkle',wpos(KV.x,1.1*KV.k,KV.z).clone(),0xFFD9A0,{n:8,size:.2})}
/* an orb reaching boss objects; returns true if it was used up */
function bossProjHit(p){
 if(!kingLive())return false;const x=p.x-VX,z=p.z;
 for(const ic of KING.ics.slice()){if(Math.hypot(ic.x-x,ic.z-z)<p.r+.45){popIcicle(ic);return true}}
 if(KING.phase===2)for(const cr of KING.crys){if(cr.thawed)continue;if(Math.hypot(cr.x-x,cr.z-z)<p.r+.6){if(p.el==='warm')thawCrystal(cr);else if(T>KFX.hint){KFX.hint=T+4;tag('Warm first: a warm orb thaws crystals')}return true}}
 if(Math.hypot(KV.x-x,KV.z-z)<KV.k*1.2+p.r){if(KING.phase===3)kingWarmth(.03*(1+(p.big||0)));else{KING.sq.v-=2}return true}
 return false}
/* area effects: splash and boing pop icicles in range */
function bossArea(x,z,R){if(!kingLive())return;KING.ics.slice().forEach(ic=>{if(Math.hypot(ic.x-x,ic.z-z)<R+.3)popIcicle(ic)})}
/* the Warm Beam sweeping boss objects: thaws crystals, pops icicles, warms the King in phase 3 */
function bossBeam(ox,oz,dx,dz,len,w){
 if(!kingLive())return;const inLane=(px,pz,m)=>{const rx=px-ox,rz=pz-oz,t=rx*dx+rz*dz,pd=Math.abs(rx*dz-rz*dx);return t>0&&t<len&&pd<w/2+m};
 KING.ics.slice().forEach(ic=>{if(inLane(ic.x,ic.z,.35))popIcicle(ic)});
 if(KING.phase===2)KING.crys.forEach(cr=>{if(!cr.thawed&&inLane(cr.x,cr.z,.5))thawCrystal(cr)});
 if(KING.phase===3&&inLane(KV.x,KV.z,KV.k))kingWarmth(.02)}
/* phase 1: every fourth icicle comes with extras (a volley) */
function kingVolley(){KFX.n++;if(KFX.n%4===0){let k=0;while(KING.ics.length<3&&k<2){spawnIc();k++}}}
/* helper wisps in phase 2: calm one and it warms a crystal */
COMBAT.on('phase',d=>{
 if(d.n===2){const tk=KING.tok;FEST.q.push({t:T+1.4,fn:()=>{if(tk!==KING.tok||KING.phase!==2)return;for(let i=0;i<2;i++){spawnCreature('frost');const c=CRS[CRS.length-1];c.helper=true;c.dodgeCd=T+99}tag('Two frost wisps came to help. Calm one to warm a crystal.')}})}
 if(d.n===3)removeHelpers()});
COMBAT.on('settled',d=>{if(!d.c.helper||!KING.active||KING.phase!==2)return;const cr=KING.crys.find(q=>!q.thawed);if(cr){thawCrystal(cr);tag('The helper warmed a crystal')}});
function removeHelpers(){CRS.filter(c=>c.helper).forEach(c=>{if(c.state==='active'||c.state==='settling')removeCreature(c)})}
/* phase 3: the King's breath, and the ways to answer it (no health, nothing is lost) */
function endBreath(){KB.st='idle';breathM.visible=false;breathM.material.opacity=0;brGlow.visible=false;KB.next=T+10+Math.random()*4}
function resolveBreath(){
 KB.done=true;const mx=VX+KV.x,mz=KV.z,rx=S.x-mx,rz=S.z-mz,t=rx*KB.dx+rz*KB.dz,pd=Math.abs(rx*KB.dz-rz*KB.dx),inLane=t>0&&t<9&&pd<.85;
 let kind='hit';if(KB.clash||BEAM.on)kind='clash';else if(T<MV.rollUntil||T<MV.dashUntil)kind='dodge';else if(BR.on||T<BR.until)kind='counter';else if(!inLane)kind='side';
 const A={clash:.2,counter:.14,dodge:.1,side:.06,hit:0}[kind];
 const msg={clash:'Clash! The warmth wins',counter:'Counter! The breath bounces back',dodge:'Dodged the breath',side:'You slipped out of the way',hit:'Oops! No harm done'}[kind];tag(msg);
 if(kind==='hit'){let tx=S.x+KB.dx*.9,tz=S.z+KB.dz*.9;[tx,tz]=blocked(tx,tz);if(!S.kb&&!S.hop)S.kb={t0:T,fx:S.x,fz:S.z,tx,tz,d:.3};hopSmall();kick(-.5);flash('oops',.9)}
 else{kingWarmth(A);camNudge(-.08);if(kind==='clash'){ringFx((mx+S.x)/2,(mz+S.z)/2,0xFFE9A8,2,.5);spawnBurst('star',new THREE.Vector3((mx+S.x)/2,.9,(mz+S.z)/2),0xFFD36A,{n:14,size:.3});sfx.star()}else sfx.note();COMBAT.emit('breath',{kind})}
}
function kingStep(dt){
 if(!KING.active&&!KING.cine&&!SAN.active)removeHelpers();
 const ok=kingLive()&&KING.phase===3&&!KING.winning&&!KING.advancing;
 if(!ok){if(KB.st!=='idle')endBreath();KB.next=T+6;return}
 const mx=VX+KV.x,mz=KV.z;
 const aim=()=>{const dx=S.x-mx,dz=S.z-mz,l=Math.hypot(dx,dz)||1;KB.dx=dx/l;KB.dz=dz/l};
 if(KB.st==='idle'){if(T>KB.next){KB.st='charge';KB.t=T;KB.clash=false;KB.done=false;aim();tag(T<BUF.warm?'The King draws a breath. Hold Orb to meet it with a Warm Beam!':'The King draws a breath. Dodge, brace, or Warm then hold Orb')}return}
 const len=7,y=.35;
 if(KB.st==='charge'){const u=clamp((T-KB.t)/2.2,0,1);if(u<.8)aim();
  brGlow.visible=true;brGlow.position.set(mx,1.1*KV.k,mz+.9*KV.k);brGlow.scale.setScalar((.4+u*1.6)*KV.k*(RM?1:1+Math.sin(T*18)*.06));brGlow.material.opacity=.35+.5*u;
  breathM.visible=true;breathM.material.opacity=.1+.2*u;breathM.scale.set(.5+.3*u,len,1);breathM.position.set(mx+KB.dx*len/2,y,mz+KB.dz*len/2);breathM.rotation.z=Math.atan2(-KB.dx,-KB.dz);
  if(BEAM.on)KB.clash=true;
  if(u>=1){KB.st='breath';KB.t=T}return}
 if(KB.st==='breath'){const u=clamp((T-KB.t)/1.1,0,1);
  if(BEAM.on)KB.clash=true;
  breathM.material.opacity=.7*(u>.8?1-(u-.8)/.2:1);breathM.scale.set(.9,len,1);brGlow.material.opacity=.9*(1-u*.5);
  if(!RM)for(let i=0;i<2;i++){const t=Math.random()*len;spawn('sparkle',mx+KB.dx*t,y+.2,mz+KB.dz*t,{life:.4,size:.2,grow:-.3,a:.8,color:0xDFF4FF,vy:.3,top:true})}
  if(!KB.done&&T-KB.t>.25)resolveBreath();
  if(u>=1)endBreath()}
}

/* a clean slate when a fight starts: no leftover lanes, orbs, beams or charges from before */
function resetAbilityFx(){TL.forEach(l=>{l.visible=false});PJ.forEach(p=>{p.on=false;p.s.visible=false});BEAM.on=false;beamM.visible=false;SPL.on=false;splS.visible=false;CH.on=false;CH.down=false;chS.visible=false;BR.on=false;endBreath();KB.next=T+8}
COMBAT.on('phase',d=>{if(d.n===1)resetAbilityFx()});
