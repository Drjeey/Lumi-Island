/* ================= Lumi's Nook: lighting, the window view and materials =================
   Seven lights for the room, easing from one to the next. "Auto" follows the clock on this computer (and turns
   calm while a focus round runs). Everything is drawn in code. */
const NL_P={
 morning:{n:'Morning glow',dome:0xFFE6CF,hs:0xFFF1DC,hg:0xD29C86,hi:.66,key:0xFFD295,ki:.72,at:[-7,6,5],lamp:.15,fill:0,sky:['#9FD3F5','#FFE6B8'],orb:'#FFF0A8',oy:.58,motes:.55},
 afternoon:{n:'Afternoon',dome:0xFFEADB,hs:0xFFF8F0,hg:0xCFA893,hi:.72,key:0xFFF6E8,ki:.62,at:[-4,10,6],lamp:0,fill:0,sky:['#86CBF7','#DDF2FF'],orb:'#FFFBE0',oy:.26,motes:.4},
 sunset:{n:'Sunset',dome:0xF7B69C,hs:0xFFCDB4,hg:0x9C5F86,hi:.56,key:0xFF9152,ki:.88,at:[-10,4,4],lamp:.55,fill:.15,sky:['#7E6BB5','#FFA468'],orb:'#FFD27A',oy:.72,motes:.5},
 night:{n:'Cozy night',dome:0x4C3E6B,hs:0xA995D6,hg:0x5A3B58,hi:.46,key:0xB7A6E6,ki:.16,at:[3,9,5],lamp:1.25,fill:.55,sky:['#1D1C4A','#4A3C7A'],orb:'#FFF4D0',oy:.3,stars:1,motes:.12},
 moonlight:{n:'Moonlight',dome:0x283259,hs:0x93ACEA,hg:0x2A2F55,hi:.46,key:0xA9C6FF,ki:.52,at:[7,8,4],lamp:.45,fill:.3,sky:['#0E1438','#2C3E74'],orb:'#EAF2FF',oy:.3,stars:1,motes:.2},
 focus:{n:'Focus',dome:0xE7E0DC,hs:0xF4F3F2,hg:0xB6A598,hi:.74,key:0xFFF3E4,ki:.42,at:[-3,10,6],lamp:.3,fill:0,sky:['#A9C8E0','#E4EEF4'],orb:'#FFFFFF',oy:.3,motes:0},
 rainy:{n:'Rainy day',dome:0xAAB6C9,hs:0xD3DCEC,hg:0x80777F,hi:.6,key:0xC3D0E8,ki:.26,at:[-3,9,5],lamp:.95,fill:.3,sky:['#687A98','#AAB9CE'],orb:null,oy:.3,rain:1,motes:0}};
const NL={pick:'auto',lamp:1,focus:false,cur:null,name:'',draw:0,drops:[]};
{const r=RAW_SAVE.nkl||{};if(r.pick==='auto'||NL_P[r.pick])NL.pick=r.pick||'auto';NL.lamp=r.lamp===0?0:1}
const nlSave=()=>{SV.nkl={pick:NL.pick,lamp:NL.lamp};save()};SV.nkl={pick:NL.pick,lamp:NL.lamp};
function nlAuto(h=new Date().getHours()){return NL.focus?'focus':h>=6&&h<11?'morning':h>=11&&h<16?'afternoon':h>=16&&h<19?'sunset':h>=19&&h<23?'night':'moonlight'}
const nlName=()=>NL.pick==='auto'?nlAuto():NL.pick;

/* --- soft surface textures: near white, so each object keeps its own colour --- */
function nlTex(draw,size=256,rep=1){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,size,size);draw(x,size);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=4;return t}
let nlSeed=7;const nlR=()=>(nlSeed=(nlSeed*16807)%2147483647)/2147483647;
const nlSpeck=(x,s,n,a,r)=>{for(let i=0;i<n;i++){x.fillStyle=nlR()<.5?'rgba(120,80,60,'+a*nlR()+')':'rgba(255,255,255,'+nlR()+')';x.beginPath();x.arc(nlR()*s,nlR()*s,nlR()*r+.5,0,7);x.fill()}};
const NL_TX={
 plaster:nlTex((x,s)=>nlSpeck(x,s,900,.07,5),256,3),
 plush:nlTex((x,s)=>nlSpeck(x,s,2600,.22,1.6),256,2),
 cloth:nlTex((x,s)=>{for(let i=0;i<s;i+=4){x.fillStyle='rgba(90,60,90,.07)';x.fillRect(i,0,1,s);x.fillRect(0,i,s,1)}nlSpeck(x,s,500,.1,1.2)}),
 grain:nlTex((x,s)=>{for(let i=0;i<46;i++){x.strokeStyle='rgba(120,70,40,'+(.05+nlR()*.13)+')';x.lineWidth=.6+nlR()*2;const y=nlR()*s;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(s*.3,y+nlR()*10-5,s*.6,y+nlR()*10-5,s,y);x.stroke()}}),
 planks:nlTex((x,s)=>{const rows=18,h=s/rows;for(let r=0;r<rows;r++){let px=-nlR()*260;while(px<s){const w=200+nlR()*260;x.fillStyle='rgba(150,90,50,'+(nlR()*.16)+')';x.fillRect(px,r*h,w,h);x.fillStyle='rgba(110,65,35,.28)';x.fillRect(px,r*h,2,h);
   for(let k=0;k<3;k++){x.fillStyle='rgba(120,70,40,'+(.05+nlR()*.08)+')';x.fillRect(px+nlR()*w*.5,r*h+nlR()*h,w*(.2+nlR()*.4),1.5)}px+=w}x.fillStyle='rgba(110,65,35,.24)';x.fillRect(0,r*h,s,2)}},1024)};

/* --- dress the room that nook.js built --- */
let nlDome=null;
{const wood=[0xE7B8A0,0xF6E2C8,0xE0C09E,0xD8B49C],cloth=[0xC9B6F0,0xFFD6E2,0xFFF6EE,0xFFB8C9],flat=[];
 const set=(o,map,color,rough)=>{const m=o.material.clone();if(map)m.map=map;if(color!==undefined)m.color.setHex(color);if(rough!==undefined)m.roughness=rough;m.needsUpdate=true;o.material=m};
 NKG.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.parameters||{},m=o.material,c=m.color?m.color.getHex():0;
  if(g.type==='SphereGeometry'&&p.radius===48){nlDome=o;return}
  if(m.isMeshBasicMaterial)return;
  if(g.type==='CylinderGeometry'&&p.radiusTop===NKR){set(o,NL_TX.plaster,0xFFF3E6);o.receiveShadow=true;return}
  if(g.type==='CircleGeometry'&&p.radius>NKR){set(o,NL_TX.planks,0xEFC79C,.62);o.receiveShadow=true;return}
  if(g.type==='CircleGeometry'&&p.radius>1.5){set(o,NL_TX.plush,c===0xFFB8C9?0xC7B3EC:undefined,1);o.receiveShadow=true;return}
  if(g.type==='RingGeometry'||(g.type==='TorusGeometry'&&p.radius>5)||(g.type==='CylinderGeometry'&&p.radiusTop>5))return;
  if(wood.includes(c))set(o,NL_TX.grain,undefined,.6);else if(cloth.includes(c))set(o,NL_TX.cloth,undefined,.96);
  else if(c===0xFFFFFF&&m.roughness<=.65&&!m.transparent)set(o,null,undefined,.22);
  o.castShadow=o.receiveShadow=!m.transparent});
 /* a painted lower wall with a white rail gives the pale room some depth */
 const a0=PI-2.2,al=4.4,low=new THREE.Mesh(new THREE.CylinderGeometry(NKR-.035,NKR-.035,1.15,56,1,true,a0,al),new THREE.MeshStandardMaterial({color:0xD6C4EC,map:NL_TX.plaster,roughness:.92,side:THREE.BackSide}));
 low.position.y=.9;low.receiveShadow=true;NKG.add(low);
 const rail=new THREE.Mesh(new THREE.CylinderGeometry(NKR-.05,NKR-.05,.09,56,1,true,a0,al),new THREE.MeshStandardMaterial({color:0xFFFBF5,roughness:.6,side:THREE.BackSide}));rail.position.y=1.5;NKG.add(rail);
 tiltG.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial)o.castShadow=true});
 /* soft shade where things meet the floor */
 const shade=new THREE.MeshBasicMaterial({map:T_('shadow'),transparent:true,depthWrite:false,opacity:.75});
 NK_ST.forEach(s=>{const d=new THREE.Mesh(new THREE.PlaneGeometry(1,1),shade);d.rotation.x=-PI/2;d.position.set(s.x,.03,s.z);d.scale.set(3.6,2.8,1);d.rotation.z=s.a;NKG.add(d)});
 bodyMat.emissive.setHex(0xFF9E7A);bodyMat.emissiveIntensity=.05}

/* --- the view through the round window --- */
const nlWin=document.createElement('canvas');nlWin.width=nlWin.height=256;
const nlWinT=new THREE.CanvasTexture(nlWin);
NK.sky.material.map=nlWinT;NK.sky.material.color.setHex(0xffffff);NK.sky.material.needsUpdate=true;NK.sun.visible=false;
for(let i=0;i<46;i++)NL.drops.push({x:nlR()*256,y:nlR()*256,v:60+nlR()*130,l:6+nlR()*12});
function nlPaint(P,t){const x=nlWin.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,P.sky[0]);g.addColorStop(1,P.sky[1]);x.fillStyle=g;x.fillRect(0,0,256,256);
 if(P.stars){x.fillStyle='#FFF';for(let i=0;i<26;i++){x.globalAlpha=RM?.8:.45+.55*Math.abs(Math.sin(t*.7+i));x.fillRect((i*97)%250,(i*53)%140+8,2.5,2.5)}x.globalAlpha=1}
 if(P.orb){const oy=P.oy*256;const h=x.createRadialGradient(178,oy,8,178,oy,62);h.addColorStop(0,'rgba(255,255,255,.65)');h.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=h;x.fillRect(0,0,256,256);x.fillStyle=P.orb;x.beginPath();x.arc(178,oy,22,0,7);x.fill()}
 x.fillStyle=P.stars?'rgba(190,200,255,.18)':P.rain?'rgba(215,222,235,.75)':'rgba(255,255,255,.85)';
 [[40,62,1],[150,104,.7]].forEach(([cx,cy,k],i)=>{const px=((cx+(RM?0:t*(3+i*2)))%330)-40;[[0,0,20],[20,-9,24],[42,0,18]].forEach(([dx,dy,r])=>{x.beginPath();x.arc(px+dx*k,cy+dy*k,r*k,0,7);x.fill()})});
 const hill=(c,y,a,f)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,256);for(let i=0;i<=256;i+=16)x.lineTo(i,y+Math.sin(i*f)*a);x.lineTo(256,256);x.fill()};
 hill(P.stars?'#2B3560':P.rain?'#7D9A8E':'#A9D9A0',186,14,.028);hill(P.stars?'#1D2547':P.rain?'#5F8070':'#7FC489',214,11,.045);
 if(P.rain){x.strokeStyle='rgba(235,244,255,.7)';x.lineWidth=2;NL.drops.forEach(d=>{const y=RM?d.y:(d.y+t*d.v)%270;x.beginPath();x.moveTo(d.x,y);x.lineTo(d.x-2,y+d.l);x.stroke()});
  x.fillStyle='rgba(255,255,255,.55)';NL.drops.slice(0,16).forEach(d=>{x.beginPath();x.arc(d.y,d.x,3,0,7);x.fill()})}
 x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=7;x.beginPath();x.moveTo(128,0);x.lineTo(128,256);x.moveTo(0,128);x.lineTo(256,128);x.stroke();
 nlWinT.needsUpdate=true}

/* --- easing between lights --- */
const nlC=k=>new THREE.Color(NL_P[nlName()][k]);
NL.cur={dome:nlC('dome'),hs:nlC('hs'),hg:nlC('hg'),key:nlC('key'),at:new THREE.Vector3(...NL_P[nlName()].at),hi:.7,ki:.5,lamp:0,fill:0,motes:0};
const nlHome=key.position.clone();const _nlT=new THREE.Color(),_nlV=new THREE.Vector3();
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:44});key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.camera.updateProjectionMatrix();
scene.add(key.target);
let nlIn=false;
NF_HOOKS.push(dt=>{
 if(NK.in!==nlIn){nlIn=NK.in;if(!nlIn){key.position.copy(nlHome);key.target.position.set(0,0,0)}}
 /* real shadows are the first thing to go on a slow laptop (perf.js steps PF.lv up); the soft contact shade stays.
    They are redrawn every other frame: nothing in the room moves fast. */
 const want=nlIn&&(typeof PF==='undefined'||PF.lv<2);if(key.castShadow!==want)key.castShadow=want;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=want&&(NL.odd=!NL.odd);
 if(!NK.in)return;
 const name=nlName(),P=NL_P[name],C=NL.cur,k=RM?1:1-Math.exp(-dt*2.2),dim=1-.45*S.dim;
 for(const q of ['dome','hs','hg','key'])C[q].lerp(_nlT.setHex(P[q]),k);
 C.at.lerp(_nlV.set(...P.at),k);for(const q of ['hi','ki','fill','motes'])C[q]+=(P[q]-C[q])*k;C.lamp+=((NL.lamp?P.lamp:0)-C.lamp)*(RM?1:1-Math.exp(-dt*8));
 hemi.color.copy(C.hs);hemi.groundColor.copy(C.hg);hemi.intensity=C.hi*dim;key.color.copy(C.key);key.intensity=C.ki*dim;
 key.position.set(NKX+C.at.x,C.at.y,C.at.z);key.target.position.set(NKX,0,0);
 glowL.intensity=C.fill*dim;
 skyC.copy(C.dome);scene.fog.color.copy(C.dome);if(nlDome)nlDome.material.color.copy(C.dome);
 if(T>NL.draw||name!==NL.name){NL.name=name;NL.draw=T+(P.rain&&!RM?.08:.6);nlPaint(P,T)}});

/* --- the Light button in the room's panel --- */
const nlRow=document.createElement('div');nlRow.id='nkLight';nlRow.className='bkRow';nlRow.hidden=true;nlRow.setAttribute('role','group');nlRow.setAttribute('aria-label','Room lighting');nkEl.appendChild(nlRow);
const nlBtn=document.createElement('button');nlBtn.type='button';nlBtn.className='b bkN';nlBtn.id='nkLightB';nlBtn.textContent='Light';nlBtn.setAttribute('aria-expanded','false');$('#nkTools').appendChild(nlBtn);
{const css=document.createElement('style');css.textContent='#nkd #nkTools{flex-wrap:wrap;overflow:visible}#nkLight{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#nkLight[hidden]{display:none}#nkLight .b{flex:0 0 auto;width:auto;min-height:36px;padding:2px 12px;font-size:13px;white-space:nowrap}#nkLight .b[aria-pressed=true]{background:#C9B6F0}';document.head.appendChild(css)}
function nlRender(){nlRow.innerHTML=[['auto','Auto'],...Object.entries(NL_P).map(([k,p])=>[k,p.n]),['lamp','Lamp']].map(([k,n])=>'<button type="button" class="b" data-l="'+k+'" aria-pressed="'+(k==='lamp'?!!NL.lamp:NL.pick===k)+'">'+n+'</button>').join('')}
function nlSet(k){if(k!=='auto'&&!NL_P[k])return;NL.pick=k;nlSave();nlRender();tag(k==='auto'?'Light follows your clock':NL_P[k].n)}
nlBtn.onclick=()=>{nlRow.hidden=!nlRow.hidden;nlBtn.setAttribute('aria-expanded',!nlRow.hidden);nlRender()};
nlRow.onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;if(b.dataset.l==='lamp'){NL.lamp=NL.lamp?0:1;nlSave();nlRender()}else nlSet(b.dataset.l)};
window.lightDebug={NL,set:nlSet,auto:nlAuto,presets:NL_P};
