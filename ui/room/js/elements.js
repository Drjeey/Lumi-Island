/* ================= A5: elements, Warm Beam, Frost Splash, Boing Wave, enemy reactions ================= */
/* Cool or Warm (the existing buffs) now change the Orb: tap = tinted orb that is strong vs its weakness;
   hold = Frost Splash (Cool) or Warm Beam (Warm). Dash then Clap = Boing Wave. */
ABILITIES.beam  ={id:'beam',  name:'Warm Beam',   input:'Warm, then hold Orb',element:'warm',range:5.5,width:.6,dur:1.2,tick:.3,calm:1,weakCalm:2};
ABILITIES.splash={id:'splash',name:'Frost Splash',input:'Cool, then hold Orb',element:'cool',range:4.5,radius:1.5,dur:.55,calm:1,weakCalm:2};
ABILITIES.boing ={id:'boing', name:'Boing Wave',  input:'Dash, then Clap',    range:3.2,push:.9,window:.45,calm:1,weakCalm:2};
const elementNow=()=>T<BUF.warm?'warm':T<BUF.cool?'cool':null;
const BEAM={on:false,t0:0,dx:0,dz:1,tk:0,n:0},SPL={on:false,t0:0,fx:0,fz:0,tx:0,tz:0};
const beamM=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xFFA45C,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));beamM.rotation.x=-PI/2;beamM.renderOrder=5;beamM.visible=false;scene.add(beamM);
const splS=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xBFE0FF,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,opacity:.95}));splS.visible=false;splS.renderOrder=26;scene.add(splS);
/* shared shockwave rings */
const RGS=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.82,1,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));m.rotation.x=-PI/2;m.renderOrder=6;m.visible=false;scene.add(m);return{m,on:false,t0:0,R:1,d:.5}});
function ringFx(x,z,col,R,d){const r=RGS.find(q=>!q.on)||RGS[0];r.on=true;r.t0=T;r.R=R;r.d=d;r.m.material.color.setHex(col);r.m.position.set(x,.06,z);r.m.visible=true}
function aimDir(tg){let dx=-Math.sin(CAM.az),dz=-Math.cos(CAM.az);if(tg){dx=tg.x-S.x;dz=tg.z-S.z}const l=Math.hypot(dx,dz)||1;return[dx/l,dz/l]}
/* ----- Warm Beam: a sweeping amber ribbon that ticks calm into everything in the lane ----- */
function warmBeam(){
 const tg=nearestCreature(ABILITIES.beam.range+1),[dx,dz]=aimDir(tg);if(tg)aimAt(tg.x,tg.z,1.2);
 BEAM.on=true;BEAM.t0=T;BEAM.dx=dx;BEAM.dz=dz;BEAM.tk=0;BEAM.n=0;CH.cd=T+ABILITIES.beam.dur+.4;
 S.noNapUntil=T+60;kick(.6);camNudge(-.07);sfx.star();flash('happy',1.2)
}
/* ----- Frost Splash: a lobbed blue orb that bursts into a calming ring and leaves frost ----- */
function frostSplash(){
 const tg=nearestCreature(ABILITIES.splash.range+1),[dx,dz]=aimDir(tg),d=tg?Math.min(ABILITIES.splash.range,Math.hypot(tg.x-S.x,tg.z-S.z)):3;
 SPL.on=true;SPL.t0=T;SPL.fx=S.x;SPL.fz=S.z;SPL.tx=S.x+dx*d;SPL.tz=S.z+dz*d;[SPL.tx,SPL.tz]=blocked(SPL.tx,SPL.tz);CH.cd=T+ABILITIES.splash.dur+.5;splS.visible=true;
 if(tg)aimAt(tg.x,tg.z,.8);kick(.5);camNudge(-.04);sfx.pop()
}
function splashLand(){
 const A=ABILITIES.splash;ringFx(SPL.tx,SPL.tz,0xBFE0FF,A.radius,.5);spawnBurst('snow',new THREE.Vector3(SPL.tx,.3,SPL.tz),0xDFF4FF,{n:14,size:.18});
 for(let i=0;i<3;i++)frostPatch(SPL.tx+(Math.random()-.5)*1.6,SPL.tz+(Math.random()-.5)*1.6);
 bossArea(SPL.tx-VX,SPL.tz,A.radius);let n=0;CRS.forEach(c=>{if(c.state!=='active'||Math.hypot(c.x-SPL.tx,c.z-SPL.tz)>A.radius+c.row.size*.6)return;n++;const weak=c.row.weakness==='cool';applyCalm(c,weak?A.weakCalm:A.calm,{verb:'splash',weak});react(c,'cool',weak)});
 camNudge(-.05);COMBAT.emit('splash',{n})
}
/* ----- Boing Wave: dash then clap; pushes everything back, opens Gift Mimics ----- */
function boing(){
 const A=ABILITIES.boing;ringFx(S.x,S.z,0xFFE9A8,A.range,.45);ringFx(S.x,S.z,0xFFFFFF,A.range*.6,.3);
 windUp(.1);setPose('clap',.6);flash('happy',1);kick(-.5);camNudge(-.1);sfx.wave();tag('Boing!');bossArea(S.x-VX,S.z,A.range);let n=0;
 CRS.forEach(c=>{if(c.state!=='active')return;const dx=c.x-S.x,dz=c.z-S.z,d=Math.hypot(dx,dz);if(d>A.range+c.row.size*.5)return;n++;
  const k=(1-clamp(d/A.range,0,1))*A.push+.25,l=d||1;c.x+=dx/l*k;c.z+=dz/l*k;vclamp(c);
  if(c.b&&c.b.ph==='hid'){c.b.ph='up';c.b.t=T+3.2}
  if(c.row.behaviour==='rush'){c.b.ph='pause';c.b.t=T+1.1;c.hy=0;c.sqT=0}
  const weak=c.row.weakness==='clap';applyCalm(c,weak?A.weakCalm:A.calm,{verb:'boing',weak});react(c,null,weak)});
 COMBAT.emit('boing',{n});return n}
/* ----- enemy reactions ----- */
/* returns 'block' (orb stopped, no calm) or 'dodge' (creature slid aside, orb keeps flying) or null */
function intercept(c,p){
 if(c.row.behaviour==='wait'&&c.b&&c.b.ph==='hid'){c.b.ph='up';c.b.t=T+3.2;c.bounce=T;spawnBurst('sparkle',new THREE.Vector3(c.x,c.row.size,c.z),0xFFFFFF,{n:5,size:.14});tag('Clink! The lid pops open');return'block'}
 if(c.row.behaviour==='slide'&&T>(c.dodgeCd||0)){c.dodgeCd=T+6;c.x+=-p.dz*1.0;c.z+=p.dx*1.0;vclamp(c);c.exposedUntil=T+2.5;c.bounce=T;p.tg=null;tag('It slid aside! Hit it now');return'dodge'}
 return null}
function react(c,el,weak){c.rx={t:T,kind:c.row.behaviour==='rush'&&el==='cool'?'flare':c.row.behaviour==='slide'&&el==='warm'?'wobble':weak?'glow':'blip'}}
function elemStep(dt){
 /* beam */
 if(BEAM.on){
  const A=ABILITIES.beam,u=(T-BEAM.t0)/A.dur;
  if(u>=1){BEAM.on=false;beamM.visible=false;beamM.material.opacity=0}
  else{
   const k=S.sc*(S.lbst||1),len=A.range,y=.25+.4*k;setPose('reach',.2);S.noNapUntil=T+60;
   beamM.visible=true;beamM.scale.set(A.width*(.8+.2*Math.sin(T*30))*(1-.5*u*u),len,1);beamM.position.set(S.x+BEAM.dx*len/2,y,S.z+BEAM.dz*len/2);beamM.rotation.z=Math.atan2(-BEAM.dx,-BEAM.dz);
   beamM.material.opacity=(.55+(RM?0:.15*Math.sin(T*40)))*(u>.8?1-(u-.8)/.2:1);
   for(let i=0;i<(RM?1:3);i++){const t=Math.random()*len;spawn('sparkle',S.x+BEAM.dx*t+(Math.random()-.5)*.3,y+.1+Math.random()*.2,S.z+BEAM.dz*t+(Math.random()-.5)*.3,{life:.5,size:.2,grow:-.3,a:.8,color:0xFFB36A,vy:.4,top:true})}
   BEAM.tk-=dt;if(BEAM.tk<=0){BEAM.tk=A.tick;BEAM.n++;bossBeam(S.x-VX,S.z,BEAM.dx,BEAM.dz,len,A.width);CRS.forEach(c=>{if(c.state!=='active')return;const rx=c.x-S.x,rz=c.z-S.z,t=rx*BEAM.dx+rz*BEAM.dz,pd=Math.abs(rx*BEAM.dz-rz*BEAM.dx);
     if(t<0||t>len||pd>A.width/2+c.row.size*.8)return;const weak=c.row.weakness==='warm';
     if(weak||BEAM.n%2===0){applyCalm(c,weak?(BEAM.n%2?1:A.weakCalm):A.calm,{verb:'beam',weak,soft:true});react(c,'warm',weak)}})}
  }
 }
 /* splash arc */
 if(SPL.on){const u=clamp((T-SPL.t0)/ABILITIES.splash.dur,0,1);const x=lerp(SPL.fx,SPL.tx,u),z=lerp(SPL.fz,SPL.tz,u),y=.5+Math.sin(u*PI)*1.3;splS.position.set(x,y,z);splS.scale.setScalar(.55);
  if(!RM&&Math.random()<.6)spawn('glow',x,y,z,{life:.35,size:.3,grow:-.3,a:.6,color:0xBFE0FF,top:true});
  if(u>=1){SPL.on=false;splS.visible=false;splashLand()}}
 /* rings */
 RGS.forEach(r=>{if(!r.on)return;const u=(T-r.t0)/r.d;if(u>=1){r.on=false;r.m.visible=false;return}r.m.scale.setScalar(Math.max(.05,r.R*sm(u)));r.m.material.opacity=.7*(1-u)})
 /* reactions: a quick glow on top of the creature's own calm glow */
 CRS.forEach(c=>{const x=c.rx;if(!x||c.state!=='active'){if(x&&c.state!=='active')c.rx=null;return}const D=x.kind==='flare'?.9:x.kind==='wobble'?.8:x.kind==='glow'?.7:.4,u=(T-x.t)/D;
  if(u>=1){c.rx=null;return}
  const env=x.kind==='flare'?(u<.15?u/.15:1-(u-.15)/.85):Math.sin(u*PI);
  c.bm.emissiveIntensity+=env*(x.kind==='flare'?1.1:.6);
  if(x.kind==='wobble'&&!RM)c.q.v+=Math.sin(T*40)*.05})
}
