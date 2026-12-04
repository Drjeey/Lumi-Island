/* ================= M2: Music World, a concert island =================
   A glowing speaker on the home island opens a bright concert: a stage with a big screen, lights and speaker
   stacks, two twin DJs in green and black ("Lumi x The Twins"), a pulsing dance floor, a disco ball, balloons,
   and six Lumi-like friends in different skins dancing. Lumi puts on rainbow headphones and can dance on the
   floor, meet everyone for stardust, and pick the song from a four-song setlist. The show runs on a beat clock so
   it looks lively even with Music off; with Music on, each song has its own synthesised track (see music.js).
   Soft rules kept: nothing can fail, no timers, sound off by default, reduced motion shows a calm still concert.
   No outside brand names, logos or recordings are used. Pattern follows the Book World (books.js). */
const MX=-90,MWR=7.4;
const MW_SONGS=[
 {n:'Neon Pop',tag:'Bright and bouncy',bpm:124,theme:'cw1',cols:[0xFF4FA3,0x35E0FF,0xFFE14A,0x8B5CFF],sky:0x7A3FB5},
 {n:'Bubble Beat',tag:'Round, bubbly and happy',bpm:108,theme:'cw2',cols:[0x4FE0C8,0xFF9AD5,0xFFD84A,0x6FA8FF],sky:0x3F7FB5},
 {n:'Sunset Funk',tag:'Warm groove for walking',bpm:98,theme:'cw3',cols:[0xFF8A3D,0xFF4F6D,0xFFD84A,0xB55AFF],sky:0xB5563F},
 {n:'Starlight Slow Dance',tag:'Gentle and glowing',bpm:76,theme:'cw4',cols:[0x9FB5FF,0xFFB3E6,0xFFF08A,0x8AFFE0],sky:0x3F3F85}];
const MW={in:false,w:0,tint:new THREE.Color(0x7A3FB5),song:0,met:[],busy:false,vt:0,stations:[],dancers:[],gate:null,lastBar:-1,cheer:0,scT:0,gm:null};
(function(){const r=RAW_SAVE.concert&&Array.isArray(RAW_SAVE.concert.met)?RAW_SAVE.concert.met:[];MW.met=r.filter(id=>/^(tw|d)[0-9]$/.test(id)).filter((v,i,a)=>a.indexOf(v)===i);SV.concert={met:MW.met}})();
const mwSave=()=>{SV.concert={met:MW.met};save()};
const MW_GATE={x:2.25,z:-2.75};
const MW_TOTAL=8;
/* ---------- the island ---------- */
const MG=new THREE.Group();MG.position.x=MX;MG.visible=false;scene.add(MG);
const mwAdd=(m,x=0,y=0,z=0,p=MG)=>{m.position.set(x,y,z);p.add(m);return m};
const mwEm=(c,i=.6)=>new THREE.MeshStandardMaterial({color:c,roughness:.45,emissive:c,emissiveIntensity:i});
const MW_RAINBOW=[0xFF4F6D,0xFF9A3D,0xFFD84A,0x6FE07A,0x35C8FF,0x8B5CFF,0xFF4FA3];
MW.tiles=[];MW.beams=[];MW.woofers=[];MW.balloons=[];MW.rim=[];
{const top=mwAdd(new THREE.Mesh(new THREE.CylinderGeometry(MWR,MWR*.96,.5,56),mat(0x5A47A8,.9)),0,-.25,0);
 const under=new THREE.Mesh(new THREE.ConeGeometry(MWR*.96,2.8,36),mat(0x6B4FA8,.9));under.rotation.x=PI;mwAdd(under,0,-1.9,0);
 /* a ring of colour lights around the rim */
 for(let i=0;i<28;i++){const a=i/28*PI*2,m=new THREE.Mesh(GSPH,mwEm(MW_RAINBOW[i%7],.7));m.scale.setScalar(.16);mwAdd(m,Math.cos(a)*(MWR-.25),.12,Math.sin(a)*(MWR-.25));MW.rim.push(m)}
 /* dance floor: a grid of tiles that pulse in waves */
 for(let ix=0;ix<5;ix++)for(let iz=0;iz<4;iz++){const c=MW_RAINBOW[(ix+iz*2)%7],m=new THREE.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.3}),t=new THREE.Mesh(GBOX,m);t.scale.set(1.0,.06,1.0);mwAdd(t,(ix-2)*1.06,.04,(iz-1.5)*1.06-.2);MW.tiles.push({m,ix,iz})}
 /* the stage, with a lit front edge */
 const st=mwAdd(new THREE.Mesh(GBOX,mat(0x4B3589,.7)),0,.25,-4.7);st.scale.set(6.4,.5,2.8);
 const ed=mwAdd(new THREE.Mesh(GBOX,mwEm(0x35E0FF,.9)),0,.4,-3.28);ed.scale.set(6.4,.08,.06);MW.edge=ed;
 /* truss and the big screen */
 [-3.1,3.1].forEach(x=>{const p=mwAdd(new THREE.Mesh(GBOX,mat(0x23194A,.5)),x,2.6,-5.8);p.scale.set(.18,4.2,.18)});
 const bar=mwAdd(new THREE.Mesh(GBOX,mat(0x23194A,.5)),0,4.7,-5.8);bar.scale.set(6.4,.18,.18);
 const cv3=document.createElement('canvas');cv3.width=256;cv3.height=128;MW.scg=cv3.getContext('2d');MW.sct=new THREE.CanvasTexture(cv3);
 const scr=mwAdd(new THREE.Mesh(new THREE.PlaneGeometry(4.6,2.3),new THREE.MeshBasicMaterial({map:MW.sct})),0,3.0,-6.05);
 mwAdd(new THREE.Mesh(GBOX,mat(0x120C2A,.5)),0,3.0,-6.12).scale.set(4.9,2.6,.06);
 /* four light beams that sweep with the beat */
 for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.03,.75,5,14,1,true),new THREE.MeshBasicMaterial({color:MW_SONGS[0].cols[i],transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));const g=new THREE.Group();g.position.set((i-1.5)*1.7,4.6,-5.5);b.position.y=-2.5;g.add(b);MG.add(g);MW.beams.push({g,b,i})}
 /* speaker stacks */
 [-1,1].forEach(s=>{const sp=new THREE.Group();sp.position.set(s*4.6,0,-4.6);MG.add(sp);const bx=new THREE.Mesh(GBOX,mat(0x1B1438,.6));bx.scale.set(1.2,2.2,1);bx.position.y=1.1;sp.add(bx);
  [.55,1.55].forEach((y,k)=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.12,20),mwEm(k?0xFF4FA3:0x35E0FF,.5));w.rotation.x=PI/2;w.position.set(0,y,.52);sp.add(w);MW.woofers.push(w)})});
 /* disco ball */
 const db=new THREE.Group();db.position.set(0,3.9,-.4);const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.5,1),new THREE.MeshStandardMaterial({color:0xE9EEFF,roughness:.15,metalness:.8,flatShading:true,emissive:0x8899ff,emissiveIntensity:.35}));db.add(ball);const cord=new THREE.Mesh(GBOX,mat(0x888899,.5));cord.scale.set(.03,1.2,.03);cord.position.y=.9;db.add(cord);const dg=spk(0xFFFFFF,2.2);db.add(dg);MG.add(db);MW.ball=ball;MW.dg=dg;
 /* balloons */
 for(let i=0;i<7;i++){const a=i/7*PI*2+.4,r=MWR-1.2,g=new THREE.Group();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r*.9+.5);const bl=new THREE.Mesh(GSPH,mat(MW_RAINBOW[i],.35));bl.scale.set(.34,.42,.34);bl.position.y=1.7;const sr=new THREE.Mesh(GBOX,mat(0xFFFFFF,.8));sr.scale.set(.01,1.4,.01);sr.position.y=.85;g.add(bl,sr);MG.add(g);MW.balloons.push({g,bl,ph:i*.9})}
 /* the song board (a little neon jukebox) at the front left */
 const jb=new THREE.Group();jb.position.set(-4.7,0,2.6);MG.add(jb);const jbx=new THREE.Mesh(GBOX,mat(0x3A2A70,.6));jbx.scale.set(1.0,1.5,.7);jbx.position.y=.75;jb.add(jbx);const jtop=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.7,16,1,false,0,PI),mat(0x3A2A70,.6));jtop.rotation.z=PI/2;jtop.rotation.y=PI/2;jtop.position.set(0,1.5,0);jtop.rotation.set(0,0,PI/2);jb.add(jtop);const jg=new THREE.Mesh(GBOX,mwEm(0xFFE14A,.9));jg.scale.set(.7,.5,.05);jg.position.set(0,1.0,.37);jb.add(jg);const jgl=spk(0xFFE14A,2.2);jgl.position.set(0,1.3,.5);jb.add(jgl);MW.jb={g:jb,gl:jgl};obst.push({x:MX-4.7,z:2.6,r:.8,loc:'concert'})}
/* ---------- the characters ---------- */
const MW_SKINS=[
 {id:'tw0',n:'Mix',role:'Twin DJ',col:0x1ED36B,acc:'phones',style:'dj',x:-1.3,z:-4.7,y:.5},
 {id:'tw1',n:'Match',role:'Twin DJ',col:0x2A2A33,acc:'phones',style:'dj',x:1.3,z:-4.7,y:.5,accent:0x1ED36B},
 {id:'d0',n:'Mochi',role:'Cat skin',col:0xFFC9A8,acc:'cat',style:'bounce',x:-3.2,z:-1.6},
 {id:'d1',n:'Clover',role:'Bunny skin',col:0xE2D6FF,acc:'bunny',style:'sway',x:3.2,z:-1.6},
 {id:'d2',n:'Bruno',role:'Bear skin',col:0xD9A878,acc:'bear',style:'jump',x:-3.4,z:.9},
 {id:'d3',n:'Zip',role:'Alien skin',col:0x9AF0C8,acc:'alien',style:'robot',x:3.4,z:.9},
 {id:'d4',n:'Rosa',role:'Flower skin',col:0xFFB3D1,acc:'flower',style:'spin',x:-1.2,z:1.8},
 {id:'d5',n:'Goldie',role:'Star-crown skin',col:0xFFE9A0,acc:'crown',style:'wave',x:1.3,z:1.9}];
const mwDark=mat(0x2B2430,.5),mwPink=mat(0xFF9AB5,.8);
function mwChar(d){const g=new THREE.Group(),body=new THREE.Mesh(GSPH,mat(d.col,.7));body.scale.set(.62,.56,.58);body.position.y=.56;g.add(body);
 [-1,1].forEach(s=>{const e=new THREE.Mesh(GSPH,mwDark);e.scale.set(.07,.1,.05);e.position.set(s*.2,.62,.5);g.add(e);const c=new THREE.Mesh(GSPH,mwPink);c.scale.set(.1,.06,.03);c.position.set(s*.34,.5,.47);g.add(c)});
 const mo=new THREE.Mesh(GBOX,mwDark);mo.scale.set(.1,.025,.02);mo.position.set(0,.48,.55);g.add(mo);
 const hands=[-1,1].map(s=>{const h=new THREE.Mesh(GSPH,mat(d.col,.7));h.scale.setScalar(.14);h.position.set(s*.62,.45,.05);g.add(h);return h});
 const acc=new THREE.Group();g.add(acc);const A=d.acc,m1=mat(d.col,.7);
 if(A==='cat')[-1,1].forEach(s=>{const c=new THREE.Mesh(new THREE.ConeGeometry(.15,.28,4),m1);c.position.set(s*.28,1.08,0);c.rotation.z=-s*.25;acc.add(c)});
 if(A==='bunny')[-1,1].forEach(s=>{const c=new THREE.Mesh(GSPH,m1);c.scale.set(.09,.34,.07);c.position.set(s*.18,1.35,0);c.rotation.z=-s*.12;acc.add(c)});
 if(A==='bear')[-1,1].forEach(s=>{const c=new THREE.Mesh(GSPH,m1);c.scale.setScalar(.16);c.position.set(s*.34,1.0,0);acc.add(c)});
 if(A==='alien'){const st=new THREE.Mesh(GBOX,mat(0x6FBFA0,.6));st.scale.set(.025,.35,.025);st.position.set(0,1.18,0);acc.add(st);const b=new THREE.Mesh(GSPH,mwEm(0xFFF08A,.9));b.scale.setScalar(.1);b.position.set(0,1.4,0);acc.add(b)}
 if(A==='flower'){for(let i=0;i<6;i++){const a=i/6*PI*2,p=new THREE.Mesh(GSPH,mat(i%2?0xFF7FAF:0xFFD0E4,.6));p.scale.set(.1,.06,.1);p.position.set(Math.cos(a)*.17,1.1,Math.sin(a)*.17);acc.add(p)}const c=new THREE.Mesh(GSPH,mat(0xFFD84A,.5));c.scale.setScalar(.09);c.position.set(0,1.12,0);acc.add(c)}
 if(A==='crown'){const c=new THREE.Mesh(new THREE.ConeGeometry(.24,.3,5),mwEm(0xFFC83D,.4));c.position.set(0,1.12,0);acc.add(c)}
 if(A==='phones'){const ac=d.accent||0x1ED36B,band=new THREE.Mesh(new THREE.TorusGeometry(.62,.045,8,24,PI),mwEm(ac,.5));band.position.set(0,.56,0);acc.add(band);[-1,1].forEach(s=>{const cp=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.12,14),mwEm(ac,.6));cp.rotation.z=PI/2;cp.position.set(s*.63,.56,0);acc.add(cp)})}
 if(d.id==='tw1'||d.id==='tw0'){const deck=new THREE.Mesh(GBOX,mat(0x120C2A,.5));deck.scale.set(1.0,.28,.5);deck.position.set(0,-.12,.8);g.add(deck);const pl=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.03,16),mwEm(d.id==='tw0'?0x1ED36B:0x35E0FF,.6));pl.position.set(0,.04,.8);g.add(pl)}
 const gl=spk(d.col,1.6);gl.position.y=.7;gl.material.opacity=.25;g.add(gl);
 return{g,body,hands,acc,gl}}
MW_SKINS.forEach((d,i)=>{const c=mwChar(d),y=d.y||0;c.g.position.set(d.x,y,d.z);c.g.rotation.y=d.z<-3?0:Math.atan2(-d.x*.3,-(d.z-3));MG.add(c.g);
 Object.assign(d,c,{i,wx:MX+d.x,wy:y,ph:i*.7});MW.dancers.push(d);obst.push({x:MX+d.x,z:d.z,r:.62,loc:'concert'})});
/* ---------- Lumi's rainbow headphones ---------- */
function mwPhones(){const g=new THREE.Group(),c=MW_SONGS[MW.song].cols;const band=wdMesh(new THREE.TorusGeometry(1.28,.09,10,32,PI),mwEm(c[0],.5));g.add(band);[-1,1].forEach(s=>{const cp=wdMesh(new THREE.CylinderGeometry(.36,.36,.26,16),mwEm(c[s>0?1:2],.6),s*1.32,0,0);cp.rotation.z=PI/2;g.add(cp)});g.userData.mats=[band.material,g.children[1].material,g.children[2].material];return g}
function mwDress(on){if(on){if(!MW.gm)MW.gm=mwPhones();if(!MW.gm.parent)tiltG.add(MW.gm);MW.gm.visible=true;lcrown.visible=false;wdHeadHide()}else{if(MW.gm)MW.gm.visible=false;wdApply()}}
const _wdApplyM=wdApply;wdApply=function(){_wdApplyM();if(MW.in&&MW.gm&&MW.gm.visible)wdHeadHide()};
const _festEnvM=festEnv;festEnv=function(){_festEnvM();if(MW.w>.002)cur.sky.lerp(MW.tint,MW.w)};
/* ---------- the gate on the home island: a glowing speaker ---------- */
{const g=new THREE.Group();g.position.set(MW_GATE.x,0,MW_GATE.z);island.add(g);const base=new THREE.Mesh(new THREE.CylinderGeometry(.75,.85,.3,20),mat(0xD9CFF0,.9));base.position.y=.15;g.add(base);
 const bx=new THREE.Mesh(GBOX,mat(0x3A2A70,.6));bx.scale.set(.7,1.0,.5);bx.position.y=.8;g.add(bx);
 const wf=[0xFF4FA3,0x35E0FF].map((c,k)=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.08,16),mwEm(c,.7));w.rotation.x=PI/2;w.position.set(0,.55+k*.45,.27);g.add(w);return w});
 const note=new THREE.Group();const nh=new THREE.Mesh(GSPH,mwEm(0xFFE14A,.9));nh.scale.set(.14,.1,.1);const ns=new THREE.Mesh(GBOX,mwEm(0xFFE14A,.9));ns.scale.set(.03,.4,.03);ns.position.set(.12,.2,0);const nf=new THREE.Mesh(GBOX,mwEm(0xFFE14A,.9));nf.scale.set(.14,.05,.03);nf.position.set(.19,.38,0);note.add(nh,ns,nf);note.position.y=1.7;g.add(note);
 const gl=spk(0xFF7FD0,3.6);gl.position.y=1.3;g.add(gl);g.scale.setScalar(1.45);MW.gate={g,note,gl,wf};obst.push({x:MW_GATE.x,z:MW_GATE.z,r:1.2})}
/* ---------- UI ---------- */
const mwEl=document.createElement('div');mwEl.id='mwd';mwEl.hidden=true;mwEl.setAttribute('role','dialog');mwEl.setAttribute('aria-label','Music World');
mwEl.innerHTML='<div class="bkHd"><b id="mwT"></b><button type="button" class="b" id="mwCheer">Cheer!</button><button type="button" class="b" id="mwSnd" aria-pressed="false">Music: off</button><button type="button" class="b" id="mwLeave" aria-label="Leave Music World">Leave</button></div><div class="bkRow" id="mwSongs"></div><p class="bkHint" id="mwHint"></p>';
$('#menu').parentElement.appendChild(mwEl);
function mwRender(){$('#mwT').textContent='Music World · '+MW.met.length+'/'+MW_TOTAL+' met';const s=MW_SONGS[MW.song];
 $('#mwHint').innerHTML='<b>Lumi × The Twins</b> · '+s.n+'. Tap a friend to say hi, or dance on the floor.';
 $('#mwSongs').innerHTML=MW_SONGS.map((x,i)=>'<button type="button" class="b bkN" data-s="'+i+'"'+(i===MW.song?' aria-pressed="true"':'')+' title="'+x.tag+'">'+x.n+'</button>').join('');
 $('#mwSongs').querySelectorAll('.bkN').forEach(b=>b.onclick=()=>mwSong(+b.dataset.s));
 const on=typeof MU!=='undefined'&&MU.on;$('#mwSnd').textContent='Music: '+(on?'on':'off');$('#mwSnd').setAttribute('aria-pressed',String(on))}
function mwSong(i){MW.song=i;const s=MW_SONGS[i];MW.tint.setHex(s.sky);MW.beams.forEach(b=>b.b.material.color.setHex(s.cols[b.i%4]));if(MW.gm)MW.gm.userData.mats.forEach((m,k)=>{m.color.setHex(s.cols[k]);m.emissive.setHex(s.cols[k])});
 flash('excited',1.6);setPose('cheerUp',1);kick(.5);hopSmall();spawnBurst('sparkle',new THREE.Vector3(S.x,1.3,S.z),s.cols[0],{n:14,size:.25});tag('Now playing: '+s.n);sfx.star&&sfx.star();mwRender();MW.scT=0}
$('#mwSnd').onclick=()=>{if(typeof muSet==='function'){muSet(!MU.on);mwRender()}};
$('#mwCheer').onclick=()=>mwCheerNow();
function mwCheerNow(){MW.cheer=T+2.4;const c=MW_SONGS[MW.song].cols;flash('excited',2);setPose('cheerUp',1.6);kick(.7);hopSmall();for(let k=0;k<3;k++)spawnBurst('sparkle',new THREE.Vector3(MX+(Math.random()-.5)*5,2+Math.random()*2,(Math.random()-.5)*3),c[k%4],{n:12,size:.3});sfx.star&&sfx.star()}
$('#mwLeave').onclick=()=>mwLeave();
/* enter and leave, with the same short fade as the Book World */
function mwGate(){if(MW.in||MW.busy||(typeof BK!=='undefined'&&BK.in))return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 tag('The speaker lights up...');sfx.bell&&sfx.bell();MW.busy=true;bkFadeDo(()=>{MW.busy=false;mwEnter()})}
function mwEnter(){wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='concert';S.x=MX;S.z=5.0;MW.in=true;MG.visible=true;document.body.classList.add('concert');GL.until=T+1e9;GL.x=MX;GL.z=0;GL.y=.5;GL.zoom=.72;camT.set(MX,.5,0);CAM.tZ=.72;CAM.tAz=0;CR.next=T+9999;
 festUI();mwEl.hidden=false;MW.song=0;mwSong(0);mwDress(true);card('Music World',RM?1.2:2);if(typeof advBump==='function')advBump('concert')}
function mwLeave(cb){if(!MW.in||MW.busy)return;MW.busy=true;bkFadeDo(()=>{MW.busy=false;mwExit();cb&&cb()})}
function mwExit(){MW.in=false;MG.visible=false;mwDress(false);S.hop=null;S.path=[];S.loc='home';S.x=MW_GATE.x-1.2;S.z=MW_GATE.z+1.4;document.body.classList.remove('concert');GL.until=0;CAM.tAz=0;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;mwEl.hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelM=travel;travel=function(to,cb){if(S.loc==='concert'){mwLeave(()=>_travelM(to,cb));return}return _travelM(to,cb)};
const _festUIM=festUI;festUI=function(){_festUIM();if(S.loc==='concert'){$('#verbs').hidden=true;$('#top h1').textContent='Music World'}};
const _blockedM=blocked;blocked=function(x,z){if(S.loc!=='concert')return _blockedM(x,z);for(const o of obst){if(o.loc!=='concert')continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+.8*S.sc;if(d<m){const k=d>1e-3?m/d:1;x=o.x+(d>1e-3?dx*k:m);z=o.z+(d>1e-3?dz*k:0)}}
 if(z<-2.9&&Math.abs(x-MX)<3.9)z=-2.9;const ddx=x-MX,rr=Math.hypot(ddx,z),R=MWR-.7;if(rr>R){x=MX+ddx*R/rr;z*=R/rr}return[x,z]};
const _tourGateM=tourGate;tourGate=function(){if(MW.in){tag('Leave Music World first');return false}return _tourGateM()};
/* tap targets: the speaker on the home island; the friends, twins and jukebox inside */
const _fTmw=fTargets;fTargets=function(){const o=_fTmw();
 if(!MW.in&&!(typeof BK!=='undefined'&&BK.in))o.push({p:new THREE.Vector3(MW_GATE.x,1,MW_GATE.z),loc:'home',sz:1.4,fn:()=>goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate)});
 if(MW.in){MW.dancers.forEach(d=>o.push({p:new THREE.Vector3(d.wx,1,d.z),loc:'concert',sz:1.2,fn:()=>goFor('concert',d.wx+(d.x>0?-1.3:1.3),d.z+(d.z<-3?1.6:.2),()=>mwMeet(d))}));
  o.push({p:new THREE.Vector3(MX-4.7,1,2.6),loc:'concert',sz:1.3,fn:()=>goFor('concert',MX-3.4,2.9,()=>mwSong((MW.song+1)%MW_SONGS.length))})}
 return o};
function mwMeet(d){d.hi=T+1.6;flash('happy',1.8);setPose('wave',1.4);kick(.4);hopSmall();spawnBurst('sparkle',new THREE.Vector3(d.wx,1.3,d.z),d.col,{n:12,size:.25});
 const first=!MW.met.includes(d.id);tag(first?d.n+' ('+d.role+') says hi! +1 stardust':d.n+' waves back');
 if(first){MW.met.push(d.id);mwSave();payOnce('mw'+d.i,1);if(MW.met.length===MW_TOTAL){payOnce('mw99',10);setTimeout(()=>tag('You met everyone! +10 stardust'),2400)}mwRender()}}
/* ---------- the show: every frame ---------- */
const _sanMw=santaStep;santaStep=function(dt){_sanMw(dt);mwStep(dt)};
function mwScreen(q){const c=MW.scg,s=MW_SONGS[MW.song],h=n=>'#'+n.toString(16).padStart(6,'0');const gr=c.createLinearGradient(0,0,256,128);gr.addColorStop(0,h(s.cols[3]));gr.addColorStop(1,h(s.cols[0]));c.fillStyle=gr;c.fillRect(0,0,256,128);
 c.fillStyle='rgba(10,6,30,.55)';c.fillRect(0,0,256,34);c.fillStyle='#fff';c.font='bold 17px system-ui,sans-serif';c.textAlign='center';c.fillText('LUMI  ×  THE TWINS',128,23);
 for(let i=0;i<16;i++){const v=.25+.7*Math.abs(Math.sin(q*.9+i*.7))*(RM?.4:1),bh=v*78;c.fillStyle=h(s.cols[i%4]);c.fillRect(10+i*15,120-bh,11,bh)}
 c.fillStyle='rgba(10,6,30,.55)';c.fillRect(0,36,256,18);c.fillStyle='#fff';c.font='bold 12px system-ui,sans-serif';c.fillText('♪ '+s.n,128,49);MW.sct.needsUpdate=true}
function mwStep(dt){const t=T;MW.w+=((MW.in?.85:0)-MW.w)*(1-Math.exp(-dt*2.5));
 if(MW.gate&&!RM){MW.gate.note.position.y=1.7+Math.sin(t*2)*.08;MW.gate.note.rotation.y=t*1.2;MW.gate.gl.material.opacity=.4+.25*Math.sin(t*2.4)}
 if(!MW.in)return;CR.next=Math.max(CR.next,T+5);
 const sg=MW_SONGS[MW.song],q=t*sg.bpm/60,ph=q%1,pulse=RM?.3:Math.pow(1-ph,3),bar=Math.floor(q/4);
 /* camera: part Lumi, part the stage, so the whole show stays in view */
 GL.until=T+1e9;const k=1-Math.exp(-dt*3);GL.x+=((S.x*.5+MX*.5)-GL.x)*k;GL.z+=((S.z*.4-1.0)-GL.z)*k;GL.y=.5;GL.zoom=Math.min(.72,CAM.tZ);
 /* floor, rim, beams, woofers, ball, balloons */
 MW.tiles.forEach(o=>{const v=.2+.7*Math.max(0,Math.sin(q*PI*.5-(o.ix+o.iz)*.8));o.m.emissiveIntensity=RM?.4:v;});
 MW.rim.forEach((m,i)=>{m.material.emissiveIntensity=RM?.6:.35+.6*Math.max(0,Math.sin(q*PI*.5+i*.45))});
 MW.edge.material.emissiveIntensity=.5+.6*pulse;
 MW.beams.forEach(b=>{b.g.rotation.z=RM?(b.i-1.5)*.2:Math.sin(q*.35+b.i*1.7)*.6;b.g.rotation.x=RM?0:Math.cos(q*.27+b.i)*.35;b.b.material.opacity=.1+.12*pulse});
 MW.woofers.forEach((w,i)=>w.scale.set(1+.25*pulse,1,1+.25*pulse));
 if(!RM){MW.ball.rotation.y=t*.8;MW.dg.material.opacity=.3+.3*Math.sin(t*3)}
 MW.balloons.forEach(b=>{if(!RM){b.bl.position.y=1.7+Math.sin(t*1.1+b.ph)*.12;b.g.rotation.y=Math.sin(t*.5+b.ph)*.2}});
 MW.jb.gl.material.opacity=.45+.25*Math.sin(t*3);
 if(t>MW.scT){MW.scT=t+.1;mwScreen(q)}
 /* the dancers, each in their own style, in time */
 MW.dancers.forEach(d=>{const g=d.g,y0=d.wy||0,b=Math.abs(Math.sin(PI*q)),hh=d.hi&&t<d.hi;let y=0,rz=0,ry=g.rotation.y,hl=0,hr=0,sc=1;
  if(RM){g.position.y=y0;return}
  switch(d.style){case'dj':y=b*.06;hl=Math.sin(q*PI*2)*.12;hr=-hl;break;
   case'bounce':y=b*.28;sc=1+(.5-b)*.08;hl=b*.3;hr=b*.3;break;
   case'sway':rz=Math.sin(q*PI*.5)*.22;y=b*.08;hl=Math.sin(q*PI*.5)*.4;hr=-hl;break;
   case'jump':y=Math.max(0,Math.sin(q*PI*.5))*.55;hl=hr=y*.8;break;
   case'robot':ry=Math.floor(q)%2?.45:-.45;y=(Math.floor(q*2)%2)*.06;hl=(Math.floor(q)%2)*.5;hr=.5-hl;break;
   case'spin':ry=q*PI*.5;y=b*.15;hl=hr=.2;break;
   case'wave':y=b*.12;hl=Math.sin(q*PI)*.5+.3;hr=-.1;break}
  if(hh){y+=Math.abs(Math.sin(t*9))*.3;hl=hr=.5}
  g.position.y=y0+y;g.rotation.z=rz;if(d.style==='spin'||d.style==='robot')g.rotation.y=ry;g.scale.set(1+(1-sc)*.5,sc,1+(1-sc)*.5);
  d.hands[0].position.y=.45+hl;d.hands[1].position.y=.45+hr;d.gl.material.opacity=.15+.2*pulse});
 /* Lumi dances when she is on the floor */
 if(!S.hop&&!S.path.length&&T>(MW.dT||0)&&Math.abs(S.x-MX)<3&&S.z>-2.8&&S.z<2.3){MW.dT=t+(60/sg.bpm)*4;const a=['cheerUp','clap','wave'][bar%3];setPose(a,.9);flash('excited',1.2);kick(.3)}
 if(bar!==MW.lastBar){MW.lastBar=bar;if(!RM&&bar%2===0){const c=sg.cols;spawnBurst('sparkle',new THREE.Vector3(MX+(Math.random()-.5)*6,3+Math.random(),-2+Math.random()*3),c[bar%4],{n:10,size:.28})}}
 if(MW.cheer>t&&!RM&&t>(MW.cfT||0)){MW.cfT=t+.18;const c=MW_SONGS[MW.song].cols;spawn('heart',MX+(Math.random()-.5)*6,4,(Math.random()-.5)*5,{size:.3,vy:-.8,vx:(Math.random()-.5)*.4,life:2,top:true})}
 if(t>MW.vt){MW.vt=t+.25;const sr=stage.getBoundingClientRect(),pr=mwEl.getBoundingClientRect();CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&MW.in&&!MW.busy&&!(typeof TOUR!=='undefined'&&TOUR.on))mwLeave()});
/* concert tracks for music.js and the setlist's mood */
Object.assign(MU_T,{
 cw1:{bpm:124,root:60,ch:MU_MAJ,arp:[0,2,4,2,5,4,2,6],oct:12,w:'sawtooth',pad:.03,ap:.045,bass:.08,tick:.07,cut:3400},
 cw2:{bpm:108,root:65,ch:MU_LYD,arp:[0,4,2,5,0,4,3,6],oct:12,w:'triangle',pad:.03,ap:.06,bass:.06,tick:.05,cut:4200},
 cw3:{bpm:98, root:57,ch:MU_MAJ,arp:[0,-1,2,3,-1,2,4,-1],oct:0,w:'square',pad:.03,ap:.03,bass:.08,tick:.06,cut:2200},
 cw4:{bpm:76, root:62,ch:MU_LYD,arp:[0,-1,2,-1,4,-1,5,-1],oct:12,w:'sine',pad:.05,ap:.05,bass:.04,tick:.015,cut:3600}});
const _muWantM=muWant;muWant=function(){if(MW.in)return MW_SONGS[MW.song].theme;return _muWantM()};
/* the guide hint and the daily quest */
if(typeof UX_HINTS!=='undefined')UX_HINTS.splice(UX_HINTS.findIndex(h=>h.id==='gate')+1,0,{id:'concert',ok:()=>S.loc==='home'&&Math.hypot(S.x-MW_GATE.x,S.z-MW_GATE.z)<4.2,msg:()=>'The glowing speaker opens Music World, a concert. '+(COARSE?'Tap':'Click')+' it to join the party.'});
if(typeof renderJournal==='function'){const _rjM=renderJournal;renderJournal=function(){_rjM();const el=$('#jList');if(el&&!el.querySelector('.mwLn')){const d=document.createElement('div');d.className='mwLn note';d.textContent='Music World '+MW.met.length+'/'+MW_TOTAL+' friends met';el.appendChild(d)}}}
window.mwDebug={enter:()=>{S.loc==='home'?mwEnter():tag('Go home first')},leave:()=>mwLeave(),song:i=>mwSong(i),meet:i=>mwMeet(MW.dancers[i])};
