/* ================= W2: Little Planet =================
   A small round green world with a winding road, a tiny town, a red barn, windmills, cows, flowers and a toy bus.
   Original soft pastel clay design (inspired by the idea of a cartoon globe). It shows off Lumi's "Around you" ideas:
   weather (rain in one part, snow at the poles) and outfits (the barn opens the outfit sheet).
   HOW WALKING WORKS: Lumi always stays at the top of the planet in the normal flat game space, and the planet turns
   underneath her. Each frame, whatever distance the normal walking code moved her is turned into a rotation of the
   planet and she is put back. So taps, the pad, arrow keys, hops and the camera all work exactly as elsewhere, and
   "up" is always away from the planet's middle. Solid things (houses, barn, mills, trees) gently push the planet back.
   Nothing can fail. Reduced motion keeps the bus, mills, cows and weather still. */
const PLX=-190,PLR=7,PLG=new THREE.Group();PLG.position.set(PLX,-PLR,0);PLG.visible=false;scene.add(PLG);
SV.pl=Object.assign({fl:[],v:0,cows:0,bus:0,barn:0},RAW_SAVE.pl&&typeof RAW_SAVE.pl==='object'?RAW_SAVE.pl:{});if(!Array.isArray(SV.pl.fl))SV.pl.fl=[];
const PL={in:false,busy:false,q:new THREE.Quaternion(),go:null,vt:0,w:0,globe:false,wx:'',bt:0.5,hist:0,fl:[],solids:[],cows:[],mills:[],bus:null,fxt:0};
const PL_FLC=[0xFF8FB8,0xFFD84A,0x7FB8FF,0xFFFFFF],PL_FLN=['pink','yellow','blue','white'];
const _py=new THREE.Vector3(0,1,0),_pm=new THREE.Matrix4(),_pq1=new THREE.Quaternion(),_pq2=new THREE.Quaternion(),_pv=new THREE.Vector3(),_pvs=new THREE.Vector3(),_pa=new THREE.Vector3();
const plV=(la,lo)=>new THREE.Vector3(Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo));
const plRd=t=>plV(.38*Math.sin(2*t+.5),t);
function plRt(t){const a=plRd(t-.01),b=plRd(t+.01),c=plRd(t);return b.sub(a).addScaledVector(c,-b.clone().sub(a).dot(c)).normalize()}
function plSd(t,off){const c=plRd(t),tn=plRt(t),sd=new THREE.Vector3().crossVectors(c,tn).normalize();return c.addScaledVector(sd,off).normalize()}
const plAng=(a,b)=>Math.acos(clamp(a.dot(b),-1,1));
function plPut(o,c,yaw,lift){o.position.copy(c).multiplyScalar(PLR+(lift||0));o.quaternion.setFromUnitVectors(_py,c);_pq2.setFromAxisAngle(_py,yaw||0);o.quaternion.multiply(_pq2);PLG.add(o);return o}
function plMat(c,yaw,lift,sx,sy,sz){_pq1.setFromUnitVectors(_py,c);_pq2.setFromAxisAngle(_py,yaw);_pq1.multiply(_pq2);_pv.copy(c).multiplyScalar(PLR+lift);_pm.compose(_pv,_pq1,_pvs.set(sx,sy,sz));return _pm}
let _pseed=7;const plR=()=>{_pseed|=0;_pseed=_pseed+0x6D2B79F5|0;let t=Math.imul(_pseed^_pseed>>>15,1|_pseed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const plRand=()=>{const z=plR()*2-1,a=plR()*PI*2,r=Math.sqrt(1-z*z);return new THREE.Vector3(r*Math.cos(a),z,r*Math.sin(a))};
/* the ball: soft greens in patches, white at the two poles */
{const g=new THREE.SphereGeometry(PLR,80,56),ps=g.attributes.position,col=new Float32Array(ps.count*3),A=new THREE.Color(0x8EDB7B),B=new THREE.Color(0xB4E98D),Cc=new THREE.Color(0x7BCB8A),W=new THREE.Color(0xF2F8FF),c=new THREE.Color();
 for(let i=0;i<ps.count;i++){const x=ps.getX(i)/PLR,y=ps.getY(i)/PLR,z=ps.getZ(i)/PLR,s=Math.sin(x*4.1+1)*Math.sin(y*3.7+2)*Math.sin(z*4.6),p=Math.sin(x*9+y*2)*Math.sin(z*8-y*3);c.copy(A).lerp(B,clamp(s*1.6+.5,0,1)).lerp(Cc,clamp(p*1.4,0,.5));const k=sm(clamp((Math.abs(y)-.72)/.14,0,1));c.lerp(W,k);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
 g.setAttribute('color',new THREE.BufferAttribute(col,3));PLG.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95})))}
/* the road: a cream ribbon of little slabs along a wavy loop */
{const N=64,e=new THREE.InstancedMesh(GBOX,mat(0xD9C9A8,.95),N),r=new THREE.InstancedMesh(GBOX,mat(0xF1E6CC,.95),N),sd=new THREE.Vector3();
 for(let k=0;k<N;k++){const t=k/N*PI*2,c=plRd(t),tn=plRt(t);sd.crossVectors(c,tn).normalize();_pm.makeBasis(sd,c,tn);_pq1.setFromRotationMatrix(_pm);
  _pv.copy(c).multiplyScalar(PLR+.01);_pm.compose(_pv,_pq1,_pvs.set(1.25,.04,.82));e.setMatrixAt(k,_pm);_pv.copy(c).multiplyScalar(PLR+.03);_pm.compose(_pv,_pq1,_pvs.set(.92,.04,.8));r.setMatrixAt(k,_pm)}
 PLG.add(e);PLG.add(r)}
/* small builders */
const plBox=(g,w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(GBOX,mat(c,.8));m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m};
function plHouse(wall,roof){const g=new THREE.Group();plBox(g,1.3,.9,1.1,wall,0,.45,0);const r=new THREE.Mesh(new THREE.ConeGeometry(1,.7,4),mat(roof,.8));r.scale.set(1.05,1,.9);r.rotation.y=PI/4;r.position.y=1.22;g.add(r);plBox(g,.26,.46,.04,0xA0643C,0,.24,.56);plBox(g,.26,.26,.04,0xCFEFFF,.42,.55,.56);plBox(g,.26,.26,.04,0xCFEFFF,-.42,.55,.56);return g}
function plBarn(){const g=new THREE.Group();plBox(g,2.3,1.2,1.7,0xE24B4B,0,.6,0);[-1,1].forEach(k=>{const r=plBox(g,2.5,.07,1.2,0x8A3B3B,0,1.5,k*.46);r.rotation.x=k*.62});plBox(g,.6,.8,.04,0xFFFFFF,0,.42,.86);plBox(g,.5,.07,.05,0xFFFFFF,0,.42,.88).rotation.z=.9;plBox(g,.5,.07,.05,0xFFFFFF,0,.42,.88).rotation.z=-.9;return g}
function plMill(){const g=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(.35,.6,1.8,10),mat(0xFFF4E4,.8));b.position.y=.9;g.add(b);const r=new THREE.Mesh(new THREE.ConeGeometry(.5,.55,10),mat(0xE24B4B,.8));r.position.y=2.07;g.add(r);
 const w=new THREE.Group();w.position.set(0,1.75,.45);g.add(w);for(let i=0;i<4;i++){const a=new THREE.Group();a.rotation.z=i*PI/2;const bl=plBox(a,.22,1.2,.04,0xFFFFFF,0,.7,0);a.add(bl);w.add(a)}g.userData.w=w;return g}
function plCow(){const g=new THREE.Group();plBox(g,.7,.42,.4,0xFFFFFF,0,.45,0);plBox(g,.2,.12,.12,0x2E2A33,.1,.52,.21);plBox(g,.16,.12,.12,0x2E2A33,-.18,.5,-.21);const h=plBox(g,.26,.26,.28,0xFFFFFF,.46,.6,0);plBox(g,.14,.1,.2,0xFFB6C1,.62,.55,0);[[.25,.14],[.25,-.14],[-.25,.14],[-.25,-.14]].forEach(p=>plBox(g,.1,.3,.1,0xF0E9E4,p[0],.15,p[1]));g.userData.h=h;g.scale.setScalar(1.15);return g}
function plBus(){const g=new THREE.Group();plBox(g,1.2,.52,.6,0xFFD23F,0,.5,0);plBox(g,.7,.3,.58,0xFFE27A,-.1,.88,0);plBox(g,.22,.2,.62,0xCFEFFF,.2,.9,0);plBox(g,.22,.2,.62,0xCFEFFF,-.1,.9,0);plBox(g,.22,.2,.62,0xCFEFFF,-.4,.9,0);
 [[.4,.3],[.4,-.3],[-.4,.3],[-.4,-.3]].forEach(p=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.1,10),mat(0x3B3340,.8));w.rotation.x=PI/2;w.position.set(p[0],.16,p[1]);g.add(w)});return g}
/* placed things (t = place along the road, off = sideways from it) */
const PLA={start:plSd(.45,0)};
{const walls=[0xFFE0D0,0xE0F0FF,0xFFF3C4,0xE6DCFF,0xD8F5E2],roofs=[0xE4572E,0x4FA3C7,0xE24B4B,0x7A6CCF,0xF08A3C];
 [[.85,.17],[1.05,-.17],[1.3,.17],[1.55,-.17],[.62,-.18]].forEach((h,i)=>{const c=plSd(h[0],h[1]);plPut(plHouse(walls[i],roofs[i]),c,h[1]>0?-PI/2:PI/2);PL.solids.push({c,r:.95})});
 const bc=plSd(2.5,.2);const barn=plPut(plBarn(),bc,-PI/2);PL.solids.push({c:bc,r:1.4});PLA.barn=bc;
 [[4.0,-.2],[5.4,.22]].forEach((m,i)=>{const c=plSd(m[0],m[1]),g=plPut(plMill(),c,i?.6:-.5);PL.solids.push({c,r:.8});PL.mills.push(g)});
 [[3.1,.3],[3.3,.36],[3.0,.4],[3.25,.25]].forEach((o,i)=>{const c=plSd(o[0],o[1]),g=plPut(plCow(),c,plR()*6);PL.cows.push({g,c,ph:i*1.7})});
 PL.bus={g:plBus(),t:.5};PLG.add(PL.bus.g)}
/* trees and flowers */
{const road=[];for(let k=0;k<90;k++)road.push(plRd(k/90*PI*2));const far=(c,m)=>road.every(r=>plAng(r,c)>m)&&PL.solids.every(s=>plAng(s.c,c)>.28);
 const NT=56,tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.1,.4,6),mat(0x9A6A4A,.9),NT),cr=new THREE.InstancedMesh(new THREE.ConeGeometry(.4,.9,8),mat(0xFFFFFF,.85),NT),tc=new THREE.Color();let n=0;
 while(n<NT){const c=plRand();if(!far(c,.2))continue;const sc=.8+plR()*.6,yw=plR()*6;tr.setMatrixAt(n,plMat(c,yw,.2*sc,sc,sc,sc));cr.setMatrixAt(n,plMat(c,yw,.75*sc,sc,sc,sc));cr.setColorAt(n,tc.setHex([0x4FB07A,0x62C48A,0x7ACF8A,0x3F9A6C][n%4]));n++;PL.solids.push({c,r:.4*sc})}
 PLG.add(tr);PLG.add(cr);
 const NF=24,hd=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshStandardMaterial({color:0xFFFFFF,roughness:.6}),NF),st=new THREE.InstancedMesh(new THREE.CylinderGeometry(.015,.015,.22,5),mat(0x4FB07A,.9),NF);let f=0;
 while(f<NF){const c=plRand();if(Math.abs(c.y)>.7||!far(c,.14))continue;const k=f%4,yw=plR()*6;hd.setMatrixAt(f,plMat(c,yw,.26,1,1,1));hd.setColorAt(f,tc.setHex(PL_FLC[k]));st.setMatrixAt(f,plMat(c,yw,.11,1,1,1));PL.fl.push({c,k,got:SV.pl.fl.includes(f),i:f,yw});f++}
 PL.fh=hd;PL.fs=st;PL.fl.forEach(o=>{if(o.got){hd.setMatrixAt(o.i,_pm.makeScale(0,0,0));st.setMatrixAt(o.i,_pm)}});PLG.add(hd);PLG.add(st)}
/* weather: rain over one patch, snow at the poles; drops are one cheap Points cloud around Lumi */
const PLW=(()=>{const n=140,g=new THREE.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=PLX+(Math.random()-.5)*10;p[i*3+1]=Math.random()*4;p[i*3+2]=(Math.random()-.5)*10}g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const m=new THREE.PointsMaterial({size:.1,color:0xA8D4FF,transparent:true,opacity:.0,depthWrite:false}),o=new THREE.Points(g,m);o.frustumCulled=false;o.visible=false;scene.add(o);return{o,m,p,n}})();
const PL_RAIN=plV(.12,PI+.4);
const plUmb=(()=>{const g=new THREE.Group(),c=new THREE.Mesh(new THREE.ConeGeometry(.9,.4,14),mat(0xFF6FA3,.7));c.position.y=3.3;g.add(c);const s=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.9,6),mat(0xFFFFFF,.8));s.position.y=2.75;g.add(s);g.visible=false;lumi.add(g);return g})();
/* --- the panel and pad --- */
const plEl=document.createElement('div');plEl.id='pld';plEl.hidden=true;plEl.setAttribute('role','dialog');plEl.setAttribute('aria-label','Little Planet');
plEl.innerHTML='<div class="bkHd"><b id="plT"></b><button type="button" class="b" id="plHide" aria-expanded="true" aria-label="Hide or show the panel">Hide</button><button type="button" class="b" id="plWorlds">Worlds</button><button type="button" class="b" id="plLeave" aria-label="Leave Little Planet">Leave</button></div><div class="bkRow" id="plTools"><button type="button" class="b bkN" id="plGlobe" aria-pressed="false">Globe view</button><button type="button" class="b bkN" id="plBarnB">Outfits at the barn</button><button type="button" class="b bkN" id="plBusB">Wave at the bus</button><button type="button" class="b bkN" id="plCowB">Visit the cows</button></div><p class="bkHint" id="plHint"></p>';
$('#menu').parentElement.appendChild(plEl);
const plPad=document.createElement('div');plPad.id='plPad';plPad.hidden=true;plPad.setAttribute('role','group');plPad.setAttribute('aria-label','Walk Lumi');
plPad.innerHTML=[['ArrowUp','▲','Walk forward','u'],['ArrowLeft','◀','Walk left','l'],['ArrowDown','▼','Walk back toward you','d'],['ArrowRight','▶','Walk right','r']].map(a=>'<button type="button" class="pd '+a[3]+'" data-k="'+a[0]+'" aria-label="'+a[2]+'">'+a[1]+'</button>').join('');document.body.appendChild(plPad);
plPad.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();keys[k]=true;try{b.setPointerCapture(e.pointerId)}catch(x){}wake()},off=()=>{keys[k]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();keys[k]=true;wake()}});b.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')keys[k]=false})});
$('#plHide').onclick=()=>{const m=plEl.classList.toggle('min');$('#plHide').textContent=m?'Show':'Hide';$('#plHide').setAttribute('aria-expanded',m?'false':'true');plPadPos()};
function plPadPos(){if(!PL.in){plPad.hidden=true;return}plPad.hidden=!!PL.busy;const r=plEl.getBoundingClientRect();plPad.style.bottom=Math.max(8,innerHeight-r.top+8)+'px'}
setInterval(plPadPos,350);addEventListener('resize',plPadPos);
const plGot=()=>PL.fl.filter(o=>o.got).length;
function plRender(){$('#plT').textContent='Little Planet · '+plGot()+'/'+PL.fl.length+' flowers';
 $('#plHint').textContent=PL.wx==='rain'?'Rain zone. In the real app Lumi can show your local weather. Walk on to find sunshine.':PL.wx==='snow'?'Snow zone near the poles. The real Lumi also has seasonal looks. Walk back toward the road to warm up.':PL.globe?'Globe view: watch the planet turn. Tap Globe view again to come back down.':'Walk all the way round: tap the ground, use the pad, or drag to look. Rain and snow zones show the weather idea; the barn is for looks.'}
/* --- gate, enter, leave --- */
function plGate(){if(PL.in||PL.busy)return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 tag('The Sky Boat lifts off...');PL.busy=true;bkFadeDo(()=>{PL.busy=false;plEnter()})}
function plEnter(){wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='planet';S.x=PLX;S.z=0;PL.in=true;PLG.visible=true;document.body.classList.add('planet');
 /* put Lumi on the road, facing along it */
 const c=PLA.start,tn=plRt(.45);PL.q.setFromUnitVectors(c,_py);const tw=tn.clone().applyQuaternion(PL.q),a=Math.atan2(tw.x,-tw.z);PL.q.premultiply(_pq1.setFromAxisAngle(_py,a));PLG.quaternion.copy(PL.q);
 PL.globe=false;PL.go=null;PL.wx='';$('#plGlobe').setAttribute('aria-pressed','false');$('#plGlobe').textContent='Globe view';GL.until=T+1e9;GL.x=PLX;GL.z=0;GL.y=.3;GL.zoom=.52;camT.set(PLX,.3,0);CAM.tZ=.52;CAM.tAz=0;CAM.tEl=.62;CR.next=T+9999;festUI();plEl.hidden=false;plEl.classList.remove('min');plRender();flash('happy',1.6);setPose('cheerUp',1.2);hopSmall();card('Little Planet',RM?1.2:2);
 SV.pl.v++;save();if(typeof advBump==='function')advBump('planet');if(typeof wmSeen==='function')wmSeen('planet')}
function plLeave(cb){if(!PL.in||PL.busy)return;PL.busy=true;bkFadeDo(()=>{PL.busy=false;plExit();cb&&cb()})}
function plExit(){PL.in=false;PLG.visible=false;PLW.o.visible=false;plUmb.visible=false;PL.go=null;S.hop=null;S.path=[];S.loc='home';S.x=-.6;S.z=7.4;document.body.classList.remove('planet');GL.until=0;CAM.tAz=0;CAM.tEl=.82;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;plEl.hidden=true;plPad.hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelPL=travel;travel=function(to,cb){if(S.loc==='planet'){plLeave(()=>_travelPL(to,cb));return}return _travelPL(to,cb)};
const _festUIPL=festUI;festUI=function(){_festUIPL();if(S.loc==='planet'){$('#verbs').hidden=true;$('#top h1').textContent='Little Planet'}};
$('#plLeave').onclick=()=>plLeave();$('#plWorlds').onclick=()=>{if(typeof wmOpen==='function')wmOpen()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&PL.in&&!PL.busy&&!(typeof TOUR!=='undefined'&&TOUR.on)&&!S.menu&&(typeof wmEl==='undefined'||wmEl.hidden)&&(typeof avEl==='undefined'||avEl.hidden))plLeave()});
const _blockedPL=blocked;blocked=function(x,z){return S.loc==='planet'?[x,z]:_blockedPL(x,z)};
/* --- walking to a place by itself --- */
const plUp=()=>_pa.copy(_py).applyQuaternion(_pq1.copy(PL.q).invert()).clone();
const plWorld=c=>c.clone().applyQuaternion(PL.q);
function plGoTo(get,r,cb){if(!PL.in)return;wake();PL.go={get,r,cb,gid:S.goId,t0:T};S.path=[];S.onArrive=null}
function plGoStep(){const g=PL.go;if(!g)return;if(S.goId!==g.gid||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight||T-g.t0>40){PL.go=null;return}
 const c=g.get(),u=plUp(),ang=plAng(c,u);if(ang*PLR<g.r){PL.go=null;g.cb&&g.cb();return}
 if(S.hop||S.path.length)return;const p=plWorld(c),dx=p.x,dz=p.z,l=Math.hypot(dx,dz)||1;hopTo(S.x+dx/l*1.1,S.z+dz/l*1.1,{step:1.1,dur:.34,h:.45,keep:1})}
/* --- the per-frame step --- */
function plStep(dt){PL.w+=((PL.in?1:0)-PL.w)*Math.min(1,dt*2.5);if(!PL.in)return;const t=T;
 plGoStep();
 /* turn the distance Lumi walked into a turn of the planet, then put her back at the top */
 let dx=S.x-PLX,dz=S.z;if(Math.abs(dx)+Math.abs(dz)>1e-7){const d=Math.hypot(dx,dz);_pa.set(-dz/d,0,dx/d);PL.q.premultiply(_pq1.setFromAxisAngle(_pa,d/PLR));
  S.x=PLX;S.z=0;const H=S.hop;if(H){H.fx-=dx;H.tx-=dx;H.fz-=dz;H.tz-=dz}S.path.forEach(p=>{p[0]-=dx;p[1]-=dz});
  lumi.position.set(S.x,0,S.z);gRing.position.set(S.x,.009,S.z);lShadow.position.x=S.x+.02;lShadow.position.z=S.z+.03}
 if(PL.globe&&!RM)PL.q.premultiply(_pq1.setFromAxisAngle(_py,dt*.35));
 /* solid things push the planet back, softly */
 const u=plUp();for(const s of PL.solids){const a=plAng(s.c,u),m=s.r/PLR;if(a<m){const p=plWorld(s.c);_pa.crossVectors(_py,p);if(_pa.lengthSq()>1e-8){_pa.normalize();PL.q.premultiply(_pq1.setFromAxisAngle(_pa,Math.min(m-a,.06)))}}}
 PL.q.normalize();PLG.quaternion.copy(PL.q);
 /* life: mills, cows, the bus */
 if(!RM){PL.mills.forEach((m,i)=>{m.userData.w.rotation.z+=dt*(.9+i*.4)});PL.cows.forEach(o=>{o.g.userData.h.rotation.z=Math.sin(t*1.3+o.ph)*.18+(.1)});
  PL.bus.t+=dt*.1}
 {const b=PL.bus,c=plRd(b.t),tn=plRt(b.t),sd=_pv.crossVectors(c,tn).normalize();_pm.makeBasis(tn,c,sd.clone().negate());_pq1.setFromRotationMatrix(_pm);b.g.quaternion.copy(_pq1);b.g.position.copy(c).multiplyScalar(PLR+.03);b.c=c}
 /* flowers: walking over one picks it */
 PL.fl.forEach(o=>{if(o.got)return;if(plAng(o.c,u)*PLR<.7){o.got=true;SV.pl.fl.push(o.i);PL.fh.setMatrixAt(o.i,_pm.makeScale(0,0,0));PL.fs.setMatrixAt(o.i,_pm);PL.fh.instanceMatrix.needsUpdate=PL.fs.instanceMatrix.needsUpdate=true;save();
  const w=plWorld(o.c).multiplyScalar(PLR).add(PLG.position);spawnBurst('sparkle',w,PL_FLC[o.k],{n:8,size:.16});sfx.plink&&sfx.plink();tag(PL_FLN[o.k]+' flower '+plGot()+'/'+PL.fl.length);plRender();
  if(typeof payOnce==='function'){payOnce('plf'+o.k,1);if(plGot()===PL.fl.length){payOnce('plf99',6);card('All the flowers!',2.4)}}}});
 /* weather by where Lumi is */
 const wx=plAng(u,PL_RAIN)<.85?'rain':Math.abs(u.y)>.78?'snow':'';if(wx!==PL.wx){PL.wx=wx;plRender();if(wx==='rain'){tag(SV.pl.rs?'It starts to rain. Lumi opens an umbrella':'Rain zone! In the real app, Lumi can show your local weather');SV.pl.rs=1;save()}else if(wx==='snow'){tag(SV.pl.ss?'Snowy! This is the top of the world':'Snow zone! Lumi also has seasonal looks in the real app');SV.pl.ss=1;save()}else if(PL.hist)tag('The sky clears');PL.hist=1}
 plUmb.visible=PL.wx==='rain';PLW.o.visible=!!PL.wx&&!RM;
 if(PLW.o.visible){const rain=PL.wx==='rain',sp=rain?6.5:1,P=PLW.p;PLW.m.color.setHex(rain?0xA8D4FF:0xFFFFFF);PLW.m.size=rain?.17:.14;PLW.m.opacity+=((rain?.7:.9)-PLW.m.opacity)*Math.min(1,dt*3);
  for(let i=0;i<PLW.n;i++){P[i*3+1]-=sp*dt;if(!rain)P[i*3]+=Math.sin(t*1.5+i)*dt*.3;if(P[i*3+1]<0){P[i*3]=PLX+(Math.random()-.5)*10;P[i*3+1]=3.5+Math.random()*1.5;P[i*3+2]=(Math.random()-.5)*10}}PLW.o.geometry.attributes.position.needsUpdate=true}
 /* camera: stays on Lumi; a little further out in globe view */
 GL.until=T+1e9;GL.x=PLX;GL.z=PL.globe?0:-.4;GL.y=PL.globe?-3:.3;GL.zoom=CAM.tZ=PL.globe?1.3:.52;CAM.tEl=PL.globe?.9:.62;
 if(!document.querySelector('#feP:not([hidden]),#avD:not([hidden]),#srD:not([hidden]),#wmD:not([hidden])')&&t>PL.vt){PL.vt=t+.25;const sr=stage.getBoundingClientRect(),pr=plEl.getBoundingClientRect();CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}}
const _sanPL=santaStep;santaStep=function(dt){_sanPL(dt);plStep(dt)};
/* --- things to tap --- */
$('#plGlobe').onclick=()=>{PL.globe=!PL.globe;$('#plGlobe').setAttribute('aria-pressed',PL.globe?'true':'false');$('#plGlobe').textContent=PL.globe?'Back down':'Globe view';plRender()};
function plBarnGo(){plGoTo(()=>PLA.barn,2.4,()=>{tag(PL.wx==='rain'?'Rainy here! The barn is where Lumi picks a look':'The barn is where Lumi picks a look. The real app also has seasonal looks');if(typeof avOpen==='function'){avOpen();SV.pl.barn=1;save();wmSeen('planet')}})}
function plBusGo(){plGoTo(()=>PL.bus.c,2.4,()=>{setPose('wave',1.6);flash('happy',1.8);tag('Beep beep! The bus waves back');spawnBurst('heart',plWorld(PL.bus.c).multiplyScalar(PLR).add(PLG.position).add(new THREE.Vector3(0,1,0)),0xFFFFFF,{n:5,size:.3});if(!SV.pl.bus){SV.pl.bus=1;save()}if(typeof payOnce==='function')payOnce('plb1',2)})}
function plCowGo(i){const o=PL.cows[(i==null?Math.floor(Math.random()*PL.cows.length):i)];plGoTo(()=>o.c,1.5,()=>{setPose('cheeks',1.4);flash('happy',1.6);tag('Moo! The cow likes Lumi');spawnBurst('heart',plWorld(o.c).multiplyScalar(PLR).add(PLG.position).add(new THREE.Vector3(0,.9,0)),0xFFFFFF,{n:5,size:.3});SV.pl.cows++;save();if(typeof payOnce==='function')payOnce('plc1',1)})}
$('#plBarnB').onclick=plBarnGo;$('#plBusB').onclick=plBusGo;$('#plCowB').onclick=()=>plCowGo();
const _fTpl=fTargets;fTargets=function(){const o=_fTpl();if(PL.in&&!PL.globe){const wp=c=>plWorld(c).multiplyScalar(PLR).add(PLG.position),add=(c,h,sz,fn)=>{if(!c)return;const p=wp(c);if(p.y>-1.2)o.push({p:p.add(new THREE.Vector3(0,h,0)),loc:'planet',sz,fn})};
  add(PLA.barn,1,2,plBarnGo);add(PL.bus.c,.6,1.4,plBusGo);PL.cows.forEach((c,i)=>add(c.c,.5,1.1,()=>plCowGo(i)))}return o};
window.planetDebug={enter:()=>{S.loc==='home'?plGate():tag('Go home first')},leave:()=>plLeave(),globe:()=>$('#plGlobe').click(),barn:plBarnGo,bus:plBusGo,cow:plCowGo,state:()=>({in:PL.in,wx:PL.wx,flowers:plGot(),up:plUp().toArray().map(v=>+v.toFixed(2)),bt:+PL.bus.t.toFixed(2),calls:renderer.info.render.calls}),turn:(x,z)=>{S.x+=x;S.z+=z}};
