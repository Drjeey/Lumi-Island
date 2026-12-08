/* Dragon World polish (checkpoint 6): wing/trail sparkles, wind sound, dragon call, sky stars, streak,
   photo mode, one-thumb auto-fly, tilt steering, left-handed button side. Everything optional, nothing can fail. */
const PLS={streak:0,last:-99,best:SV.dw.bs,stars:[],got:0,photo:0,tools:0,tx:0,tn:0,tc:-9,call:-9,wind:null,windT:0,tilt:0,t0:null,sp:[],emit:0,side:0};
const plCss=document.createElement('style');
plCss.textContent='#dwTl{position:absolute;left:max(14px,env(safe-area-inset-left));bottom:76px;z-index:7;display:flex;flex-direction:column;align-items:flex-start;gap:6px}#dwTl[hidden]{display:none}#dwTl.sw{left:auto;right:max(14px,env(safe-area-inset-right));align-items:flex-end}#dwTp{display:grid;grid-template-columns:repeat(2,minmax(84px,auto));gap:6px}#dwTp[hidden]{display:none}#dwTl button,#dwPh button{min-height:44px;min-width:44px;border:0;border-radius:22px;padding:0 14px;background:rgba(255,255,255,.94);font:700 13px system-ui,sans-serif;color:#3d3431;box-shadow:0 3px 10px rgba(60,30,80,.25);cursor:pointer;touch-action:manipulation}#dwTl button[aria-pressed=true]{background:#B9EFC9}#dwSc{position:absolute;left:14px;top:calc(160px + var(--sat,0px));z-index:5;pointer-events:none;background:rgba(255,255,255,.92);border-radius:14px;padding:4px 10px;font:700 12px system-ui,sans-serif;color:#3d3431;box-shadow:0 2px 8px rgba(60,30,80,.2)}#dwSc[hidden]{display:none}#dwSc.pop{animation:dwPop .45s}@keyframes dwPop{40%{transform:scale(1.14)}}@media(prefers-reduced-motion:reduce){#dwSc.pop{animation:none}}#dwPh{position:absolute;left:0;right:0;bottom:calc(18px + env(safe-area-inset-bottom));z-index:8;display:flex;justify-content:center;gap:12px}#dwPh[hidden]{display:none}#dwPh .sn{background:#FF9F7A}#dwFl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9}#dwFl.on{opacity:.85;transition:none}#dwFl.off{opacity:0;transition:opacity .35s}body.dwphoto #dwFb,body.dwphoto #dwHud,body.dwphoto #dwTip,body.dwphoto #dwTl,body.dwphoto #dwSc,body.dwphoto #dwFly{display:none!important}body.dwtools #dwTip{display:none!important}#dwFb.sw{right:auto;left:max(10px,env(safe-area-inset-left));transform:scaleX(-1)}#dwFb.sw button{transform:scaleX(-1)}#dwFb.sw button.dn{transform:scaleX(-1) scale(.94)}@media(max-height:450px){#dwTl{bottom:70px;flex-direction:row;align-items:flex-end}#dwTl.sw{flex-direction:row-reverse}#dwTp{display:flex;gap:6px;flex-wrap:nowrap}#dwTp[hidden]{display:none}#dwTl button{padding:0 10px;font-size:12px;white-space:nowrap}#dwTp{order:2}#dwTl.sw #dwTp{order:2}#dwSc{top:calc(156px + var(--sat,0px))}}';
document.head.appendChild(plCss);
const plHost=$('#menu').parentElement;
const plTl=document.createElement('div');plTl.id='dwTl';plTl.hidden=true;
plTl.innerHTML='<div id="dwTp" hidden><button type="button" data-a="call" aria-label="Call out to your dragon">Call</button><button type="button" data-a="photo" aria-label="Photo mode">Photo</button><button type="button" data-a="auto" aria-pressed="false" aria-label="Auto-fly toward the guide, one thumb">Auto-fly</button><button type="button" data-a="tilt" aria-pressed="false" aria-label="Steer by tilting your device" hidden>Tilt</button><button type="button" data-a="side" aria-pressed="false" aria-label="Swap the control sides">Swap sides</button></div><button type="button" id="dwTb" aria-expanded="false" aria-label="Flight tools">Tools</button>';
plHost.appendChild(plTl);
const plSc=document.createElement('div');plSc.id='dwSc';plSc.hidden=true;plSc.setAttribute('role','status');plHost.appendChild(plSc);
const plPh=document.createElement('div');plPh.id='dwPh';plPh.hidden=true;plPh.innerHTML='<button type="button" class="sn" aria-label="Take a picture">Snap</button><button type="button" class="dn" aria-label="Done with photo mode">Done</button>';plHost.appendChild(plPh);
const plFl=document.createElement('div');plFl.id='dwFl';plFl.className='off';plHost.appendChild(plFl);
const plTp=$('#dwTp'),plTb=$('#dwTb');
const plTiltOK=typeof DeviceOrientationEvent!=='undefined'&&UXT;
if(plTiltOK)plTl.querySelector('[data-a=tilt]').hidden=false;
const plBtn=a=>plTl.querySelector('[data-a='+a+']');
/* ---- left-handed side ---- */
function plSide(v){SV.dw.sw=v?1:0;flyBtn.classList.toggle('sw',!!v);plTl.classList.toggle('sw',!!v);plBtn('side').setAttribute('aria-pressed',!!v);save()}
plSide(SV.dw.sw);
/* ---- tools open/close ---- */
function plTools(v){PLS.tools=v;plTp.hidden=!v;plTb.setAttribute('aria-expanded',v?'true':'false');plTb.textContent=v?'Close':'Tools';document.body.classList.toggle('dwtools',!!v)}
plTb.addEventListener('click',()=>plTools(!PLS.tools));
/* ---- the dragon call ---- */
function plCall(){const n=FLY.n;if(!FLY.on||!n||T<PLS.call)return;PLS.call=T+1.6;
 const p=new THREE.Vector3(FLY.x,FLY.y+1.8,FLY.z);spawnBurst('heart',p,0xFFFFFF,{n:7,size:.34});
 if(typeof tone==='function'){tone(520,820,.16,'triangle',.07);tone(820,560,.22,'triangle',.06,.14)}
 tag(n.d.n+' sings back!');flyBond(n,1.5)}
/* ---- streak: things passed within 10 s of each other chain together ---- */
function plShow(){const s=PLS.streak,g=PLS.got;plSc.hidden=!(FLY.on&&(s>=2||g>0));if(plSc.hidden)return;const t=(g?'★ '+g+'/'+PLS.stars.length:'')+(g&&s>=2?'  ·  ':'')+(s>=2?'Streak ×'+s:'');if(plSc.textContent!==t)plSc.textContent=t}
function plHit(p){if(T-PLS.last>10)PLS.streak=0;PLS.streak++;PLS.last=T;plSc.classList.remove('pop');void plSc.offsetWidth;plSc.classList.add('pop');
 if(PLS.streak>PLS.best){PLS.best=PLS.streak;SV.dw.bs=PLS.best}
 if([3,5,8,12,20].includes(PLS.streak)){card('Streak ×'+PLS.streak+'!',RM?1.2:1.8);spawnBurst('star',p||new THREE.Vector3(FLY.x,FLY.y+1.6,FLY.z),0xFFD36A,{n:10,size:.4})}plShow()}
const _rgPass=rgPass;rgPass=function(ok){if(ok)plHit(RG_P[RG.cur]);else{PLS.streak=0;plShow()}_rgPass(ok)};
/* ---- sky stars: a few glowing stars to fly through on every flight ---- */
const PLN=14;
for(let k=0;k<PLN;k++){const a=k*2.399,r=26+(k%7)*15,y=12+((k*7)%5)*9;
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('star'),color:0xFFD36A,transparent:true,depthWrite:false}));s.scale.setScalar(2.6);s.position.set(DWX+Math.cos(a)*r,y,Math.sin(a)*r);s.visible=false;s.renderOrder=20;scene.add(s);PLS.stars.push({s,on:0,k})}
function plStarsReset(){PLS.got=0;PLS.stars.forEach(o=>{o.on=1;o.s.visible=true})}
function plStarsHide(){PLS.stars.forEach(o=>{o.on=0;o.s.visible=false})}
/* ---- wing / trail sparkles: a small pool of sprites ---- */
const PLT=36,plTex=T_('sparkle');
for(let i=0;i<PLT;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:plTex,color:0xFFF1C9,transparent:true,depthWrite:false,opacity:0}));s.visible=false;s.renderOrder=19;scene.add(s);PLS.sp.push({s,t:-9,l:1,vy:0,sz:.4})}
function plEmit(dt){const gap=FLY.isB?.035:RM?.2:.075;PLS.emit-=dt;if(PLS.emit>0)return;PLS.emit=gap;
 const q=PLS.sp.find(o=>o.t<0||T-o.t>o.l)||PLS.sp[0];PLS.tn^=1;
 const fx=Math.sin(FLY.h),fz=Math.cos(FLY.h),rx=fz,rz=-fx,side=(PLS.tn?1:-1)*1.15,b=2.0;
 q.s.position.set(FLY.x-fx*b+rx*side,FLY.y+.25+Math.sin(T*9)*.15,FLY.z-fz*b+rz*side);q.t=T;q.l=RM?.6:.95;q.vy=RM?0:-.25;q.sz=(FLY.isB?.62:.42)*(RM?.7:1);q.s.material.color.set(FLY.isB?0xFFB070:0xFFF1C9);q.s.visible=true}
function plTrail(dt){for(const q of PLS.sp){if(!q.s.visible)continue;const u=(T-q.t)/q.l;if(u>=1){q.s.visible=false;continue}q.s.position.y+=q.vy*dt;q.s.material.opacity=.85*(1-u)*(u<.1?u/.1:1);q.s.scale.setScalar(q.sz*(1-u*.6))}}
/* ---- wind sound (only when Sound is on) ---- */
function plWind(dt){const want=snd&&FLY.on&&!PLS.photo&&(FLY.ph==='fly'||FLY.ph==='takeoff'||FLY.ph==='land');
 if(want&&!PLS.wind){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<len;i++){b=b*.96+(Math.random()*2-1)*.2;d[i]=b}
  const src=AC.createBufferSource();src.buffer=buf;src.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=500;f.Q.value=.6;const g=AC.createGain();g.gain.value=0;src.connect(f);f.connect(g);g.connect(AC.destination);src.start();PLS.wind={src,f,g}}catch(e){PLS.wind=null}}
 const w=PLS.wind;if(!w)return;
 try{const v=want?(.02+.05*clamp(FLY.sp/26,0,1.2)):0;w.g.gain.setTargetAtTime(v,AC.currentTime,.25);w.f.frequency.setTargetAtTime(420+FLY.sp*28,AC.currentTime,.3);
  if(!want){PLS.windT+=dt;if(PLS.windT>2.5){w.src.stop();w.src.disconnect();PLS.wind=null;PLS.windT=0}}else PLS.windT=0}catch(e){PLS.wind=null}}
/* ---- photo mode: the dragon cruises hands-off, controls hide, Snap saves a picture ---- */
function plPhoto(v){PLS.photo=v?1:0;document.body.classList.toggle('dwphoto',!!v);plPh.hidden=!v;if(v)plTools(0);plShow()}
plPh.querySelector('.dn').addEventListener('click',()=>plPhoto(0));
plPh.querySelector('.sn').addEventListener('click',()=>{plFl.className=RM?'off':'on';if(!RM)requestAnimationFrame(()=>requestAnimationFrame(()=>{plFl.className='off'}));
 try{renderer.render(scene,cam);cv.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='lumi-dragon.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)})}catch(e){}
 if(typeof tone==='function')tone(900,1400,.08,'square',.04);tag('Photo taken')});
/* ---- tilt steering (opt-in) ---- */
function plOri(e){if(e.beta==null)return;const a=(screen.orientation&&screen.orientation.angle)||0;let lr,fb;if(a===90){lr=e.beta;fb=-e.gamma}else if(a===270||a===-90){lr=-e.beta;fb=e.gamma}else{lr=e.gamma;fb=e.beta}
 if(PLS.t0==null)PLS.t0={lr,fb};PLS.tx=clamp((lr-PLS.t0.lr)/22,-1,1);PLS.tc=clamp((fb-PLS.t0.fb)/22,-1,1)}
function plTilt(v){PLS.tilt=v?1:0;plBtn('tilt').setAttribute('aria-pressed',!!v);PLS.t0=null;PLS.tx=PLS.tc=0;
 if(v){const go=()=>addEventListener('deviceorientation',plOri);try{if(typeof DeviceOrientationEvent.requestPermission==='function')DeviceOrientationEvent.requestPermission().then(r=>{if(r==='granted')go();else{PLS.tilt=0;plBtn('tilt').setAttribute('aria-pressed',false);tag('Tilt needs motion access')}}).catch(()=>{PLS.tilt=0});else go()}catch(e){PLS.tilt=0}}
 else removeEventListener('deviceorientation',plOri)}
/* ---- auto-fly: steer toward the guide target while you only hold Boost or nothing ---- */
function plAuto(v){PLS.auto=v?1:0;plBtn('auto').setAttribute('aria-pressed',!!v);if(v)tag('Auto-fly on. Steer to take over')}
const _plIn=flyInput;
flyInput=function(){const i=_plIn();if(PLS.photo)return{sx:0,sy:0,flap:false,dive:false,boost:false};
 if(PLS.tilt&&Math.abs(i.sx)<.1&&Math.abs(i.sy)<.1){i.sx=PLS.tx;i.sy=PLS.tc}
 if(PLS.auto&&Math.abs(i.sx)<.1&&Math.abs(i.sy)<.1){const rt=typeof RT!=='undefined'&&RT.sel>=0?RT.defs[RT.sel]:null,c=rt?rt.land:RG_P[RG.cur];
  if(c){const rel=flyWrap(Math.atan2(c.x-FLY.x,c.z-FLY.z)-FLY.h);i.sx=clamp(-rel*1.6,-1,1);i.sy=clamp((c.y-FLY.y)/16,-1,1)}}
 return i};
plTl.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='call')plCall();else if(a==='photo')plPhoto(1);else if(a==='auto')plAuto(!PLS.auto);else if(a==='tilt')plTilt(!PLS.tilt);else if(a==='side')plSide(!SV.dw.sw)});
addEventListener('keydown',e=>{if(!DW.fly||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(k==='v')plCall();else if(k==='p')plPhoto(!PLS.photo)},true);
/* ---- per-frame ---- */
let plWas=0,plHid=1;
const _plFly=flyStep;
flyStep=function(dt){_plFly(dt);
 if(FLY.on&&!plWas){plWas=1;plStarsReset();PLS.streak=0;PLS.last=-99;PLS.sp.forEach(o=>{o.s.visible=false});plTl.hidden=false}
 if(!FLY.on&&plWas){plWas=0;plStarsHide();if(PLS.photo)plPhoto(0);plTools(0);plTl.hidden=true;plSc.hidden=true;PLS.auto=0;plBtn('auto').setAttribute('aria-pressed',false);if(PLS.tilt)plTilt(0);if(PLS.got>SV.dw.st){SV.dw.st=PLS.got}save()}
 plTrail(dt);plWind(dt);
 /* perf: the four resting dragons are about 100 meshes each; hide them while the rider is far away */
 if(FLY.on){plHid=1;for(const d of DW.dr){if(d===FLY.n)continue;const v=Math.hypot(FLY.x-(DWX+d.lx),FLY.z-d.z,Math.max(0,FLY.y-12))<70;if(d.g.visible!==v)d.g.visible=v}}else if(plHid){plHid=0;DW.dr.forEach(d=>{d.g.visible=true})}
 if(!FLY.on)return;
 if(FLY.ph==='fly'||FLY.ph==='takeoff')plEmit(dt);
 if(PLS.streak&&T-PLS.last>10){PLS.streak=0}
 for(const o of PLS.stars){if(!o.on)continue;if(!RM){o.s.scale.setScalar(2.6+Math.sin(T*2.4+o.k)*.25)}
  if(Math.hypot(FLY.x-o.s.position.x,FLY.y-o.s.position.y,FLY.z-o.s.position.z)<3.6){o.on=0;o.s.visible=false;PLS.got++;flyEnergy(6);spawnBurst('sparkle',o.s.position,0xFFD36A,{n:8,size:.3});sfx.plink&&sfx.plink();plHit(o.s.position);
   if(PLS.got===PLN){card('All the sky stars!',RM?1.6:2.6);if(typeof payOnce==='function')payOnce('dwstars',2)}}}
 plShow()};
window.plDebug={PLS,call:plCall,photo:plPhoto,auto:plAuto,side:plSide,tilt:plTilt,tools:plTools,ori:e=>plOri(e)};
