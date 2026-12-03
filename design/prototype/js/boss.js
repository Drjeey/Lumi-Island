/* ================= STAGE C2: Frost King ================= */
const KZ=-4.4,KING={active:false,phase:0,cine:null,cam:false,dark:0,darkT:0,gust:0,calm:0,calmV:0,p1:0,p2:0,p3:0,p3max:0,holding:false,landStreak:0,breathUntil:0,nextIc:0,ics:[],crys:[],tok:0,replay:false,sq:{x:0,v:0},btn:'',nextBreath:0,nextHold:0,nextGust:0,trT:0,ringP:-1,thShow:false,thS:0,archUp:false,shT:0,shS:0,popS:1,advancing:false,winning:false,tEl0:0,warmHint:0};
const tbRank=tbPos.map(p=>p.y).map((y,i,a)=>a.filter(v=>v<y).length);
const KLOOK={grumpy:{k:1.9,x:0,z:KZ,lidA:.45,lidS:1,smile:0,crownY:0,crownA:1,cloakS:1,warm:0,eyeS:1,eyeY:0},
sad:{k:1.05,x:0,z:-3.5,lidA:-.45,lidS:1,smile:0,crownY:-.15,crownA:1,cloakS:.55,warm:0,eyeS:.85,eyeY:-.08},
warm:{k:1.05,x:0,z:-3.5,lidA:0,lidS:0,smile:1,crownY:1.6,crownA:0,cloakS:.5,warm:1,eyeS:1,eyeY:0},
guard:{k:.78,x:2.4,z:-2.6,lidA:0,lidS:0,smile:1,crownY:1.6,crownA:0,cloakS:.5,warm:1,eyeS:1,eyeY:0}};
const KV=Object.assign({},KLOOK.grumpy);let kMode='grumpy';
const snapKV=()=>Object.assign(KV,KLOOK[kMode]);
const wpos=(x,y,z)=>_w.set(VX+x,y,z);
const iceM=new THREE.MeshStandardMaterial({color:0xC6E2F8,roughness:.22,emissive:0x7FB2E0,emissiveIntensity:.14}),crystM=new THREE.MeshStandardMaterial({color:0xBFEFFF,roughness:.15,emissive:0x8FDCF5,emissiveIntensity:.45,transparent:true}),cloakM=new THREE.MeshStandardMaterial({color:0xA9CCF2,roughness:.3,emissive:0x6FA0D8,emissiveIntensity:.15}),kEyeM=new THREE.MeshBasicMaterial({color:0xBFE6FF}),shieldM=new THREE.MeshStandardMaterial({color:0xE6F4FF,roughness:.1,transparent:true,opacity:.32,depthWrite:false}),icM=new THREE.MeshStandardMaterial({color:0xD6EBFF,emissive:0x9CC4EE,emissiveIntensity:.25,roughness:.25}),smileM=new THREE.MeshBasicMaterial({color:0xFFB98A});
const kg=new THREE.Group(),kbody=new THREE.Group();kg.add(kbody);
const kb=new THREE.Mesh(GSPH,iceM);kb.scale.set(1.2,1.1,1.1);kb.position.y=1.1;kbody.add(kb);
const kcloak=new THREE.Group();for(let i=0;i<14;i++){const a=i/14*PI*2,c=new THREE.Mesh(GCONE,cloakM);c.scale.set(.2,.75,.2);c.rotation.x=PI;c.position.set(Math.cos(a)*1.05,.45,Math.sin(a)*1.0);kcloak.add(c)}kbody.add(kcloak);
const kEyes=[-1,1].map(s=>{const g=new THREE.Group(),e=new THREE.Mesh(GPILL,kEyeM),lid=new THREE.Mesh(GBOX,iceM);e.scale.set(.13,.3,.08);lid.scale.set(.4,.14,.2);lid.position.set(0,.3,.04);g.add(e,lid);g.position.set(s*.38,1.35,1.08);kbody.add(g);return{g,lid,s}});
const ksmile=new THREE.Mesh(new THREE.TorusGeometry(.28,.05,8,20,PI),smileM);ksmile.rotation.z=PI;ksmile.position.set(0,1.06,1.03);ksmile.scale.setScalar(.001);kbody.add(ksmile);
const kcrown=new THREE.Group();{const band=new THREE.Mesh(new THREE.TorusGeometry(.55,.07,8,24),crystM);band.rotation.x=PI/2;kcrown.add(band);for(let i=0;i<5;i++){const a=i/5*PI*2,c=new THREE.Mesh(GOCT,crystM);c.scale.set(.15,.45,.15);c.position.set(Math.cos(a)*.55,.3,Math.sin(a)*.55);kcrown.add(c)}}kcrown.position.y=2.05;kbody.add(kcrown);
const khand=new THREE.Mesh(GSPH,iceM);khand.scale.setScalar(.26);khand.position.set(1.4,.9,.5);khand.visible=false;kbody.add(khand);
const kshield=new THREE.Mesh(GSPH,shieldM);kshield.position.y=1.1;kshield.visible=false;kbody.add(kshield);
kg.position.z=KZ;kg.visible=false;vil.add(kg);
const kthr=new THREE.Group();{const d=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.6,.3,32),iceM);d.position.y=.15;kthr.add(d);[[-.9,.9,-.9,.32,1],[0,1.4,-1.1,.36,1.5],[.9,.9,-.9,.32,1]].forEach(a=>{const s=new THREE.Mesh(GOCT,iceM);s.scale.set(a[3],a[4],.22);s.position.set(a[0],a[1],a[2]);kthr.add(s)})}kthr.position.set(0,0,KZ);kthr.visible=false;vil.add(kthr);
const karch=new THREE.Mesh(new THREE.TorusGeometry(2.2,.2,10,32,PI),iceM);karch.position.set(0,-4.8,KZ-2.3);karch.scale.setScalar(1.5);karch.visible=false;vil.add(karch);
const kring=new THREE.Group(),kTrk=new THREE.Mesh(new THREE.RingGeometry(.88,1.2,48),decalMat(new THREE.MeshBasicMaterial({color:0xffffff,opacity:.4,side:THREE.DoubleSide}))),kArc=new THREE.Mesh(new THREE.RingGeometry(.88,1.2,48,1,PI/2,.001),new THREE.MeshBasicMaterial({color:0xFFC27A,side:THREE.DoubleSide}));kTrk.rotation.x=kArc.rotation.x=-PI/2;kTrk.position.y=.05;kArc.position.y=.055;kring.add(kTrk,kArc);kring.visible=false;vil.add(kring);
const lcrown=new THREE.Group();{const band=new THREE.Mesh(new THREE.TorusGeometry(.3,.04,8,20),crystM);band.rotation.x=PI/2;lcrown.add(band);for(let i=0;i<5;i++){const a=i/5*PI*2,c=new THREE.Mesh(GOCT,crystM);c.scale.set(.08,.24,.08);c.position.set(Math.cos(a)*.3,.15,Math.sin(a)*.3);lcrown.add(c)}}lcrown.position.set(0,.95,.1);lcrown.rotation.x=.18;lcrown.scale.setScalar(1.7);lcrown.visible=false;tiltG.add(lcrown);
/* crystals for phase 2 */
const CP=[[-2.9,.24],[.3,2.8],[3.2,1.5]];
KING.crys=CP.map(p=>{const g=new THREE.Group(),c=new THREE.Mesh(GOCT,new THREE.MeshStandardMaterial({color:0x7FA6D6,emissive:0x3E6AA8,emissiveIntensity:.15,roughness:.2})),l=new THREE.Group(),lm=new THREE.MeshStandardMaterial({color:0xFFD9A0,emissive:0xFFC27A,emissiveIntensity:.9,roughness:.4}),lb=new THREE.Mesh(GSPH,lm),lh=new THREE.Mesh(new THREE.TorusGeometry(.05,.013,8,14),lm),gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFC27A,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));
lb.scale.set(.15,.17,.15);lh.position.y=.2;l.add(lb,lh);l.visible=false;c.scale.set(.24,.6,.24);c.position.y=.62;gl.scale.set(1.3,1.3,1);gl.position.y=.5;g.add(c,l,gl);g.position.set(p[0],0,p[1]);g.visible=false;vil.add(g);return{g,c,l,gl,x:p[0],z:p[1],thawed:false,born:0,thawT:0}});
function crysReset(){KING.crys.forEach((cr,i)=>{cr.thawed=false;cr.born=T+i*.3;cr.thawT=0;cr.g.visible=true;cr.c.visible=true;cr.l.visible=false;cr.gl.material.opacity=0})}
function crysHide(){KING.crys.forEach(cr=>{cr.g.visible=false})}
/* UI helpers */
let cardT;function card(t,d){const c=$('#card');c.textContent=t;c.classList.add('on');clearTimeout(cardT);cardT=setTimeout(()=>c.classList.remove('on'),d*1000)}
function toll(){const e=$('#toll');e.classList.add('on');setTimeout(()=>e.classList.remove('on'),90)}
function bossUI(){const act=KING.active&&!KING.cine,b=$('#boss');b.hidden=!(act||KING.cine);const ph=KING.phase;$('#bPh').textContent=act&&ph?(ph+'/3 · '+KPH[ph-1].hint):''}
function tagPos(){const t=$('#top');const y=KING.cam||document.body.classList.contains('boss')?bossTop():(t.offsetHeight||60)+10;document.documentElement.style.setProperty('--tt',y+'px')}
const bossTop=()=>($('#boss').hidden||!KING.cam)?0:$('#boss').offsetHeight+(innerHeight<560?14:30);
function kingBtn(){const b=$('#bKing'),lk=FEST.state<2;b.hidden=S.loc!=='village';b.classList.toggle('locked',lk&&!KING.active);b.setAttribute('aria-disabled',lk&&!KING.active);$('#bKingT').textContent=KING.active&&!KING.cine?'Leave':'Frost King';bossUI()}
const calmOf=()=>{if(KING.winning||KING.cine&&KING.cine.kind==='win')return 1;const p=KING.phase;if(!p)return 0;const s=KPH[p-1].span,pr=p===1?KING.p1/10:p===2?KING.p2/3:KING.p3;return s[0]+(s[1]-s[0])*clamp(pr,0,1)};
/* icicles (phase 1) */
const rmIc=ic=>{vil.remove(ic.m,ic.rg);ic.rg.geometry.dispose();ic.rg.material.dispose()};
function spawnIc(){let x=0,z=0;for(let k=0;k<8;k++){if(Math.random()<.4){x=S.x-VX+(Math.random()-.5)*1.4;z=S.z+(Math.random()-.5)*1.4}else{const a=Math.random()*PI*2,rr=Math.sqrt(Math.random())*3;x=Math.cos(a)*rr;z=Math.sin(a)*rr}const l=Math.hypot(x,z);if(l>3){x*=3/l;z*=3/l}if(!obst.some(o=>o.loc==='village'&&Math.hypot(VX+x-o.x,z-o.z)<o.r+.45))break}
const m=new THREE.Mesh(GCONE,icM);m.scale.set(.17,.95,.17);m.rotation.x=PI;m.visible=false;vil.add(m);const rg=new THREE.Mesh(new THREE.RingGeometry(.3,.4,28),decalMat(new THREE.MeshBasicMaterial({color:0xDDEEFF,opacity:0,side:THREE.DoubleSide})));rg.rotation.x=-PI/2;rg.position.set(x,.03,z);vil.add(rg);KING.ics.push({m,rg,x,z,t0:T,state:'warn',y:5})}
function landIc(ic,i){KING.ics.splice(i,1);rmIc(ic);const wx=VX+ic.x,d=Math.hypot(S.x-wx,S.z-ic.z);spawnBurst('snow',wpos(ic.x,.2,ic.z).clone(),0xE9F5FF,{n:8,size:.13});
if(d<.8&&!S.hop&&!S.kb){const l=d||1;let tx=S.x+(S.x-wx)/l*.7,tz=S.z+(S.z-ic.z)/l*.7;[tx,tz]=blocked(tx,tz);S.kb={t0:T,fx:S.x,fz:S.z,tx,tz,d:.3};hopSmall();kick(-.5);flash('oops',.9)}
KING.landStreak++;if(KING.landStreak>=4){KING.landStreak=0;KING.breathUntil=T+10;tag('The King takes a breath')}}
function popIcicle(ic){const i=KING.ics.indexOf(ic);if(i<0)return;KING.ics.splice(i,1);rmIc(ic);S.noNapUntil=T+60;setPose('reach',.8);kick(-.35);flash('happy',.7);spawnBurst('snow',wpos(ic.x,ic.state==='warn'?.4:ic.y,ic.z).clone(),0xE9F5FF,{n:12,size:.15});floatText('+calm',VX+ic.x,(ic.state==='warn'?.5:ic.y)+.3,ic.z,0xFFD9A0);sfx.note();KING.sq.v-=2.5;KING.landStreak=0;KING.p1++;
if(KING.p1>=10&&!KING.advancing){KING.advancing=true;KING.ics.slice().forEach(q=>{rmIc(q)});KING.ics.length=0;const tk=KING.tok;tag('The King slumps. The blizzard begins.');KING.sq.v-=6;FEST.q.push({t:T+1.6,fn:()=>{if(tk===KING.tok){KING.advancing=false;enterPhase(2)}}})}}
function ph1(dt){const rate=T<KING.breathUntil?2.4:1.5;if(!KING.advancing&&T>KING.nextIc&&KING.ics.length<3){KING.nextIc=T+rate;spawnIc();kingVolley()}
for(let i=KING.ics.length-1;i>=0;i--){const ic=KING.ics[i],t=T-ic.t0;if(ic.state==='warn'){const u=clamp(t/1,0,1);ic.rg.scale.setScalar(.6+.4*u);ic.rg.material.opacity=.55*Math.min(1,u*3);if(u>=1){ic.state='fall';ic.t0=T;ic.m.visible=true}}
else{const u=clamp(t/(RM?1.8:1.3),0,1);ic.y=lerp(4.6,.5,u*u*.5+u*.5);ic.m.position.set(ic.x,ic.y,ic.z);ic.rg.material.opacity=.55*(1-u*.4);if(u>=1)landIc(ic,i)}}}
/* blizzard (phase 2) */
function tapCrystal(cr){if(cr.thawed)return;if(!(T<BUF.warm)){tag('Press Warm first, then tap a crystal');return}const a=Math.atan2(S.z-cr.z,S.x-(VX+cr.x));goFor('village',VX+cr.x+Math.cos(a)*.9,cr.z+Math.sin(a)*.9,()=>thawCrystal(cr))}
function thawCrystal(cr){if(cr.thawed||KING.phase!==2)return;cr.thawed=true;cr.thawT=T;BUF.warm=0;setPose('reach',1);flash('happy',1.2);kick(-.3);spawnBurst('sparkle',wpos(cr.x,.7,cr.z).clone(),0xFFC27A,{n:12});sfx.note();KING.p2++;tag('Crystal thawed '+KING.p2+'/3');
if(KING.p2>=3){KING.shT=0;const tk=KING.tok;FEST.q.push({t:T+1.8,fn:()=>{if(tk===KING.tok)enterPhase(3)}});tag('The shield melts')}}
function ph2(dt){const ph=(T%6)/2,g=ph<1?Math.sin(ph*PI):0;KING.gust=RM?0:g*.3;if(g>.2&&T>KING.nextGust){KING.nextGust=T+.12;spawn('glow',VX-2.4,.4+Math.random()*1.6,(Math.random()-.5)*4,{vx:5,life:.9,size:.35,a:.4,color:0xF2F9FF,grow:.2})}
KING.crys.forEach(cr=>{const u=easeBack(clamp((T-cr.born)/.6,0,1)),th=cr.thawed?clamp((T-cr.thawT)/.6,0,1):0;cr.g.scale.setScalar(Math.max(.001,u));cr.c.scale.set(.24*(1-th),.6*(1-th),.24*(1-th));cr.c.visible=th<1;cr.l.visible=th>0;cr.l.scale.setScalar(Math.max(.001,th));cr.l.position.y=.55+.06*Math.sin(T*2+cr.x);cr.gl.material.opacity=th*(.6+.15*Math.sin(T*2.4));cr.c.rotation.y+=dt*.6})}
/* heart (phase 3) */
function kingHoldStart(){if(!(KING.active&&!KING.cine&&KING.phase===3))return;KING.holding=true;const dx=S.x-(VX+KV.x),dz=S.z-KV.z,d=Math.hypot(dx,dz);if(d>2.4)hopTo(VX+KV.x+dx/d*1.7,KV.z+dz/d*1.7,{})}
function kingHoldStop(){KING.holding=false}
function hitKing(e){if(!(KING.active&&!KING.cine&&KING.phase===3))return false;const r=cv.getBoundingClientRect();_w.set(VX+KV.x,1.1*KV.k,KV.z);const dist=cam.position.distanceTo(_w);_w.project(cam);const d=Math.hypot((_w.x+1)/2*r.width+r.left-e.clientX,(1-_w.y)/2*r.height+r.top-e.clientY);return d<Math.max(60,1.4*KV.k/(2*dist*Math.tan(16*PI/180))*r.height)}
function ph3(dt){const k=KING;if(k.p3>=1&&!k.winning){k.winning=true;beginCine('win');return}const near=Math.hypot(S.x-(VX+KV.x),S.z-KV.z)<3.4;
if(k.holding&&near){k.p3=Math.min(1,k.p3+dt/5);k.p3max=Math.max(k.p3max,k.p3);if(!S.hop)setPose('cradle',.25);k.nextHold-=dt;if(k.nextHold<=0){k.nextHold=RM?1.4:.9;spawnBurst(k.p3>.5?'sparkle':'snow',wpos(KV.x,KV.k*1.6,KV.z+.9*KV.k).clone(),k.p3>.5?0xFFD9A0:0xE9F5FF,{n:8,size:.18})}}
else if(k.p3<1){const fl=k.p3max*.5;if(k.p3>fl)k.p3=Math.max(fl,k.p3-dt/25)}
k.warmHint=k.p3*.6;if(k.p3>=1&&!k.winning){k.winning=true;beginCine('win')}}
/* phases (data table) */
const KPH=[
{n:'Throne',hint:'Tap the icicles before they land',enter(){KING.p1=0;KING.nextIc=T+1;KING.landStreak=0;KING.advancing=false;KING.ics.forEach(rmIc);KING.ics.length=0;kMode='grumpy';tag('Pop the falling icicles')},update:ph1,span:[0,.4]},
{n:'Blizzard',hint:'Press Warm, then tap a crystal',enter(){KING.p2=0;KING.shT=1;crysReset();kMode='grumpy';tag('Blizzard! Press Warm, then tap a crystal')},update:ph2,span:[.4,.7]},
{n:'Heart',hint:'Press and hold on the King',enter(){KING.shT=0;KING.gust=0;crysHide();kMode='sad';KING.p3=0;KING.p3max=0;KING.winning=false;KING.holding=false;tag('He looks small now. Press and hold on the King.')},update:ph3,span:[.7,1]}];
function enterPhase(n){KING.phase=n;KPH[n-1].enter();bossUI();kingBtn();COMBAT.emit('phase',{n})}
/* cinematics */
const CINE={
enter:[{u:0,fn:()=>{KING.darkT=1;KING.thShow=true}},{u:0,c:1,fn:()=>{toll();sfx.lowBell();if(!RM){KING.tEl0=CAM.tEl;CAM.tEl=.5}}},{u:.14,fn:()=>{KING.archUp=true}},{u:.2,c:1,fn:()=>{toll();sfx.lowBell()}},{u:.42,c:1,fn:()=>card('The Frost King',RM?1.1:2)},{u:.7,c:1,fn:()=>{if(!RM&&KING.tEl0){CAM.tEl=KING.tEl0}}}],
win:[{u:0,fn:()=>{kMode='warm';KING.holding=false;KING.darkT=.5}},{u:.1,fn:()=>{KING.treeLit=true;sfx.melody()}},{u:.14,c:1,fn:()=>spawnBurst('sparkle',wpos(KV.x,KV.k*2,KV.z+.5).clone(),0xFFD9A0,{n:16,size:.22})},{u:.6,c:1,fn:()=>card('The Frost King is warm',RM?1.2:2.2)},{u:.8,fn:()=>{kMode='guard';KING.archUp=false;KING.thShow=false;KING.darkT=0}},{u:.88,fn:()=>{spawnBurst('star',new THREE.Vector3(VX,2.4,0),0xFFD36A,{n:22,size:.5,speed:3});FEST.sparkUntil=T+6}}]};
function beginCine(kind){KING.cine={kind,t0:T,dur:(kind==='enter'?4:5)*(RM?.4:1),steps:CINE[kind].map(s=>Object.assign({done:false},s)),skipped:false};bossUI();kingBtn()}
function skipCine(){const c=KING.cine;if(!c)return;c.skipped=true;c.t0=T-c.dur-.01;$('#card').classList.remove('on')}
function cineStep(){const c=KING.cine,u=clamp((T-c.t0)/c.dur,0,1);c.steps.forEach(s=>{if(!s.done&&u>=s.u){s.done=true;if(!(c.skipped&&s.c))s.fn()}});if(c.kind==='enter')KING.popS=easeBack(clamp((u-.35)/.4,0,1));
if(u>=1){const k=c.kind;KING.cine=null;if(k==='enter')finishEnter();else finishWin()}}
function finishEnter(){KING.active=true;KING.cam=true;KING.popS=1;if(KING.tEl0){CAM.tEl=KING.tEl0;KING.tEl0=0}KING.tElF=CAM.tEl;CAM.tEl=.55;bossUI();reframe();enterPhase(1)}
function kingRewards(){if(!KING.replay){SV.kingWarmed=1;SV.crownUnlocked=1;SV.auroraTrailUnlocked=1;payOnce('k1',25);tag('Frost Crown and Aurora trail unlocked, see Menu (+25 stardust)')}else{SV.kingReplays++;award(3);tag('The King is warm again (+3 stardust)')}save();crownUI();renderJournal()}
function finishWin(){if(KING.tElF){CAM.tEl=KING.tElF;KING.tElF=0}kingRewards();KING.treeLit=false;KING.active=false;KING.cam=false;KING.phase=0;KING.winning=false;KING.darkT=0;KING.popS=1;reframe();bossUI();kingBtn()}
/* start / leave / tap */
function resetFight(){KING.ics.forEach(rmIc);KING.ics.length=0;crysHide();KING.p1=KING.p2=KING.p3=KING.p3max=0;KING.shT=0;KING.shS=0;KING.advancing=false;KING.winning=false;KING.holding=false;KING.breathUntil=0;KING.landStreak=0;kMode='grumpy';snapKV()}
function prepFight(){CRS.slice().forEach(removeCreature);stopHold();KING.tok++;KING.replay=!!SV.kingWarmed;resetFight()}
function startKing(){if(S.loc!=='village'){travel('village',()=>startKing());return}if(KING.active||KING.cine)return;if(FEST.state<2){tag('Light the village first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}wake();prepFight();KING.popS=0;kg.visible=true;beginCine('enter')}
function quickStart(n,fresh){if(S.loc!=='village'){travel('village',()=>quickStart(n,fresh));return}KING.cine=null;prepFight();KING.active=true;KING.cam=true;KING.darkT=1;KING.thShow=true;KING.archUp=true;KING.popS=1;kg.visible=true;if(!KING.tElF){KING.tElF=CAM.tEl;CAM.tEl=.55}bossUI();reframe();if(n>=2)KING.p1=10;if(n>=3)KING.p2=3;enterPhase(n)}
function leaveKing(){if(KING.tElF){CAM.tEl=KING.tElF;KING.tElF=0}KING.tok++;KING.treeLit=false;KING.cine=null;KING.active=false;KING.cam=false;KING.phase=0;KING.darkT=0;KING.thShow=false;KING.archUp=false;KING.holding=false;KING.winning=false;KING.popS=1;if(KING.tEl0){CAM.tEl=KING.tEl0;KING.tEl0=0}KING.ics.forEach(rmIc);KING.ics.length=0;crysHide();KING.shT=0;KING.gust=0;kMode=SV.kingWarmed?'guard':'grumpy';snapKV();reframe();bossUI();kingBtn();$('#card').classList.remove('on');tag('The King will wait for you')}
function tapKing(e){if(!KING.active||KING.cine)return false;const r=cv.getBoundingClientRect();let best=null,bd=1e9;
const cand=(p,rad,fn)=>{_w.copy(p).project(cam);if(_w.z>1)return;const d=Math.hypot((_w.x+1)/2*r.width+r.left-e.clientX,(1-_w.y)/2*r.height+r.top-e.clientY);if(d<rad&&d<bd){bd=d;best=fn}};
if(KING.phase===1)KING.ics.forEach(ic=>cand(new THREE.Vector3(VX+ic.x,ic.state==='warn'?.35:ic.y,ic.z),64,()=>popIcicle(ic)));
if(KING.phase===2)KING.crys.forEach(cr=>{if(!cr.thawed)cand(new THREE.Vector3(VX+cr.x,.6,cr.z),70,()=>tapCrystal(cr))});
if(!best)return false;best();return true}
$('#bKing').onclick=()=>{if(KING.cine)return;if(KING.active){leaveKing();return}if(FEST.state<2){tag('Light the village first');return}startKing()};
$('#vHold').onclick=()=>{if(HOLD.c||KING.holding){stopHold();kingHoldStop();return}if(KING.active&&!KING.cine&&KING.phase===3){kingHoldStart();return}let b=null,bd=1e9;CRS.forEach(c=>{if(c.state!=='active')return;const d=Math.hypot(S.x-c.x,S.z-c.z);if(d<bd){bd=d;b=c}});if(b&&bd<7)startHold(b);else tag('Nothing to hold nearby')};
$('#dK1').onclick=()=>{if(KING.active||KING.cine)leaveKing();quickStart(1)};$('#dK2').onclick=()=>quickStart(2);$('#dK3').onclick=()=>quickStart(3);
$('#dKW').onclick=()=>{if(!(KING.active&&!KING.cine&&KING.phase===3)){quickStart(3);FEST.q.push({t:T+.6,fn:()=>{KING.p3=1}})}else KING.p3=1};
$('#dKR').onclick=()=>{leaveKing();SV.kingWarmed=0;SV.crownUnlocked=0;SV.auroraTrailUnlocked=0;SV.kingReplays=0;SV.crownOn=0;SV.trailOn=0;kMode='grumpy';snapKV();kg.visible=false;save();crownUI();renderJournal();tag('King reset')};
new ResizeObserver(()=>{if(KING.cam)reframe()}).observe($('#boss'));
/* rewards UI */
function crownUI(){$('#mCrown').hidden=!SV.crownUnlocked;$('#mTrail').hidden=!SV.auroraTrailUnlocked;$('#mCrown').setAttribute('aria-pressed',!!SV.crownOn);$('#mTrail').setAttribute('aria-pressed',!!SV.trailOn);$('#mCrown').textContent='Frost Crown: '+(SV.crownOn?'on':'off');$('#mTrail').textContent='Aurora trail: '+(SV.trailOn?'on':'off');lcrown.visible=!!SV.crownOn&&!!SV.crownUnlocked}
$('#mCrown').onclick=()=>{SV.crownOn=SV.crownOn?0:1;save();crownUI()};$('#mTrail').onclick=()=>{SV.trailOn=SV.trailOn?0:1;save();crownUI()};
const _rj=renderJournal;renderJournal=function(){_rj();$('#jList').insertAdjacentHTML('beforeend',SV.kingWarmed?'<div class="je"><div class="pt" style="background:#C6E2F8"><i style="background:#FFB98A"></i><i style="background:#FFB98A"></i></div><div><b>Frost King</b><small>ice · warmed '+(1+SV.kingReplays)+' time'+(SV.kingReplays?'s':'')+'</small><small>A little warmth goes a long way.</small></div></div>':'<div class="je"><div class="pt sil"></div><div><b>???</b><small>Not met yet</small></div></div>')};
const ATC=[0x9BF0C8,0xC7B3FF,0xBFE9FF];let atI=0;
/* per frame */
function kingUpdate(dt){const act=KING.active||!!KING.cine,key=S.loc+'|'+FEST.state+'|'+KING.active+'|'+!!KING.cine+'|'+KING.phase;if(key!==KING.btn){KING.btn=key;kingBtn()}document.body.classList.toggle('boss',act);
if(SV.trailOn&&SV.auroraTrailUnlocked&&(S.hop||S.path.length)&&T>KING.trT){KING.trT=T+(RM?.14:.05);spawn('glow',S.x,.25+.12*S.sc,S.z,{life:1.3,size:.6,grow:-.15,a:.95,color:ATC[atI++%3],vy:.15,top:true})}
if(lcrown.visible&&T>(KING.csT||0)){KING.csT=T+(RM?1.2:.45);lcrown.getWorldPosition(_w);spawn('glow',_w.x+(Math.random()-.5)*.3,_w.y+.25,_w.z,{life:.7,size:.24,grow:-.3,a:.9,color:0xBFEFFF,vy:.25,top:true})}
if(KING.active)S.noNapUntil=Math.max(S.noNapUntil||0,T+30);
if(KING.cine)cineStep();
KING.dark+=(KING.darkT-KING.dark)*Math.min(1,dt*1.5);
const L=KLOOK[kMode];for(const k in L)KV[k]+=(L[k]-KV[k])*Math.min(1,dt*(k==='k'||k==='x'||k==='z'?1.6:2.5));
kg.visible=act||!!SV.kingWarmed&&kMode==='guard'||(KING.active);if(!act&&!SV.kingWarmed)kg.visible=false;
KING.sq.v+=(180*(0-KING.sq.x)-11*KING.sq.v)*dt;KING.sq.x+=KING.sq.v*dt;const sy=1+KING.sq.x,sxz=1/Math.sqrt(Math.max(.3,sy));
kg.position.set(KV.x,Math.sin(T*1.3)*.04,KV.z);kg.scale.setScalar(Math.max(.01,KV.k*KING.popS));kbody.scale.set(sxz,sy,sxz);
kEyes.forEach(E=>{E.lid.rotation.z=E.s*KV.lidA;{const ls=Math.max(.001,KV.lidS);E.lid.scale.set(.4*ls,.14*ls,.2*ls)}E.g.scale.setScalar(KV.eyeS);E.g.position.y=1.35+KV.eyeY});
kEyeM.color.setHex(0xBFE6FF).lerp(_c2.setHex(0xFFD9A0),clamp(KV.warm+KING.warmHint,0,1));ksmile.scale.setScalar(Math.max(.001,KV.smile));
kcrown.position.y=2.05+KV.crownY;crystM.opacity=KV.crownA;kcrown.visible=KV.crownA>.02;kcrown.rotation.y+=dt*.4;kcloak.scale.setScalar(Math.max(.01,KV.cloakS));
khand.visible=kMode==='guard';if(khand.visible){khand.position.y=.9+Math.max(0,Math.sin(T*4))*.35}
KING.shS+=(KING.shT-KING.shS)*Math.min(1,dt*2);kshield.visible=KING.shS>.02;kshield.scale.setScalar(1.85*Math.max(.01,KING.shS));shieldM.opacity=.32*KING.shS;
KING.thS+=((KING.thShow?1:0)-KING.thS)*Math.min(1,dt*2);kthr.visible=KING.thS>.02;kthr.scale.setScalar(1.5*Math.max(.01,KING.thS));
karch.position.y+=((KING.archUp?0:-4.8)-karch.position.y)*Math.min(1,dt*2);karch.visible=karch.position.y>-4.5;
if(act&&kMode!=='warm'&&kMode!=='guard'&&T>KING.nextBreath){KING.nextBreath=T+(RM?1.4:.6);spawn('glow',VX+KV.x,KV.k*1.0,KV.z+1.1*KV.k,{vy:.08,vz:.35,life:1.3,size:.5*KV.k+.2,grow:1.1,a:.3,color:0xDFF1FF})}
if(KING.active&&!KING.cine&&KING.phase)KPH[KING.phase-1].update(dt);
else if(!KING.active){KING.gust=0;KING.crys.forEach(cr=>{if(cr.g.visible&&!KING.active)cr.g.visible=false})}
const showRing=KING.active&&!KING.cine&&KING.phase===3;kring.visible=showRing;if(showRing){kring.position.set(KV.x,0,KV.z);kring.scale.setScalar(Math.max(.6,KV.k*1.5));KING.p3d=(KING.p3d||0)+(KING.p3-(KING.p3d||0))*Math.min(1,dt*6);const v=Math.round(KING.p3d*60);if(v!==KING.ringP){KING.ringP=v;const l=Math.max(.001,KING.p3d*PI*2);kArc.geometry.dispose();kArc.geometry=new THREE.RingGeometry(.88,1.2,48,1,PI/2-l,l)}}
KING.calm=calmOf();KING.calmV+=(KING.calm-KING.calmV)*Math.min(1,dt*3);$('#bFill').style.width=(KING.calmV*100).toFixed(1)+'%'}
if(SV.kingWarmed){kMode='guard';snapKV()}crownUI();renderJournal();
