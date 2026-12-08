/* ================= N0: Lumi's Nook (companion space, first slice) =================
   A small cutaway room: a cream wall arc, a round rug, and six corners (bed, wardrobe and mirror, kitchen, bath, play, window seat).
   Reached from a little round door on the Home island or from the World Map. This first slice has the room, walking, Lumi's small
   idle life, feet (visible only here) and one outfit shell (a striped jumper) to prove the idea. Touch, feeding, care and games
   come in the next steps. Design: design/lumi-nook-design.md. Soft rules: nothing can fail, reduced motion keeps things still,
   everything is drawn in code, nothing is saved except a visit count and the outfit. */
const NKX=-440,NKR=7.4;
SV.nk=(function(){const r=RAW_SAVE.nk&&typeof RAW_SAVE.nk==='object'?RAW_SAVE.nk:{};
 return{v:Number.isInteger(r.v)&&r.v>=0&&r.v<1e6?r.v:0,jm:r.jm?1:0,cl:r.cl,fs:r.fs}})();
const NK={in:false,busy:false,sel:'rug',nextWhim:0,whimN:0,feet:null,shell:null,stations:{},lp:new THREE.Vector3(),walk:0,ph:0,hid:false};
const NKG=new THREE.Group();NKG.position.x=NKX;NKG.visible=false;scene.add(NKG);
const nkM=(g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,p=NKG)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o};
const nkSph=new THREE.SphereGeometry(1,16,12),nkBox=new THREE.BoxGeometry(1,1,1),nkCyl=new THREE.CylinderGeometry(1,1,1,20);
const nkEm=(c,i=.7)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,emissive:c,emissiveIntensity:i});
/* --- the room shell --- */
{const wallM=new THREE.MeshStandardMaterial({color:0xFFF0E4,roughness:.95,side:THREE.DoubleSide});
 const a0=PI-2.2,al=4.4;
 nkM(new THREE.CylinderGeometry(NKR,NKR,4.6,56,1,true,a0,al),wallM,0,2.3,0);
 nkM(new THREE.CylinderGeometry(NKR-.02,NKR-.02,.34,56,1,true,a0,al),new THREE.MeshStandardMaterial({color:0xE9C9B4,roughness:.9,side:THREE.DoubleSide}),0,.17,0);
 const fl=nkM(new THREE.CircleGeometry(NKR+.6,56),mat(0xF3D9C2,.95),0,0,0);fl.rotation.x=-PI/2;
 const fr=nkM(new THREE.TorusGeometry(NKR+.6,.22,8,56),mat(0xE9C9B4,.9),0,-.02,0);fr.rotation.x=PI/2;
 const rug=nkM(new THREE.CircleGeometry(2.5,40),mat(0xFFB8C9,.95),0,.02,0);rug.rotation.x=-PI/2;
 const rug2=nkM(new THREE.CircleGeometry(1.7,40),mat(0xFFE6EE,.95),0,.025,0);rug2.rotation.x=-PI/2;
 const rug3=nkM(new THREE.RingGeometry(2.55,2.7,40),mat(0xFFFFFF,.95),0,.026,0);rug3.rotation.x=-PI/2;
 const dome=new THREE.Mesh(new THREE.SphereGeometry(48,20,14),new THREE.MeshBasicMaterial({color:0xFFE3D2,side:THREE.BackSide,fog:false}));dome.position.y=6;NKG.add(dome);
 /* the round window on the back wall, with a soft sky and a sun glow */
 const wz=-NKR+.06;nkM(new THREE.TorusGeometry(1.2,.16,10,32),mat(0xFFFFFF,.8),0,2.8,wz+.02);
 const sky=nkM(new THREE.CircleGeometry(1.2,32),new THREE.MeshBasicMaterial({color:0xBFE6FF,fog:false}),0,2.8,wz+.01);NK.sky=sky;
 const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFF0B0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));sun.scale.set(1.8,1.8,1);sun.position.set(.45,3.1,wz+.05);NKG.add(sun);NK.sun=sun;
 nkM(nkBox,mat(0xFFFFFF,.8),0,1.55,wz+.18,2.8,.12,.4);
 /* a soft round light bulb for the room (pure glow sprite, no real light) */
 const lamp=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFE2B0,transparent:true,opacity:.12,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));lamp.scale.set(9,9,1);lamp.position.set(0,4.2,0);NKG.add(lamp)}
/* --- stations --- */
const NK_ST=[
 {id:'bed',n:'Bed',a:PI-1.75,h:'A cloud bed for naps. Sleeping and waking come in a later step.'},
 {id:'mirror',n:'Mirror',a:PI-1.05,h:'The wardrobe and mirror. Try the striped jumper!'},
 {id:'kitchen',n:'Kitchen',a:PI-.35,h:'Snacks and treats are coming. Lumi is already curious.'},
 {id:'bath',n:'Bath',a:PI+.35,h:'Bubbles are on the way.'},
 {id:'play',n:'Play',a:PI+1.05,h:'Toys, a ball and games are coming.'},
 {id:'window',n:'Window',a:PI+1.75,h:'A cosy window seat. The tree corner will live here in December.'}];
const NKR_S=5.4;
NK_ST.forEach(s=>{s.x=NKR_S*Math.sin(s.a);s.z=NKR_S*Math.cos(s.a);s.g=new THREE.Group();s.g.position.set(s.x,0,s.z);s.g.rotation.y=s.a+PI;NKG.add(s.g);
 s.sx=(NKR_S-2.5)*Math.sin(s.a);s.sz=(NKR_S-2.5)*Math.cos(s.a);NK.stations[s.id]=s});
{const P=s=>NK.stations[s].g;
 /* bed: frame, mattress, pillow, blanket, headboard with a moon */
 let g=P('bed');nkM(nkBox,mat(0xE7B8A0,.9),0,.3,0,2.3,.5,1.6,g);nkM(nkBox,mat(0xFFFFFF,.9),0,.66,0,2.1,.26,1.45,g);
 nkM(nkSph,mat(0xFFF6EE,.95),0,.92,-.5,.62,.2,.42,g);nkM(nkBox,mat(0xC9B6F0,.95),0,.84,.25,2.14,.2,1.0,g);
 nkM(nkBox,mat(0xE7B8A0,.9),0,1.0,-.82,2.3,1.5,.16,g);nkM(nkSph,nkEm(0xFFE08A,.5),.0,1.4,-.72,.22,.22,.05,g);
 /* wardrobe + standing mirror */
 g=P('mirror');nkM(nkBox,mat(0xC9B6F0,.9),0,1.35,-.1,1.7,2.7,.9,g);nkM(nkBox,mat(0xB9A3E6,.9),-.42,1.35,.37,.8,2.4,.04,g);nkM(nkBox,mat(0xB9A3E6,.9),.42,1.35,.37,.8,2.4,.04,g);
 nkM(nkSph,mat(0xFFE08A,.4),-.08,1.35,.42,.07,.07,.07,g);nkM(nkSph,mat(0xFFE08A,.4),.08,1.35,.42,.07,.07,.07,g);
 {const mg=new THREE.Group();mg.position.set(1.7,1.35,.1);g.add(mg);nkM(new THREE.TorusGeometry(.62,.07,8,28),mat(0xFFFFFF,.7),0,0,0,1,1.45,1,mg);const m=nkM(new THREE.CircleGeometry(.62,28),new THREE.MeshStandardMaterial({color:0xDDF1FF,roughness:.08,metalness:.5}),0,0,.01,1,1.45,1,mg);NK.mirror=m;mg.rotation.y=-.35;nkM(nkBox,mat(0xFFFFFF,.8),0,-1.05,0,.12,.3,.12,mg);nkM(nkBox,mat(0xFFFFFF,.8),0,-1.2,0,.7,.07,.4,mg)}
 /* kitchen: table, bowl of fruit, treat jar, fridge cloud */
 g=P('kitchen');nkM(nkBox,mat(0xF6E2C8,.9),0,.8,0,2.0,.14,1.1,g);[[-.85,-.4],[.85,-.4],[-.85,.4],[.85,.4]].forEach(p=>nkM(nkCyl,mat(0xE0C09E,.9),p[0],.4,p[1],.09,.8,.09,g));
 nkM(nkSph,mat(0xFFFFFF,.8),-.5,.97,.1,.38,.2,.38,g);[[0xFF6F6F,-.58,1.1,.05],[0xFFD36A,-.4,1.1,.18],[0x9AE59A,-.46,1.2,.1]].forEach(f=>nkM(nkSph,mat(f[0],.6),f[1],f[2],f[3],.13,.13,.13,g));
 nkM(nkCyl,new THREE.MeshStandardMaterial({color:0xDFF3FF,roughness:.15,transparent:true,opacity:.7}),.55,1.06,.1,.28,.34,.28,g);nkM(nkSph,mat(0xFFB36B,.6),.55,1.14,.1,.2,.2,.2,g);
 nkM(nkBox,mat(0xCDEFE0,.9),-1.55,1.1,-.3,1.0,2.2,.9,g);nkM(nkBox,mat(0xA9DCC8,.9),-1.55,1.4,.16,.84,.05,.04,g);nkM(nkSph,mat(0xFFFFFF,.8),-1.4,1.55,.2,.06,.14,.06,g);
 /* bath: round tub, water, rim, bubbles, a duck */
 g=P('bath');nkM(new THREE.CylinderGeometry(1,.85,1,28,1,true),new THREE.MeshStandardMaterial({color:0xFFFFFF,roughness:.6,side:THREE.DoubleSide}),0,.5,0,1.05,.8,1.05,g);
 nkM(new THREE.TorusGeometry(1.05,.1,8,32),mat(0xFFFFFF,.6),0,.9,0,1,1,1,g).rotation.x=PI/2;
 {const w=nkM(new THREE.CircleGeometry(.95,28),new THREE.MeshStandardMaterial({color:0xA9DCFF,roughness:.2,transparent:true,opacity:.85}),0,.68,0,1,1,1,g);w.rotation.x=-PI/2}
 [[-.3,.76,.1,.22],[.25,.78,-.25,.18],[.1,.82,.3,.15],[.4,.74,.25,.12]].forEach(b=>nkM(nkSph,new THREE.MeshStandardMaterial({color:0xFFFFFF,roughness:.3,transparent:true,opacity:.85}),b[0],b[1],b[2],b[3],b[3],b[3],g));
 nkM(nkSph,mat(0xFFE07A,.6),-.1,.85,-.15,.18,.15,.2,g);nkM(nkSph,mat(0xFFB36B,.6),-.1,.97,-.1,.1,.09,.1,g);
 nkM(nkBox,mat(0xFFFFFF,.8),1.35,1.3,-.2,.5,.8,.06,g);nkM(nkBox,mat(0xFFB8C9,.9),1.35,1.1,-.16,.44,.5,.04,g);
 /* play corner: toy chest, ball, blocks */
 g=P('play');nkM(nkBox,mat(0x9FD8FF,.9),0,.45,0,1.5,.9,.9,g);nkM(nkBox,mat(0x82C7F5,.9),0,.95,0,1.56,.14,.96,g);nkM(nkSph,nkEm(0xFFFFFF,.05),0,.9,.55,.001,.001,.001,g);
 nkM(nkSph,mat(0xFF7A7A,.5),1.35,.35,.7,.35,.35,.35,g);nkM(new THREE.TorusGeometry(.35,.04,6,20),mat(0xFFFFFF,.5),1.35,.35,.7,1,1,1,g).rotation.y=PI/2;
 [[0xFFD36A,-1.1,.2,.6],[0x9AE59A,-.75,.2,.75],[0xFFB0C9,-.95,.6,.65]].forEach(b=>nkM(nkBox,mat(b[0],.7),b[1],b[2],b[3],.4,.4,.4,g));
 /* window seat: cushioned bench, plant, shelf */
 g=P('window');nkM(nkBox,mat(0xE7B8A0,.9),0,.35,0,2.2,.7,.9,g);nkM(nkBox,mat(0xFFD6E2,.95),0,.8,.05,2.0,.18,.8,g);nkM(nkSph,mat(0xC9F0DA,.95),-.6,1.0,0,.34,.2,.3,g);
 nkM(nkCyl,mat(0xFFB36B,.85),.85,1.0,-.1,.2,.28,.2,g);nkM(nkSph,mat(0x7FD08A,.8),.85,1.35,-.1,.3,.34,.3,g);nkM(nkSph,mat(0x9AE59A,.8),.98,1.5,-.05,.18,.2,.18,g)}
NK_ST.forEach(s=>obst.push({x:NKX+s.x,z:s.z,r:1.0,h:2,loc:'nook'}));
/* --- feet and the jumper shell (Lumi only shows them in the Nook) --- */
{const ol=new THREE.MeshBasicMaterial({color:0xC99A86,side:THREE.BackSide});
 NK.feet=[-1,1].map(sd=>{const g=new THREE.Group(),f=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),bodyMat);f.scale.set(.27,.15,.36);const o=new THREE.Mesh(f.geometry,ol);o.scale.setScalar(1.12);f.add(o);g.add(f);g.position.set(sd*.46,-.97,.22);g.visible=false;tiltG.add(g);return{g,sd}});
 const cv2=document.createElement('canvas');cv2.width=8;cv2.height=64;const c2=cv2.getContext('2d');for(let i=0;i<8;i++){c2.fillStyle=i%2?'#FFF3E8':'#FF9FB8';c2.fillRect(0,i*8,8,8)}
 const tx=new THREE.CanvasTexture(cv2);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(1,1);
 const src=bg,pos=src.attributes.position,nor=src.attributes.normal,idx=src.index?src.index.array:null,keep=[];
 const cut=-.4;if(idx){for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2];if((pos.getY(a)+pos.getY(b)+pos.getY(c))/3<cut&&pos.getY(a)<cut+.25&&pos.getY(b)<cut+.25&&pos.getY(c)<cut+.25)keep.push(a,b,c)}}
 const sg=new THREE.BufferGeometry(),pp=new Float32Array(pos.count*3),uv=new Float32Array(pos.count*2);
 for(let i=0;i<pos.count;i++){const k=.05;pp[i*3]=pos.getX(i)+nor.getX(i)*k;pp[i*3+1]=pos.getY(i)+nor.getY(i)*k;pp[i*3+2]=pos.getZ(i)+nor.getZ(i)*k;uv[i*2]=Math.atan2(pos.getX(i),pos.getZ(i))/(PI*2)+.5;uv[i*2+1]=pos.getY(i)*3.2}
 sg.setAttribute('position',new THREE.BufferAttribute(pp,3));sg.setAttribute('uv',new THREE.BufferAttribute(uv,2));sg.setAttribute('normal',nor.clone());sg.setIndex(keep);
 const sh=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({map:tx,roughness:.95,side:THREE.DoubleSide}));sh.visible=false;sh.renderOrder=1;tiltG.add(sh);
 const hem=new THREE.Mesh(new THREE.TorusGeometry(1,.05,8,40),mat(0xFFF3E8,.95));hem.rotation.x=PI/2;hem.scale.set(1.15,.88,1);hem.position.y=-.4;hem.visible=false;tiltG.add(hem);
 NK.shell={sh,hem}}
function nkWear(on){SV.nk.jm=on?1:0;if(NK.shell){NK.shell.sh.visible=!!on&&NK.in;NK.shell.hem.visible=!!on&&NK.in}save()}
/* --- the "door" on the Home island --- */
const NK_DOOR={x:-8.4,z:-1.0};
{const g=new THREE.Group();g.position.set(NK_DOOR.x,0,NK_DOOR.z);g.rotation.y=PI/2;island.add(g);
 const mound=new THREE.Mesh(nkSph,mat(0xBFE8A8,.9));mound.scale.set(1.5,1.1,1.5);mound.position.y=.1;g.add(mound);
 const door=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.12,22),mat(0xFFB8C9,.8));door.rotation.x=PI/2;door.scale.set(1,1,1.25);door.position.set(0,.62,1.32);g.add(door);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.64,.07,8,22),mat(0xFFFFFF,.7));ring.scale.set(1,1.25,1);ring.position.set(0,.62,1.36);g.add(ring);
 const kn=new THREE.Mesh(nkSph,nkEm(0xFFE08A,.5));kn.scale.set(.07,.07,.07);kn.position.set(.3,.55,1.42);g.add(kn);
 [[-.9,0xFFD36A],[.85,0xFF9FB8]].forEach(f=>{const s=new THREE.Mesh(nkSph,mat(f[1],.6));s.scale.set(.14,.14,.14);s.position.set(f[0],.05,1.1);g.add(s)});
 obst.push({x:NK_DOOR.x,z:NK_DOOR.z,r:1.25})}
/* --- panel --- */
const nkEl=document.createElement('div');nkEl.id='nkd';nkEl.hidden=true;nkEl.setAttribute('role','dialog');nkEl.setAttribute('aria-label',"Lumi's Nook");
nkEl.innerHTML='<div class="bkHd"><b id="nkT">'+"Lumi's Nook"+'</b><button type="button" class="b" id="nkHide" aria-expanded="true" aria-label="Hide or show the panel">Hide</button><button type="button" class="b" id="nkWorlds">Worlds</button><button type="button" class="b" id="nkLeave" aria-label="Leave the Nook">Leave</button></div><div class="bkRow" id="nkTools">'+NK_ST.map(s=>'<button type="button" class="b bkN" data-k="'+s.id+'">'+s.n+'</button>').join('')+'</div><p class="bkHint" id="nkH"></p>';
$('#menu').parentElement.appendChild(nkEl);
{const css=document.createElement('style');let t='';(dwCss.textContent.match(/[^}]*#dwd[^}]*}/g)||[]).forEach(r=>{if(!/body\./.test(r))t+=r.replace(/#dwd/g,'#nkd')});
 t+='body.nook #mm,body.nook #bFest,body.nook #bKing,body.nook #bTour{display:none}body.nook #dsChip,body.nook #feChip{right:auto;left:12px}body.nook #dsChip{top:calc(150px + var(--sat))}body.nook #feChip{top:calc(196px + var(--sat))}@media(max-height:450px){body.nook #dsChip,body.nook #feChip{display:none}}body.nook:has(#nkd.min) #dsChip,body.nook:has(#nkd.min) #feChip{display:flex}';
 css.textContent=t;document.head.appendChild(css)}
const nkZoom=()=>innerWidth<innerHeight*.8?.72:innerHeight<450?.55:.7;
function nkCam(){GL.until=T+1e9;GL.x=NKX;GL.z=2.6;GL.y=1.0;GL.zoom=CAM.tZ=nkZoom();camT.set(NKX,1.0,2.6);CAM.tAz=0;CAM.tEl=.55}
/* --- enter / leave --- */
function nkGate(){if(NK.in||NK.busy)return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 tag("Stepping into Lumi's Nook...");NK.busy=true;bkFadeDo(()=>{NK.busy=false;nkEnter()})}
function nkEnter(){wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='nook';S.x=NKX;S.z=3.4;NK.in=true;NKG.visible=true;document.body.classList.add('nook');nkCam();CR.next=T+9999;festUI();
 nkEl.hidden=false;nkEl.classList.toggle('min',innerHeight<450);$('#nkHide').textContent=innerHeight<450?'Show':'Hide';nkHint('rug');NK.nextWhim=T+(RM?9:6);NK.whimN=0;
 NK.feet.forEach(f=>f.g.visible=true);if(SV.nk.jm)nkWear(1);flash('happy',1.6);setPose('cheerUp',1.2);hopSmall();card("Lumi's Nook",RM?1.2:2);SV.nk.v++;save();if(typeof wmSeen==='function')wmSeen('nook')}
function nkLeave(cb){if(!NK.in||NK.busy)return;NK.busy=true;bkFadeDo(()=>{NK.busy=false;nkExit();cb&&cb()})}
function nkExit(){NK.in=false;NKG.visible=false;NK.feet.forEach(f=>f.g.visible=false);NK.shell.sh.visible=false;NK.shell.hem.visible=false;S.hop=null;S.path=[];S.loc='home';S.x=NK_DOOR.x+2.1;S.z=NK_DOOR.z;document.body.classList.remove('nook');GL.until=0;CAM.tAz=0;CAM.tEl=.82;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;nkEl.hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelNK=travel;travel=function(to,cb){if(S.loc==='nook'){nkLeave(()=>_travelNK(to,cb));return}return _travelNK(to,cb)};
const _festUINK=festUI;festUI=function(){_festUINK();if(S.loc==='nook'){$('#verbs').hidden=true;$('#top h1').textContent="Lumi's Nook"}};
const _blockedNK=blocked;blocked=function(x,z){if(S.loc!=='nook')return _blockedNK(x,z);for(let k=0;k<2;k++)for(const o of obst){if(o.loc!=='nook')continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+.5*S.sc;if(d<m){const kk=d>1e-3?m/d:1;x=o.x+(d>1e-3?dx*kk:m);z=o.z+(d>1e-3?dz*kk:0)}}
 const dx=x-NKX,d=Math.hypot(dx,z),lim=NKR-1.0;if(d>lim){x=NKX+dx*lim/d;z=z*lim/d}return[x,z]};
/* --- little life: stations, hints, whims (the real mind arrives in N1) --- */
function nkHint(k){const s=NK_ST.find(q=>q.id===k);NK.sel=k;$('#nkH').textContent=s?s.h:'Tap the floor to walk. Tap a corner to visit it.';nkEl.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))}
function nkGo(id,quiet){const s=NK.stations[id];if(!s)return;nkHint(id);goFor('nook',NKX+s.sx,s.sz,()=>{lumi.rotation.y=0;nkAt(id,quiet)})}
function nkAt(id,quiet){if(id==='bed'){flash('sleepy',2.2);tag('Yawn... soft and cosy')}else if(id==='mirror'){flash('happy',1.8);setPose('cheeks',1.2);tag(SV.nk.jm?'Looking good!':'Try the striped jumper')}else if(id==='kitchen'){flash('surprised',1.2);tag('Mmm, something smells good...')}
 else if(id==='bath'){flash('shy',1.6);tag('Not yet... bubbles later')}else if(id==='play'){flash('excited',1.6);setPose('cheer',1.2);hopSmall();tag('Toys are coming soon')}else if(id==='window'){flash('calm',2.4);tag('The sky looks nice today')}
 if(id==='mirror'&&!quiet)nkMirrorBtn()}
function nkMirrorBtn(){if($('#nkJm'))return;const b=document.createElement('button');b.type='button';b.className='b bkN';b.id='nkJm';b.setAttribute('aria-pressed',!!SV.nk.jm);b.textContent=SV.nk.jm?'Take off jumper':'Try jumper';b.onclick=()=>{const on=!SV.nk.jm;nkWear(on);b.textContent=on?'Take off jumper':'Try jumper';b.setAttribute('aria-pressed',on);if(on){flash('happy',1.8);setPose('cheeks',1.4);hopSmall();spawnBurst('heart',new THREE.Vector3(lumi.position.x,lumi.position.y+1.2,lumi.position.z),0xFFFFFF,{n:5,size:.3});tag('Cosy!');if(sfx.plink)sfx.plink()}else tag('Back to bare Lumi')};$('#nkTools').appendChild(b)}
nkEl.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>nkGo(b.dataset.k));
$('#nkLeave').onclick=()=>nkLeave();$('#nkWorlds').onclick=()=>{if(typeof wmOpen==='function')wmOpen()};
$('#nkHide').onclick=()=>{const m=nkEl.classList.toggle('min');$('#nkHide').textContent=m?'Show':'Hide';$('#nkHide').setAttribute('aria-expanded',!m)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&NK.in&&!NK.busy&&!S.menu&&(typeof TOUR==='undefined'||!TOUR.on)&&(typeof wmEl==='undefined'||wmEl.hidden))nkLeave()});
const _fTnk=fTargets;fTargets=function(){const o=_fTnk();
 if(S.loc==='home')o.push({p:new THREE.Vector3(NK_DOOR.x,1.0,NK_DOOR.z),loc:'home',nm:"Go into Lumi's Nook",sz:1.7,fn:()=>goFor('home',NK_DOOR.x+2.2,NK_DOOR.z,nkGate)});
 if(NK.in)NK_ST.forEach(s=>o.push({p:new THREE.Vector3(NKX+s.x,1.3,s.z),loc:'nook',nm:s.n,sz:1.8,fn:()=>nkGo(s.id)}));return o};
/* the whim of the moment: five tiny things, picked at random without repeating (the real mind arrives in N1) */
const NK_WH=[
 ()=>{flash('sleepy',2.2);tag('Yawn...')},
 ()=>{flash('curious',2);const s=NK_ST[Math.floor(Math.random()*NK_ST.length)];lumi.rotation.y=Math.atan2(s.x*.3,2)},
 ()=>{setPose('cheerUp',1.4);flash('happy',1.6);hopSmall()},
 ()=>{setPose('wave',1.4);flash('wink',1.4)},
 ()=>{const s=NK_ST[Math.floor(Math.random()*NK_ST.length)];nkGo(s.id,true)}];
/* --- per frame: feet swing, shell follows, whims --- */
const _santaNK=santaStep;santaStep=function(dt){_santaNK(dt);if(!NK.in)return;
 const mv=Math.hypot(lumi.position.x-NK.lp.x,lumi.position.z-NK.lp.z)/Math.max(dt,.001);NK.lp.copy(lumi.position);
 const w=Math.min(1,mv/2.2);NK.walk+=(w-NK.walk)*Math.min(1,dt*8);NK.ph+=dt*(6+mv*2)*(RM?.5:1);
 NK.feet.forEach(f=>{const s=Math.sin(NK.ph+(f.sd>0?PI:0));f.g.position.z=.22+s*.16*NK.walk;f.g.position.y=-.97+Math.max(0,s)*.1*NK.walk;f.g.rotation.x=-s*.25*NK.walk});
 NK.sun&&(NK.sun.material.opacity=RM?.6:.55+Math.sin(T*.6)*.08);
 if(!S.path.length&&!S.hop&&!S.asleep&&T>NK.nextWhim&&!NK.busy&&(typeof NTH==='undefined'||(!NTH.on&&!NTH.cuddle))){NK.nextWhim=T+(RM?12:7)+Math.random()*7;if(typeof nmWhim==='function')nmWhim();else{const i=NK.whimN++%NK_WH.length;NK_WH[(i+Math.floor(Math.random()*2))%NK_WH.length]()}}};
/* --- World Map card, feature note, seen tick --- */
if(typeof WM_DEF!=='undefined'){WM_DEF.unshift({id:'nook',n:"Lumi's Nook",d:'A cosy room to spend time with Lumi: pet, dress, feed and play.',c:'#FF9FB8',e:'\u{1F3E0}',go:()=>nkGate()});
 if(typeof WM_FEAT!=='undefined')WM_FEAT.nook={t:'Touch, skins and seasonal looks',f:'Tap a corner, or the floor, to walk around. Try the jumper at the Mirror.'};
 if(typeof WM_LEARN!=='undefined')WM_LEARN.nook={n:'Nook',ok:()=>SV.nk.v>0,h:"Step inside Lumi's Nook"};
 const _wmw=wmWhere;wmWhere=function(){return S.loc==='nook'?'nook':_wmw()}}
window.nookDebug={NK,go:nkGo,enter:nkGate,leave:nkLeave,wear:nkWear,cam:nkCam,st:NK_ST};
