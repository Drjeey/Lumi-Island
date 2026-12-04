/* ================= M2/M3: Music World, a concert island =================
   A glowing speaker on the home island opens a big, bright concert: a stage with a huge screen, lights, lasers,
   speaker stacks, two twin DJs in green and black ("Lumi x The Twins"), a rainbow dance floor, a disco ball,
   balloons, and twelve Lumi-like friends in different skins dancing in their own styles. The sky has shooting stars,
   fireworks, an aurora ribbon and drifting lanterns. Lumi wears rainbow headphones, can dance, meet everyone for
   stardust and pick the song.
   Songs: four built-in synthesised songs, plus real songs listed in assets/music/songs.json (see the README there).
   When a real song is tapped the DJs "play" it: the screen equaliser, lights, platters and dancers follow its
   bass and spectrum (Web Audio analyser). Nothing plays until the player taps a song or Music; it pauses when
   Lumi leaves or the tab is hidden. The show runs on a beat clock so it moves even in silence.
   Soft rules kept: nothing can fail, sound off by default, no strobing (effects are gentle and at most one
   firework every few seconds), reduced motion shows a calm still concert. No outside brand, logo or recording is bundled. */
const MX=-90,MWR=11;
const MW_PAL=[[0xFF4FA3,0x35E0FF,0xFFE14A,0x8B5CFF],[0x4FE0C8,0xFF9AD5,0xFFD84A,0x6FA8FF],[0xFF8A3D,0xFF4F6D,0xFFD84A,0xB55AFF],[0x9FB5FF,0xFFB3E6,0xFFF08A,0x8AFFE0]];
const MW_SKY=[0x7A3FB5,0x3F7FB5,0xB5563F,0x3F3F85];
const MW_BUILT=[
 {n:'Neon Pop',tag:'Bright and bouncy',bpm:124,theme:'cw1',cols:MW_PAL[0],sky:MW_SKY[0]},
 {n:'Bubble Beat',tag:'Round, bubbly and happy',bpm:108,theme:'cw2',cols:MW_PAL[1],sky:MW_SKY[1]},
 {n:'Sunset Funk',tag:'Warm groove for walking',bpm:98,theme:'cw3',cols:MW_PAL[2],sky:MW_SKY[2]},
 {n:'Starlight Slow Dance',tag:'Gentle and glowing',bpm:76,theme:'cw4',cols:MW_PAL[3],sky:MW_SKY[3]}];
const MW={in:false,w:0,tint:new THREE.Color(0x7A3FB5),song:0,songs:MW_BUILT.slice(),met:[],busy:false,vt:0,dancers:[],gate:null,lastBar:-1,cheer:0,scT:0,gm:null,q:0,pulse:0,bass:0,avg:.2,beatT:0,real:null,realOn:false,muWas:false,loaded:false,fwT:0,ssT:0};
(function(){const r=RAW_SAVE.concert&&Array.isArray(RAW_SAVE.concert.met)?RAW_SAVE.concert.met:[];MW.met=r.filter(id=>/^(tw|d)[0-9]{1,2}$/.test(id)).filter((v,i,a)=>a.indexOf(v)===i);MW.best=Math.max(0,Math.min(99,+(RAW_SAVE.concert&&RAW_SAVE.concert.best)||0));SV.concert={met:MW.met,best:MW.best}})();
const mwSave=()=>{SV.concert={met:MW.met,best:MW.best};save()};
const MW_GATE={x:2.25,z:-2.75};
const MW_TOTAL=14;
/* ---------- the island ---------- */
const MG=new THREE.Group();MG.position.x=MX;MG.visible=false;scene.add(MG);
const mwAdd=(m,x=0,y=0,z=0,p=MG)=>{m.position.set(x,y,z);p.add(m);return m};
const mwEm=(c,i=.6)=>new THREE.MeshStandardMaterial({color:c,roughness:.45,emissive:c,emissiveIntensity:i});
const MW_RAINBOW=[0xFF4F6D,0xFF9A3D,0xFFD84A,0x6FE07A,0x35C8FF,0x8B5CFF,0xFF4FA3];
MW.tiles=[];MW.beams=[];MW.lasers=[];MW.woofers=[];MW.balloons=[];MW.rim=[];MW.lanterns=[];MW.stars=[];MW.rockets=[];
{mwAdd(new THREE.Mesh(new THREE.CylinderGeometry(MWR,MWR*.96,.5,64),mat(0x5A47A8,.9)),0,-.25,0);
 const under=new THREE.Mesh(new THREE.ConeGeometry(MWR*.96,3.6,40),mat(0x6B4FA8,.9));under.rotation.x=PI;mwAdd(under,0,-2.3,0);
 const disc=new THREE.Mesh(new THREE.CircleGeometry(MWR-.9,56),mat(0x6D58BA,.9));disc.rotation.x=-PI/2;mwAdd(disc,0,.006,0);
 for(let i=0;i<44;i++){const a=i/44*PI*2,m=new THREE.Mesh(GSPH,mwEm(MW_RAINBOW[i%7],.7));m.scale.setScalar(.17);mwAdd(m,Math.cos(a)*(MWR-.3),.12,Math.sin(a)*(MWR-.3));MW.rim.push(m)}
 /* dance floor: a grid of tiles that pulse in waves */
 for(let ix=0;ix<7;ix++)for(let iz=0;iz<5;iz++){const c=MW_RAINBOW[(ix+iz*2)%7],m=new THREE.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.3}),t=new THREE.Mesh(GBOX,m);t.scale.set(1.02,.06,1.02);mwAdd(t,(ix-3)*1.07,.04,(iz-2)*1.07-1.3);MW.tiles.push({m,ix,iz})}
 /* the stage, with a lit front edge */
 const st=mwAdd(new THREE.Mesh(GBOX,mat(0x4B3589,.7)),0,.3,-7.1);st.scale.set(9.6,.6,3.2);
 const ed=mwAdd(new THREE.Mesh(GBOX,mwEm(0x35E0FF,.9)),0,.5,-5.48);ed.scale.set(9.6,.08,.06);MW.edge=ed;
 /* truss and the huge screen */
 [-4.9,4.9].forEach(x=>{const p=mwAdd(new THREE.Mesh(GBOX,mat(0x23194A,.5)),x,3.2,-8.9);p.scale.set(.22,6,.22)});
 const bar=mwAdd(new THREE.Mesh(GBOX,mat(0x23194A,.5)),0,6.2,-8.9);bar.scale.set(10,.22,.22);
 const cv3=document.createElement('canvas');cv3.width=320;cv3.height=160;MW.scg=cv3.getContext('2d');MW.sct=new THREE.CanvasTexture(cv3);
 mwAdd(new THREE.Mesh(new THREE.PlaneGeometry(7,3.5),new THREE.MeshBasicMaterial({map:MW.sct})),0,3.6,-9.55);
 mwAdd(new THREE.Mesh(GBOX,mat(0x120C2A,.5)),0,3.6,-9.62).scale.set(7.4,3.9,.06);
 /* eight light beams sweep with the beat */
 for(let i=0;i<8;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.03,.8,7,14,1,true),new THREE.MeshBasicMaterial({color:MW_PAL[0][i%4],transparent:true,opacity:.14,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));const g=new THREE.Group();g.position.set((i-3.5)*1.3,6.1,-8.4);b.position.y=-3.5;g.add(b);MG.add(g);MW.beams.push({g,b,i})}
 /* a fan of thin lasers from the stage top */
 for(let i=0;i<6;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,18,6,1,true),new THREE.MeshBasicMaterial({color:MW_PAL[0][i%4],transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));const g=new THREE.Group();g.position.set(0,5.4,-8.2);l.position.y=-9;g.add(l);MG.add(g);MW.lasers.push({g,l,i})}
 /* speaker stacks */
 [-1,1].forEach(s=>{const sp=new THREE.Group();sp.position.set(s*6.7,0,-7);MG.add(sp);const bx=new THREE.Mesh(GBOX,mat(0x1B1438,.6));bx.scale.set(1.4,2.8,1.2);bx.position.y=1.4;sp.add(bx);
  [.7,1.9].forEach((y,k)=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.46,.46,.12,20),mwEm(k?0xFF4FA3:0x35E0FF,.5));w.rotation.x=PI/2;w.position.set(0,y,.62);sp.add(w);MW.woofers.push(w)});obst.push({x:MX+s*6.7,z:-7,r:1.0,loc:'concert'})});
 /* disco ball */
 const db=new THREE.Group();db.position.set(0,5.6,-1.2);const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.6,1),new THREE.MeshStandardMaterial({color:0xE9EEFF,roughness:.15,metalness:.8,flatShading:true,emissive:0x8899ff,emissiveIntensity:.35}));db.add(ball);const cord=new THREE.Mesh(GBOX,mat(0x888899,.5));cord.scale.set(.03,1.6,.03);cord.position.y=1.1;db.add(cord);const dg=spk(0xFFFFFF,2.6);db.add(dg);MG.add(db);MW.ball=ball;MW.dg=dg;
 /* balloons */
 for(let i=0;i<10;i++){const a=i/10*PI*2+.4,r=MWR-1.7,g=new THREE.Group();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r*.95+.8);const bl=new THREE.Mesh(GSPH,mat(MW_RAINBOW[i%7],.35));bl.scale.set(.36,.45,.36);bl.position.y=1.8;const sr=new THREE.Mesh(GBOX,mat(0xFFFFFF,.8));sr.scale.set(.01,1.5,.01);sr.position.y=.9;g.add(bl,sr);MG.add(g);MW.balloons.push({g,bl,ph:i*.9})}
 /* the song board (a little neon jukebox) at the front left */
 const jb=new THREE.Group();jb.position.set(-7.6,0,6.0);MG.add(jb);const jbx=new THREE.Mesh(GBOX,mat(0x3A2A70,.6));jbx.scale.set(1.1,1.7,.8);jbx.position.y=.85;jb.add(jbx);const jg=new THREE.Mesh(GBOX,mwEm(0xFFE14A,.9));jg.scale.set(.8,.55,.05);jg.position.set(0,1.1,.42);jb.add(jg);const jgl=spk(0xFFE14A,2.4);jgl.position.set(0,1.4,.55);jb.add(jgl);MW.jb={g:jb,gl:jgl};obst.push({x:MX-7.6,z:6.0,r:.9,loc:'concert'});
 /* drifting lanterns */
 for(let i=0;i<10;i++){const s=spk(MW_RAINBOW[i%7],1.1);s.material.opacity=.7;s.position.set((Math.random()-.5)*20,1+Math.random()*8,(Math.random()-.5)*16-2);MG.add(s);MW.lanterns.push({s,sp:.3+Math.random()*.4,ph:Math.random()*6})}
 /* shooting stars: a bright head with a long fading tail */
 for(let i=0;i<4;i++){const g=new THREE.Group(),h=spk(0xFFFFFF,.8);h.material.opacity=.95;const tl=new THREE.Mesh(new THREE.ConeGeometry(.12,3.4,8,1,true),new THREE.MeshBasicMaterial({color:0xBFE8FF,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));tl.rotation.z=-PI/2+.3;tl.position.set(1.7,.5,0);g.add(tl,h);g.visible=false;MG.add(g);MW.stars.push({g,on:false,t:0,vx:0,vy:0})}
 /* aurora ribbon high behind the stage */
 const ag=new THREE.PlaneGeometry(40,6,32,1),ac=new Float32Array(ag.attributes.position.count*3);ag.setAttribute('color',new THREE.BufferAttribute(ac,3));
 MW.aur=new THREE.Mesh(ag,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.4,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));MW.aur.position.set(0,10,-17);MG.add(MW.aur);MW.aurBase=ag.attributes.position.array.slice()}
/* fireworks: one pool of glowing points */
const FW={n:520,pos:new Float32Array(520*3),col:new Float32Array(520*3),base:new Float32Array(520*3),vel:new Float32Array(520*3),life:new Float32Array(520)};
for(let i=0;i<FW.n;i++)FW.pos[i*3+1]=-50;
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(FW.pos,3));g.setAttribute('color',new THREE.BufferAttribute(FW.col,3));
 MW.fw=new THREE.Points(g,new THREE.PointsMaterial({size:.5,map:T_('glow'),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));MW.fw.frustumCulled=false;MG.add(MW.fw)}
const _fc=new THREE.Color();
function mwBurst(x,y,z,c1,c2,ring){let n=0;for(let i=0;i<FW.n&&n<44;i++){if(FW.life[i]>0)continue;n++;const a=Math.random()*PI*2,e=ring?0:(Math.random()-.5)*PI,sp=ring?5.2:3.4+Math.random()*2.6;
  FW.pos[i*3]=x;FW.pos[i*3+1]=y;FW.pos[i*3+2]=z;FW.vel[i*3]=Math.cos(a)*Math.cos(e)*sp;FW.vel[i*3+1]=Math.sin(e)*sp+(ring?.6:0)+Math.random();FW.vel[i*3+2]=Math.sin(a)*Math.cos(e)*sp;FW.life[i]=1.5+Math.random()*.5;_fc.setHex(n%2?c1:c2);FW.base[i*3]=_fc.r;FW.base[i*3+1]=_fc.g;FW.base[i*3+2]=_fc.b}}
function mwFireworks(dt){let any=false;for(let i=0;i<FW.n;i++){const L=FW.life[i];if(L<=0)continue;any=true;FW.life[i]=L-dt;if(L-dt<=0){FW.pos[i*3+1]=-50;FW.col[i*3]=FW.col[i*3+1]=FW.col[i*3+2]=0;continue}
  const dr=1-1.3*dt;FW.vel[i*3]*=dr;FW.vel[i*3+1]=FW.vel[i*3+1]*dr-3.4*dt;FW.vel[i*3+2]*=dr;FW.pos[i*3]+=FW.vel[i*3]*dt;FW.pos[i*3+1]+=FW.vel[i*3+1]*dt;FW.pos[i*3+2]+=FW.vel[i*3+2]*dt;const f=Math.min(1,L/1.1);FW.col[i*3]=FW.base[i*3]*f;FW.col[i*3+1]=FW.base[i*3+1]*f;FW.col[i*3+2]=FW.base[i*3+2]*f}
 if(any){MW.fw.geometry.attributes.position.needsUpdate=true;MW.fw.geometry.attributes.color.needsUpdate=true}
 /* rockets rise, then burst */
 for(let i=MW.rockets.length-1;i>=0;i--){const r=MW.rockets[i];r.y+=r.vy*dt;r.s.position.y=r.y;if(r.y>=r.top){mwBurst(r.s.position.x,r.y,r.s.position.z,r.c1,r.c2,r.ring);MG.remove(r.s);MW.rockets.splice(i,1)}}}
function mwLaunch(cols){if(RM||MW.rockets.length>2)return;const x=(Math.random()-.5)*16,z=-4-Math.random()*5,s=spk(0xFFF2B0,.7);s.material.opacity=.9;s.position.set(x,1,z);MG.add(s);const c=cols||MW.songs[MW.song].cols;MW.rockets.push({s,y:1,vy:9+Math.random()*3,top:6.5+Math.random()*3,c1:c[Math.floor(Math.random()*4)],c2:c[Math.floor(Math.random()*4)],ring:Math.random()<.35})}
/* ---------- the characters ---------- */
const MW_SKINS=[
 {id:'tw0',n:'Mix',role:'Twin DJ',col:0x1ED36B,acc:'phones',style:'dj',x:-1.7,z:-7.1,y:.6},
 {id:'tw1',n:'Match',role:'Twin DJ',col:0x2A2A33,acc:'phones',style:'dj',x:1.7,z:-7.1,y:.6,accent:0x1ED36B},
 {id:'d0',n:'Mochi',role:'Cat skin',col:0xFFC9A8,acc:'cat',style:'bounce',x:-5.2,z:-1.0},
 {id:'d1',n:'Clover',role:'Bunny skin',col:0xE2D6FF,acc:'bunny',style:'sway',x:5.2,z:-1.0},
 {id:'d2',n:'Bruno',role:'Bear skin',col:0xD9A878,acc:'bear',style:'jump',x:-5.4,z:2.6},
 {id:'d3',n:'Zip',role:'Alien skin',col:0x9AF0C8,acc:'alien',style:'robot',x:5.4,z:2.6},
 {id:'d4',n:'Rosa',role:'Flower skin',col:0xFFB3D1,acc:'flower',style:'spin',x:-2.6,z:3.6},
 {id:'d5',n:'Goldie',role:'Star-crown skin',col:0xFFE9A0,acc:'crown',style:'wave',x:2.6,z:3.8},
 {id:'d6',n:'Fern',role:'Frog skin',col:0x8EE07A,acc:'frog',style:'hop',x:-8.0,z:0.6},
 {id:'d7',n:'Pip',role:'Penguin skin',col:0x3D4A6B,acc:'penguin',style:'waddle',x:8.0,z:0.8},
 {id:'d8',n:'Rex',role:'Dino skin',col:0xFFB070,acc:'dino',style:'stomp',x:-4.0,z:-4.4},
 {id:'d9',n:'Luna',role:'Moon skin',col:0xC8D8FF,acc:'moon',style:'float',x:4.0,z:-4.4},
 {id:'d10',n:'Mushi',role:'Mushroom skin',col:0xFFF0DC,acc:'mushroom',style:'bob',x:-7.6,z:4.0},
 {id:'d11',n:'Spark',role:'Unicorn skin',col:0xFFD6F0,acc:'unicorn',style:'pop',x:7.6,z:4.2}];
const mwDark=mat(0x2B2430,.5),mwPink=mat(0xFF9AB5,.8),mwWhite=mat(0xFFFFFF,.7);
function mwChar(d){const g=new THREE.Group(),body=new THREE.Mesh(GSPH,mat(d.col,.7));body.scale.set(.62,.56,.58);body.position.y=.56;g.add(body);
 [-1,1].forEach(s=>{const e=new THREE.Mesh(GSPH,mwDark);e.scale.set(.07,.1,.05);e.position.set(s*.2,.62,.5);g.add(e);const c=new THREE.Mesh(GSPH,mwPink);c.scale.set(.1,.06,.03);c.position.set(s*.34,.5,.47);g.add(c)});
 const hands=[-1,1].map(s=>{const h=new THREE.Mesh(GSPH,mat(d.col,.7));h.scale.setScalar(.14);h.position.set(s*.62,.45,.05);g.add(h);return h});
 const acc=new THREE.Group();g.add(acc);const A=d.acc,m1=mat(d.col,.7);let plate=null;
 if(A==='cat')[-1,1].forEach(s=>{const c=new THREE.Mesh(new THREE.ConeGeometry(.15,.28,4),m1);c.position.set(s*.28,1.08,0);c.rotation.z=-s*.25;acc.add(c)});
 if(A==='bunny')[-1,1].forEach(s=>{const c=new THREE.Mesh(GSPH,m1);c.scale.set(.09,.34,.07);c.position.set(s*.18,1.35,0);c.rotation.z=-s*.12;acc.add(c)});
 if(A==='bear')[-1,1].forEach(s=>{const c=new THREE.Mesh(GSPH,m1);c.scale.setScalar(.16);c.position.set(s*.34,1.0,0);acc.add(c)});
 if(A==='alien'){const st=new THREE.Mesh(GBOX,mat(0x6FBFA0,.6));st.scale.set(.025,.35,.025);st.position.set(0,1.18,0);acc.add(st);const b=new THREE.Mesh(GSPH,mwEm(0xFFF08A,.9));b.scale.setScalar(.1);b.position.set(0,1.4,0);acc.add(b)}
 if(A==='flower'){for(let i=0;i<6;i++){const a=i/6*PI*2,p=new THREE.Mesh(GSPH,mat(i%2?0xFF7FAF:0xFFD0E4,.6));p.scale.set(.1,.06,.1);p.position.set(Math.cos(a)*.17,1.1,Math.sin(a)*.17);acc.add(p)}const c=new THREE.Mesh(GSPH,mat(0xFFD84A,.5));c.scale.setScalar(.09);c.position.set(0,1.12,0);acc.add(c)}
 if(A==='crown'){const c=new THREE.Mesh(new THREE.ConeGeometry(.24,.3,5),mwEm(0xFFC83D,.4));c.position.set(0,1.12,0);acc.add(c)}
 if(A==='frog')[-1,1].forEach(s=>{const e=new THREE.Mesh(GSPH,m1);e.scale.setScalar(.15);e.position.set(s*.24,1.02,.08);acc.add(e);const p=new THREE.Mesh(GSPH,mwDark);p.scale.setScalar(.06);p.position.set(s*.24,1.04,.2);acc.add(p)});
 if(A==='penguin'){const bl=new THREE.Mesh(GSPH,mwWhite);bl.scale.set(.4,.4,.2);bl.position.set(0,.46,.4);acc.add(bl);const bk=new THREE.Mesh(new THREE.ConeGeometry(.07,.16,6),mat(0xFFA63A,.5));bk.rotation.x=PI/2;bk.position.set(0,.55,.6);acc.add(bk)}
 if(A==='dino')for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(.09,.2,4),mat(0x7FD06A,.6));c.position.set(0,1.0-i*.04,-.1+i*.12-.12);c.rotation.x=-.3;acc.add(c)}
 if(A==='moon'){const m=new THREE.Mesh(new THREE.TorusGeometry(.22,.07,8,16,PI*1.5),mwEm(0xFFF08A,.7));m.position.set(0,1.18,0);acc.add(m);const st=new THREE.Mesh(new THREE.OctahedronGeometry(.1),mwEm(0xFFF08A,.9));st.position.set(.28,1.32,0);acc.add(st)}
 if(A==='mushroom'){const cp=new THREE.Mesh(new THREE.SphereGeometry(.5,16,10,0,PI*2,0,PI/2),mat(0xE8463A,.6));cp.position.set(0,.98,0);acc.add(cp);[[.2,1.3,.12],[-.22,1.28,-.05],[0,1.44,.18]].forEach(a=>{const d2=new THREE.Mesh(GSPH,mwWhite);d2.scale.setScalar(.07);d2.position.set(a[0],a[1],a[2]);acc.add(d2)})}
 if(A==='unicorn'){const h=new THREE.Mesh(new THREE.ConeGeometry(.08,.4,8),mwEm(0xFFE14A,.6));h.position.set(0,1.28,.05);acc.add(h);[0xFF7FB0,0x7FCBFF,0xB68AFF].forEach((c,i)=>{const m=new THREE.Mesh(GSPH,mat(c,.6));m.scale.setScalar(.12);m.position.set(-.3,.95-i*.12,-.1);acc.add(m)})}
 if(A==='phones'){const ac=d.accent||0x1ED36B,band=new THREE.Mesh(new THREE.TorusGeometry(.62,.045,8,24,PI),mwEm(ac,.5));band.position.set(0,.56,0);acc.add(band);[-1,1].forEach(s=>{const cp=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.12,14),mwEm(ac,.6));cp.rotation.z=PI/2;cp.position.set(s*.63,.56,0);acc.add(cp)})
  const deck=new THREE.Mesh(GBOX,mat(0x120C2A,.5));deck.scale.set(1.1,.3,.55);deck.position.set(0,-.12,.85);g.add(deck);plate=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.03,16),mwEm(d.id==='tw0'?0x1ED36B:0x35E0FF,.6));plate.position.set(0,.05,.85);g.add(plate);
  const gl=spk(d.col,1.8);gl.position.y=.7;gl.material.opacity=.3;g.add(gl)}
 return{g,body,hands,acc,plate}}
MW_SKINS.forEach((d,i)=>{const c=mwChar(d),y=d.y||0;c.g.position.set(d.x,y,d.z);c.g.rotation.y=d.z<-5?0:Math.atan2(-d.x*.25,-(d.z-6));MG.add(c.g);
 Object.assign(d,c,{i,wx:MX+d.x,wy:y,ph:i*.7});MW.dancers.push(d);obst.push({x:MX+d.x,z:d.z,r:.62,loc:'concert'})});
/* ---------- Lumi's rainbow headphones ---------- */
function mwPhones(){const g=new THREE.Group(),c=MW.songs[MW.song].cols;const band=wdMesh(new THREE.TorusGeometry(1.28,.09,10,32,PI),mwEm(c[0],.5));g.add(band);[-1,1].forEach(s=>{const cp=wdMesh(new THREE.CylinderGeometry(.36,.36,.26,16),mwEm(c[s>0?1:2],.6),s*1.32,0,0);cp.rotation.z=PI/2;g.add(cp)});g.userData.mats=[band.material,g.children[1].material,g.children[2].material];return g}
function mwDress(on){if(on){if(!MW.gm)MW.gm=mwPhones();if(!MW.gm.parent)tiltG.add(MW.gm);MW.gm.visible=true;lcrown.visible=false;wdHeadHide()}else{if(MW.gm)MW.gm.visible=false;wdApply()}}
const _wdApplyM=wdApply;wdApply=function(){_wdApplyM();if(MW.in&&MW.gm&&MW.gm.visible)wdHeadHide()};
const _festEnvM=festEnv;festEnv=function(){_festEnvM();if(MW.w>.002)cur.sky.lerp(MW.tint,MW.w)};
/* ---------- the gate on the home island: a glowing speaker ---------- */
{const g=new THREE.Group();g.position.set(MW_GATE.x,0,MW_GATE.z);island.add(g);const base=new THREE.Mesh(new THREE.CylinderGeometry(.75,.85,.3,20),mat(0xD9CFF0,.9));base.position.y=.15;g.add(base);
 const bx=new THREE.Mesh(GBOX,mat(0x3A2A70,.6));bx.scale.set(.7,1.0,.5);bx.position.y=.8;g.add(bx);
 const wf=[0xFF4FA3,0x35E0FF].map((c,k)=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.08,16),mwEm(c,.7));w.rotation.x=PI/2;w.position.set(0,.55+k*.45,.27);g.add(w);return w});
 const note=new THREE.Group();const nh=new THREE.Mesh(GSPH,mwEm(0xFFE14A,.9));nh.scale.set(.14,.1,.1);const ns=new THREE.Mesh(GBOX,mwEm(0xFFE14A,.9));ns.scale.set(.03,.4,.03);ns.position.set(.12,.2,0);const nf=new THREE.Mesh(GBOX,mwEm(0xFFE14A,.9));nf.scale.set(.14,.05,.03);nf.position.set(.19,.38,0);note.add(nh,ns,nf);note.position.y=1.7;g.add(note);
 const gl=spk(0xFF7FD0,3.6);gl.position.y=1.3;g.add(gl);g.scale.setScalar(1.45);MW.gate={g,note,gl,wf};obst.push({x:MW_GATE.x,z:MW_GATE.z,r:1.2})}
/* ---------- songs: the built-in four plus any real songs in assets/music/songs.json ---------- */
function mwLoadSongs(){if(MW.loaded)return;MW.loaded=true;
 fetch('assets/music/songs.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{if(!j||!Array.isArray(j.songs))return;
  const real=j.songs.filter(s=>s&&typeof s.file==='string'&&/^[\w\-. ()\/]+\.(mp3|ogg|m4a|wav|webm)$/i.test(s.file)&&!/\.\./.test(s.file)).slice(0,40).map((s,i)=>{const pal=MW_PAL[i%4];
   return{n:String(s.title||'Song '+(i+1)).slice(0,48),tag:String(s.artist||'').slice(0,48),bpm:+s.bpm>40&&+s.bpm<220?+s.bpm:110,file:'assets/music/'+s.file.replace(/^\/+/,''),cols:Array.isArray(s.colors)&&s.colors.length>=4?s.colors.slice(0,4).map(c=>parseInt(String(c).replace('#',''),16)||0xFFFFFF):pal,sky:MW_SKY[i%4],real:true}});
  if(real.length){MW.songs=real.concat(MW_BUILT);if(MW.in)mwRender()}}).catch(()=>{})}
function mwEnsureAudio(){if(MW.ac)return true;const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;try{MW.ac=(typeof MU!=='undefined'&&MU.ctx)||new A();MW.an=MW.ac.createAnalyser();MW.an.fftSize=64;MW.an.smoothingTimeConstant=.7;MW.fd=new Uint8Array(MW.an.frequencyBinCount);return true}catch(e){MW.ac=null;return false}}
function mwStopReal(restore){if(MW.real){try{MW.real.pause()}catch(e){}MW.real.onended=null;MW.real=null}MW.realOn=false;if(restore&&MW.muWas){MW.muWas=false;if(typeof muSet==='function')muSet(true)}}
function mwPlayReal(s){mwStopReal(false);if(typeof MU!=='undefined'&&MU.on){MW.muWas=true;muSet(false)}
 const a=new Audio(s.file);a.preload='auto';a.volume=Math.max(.05,Math.min(1,(typeof MU!=='undefined'?MU.v:.5)*1.6));MW.real=a;MW.realOn=true;
 if(mwEnsureAudio()){try{if(MW.ac.state==='suspended')MW.ac.resume();const src=MW.ac.createMediaElementSource(a);src.connect(MW.an);MW.an.connect(MW.ac.destination)}catch(e){}}
 a.onended=()=>{const n=MW.songs.findIndex((x,i)=>i>MW.song&&x.real);mwSong(n>=0?n:MW.songs.findIndex(x=>x.real))};
 a.onerror=()=>{MW.realOn=false;tag('That song could not be played');mwRender()};
 a.play().catch(()=>{MW.realOn=false;tag('Tap a song to start it');mwRender()})}
/* ---------- UI ---------- */
const mwEl=document.createElement('div');mwEl.id='mwd';mwEl.hidden=true;mwEl.setAttribute('role','dialog');mwEl.setAttribute('aria-label','Music World');
mwEl.innerHTML='<div class="bkHd"><b id="mwT"></b><button type="button" class="b" id="mwCheer">Cheer!</button><button type="button" class="b" id="mwJam">Jam</button><button type="button" class="b" id="mwPlay" hidden>Pause</button><button type="button" class="b" id="mwSnd" aria-pressed="false">Music: off</button><button type="button" class="b" id="mwLeave" aria-label="Leave Music World">Leave</button></div><div class="bkRow" id="mwSongs"></div><button type="button" class="b" id="mwTap" hidden>Tap on the beat!</button><p class="bkHint" id="mwHint"></p>';
$('#menu').parentElement.appendChild(mwEl);
function mwRender(){if(MJ.on)return;$('#mwT').textContent='Music World · '+MW.met.length+'/'+MW_TOTAL+' met';const s=MW.songs[MW.song];
 $('#mwHint').innerHTML='<b>Lumi × The Twins</b> · '+(s.real?'playing ':'')+'<b>'+s.n.replace(/</g,'&lt;')+'</b>'+(s.real&&s.tag?' · '+s.tag.replace(/</g,'&lt;'):'')+'. Tap a friend to say hi, or dance on the floor.';
 $('#mwSongs').innerHTML=MW.songs.map((x,i)=>'<button type="button" class="b bkN" data-s="'+i+'"'+(i===MW.song?' aria-pressed="true"':'')+' title="'+(x.tag||'').replace(/["<]/g,'')+'">'+(x.real?'♪ ':'')+x.n.replace(/</g,'&lt;')+'</button>').join('');
 $('#mwSongs').querySelectorAll('.bkN').forEach(b=>b.onclick=()=>mwSong(+b.dataset.s,true));
 const on=typeof MU!=='undefined'&&MU.on;$('#mwSnd').textContent='Music: '+(on?'on':'off');$('#mwSnd').setAttribute('aria-pressed',String(on));$('#mwSnd').hidden=!!MW.real;
 const pl=$('#mwPlay');pl.hidden=!MW.real;pl.textContent=MW.realOn?'Pause':'Play'}
function mwSong(i,tap){if(!MW.songs[i])i=0;MW.song=i;const s=MW.songs[i];MW.tint.setHex(s.sky);MW.beams.forEach(b=>b.b.material.color.setHex(s.cols[b.i%4]));MW.lasers.forEach(l=>l.l.material.color.setHex(s.cols[(l.i+1)%4]));if(MW.gm)MW.gm.userData.mats.forEach((m,k)=>{m.color.setHex(s.cols[k]);m.emissive.setHex(s.cols[k])});
 if(s.real)mwPlayReal(s);else mwStopReal(true);
 flash('excited',1.6);setPose('cheerUp',1);kick(.5);hopSmall();spawnBurst('sparkle',new THREE.Vector3(S.x,1.3,S.z),s.cols[0],{n:14,size:.25});tag('Now playing: '+s.n);sfx.star&&sfx.star();mwRender();MW.scT=0;
 for(let k=0;k<2;k++)setTimeout(()=>{if(MW.in)mwLaunch(s.cols)},300+k*700)}
$('#mwSnd').onclick=()=>{if(typeof muSet==='function'){muSet(!MU.on);mwRender()}};
$('#mwPlay').onclick=()=>{if(!MW.real)return;if(MW.realOn){MW.real.pause();MW.realOn=false}else{MW.real.play().catch(()=>{});MW.realOn=true}mwRender()};
$('#mwCheer').onclick=()=>mwCheerNow();
/* Jam: tap on the beat for 32 beats. Nothing can fail: every tap sparkles, a good one counts, and trying once pays stardust. */
const MJ={on:false,beats:32,start:0,hits:0,combo:0,taps:0,last:-1};
function mwJamStart(){if(MJ.on||!MW.in)return;MJ.on=true;MJ.start=MW.q;MJ.hits=0;MJ.combo=0;MJ.taps=0;MJ.last=-1;$('#mwTap').hidden=false;$('#mwSongs').hidden=true;$('#mwJam').textContent='Stop';$('#mwHint').textContent='Tap the big button each time the beat lands. Good taps score, and you cannot lose.';tag('Jam! Tap on the beat')}
function mwJamEnd(done){if(!MJ.on)return;MJ.on=false;$('#mwTap').hidden=true;$('#mwSongs').hidden=false;$('#mwJam').textContent='Jam';$('#mwTap').style.transform='';
 if(done){const n=MJ.hits;let m='Jam done: '+n+'/'+MJ.beats+' on the beat';if(n>MW.best){MW.best=n;if(n>MJ.beats)MW.best=MJ.beats}
  if(MJ.taps>=4&&payOnce('mj1',2))m+=' +2 stardust';if(n>=16&&payOnce('mj2',3))m+=' +3 stardust';mwSave();tag(m);mwCheerNow()}mwRender()}
function mwJamTap(){if(!MJ.on)return;const e=MW.q-MJ.start;if(e<0)return;const ph=MW.q%1,d=Math.min(ph,1-ph),b=Math.round(MW.q),c=MW.songs[MW.song].cols;MJ.taps++;
 const pos=new THREE.Vector3(S.x,1.4,S.z);
 if(d<.2&&b!==MJ.last){MJ.last=b;MJ.hits=Math.min(MJ.beats,MJ.hits+1);MJ.combo++;spawnBurst('sparkle',pos,c[MJ.combo%4],{n:d<.09?16:9,size:.28});setPose(['cheerUp','clap','wave'][MJ.hits%3],.6);kick(.35);hopSmall();tag((d<.09?'Perfect! ':'Good! ')+MJ.hits+'/'+MJ.beats);if(MJ.combo%8===0)mwLaunch(c)}
 else{MJ.combo=0;spawnBurst('sparkle',pos,0xFFFFFF,{n:4,size:.18})}
 if(e>=MJ.beats)mwJamEnd(true)}
$('#mwJam').onclick=()=>MJ.on?mwJamEnd(false):mwJamStart();
const mwTapEl=$('#mwTap');mwTapEl.addEventListener('pointerdown',e=>{e.preventDefault();mwJamTap()});mwTapEl.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)mwJamTap()}});
function mwCheerNow(){MW.cheer=T+2.6;const c=MW.songs[MW.song].cols;flash('excited',2);setPose('cheerUp',1.6);kick(.7);hopSmall();for(let k=0;k<3;k++)spawnBurst('sparkle',new THREE.Vector3(MX+(Math.random()-.5)*8,2+Math.random()*2,(Math.random()-.5)*5),c[k%4],{n:12,size:.3});for(let k=0;k<4;k++)setTimeout(()=>{if(MW.in)mwLaunch(c)},k*420);sfx.star&&sfx.star()}
$('#mwLeave').onclick=()=>mwLeave();
document.addEventListener('visibilitychange',()=>{if(!MW.real)return;if(document.hidden){MW.real.pause()}else if(MW.realOn&&MW.in){MW.real.play().catch(()=>{})}});
/* enter and leave, with the same short fade as the Book World */
function mwGate(){if(MW.in||MW.busy||(typeof BK!=='undefined'&&BK.in))return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 tag('The speaker lights up...');sfx.bell&&sfx.bell();MW.busy=true;bkFadeDo(()=>{MW.busy=false;mwEnter()})}
function mwEnter(){wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='concert';S.x=MX;S.z=8.2;MW.in=true;MG.visible=true;document.body.classList.add('concert');GL.until=T+1e9;GL.x=MX;GL.z=-1;GL.y=.5;GL.zoom=1;camT.set(MX,.5,-1);CAM.tZ=1.3;CAM.tAz=0;CR.next=T+9999;
 mwLoadSongs();festUI();mwEl.hidden=false;MW.song=0;mwSong(0);mwDress(true);card('Music World',RM?1.2:2);if(typeof advBump==='function')advBump('concert')}
function mwLeave(cb){if(!MW.in||MW.busy)return;mwJamEnd(false);MW.busy=true;bkFadeDo(()=>{MW.busy=false;mwExit();cb&&cb()})}
function mwExit(){MW.in=false;MG.visible=false;mwStopReal(true);mwDress(false);S.hop=null;S.path=[];S.loc='home';S.x=MW_GATE.x-1.2;S.z=MW_GATE.z+1.4;document.body.classList.remove('concert');GL.until=0;CAM.tAz=0;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;mwEl.hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelM=travel;travel=function(to,cb){if(S.loc==='concert'){mwLeave(()=>_travelM(to,cb));return}return _travelM(to,cb)};
const _festUIM=festUI;festUI=function(){_festUIM();if(S.loc==='concert'){$('#verbs').hidden=true;$('#top h1').textContent='Music World'}};
const _blockedM=blocked;blocked=function(x,z){if(S.loc!=='concert')return _blockedM(x,z);for(const o of obst){if(o.loc!=='concert')continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+.8*S.sc;if(d<m){const k=d>1e-3?m/d:1;x=o.x+(d>1e-3?dx*k:m);z=o.z+(d>1e-3?dz*k:0)}}
 if(z<-5.1&&Math.abs(x-MX)<5.1)z=-5.1;const ddx=x-MX,rr=Math.hypot(ddx,z),R=MWR-.7;if(rr>R){x=MX+ddx*R/rr;z*=R/rr}return[x,z]};
const _tourGateM=tourGate;tourGate=function(){if(MW.in){tag('Leave Music World first');return false}return _tourGateM()};
/* tap targets: the speaker on the home island; the friends, twins and jukebox inside */
const _fTmw=fTargets;fTargets=function(){const o=_fTmw();
 if(!MW.in&&!(typeof BK!=='undefined'&&BK.in))o.push({p:new THREE.Vector3(MW_GATE.x,1,MW_GATE.z),loc:'home',sz:1.4,fn:()=>goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate)});
 if(MW.in){MW.dancers.forEach(d=>o.push({p:new THREE.Vector3(d.wx,1,d.z),loc:'concert',sz:1.2,fn:()=>goFor('concert',d.wx+(d.x>0?-1.3:1.3),d.z+(d.z<-5?1.9:.2),()=>mwMeet(d))}));
  o.push({p:new THREE.Vector3(MX-7.6,1,6.0),loc:'concert',sz:1.3,fn:()=>goFor('concert',MX-6.1,6.3,()=>mwSong((MW.song+1)%MW.songs.length,true))})}
 return o};
function mwMeet(d){d.hi=T+1.6;flash('happy',1.8);setPose('wave',1.4);kick(.4);hopSmall();spawnBurst('sparkle',new THREE.Vector3(d.wx,1.3,d.z),d.col,{n:12,size:.25});
 const first=!MW.met.includes(d.id);tag(first?d.n+' ('+d.role+') says hi! +1 stardust':d.n+' waves back');
 if(first){MW.met.push(d.id);mwSave();payOnce('mw'+d.i,1);if(MW.met.length===MW_TOTAL){payOnce('mw99',10);setTimeout(()=>tag('You met everyone! +10 stardust'),2400)}mwRender()}}
/* ---------- the show: every frame ---------- */
const _sanMw=santaStep;santaStep=function(dt){_sanMw(dt);mwStep(dt)};
function mwScreen(){const c=MW.scg,s=MW.songs[MW.song],h=n=>'#'+n.toString(16).padStart(6,'0');const gr=c.createLinearGradient(0,0,320,160);gr.addColorStop(0,h(s.cols[3]));gr.addColorStop(1,h(s.cols[0]));c.fillStyle=gr;c.fillRect(0,0,320,160);
 c.fillStyle='rgba(10,6,30,.55)';c.fillRect(0,0,320,40);c.fillStyle='#fff';c.font='bold 20px system-ui,sans-serif';c.textAlign='center';c.fillText('LUMI  ×  THE TWINS',160,27);
 const fd=MW.realOn&&MW.fd;for(let i=0;i<20;i++){const v=fd?Math.min(1,(MW.fd[Math.min(31,Math.floor(i*1.2))]||0)/200):(.25+.7*Math.abs(Math.sin(MW.q*.9+i*.7)))*(RM?.4:1),bh=Math.max(4,v*92);c.fillStyle=h(s.cols[i%4]);c.fillRect(10+i*15,152-bh,11,bh)}
 c.fillStyle='rgba(10,6,30,.55)';c.fillRect(0,42,320,22);c.fillStyle='#fff';c.font='bold 14px system-ui,sans-serif';c.fillText('♪ '+s.n.slice(0,30),160,58);MW.sct.needsUpdate=true}
function mwStep(dt){const t=T;MW.w+=((MW.in?.85:0)-MW.w)*(1-Math.exp(-dt*2.5));
 if(MW.gate&&!RM){MW.gate.note.position.y=1.7+Math.sin(t*2)*.08;MW.gate.note.rotation.y=t*1.2;MW.gate.gl.material.opacity=.4+.25*Math.sin(t*2.4)}
 if(!MW.in)return;CR.next=Math.max(CR.next,T+5);
 const sg=MW.songs[MW.song];MW.q+=dt*sg.bpm/60;const q=MW.q,ph=q%1,bar=Math.floor(q/4);let pulse=RM?.3:Math.pow(1-ph,3);
 /* a real song: the bass drives the pulse */
 if(MW.realOn&&MW.an&&MW.ac&&MW.ac.state==='running'){MW.an.getByteFrequencyData(MW.fd);let b=0;for(let i=0;i<4;i++)b+=MW.fd[i];b/=4*255;MW.bass+=(b-MW.bass)*Math.min(1,dt*18);MW.avg+=(MW.bass-MW.avg)*Math.min(1,dt*1.2);
  if(MW.bass>MW.avg*1.18&&MW.bass>.3&&t>MW.beatT){MW.beatT=t+.22;MW.pulse=1}MW.pulse*=Math.exp(-dt*6);pulse=RM?.3:Math.max(MW.pulse,MW.bass*.7)}
 /* camera: part Lumi, part the stage, so the whole show stays in view */
 GL.until=T+1e9;const k=1-Math.exp(-dt*3);GL.x+=((S.x*.4+MX*.6)-GL.x)*k;GL.z+=((S.z*.3-1.2)-GL.z)*k;GL.y=.5;GL.zoom=1.3;
 const cols=sg.cols;
 if(MJ.on){const el=MJ.beats-(q-MJ.start);$('#mwT').textContent='Jam · '+MJ.hits+'/'+MJ.beats+(MJ.combo>2?' · x'+MJ.combo:'');mwTapEl.style.transform='scale('+(1+.12*pulse).toFixed(3)+')';if(q-MJ.start>=MJ.beats+1)mwJamEnd(true)}
 MW.tiles.forEach(o=>{const v=.2+.7*Math.max(0,Math.sin(q*PI*.5-(o.ix+o.iz)*.8));o.m.emissiveIntensity=RM?.4:Math.min(1,v+pulse*.25)});
 MW.rim.forEach((m,i)=>{m.material.emissiveIntensity=RM?.6:.35+.6*Math.max(0,Math.sin(q*PI*.5+i*.45))});
 MW.edge.material.emissiveIntensity=.5+.6*pulse;
 MW.beams.forEach(b=>{b.g.rotation.z=RM?(b.i-3.5)*.14:Math.sin(q*.35+b.i*1.3)*.6;b.g.rotation.x=RM?0:Math.cos(q*.27+b.i)*.35;b.b.material.opacity=.09+.12*pulse});
 MW.lasers.forEach(l=>{l.g.rotation.z=RM?(l.i-2.5)*.18:Math.sin(q*.5+l.i*1.05)*.9;l.g.rotation.x=RM?-.5:-.55+Math.sin(q*.37+l.i)*.25;l.l.material.opacity=.3+.35*pulse});
 MW.woofers.forEach(w=>w.scale.set(1+.28*pulse,1,1+.28*pulse));
 if(!RM){MW.ball.rotation.y=t*.8;MW.dg.material.opacity=.3+.3*Math.sin(t*3)}
 MW.balloons.forEach(b=>{if(!RM){b.bl.position.y=1.8+Math.sin(t*1.1+b.ph)*.12;b.g.rotation.y=Math.sin(t*.5+b.ph)*.2}});
 MW.jb.gl.material.opacity=.45+.25*Math.sin(t*3);
 /* aurora ribbon: waves and takes the song's colours */
 if(!RM){const pa=MW.aur.geometry.attributes.position,ca=MW.aur.geometry.attributes.color,base=MW.aurBase,n=pa.count;_fc.setHex(cols[0]);const _c2=new THREE.Color(cols[1]),_c3=new THREE.Color(cols[3]);
  for(let i=0;i<n;i++){const x=base[i*3],y=base[i*3+1],top=y>0?1:0;pa.array[i*3+1]=y+Math.sin(t*.8+x*.25)*.9*(top?1:.3);pa.array[i*3+2]=Math.sin(t*.5+x*.18)*1.5;const u=(x+20)/40,m=.5+.5*Math.sin(t*.35+u*5);const r=_fc.r*(1-m)+_c2.r*m,g=_fc.g*(1-m)+_c2.g*m,b=_c3.b*m*.5+_c2.b*m*.5+_fc.b*(1-m);const f=top?.15:1;ca.array[i*3]=r*f;ca.array[i*3+1]=g*f;ca.array[i*3+2]=b*f}
  pa.needsUpdate=true;ca.needsUpdate=true}
 /* drifting lanterns */
 MW.lanterns.forEach(l=>{if(RM)return;l.s.position.y+=l.sp*dt;l.s.position.x+=Math.sin(t*.4+l.ph)*.3*dt;if(l.s.position.y>9.5)l.s.position.y=.8;l.s.material.opacity=.55+.25*Math.sin(t*1.3+l.ph)});
 /* shooting stars, one every few seconds */
 if(!RM&&t>MW.ssT){MW.ssT=t+2.2+Math.random()*3;const s=MW.stars.find(o=>!o.on);if(s){s.on=true;s.t=0;s.g.visible=true;s.g.position.set(-14+Math.random()*28,9+Math.random()*4,-18+Math.random()*10);s.vx=-(9+Math.random()*4);s.vy=-(2.5+Math.random()*2);s.g.children[0].rotation.z=Math.atan2(-s.vy,-s.vx)+PI}}
 MW.stars.forEach(s=>{if(!s.on)return;s.t+=dt;s.g.position.x+=s.vx*dt;s.g.position.y+=s.vy*dt;s.g.children[0].material.opacity=.5*Math.max(0,1-s.t/1.5);s.g.children[1].material.opacity=Math.max(0,1-s.t/1.5);if(s.t>1.5){s.on=false;s.g.visible=false}});
 /* fireworks: one rocket now and then, gentle */
 if(!RM&&t>MW.fwT){MW.fwT=t+3.2+Math.random()*2.2;mwLaunch(cols)}
 mwFireworks(dt);
 if(t>MW.scT){MW.scT=t+.1;mwScreen()}
 /* the dancers, each in their own style, in time */
 MW.dancers.forEach(d=>{const g=d.g,y0=d.wy||0,b=Math.abs(Math.sin(PI*q)),hh=d.hi&&t<d.hi;let y=0,rz=0,ry=g.rotation.y,hl=0,hr=0,sc=1;
  if(RM){g.position.y=y0;return}
  const e=Math.max(b,pulse*.9);
  switch(d.style){case'dj':y=e*.06;hl=Math.sin(q*PI*2)*.12;hr=-hl;if(d.plate)d.plate.rotation.y+=dt*(MW.realOn?3:2);break;
   case'bounce':y=e*.28;sc=1+(.5-b)*.08;hl=b*.3;hr=b*.3;break;
   case'sway':rz=Math.sin(q*PI*.5)*.22;y=b*.08;hl=Math.sin(q*PI*.5)*.4;hr=-hl;break;
   case'jump':y=Math.max(0,Math.sin(q*PI*.5))*.55;hl=hr=y*.8;break;
   case'robot':ry=Math.floor(q)%2?.45:-.45;y=(Math.floor(q*2)%2)*.06;hl=(Math.floor(q)%2)*.5;hr=.5-hl;break;
   case'spin':ry=q*PI*.5;y=b*.15;hl=hr=.2;break;
   case'wave':y=b*.12;hl=Math.sin(q*PI)*.5+.3;hr=-.1;break;
   case'hop':y=Math.abs(Math.sin(q*PI*.5))*.4;hl=hr=y;break;
   case'waddle':rz=Math.sin(q*PI)*.28;y=b*.08;hl=Math.sin(q*PI)*.3;hr=-hl;break;
   case'stomp':y=Math.max(0,.18-b*.3);sc=.88+b*.16;hl=hr=(1-b)*.35;break;
   case'float':y=.25+Math.sin(t*1.4+d.ph)*.18;ry=Math.sin(t*.7+d.ph)*.6;hl=hr=.35;break;
   case'bob':y=b*.1;sc=1+b*.1;rz=Math.sin(q*PI)*.1;hl=hr=b*.2;break;
   case'pop':y=e*.3;sc=.95+e*.18;ry=Math.sin(q*PI*.5)*.5;hl=e*.5;hr=e*.5;break}
  if(hh){y+=Math.abs(Math.sin(t*9))*.3;hl=hr=.5}
  g.position.y=y0+y;g.rotation.z=rz;if(d.style==='spin'||d.style==='robot'||d.style==='float'||d.style==='pop')g.rotation.y=ry;g.scale.set(1+(1-sc)*.5,sc,1+(1-sc)*.5);
  d.hands[0].position.y=.45+hl;d.hands[1].position.y=.45+hr});
 /* Lumi dances when she is on the floor */
 if(!S.hop&&!S.path.length&&T>(MW.dT||0)&&Math.abs(S.x-MX)<4&&S.z>-4.2&&S.z<2.2){MW.dT=t+(60/sg.bpm)*4;const a=['cheerUp','clap','wave'][bar%3];setPose(a,.9);flash('excited',1.2);kick(.3)}
 if(bar!==MW.lastBar){MW.lastBar=bar;if(!RM&&bar%2===0)spawnBurst('sparkle',new THREE.Vector3(MX+(Math.random()-.5)*9,3+Math.random(),-2+Math.random()*3),cols[bar%4],{n:10,size:.28})}
 if(MW.cheer>t&&!RM&&t>(MW.cfT||0)){MW.cfT=t+.16;spawn('heart',MX+(Math.random()-.5)*9,5,(Math.random()-.5)*6,{size:.3,vy:-.8,vx:(Math.random()-.5)*.4,life:2,top:true})}
 if(t>MW.vt){MW.vt=t+.25;const sr=stage.getBoundingClientRect(),pr=mwEl.getBoundingClientRect();CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&MW.in&&!MW.busy&&!(typeof TOUR!=='undefined'&&TOUR.on))mwLeave()});
/* concert tracks for music.js */
Object.assign(MU_T,{
 cw1:{bpm:124,root:60,ch:MU_MAJ,arp:[0,2,4,2,5,4,2,6],oct:12,w:'sawtooth',pad:.03,ap:.045,bass:.08,tick:.07,cut:3400},
 cw2:{bpm:108,root:65,ch:MU_LYD,arp:[0,4,2,5,0,4,3,6],oct:12,w:'triangle',pad:.03,ap:.06,bass:.06,tick:.05,cut:4200},
 cw3:{bpm:98, root:57,ch:MU_MAJ,arp:[0,-1,2,3,-1,2,4,-1],oct:0,w:'square',pad:.03,ap:.03,bass:.08,tick:.06,cut:2200},
 cw4:{bpm:76, root:62,ch:MU_LYD,arp:[0,-1,2,-1,4,-1,5,-1],oct:12,w:'sine',pad:.05,ap:.05,bass:.04,tick:.015,cut:3600}});
const _muWantM=muWant;muWant=function(){if(MW.in){const s=MW.songs[MW.song];return s.theme||'cw1'}return _muWantM()};
/* the guide hint and the journal line */
if(typeof UX_HINTS!=='undefined')UX_HINTS.splice(UX_HINTS.findIndex(h=>h.id==='gate')+1,0,{id:'concert',ok:()=>S.loc==='home'&&Math.hypot(S.x-MW_GATE.x,S.z-MW_GATE.z)<4.2,msg:()=>'The glowing speaker opens Music World, a concert. '+(COARSE?'Tap':'Click')+' it to join the party.'});
if(typeof renderJournal==='function'){const _rjM=renderJournal;renderJournal=function(){_rjM();const el=$('#jList');if(el&&!el.querySelector('.mwLn')){const d=document.createElement('div');d.className='mwLn note';d.textContent='Music World '+MW.met.length+'/'+MW_TOTAL+' friends met';el.appendChild(d)}}}
window.mwDebug={enter:()=>{S.loc==='home'?mwEnter():tag('Go home first')},leave:()=>mwLeave(),song:i=>mwSong(i,true),meet:i=>mwMeet(MW.dancers[i]),launch:()=>mwLaunch(),state:()=>({songs:MW.songs.length,real:!!MW.real,on:MW.realOn,bass:+MW.bass.toFixed(2),calls:renderer.info.render.calls})};
