/* ================= Lumi's Nook, N4: bath and sleep =================
   Bath: hop in, scrub (rub her or tap/hold Scrub), rinse (tap/hold Shower), towel, done. No fail state, any
   time Back lets her climb out. Sleep: tuck her in on the bed, the room dims, floating Zs (core nap), soft
   lullaby notes if Sound is on, dreams in the bubble, she wakes on touch or after a while. */
const NCR={open:0,mode:'',stage:'',p:0,hold:'',k:0,kT:0,inT:0,y:0,yT:0,fx:0,fz:0,tx:0,tz:0,foam:0,foamT:0,drops:[],dropT:0,showerT:0,sleeping:0,sleepT:0,note:0,dream:0,out:0,outT:0};
const NC_NOTES=[392,440,523,587,659,587,523,440],NC_DREAMS=['zzz... berries...','zzz... a big soft cloud...','zzz... hmm, a star...','zzz... bubbles...','zzz... a tiny dragon...'];
{const css=document.createElement('style');css.textContent='#nkCare{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(560px,calc(100% - 24px));z-index:7;background:rgba(255,255,255,.95);backdrop-filter:blur(8px);border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font-size:14px;color:#3d3431}#nkCare[hidden]{display:none}#nkCare .bkHd{display:flex;align-items:center;gap:8px}#nkCare .bkHd b{flex:1}#nkCare .b{min-height:44px;padding:4px 14px}#nkCPg{display:block;width:90px;height:10px;border-radius:6px;background:rgba(0,0,0,.1);overflow:hidden}#nkCPg i{display:block;height:100%;width:0;background:#7FD0FF;border-radius:6px;transition:width .25s}#nkCRow{display:flex;gap:10px;justify-content:center;padding:8px 2px 2px}.nkCb{flex:1 1 0;max-width:200px;min-height:68px;border:0;border-radius:18px;background:#DDF1FF;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 14px system-ui,sans-serif;color:#3d3431;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none}.nkCb b{font-size:28px;line-height:1;font-weight:400}.nkCb:active{transform:scale(.96)}.nkCb.alt{background:#FFE9DD}#nkCare .bkHint{margin:4px 2px 0;font-size:12px;opacity:.85}#nkDark{position:fixed;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 45%,rgba(40,40,100,.15) 0%,rgba(20,20,70,.62) 100%)}@media(max-height:450px){#nkCare{padding:6px 10px}.nkCb{min-height:54px}#nkCare .bkHint{display:none}}';document.head.appendChild(css)}
const ncEl=document.createElement('div');ncEl.id='nkCare';ncEl.hidden=true;ncEl.setAttribute('role','dialog');ncEl.setAttribute('aria-label','Bath and bed');
ncEl.innerHTML='<div class="bkHd"><b id="nkCT">Bath time</b><span id="nkCPg" role="img" aria-label="Progress"><i></i></span><button type="button" class="b" id="nkCBack">Back</button></div><div id="nkCRow"></div><p class="bkHint" id="nkCH"></p>';
$('#menu').parentElement.appendChild(ncEl);
const ncDark=document.createElement('div');ncDark.id='nkDark';ncDark.setAttribute('aria-hidden','true');document.body.appendChild(ncDark);
/* shower fixture on the bath corner, foam and drops */
{const g=NK.stations.bath.g,w=mat(0xE8EEF5,.4);nkM(new THREE.CylinderGeometry(.05,.05,1.9,8),w,0,1.85,-.95,1,1,1,g);nkM(new THREE.CylinderGeometry(.05,.05,.7,8),w,0,2.8,-.62,1,1,1,g).rotation.x=PI/2;nkM(new THREE.CylinderGeometry(.34,.2,.14,16),w,0,2.78,-.3,1,1,1,g)}
const NC_FOAMM=new THREE.MeshStandardMaterial({color:0xFFFFFF,roughness:.25,transparent:true,opacity:.93}),NC_FOAMS=[[-.45,.62,.2],[.45,.62,.2],[0,.86,.24],[-.85,.35,.18],[.85,.35,.18],[-.9,-.1,.2],[.9,-.1,.2],[-.6,-.35,.22],[.6,-.35,.22],[0,-.58,.26],[-.3,-.62,.2],[.3,-.62,.2],[-.2,.95,.22],[.25,.98,.18]];
NCR.foamM=NC_FOAMS.map((s,i)=>{const o=new THREE.Mesh(NW_SPH||new THREE.SphereGeometry(1,12,9),NC_FOAMM);o.visible=false;o.userData.s=s;place(o,s[0],s[1],.05);tiltG.add(o);return o});
const NC_DG=new THREE.SphereGeometry(1,8,6),NC_DM=new THREE.MeshBasicMaterial({color:0x8FD0FF,transparent:true,opacity:.8});
for(let i=0;i<26;i++){const o=new THREE.Mesh(NC_DG,NC_DM);o.scale.set(.05,.09,.05);o.visible=false;NKG.add(o);NCR.drops.push({o,on:0,vy:0})}
const ncBathP=()=>({x:NK.stations.bath.x,z:NK.stations.bath.z}),ncBedP=()=>({x:NK.stations.bed.x,z:NK.stations.bed.z});
/* --- tray --- */
function ncRender(){const r=$('#nkCRow');let b=[],h='',t='';
 if(NCR.mode==='bath'){t='Bath time';const st=NCR.stage;
  if(st==='')b=[['hop','\u{1F6C1}','Hop in']],h='A splash and some bubbles. She hops into the tub.';
  else if(st==='soap')b=[['scrub','\u{1F9FC}','Scrub']],h='Rub her with your finger, or tap and hold Scrub.';
  else if(st==='rinse')b=[['shower','\u{1F6BF}','Shower']],h='Tap or hold the shower to rinse the bubbles.';
  else if(st==='dry')b=[['towel','\u{1F9FA}','Towel']],h='Pat her dry. Rubbing her works too.';
  else b=[['again','\u{1F9FC}','Wash again']],h='All fresh and fluffy!'}
 else{t='Bed';b=NCR.sleeping?[['wake','☀️','Wake gently']]:[['nap','\u{1F319}','Tuck in for a nap']];h=NCR.sleeping?'Shh... she is dreaming. Touch her or tap Wake.':'A cosy nap. No timer, wake her any time.'}
 $('#nkCT').textContent=t;$('#nkCH').textContent=h;r.innerHTML=b.map(([k,e,l])=>'<button type="button" class="nkCb" data-k="'+k+'"><b>'+e+'</b>'+l+'</button>').join('');
 $('#nkCPg').style.visibility=NCR.mode==='bath'&&['soap','rinse','dry'].includes(NCR.stage)?'visible':'hidden';$('#nkCPg i').style.width=Math.round(NCR.p*100)+'%'}
function ncOpen(mode){if(NCR.open&&NCR.mode===mode)return;if(typeof fedClose==='function')fedClose();if(typeof nwClose==='function')nwClose();NCR.open=1;NCR.mode=mode;if(mode==='bath'&&!NCR.inT){NCR.stage='';NCR.p=0}
 ncRender();ncEl.hidden=false;nkEl.hidden=true;ntCuddle(1);ntBar.hidden=true;NTH.idle=T+1e6}
function ncClose(){if(!NCR.open)return;NCR.open=0;ncEl.hidden=true;if(NK.in)nkEl.hidden=false;NTH.idle=T;ntCuddle(0);if(NCR.mode==='bath'&&NCR.inT)ncBathEnd()}
$('#nkCBack').onclick=ncClose;
/* --- bath --- */
function ncHop(to,fn){/* smooth move of Lumi (S.x,S.z) to a local point with a little arc; fn when done */NCR.fx=S.x;NCR.fz=S.z;NCR.tx=NKX+to.x;NCR.tz=to.z;NCR.k=1;NCR.kT=0;NCR.kFn=fn||null;S.path=[];S.hop=null;S.onArrive=null;hopSmall()}
function ncBathStart(){NCR.p=0;NCR.stage='';NCR.inT=1;NCR.foamT=0;const b=ncBathP();NCR.stand={x:S.x,z:S.z};ncHop(b,()=>{NCR.y=.55;flash('shy',1.2);nkSay('Brr... oh, warm!');tag('Splash!');ncSplash();NCR.stage='soap';NCR.p=0;ncRender()});NCR.yT=.55;nkSay('Here I go!')}
function ncSplash(){spawnBurst('sparkle',new THREE.Vector3(S.x,1.1,S.z),0xBFE6FF,{n:8,size:.28});if(typeof sfx!=='undefined'&&sfx.plink)sfx.plink();tone(500,300,.15,'sine',.05)}
function ncPush(a){if(NCR.mode!=='bath'||!NCR.inT)return;const st=NCR.stage;if(!['soap','rinse','dry'].includes(st))return;NCR.p=Math.min(1,NCR.p+a);
 if(st==='soap'){NCR.foamT=NCR.p;if(Math.random()<.35){flash(Math.random()<.5?'giggle':'happy',.9);spawnBurst('sparkle',new THREE.Vector3(S.x+(Math.random()-.5),1.2+Math.random()*.6,S.z),0xFFFFFF,{n:2,size:.22});tone(900,1300,.07,'sine',.04)}}
 else if(st==='rinse'){NCR.foamT=1-NCR.p;NCR.showerT=T+.4;if(!NCR.sang){NCR.sang=1;flash('happy',2.4)}}
 else{NCR.foamT=0;if(Math.random()<.4){kick(.3);spawnBurst('sparkle',new THREE.Vector3(S.x,1.1,S.z),0xFFFFFF,{n:3,size:.2})}}
 $('#nkCPg i').style.width=Math.round(NCR.p*100)+'%';
 if(NCR.p>=1)ncNext()}
function ncNext(){const st=NCR.stage;NCR.hold='';
 if(st==='soap'){NCR.stage='rinse';NCR.p=0;NCR.sang=0;nkSay('So many bubbles!');setPose('cheerUp',1.2);flash('giggle',1.4)}
 else if(st==='rinse'){NCR.stage='dry';NCR.p=0;nkSay('La la la... all clean!');flash('happy',1.6)}
 else if(st==='dry'){NCR.stage='done';NCR.p=1;NCR.foamT=0;flash(RM?'happy':'dizzy',1.6);setPose('cheerUp',1.4);hopSmall();spawnBurst('heart',new THREE.Vector3(S.x,1.5,S.z),0xFFFFFF,{n:6,size:.32});spawnBurst('sparkle',new THREE.Vector3(S.x,1.2,S.z),0xFFFFFF,{n:8,size:.3});
  NM.joy=Math.min(1,NM.joy+.25);NM.calm=Math.min(1,NM.calm+.2);nmFirst('bath','a bubble bath');nkSay('Fresh and fluffy!');tag('Fresh and fluffy!');if(typeof sfx!=='undefined'&&sfx.star)sfx.star();
  setTimeout(()=>{if(NCR.inT&&NCR.stage==='done')ncBathEnd(true)},1600)}
 ncRender()}
function ncBathEnd(stay){if(!NCR.inT)return;NCR.inT=0;NCR.foamT=0;NCR.hold='';const s=NCR.stand||{x:NK.stations.bath.sx,z:NK.stations.bath.sz};NCR.yT=0;ncHop({x:s.x-NKX,z:s.z},()=>{NCR.y=0});if(!stay)NCR.stage=''}
/* --- sleep --- */
function ncNap(){if(S.asleep||NCR.sleeping)return;NCR.stand={x:S.x,z:S.z};S.noNapUntil=T+9999;const b=ncBedP();ncHop(b,()=>{NCR.yT=.82;NCR.sleeping=1;NCR.sleepT=T;NCR.note=T+.8;NCR.dream=T+(RM?7:9);nap();ncRender()});NCR.yT=.82;nkSay('Night night...');tag('Tucking in')}
function ncWake(touched){if(!NCR.sleeping)return;const dur=T-NCR.sleepT;NCR.sleeping=0;if(S.asleep)wake();S.noNapUntil=T+60;flash('yawn',2);setPose('cheerUp',1);
 if(dur>6){NM.energy=Math.min(1,NM.energy+.35);NM.drow=Math.max(0,NM.drow-.4);NM.calm=Math.min(1,NM.calm+.15);nmFirst('nap','a nap');nkSay('Mmm... that was nice!')}else nkSay('Mm? Okay, I\'m up.');
 const s=NCR.stand||{x:NK.stations.bed.sx,z:NK.stations.bed.sz};NCR.yT=0;ncHop({x:s.x-NKX,z:s.z},()=>{NCR.y=0});if(NCR.open)ncRender()}
/* --- buttons --- */
{const row=$('#nkCRow');
 row.addEventListener('pointerdown',e=>{const b=e.target.closest('.nkCb');if(!b)return;const k=b.dataset.k;if(k==='scrub'||k==='shower'||k==='towel'){NCR.hold=NCR.stage;NCR.holdPid=e.pointerId;ncPush(.14)}});
 const rel=e=>{NCR.hold=''};row.addEventListener('pointerup',rel);row.addEventListener('pointercancel',rel);row.addEventListener('pointerleave',rel);
 row.addEventListener('click',e=>{const b=e.target.closest('.nkCb');if(!b)return;const k=b.dataset.k;
  if(k==='hop'||k==='again'){if(k==='again')NCR.stage='';ncBathStart()}else if(k==='nap')ncNap();else if(k==='wake')ncWake();
  else if(e.detail===0)ncPush(.25)})}
const _nkAtNc=nkAt;nkAt=function(id,q){if(id==='bath'){ncOpen('bath');return}if(id==='bed'){ncOpen('bed');return}return _nkAtNc(id,q)};
for(const s of NK_ST){if(s.id==='bath')s.h='Tap Hop in, then scrub, rinse and dry.';if(s.id==='bed')s.h='Tuck Lumi in for a cosy nap.'}
/* gestures: rubbing washes or dries; touching a sleeper wakes her */
const _ntStrokeC=ntStroke;ntStroke=function(z){if(NCR.sleeping){ncWake(1);return}if(NCR.inT&&NCR.open&&(NCR.stage==='soap'||NCR.stage==='dry')){ncPush(.07);return}return _ntStrokeC(z)};
const _ntTickleC=ntTickle;ntTickle=function(){if(NCR.sleeping){ncWake(1);return}if(NCR.inT&&NCR.stage==='dry'){ncPush(.12);return}return _ntTickleC()};
const _ntTapC=ntTap;ntTap=function(z){if(NCR.sleeping){ncWake(1);return}if(NCR.inT&&(NCR.stage==='soap'||NCR.stage==='dry')){ncPush(.1);return}return _ntTapC(z)};
const _ntHugC=ntHug;ntHug=function(on){if(NCR.sleeping){if(on)ncWake(1);return}return _ntHugC(on)};
/* per frame */
const _santaNC=santaStep;santaStep=function(dt){_santaNC(dt);
 if(!NK.in){if(NCR.open||NCR.inT||NCR.sleeping){if(NCR.sleeping){S.noNapUntil=T+60;if(S.asleep){S.asleep=false;S.dim=0}}NCR.open=0;ncEl.hidden=true;NCR.inT=0;NCR.sleeping=0;NCR.k=0;NCR.y=NCR.yT=0;NCR.foamT=0;NCR.stage=''}ncDark.style.opacity=0;NCR.foamM.forEach(o=>o.visible=false);NCR.drops.forEach(d=>{d.on=0;d.o.visible=false});return}
 if(NCR.k){NCR.kT+=dt/(RM?.5:.8);const k=Math.min(1,NCR.kT),e=k*k*(3-2*k);S.x=NCR.fx+(NCR.tx-NCR.fx)*e;S.z=NCR.fz+(NCR.tz-NCR.fz)*e;NCR.arc=Math.sin(k*PI)*(RM?0:.7);if(k>=1){NCR.k=0;NCR.arc=0;const f=NCR.kFn;NCR.kFn=null;if(f)f()}}else NCR.arc=0;
 NCR.y+=(NCR.yT-NCR.y)*Math.min(1,dt*6);if(NCR.y>.01||NCR.arc)lumi.position.y+=NCR.y+(NCR.arc||0);
 if(NCR.sleeping&&!S.asleep)ncWake(0);
 if(NTH.cuddle&&(NCR.sleeping||(NCR.open&&NCR.mode==='bed')))CAM.tAz=window.__az!==undefined?window.__az:-.6;
 if(NCR.hold&&NCR.hold===NCR.stage)ncPush(dt*.32);
 /* sleep: lullaby, dreams, rest, gentle wake */
 if(NCR.sleeping){NM.energy=Math.min(1,NM.energy+dt*.02);NM.drow=Math.max(0,NM.drow-dt*.03);
  if(T>NCR.note){NCR.note=T+1.7;tone(NC_NOTES[(Math.floor(T*.6))%NC_NOTES.length],NC_NOTES[(Math.floor(T*.6))%NC_NOTES.length],1.1,'sine',.03)}
  if(T>NCR.dream){NCR.dream=T+10+Math.random()*4;nkSay(NC_DREAMS[Math.floor(Math.random()*NC_DREAMS.length)],3)}
  if(T-NCR.sleepT>(RM?50:75))ncWake(0)}
 const dk=NCR.sleeping||S.asleep?S.dim:0;ncDark.style.opacity=dk*.55;
 /* foam */
 NCR.foam+=(NCR.foamT-NCR.foam)*Math.min(1,dt*3);const N=NCR.foamM.length;
 NCR.foamM.forEach((o,i)=>{const k=clamp(NCR.foam*N*1.1-i,0,1);o.visible=k>.01;if(o.visible){const s=o.userData.s,sz=s[2]*k*(RM?1:1+.05*Math.sin(T*3+i));o.scale.set(sz,sz,sz)}});
 /* shower drops */
 const sh=T<NCR.showerT;if(sh){NCR.dropT-=dt;while(NCR.dropT<=0){NCR.dropT+=RM?.09:.045;const d=NCR.drops.find(q=>!q.on);if(!d)break;d.on=1;d.vy=-5-Math.random()*2;d.o.position.set(S.x-NKX+(Math.random()-.5)*.9,2.7,S.z+(Math.random()-.5)*.9);d.o.visible=true}}
 NCR.drops.forEach(d=>{if(!d.on)return;d.o.position.y+=d.vy*dt;if(d.o.position.y<.9){d.on=0;d.o.visible=false}})};
window.careDebug={NCR,bath:ncBathStart,push:ncPush,nap:ncNap,wake:ncWake,open:ncOpen,close:ncClose};
