/* ================= Lumi's Nook: things and what she can do with them =================
   One shared way to use the room. An object is added with nkaAdd({id, name, blurb, parts, spot, acts}). Tapping it
   (or E, with , and . to choose) opens a small menu; picking an action walks Lumi there and plays it. A played action
   ("act") can always be cut short: walking, touching her, another object, a tray or Escape all hand control back.
   An act places her only while it runs, so nothing can leave her stuck on the furniture. */
const NKA={things:[],by:{},menu:null,act:null,hover:null,sel:-1,look:false,down:null,next:0,last:''};
{const r=RAW_SAVE.nka||{};SV.nka={c:r.c?1:0,dl:r.dl?1:0,pc:r.pc?1:0,fd:r.fd?1:0,mb:r.mb?1:0}}
const nkaV=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
/* a point in an object's own space, as a world position */
const nkaAt_=(g,x=0,y=0,z=0)=>{g.updateWorldMatrix(true,false);return g.localToWorld(nkaV(x,y,z))};
/* which way (yaw) an object's own +z points */
const nkaYaw=g=>{g.updateWorldMatrix(true,false);const d=nkaV(0,0,1).transformDirection(g.matrixWorld);return Math.atan2(d.x,d.z)};

/* --- registering --- */
function nkaAdd(t){t.meshes=[];for(const p of t.parts||[]){p.traverse(o=>{if(o.isMesh&&o.material&&o.material.blending!==THREE.AdditiveBlending&&!(o.material.map===T_('shadow'))){o.userData.nka=t.id;t.meshes.push(o)}})}
 NKA.things.push(t);NKA.by[t.id]=t;return t}
const nkaBox=new THREE.Box3();
function nkaBounds(t){nkaBox.makeEmpty();for(const m of t.meshes){if(nkaShown(m))nkaBox.expandByObject(m)}return nkaBox}
const nkaShown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
const nkaUsable=t=>!t.when||t.when();

/* --- the act: a timed little scene --- */
const nkaTray=()=>(typeof NSD!=='undefined'&&NSD.open)||(typeof DEC!=='undefined'&&DEC.on)||(typeof NKS!=='undefined'&&NKS.open)||(typeof FED!=='undefined'&&FED.open)||(typeof NWT!=='undefined'&&NWT.open)||(typeof NCR!=='undefined'&&(NCR.open||NCR.sleeping||NCR.inT))||(typeof NPL!=='undefined'&&NPL.open)||(typeof NXM!=='undefined'&&NXM.open)||(typeof NY!=='undefined'&&NY.open);
/* o: {dur, on:{x,z,y} where she goes (world), yaw, cam:{x,z,y,zoom,az,el}, frame(a,p), at:[[sec,fn]], end(), tray:keep while a tray is open} */
function nkaPlay(o){nkaStop();const a=Object.assign({t:0,dur:3,done:0,home:{x:S.x,z:S.z},p:{y:0,yaw:o.yaw||0,pitch:null,roll:0,sy:1,x:0,z:0}},o);a.at=(o.at||[]).slice().sort((u,v)=>u[0]-v[0]);
 if(NKA.auto){delete a.cam;a.auto=1}S.path=[];S.hop=null;S.onArrive=null;S.noNapUntil=T+a.dur+20;NKA.act=a;if(a.cam)nkaFold(true);return a}
/* fold the bottom panel while a close view is on, and put it back as it was */
function nkaFold(on){if(on){if(NKA.folded===undefined)NKA.folded=nkEl.classList.contains('min');nkEl.classList.add('min');$('#nkHide').textContent='Show'}
 else if(NKA.folded!==undefined){if(!NKA.folded){nkEl.classList.remove('min');$('#nkHide').textContent='Hide'}NKA.folded=undefined}}
function nkaStop(){const a=NKA.act;if(!a)return;NKA.act=null;
 /* if she was up on something and has not started walking, hop back to where she stood */
 if(a.on&&!S.hop&&NK.in){S.x=a.home.x;S.z=a.home.z;hopSmall()}
 if(a.cam&&NK.in&&!nkaTray())nkCam();if(a.cam)nkaFold(false);if(a.end)a.end()}
const nkaEase=k=>k*k*(3-2*k);
function nkaStep(dt){const a=NKA.act;if(!a)return;
 if(!NK.in||S.path.length||S.hop||NTH.on||(!a.tray&&nkaTray())){nkaStop();return}
 a.t+=dt;NK.nextWhim=Math.max(NK.nextWhim,T+6);
 while(a.at.length&&a.t>=a.at[0][0])a.at.shift()[1](a);
 const p=a.p;p.y=0;p.roll=0;p.sy=1;p.x=0;p.z=0;p.pitch=null;p.yaw=a.yaw||0;
 /* hop up at the start and down at the end */
 const inn=a.on?Math.min(1,a.t/(RM?.25:.5)):0,out=a.on?clamp((a.dur-a.t)/(RM?.25:.45),0,1):0,w=nkaEase(Math.min(inn,out));
 if(a.frame)a.frame(a,p);
 if(a.on){S.x=lerp(a.home.x,a.on.x,w);S.z=lerp(a.home.z,a.on.z,w);if(!RM&&w>0&&w<1)p.y+=Math.sin(w*PI)*.6;p.y+=a.on.y*w}
 lumi.position.set(S.x+p.x,lumi.position.y+p.y,S.z+p.z);
 const turn=Math.min(1,a.t/.35,Math.max(0,a.dur-a.t)/.3);
 yawG.rotation.y=CAM.az+(((p.yaw-CAM.az+PI*3)%(PI*2))-PI)*turn;
 if(p.pitch!==null)tiltG.rotation.x=lerp(tiltG.rotation.x,p.pitch,turn);
 tiltG.rotation.z+=p.roll;
 if(p.sy!==1)sqG.scale.multiply(nkaV(1/Math.sqrt(p.sy),p.sy,1/Math.sqrt(p.sy)));
 const c=a.cam;if(c){GL.until=T+.3;GL.x=c.x;GL.z=c.z;GL.y=c.y===undefined?1:c.y;GL.zoom=CAM.tZ=c.zoom*(innerWidth<innerHeight*.8?1.1:.74);if(c.az!==undefined)CAM.tAz=c.az;if(c.el!==undefined)CAM.tEl=c.el}
 if(a.t>=a.dur)nkaStop()}

/* --- doing something: close trays, walk over, then act --- */
/* auto: her own idea, so the camera is left where it is */
function nkaDo(id,act,auto){const t=NKA.by[id];if(!t||!NK.in||NK.busy)return;const q=t.acts().find(x=>x.id===act);if(!q)return;
 nkaClose();nkaStop();NKA.auto=!!auto;if(NCR.sleeping&&!q.sleepOk)ncWake(1);if(!q.sleepOk)nyCloseAll('');ntCuddle(0);NKA.last=id+'.'+act;
 const s=q.walk===false||!t.spot?null:t.spot();NKA.auto=false;if(!s){q.run(t);return}
 const go=++NKA.next,run=()=>{if(go!==NKA.next||!NK.in)return;NKA.auto=!!auto;q.run(t);NKA.auto=false};
 if(Math.hypot(S.x-s[0],S.z-s[1])<.3){S.path=[];S.hop=null;run()}else goFor('nook',s[0],s[1],run)}

/* --- the menu --- */
const nkaEl=document.createElement('div');nkaEl.id='nkaMenu';nkaEl.hidden=true;nkaEl.setAttribute('role','dialog');$('#stage').appendChild(nkaEl);
const nkaTip=document.createElement('div');nkaTip.id='nkaTip';nkaTip.hidden=true;nkaTip.setAttribute('role','tooltip');$('#stage').appendChild(nkaTip);
{const css=document.createElement('style');css.textContent=`
#nkaMenu{position:absolute;left:0;top:0;z-index:8;width:232px;box-sizing:border-box;background:rgba(255,255,255,.97);color:#3d3431;border-radius:18px;padding:8px;box-shadow:0 10px 30px rgba(60,30,80,.28);font:14px system-ui,sans-serif;animation:nkaIn .16s ease-out}
#nkaMenu[hidden],#nkaTip[hidden]{display:none}
#nkaMenu header{display:flex;align-items:center;gap:6px}#nkaMenu header b{flex:1;font-size:15px;padding-left:4px}
#nkaMenu p{margin:0 4px 6px;font-size:12px;opacity:.75}
#nkaMenu ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:40vh;overflow:auto}
#nkaMenu button{width:100%;min-height:44px;border:0;border-radius:14px;background:#F3ECFA;color:#3d3431;font:700 12px system-ui,sans-serif;cursor:pointer;padding:4px 6px;display:flex;align-items:center;justify-content:center;gap:5px;text-align:center}
#nkaMenu header button{width:32px;min-height:32px;flex:0 0 32px;border-radius:16px;font-size:16px}
#nkaMenu button i{font-style:normal;font-size:17px}#nkaMenu button:hover{background:#E6D9F7}#nkaMenu button:active{transform:scale(.96)}
#nkaMenu button:focus-visible{outline:3px solid #5B3FB0;outline-offset:1px}
#nkaTip{position:absolute;left:0;top:0;z-index:8;pointer-events:none;background:#3d3431;color:#fff;font:600 12px system-ui,sans-serif;padding:5px 10px;border-radius:12px;white-space:nowrap}
@keyframes nkaIn{from{opacity:0;scale:.92}to{opacity:1;scale:1}}
@media(prefers-reduced-motion:reduce){#nkaMenu{animation:none}}`;document.head.appendChild(css)}
const _nkaP=nkaV();
function nkaScreen(v){_nkaP.copy(v).project(cam);return[(_nkaP.x+1)/2*stage.clientWidth,(1-_nkaP.y)/2*stage.clientHeight]}
function nkaPlace(el,t,above){const b=nkaBounds(t);const c=b.getCenter(nkaV());c.y=above?b.max.y:c.y;const[x,y]=nkaScreen(c),w=el.offsetWidth,h=el.offsetHeight,W=stage.clientWidth,H=stage.clientHeight;
 let px=above?x-w/2:(x<W/2?x+44:x-44-w),py=above?y-h-8:y-h/2;el.style.left=Math.round(clamp(px,8,Math.max(8,W-w-8)))+'px';el.style.top=Math.round(clamp(py,8,Math.max(8,H-h-8)))+'px'}
function nkaOpen(id,focus){const t=NKA.by[id];if(!t||!NK.in||NK.busy||!nkaUsable(t))return;wake();nkaClose();NKA.menu=t;NKA.sel=NKA.things.indexOf(t);
 const acts=t.acts();nkaEl.setAttribute('aria-label',t.name);
 nkaEl.innerHTML='<header><b></b><button type="button" data-x aria-label="Close">×</button></header><p></p><ul></ul>';
 nkaEl.querySelector('b').textContent=t.name;nkaEl.querySelector('p').textContent=typeof t.blurb==='function'?t.blurb():t.blurb||'';
 const ul=nkaEl.querySelector('ul');acts.forEach((a,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.dataset.a=a.id;b.setAttribute('aria-keyshortcuts',String(i+1));
  const ic=document.createElement('i');ic.textContent=a.icon||'✨';ic.setAttribute('aria-hidden','true');b.append(ic,a.label);li.appendChild(b);ul.appendChild(li)});
 nkaEl.hidden=false;nkaPlace(nkaEl,t);nkaTip.hidden=true;tone(520,660,.07,'sine',.04);if(focus){const f=ul.querySelector('button');f&&f.focus()}}
function nkaClose(){if(!NKA.menu)return;NKA.menu=null;const had=nkaEl.contains(document.activeElement);nkaEl.hidden=true;if(had)cv.focus({preventScroll:true})}
nkaEl.onclick=e=>{const b=e.target.closest('button');if(!b||!NKA.menu)return;if(b.dataset.a)nkaDo(NKA.menu.id,b.dataset.a);else nkaClose()};

/* --- pointing: what is under the finger --- */
const nkaRay=new THREE.Raycaster(),nkaNdc=new THREE.Vector2();
function nkaPick(e){if(!NK.in||NK.busy||S.menu||nkaTray()||NTH.cuddle)return null;const r=cv.getBoundingClientRect();nkaNdc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);nkaRay.setFromCamera(nkaNdc,cam);
 /* Lumi comes first: touching her is nook-touch.js's job */
 if(nkaRay.intersectObject(proxy).length)return null;
 const list=[];for(const t of NKA.things)if(nkaUsable(t))for(const m of t.meshes)if(nkaShown(m))list.push(m);
 const h=nkaRay.intersectObjects(list,false)[0];return h?NKA.by[h.object.userData.nka]:null}
cv.addEventListener('pointerdown',e=>{if(!NK.in)return;const t=nkaPick(e);if(!t){nkaClose();return}
 e.stopImmediatePropagation();e.preventDefault();wake();NKA.down={t,x:e.clientX,y:e.clientY,id:e.pointerId}},true);
window.addEventListener('pointerup',e=>{const d=NKA.down;if(!d||e.pointerId!==d.id)return;NKA.down=null;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<12)nkaOpen(d.t.id)},true);
window.addEventListener('pointercancel',()=>{NKA.down=null},true);
cv.addEventListener('pointermove',e=>{if(!NK.in||e.pointerType==='touch'||e.buttons){nkaHover(null);return}const t=nkaPick(e);nkaHover(t);if(t)cv.style.cursor='pointer'});
cv.addEventListener('pointerleave',()=>nkaHover(null));
function nkaHover(t){if(t===NKA.hover)return;if(NKA.hover)cv.style.cursor='';NKA.hover=t;nkaTip.hidden=!t||!!NKA.menu;if(!nkaTip.hidden){nkaTip.textContent=t.name;nkaPlace(nkaTip,t,true)}}

/* --- a soft ring round what you point at, and little sparks over everything on "Look around" --- */
const nkaRingTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=5;x.shadowColor='#FFD98A';x.shadowBlur=14;x.beginPath();x.arc(64,64,50,0,7);x.stroke();return new THREE.CanvasTexture(c)})();
const nkaSprite=(map,color)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map,color,transparent:true,depthWrite:false,depthTest:false,fog:false}));s.visible=false;s.renderOrder=20;scene.add(s);return s};
const nkaRing=nkaSprite(nkaRingTex,0xFFFFFF),nkaSparks=[];
function nkaMarks(){const t=NKA.menu||NKA.hover;nkaRing.visible=!!t&&NK.in;
 if(nkaRing.visible){const b=nkaBounds(t),s=b.getSize(nkaV()),d=clamp(Math.max(s.x,s.y,s.z)*1.15,.8,3.2)*(RM?1:1+.03*Math.sin(T*5));b.getCenter(nkaRing.position);nkaRing.scale.set(d,d,1);nkaRing.material.opacity=.65}
 const on=NK.in&&NKA.look&&!NKA.menu&&!nkaTray();
 NKA.things.forEach((th,i)=>{const k=nkaSparks[i]||(nkaSparks[i]=nkaSprite(T_('glow'),0xFFC94D));k.visible=on&&nkaUsable(th);if(!k.visible)return;const b=nkaBounds(th);b.getCenter(k.position);k.position.y=b.max.y+.25;const d=.5+(RM?0:.12*Math.sin(T*3+i));k.scale.set(d,d,1)})}

/* --- keyboard (and, later, a controller: these three are all it needs) --- */
function nkaNext(dir){const list=NKA.things.filter(nkaUsable);if(!list.length)return;const cur=list.indexOf(NKA.things[NKA.sel]);const t=list[((cur<0?(dir>0?-1:0):cur)+dir+list.length)%list.length];nkaOpen(t.id,true)}
function nkaNear(){let b=null,bd=1e9;for(const t of NKA.things){if(!nkaUsable(t)||!t.spot)continue;const s=t.spot(),d=Math.hypot(s[0]-S.x,s[1]-S.z);if(d<bd){bd=d;b=t}}return b}
function nkaUse(){const t=nkaNear();if(t)nkaOpen(t.id,true)}
/* Escape goes first (capture): otherwise it would also open the pause menu and leave the room */
addEventListener('keydown',e=>{if(e.key!=='Escape'||!NK.in||S.menu||!(NKA.menu||NKA.act))return;nkaClose();nkaStop();e.stopImmediatePropagation();e.preventDefault()},true);
addEventListener('keydown',e=>{if(!NK.in||S.menu||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
 if(nkaTray())return;
 if(e.key==='.'||e.key===','){nkaNext(e.key==='.'?1:-1);e.preventDefault()}
 else if(e.key==='e'||e.key==='E'){e.stopImmediatePropagation();nkaUse();e.preventDefault()}
 else if(NKA.menu&&/^[1-9]$/.test(e.key)){const a=NKA.menu.acts()[+e.key-1];if(a)nkaDo(NKA.menu.id,a.id)}
 else if(e.key.startsWith('Arrow')&&NKA.menu)nkaClose()},true);

/* --- per frame and wiring --- */
const _santaNKA=santaStep;santaStep=function(dt){_santaNKA(dt);
 if(!NK.in){if(NKA.act)nkaStop();if(NKA.menu)nkaClose();nkaRing.visible=false;nkaSparks.forEach(k=>k.visible=false);nkaTip.hidden=true;return}
 nkaStep(dt);if(NKA.menu&&nkaTray())nkaClose();if(NKA.menu)nkaPlace(nkaEl,NKA.menu);nkaMarks()};
{const b=document.createElement('button');b.type='button';b.className='b bkN';b.id='nkaLook';b.textContent='Look around';b.setAttribute('aria-pressed','false');$('#nkTools').appendChild(b);
 b.onclick=()=>{NKA.look=!NKA.look;b.setAttribute('aria-pressed',NKA.look);if(NKA.look)tag('Sparks mark things to try. Tap one, or use , . and E.')}}
window.actDebug={NKA,open:nkaOpen,do:nkaDo,stop:nkaStop,near:nkaNear,next:nkaNext};
