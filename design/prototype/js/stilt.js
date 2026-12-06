/* ================= W3: Stilt Village =================
   Five stilt houses on round wooden platforms over bright water, joined by a spider's web of plank walkways: a hub with
   a crane in the middle, five spokes out to the houses and a ring of rope bridges between neighbours. Original soft
   pastel clay design (inspired by the idea of a water village). Every house is one feature of the real Lumi app:
   Post Office = reminders, Harbour Office = the command bar, Music Cafe = music, Workshop = coding agents,
   Lighthouse = your PC at a glance. Each opens a short card with a small demo. Also: deliver three parcels between
   houses and light every lantern. Lumi walks only on platforms and planks; taps follow the planks by a tiny graph
   search over the web. Nothing can fail. Reduced motion keeps things still. */
const SKX=-240,SKH=[
 {id:'post',n:'Post Office',ang:200,wall:0xFFE0D0,roof:0xE4572E,t:'Reminders',x:'Tell Lumi "remind 20m stretch" or "remind at 15:30 call mum" and she pops up when it is time. "reminders" lists them so you can cancel one.',b:'Set a 15-second reminder'},
 {id:'harbour',n:'Harbour Office',ang:270,wall:0xE0F0FF,roof:0x4FA3C7,t:'The command bar',x:'Press Win+Alt+Space from anywhere. Type an app name and press Enter to open it, or "focus 45" for a timer, "note call mum", "talk" or "next".',b:'Show me how it feels'},
 {id:'cafe',n:'Music Cafe',ang:340,wall:0xFFF3C4,roof:0xE24B4B,t:'Music',x:'Whatever is playing (Spotify, a browser tab, any player) shows on the island. Play, pause and skip from there, scroll over it to change the volume, or say "next song".',b:'Dance in Music World'},
 {id:'work',n:'Workshop',ang:60,wall:0xE6DCFF,roof:0x7A6CCF,t:'Coding agents',x:'Run Claude Code or Codex, follow every step it takes, and reply in the same chat. The three lamps on the roof light up as an agent thinks, reads and edits.',b:'Start a pretend agent'},
 {id:'light',n:'Lighthouse',ang:130,wall:0xFFFFFF,roof:0xE24B4B,t:'Your PC at a glance',x:'Click the island to see how much memory is in use, your battery, and whether you are online, plus quick buttons for your note, a focus session and the agents.',b:'Look through the lens'}];
const SKN=[{x:0,z:0}];SKH.forEach((h,i)=>{const a=h.ang*PI/180;h.cx=Math.cos(a)*8;h.cz=Math.sin(a)*8;const dl=Math.hypot(h.cx,h.cz);h.dx=h.cx-h.cx/dl*1.7;h.dz=h.cz-h.cz/dl*1.7;h.i=i;SKN.push({x:h.dx,z:h.dz})});
const SKE=[];SKH.forEach((h,i)=>{SKE.push({a:0,b:i+1,w:1.35,k:0})});SKH.forEach((h,i)=>SKE.push({a:i+1,b:((i+1)%5)+1,w:.95,k:1}));
SKE.forEach(e=>{const A=SKN[e.a],B=SKN[e.b];e.L=Math.hypot(B.x-A.x,B.z-A.z);e.ux=(B.x-A.x)/e.L;e.uz=(B.z-A.z)/e.L});
/* all-pairs shortest paths over the six nodes */
const SKD=SKN.map((_,i)=>SKN.map((_,j)=>i===j?0:1e9)),SKP=SKN.map((_,i)=>SKN.map((_,j)=>j));SKE.forEach(e=>{SKD[e.a][e.b]=SKD[e.b][e.a]=e.L});
for(let k=0;k<6;k++)for(let i=0;i<6;i++)for(let j=0;j<6;j++)if(SKD[i][k]+SKD[k][j]<SKD[i][j]-1e-6){SKD[i][j]=SKD[i][k]+SKD[k][j];SKP[i][j]=SKP[i][k]}
SV.sk=Object.assign({par:0,lit:[],v:0,dem:[]},RAW_SAVE.sk&&typeof RAW_SAVE.sk==='object'?RAW_SAVE.sk:{});if(!Array.isArray(SV.sk.lit))SV.sk.lit=[];
const SK={in:false,busy:false,vt:0,w:0,boats:[],lamps:[],lant:[],hs:[],rem:0,ag:null,beam:null,crane:null,arrow:null,box:null,rip:[],win:[]};
const SKG=new THREE.Group();SKG.position.x=SKX;SKG.visible=false;scene.add(SKG);
const skM=(g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,p=SKG)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o};
const skEm=(c,i=.6)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,emissive:c,emissiveIntensity:i});
const skWood=mat(0xC98A5E,.9),skWoodD=mat(0x9C6544,.9),skWoodL=mat(0xE0AE82,.9),skRope=mat(0xE8D2B0,.9);
const skObst=(x,z,r)=>obst.push({x:SKX+x,z,r,loc:'stilt'});
/* --- water --- */
{const wat=new THREE.Mesh(new THREE.CircleGeometry(70,56),new THREE.MeshStandardMaterial({color:0x4FC3DC,roughness:.3}));wat.rotation.x=-PI/2;wat.position.y=-.45;SKG.add(wat);
 const gc=document.createElement('canvas');gc.width=gc.height=256;{const g=gc.getContext('2d'),r=g.createRadialGradient(128,128,20,128,128,126);r.addColorStop(0,'rgba(176,240,236,.9)');r.addColorStop(.6,'rgba(140,224,230,.5)');r.addColorStop(1,'rgba(120,210,225,0)');g.fillStyle=r;g.fillRect(0,0,256,256)}
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(gc),transparent:true,depthWrite:false}));sh.rotation.x=-PI/2;sh.position.y=-.43;SKG.add(sh);
 for(let i=0;i<8;i++){const r=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:0,depthWrite:false}));r.rotation.x=-PI/2;r.position.y=-.41;SKG.add(r);SK.rip.push({m:r,t:i*1.1,x:(Math.random()-.5)*20,z:(Math.random()-.5)*20})}}
/* --- the hub with a crane --- */
function skPlat(x,z,r){const g=new THREE.Group();g.position.set(x,0,z);SKG.add(g);skM(cvCyl,skWoodL,0,-.08,0,r,.22,r,g);const rim=new THREE.Mesh(new THREE.TorusGeometry(r,.07,8,40),skWoodD);rim.rotation.x=PI/2;rim.position.y=.03;g.add(rim);
 for(let i=0;i<6;i++){const a=i/6*PI*2+.3;skM(cvCyl,skWoodD,Math.cos(a)*(r-.25),-.8,Math.sin(a)*(r-.25),.12,1.5,.12,g)}for(let i=0;i<8;i++){const a=i/8*PI*2;skM(cvBox,i%2?skWood:skWoodL,Math.cos(a)*r*.55,.035,Math.sin(a)*r*.55,r*.5,.02,.3,g).rotation.y=-a}return g}
{const g=skPlat(0,0,2.3);skM(cvCyl,skWoodD,0,1.7,0,.12,3.4,.12,g);const arm=new THREE.Group();arm.position.y=3.3;g.add(arm);skM(cvBox,mat(0xE4572E,.8),.9,0,0,2.2,.14,.14,arm);const hk=skM(cvBox,skWoodD,1.8,-.55,0,.05,1.1,.05,arm);const cr=skM(cvBox,mat(0xFFD36A,.8),1.8,-1.2,0,.4,.3,.4,arm);SK.crane=arm;SK.hook=[hk,cr];
 skM(cvCyl,mat(0xFFF3E6,.85),-.9,.22,.8,.4,.45,.4,g);skM(cvCyl,mat(0xFFF3E6,.85),-.9,.22,-.8,.4,.45,.4,g);skObst(0,0,.4)}
/* --- the houses --- */
function skHouse(h,i){const g=skPlat(h.cx,h.cz,2.6),yaw=Math.atan2(-h.cx,-h.cz),r=new THREE.Group();r.rotation.y=yaw;g.add(r);
 if(h.id==='light'){const cols=[0xFFFFFF,0xE24B4B,0xFFFFFF,0xE24B4B];cols.forEach((c,k)=>skM(cvCyl,mat(c,.8),0,.5+k*.8,0,.78-k*.07,.82,.78-k*.07,r));skM(cvCyl,mat(0x3B3340,.8),0,3.85,0,.62,.14,.62,r);const lamp=skM(cvSph,skEm(0xFFE9A0,1.2),0,4.18,0,.34,.34,.34,r);SK.lamp=lamp;skM(cvCone,mat(0xE24B4B,.8),0,4.75,0,.55,.7,.55,r);
  const bm=new THREE.Mesh(new THREE.ConeGeometry(1.3,6,14,1,true),new THREE.MeshBasicMaterial({color:0xFFF2B0,transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));bm.geometry.translate(0,-3,0);bm.rotation.z=PI/2;const bg=new THREE.Group();bg.position.y=4.18;bg.add(bm);bm.position.x=0;r.add(bg);SK.beam=bg}
 else{skM(cvBox,mat(h.wall,.85),0,.8,0,1.7,1.4,1.5,r);const rf=skM(cvCone,mat(h.roof,.8),0,1.9,0,1.5,.85,1.35,r);rf.geometry=new THREE.ConeGeometry(1,1,4);rf.rotation.y=PI/4;
  skM(cvBox,mat(0xA0643C,.8),0,.42,.77,.4,.7,.05,r);const wm=skEm(0xFFE9A0,.15);[-.55,.55].forEach(s=>skM(cvBox,wm,s,.95,.77,.34,.34,.05,r));SK.win.push(wm);
  skM(cvBox,skWoodL,0,.04,.95,1.6,.08,.6,r);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.4,.4),cvSign(h.n.toUpperCase(),3.5,1,'#FFF3E6','#'+h.roof.toString(16).padStart(6,'0')));sg.position.set(0,1.72,.8);sg.rotation.x=-.2;r.add(sg);
  if(h.id==='work'){[0xFFD36A,0x7FD6FF,0xFF8FB8].forEach((c,k)=>{const l=skM(cvSph,skEm(c,.1),-.35+k*.35,2.36,0,.13,.13,.13,r);SK.lamps.push({m:l,c})})}
  if(h.id==='post'){skM(cvBox,mat(0xE24B4B,.7),1.05,.5,.2,.3,.8,.3,r);skM(cvBox,mat(0xFFFFFF,.7),1.05,.95,.2,.36,.05,.36,r)}
  if(h.id==='cafe'){[-.5,.5].forEach((s,k)=>{skM(cvCyl,mat(k?0xFF8FB8:0x8EE3C8,.8),s*1.2,.35,1.1,.25,.5,.25,r);skM(cvCone,mat(k?0xFF8FB8:0x8EE3C8,.7),s*1.2,.95,1.1,.5,.4,.5,r)})}
  if(h.id==='harbour'){skM(cvCyl,skWoodD,-1.1,1.2,.3,.05,2.4,.05,r);const f=skM(cvBox,mat(0xFF8FB8,.8),-.9,2.2,.3,.5,.3,.03,r);SK.flag=f}}
 skObst(h.cx,h.cz,1.0);SK.hs.push({g,r,h})}
SKH.forEach(skHouse);
/* --- planks, posts, rails, lanterns --- */
{const planks=[],posts=[],mx=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),col=new THREE.Color();
 SKE.forEach((E,ei)=>{const A=SKN[E.a],B=SKN[E.b],n=Math.ceil(E.L/.34),yaw=Math.atan2(E.ux,E.uz),nx=-E.uz,nz=E.ux;for(let i=0;i<=n;i++){const t=i/n;planks.push({x:A.x+(B.x-A.x)*t,z:A.z+(B.z-A.z)*t,r:yaw,w:E.w,sh:(i*37%7)/7,k:E.k})}
  for(let i=0;i<=Math.ceil(E.L/2);i++){const t=Math.min(1,i*2/E.L);[-1,1].forEach(s=>posts.push({x:A.x+(B.x-A.x)*t+nx*(E.w/2+.1)*s,z:A.z+(B.z-A.z)*t+nz*(E.w/2+.1)*s,i,k:E.k}))}
  [-1,1].forEach(s=>{const rp=skM(cvBox,skRope,(A.x+B.x)/2+nx*(E.w/2+.1)*s,.46,(A.z+B.z)/2+nz*(E.w/2+.1)*s,.03,.03,E.L);rp.rotation.y=yaw});
  /* a lantern post on the middle of every walkway */const mxp=(A.x+B.x)/2+nx*(E.w/2+.1),mzp=(A.z+B.z)/2+nz*(E.w/2+.1);skM(cvCyl,skWoodD,mxp,.7,mzp,.05,1.5,.05);const lm=new THREE.MeshStandardMaterial({color:0xFFD36A,roughness:.5,emissive:0xFFD36A,emissiveIntensity:.05}),l=skM(cvSph,lm,mxp,1.5,mzp,.15);
  const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFB060,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));gl.scale.set(1.8,1.8,1);gl.position.set(mxp,1.5,mzp);SKG.add(gl);SK.lant.push({l,gl,x:mxp,z:mzp,i:ei,m:lm})});
 const im=new THREE.InstancedMesh(cvBox,new THREE.MeshStandardMaterial({roughness:.9}),planks.length);planks.forEach((p,i)=>{e.set(0,p.r,0);q.setFromEuler(e);mx.compose(new THREE.Vector3(p.x,.02+(i%2)*.01,p.z),q,new THREE.Vector3(p.w,.08,.3));im.setMatrixAt(i,mx);col.setHex(p.k?0xE8C79A:0xD9A06E).lerp(new THREE.Color(0xB98259),p.sh*.8);im.setColorAt(i,col)});SKG.add(im);
 const pm=new THREE.InstancedMesh(cvCyl,skWoodD,posts.length);posts.forEach((p,i)=>{mx.compose(new THREE.Vector3(p.x,-.1+(p.i%2?.05:0),p.z),new THREE.Quaternion(),new THREE.Vector3(.09,1.1+(p.i%2?.1:0),.09));pm.setMatrixAt(i,mx)});SKG.add(pm)}
/* boats tied up under the houses, and a few floating crates */
[[0,.9,0xFFB6C1],[1,.8,0xB5E0FF],[2,.95,0xFFE9A0],[3,.85,0xFFC9A8],[4,.9,0xC9F0DA]].forEach(([i,s,c],k)=>{const h=SKH[i],a=h.ang*PI/180+.7,g=cvBoatMesh(c);g.position.set(h.cx+Math.cos(a)*3.8,-.4,h.cz+Math.sin(a)*3.8);g.rotation.y=a+PI/2;g.scale.setScalar(s);SKG.add(g);SK.boats.push({g,ph:k*1.7,y:-.4})});
[[-3.5,4.2],[4.5,-3.2],[-1.8,-4.9],[2.6,4.6]].forEach(([x,z],i)=>{const c=skM(cvBox,i%2?skWood:skWoodL,x,-.32,z,.6,.5,.6);c.rotation.y=i;SK.boats.push({g:c,ph:i*2.2,y:-.32})});
/* sky takes a warm peach-teal tint */
SK.tint=new THREE.Color();const _festEnvSK=festEnv;festEnv=function(){_festEnvSK();if(SK.w>.002){SK.tint.setHex(0xCDEBEF).lerp(_c2.setHex(0x2D4A66),clamp(cur.n,0,1));cur.sky.lerp(SK.tint,SK.w*.85)}};
/* --- where Lumi may walk --- */
function skOK(x,z){const lx=x-SKX;if(Math.hypot(lx,z)<=2.1)return true;for(const h of SKH)if(Math.hypot(lx-h.cx,z-h.cz)<=2.45)return true;for(const e of SKE){const A=SKN[e.a],t=clamp((lx-A.x)*e.ux+(z-A.z)*e.uz,0,e.L);if(Math.hypot(lx-A.x-e.ux*t,z-A.z-e.uz*t)<=e.w/2+.1)return true}return false}
function skNear(x,z){const lx=x-SKX;if(skOK(x,z))return[x,z];let bx=lx,bz=z,bd=1e9;const tryP=(px,pz)=>{const d=Math.hypot(px-lx,pz-z);if(d<bd){bd=d;bx=px;bz=pz}};
 {const r=Math.hypot(lx,z)||1,R=2;tryP(lx*R/r,z*R/r)}
 SKH.forEach(h=>{const dx=lx-h.cx,dz=z-h.cz,r=Math.hypot(dx,dz)||1;tryP(h.cx+dx*2.3/r,h.cz+dz*2.3/r)});
 SKE.forEach(e=>{const A=SKN[e.a],t=clamp((lx-A.x)*e.ux+(z-A.z)*e.uz,0,e.L),px=A.x+e.ux*t,pz=A.z+e.uz*t,nx=-e.uz,nz=e.ux,pp=clamp((lx-px)*nx+(z-pz)*nz,-e.w/2,e.w/2);tryP(px+nx*pp,pz+nz*pp)});return[SKX+bx,bz]}
const _blockedSK=blocked;blocked=function(x,z){if(S.loc!=='stilt')return _blockedSK(x,z);for(let k=0;k<2;k++){for(const o of obst){if(o.loc!=='stilt'||o.r<.1)continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+.5*S.sc;if(d<m){const kk=d>1e-3?m/d:1;x=o.x+(d>1e-3?dx*kk:m);z=o.z+(d>1e-3?dz*kk:0)}}[x,z]=skNear(x,z)}return[x,z]};
function skStraight(x0,z0,x1,z1){for(let i=1;i<=16;i++){const t=i/16;if(!skOK(x0+(x1-x0)*t,z0+(z1-z0)*t))return false}return true}
/* which graph nodes can this spot reach: the platform it is on, or the two ends of the walkway it is on */
function skCand(x,z){const lx=x-SKX;if(Math.hypot(lx,z)<=2.3)return[0];for(let i=0;i<5;i++)if(Math.hypot(lx-SKH[i].cx,z-SKH[i].cz)<=2.7)return[i+1];let be=null,bd=1e9;SKE.forEach(e=>{const A=SKN[e.a],t=clamp((lx-A.x)*e.ux+(z-A.z)*e.uz,0,e.L),d=Math.hypot(lx-A.x-e.ux*t,z-A.z-e.uz*t);if(d<bd){bd=d;be=e}});return[be.a,be.b]}
const _routeSK=route;route=function(x0,z0,x1,z1,d){if(S.loc!=='stilt'||skStraight(x0,z0,x1,z1))return _routeSK(x0,z0,x1,z1,d);
 const c0=skCand(x0,z0),c1=skCand(x1,z1),n=(i,x,z)=>Math.hypot(SKX+SKN[i].x-x,SKN[i].z-z);let best=null,bc=1e9;c0.forEach(a=>c1.forEach(b=>{const c=n(a,x0,z0)+SKD[a][b]+n(b,x1,z1);if(c<bc){bc=c;best=[a,b]}}));
 const ids=[best[0]];while(ids[ids.length-1]!==best[1])ids.push(SKP[ids[ids.length-1]][best[1]]);const wp=ids.map(i=>[SKX+SKN[i].x,SKN[i].z]);wp.push([x1,z1]);let cx=x0,cz=z0;const out=[];wp.forEach(w=>{_routeSK(cx,cz,w[0],w[1],d).forEach(q=>out.push(q));cx=w[0];cz=w[1]});return out};
/* --- panel, pad, info card --- */
const skEl=document.createElement('div');skEl.id='skd';skEl.hidden=true;skEl.setAttribute('role','dialog');skEl.setAttribute('aria-label','Stilt Village');
skEl.innerHTML='<div class="bkHd"><b id="skT"></b><button type="button" class="b" id="skHide" aria-expanded="true" aria-label="Hide or show the panel">Hide</button><button type="button" class="b" id="skWorlds">Worlds</button><button type="button" class="b" id="skLeave" aria-label="Leave Stilt Village">Leave</button></div><div class="bkRow" id="skTools">'+SKH.map((h,i)=>'<button type="button" class="b bkN" data-i="'+i+'">'+h.n+'</button>').join('')+'</div><p class="bkHint" id="skHint"></p>';
$('#menu').parentElement.appendChild(skEl);
const skPad=document.createElement('div');skPad.id='skPad';skPad.hidden=true;skPad.setAttribute('role','group');skPad.setAttribute('aria-label','Walk Lumi');
skPad.innerHTML=[['ArrowUp','▲','Walk forward','u'],['ArrowLeft','◀','Walk left','l'],['ArrowDown','▼','Walk back toward you','d'],['ArrowRight','▶','Walk right','r']].map(a=>'<button type="button" class="pd '+a[3]+'" data-k="'+a[0]+'" aria-label="'+a[2]+'">'+a[1]+'</button>').join('');document.body.appendChild(skPad);
skPad.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();keys[k]=true;try{b.setPointerCapture(e.pointerId)}catch(x){}wake()},off=()=>{keys[k]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();keys[k]=true;wake()}});b.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')keys[k]=false})});
$('#skHide').onclick=()=>{const m=skEl.classList.toggle('min');$('#skHide').textContent=m?'Show':'Hide';$('#skHide').setAttribute('aria-expanded',m?'false':'true');skPadPos()};
function skPadPos(){if(!SK.in){skPad.hidden=true;return}skPad.hidden=!!SK.busy||!skInfo.hidden;const r=skEl.getBoundingClientRect();skPad.style.bottom=Math.max(8,innerHeight-r.top+8)+'px'}
setInterval(skPadPos,350);addEventListener('resize',skPadPos);
const skInfo=document.createElement('div');skInfo.id='skI';skInfo.hidden=true;skInfo.setAttribute('role','dialog');skInfo.setAttribute('aria-label','Stilt Village house');
skInfo.innerHTML='<div class="p"><h2 id="skIT"></h2><p class="note" id="skIK"></p><p id="skIX"></p><div id="skID"></div><div class="avR"><button type="button" class="b" id="skIB"></button><button type="button" class="b" id="skIC">Close</button></div></div>';document.body.appendChild(skInfo);
const skLit=()=>SK.lant.filter(o=>SV.sk.lit.includes(o.i)).length,SKPAR=[[0,3],[3,1],[1,4]];
function skRender(){$('#skT').textContent='Stilt Village · '+skLit()+'/'+SK.lant.length+' lanterns';const p=SV.sk.par;
 $('#skHint').textContent=p<3?('Parcel '+(p+1)+' of 3: pick it up at the '+SKH[SKPAR[p][0]].n+' and take it to the '+SKH[SKPAR[p][1]].n+'. Each house shows one thing Lumi can do.'):'All parcels delivered. Tap a house to see what it shows, and walk by the lanterns to light them.'}
/* --- gate, enter, leave --- */
function skGate(){if(SK.in||SK.busy)return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 tag('The Sky Boat glides over the water...');SK.busy=true;bkFadeDo(()=>{SK.busy=false;skEnter()})}
function skEnter(){wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='stilt';S.x=SKX+.4;S.z=.9;SK.in=true;SKG.visible=true;document.body.classList.add('stilt');GL.until=T+1e9;GL.x=SKX;GL.z=0;GL.y=.4;GL.zoom=1.25;camT.set(SKX,.4,0);CAM.tZ=1.25;CAM.tAz=0;CAM.tEl=.72;CR.next=T+9999;festUI();skEl.hidden=false;skEl.classList.remove('min');skRender();flash('happy',1.6);setPose('cheerUp',1.2);hopSmall();card('Stilt Village',RM?1.2:2);SV.sk.v++;save();if(typeof advBump==='function')advBump('stilt');if(typeof wmSeen==='function')wmSeen('stilt')}
function skLeave(cb){if(!SK.in||SK.busy)return;SK.busy=true;bkFadeDo(()=>{SK.busy=false;skExit();cb&&cb()})}
function skExit(){skClose();SK.in=false;SKG.visible=false;S.hop=null;S.path=[];S.loc='home';S.x=-.6;S.z=7.4;document.body.classList.remove('stilt');GL.until=0;CAM.tAz=0;CAM.tEl=.82;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;skEl.hidden=true;skPad.hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelSK=travel;travel=function(to,cb){if(S.loc==='stilt'){skLeave(()=>_travelSK(to,cb));return}return _travelSK(to,cb)};
const _festUISK=festUI;festUI=function(){_festUISK();if(S.loc==='stilt'){$('#verbs').hidden=true;$('#top h1').textContent='Stilt Village'}};
$('#skLeave').onclick=()=>skLeave();$('#skWorlds').onclick=()=>{if(typeof wmOpen==='function')wmOpen()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&SK.in&&!SK.busy&&!(typeof TOUR!=='undefined'&&TOUR.on)&&!S.menu&&skInfo.hidden&&(typeof wmEl==='undefined'||wmEl.hidden))skLeave()});
/* --- houses: walk to the door, then show the card --- */
function skGo(i){const h=SKH[i];goFor('stilt',SKX+h.dx,h.dz,()=>skOpen(i))}
let skDemoTm=0;
function skOpen(i){const h=SKH[i];lumi.rotation.y=0;$('#skIT').textContent=h.n;$('#skIK').textContent='In the real Lumi app: '+h.t;$('#skIX').textContent=h.x;$('#skID').innerHTML='';$('#skIB').textContent=h.b;$('#skIB').onclick=()=>skDemo(i);skInfo.hidden=false;$('#skIC').focus({preventScroll:true});SK.cur=i;
 if(!SV.sk.dem.includes(h.id)){SV.sk.dem.push(h.id);save();if(typeof payOnce==='function')payOnce('skh'+i,1);if(SV.sk.dem.length>=SKH.length&&!SV.sk.recap)SK.recapNext=true}}
function skClose(){skInfo.hidden=true;clearInterval(skDemoTm);SK.cur=-1;try{cv.focus({preventScroll:true})}catch(e){}if(SK.recapNext){SK.recapNext=false;setTimeout(skRecap,350)}}
$('#skIC').onclick=skClose;skInfo.addEventListener('click',e=>{if(e.target===skInfo)skClose()});addEventListener('keydown',e=>{if(e.key==='Escape'&&!skInfo.hidden){skClose();e.stopImmediatePropagation()}},true);
function skDemo(i){const id=SKH[i].id,D=$('#skID');clearInterval(skDemoTm);
 if(id==='post'){SK.rem=T+15;D.innerHTML='<div class="skBar">Reminder set: stretch, in 15 seconds</div>';tag('Reminder set for 15 seconds');skClose();return}
 if(id==='harbour'){const cmds=[['focus 45','Focus timer: 45 minutes'],['note call mum','Added to your note'],['remind 20m stretch','Reminder set for 20 minutes'],['next','Skipped to the next song']];let k=0,c=0;D.innerHTML='<div class="skBar"><span id="skTy"></span><i>|</i></div><div class="skRes" id="skRs"></div>';
  const fin=()=>{if(typeof payOnce==='function')payOnce('skd1',1)};if(RM){$('#skTy').textContent=cmds[0][0];$('#skRs').textContent=cmds.map(c=>c[1]).join(' · ');fin();return}
  skDemoTm=setInterval(()=>{const cm=cmds[k];if(c<cm[0].length){c++;$('#skTy').textContent=cm[0].slice(0,c)}else if(c===cm[0].length){c++;$('#skRs').textContent=cm[1]}else if(c<cm[0].length+6)c++;else{k++;c=0;$('#skTy').textContent='';if(k>=cmds.length){clearInterval(skDemoTm);fin()}}},90);return}
 if(id==='cafe'){skClose();if(typeof goWorld==='function')goWorld('music');return}
 if(id==='work'){skClose();SK.ag={t0:T};tag('An agent starts: thinking...');return}
 if(id==='light'){D.innerHTML='<div class="skChips"><span>Memory 42%</span><span>Battery 80%</span><span>Online</span></div><p class="note">Example numbers. The real island shows your own.</p>';SK.lamp&&(SK.lampT=T+4);if(typeof payOnce==='function')payOnce('skg1',1)}}
/* S3: once every house has been visited, one card sums up the five features with the real shortcut and phrases */
const SKREC=[['Reminders','remind 20m stretch'],['Command bar','Win+Alt+Space, then focus 45 or note call mum'],['Music','next, or ask what is playing'],['Coding agents','claude fix the login bug'],['PC at a glance','click the island']];
function skRecap(){if(!SK.in)return;SV.sk.recap=1;save();if(typeof payOnce==='function')payOnce('skr9',3);$('#skIT').textContent='You have seen it all';$('#skIK').textContent='Try these in the real Lumi';$('#skIX').textContent='Press Win+Alt+Space from anywhere on your PC, then type one of these:';
 $('#skID').innerHTML='<div class="skRec">'+SKREC.map(r=>'<div><b>'+r[0]+'</b><span>'+r[1]+'</span></div>').join('')+'</div>';$('#skIB').textContent='Got it';$('#skIB').onclick=skClose;skInfo.hidden=false;$('#skIC').focus({preventScroll:true});spawnBurst('sparkle',new THREE.Vector3(S.x,1.5,S.z),0xFFD36A,{n:12,size:.2})}
/* --- parcels and lanterns --- */
const skDoor=i=>({x:SKX+SKH[i].dx,z:SKH[i].dz});
SK.box=new THREE.Group();{skM(cvBox,mat(0xC98A5E,.8),0,0,0,.42,.34,.42,SK.box);skM(cvBox,mat(0xFF6FA3,.8),0,0,0,.08,.36,.44,SK.box);skM(cvBox,mat(0xFF6FA3,.8),0,0,0,.44,.36,.08,SK.box)}scene.add(SK.box);SK.box.visible=false;
SK.arrow=new THREE.Mesh(new THREE.ConeGeometry(.3,.6,10),skEm(0xFFD36A,.7));SK.arrow.rotation.x=PI;SK.arrow.visible=false;scene.add(SK.arrow);
function skQuest(dt){const p=SV.sk.par;if(p>=3){SK.box.visible=SK.arrow.visible=false;return}const pr=SKPAR[p];if(!SK.carry){const d=skDoor(pr[0]);SK.box.visible=true;SK.arrow.visible=false;SK.box.position.set(d.x,1.3+Math.sin(T*3)*.08,d.z-.2*0);SK.box.rotation.y=T;if(Math.hypot(S.x-d.x,S.z-d.z)<1.8){SK.carry=true;tag('Parcel picked up! Take it to the '+SKH[pr[1]].n);sfx.plink&&sfx.plink();flash('happy',1.2);skRender()}}
 else{const d=skDoor(pr[1]);SK.box.visible=true;SK.box.position.set(S.x,2.1+Math.sin(T*4)*.05,S.z);SK.box.rotation.y=T;SK.arrow.visible=true;SK.arrow.position.set(d.x,2.9+Math.sin(T*3)*.15,d.z);SK.arrow.rotation.y=T;
  if(Math.hypot(S.x-d.x,S.z-d.z)<1.8){SK.carry=false;SV.sk.par++;save();spawnBurst('heart',new THREE.Vector3(d.x,1.5,d.z),0xFFFFFF,{n:7,size:.3});spawnBurst('sparkle',new THREE.Vector3(d.x,1.5,d.z),0xFFD36A,{n:8});setPose('cheerUp',1.2);sfx.plink&&sfx.plink();tag('Delivered! '+SV.sk.par+' of 3');if(typeof payOnce==='function'){payOnce('skp'+SV.sk.par,1);if(SV.sk.par>=3){payOnce('skp9',5);card('All parcels delivered!',2.4)}}skRender()}}}
function skStep(dt){SK.w+=((SK.in?1:0)-SK.w)*Math.min(1,dt*2.5);if(!SK.in)return;const t=T,night=clamp(cur.n,0,1);
 skQuest(dt);
 /* reminders and the pretend agent */
 if(SK.rem&&t>SK.rem){SK.rem=0;tag('Reminder: time to stretch!');setPose('cheerUp',1.4);flash('happy',1.6);sfx.bell&&sfx.bell();spawnBurst('heart',new THREE.Vector3(S.x,1.5,S.z),0xFFFFFF,{n:6,size:.3});if(typeof payOnce==='function')payOnce('skr1',1)}
 if(SK.ag){const u=t-SK.ag.t0,ph=u<1.6?0:u<3.2?1:u<4.8?2:3;SK.lamps.forEach((l,k)=>{l.m.material.emissive.setHex(l.c);l.m.material.emissiveIntensity=(ph===k?1.6:ph>k?.7:.1)});
  if(ph!==SK.ag.ph){SK.ag.ph=ph;tag(['An agent starts: thinking...','Reading the files...','Editing: making the change...','Done! The agent has finished'][ph]);if(ph===3&&typeof payOnce==='function')payOnce('skw1',1)}
  if(u>6.4){SK.ag=null;SK.lamps.forEach(l=>l.m.material.emissiveIntensity=.1)}}
 /* lanterns: walk close to light one; lit ones stay lit */
 SK.lant.forEach(o=>{const lit=SV.sk.lit.includes(o.i);if(!lit&&Math.hypot(S.x-(SKX+o.x),S.z-o.z)<1.7){SV.sk.lit.push(o.i);save();spawnBurst('sparkle',new THREE.Vector3(SKX+o.x,1.5,o.z),0xFFD36A,{n:8,size:.18});sfx.plink&&sfx.plink();const n=skLit();tag('Lantern lit '+n+'/'+SK.lant.length);skRender();if(typeof payOnce==='function'){payOnce('skl'+o.i,1);if(n===SK.lant.length){payOnce('skl99',5);card('Every lantern is lit!',2.4)}}}
  const on=SV.sk.lit.includes(o.i);o.m.emissiveIntensity=on?.7+night*1.4+Math.sin(t*2+o.i)*.05:.05;o.gl.material.opacity=on?(.25+night*.5):0});
 SK.win.forEach(m=>m.emissiveIntensity=.15+night*1.5);if(SK.lamp&&t<(SK.lampT||0))SK.lamp.material.emissiveIntensity=1.2+Math.sin(t*10)*.5;else if(SK.lamp)SK.lamp.material.emissiveIntensity=.8+night*1.2;
 /* camera follows Lumi gently and keeps the web in view */
 const k=1-Math.exp(-dt*2.6),lx=S.x-SKX,far=clamp(Math.hypot(lx,S.z)/10,0,1);GL.until=T+1e9;GL.y=.4;GL.x+=((SKX+lx*(.5+.2*far))-GL.x)*k;GL.z+=((S.z*(.55+.15*far))-GL.z)*k;GL.zoom=CAM.tZ=1.25;
 if(!document.querySelector('#feP:not([hidden]),#avD:not([hidden]),#srD:not([hidden]),#wmD:not([hidden]),#skI:not([hidden])')&&t>SK.vt){SK.vt=t+.25;const sr=stage.getBoundingClientRect(),pr=skEl.getBoundingClientRect();CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}
 if(!RM){SK.boats.forEach(b=>{b.g.position.y=b.y+Math.sin(t*1.3+b.ph)*.04;b.g.rotation.z=Math.sin(t*1.1+b.ph)*.04});SK.crane.rotation.y=Math.sin(t*.35)*.9;SK.hook[1].position.y=-1.2+Math.sin(t*1.4)*.08;if(SK.beam)SK.beam.rotation.y=t*.8;if(SK.flag)SK.flag.rotation.y=Math.sin(t*3)*.4;
  SK.rip.forEach(r=>{r.t+=dt;const u=(r.t%7)/2.4;if(u<1){r.m.visible=true;r.m.scale.setScalar(.3+u*1.5);r.m.material.opacity=(1-u)*.45;r.m.position.x=r.x;r.m.position.z=r.z}else r.m.visible=false})}}
const _sanSK=santaStep;santaStep=function(dt){_sanSK(dt);skStep(dt)};
/* chips and tap targets */
$('#skTools').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>skGo(+b.dataset.i));
const _fTsk=fTargets;fTargets=function(){const o=_fTsk();if(SK.in&&skInfo.hidden)SKH.forEach((h,i)=>o.push({p:new THREE.Vector3(SKX+h.cx,1.1,h.cz),loc:'stilt',sz:2,fn:()=>skGo(i)}));return o};
window.stiltDebug={recap:skRecap,enter:()=>{S.loc==='home'?skGate():tag('Go home first')},leave:()=>skLeave(),open:skOpen,go:skGo,ok:skOK,near:skNear,state:()=>({in:SK.in,par:SV.sk.par,carry:!!SK.carry,lit:skLit(),dem:SV.sk.dem.slice(),loc:S.loc,x:+(S.x-SKX).toFixed(2),z:+S.z.toFixed(2)})};
