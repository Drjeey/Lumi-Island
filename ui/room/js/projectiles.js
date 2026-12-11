/* ================= A3: charge, release and projectiles (Glow Pop, Charged Orb) ================= */
ABILITIES.glow={id:'glow',name:'Glow Pop',input:'tap Orb or F',range:9,calm:1,weakBonus:0,charge:0,cd:.35,element:null,fx:'sparkle',speed:7.5,radius:.45};
ABILITIES.orb ={id:'orb', name:'Charged Orb',input:'hold Orb or F',range:9,calm:[1,2,3],weakBonus:0,charge:2,cd:.6,element:null,fx:'sparkle',speed:6,radius:[.45,.65,.9],chargeTimes:[.55,1.3],maxCharge:2.2};
const PMAX=8,PJ=[],CH={on:false,t:0,lvl:0,cd:0,down:false,tapQ:0};
const PCOL=[0xFFE9A8,0xFFD36A,0xFFF3D0];
for(let i=0;i<PMAX;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:PCOL[0],transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,opacity:.95}));s.visible=false;s.renderOrder=26;scene.add(s);PJ.push({on:false,s,x:0,y:0,z:0,dx:0,dz:1,sp:6,r:.45,lvl:0,age:0,tg:null,tr:0})}
const chS=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:PCOL[0],transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,opacity:0}));chS.visible=false;chS.renderOrder=27;scene.add(chS);
const orbCalm=l=>ABILITIES.orb.calm[l],orbR=l=>ABILITIES.orb.radius[l];
function nearestCreature(maxD){let b=null,bd=maxD;CRS.forEach(c=>{if(c.state!=='active')return;const d=Math.hypot(c.x-S.x,c.z-S.z);if(d<bd){bd=d;b=c}});return b}
function orbOrigin(){const k=S.sc*(S.lbst||1);return[S.x,.2+.45*k,S.z]}
function startCharge(){
 if(CH.on||S.loc!=='village'||S.sit||S.menu||S.loc==='bridge')return;
 CH.down=true;
 if(T<CH.cd)return;   /* still recovering: projStep starts the charge the moment it ends (input buffer) */
 wake();S.noNapUntil=T+60;CH.on=true;CH.t=0;CH.lvl=0;chS.visible=true
}
function endCharge(cancel){
 if(!CH.on){if(CH.down&&!cancel){CH.down=false;CH.tapQ=T+.4}else CH.down=false;return}   /* released while recovering: buffer it as a tap */
 CH.on=false;CH.down=false;chS.visible=false;chS.material.opacity=0;
 if(cancel)return;
 fireOrb(CH.t<.2?-1:CH.lvl)
}
/* lvl -1 is the quick Glow Pop; 0..2 are the charged sizes */
function fireOrb(lvl){
 const el=elementNow();if(el){BUF[el]=0;if(lvl>=1){CH.cd=T+.6;setPose('reach',.55);return el==='warm'?warmBeam():frostSplash()}}
 if(lvl===1&&!el){const pts=chainPoints();if(pts.length>=2)return sparkChain(pts)}
 const A=lvl<0?ABILITIES.glow:ABILITIES.orb,li=Math.max(0,lvl),tg=nearestCreature(A.range);
 let dx=-Math.sin(CAM.az),dz=-Math.cos(CAM.az);if(tg){dx=tg.x-S.x;dz=tg.z-S.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;aimAt(tg.x,tg.z,.6)}
 const p=PJ.find(q=>!q.on)||PJ.reduce((a,c)=>c.age>a.age?c:a);const o=orbOrigin();
 p.on=true;p.age=0;p.tr=0;p.x=o[0]+dx*.4;p.y=o[1];p.z=o[2]+dz*.4;p.dx=dx;p.dz=dz;p.lvl=lvl<0?0:li;p.big=lvl<0?0:li+1;p.sp=A.speed;p.r=lvl<0?A.radius:orbR(li);p.calm=lvl<0?A.calm:orbCalm(li);p.tg=tg;p.el=el;
 p.s.material.color.setHex(PCOL[p.big?Math.min(2,p.big-1):0]);p.s.visible=true;if(p.el)p.s.material.color.setHex(p.el==='warm'?0xFFA45C:0xBFE0FF);
 CH.cd=T+A.cd;setPose('reach',.55);kick(.5+.2*li);camNudge(-.03*(1+li));sfx.pop();
 spawnBurst('sparkle',new THREE.Vector3(p.x,p.y,p.z),PCOL[1],{n:6+li*3,size:.18})
}
function killProj(p,soft){p.on=false;p.s.visible=false;if(soft)spawnBurst('sparkle',new THREE.Vector3(p.x,p.y,p.z),0xFFF3D0,{n:5,size:.16})}
function projStep(dt){
 /* input buffer: a press or tap made during recovery fires as soon as the cooldown ends */
 if(!CH.on&&T>=CH.cd){if(CH.down)startCharge();else if(T<CH.tapQ){CH.tapQ=0;fireOrb(-1)}}
 /* charge */
 if(CH.on){
  if(S.loc!=='village'||S.asleep||S.menu){endCharge(true)}
  else{
   CH.t+=dt;const A=ABILITIES.orb,ct=A.chargeTimes;
   const nl=CH.t>=ct[1]?2:CH.t>=ct[0]?1:0;
   if(nl>CH.lvl){CH.lvl=nl;sfx.charge(nl);kick(-.25);spawnBurst('star',new THREE.Vector3(S.x,.2+.55*S.sc,S.z),PCOL[nl],{n:8,size:.22});flash('happy',.5)}
   S.windUntil=T+.12;S.noNapUntil=T+60;
   const g=clamp(CH.t/A.maxCharge,0,1),pulse=RM?1:1+Math.sin(T*14)*.08*(1+CH.lvl),o=orbOrigin();
   chS.position.set(o[0],o[1]+.1*S.sc,o[2]);chS.scale.setScalar((.3+g*1.1)*pulse*Math.max(.7,S.sc*(S.lbst||1)));chS.material.opacity=.55+.4*g;chS.material.color.setHex(PCOL[Math.min(2,CH.lvl)]);
   if(CH.t>=A.maxCharge)endCharge(false)   /* overcharge simply releases at full size */
  }
 }
 /* projectiles */
 PJ.forEach(p=>{
  if(!p.on)return;p.age+=dt;
  if(p.tg&&p.tg.state==='active'){const tx=p.tg.x-p.x,tz=p.tg.z-p.z,l=Math.hypot(tx,tz)||1,k=1-Math.exp(-dt*3);p.dx+=(tx/l-p.dx)*k;p.dz+=(tz/l-p.dz)*k;const n=Math.hypot(p.dx,p.dz)||1;p.dx/=n;p.dz/=n}
  p.x+=p.dx*p.sp*dt;p.z+=p.dz*p.sp*dt;
  p.s.position.set(p.x,p.y+Math.sin(p.age*10)*.03,p.z);p.s.scale.setScalar((.35+.2*(p.big||0))*(RM?1:1+Math.sin(p.age*18)*.1));
  p.tr-=dt;if(p.tr<=0){p.tr=RM?.12:.045;spawn('glow',p.x,p.y,p.z,{life:.4,size:.3+.15*(p.big||0),grow:-.3,a:.55,color:PCOL[p.big?Math.min(2,p.big-1):0],top:true})}
  if(bossProjHit(p)){killProj(p,false);return}
  /* creatures: world-space circle test */
  if(S.loc==='village'){for(const c of CRS){if(c.state!=='active')continue;if(Math.hypot(c.x-p.x,c.z-p.z)<c.row.size*.9+p.r){
    {const ic=intercept(c,p);if(ic==='dodge')return;if(ic==='block'){killProj(p,false);return}
    const weak=(!!p.el&&c.row.weakness===p.el)||T<(c.exposedUntil||0);applyCalm(c,Math.min(p.calm+(weak?1:0),c.row.calm),{verb:'orb',weak});c.bounce=T;react(c,p.el,weak)}
    if(c.b&&c.b.ph==='hid'){c.b.ph='up';c.b.t=T+3.2}
    spawnBurst(p.big>1?'star':'sparkle',new THREE.Vector3(c.x,c.row.size*1.1,c.z),PCOL[1],{n:8+p.big*3,size:.22});
    killProj(p,false);return}}}
  /* props and edge: a soft fizzle, never damage */
  for(const o of obst){if((o.loc||'home')!==S.loc)continue;if(Math.hypot(p.x-o.x,p.z-o.z)<o.r*.9){killProj(p,true);return}}
  const cx=S.loc==='village'?VX:0,R=S.loc==='village'?2.05*VS:5*HS;if(Math.hypot(p.x-cx,p.z)>R+.5||p.age>1.8)killProj(p,true)
 })
}
/* input: Orb button (tap or hold) and F key (tap or hold) */
(()=>{const b=$('#vOrb');if(!b)return;
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture&&b.setPointerCapture(e.pointerId);startCharge()});
 ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>endCharge(false)));
 b.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();startCharge()}});b.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')endCharge(false)});
 addEventListener('keydown',e=>{if((e.key==='f'||e.key==='F')&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!(e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)))startCharge()});
 addEventListener('keyup',e=>{if(e.key==='f'||e.key==='F')endCharge(false)})})();
