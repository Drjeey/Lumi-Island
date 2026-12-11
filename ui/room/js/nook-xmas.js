/* ================= Lumi's Nook, N6: the Christmas nook =================
   In December (or with ?xmas=1 in the address): a small tree in the window corner with 12 ornament slots and
   twinkling lights, a present pile (one gift a day), a stocking on the bed, snow falling outside the round
   window. The Window corner opens a tray: ornaments, "Lumi helps", lights mode, a present. Festive foods
   (N2) and outfits (N3) already switch on in December. Never forced: outside December the corner is the
   plain window seat and the hint says the tree comes back in December. */
const NX_ON=()=>new Date().getMonth()===11||/[?&]xmas=1/.test(location.search)||NXM.force;
const NXM={open:0,force:0,orn:[],snow:null,slotsM:[],lights:[],pop:[],lt:0,sn:0};
{const r=RAW_SAVE.nk&&RAW_SAVE.nk.xm||{};SV.nk.xm={o:Array.isArray(r.o)?Array.from({length:12},(_,i)=>Number.isInteger(r.o[i])&&r.o[i]>=0&&r.o[i]<=6?r.o[i]:0):new Array(12).fill(0),l:r.l===1||r.l===2?r.l:0,gd:typeof r.gd==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.gd)?r.gd:'',gn:Number.isInteger(r.gn)&&r.gn>=0&&r.gn<999?r.gn:0}}
const nxM=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),nxS=new THREE.SphereGeometry(1,14,10);
function nxMesh(g,m,x,y,z,sx,sy,sz,p){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);if(p)p.add(o);return o}
const NXG=new THREE.Group();NKG.add(NXG);NXG.visible=false;
const NX_TREE=new THREE.Group();NXG.add(NX_TREE);
/* tree: where the window corner is, a little to one side so the bench stays free */
{const st=NK.stations.window;NX_TREE.position.set(st.x+Math.cos(st.a)*-2.2,0,st.z+Math.sin(st.a)*2.2);
 const g=NX_TREE,gr=[nxM(0x2F9E5B,.85),nxM(0x3DB86B,.85),nxM(0x57CC7F,.85)];
 nxMesh(new THREE.CylinderGeometry(.14,.18,.5,10),nxM(0x8A5A3A,.9),0,.25,0,1,1,1,g);
 [[.5,1.1,1.0],[1.15,.85,.85],[1.75,.62,.7]].forEach((t,i)=>nxMesh(new THREE.ConeGeometry(t[1],t[2]*1.1,22),gr[i],0,t[0]+t[2]*.5,0,1,1,1,g));
 const sh=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.1:.26,a=PI/2+i*PI/5;sh[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}sh.closePath();const sg=new THREE.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:false});sg.translate(0,0,-.04);
 NXM.star=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:0xFFC83D,roughness:.3,emissive:0xFFB000,emissiveIntensity:.8}));NXM.star.position.set(0,2.62,0);g.add(NXM.star);
 /* 12 ornament slots on three tiers (mostly facing the front) */
 const tiers=[[.78,.72,5],[1.42,.52,4],[2.0,.3,3]];let n=0;NXM.slots=[];
 tiers.forEach(([y,r,c],ti)=>{for(let i=0;i<c;i++){const a=-PI*.15+(i+.5)/c*PI*1.3+ti*.4;NXM.slots.push({x:Math.sin(a)*r,y,z:Math.cos(a)*r+.05,m:null})}});
 /* string lights: a spiral of 18 small bulbs */
 const cols=[0xFF5C5C,0xFFE066,0x6FD6FF,0x7FE59A];for(let i=0;i<18;i++){const k=i/17,y=.65+k*1.55,r=.86*(1-k*.78)+.05,a=k*PI*5.2;const m=new THREE.MeshBasicMaterial({color:cols[i%4]});const b=nxMesh(nxS,m,Math.sin(a)*r,y,Math.cos(a)*r,.05,.05,.05,g);NXM.lights.push({b,m,c:new THREE.Color(cols[i%4])})}
 /* presents under the tree */
 [[.7,.15,.75,.34,0xFF7A7A,0xFFFFFF],[-.55,.12,.85,.28,0x9FD8FF,0xFFD36A],[.1,.1,1.0,.24,0xC9B6F0,0xFF9FB8]].forEach(([x,y,z,s,c,rb])=>{const b=new THREE.Group();nxMesh(new THREE.BoxGeometry(1,1,1),nxM(c,.7),0,s/2,0,s,s,s,b);nxMesh(new THREE.BoxGeometry(1,1,1),nxM(rb,.6),0,s/2,0,s*1.03,s*1.03,s*.2,b);nxMesh(new THREE.BoxGeometry(1,1,1),nxM(rb,.6),0,s/2,0,s*.2,s*1.03,s*1.03,b);nxMesh(nxS,nxM(rb,.6),0,s+.04,0,s*.25,s*.15,s*.25,b);b.position.set(x,0,z);b.rotation.y=x;g.add(b);(NXM.gifts=NXM.gifts||[]).push(b)})}
/* stocking on the bed headboard */
{const g=NK.stations.bed.g,st=new THREE.Group(),r=nxM(0xD94B4B,.8);nxMesh(new THREE.CylinderGeometry(.13,.12,.5,10),r,0,0,0,1,1,1,st);nxMesh(nxS,r,.07,-.28,0,.2,.14,.14,st);nxMesh(new THREE.CylinderGeometry(.15,.15,.12,10),nxM(0xFFFFFF,.95),0,.28,0,1,1,1,st);st.position.set(.9,1.3,-.7);st.rotation.z=.12;g.add(st);NXM.stock=st}
NXM.stock.visible=false;
/* snow outside the round window (small white points that stay inside the circle) */
{const N=40,pos=new Float32Array(N*3),sp=[];for(let i=0;i<N;i++){const a=Math.random()*PI*2,r=Math.sqrt(Math.random())*1.05;sp.push({x:Math.cos(a)*r,y:Math.sin(a)*r,v:.15+Math.random()*.25,ph:Math.random()*6})}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const pt=new THREE.Points(geo,new THREE.PointsMaterial({color:0xFFFFFF,size:.07,sizeAttenuation:true,transparent:true,opacity:.95,fog:false,depthWrite:false}));pt.position.set(0,2.8,NK.sky.position.z+.05);pt.frustumCulled=false;NXG.add(pt);NXM.snow={pt,sp,geo}}
/* ornament builders */
const NX_ORN=[null,['\u{1F534}','Red ball',0xE04848,'ball'],['\u{1F7E1}','Gold ball',0xFFC83D,'ball'],['\u{1F535}','Blue ball',0x4D8FEF,'ball'],['\u{1F9E1}','Pink ball',0xFF8FC0,'ball'],['⭐','Star',0xFFE066,'star'],['\u{1F514}','Bell',0xFFD36A,'bell']];
function nxOrn(t){const d=NX_ORN[t],g=new THREE.Group();if(d[3]==='ball'){nxMesh(nxS,new THREE.MeshStandardMaterial({color:d[2],roughness:.25,metalness:.35}),0,0,0,.1,.1,.1,g);nxMesh(new THREE.CylinderGeometry(1,1,1,6),nxM(0xFFD36A,.4),0,.11,0,.03,.03,.03,g)}
 else if(d[3]==='star'){const m=new THREE.Mesh(NXM.star.geometry,new THREE.MeshStandardMaterial({color:d[2],roughness:.3,emissive:0x7a5a00,emissiveIntensity:.5}));m.scale.setScalar(.45);g.add(m)}
 else{nxMesh(nxS,new THREE.MeshStandardMaterial({color:d[2],roughness:.25,metalness:.5}),0,0,0,.09,.1,.09,g)}return g}
function nxPlace(i,t,anim){const s=NXM.slots[i];if(s.m){NX_TREE.remove(s.m);s.m=null}SV.nk.xm.o[i]=t;if(!t){return}const g=nxOrn(t);g.position.set(s.x,s.y,s.z);NX_TREE.add(g);s.m=g;if(anim){g.scale.setScalar(.01);NXM.pop.push({g,t0:T})}}
SV.nk.xm.o.forEach((t,i)=>nxPlace(i,t,false));
/* --- tray --- */
{const css=document.createElement('style');css.textContent='#nkXm{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(600px,calc(100% - 24px));z-index:7;background:rgba(255,255,255,.95);backdrop-filter:blur(8px);border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font-size:14px;color:#3d3431}#nkXm[hidden]{display:none}#nkXm .bkHd{display:flex;align-items:center;gap:8px}#nkXm .bkHd b{flex:1}#nkXm .b{min-height:44px;padding:4px 14px}#nkXRow{display:flex;gap:8px;overflow-x:auto;padding:8px 2px 4px;scrollbar-width:none;touch-action:pan-x}#nkXRow::-webkit-scrollbar{display:none}.nkXb{flex:0 0 auto;width:72px;min-height:70px;border:0;border-radius:18px;background:#FFE0E0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 11px system-ui,sans-serif;color:#3d3431;cursor:pointer}.nkXb.act{background:#DDF3E0}.nkXb b{font-size:26px;line-height:1;font-weight:400}.nkXb:active{transform:scale(.95)}.nkXb[aria-disabled=true]{opacity:.55}#nkXm .bkHint{margin:4px 2px 0;font-size:12px;opacity:.85}@media(max-height:450px){#nkXm{left:auto;right:12px;transform:none;width:min(52%,420px);padding:6px 10px}.nkXb{width:62px;min-height:56px}#nkXm .bkHint{display:none}}';document.head.appendChild(css)}
const nxEl=document.createElement('div');nxEl.id='nkXm';nxEl.hidden=true;nxEl.setAttribute('role','dialog');nxEl.setAttribute('aria-label','Christmas tree');
nxEl.innerHTML='<div class="bkHd"><b id="nkXT">Christmas tree</b><button type="button" class="b" id="nkXBack">Back</button></div><div id="nkXRow"></div><p class="bkHint" id="nkXH"></p>';
$('#menu').parentElement.appendChild(nxEl);
const nxDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const nxCount=()=>SV.nk.xm.o.filter(x=>x).length,NX_LM=['Twinkle','Steady','Off'];
function nxRender(){const g=SV.nk.xm.gd===nxDay();let h=NX_ORN.slice(1).map((d,i)=>'<button type="button" class="nkXb" data-k="o'+(i+1)+'" aria-label="Hang a '+d[1]+'"><b>'+d[0]+'</b>'+d[1]+'</button>').join('');
 h+='<button type="button" class="nkXb act" data-k="help" aria-label="Let Lumi hang one"><b>✨</b>Lumi helps</button><button type="button" class="nkXb act" data-k="lights" aria-label="Lights: '+NX_LM[SV.nk.xm.l]+'"><b>\u{1F4A1}</b>'+NX_LM[SV.nk.xm.l]+'</button><button type="button" class="nkXb act" data-k="gift" aria-label="'+(g?'Today\'s present is opened':'Open today\'s present')+'" '+(g?'aria-disabled="true"':'')+'><b>\u{1F381}</b>'+(g?'Tomorrow':'Present')+'</button>';
 $('#nkXRow').innerHTML=h;$('#nkXT').textContent='Christmas tree · '+nxCount()+'/12';$('#nkXH').textContent='Tap an ornament to hang it. Lumi will help too.'}
function nxOpen(){if(NXM.open)return;['fedClose','nwClose','ncClose','nplClose'].forEach(f=>{if(typeof window[f]==='function')try{window[f]()}catch(e){}});NXM.open=1;nxRender();nxEl.hidden=false;nkEl.hidden=true;ntCuddle(1);ntBar.hidden=true;NTH.idle=T+1e6}
function nxClose(){if(!NXM.open)return;NXM.open=0;nxEl.hidden=true;if(NK.in)nkEl.hidden=false;NTH.idle=T;ntCuddle(0)}
$('#nkXBack').onclick=nxClose;
const NX_SAY=['Pretty!','Ooh, sparkly!','That looks lovely.','One more!','Just right.'];
function nxHang(t,byLumi){const free=[];SV.nk.xm.o.forEach((x,i)=>{if(!x)free.push(i)});const i=free.length?free[Math.floor(Math.random()*free.length)]:Math.floor(Math.random()*12);nxPlace(i,t||1+Math.floor(Math.random()*6),true);save();
 const n=nxCount();flash('happy',1.4);if(!RM)hopSmall();spawnBurst('sparkle',new THREE.Vector3(NKX+NX_TREE.position.x+NXM.slots[i].x,NX_TREE.position.y+NXM.slots[i].y,NX_TREE.position.z+NXM.slots[i].z),0xFFE066,{n:4,size:.22});tone(900,1400,.1,'sine',.05);
 nmFirst('orn','hanging an ornament');if(n===12&&free.length===1){nmFirst('treefull','a full tree');nkSay('The tree is full! It\'s beautiful.',3);spawnBurst('heart',new THREE.Vector3(S.x,1.6,S.z),0xFFFFFF,{n:6,size:.3});NM.joy=Math.min(1,NM.joy+.2);flash('proud',2)}else nkSay(byLumi?'I hung one!':NX_SAY[Math.floor(Math.random()*NX_SAY.length)]);
 $('#nkXT').textContent='Christmas tree · '+n+'/12'}
function nxGift(){if(SV.nk.xm.gd===nxDay()){nkSay('Tomorrow! I can wait.');tag('One present a day');return}SV.nk.xm.gd=nxDay();SV.nk.xm.gn++;save();nxRender();nkSay('What could it be?');flash('surprised',1.6);
 setTimeout(()=>{if(!NK.in)return;kick(.5);nkSay('Shake shake...',1.4)},900);
 setTimeout(()=>{if(!NK.in)return;flash('excited',2);setPose('cheerUp',1.4);hopSmall();spawnBurst('star',new THREE.Vector3(S.x,1.3,S.z),0xFFD36A,{n:12,size:.3});spawnBurst('heart',new THREE.Vector3(S.x,1.6,S.z),0xFFFFFF,{n:5,size:.3});if(typeof award==='function')award(3);nmFirst('gift','a Christmas present');nkSay('A present for you too! +3 stardust',3.2);tag('Present: +3 stardust');if(typeof sfx!=='undefined'&&sfx.star)sfx.star()},2300)}
$('#nkXRow').addEventListener('click',e=>{const b=e.target.closest('.nkXb');if(!b)return;const k=b.dataset.k;
 if(k[0]==='o')nxHang(+k.slice(1),false);else if(k==='help')nxHang(0,true);else if(k==='lights'){SV.nk.xm.l=(SV.nk.xm.l+1)%3;save();nxRender();nkSay(['Twinkle twinkle!','Steady glow.','Lights out. Cosy.'][SV.nk.xm.l])}else if(k==='gift')nxGift()});
const _nkAtNx=nkAt;nkAt=function(id,q){if(id==='window'&&NX_ON()){nxOpen();return}return _nkAtNx(id,q)};
{const s=NK_ST.find(q=>q.id==='window');const base=s.h;Object.defineProperty(s,'h',{get(){return NX_ON()?'The Christmas tree: hang ornaments, open a present.':'A cosy window seat. The Christmas tree comes back in December.'},set(){}})}
/* per frame */
const _santaNX=santaStep;santaStep=function(dt){_santaNX(dt);const on=NK.in&&NX_ON();NXG.visible=on;NXM.stock.visible=on;
 if(!NK.in){if(NXM.open){NXM.open=0;nxEl.hidden=true}return}if(!on)return;
 if(NXM.open){const tx=NKX+(S.x-NKX+NX_TREE.position.x)/2+(innerHeight<450?2.0:0),tz=(S.z+NX_TREE.position.z)/2,sh=0;GL.until=T+1e9;GL.x=tx;GL.z=tz+sh;GL.y=1.2;GL.zoom=CAM.tZ=innerWidth<innerHeight*.8?.37:(innerHeight<450?.34:.32);camT.set(tx,1.2,tz+sh);CAM.tAz=0;CAM.tEl=.45}
 NXM.pop=NXM.pop.filter(p=>{const k=clamp((T-p.t0)/.45,0,1);p.g.scale.setScalar(k<1?(k<.7?k/.7*1.25:1.25-(k-.7)/.3*.25):1);return k<1});
 const lm=SV.nk.xm.l;NXM.lights.forEach((L,i)=>{const v=lm===2?.12:lm===1||RM?1:.45+.55*Math.max(0,Math.sin(T*2.4+i*1.3));L.m.color.copy(L.c).multiplyScalar(v)});NXM.star.rotation.y=RM?0:Math.sin(T*.8)*.4;
 const S2=NXM.snow;if(S2){const a=S2.geo.attributes.position;S2.sp.forEach((p,i)=>{p.y-=p.v*dt*(RM?.5:1);if(p.y<-1.05){p.y=1.05;p.x=(Math.random()*2-1)*Math.sqrt(Math.max(0,1.1-1))*1}p.x+=Math.sin(T+p.ph)*dt*.05;const r=Math.hypot(p.x,p.y);if(r>1.05){const k=1.05/r;a.setXYZ(i,p.x*k,p.y*k,0);}else a.setXYZ(i,p.x,p.y,0)});a.needsUpdate=true}};
window.xmasDebug={NXM,open:nxOpen,close:nxClose,hang:nxHang,gift:nxGift,on:NX_ON,force:v=>{NXM.force=v?1:0}};
