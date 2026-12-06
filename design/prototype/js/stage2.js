/* ================= STAGE 2: Star Pond + Focus Meadow ================= */
TD.star=x=>{x.fillStyle='#FFC83D';x.strokeStyle='#FFC83D';x.lineJoin='round';x.lineWidth=14;x.beginPath();for(let i=0;i<10;i++){const r=i%2?24:52,a=-PI/2+i*PI/5;x[i?'lineTo':'moveTo'](64+Math.cos(a)*r,68+Math.sin(a)*r)}x.closePath();x.stroke();x.fill()};
const PEACH=new THREE.Color(0xFFD9C4),AMBER=new THREE.Color(0xF5B83D),GREEN=new THREE.Color(0x34C77B),moodC=new THREE.Color(0xFFD9C4);let moodW=0;
/* snapshot of the stored save, taken before any module can call save(): later modules (advent, wardrobe, workshop, wood, santa) read their own keys from it */
let RAW_SAVE={};try{RAW_SAVE=JSON.parse(localStorage.getItem('lumiIsland')||'{}')||{}}catch(e){}
function loadDB(){const d={v:2,dust:0,flowers:0,caught:0,festivalProgress:0,q:{windows:[0,0,0,0,0],gifts:[0,0,0,0,0,0,0,0],orn:0,pond:0,wisps:[0,0,0],done:[0,0,0,0,0]},pd:{},cf:[],jr:{},poi:[0,0,0,0,0,0,0,0,0,0,0,0],kingWarmed:0,crownUnlocked:0,auroraTrailUnlocked:0,kingReplays:0,crownOn:0,trailOn:0};try{let j=JSON.parse(localStorage.getItem('lumiIsland')||'null');if(!j){j=JSON.parse(localStorage.getItem('lumiIsland.s2')||'null')}if(j){d.dust=Math.max(0,+j.dust||0);d.flowers=Math.max(0,+j.flowers||0);d.caught=Math.max(0,+j.caught||0);d.festivalProgress=clamp(Math.floor(+j.festivalProgress||0),0,3);d.kingWarmed=j.kingWarmed?1:0;d.crownUnlocked=j.crownUnlocked?1:0;d.auroraTrailUnlocked=j.auroraTrailUnlocked?1:0;d.kingReplays=Math.max(0,Math.floor(+j.kingReplays||0));d.crownOn=j.crownOn?1:0;d.trailOn=j.trailOn?1:0;if(Array.isArray(j.poi))d.poi=d.poi.map((_,i)=>j.poi[i]?1:0);const q=j.q;if(q){const arr=(a,n)=>Array.from({length:n},(_,i)=>a&&a[i]?1:0);d.q.windows=arr(q.windows,5);d.q.gifts=arr(q.gifts,8);d.q.wisps=arr(q.wisps,3);d.q.done=arr(q.done,5);d.q.orn=clamp(Math.floor(+q.orn||0),0,12);d.q.pond=clamp(+q.pond||0,0,5)}
if(j.pd&&typeof j.pd==='object'){for(const k in j.pd)if(j.pd[k]&&/^[a-z]{1,2}[0-9]{1,2}$/.test(k))d.pd[k]=1}else{d.q.done.forEach((v,i)=>{if(v)d.pd['b'+i]=1});d.q.windows.forEach((v,i)=>{if(v)d.pd['w'+i]=1});d.q.gifts.forEach((v,i)=>{if(v)d.pd['g'+i]=1});for(let i=1;i<=d.q.orn;i++)d.pd['o'+i]=1;d.q.wisps.forEach((v,i)=>{if(v)d.pd['wi'+i]=1})}
if(Array.isArray(j.cf))d.cf=j.cf.filter(s=>typeof s==='string'&&/^[a-z]{1,12}$/.test(s)).slice(0,6);
if(j.jr&&typeof j.jr==='object'){for(const k in j.jr){const e=j.jr[k];if(/^[a-z]{1,12}$/.test(k)&&e)d.jr[k]={met:e.met?1:0,n:Math.max(0,Math.floor(+e.n||0))}}}
}}catch(e){}return d}
const SV=loadDB();

/* merged with the snapshot so a save made before a later module has registered its keys can never drop them */
const save=()=>{try{localStorage.setItem('lumiIsland',JSON.stringify(Object.assign({},RAW_SAVE,SV)))}catch(e){}};
const stat=()=>{$('#stStars').textContent='Stars: '+SV.caught;$('#stDust').textContent='Stardust: '+SV.dust;$('#stFl').textContent='Flowers: '+SV.flowers};
const _v=new THREE.Vector3(),easeBack=u=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(u-1,3)+c1*Math.pow(u-1,2)};
/* pond ripples */
const prip=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.82,1,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-PI/2;m.position.y=.03;m.visible=false;pond.add(m);return{m,t0:-9}});
let pripI=0;const pondRipple=(x,z)=>{const q=prip[pripI++%3];q.t0=T;q.m.position.x=x-PX;q.m.position.z=z-PZ;q.m.visible=true};
/* falling stars */
const stars2=[];let nextStar=3;
function dropStar(){const a=Math.random()*PI*2,rr=Math.sqrt(Math.random())*.7,lx=PX+Math.cos(a)*rr*1.2,lz=PZ+Math.sin(a)*rr*.8;
const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('star'),transparent:true,depthTest:false,depthWrite:false}));s.scale.set(.75,.75,1);s.renderOrder=22;
const g=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFD36A,transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending}));g.scale.set(1.5,1.5,1);g.renderOrder=21;
scene.add(s,g);stars2.push({s,g,lx,lz,sx:lx+(Math.random()-.5)*3,sz:lz+(Math.random()-.5)*3-1,u:0,dur:RM?7:5.5,chased:false,state:'fall',trail:0,k:0,p0:new THREE.Vector3()})}
const rmStar=st=>{scene.remove(st.s,st.g);st.s.material.dispose();st.g.material.dispose()};
function cancelChase(){if(S.chase){S.chase.chased=false;S.chase.tried=true;S.chase=null}}
function tapStar(e){const r=cv.getBoundingClientRect();let best=null,bd=44;for(const st of stars2){if(st.state!=='fall')continue;_v.copy(st.s.position).project(cam);const px=(_v.x+1)/2*r.width+r.left,py=(1-_v.y)/2*r.height+r.top,d=Math.hypot(px-e.clientX,py-e.clientY);if(d<bd){bd=d;best=st}}
if(!best)return false;if(FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing. Stars can wait.');return true}
wake();cancelChase();best.chased=true;S.chase=best;const a=Math.atan2(S.z-PZ,S.x-PX),tx=PX+Math.cos(a)*1.75,tz=PZ+Math.sin(a)*1.75;tag('Going for the star');
if(Math.hypot(S.x-tx,S.z-tz)<.4)reach(best);else hopTo(tx,tz,{chase:true,arr:()=>reach(best)});return true}
function reach(st){if(!stars2.includes(st)||st.state!=='fall'){S.chase=null;return}S.chase=null;st.state='caught';st.k=0;st.p0.copy(st.s.position);setPose('reach',1.1);flash('happy',1.4);hopSmall()}
const burst=(x,y,z)=>{const n=RM?5:12;for(let i=0;i<n;i++){const a=Math.random()*PI*2,v=.6+Math.random()*.9;spawn('glow',x,y,z,{vx:Math.cos(a)*v,vy:.4+Math.random()*.8,vz:Math.sin(a)*v*.5,g:.9,life:.8,size:.32,grow:-.5,color:0xFFD36A,top:true})}for(let i=0;i<(RM?2:6);i++)spawn('star',x,y,z,{vx:(Math.random()-.5)*1.4,vy:.5+Math.random(),g:1.2,life:1,size:.24,top:true})};
function catchDone(st){const p=st.s.position;burst(p.x,p.y,p.z);rmStar(st);SV.caught++;SV.dust++;save();stat();sfx.star();tag('Caught! +1 stardust');if(SV.caught%5===0){setPose('cheerUp',1.9);flash('happy',2.2);kick(.8);hopSmall();S.shower={n:RM?10:28,next:T+.25};tag('Five stars! Star shower')}}
function landStar(i,st){stars2.splice(i,1);rmStar(st);if(S.chase===st)S.chase=null;pondRipple(st.lx,st.lz);for(let k=0;k<5;k++)spawn('glow',st.lx+(Math.random()-.5)*.4,.1,st.lz+(Math.random()-.5)*.3,{vy:.5+Math.random()*.4,g:1.5,life:.6,size:.2,color:0xFFE9A8,top:true});sfx.plink();
if(st.tried||st.chased){setPose('shrug',1.1);flash('happy',1.3);kick(.3);tag('It slipped away. Another is coming.')}}
/* meadow */
const MC={x:-1.9*HS,z:.4*HS},SIT={x:MC.x+.95,z:MC.z+.5},meadow=new THREE.Group();meadow.position.set(MC.x,0,MC.z);
const mDisc=new THREE.Mesh(new THREE.CircleGeometry(1.3,48),new THREE.MeshStandardMaterial({color:0xE4F6C8,roughness:1}));mDisc.rotation.x=-PI/2;mDisc.position.y=.011;
const dots=new THREE.InstancedMesh(new THREE.CircleGeometry(.05,8),new THREE.MeshBasicMaterial({color:0xF5B83D}),28),dd=new THREE.Object3D();
for(let i=0;i<28;i++){const a=i/28*PI*2;dd.position.set(Math.cos(a)*1.25,.014,Math.sin(a)*1.25);dd.rotation.x=-PI/2;dd.updateMatrix();dots.setMatrixAt(i,dd.matrix)}
const trunk2=new THREE.Mesh(new THREE.CylinderGeometry(.04,.07,.5,8),trunkM),crown2=new THREE.Group(),leaves=new THREE.Group(),sprout=new THREE.Group();trunk2.geometry.translate(0,.25,0);
[[0,.12,0,.36],[.22,-.04,.08,.22],[-.2,-.02,-.05,.2]].forEach(a=>{const c=new THREE.Mesh(new THREE.SphereGeometry(a[3],14,10),mat(0xB6E6CB));c.position.set(a[0],a[1],a[2]);crown2.add(c)});
[-1,1].forEach(s=>{const l=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),mat(0xA6DDBD));l.scale.set(.13,.05,.07);l.position.set(s*.1,0,0);l.rotation.z=s*.5;leaves.add(l)});
sprout.add(trunk2,crown2,leaves);
const sGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xF5B83D,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sGlow.scale.set(1.3,1.3,1);
meadow.add(mDisc,dots,sprout,sGlow);island.add(meadow);
const flw=[],FCOL=[0xFF8FA3,0xFFF0B8,0xE2D6FF,0xFFFFFF];
for(let i=0;i<12;i++){const g=new THREE.Group(),st=new THREE.Mesh(new THREE.CylinderGeometry(.012,.015,.24,6),mat(0x8FD0A8));st.position.y=.12;const hd=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),mat(FCOL[i%4],.6));hd.position.y=.26;const ct=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),mat(0xFFD36A));ct.position.set(0,.27,.055);g.add(st,hd,ct);const a=i*2.4+.5,r=.68+(i%3)*.17;g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.visible=false;meadow.add(g);flw.push({g,born:null})}
for(let i=0;i<Math.min(SV.flowers,12);i++)flw[i].born=-9;
/* timer ring held in both hands */
const ringG=new THREE.Group(),ringTrack=new THREE.Mesh(new THREE.RingGeometry(.3,.35,48),new THREE.MeshBasicMaterial({color:0xF5B83D,transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false})),ringArc=new THREE.Mesh(new THREE.RingGeometry(.29,.36,48,1,PI/2-.01,.01),new THREE.MeshBasicMaterial({color:0xF5B83D,side:THREE.DoubleSide}));
const ringGl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xF5B83D,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));ringGl.scale.set(1.2,1.2,1);
ringG.add(ringGl,ringTrack,ringArc);ringG.position.set(0,-.62,1.12);ringG.visible=false;tiltG.add(ringG);let ringP=-1,ringS=0;
function setRing(p){if(Math.abs(p-ringP)<.004)return;ringP=p;const l=Math.max(.01,p*PI*2);ringArc.geometry.dispose();ringArc.geometry=new THREE.RingGeometry(.29,.36,48,1,PI/2-l,l)}
/* focus session */
const FS={mode:'idle',sel:25,total:0,left:0,speed:1,kind:'focus',grow:0,holdUntil:0,nextUI:0};
const fmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function panel(){const m=FS.mode,busy=m==='focus'||m==='break'||m==='walking';$('#fStat').textContent=m==='focus'?'Focusing · '+fmt(FS.left)+' left':m==='break'?'Break · '+fmt(FS.left)+' left':m==='walking'?'Walking to the meadow':m==='offer'?'Nice work. A flower bloomed.':'Pick a time, then Start.';
$('#fGo').disabled=busy;$('#fStop').disabled=!busy&&m!=='offer';$('#fOffer').hidden=m!=='offer';document.querySelectorAll('#fDur .b').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.m===FS.sel);b.disabled=busy})}
function startFocus(){if(FS.mode==='focus'||FS.mode==='break')return;wake();cancelChase();const brk=FS.sel===5,go=()=>brk?beginBreak(FS.sel*60):beginFocus(FS.sel*60);
if(Math.hypot(S.x-SIT.x,S.z-SIT.z)<.35){go()}else{FS.mode='walking';hopTo(SIT.x,SIT.z,{arr:go,focus:true});tag(brk?'Heading to the meadow for a break':'Heading to the meadow')}panel()}
function beginFocus(sec){FS.mode='focus';FS.kind='focus';FS.total=FS.left=sec;S.sit=true;S.path=[];tag('Focus started · '+Math.round(sec/60)+' min');sfx.wake();kick(-.4);panel()}
function beginBreak(sec){FS.mode='break';FS.kind='break';FS.total=FS.left=sec;S.sit=false;flash('yawn',2);setPose('cheerUp',1.7);kick(1);tag('Break: stretch and yawn');panel()}
function finishSession(){if(FS.mode==='focus'){FS.mode='offer';S.sit=false;SV.flowers++;save();stat();if(SV.flowers<=12)flw[SV.flowers-1].born=T;FS.holdUntil=T+4;setPose('clap',2.4);flash('happy',2.8);hopSmall();kick(.6);sfx.giggle();tag('Done! A flower bloomed on the meadow')}
else{FS.mode='idle';flash('happy',1.6);tag('Break over. Welcome back.');sfx.wake()}panel()}
function stopSession(){if(FS.mode==='idle')return;const m=FS.mode;FS.mode='idle';S.sit=false;if(m!=='offer')tag('Session ended. No penalty.');panel()}
$('#fDur').addEventListener('click',e=>{const b=e.target.closest('.b');if(b&&!b.disabled){FS.sel=+b.dataset.m;panel()}});
$('#fGo').onclick=startFocus;$('#fStop').onclick=stopSession;$('#fNo').onclick=()=>{FS.mode='idle';panel()};$('#fBrk').onclick=()=>{FS.mode='idle';beginBreak(300)};
$('#dSpeed').onclick=e=>{FS.speed=FS.speed===1?60:1;e.currentTarget.setAttribute('aria-pressed',FS.speed!==1);tag(FS.speed===1?'Timer speed: normal':'Timer speed: 60×')};
new ResizeObserver(()=>document.documentElement.style.setProperty('--dh',$('#dock').offsetHeight+'px')).observe($('#dock'));stat();panel();
function stage2(dt){
if(T>nextStar){nextStar=T+(RM?6:4)+Math.random()*2.5;if(!S.asleep&&!S.menu&&FS.mode!=='focus'&&FS.mode!=='break'&&stars2.length<2&&S.loc==='home')dropStar()}
const R={x:Math.cos(CAM.az),z:-Math.sin(CAM.az)};
for(let i=stars2.length-1;i>=0;i--){const st=stars2[i];
if(st.state==='fall'){st.u=Math.min(st.chased?.79:1,st.u+dt/st.dur*(st.chased?.35:1));const u=st.u,sw=Math.sin(T*2.4+i)*.12*(1-u);
st.s.position.set(lerp(st.sx,st.lx,u)+sw,lerp(7,.06,u),lerp(st.sz,st.lz,u));st.g.position.copy(st.s.position);st.s.material.rotation=Math.sin(T*1.5)*.3;st.g.scale.setScalar(1.5*(.9+.1*Math.sin(T*6)));
st.trail-=dt;if(st.trail<=0){st.trail=RM?.3:.1;spawn('glow',st.s.position.x,st.s.position.y,st.s.position.z,{life:.7,size:.3,grow:-.5,color:0xFFD36A,a:.6,top:true})}
if(st.u>=1)landStar(i,st)}
else{st.k+=dt/.3;const k=sm(clamp(st.k,0,1));_v.set(S.x+R.x*.95,1.5,S.z+R.z*.95+.2);st.s.position.lerpVectors(st.p0,_v,k);st.g.position.copy(st.s.position);const sc=.75*(1-.45*k);st.s.scale.set(sc,sc,1);if(st.k>=1){stars2.splice(i,1);catchDone(st)}}}
prip.forEach(q=>{if(!q.m.visible)return;const u=(T-q.t0)/1.4;if(u>=1){q.m.visible=false;return}const s=.25+1.1*u;q.m.scale.set(s,s*.7,1);q.m.material.opacity=.85*(1-u)});
if(S.shower&&T>=S.shower.next){S.shower.next=T+.07;for(let k=0;k<2&&S.shower.n>0;k++,S.shower.n--)spawn('star',S.x+(Math.random()-.5)*5,5+Math.random()*2,S.z+(Math.random()-.5)*4,{vy:-2.6,life:2,size:.3,top:true,a:.95});if(S.shower.n<=0)S.shower=null}
/* timer */
if(FS.mode==='focus'||FS.mode==='break'){FS.left-=dt*FS.speed;if(FS.left<=0)finishSession()}
if(T>FS.nextUI){FS.nextUI=T+.25;if(FS.mode==='focus'||FS.mode==='break')panel()}
/* mood tint */
const tgc=(FS.mode==='focus'||(typeof fishFocus==='function'&&fishFocus()))?AMBER:FS.mode==='break'?GREEN:null;if(tgc)moodC.lerp(tgc,1-Math.exp(-dt*4));moodW+=((tgc?1:0)-moodW)*(1-Math.exp(-dt*3));bodyMat.color.copy(PEACH).lerp(moodC,moodW*.9);
/* sprout growth */
const p=FS.mode==='focus'?1-FS.left/FS.total:T<FS.holdUntil?1:0;FS.grow+=(p-FS.grow)*Math.min(1,dt*(p>FS.grow?3:1.5));const g=FS.grow,hh=lerp(.55,1.3,g);
trunk2.scale.set(lerp(.7,1.2,g),hh,lerp(.7,1.2,g));crown2.position.y=.5*hh;const cs=sm(clamp((g-.2)/.8,0,1));crown2.scale.setScalar(cs+1e-3);crown2.visible=cs>.01;leaves.position.y=.5*hh;leaves.scale.setScalar(Math.max(1e-3,1-clamp(g*4,0,1)));leaves.visible=g<.25;
sGlow.position.y=.3+.35*g;sGlow.material.opacity=(FS.mode==='focus'?.6:.32)+.14*Math.sin(T*2);
flw.forEach(f=>{if(f.born===null)return;f.g.visible=true;f.g.scale.setScalar(f.born<-5?1:Math.max(.01,easeBack(clamp((T-f.born)/.7,0,1))))});
/* timer ring */
ringS+=((FS.mode==='focus'?1:0)-ringS)*(1-Math.exp(-dt*6));ringG.visible=ringS>.03;ringG.scale.setScalar(Math.max(.01,ringS));if(FS.mode==='focus'){setRing(1-FS.left/FS.total);ringGl.material.opacity=.5+.2*Math.sin(T*2.4)}}
