/* ================= A4: dash-hop, tuck-roll, brace and counter, telegraph lanes ================= */
ABILITIES.dash ={id:'dash', name:'Dash-hop',input:'Dash button or Shift',range:2.6,calm:1,cd:.9,dur:.26,inv:.3};
ABILITIES.roll ={id:'roll', name:'Tuck-roll',input:'Dash button or Shift when a rush is coming',range:1.5,calm:1,cd:.9,dur:.34,inv:.5};
ABILITIES.brace={id:'brace',name:'Brace',input:'hold Brace or B',range:0,calm:[1,2],cd:.8,max:1.2,perfect:.35};
const MV={cd:0,rollUntil:0,dashUntil:0,hit:new Set(),spinT0:-9,tr:0},BR={on:false,t0:0,until:0,cd:0};
S.rollA=0;
/* ----- telegraph lanes: a soft strip on the ground before a rush lands ----- */
const TL=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xFFB35A,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-PI/2;m.renderOrder=3;m.visible=false;scene.add(m);return m});
function teleStep(){
 TL.forEach(l=>{l.visible=false});let li=0;   /* hide all each frame, so a removed creature can never leave a lane behind */
 CRS.forEach(c=>{const b=c.b;
  if(c.state==='active'&&c.row.behaviour==='rush'&&b&&b.ph==='wind'&&S.loc==='village'&&li<TL.length){const L=TL[li++];
   const len=1.6,u=clamp(1-(b.t-T)/ABILITIES.rushWind,0,1);
   L.visible=true;L.material.color.setHex(ELEM[c.row.element].spark);L.material.opacity=.18+.4*u;
   L.scale.set(c.row.size*1.8+.2*u,len,1);L.position.set(c.x+b.dx*len/2,.05,c.z+b.dz*len/2);L.rotation.z=Math.atan2(-b.dx,-b.dz)}})
}
ABILITIES.rushWind=.45;
/* ----- movement impulses reuse the knockback lerp (S.kb), so collisions and edges keep working ----- */
function moveImpulse(dx,dz,dist,dur){const l=Math.hypot(dx,dz)||1;let tx=S.x+dx/l*dist*Math.max(.6,S.sc),tz=S.z+dz/l*dist*Math.max(.6,S.sc);[tx,tz]=blocked(tx,tz);S.kb={t0:T,fx:S.x,fz:S.z,tx,tz,d:dur};S.hop=null;S.path.length=0;S.chainT=0}
function threat(){let best=null,bd=3.4;CRS.forEach(c=>{if(c.state!=='active'||c.row.behaviour!=='rush'||!c.b)return;if(c.b.ph!=='wind'&&c.b.ph!=='dash')return;const d=Math.hypot(c.x-S.x,c.z-S.z);if(d<bd){bd=d;best=c}});return best}
function dashOrRoll(){
 if(T<MV.cd||S.menu||S.sit||S.loc==='bridge')return;wake();S.noNapUntil=T+60;
 const th=S.loc==='village'?threat():null;
 if(th){ /* tuck-roll: sideways, out of the lane */
  const px=-th.b.dz,pz=th.b.dx,side=((S.x-th.x)*px+(S.z-th.z)*pz)>=0?1:-1;
  moveImpulse(px*side,pz*side,ABILITIES.roll.range,ABILITIES.roll.dur);
  MV.rollUntil=T+ABILITIES.roll.inv;MV.spinT0=T;MV.cd=T+ABILITIES.roll.cd;setPose('tuck',.4);kick(.4);flash('happy',.6);sfx.plink()
 }else{ /* dash-hop: forward toward the nearest creature or up-screen */
  const tg=S.loc==='village'?nearestCreature(6):null;let dx=-Math.sin(CAM.az),dz=-Math.cos(CAM.az);if(tg){dx=tg.x-S.x;dz=tg.z-S.z}
  moveImpulse(dx,dz,ABILITIES.dash.range,ABILITIES.dash.dur);
  MV.dashUntil=T+ABILITIES.dash.dur;MV.hit.clear();MV.cd=T+ABILITIES.dash.cd;setPose('reach',.3);kick(.9);camNudge(-.04);sfx.pop();
  spawnBurst('sparkle',new THREE.Vector3(S.x,.3,S.z),0xFFF3D0,{n:6,size:.16})
 }
}
/* ----- brace ----- */
function startBrace(){if(BR.on||T<BR.cd||S.loc!=='village'||S.menu||S.sit)return;wake();S.noNapUntil=T+60;BR.on=true;BR.t0=T;setPose('cradle',ABILITIES.brace.max);kick(-.3);sfx.plink()}
function endBrace(){if(!BR.on)return;BR.on=false;BR.cd=T+ABILITIES.brace.cd;BR.until=T+.12;S.poseUntil=T}
/* a creature rush reaching Lumi asks here first; true means it was handled and no bump happens */
function moveShield(c,b){
 const d=Math.hypot(S.x-c.x,S.z-c.z);if(d>=c.row.size+.38*Math.max(.6,S.sc)+.05+(T<MV.rollUntil?.25:0))return false;
 if(T<MV.rollUntil||T<MV.dashUntil){ /* tuck-roll slips past; dash-hop is a safe pass-through */
  if(T<MV.rollUntil&&!b.dodged){b.dodged=true;CR.bumps=0;applyCalm(c,ABILITIES.roll.calm,{verb:'dodge'});tag('Nice dodge!');COMBAT.emit('dodge',{c})}
  return true}
 if(BR.on||T<BR.until){ /* counter: bounce it back and give calm */
  const perfect=T-BR.t0<ABILITIES.brace.perfect,n=ABILITIES.brace.calm[perfect?1:0];
  CR.bumps=0;b.ph='pause';b.t=T+1.4;c.hy=0;c.sqT=0;c.bounce=T;
  c.x-=b.dx*.5;c.z-=b.dz*.5;vclamp(c);
  applyCalm(c,n,{verb:'brace',weak:perfect});tag(perfect?'Perfect counter!':'Counter!');kick(.5);COMBAT.emit('counter',{c,perfect});BR.until=0;return true}
 return false}
function moveStep(dt){
 teleStep();
 /* spin during the roll */
 const ru=clamp((T-MV.spinT0)/ABILITIES.roll.dur,0,1);S.rollA=(RM||T-MV.spinT0>ABILITIES.roll.dur)?0:sm(ru)*PI*2;
 /* tuck-roll: slipping past a rush in its dash earns the dodge reward (it does not need to touch Lumi) */
 if(T<MV.rollUntil)CRS.forEach(c=>{const b=c.b;if(c.state==='active'&&c.row.behaviour==='rush'&&b&&b.ph==='dash'&&!b.dodged&&Math.hypot(c.x-S.x,c.z-S.z)<c.row.size+1.3){b.dodged=true;CR.bumps=0;applyCalm(c,ABILITIES.roll.calm,{verb:'dodge'});tag('Nice dodge!');COMBAT.emit('dodge',{c})}})
 /* dash-hop: ribbon trail and pass-through calm */
 if(T<MV.dashUntil){
  MV.tr-=dt;if(MV.tr<=0){MV.tr=RM?.08:.025;spawn('glow',S.x,.25+.3*S.sc,S.z,{life:.45,size:.5,grow:-.5,a:.7,color:0xFFF3D0,top:true})}
  CRS.forEach(c=>{if(c.state!=='active'||MV.hit.has(c))return;if(Math.hypot(c.x-S.x,c.z-S.z)<c.row.size+.5){MV.hit.add(c);applyCalm(c,ABILITIES.dash.calm,{verb:'dash'});c.bounce=T}})}
 /* brace timeout */
 if(BR.on){S.windUntil=T+.1;if(T-BR.t0>ABILITIES.brace.max||S.loc!=='village')endBrace()}
}
/* input */
(()=>{const d=$('#vDash'),b=$('#vBrace');if(!d||!b)return;
 d.addEventListener('pointerdown',e=>{e.preventDefault();dashOrRoll()});
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture&&b.setPointerCapture(e.pointerId);startBrace()});
 ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,endBrace));
 [d,b].forEach(x=>x.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();x===d?dashOrRoll():startBrace()}}));b.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')endBrace()});
 addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||(e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)))return;if(e.key==='Shift')dashOrRoll();else if(e.key==='b'||e.key==='B')startBrace()});
 addEventListener('keyup',e=>{if(e.key==='b'||e.key==='B')endBrace()})})();
