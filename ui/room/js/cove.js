/* ================= W1: Dockside Cove =================
   A round sand islet with a campfire, a snack stall, a noticeboard, a hammock and palms, and three wooden piers
   reaching over teal water to boat moorings. Original soft pastel clay design (inspired by the idea of a dock island).
   Lumi can only walk on sand and planks (the walking map is the islet circle plus three plank strips and their end
   platforms), taps follow the planks, boats carry you between piers, and fishing is a calm, can't-fail timer (this
   is the place that shows off Lumi's Focus feature). Reduced motion keeps everything still. */
const CVX=-140,CVR=4.1,CV_PIERS=[{th:PI/2,len:8.6,col:0xFFB6C1},{th:PI*7/6,len:7.6,col:0xB5E0FF},{th:PI*11/6,len:8.1,col:0xFFE9A0}];
CV_PIERS.forEach(p=>{p.ux=Math.cos(p.th);p.uz=Math.sin(p.th);p.nx=-p.uz;p.nz=p.ux;p.ax=p.ux*(CVR-1.2);p.az=p.uz*(CVR-1.2);p.bx=p.ux*(CVR+p.len);p.bz=p.uz*(CVR+p.len);p.L=Math.hypot(p.bx-p.ax,p.bz-p.az);
 p.mx=p.bx+p.nx*2.5-p.ux*.3;p.mz=p.bz+p.nz*2.5-p.uz*.3;p.fx=p.bx+p.ux*3.2;p.fz=p.bz+p.uz*3.2});
const CV_FISH=[{id:'minnow',n:'Pebble Minnow',c:0xB9C4D6,w:5},{id:'snap',n:'Sunny Snapper',c:0xFFC857,w:4},{id:'koi',n:'Moon Koi',c:0xF5F0FF,w:3},{id:'puff',n:'Bubble Puffer',c:0xFFA8C8,w:3},{id:'eel',n:'Ribbon Eel',c:0x8EE3C8,w:2},{id:'ray',n:'Star Ray',c:0xA48BFF,w:2},{id:'trout',n:'Rainbow Trout',c:0x6FD0FF,w:2},{id:'whale',n:'Tiny Whale',c:0x7AA7FF,w:1}];
SV.cv=Object.assign({fish:[],n:0,v:0},RAW_SAVE.cv&&typeof RAW_SAVE.cv==='object'?RAW_SAVE.cv:{});if(!Array.isArray(SV.cv.fish))SV.cv.fish=[];
const CV={in:false,busy:false,vt:0,w:0,fish:null,ride:null,tide:0,boats:[],lanterns:[],bobber:null,line:null,fl:null,flags:[],fire:[],rip:[],obsts:[]};
const CG=new THREE.Group();CG.position.x=CVX;CG.visible=false;scene.add(CG);
const cvBox=new THREE.BoxGeometry(1,1,1),cvSph=new THREE.SphereGeometry(1,18,12),cvCyl=new THREE.CylinderGeometry(1,1,1,16),cvCone=new THREE.ConeGeometry(1,1,14);
const cvM=(g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,p=CG)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o};
const cvEm=(c,i=.6)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,emissive:c,emissiveIntensity:i});
const cvSand=mat(0xF5CBA7,.95),cvSandD=mat(0xE3A97C,.95),cvWood=mat(0xC98A5E,.9),cvWoodD=mat(0x9C6544,.9),cvWoodL=mat(0xE0AE82,.9),cvStone=mat(0xB8B2C4,.9),cvPink=mat(0xFF8FA3,.8),cvCream=mat(0xFFF3E6,.85),cvLeaf=mat(0x7FCB8E,.85);
const cvObst=(x,z,r)=>obst.push({x:CVX+x,z,r,loc:'cove'});
/* --- water, islet --- */
{const wat=new THREE.Mesh(new THREE.CircleGeometry(60,56),new THREE.MeshStandardMaterial({color:0x58B8C9,roughness:.35}));wat.rotation.x=-PI/2;wat.position.y=-.42;CG.add(wat);CV.water=wat;
 const gc=document.createElement('canvas');gc.width=gc.height=256;{const g=gc.getContext('2d'),r=g.createRadialGradient(128,128,20,128,128,126);r.addColorStop(0,'rgba(170,236,232,.95)');r.addColorStop(.55,'rgba(140,222,226,.6)');r.addColorStop(1,'rgba(120,210,220,0)');g.fillStyle=r;g.fillRect(0,0,256,256)}const sh=new THREE.Mesh(new THREE.PlaneGeometry(34,34),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(gc),transparent:true,depthWrite:false}));sh.rotation.x=-PI/2;sh.position.y=-.4;CG.add(sh);
 cvM(cvCyl,cvSand,0,-.27,0,CVR,.55,CVR);cvM(cvCyl,cvSandD,0,-.52,0,CVR*.94,.5,CVR*.94);const under=cvM(cvCone,cvSandD,0,-2,0,CVR*.9,3,CVR*.9);under.rotation.x=PI;
 const rim=new THREE.Mesh(new THREE.TorusGeometry(CVR,.1,8,56),cvSandD);rim.rotation.x=PI/2;rim.position.y=.01;CG.add(rim);
 /* ripple rings on the water */
 for(let i=0;i<7;i++){const r=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:0,depthWrite:false}));r.rotation.x=-PI/2;r.position.y=-.38;CG.add(r);CV.rip.push({m:r,t:i*1.2,x:0,z:0})}}
/* --- campfire in a ring of stones --- */
{for(let i=0;i<11;i++){const a=i/11*PI*2;cvM(cvBox,cvStone,Math.cos(a)*1.05,.1,Math.sin(a)*1.05,.3,.2,.24).rotation.y=-a}
 [0,1.9,3.8].forEach(a=>{const l=cvM(cvCyl,cvWoodD,0,.18,0,.09,.95,.09);l.rotation.z=PI/2-.22;l.rotation.y=a});
 [[.34,.62,0xFFD36A],[.26,.9,0xFF9A3D],[.18,1.15,0xFF6F4D]].forEach((f,i)=>{const m=cvM(cvCone,cvEm(f[2],1.1),0,.42+i*.08,0,f[0],f[1]*.7,f[0]);CV.fire.push({m,b:f[1]*.7,ph:i*1.7})});
 CV.glow=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFB060,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));CV.glow.scale.set(3.4,3.4,1);CV.glow.position.set(0,.8,0);CG.add(CV.glow);
 CV.light=new THREE.PointLight(0xFFA050,.2,9);CV.light.position.set(0,1.2,0);CG.add(CV.light);cvObst(0,0,1.15)}
/* --- the snack stall (striped awning) --- */
function cvSign(text,w,h,bg,fg,sub){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle=fg;g.lineWidth=10;g.strokeRect(10,10,c.width-20,c.height-20);g.fillStyle=fg;g.textAlign='center';g.font='bold '+(sub?66:78)+'px system-ui,sans-serif';g.fillText(text,c.width/2,sub?c.height*.46:c.height*.62,470);if(sub){g.font='bold 40px system-ui,sans-serif';g.fillText(sub,c.width/2,c.height*.78,470)}const t=new THREE.CanvasTexture(c);t.anisotropy=4;return new THREE.MeshStandardMaterial({map:t,roughness:.8})}
{const g=new THREE.Group();g.position.set(-2.4,0,-2.2);g.rotation.y=PI*.2;CG.add(g);
 cvM(cvBox,cvWood,0,.45,0,2.1,.9,.8,g);cvM(cvBox,cvWoodL,0,.92,.02,2.2,.08,.9,g);cvM(cvBox,cvWoodD,0,.9,-.72,2.1,1.8,.14,g);
 [-1,1].forEach(s=>cvM(cvCyl,cvWoodD,s*1.0,1.1,.4,.06,2.2,.06,g));
 for(let i=0;i<6;i++){const m=cvM(cvBox,i%2?cvCream:cvPink,-1.02+i*.41,2.1,.1,.4,.07,1.25,g);m.rotation.x=.3}
 const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.5),cvSign('FISH & TREATS',3,1,'#FFF3E6','#C24F6B'));sg.position.set(0,2.55,-.62);g.add(sg);
 [[-.6,.1],[.4,-.1]].forEach(([x,z],i)=>cvM(cvCyl,i?cvEm(0xFFC857,.3):cvEm(0x8EE3C8,.3),x,1.08,.1,.1,.26,.1,g));cvM(cvBox,cvWoodL,.85,.14,.55,.5,.28,.5,g);cvM(cvBox,cvWoodL,.85,.42,.55,.4,.26,.4,g);cvObst(-2.4,-2.2,1.25)}
/* --- the noticeboard: today's catch --- */
{const g=new THREE.Group();g.position.set(2.7,0,-2.7);g.rotation.y=-PI*.18;CG.add(g);[-.8,.8].forEach(s=>cvM(cvCyl,cvWoodD,s,.9,0,.07,1.8,.07,g));
 cvM(cvBox,cvWood,0,1.55,0,2,1.25,.1,g);CV.bc=document.createElement('canvas');CV.bc.width=512;CV.bc.height=320;CV.bt=new THREE.CanvasTexture(CV.bc);const bd=new THREE.Mesh(new THREE.PlaneGeometry(1.84,1.14),new THREE.MeshStandardMaterial({map:CV.bt,roughness:.85}));bd.position.set(0,1.55,.06);g.add(bd);cvObst(2.7,-2.7,.95)}
function cvBoard(){const c=CV.bc,g=c.getContext('2d');g.fillStyle='#FFF3E6';g.fillRect(0,0,512,320);g.strokeStyle='#C98A5E';g.lineWidth=12;g.strokeRect(6,6,500,308);g.fillStyle='#8A4F5E';g.textAlign='center';g.font='bold 44px system-ui,sans-serif';g.fillText("TODAY'S CATCH",256,62);
 CV_FISH.forEach((f,i)=>{const x=70+(i%4)*124,y=140+Math.floor(i/4)*98,got=SV.cv.fish.includes(f.id);g.fillStyle=got?'#'+f.c.toString(16).padStart(6,'0'):'#E5DDE8';g.beginPath();g.ellipse(x,y,38,22,0,0,7);g.fill();g.beginPath();g.moveTo(x+30,y);g.lineTo(x+58,y-18);g.lineTo(x+58,y+18);g.fill();if(got){g.fillStyle='#3a2a60';g.beginPath();g.arc(x-18,y-5,4,0,7);g.fill()}});
 g.fillStyle='#8A4F5E';g.font='bold 30px system-ui,sans-serif';g.fillText(SV.cv.fish.length+' of '+CV_FISH.length+' kinds  ·  '+SV.cv.n+' fish',256,296);CV.bt.needsUpdate=true}
cvBoard();
/* --- umbrella, lounger, hammock, palms, flag, crates --- */
{const g=new THREE.Group();g.position.set(2.5,0,1.9);CG.add(g);cvM(cvCyl,cvWoodL,0,.9,0,.05,1.8,.05,g);const um=cvM(cvCone,cvPink,0,1.9,0,1.15,.5,1.15,g);for(let i=0;i<4;i++){const s=cvM(cvCone,cvCream,0,1.91,0,1.16,.5,1.16,g);s.rotation.y=i*PI/2;s.scale.set(.06,.5,1.16);}
 const lg=cvM(cvBox,cvCream,-.2,.22,.9,.9,.12,1.8,g);cvM(cvBox,cvPink,-.2,.38,.4,.9,.08,.5,g).rotation.x=-.5;cvObst(2.5,1.9,.8)}
{const g=new THREE.Group();g.position.set(-1.1,0,2.9);g.rotation.y=.25;CG.add(g);[-1.4,1.4].forEach(s=>{const p=cvM(cvCyl,cvWood,s,.85,0,.1,1.7,.1,g);p.rotation.z=s*-.06});
 const h=cvM(cvSph,mat(0xA8DCE6,.9),0,.55,0,1.4,.14,.5,g);CV.ham=h;cvObst(-1.1,2.9,.55)}
function cvPalm(x,z,s,rot){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;g.scale.setScalar(s);CG.add(g);let px=0,py=0;for(let i=0;i<4;i++){const seg=cvM(cvCyl,i%2?cvWoodL:cvWood,px,py+.4,0,.15-i*.012,.85,.15-i*.012,g);seg.rotation.z=-.16;px+=.14;py+=.8}
 for(let i=0;i<7;i++){const a=i/7*PI*2,f=cvM(cvCone,i%2?cvLeaf:mat(0x5FB77A,.85),px+Math.cos(a)*.55,py+.15,Math.sin(a)*.55,.2,1.3,.12,g);f.rotation.z=Math.cos(a)*-1.2;f.rotation.x=Math.sin(a)*1.2;f.rotation.order='YXZ'}cvM(cvSph,mat(0x9C6544,.8),px,py,.1,.14,.14,.14,g);cvM(cvSph,mat(0x9C6544,.8),px+.1,py-.1,-.12,.13,.13,.13,g);cvObst(x,z,.4);return g}
CV.palms=[cvPalm(-3.2,.4,1,.6),cvPalm(3.3,.6,.85,-.4)];
{const g=new THREE.Group();g.position.set(3.1,0,-.9);CG.add(g);cvM(cvCyl,cvWoodL,0,1.5,0,.04,3,.04,g);const fl=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.8,6,1),new THREE.MeshStandardMaterial({color:0xFFFFFF,side:THREE.DoubleSide,roughness:.8}));const c=document.createElement('canvas');c.width=256;c.height=160;const x=c.getContext('2d');x.fillStyle='#B9A6F0';x.fillRect(0,0,256,160);x.fillStyle='#FFF7EA';x.beginPath();x.ellipse(120,86,62,34,0,0,7);x.fill();x.beginPath();x.moveTo(176,86);x.lineTo(224,48);x.lineTo(218,92);x.lineTo(224,128);x.fill();x.fillStyle='#3a2a60';x.beginPath();x.arc(84,76,6,0,7);x.fill();x.strokeStyle='#8F6AD8';x.lineWidth=6;x.beginPath();x.moveTo(96,98);x.quadraticCurveTo(116,114,138,98);x.stroke();fl.material.map=new THREE.CanvasTexture(c);fl.position.set(.7,2.55,0);g.add(fl);CV.flag=fl;cvObst(3.1,-.9,.25)}
[[-.9,-3.6],[-.2,-3.7],[1.2,3.3]].forEach(([x,z],i)=>{cvM(cvBox,i%2?cvWood:cvWoodL,x,.24,z,.55,.48,.55).rotation.y=i*.7;if(i===0)cvM(cvBox,cvWoodL,x+.1,.7,z,.42,.4,.42).rotation.y=.4;cvObst(x,z,.4)});
/* --- the piers: planks, posts, rails, lanterns, end platforms, boats --- */
{const planks=[],posts=[];CV_PIERS.forEach((p,pi)=>{const n=Math.ceil(p.L/.34);for(let i=0;i<=n;i++){const t=i/n;planks.push({x:p.ax+(p.bx-p.ax)*t,z:p.az+(p.bz-p.az)*t,r:Math.atan2(p.ux,p.uz),w:1.5,l:.3,sh:(i*37%7)/7,c:pi});}
  for(let i=0;i<=Math.ceil(p.L/1.5);i++){const t=Math.min(1,i*1.5/p.L);[-1,1].forEach(s=>posts.push({x:p.ax+(p.bx-p.ax)*t+p.nx*.78*s,z:p.az+(p.bz-p.az)*t+p.nz*.78*s,i,s,pi}))}
  /* end platform */for(let i=0;i<9;i++){planks.push({x:p.bx+p.ux*.25+p.nx*(((i%3)-1)*.9)*0+p.nx*0,z:p.bz+p.uz*.25,r:Math.atan2(p.ux,p.uz),w:3.1,l:.3,sh:i/9,c:pi,pl:i})}});
 const im=new THREE.InstancedMesh(cvBox,new THREE.MeshStandardMaterial({roughness:.9}),planks.length);const col=new THREE.Color(),mx=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 planks.forEach((p,i)=>{let off=0,pz=p.pl!==undefined?(p.pl-4)*.34:0;e.set(0,p.r,0);q.setFromEuler(e);const ux=Math.sin(p.r),uz=Math.cos(p.r);mx.compose(new THREE.Vector3(p.x+ux*pz,.02+(p.sh%2)*.012,p.z+uz*pz),q,new THREE.Vector3(p.w,.1,p.l));im.setMatrixAt(i,mx);col.setHex(0xD9A06E).lerp(new THREE.Color(0xB98259),p.sh*.8);im.setColorAt(i,col)});CG.add(im);
 const pm=new THREE.InstancedMesh(cvCyl,cvWoodD,posts.length);posts.forEach((p,i)=>{mx.compose(new THREE.Vector3(p.x,-.1+(p.i%2?.05:0),p.z),new THREE.Quaternion(),new THREE.Vector3(.1,1.05+(p.i%2?.1:0),.1));pm.setMatrixAt(i,mx)});CG.add(pm);
 posts.forEach(p=>{if(p.i%2===0){const l=cvM(cvSph,cvEm(0xFFD36A,.35),p.x,.62,p.z,.11);CV.lanterns.push(l)}});
 /* rope rails between the posts */
 CV_PIERS.forEach(p=>{[-1,1].forEach(s=>{const rope=cvM(cvBox,mat(0xE8D2B0,.9),p.ax+(p.bx-p.ax)/2+p.nx*.78*s,.44,p.az+(p.bz-p.az)/2+p.nz*.78*s,.03,.03,p.L);rope.rotation.y=Math.atan2(p.ux,p.uz)+PI/2*0;rope.rotation.y=Math.atan2(p.ux,p.uz)})});
 /* boats at each pier end */
 const bc=[0xFFB6C1,0xB5E0FF,0xFFE9A0];CV_PIERS.forEach((p,i)=>{const g=cvBoatMesh(bc[i]);g.position.set(p.mx,-.38,p.mz);g.rotation.y=Math.atan2(p.ux,p.uz)+PI/2;CG.add(g);CV.boats.push({g,p,i,bx:p.mx,bz:p.mz,ph:i*2});
  /* a lantern pole and a bollard on every pier end */cvM(cvCyl,cvWoodD,p.bx+p.nx*1.3,.35,p.bz+p.nz*1.3,.13,.8,.13)});
 /* the ferry boat used while riding */CV.ferry=cvBoatMesh(0xFFC9A8);CV.ferry.visible=false;CV.ferry.scale.setScalar(1.15);CG.add(CV.ferry)}
function cvBoatMesh(c){const g=new THREE.Group();const hull=new THREE.Mesh(new THREE.SphereGeometry(1,20,12,0,PI*2,PI/2,PI/2),mat(c,.8));hull.rotation.x=PI;hull.scale.set(1.5,.55,.75);g.add(hull);const inn=new THREE.Mesh(new THREE.SphereGeometry(.92,18,10,0,PI*2,PI/2,PI/2),mat(0xFFF3E6,.9));inn.rotation.x=PI;inn.scale.set(1.45,.5,.7);inn.position.y=.02;g.add(inn);const rim=new THREE.Mesh(new THREE.TorusGeometry(.9,.05,8,28),mat(0xFFFFFF,.8));rim.rotation.x=PI/2;rim.scale.set(1.6,.8,1);rim.position.y=.02;g.add(rim);
 const seat=new THREE.Mesh(cvBox,cvWoodL);seat.scale.set(.18,.06,1.1);seat.position.set(.2,.12,0);g.add(seat);const oar=new THREE.Mesh(cvCyl,cvWoodD);oar.scale.set(.03,.9,.03);oar.rotation.z=PI/2;oar.rotation.y=.4;oar.position.set(-.1,.28,.4);g.add(oar);return g}
/* --- a pink flamingo float, fish shadows, fireflies --- */
{const g=new THREE.Group();g.position.set(-6.4,-.36,3.6);CG.add(g);const rg=new THREE.Mesh(new THREE.TorusGeometry(.75,.3,12,26),mat(0xFF8FB8,.7));rg.rotation.x=PI/2;g.add(rg);const nk=new THREE.Mesh(cvCyl,mat(0xFF8FB8,.7));nk.scale.set(.14,.7,.14);nk.position.set(.55,.7,0);nk.rotation.z=-.3;g.add(nk);const hd=new THREE.Mesh(cvSph,mat(0xFF8FB8,.7));hd.scale.setScalar(.2);hd.position.set(.72,1.1,0);g.add(hd);const bk=new THREE.Mesh(cvCone,mat(0xFFC857,.7));bk.scale.set(.07,.25,.07);bk.rotation.z=-PI/2;bk.position.set(.95,1.08,0);g.add(bk);CV.fl=g}
CV.shadows=[];for(let i=0;i<6;i++){const f=new THREE.Mesh(cvSph,new THREE.MeshBasicMaterial({color:0x2C8FA6,transparent:true,opacity:.35,depthWrite:false}));f.scale.set(.5,.02,.2);f.position.set(0,-.38,0);CG.add(f);CV.shadows.push({m:f,a:i*1.1,r:6+i*1.6,s:.12+i*.02})}
/* --- far away: little islets with palms, so the sea does not feel empty --- */
[[-17,-14,2.6],[19,-11,2.2],[-21,9,2],[16,17,2.8],[3,-24,3.2],[-8,22,2.4]].forEach(([x,z,r],i)=>{cvM(cvCyl,cvSand,x,-.25,z,r,.6,r);cvM(cvCone,cvSandD,x,-1.6,z,r*.9,2.2,r*.9).rotation.x=PI;const t=cvPalm(x+r*.2,z,.8+i%2*.3,i);cvM(cvSph,cvLeaf,x-r*.35,.2,z+r*.2,r*.28,.3,r*.28)});
{const sb=new THREE.Group();sb.position.set(14,-.4,-4);CG.add(sb);const h=new THREE.Mesh(new THREE.SphereGeometry(1,16,10,0,PI*2,PI/2,PI/2),mat(0xFFFFFF,.8));h.rotation.x=PI;h.scale.set(1.3,.45,.6);sb.add(h);cvM(cvCyl,cvWoodL,0,1,0,.04,2,.04,sb);const sl=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.7),new THREE.MeshStandardMaterial({color:0xFFE9A0,side:THREE.DoubleSide,roughness:.9}));sl.position.set(.1,1.1,0);sl.rotation.y=PI/2;sb.add(sl);CV.sail=sb}
/* --- the fishing rod line and bobber --- */
CV.bobber=new THREE.Mesh(cvSph,mat(0xFF5A5A,.6),0);CV.bobber.scale.setScalar(.1);CV.bobber.visible=false;CG.add(CV.bobber);CV.rodTip=new THREE.Vector3();
CV.line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,-1,0)]),new THREE.LineBasicMaterial({color:0xFFFFFF,transparent:true,opacity:.8}));CV.line.visible=false;CV.line.frustumCulled=false;CG.add(CV.line);
CV.rod=cvM(cvCyl,mat(0x9C6544,.8),0,0,0,.025,1.6,.025);CV.rod.visible=false;
CV.fishM=new THREE.Group();{const b=new THREE.Mesh(cvSph,mat(0xFFC857,.6));b.scale.set(.32,.18,.14);CV.fishM.add(b);const t=new THREE.Mesh(cvCone,mat(0xFFC857,.6));t.scale.set(.12,.2,.05);t.rotation.z=PI/2;t.position.x=-.34;CV.fishM.add(t);CV.fishB=b;CV.fishT=t}CV.fishM.visible=false;CG.add(CV.fishM);
/* --- the sky takes a soft aqua-peach tint inside the cove --- */
CV.tint=new THREE.Color();const _festEnvCV=festEnv;festEnv=function(){_festEnvCV();if(CV.w>.002){CV.tint.setHex(0xC3E8EC).lerp(_c2.setHex(0x2D4A66),clamp(cur.n,0,1));cur.sky.lerp(CV.tint,CV.w*.85)}};
/* --- where Lumi may walk: the islet and the plank strips --- */
function cvOK(x,z){const lx=x-CVX;if(Math.hypot(lx,z)<=CVR-.15)return true;for(const p of CV_PIERS){const t=clamp(((lx-p.ax)*p.ux+(z-p.az)*p.uz)/p.L,0,1),qx=p.ax+p.ux*t*p.L,qz=p.az+p.uz*t*p.L;if(Math.hypot(lx-qx,z-qz)<=.66)return true;if(Math.hypot(lx-p.bx,z-p.bz)<=1.38)return true}return false}
function cvNear(x,z){const lx=x-CVX;let bx=lx,bz=z,bd=1e9;const tryP=(px,pz)=>{const d=Math.hypot(px-lx,pz-z);if(d<bd){bd=d;bx=px;bz=pz}};
 {const r=Math.hypot(lx,z),R=CVR-.35;if(r<=R)return[x,z];tryP(lx*R/r,z*R/r)}
 for(const p of CV_PIERS){const t=clamp(((lx-p.ax)*p.ux+(z-p.az)*p.uz),0,p.L),perp=clamp((lx-p.ax)*p.nx+(z-p.az)*p.nz,-.6,.6);tryP(p.ax+p.ux*t+p.nx*perp,p.az+p.uz*t+p.nz*perp);
  const dx=lx-p.bx,dz=z-p.bz,r=Math.hypot(dx,dz);if(r<1.32)return[x,z];tryP(p.bx+dx*1.3/r,p.bz+dz*1.3/r)}
 return[CVX+bx,bz]}
const _blockedCV=blocked;blocked=function(x,z){if(S.loc!=='cove')return _blockedCV(x,z);if(CV.ride)return[S.x,S.z];for(let k=0;k<2;k++){for(const o of obst){if(o.loc!=='cove'||o.r<.1)continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+.5*S.sc;if(d<m){const kk=d>1e-3?m/d:1;x=o.x+(d>1e-3?dx*kk:m);z=o.z+(d>1e-3?dz*kk:0)}}[x,z]=cvNear(x,z)}return[x,z]};
function cvRegion(x,z){const lx=x-CVX;if(Math.hypot(lx,z)<=CVR-.2)return-1;for(let i=0;i<CV_PIERS.length;i++){const p=CV_PIERS[i],t=clamp(((lx-p.ax)*p.ux+(z-p.az)*p.uz)/p.L,0,1);if(Math.hypot(lx-(p.ax+p.ux*t*p.L),z-(p.az+p.uz*t*p.L))<=.8||Math.hypot(lx-p.bx,z-p.bz)<=1.5)return i}return-1}
function cvStraight(x0,z0,x1,z1){for(let i=1;i<=14;i++){const t=i/14;if(!cvOK(x0+(x1-x0)*t,z0+(z1-z0)*t))return false}return true}
const _routeCV=route;route=function(x0,z0,x1,z1,d){if(S.loc!=='cove'||cvStraight(x0,z0,x1,z1))return _routeCV(x0,z0,x1,z1,d);
 const r0=cvRegion(x0,z0),r1=cvRegion(x1,z1),ent=i=>{const p=CV_PIERS[i];return[CVX+p.ux*(CVR-.9),p.uz*(CVR-.9)]},wp=[];if(r0>=0)wp.push(ent(r0));if(r1>=0&&r1!==r0)wp.push(ent(r1));wp.push([x1,z1]);
 let cx=x0,cz=z0;const out=[];wp.forEach(w=>{_routeCV(cx,cz,w[0],w[1],d).forEach(q=>out.push(q));cx=w[0];cz=w[1]});return out};
/* --- the panel, pad and hide button --- */
const cvEl=document.createElement('div');cvEl.id='cvd';cvEl.hidden=true;cvEl.setAttribute('role','dialog');cvEl.setAttribute('aria-label','Dockside Cove');
cvEl.innerHTML='<div class="bkHd"><b id="cvT"></b><button type="button" class="b" id="cvHide" aria-expanded="true" aria-label="Hide or show the panel">Hide</button><button type="button" class="b" id="cvWorlds">Worlds</button><button type="button" class="b" id="cvLeave" aria-label="Leave Dockside Cove">Leave</button></div><div class="bkRow" id="cvTools"><button type="button" class="b bkN" data-m="0.5">Fish: try 30 s</button><button type="button" class="b bkN" data-m="5">Fish 5 min</button><button type="button" class="b bkN" data-m="15">Fish 15 min</button><button type="button" class="b bkN" data-m="25">Fish 25 min</button><button type="button" class="b bkN" id="cvStop" hidden>Stop fishing</button><button type="button" class="b bkN" id="cvFire">Warm up by the fire</button></div><p class="bkHint" id="cvHint"></p>';
$('#menu').parentElement.appendChild(cvEl);
const cvPad=document.createElement('div');cvPad.id='cvPad';cvPad.hidden=true;cvPad.setAttribute('role','group');cvPad.setAttribute('aria-label','Walk Lumi');
cvPad.innerHTML=[['ArrowUp','▲','Walk forward','u'],['ArrowLeft','◀','Walk left','l'],['ArrowDown','▼','Walk back toward you','d'],['ArrowRight','▶','Walk right','r']].map(a=>'<button type="button" class="pd '+a[3]+'" data-k="'+a[0]+'" aria-label="'+a[2]+'">'+a[1]+'</button>').join('');document.body.appendChild(cvPad);
cvPad.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();keys[k]=true;try{b.setPointerCapture(e.pointerId)}catch(x){}wake()},off=()=>{keys[k]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();keys[k]=true;wake()}});b.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')keys[k]=false})});
$('#cvHide').onclick=()=>{const m=cvEl.classList.toggle('min');$('#cvHide').textContent=m?'Show':'Hide';$('#cvHide').setAttribute('aria-expanded',m?'false':'true');cvPadPos()};
function cvPadPos(){if(!CV.in){cvPad.hidden=true;return}cvPad.hidden=!!(CV.busy||CV.ride);const r=cvEl.getBoundingClientRect();cvPad.style.bottom=Math.max(8,innerHeight-r.top+8)+'px'}
setInterval(cvPadPos,350);addEventListener('resize',cvPadPos);
function cvRender(){const f=CV.fish,rem=f&&f.on?Math.max(0,Math.ceil(f.end-T)):0,mmss=Math.floor(rem/60)+':'+String(rem%60).padStart(2,'0');$('#cvT').textContent=f&&f.on?'Focus time · '+mmss:'Dockside Cove · '+SV.cv.fish.length+'/'+CV_FISH.length+' fish';$('#cvStop').hidden=!f;$('#cvTools').querySelectorAll('[data-m]').forEach(b=>b.hidden=!!f);
 $('#cvHint').textContent=f?(f.on?'Focus: '+mmss+' left. Lumi turns amber and keeps quiet, like in a real focus session. Nothing can go wrong.':'Walking to the pier end...'):'Tap a plank to walk, tap a boat to ride to the next pier, or pick a fishing time (this is Lumi’s Focus feature).'}
/* --- entering and leaving --- */
function cvGate(){if(CV.in||CV.busy)return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 tag('The boat sets off...');CV.busy=true;bkFadeDo(()=>{CV.busy=false;cvEnter()})}
function cvEnter(){wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='cove';S.x=CVX+.4;S.z=2.4;CV.in=true;CG.visible=true;document.body.classList.add('cove');GL.until=T+1e9;GL.x=CVX;GL.z=1;GL.y=.4;GL.zoom=1.05;camT.set(CVX,.4,1);CAM.tZ=1.05;CAM.tAz=0;CAM.tEl=.7;CR.next=T+9999;festUI();cvEl.hidden=false;cvEl.classList.remove('min');CV.fish=null;cvRender();flash('happy',1.6);setPose('cheerUp',1.2);hopSmall();card('Dockside Cove',RM?1.2:2);SV.cv.v++;save();cvBoard();if(typeof advBump==='function')advBump('cove');if(typeof wmSeen==='function')wmSeen('cove')}
function cvLeaveFn(cb){if(!CV.in||CV.busy)return;CV.busy=true;bkFadeDo(()=>{CV.busy=false;cvExit();cb&&cb()})}
function cvExit(){cvFishStop(true);CV.ride=null;CV.ferry.visible=false;CV.in=false;CG.visible=false;S.hop=null;S.path=[];S.loc='home';S.x=-.6;S.z=7.4;document.body.classList.remove('cove');GL.until=0;CAM.tAz=0;CAM.tEl=.82;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;cvEl.hidden=true;cvPad.hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelCV=travel;travel=function(to,cb){if(S.loc==='cove'){cvLeaveFn(()=>_travelCV(to,cb));return}return _travelCV(to,cb)};
const _festUICV=festUI;festUI=function(){_festUICV();if(S.loc==='cove'){$('#verbs').hidden=true;$('#top h1').textContent='Dockside Cove'}};
$('#cvLeave').onclick=()=>cvLeaveFn();
addEventListener('keydown',e=>{if(e.key==='Escape'&&CV.in&&!CV.busy&&!(typeof TOUR!=='undefined'&&TOUR.on)&&!S.menu&&(typeof wmEl==='undefined'||wmEl.hidden))cvLeaveFn()});
/* --- boats: tap a boat to ride to the next pier --- */
function cvRideTo(i){if(CV.ride||CV.fish)return;const a=CV_PIERS[i],b=CV_PIERS[(i+1)%CV_PIERS.length];CV.boats[i].g.visible=false;CV.ferry.visible=true;
 const sx=CVX+a.mx,sz=a.mz,ex=CVX+b.mx,ez=b.mz,mx=(sx+ex)/2+(sx+ex-2*CVX)*.0,cx=CVX+((a.mx+b.mx)/2)*1.55,cz=((a.mz+b.mz)/2)*1.55;
 CV.ride={t0:T,dur:RM?1.4:3.6,sx,sz,ex,ez,cx,cz,to:(i+1)%CV_PIERS.length,from:i};S.path=[];S.hop=null;S.onArrive=null;flash('happy',2);setPose('wave',1.6);tag('Rowing to the next pier')}
function cvRideStep(){const r=CV.ride;if(!r)return;const u=clamp((T-r.t0)/r.dur,0,1),e=sm(u),q=1-e;const x=q*q*r.sx+2*q*e*r.cx+e*e*r.ex,z=q*q*r.sz+2*q*e*r.cz+e*e*r.ez,dx=2*q*(r.cx-r.sx)+2*e*(r.ex-r.cx),dz=2*q*(r.cz-r.sz)+2*e*(r.ez-r.cz);
 CV.ferry.position.set(x,-.38+Math.sin(T*3)*.03,z);CV.ferry.rotation.y=Math.atan2(dx,dz)+PI/2;S.x=x;S.z=z;if(!RM&&Math.random()<.2)spawn('glow',x+(Math.random()-.5)*1.2,-.3,z+(Math.random()-.5)*1.2,{vy:.1,life:.7,size:.45,grow:1.4,a:.6,color:0xFFFFFF});
 if(u>=1){const b=CV_PIERS[r.to];CV.ride=null;CV.ferry.visible=false;CV.boats[r.from].g.visible=true;S.x=CVX+b.bx-b.ux*.9;S.z=b.bz-b.uz*.9;hopSmall();flash('happy',1.4);tag('Pier '+(r.to+1)+'. Tap the water end to fish!')}}
/* --- fishing: a calm timer, bites that always get caught --- */
function cvPick(){let t=0;CV_FISH.forEach(f=>t+=f.w);let r=Math.random()*t;for(const f of CV_FISH){r-=f.w;if(r<=0)return f}return CV_FISH[0]}
function cvFishGo(min){if(CV.fish||CV.ride||S.sit)return;let bi=0,bd=1e9;CV_PIERS.forEach((p,i)=>{const d=Math.hypot(S.x-(CVX+p.bx),S.z-p.bz);if(d<bd){bd=d;bi=i}});const p=CV_PIERS[bi];CV.fish={on:false,min,pi:bi,got:[]};cvRender();
 goFor('cove',CVX+p.bx-p.ux*.5,p.bz-p.uz*.5,()=>cvFishStart(bi))}
function cvFishStart(bi){const f=CV.fish;if(!f)return;const p=CV_PIERS[bi];f.on=true;f.end=T+f.min*60;f.t0=T;f.next=T+(f.min<1?4:6+Math.random()*4);f.bi=bi;f.biting=0;f.tx=p.fx;f.tz=p.fz;S.path=[];S.hop=null;lumi.rotation.y=Math.atan2(p.ux,p.uz);setPose('think',1.5);flash('calm',3);CV.bobber.visible=CV.line.visible=CV.rod.visible=true;CV.bobber.position.set(f.tx,-.36,f.tz);tag('Fishing. Nothing can go wrong, just relax');cvRender()}
function cvFishStop(quiet){const f=CV.fish;if(!f)return;CV.fish=null;CV.bobber.visible=CV.line.visible=CV.rod.visible=CV.fishM.visible=false;if(!quiet){if(f.got.length)tag('Done! '+f.got.length+' fish caught');else tag('Packed up the rod')}cvRender()}
function cvCatch(){const f=CV.fish;if(!f)return;const sp=cvPick(),first=!SV.cv.fish.includes(sp.id);f.got.push(sp.id);SV.cv.n++;if(first){SV.cv.fish.push(sp.id)}save();cvBoard();
 CV.fishM.visible=true;CV.fishB.material.color.setHex(sp.c);CV.fishT.material.color.setHex(sp.c);CV.fc={t0:T,x0:f.tx,z0:f.tz,sp};spawnBurst('sparkle',new THREE.Vector3(CVX+f.tx,.5,f.tz),sp.c,{n:10,size:.25});flash('excited',1.6);setPose('cheer',1.2);hopSmall();
 card(first?'New: '+sp.n+'!':sp.n,RM?1.2:1.8);if(first&&payOnce('cf'+(CV_FISH.indexOf(sp)),1))setTimeout(()=>tag('First '+sp.n+'! +1 stardust'),1700);if(SV.cv.fish.length===CV_FISH.length&&payOnce('cf99',10))setTimeout(()=>tag('Every fish found! +10 stardust'),2600);cvRender()}
function cvFishStep(){const f=CV.fish;if(!f||!f.on)return;const p=CV_PIERS[f.bi];
 /* rod: from Lumi's hand out over the water */
 const hx=S.x-CVX+p.ux*.35,hz=S.z+p.uz*.35;CV.rod.position.set(hx+p.ux*.4,.95,hz+p.uz*.4);CV.rod.rotation.set(0,0,0);CV.rod.lookAt(CVX+f.tx,.4,f.tz);CV.rod.rotateX(PI/2);CV.rodTip.set(hx+p.ux*.9,1.35,hz+p.uz*.9);
 let by=-.36;if(f.biting){by=-.36-Math.abs(Math.sin((T-f.biting)*14))*.12}else by=-.36+Math.sin(T*2)*.02;CV.bobber.position.set(f.tx,by,f.tz);
 const lp=CV.line.geometry.attributes.position;lp.setXYZ(0,CV.rodTip.x,CV.rodTip.y,CV.rodTip.z);lp.setXYZ(1,f.tx,by+.06,f.tz);lp.needsUpdate=true;
 if(!f.biting&&T>f.next){f.biting=T;tag('A bite!');const r=CV.rip[0];r.x=f.tx;r.z=f.tz;r.t=0}
 if(f.biting&&T-f.biting>1.3){f.biting=0;cvCatch();f.next=T+(f.min<1?6:8+Math.random()*12)}
 if(T>f.end){const got=f.got.length;CV.fish=null;CV.bobber.visible=CV.line.visible=CV.rod.visible=false;card('Fishing done!',RM?1:2);tag(got?'Session done. '+got+' fish caught!':'Session done. Rest well!');if(f.min>=25&&payOnce('cf25',3))setTimeout(()=>tag('A full 25 minutes! +3 stardust'),2200);if(f.min>=5&&payOnce('cf5',1))setTimeout(()=>tag('First long session! +1 stardust'),2200);flash('happy',2);setPose('cheerUp',1.4);cvRender()}}
$('#cvTools').querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>cvFishGo(+b.dataset.m));$('#cvStop').onclick=()=>cvFishStop();
$('#cvFire').onclick=()=>{if(CV.fish||CV.ride)return;goFor('cove',CVX+1.9,1.5,()=>{lumi.rotation.y=Math.atan2(-1.9,-1.5);flash('calm',3);setPose('think',1.6);tag('Warm and cosy by the fire');if(payOnce('cw1',1))setTimeout(()=>tag('Cosy! +1 stardust'),1800)})};
/* --- tap targets: the boats --- */
const _fTcv=fTargets;fTargets=function(){const o=_fTcv();if(CV.in&&!CV.ride&&!CV.fish)CV.boats.forEach((b,i)=>{if(b.g.visible)o.push({p:new THREE.Vector3(CVX+b.bx,.2,b.bz),loc:'cove',sz:1.4,fn:()=>{const p=CV_PIERS[i];goFor('cove',CVX+p.bx-p.ux*.8,p.bz-p.uz*.8,()=>cvRideTo(i))}})});return o};
/* --- every frame --- */
const _sanCV=santaStep;santaStep=function(dt){_sanCV(dt);cvStep(dt)};
function fishFocus(){return !!(CV.in&&CV.fish&&CV.fish.on)}
function cvStep(dt){CV.w+=((CV.in?1:0)-CV.w)*Math.min(1,dt*2.5);if(!CV.in)return;const t=T,night=clamp(cur.n,0,1);
 if(CV.ride)cvRideStep();else cvFishStep();
 if(CV.fish&&CV.fish.on&&T>(CV.tk||0)){CV.tk=T+1;cvRender()}
 /* the camera follows Lumi along the piers and keeps the whole cove in view near the middle */
 const k=1-Math.exp(-dt*2.6),lx=S.x-CVX,far=clamp(Math.hypot(lx,S.z)/9,0,1);GL.until=T+1e9;GL.y=.4;GL.x+=((CVX+lx*(.45+.2*far))-GL.x)*k;GL.z+=((S.z*(.55+.15*far)-.2)-GL.z)*k;GL.zoom=1.05;
 if(!document.querySelector('#feP:not([hidden]),#avD:not([hidden]),#srD:not([hidden]),#wmD:not([hidden])')&&t>CV.vt){CV.vt=t+.25;const sr=stage.getBoundingClientRect(),pr=cvEl.getBoundingClientRect();CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}
 /* fire, light, lanterns */
 CV.fire.forEach(f=>{f.m.scale.y=f.b*(.85+Math.sin(t*9+f.ph)*.18+Math.sin(t*13.7+f.ph*2)*.1);f.m.rotation.y=t*2+f.ph});const fl=.9+Math.sin(t*11)*.06+Math.sin(t*17)*.04;CV.glow.material.opacity=(.3+night*.45)*fl;CV.light.intensity=(.25+night*1.4)*fl;
 CV.lanterns.forEach((l,i)=>{l.material.emissiveIntensity=.25+night*1.6+Math.sin(t*2+i)*.05});
 if(!RM){/* gentle motion: boats, flamingo, hammock, flag, ripples, fish shadows */
  CV.boats.forEach(b=>{if(b.g.visible){b.g.position.y=-.38+Math.sin(t*1.4+b.ph)*.035;b.g.rotation.z=Math.sin(t*1.1+b.ph)*.04;b.g.position.x=b.bx+Math.sin(t*.6+b.ph)*.05}});
  if(CV.fl){CV.fl.position.y=-.36+Math.sin(t*1.2)*.04;CV.fl.rotation.y=Math.sin(t*.4)*.5}if(CV.ham)CV.ham.rotation.z=Math.sin(t*1.3)*.06;
  if(CV.flag){const ps=CV.flag.geometry.attributes.position;for(let i=0;i<ps.count;i++){const x=ps.getX(i);ps.setZ(i,Math.sin(t*4+x*3)*.08*(x+.65))}ps.needsUpdate=true}
  CV.rip.forEach(r=>{r.t+=dt;const u=(r.t%7.5)/2.4;if(r.t>=0&&u<1){r.m.visible=true;r.m.scale.setScalar(.3+u*1.6);r.m.material.opacity=(1-u)*.5;r.m.position.x=r.x;r.m.position.z=r.z}else r.m.visible=false});
  if(CV.sail){CV.sail.position.x=14+Math.sin(t*.08)*8;CV.sail.position.z=-4+Math.cos(t*.06)*6;CV.sail.rotation.y=Math.sin(t*.08+1.57)*.8}
  CV.shadows.forEach(s=>{s.a+=dt*s.s;s.m.position.x=Math.cos(s.a)*s.r;s.m.position.z=Math.sin(s.a)*s.r;s.m.rotation.y=-s.a-PI/2})}
 /* the caught fish arcs up to Lumi */
 if(CV.fc){const u=clamp((T-CV.fc.t0)/.9,0,1),x=lerp(CV.fc.x0,S.x-CVX,u),z=lerp(CV.fc.z0,S.z,u);CV.fishM.position.set(x,-.3+Math.sin(u*PI)*1.6+u*1.1,z);CV.fishM.rotation.z=Math.sin(u*PI*3)*.5;if(u>=1){CV.fishM.visible=false;CV.fc=null}}
 /* a few fireflies near the fire when it is dark */
 if(!RM&&night>.4&&Math.random()<.12)spawn('glow',CVX+(Math.random()-.5)*6,.4+Math.random()*1.2,(Math.random()-.5)*6,{vy:.15,life:2.2,size:.2,a:.8,color:0xFFE98A})}
CV.bobber.visible=false;
window.coveDebug={enter:()=>{S.loc==='home'?cvGate():tag('Go home first')},leave:()=>cvLeaveFn(),ok:cvOK,near:cvNear,fish:min=>{CV.in?cvFishGo(min||.5):0},ride:i=>cvRideTo(i||0),state:()=>({in:CV.in,fish:CV.fish&&{on:CV.fish.on,got:CV.fish.got.length},ride:!!CV.ride,caught:SV.cv.fish.slice(),loc:S.loc})};
