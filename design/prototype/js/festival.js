/* ----- village ----- */
const vil=new THREE.Group();vil.position.x=VX;scene.add(vil);const PINES=[];
const TINT=[],tm=(c0,c1,r=.9)=>{const m=mat(c0,r);TINT.push({m,a:new THREE.Color(c0),b:new THREE.Color(c1)});return m};
const snowM=tm(0xB9C6DD,0xF4F8FF,1);
const vTop=new THREE.Mesh(new THREE.CircleGeometry(VR,64),tm(0xBFCBE2,0xEAF1FB,1));vTop.rotation.x=-PI/2;vil.add(vTop);
{const ys=VR/6*1.5,vp=prof.map(p=>new THREE.Vector2(p.x*VR/6,p.y*ys)),g=new THREE.LatheGeometry(vp,48),pp=g.attributes.position,col=new Float32Array(pp.count*3),c1=new THREE.Color('#C9D6EC'),c2=new THREE.Color('#9FB0D0'),c3=new THREE.Color('#7684AE'),t=new THREE.Color();
for(let i=0;i<pp.count;i++){const y=-pp.getY(i)/ys;if(y<.45)t.copy(c1).lerp(c2,y/.45);else t.copy(c2).lerp(c3,clamp((y-.45)/4,0,1));col[i*3]=t.r;col[i*3+1]=t.g;col[i*3+2]=t.b}
g.setAttribute('color',new THREE.BufferAttribute(col,3));vil.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide})))}
const vCloud=new THREE.Group();[[0,0,0,1.6],[-1.4,.1,.3,1.1],[1.5,-.1,-.2,1.2],[.4,.3,1,.9],[-.5,-.1,-1,1]].forEach(a=>{const m=new THREE.Mesh(cg,cloudM);m.scale.set(a[3]*1.4,a[3]*.55,a[3]);m.position.set(a[0],a[1],a[2]);vCloud.add(m)});vCloud.position.y=-3.4;vCloud.scale.set(VS,1,VS);vil.add(vCloud);
const starShape=(ro,ri)=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?ri:ro;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}s.closePath();return s};
/* star bridge */
const bridge=[],bGeo=new THREE.ExtrudeGeometry(starShape(.45,.21),{depth:.07,bevelEnabled:true,bevelSize:.04,bevelThickness:.03,bevelSegments:2});
for(let i=0;i<7;i++){const x=HR+.2+i*(VX-VR-HR-.4)/6,g=new THREE.Group(),m=new THREE.Mesh(bGeo,new THREE.MeshStandardMaterial({color:0xFFF0B8,emissive:0xFFE39A,emissiveIntensity:.35,roughness:.6}));m.rotation.x=-PI/2;m.position.y=.04;
const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFE9A8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.4}));gl.scale.set(1.7,1.7,1);gl.position.y=.1;g.add(m,gl);g.position.set(x,0,0);g.rotation.y=i*.7;scene.add(g);bridge.push({g,gl})}
/* paths */
const HOUSES=[[-1.45,-.85,.25,0xC9F0DA],[-.35,-1.65,-.1,0xE2D6FF],[.9,-1.5,.1,0xFFF0B8],[1.75,-.3,-.3,0xCFE2FF],[-1.6,.9,.3,0xFFD9C4]].map((h0,i)=>{const h=[h0[0]*VS,h0[1]*VS,h0[2],h0[3]];const g=new THREE.Group();g.position.set(h[0],0,h[1]);g.rotation.y=h[2];const c0=new THREE.Color(0x7F8CA8).lerp(new THREE.Color(h[3]),.3).getHex();
const wall=new THREE.Mesh(new THREE.BoxGeometry(.62,.44,.5),tm(c0,h[3]));wall.position.y=.22;
const roof=new THREE.Mesh(new THREE.ConeGeometry(.56,.36,4),mat(0x4B5878));roof.rotation.y=PI/4;roof.scale.z=.8;roof.position.y=.62;
const sn=new THREE.Mesh(new THREE.ConeGeometry(.52,.34,4),snowM);sn.rotation.y=PI/4;sn.scale.z=.8;sn.position.y=.655;
const ch=new THREE.Mesh(new THREE.BoxGeometry(.1,.2,.1),mat(0x6B6F8F));ch.position.set(.18,.72,-.1);
const chs=new THREE.Mesh(new THREE.BoxGeometry(.12,.04,.12),snowM);chs.position.set(.18,.83,-.1);
const door=new THREE.Mesh(new THREE.BoxGeometry(.13,.22,.02),mat(0x3A4466));door.position.set(.14,.11,.255);
const fr=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.015),mat(0x8E9CC0));fr.position.set(-.16,.27,.253);
const wm=new THREE.MeshBasicMaterial({color:0x1B2540}),pane=new THREE.Mesh(new THREE.BoxGeometry(.15,.15,.02),wm);pane.position.set(-.16,.27,.262);
const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFC866,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));gl.scale.set(.75,.75,1);gl.position.set(-.16,.27,.36);
g.add(wall,roof,sn,ch,chs,door,fr,pane,gl);vil.add(g);obst.push({x:VX+h[0],z:h[1],r:.38,loc:'village'});
return{g,i,pane,wm,gl,ch,lit:0,gv:0,wait:0,hx:h[0],hz:h[1]}});
{const pp2=[],seg=(x0,z0,x1,z1)=>{const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/.17));for(let i=0;i<=n;i++)pp2.push([lerp(x0,x1,i/n),lerp(z0,z1,i/n)])};
seg(-VR+.2,0,-.85,0);for(let i=0;i<28;i++){const a=i/28*PI*2;pp2.push([Math.cos(a)*.85,Math.sin(a)*.85])}
HOUSES.forEach(H=>{const a=Math.atan2(H.hz,H.hx);seg(Math.cos(a)*.85,Math.sin(a)*.85,H.hx,H.hz+.5)});
const im=new THREE.InstancedMesh(new THREE.CircleGeometry(.12,10),tm(0x9FB0CE,0xD6E0F2,1),pp2.length);pp2.forEach((p,i)=>{_o.position.set(p[0],.006,p[1]);_o.rotation.set(-PI/2,0,0);_o.updateMatrix();im.setMatrixAt(i,_o.matrix)});vil.add(im)}
/* roof lights */
const NB=HOUSES.length*7,bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.03,8,6),new THREE.MeshBasicMaterial({color:0xffffff}),NB),bulbPos=[],BCOL=[0xFF8FA3,0xFFD36A,0x8FD0FF,0xB98CFF,0x8FE8B8];bulbs.frustumCulled=false;bulbs.visible=false;
HOUSES.forEach(H=>{H.g.updateMatrix();for(let k=0;k<7;k++){const v=new THREE.Vector3(-.31+k*.1033,.455-.035*Math.sin(k/6*PI),.33).applyMatrix4(H.g.matrix);bulbPos.push(v)}});
for(let i=0;i<NB;i++)bulbs.setColorAt(i,_c2.setHex(BCOL[i%5]));vil.add(bulbs);
/* lamp */
const lampM=new THREE.MeshBasicMaterial({color:0x3A4466}),lamp=new THREE.Group(),LD=new THREE.Color(0x3A4466),LW=new THREE.Color(0xFFE29A);lamp.position.set(-.8*VS,0,.45*VS);
const lpole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.045,.95,8),mat(0x4B5878));lpole.position.y=.475;const lhead=new THREE.Mesh(new THREE.SphereGeometry(.1,14,10),lampM);lhead.position.y=1;
const lampGl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFD27A,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));lampGl.scale.set(1.7,1.7,1);lampGl.position.y=1;
lamp.add(lpole,lhead,lampGl);vil.add(lamp);obst.push({x:VX-.8*VS,z:.45*VS,r:.1,loc:'village'});
/* drifts, pines */
[[-1,-.95,.9],[1.35,-.7,.7],[.15,1.4,.8],[-.55,1.55,.6],[2,-.8,.6],[-2,.5,.7]].forEach(a=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),snowM);m.scale.set(.4*a[2],.17*a[2],.3*a[2]);m.position.set(a[0]*VS,.03,a[1]*VS);vil.add(m)});
const pineM=mat(0x2A4350);[[1.9,-1.1,1],[-.9,-2.05,.9],[-1.2,1.75,.85],[2.05,.2,.8],[.3,2.15,.9]].forEach(a=>{const g=new THREE.Group(),t1=new THREE.Mesh(new THREE.ConeGeometry(.28,.55,12),pineM),t2=new THREE.Mesh(new THREE.ConeGeometry(.2,.45,12),pineM),c1=new THREE.Mesh(new THREE.ConeGeometry(.12,.1,12),snowM);t1.position.y=.4;t2.position.y=.72;c1.position.y=.93;const tr=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,.15,6),trunkM);tr.position.y=.07;g.add(tr,t1,t2,c1);g.position.set(a[0]*VS,0,a[1]*VS);g.scale.setScalar(a[2]);vil.add(g);PINES.push(g)});
/* christmas tree */
const TT=[[.8,.55,.9],[.64,1.05,.8],[.48,1.5,.7],[.32,1.9,.6]],treeM=tm(0x26404A,0x2E5A58);
const vtree=new THREE.Group(),vtr=new THREE.Mesh(new THREE.CylinderGeometry(.1,.14,.3,10),mat(0x4A4452));vtr.position.y=.1;vtree.add(vtr);
TT.forEach(t=>{const c=new THREE.Mesh(new THREE.ConeGeometry(t[0],t[2],22),treeM);c.position.y=t[1];vtree.add(c)});vil.add(vtree);obst.push({x:VX,z:0,r:.7,loc:'village'});
const tslot=(k,n,off)=>{const t=TT[k%4],f=.22+.5*((k/4|0)/Math.max(1,Math.ceil(n/4)-1)),a=k*2.4+off,r=t[0]*(1-f)+.04;return new THREE.Vector3(Math.cos(a)*r,t[1]-t[2]/2+f*t[2],Math.sin(a)*r)};
const NT=44,tbulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.045,8,6),new THREE.MeshBasicMaterial({color:0xffffff}),NT),tbPos=[];tbulbs.frustumCulled=false;tbulbs.visible=false;
for(let i=0;i<NT;i++){tbPos.push(tslot(i,NT,1.1));tbulbs.setColorAt(i,_c2.setHex(BCOL[i%5]))}vil.add(tbulbs);
const OC=[0xFF8FA3,0xFFD36A,0x8FD0FF,0xB98CFF,0x8FE8B8,0xFFB7C9],ORS=Array.from({length:12},(_,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.075,12,9),new THREE.MeshStandardMaterial({color:OC[i%6],emissive:OC[i%6],emissiveIntensity:.35,roughness:.3}));m.position.copy(tslot(i,12,0));m.scale.setScalar(.001);m.visible=false;vil.add(m);return{m,on:false,born:-9}});
const tstar=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(.24,.11),{depth:.06,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:2}),new THREE.MeshBasicMaterial({color:0xFFD36A}));tstar.position.set(0,2.32,-.03);tstar.visible=false;
const tsGl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFD36A,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));tsGl.scale.set(1.8,1.8,1);tsGl.position.set(0,2.35,0);vil.add(tstar,tsGl);
/* frozen pond */
const pvg=new THREE.Group();pvg.position.set(PVX,0,PVZ);
const pRim=new THREE.Mesh(new THREE.CircleGeometry(1,40),tm(0xAAB9D6,0xE8EEF8,.9));pRim.rotation.x=-PI/2;pRim.scale.set(.88,.64,1);pRim.position.y=.012;
const pWat=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshStandardMaterial({color:0x5D8FD0,roughness:.35}));pWat.rotation.x=-PI/2;pWat.scale.set(.75,.52,1);pWat.position.y=.02;
const frostM=new THREE.MeshStandardMaterial({map:T_('frost'),transparent:true,roughness:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),frost=new THREE.Mesh(new THREE.CircleGeometry(1,40),frostM);frost.rotation.x=-PI/2;frost.scale.set(.75,.52,1);frost.position.y=.028;
pvg.add(pRim,pWat,frost);vil.add(pvg);
/* snow */
const NS=RM?150:400,snG=new THREE.BufferGeometry(),snP=new Float32Array(NS*3),snV=new Float32Array(NS*2);
for(let i=0;i<NS;i++){snP[i*3]=(Math.random()-.5)*12;snP[i*3+1]=Math.random()*6;snP[i*3+2]=(Math.random()-.5)*11;snV[i*2]=.35+Math.random()*.5;snV[i*2+1]=Math.random()*6}
snG.setAttribute('position',new THREE.BufferAttribute(snP,3));
const snow=new THREE.Points(snG,new THREE.PointsMaterial({map:T_('dot'),color:0xffffff,size:COARSE?4:3.5,sizeAttenuation:false,transparent:true,opacity:.9,depthWrite:false,fog:false})),SNW=new THREE.Color(0xffffff),SNG=new THREE.Color(0xFFD36A);snow.position.x=VX;snow.frustumCulled=false;snow.visible=false;scene.add(snow);
/* aurora */
const aurTex=(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,'rgba(160,255,210,0)');g.addColorStop(.25,'rgba(160,255,210,.85)');g.addColorStop(.6,'rgba(190,170,255,.55)');g.addColorStop(1,'rgba(190,170,255,0)');x.fillStyle=g;x.fillRect(0,0,4,128);return new THREE.CanvasTexture(c)})();
const aur=[{z:-11,y:3.4,col:0xA8F5D2,ph:0},{z:-13,y:4.2,col:0xC8B8FF,ph:2},{z:-15,y:3.8,col:0xBFE9FF,ph:4}].map(a=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(34,7,34,1),new THREE.MeshBasicMaterial({map:aurTex,color:a.col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide}));m.position.set(VX,a.y,a.z);m.visible=false;m.frustumCulled=false;scene.add(m);return Object.assign(a,{m,base:m.geometry.attributes.position.array.slice()})});
/* wisps */
const WC=[0xA9CCFF,0xC9B8FF,0xA8EBD9],WO=[[-1.4,.5],[-1.1,-.9],[-2,-.2]],WP=[[-.9,-.4],[.75,-.75],[1.25,.1]];
const wisps=WC.map((c,i)=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.3,roughness:.55}),b=new THREE.Mesh(new THREE.SphereGeometry(.3,24,18),m);b.scale.set(1,.95,.95);
const es=[-1,1].map(s=>{const e=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),eyeMat);e.scale.set(.045,.085,.03);e.position.set(s*.1,.04,.27);return e}),gs=[-1,1].map(s=>{const q=new THREE.Mesh(new THREE.CircleGeometry(.014,8),white);q.position.set(s*.1+.014,.07,.3);return q});
const hand=new THREE.Mesh(new THREE.SphereGeometry(.075,12,9),m);hand.position.set(.31,-.02,.1);
const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.45}));gl.scale.set(1.3,1.3,1);
g.add(b,es[0],es[1],gs[0],gs[1],hand,gl);g.visible=false;scene.add(g);return{g,m,hand,i,friend:0,sc:0,wait:0,hop:-9,x:VX+WP[i][0]*VS,z:WP[i][1]*VS,ph:i*2}});
/* smoke */
const smk=Array.from({length:8},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xDCE6F6,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);return{s,t0:-9,x:0,y:0,z:0}});
/* gifts */
const GC=[0xFFB7C9,0xC9F0DA,0xE2D6FF,0xFFF0B8,0xCFE2FF,0xFFD9C4,0xB6E6CB,0xFFC8E0],GP=[['home',-6.1,5.8],['home',6.5,-5.5],['home',-.5,-4.7],['home',7.9,-1.4],['village',-.3,2.7],['village',3.2,1.2],['village',.1,-1.8],['village',-3.2,-.8]];
const GIFTS=GP.map((p,i)=>{const g=new THREE.Group(),m=mat(GC[i],.7),wm2=mat(0xFFFFFF,.6),bx=new THREE.Mesh(new THREE.BoxGeometry(.4,.3,.4),m),lid=new THREE.Mesh(new THREE.BoxGeometry(.45,.09,.45),m),r1=new THREE.Mesh(new THREE.BoxGeometry(.08,.32,.42),wm2),r2=new THREE.Mesh(new THREE.BoxGeometry(.42,.32,.08),wm2),b1=new THREE.Mesh(new THREE.SphereGeometry(.08,10,8),wm2),b2=b1.clone();
bx.position.y=.15;lid.position.y=.34;r1.position.y=r2.position.y=.16;b1.position.set(-.07,.43,0);b2.position.set(.07,.43,0);b1.scale.set(1,.7,.7);b2.scale.set(1,.7,.7);
const sp2=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('sparkle'),color:0xFFE9A8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sp2.position.y=.7;sp2.scale.setScalar(.4);
g.add(bx,lid,r1,r2,b1,b2,sp2);g.position.set(p[1],0,p[2]);g.rotation.y=i*1.3;(p[0]==='home'?island:vil).add(g);return{g,sp:sp2,loc:p[0],x:p[0]==='home'?p[1]:VX+p[1],z:p[2],got:0,anim:0,i}});
/* falling ornaments */
const orns=[];
function dropOrn(){const a=Math.random()*PI*2,lx=Math.cos(a)*(1.1+Math.random()*.3),lz=Math.sin(a)*(1.1+Math.random()*.3),col=OC[Math.floor(Math.random()*6)];
const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('orn'),color:col,transparent:true,depthTest:false,depthWrite:false})),g=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:col,transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.5}));s.scale.set(.45,.45,1);g.scale.set(1,1,1);s.renderOrder=22;g.renderOrder=21;scene.add(s,g);
orns.push({s,g,lx:VX+lx,lz,sx:VX+lx+(Math.random()-.5)*2,sz:lz+(Math.random()-.5)*2,u:0,dur:RM?10:9,state:'fall',chased:false,k:0,p0:new THREE.Vector3(),ct:0,slot:0})}
const rmOrn=o=>{scene.remove(o.s,o.g);o.s.material.dispose();o.g.material.dispose()};
/* ----- quests / state ----- */
const QD=[{k:'windows',n:5,t:'Relight 5 windows',h:'Tap a dim window in the village'},{k:'gifts',n:8,t:'Find 8 presents',h:'Look for faint sparkles on both islands'},{k:'orn',n:12,t:'Hang 12 ornaments',h:'Tap a falling ornament by the tree'},{k:'pond',n:5,t:'Warm the frozen pond',h:'Stand on the ice for 5 seconds'},{k:'wisps',n:3,t:'Greet the 3 wisps',h:'Wisps arrive once the village is lively'}];
const qv=i=>{const k=QD[i].k,q=SV.q;return k==='orn'?q.orn:k==='pond'?Math.min(5,q.pond):q[k].reduce((a,b)=>a+b,0)};
function renderQ(){const c=SV.q.done.reduce((a,b)=>a+b,0);$('#qOver').textContent=c+'/5 quests · village '+['frozen','lights on','friends home','wonderland'][FEST.state];$('#qBar').style.width=(c/5*100)+'%';
$('#qList').innerHTML=QD.map((d,i)=>{const v=qv(i),dn=SV.q.done[i],lab=d.k==='pond'?Math.floor(v)+'/5 s':Math.min(v,d.n)+'/'+d.n;return '<div class="q"><div class="qh"><span>'+d.t+'</span><b>'+(dn?'Done':lab)+'</b></div><div class="bar"><i style="width:'+Math.min(100,v/d.n*100)+'%"></i></div>'+(dn?'':'<small>'+d.h+'</small>')+'</div>'}).join('')}
const award=n=>{SV.dust+=n;save();stat()},payOnce=(id,n)=>{if(SV.pd[id])return false;SV.pd[id]=1;award(n);return true};
function questCheck(){QD.forEach((d,i)=>{if(!SV.q.done[i]&&qv(i)>=d.n){SV.q.done[i]=1;const pd=payOnce('b'+i,5);tag('Quest complete: '+d.t+(pd?' (+5 stardust)':''));sfx.star()}});
const c=SV.q.done.reduce((a,b)=>a+b,0),ns=c>=5?3:c>=3?2:c>=1?1:0;if(ns>FEST.state)setState(ns);else save();renderQ()}
function setState(n,o={}){const up=n>FEST.state;FEST.state=SV.festivalProgress=n;
if(o.instant){V.lights=n>=1?1:0;V.friends=n>=2?1:0;V.wonder=n>=3?1:0;HOUSES.forEach(H=>{H.wait=0;H.gv=H.lit?1:n>=1?.38:0});wisps.forEach(w=>{w.wait=0;w.sc=n>=2?1:0});FEST.sparkUntil=0}
else if(up)beat(n);save();renderQ()}
function beat(n){if(!RM){GL.until=T+2.4;GL.x=VX;GL.y=.9;GL.z=0;GL.zoom=.5}sfx.bell();_w.set(VX,2.1,0);spawnBurst('sparkle',_w,0xFFD36A,{n:22,size:.34,speed:2});
if(n===1){HOUSES.forEach((H,i)=>H.wait=T+.8+i*.55);tag('Lights on: the windows glow one by one')}
if(n===2){wisps.forEach((w,i)=>{w.wait=T+1+i*.7;FEST.q.push({t:w.wait,fn:()=>{spawnBurst('sparkle',new THREE.Vector3(w.x,.5,w.z),WC[i],{n:10})}})});tag('Friends are coming home')}
if(n===3){FEST.sparkUntil=T+7;sfx.melody();tag('The village is a wonderland')}}
function refreshWorld(){const q=SV.q;GIFTS.forEach((g,i)=>{g.got=q.gifts[i]?1:0;g.anim=0;g.g.visible=!g.got;g.g.position.y=0;g.g.scale.setScalar(1)});HOUSES.forEach((H,i)=>{H.lit=q.windows[i]?1:0;if(H.lit)H.wait=0});wisps.forEach((w,i)=>{w.friend=q.wisps[i]?1:0;w.wait=0});ORS.forEach((o,i)=>{o.on=i<q.orn;o.born=-9});pondV=1-clamp(q.pond/5,0,1);frostM.opacity=pondV;renderQ()}
const fresh=()=>({windows:[0,0,0,0,0],gifts:[0,0,0,0,0,0,0,0],orn:0,pond:0,wisps:[0,0,0],done:[0,0,0,0,0]});
function debugState(n){const q=SV.q=fresh();if(n>=1){q.windows.fill(1);q.done[0]=1}if(n>=2){q.gifts.fill(1);q.orn=12;q.done[1]=q.done[2]=1}if(n>=3){q.pond=5;q.wisps.fill(1);q.done[3]=q.done[4]=1}
orns.splice(0).forEach(rmOrn);refreshWorld();setState(n,{instant:n<=FEST.state});tag('Festival state '+n)}
function completeNext(){const i=SV.q.done.findIndex(d=>!d);if(i<0){tag('All quests are done');return}const q=SV.q;
if(i===0){q.windows.fill(1);HOUSES.forEach(H=>{H.lit=1;H.wait=0})}else if(i===1){q.gifts.fill(1);GIFTS.forEach(g=>{g.got=1;g.g.visible=false})}else if(i===2){q.orn=12;ORS.forEach(o=>{if(!o.on){o.on=true;o.born=T}})}else if(i===3){q.pond=5;splash()}else{q.wisps.fill(1);wisps.forEach(w=>w.friend=1)}
questCheck()}
function splash(){_w.set(VX+PVX,.15,PVZ);spawnBurst('sparkle',_w,0xDFF1FF,{n:22,size:.3,speed:2.2});spawnBurst('snow',_w,0xBFE0FF,{n:16,size:.14,speed:1.8});sfx.pop();tag('The ice is clear and warm')}
/* ----- travel and targets ----- */
function festUI(){const b=$('#bFest');b.textContent=S.loc==='home'?'Festival':S.loc==='village'?'Home':'Crossing';b.disabled=S.loc==='bridge';$('#verbs').hidden=S.loc!=='village';$('#top h1').textContent=S.loc==='village'?'Frozen Village':'Lumi Island'}
function travel(to,cb){S.noNapUntil=T+60;if(S.loc===to){cb&&cb();return}if(S.loc==='bridge')return;if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing. Stop the timer first.');return}wake();cancelChase();CAM.tZ=.62;
const out=to==='village'?[HE,0]:[VX-VR+.8,0],dest=to==='village'?[VX-VR+1.4,0]:[HE-.4,0];
hopTo(out[0],out[1],{force:true,step:1.4,arr:()=>{S.loc='bridge';festUI();hopTo(dest[0],dest[1],{force:true,keep:true,step:1.25,h:.6,arr:()=>{S.loc=to;reframe();S.noNapUntil=T+60;festUI();reframe();if(to==='village'&&!FEST.intro){FEST.intro=true;tag('Frozen Village: quiet and dim. Try tapping a window.')}cb&&cb()}})}})}
function goFor(loc,x,z,fn,item){S.noNapUntil=T+60;if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}if(S.loc==='bridge')return;wake();cancelChase();const go=()=>{hopTo(x,z,{arr:fn});if(item)item.gid=S.goId};if(S.loc===loc)go();else travel(loc,go)}
const groundOK=p=>S.loc==='home'?Math.hypot(p.x,p.z)<5.8*HS:S.loc==='village'?Math.hypot(p.x-VX,p.z)<VR+.4:S.loc==='books'?Math.hypot(p.x-BX,p.z)<(Math.abs(Math.abs(Math.atan2(p.z,p.x-BX))-PI)<.95?4.9:LBR-.5):S.loc==='concert'?(Math.hypot(p.x-MX,p.z)<MWR-1.9&&!(p.z<-2.9&&Math.abs(p.x-MX)<3.9)):S.loc==='cove'?(typeof cvOK==='function'&&cvOK(p.x,p.z)):S.loc==='planet'?Math.hypot(p.x-PLX,p.z)<6.5:S.loc==='stilt'?(typeof skOK==='function'&&skOK(p.x,p.z)):S.loc==='pond'?Math.hypot(p.x-PPX,p.z)<6:S.loc==='roost'?Math.hypot(p.x-DWX,p.z)<DWR-.6:S.loc==='nook'?Math.hypot(p.x-NKX,p.z)<NKR-.9:false;
function collectGift(g){if(g.got)return;g.got=1;g.anim=T;SV.q.gifts[g.i]=1;setPose('reach',1);flash('happy',1.4);hopSmall();spawnBurst('star',new THREE.Vector3(g.x,.5,g.z),0xFFD36A,{n:12});sfx.star();payOnce('g'+g.i,1);tag('Present found '+SV.q.gifts.reduce((a,b)=>a+b,0)+'/8');questCheck()}
function relight(H){if(H.lit)return;H.lit=1;H.wait=0;SV.q.windows[H.i]=1;setPose('reach',1.1);flash('happy',1.3);hopSmall();H.pane.getWorldPosition(_w);spawnBurst('sparkle',_w.clone(),0xFFD27A,{n:12});sfx.plink();payOnce('w'+H.i,1);tag('Window relit '+SV.q.windows.reduce((a,b)=>a+b,0)+'/5');questCheck()}
function greet(w){if(w.friend)return;w.friend=1;w.hop=T;SV.q.wisps[w.i]=1;setPose('wave',1.7);flash('happy',1.7);kick(.5);spawnBurst('sparkle',new THREE.Vector3(w.x,.5,w.z),WC[w.i],{n:14});sfx.giggle();payOnce('wi'+w.i,1);tag('New friend! '+SV.q.wisps.reduce((a,b)=>a+b,0)+'/3 wisps');questCheck()}
function chaseOrn(o){o.chased=true;o.ct=T;const a=Math.atan2(S.z-o.lz,S.x-o.lx),d=.95*Math.max(.6,S.sc);goFor('village',o.lx+Math.cos(a)*d,o.lz+Math.sin(a)*d,()=>catchOrn(o),o)}
function catchOrn(o){if(!orns.includes(o)||(o.state!=='fall'&&o.state!=='landed')){return}o.state='caught';o.k=0;o.p0.copy(o.s.position);o.slot=SV.q.orn+orns.filter(q=>q!==o&&q.state==='caught').length;setPose('reach',1.1);flash('happy',1.4);hopSmall()}
function fTargets(){const out=[];
GIFTS.forEach(g=>{if(!g.got&&!g.anim)out.push({p:new THREE.Vector3(g.x,.5,g.z),loc:g.loc,nm:'Pick up the present',sz:.7,fn:()=>goFor(g.loc,g.x,g.z,()=>collectGift(g))})});
HOUSES.forEach(H=>{if(!H.lit){const p=H.pane.getWorldPosition(new THREE.Vector3());out.push({p,loc:'village',nm:'Relight the window',sz:.35,fn:()=>goFor('village',p.x,p.z+.6,()=>relight(H))})}});
orns.forEach(o=>{if(o.state==='fall'||o.state==='landed')out.push({p:o.s.position.clone(),loc:'village',nm:'Catch the ornament',sz:.45,fn:()=>chaseOrn(o)})});
wisps.forEach(w=>{if(w.sc>.5&&!w.friend)out.push({p:new THREE.Vector3(w.x,.4,w.z),loc:'village',nm:'Say hi to the wisp',sz:.8,fn:()=>goFor('village',w.x,w.z+.9,()=>greet(w))})});return out}
function tapFest(e){if(S.loc==='bridge')return false;const r=cv.getBoundingClientRect();let b=null,bd=1e9;fTargets().forEach(t=>{_w.copy(t.p).project(cam);if(_w.z>1)return;const d=Math.hypot((_w.x+1)/2*r.width+r.left-e.clientX,(1-_w.y)/2*r.height+r.top-e.clientY);let rad=50;if(t.sz)rad=Math.max(50,t.sz/(2*cam.position.distanceTo(t.p)*Math.tan(16*PI/180))*r.height);if(d<rad&&d<bd){bd=d;b=t}});if(!b)return false;b.fn();return true}
function festInteract(){const t=fTargets().filter(a=>a.loc===S.loc);let b=null,bd=1e9;t.forEach(a=>{const d=Math.hypot(a.p.x-S.x,a.p.z-S.z);if(d<bd){bd=d;b=a}});if(!b||bd>(S.loc==='village'?4:3.2))return false;b.fn();return true}
$('#bFest').onclick=()=>{if(KING.cine){skipCine();return}if(KING.active)leaveKing();if(S.loc==='home')travel('village');else if(S.loc==='village')travel('home')};
document.querySelectorAll('[data-fs]').forEach(b=>b.onclick=()=>debugState(+b.dataset.fs));$('#dNext').onclick=completeNext;$('#dOrn').onclick=()=>{if(SV.q.orn+orns.length>=12){tag('Enough ornaments already');return}dropOrn();tag(S.loc==='village'?'Ornament dropped':'Ornament dropped in the village')};$('#dReset').onclick=()=>{debugState(0);tag('Festival reset')};
/* ----- environment ----- */
const VSK=new THREE.Color(0x27304C),VSK3=new THREE.Color(0x344677),VHS=new THREE.Color(0x8196C8),VHG=new THREE.Color(0x2E3758),VKY=new THREE.Color(0xAFC4FF),WD=new THREE.Color(0x1B2540),WW=new THREE.Color(0xFFD27A);
function festEnv(){vilW=sm(clamp((camT.x-11)/6,0,1));if(vilW<.002)return;const w=vilW,p=clamp(V.lights*.4+V.friends*.25+V.wonder*.35,0,1);cur.sky.lerp(_c2.copy(VSK).lerp(VSK3,p),w);cur.hs.lerp(VHS,w);cur.hg.lerp(VHG,w);cur.key.lerp(VKY,w);cur.hi=lerp(cur.hi,.42+.25*p,w);cur.ki=lerp(cur.ki,.3+.2*p,w);cur.n=lerp(cur.n,1,w);const dk=KING.dark*w;if(dk>.002){cur.sky.multiplyScalar(1-.45*dk);cur.hi*=1-.3*dk;cur.ki*=1-.3*dk}}
/* ----- per frame ----- */
function festival(dt){
for(let i=FEST.q.length-1;i>=0;i--){if(T>=FEST.q[i].t){const f=FEST.q[i].fn;FEST.q.splice(i,1);f()}}
const mv=(x,t,rt)=>x<t?Math.min(t,x+dt*rt):Math.max(t,x-dt*rt);
V.lights=mv(V.lights,FEST.state>=1?1:0,.28);V.friends=mv(V.friends,FEST.state>=2?1:0,.5);V.wonder=mv(V.wonder,(FEST.state>=3||SV.kingWarmed||KING.treeLit)?1:0,.25);
const wv=clamp(V.lights*.45+V.friends*.25+V.wonder*.3,0,1);if(Math.abs(wv-warmV)>.004){warmV=wv;TINT.forEach(t=>t.m.color.copy(t.a).lerp(t.b,wv))}
HOUSES.forEach(H=>{const tg=H.lit?1:FEST.state>=1?.38:0;if(T>=H.wait)H.gv+=(tg-H.gv)*Math.min(1,dt*2.5);H.wm.color.copy(WD).lerp(WW,H.gv);H.gl.material.opacity=H.gv*(.75+.1*Math.sin(T*3+H.i))});
const L=clamp((V.lights-.1)*1.5,0,1);lampM.color.copy(LD).lerp(LW,L);lampGl.material.opacity=L*(.8+.1*Math.sin(T*2.2));
bulbs.visible=V.lights>.02;if(bulbs.visible){for(let i=0;i<NB;i++){const s=clamp(V.lights*(NB+6)-i,0,1)*(RM?1:.8+.2*Math.sin(T*3+i*1.7));_o.position.copy(bulbPos[i]);_o.scale.setScalar(Math.max(.001,s));_o.rotation.set(0,0,0);_o.updateMatrix();bulbs.setMatrixAt(i,_o.matrix)}bulbs.instanceMatrix.needsUpdate=true}
tbulbs.visible=V.wonder>.02;if(tbulbs.visible){for(let i=0;i<NT;i++){const s=clamp(V.wonder*(NT+8)-tbRank[i],0,1)*(RM?1:.85+.15*Math.sin(T*2.5+i));_o.position.copy(tbPos[i]);_o.scale.setScalar(Math.max(.001,s));_o.rotation.set(0,0,0);_o.updateMatrix();tbulbs.setMatrixAt(i,_o.matrix)}tbulbs.instanceMatrix.needsUpdate=true}
{const sp=easeBack(clamp((V.wonder-.7)/.3,0,1));tstar.visible=sp>.01;tstar.scale.setScalar(Math.max(.001,sp));tstar.rotation.y=CAM.az;tsGl.material.opacity=sp*(.7+.15*Math.sin(T*2));tsGl.scale.setScalar(1.8*(.9+.1*Math.sin(T*3)))}
ORS.forEach((o,i)=>{const on=i<SV.q.orn;if(on&&!o.on){o.on=true;o.born=T}if(!on)o.on=false;const s=o.on?(o.born<-5?1:easeBack(clamp((T-o.born)/.5,0,1))):0;o.m.visible=s>.01;o.m.scale.setScalar(Math.max(.001,s))});
/* aurora */
const aA=vilW*(.25+.3*(V.lights*.3+V.friends*.3+V.wonder*.4));aur.forEach(a=>{a.m.visible=aA>.01;if(!a.m.visible)return;a.m.material.opacity=aA*(a.ph?.7:1);const pa=a.m.geometry.attributes.position,ar=pa.array;for(let i=0;i<pa.count;i++){const bx=a.base[i*3],by=a.base[i*3+1];ar[i*3+2]=Math.sin(bx*.35+T*.4+a.ph)*1.2;ar[i*3+1]=by+(by>0?Math.sin(bx*.5+T*.3+a.ph)*.5:0)}pa.needsUpdate=true});
/* snow */
snow.visible=vilW>.02;if(snow.visible){FEST.gold+=((T<FEST.sparkUntil?1:0)-FEST.gold)*Math.min(1,dt*1.5);const spd=lerp(1,.5,V.lights)*lerp(1,.4,FEST.gold)*(RM?.6:1);snow.material.color.copy(SNW).lerp(SNG,FEST.gold);const a=snG.attributes.position.array;for(let i=0;i<NS;i++){a[i*3+1]-=snV[i*2]*spd*dt;a[i*3]+=Math.sin(T*.5+snV[i*2+1])*.1*dt;if(a[i*3+1]<0)a[i*3+1]=6}snG.attributes.position.needsUpdate=true}
/* wisps */
wisps.forEach((w,i)=>{const tg=FEST.state>=2&&T>=w.wait?1:0;w.sc+=(tg-w.sc)*Math.min(1,dt*3);w.g.visible=w.sc>.03;if(!w.g.visible)return;
if(w.friend){const k=.55+.6*S.sc,tx=S.x+WO[i][0]*k,tz=S.z+WO[i][1]*k,f=1-Math.exp(-dt*1.1);w.x+=(tx-w.x)*f;w.z+=(tz-w.z)*f}
const hp=Math.max(0,Math.sin((T-w.hop)*9))*(T-w.hop<.7?.25:0);w.g.position.set(w.x,.42+Math.sin(T*1.8+w.ph)*.06+(w.friend?.12:0)+hp,w.z);w.g.scale.setScalar(Math.max(.01,easeBack(clamp(w.sc,0,1))));w.g.rotation.y=CAM.az;
w.hand.position.y=-.02+(w.friend?.04:Math.max(0,Math.sin(T*5+w.ph))*.14);w.m.emissiveIntensity=w.friend?.55:.3});
/* chimney smoke */
if(FEST.state>=2&&vilW>.05&&T>FEST.nextSmoke){FEST.nextSmoke=T+1.1;const H=HOUSES[[1,3,0,2,4][(smkI++)%5]];H.ch.getWorldPosition(_w);const p=smk.find(q=>T-q.t0>3.2)||smk[0];p.t0=T;p.x=_w.x;p.y=_w.y+.12;p.z=_w.z}
smk.forEach(p=>{const u=(T-p.t0)/3.2;if(u>=1||u<0){p.s.visible=false;return}p.s.visible=true;p.s.position.set(p.x+u*.18,p.y+u*.9,p.z);p.s.scale.setScalar(.18+u*.5);p.s.material.opacity=.5*(1-u)*Math.min(1,u*6)});
/* pond: stand 5 s */
if(S.loc==='village'&&!S.hop&&!S.sit&&SV.q.pond<5){const px=(S.x-VX-PVX)/.75,pz=(S.z-PVZ)/.52;if(px*px+pz*pz<1.3){SV.q.pond+=dt;if(!FEST.onIce){FEST.onIce=1;S.noNapUntil=T+60;tag('Standing on the ice. It is warming up.')}FEST.iceSp-=dt;if(FEST.iceSp<=0){FEST.iceSp=1;spawnBurst('sparkle',new THREE.Vector3(S.x,.15,S.z),0xCFE8FF,{n:6,size:.18,speed:.8})}
if(T>FEST.qT){FEST.qT=T+.5;renderQ()}if(SV.q.pond>=5){SV.q.pond=5;splash();questCheck()}}else FEST.onIce=0}
pondV+=((1-clamp(SV.q.pond/5,0,1))-pondV)*Math.min(1,dt*3);frostM.opacity=pondV;frost.visible=pondV>.01;
/* gifts */
GIFTS.forEach(g=>{if(g.got&&!g.anim){return}if(g.anim){const u=(T-g.anim)/.7;if(u>=1){g.anim=0;g.g.visible=false;return}g.g.position.y=u*.9;g.g.scale.setScalar(1-u*.5);g.sp.material.opacity=1-u;return}g.sp.material.opacity=.35+.35*Math.sin(T*2.2+g.i*1.7);g.sp.scale.setScalar(.34+.1*Math.sin(T*2.2+g.i*1.7));g.sp.material.rotation=T*.4});
/* ornaments */
if(T>FEST.nextOrn){FEST.nextOrn=T+6+Math.random()*2;if(S.loc==='village'&&!KING.active&&!SV.q.done[2]&&orns.length<2&&SV.q.orn+orns.length<12)dropOrn()}
for(let i=orns.length-1;i>=0;i--){const o=orns[i];
if(o.state==='fall'){if(o.chased&&(o.gid!==undefined&&S.goId!==o.gid||T-o.ct>10))o.chased=false;o.u=Math.min(o.chased?.79:1,o.u+dt/o.dur*(o.chased?.3:1));const u=o.u;o.s.position.set(lerp(o.sx,o.lx,u)+Math.sin(T*2+i)*.1*(1-u),lerp(6,.2,u),lerp(o.sz,o.lz,u));o.g.position.copy(o.s.position);o.s.material.rotation=Math.sin(T*1.6)*.25;
if(o.u>=1){o.state='landed';o.exp=T+20;o.s.position.set(o.lx,.22,o.lz);o.g.position.copy(o.s.position);spawnBurst('sparkle',o.s.position.clone(),0xFFFFFF,{n:5,size:.14,speed:.6})}}
else if(o.state==='landed'){if(o.chased){o.exp+=dt;if(T-o.ct>10||(o.gid!==undefined&&S.goId!==o.gid))o.chased=false}if(o.exp<=T){orns.splice(i,1);rmOrn(o)}else{const a=clamp((o.exp-T)/3,0,1);o.s.material.opacity=a;o.g.material.opacity=a*(.45+.25*Math.sin(T*2.4+i));o.g.scale.setScalar(1.1+.15*Math.sin(T*2.4+i));o.s.position.y=.22+.03*Math.sin(T*2+i)}}
else{o.k+=dt/.5;const k=sm(clamp(o.k,0,1));_w.copy(tslot(o.slot,12,0));_w.x+=VX;o.s.position.lerpVectors(o.p0,_w,k);o.g.position.copy(o.s.position);o.s.scale.setScalar(.45*(1-.6*k));if(o.k>=1){orns.splice(i,1);rmOrn(o);SV.q.orn++;spawnBurst('sparkle',_w.clone(),0xFFD36A,{n:10,size:.2});sfx.plink();payOnce('o'+SV.q.orn,1);tag('Ornament hung '+SV.q.orn+'/12');questCheck()}}}
/* bridge */
bridge.forEach((b,i)=>{const p=.5+.5*Math.sin(T*2-i*.7);b.g.scale.setScalar(1+.05*p);b.gl.material.opacity=.3+.25*p});
fxStep(dt);feelStep(dt);projStep(dt);moveStep(dt);creatures(dt);elemStep(dt);kingStep(dt);powerStep(dt);advStep(dt);wsStep(dt);woodStep(dt);santaStep(dt);kingUpdate(dt);p1Update(dt);
if(T>FEST.svT){FEST.svT=T+6;if(SV.q.pond>0&&SV.q.pond<5)save()}}
refreshWorld();setState(SV.festivalProgress,{instant:true});wisps.forEach((w,i)=>{if(w.friend){w.x=S.x+WO[i][0];w.z=S.z+WO[i][1]}});festUI();
