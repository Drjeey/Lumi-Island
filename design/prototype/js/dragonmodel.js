/* ================= D2: the dragon model (Dragon World art pass) =================
   One rig, five different creatures. Every dragon is built in code from soft clay shapes with a scale texture, colour
   gradients (dark back, light belly), a real neck and tail (chains of tapering segments that can curl or sway), a head with
   brow, jaw, fangs, horns and a face crest, legs with claws, and wings made of bones (upper arm, forearm, wrist, fingers)
   with a membrane stretched between them, so the wing really opens and folds and stays joined to the shoulder.
   Poses: 'sleep' (curled up, eyes closed), 'wake' (neck up, wings stretched a little) and 'fly' (level, wings flapping,
   legs tucked) - flight is used from checkpoint 3. Silhouettes by design: Bloop = stocky moss dragon with leafy fronds and
   small leaf wings; Sunny = classic gold dragon with a sun-ray frill and coin plates; Zip = long sleek storm dragon with
   six feather blades per wing, a dorsal sail, ear fins and whiskers; Plum = big dreamy crystal dragon with glassy wings,
   a cloud mane and a forehead gem; Ember = volcanic dragon with rock plates, glowing cracks, big swept horns and a flame
   tail. Reduced motion: no idle motion, poses snap. Budget: about 3,000 triangles per dragon. */
const dgG={sph:new THREE.SphereGeometry(1,9,6),c6:new THREE.ConeGeometry(1,1,6),c8:new THREE.ConeGeometry(1,1,8),cyl:new THREE.CylinderGeometry(1,1,1,8),oct:new THREE.OctahedronGeometry(1,0),box:new THREE.BoxGeometry(1,1,1)};
const dgTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#d9d9d9';g.fillRect(0,0,128,128);
 for(let r=0;r<9;r++)for(let q=0;q<9;q++){const x=q*16+(r%2?8:0),y=r*13-2,gr=g.createRadialGradient(x,y+2,1,x,y+4,13);gr.addColorStop(0,'#ffffff');gr.addColorStop(.65,'#ececec');gr.addColorStop(1,'#bdbdbd');g.fillStyle=gr;g.beginPath();g.moveTo(x-8,y);g.quadraticCurveTo(x-8,y+13,x,y+15);g.quadraticCurveTo(x+8,y+13,x+8,y);g.closePath();g.fill();g.strokeStyle='rgba(90,90,90,.35)';g.lineWidth=1;g.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);t.anisotropy=4;return t})();
const dgSkin=new THREE.MeshStandardMaterial({color:0xffffff,map:dgTex,vertexColors:true,roughness:.62}),dgHornM=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.4});
const dgBlack=mat(0x3A2F36,.7),dgWhite=mat(0xFFFFFF,.5),dgPink=mat(0xFF9FB8,.8);
function dgGrad(geo,top,bot,lo=-1,hi=1,pw=.9){const g=geo.clone(),p=g.attributes.position,col=new Float32Array(p.count*3),a=new THREE.Color(top),b=new THREE.Color(bot),c=new THREE.Color();
 for(let i=0;i<p.count;i++){const t=clamp((p.getY(i)-lo)/(hi-lo),0,1);c.copy(b).lerp(a,Math.pow(t,pw));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(col,3));return g}
const dgEm=(c,i=.7,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:i,transparent:o!=null,opacity:o==null?1:o,depthWrite:o==null});
const dgM=(g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,p=null)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p&&p.add(o);return o};
const dgNew=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p&&p.add(g);return g};
/* a horn: a curved stack of three tapering cones */
function dgHorn(len,th,col,tip,curl,p){const g=dgNew(p),ge=dgGrad(dgG.c6,tip,col,-.5,.5,1);let q=g;for(let i=0;i<3;i++){const l=len*(i===0?.45:i===1?.33:.22),t=th*(1-i*.28);dgM(ge,dgHornM,0,l/2,0,t,l,t,q);const n=dgNew(q,0,l*.92,0);n.rotation.x=-curl;q=n}return g}
/* tiny cone/leaf helper with a gradient geometry cache */
const dgCG={};const dgCone=(top,bot,k='c6')=>{const id=k+top+bot;return dgCG[id]||(dgCG[id]=dgGrad(dgG[k],top,bot,-.5,.5,1))};
/* ---- per-dragon recipe ---- */
const DG_SPEC={
 bloop:{top:0x7FD6B0,bot:0xE9FFF2,dark:0x4FAE86,horn:0xB8E8C8,hornTip:0xF2FFF6,eye:0x3CCB86,eyeS:1.3,slit:0,body:[1.02,.9,1.15],neck:[4,.27,.34,.25],tail:[6,.33,.3,.08],hs:1.5,sn:.65,brow:-.15,
  wing:{n:3,span:.72,scal:.15,root:0x6FCB9A,tip:0xD8FBE6,bone:0x4FAE86,style:'leaf'},horns:'nub',crest:'fronds',plate:'leaf',tail_tip:'bud',curl:1,legs:1.1,cheek:1,fang:0},
 sunny:{top:0xFFCF5E,bot:0xFFF4CF,dark:0xE0A22E,horn:0xFFB347,hornTip:0xFFE9A8,eye:0xFF9F1C,eyeS:1,slit:0,body:[1,.84,1.18],neck:[5,.3,.3,.2],tail:[7,.34,.28,.07],hs:1.28,sn:.95,brow:.1,
  wing:{n:3,span:1,scal:.3,root:0xFFB938,tip:0xFFEFB5,bone:0xC98A1E,style:'bat'},horns:'sweep',crest:'rays',plate:'coin',tail_tip:'sun',curl:-1,legs:1,cheek:0,fang:1},
 zip:{top:0x62CBFF,bot:0xE8F8FF,dark:0x2F8FD0,horn:0xFFFFFF,hornTip:0xBFEFFF,eye:0xB8FF4A,eyeS:.85,slit:1,body:[.8,.7,1.35],neck:[7,.3,.24,.16],tail:[10,.3,.2,.04],hs:1.12,sn:1.25,brow:.28,
  wing:{n:6,span:1.2,scal:.5,root:0x2F8FD0,tip:0xCFF3FF,bone:0x7FDCFF,style:'feather',glow:1},horns:'spike',crest:'fins',plate:'sail',tail_tip:'bolt',curl:1,legs:.9,cheek:0,fang:1},
 plum:{top:0xB892F0,bot:0xF6EEFF,dark:0x8A63C9,horn:0xD9C0FF,hornTip:0xFFFFFF,eye:0xFF7ADC,eyeS:1.1,slit:0,body:[1.12,.96,1.25],neck:[5,.32,.34,.22],tail:[8,.34,.32,.08],hs:1.32,sn:.8,brow:-.05,
  wing:{n:4,span:1.35,scal:.25,root:0x9A6BF5,tip:0xE2D0FF,bone:0xB892F0,style:'crystal',glow:1},horns:'ram',crest:'mane',plate:'crystal',tail_tip:'cloud',curl:-1,legs:1.1,cheek:0,fang:0},
 ember:{top:0xFF7058,bot:0xFFE7D2,dark:0xC9382B,horn:0x4A2E2B,hornTip:0xFFB26B,eye:0xFFD23C,eyeS:.95,slit:1,body:[1.06,.82,1.3],neck:[5,.3,.32,.22],tail:[8,.34,.3,.07],hs:1.4,sn:1,brow:.42,
  wing:{n:4,span:1.2,scal:.35,root:0xD9402F,tip:0xFFB26B,bone:0x3A2220,style:'bat',glow:1},horns:'big',crest:'flame',plate:'rock',tail_tip:'flame',curl:1,legs:1.05,cheek:0,fang:1}};
/* ---- wing: bones and a membrane built from joint points, rebuilt whenever it opens or folds ---- */
function dgWing(side,sp,d,p){const W={side,sp,open:-1,flap:0},nf=sp.n,s=sp.span,g=dgNew(p,side*.34,1.38,.26);g.scale.x=side;W.g=g;
 const FL=sp.style==='feather'?[1.05,1.25,1.4,1.4,1.25,1]:sp.style==='crystal'?[1.1,1.3,1.25,.95]:sp.style==='leaf'?[1,1.15,.9]:nf===4?[1.15,1.3,1.15,.85]:[1.2,1.3,.95];
 const a1=.9*s,a2=1.1*s,bm=mat(sp.bone,.5),boneM=sp.glow?dgEm(sp.bone,.55):bm;W.boneM=boneM;
 const bone=(r)=>{const m=dgM(dgG.cyl,boneM,0,0,0,r,1,r,g);return m};
 W.hum=bone(.045*s+.015);W.fore=bone(.04*s+.014);W.fing=[];for(let i=0;i<nf;i++)W.fing.push(bone(.022*s+.008));
 W.knob=[dgM(dgG.sph,boneM,0,0,0,.06*s+.02,.06*s+.02,.06*s+.02,g),dgM(dgG.sph,boneM,0,0,0,.055*s+.02,.055*s+.02,.055*s+.02,g)];
 W.claw=dgM(dgG.c6,dgHornM.clone(),0,0,0,.05,.2,.05,g);W.claw.material.color.set(0xFFFFFF);W.claw.geometry=dgCone(sp.tip,sp.bone);
 const nv=3+nf+nf+1;W.nv=nv;const pos=new Float32Array(nv*3),col=new Float32Array(nv*3),idx=[],R=new THREE.Color(sp.root),T=new THREE.Color(sp.tip),C=new THREE.Color();
 /* vertices: 0 S, 1 E, 2 W, 3..3+nf-1 tips, then scallops, then root R */
 const iS=0,iE=1,iW=2,iF=i=>3+i,iM=i=>3+nf+i,iR=nv-1;
 const setC=(i,t)=>{C.copy(R).lerp(T,t);col[i*3]=C.r;col[i*3+1]=C.g;col[i*3+2]=C.b};setC(iS,0);setC(iE,.15);setC(iW,.3);for(let i=0;i<nf;i++){setC(iF(i),1);setC(iM(i),.55)}setC(iR,0);
 idx.push(iS,iE,iW);for(let i=0;i<nf;i++){const nx=i<nf-1?iF(i+1):iR;idx.push(iW,iF(i),iM(i),iW,iM(i),nx)}idx.push(iW,iR,iS);
 const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('color',new THREE.BufferAttribute(col,3));ge.setIndex(idx);
 const mm=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.7,transparent:sp.style==='crystal',opacity:sp.style==='crystal'?.92:1,emissive:sp.glow?sp.root:0x000000,emissiveIntensity:sp.glow?.22:0});
 const me=new THREE.Mesh(ge,mm);me.frustumCulled=false;g.add(me);W.mem=me;W.pos=pos;W.ge=ge;
 if(sp.style==='crystal'){W.shards=[];for(let i=0;i<nf;i++)W.shards.push(dgM(dgG.oct,dgEm(0xEAD8FF,.6,.85),0,0,0,.06,.16,.06,g))}
 if(sp.style==='feather'){W.glowL=[];for(let i=0;i<nf;i++)W.glowL.push(bone(.014))}
 W.FL=FL;W.a1=a1;W.a2=a2;W.build=()=>{};return W}
const dgV=(a,b,t)=>new THREE.Vector3().lerpVectors(a,b,t),dgUp=new THREE.Vector3(0,1,0);
function dgLimb(m,a,b){const d=new THREE.Vector3().subVectors(b,a),L=d.length()||.001;m.position.copy(a).addScaledVector(d,.5);m.scale.y=L;m.quaternion.setFromUnitVectors(dgUp,d.multiplyScalar(1/L))}
function dgWingSet(W,open){if(Math.abs(open-W.open)<.004)return;W.open=open;const sp=W.sp,nf=sp.n,s=sp.span,a1=W.a1,a2=W.a2,V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const S=V(0,0,0),Ef=V(a1*.5,a1*.05,-a1*.6),Eo=V(a1*.82,a1*.5,-a1*.2),Wf=Ef.clone().add(V(a2*.02,a2*.1,a2*.4)),Wo=Eo.clone().add(V(a2*.72,a2*.18,a2*.55));
 const E=dgV(Ef,Eo,open),Wr=dgV(Wf,Wo,open),R=V(.04,-.5,-1.0),F=[];
 for(let i=0;i<nf;i++){const L=W.FL[i]*s*1.45,u=nf>1?i/(nf-1):0,ang=.4-1.5*u,dO=V(Math.cos(ang),-.1*u+.04,Math.sin(ang)).multiplyScalar(L),dF=V(.03*i,-.3,-.6).multiplyScalar(L*.36);F.push(Wr.clone().add(dgV(dF,dO,open)))}
 const sc=sp.scal,M=[];for(let i=0;i<nf;i++){const A=F[i],B=i<nf-1?F[i+1]:R;M.push(dgV(A.clone().add(B).multiplyScalar(.5),Wr,sc))}
 const P=W.pos,put=(i,v)=>{P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z};put(0,S);put(1,E);put(2,Wr);F.forEach((v,i)=>put(3+i,v));M.forEach((v,i)=>put(3+nf+i,v));put(W.nv-1,R);
 W.ge.attributes.position.needsUpdate=true;W.ge.computeVertexNormals();W.ge.computeBoundingSphere();
 dgLimb(W.hum,S,E);dgLimb(W.fore,E,Wr);F.forEach((v,i)=>dgLimb(W.fing[i],Wr,v));W.knob[0].position.copy(E);W.knob[1].position.copy(Wr);
 W.claw.position.copy(Wr).add(V(0,.08,.05));W.claw.rotation.set(-.6,0,0);
 if(W.shards)W.shards.forEach((m,i)=>{m.position.copy(F[i]);m.rotation.z=.4});
 if(W.glowL)W.glowL.forEach((m,i)=>{const a=dgV(Wr,F[i],.35),b=dgV(Wr,F[i],.95);dgLimb(m,a,b);m.position.y+=.0})}
/* ---- the whole dragon ---- */
function dgBuild(d){const sp=DG_SPEC[d.id],B=sp.body,g=new THREE.Group(),root=dgNew(g),O={g,root,d,sp,glow:[],pose:'sleep',cur:null,breath:0};
 const top=sp.top,bot=sp.bot,dk=sp.dark,gBody=dgGrad(dgG.sph,top,bot,-1,1,.7),gSeg=dgGrad(dgG.sph,top,bot,-1,.55,.8),gDark=dgGrad(dgG.sph,dk,top,-1,1,1);
 /* torso, shoulders and haunches */
 const tor=dgNew(root,0,.82,0);O.tor=tor;dgM(gBody,dgSkin,0,0,0,B[0]*.9,B[1]*.78,B[2]*.98,tor);
 dgM(gBody,dgSkin,0,-.05,.55*B[2],B[0]*.72,B[1]*.6,.5*B[2],tor);dgM(gBody,dgSkin,0,-.06,-.6*B[2],B[0]*.7,B[1]*.62,.46*B[2],tor);
 dgM(dgGrad(dgG.sph,bot,bot),dgSkin,0,-.36*B[1],.05,B[0]*.55,B[1]*.28,B[2]*.8,tor);
 /* legs: front pair pivots at the shoulders, hind pair at the hips */
 O.legs=[];[[.52,.45,1],[.5,-.5,0]].forEach(([x,z,fr])=>[-1,1].forEach(s=>{const lg=dgNew(root,s*x*B[0],.66,z*B[2]),ls=sp.legs;
  dgM(gBody,dgSkin,0,0,0,.27*ls,.3*ls,.3*ls,lg);const low=dgNew(lg,0,0,0);dgM(gSeg,dgSkin,0,-.22*ls,fr?.2*ls:.04,.15*ls,.3*ls,.15*ls,low).rotation.x=fr?-.5:.0;
  const paw=dgM(gSeg,dgSkin,0,-.5*ls,fr?.42*ls:.16*ls,.19*ls,.12*ls,.25*ls,low);for(let i=-1;i<2;i++){const c=dgM(dgCone(0xFFFFFF,0xE8DCC8),dgHornM,i*.08*ls,-.52*ls,(fr?.64:.4)*ls,.04*ls,.15*ls,.04*ls,low);c.rotation.x=1.4}
  low.userData.fr=fr;O.legs.push({lg,s,fr})}));
 /* neck */
 const nk=sp.neck,nr=dgNew(tor,0,.18*B[1],.55*B[2]);O.neck=[];let q=nr;for(let i=0;i<nk[0];i++){const t=i/(nk[0]-1),r=nk[2]+(nk[3]-nk[2])*t,l=nk[1],sg=dgNew(q,0,0,i?l:0);dgM(gSeg,dgSkin,0,0,l*.48,r,r*.95,l*.92,sg);O.neck.push(sg);dgPlate(O,sg,sp.plate,i/(nk[0]-1),r,l,0);q=sg}
 const hj=dgNew(q,0,0,nk[1]);O.hj=hj;dgHead(O,hj);
 /* tail */
 const tl=sp.tail,tr=dgNew(tor,0,-.05,-.8*B[2]);tr.rotation.y=PI;O.tail=[];q=tr;for(let i=0;i<tl[0];i++){const t=i/(tl[0]-1),r=tl[2]+(tl[3]-tl[2])*t,l=tl[1],sg=dgNew(q,0,0,i?l:0);dgM(gSeg,dgSkin,0,0,l*.48,r,r*.95,l*.9,sg);O.tail.push(sg);dgPlate(O,sg,sp.plate,1-t*.6,r,l,1);q=sg}
 dgTailTip(O,dgNew(q,0,0,tl[1]*.9));
 /* back plates on the torso, markings, wings */
 for(let i=0;i<3;i++)dgPlate(O,dgNew(tor,0,0,.5*B[2]-i*.5*B[2]),sp.plate,.4,B[1]*.78,.5,2);
 dgMarks(O);
 O.wings=[-1,1].map(s=>dgWing(s,sp.wing,d,root));O.wings.forEach(w=>{w.g.position.set(w.side*.3*B[0],.82+B[1]*.78*.82,.2*B[2]);dgWingSet(w,0)});
 /* the z of sleep, breath */
 O.zs=new THREE.Sprite(new THREE.SpriteMaterial({map:dwZ,transparent:true,opacity:0,depthWrite:false}));O.zs.scale.set(.5,.5,1);g.add(O.zs);
 g.scale.setScalar(d.size);dgPose(O,'sleep',true);return O}
/* back plates by style */
function dgPlate(O,sg,st,t,r,l,k){const sp=O.sp,x=0,y=r*.92,z=l*.5,ro=-.45;
 if(st==='leaf'){if(k===1&&t<.2)return;const q=dgM(dgCone(0x9BE08F,0x3E9F5C,'c8'),dgHornM,0,y,z,.14,.34*(1-.3*t),.05,sg);q.rotation.x=ro;q.rotation.z=(sg.id%2?.25:-.25)}
 else if(st==='coin'){const q=dgM(dgGrad(dgG.sph,0xFFF0B0,0xE0A22E,-1,1,1),dgHornM,0,y,z,.16*(1-.3*t),.06,.13*(1-.3*t),sg);q.rotation.x=ro}
 else if(st==='sail'){const q=dgM(dgCone(0xE8FBFF,0x3FA9EA),dgHornM,0,y,z,.045,.42*(k===1?t+.2:1)*(1-.15*t),.12,sg);q.rotation.x=ro}
 else if(st==='crystal'){const q=dgM(dgG.oct,dgEm(0xC8A8FF,.45,.8),0,y,z,.1*(1-.25*t),.21*(1-.25*t),.1*(1-.25*t),sg);q.rotation.x=ro*.6;O.glow.push(q.material)}
 else if(st==='rock'){const h=.22+.14*((sg.id*7)%3)/2;const q=dgM(dgCone(0x7A4A40,0x3D2523),dgHornM,0,y,z,.15*(1-.3*t),h,.13,sg);q.rotation.x=ro;const e=dgM(dgG.sph,dgEm(0xFF8A3D,.9),0,y*.7,z,.05,.03,.05,sg);O.glow.push(e.material)}}
/* tail tips and the glowing bit that shows energy later */
function dgTailTip(O,g){const st=O.sp.tail_tip,gc=O.d.glow;
 if(st==='bud'){const m=dgEm(0x7FFFB0,.5);dgM(dgG.sph,m,0,0,.12,.17,.17,.2,g);O.glow.push(m);[-1,1].forEach(s=>{const l=dgM(dgCone(0xB8F5B8,0x3E9F5C,'c8'),dgHornM,s*.09,0,.1,.12,.3,.04,g);l.rotation.z=s*-.9;l.rotation.x=-.4})}
 else if(st==='sun'){const m=dgEm(0xFFE08A,.6);dgM(dgG.sph,m,0,0,.1,.2,.2,.07,g);O.glow.push(m);for(let i=0;i<8;i++){const a=i/8*PI*2,r=dgM(dgG.c6,m,Math.cos(a)*.22,Math.sin(a)*.22,.1,.05,.17,.03,g);r.rotation.z=a-PI/2}}
 else if(st==='bolt'){const m=dgEm(0xB5F0FF,.7);const a=dgM(dgG.c6,m,0,0,.2,.12,.34,.04,g);a.rotation.x=PI/2;const b=dgM(dgG.c6,m,0,0,-.0,.12,.2,.04,g);b.rotation.x=-PI/2;O.glow.push(m);const f=dgM(dgG.c6,dgEm(0xE0FBFF,.5),0,.13,.04,.04,.28,.1,g);f.rotation.x=-.5}
 else if(st==='cloud'){const m=dgEm(0xFFFFFF,.35);[[0,0,.1,.19],[.15,.05,.0,.14],[-.15,.03,.02,.14],[0,.12,.05,.12]].forEach(([x,y,z,r])=>dgM(dgG.sph,m,x,y,z,r));const st2=dgM(dgG.oct,dgEm(0xFFE08A,.9),0,.0,.3,.08,.08,.08,g);O.glow.push(st2.material)}
 else{const m=dgEm(0xFF8A3D,.9);[[0,0,.1,.12,.36],[.09,-.02,.04,.08,.26],[-.09,-.02,.04,.08,.26]].forEach(([x,y,z,r,h])=>{const c=dgM(dgG.c8,m,x,y,z,r,h,r,g);c.rotation.x=PI/2+.0});O.glow.push(m);const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:gc,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));gs.scale.set(1.1,1.1,1);gs.position.z=.15;g.add(gs);O.tg=gs}}
/* torso markings */
function dgMarks(O){const sp=O.sp,B=sp.body,tor=O.tor,id=O.d.id;
 if(id==='bloop'){[[.2,.6,.2],[-.3,.62,-.1],[.05,.7,-.5],[.35,.5,-.45],[-.2,.66,.45]].forEach(([x,y,z])=>dgM(dgG.sph,mat(0xE4FFEF,.8),x*B[0],y*B[1],z*B[2],.09,.05,.09,tor));
  [-1,1].forEach(s=>dgM(dgG.sph,mat(0x5BBE6A,.9),s*.5*B[0],.66*B[1],.3*B[2],.26,.12,.24,tor))}
 if(id==='sunny'){const m=dgEm(0xFFE08A,.45);dgM(dgG.sph,m,0,-.18*B[1],.9*B[2],.34,.3,.1,tor);O.glow.push(m)}
 if(id==='zip'){const m=dgEm(0xFFF27A,.8);[[.0,.2],[.06,-.05],[-.04,-.28]].forEach(([x,z],i)=>{[-1,1].forEach(s=>{const b=dgM(dgG.box,m,s*.69*B[0],.12*B[1],(z)*B[2]*1.1,.03,.05,.3,tor);b.rotation.z=s*(i%2?.7:-.7)})});O.glow.push(m)}
 if(id==='plum'){const m=dgEm(0xFFE08A,.9);[[.9,.1,.3],[.82,.35,-.1],[.86,-.1,-.35],[.78,.4,.5],[.8,.0,.7]].forEach(([x,y,z])=>[-1,1].forEach(s=>dgM(dgG.oct,m,s*x*B[0],y*B[1],z*B[2],.045,.045,.045,tor)));O.glow.push(m)}
 if(id==='ember'){const m=dgEm(0xFF8A3D,1);[[.62,.28,.35,.5],[.66,.1,-.15,-.5],[.6,.32,-.45,.4]].forEach(([x,y,z,r])=>[-1,1].forEach(s=>{const b=dgM(dgG.box,m,s*x*B[0],y*B[1],z*B[2],.03,.04,.42,tor);b.rotation.y=r*s;b.rotation.x=.3}));O.glow.push(m);
  dgM(dgG.sph,dgEm(0xFF8A3D,.5),0,-.2*B[1],.55*B[2],.3,.34,.16,tor)}}
/* head: skull, snout, jaw, fangs, eyes (open and closed), brows, horns, face crest */
function dgHead(O,hj){const sp=O.sp,hs=sp.hs,sn=sp.sn,h=dgNew(hj),hg=dgGrad(dgG.sph,sp.top,sp.bot,-1,1,.8),dg=dgGrad(dgG.sph,sp.dark,sp.top,-1,1,1);O.head=h;h.scale.setScalar(hs);
 dgM(hg,dgSkin,0,0,.14,.4,.36,.44,h);dgM(hg,dgSkin,0,-.06,.44+.18*sn,.24,.18,.34*sn,h);dgM(dgGrad(dgG.sph,sp.bot,sp.bot),dgSkin,0,-.17,.4+.14*sn,.2,.075,.32*sn,h);
 const nz=.4+.5*sn;[-1,1].forEach(s=>dgM(dgG.sph,dgBlack,s*.075,-.03,nz,.035,.03,.03,h));
 if(sp.fang)[-1,1].forEach(s=>{const f=dgM(dgG.c6,dgWhite,s*.12,-.13,.62+.12*sn,.025,.09,.025,h);f.rotation.x=PI});
 if(sp.cheek)[-1,1].forEach(s=>dgM(dgG.sph,dgPink,s*.3,-.06,.4,.1,.07,.05,h));
 /* eyes */
 O.eo=dgNew(h);O.ec=dgNew(h);const e=sp.eyeS;[-1,1].forEach(s=>{const x=s*.27,y=.11,z=.36;
  dgM(dgG.sph,dgEm(sp.eye,.5),x,y,z,.105*e,.105*e*(sp.slit?1.05:1),.05,O.eo);dgM(dgG.sph,dgBlack,x+s*.0,y,z+.025,sp.slit?.025:.062*e,sp.slit?.095*e:.062*e,.03,O.eo);dgM(dgG.sph,dgWhite,x+.025,y+.04,z+.05,.022,.022,.02,O.eo);
  const arc=new THREE.Mesh(new THREE.TorusGeometry(.085*e,.016,5,10,PI),dgBlack);arc.position.set(x,y-.02,z+.02);arc.rotation.z=PI;arc.rotation.y=s*.5;O.ec.add(arc)});O.eo.visible=false;
 /* brow ridge sets the expression */
 [-1,1].forEach(s=>{const b=dgM(hg,dgSkin,s*.26,.21,.34,.14,.045,.14,h);b.rotation.z=-s*sp.brow*.9;b.rotation.y=s*.3});
 /* horns and crests */
 const hn=sp.horns,hrn=(len,th,col,tip,curl,x,y,z,rz,rx)=>{const g2=dgHorn(len,th,col,tip,curl,h);g2.position.set(x,y,z);g2.rotation.z=rz;g2.rotation.x=rx;return g2};
 if(hn==='nub')[-1,1].forEach(s=>hrn(.2,.09,sp.horn,sp.hornTip,.3,s*.18,.3,.05,-s*.4,-.5));
 if(hn==='sweep')[-1,1].forEach(s=>hrn(.6,.09,sp.horn,sp.hornTip,.45,s*.2,.28,.0,-s*.35,-1.05));
 if(hn==='spike')[-1,1].forEach(s=>hrn(.7,.05,sp.horn,sp.hornTip,.1,s*.16,.26,-.05,-s*.25,-1.35));
 if(hn==='ram')[-1,1].forEach(s=>{const g2=hrn(.7,.1,sp.horn,sp.hornTip,-.7,s*.3,.18,.02,-s*1.2,-.2)});
 if(hn==='big'){[-1,1].forEach(s=>{hrn(.85,.12,sp.horn,sp.hornTip,.5,s*.2,.3,-.02,-s*.5,-1.0);hrn(.4,.08,sp.horn,sp.hornTip,.3,s*.36,.12,.1,-s*1.0,-.8)});[-1,1].forEach(s=>{const c=dgM(dgG.c6,dgHornM,s*.36,-.08,.2,.05,.2,.05,h);c.geometry=dgCone(sp.hornTip,sp.horn);c.rotation.z=-s*1.3})}
 if(sp.crest==='fronds')[-1,1].forEach(s=>{const l=dgM(dgCone(0xB8F5B8,0x3E9F5C,'c8'),dgHornM,s*.07,.38,.0,.1,.32,.04,h);l.rotation.z=-s*.5;l.rotation.x=-.2});
 if(sp.crest==='rays')for(let i=0;i<7;i++){const a=(i-3)*.4,r=dgM(dgCone(0xFFF0B0,0xE0A22E),dgHornM,Math.sin(a)*.3,.2+Math.cos(a)*.16,-.14,.065,.36-Math.abs(i-3)*.04,.05,h);r.rotation.z=-a;r.rotation.x=-.9}
 if(sp.crest==='fins'){[-1,1].forEach(s=>{const f=dgM(dgCone(0xE8FBFF,0x3FA9EA),dgHornM,s*.42,.08,.0,.04,.4,.2,h);f.rotation.z=-s*1.25;f.rotation.x=-.4;const w=new THREE.Group();w.position.set(s*.12,-.12,.66);h.add(w);O.whisk=O.whisk||[];let q=w;for(let i=0;i<4;i++){dgM(dgG.sph,dgEm(0xBFEFFF,.45),0,0,.1,.03-i*.004,.03-i*.004,.1,q);const n=dgNew(q,0,0,.18);q.add(n);q=n;O.whisk.push(n)}w.rotation.y=s*.7;w.rotation.x=.4})}
 if(sp.crest==='mane'){const m=dgM(dgG.sph,dgWhite.clone(),0,0,0,1,1,1);const mm=dgEm(0xFFFFFF,.18);[[.0,.36,.0,.2],[.18,.3,-.08,.16],[-.18,.3,-.08,.16],[.28,.18,-.14,.13],[-.28,.18,-.14,.13]].forEach(([x,y,z,r])=>dgM(dgG.sph,mm,x,y,z,r,r*.8,r,h));
  const gm=dgEm(0xFF7ADC,1);dgM(dgG.oct,gm,0,.13,.4,.06,.08,.04,h);O.glow.push(gm)}
 if(sp.crest==='flame'){const m=dgEm(0xFF8A3D,.9);O.glow.push(m);[[0,.4,-.05,.1,.36,-.4],[.1,.36,-.08,.08,.28,-.55],[-.1,.36,-.08,.08,.28,-.55]].forEach(([x,y,z,r,hh,rx])=>{const c=dgM(dgG.c8,m,x,y,z,r,hh,r,h);c.rotation.x=rx})}}
/* ---- poses ---- */
function dgTarget(O,pose){const sp=O.sp,N=O.neck.length,M=O.tail.length,c=sp.curl,T={np:[],ny:[],tp:[],ty:[],hp:0,open:0,legs:0,eye:0};
 for(let i=0;i<N;i++){const t=i/(N-1);
  if(pose==='sleep'){T.np.push(i<2?.5:.12);T.ny.push(c*1.85/N)}
  else if(pose==='wake'){T.np.push(-.75+1.4*t);T.ny.push(0)}
  else{T.np.push(-.45+.7*t);T.ny.push(0)}}
 for(let i=0;i<M;i++){T.tp.push(pose==='fly'?-.02:pose==='wake'?-.06:.0);T.ty.push(pose==='sleep'?-c*2.7/M:0)}
 T.hp=pose==='sleep'?.25:pose==='wake'?.1:-.05;T.open=pose==='sleep'?0:pose==='wake'?.28:.7;T.legs=pose==='fly'?1:0;T.eye=pose==='sleep'?0:1;return T}
function dgPose(O,pose,snap){O.pose=pose;O.tgt=dgTarget(O,pose);if(snap||!O.cur){const T=O.tgt;O.cur={np:T.np.slice(),ny:T.ny.slice(),tp:T.tp.slice(),ty:T.ty.slice(),hp:T.hp,open:T.open,legs:T.legs};dgApply(O,0)}O.eo.visible=O.tgt.eye>.5;O.ec.visible=!O.eo.visible}
function dgApply(O,t){const C=O.cur;O.neck.forEach((s,i)=>{s.rotation.x=C.np[i]*(i?1:1);s.rotation.y=C.ny[i]});O.tail.forEach((s,i)=>{s.rotation.x=C.tp[i];s.rotation.y=C.ty[i]});O.hj.rotation.x=C.hp;
 O.legs.forEach(L=>{L.lg.rotation.x=C.legs*(L.fr?.95:.7)});O.wings.forEach(w=>{dgWingSet(w,clamp(C.open+(w.flap||0),0,1))})}
function dgStep(O,dt,t,pose){if(pose!==O.pose)dgPose(O,pose,RM);const T=O.tgt,C=O.cur,k=RM?1:1-Math.exp(-dt*4);const lp=(a,b)=>a+(b-a)*k;
 for(let i=0;i<C.np.length;i++){C.np[i]=lp(C.np[i],T.np[i]);C.ny[i]=lp(C.ny[i],T.ny[i])}for(let i=0;i<C.tp.length;i++){C.tp[i]=lp(C.tp[i],T.tp[i]);C.ty[i]=lp(C.ty[i],T.ty[i])}C.hp=lp(C.hp,T.hp);C.open=lp(C.open,T.open);C.legs=lp(C.legs,T.legs);
 if(!RM){const b=Math.sin(t*1.6+O.d.size*7);O.tor.scale.y=1+b*.022;O.hj.rotation.x=C.hp+b*.015;
  const sw=pose==='sleep'?.03:.12;O.tail.forEach((s,i)=>{s.rotation.x=C.tp[i];s.rotation.y=C.ty[i]+Math.sin(t*(pose==='sleep'?1:2.2)-i*.55)*sw*(i/O.tail.length)});
  if(O.whisk)O.whisk.forEach((n,i)=>{n.rotation.x=Math.sin(t*3-i*.7)*.18});
  if(pose==='fly'){const f=Math.sin(t*9);O.wings.forEach(w=>{w.g.rotation.z=w.side*f*.55;w.flap=f*.25})}else O.wings.forEach(w=>{w.g.rotation.z+=(0-w.g.rotation.z)*k;w.flap=0})}
 O.neck.forEach((s,i)=>{s.rotation.x=C.np[i];s.rotation.y=C.ny[i]});if(RM)O.tail.forEach((s,i)=>{s.rotation.x=C.tp[i];s.rotation.y=C.ty[i]});
 O.legs.forEach(L=>{L.lg.rotation.x=C.legs*(L.fr?.95:.7)});O.wings.forEach(w=>dgWingSet(w,clamp(C.open+(w.flap||0),0,1)));
 const up=pose==='sleep'?0:1,gi=pose==='sleep'?.35:1;O.glow.forEach(m=>{m.emissiveIntensity=(m.userData.b||(m.userData.b=m.emissiveIntensity))*gi*(RM?1:1+Math.sin(t*1.5)*.08)});if(O.tg)O.tg.material.opacity=pose==='sleep'?.3:.7;O.eo.visible=up>0;O.ec.visible=up===0}
