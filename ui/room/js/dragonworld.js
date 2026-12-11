/* ================= D1: the Dragon Roost (Dragon World, checkpoint 1) =================
   A round island on top of a cloud sea: a small volcano with a lava glow, a waterfall off the edge, a tower, the Keeper's
   hut, a nest with five sleeping dragons, a ring-course arch, the sky-route gate and four launch pads. Everything is drawn
   in code (soft pastel clay, like the other worlds). Lumi walks, taps a dragon to say hi (it wakes for a moment and says
   its line) and meets Juno, the keeper, through the cast system. Flying comes in the next checkpoints.
   Soft rules: nothing can fail, reduced motion keeps everything still, nothing here needs more than one tap.
   Design: design/dragon-world-design.md. Numbers: dragon-config.js. */
const DWX=-340,DWR=15.6;
SV.dw=(function(){const r=RAW_SAVE.dw&&typeof RAW_SAVE.dw==='object'?RAW_SAVE.dw:{},ids=DRAGONS.map(d=>d.id);
 const bond={};ids.forEach(id=>{const b=r.bond&&r.bond[id];bond[id]=typeof b==='number'&&isFinite(b)?Math.max(0,Math.min(3,b)):0});
 return{v:Number.isInteger(r.v)&&r.v>=0&&r.v<1e6?r.v:0,hi:(Array.isArray(r.hi)?r.hi:[]).filter(id=>ids.includes(id)),dragon:ids.includes(r.dragon)?r.dragon:'sunny',bond,fl:Number.isInteger(r.fl)&&r.fl>=0&&r.fl<1e6?r.fl:0,cd:Number.isInteger(r.cd)&&r.cd>=0&&r.cd<1e6?r.cd:0,tips:r.tips?1:0,sw:r.sw?1:0,bs:Number.isInteger(r.bs)&&r.bs>=0&&r.bs<1e5?r.bs:0,st:Number.isInteger(r.st)&&r.st>=0&&r.st<100?r.st:0,rt:(Array.isArray(r.rt)?r.rt:[]).filter(x=>typeof x==='string'&&x.length<12).slice(0,12)}})();
const DW={in:false,fly:0,pk:0,pi:0,busy:false,w:0,vt:0,dr:[],clouds:[],drops:[],puffs:[],lamps:[],glow:null,gateDisc:null,bubD:null,bubT:0,said:''};
const DWG=new THREE.Group();DWG.position.x=DWX;DWG.visible=false;scene.add(DWG);
const dwSph=new THREE.SphereGeometry(1,12,9);
const dwM=(g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,p=DWG)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o};
const dwEm=(c,i=.6)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,emissive:c,emissiveIntensity:i});
const dwObst=(x,z,r,h=3)=>obst.push({x:DWX+x,z,r,h,loc:'roost'});
const dwStone=mat(0xEFE6D6,.9),dwStoneD=mat(0xC9B79C,.9),dwRock=mat(0xC9A27E,.95),dwMoss=mat(0x8FD083,.9),dwWood=mat(0xC98A5E,.9);
/* --- the island: grass top, rim, a rock cone underneath --- */
{dwM(cvCyl,mat(0xA6DE96,.9),0,-.3,0,DWR,.6,DWR);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(DWR,.28,8,56),mat(0xEAD9B8,.9));rim.rotation.x=PI/2;rim.position.y=-.02;DWG.add(rim);
 dwM(cvCyl,mat(0xF4EAD8,.9),0,.02,0,6.6,.05,6.6);
 const cone=dwM(cvCone,dwRock,0,-8.6,0,DWR-.2,16,DWR-.2);cone.rotation.x=PI;
 [[.4,2.5,.55],[2.1,4.2,.7],[3.6,3,.6],[5.3,5.2,.8],[.9,7.2,.5],[4.6,8.6,.6]].forEach(([a,d,s])=>{const r=(DWR-.2)*(1-d/16)*.96;dwM(dwSph,mat(0xB88C68,.95),Math.cos(a)*r,-.6-d,Math.sin(a)*r,s*1.6,s*1.1,s*1.6)});
 /* moss drips on the rim */
 for(let i=0;i<14;i++){const a=i/14*PI*2+.2;dwM(dwSph,mat(0x8FD083,.9),Math.cos(a)*(DWR-.25),-.5,Math.sin(a)*(DWR-.25),.5+(i%3)*.15,.45,.5+(i%2)*.15)}}
/* --- the volcano (back left), with a glowing crater and a few puffs of smoke --- */
{const vx=-9,vz=-9,v=new THREE.Mesh(new THREE.CylinderGeometry(.9,4.5,5.2,18),mat(0x9A7466,.95));v.position.set(vx,2.6,vz);DWG.add(v);
 dwM(cvCyl,dwEm(0xFF7A3D,.9),vx,5.18,vz,.78,.1,.78);
 dwM(dwSph,mat(0x7C5A50,.95),vx+1.3,.9,vz+1.7,1.2,.8,1.2);dwM(dwSph,mat(0x7C5A50,.95),vx-2.2,.8,vz+.8,1,.7,1);
 const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFF8A4A,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));gl.scale.set(4.4,4.4,1);gl.position.set(vx,5.5,vz);DWG.add(gl);DW.glow=gl;
 for(let i=0;i<4;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFFFFF,transparent:true,opacity:0,depthWrite:false}));s.scale.set(1.6,1.6,1);DWG.add(s);DW.puffs.push({s,t:i*1.6,x:vx,z:vz})}
 dwObst(vx,vz,3.9,6.5)}
/* --- a stream from the volcano foot to the edge, and the waterfall off the rim --- */
{const ax=-5.5,az=-7.6,bx=4.6,bz=-DWR+.2,dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),s=dwM(cvBox,mat(0x8FD8FF,.3),(ax+bx)/2,.045,(az+bz)/2,1.1,.04,L);s.rotation.y=Math.atan2(dx,dz);
 dwM(cvBox,new THREE.MeshStandardMaterial({color:0xB4E8FF,roughness:.3,transparent:true,opacity:.78}),bx,-6.4,bz-.15,1.3,13.4,.3);
 for(let i=0;i<6;i++){const d=dwM(dwSph,new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:.8}),bx,-i*2.2,bz-.15,.2,.35,.2);DW.drops.push({m:d,t:i/6,x:bx,z:bz-.15})}
 dwM(dwSph,new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:.35,depthWrite:false}),bx,-13,bz-.3,1.4,.7,1.4)}
/* --- the tower (back right) --- */
{const tx=10,tz=-8.5;dwM(cvCyl,dwStone,tx,2.9,tz,1.25,5.8,1.25);dwM(cvCyl,dwStoneD,tx,.4,tz,1.4,.8,1.4);dwM(cvCyl,dwStoneD,tx,5.9,tz,1.5,.35,1.5);
 dwM(cvCone,mat(0xE4572E,.85),tx,7,tz,1.8,2,1.8);dwM(cvBox,dwEm(0xFFE9A0,.35),tx,3.9,tz+1.2,.4,.6,.1);dwM(cvBox,dwEm(0xFFE9A0,.35),tx+1.2,2.6,tz,.1,.5,.4);
 dwM(cvBox,mat(0xFF8FB8,.8),tx,8.6,tz,.55,.32,.04).position.x=tx+.3;dwM(cvCyl,dwWood,tx,8.1,tz,.04,1.2,.04);dwObst(tx,tz,1.55,10)}
/* --- Juno's hut (north) --- */
{const hx=0,hz=-11.8,g=new THREE.Group();g.position.set(hx,0,hz);DWG.add(g);dwM(cvBox,mat(0xFFE3C4,.85),0,1.1,0,3.2,2.2,2.6,g);const rf=dwM(cvCone,mat(0x2FA39A,.8),0,2.95,0,2.9,1.5,2.5,g);rf.geometry=new THREE.ConeGeometry(1,1,4);rf.rotation.y=PI/4;
 dwM(cvBox,mat(0xA0643C,.85),0,.7,1.32,.7,1.4,.06,g);dwM(cvBox,dwEm(0xFFE9A0,.3),-1,1.3,1.32,.5,.5,.05,g);dwM(cvBox,dwEm(0xFFE9A0,.3),1,1.3,1.32,.5,.5,.05,g);
 const sg=new THREE.Mesh(new THREE.PlaneGeometry(2.2,.6),cvSign('DRAGON KEEPER',3.6,1,'#FFF3E6','#1F7A72'));sg.position.set(0,2.3,1.33);sg.rotation.x=-.1;g.add(sg);dwObst(hx,hz,2.1,4.2)}
/* --- the picker board beside the hut --- */
{const bx=3.6,bz=-10;[-.7,.7].forEach(o=>dwM(cvCyl,dwWood,bx+o,.8,bz,.06,1.6,.06));dwM(cvBox,mat(0xFFF3E6,.85),bx,1.45,bz,1.9,.9,.08);
 const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.7),cvSign('CHOOSE A DRAGON',3.6,1,'#FFF3E6','#B3541E'));sg.position.set(bx,1.45,bz+.05);DWG.add(sg);dwObst(bx,bz,.9,2.6)}
/* --- ring-course arch (east) and sky-route gate (south) --- */
{const ax=10.8,az=3;[az-2.1,az+2.1].forEach(z=>{dwM(cvCyl,dwStoneD,ax,1.1,z,.28,2.2,.28);dwObst(ax,z,.45,5)});
 const r=new THREE.Mesh(new THREE.TorusGeometry(1.95,.24,10,36),mat(0xFFC93C,.6));r.rotation.y=PI/2;r.position.set(ax,2.6,az);DWG.add(r);
 const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.5),cvSign('RING COURSE',3.6,1,'#FFF3E6','#B07A00'));sg.position.set(ax-.28,.9,az);sg.rotation.y=-PI/2;DWG.add(sg);
 const gx=0,gz=12.6;[-2.9,2.9].forEach(x=>{dwM(cvCyl,dwStone,gx+x,1.5,gz,.34,3,.34);dwObst(gx+x,gz,.5,4.5)});
 const g=new THREE.Mesh(new THREE.TorusGeometry(2.9,.3,10,40),mat(0xFFB347,.6));g.position.set(gx,3.2,gz);DWG.add(g);
 const d=new THREE.Mesh(new THREE.CircleGeometry(2.7,32),new THREE.MeshBasicMaterial({color:0xFFE9B0,transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));d.position.set(gx,3.2,gz);DWG.add(d);DW.gateDisc=d;
 const gs=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.62),cvSign('SKY ROUTES',3.6,1,'#FFF3E6','#B3541E'));gs.position.set(gx,.95,gz+.4);gs.rotation.x=-.1;DWG.add(gs)}
/* --- four launch pads (west) --- */
[-5.5,-1.9,1.9,5.5].forEach((z,i)=>{const px=-11.6+Math.abs(z)*-.12;dwM(cvCyl,mat(0xFFE6A8,.85),px,.06,z,1.2,.12,1.2);const rg=new THREE.Mesh(new THREE.TorusGeometry(1.2,.07,6,28),mat(0xFFB347,.8));rg.rotation.x=PI/2;rg.position.set(px,.13,z);DWG.add(rg);
 dwM(cvCyl,dwWood,px-1.4,.8,z,.05,1.6,.05);dwM(cvBox,mat([0xFF8FB8,0x7FD6FF,0xFFD36A,0xB59AE8][i],.8),px-1.2,1.45,z,.4,.26,.03)});
/* --- lantern posts around the plaza (they glow more at night) --- */
for(let i=0;i<7;i++){const a=i/7*PI*2+.4,x=Math.cos(a)*7.6,z=Math.sin(a)*7.6;if(Math.hypot(x-0,z-12.6)<3)continue;dwM(cvCyl,dwWood,x,.7,z,.05,1.4,.05);const m=new THREE.MeshStandardMaterial({color:0xFFD36A,roughness:.5,emissive:0xFFD36A,emissiveIntensity:.1});dwM(dwSph,m,x,1.5,z,.16);DW.lamps.push(m)}
/* --- bushes and flowers (decor, nothing to bump into) --- */
{let k=7;const rnd=()=>(k=(k*16807)%2147483647)/2147483647,keep=[[-9,-9,5.2],[10,-8.5,2.6],[0,-11.8,3.4],[10.8,3,3.2],[0,12.6,4.4],[-12,0,8],[0,0,6.9]];
 for(let i=0;i<40;i++){const a=rnd()*PI*2,r=8.4+rnd()*5.6,x=Math.cos(a)*r,z=Math.sin(a)*r;if(keep.some(q=>Math.hypot(x-q[0],z-q[1])<q[2]))continue;
  if(i%3===0)dwM(dwSph,mat(0x7FC97A,.9),x,.35,z,.55+rnd()*.3,.45,.55+rnd()*.3);else dwM(dwSph,mat([0xFF8FB8,0xFFE08A,0xFFFFFF,0xC9A8F0][i%4],.8),x,.12,z,.11)}}
/* --- the nest: five moss mounds with a sleeping dragon on each --- */
const dwZ=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.font='bold 46px system-ui,sans-serif';g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='rgba(120,90,170,.7)';g.lineWidth=6;g.strokeText('z',32,46);g.fillText('z',32,46);return new THREE.CanvasTexture(c)})();
DRAGONS.forEach((d,i)=>{const a=-PI/2+i/5*PI*2+.0,mx=Math.cos(a)*4.8,mz=Math.sin(a)*4.8,m=dwM(cvCyl,dwMoss,mx,.16,mz,1.9,.32,1.9);
 const rg=new THREE.Mesh(new THREE.TorusGeometry(1.8,.2,8,28),mat(0xD9B87A,.9));rg.rotation.x=PI/2;rg.position.set(mx,.34,mz);DWG.add(rg);
 const o=dgBuild(d);o.g.position.set(mx,.3,mz);o.g.rotation.y=Math.atan2(mx,mz);DWG.add(o.g);dwObst(mx,mz,1.9,2.4);
 DW.dr.push(Object.assign(o,{d,i,x:DWX+mx,z:mz,lx:mx,rot0:Math.atan2(mx,mz),wake:0,ph:i*1.3,zt:i*.9,base:d.size}))});
/* --- a sea of clouds and a few far islets, so the roost floats --- */
{const cm=new THREE.MeshStandardMaterial({color:0xFFFFFF,roughness:1,emissive:0xFFEEE6,emissiveIntensity:.25});
 dwM(cvCyl,new THREE.MeshBasicMaterial({color:0xFFE9DD}),0,-19,0,300,.2,300);
 for(let i=0;i<26;i++){const a=i*2.399,r=22+(i%7)*7+i*.8,y=-7-(i%5)*2.2,s=4+(i%4)*1.8,g=new THREE.Group();g.position.set(Math.cos(a)*r,y,Math.sin(a)*r);DWG.add(g);
  dwM(dwSph,cm,0,0,0,s*1.5,s*.5,s,g);dwM(dwSph,cm,s*.9,s*.1,s*.3,s*.9,s*.4,s*.7,g);dwM(dwSph,cm,-s*.8,0,-s*.2,s*.8,s*.35,s*.6,g);DW.clouds.push({g,sp:.15+(i%5)*.04,r,a})}
 [[-44,6,-30,6],[38,3,-38,5],[50,9,24,4]].forEach(([x,y,z,s],i)=>{const g=new THREE.Group();g.position.set(x,y,z);DWG.add(g);dwM(cvCyl,mat(0xA6DE96,.9),0,0,0,s,.5,s,g);const c=dwM(cvCone,dwRock,0,-s*.6,0,s,s*1.2,s,g);c.rotation.x=PI;
  if(i===0){dwM(cvCyl,dwStone,s*.3,1.4,0,.6,2.4,.6,g);dwM(cvCone,mat(0x7A6CCF,.8),s*.3,3.1,0,.9,1,.9,g)}})}
/* the sky takes a warm peach tint (a deeper violet at night) */
DW.tint=new THREE.Color();const _festEnvDW=festEnv;festEnv=function(){_festEnvDW();if(DW.w>.002){DW.tint.setHex(0xFFD9C2).lerp(_c2.setHex(0x35264F),clamp(cur.n,0,1));cur.sky.lerp(DW.tint,DW.w*.85)}};
/* --- where Lumi may walk --- */
const dwZoom=()=>innerWidth<innerHeight*.8?1.5:1.35;
const dwOK=(x,z)=>Math.hypot(x-DWX,z)<DWR-.6;
const _blockedDW=blocked;blocked=function(x,z){if(S.loc!=='roost')return _blockedDW(x,z);for(let k=0;k<2;k++)for(const o of obst){if(o.loc!=='roost'||o.r<.1)continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+.6*S.sc;if(d<m){const kk=d>1e-3?m/d:1;x=o.x+(d>1e-3?dx*kk:m);z=o.z+(d>1e-3?dz*kk:0)}}
 const ddx=x-DWX,rr=Math.hypot(ddx,z),R=DWR-.9;if(rr>R){x=DWX+ddx*R/rr;z*=R/rr}return[x,z]};
/* --- panel, pad, speech bubble --- */
const dwCss=document.createElement('style');dwCss.textContent='#dwd{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(560px,calc(100% - 24px));z-index:5;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:10px 14px;font-size:14px;color:#3d3431}#dwd[hidden]{display:none}#dwd .bkHd{display:flex;align-items:center;gap:6px;flex-wrap:wrap}#dwd .bkHd b{flex:1 1 100%;font-size:14px}#dwd .b{padding:10px 12px;font-size:13px;min-height:44px;flex:1 1 0;text-align:center}#dwd .bkRow{display:flex;gap:6px;margin-top:6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}#dwd .bkN{flex:0 0 auto;white-space:nowrap}#dwd .bkHint{margin:6px 0 2px;font-size:12px;opacity:.85;line-height:1.4}#dwd.min .bkRow,#dwd.min .bkHint{display:none}@media(max-height:620px){#dwd .bkHint{display:none}}@media(max-height:450px){#dwd{padding:6px 10px;border-radius:16px}#dwd .b{min-height:40px;padding:4px 10px}}#dwPad{position:fixed;right:max(14px,env(safe-area-inset-right));z-index:6;width:150px;height:150px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:4px;touch-action:none}#dwPad[hidden]{display:none}#dwPad .pd{border:0;border-radius:16px;background:rgba(255,255,255,.88);box-shadow:0 4px 12px rgba(60,30,80,.25);font-size:20px;color:#3d3431;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none}#dwPad .pd:active{background:#FFC9E6}#dwPad .u{grid-column:2;grid-row:1}#dwPad .l{grid-column:1;grid-row:2}#dwPad .r{grid-column:3;grid-row:2}#dwPad .d{grid-column:2;grid-row:3}body.roost #mm,body.roost #bFest,body.roost #bKing,body.roost #bTour{display:none}body.roost #dsChip,body.roost #feChip{right:auto;left:12px}body.roost #dsChip{top:calc(150px + var(--sat))}body.roost #feChip{top:calc(196px + var(--sat))}@media(max-height:450px){body.roost #dsChip,body.roost #feChip{display:none}body.roost:has(#dwd.min) #dsChip,body.roost:has(#dwd.min) #feChip{display:flex}}';document.head.appendChild(dwCss);
const dwEl=document.createElement('div');dwEl.id='dwd';dwEl.hidden=true;dwEl.setAttribute('role','dialog');dwEl.setAttribute('aria-label','Dragon Roost');
dwEl.innerHTML='<div class="bkHd"><b id="dwT">Dragon Roost</b><button type="button" class="b" id="dwHide" aria-expanded="true" aria-label="Hide or show the panel">Hide</button><button type="button" class="b" id="dwWorlds">Worlds</button><button type="button" class="b" id="dwLeave" aria-label="Leave the Dragon Roost">Leave</button></div><div class="bkRow" id="dwTools"><button type="button" class="b bkN" data-k="pick">Choose a dragon</button><button type="button" class="b bkN" data-k="juno">Say hi to Juno</button>'+DRAGONS.map((d,i)=>'<button type="button" class="b bkN" data-i="'+i+'">'+d.n+'</button>').join('')+'<button type="button" class="b bkN" data-k="view">The view</button></div><p class="bkHint" id="dwHint"></p>';
$('#menu').parentElement.appendChild(dwEl);
const dwPad=document.createElement('div');dwPad.id='dwPad';dwPad.hidden=true;dwPad.setAttribute('role','group');dwPad.setAttribute('aria-label','Walk Lumi');
dwPad.innerHTML=[['ArrowUp','▲','Walk forward','u'],['ArrowLeft','◀','Walk left','l'],['ArrowDown','▼','Walk back toward you','d'],['ArrowRight','▶','Walk right','r']].map(a=>'<button type="button" class="pd '+a[3]+'" data-k="'+a[0]+'" aria-label="'+a[2]+'">'+a[1]+'</button>').join('');document.body.appendChild(dwPad);
dwPad.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();keys[k]=true;try{b.setPointerCapture(e.pointerId)}catch(x){}wake()},off=()=>{keys[k]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();keys[k]=true;wake()}});b.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')keys[k]=false})});
function dwPadPos(){if(!DW.in||DW.pk||DW.fly){dwPad.hidden=true;return}dwPad.hidden=!!DW.busy;const r=dwEl.getBoundingClientRect();dwPad.style.bottom=Math.max(8,innerHeight-r.top+8)+'px'}
$('#dwHide').onclick=()=>{const m=dwEl.classList.toggle('min');$('#dwHide').textContent=m?'Show':'Hide';$('#dwHide').setAttribute('aria-expanded',m?'false':'true');dwPadPos()};
setInterval(dwPadPos,350);addEventListener('resize',dwPadPos);
const dwBub=document.createElement('div');dwBub.id='dwB';dwBub.hidden=true;dwBub.setAttribute('role','status');
dwBub.style.cssText='position:absolute;left:0;top:0;z-index:3;pointer-events:none;max-width:240px;padding:8px 12px;border-radius:16px;background:rgba(255,255,255,.96);color:#3d3431;font:600 13px/1.35 system-ui,sans-serif;box-shadow:0 4px 14px rgba(60,80,120,.25);transform:translate(-50%,-100%)';document.body.appendChild(dwBub);
function dwRender(){const n=SV.dw.hi.length;$('#dwHint').textContent=n<DRAGONS.length?('Five dragons are asleep in the nest. '+(UXT?'Tap':'Click')+' one to say hi ('+n+' of 5 met).'):'You have met all five dragons. Tap Choose a dragon, then Ride to fly.'}
/* --- gate, enter, leave --- */
function dwGate(){if(DW.in||DW.busy)return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 tag('The Sky Boat rises above the clouds...');DW.busy=true;bkFadeDo(()=>{DW.busy=false;dwEnter()})}
function dwEnter(){dwHookJuno();DW.junoPk=0;wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='roost';S.x=DWX;S.z=8.6;DW.in=true;DWG.visible=true;document.body.classList.add('roost');GL.until=T+1e9;GL.x=DWX;GL.z=2;GL.y=.4;GL.zoom=CAM.tZ=dwZoom();camT.set(DWX,.4,2);CAM.tAz=0;CAM.tEl=.72;CR.next=T+9999;festUI();dwEl.hidden=false;dwEl.classList.toggle('min',innerHeight<450);$('#dwHide').textContent=innerHeight<450?'Show':'Hide';dwRender();flash('happy',1.6);setPose('cheerUp',1.2);hopSmall();card('Dragon Roost',RM?1.2:2);SV.dw.v++;save();if(typeof wmSeen==='function')wmSeen('roost')}
function dwLeave(cb){if(!DW.in||DW.busy)return;if(DW.fly||DW.pend){tag('Land first');return}DW.busy=true;bkFadeDo(()=>{DW.busy=false;dwExit();cb&&cb()})}
function dwExit(){dwPkClose(true);dwSay(-1);DW.in=false;DWG.visible=false;S.hop=null;S.path=[];S.loc='home';S.x=-.6;S.z=7.4;document.body.classList.remove('roost');GL.until=0;CAM.tAz=0;CAM.tEl=.82;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;dwEl.hidden=true;dwPad.hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelDW=travel;travel=function(to,cb){if(S.loc==='roost'){dwLeave(()=>_travelDW(to,cb));return}return _travelDW(to,cb)};
const _festUIDW=festUI;festUI=function(){_festUIDW();if(S.loc==='roost'){$('#verbs').hidden=true;$('#top h1').textContent='Dragon Roost'}};
$('#dwLeave').onclick=()=>dwLeave();$('#dwWorlds').onclick=()=>{if(typeof wmOpen==='function')wmOpen()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&DW.in&&!DW.busy&&!DW.pk&&!(typeof TOUR!=='undefined'&&TOUR.on)&&!S.menu&&(typeof wmEl==='undefined'||wmEl.hidden))dwLeave()});
/* --- dragons: walk up, it wakes for a moment, says its line --- */
function dwSay(i){const n=DW.dr[i];DW.dr.forEach(o=>{if(o!==n)o.wake=0});if(!n){DW.bubD=null;dwBub.hidden=true;return}
 n.wake=T+(RM?4:3.4);DW.bubD=n;DW.bubT=T+(RM?6:4.6);dwBub.textContent=n.d.n+': '+n.d.line;
 const dx=S.x-n.x,dz=S.z-n.z;lumi.rotation.y=Math.atan2(-dx,-dz);flash('happy',1.4);if(!RM)setPose('wave',1.2);sfx.plink&&sfx.plink();
 spawnBurst('heart',new THREE.Vector3(n.x,1.8*n.base,n.z),0xFFFFFF,{n:5,size:.3});
 dwMeet(n)}
function dwMeet(n){if(!SV.dw.hi.includes(n.d.id)){SV.dw.hi.push(n.d.id);save();if(typeof payOnce==='function')payOnce('dwm'+n.d.id,1);dwRender();if(SV.dw.hi.length===DRAGONS.length){if(typeof payOnce==='function')payOnce('dwall',3);card('You met all five dragons!',2.4)}}}
function dwGo(i){const n=DW.dr[i],a=Math.atan2(n.lx,n.z),r=Math.hypot(n.lx,n.z)+3;goFor('roost',DWX+Math.sin(a)*r,Math.cos(a)*r,()=>dwSay(i))}
function dwView(){goFor('roost',DWX-9.2,0,()=>{lumi.rotation.y=-PI/2;flash('happy',1.4);tag('The sea of clouds. Soon you can fly out over it.')})}
$('#dwTools').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>dwGo(+b.dataset.i));
$('#dwTools').querySelector('[data-k=view]').onclick=dwView;
$('#dwTools').querySelector('[data-k=juno]').onclick=()=>{const n=typeof CASTN!=='undefined'&&CASTN.find(q=>q.c.id==='juno');if(!n)return;goFor('roost',n.x,n.z+1.4,()=>castTalk(n))};
const _fTdw=fTargets;fTargets=function(){const o=_fTdw();if(DW.in&&!DW.fly){DW.dr.forEach((n,i)=>o.push({p:new THREE.Vector3(n.x,1.1*n.base,n.z),loc:'roost',nm:'Say hi to '+n.d.n,sz:1.7,fn:()=>dwGo(i)}));
 o.push({p:new THREE.Vector3(DWX+3.6,1.9,-10),loc:'roost',nm:'Choose a dragon',sz:1.8,fn:()=>goFor('roost',DWX+3.6,-8.2,()=>dwPkOpen())});
 o.push({p:new THREE.Vector3(DWX,2.6,12.6),loc:'roost',nm:'Sky routes',sz:2.2,fn:()=>goFor('roost',DWX,10.4,()=>tag('Fly out along a glowing sky route to visit another world. Tap the arrow chip to pick where.'))});
 o.push({p:new THREE.Vector3(DWX+10.8,2.4,3),loc:'roost',nm:'Ring course',sz:2,fn:()=>goFor('roost',DWX+8.6,3,()=>tag('Ride a dragon and fly through the golden ring to start the ring course'))})}return o};
/* --- the picker (checkpoint 2): five cards in a swipe row; the real dragon wakes, turns to face you and sways above the sheet --- */
const dwPkCss=document.createElement('style');dwPkCss.textContent='#dwPk{position:absolute;left:0;right:0;bottom:0;z-index:7;--cw:min(72vw,320px);background:rgba(255,255,255,.96);backdrop-filter:blur(8px);border-radius:22px 22px 0 0;box-shadow:0 -8px 30px rgba(60,30,80,.25);padding:8px 0 calc(10px + env(safe-area-inset-bottom));color:#3d3431;font-size:14px}#dwPk[hidden]{display:none}body.dwpk #dsChip,body.dwpk #feChip{display:none!important}#dwPk .pkH{padding:2px 16px 0;font-weight:800;font-size:15px}#dwPkT{position:relative;display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px calc(50% - var(--cw)/2);scrollbar-width:none;overscroll-behavior-x:contain;touch-action:pan-x}#dwPkT::-webkit-scrollbar{display:none}.pkC{flex:0 0 var(--cw);scroll-snap-align:center;border:3px solid transparent;border-radius:18px;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 40%,#fff),#fff);padding:10px 12px;text-align:left;font:inherit;color:inherit;cursor:pointer;display:flex;flex-direction:column;gap:4px;opacity:.62;transform:scale(.95);transition:opacity .2s,transform .2s}.pkC.on{opacity:1;transform:none;border-color:var(--c)}.pkN{font-weight:800;font-size:18px}.pkN em{font-style:normal;font-size:11px;font-weight:700;background:#fff;border-radius:8px;padding:2px 6px;margin-left:6px;color:#8a5a2b}.pkP{font-size:12px;line-height:1.35;opacity:.85}.pkS{display:flex;align-items:center;gap:8px;font-size:12px}.pkS b{width:44px;font-weight:600}.pp{display:flex;gap:3px}.pp i{width:14px;height:8px;border-radius:4px;background:rgba(0,0,0,.12)}.pp i.on{background:var(--c);filter:saturate(1.5) brightness(.88)}.hr{font-size:18px;letter-spacing:3px;color:rgba(0,0,0,.16)}.hr .on{color:#FF6FA3}.pkF{display:flex;gap:8px;padding:2px 14px 0;align-items:center}.pkF button{min-width:56px;min-height:56px;border:0;border-radius:16px;background:#FFE9DD;font:700 16px system-ui,sans-serif;color:#3d3431;cursor:pointer}#dwRide{flex:1;background:#FFC24A!important;font-size:17px!important;font-weight:800!important}.pkF .pkX{font-size:13px;min-width:64px}@media(max-height:450px){#dwPk{left:auto;top:0;width:min(50%,420px);--cw:min(40vw,270px);border-radius:22px 0 0 22px;display:flex;flex-direction:column;justify-content:center;padding:6px 0}#dwPk .pkH{display:none}.pkC{padding:8px 12px;gap:3px}.pkF button{min-height:52px}}';document.head.appendChild(dwPkCss);
const dwPk=document.createElement('div');dwPk.id='dwPk';dwPk.hidden=true;dwPk.setAttribute('role','dialog');dwPk.setAttribute('aria-label','Choose a dragon');
dwPk.innerHTML='<div class="pkH">Choose a dragon friend</div><div id="dwPkT" aria-label="Dragons, swipe sideways"></div><div class="pkF"><button type="button" id="dwPkL" aria-label="Previous dragon">◀</button><button type="button" id="dwRide">Ride</button><button type="button" id="dwPkR" aria-label="Next dragon">▶</button><button type="button" class="pkX" id="dwPkX">Close</button></div>';
$('#menu').parentElement.appendChild(dwPk);
const dwPkT=$('#dwPkT');
const dwStat=d=>{const m=d.m,P=v=>Math.max(1,Math.min(5,Math.round(v)));return[['Speed',P(3+(m.cruise*(.5+.5*m.boost)-1)*10)],['Turn',P(3+(m.turn-1)*10)],['Glide',P(3+(1/m.glideSink-1)*2.5)]]};
const dwPips=n=>{let s='';for(let k=1;k<=5;k++)s+='<i'+(k<=n?' class="on"':'')+'></i>';return s};
const dwHearts=id=>{const b=SV.dw.bond[id]||0;let s='';for(let k=0;k<3;k++)s+='<span'+(b>=k+1?' class="on"':'')+' aria-hidden="true">♥</span>';return'<span class="hr" role="img" aria-label="'+Math.floor(b)+' of 3 hearts">'+s+'</span>'};
function dwPkCards(){dwPkT.innerHTML=DRAGONS.map((d,i)=>'<button type="button" class="pkC" data-i="'+i+'" style="--c:#'+d.col.toString(16).padStart(6,'0')+'"><span class="pkN">'+d.n+(SV.dw.dragon===d.id?'<em>your dragon</em>':'')+'</span><span class="pkP">'+d.pers+'</span>'+dwStat(d).map(s=>'<span class="pkS"><b>'+s[0]+'</b><span class="pp" role="img" aria-label="'+s[0]+' '+s[1]+' of 5">'+dwPips(s[1])+'</span></span>').join('')+dwHearts(d.id)+'</button>').join('');
 dwPkT.querySelectorAll('.pkC').forEach(c=>c.onclick=()=>dwPkSet(+c.dataset.i,true))}
const dwPkZoom=()=>innerHeight<450?.36:innerWidth<innerHeight*.8?.46:.38;
function dwPkSet(i,sc,inst){i=clamp(i,0,DRAGONS.length-1);const n=DW.dr[i];DW.pi=i;DW.dr.forEach(o=>{if(o!==n)o.wake=0});n.wake=T+1e9;DW.bubD=n;DW.bubT=T+1e9;dwBub.textContent=n.d.n+': '+n.d.line;dwBub.hidden=false;dwMeet(n);
 DW.look={x:n.lx+(innerHeight<450?1.5:0),z:n.z,zoom:dwPkZoom(),el:.72,az:0,y:.9};DW.looked=1;
 const cs=[...dwPkT.children];cs.forEach((c,k)=>c.classList.toggle('on',k===i));$('#dwRide').textContent='Ride '+n.d.n;$('#dwPkL').disabled=i===0;$('#dwPkR').disabled=i===DRAGONS.length-1;
 if(sc){const c=cs[i];dwPkT.scrollTo({left:c.offsetLeft+c.offsetWidth/2-dwPkT.clientWidth/2,behavior:inst||RM?'auto':'smooth'})}}
dwPkT.addEventListener('scroll',()=>{clearTimeout(DW.pst);DW.pst=setTimeout(()=>{const cs=[...dwPkT.children],mid=dwPkT.scrollLeft+dwPkT.clientWidth/2;let b=0,bd=1e9;cs.forEach((c,k)=>{const d=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(d<bd){bd=d;b=k}});if(DW.pk&&b!==DW.pi)dwPkSet(b)},110)});
function dwPkOpen(i){if(!DW.in||DW.busy||DW.pk)return;DW.pk=1;document.body.classList.add('dwpk');dwEl.hidden=true;dwPad.hidden=true;dwPkCards();dwPk.hidden=false;dwPkSet(i!=null?i:Math.max(0,DRAGONS.findIndex(d=>d.id===SV.dw.dragon)),true,true);try{$('#dwRide').focus({preventScroll:true})}catch(e){}}
function dwPkClose(quiet){if(!DW.pk)return;DW.pk=0;document.body.classList.remove('dwpk');dwPk.hidden=true;DW.look=null;DW.looked=1;dwSay(-1);if(DW.in&&!quiet){dwEl.hidden=false;dwRender()}dwPadPos()}
$('#dwPkL').onclick=()=>dwPkSet(DW.pi-1,true);$('#dwPkR').onclick=()=>dwPkSet(DW.pi+1,true);$('#dwPkX').onclick=()=>dwPkClose();
$('#dwRide').onclick=()=>{const n=DW.dr[DW.pi];SV.dw.dragon=n.d.id;save();dwPkClose();sfx.plink&&sfx.plink();if(typeof dwMount==='function')dwMount(n);else tag(n.d.n+' is your dragon.')};
addEventListener('keydown',e=>{if(!DW.pk)return;const k=e.key;if(k==='Escape'){e.stopPropagation();e.preventDefault();dwPkClose()}else if(k==='ArrowLeft'||k==='ArrowRight'){e.stopPropagation();e.preventDefault();dwPkSet(DW.pi+(k==='ArrowLeft'?-1:1),true)}else if(['ArrowUp','ArrowDown','w','a','s','d','W','A','S','D'].includes(k))e.stopPropagation()},true);
$('#dwTools').querySelector('[data-k=pick]').onclick=()=>dwPkOpen();
/* Juno opens the picker the first time you talk to her in a visit (cast.js loads later, so the hook is added when needed) */
function dwHookJuno(){if(DW.jh||typeof castTalk!=='function')return;DW.jh=1;const _ct=castTalk;castTalk=function(n){_ct(n);if(DW.in&&S.loc==='roost'&&n&&n.c&&n.c.id==='juno'&&!DW.junoPk){DW.junoPk=1;setTimeout(()=>{if(DW.in&&!DW.pk&&!DW.busy)dwPkOpen()},1500)}}}
/* --- per-frame life --- */
function dwStep(dt){DW.w+=((DW.in?1:0)-DW.w)*Math.min(1,dt*2.5);if(!DW.in)return;const t=T,night=clamp(cur.n,0,1);
 DW.dr.forEach(n=>{if(n.riding){dgStep(n,dt,t,'fly');n.zs.material.opacity=0;return}const up=t<n.wake;dgStep(n,dt,t,n.force||(up?'wake':'sleep'));
  const want=DW.pk&&DW.pi===n.i?(RM?.3:.3+Math.sin(t*.6)*.6):n.rot0;n.g.rotation.y+=(want-n.g.rotation.y)*(RM?1:Math.min(1,dt*4));
  if(!RM){if(up)n.g.rotation.z=Math.sin(t*7)*.02;else n.g.rotation.z*=.9;
   n.zt+=dt;const u=(n.zt%4.2)/2.6;if(!up&&u<1){n.zs.position.set(.1+u*.35,1.7+u*.9,1.3);n.zs.material.opacity=Math.sin(u*PI)*.85;n.zs.scale.setScalar(.35+u*.25)}else n.zs.material.opacity=0}});
 DW.lamps.forEach(m=>m.emissiveIntensity=.1+night*1.3);
 if(DW.gateDisc)DW.gateDisc.material.opacity=RM?.22:.2+Math.sin(t*1.6)*.06;
 if(DW.glow)DW.glow.material.opacity=RM?.55:.5+Math.sin(t*2.2)*.1;
 /* the bubble follows the dragon */
 const d=DW.bubD;if(d&&t<DW.bubT){dwCw=dwCw||new THREE.Vector3();dwCw.set(d.x,2.4*d.base,d.z).project(cam);const r=cv.getBoundingClientRect();dwBub.style.left=((dwCw.x+1)/2*r.width+r.left)+'px';dwBub.style.top=((1-dwCw.y)/2*r.height+r.top)+'px';dwBub.hidden=dwCw.z>1}else if(!dwBub.hidden){dwBub.hidden=true;DW.bubD=null}
 /* camera follows Lumi gently */
 const k=1-Math.exp(-dt*2.6),lx=S.x-DWX,far=clamp(Math.hypot(lx,S.z)/12,0,1);GL.until=T+1e9;if(DW.look){const L=DW.look;GL.y=L.y||.9;GL.x+=((DWX+L.x)-GL.x)*k;GL.z+=((L.z)-GL.z)*k;GL.zoom=CAM.tZ=L.zoom;CAM.tEl=L.el||.5;CAM.tAz=L.az||0}else{GL.y=.4;GL.x+=((DWX+lx*(.55+.2*far))-GL.x)*k;GL.z+=((S.z*(.6+.15*far))-GL.z)*k;GL.zoom=CAM.tZ=dwZoom();if(DW.looked){DW.looked=0;CAM.tEl=.72;CAM.tAz=0}}
 if(!document.querySelector('#feP:not([hidden]),#avD:not([hidden]),#srD:not([hidden]),#wmD:not([hidden])')&&t>DW.vt&&!DW.fly){DW.vt=t+.25;const sr=stage.getBoundingClientRect(),pr=(DW.pk?dwPk:dwEl).getBoundingClientRect();CAM.voT=DW.pk&&innerHeight<450?0:Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}
 if(!RM){DW.clouds.forEach(c=>{c.a+=c.sp*dt*.01;c.g.position.x=Math.cos(c.a)*c.r;c.g.position.z=Math.sin(c.a)*c.r});
  DW.drops.forEach(o=>{o.t=(o.t+dt*.5)%1;o.m.position.y=-o.t*13.2;o.m.material.opacity=.8*(1-o.t*.5)});
  DW.puffs.forEach(p=>{p.t+=dt;const u=(p.t%6.4)/6.4;p.s.position.set(p.x+Math.sin(u*3+p.x)*.5,5.6+u*4,p.z);p.s.scale.setScalar(1+u*2.4);p.s.material.opacity=Math.sin(u*PI)*.28})}}
let dwCw=null;
const _sanDW=santaStep;santaStep=function(dt){_sanDW(dt);dwStep(dt)};
/* debug camera for art review: dragonDebug.shot(i,pose,dx,dy,dz,fov,lookY) renders dragon i from a free camera; dragonDebug.shot() goes back */
let dwDbgCam=null,dwR0=null;
function dwShot(i,pose,dx,dy,dz,fov,ly){if(!dwR0){dwR0=renderer.render.bind(renderer);renderer.render=(sc,c)=>dwR0(sc,dwDbgCam||c)}
 if(i==null){dwDbgCam=null;DW.dr.forEach(n=>n.force=null);return}const n=DW.dr[i];n.force=pose||null;const p=new THREE.Vector3();n.g.getWorldPosition(p);dwDbgCam=new THREE.PerspectiveCamera(fov||32,cv.clientWidth/cv.clientHeight,.1,300);dwDbgCam.position.set(p.x+dx,p.y+dy,p.z+dz);dwDbgCam.lookAt(p.x,p.y+(ly==null?.9:ly),p.z)}
window.dragonDebug={all:(pose,dy,dz,fov)=>{DW.dr.forEach(n=>n.force=pose||null);if(!dwR0){dwR0=renderer.render.bind(renderer);renderer.render=(sc,c)=>dwR0(sc,dwDbgCam||c)}dwDbgCam=new THREE.PerspectiveCamera(fov||40,cv.clientWidth/cv.clientHeight,.1,300);dwDbgCam.position.set(DWX,dy||9,dz||11);dwDbgCam.lookAt(DWX,.8,0)},shot:dwShot,run:n=>{for(let i=0;i<(n||60);i++)step(last+33);last=performance.now()},hide:()=>{dwEl.hidden=true;dwPad.hidden=true},look:(i,zoom,el,az)=>{if(i==null){DW.look=null;DW.looked=1;return}const n=DW.dr[i];DW.look={x:n.lx,z:n.z,zoom:zoom||.32,el:el||.45,az:az||0,y:.9};DW.looked=1},enter:()=>{S.loc==='home'?dwGate():tag('Go home first')},leave:()=>dwLeave(),say:dwSay,go:dwGo,DW,ok:dwOK,state:()=>({in:DW.in,loc:S.loc,hi:SV.dw.hi.slice(),x:+(S.x-DWX).toFixed(2),z:+S.z.toFixed(2)})};
