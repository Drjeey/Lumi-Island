const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,PI=Math.PI,sm=t=>t*t*(3-2*t);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,COARSE=matchMedia('(pointer:coarse)').matches;
const CY=.97,LS=.68,HS=1.8,VS=2.2,HR=6*HS,HE=5*HS,PX=2.7*HS,PZ=1.3*HS,PVX=1*VS,PVZ=1.05*VS;let T=0;
/* ---------- audio (off by default) ---------- */
let AC,snd=false;
/* levels for effects, Lumi's voice and the room; mixAs(channel,fn) says which one fn's sounds belong to */
const MIX={fx:1,voice:1,room:1,ch:'fx'};const mixAs=(ch,fn)=>{const p=MIX.ch;MIX.ch=ch;try{fn()}finally{MIX.ch=p}};
const tone=(f0,f1,d,ty='sine',v=.08,at=0)=>{if(!snd)return;v*=MIX[MIX.ch];if(!(v>.0002))return;AC=AC||new(window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02)};
const sfx={land:()=>tone(220,120,.12,'sine',.07),wave:()=>{tone(700,1000,.1,'triangle',.05);tone(900,1250,.1,'triangle',.05,.12)},giggle:()=>[0,.09,.18].forEach((a,i)=>tone(750+i*80,1000+i*50,.07,'triangle',.05,a)),wake:()=>tone(500,900,.12,'sine',.07),star:()=>{tone(880,1320,.15,'sine',.06);tone(1320,1760,.2,'sine',.05,.1)},plink:()=>tone(900,600,.12,'sine',.04),pop:()=>tone(480,900,.09,'sine',.06),lowBell:()=>{tone(196,190,1.6,'sine',.07);tone(392,385,1,'sine',.025,.02)},note:()=>tone(1047,1040,.6,'triangle',.03),bell:()=>{tone(1568,1540,1,'sine',.05);tone(2350,2330,.7,'sine',.025,.02)},melody:()=>[523,659,784,1047,784,659,523,784,988,1175,988,784].forEach((f,i)=>tone(f,f*.997,.8,'triangle',.03,i*.42))};
function setSnd(v){snd=v;['#bSnd','#mSnd'].forEach(s=>$(s).setAttribute('aria-pressed',v));$('#mSnd').textContent='Sound: '+(v?'on':'off');if(v)sfx.pop()}
$('#bSnd').onclick=()=>setSnd(!snd);$('#mSnd').onclick=()=>setSnd(!snd);
/* ---------- renderer / scene ---------- */
const cv=$('#c'),stage=$('#stage'),renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,COARSE?1.5:2));
const scene=new THREE.Scene(),skyC=new THREE.Color(0xFFF4E0);scene.background=skyC;scene.fog=new THREE.Fog(skyC,32,70);
const cam=new THREE.PerspectiveCamera(32,1,.1,200);
const hemi=new THREE.HemisphereLight(0xfff4ec,0xd8a48a,.75);scene.add(hemi);
const key=new THREE.DirectionalLight(0xffffff,.55);key.position.set(-6,9,5);scene.add(key);
const glowL=new THREE.PointLight(0xFFD9C4,0,6,2);scene.add(glowL);
const CAM={vo:0,voT:0,vL:-99,az:0,el:.82,z:.62,tAz:0,tEl:.82,tZ:.62,zMax:1.2,fw:0,d0:22,d0v:22,base:0,px:0,pz:0,panT:-9,zf:.4};
const camT=new THREE.Vector3(0,-.5,0);
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);cam.aspect=w/h;const pw=0;cam.setViewOffset(w,h,pw/2,CAM.vo||0,w,h);cam.updateProjectionMatrix();const tv=Math.tan(16*PI/180);CAM.d0v=Math.max(6.6*1.12/(tv*((w-pw)/h)),5.4*1.3/tv);CAM.d0=CAM.d0v*HS}
new ResizeObserver(resize).observe(stage);addEventListener('resize',resize);resize();
/* ---------- textures ---------- */
const texC={};function tex(k,draw,w=128,h=128){if(texC[k])return texC[k];const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);return texC[k]=t}
const rad=(x,c0,c1)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,c0);g.addColorStop(1,c1);x.fillStyle=g;x.fillRect(0,0,128,128)};
const TD={
heart:x=>{x.fillStyle='#FF6F91';x.beginPath();x.moveTo(64,108);x.bezierCurveTo(10,70,14,20,48,22);x.bezierCurveTo(58,23,64,32,64,38);x.bezierCurveTo(64,32,70,23,80,22);x.bezierCurveTo(114,20,118,70,64,108);x.fill()},
z:x=>{x.fillStyle='#8E8782';x.font='bold 100px Archivo,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('z',64,70)},
glow:x=>rad(x,'rgba(255,255,255,.9)','rgba(255,255,255,0)'),
shadow:x=>rad(x,'rgba(90,60,45,.4)','rgba(90,60,45,0)'),
foot:x=>{const g=x.createRadialGradient(64,64,0,64,64,60);g.addColorStop(0,'rgba(80,150,115,.9)');g.addColorStop(.7,'rgba(80,150,115,.6)');g.addColorStop(1,'rgba(80,150,115,0)');x.fillStyle=g;x.fillRect(0,0,128,128)},
petal:x=>{x.fillStyle='#FFB7C9';x.beginPath();x.ellipse(64,64,36,22,.5,0,7);x.fill()},
ring:x=>{x.strokeStyle='#fff';x.lineWidth=8;x.beginPath();x.arc(64,64,52,0,7);x.stroke()}};
const T_=k=>tex(k,TD[k]);
/* ---------- island ---------- */
const island=new THREE.Group();scene.add(island);
const gtex=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');for(let i=0;i<12;i++)for(let j=0;j<12;j++){x.fillStyle=(i+j)%2?'#CFF3DE':'#AEE2C6';x.fillRect(i*512/12,j*512/12,512/12+1,512/12+1)}const t=new THREE.CanvasTexture(c);t.anisotropy=4;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(HS,HS);return t})();
const gTop=new THREE.Mesh(new THREE.CircleGeometry(HR,128),new THREE.MeshStandardMaterial({map:gtex,roughness:.95}));gTop.rotation.x=-PI/2;island.add(gTop);
const prof=new THREE.CatmullRomCurve3([[6.02,0],[6.08,-.14],[5.9,-.45],[5.3,-1.15],[4.3,-2.1],[2.8,-3.2],[1.2,-4.1],[0,-4.5]].map(p=>new THREE.Vector3(p[0],p[1],0))).getPoints(30).map(v=>new THREE.Vector2(v.x,v.y));
const sg=new THREE.LatheGeometry(prof,72),sp=sg.attributes.position,sc=new Float32Array(sp.count*3),cA=new THREE.Color('#A6DDBD'),cB=new THREE.Color('#FFDCC2'),cC=new THREE.Color('#E9C8D4'),cD=new THREE.Color('#D9CBF0'),tc=new THREE.Color();
for(let i=0;i<sp.count;i++){const y=sp.getY(i);if(y>-.45)tc.copy(cA).lerp(cB,sm(clamp(-y/.45,0,1)));else if(y>-2.6)tc.copy(cB).lerp(cC,clamp((-y-.45)/2.15,0,1));else tc.copy(cC).lerp(cD,clamp((-y-2.6)/1.9,0,1));sc[i*3]=tc.r;sc[i*3+1]=tc.g;sc[i*3+2]=tc.b}
sg.setAttribute('color',new THREE.BufferAttribute(sc,3));
{const um=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}));um.scale.set(HS,HS*.85,HS);island.add(um)}
const mat=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const decalMat=(m)=>{m.transparent=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-2;return m};
const obst=[],trees=[];
const trunkM=mat(0xEBC7AD),crownMs=[mat(0xB6E6CB),mat(0xD8CBF6),mat(0xFFE79A)],shM=decalMat(new THREE.MeshBasicMaterial({map:T_('shadow'),opacity:.8}));
function mkTree(x,z,s,ci){x*=HS;z*=HS;const g=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,.5,8),trunkM);tr.position.y=.25;const c1=new THREE.Mesh(new THREE.SphereGeometry(.4,16,12),crownMs[ci]);c1.position.y=.8;c1.scale.set(1,1.05,1);const c2=new THREE.Mesh(new THREE.SphereGeometry(.26,14,10),crownMs[ci]);c2.position.set(.24,.56,.1);const c3=new THREE.Mesh(new THREE.SphereGeometry(.22,14,10),crownMs[ci]);c3.position.set(-.2,.58,-.08);const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),shM);sh.rotation.x=-PI/2;sh.position.set(.08,.006,.06);const w=new THREE.Group();w.add(tr,c1,c2,c3);g.add(sh,w);g.position.set(x,0,z);g.scale.setScalar(s);island.add(g);obst.push({x,z,r:.5*s});trees.push({g,w,x,z,t0:-9})}
[[-3.7,-2.8,1.15,0],[4.1,-2.3,1,1],[-4.4,1.7,.95,2],[3.3,3.7,1.2,0],[.9,-4.6,1.05,1],[-1.8,-1.6,1,2],[2.6,-1.0,.9,0],[-2.2,3.4,1.1,1],[3.9,1.9,1,2],[-3.4,-3.8,1,0]].forEach(a=>mkTree(...a));
const rockM=mat(0xE6E4EE);[[-1.9,4,.9],[2.5,-4,.7],[4.9,1.8,.8],[1.2,2.7,.5],[-3.1,-.5,.65],[.1,4.5,.55],[4.4,2.7,.6],[2.4,-3.6,.7],[-1.2,-2.6,.8],[3.6,-.6,.6]].forEach(a=>{const r=new THREE.Mesh(new THREE.SphereGeometry(1,12,9),rockM);r.scale.set(.36*a[2],.22*a[2],.3*a[2]);r.position.set(a[0]*HS,.05,a[1]*HS);island.add(r);obst.push({x:a[0]*HS,z:a[1]*HS,r:.36*a[2]})});
const FC=[[-2.7,3.1],[1.6,3.5],[-3.5,.3],[0,-2.3],[4.3,-1],[-.7,1.9],[3,-3.5],[-1.4,-5],[4.6,2],[-4.4,-.8],[-3.2,-2.2],[1.8,-2.5],[.5,2.8],[-1.8,3.9],[3.2,3.9]],fl=new THREE.InstancedMesh(new THREE.SphereGeometry(.075,8,6),mat(0xffffff,.7),FC.length*9),fc=[0xFF8FA3,0xFFF0B8,0xE2D6FF,0xFFFFFF],fd=new THREE.Object3D();
FC.forEach((c,k)=>{for(let j=0;j<9;j++){const i=k*9+j;fd.position.set(c[0]*HS+(Math.random()-.5)*1.7,.07,c[1]*HS+(Math.random()-.5)*1.7);fd.updateMatrix();fl.setMatrixAt(i,fd.matrix);fl.setColorAt(i,new THREE.Color(fc[(k+j)%4]))}});
island.add(fl);
/* pond */
const pond=new THREE.Group();pond.position.set(PX,0,PZ);
const pR=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshStandardMaterial({color:0xFFF0B8,roughness:.9}));pR.rotation.x=-PI/2;pR.scale.set(1.5,1.08,1);pR.position.y=.012;
const pW=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshStandardMaterial({color:0x8FB8F0,emissive:0x8FB8F0,emissiveIntensity:.05,roughness:.5}));pW.rotation.x=-PI/2;pW.scale.set(1.32,.92,1);pW.position.y=.02;
const rip=new THREE.Mesh(new THREE.RingGeometry(.9,1,48),new THREE.MeshBasicMaterial({color:0xE4F0FF,transparent:true,opacity:0,depthWrite:false}));rip.rotation.x=-PI/2;rip.position.y=.025;
pond.add(pR,pW,rip);[[-.5,.2,.17],[.4,-.25,.13],[.65,.3,.1]].forEach(p=>{const l=new THREE.Mesh(new THREE.CircleGeometry(p[2],20),mat(0xA6DDBD));l.rotation.x=-PI/2;l.position.set(p[0],.03,p[1]);pond.add(l)});
island.add(pond);obst.push({x:PX,z:PZ,r:.9});
/* bench */
const bench=new THREE.Group(),bwood=mat(0xFFE2C9),bleg=mat(0xEBC7AD);
const bs=new THREE.Mesh(new THREE.BoxGeometry(1.15,.08,.38),bwood);bs.position.y=.32;const bb=new THREE.Mesh(new THREE.BoxGeometry(1.15,.28,.06),bwood);bb.position.set(0,.56,-.17);bb.rotation.x=-.12;bench.add(bs,bb);
[[-.5,-.14],[.5,-.14],[-.5,.14],[.5,.14]].forEach(p=>{const l=new THREE.Mesh(new THREE.BoxGeometry(.07,.3,.07),bleg);l.position.set(p[0],.15,p[1]);bench.add(l)});
const bsh=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.9),shM);bsh.rotation.x=-PI/2;bsh.position.set(.05,.006,.05);bench.add(bsh);
bench.position.set(-1.6*HS,0,-3.9*HS);bench.rotation.y=.12;island.add(bench);obst.push({x:-1.6*HS-.35,z:-3.9*HS,r:.25},{x:-1.6*HS+.35,z:-3.9*HS,r:.25});
/* clouds */
const cloudM=new THREE.MeshStandardMaterial({color:0xF2F2F7,emissive:0xF2F2F7,emissiveIntensity:.6,roughness:1,fog:true}),cg=new THREE.SphereGeometry(1,24,16),clouds=[];
for(let i=0;i<16;i++){const g=new THREE.Group(),n=4+(i%2);for(let j=0;j<n;j++){const m=new THREE.Mesh(cg,cloudM);const s=1+Math.random()*.9;m.scale.set(1.5*s,.65*s,1.05*s);m.position.set((j-n/2)*1.5+Math.random(),Math.random()*.4,(Math.random()-.5)*1.2);g.add(m)}
const a=i/16*PI*2+.3,r=(8+Math.random()*9)*HS*.95;g.position.set(Math.cos(a)*r,-4.2-Math.random()*3.4,Math.sin(a)*r);g.scale.setScalar(.55+Math.random()*.45);g.userData={sp:.12+Math.random()*.25,ph:Math.random()*6};scene.add(g);clouds.push(g)}
/* stars + fireflies */
const stP=[];for(let i=0;i<160;i++){const u=Math.random()*2-1,a=Math.random()*PI*2,s=Math.sqrt(1-u*u);stP.push(Math.cos(a)*s*60,u*60,Math.sin(a)*s*60)}
const stG=new THREE.BufferGeometry();stG.setAttribute('position',new THREE.Float32BufferAttribute(stP,3));
const stars=new THREE.Points(stG,new THREE.PointsMaterial({color:0xF2F2F7,size:2,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));scene.add(stars);
const ffs=[];for(let i=0;i<(COARSE?18:30);i++){const m=new THREE.SpriteMaterial({map:T_('glow'),color:0xFFF0B8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}),s=new THREE.Sprite(m);s.scale.setScalar(.5);s.visible=false;const a=Math.random()*PI*2,r=Math.sqrt(Math.random())*5.2*HS;s.userData={bx:Math.cos(a)*r,bz:Math.sin(a)*r,ph:Math.random()*20,by:.4+Math.random()*1.3};scene.add(s);ffs.push(s)}
/* ---------- Lumi (same character as Lumi.html) ---------- */
const lumi=new THREE.Group();lumi.scale.setScalar(LS);scene.add(lumi);
const yawG=new THREE.Group(),hopG=new THREE.Group(),sqG=new THREE.Group(),tiltG=new THREE.Group();
lumi.add(yawG);yawG.add(hopG);hopG.add(sqG);sqG.add(tiltG);tiltG.position.y=CY;
const bodyMat=new THREE.MeshPhysicalMaterial({color:0xFFD9C4,roughness:.72,clearcoat:.12,clearcoatRoughness:.7});
bodyMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n float rf=pow(1.0-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.0,1.0),3.0); gl_FragColor.rgb*=mix(1.0,0.8,rf);')};
const bg=new THREE.SphereGeometry(1,48,36),bp=bg.attributes.position;
for(let i=0;i<bp.count;i++){let x=bp.getX(i)*1.2,y=bp.getY(i),z=bp.getZ(i)*.9;y*=1+.05*x/1.2;x+=.05*y;bp.setXYZ(i,x,y,z)}
bg.computeVertexNormals();
tiltG.add(new THREE.Mesh(bg,bodyMat));
const proxy=new THREE.Mesh(new THREE.SphereGeometry(1,12,9),new THREE.MeshBasicMaterial({visible:false}));proxy.scale.set(1.3,1.05,1);tiltG.add(proxy);
const Zv=new THREE.Vector3(0,0,1),_n=new THREE.Vector3();
const surf=(x,y)=>.9*Math.sqrt(Math.max(.0004,1-(x/1.2)**2-(y/.97)**2));
function place(o,x,y,off=0){const z=surf(x,y);_n.set(x/1.44,y/.94,z/.81).normalize();o.position.set(x+_n.x*off,y+_n.y*off,z+_n.z*off);o.quaternion.setFromUnitVectors(Zv,_n)}
const face=new THREE.Group();tiltG.add(face);
const eyeMat=new THREE.MeshStandardMaterial({color:0x1C1C1E,roughness:.2}),white=new THREE.MeshBasicMaterial({color:0xffffff});
const eyes=[-1,1].map(s=>{const h=new THREE.Group(),e=new THREE.Group(),pill=new THREE.Group();
const p=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),eyeMat);p.scale.set(.16,.235,.07);pill.add(p);
const g1=new THREE.Mesh(new THREE.CircleGeometry(.052,18),white);g1.position.set(.06,.1,.064);const g2=new THREE.Mesh(new THREE.CircleGeometry(.022,12),white);g2.position.set(-.06,-.11,.062);pill.add(g1,g2);
const arc=new THREE.Mesh(new THREE.TorusGeometry(.13,.034,10,28,PI),eyeMat);arc.position.z=.03;
e.add(pill,arc);h.add(e);face.add(h);return{h,e,pill,arc,s}});
const blush=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.CircleGeometry(1,20),new THREE.MeshBasicMaterial({color:0xFF8FA3,transparent:true,opacity:.55,depthWrite:false}));m.scale.set(.16,.1,1);const h=new THREE.Group();h.add(m);face.add(h);return{h,m,s}});
const mouthH=new THREE.Group(),mouth=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),eyeMat);mouthH.add(mouth);face.add(mouthH);
/* hands: small mittens, same material as body */
const HP={reach:(t,s)=>s>0?{x:1.25,y:1.1,z:.9,rz:-.35+.1*Math.sin(t*8),s:1.2}:HP.tuck(t,s),shrug:(t,s)=>({x:s*1.45,y:-.1+.05*Math.sin(t*10),z:.9,rz:s*.9,s:1.15}),cheerUp:(t,s)=>({x:s*.95,y:1.15+.08*Math.sin(t*9+s),z:.9,rz:s*.3,s:1.2}),clap:(t,s)=>({x:s*(.2+.2*(.5+.5*Math.cos(t*13))),y:-.3,z:1.05,rz:-s*.2,s:1.15}),hold:(t,s)=>({x:s*.48,y:-.62,z:1,rz:-s*.25,s:1.15}),
tuck:(t,s)=>({x:s*.7,y:-.1,z:.05,rz:0,s:0}),
wave:(t,s)=>s>0?{x:1.35,y:.2,z:.85,rz:-.2+.4*Math.sin(t*11),s:1.1}:HP.tuck(t,s),
cheeks:(t,s)=>({x:s*.78,y:-.3,z:.85,rz:-s*.35,s:1.1+.03*Math.sin(t*8)}),
pop:(t,s)=>({x:s*1.15,y:-.5,z:1,rz:s*.3,s:1.1}),
surprise:(t,s)=>({x:s*1.1,y:-.2,z:.95,rz:s*.4,s:1.1}),
cheer:(t,s)=>({x:s*1.3,y:.1+.12*Math.sin(t*9+s),z:.9,rz:s*.4,s:1.1})};
const mkS=(k,d)=>({x:0,v:0,tg:0,k,d});
const hands=[-1,1].map(sd=>{const g=new THREE.Group(),palm=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),bodyMat);palm.scale.set(.21,.2,.17);const th=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),bodyMat);th.scale.set(.095,.13,.09);th.position.set(-sd*.2,.07,.04);th.rotation.z=sd*.7;
const ol=new THREE.MeshBasicMaterial({color:0xC99A86,side:THREE.BackSide});[palm,th].forEach(m=>{const o=new THREE.Mesh(m.geometry,ol);o.scale.setScalar(1.12);m.add(o)});g.add(palm,th);g.visible=false;tiltG.add(g);
return{g,sd,sp:{x:mkS(150,11),y:mkS(150,11),z:mkS(150,11),r:mkS(170,12),s:mkS(190,14)}}});
const lShadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),decalMat(new THREE.MeshBasicMaterial({map:T_('shadow'),opacity:1})));const gRing=new THREE.Mesh(new THREE.PlaneGeometry(1,1),decalMat(new THREE.MeshBasicMaterial({map:T_('glow'),color:0xFFE3D0,opacity:0,blending:THREE.AdditiveBlending})));gRing.rotation.x=-PI/2;gRing.renderOrder=2;scene.add(gRing);lShadow.rotation.x=-PI/2;lShadow.position.y=.007;scene.add(lShadow);
/* ---------- particles, footprints, marker ---------- */
const parts=[];for(let i=0;i<64;i++){const m=new THREE.SpriteMaterial({map:T_('glow'),transparent:true,depthWrite:false}),s=new THREE.Sprite(m);s.visible=false;s.renderOrder=20;scene.add(s);parts.push({s,on:false})}
function spawn(kind,x,y,z,o={}){const p=parts.find(q=>!q.on);if(!p)return;p.on=true;p.age=0;p.life=o.life||1;p.vx=o.vx||0;p.vy=o.vy||0;p.vz=o.vz||0;p.g=o.g||0;p.size=o.size||.2;p.grow=o.grow||0;p.a=o.a??1;const m=p.s.material;m.map=T_(kind);m.color.set(o.color||0xffffff);m.depthTest=!o.top;p.s.position.set(x,y,z);p.s.scale.set(p.size,p.size,1);m.opacity=p.a;p.s.visible=true}
const feet=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.27,.43),decalMat(new THREE.MeshBasicMaterial({map:T_('foot'),opacity:0})));m.rotation.order='YXZ';m.visible=false;m.renderOrder=2;scene.add(m);feet.push({m,t0:-99})}
let footI=0,footSide=1;
function footprint(x,z,h){const f=feet[footI++%feet.length];footSide*=-1;f.m.position.set(x+Math.cos(h)*.24*footSide,.008,z-Math.sin(h)*.24*footSide);f.m.rotation.set(-PI/2,h,0);f.t0=T;f.m.visible=true}
const mark=new THREE.Mesh(new THREE.RingGeometry(.2,.26,32),decalMat(new THREE.MeshBasicMaterial({color:0xB9A6F0,opacity:0,side:THREE.DoubleSide})));mark.rotation.x=-PI/2;mark.position.y=.01;mark.renderOrder=3;scene.add(mark);let markT=-9;
/* ---------- state ---------- */
const S={sc:1,loc:'home',goId:0,landT:-9,x:0,z:.5,hop:null,path:[],onArrive:null,asleep:false,lastInput:0,expr:'idle',exprUntil:0,pose:'tuck',poseUntil:0,poseT0:0,petUntil:0,nextHeart:0,nextZ:0,nextBlink:2,blinkT:-9,dim:0,paused:false,intro:false,lean:{x:0,v:0},q:{x:0,v:0},dir:0,menu:false};
const D={wide:1,open:1,aw:0,sr:0,blush:.35,mouth:0,low:0,away:0,lx:0,ly:0},P=Object.assign({},D);
const EXPR={idle:{},calm:{open:.5,blush:.3},yawn:{aw:1,sr:1,mouth:.9,blush:.5},happy:{aw:1,blush:.9},sleep:{aw:1,sr:1,blush:.45},surprised:{wide:1.18,open:1.2,mouth:.55,blush:.25},shy:{blush:1,away:1,lx:.8,ly:-.4}};
const flash=(n,d)=>{S.expr=n;S.exprUntil=T+d};
const setPose=(n,d)=>{S.pose=n;S.poseUntil=T+d;S.poseT0=T};
let tagT;function tag(m){const t=$('#tag');t.textContent=m;t.classList.add('show');clearTimeout(tagT);tagT=setTimeout(()=>t.classList.remove('show'),1800)}
const kick=v=>{S.q.v+=v*(RM?.5:1)};
function route(x0,z0,x1,z1,d=0){if(d>3||S.loc==='bridge')return[[x1,z1]];let best=null,bt=1e9;for(const o of obst){if((o.loc||'home')!==S.loc)continue;const R=o.r+.45*Math.max(.6,S.sc)+.1,vx=x1-x0,vz=z1-z0,L2=vx*vx+vz*vz||1,t=clamp(((o.x-x0)*vx+(o.z-z0)*vz)/L2,0,1),px=x0+vx*t,pz=z0+vz*t;if(Math.hypot(px-o.x,pz-o.z)<R&&t>0&&t<1&&t<bt){bt=t;best={o,R,px,pz}}}
if(!best)return[[x1,z1]];const o=best.o;let nx=best.px-o.x,nz=best.pz-o.z,nl=Math.hypot(nx,nz);if(nl<1e-3){nx=-(z1-z0);nz=x1-x0;nl=Math.hypot(nx,nz)||1}const k=(best.R+.25)/nl;let wx=o.x+nx*k,wz=o.z+nz*k;[wx,wz]=blocked(wx,wz);return route(x0,z0,wx,wz,d+1).concat(route(wx,wz,x1,z1,d+1))}
function blocked(x,z){const lc=S.loc;if(lc==='bridge')return[clamp(x,HE-.5,VX-1.8),clamp(z,-.35,.35)];for(const o of obst){if((o.loc||'home')!==lc)continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+.8*S.sc;if(d<m){const k=d>1e-3?m/d:1;x=o.x+(d>1e-3?dx*k:m);z=o.z+(d>1e-3?dz*k:0)}}const cx=lc==='village'?VX:0,R=lc==='village'?2.05*VS:5*HS,ddx=x-cx,rr=Math.hypot(ddx,z);if(rr>R){x=cx+ddx*R/rr;z*=R/rr}return[x,z]}
function wake(){S.lastInput=T;if(S.asleep){S.asleep=false;flash('surprised',.9);setPose('surprise',.9);S.dim=Math.min(S.dim,1);hopSmall();sfx.wake();tag('Woke up')}}
function hopSmall(){S.hopStand={t0:T,d:.4,h:RM?.12:.3};kick(-.1)}
/* ---------- actions ---------- */
function hopTo(x,z,opt={}){if(!opt.keep)S.goId=(S.goId|0)+1;if(S.sit&&!opt.force){tag('Lumi is focusing. Press Stop to leave.');return}if(!opt.focus&&!opt.chase){if(FS.mode==='walking'){FS.mode='idle';panel()}cancelChase()}wake();[x,z]=blocked(x,z);const dx=x-S.x,dz=z-S.z,L=Math.hypot(dx,dz);if(L<.15){opt.arr&&opt.arr();return}const step=(opt.step||1.5)*S.sc,n=Math.ceil(L/step);S.path=[];{let px=S.x,pz=S.z;route(S.x,S.z,x,z).forEach(w=>{const sl=Math.hypot(w[0]-px,w[1]-pz),sn=Math.max(1,Math.ceil(sl/step));for(let i=1;i<=sn;i++)S.path.push([px+(w[0]-px)*i/sn,pz+(w[1]-pz)*i/sn]);px=w[0];pz=w[1]})}S.onArrive=opt.arr||null;S.dur=opt.dur||.42;S.h=(opt.h||.7)*Math.max(.6,S.sc)}
function startHop(){const to=S.path.shift(),chain=S.chainT&&T-S.chainT<.08;S.hop={ph:'wind',t0:T,wind:chain?.04:.13,fx:S.x,fz:S.z,tx:to[0],tz:to[1],dur:S.dur,h:S.h*(RM?.45:1)}}
function land(H){S.x=H.tx;S.z=H.tz;S.q.x=-.3*(RM?.5:1);S.q.v=0;const n=RM?3:6;for(let i=0;i<n;i++){const a=i/n*PI*2+Math.random();spawn('glow',S.x+Math.cos(a)*.34*S.sc,.08,S.z+Math.sin(a)*.34*S.sc,{vx:Math.cos(a)*.6,vz:Math.sin(a)*.6,vy:.3,life:.6,size:.5*S.sc,grow:1.6,a:.9,color:0xE9D3BF})}
footprint(S.x,S.z,Math.atan2(H.tx-H.fx,H.tz-H.fz));sfx.land();S.hop=null;S.chainT=T;S.landT=T;if(!S.path.length&&S.onArrive){const f=S.onArrive;S.onArrive=null;f()}}
function wave(){wake();setPose('wave',1.9);flash('happy',1.9);kick(.6);sfx.wave();tag('Hello! Wave')}
function poke(){wake();kick(-.7);flash('surprised',.6);setPose('surprise',.6);sfx.pop();tag('Poke: squish')}
function pet(d=3){wake();S.petUntil=T+d}
function nap(){if(S.asleep)return;if(FS.mode==='focus'||FS.mode==='break'){tag('Lumi is busy, no nap now');return}S.asleep=true;S.path=[];S.onArrive=null;kick(.3);tag('Nap: zzz');S.nextZ=T+.4}
function interact(){wake();if(FS.mode==='focus'||FS.mode==='break'){tag('Lumi is busy right now');return}if(festInteract())return;if(S.loc!=='home'){tag('Nothing to do right here');return}if(FS.mode==='idle'&&Math.hypot(S.x-MC.x,S.z-MC.z)<2.4){startFocus();return}let b=null,bd=1e9;trees.forEach(t=>{const d=Math.hypot(t.x-S.x,t.z-S.z);if(d<bd){bd=d;b=t}});
const shake=()=>{b.t0=T;flash('happy',1.4);setPose('cheer',1.2);hopSmall();tag('Interact: shook the tree');for(let i=0;i<(RM?3:7);i++)spawn('petal',b.x+(Math.random()-.5)*.6,.9,b.z+(Math.random()-.5)*.6,{vx:(Math.random()-.5)*.4,vy:0,g:.35,life:2.2,size:.14,color:0xffffff,a:.9})};
if(bd<1.7)shake();else{const a=Math.atan2(S.z-b.z,S.x-b.x);hopTo(b.x+Math.cos(a)*.95,b.z+Math.sin(a)*.95,{arr:shake});tag('Interact: walking to the nearest tree')}}
const ACT={star:()=>{dropStar();tag('Star dropped')},fin:()=>{if(FS.mode==='focus'||FS.mode==='break')FS.left=.05;else tag('No timer running')},wave,pet:()=>{pet(3);tag('Pet')},nap,wake:()=>{if(S.asleep)wake();else{S.lastInput=T;tag('Already awake')}},hop:()=>{const a=Math.random()*PI*2;hopTo(S.x+Math.cos(a)*1.2,S.z+Math.sin(a)*1.2)},poke,happy:()=>{wake();flash('happy',2.5)},shy:()=>{wake();flash('shy',2.5)},surprised:()=>{wake();flash('surprised',1.5);setPose('surprise',1.5)},out:()=>{wake();setPose('cheer',3)},tuck:()=>{S.poseUntil=0},interact};
document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>ACT[b.dataset.x]());
document.querySelectorAll('button').forEach(b=>b.addEventListener('click',e=>{if(e.detail)b.blur()}));
$('#bWave').onclick=wave;$('#bInt').onclick=interact;$('#bNap').onclick=nap;
/* ---------- menu ---------- */
function menu(v){S.menu=v;$('#menu').hidden=!v;if(v)$('#mResume').focus();else cv.focus({preventScroll:true})}
$('#bMenu').onclick=()=>menu(true);$('#mResume').onclick=()=>menu(false);$('#mView').onclick=()=>{CAM.tAz=0;CAM.tEl=KING.cam?.55:.82;refit();menu(false)};$('#mWave').onclick=()=>{menu(false);wave()};
/* ---------- input ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),gp=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3(),look={x:0,y:0,tx:0,ty:0,t:-99};
const setNdc=e=>{const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1)};
const hitLumi=e=>{setNdc(e);ray.setFromCamera(ndc,cam);return ray.intersectObject(proxy).length>0};
const ptrs=new Map();let drag=null,pinch0=0,z0=1;
cv.addEventListener('pointerdown',e=>{if(KING.cine){skipCine();return}cv.focus({preventScroll:true});cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});wake();
if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);z0=CAM.tZ;drag=null;return}
const hc=hitCreature(e),hk=!hc&&hitKing(e);drag={x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,mode:hc||hk?'hold':hitLumi(e)?'pet':(e.shiftKey||e.button===2)?'orbit':'pan',moved:0,az0:CAM.tAz,el0:CAM.tEl};if(hc)startHold(hc);else if(hk)kingHoldStart()});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(p){p.x=e.clientX;p.y=e.clientY}
setNdc(e);look.tx=ndc.x;look.ty=ndc.y;look.t=T;
if(ptrs.size===2){const[a,b]=[...ptrs.values()];CAM.tZ=clamp(z0*pinch0/Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)),.35,CAM.zMax);return}
if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
if(drag.mode==='hold'&&drag.moved>14){stopHold();kingHoldStop();drag.mode='pan';drag.az0=CAM.tAz;drag.el0=CAM.tEl;drag.x0=e.clientX;drag.y0=e.clientY}
if(drag.mode==='pan'&&drag.moved>6){const wpp=2*CAM.base*CAM.z*Math.tan(16*PI/180)/Math.max(1,stage.clientHeight),se=Math.max(.3,Math.sin(CAM.el)),Rm=S.loc==='village'?VR:HR;CAM.px=clamp(CAM.px-Math.cos(CAM.az)*dx*wpp-Math.sin(CAM.az)*dy*wpp/se,-Rm,Rm);CAM.pz=clamp(CAM.pz+Math.sin(CAM.az)*dx*wpp-Math.cos(CAM.az)*dy*wpp/se,-Rm,Rm);CAM.panT=T}
if(drag.mode==='orbit'&&drag.moved>6){CAM.tAz=clamp(drag.az0-(e.clientX-drag.x0)*.006,-.6,.6);CAM.tEl=clamp(drag.el0+(e.clientY-drag.y0)*.005,.6,1.15)}
else if(drag.mode==='pet'&&drag.moved>8&&hitLumi(e)){S.lastInput=T;S.petUntil=T+.7;S.lean.v+=dx*.02}});
const endPtr=e=>{ptrs.delete(e.pointerId);if(!drag)return;const d=drag;drag=null;const hc=d.mode==='hold'?HOLD.c:null,ht=HOLD.t;stopHold();kingHoldStop();if(hc&&ht<.4&&d.moved<=6&&e.type!=='pointercancel'){popCreature(hc);return}if(d.mode==='hold')return;if(e.type==='pointercancel'||d.moved>6)return;
if(tapKing(e))return;if(tapStar(e))return;if(tapFest(e))return;
if(d.mode==='pet'){poke();return}
setNdc(e);ray.setFromCamera(ndc,cam);if(ray.ray.intersectPlane(gp,hit)&&groundOK(hit)){hopTo(hit.x,hit.z);mark.position.x=hit.x;mark.position.z=hit.z;markT=T}};
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('wheel',e=>{e.preventDefault();const dy=e.deltaY*(e.deltaMode===1?16:1);if(!isFinite(dy)||!dy)return;CAM.tZ=clamp(CAM.tZ*Math.exp(clamp(dy,-120,120)*.0012),.35,CAM.zMax)},{passive:false});
const keys={};
addEventListener('keydown',e=>{const tg=e.target,ctl=tg&&/^(BUTTON|SELECT|INPUT|TEXTAREA|SUMMARY)$/.test(tg.tagName);
if(e.key==='Escape'){menu(!S.menu);return}if(S.menu)return;
if(e.key.startsWith('Arrow')){if(tg&&/^(SELECT|INPUT)$/.test(tg.tagName))return;e.preventDefault();keys[e.key]=true;wake();return}
if(e.code==='Space'&&!ctl){e.preventDefault();wave()}else if((e.key==='e'||e.key==='E')&&!(tg&&/^(INPUT|SELECT)$/.test(tg.tagName)))interact();else if((e.key==='c'||e.key==='C')&&!e.ctrlKey&&!e.metaKey&&!(tg&&/^(INPUT|SELECT)$/.test(tg.tagName)))clap()});
addEventListener('keyup',e=>{keys[e.key]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
/* ---------- time of day ---------- */
const C=h=>new THREE.Color(h);
const KF=[[0,'#FFD9C4','#FFE9DA','#EFCDB8','#FFC8A6',.42,.75,.15],[.22,'#FFF4E0','#FFF4EC','#E6EEDF','#FFFFFF',.45,.75,0],[.36,'#FFF4E0','#FFF4EC','#E6EEDF','#FFFFFF',.45,.75,0],[.52,'#CDB9F2','#E8DCFF','#B79BC8','#E2C8FF',.34,.62,.35],[.64,'#2B3142','#5B6A94','#2B3142','#8FA3E0',.14,.42,1],[.9,'#2B3142','#5B6A94','#2B3142','#8FA3E0',.14,.42,1],[1,'#FFD9C4','#FFE9DA','#EFCDB8','#FFC8A6',.42,.75,.15]].map(k=>({t:k[0],sky:C(k[1]),hs:C(k[2]),hg:C(k[3]),key:C(k[4]),ki:k[5],hi:k[6],n:k[7]}));
const cur={sky:new THREE.Color(),hs:new THREE.Color(),hg:new THREE.Color(),key:new THREE.Color(),ki:0,hi:0,n:0},cloudDay=C('#F2F2F7'),cloudNight=C('#8E97B8');
let dayT=.1;const DAY=360;
function sample(t){let i=0;while(i<KF.length-2&&t>=KF[i+1].t)i++;const a=KF[i],b=KF[i+1],u=sm(clamp((t-a.t)/(b.t-a.t),0,1));['sky','hs','hg','key'].forEach(k=>cur[k].copy(a[k]).lerp(b[k],u));cur.ki=lerp(a.ki,b.ki,u);cur.hi=lerp(a.hi,b.hi,u);cur.n=lerp(a.n,b.n,u)}
const label=t=>t<.08?'Dawn':t<.2?'Morning':t<.36?'Noon':t<.46?'Afternoon':t<.58?'Dusk':t<.92?'Night':'Dawn';
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{dayT=+b.dataset.t;$('#tSl').value=dayT});
$('#tSl').oninput=e=>{dayT=+e.target.value};
