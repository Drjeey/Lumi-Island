/* ================= Lumi's Nook: the furniture and what it does =================
   Bed, wardrobe, mirror (with a real reflection), window and curtains, kitchen, rug, lamp, plants, shelves and an
   aquarium, all added to the shared list in nook-act.js. The desk is in nook-desk.js. */
const ntM=(c,r=.8,x)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r},x));
const nkaMesh=(p,g,m,x,y,z,sx=1,sy=sx,sz=sx)=>{const o=nkM(g,m,x,y,z,sx,sy,sz,p);o.receiveShadow=!m.transparent;o.castShadow=!m.transparent&&Math.max(sx,sy,sz)>.12;return o};
/* the parts of a station that nook.js built, chosen by a test on their place in it */
const nkaParts=(g,test)=>g.children.filter(o=>test(o.position,o));
const nkaBurst=(type,x,y,z,color=0xFFFFFF,n=5,size=.3)=>spawnBurst(type,nkaV(x,y,z),color,{n,size});
const nkaAbove=(y=1.4,type='sparkle',color=0xFFE066,n=4)=>nkaBurst(type,S.x,lumi.position.y+y,S.z+.2,color,n,.28);
const nkaPick_=a=>a[Math.floor(Math.random()*a.length)];
const nkaSeen=(id,label)=>{if(!NKA.auto)nmFirst('nka-'+id,label)};
/* twirl, funny faces and the little dance are used in more than one place */
function nkaTwirl(yaw=0,o={}){return nkaPlay(Object.assign({dur:RM?1.6:2,yaw,frame(a,p){const k=clamp((a.t-.2)/1.3,0,1);p.yaw=yaw+(RM?Math.sin(k*PI)*1.2:nkaEase(k)*PI*2);p.y=RM?0:Math.abs(Math.sin(k*PI*2))*.25},
 at:[[.1,()=>{flash('happy',1.6);tone(500,900,.25,'sine',.05)}],[1.45,()=>{setPose('cheerUp',1);flash('proud',1.2);nkaAbove(1.3)}]]},o))}
function nkaDance(o={}){const beat=[392,494,587,494,440,554,659,554];const at=beat.map((f,i)=>[.2+i*.4,()=>{tone(f,f,.22,'triangle',.05);if(i%2===0){setPose(i%4?'cheer':'cheerUp',.7);flash('excited',.8)}if(i%4===3)nkaAbove(1.4,'star',0xFFD36A,3)}]);
 return nkaPlay(Object.assign({dur:3.8,at,frame(a,p){if(RM)return;const b=a.t/.4*PI;p.x=Math.sin(b/2)*.28;p.y=Math.abs(Math.sin(b))*.22;p.roll=Math.sin(b/2)*.22;p.yaw=(a.yaw||0)+Math.sin(b/4)*.7}},o))}

/* ---------- bed ---------- */
/* she sits part way between the room and us, so her face shows */
{const g=NK.stations.bed.g,yaw=-.7,side=nkaYaw(g),mid=nkaAt_(g,0,0,0);
 const parts=nkaParts(g,p=>Math.abs(p.x)<1.2);
 const pillow=parts.find(o=>o.geometry===nkSph&&o.position.y===.92),blanket=parts.find(o=>o.position.y===.84);
 const pBase=pillow.scale.clone(),bBase=blanket.scale.clone();
 /* a soft rabbit that lives by the pillow */
 const bun=new THREE.Group();bun.position.set(.72,1.02,-.42);bun.rotation.y=-.3;g.add(bun);
 {const w=ntM(0xF4E3D7,.95),p=ntM(0xF2A9BC,.95),d=ntM(0x3d3431,.6);nkaMesh(bun,nkSph,w,0,0,0,.2,.19,.17);nkaMesh(bun,nkSph,w,0,.26,.02,.17);
  [-1,1].forEach(s=>{nkaMesh(bun,nkSph,w,s*.08,.5,0,.055,.17,.04).rotation.z=-s*.22;nkaMesh(bun,nkSph,p,s*.085,.5,.035,.03,.12,.02).rotation.z=-s*.22;nkaMesh(bun,nkSph,d,s*.065,.29,.17,.022)})}
 /* the covers she can hide under: a soft mound that settles over her */
 const cover=new THREE.Mesh(new THREE.SphereGeometry(1,28,16,0,PI*2,0,PI*.56),ntM(0xC9B6F0,.96,{map:NL_TX.cloth,side:THREE.DoubleSide}));cover.visible=false;cover.castShadow=true;scene.add(cover);
 const on=(x,z,y)=>{const v=nkaAt_(g,x,0,z);return{x:v.x,z:v.z,y}};
 const cam={x:mid.x-.4,z:mid.z+.5,y:1,zoom:.4};
 const spot=()=>{const v=nkaAt_(g,0,0,1.9);return[v.x,v.z]};
 const fluffUp=()=>{NT.fluff=T;tone(260,190,.14,'sine',.06);nkaBurst('snow',...nkaAt_(g,0,1.15,-.5).toArray(),0xFFFFFF,7,.16)};
 const NT={fluff:-9,bounce:-9};
 const sit=()=>{nkaSeen('sit','sitting on the bed');nkaPlay({dur:11,on:on(0,.45,.78),yaw,cam,
  at:[[.6,()=>{flash('calm',3);nkSay(nkaPick_(['So comfy.','Sit with me?','Mmm, soft.']));tone(220,170,.2,'sine',.05)}],[5,()=>{flash('curious',2);setPose('wave',1.4)}],[8,()=>{flash('yawn',1.8);nkBabble('yawn')}]],
  frame(a,p){if(!RM){p.roll=Math.sin(a.t*1.6)*.06;p.yaw=yaw+Math.sin(a.t*.7)*.3}p.sy=.96}})};
 const bounce=()=>{nkaSeen('bounce','bouncing on the bed');const n=6,len=.62;
  nkaPlay({dur:n*len+1.4,on:on(0,.1,.82),yaw,cam,at:[...Array.from({length:n},(_,i)=>[.55+i*len,()=>{NT.bounce=T;tone(240+i*40,420+i*60,.18,'sine',.06);flash(i<n-2?'happy':'excited',.8);if(i===2)nkSay('Boing!');if(i===4){nkSay('Higher!');setPose('cheer',1)}if(i===n-1)nkaAbove(1.5,'star',0xFFD36A,6)}]),[.55+n*len,()=>{flash('giggle',1.2);nkBabble('giggle')}]],
   frame(a,p){const k=(a.t-.55)/len;if(k>0&&k<n){const u=k%1,h=(RM?.12:.45)+Math.floor(k)*(RM?0:.12);p.y=Math.sin(u*PI)*h;p.sy=u<.12||u>.9?.8:1.08;if(!RM&&Math.floor(k)===n-1)p.yaw=yaw+u*PI*2}}})};
 const lie=()=>{nkaSeen('lie','a lie-down');nkaPlay({dur:14,on:on(0,.05,.72),yaw,cam:Object.assign({},cam,{el:.75}),
  at:[[.7,()=>{flash('calm',3);nkSay('Just resting...');tone(200,150,.25,'sine',.05)}],[4,()=>{flash('yawn',2);nkBabble('yawn')}],[7,()=>{flash('sleep',5);nkSay('...five more minutes')}],[12.4,()=>{flash('surprised',.7);setPose('cheerUp',1)}]],
  frame(a,p){const k=clamp((a.t-.4)/.7,0,1)*clamp((a.dur-.9-a.t)/.5,0,1);p.pitch=lerp(-.55,-1.3,nkaEase(k));p.sy=1+(RM?0:Math.sin(a.t*1.8)*.025)}})};
 const hide=()=>{nkaSeen('hide','hiding under the covers');const at_=on(0,.2,.72);
  nkaPlay({dur:8.5,on:at_,yaw,cam,at:[[.6,()=>{nkSay('You can\'t see me!');tone(300,200,.2,'sine',.05)}],[3.2,()=>nkSay('...hee hee')],[5,()=>{flash('giggle',1.6);nkSay('Peekaboo!');nkBabble('giggle');tone(500,800,.15,'sine',.06)}],[5.2,()=>nkaAbove(1.3,'heart',0xFFFFFF,4)]],
   frame(a,p){const down=clamp((a.t-.5)/.6,0,1),peek=a.t>5?clamp((a.t-5)/.25,0,1):0,off=clamp((a.dur-.6-a.t)/.4,0,1),k=nkaEase(down*off),r=lumi.scale.x*1.3;p.sy=1-.08*k;
    cover.visible=k>.02;cover.scale.set(r*1.08,r*(1.05-.5*peek)*Math.max(.05,k),r*1.05);cover.position.set(at_.x,at_.y+.12+(1-k)*1.2+peek*.55,at_.z-peek*.12);if(!RM&&a.t>1.4&&a.t<5)cover.rotation.z=Math.sin(a.t*14)*.03*(a.t%1.6<.6?1:0)},
   end(){cover.visible=false}})};
 const fluff=()=>{nkaSeen('fluff','plumping the pillow');nkaPlay({dur:3,yaw:side+PI,cam,at:[[.3,fluffUp],[.9,fluffUp],[1.5,()=>{fluffUp();setPose('cheerUp',1);flash('proud',1.4);nkSay('Perfectly puffy.')}]],frame(a,p){p.y=a.t<1.7&&!RM?Math.abs(Math.sin(a.t/.6*PI))*.35:0}})};
 const plush=()=>{nkaSeen('bunny','cuddling the soft rabbit');const home=bun.position.clone();
  nkaPlay({dur:6,on:on(.15,.3,.8),yaw,cam,at:[[.8,()=>{flash('love',3.5);nkSay(nkaPick_(['My bunny!','Squeeze!','Best friend.']));nkBabble('aww');nkaAbove(1.3,'heart',0xFFFFFF,5)}],[3.2,()=>setPose('cheeks',1.6)]],
   frame(a,p){p.sy=1+(RM?0:Math.sin(a.t*5)*.05);const k=nkaEase(clamp(a.t/.8,0,1)*clamp((a.dur-a.t)/.6,0,1)),v=g.worldToLocal(nkaV(lumi.position.x,0,lumi.position.z));bun.position.set(lerp(home.x,v.x-.12,k),lerp(home.y,1.12,k)+(RM?0:Math.sin(k*PI)*.3),lerp(home.z,v.z+.62,k));bun.rotation.z=RM?0:Math.sin(a.t*5)*.12*k},
   end(){bun.position.copy(home);bun.rotation.z=0}})};
 const under=()=>{const first=!SV.nka.fd;nkaPlay({dur:4.5,yaw:side+PI,cam:Object.assign({},cam,{zoom:.34}),at:[[.3,()=>{flash('curious',1.6);nkSay('Is something under there?')}],[2.2,()=>{if(first){SV.nka.fd=1;save();flash('excited',2);setPose('cheerUp',1.4);nkSay('A golden button! Mine now.');nkaSeen('button','finding a golden button under the bed');nkaAbove(1.4,'star',0xFFD36A,10);if(sfx.star)sfx.star()}else{flash('happy',1.6);nkSay(nkaPick_(['Just a sock.','Dust bunny. Hello!','Nothing new... yet.']))}}]],
  frame(a,p){const k=clamp((a.t-.4)/.5,0,1)*clamp((2-a.t)/.4,0,1);p.pitch=lerp(-.55,.45,k);p.sy=1-.2*k;if(!RM&&k>.9)p.roll=Math.sin(a.t*12)*.07}})};
 nkaAdd({id:'bed',name:'Cloud bed',blurb:()=>NCR.sleeping?'Shh. She is dreaming.':'For sitting, bouncing and dreaming.',parts:[...parts,bun],spot,
  acts:()=>NCR.sleeping?[{id:'wake',label:'Wake gently',icon:'☀️',walk:false,sleepOk:1,run:()=>ncWake(0)}]:[
   {id:'sit',label:'Sit',icon:'🪑',run:sit},{id:'bounce',label:'Bounce',icon:'🤸',run:bounce},{id:'lie',label:'Lie down',icon:'🛌',run:lie},{id:'nap',label:'Sleep',icon:'🌙',run:()=>ncNap()},
   {id:'hide',label:'Hide',icon:'🙈',run:hide},{id:'bunny',label:'Cuddle bunny',icon:'🐰',run:plush},{id:'fluff',label:'Fluff pillow',icon:'☁️',run:fluff},{id:'under',label:'Peek under',icon:'🔍',run:under}],
  idle:['sit','bounce','bunny']});
 NF_HOOKS.push(dt=>{if(!NK.in)return;const f=clamp(1-(T-NT.fluff)/.5,0,1),b=clamp(1-(T-NT.bounce)/.35,0,1);
  pillow.scale.set(pBase.x*(1+.12*Math.sin(f*9)*f),pBase.y*(1+.9*Math.sin(f*PI)*f),pBase.z);blanket.scale.set(bBase.x,bBase.y*(1-.35*b),bBase.z*(1+.04*b))});}

/* ---------- wardrobe and mirror ---------- */
{const g=NK.stations.mirror.g,mg=NK.mirror.parent;
 /* the mirror moves to the other side of the wardrobe and turns to face the room, clear of the bed */
 mg.position.x=-1.68;mg.rotation.y=.55;
 {const v=nkaAt_(mg);obst.push({x:v.x,z:v.z,r:.45,h:2,loc:'nook'})}
 const body=nkaParts(g,(p,o)=>o!==mg);
 /* doors on hinges, and something to see inside */
 const doors=[],inside=new THREE.Group();g.add(inside);inside.visible=false;
 nkaMesh(inside,nkBox,ntM(0x57466E,.95),0,1.35,.352,1.6,2.4,.01);
 nkaMesh(inside,nkBox,ntM(0xE9C9B4,.6),0,2.25,.38,1.5,.04,.03);
 [0xFF9FB8,0x9FD8FF,0xFFD36A,0xA9DCC8].forEach((c,i)=>{const x=-.54+i*.36;nkaMesh(inside,nkBox,ntM(c,.9),x,1.82,.38,.25,.55,.04);nkaMesh(inside,nkBox,ntM(c,.9),x,2.05,.38,.34,.1,.04);nkaMesh(inside,nkBox,ntM(0xE9C9B4,.5),x,2.17,.38,.02,.14,.02)});
 [0xC48A52,0x5B8DEF,0xD94B4B].forEach((c,i)=>nkaMesh(inside,nkSph,ntM(c,.8),-.45+i*.45,.35,.39,.17,.1,.05));
 [-1,1].forEach(s=>{const hinge=new THREE.Group();hinge.position.set(s*.83,0,.39);g.add(hinge);
  body.filter(o=>Math.sign(o.position.x)===s&&o.position.z>.3&&Math.abs(o.position.x)<.6).forEach(o=>{o.position.x-=hinge.position.x;o.position.z-=hinge.position.z;hinge.add(o)});doors.push({hinge,s})});
 const DR={open:0,until:-1};
 const front=()=>{const v=nkaAt_(g,0,0,1.7);return[v.x,v.z]};
 const peek=()=>{nkaSeen('wardrobe','looking in the wardrobe');DR.until=T+4.2;const v=nkaAt_(g,0,0,0);
  nkaPlay({dur:4,yaw:nkaYaw(g)+PI,cam:{x:v.x-1,z:v.z+1.4,y:1.2,zoom:.4},at:[[.2,()=>tone(180,260,.3,'triangle',.05)],[.8,()=>{flash('curious',1.6);nkSay(nkaPick_(['So many choices...','What shall I wear?','Ooh, that one.']))}],[2.6,()=>{flash('happy',1.4);setPose('cheeks',1.2);nkaAbove(1.3)}]],frame(a,p){if(!RM)p.yaw+=Math.sin(a.t*2.2)*.35}})};
 const dress=()=>{DR.until=T+1;nwOpen();nkSay('Dress-up time!')};
 nkaAdd({id:'wardrobe',name:'Wardrobe',blurb:'Outfits, hats, shoes and saved looks.',parts:[...body.filter(o=>o.parent===g),...doors.map(d=>d.hinge),inside],spot:front,
  acts:()=>[{id:'dress',label:'Dress up',icon:'👗',run:dress},{id:'peek',label:'Peek inside',icon:'👀',run:peek}],idle:['peek']});

 /* --- the reflection: a small picture of the room taken from behind the glass, only while she is near --- */
 const rt=new THREE.WebGLRenderTarget(256,372);rt.texture.repeat.x=-1;rt.texture.offset.x=1;
 const mcam=new THREE.PerspectiveCamera(),HW=.62,HH=.62*1.45;
 NK.mirror.material=new THREE.MeshBasicMaterial({map:rt.texture,color:0xE6F2FF,fog:false});
 const _c=nkaV(),_n=nkaV(),_r=nkaV(),_u=nkaV(),_e=nkaV(),_a=nkaV(),_b=nkaV(),_t=nkaV(),basis=new THREE.Matrix4();
 let odd=0,drawn=0;
 function reflect(){NK.mirror.updateWorldMatrix(true,false);const m=NK.mirror.matrixWorld;_c.setFromMatrixPosition(m);_r.setFromMatrixColumn(m,0).normalize();_u.setFromMatrixColumn(m,1).normalize();_n.setFromMatrixColumn(m,2).normalize();
  /* a fixed eye straight in front, so she is always in the glass whatever way the room is turned */
  _e.copy(_c).addScaledVector(_n,-5.5);_e.y+=.35;
  _a.copy(_c).addScaledVector(_r,HW).addScaledVector(_u,-HH).sub(_e);_b.copy(_c).addScaledVector(_r,-HW).addScaledVector(_u,-HH).sub(_e);_t.copy(_c).addScaledVector(_r,HW).addScaledVector(_u,HH).sub(_e);
  const vr=_r.clone().negate(),vn=_n.clone().negate(),near=-_a.dot(vn);if(near<=.1)return;
  mcam.position.copy(_e);basis.makeBasis(vr,_u,vn);mcam.quaternion.setFromRotationMatrix(basis);mcam.updateMatrixWorld();
  mcam.projectionMatrix.makePerspective(_a.dot(vr),_b.dot(vr),_t.dot(_u),_a.dot(_u),near,60);mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
  NK.mirror.visible=false;renderer.setRenderTarget(rt);renderer.render(scene,mcam);renderer.setRenderTarget(null);NK.mirror.visible=true;drawn=1}
 const mc=()=>nkaAt_(mg,0,0,0),myaw=()=>nkaYaw(mg);
 const stand=()=>{const v=nkaAt_(mg,-.7,0,1.55);return[v.x,v.z]};
 NF_HOOKS.push(dt=>{const open=(NWT.open?1:0);const k=DR.open;DR.open+=((open||T<DR.until?1:0)-k)*(RM?1:1-Math.exp(-dt*7));inside.visible=DR.open>.03&&NK.in;doors.forEach(d=>d.hinge.rotation.y=d.s*1.75*DR.open);
  if(!NK.in)return;const c=mc(),near=Math.hypot(S.x-c.x,S.z-c.z)<3.4;if(!drawn||(near&&(odd=!odd)))reflect()});
 /* at the mirror she turns most of the way to the glass, and the camera looks over her shoulder */
 const look=(o,frame)=>{const c=mc(),face=myaw()+PI,yaw=face-.95;nkaPlay(Object.assign({yaw,cam:{x:c.x-.5,z:c.z+.9,y:1.05,zoom:.34,az:clamp(myaw()+.15,-.6,.6),el:.3}},o,frame?{frame}:{}));return yaw};
 const wave=()=>{nkaSeen('mirror-wave','waving at the mirror');look({dur:5,at:[[.4,()=>{setPose('wave',1.8);flash('happy',1.8);nkSay('Hello, you!');nkBabble('happy')}],[2.4,()=>{flash('surprised',1);nkSay('You waved back!')}],[3.4,()=>{setPose('wave',1.4);flash('wink',1.4)}]]})};
 const faces=()=>{nkaSeen('mirror-faces','making faces in the mirror');const f=['giggle','surprised','wink','dizzy','shy','proud','yawn'].sort(()=>Math.random()-.5).slice(0,4);
  look({dur:6,at:[...f.map((e,i)=>[.4+i*1.2,()=>{flash(e,1.1);tone(400+i*130,500+i*130,.1,'triangle',.05)}]),[5.3,()=>{nkSay('Hehehe!');nkBabble('giggle')}]]},(a,p)=>{if(!RM){const i=Math.floor((a.t-.4)/1.2);p.roll=i%2?.25:-.25;p.sy=1+Math.sin(a.t*7)*.06}})};
 const pose=()=>{nkaSeen('mirror-pose','posing in the mirror');look({dur:6,at:[[.4,()=>{setPose('cheer',1.2);flash('proud',1.2);tone(523,523,.12,'triangle',.05)}],[1.9,()=>{setPose('cheeks',1.2);flash('shy',1.2);tone(587,587,.12,'triangle',.05)}],[3.4,()=>{setPose('reach',1.2);flash('wink',1.2);tone(659,659,.12,'triangle',.05)}],[4.8,()=>{nkaAbove(1.4,'star',0xFFD36A,6);nkSay('Fabulous.')}]]},(a,p)=>{if(!RM)p.roll=a.t<1.9?-.18:a.t<3.4?.18:0})};
 const spin=()=>{nkaSeen('mirror-twirl','twirling at the mirror');const yaw=look({dur:3.6});const a=NKA.act;a.frame=(q,p)=>{const k=clamp((q.t-.5)/1.6,0,1);p.yaw=yaw+nkaEase(k)*PI*2*(RM?0:1)};a.at=[[.4,()=>flash('happy',2)],[2.3,()=>{setPose('cheerUp',1);nkSay(WDR_SLOTS.some(s=>WDR.eq[s])?'This suits me.':'Very round. Very good.')}]]};
 const dance=()=>{nkaSeen('mirror-dance','practising a dance');const c=mc(),yaw=myaw()+PI-1;nkaDance({yaw,cam:{x:c.x-.5,z:c.z+.9,y:1.05,zoom:.36,az:clamp(myaw()+.15,-.6,.6),el:.3}})};
 nkaAdd({id:'mirror',name:'Standing mirror',blurb:'Lumi can see herself in it.',parts:[mg],spot:stand,
  acts:()=>[{id:'wave',label:'Wave',icon:'👋',run:wave},{id:'faces',label:'Funny faces',icon:'🤪',run:faces},{id:'pose',label:'Strike a pose',icon:'💃',run:pose},{id:'spin',label:'Check outfit',icon:'🔄',run:spin},
   {id:'dance',label:'Practise dance',icon:'🎵',run:dance},{id:'dress',label:'Dress up',icon:'👗',run:dress}],idle:['wave','faces','spin']});
 /* her own little reaction to something new */
 const react=nwReact;nwReact=function(id){react(id);const it=WDR_ITEMS.find(i=>i.id===id);if(!it)return;const yaw=0;
  if(it.slot==='feet')nkaPlay({dur:3,tray:1,at:[[.1,()=>{flash('surprised',.8);nkSay('New shoes!')}],[1,()=>{flash('excited',1.6);tone(500,700,.1,'triangle',.05)}],[1.8,()=>{setPose('cheerUp',1);nkaAbove(1.3)}]],frame(a,p){if(a.t<1){p.pitch=.1}else if(!RM){p.yaw=nkaEase(clamp((a.t-1)/1.2,0,1))*PI*2;p.x=Math.sin(a.t*12)*.12;p.y=Math.abs(Math.sin(a.t*12))*.14}}});
  else if(it.slot==='back')nkaPlay({dur:2.6,tray:1,at:[[.2,()=>flash('curious',1.4)],[1.5,()=>{flash('happy',1)}]],frame(a,p){p.yaw=nkaEase(clamp(a.t/.6,0,1)*clamp((2.3-a.t)/.6,0,1))*PI}});
  else nkaTwirl(yaw,{tray:1})}}

/* ---------- window and curtains ---------- */
{const wz=-NKR+.06,G=new THREE.Group();NKG.add(G);
 const rod=nkaMesh(G,nkCyl,ntM(0xC9A06A,.35,{metalness:.5}),0,4.3,wz+.42,.05,3.9,.05);rod.rotation.z=PI/2;
 [-1,1].forEach(s=>nkaMesh(G,nkSph,ntM(0xC9A06A,.35,{metalness:.5}),s*2,4.3,wz+.42,.11));
 const cm=ntM(0xFFB8C9,.95,{map:NL_TX.cloth,side:THREE.DoubleSide});
 const panels=[-1,1].map(s=>{const geo=new THREE.PlaneGeometry(1,2.95,24,10),p=geo.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=p.getY(i)/2.95+.5;p.setZ(i,Math.sin(u*PI*9)*.09*(1-v*.35))}geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,cm);m.position.set(0,2.8,wz+.45);m.castShadow=true;G.add(m);return{m,s}});
 const beam=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:T_('glow'),color:0xFFF0C8,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));beam.rotation.x=-PI/2;beam.position.set(.6,.05,-3.6);beam.scale.set(4.2,5.6,1);G.add(beam);
 const CU={k:SV.nka.c?1:0};
 const shut=()=>{const half=lerp(.55,1.5,CU.k);panels.forEach(p=>{p.m.scale.x=half;p.m.position.x=p.s*(1.95-half/2)})};shut();
 NF_HOOKS.push(dt=>{const want=SV.nka.c?1:0;if(Math.abs(CU.k-want)>.001){CU.k+=(want-CU.k)*(RM?1:1-Math.exp(-dt*1.7));shut()}
  if(!NK.in)return;const P=NL_P[nlName()],day=P.stars?.25:P.rain?.35:1,open=1-CU.k;beam.material.opacity=.3*day*open;
  /* shutting them takes the daylight out; the lamps keep their own glow */
  const f=1-CU.k*(.55*day);hemi.intensity*=f;key.intensity*=1-CU.k*.7*day});
 const spot=()=>[NKX,-4.5];
 const cam={x:NKX,z:-4,y:1.7,zoom:.46,el:.35,az:0};
 const draw=()=>{SV.nka.c=SV.nka.c?0:1;save();nkaSeen('curtain','drawing the curtains');nkaPlay({dur:4,yaw:PI-.7,cam,at:[[.1,()=>{tone(700,300,.5,'triangle',.03);tag(SV.nka.c?'Curtains closed':'Curtains open')}],[1.6,()=>{flash(SV.nka.c?'calm':'happy',2);nkSay(SV.nka.c?'Cosy and dim.':'Hello, sky!')}]]})};
 const gaze=()=>{const n=nlName(),line={morning:'Good morning, sun.',afternoon:'So much blue today.',sunset:'Oh... pretty.',night:'Look, stars!',moonlight:'The moon is out.',focus:'Quiet out there.',rainy:'Pitter patter...'}[n];
  if(SV.nka.c){SV.nka.c=0;save()}nkaSeen('gaze','watching the sky');nkaPlay({dur:8,yaw:PI-.5,cam,at:[[1,()=>{flash(n==='sunset'?'awe':n==='rainy'?'curious':'happy',3);nkSay(line)}],[4.5,()=>{flash('calm',3);if(n==='rainy')tone(900,500,.4,'sine',.03);else nkaBurst('sparkle',NKX,3.2,-6.8,0xFFF0B0,4,.3)}]],frame(a,p){p.sy=1+(RM?0:Math.sin(a.t*1.5)*.02)}})};
 const sky=()=>{const k=Object.keys(NL_P);nlSet(k[(k.indexOf(nlName())+1)%k.length]);flash('curious',1.4)};
 nkaAdd({id:'window',name:'Round window',blurb:()=>NL_P[nlName()].n+(SV.nka.c?', curtains closed.':', curtains open.'),parts:[...NKG.children.filter(o=>o.isMesh&&Math.abs(o.position.z-wz)<.2&&o.position.y>2),G.children[0],G.children[1],G.children[2],...panels.map(p=>p.m)],spot,
  acts:()=>[{id:'curtain',label:SV.nka.c?'Open curtains':'Close curtains',icon:'🪟',run:draw},{id:'gaze',label:'Look outside',icon:'🔭',run:gaze},{id:'sky',label:'Change sky',icon:'⛅',walk:false,run:sky},{id:'auto',label:'Real time',icon:'🕒',walk:false,run:()=>nlSet('auto')}],idle:['gaze']});}

/* ---------- kitchen ---------- */
{const g=NK.stations.kitchen.g,door=new THREE.Group(),inside=new THREE.Group();door.position.set(-2.05,0,.17);g.add(door,inside);inside.visible=false;
 nkaMesh(door,nkBox,ntM(0xBDE6D5,.6),.5,1.55,0,.98,1.25,.04);nkaMesh(door,nkSph,ntM(0xFFFFFF,.4),.86,1.55,.05,.05,.16,.05);
 nkaMesh(inside,nkBox,ntM(0xF7FCFF,.5,{emissive:0xCFEFFF,emissiveIntensity:.5}),-1.55,1.55,.155,.9,1.2,.005);
 [1.2,1.6,1.95].forEach((y,i)=>{nkaMesh(inside,nkBox,ntM(0xA9DCC8,.5),-1.55,y,.19,.86,.025,.08);[0,1,2].forEach(j=>nkaMesh(inside,i===1?nkCyl:nkSph,ntM([0xFF6F6F,0xFFD36A,0x9AE59A,0xF4F8FF,0xFF9FB8][(i*3+j)%5],.6),-1.83+j*.28,y+.11,.2,.08,i===1?.17:.09,.05))});
 const FR={until:-1,k:0};
 NF_HOOKS.push(dt=>{const want=T<FR.until?1:0;FR.k+=(want-FR.k)*(RM?1:1-Math.exp(-dt*7));door.rotation.y=-1.7*FR.k;inside.visible=FR.k>.03});
 const at=()=>{const v=nkaAt_(g,-1.3,0,1.5);return[v.x,v.z]},v=nkaAt_(g,-1.55,0,0),cam={x:v.x+.5,z:v.z+1.4,y:1.2,zoom:.38};
 const open=()=>{FR.until=T+3.8;nkaSeen('fridge','peeking in the fridge');nkaPlay({dur:3.6,yaw:nkaYaw(g)+PI-.6,cam,at:[[.1,()=>tone(200,420,.15,'sine',.05)],[.9,()=>{flash('excited',1.6);nkSay(nkaPick_(['Ooh, snacks!','So many yummies.','Just looking... mostly.']))}],[2.6,()=>setPose('cheeks',1)]]})};
 nkaAdd({id:'fridge',name:'Little fridge',blurb:'Cold drinks and snacks.',parts:[...nkaParts(g,p=>p.x<-1),door],spot:at,
  acts:()=>[{id:'open',label:'Peek inside',icon:'🧊',run:open},{id:'eat',label:'Get a snack',icon:'🍪',run:()=>{FR.until=T+1.2;fedOpen()}}],idle:['open']});
 nkaAdd({id:'table',name:'Kitchen table',blurb:'Where the food happens.',parts:nkaParts(g,(p,o)=>p.x>-1&&o!==door&&o!==inside),spot:()=>{const w=nkaAt_(g,.2,0,1.8);return[w.x,w.z]},
  acts:()=>[{id:'eat',label:'Eat or drink',icon:'🍎',run:()=>fedOpen()}]});}

/* ---------- bath, toys, tree, diary shelves ---------- */
nkaAdd({id:'bath',name:'Bubble bath',blurb:'Scrub, rinse and fluff dry.',parts:NK.stations.bath.g.children.slice(),spot:()=>[NKX+NK.stations.bath.sx,NK.stations.bath.sz],acts:()=>[{id:'bath',label:'Bath time',icon:'🛁',run:()=>ncOpen('bath')}]});
nkaAdd({id:'toys',name:'Toy chest',blurb:'Ball, falling stars, duck, blocks and music box.',parts:NK.stations.play.g.children.slice(),spot:()=>[NKX+NK.stations.play.sx,NK.stations.play.sz],
 acts:()=>[{id:'play',label:'Play',icon:'⚽',run:()=>nplOpen()},{id:'ball',label:'Ball',icon:'🎾',run:()=>{nplOpen();nplStart('ball')}},{id:'stars',label:'Catch stars',icon:'⭐',run:()=>{nplOpen();nplStart('stars')}}]});
nkaAdd({id:'seat',name:'Window seat',blurb:'A cushion to perch on.',parts:NK.stations.window.g.children.filter(o=>o!==NXM.stock),spot:()=>[NKX+NK.stations.window.sx,NK.stations.window.sz],
 acts:()=>{const g=NK.stations.window.g,v=nkaAt_(g,.15,0,.1);return[{id:'sit',label:'Sit',icon:'🪑',run:()=>{nkaSeen('seat','a rest on the window seat');nkaPlay({dur:9,on:{x:v.x,z:v.z,y:.82},yaw:nkaYaw(g),cam:{x:v.x+1.2,z:v.z+1.2,y:1,zoom:.4},at:[[.7,()=>{flash('calm',3);nkSay('My thinking spot.')}],[4.5,()=>{flash('curious',2)}],[6.5,()=>{flash('happy',2);nkBabble('hum');nkSay('la la~')}]],frame(a,p){if(!RM)p.roll=Math.sin(a.t*1.3)*.07}})}},
  ...(NX_ON()?[{id:'tree',label:'Decorate tree',icon:'🎄',run:()=>nxOpen()}]:[])]},idle:['sit']});
nkaAdd({id:'tree',name:'Christmas tree',blurb:'Ornaments, lights and one present a day.',when:()=>NX_ON(),parts:[NX_TREE],spot:()=>[NKX+NX_TREE.position.x+1.9,NX_TREE.position.z+.5],acts:()=>[{id:'tree',label:'Decorate',icon:'🎄',run:()=>nxOpen()}]});
nkaAdd({id:'keeps',name:'Keepsake shelves',blurb:'Souvenirs from other worlds.',parts:NYG.children.filter(o=>o.isGroup&&Math.abs(o.position.y-3.25)<.1),spot:()=>[NKX,-4.2],
 acts:()=>[{id:'diary',label:'Open diary',icon:'📖',walk:false,run:()=>nyOpen()}]});

/* ---------- lamp, plant, books (these replace the old one-tap spots in nook-home.js) ---------- */
NH_HOT.length=0;
{const round=()=>NH.shown===1?'1 focus round':NH.shown+' focus rounds';
 nkaAdd({id:'lamp',name:'Floor lamp',blurb:()=>NL.lamp?'It is on.':'It is off.',parts:[NH_LAMP],spot:()=>[NKX-1.2,4.6],
  acts:()=>[{id:'switch',label:NL.lamp?'Turn off':'Turn on',icon:'💡',run:()=>{NL.lamp=NL.lamp?0:1;nlSave();if(sfx.pop)sfx.pop();flash('happy',1.2);hopSmall();tag(NL.lamp?(NL_P[nlName()].lamp?'Lamp on':'Lamp on. It shows as the day gets darker.'):'Lamp off')}}]});
 const can=new THREE.Group();can.visible=false;scene.add(can);{const m=ntM(0x9FD8FF,.4,{metalness:.2}),a=(g,x,y,z,sx,sy,sz,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.z=rz;can.add(o)};a(nkCyl,0,0,0,.17,.3,.17);a(nkCyl,-.27,.08,0,.035,.34,.035,.9);a(nkSph,-.41,.19,0,.07,.04,.07)}
 const water=()=>{nkaSeen('water','watering the plant');const p=nkaAt_(NH_PLANT,0,0,0);nkaPlay({dur:4.5,yaw:-PI/2,cam:{x:p.x+.5,z:p.z+.2,y:.9,zoom:.34},
  at:[...[1,1.3,1.6,1.9,2.2].map(t=>[t,()=>{nkaBurst('snow',p.x+.1,1.5,p.z,0x9FD8FF,4,.12);tone(900+t*80,700,.08,'sine',.03);NH.rustle=T+.6}]),[2.8,()=>{can.visible=false;flash('happy',1.6);setPose('cheeks',1.4);nkSay('Drink up, little one.');nkaBurst('heart',p.x,1.7,p.z,0xFFFFFF,3,.26)}]],
  frame(a){can.visible=a.t>.4&&a.t<2.8;can.position.set(p.x+.55,1.55,p.z);can.rotation.z=clamp((a.t-.5)/.5,0,1)*.7},end(){can.visible=false}})};
 nkaAdd({id:'plant',name:'Focus plant',blurb:()=>NH.shown>0?'Grown by '+round()+'.':'It grows each time you finish a focus round.',parts:[NH_PLANT],spot:()=>[NKX-2.9,3.0],
  acts:()=>[{id:'water',label:'Water it',icon:'💧',run:water},{id:'chat',label:'Say hello',icon:'👋',run:()=>{NH.rustle=T+1.4;setPose('wave',1.4);flash('happy',1.4);nkSay(NH.shown>0?'You have grown!':'Grow big, little leaf.')}}],idle:['water']});
 nkaAdd({id:'books',name:'Bookshelf',blurb:()=>'A book for every focus round'+(NH.shown>0?': '+NH.shown+' so far.':'.'),parts:[NH_CASE],spot:()=>[NKX-2.6,-3.9],
  acts:()=>[{id:'read',label:'Read a book',icon:'📚',run:()=>{nkaSeen('read','reading a story');nkaPlay({dur:8,yaw:0,cam:{x:NKX-2.6,z:-3,y:1,zoom:.34},at:[[.3,()=>{setPose('hold',7);flash('curious',2);tone(600,900,.08,'triangle',.04);nkSay('Once upon a time...')}],[3,()=>{tone(700,1000,.07,'triangle',.04);flash('surprised',1.2);nkSay(nkaPick_(['Oh no, a dragon!','Then the moon sneezed.','The cake ran away!']))}],[5.5,()=>{tone(600,900,.07,'triangle',.04);flash('happy',2);nkSay('The end. Lovely.')}]],frame(a,p){p.pitch=-.3;if(!RM)p.roll=Math.sin(a.t*1.2)*.05}})}}],idle:['read']});}

/* ---------- rug ---------- */
{const rugs=NKG.children.filter(o=>o.isMesh&&o.geometry.type==='CircleGeometry'&&o.geometry.parameters.radius<3&&o.geometry.parameters.radius>1.5&&o.position.y<.1);
 const roll=()=>{nkaSeen('roll','rolling on the rug');nkaPlay({dur:3.6,at:[[.2,()=>{nkSay('Wheee!');flash('giggle',2)}],[2.9,()=>{flash('dizzy',.8);setPose('cheerUp',.8)}]],frame(a,p){if(RM)return;const k=clamp((a.t-.3)/2.4,0,1);p.x=Math.sin(k*PI*2)*1.3;p.roll=-Math.sin(k*PI*2)*.9-(k>0&&k<1?Math.sin(k*PI*8)*.5:0);p.sy=1-.12*Math.sin(k*PI)}})};
 nkaAdd({id:'rug',name:'Round rug',blurb:'The soft middle of the room.',parts:rugs,spot:()=>[NKX,.2],
  acts:()=>[{id:'dance',label:'Dance',icon:'💃',run:()=>{nkaSeen('dance','a dance on the rug');nkaDance({cam:{x:NKX,z:1.4,y:.9,zoom:.42}})}},{id:'roll',label:'Roll about',icon:'🌀',run:roll},{id:'twirl',label:'Twirl',icon:'🔄',run:()=>nkaTwirl(0)}],idle:['twirl','roll']});}

/* ---------- aquarium ---------- */
{const A=new THREE.Group();A.position.set(-4.55,0,4.45);A.rotation.y=2.2;NKG.add(A);
 nkaMesh(A,nkBox,ntM(0xD9A47C,.65,{map:NL_TX.grain}),0,.3,0,1.5,.6,.8);
 nkaMesh(A,nkBox,ntM(0xFFE9C9,.9),0,.64,0,1.4,.09,.7);
 nkaMesh(A,nkBox,ntM(0x9FE3FF,.08,{transparent:true,opacity:.3,emissive:0x2A6F99,emissiveIntensity:.5,depthWrite:false}),0,1.12,0,1.36,.86,.66);
 nkaMesh(A,nkBox,ntM(0x8B6FD6,.5),0,1.6,0,1.46,.09,.76);
 [[-.45,0xFFB8C9],[-.2,0xC9B6F0],[.35,0xFFD36A],[.5,0x9AE59A]].forEach(([x,c],i)=>nkaMesh(A,nkSph,ntM(c,.8),x,.75,(i%2?.14:-.12),.11,.08,.11));
 const weed=[[-.52,-.18],[.45,-.2],[.55,.1]].map(([x,z],i)=>nkaMesh(A,nkSph,ntM(0x57CC7F,.7),x,.95+i*.03,z,.05,.28,.05));
 const fish=[0xFF9552,0xFF6FA0,0xFFE066].map((c,i)=>{const f=new THREE.Group(),m=ntM(c,.45,{emissive:c,emissiveIntensity:.25});A.add(f);nkaMesh(f,nkSph,m,0,0,0,.12,.085,.055);const tail=nkaMesh(f,new THREE.ConeGeometry(1,1,4),m,-.15,0,0,.07,.11,.02);tail.rotation.z=-PI/2;nkaMesh(f,nkSph,ntM(0x2a2330,.4),.07,.02,.045,.016);return{f,tail,i,ph:i*2.1,dir:1}});
 const FX={food:-9,knock:-9};
 obst.push({x:NKX-4.55,z:4.45,r:.85,h:2,loc:'nook'});
 NF_HOOKS.push(dt=>{if(!NK.in)return;const fed=T-FX.food<6,scared=T-FX.knock<1.6;
  fish.forEach(q=>{q.ph+=dt*(RM?.25:(scared?2.6:fed?1.4:.55))*(1+q.i*.13);const x=Math.sin(q.ph)*.46,d=Math.cos(q.ph)>=0?1:-1;q.f.position.set(x,(fed?1.36:1.02+q.i*.13)+Math.sin(q.ph*2.3+q.i)*.07,Math.cos(q.ph*.7+q.i)*.17);q.f.rotation.y=d>0?0:PI;q.tail.rotation.y=Math.sin(T*(scared?26:9)+q.i)*.5});
  weed.forEach((w,i)=>w.rotation.z=RM?0:Math.sin(T*1.1+i*2)*.14)});
 const front=()=>[NKX-3.3,3.7];
 const cam={x:NKX-3.9,z:4.1,y:.9,zoom:.3,az:0,el:.6},yaw=Math.atan2(-1.15,.55);
 const watch=()=>{nkaSeen('fish','watching the fish');nkaPlay({dur:8,yaw,cam,at:[[.8,()=>{flash('curious',2.5);nkSay('Hello, fishies.')}],[3.6,()=>{flash('awe',2.4);nkaBurst('sparkle',NKX-4.55,1.8,4.45,0xBFE6FF,4,.2)}],[6,()=>{flash('happy',1.8);nkSay(nkaPick_(['The orange one likes me.','Blub blub.','So calm.']));nkBabble('hm')}]],frame(a,p){if(!RM){p.x=Math.sin(a.t*1.3)*.12;p.roll=Math.sin(a.t*1.3)*.1}p.pitch=-.35}})};
 const feed=()=>{nkaSeen('feed-fish','feeding the fish');nkaPlay({dur:6,yaw,cam,at:[[.5,()=>{FX.food=T;setPose('reach',1.2);tone(1000,800,.06,'triangle',.04);nkaBurst('snow',NKX-4.55,1.75,4.45,0xE0A860,8,.09)}],[1.8,()=>{flash('happy',2.4);nkSay('Dinner time!')}],[4.2,()=>{flash('love',1.6);nkaBurst('heart',NKX-4.55,1.9,4.45,0xFFFFFF,3,.24)}]]})};
 const knock=()=>{nkaPlay({dur:3.4,yaw,cam,at:[[.4,()=>{FX.knock=T;tone(1400,900,.05,'square',.04);tone(1400,900,.05,'square',.04,.18)}],[1,()=>{flash('surprised',1);nkSay('Oops! Sorry, fish.')}],[2,()=>setPose('cheeks',1)]],frame(a,p){p.pitch=-.35;p.y=a.t<.6&&!RM?Math.sin(a.t/.6*PI)*.18:0}})};
 nkaAdd({id:'tank',name:'Aquarium',blurb:'Three small fish.',parts:[A],spot:front,acts:()=>[{id:'watch',label:'Watch',icon:'🐠',run:watch},{id:'feed',label:'Feed them',icon:'🥣',run:feed},{id:'knock',label:'Tap glass',icon:'👆',run:knock}],idle:['watch']});}

/* ---------- the panel buttons and station taps now offer the choices ---------- */
{const prev=nkAt;nkAt=function(id,q){if(id==='bed'||id==='mirror'){if(!q)nkaOpen(id,true);return}return prev(id,q)};
 for(const s of NK_ST){if(s.id==='bed')s.h='Sit, bounce, hide, cuddle the bunny or sleep.';if(s.id==='mirror')s.h='Wave, pull faces, pose or dress up.'}}
/* --- on her own: now and then she uses something close by, one thing at a time and not the same twice --- */
const NKA_DID=[];
function nkaPotter(){if(NKA.act||NKA.menu||nkaTray()||S.asleep||NL.focus||!NK.in)return false;
 const list=NKA.things.filter(t=>t.idle&&nkaUsable(t)&&!NKA_DID.includes(t.id));if(!list.length)return false;
 const w=list.map(t=>{const s=t.spot();return 1/(1+Math.hypot(s[0]-S.x,s[1]-S.z))**2*(t.id==='bed'&&NM.energy<.45?3:1)*(t.id==='toys'&&NM.play>.5?2:1)});
 let r=Math.random()*w.reduce((a,b)=>a+b,0),i=0;while(i<list.length-1&&(r-=w[i])>0)i++;const t=list[i],id=nkaPick_(t.idle);
 NKA_DID.push(t.id);if(NKA_DID.length>3)NKA_DID.shift();nkaDo(t.id,id,true);
 return true}
NM_W.push({id:'potter',w:()=>2.2,a:()=>{nkaPotter()}});
window.thingsDebug={potter:nkaPotter};
