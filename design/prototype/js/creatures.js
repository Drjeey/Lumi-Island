/* ================= STAGE C1: creatures and soft combat ================= */
const ELEM={
fire:{eye:0xFFB35A,spark:0xFFA45C,rim:{shape:'cone',place:'top',n:3,w:.22,h:.7,col:0xFF8A3D,flick:1}},
ice:{eye:0xBFE6FF,spark:0xBFE6FF,rim:{shape:'oct',place:'around',n:6,w:.12,h:.26,col:0xDFF4FF,flick:0}},
gift:{eye:0xFFF0B8,spark:0xFFD36A,rim:{shape:'sphere',place:'bow',n:3,w:.3,h:.2,col:0xFFFFFF,flick:0}}};
const CREATURES={
ember:{id:'ember',name:'Ember Wisp',body:'blob',element:'fire',behaviour:'rush',size:.36,calm:4,weakness:'cool',rarity:'common',eyes:'pill',colors:{body:0x7A2B2B},drop:{stardust:3},hint:'Cooled by a splash from the pond.'},
frost:{id:'frost',name:'Frost Wisp',body:'blob',element:'ice',behaviour:'slide',size:.38,calm:5,weakness:'warm',rarity:'common',eyes:'moon',colors:{body:0xBFDFFA,eye:0x2E4A7A},drop:{stardust:3},hint:'Warm hands thaw it.'},
mimic:{id:'mimic',name:'Gift Mimic',body:'box',element:'gift',behaviour:'wait',size:.34,calm:6,weakness:'clap',rarity:'uncommon',eyes:'pill',colors:{body:0xFFB7C9},drop:{stardust:3},hint:'A cheerful clap delights it.'}};
const RAR={common:1,uncommon:.6,rare:.3,boss:0},PINEP=[[1.9,-1.1],[-.9,-2.05],[-1.2,1.75],[2.05,.2],[.3,2.15]];
const GSPH=new THREE.SphereGeometry(1,20,14),GBOX=new THREE.BoxGeometry(1,1,1),GCONE=new THREE.ConeGeometry(1,1,8),GOCT=new THREE.OctahedronGeometry(1),GPILL=new THREE.SphereGeometry(1,12,9),GMOON=new THREE.CircleGeometry(1,14,PI,PI);
Object.assign(HP,{scoop:(t,s)=>({x:s*.5,y:-.62+.55*Math.min(1,t*1.6),z:1.05,rz:-s*.3,s:1.2}),rub:(t,s)=>({x:s*(.12+.05*Math.sin(t*18)),y:-.3,z:1.05,rz:-s*.15,s:1.2}),cradle:(t,s)=>({x:s*.62,y:-.4,z:1.05,rz:-s*.3,s:1.2})});
EXPR.oops={wide:.95,open:.75,mouth:.3,blush:.85,low:.02};
const CRS=[],FR=[],CR={next:10,bumps:0,lastBump:-99,bumpCd:0,calmUntil:0,hinted:false},BUF={cool:0,warm:0},HOLD={c:null,t:0,acc:0},FO=[[1.5,.5],[1.2,-.8],[2.1,-.1],[1.7,1.3],[1.9,-1.1],[2.5,.6]];
const bubble=new THREE.Mesh(GSPH,new THREE.MeshStandardMaterial({color:0xDFF1FF,transparent:true,opacity:.28,roughness:.1,depthWrite:false}));bubble.visible=false;scene.add(bubble);
const hex6=c=>'#'+(c>>>0).toString(16).padStart(6,'0');
/* shared rim helper: one table row per element */
function mkRim(el,S0){const R=ELEM[el].rim,g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:R.col,emissive:R.col,emissiveIntensity:.6,roughness:.5}),geo=R.shape==='cone'?GCONE:R.shape==='oct'?GOCT:GSPH,items=[];
for(let i=0;i<R.n;i++){const a=i/R.n*PI*2,mm=new THREE.Mesh(geo,m);
if(R.place==='top'){const rr=i?S0*.28:0,hh=(i?R.h*.7:R.h)*S0;mm.scale.set(R.w*S0,hh,R.w*S0);mm.position.set(Math.cos(a)*rr,hh*.5,Math.sin(a)*rr);mm.rotation.set(i?Math.sin(a)*.35:0,0,i?-Math.cos(a)*.35:0)}
else if(R.place==='around'){const rr=S0*(.95+.1*(i%2)),yy=S0*(.6+.9*((i*.37)%1));mm.scale.set(R.w*S0,R.h*S0,R.w*S0);mm.position.set(Math.cos(a)*rr,yy,Math.sin(a)*rr);mm.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6)}
else{const sx=i===0?-1:i===1?1:0;mm.scale.set(R.w*S0*(i<2?1:.5),R.h*S0*(i<2?1:.7),R.h*S0);mm.position.set(sx*S0*.26,S0*.12,0);mm.rotation.z=sx*.3}
g.add(mm);items.push({mm,s:mm.scale.clone(),i})}
return{g,items,R,update(t){this.items.forEach(o=>{if(this.R.flick)o.mm.scale.y=o.s.y*(1+.22*Math.sin(t*9+o.i*2.3));else if(this.R.place==='around')o.mm.rotation.y=t*.8+o.i})}}}
function mkCreature(row,x,z){const E=ELEM[row.element],S0=row.size,g=new THREE.Group(),body=new THREE.Group(),bm=new THREE.MeshStandardMaterial({color:row.colors.body,roughness:.6,emissive:row.colors.body,emissiveIntensity:.12}),eg=new THREE.Group();let lid=null,rim;
if(row.body==='box'){const bx=new THREE.Mesh(GBOX,bm);bx.scale.set(S0*1.7,S0*1.15,S0*1.7);bx.position.y=S0*.58;lid=new THREE.Group();lid.position.set(0,S0*1.15,-S0*.85);const lm=new THREE.Mesh(GBOX,bm);lm.scale.set(S0*1.85,S0*.3,S0*1.85);lm.position.set(0,S0*.15,S0*.85);lid.add(lm);rim=mkRim(row.element,S0);rim.g.position.set(0,S0*.33,S0*.85);lid.add(rim.g);body.add(bx,lid);eg.position.set(0,S0*.8,S0*.88)}
else{const b=new THREE.Mesh(GSPH,bm);b.scale.set(S0,S0*.92,S0);b.position.y=S0*.92;body.add(b);rim=mkRim(row.element,S0);rim.g.position.y=S0*1.72;body.add(rim.g);eg.position.set(0,S0*1.0,S0*.88)}
const em=new THREE.MeshBasicMaterial({color:row.colors.eye||E.eye,side:THREE.DoubleSide});
[-1,1].forEach(s=>{const e=new THREE.Mesh(row.eyes==='moon'?GMOON:GPILL,em);if(row.eyes==='moon'){e.scale.set(S0*.17,S0*.17,1)}else e.scale.set(S0*.12,S0*.26,S0*.09);e.position.set(s*S0*.34,0,0);eg.add(e)});body.add(eg);
const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:E.eye,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.35}));gl.scale.set(S0*3.4,S0*3.4,1);gl.position.y=S0;
const sh=new THREE.Mesh(new THREE.PlaneGeometry(S0*3,S0*3),shM);sh.rotation.x=-PI/2;sh.position.y=.006;
g.add(sh,body,gl);g.position.set(x,0,z);scene.add(g);
const R=S0*1.55+.12,ring=new THREE.Group(),trk=new THREE.Mesh(new THREE.RingGeometry(R*.74,R,48),decalMat(new THREE.MeshBasicMaterial({color:0xffffff,opacity:.6,side:THREE.DoubleSide}))),arc=new THREE.Mesh(new THREE.RingGeometry(R*.74,R,48,1,PI/2,.001),new THREE.MeshBasicMaterial({color:E.spark,transparent:true,side:THREE.DoubleSide}));trk.rotation.x=arc.rotation.x=-PI/2;trk.position.y=.03;arc.position.y=.035;ring.add(trk,arc);scene.add(ring);
return{row,g,body,bm,eg,lid,rim,gl,ring,arc,R,rv:0,rvL:-1,rvT:0,x,z,hy:0,calm:0,state:'active',t0:T,hs:0,ph:Math.random()*6,q:{x:0,v:0},sqT:0,bounce:-9,open:0,soft:1,b:null,eyeMat:em}}
function ringSet(c){c.rvT=c.calm/c.row.calm}
function ringDraw(c){const l=Math.max(.001,c.rv*PI*2);c.arc.geometry.dispose();c.arc.geometry=new THREE.RingGeometry(c.R*.74,c.R,48,1,PI/2-l,l)}
function vclamp(c){let x=c.x-VX,z=c.z;const r=Math.hypot(x,z),R=2.1*VS;if(r>R){x*=R/r;z*=R/r}obst.forEach(o=>{if(o.loc!=='village')return;const dx=VX+x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+c.row.size*.8;if(d<m&&d>1e-4){x+=dx/d*(m-d);z+=dz/d*(m-d)}});c.x=VX+x;c.z=z}
/* frost patches + floating text */
const FP=Array.from({length:12},()=>{const m=new THREE.Mesh(new THREE.CircleGeometry(.28,14),decalMat(new THREE.MeshBasicMaterial({color:0xDFF1FF,opacity:0})));m.rotation.x=-PI/2;m.position.y=.02;m.visible=false;scene.add(m);return{m,t0:-99}});let fpI=0;
function frostPatch(x,z){const f=FP[fpI++%12];f.m.position.set(x,.02,z);f.m.scale.setScalar(.8+Math.random()*.5);f.t0=T;f.m.visible=true}
const FT=Array.from({length:4},()=>{const c=document.createElement('canvas');c.width=256;c.height=64;const t=new THREE.CanvasTexture(c),s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));s.scale.set(1.1,.275,1);s.visible=false;s.renderOrder=26;scene.add(s);return{s,c,t,t0:-9,x:0,y:0,z:0}});let ftI=0;
function floatText(txt,x,y,z,col){const f=FT[ftI++%4],g=f.c.getContext('2d');g.clearRect(0,0,256,64);g.font='bold 30px Archivo,sans-serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor='rgba(40,30,50,.85)';g.shadowBlur=6;g.fillStyle=hex6(col);g.fillText(txt,128,34);f.t.needsUpdate=true;f.t0=T;f.x=x;f.y=y;f.z=z;f.s.visible=true}
/* behaviours (data: one function pair per behaviour) */
function tryBump(c,b){if(moveShield(c,b))return;if(S.hop||S.kb||T<CR.bumpCd)return;const dx=S.x-c.x,dz=S.z-c.z,d=Math.hypot(dx,dz);if(d<c.row.size+.38*Math.max(.6,S.sc)+.05){CR.bumpCd=T+1.4;CR.lastBump=T;CR.bumps++;const l=d||1;let tx=S.x+dx/l*.6,tz=S.z+dz/l*.6;[tx,tz]=blocked(tx,tz);S.kb={t0:T,fx:S.x,fz:S.z,tx,tz,d:.32};hopSmall();kick(-.5);flash('oops',.9);b.ph='pause';b.t=T+1.2;c.hy=0;c.sqT=0;if(CR.bumps>=3){CR.bumps=0;CR.calmUntil=T+10;tag('The creatures take a calm breath')}else tag('Oops! No harm done')}}
const BEHAVIOURS={
rush:{init(c){c.b={ph:'pause',t:T+.8+Math.random(),dx:0,dz:0,tr:0}},update(c,dt){const b=c.b,calm=T<CR.calmUntil;
if(b.ph==='pause'){c.sqT=0;if(T>b.t&&!calm){b.ph='wind';b.t=T+ABILITIES.rushWind;b.dodged=false;const dx=S.x-c.x,dz=S.z-c.z,l=Math.hypot(dx,dz)||1;b.dx=dx/l;b.dz=dz/l}}
else if(b.ph==='wind'){c.sqT=-.25;if(T>b.t){b.ph='dash';b.t=T+.4;c.q.v+=2.2}}
else{c.sqT=.12;const sp=c.row.rushSp||(3-.2*c.calm);c.x+=b.dx*sp*dt;c.z+=b.dz*sp*dt;c.hy=Math.sin(clamp(1-(b.t-T)/.4,0,1)*PI)*.14;b.tr-=dt;if(b.tr<=0){b.tr=RM?.2:.07;spawn('glow',c.x,.14,c.z,{life:.5,size:.24,grow:-.4,a:.7,color:0xFFB35A,vy:.15})}tryBump(c,b);if(T>b.t){b.ph='pause';b.t=T+(.9+Math.random()*.9)*(c.row.rushPause||1);c.hy=0;c.sqT=0}}}},
slide:{init(c){c.b={a:Math.random()*6.28,t:0,tr:0}},update(c,dt){const b=c.b,sp=T<CR.calmUntil?.22:.55-.04*c.calm;b.t+=dt;b.a+=Math.sin(b.t*.6+c.ph)*dt*1.3;const rx=c.x-VX,rz=c.z;if(Math.hypot(rx,rz)>1.6*VS){let da=Math.atan2(-rz,-rx)-b.a;da=Math.atan2(Math.sin(da),Math.cos(da));b.a+=clamp(da,-1,1)*dt*1.8}c.x+=Math.cos(b.a)*sp*dt;c.z+=Math.sin(b.a)*sp*dt;c.sqT=0;b.tr-=dt;if(b.tr<=0){b.tr=.5;frostPatch(c.x,c.z)}}},
wait:{init(c){c.b={ph:'hid',t:0}},update(c,dt){const b=c.b,d=Math.hypot(S.x-c.x,S.z-c.z);if(b.ph==='hid'){if(d<1.9&&T>b.t){b.ph='up';b.t=T+3.2}}else if(T>b.t&&!(HOLD.c===c)){b.ph='hid';b.t=T+1.8}c.open+=((b.ph==='up'?1:0)-c.open)*Math.min(1,dt*9);c.sqT=0}}};
/* spawn */
function pickId(){const act=CRS.filter(c=>c.state==='active').map(c=>c.row.id);let tot=0;const w=Object.values(CREATURES).map(r=>{const v=RAR[r.rarity]*(act.includes(r.id)?.3:1);tot+=v;return v});let p=Math.random()*tot,i=0;for(;i<w.length-1&&p>w[i];i++)p-=w[i];return Object.keys(CREATURES)[i]}
function spawnPos(id){let x,z;for(let k=0;k<6;k++){if(id==='ember'){if(Math.random()<.5){const a=Math.random()*PI*2;x=VX+PVX+Math.cos(a)*1.25;z=PVZ+Math.sin(a)*.95}else{const H=HOUSES[Math.floor(Math.random()*HOUSES.length)];x=VX+H.hx;z=H.hz+.95}}
else if(id==='frost'){const p=PINEP[Math.floor(Math.random()*PINEP.length)],a=Math.random()*PI*2;x=VX+p[0]*VS+Math.cos(a)*.7;z=p[1]*VS+Math.sin(a)*.7}
else{const gp=GP.filter(g=>g[0]==='village'),p=gp[Math.floor(Math.random()*gp.length)],a=Math.random()*PI*2;x=VX+p[1]+Math.cos(a)*.6;z=p[2]+Math.sin(a)*.6}
if(Math.hypot(x-S.x,z-S.z)>1.4)break}return[x,z]}
function spawnCreature(id){const row=CREATURES[id];if(!row)return;const[x,z]=spawnPos(id),c=mkCreature(row,x,z);vclamp(c);BEHAVIOURS[row.behaviour].init(c);CRS.push(c);jrMet(id);spawnBurst('sparkle',new THREE.Vector3(c.x,row.size,c.z),ELEM[row.element].spark,{n:8,size:.18});
if(!CR.hinted&&S.loc==='village'){CR.hinted=true;tag('A creature! Tap to Pop, press and hold to soothe, or use Clap, Cool, Warm')}}
/* verbs */
function hitCreature(e){if(S.loc!=='village'||!CRS.length)return null;const r=cv.getBoundingClientRect();let best=null,bd=1e9;CRS.forEach(c=>{if(c.state!=='active')return;_w.set(c.x,c.row.size*.9,c.z).project(cam);const px=(_w.x+1)/2*r.width+r.left,py=(1-_w.y)/2*r.height+r.top,d=Math.hypot(px-e.clientX,py-e.clientY),rad=Math.max(50,c.row.size/(2*cam.position.distanceTo(c.g.position)*Math.tan(16*PI/180))*r.height*1.8);if(d<rad&&d<bd){bd=d;best=c}});return best}
function popCreature(c){if(c.state!=='active')return;if(FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}const d=Math.hypot(S.x-c.x,S.z-c.z);if(d>1.7){const a=Math.atan2(S.z-c.z,S.x-c.x),k=.95*Math.max(.6,S.sc)+c.row.size*.4;goFor('village',c.x+Math.cos(a)*k,c.z+Math.sin(a)*k,()=>doPop(c))}else{wake();doPop(c)}}
function doPop(c){if(c.state!=='active')return;windUp(.15);aimAt(c.x,c.z,.5);S.noNapUntil=T+60;setPose('reach',.9);kick(-.45);flash('happy',.8);hopSmall();FEST.q.push({t:T+.15,fn:()=>{if(c.state!=='active')return;if(c.b&&c.b.ph==='hid'){c.b.ph='up';c.b.t=T+3.2}const wk=c.row.weakness,weak=(wk==='cool'&&T<BUF.cool)||(wk==='warm'&&T<BUF.warm);if(weak)BUF[wk]=0;if(!weak)c.bounce=T;applyCalm(c,weak?2:1,{weak,verb:'pop'})}})}
function addCalm(c,n,o={}){if(c.state!=='active')return;c.calm=Math.min(c.row.calm,c.calm+n);ringSet(c);if(!o.soft)CR.bumps=0;const E=ELEM[c.row.element];
spawnBurst(o.weak?'star':'sparkle',new THREE.Vector3(c.x,c.row.size*1.1,c.z),E.spark,{n:o.weak?14:o.soft?5:9,size:o.weak?.3:.2});floatText('+'+n+' calm',c.x,c.row.size*2.1+.25,c.z,E.spark);
if(!RM)c.hs=T+.06;c.q.v-=2.4;if(o.weak)sfx.star();else sfx.plink();if(c.calm>=c.row.calm)settle(c)}
function clap(){wake();if(T<MV.dashUntil+ABILITIES.boing.window&&S.loc==='village'){boing();return}windUp(.22);S.noNapUntil=T+60;setPose('clap',1.1);flash('happy',1);kick(.4);sfx.wave();FEST.q.push({t:T+.25,fn:()=>{CRS.forEach(c=>{if(c.state!=='active'||Math.hypot(S.x-c.x,S.z-c.z)>ABILITIES.clap.range)return;const weak=c.row.weakness==='clap';if(c.b&&c.b.ph==='hid'){c.b.ph='up';c.b.t=T+3.2}if(!weak)c.bounce=T;applyCalm(c,weak?2:1,{weak,verb:'clap'})})}})}
function cool(){if(S.loc!=='village'){tag('Cool and Warm are for the village');return}const px=VX+PVX,pz=PVZ;if(Math.hypot(S.x-px,S.z-pz)<1.3)scoop();else goFor('village',px,pz+.3,scoop)}
function scoop(){setPose('scoop',1.2);flash('happy',1);kick(-.3);FEST.q.push({t:T+.5,fn:()=>{BUF.cool=T+30;spawnBurst('snow',new THREE.Vector3(VX+PVX,.25,PVZ),0xBFE0FF,{n:12,size:.15});sfx.pop();tag('Cool: icy Pop or Orb (hold Orb for a Frost Splash)')}})}
function warm(){if(S.loc!=='village'){tag('Cool and Warm are for the village');return}S.noNapUntil=T+60;setPose('rub',1.2);flash('happy',1);FEST.q.push({t:T+.5,fn:()=>{BUF.warm=T+30;spawnBurst('sparkle',new THREE.Vector3(S.x,S.sc+.3,S.z),0xFFA45C,{n:10});sfx.pop();tag('Warm: warm Pop or Orb (hold Orb for a Warm Beam)')}})}
$('#vClap').onclick=clap;$('#vCool').onclick=cool;$('#vWarm').onclick=warm;
function startHold(c){HOLD.c=c;HOLD.t=0;HOLD.acc=0;HOLD.tick=false;if(Math.hypot(S.x-c.x,S.z-c.z)>2.3){const a=Math.atan2(S.z-c.z,S.x-c.x),k=1.1*Math.max(.6,S.sc);hopTo(c.x+Math.cos(a)*k,c.z+Math.sin(a)*k,{})}}
function stopHold(){HOLD.c=null;HOLD.t=0;HOLD.acc=0;bubble.visible=false}
/* settling and friends */
function settle(c){if(c.state!=='active')return;c.state='settling';c.st0=T;if(HOLD.c===c)stopHold();award(c.row.drop.stardust);const j=SV.jr[c.row.id]||(SV.jr[c.row.id]={met:1,n:0});j.met=1;j.n++;save();renderJournal();tag('Settled: '+c.row.name+' (+'+c.row.drop.stardust+' stardust)');sfx.bell();COMBAT.emit('settled',{c})}
function addFriend(id,x,z){const row=CREATURES[id];if(!row)return;if(FR.length>=6){const o=FR.shift();scene.remove(o.g)}const E=ELEM[row.element],g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:E.eye,emissive:E.eye,emissiveIntensity:.9,roughness:.4}),b=new THREE.Mesh(GSPH,m);b.scale.set(.14,.16,.14);const hd=new THREE.Mesh(new THREE.TorusGeometry(.05,.013,8,14),m);hd.position.y=.19;const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:E.eye,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.55}));gl.scale.set(.9,.9,1);g.add(b,hd,gl);scene.add(g);FR.push({id,g,x,z,ph:Math.random()*6});syncSave()}
const syncSave=()=>{SV.cf=FR.map(f=>f.id);save()};
const SHARED_GEO=new Set([GSPH,GBOX,GCONE,GOCT,GPILL,GMOON]);
function removeCreature(c){const i=CRS.indexOf(c);if(i>=0)CRS.splice(i,1);scene.remove(c.g,c.ring);c.bm.dispose();c.eyeMat.dispose();c.arc.geometry.dispose();
 /* free what mkCreature built per creature: the ring track and arc, the shadow plane, rim materials (shared geometries and the shared shadow material are left alone) */
 c.ring.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
 c.g.traverse(o=>{if(o.isMesh&&o.geometry&&!SHARED_GEO.has(o.geometry))o.geometry.dispose()});if(c.rim&&c.rim.items&&c.rim.items[0])c.rim.items[0].mm.material.dispose()}
/* journal */
function jrMet(id){const j=SV.jr[id]||(SV.jr[id]={met:0,n:0});if(!j.met){j.met=1;save();renderJournal()}}
function renderJournal(){$('#jList').innerHTML=Object.values(CREATURES).map(r=>{const j=SV.jr[r.id];if(!j||!j.met)return '<div class="je"><div class="pt sil"></div><div><b>???</b><small>Not met yet</small></div></div>';
return '<div class="je"><div class="pt" style="background:'+hex6(r.colors.body)+'"><i'+(r.eyes==='moon'?' class="m"':'')+' style="background:'+hex6(r.colors.eye||ELEM[r.element].eye)+'"></i><i'+(r.eyes==='moon'?' class="m"':'')+' style="background:'+hex6(r.colors.eye||ELEM[r.element].eye)+'"></i></div><div><b>'+r.name+'</b><small>'+r.element+' · settled '+j.n+' time'+(j.n===1?'':'s')+'</small><small>'+r.hint+'</small></div></div>'}).join('')}
/* per frame */
function creatures(dt){const here=S.loc==='village';
if(T>CR.next){CR.next=T+8+Math.random()*4;if(here&&!KING.active&&!KING.cine&&FS.mode!=='focus'&&FS.mode!=='break'&&!DRW.some(d=>d.open)&&CRS.filter(c=>c.state==='active').length<2)spawnCreature(pickId())}
if(S.kb){const u=(T-S.kb.t0)/S.kb.d;if(u>=1||S.hop)S.kb=null;else{S.x=lerp(S.kb.fx,S.kb.tx,sm(u));S.z=lerp(S.kb.fz,S.kb.tz,sm(u))}}
if(T-CR.lastBump>12)CR.bumps=0;
{const a=T<BUF.cool,b=T<BUF.warm;if(CR.ca!==a){CR.ca=a;$('#vCool').setAttribute('aria-pressed',a)}if(CR.cb!==b){CR.cb=b;$('#vWarm').setAttribute('aria-pressed',b)}}
if(HOLD.c){const c=HOLD.c;if(c.state!=='active')stopHold();else{HOLD.t+=dt;if(Math.hypot(S.x-c.x,S.z-c.z)<3.2){if(!S.hop)setPose('cradle',.25);if(HOLD.t>=1.5){bubble.visible=true;bubble.position.set(c.x,c.row.size*1,c.z);bubble.scale.setScalar(c.row.size*(1.7+.08*Math.sin(T*4)));bubble.material.color.setHex(ELEM[c.row.element].eye);HOLD.acc+=dt;if(HOLD.acc>=1){HOLD.acc-=1;applyCalm(c,1,{soft:true,verb:'hold'})}}}}}
for(let i=CRS.length-1;i>=0;i--){const c=CRS[i],row=c.row,E=ELEM[row.element];
if(c.state==='active'){if(T>=c.hs&&here){BEHAVIOURS[row.behaviour].update(c,dt);vclamp(c)}
const bo=T-c.bounce<.45?Math.max(0,Math.sin((T-c.bounce)*14))*.1:0,pop=easeBack(clamp((T-c.t0)/.5,0,1));
c.q.v+=(180*(c.sqT-c.q.x)-11*c.q.v)*dt;c.q.x+=c.q.v*dt;const sy=1+c.q.x,sxz=1/Math.sqrt(Math.max(.3,sy));c.body.scale.set(sxz*pop,sy*pop,sxz*pop);
c.g.position.set(c.x,(c.hy||0)+bo+(row.body==='blob'?Math.sin(T*2+c.ph)*.03:0),c.z);c.body.rotation.y=CAM.az*.0;
if(c.lid){c.lid.rotation.x=-c.open*1.15;c.eg.scale.setScalar(Math.max(.001,c.open))}
c.rim.update(T);c.rim.g.scale.setScalar(c.soft);c.ring.position.set(c.x,0,c.z);c.ring.visible=true;c.rv+=(c.rvT-c.rv)*Math.min(1,dt*5);if(Math.abs(c.rv-c.rvL)>.004){c.rvL=c.rv;ringDraw(c)}c.arc.material.opacity=.8+.2*Math.sin(T*5)}
else{const u=(T-c.st0)/2.2;c.soft=clamp(1-u/.35,0,1);c.rim.g.scale.setScalar(Math.max(.001,c.soft));const k=sm(clamp((u-.25)/.75,0,1)),sh=lerp(1,.34,sm(clamp((u-.15)/.4,0,1)));c.ring.visible=false;c.eg.scale.setScalar(Math.max(.001,1-sm(clamp(u/.5,0,1))));c.bm.emissive.setHex(E.eye);c.bm.emissiveIntensity=lerp(.12,.9,k);
c.body.scale.setScalar(sh);c.g.position.set(lerp(c.x,S.x,k),lerp(0,S.sc+.35,k)+Math.sin(u*PI)*.15,lerp(c.z,S.z,k));if(c.lid)c.lid.rotation.x=lerp(-c.open*1.15,0,clamp(u/.3,0,1));
if(u>=1){addFriend(row.id,S.x,S.z);removeCreature(c)}}}
FR.forEach((f,i)=>{const k=.55+.6*S.sc,tx=S.x+FO[i%6][0]*k,tz=S.z+FO[i%6][1]*k,e=1-Math.exp(-dt*1.2);f.x+=(tx-f.x)*e;f.z+=(tz-f.z)*e;f.g.position.set(f.x,.5*(.6+.4*S.sc)+Math.sin(T*1.7+f.ph)*.07,f.z);f.g.scale.setScalar(.8+.7*S.sc)});
FP.forEach(f=>{if(!f.m.visible)return;const u=(T-f.t0)/5;if(u>=1){f.m.visible=false;return}f.m.material.opacity=.55*(1-u)});
FT.forEach(f=>{if(!f.s.visible)return;const u=(T-f.t0)/1.1;if(u>=1){f.s.visible=false;return}f.s.position.set(f.x,f.y+u*.5,f.z);f.s.material.opacity=Math.min(1,(1-u)*2)})}
/* debug */
const dbgSpawn=id=>{spawnCreature(id);tag(S.loc==='village'?'Spawned '+CREATURES[id].name:'Spawned in the village')};
$('#dSE').onclick=()=>dbgSpawn('ember');$('#dSF').onclick=()=>dbgSpawn('frost');$('#dSM').onclick=()=>dbgSpawn('mimic');
$('#dSA').onclick=()=>{const a=CRS.filter(c=>c.state==='active');if(!a.length){tag('No creatures to settle');return}a.forEach(c=>{c.calm=c.row.calm;ringSet(c);settle(c)});tag('Settled '+a.length+' creature'+(a.length===1?'':'s'))};
$('#dCF').onclick=()=>{const n=FR.length+CRS.filter(c=>c.state==='settling').length;CRS.filter(c=>c.state==='settling').forEach(removeCreature);FR.splice(0).forEach(f=>scene.remove(f.g));SV.cf=[];save();tag('Friends cleared ('+n+')')};
[...SV.cf].forEach((id,i)=>addFriend(id,S.x+FO[i%6][0],S.z+FO[i%6][1]));renderJournal();
