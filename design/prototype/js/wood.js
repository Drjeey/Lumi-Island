/* ================= Winter Wood (X4) =================
   A frosted pine grove on the east side of the home island, where winter has crept in from the village.
   Six little secrets to find (snow friend, fox, hollow log, frozen lantern, sleepy owl, silver bell).
   Each pays 2 stardust once. All six wake the Heart of the Wood (+10 stardust, Fox Ears for the wardrobe)
   and leave a cracked lantern glowing in the clearing: the gate for the secret boss (X5, not built yet). */
const WOODC={x:6.2,z:-3.2};
const WOOD_DEF=[
 {k:'snow',n:'Snow friend',dx:-.7,dz:.4,msg:'The snow lump sat up. It is a snow friend!'},
 {k:'fox',n:'Frost fox',dx:1.1,dz:-.9,msg:'A little frost fox peeked out of its den'},
 {k:'log',n:'Hollow log',dx:.9,dz:1.2,msg:'Something was hiding inside the hollow log'},
 {k:'lantern',n:'Frozen lantern',dx:-1.3,dz:-1.0,msg:'You warmed the frozen lantern'},
 {k:'owl',n:'Sleepy owl',dx:2.0,dz:.2,msg:'The owl opened one eye and hooted softly'},
 {k:'bell',n:'Silver bell',dx:-.2,dz:-1.8,msg:'The silver bell rang a quiet note'}];
const WOOD={f:[0,0,0,0,0,0],heart:0,o:[],snowT:0,gateGl:null};
(function(){let raw={};try{raw=JSON.parse(localStorage.getItem('lumiIsland')||'{}')||{}}catch(e){}const w=raw.wood||{};
WOOD.f=WOOD_DEF.map((_,i)=>w.f&&w.f[i]?1:0);WOOD.heart=w.heart?1:0;SV.wood={f:WOOD.f,heart:WOOD.heart}})();
const woodSave=()=>{SV.wood={f:WOOD.f,heart:WOOD.heart};save()};
const wdM2=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),wdB=(c)=>new THREE.MeshBasicMaterial({color:c});
const woodG=new THREE.Group();woodG.position.set(WOODC.x,0,WOODC.z);island.add(woodG);
/* snowy ground: two soft discs */
[[2.7,0xEAF2FB,.013],[2.15,0xF8FBFF,.016]].forEach(([r,c,y])=>{const d=new THREE.Mesh(new THREE.CircleGeometry(r,40),new THREE.MeshStandardMaterial({color:c,roughness:1}));d.rotation.x=-PI/2;d.position.y=y;woodG.add(d)});
/* pines (gap on the west side so Lumi can walk in) */
const wPineM=wdM2(0x4F8F78),pineSn=wdM2(0xF4F8FF,1),trkM=wdM2(0x7A5B4E);
function pine(x,z,s){const g=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,.3,8),trkM);t.position.y=.15;g.add(t);
[[.5,.28,.55],[.4,.62,.5],[.3,.94,.45]].forEach(([r,y,h])=>{const c=new THREE.Mesh(new THREE.ConeGeometry(r,h,14),wPineM);c.position.y=y+h/2-.05;const sn=new THREE.Mesh(new THREE.ConeGeometry(r*.8,h*.5,14),pineSn);sn.position.y=y+h*.72;g.add(c,sn)});
g.scale.setScalar(s);g.position.set(x,0,z);woodG.add(g);obst.push({x:WOODC.x+x,z:WOODC.z+z,r:.3*s})}
const pineList=[];for(let k=0;k<11;k++){const a=-PI*.62+k/10*PI*1.7*1.0+.2,r=2.35+((k*37)%5)*.08;if(Math.cos(a)<-.55)continue;const x=Math.cos(a)*r,z=Math.sin(a)*r;pineList.push([x,z]);pine(x,z,1+((k*13)%4)*.1)}
/* small helpers for the finds */
const wob=(g,k,m)=>{g.userData[k]=m;return m};
const WB={
snow(){const g=new THREE.Group(),pile=new THREE.Mesh(GSPH,pineSn);pile.scale.set(.32,.14,.3);pile.position.y=.07;g.add(pile);
const sm=new THREE.Group(),w=wdM2(0xFFFFFF,.9);[[.22,.18],[.16,.48],[.11,.7]].forEach(([r,y])=>{const b=new THREE.Mesh(GSPH,w);b.scale.setScalar(r);b.position.y=y;sm.add(b)});
const nose=new THREE.Mesh(new THREE.ConeGeometry(.025,.12,8),wdM2(0xFF9A3D));nose.rotation.x=PI/2;nose.position.set(0,.7,.12);sm.add(nose);
[-.04,.04].forEach(x=>{const e=new THREE.Mesh(GSPH,wdB(0x1C1C1E));e.scale.setScalar(.015);e.position.set(x,.73,.1);sm.add(e)});
const sc=new THREE.Mesh(new THREE.TorusGeometry(.1,.025,8,16),wdM2(0xD94B4B));sc.rotation.x=PI/2;sc.position.y=.56;sm.add(sc);sm.scale.setScalar(.001);g.add(sm);g.userData={pile,sm};return g},
fox(){const g=new THREE.Group(),o=wdM2(0xE8863A),w=wdM2(0xFFFFFF,.9),bd=new THREE.Mesh(GSPH,o);bd.scale.set(.2,.13,.12);bd.position.y=.13;const hd=new THREE.Mesh(GSPH,o);hd.scale.setScalar(.1);hd.position.set(.19,.24,0);
const ch=new THREE.Mesh(GSPH,w);ch.scale.set(.07,.06,.08);ch.position.set(.26,.2,0);
[-.05,.05].forEach(z=>{const e=new THREE.Mesh(GCONE,o);e.scale.set(.04,.1,.04);e.position.set(.17,.35,z);g.add(e)});
const tl=new THREE.Mesh(GSPH,o);tl.scale.set(.16,.07,.07);tl.position.set(-.26,.14,0);tl.rotation.z=.4;const tt=new THREE.Mesh(GSPH,w);tt.scale.setScalar(.06);tt.position.set(-.4,.19,0);
[.035,-.035].forEach(z=>{const e=new THREE.Mesh(GSPH,wdB(0x1C1C1E));e.scale.setScalar(.015);e.position.set(.27,.27,z*1.4);g.add(e)});
g.add(bd,hd,ch,tl,tt);g.rotation.y=-.5;const tr=new THREE.Group();for(let i=0;i<5;i++){const p=new THREE.Mesh(GSPH,wdM2(0x9FB3CC,1));p.scale.set(.05,.012,.035);p.position.set(-.5-i*.28,.015,(i%2?.08:-.08)-i*.05);tr.add(p)}
const out=new THREE.Group();out.add(g,tr);g.scale.setScalar(.001);out.userData={fx:g,tr};return out},
log(){const g=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.7,12),wdM2(0x8A5E4A));b.rotation.z=PI/2;b.position.y=.16;const e=new THREE.Mesh(new THREE.CircleGeometry(.12,12),wdM2(0x3E2A24));e.rotation.y=PI/2;e.position.set(.36,.16,0);
const sn=new THREE.Mesh(GSPH,pineSn);sn.scale.set(.34,.07,.14);sn.position.y=.33;g.add(b,e,sn);const sp=spk(0xFFE9A8,.7);sp.position.set(0,.55,0);g.add(sp);
const gift=new THREE.Mesh(GBOX,wdM2(0xFFB7C9,.7));gift.scale.set(.18,.15,.18);gift.position.y=.3;gift.visible=false;g.add(gift);g.userData={sp,gift};return g},
lantern(){const g=new THREE.Group(),p=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,.8,8),wdM2(0x6B6F8F));p.position.y=.4;const lm=new THREE.MeshStandardMaterial({color:0xBFD6F2,emissive:0xFFD27A,emissiveIntensity:0,roughness:.3}),gl=new THREE.Mesh(GSPH,lm);gl.scale.set(.1,.13,.1);gl.position.y=.88;
const cap=new THREE.Mesh(GCONE,pineSn);cap.scale.set(.14,.08,.14);cap.position.y=1.02;const sp=spk(0xFFD27A,1.2);sp.position.y=.88;sp.material.opacity=0;g.add(p,gl,cap,sp);g.userData={lm,sp};return g},
owl(){const g=new THREE.Group(),m=wdM2(0x9A7A62),bd=new THREE.Mesh(GSPH,m);bd.scale.set(.14,.18,.12);const w=wdM2(0xFFF4E8);const eyes=[-1,1].map(s=>{const e=new THREE.Mesh(GSPH,w);e.scale.set(.05,.05,.02);e.position.set(s*.06,.05,.1);const pu=new THREE.Mesh(GSPH,wdB(0x1C1C1E));pu.scale.set(.02,.02,.01);pu.position.set(s*.06,.05,.12);g.add(e,pu);return{e,pu}});
const bk=new THREE.Mesh(GCONE,wdM2(0xFFB04A));bk.scale.set(.025,.05,.025);bk.rotation.x=PI/2;bk.position.set(0,.0,.12);g.add(bd,bk);[-1,1].forEach(s=>{const t=new THREE.Mesh(GCONE,m);t.scale.set(.04,.08,.04);t.position.set(s*.08,.19,0);g.add(t)});
g.userData={eyes};eyes.forEach(o=>{o.e.scale.y=.006;o.pu.visible=false});return g},
bell(){const g=new THREE.Group(),p=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,.9,8),wdM2(0x7A5B4E));p.position.y=.45;const arm=new THREE.Mesh(GBOX,wdM2(0x7A5B4E));arm.scale.set(.4,.04,.04);arm.position.set(.18,.9,0);
const sw=new THREE.Group();const bl=new THREE.Mesh(new THREE.SphereGeometry(.1,14,10,0,PI*2,0,PI*.6),new THREE.MeshStandardMaterial({color:0xD8DEE8,metalness:.5,roughness:.3}));bl.position.y=-.08;sw.add(bl);sw.position.set(.34,.88,0);g.add(p,arm,sw);g.userData={sw};return g}};
WOOD_DEF.forEach((d,i)=>{d.o=WB[d.k]();d.o.position.set(d.dx,0,d.dz);woodG.add(d.o);d.i=i;d.wx=WOODC.x+d.dx;d.wz=WOODC.z+d.dz;d.t0=-9;
if(d.k==='owl'){const t=pineList.reduce((b,q)=>Math.hypot(q[0]-d.dx,q[1]-d.dz)<Math.hypot(b[0]-d.dx,b[1]-d.dz)?q:b);d.o.position.set(t[0]*.97,1.1,t[1]*.97);d.wx=WOODC.x+t[0];d.wz=WOODC.z+t[1]}
else obst.push({x:d.wx,z:d.wz,r:.22});
const ud=d.o.userData;if(WOOD.f[i])woodApply(d,1)});
/* the gate lantern appears when the Heart of the Wood has woken */
const gate=new THREE.Group();{const p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,.5,8),wdM2(0x6B6F8F));p.position.y=.25;const gm=new THREE.MeshStandardMaterial({color:0xC9B6FF,emissive:0x8B5CF6,emissiveIntensity:.9,roughness:.3}),gl=new THREE.Mesh(GSPH,gm);gl.scale.set(.16,.2,.16);gl.position.y=.62;const sp=spk(0xA78BFA,1.5);sp.position.y=.62;gate.add(p,gl,sp);gate.userData={sp,gl}}
gate.position.set(0,0,0);gate.visible=false;woodG.add(gate);WOOD.gate=gate;
/* what a found secret looks like (u = 0 to 1 pop animation, 1 = settled) */
function woodApply(d,u){const ud=d.o.userData,e=easeBack(Math.min(1,u));
if(d.k==='snow'){ud.sm.scale.setScalar(Math.max(.001,e));ud.pile.scale.set(.32*(1-.5*e),.14*(1-.6*e),.3*(1-.5*e))}
else if(d.k==='fox'){ud.fx.scale.setScalar(Math.max(.001,e*1.1));ud.tr.visible=true}
else if(d.k==='log'){ud.sp.material.opacity=0;ud.gift.visible=u<1;ud.gift.position.y=.3+Math.min(1,u)*.7;ud.gift.scale.setScalar(.2*(1-Math.min(1,u)*.5))}
else if(d.k==='lantern'){ud.lm.emissiveIntensity=u;ud.sp.material.opacity=.8*Math.min(1,u)}
else if(d.k==='owl'){ud.eyes.forEach(o=>{o.e.scale.y=.006+.044*Math.min(1,u);o.pu.visible=u>.3})}}
function woodFound(d){if(WOOD.f[d.i])return;WOOD.f[d.i]=1;d.t0=T;const n=WOOD.f.reduce((a,b)=>a+b,0);setPose('reach',1);flash('happy',1.5);kick(.5);hopSmall();
spawnBurst('sparkle',new THREE.Vector3(d.wx,.8,d.wz),0xFFE9A8,{n:12});sfx.star();payOnce('wd'+d.i,2);advBump('wood');tag('Wood secret '+n+'/6: '+d.n+' (+2 stardust)');renderJournal();
if(d.k==='owl'||d.k==='bell')sfx.bell();
if(n===6&&!WOOD.heart)setTimeout(woodHeart,1600);woodSave()}
function woodHeart(){if(WOOD.heart)return;WOOD.heart=1;woodSave();payOnce('wh0',10);setPose('cheerUp',2);flash('happy',2.4);kick(.8);hopSmall();
spawnBurst('star',new THREE.Vector3(WOODC.x,1,WOODC.z),0xA78BFA,{n:22,size:.35});sfx.bell();
if(!WDR.own.includes('fox')){WDR.own.push('fox');wdSave()}
tag('The Heart of the Wood woke! +10 stardust and Fox Ears');setTimeout(()=>tag('A cracked lantern glows in the clearing...'),2600);woodGate()}
function woodGate(){WOOD.gate.visible=!!WOOD.heart}
woodGate();
/* tap targets */
const _fTwd=fTargets;fTargets=function(){const o=_fTwd();WOOD_DEF.forEach(d=>{if(WOOD.f[d.i])return;const h=d.k==='owl'?1.1:.35;o.push({p:new THREE.Vector3(d.wx,h,d.wz),loc:'home',sz:.9,fn:()=>goFor('home',d.wx,d.wz+(d.k==='owl'?1.1:.95),()=>woodFound(d))})});return o};
/* animation and falling snow */
function woodStep(dt){if(S.loc!=='home')return;const near=Math.hypot(S.x-WOODC.x,S.z-WOODC.z)<5;
WOOD_DEF.forEach(d=>{const u=WOOD.f[d.i]?Math.min(1,(T-d.t0)/(d.k==='log'?1.2:.7)):0;if(WOOD.f[d.i]&&u<1&&d.t0>0)woodApply(d,u);else if(WOOD.f[d.i]&&d.t0<0&&!d.set){d.set=1;woodApply(d,1)}
const ud=d.o.userData;
if(!WOOD.f[d.i]){if(d.k==='log')ud.sp.material.opacity=.3+.3*Math.sin(T*2.2)}
else if(d.k==='bell'){ud.sw.rotation.z=Math.sin(T*2.4)*.18*(near?1:.3)}
else if(d.k==='owl'&&near){const tw=Math.sin(T*.7);d.o.rotation.y=tw>.9?.5*(tw-.9)*10:0}
else if(d.k==='fox'){ud.fx.rotation.y=-.5+Math.sin(T*1.1)*.12}
else if(d.k==='snow'){ud.sm.rotation.z=Math.sin(T*1.3)*.04}});
if(WOOD.gate.visible){const gu=WOOD.gate.userData;gu.sp.material.opacity=.5+.3*Math.sin(T*2);gu.gl.material.emissiveIntensity=.8+.3*Math.sin(T*2)}
if(near&&T>WOOD.snowT){WOOD.snowT=T+(RM?.8:.3);const a=Math.random()*PI*2,r=Math.sqrt(Math.random())*2.6;spawn('glow',WOODC.x+Math.cos(a)*r,2.4,WOODC.z+Math.sin(a)*r,{vy:-.5,life:3.5,size:.1,a:.8,color:0xFFFFFF,top:false})}}
/* journal line */
const _rjW=renderJournal;renderJournal=function(){_rjW();const n=WOOD.f.reduce((a,b)=>a+b,0);$('#jList').insertAdjacentHTML('afterbegin','<div class="je" style="grid-template-columns:1fr"><div><b>Winter Wood</b><small>'+n+'/6 secrets'+(WOOD.heart?' · Heart woken':'')+'</small></div></div>')};
renderJournal();
