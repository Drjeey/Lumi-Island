/* ================= P1: exploration, discoveries, minimap, occluder fade ================= */
const POIDEF=[{k:'lookout',n:'Lookout rock'},{k:'ring',n:'Mushroom ring'},{k:'bridge',n:'Footbridge'},{k:'gift',n:'Hidden gift'},{k:'chime',n:'Wind chime'},{k:'lantern',n:'Lantern path'}];
const POIPOS={home:[[-5.2,-6.4],[-6.8,1.0],[1.4,-5.4],[6.45,6.3],[3.4,8.0],[-3.8,4.6]],village:[[-3.0,-2.4],[0.45,-1.5],[1.0,3.0],[-1.6,2.5],[2.4,2.9],[3.2,-1.2]]};
const POIS=[],rockPM=mat(0xE6E4EE),woodPM=mat(0xFFE2C9);
const spk=(c,s)=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.6}));q.scale.set(s,s,1);return q};
function poiMake(k,P,x,z,icy){const g=new THREE.Group();g.position.set(x,0,z);P.add(g);const o={g,k,tick:null,r:2,cd:0,bt:-9};
if(k==='lookout'){const r1=new THREE.Mesh(GSPH,icy?mat(0xC9D6EC):rockPM);r1.scale.set(.9,.55,.8);r1.position.y=.3;const r2=new THREE.Mesh(GSPH,icy?mat(0xC9D6EC):rockPM);r2.scale.set(.5,.4,.45);r2.position.set(.15,.75,0);const st=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(.2,.09),{depth:.05,bevelEnabled:false}),new THREE.MeshBasicMaterial({color:0xFFD36A}));st.position.set(.15,1.2,0);const gl=spk(0xFFD36A,1.1);gl.position.set(.15,1.2,.05);g.add(r1,r2,st,gl);o.tick=dt=>{st.rotation.y+=dt*1.2;st.position.y=1.2+Math.sin(T*2)*.05;gl.position.y=st.position.y}}
else if(k==='ring'){o.ms=[];for(let i=0;i<8;i++){const a=i/8*PI*2,m=new THREE.Group(),sm1=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,.22,8),mat(0xFFF4E8)),cap=new THREE.Mesh(GSPH,mat(i%2?0xFFB7C9:0xE2D6FF));cap.scale.set(.2,.12,.2);cap.position.y=.25;m.add(sm1,cap);m.position.set(Math.cos(a)*.85,.11,Math.sin(a)*.85);g.add(m);o.ms.push(m)}o.r=.85;o.tick=()=>{const u=T-o.bt;o.ms.forEach((m,i)=>{m.scale.y=1+(u<1?Math.sin(u*14-i*.5)*.3*Math.exp(-u*3):0)})}}
else if(k==='bridge'){const st=new THREE.Mesh(GBOX,mat(icy?0x9CC4EE:0x8FC8F0,.4));st.scale.set(3.4,.02,.9);st.position.y=.015;g.add(st);for(let i=0;i<7;i++){const t=(i-3)/3,pl=new THREE.Mesh(GBOX,woodPM);pl.scale.set(.3,.05,.7);pl.position.set(t*.95,.16*(1-t*t)+.08,0);pl.rotation.z=-t*.35;g.add(pl)}[-1,1].forEach(s=>{const rl=new THREE.Mesh(GBOX,woodPM);rl.scale.set(1.9,.04,.04);rl.position.set(0,.3,s*.36);g.add(rl)});o.r=1.2}
else if(k==='gift'){const m=mat(0xFFB7C9,.7),bx=new THREE.Mesh(GBOX,m),rb=new THREE.Mesh(GBOX,mat(0xFFFFFF,.6)),rb2=new THREE.Mesh(GBOX,mat(0xFFFFFF,.6)),sp=spk(0xFFE9A8,.7);bx.scale.set(.34,.26,.34);bx.position.y=.1;rb.scale.set(.07,.27,.36);rb.position.y=.1;rb2.scale.set(.36,.27,.07);rb2.position.y=.1;sp.position.y=.5;g.add(bx,rb,rb2,sp);o.r=1.8;o.tick=dt=>{if(o.ft){const u=(T-o.ft)/.7;if(u>=1){g.visible=false;o.gone=1;return}g.position.y=u*.9;g.scale.setScalar(1-u*.5)}else sp.material.opacity=.3+.3*Math.sin(T*2.2)}}
else if(k==='chime'){const post=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,1.3,8),woodPM);post.position.y=.65;const bar=new THREE.Mesh(GBOX,woodPM);bar.scale.set(.9,.05,.05);bar.position.y=1.3;g.add(post,bar);o.rods=[];[0xFFB7C9,0xC9F0DA,0xE2D6FF,0xFFF0B8,0xCFE2FF].forEach((c,i)=>{const rd=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.35+i%3*.12,8),mat(c,.4));rd.position.set(-.36+i*.18,1.0-.06*(i%3),0);g.add(rd);o.rods.push(rd)});o.r=2;o.tick=()=>{const nr=o.near?1:.3;o.rods.forEach((rd,i)=>{rd.rotation.z=Math.sin(T*2.2+i)*.1*nr});if(o.near&&snd&&T>o.cd){o.cd=T+2.2;tone([1047,1319,1568,1760][Math.floor(Math.random()*4)],1040,.9,'triangle',.025)}}}
else{o.ls=[];for(let i=0;i<5;i++){const lg=new THREE.Group(),po=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.5,6),mat(0x6B6F8F)),lm=new THREE.MeshStandardMaterial({color:0xFFE9A8,emissive:0xFFD27A,emissiveIntensity:0,roughness:.5}),lb=new THREE.Mesh(GSPH,lm),gl=spk(0xFFD27A,.9);po.position.y=.25;lb.scale.setScalar(.1);lb.position.y=.55;gl.position.y=.55;gl.material.opacity=0;lg.add(po,lb,gl);const lx=i*1.1-2.2,lz=Math.sin(i*1.2)*.5;lg.position.set(lx,0,lz);g.add(lg);o.ls.push({lm,gl,lit:0,x:lx,z:lz})}o.r=2.8;o.tick=()=>{o.ls.forEach(l=>{if(!l.lit&&S.loc===o.loc&&Math.hypot(S.x-(o.wx+l.x),S.z-(o.wz+l.z))<1.1)l.lit=T;const v=l.lit?Math.min(1,(T-l.lit)*2):0;l.lm.emissiveIntensity=v;l.gl.material.opacity=.7*v})}}
return o}
['home','village'].forEach((loc,li)=>POIPOS[loc].forEach((p,i)=>{const o=poiMake(POIDEF[i].k,loc==='home'?island:vil,p[0],p[1],loc==='village');Object.assign(o,{i:li*6+i,loc,name:POIDEF[i].n,wx:loc==='home'?p[0]:VX+p[0],wz:p[1],found:SV.poi[li*6+i]?1:0});if(o.found&&o.k==='gift'){o.g.visible=false;o.gone=1}POIS.push(o)}));
function foundPoi(p){p.found=1;p.ft=T;SV.poi[p.i]=1;payOnce('p'+p.i,1);const n=SV.poi.slice(p.loc==='home'?0:6,p.loc==='home'?6:12).reduce((a,b)=>a+b,0);tag('Found: '+p.name+' ('+n+'/6)');spawnBurst('sparkle',new THREE.Vector3(p.wx,.9,p.wz),0xFFE9A8,{n:10});sfx.star();save();renderJournal();mmDirty=1}
const _rj3=renderJournal;renderJournal=function(){_rj3();const a=SV.poi.slice(0,6).reduce((x,y)=>x+y,0),b=SV.poi.slice(6).reduce((x,y)=>x+y,0);$('#jList').insertAdjacentHTML('afterbegin','<div class="je" style="grid-template-columns:1fr"><div><b>Discoveries</b><small>Home island '+a+'/6 · Frozen Village '+b+'/6</small></div></div>')};
const mm=$('#mm'),mx=mm.getContext('2d');let mmT=0,mmDirty=1;
function drawMM(){const vl=S.loc==='village',cx=vl?VX:0,R=vl?VR:HR,sc=54/R;mx.clearRect(0,0,128,128);mx.fillStyle='rgba(255,255,255,.9)';mx.beginPath();mx.arc(64,64,62,0,7);mx.fill();mx.fillStyle=vl?'#DCE6F5':'#CFF3DE';mx.beginPath();mx.arc(64,64,R*sc,0,7);mx.fill();mx.lineWidth=3;mx.strokeStyle=vl?'#9FB0D0':'#A6DDBD';mx.stroke();
POIS.forEach(p=>{if(p.loc!==(vl?'village':'home'))return;const x=64+(p.wx-cx)*sc,y=64+p.wz*sc;mx.beginPath();mx.arc(x,y,p.found?5.5:4.5,0,7);mx.fillStyle=p.found?'#F5B83D':'rgba(110,100,120,.4)';mx.fill()});
const lx=64+clamp((S.x-cx)*sc,-58,58),ly=64+clamp(S.z*sc,-58,58);mx.beginPath();mx.arc(lx,ly,7,0,7);mx.fillStyle='#FFD9C4';mx.fill();mx.lineWidth=3;mx.strokeStyle='#5b4a45';mx.stroke()}
function recentre(){const vl=S.loc==='village',cx=vl?VX:0,fw=CAM.fw||0,Rm=vl?VR:HR;CAM.px=clamp((S.x-cx)*(1-fw),-Rm,Rm);CAM.pz=clamp(S.z*(1-fw),-Rm,Rm);CAM.panT=T+60;CAM.snap=T+.8}
function refit(){CAM.px=CAM.pz=0;CAM.panT=-9;CAM.snap=T+.8;fitView()}
mm.addEventListener('pointerdown',e=>{e.stopPropagation();recentre()});mm.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();recentre()}});
$('#mCenter').onclick=()=>{recentre();menu(false)};cv.addEventListener('contextmenu',e=>e.preventDefault());
const OCC=[];
function occMake(root,sph,skip){const mats=[];root.traverse(m=>{if(!m.isMesh||m===skip||!m.material||m.material===shM)return;const orig=m.material,cl=orig.clone(),t=TINT.find(x=>x.m===orig);if(t)TINT.push({m:cl,a:t.a,b:t.b});m.material=cl;mats.push(cl)});OCC.push({sph,mats,f:1,wx:sph[0][0],wz:sph[0][2]})}
trees.forEach(t=>occMake(t.w,[[t.x,.8,t.z,.8]]));
HOUSES.forEach(H=>occMake(H.g,[[VX+H.hx,.35,H.hz,.65]],H.pane));
occMake(vtree,[[VX,.6,0,.9],[VX,1.3,0,.7],[VX,1.9,0,.5]]);
PINES.forEach(p=>occMake(p,[[VX+p.position.x,.45,p.position.z,.45]]));
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3();
const hring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,40),decalMat(new THREE.MeshBasicMaterial({color:0xFFE9A8,opacity:.5,side:THREE.DoubleSide}))),harc=new THREE.Mesh(new THREE.RingGeometry(.5,.62,40,1,PI/2,.001),new THREE.MeshBasicMaterial({color:0xF5B83D,side:THREE.DoubleSide}));hring.rotation.x=harc.rotation.x=-PI/2;hring.position.y=.07;harc.position.y=.075;const hrg=new THREE.Group();hrg.add(hring,harc);hrg.visible=false;scene.add(hrg);
let hrL=-1;
function p1Update(dt){
POIS.forEach(p=>{p.near=false;p.g.visible=!p.gone&&(CAM.z>.85||Math.hypot(p.wx-camT.x,p.wz-camT.z)<26);if(S.loc===p.loc){const dx=S.x-p.wx,dz=S.z-p.wz,d=Math.hypot(dx,dz);p.near=d<p.r;
if(p.k==='ring'&&!S.hop&&d<p.r*.9&&T>p.cd){p.cd=T+1.6;p.bt=T;S.hopStand={t0:T,d:.5,h:.9};kick(.9);flash('happy',.8);spawnBurst('sparkle',new THREE.Vector3(p.wx,.5,p.wz),0xFFB7C9,{n:8});sfx.pop();if(!p.found)foundPoi(p)}
else if(!p.found){let ok=false;if(p.k==='bridge')ok=Math.abs(dx)<1.2&&Math.abs(dz)<.8;else if(p.k==='lantern')ok=p.ls.filter(l=>l.lit).length>=2;else if(p.k!=='ring')ok=d<p.r;if(ok)foundPoi(p)}}
if(p.tick&&!p.gone)p.tick(dt)});
trees.forEach(t=>{t.g.visible=CAM.z>.85||Math.hypot(t.x-camT.x,t.z-camT.z)<28});
_a.copy(cam.position);_b.set(S.x,.5*S.sc+.35,S.z);const ab=_c.copy(_b).sub(_a),L2=ab.lengthSq()||1;
OCC.forEach(o=>{let hit=false;if(Math.hypot(o.wx-S.x,o.wz-S.z)<10){for(const s of o.sph){const px=s[0]-_a.x,py=s[1]-_a.y,pz=s[2]-_a.z,t=clamp((px*ab.x+py*ab.y+pz*ab.z)/L2,0,1);if(t>=.98)continue;const dx=_a.x+ab.x*t-s[0],dy=_a.y+ab.y*t-s[1],dz=_a.z+ab.z*t-s[2];if(dx*dx+dy*dy+dz*dz<s[3]*s[3]){hit=true;break}}}
const tg=hit?.4:1;o.f+=(tg-o.f)*Math.min(1,dt*8);const op=o.f>.985?1:o.f;o.mats.forEach(m=>{if(m.opacity!==op){m.opacity=op;m.transparent=op<.99;m.depthWrite=op>=.99}})});
const hc=HOLD.c;if(hc&&hc.state==='active'){hrg.visible=true;hrg.position.set(hc.x,0,hc.z);hrg.scale.setScalar(hc.row.size*2.6);const f=clamp(HOLD.t/1.5,0,1),v=Math.round(f*40);if(v!==hrL){hrL=v;const l=Math.max(.001,f*PI*2);harc.geometry.dispose();harc.geometry=new THREE.RingGeometry(.5,.62,40,1,PI/2-l,l)}
if(HOLD.t>=1.5&&!HOLD.tick){HOLD.tick=true;spawnBurst('star',new THREE.Vector3(hc.x,hc.row.size*1.2,hc.z),ELEM[hc.row.element].spark,{n:8,size:.22});floatText('\u2713 held',hc.x,hc.row.size*2.4+.3,hc.z,0xFFD9A0);sfx.plink()}}else{hrg.visible=false;hrL=-1}
{const pr=!!(HOLD.c||KING.holding);if(CR.hp!==pr){CR.hp=pr;$('#vHold').setAttribute('aria-pressed',pr)}}
mmT-=dt;if(mmT<=0||mmDirty){mmT=.2;mmDirty=0;drawMM()}}
renderJournal();
/* ----- drawers + village framing ----- */
const DRW=[...document.querySelectorAll('#side details')];
const fitCam=new THREE.PerspectiveCamera(32,1,.1,900),_fv=new THREE.Vector3();
function fitD(pts,ty,tz,sx,sy,el){fitCam.aspect=cam.aspect;fitCam.updateProjectionMatrix();let lo=6,hi=700;for(let i=0;i<24;i++){const d=(lo+hi)/2;fitCam.position.set(0,ty+d*Math.sin(el),tz+d*Math.cos(el));fitCam.lookAt(0,ty,tz);fitCam.updateMatrixWorld(true);let mx=0,my=0;for(const p of pts){_fv.set(p[0],p[1],p[2]).project(fitCam);mx=Math.max(mx,Math.abs(_fv.x));my=Math.max(my,Math.abs(_fv.y))}if(mx<=sx&&my<=sy)hi=d;else lo=d}return hi}
const ringPts=(R,n=28)=>Array.from({length:n},(_,i)=>[Math.cos(i/n*PI*2)*R,0,Math.sin(i/n*PI*2)*R]);
function fitView(){tagPos();if(S.loc==='bridge')return;if(cam.aspect<.7&&!CAM.elSet){CAM.elSet=1;CAM.tEl=1.15}const sh=Math.max(1,stage.clientHeight),hb=S.loc==='home'&&typeof BRG_R1!=='undefined',bot=hb?80:52,top=KING.cam?bossTop():(hb?92:64),free=clamp((sh-bot-top)/sh,.2,1),vl=S.loc==='village',base=vl?CAM.d0v:CAM.d0,el=CAM.tEl;let d;
if(KING.cam){const dW=fitD(ringPts(VR),1.1,-2.3,.4,9,el),dH=fitD(ringPts(VR).concat([[0,5.8,KZ],[-1.7,3.2,KZ],[1.7,3.2,KZ]]),1.1,-2.3,9,free,el);d=Math.max(dW,dH)}
else d=vl?fitD(ringPts(VR),.4,0,.85,.95*free,el):fitD(ringPts(typeof BRG_R1!=='undefined'&&S.loc==='home'?BRG_R1-(cam.aspect<.7?1.8:.6):HR),-.5,0,.85,.95*free,el);
CAM.tZ=CAM.zf=clamp(d/base,.2,4);CAM.zMax=Math.max(1.2,CAM.tZ)}
function frameVillage(){fitView()}
function shift(){CAM.voT=(($('#side').offsetHeight+8)-(KING.cam?bossTop():78))/2}
function reframe(){shift();if(S.loc!=='bridge')fitView()}
DRW.forEach(d=>{const b=document.createElement('button');b.type='button';b.className='b x';b.textContent='Close';b.setAttribute('aria-label','Close drawer');b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();d.open=false});d.querySelector('summary').appendChild(b);
d.addEventListener('toggle',()=>{if(d.open)DRW.forEach(o=>{if(o!==d)o.open=false});$('#side').classList.toggle('hasOpen',DRW.some(o=>o.open));shift()})});
new ResizeObserver(tagPos).observe($('#top'));new ResizeObserver(shift).observe($('#side'));new ResizeObserver(()=>{resize();reframe()}).observe(stage);addEventListener('resize',()=>{resize();reframe()});reframe();CAM.z=CAM.tZ;CAM.base=0;
