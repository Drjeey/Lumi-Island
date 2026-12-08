/* ================= W4: Pond Planet =================
   A smaller, quieter planet in a low-poly pastel style: a wooden cabin, a lily-pad pond with stepping stones across it,
   a fenced pen of sheep, pine trees all the way round (some hang underneath) and a few floating rocks. It shows off
   Lumi's friendship and play side: pet, squish and play, feed the sheep, and sit by the pond while a bond meter fills.
   Nothing ever goes down and nothing can fail. Walking uses the same "Lumi stays on top, the planet turns beneath her"
   trick as the Little Planet (see planet.js), so taps, pad, hops and camera all behave as everywhere else.
   The pond is the one place you cannot step: it gently pushes you back, except along the stepping stones.
   Reduced motion keeps the sheep, rocks, smoke and spin still. */
const PPX=-290,PPR=5,PPG=new THREE.Group();PPG.position.set(PPX,-PPR,0);PPG.visible=false;scene.add(PPG);
SV.pp=Object.assign({bond:0,fed:0,play:0,v:0,best:0},RAW_SAVE.pp&&typeof RAW_SAVE.pp==='object'?RAW_SAVE.pp:{});
const PP={in:false,busy:false,q:new THREE.Quaternion(),go:null,vt:0,w:0,globe:false,solids:[],sheep:[],rocks:[],bt:0,st:0,smoke:0,pond:null,stones:[]};
const ppV=(la,lo)=>new THREE.Vector3(Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo));
function ppPut(o,c,yaw,lift){o.position.copy(c).multiplyScalar(PPR+(lift||0));o.quaternion.setFromUnitVectors(_py,c);_pq2.setFromAxisAngle(_py,yaw||0);o.quaternion.multiply(_pq2);PPG.add(o);return o}
function ppMat(c,yaw,lift,sx,sy,sz){_pq1.setFromUnitVectors(_py,c);_pq2.setFromAxisAngle(_py,yaw);_pq1.multiply(_pq2);_pv.copy(c).multiplyScalar(PPR+lift);_pm.compose(_pv,_pq1,_pvs.set(sx,sy,sz));return _pm}
/* a point at angle a from c, heading towards t */
function ppStep(c,t,a){const d=t.clone().addScaledVector(c,-t.dot(c)).normalize();return c.clone().multiplyScalar(Math.cos(a)).addScaledVector(d,Math.sin(a)).normalize()}
_pseed=21;
const PPS={start:ppV(0,0),cabin:ppV(.08,-.85),pond:ppV(.05,.75),pen:ppV(-.1,2.3)};PP.pond=PPS.pond;const PP_RP=1.7;
/* the ball: soft low-poly facets */
{const g=new THREE.IcosahedronGeometry(PPR,4),ps=g.attributes.position,col=new Float32Array(ps.count*3),A=new THREE.Color(0x9ADB8A),B=new THREE.Color(0xB9E39A),C=new THREE.Color(0x86CF9E),W=new THREE.Color(0xEAF6FF),c=new THREE.Color(),f=new THREE.Vector3();
 for(let i=0;i<ps.count;i+=3){f.set(0,0,0);for(let k=0;k<3;k++)f.add(new THREE.Vector3(ps.getX(i+k),ps.getY(i+k),ps.getZ(i+k)));f.divideScalar(3).normalize();const s=Math.sin(f.x*5+1)*Math.sin(f.y*4+2)*Math.sin(f.z*5.5),j=((i*2654435761)>>>0)/4294967296*.12;c.copy(A).lerp(B,clamp(s*1.6+.5+j,0,1)).lerp(C,clamp(Math.sin(f.x*8)*Math.sin(f.z*7)*1.2,0,.5));c.lerp(W,sm(clamp((Math.abs(f.y)-.8)/.1,0,1)));for(let k=0;k<3;k++){col[(i+k)*3]=c.r;col[(i+k)*3+1]=c.g;col[(i+k)*3+2]=c.b}}
 g.setAttribute('color',new THREE.BufferAttribute(col,3));PPG.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true})))}
/* the pond: a water cap on the ball, lily pads and stepping stones */
{const cap=new THREE.Mesh(new THREE.SphereGeometry(PPR+.025,40,10,0,PI*2,0,PP_RP/PPR),new THREE.MeshStandardMaterial({color:0x6FCFE0,roughness:.25}));cap.quaternion.setFromUnitVectors(_py,PPS.pond);PPG.add(cap);
 const rim=new THREE.Mesh(new THREE.SphereGeometry(PPR+.02,40,4,0,PI*2,PP_RP/PPR,.07),new THREE.MeshStandardMaterial({color:0xE8D5A8,roughness:.95}));rim.quaternion.setFromUnitVectors(_py,PPS.pond);PPG.add(rim);
 const dir=ppV(.05,.75+.2),yy=(a,b)=>0;
 for(let k=0;k<5;k++){const c=ppStep(PPS.pond,ppV(.05,1.9),(k-2)*(.95/PPR));const s=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,.14,9),mat(0xB8B2C4,.9));ppPut(s,c,k*.8,.0);PP.stones.push(c)}
 const pads=[[.5,.5],[-.5,-.6],[.8,-.4],[-.7,.7],[.1,-1.0],[.2,1.0]];pads.forEach((p,i)=>{const c=ppStep(PPS.pond,ppV(.05+p[0]*.1,.75+p[1]*.1+(i%2?.5:-.5)),Math.hypot(p[0],p[1])*.9/PPR);const l=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.03,12),mat(0x5FBF7A,.8));ppPut(l,c,i,.04);if(i%2===0){const f=new THREE.Mesh(GSPH,mat(0xFF9FC4,.7));f.scale.setScalar(.1);f.position.set(0,.07,0);l.add(f)}})}
/* the cabin */
{const g=new THREE.Group(),b=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(GBOX,mat(c,.85));m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m};b(1.6,.95,1.2,0xC98A5E,0,.48,0);
 for(let i=0;i<4;i++)b(1.62,.04,1.22,0xA9703F,0,.18+i*.22,0);
 const r=new THREE.Mesh(new THREE.ConeGeometry(1,.8,4),mat(0x7A4B3A,.8));r.scale.set(1.25,1,.95);r.rotation.y=PI/4;r.position.y=1.35;g.add(r);b(.3,.6,.04,0x5B3A28,0,.32,.62);const wm=new THREE.MeshStandardMaterial({color:0xFFE9A0,roughness:.5,emissive:0xFFE9A0,emissiveIntensity:.1});const w1=new THREE.Mesh(GBOX,wm);w1.scale.set(.3,.3,.04);w1.position.set(.5,.6,.62);g.add(w1);PP.win=wm;
 b(.25,.6,.25,0x8A8A96,-.45,1.55,-.2);PP.chim=new THREE.Vector3(-.45,1.9,-.2);ppPut(g,PPS.cabin,PI,0);PP.cabinG=g;PP.solids.push({c:PPS.cabin,r:1.15});
 const lm=new THREE.Mesh(GSPH,new THREE.MeshStandardMaterial({color:0xFFD36A,emissive:0xFFD36A,emissiveIntensity:.1}));lm.scale.setScalar(.1);lm.position.set(-.75,.95,.7);g.add(lm);PP.lamp=lm}
/* the sheep pen: a ring of fence posts with a gap, and sheep inside */
{const N=12;for(let i=0;i<N;i++){if(i===0)continue;const a=i/N*PI*2;
  /* ring point: rotate a tangent around the pen's axis */const tg=new THREE.Vector3().crossVectors(PPS.pen,_py).normalize(),tg2=new THREE.Vector3().crossVectors(PPS.pen,tg).normalize(),dr=tg.clone().multiplyScalar(Math.cos(a)).addScaledVector(tg2,Math.sin(a));
  const c=PPS.pen.clone().multiplyScalar(Math.cos(1.5/PPR)).addScaledVector(dr,Math.sin(1.5/PPR)).normalize();
  const p=new THREE.Mesh(GBOX,mat(0xE0AE82,.9));p.scale.set(.14,.55,.14);ppPut(p,c,a,.27);const rl=new THREE.Mesh(GBOX,mat(0xC98A5E,.9));rl.scale.set(.1,.07,.9);ppPut(rl,c,a+PI/2,.38);PP.solids.push({c,r:.22})}
 for(let i=0;i<3;i++){const g=new THREE.Group(),f=new THREE.Mesh(GSPH,mat(0xFFFFFF,.95));f.scale.set(.42,.34,.3);f.position.y=.3;g.add(f);[[.18,.04],[-.18,.04],[0,.12]].forEach(o=>{const p=new THREE.Mesh(GSPH,mat(0xFFFFFF,.95));p.scale.setScalar(.22);p.position.set(o[0],.36+o[1],o[1]*0);g.add(p)});
  const h=new THREE.Mesh(GSPH,mat(0x4A4350,.8));h.scale.set(.15,.15,.14);h.position.set(.36,.34,0);g.add(h);[[.2,.1],[.2,-.1],[-.2,.1],[-.2,-.1]].forEach(o=>{const l=new THREE.Mesh(GBOX,mat(0x4A4350,.8));l.scale.set(.05,.18,.05);l.position.set(o[0],.09,o[1]);g.add(l)});
  const c=ppStep(PPS.pen,ppV(-.1+(i-1)*.05,2.3+.4),(.15+i*.1)/PPR*3);ppPut(g,c,i*2.1,0);PP.sheep.push({g,c,ph:i*1.3,h})}}
/* pine trees, and a few rocks floating above the ground */
{const NT=70,tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.06,.09,.3,6),mat(0x8A5A3C,.9),NT),c1=new THREE.InstancedMesh(new THREE.ConeGeometry(.38,.7,7),mat(0xFFFFFF,.85),NT),c2=new THREE.InstancedMesh(new THREE.ConeGeometry(.28,.6,7),mat(0xFFFFFF,.85),NT),tc=new THREE.Color();let n=0;
 const keep=[PPS.cabin,PPS.pond,PPS.pen,PPS.start];while(n<NT){const c=plRand();if(keep.some((k,i)=>plAng(k,c)<(i===3?.3:i===2?.5:i===1?.5:.38)))continue;const sc=.8+plR()*.6,yw=plR()*6;tr.setMatrixAt(n,ppMat(c,yw,.15*sc,sc,sc,sc));c1.setMatrixAt(n,ppMat(c,yw,.5*sc,sc,sc,sc));c2.setMatrixAt(n,ppMat(c,yw,.95*sc,sc,sc,sc));const col=[0x4FA878,0x5FB886,0x6FC48F][n%3];c1.setColorAt(n,tc.setHex(col));c2.setColorAt(n,tc.setHex(col));n++;PP.solids.push({c,r:.35*sc})}PPG.add(tr);PPG.add(c1);PPG.add(c2);
 for(let i=0;i<6;i++){const c=plRand();if(keep.some((k,j)=>plAng(k,c)<.5)){i--;continue}const r=new THREE.Mesh(new THREE.OctahedronGeometry(.28+plR()*.2),mat([0xC9C2D6,0xD9D0E8,0xBFD4E8][i%3],.9));ppPut(r,c,plR()*6,1.2+plR()*.8);PP.rocks.push({m:r,ph:i*1.9,y:r.position.length(),base:r.position.clone()})}}
/* --- panel and pad --- */
const ppEl=document.createElement('div');ppEl.id='ppd';ppEl.hidden=true;ppEl.setAttribute('role','dialog');ppEl.setAttribute('aria-label','Pond Planet');
ppEl.innerHTML='<div class="bkHd"><b id="ppT"></b><button type="button" class="b" id="ppHide" aria-expanded="true" aria-label="Hide or show the panel">Hide</button><button type="button" class="b" id="ppWorlds">Worlds</button><button type="button" class="b" id="ppLeave" aria-label="Leave Pond Planet">Leave</button></div><div class="bkRow" id="ppTools"><button type="button" class="b bkN" id="ppSit">Sit by the pond</button><button type="button" class="b bkN" id="ppFeed">Feed the sheep</button><button type="button" class="b bkN" id="ppPlay">Play with Lumi</button><button type="button" class="b bkN" id="ppCab">Visit the cabin</button><button type="button" class="b bkN" id="ppGlobe" aria-pressed="false">Globe view</button></div><div class="ppBond" aria-hidden="true"><i id="ppBar"></i></div><p class="bkHint" id="ppHint"></p>';
$('#menu').parentElement.appendChild(ppEl);
const ppPad=document.createElement('div');ppPad.id='ppPad';ppPad.hidden=true;ppPad.setAttribute('role','group');ppPad.setAttribute('aria-label','Walk Lumi');
ppPad.innerHTML=[['ArrowUp','▲','Walk forward','u'],['ArrowLeft','◀','Walk left','l'],['ArrowDown','▼','Walk back toward you','d'],['ArrowRight','▶','Walk right','r']].map(a=>'<button type="button" class="pd '+a[3]+'" data-k="'+a[0]+'" aria-label="'+a[2]+'">'+a[1]+'</button>').join('');document.body.appendChild(ppPad);
ppPad.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();keys[k]=true;try{b.setPointerCapture(e.pointerId)}catch(x){}wake()},off=()=>{keys[k]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();keys[k]=true;wake()}});b.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')keys[k]=false})});
$('#ppHide').onclick=()=>{const m=ppEl.classList.toggle('min');$('#ppHide').textContent=m?'Show':'Hide';$('#ppHide').setAttribute('aria-expanded',m?'false':'true');ppPadPos()};
function ppPadPos(){if(!PP.in){ppPad.hidden=true;return}ppPad.hidden=!!PP.busy;const r=ppEl.getBoundingClientRect();ppPad.style.bottom=Math.max(8,innerHeight-r.top+8)+'px'}
setInterval(ppPadPos,350);addEventListener('resize',ppPadPos);
function ppRender(){$('#ppT').textContent='Pond Planet · bond '+Math.round(SV.pp.bond)+'%';$('#ppBar').style.width=SV.pp.bond+'%';
 $('#ppHint').textContent=SV.pp.bond>=100?'Best friends! Nothing here ever goes down. Stay as long as you like.':'Sit by the pond, feed the sheep or play: Lumi’s bond with you only ever grows. Step on the stones to cross the water.'}
function ppBond(n){const b=SV.pp.bond;SV.pp.bond=Math.min(100,b+n);if(SV.pp.bond>=100&&b<100&&typeof payOnce==='function'){payOnce('ppb9',8);card('Best friends!',2.6);spawnBurst('heart',new THREE.Vector3(S.x,1.6,S.z),0xFFFFFF,{n:10,size:.34})}save();ppRender()}
/* --- gate, enter, leave --- */
function ppGate(){if(PP.in||PP.busy)return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 tag('The Sky Boat floats up into the quiet...');PP.busy=true;bkFadeDo(()=>{PP.busy=false;ppEnter()})}
function ppEnter(){wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='pond';S.x=PPX;S.z=0;PP.in=true;PPG.visible=true;document.body.classList.add('pond');
 PP.q.setFromUnitVectors(PPS.start,_py);const pw=PPS.pond.clone().applyQuaternion(PP.q),a=Math.atan2(pw.x,-pw.z);PP.q.premultiply(_pq1.setFromAxisAngle(_py,a));PPG.quaternion.copy(PP.q);
 PP.globe=false;PP.go=null;PP.bt=PP.st=0;$('#ppGlobe').setAttribute('aria-pressed','false');$('#ppGlobe').textContent='Globe view';GL.until=T+1e9;GL.x=PPX;GL.z=0;GL.y=.3;GL.zoom=.5;camT.set(PPX,.3,0);CAM.tZ=.5;CAM.tAz=0;CAM.tEl=.62;CR.next=T+9999;festUI();ppEl.hidden=false;ppEl.classList.remove('min');ppRender();flash('calm',2);setPose('cheerUp',1.2);hopSmall();card('Pond Planet',RM?1.2:2);
 SV.pp.v++;save();if(typeof advBump==='function')advBump('pond');if(typeof wmSeen==='function')wmSeen('pond')}
function ppLeave(cb){if(!PP.in||PP.busy)return;PP.busy=true;bkFadeDo(()=>{PP.busy=false;ppExit();cb&&cb()})}
function ppExit(){PP.in=false;PPG.visible=false;PP.go=null;S.hop=null;S.path=[];S.loc='home';S.x=-.6;S.z=7.4;document.body.classList.remove('pond');GL.until=0;CAM.tAz=0;CAM.tEl=.82;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;ppEl.hidden=true;ppPad.hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelPP=travel;travel=function(to,cb){if(S.loc==='pond'){ppLeave(()=>_travelPP(to,cb));return}return _travelPP(to,cb)};
const _festUIPP=festUI;festUI=function(){_festUIPP();if(S.loc==='pond'){$('#verbs').hidden=true;$('#top h1').textContent='Pond Planet'}};
const _blockedPP=blocked;blocked=function(x,z){return S.loc==='pond'?[x,z]:_blockedPP(x,z)};
$('#ppLeave').onclick=()=>ppLeave();$('#ppWorlds').onclick=()=>{if(typeof wmOpen==='function')wmOpen()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&PP.in&&!PP.busy&&!(typeof TOUR!=='undefined'&&TOUR.on)&&!S.menu&&(typeof wmEl==='undefined'||wmEl.hidden)&&(typeof avEl==='undefined'||avEl.hidden))ppLeave()});
/* --- walking to a place by itself --- */
const ppUp=()=>_pa.copy(_py).applyQuaternion(_pq1.copy(PP.q).invert()).clone(),ppWorld=c=>c.clone().applyQuaternion(PP.q);
function ppGoTo(get,r,cb){if(!PP.in)return;wake();PP.go={get,r,cb,gid:S.goId,t0:T};S.path=[];S.onArrive=null}
function ppGoStep(){const g=PP.go;if(!g)return;if(S.goId!==g.gid||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight||T-g.t0>40){PP.go=null;return}
 const c=g.get(),u=ppUp(),ang=plAng(c,u);if(ang*PPR<g.r){PP.go=null;g.cb&&g.cb();return}if(S.hop||S.path.length)return;const p=ppWorld(c),l=Math.hypot(p.x,p.z)||1;hopTo(S.x+p.x/l*1.1,S.z+p.z/l*1.1,{step:1.1,dur:.34,h:.45,keep:1})}
/* --- per-frame step --- */
function ppStepFn(dt){PP.w+=((PP.in?1:0)-PP.w)*Math.min(1,dt*2.5);if(!PP.in)return;const t=T;ppGoStep();
 let dx=S.x-PPX,dz=S.z;if(Math.abs(dx)+Math.abs(dz)>1e-7){const d=Math.hypot(dx,dz);_pa.set(-dz/d,0,dx/d);PP.q.premultiply(_pq1.setFromAxisAngle(_pa,d/PPR));S.x=PPX;S.z=0;const H=S.hop;if(H){H.fx-=dx;H.tx-=dx;H.fz-=dz;H.tz-=dz}S.path.forEach(p=>{p[0]-=dx;p[1]-=dz});
  lumi.position.set(S.x,0,S.z);gRing.position.set(S.x,.009,S.z);lShadow.position.x=S.x+.02;lShadow.position.z=S.z+.03}
 if(PP.globe&&!RM)PP.q.premultiply(_pq1.setFromAxisAngle(_py,dt*.3));
 const u=ppUp();
 for(const s of PP.solids){const a=plAng(s.c,u),m=s.r/PPR;if(a<m){const p=ppWorld(s.c);_pa.crossVectors(_py,p);if(_pa.lengthSq()>1e-8){_pa.normalize();PP.q.premultiply(_pq1.setFromAxisAngle(_pa,Math.min(m-a,.06)))}}}
 /* the pond pushes you back, except on the stepping stones */
 {const a=plAng(PPS.pond,u);if(a*PPR<PP_RP-.25&&!PP.stones.some(s=>plAng(s,u)*PPR<.65)){const p=ppWorld(PPS.pond);_pa.crossVectors(_py,p);if(_pa.lengthSq()>1e-8){_pa.normalize();PP.q.premultiply(_pq1.setFromAxisAngle(_pa,-Math.min((PP_RP-.25)/PPR-a,.05)))}}}
 PP.q.normalize();PPG.quaternion.copy(PP.q);
 /* sitting by the pond (standing still near the water) grows the bond, gently */
 const nearPond=plAng(PPS.pond,u)*PPR<PP_RP+1.3&&!S.hop&&!S.path.length&&!PP.go;if(nearPond){PP.st+=dt;if(PP.st>3){PP.st=0;ppBond(1.5);spawnBurst('heart',new THREE.Vector3(S.x,1.5,S.z),0xFFFFFF,{n:3,size:.28});flash('calm',1.5)}}else PP.st=0;
 /* life */
 const night=clamp(cur.n,0,1);PP.win.emissiveIntensity=.15+night*1.5;PP.lamp.material.emissiveIntensity=.2+night*1.6;
 if(!RM){PP.sheep.forEach(o=>{o.h.position.y=.34+Math.sin(t*1.4+o.ph)*.03;o.g.rotation.z=Math.sin(t*.8+o.ph)*.03});PP.rocks.forEach(r=>{r.m.position.copy(r.base).multiplyScalar(1+Math.sin(t*.9+r.ph)*.12/r.y);r.m.rotation.y+=dt*.3});
  }
 if(!document.querySelector('#feP:not([hidden]),#avD:not([hidden]),#srD:not([hidden]),#wmD:not([hidden])')&&t>PP.vt){PP.vt=t+.25;const sr=stage.getBoundingClientRect(),pr=ppEl.getBoundingClientRect();CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}
 GL.until=T+1e9;GL.x=PPX;GL.z=PP.globe?0:-.4;GL.y=PP.globe?-2:.3;GL.zoom=CAM.tZ=PP.globe?1.1:.5;CAM.tEl=PP.globe?.9:.62}
/* soft lilac-blue sky inside */
PP.tint=new THREE.Color();const _festEnvPP=festEnv;festEnv=function(){_festEnvPP();if(PP.w>.002){PP.tint.setHex(0xDCD6F5).lerp(_c2.setHex(0x2B2F55),clamp(cur.n,0,1));cur.sky.lerp(PP.tint,PP.w*.8)}};
const _sanPP=santaStep;santaStep=function(dt){_sanPP(dt);ppStepFn(dt)};
/* --- things to do --- */
const ppWp=c=>ppWorld(c).multiplyScalar(PPR).add(PPG.position);
function ppSit(){const shore=ppStep(PPS.pond,PPS.start,(PP_RP+.55)/PPR);ppGoTo(()=>shore,.5,()=>{setPose('think',3);flash('calm',4);tag('Sitting by the pond. Just relax');PP.st=0})}
function ppFeed(i){const o=PP.sheep[i==null?Math.floor(Math.random()*PP.sheep.length):i];ppGoTo(()=>o.c,1.4,()=>{setPose('cheeks',1.4);flash('happy',1.6);tag('Baa! The sheep munches the clover');spawnBurst('heart',ppWp(o.c).add(new THREE.Vector3(0,.9,0)),0xFFFFFF,{n:5,size:.3});SV.pp.fed++;if(typeof payOnce==='function')payOnce('ppf1',1);ppBond(2)})}
function ppPlay(){wake();S.petUntil=T+1.8;S.nextHeart=T;if(sfx.giggle)sfx.giggle();SV.pp.play++;hopSmall();tag('Squish! Lumi giggles');ppBond(3);if(typeof payOnce==='function')payOnce('ppp1',1)}
function ppCab(){ppGoTo(()=>PPS.cabin,1.7,()=>{setPose('cheerUp',1.4);flash('calm',3);tag('A cosy cabin. Lumi loves it here');if(typeof payOnce==='function')payOnce('ppc1',1);ppBond(1)})}
$('#ppSit').onclick=ppSit;$('#ppFeed').onclick=()=>ppFeed();$('#ppPlay').onclick=ppPlay;$('#ppCab').onclick=ppCab;
$('#ppGlobe').onclick=()=>{PP.globe=!PP.globe;$('#ppGlobe').setAttribute('aria-pressed',PP.globe?'true':'false');$('#ppGlobe').textContent=PP.globe?'Back down':'Globe view'};
const _fTpp=fTargets;fTargets=function(){const o=_fTpp();if(PP.in&&!PP.globe){const add=(c,h,sz,fn)=>{const p=ppWp(c);if(p.y>-1.2)o.push({p:p.add(new THREE.Vector3(0,h,0)),loc:'pond',sz,fn})};add(PPS.cabin,.8,1.8,ppCab);add(PPS.pond,.1,2.4,ppSit);PP.sheep.forEach((s,i)=>add(s.c,.4,1.1,()=>ppFeed(i)))}return o};
window.pondDebug={enter:()=>{S.loc==='home'?ppGate():tag('Go home first')},leave:()=>ppLeave(),sit:ppSit,feed:ppFeed,play:ppPlay,cabin:ppCab,globe:()=>$('#ppGlobe').click(),state:()=>({in:PP.in,bond:+SV.pp.bond.toFixed(1),fed:SV.pp.fed,play:SV.pp.play,up:ppUp().toArray().map(v=>+v.toFixed(2)),pondDist:+(plAng(PPS.pond,ppUp())*PPR).toFixed(2),calls:renderer.info.render.calls})};
