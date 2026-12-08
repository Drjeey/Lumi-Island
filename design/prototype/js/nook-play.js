/* ================= Lumi's Nook, N5: toys and games =================
   Play corner tray: Ball (tap the floor to kick, she chases and bumps it back), Catch the Stars (drag to move
   her under falling stars and silly socks, 30 s), and a toy chest: duck, blocks, music box.
   Everything is soft: no fail state, "losing" is funny, nothing is timed against you except the 30 s star round. */
{const r=RAW_SAVE.nk&&RAW_SAVE.nk.pl||{},n=(v,m)=>Number.isInteger(v)&&v>=0&&v<=m?v:0;SV.nk.pl={rb:n(r.rb,9999),sb:n(r.sb,9999)}}
const NPL={open:0,mode:'menu',t0:0,score:0,aim:null,ball:null,items:[],nextItem:0,tx:0,kickT:0,still:0,toyN:0,tw:0,hudT:0,duck:null,blocks:null,box:null,pt:0,over:0};
const NPL_LIST=[['ball','⚽','Ball',0],['stars','⭐','Catch stars',0],['duck','\u{1F986}','Duck',0],['blocks','\u{1F9F1}','Blocks',1],['music','\u{1F3B5}','Music box',2]];
{const css=document.createElement('style');css.textContent='#nkPlay{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(560px,calc(100% - 24px));z-index:7;background:rgba(255,255,255,.95);backdrop-filter:blur(8px);border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font-size:14px;color:#3d3431}#nkPlay[hidden]{display:none}#nkPlay .bkHd{display:flex;align-items:center;gap:8px}#nkPlay .bkHd b{flex:1}#nkPlay .b{min-height:44px;padding:4px 14px}#nkPRow{display:flex;gap:8px;overflow-x:auto;padding:8px 2px 4px;scrollbar-width:none;touch-action:pan-x}#nkPRow::-webkit-scrollbar{display:none}.nkPb{flex:0 0 auto;width:78px;min-height:72px;border:0;border-radius:18px;background:#E3F5E1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 11px system-ui,sans-serif;color:#3d3431;cursor:pointer;position:relative}.nkPb b{font-size:26px;line-height:1;font-weight:400}.nkPb.lk{opacity:.55;background:#EEE}.nkPb.big{width:auto;flex:1;max-width:240px;font-size:14px}#nkPRow.solo{justify-content:center;overflow:visible}.nkPb:active{transform:scale(.96)}#nkPlay .bkHint{margin:4px 2px 0;font-size:12px;opacity:.85}@media(max-height:450px){#nkPlay.game{left:auto;right:12px;transform:none;width:min(38%,300px)}#nkPlay{padding:6px 10px}.nkPb{width:64px;min-height:56px}#nkPlay .bkHint{display:none}}';document.head.appendChild(css)}
const nplEl=document.createElement('div');nplEl.id='nkPlay';nplEl.hidden=true;nplEl.setAttribute('role','dialog');nplEl.setAttribute('aria-label','Play corner');
nplEl.innerHTML='<div class="bkHd"><b id="nkPT">Play corner</b><button type="button" class="b" id="nkPBack">Back</button></div><div id="nkPRow"></div><p class="bkHint" id="nkPH"></p>';
$('#menu').parentElement.appendChild(nplEl);
const nplM=(c,r=.7)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),nplS=new THREE.SphereGeometry(1,16,12),nplB=new THREE.BoxGeometry(1,1,1);
function nplMesh(g,m,x,y,z,sx,sy,sz,p){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);if(p)p.add(o);return o}
/* --- ball --- */
{const g=new THREE.Group();nplMesh(nplS,nplM(0xFF7A7A,.4),0,0,0,.32,.32,.32,g);const t=nplMesh(new THREE.TorusGeometry(1,.12,6,20),nplM(0xFFFFFF,.5),0,0,0,.33,.33,.33,g);t.rotation.y=PI/2;const sh=nplMesh(new THREE.CircleGeometry(1,16),new THREE.MeshBasicMaterial({color:0x6B4A5A,transparent:true,opacity:.25,depthWrite:false}),0,.02,0,.3,.3,.3,NKG);sh.rotation.x=-PI/2;g.visible=sh.visible=false;NKG.add(g);NPL.ball={g,sh,x:0,z:0,y:.32,vx:0,vz:0,vy:0}}
/* --- stars and socks --- */
const nplStarGeo=(()=>{const sh=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.12:.3,a=PI/2+i*PI/5;sh[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false});g.translate(0,0,-.05);return g})();
for(let i=0;i<8;i++){const g=new THREE.Group();const star=new THREE.Mesh(nplStarGeo,new THREE.MeshStandardMaterial({color:0xFFC83D,roughness:.35,emissive:0x8a5a00,emissiveIntensity:.6}));const sock=new THREE.Group();sock.add(nplMesh(new THREE.CylinderGeometry(.14,.14,.5,10),nplM(0xFF9FB8,.9),0,0,0,1,1,1),nplMesh(nplS,nplM(0xFFF3E8,.9),.08,-.28,0,.2,.14,.16),nplMesh(new THREE.TorusGeometry(.14,.04,6,12),nplM(0xFFFFFF,.9),0,.25,0,1,1,1)).rotation.x=PI/2;sock.children[2].rotation.x=PI/2;sock.rotation.set(0,0,.5);g.add(star,sock);g.visible=false;NKG.add(g);NPL.items.push({g,star,sock,on:0,sk:0,vy:0,x:0,y:0,z:0})}
/* --- toys --- */
{const d=new THREE.Group();nplMesh(nplS,nplM(0xFFD93B,.5),0,.32,0,.42,.32,.36,d);nplMesh(nplS,nplM(0xFFD93B,.5),.22,.68,.05,.24,.24,.24,d);nplMesh(nplB,nplM(0xFF9A3D,.5),.46,.64,.05,.16,.06,.14,d);[-.06,.06].forEach(z=>nplMesh(nplS,new THREE.MeshBasicMaterial({color:0x2a2330}),.38,.72,.17*Math.sign(z||1),.03,.03,.03,d));d.visible=false;NKG.add(d);NPL.duck=d}
{const b=new THREE.Group();NPL.blocks=[0xFFD36A,0x9AE59A,0xFFB0C9,0x9FD8FF,0xC9B6F0].map((c,i)=>{const m=nplMesh(nplB,nplM(c,.6),0,.2+i*.42,0,.4,.4,.4,b);m.userData={vy:0,vx:0,fall:0};return m});b.visible=false;NKG.add(b);NPL.bg=b}
{const g=new THREE.Group();nplMesh(nplB,nplM(0xC98A5E,.7),0,.2,0,.55,.4,.45,g);const lid=nplMesh(nplB,nplM(0xE0AE82,.7),0,.46,0,.58,.1,.48,g);const key=nplMesh(new THREE.TorusGeometry(1,.3,6,10),nplM(0xFFD36A,.4),.4,.2,0,.1,.1,.1,g);key.rotation.y=PI/2;g.visible=false;NKG.add(g);NPL.box=g;NPL.boxLid=lid}
/* --- tray --- */
function nplHint(){return NPL.mode==='menu'?'Pick something to play. Toys unlock as you grow closer.':NPL.mode==='ball'?'Tap the floor to kick the ball. Lumi chases it and bumps it back.':NPL.mode==='stars'?'Drag left and right to move Lumi under the stars. Socks are just silly.':''}
function nplRender(){const r=$('#nkPRow'),m=NPL.mode;let h='';r.className='';
 if(m==='menu'){h=NPL_LIST.map(([k,e,l,c])=>{const lk=nmLvl()<c;return '<button type="button" class="nkPb'+(lk?' lk':'')+'" data-k="'+k+'" aria-label="'+l+(lk?', locked until closeness '+c:'')+'"><b>'+(lk?'\u{1F512}':e)+'</b>'+(lk?'?':l)+'</button>'}).join('');$('#nkPT').textContent='Play corner';$('#nkPBack').textContent='Back'}
 else{r.className='solo';const bt={ball:['kick','⚽','Kick it'],duck:['squeak','\u{1F986}','Squeak!'],blocks:['stack','\u{1F9F1}',NPL.tw>=5?'Knock it down':'Stack a block'],music:['wind','\u{1F3B5}','Wind it up']}[m];if(bt)h='<button type="button" class="nkPb big" data-k="'+bt[0]+'"><b>'+bt[1]+'</b>'+bt[2]+'</button>';$('#nkPBack').textContent='Stop'}
 r.innerHTML=h;$('#nkPH').textContent=nplHint()}
function nplCam(z){const sd=innerHeight<450?2.4:0;GL.until=T+1e9;GL.x=NKX+sd;GL.z=1.3;GL.y=.8;GL.zoom=CAM.tZ=z*(innerHeight<450?1.15:1);camT.set(NKX+sd,.8,1.3);CAM.tAz=0;CAM.tEl=.5}
function nplTitle(t){const el=$('#nkPT');if(el.textContent!==t)el.textContent=t}
function nplOpen(){if(NPL.open)return;if(typeof fedClose==='function')fedClose();if(typeof nwClose==='function')nwClose();if(typeof ncClose==='function')ncClose();NPL.open=1;NPL.mode='menu';nplRender();nplEl.hidden=false;nkEl.hidden=true;ntCuddle(1);ntBar.hidden=true;NTH.idle=T+1e6}
function nplClose(){if(!NPL.open)return;nplStop();NPL.open=0;nplEl.hidden=true;if(NK.in)nkEl.hidden=false;NTH.idle=T;ntCuddle(0)}
function nplStop(){const m=NPL.mode;NPL.ball.g.visible=NPL.ball.sh.visible=false;NPL.items.forEach(i=>{i.on=0;i.g.visible=false});NPL.duck.visible=NPL.bg.visible=NPL.box.visible=false;NPL.mode='menu';nplEl.classList.remove('game');NPL.aim=null;if(NPL.open){nplRender();ntCuddle(1);ntBar.hidden=true;NTH.idle=T+1e6}}
$('#nkPBack').onclick=()=>{if(NPL.mode==='menu')nplClose();else nplStop()};
function nplStart(k){const lv=NPL_LIST.find(q=>q[0]===k);if(!lv)return;if(nmLvl()<lv[3]){tag('Unlocks at closeness '+lv[3]);nkSay('Soon! Let\'s get closer first.');return}
 NPL.mode=k;nplEl.classList.toggle('game',k==='ball'||k==='stars');NPL.t0=T;NPL.score=0;NPL.over=0;S.path=[];S.hop=null;const L={x:S.x-NKX,z:S.z};
 if(k==='ball'){ntCuddle(0);nplCam(.5);const b=NPL.ball;b.x=L.x+.8;b.z=L.z+.8;b.y=.8;b.vx=b.vy=b.vz=0;b.g.visible=b.sh.visible=true;NPL.kickT=T+.6;NPL.still=0;NPL.aim=null;NPL.pt=0;nkSay('Ball! Ball!');flash('excited',1.4)}
 else if(k==='stars'){ntCuddle(0);nplCam(.4);NPL.tx=L.x;NPL.nextItem=T+1;nkSay('Stars! I\'ll catch them!');flash('excited',1.4)}
 else if(k==='duck'){NPL.toyN=0;const d=NPL.duck;d.position.set(L.x+1.05,0,L.z+.35);d.rotation.y=-.5;d.scale.setScalar(1);d.visible=true;nkSay('A duck!');flash('surprised',1)}
 else if(k==='blocks'){NPL.tw=0;NPL.bg.position.set(L.x+1.1,0,L.z+.3);NPL.blocks.forEach((m,i)=>{m.visible=false;m.position.set(0,.2+i*.42,0);m.rotation.set(0,0,0);m.userData.fall=0});NPL.bg.visible=true;nkSay('Blocks! Tall ones!')}
 else if(k==='music'){NPL.box.position.set(L.x+1.1,0,L.z+.3);NPL.box.visible=true;NPL.pt=0;nkSay('A music box!');flash('happy',1)}
 nplRender()}
const NPL_TUNE=[523,587,659,784,659,587,523,392,440,523,659,523];
function nplAct(k){const L={x:S.x-NKX,z:S.z};
 if(k==='kick'){const b=NPL.ball,a=Math.random()*PI*2;b.vx=Math.cos(a)*4.5;b.vz=Math.sin(a)*4.5;b.vy=3;NPL.rally=(NPL.rally||0)+1}
 else if(k==='squeak'){NPL.toyN++;const d=NPL.duck;d.scale.set(1.25,.7,1.25);NPL.dk=T;tone(1100,1500,.09,'square',.05);tone(1500,1100,.09,'square',.04,.1);flash(NPL.toyN%2?'giggle':'happy',1);kick(.3);spawnBurst('sparkle',new THREE.Vector3(NKX+d.position.x,1.1,d.position.z),0xFFE066,{n:3,size:.2});
  nkSay(['Squeak!','Squeeee!','Again!','Quack? Squeak!'][NPL.toyN%4]);nmFirst('duck','playing with the duck');if(NPL.toyN===6){nkSay('The duck is my best friend!');spawnBurst('heart',new THREE.Vector3(S.x,1.5,S.z),0xFFFFFF,{n:5,size:.3});NM.joy=Math.min(1,NM.joy+.15)}}
 else if(k==='stack'){if(NPL.tw>=5){NPL.blocks.forEach((m,i)=>{m.userData.fall=1;m.userData.vy=1.5+Math.random()*2;m.userData.vx=(Math.random()-.5)*3});flash('giggle',1.8);nkSay('Whoa! Boing boing!');tone(300,120,.3,'triangle',.06);NPL.tw=6;NPL.rt=T}
  else{const m=NPL.blocks[NPL.tw];m.visible=true;NPL.tw++;hopSmall();tone(400+NPL.tw*60,420+NPL.tw*60,.1,'triangle',.05);nmFirst('blocks','stacking blocks');if(NPL.tw===5){nkSay('So tall! Can I push it?');flash('surprised',1.4)}else nkSay(['One!','Two!','Three!','Four!'][NPL.tw-1]||'')}
  if(NPL.tw===5||NPL.tw===6)nplRender()}
 else if(k==='wind'){NPL.pt=T;NPL.pn=0;nmFirst('music','a music box');NPL.boxLid.rotation.x=-.9;nkSay('La la la...');flash('happy',2)}
 if(NPL.open)nplHintUp()}
function nplHintUp(){}
$('#nkPRow').addEventListener('click',e=>{const b=e.target.closest('.nkPb');if(!b)return;const k=b.dataset.k;if(NPL.mode==='menu')nplStart(k);else nplAct(k);if(k==='stack')nplRender()});
const _nkAtNp=nkAt;nkAt=function(id,q){if(id==='play'){nplOpen();return}return _nkAtNp(id,q)};
for(const s of NK_ST)if(s.id==='play')s.h='Ball, falling stars and a toy chest.';
/* --- pointer on the floor during the ball and star games --- */
const nplRay=new THREE.Raycaster(),nplV=new THREE.Vector2(),nplPl=new THREE.Plane(new THREE.Vector3(0,1,0),0),nplP=new THREE.Vector3();
function nplFloor(e){const r=cv.getBoundingClientRect();nplV.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);nplRay.setFromCamera(nplV,cam);return nplRay.ray.intersectPlane(nplPl,nplP)?{x:nplP.x-NKX,z:nplP.z}:null}
let nplDown=0;const nplOn=()=>NK.in&&NPL.open&&(NPL.mode==='ball'||NPL.mode==='stars');
['pointerdown','pointermove'].forEach(t=>window.addEventListener(t,e=>{if(!nplOn()||e.target!==cv)return;if(t==='pointermove'&&!nplDown)return;e.stopImmediatePropagation();e.preventDefault();const p=nplFloor(e);if(!p)return;
 if(t==='pointerdown')nplDown=1;
 if(NPL.mode==='stars')NPL.tx=clamp(p.x,-2.6,2.6);
 else if(t==='pointerdown'){const b=NPL.ball,dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz)||1,sp=Math.min(8,3+d*1.4);b.vx=dx/d*sp;b.vz=dz/d*sp;b.vy=2.8;NPL.aim=p;NPL.rally=(NPL.rally||0)+1;spawnBurst('sparkle',new THREE.Vector3(NKX+b.x,.5,b.z),0xFFFFFF,{n:2,size:.2});tone(500,700,.06,'sine',.04)}},true));
['pointerup','pointercancel'].forEach(t=>window.addEventListener(t,e=>{nplDown=0},true));
/* --- per frame --- */
const _santaNP=santaStep;santaStep=function(dt){_santaNP(dt);
 if(!NK.in){if(NPL.open){NPL.open=0;nplEl.hidden=true;nplStop()}return}
 if(!NPL.open||NPL.mode==='menu')return;NK.nextWhim=Math.max(NK.nextWhim,T+4);const m=NPL.mode,L={x:S.x-NKX,z:S.z};S.path=[];
 const moveTo=(tx,tz,sp)=>{const dx=tx-L.x,dz=tz-L.z,d=Math.hypot(dx,dz);if(d>.05){const st=Math.min(d,sp*dt);S.x+=dx/d*st;S.z+=dz/d*st;if(!RM)lumi.position.y+=Math.abs(Math.sin(T*11))*.1;return true}return false};
 if(m==='ball'){const b=NPL.ball;b.vy-=14*dt;b.y+=b.vy*dt;if(b.y<.32){b.y=.32;b.vy=Math.abs(b.vy)>1.5?-b.vy*.55:0}if(b.y<.34){const f=Math.exp(-1.3*dt);b.vx*=f;b.vz*=f}b.x+=b.vx*dt;b.z+=b.vz*dt;
  const r=Math.hypot(b.x,b.z),R=4.3;if(r>R){const nx=b.x/r,nz=b.z/r,dot=b.vx*nx+b.vz*nz;if(dot>0){b.vx-=1.7*dot*nx;b.vz-=1.7*dot*nz}b.x=nx*R;b.z=nz*R}
  b.g.position.set(b.x,b.y,b.z);b.g.rotation.x+=b.vz*dt*2;b.g.rotation.z-=b.vx*dt*2;b.sh.position.set(b.x,.02,b.z);const sc=.3*(1-(b.y-.32)*.12);b.sh.scale.set(sc,sc,sc);
  const sp=Math.hypot(b.vx,b.vz),d=Math.hypot(b.x-L.x,b.z-L.z);const tx=b.x-(b.x-L.x)/(d||1)*.6,tz=b.z-(b.z-L.z)/(d||1)*.6;
  if(d>.95)moveTo(tx,tz,RM?2.4:3.6);
  else if(T>NPL.kickT&&sp<2.2){const a=NPL.aim?Math.atan2(NPL.aim.z-b.z,NPL.aim.x-b.x):Math.random()*PI*2;b.vx=Math.cos(a)*5;b.vz=Math.sin(a)*5;b.vy=3.2;NPL.kickT=T+.8;NPL.rally=(NPL.rally||0)+1;kick(.4);flash('excited',.7);if(Math.random()<.4)nkSay(['Boing!','Got it!','Again!','Wheee!'][Math.floor(Math.random()*4)]);nmFirst('ball','playing ball')}
  const rl=NPL.rally||0;if(rl>SV.nk.pl.rb){SV.nk.pl.rb=rl}nplTitle('Ball · bumps '+rl);NM.play=Math.max(0,NM.play-dt*.02);NM.joy=Math.min(1,NM.joy+dt*.01)}
 else if(m==='stars'){const el=T-NPL.t0,left=Math.max(0,30-el);S.z+=(1.4-S.z)*Math.min(1,dt*4);moveTo(NPL.tx,L.z>1.6||L.z<1.2?1.4:L.z,6);S.x=clamp(S.x,NKX-2.7,NKX+2.7);
  if(left>0&&T>NPL.nextItem){NPL.nextItem=T+.55+Math.random()*.55;const it=NPL.items.find(q=>!q.on);if(it){it.on=1;it.sk=Math.random()<.28?1:0;it.x=(Math.random()*2-1)*2.5;it.y=5;it.z=1.4;it.vy=-(2.2+Math.random()*1.2+el*.03);it.star.visible=!it.sk;it.sock.visible=!!it.sk;it.g.visible=true}}
  NPL.items.forEach(it=>{if(!it.on)return;it.y+=it.vy*dt;it.g.position.set(it.x,it.y,it.z);it.g.rotation.z+=dt*(it.sk?3:1.5);it.g.rotation.y+=dt;
   if(it.y<1.6&&it.y>.3&&Math.abs(it.x-L.x)<.8){it.on=0;it.g.visible=false;if(it.sk){flash('surprised',.8);kick(.4);nkSay(['A sock!','Boing!','Not a star!'][Math.floor(Math.random()*3)]);tone(250,160,.2,'triangle',.05)}else{NPL.score++;spawnBurst('sparkle',new THREE.Vector3(S.x,1.5,S.z),0xFFE066,{n:5,size:.28});tone(700+NPL.score*20,1100,.1,'sine',.05);flash('happy',.6);kick(.25)}}
   else if(it.y<.15){it.on=0;it.g.visible=false;spawnBurst('sparkle',new THREE.Vector3(NKX+it.x,.3,it.z),it.sk?0xFF9FB8:0xFFE066,{n:2,size:.18})}});
  nplTitle('Stars · '+Math.ceil(left)+'s · ⭐ '+NPL.score);
  if(left<=0&&!NPL.over&&!NPL.items.some(q=>q.on&&q.y>1)){NPL.over=1;const n=NPL.score,best=n>SV.nk.pl.sb;if(best)SV.nk.pl.sb=n;save();nmFirst('stars','catching stars');NM.joy=Math.min(1,NM.joy+.2);NM.play=Math.max(0,NM.play-.3);spawnBurst('heart',new THREE.Vector3(S.x,1.6,S.z),0xFFFFFF,{n:6,size:.3});flash('happy',2.4);setPose('cheerUp',1.6);hopSmall();
   const msg=n===0?'No stars, but that was fun!':n+' stars!'+(best&&n>1?' A new best!':'');nkSay(msg,3);tag(msg);setTimeout(()=>{if(NPL.mode==='stars')nplStop()},2600)}}
 else if(m==='duck'){const d=NPL.duck;const k=Math.min(1,(T-(NPL.dk||0))/.25);d.scale.set(1+.25*(1-k),1-.3*(1-k),1+.25*(1-k))}
 else if(m==='blocks'){NPL.blocks.forEach(b=>{const u=b.userData;if(u.fall){u.vy-=12*dt;b.position.y+=u.vy*dt;b.position.x+=u.vx*dt;b.rotation.z+=u.vx*dt*2;if(b.position.y<.2){b.position.y=.2;u.vy=Math.abs(u.vy)>1?-u.vy*.4:0;u.vx*=.9}}});
  if(NPL.rt&&T-NPL.rt>2.6){NPL.rt=0;NPL.tw=0;NPL.blocks.forEach((b,i)=>{b.visible=false;b.position.set(0,.2+i*.42,0);b.rotation.set(0,0,0);b.userData.fall=0});nplRender()}}
 else if(m==='music'){if(NPL.pt){const e=T-NPL.pt,n=Math.floor(e/.6);if(n>NPL.pn&&n<NPL_TUNE.length+1){NPL.pn=n;const f=NPL_TUNE[n-1];tone(f,f,.5,'sine',.045);spawnBurst('sparkle',new THREE.Vector3(NKX+NPL.box.position.x,1.1+Math.random()*.5,NPL.box.position.z),0xFFE066,{n:2,size:.22});if(!RM)hopSmall();if(n%4===0)setPose('cheerUp',.9)}
   if(e>NPL_TUNE.length*.6+.8){NPL.pt=0;NPL.boxLid.rotation.x=0;nkSay('Again, again!');NM.joy=Math.min(1,NM.joy+.1)}}}};
window.playDebug={NPL,start:nplStart,act:nplAct,open:nplOpen,close:nplClose,stop:nplStop};
