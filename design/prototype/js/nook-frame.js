/* ================= Lumi's Nook: framing and dressing mode =================
   While a tray is open, the camera is framed from the tray's real size, so Lumi and what she is trying on stay in
   the free part of the room. Wide windows dock the wardrobe at the side; narrow ones keep it at the bottom. */
const NF_HOOKS=[];
{const draw=renderer.render.bind(renderer);let was=performance.now();
 renderer.render=function(s,c){if(s===scene&&c===cam){const now=performance.now(),dt=Math.min(.05,(now-was)/1000);was=now;for(const h of NF_HOOKS)h(dt)}draw(s,c)}}

const NF={w:0,turn:0,turns:0,slot:'',yc:1.4,h:3.3,el:.25,pop:new Map(),cx:0,cy:0,fw:1,fh:1};
/* what each slot needs: the middle and height to show (in Lumi's own units) and how high to look from */
const NF_VIEW={head:[1.45,3.3,.26,0],face:[1.3,3.1,.16,0],neck:[1.25,3.1,.18,0],body:[1.3,3.2,.26,0],back:[1.35,3.3,.28,PI*.8],feet:[1.05,2.9,.14,0],care:[1.4,3.8,.3,0]};
const nfPanel=()=>[nwEl,fedEl,ncEl].find(e=>!e.hidden&&(e!==ncEl||NCR.mode==='bath'))  /* the bed keeps its own view */;
const nfSideFits=()=>stage.clientWidth>=640&&stage.clientWidth>stage.clientHeight*1.15;
const _nfV=new THREE.Vector3(),_nfL=new THREE.Vector3();
NF_HOOKS.push(dt=>{
 const panel=NK.in?nfPanel():null,target=panel?1:0;
 NF.w+=(target-NF.w)*(RM?1:1-Math.exp(-dt*6));if(Math.abs(target-NF.w)<.002)NF.w=target;
 nfPop(dt);
 if(panel){const sr=stage.getBoundingClientRect(),pr=panel.getBoundingClientRect(),W=sr.width,H=sr.height,side=panel.classList.contains('nfSide');
  const x1=side?pr.left-sr.left:W,y1=side?H:Math.max(H*.3,pr.top-sr.top);
  NF.cx=x1/2;NF.cy=y1/2;NF.fw=x1;NF.fh=y1;NK.nextWhim=Math.max(NK.nextWhim,T+8)}
 if(!NF.w){if(NF.used){NF.used=0;CAM.vL=-99}return}
 NF.used=1;
 const key=panel===nwEl?NWT.slot:panel?'care':NF.slot||'body',V=NF_VIEW[key]||NF_VIEW.body,k=RM?1:1-Math.exp(-dt*7);NF.slot=key;
 NF.yc+=(V[0]-NF.yc)*k;NF.h+=(V[1]-NF.h)*k;NF.el+=(V[2]-NF.el)*k;NF.turn+=(V[3]+NF.turns*PI/2-NF.turn)*k;
 const W=stage.clientWidth,H=stage.clientHeight,s=lumi.scale.x,e=sm(NF.w);
 const ppu=Math.max(1,Math.min(NF.fh*.8/(NF.h*s),NF.fw*.8/(3.4*s))),d=Math.min(40,(H/2)/(Math.tan(cam.fov*PI/360)*ppu));
 _nfL.set(lumi.position.x,lumi.position.y+NF.yc*s,lumi.position.z);
 _nfV.set(_nfL.x,_nfL.y+d*Math.sin(NF.el),_nfL.z+d*Math.cos(NF.el));
 cam.position.lerp(_nfV,e);_nfL.lerpVectors(camT,_nfL,e);cam.lookAt(_nfL);
 cam.setViewOffset(W,H,(W/2-NF.cx)*e,lerp(CAM.vo,H/2-NF.cy,e),W,H);cam.updateProjectionMatrix();
 lumi.rotation.y*=1-e;yawG.rotation.y=lerp(CAM.az,NF.turn,e);tiltG.rotation.x=lerp(tiltG.rotation.x,-NF.el*.45,e)});

/* a newly worn thing settles on with a small pop */
function nfPop(dt){NF.pop.forEach((p,n)=>{p.t+=dt/.32;const u=Math.min(1,p.t);n.scale.copy(p.base).multiplyScalar(.55+.45*easeBack(u));if(u>=1){n.scale.copy(p.base);NF.pop.delete(n)}})}
{const apply=wdApply;const seen=new Set();let first=true;wdApply=function(){apply();const on=new Set();
  for(const id in WDR.nodes){const n=WDR.nodes[id];if(!n.visible)continue;on.add(id);n.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial)o.castShadow=true});
   if(!first&&!RM&&!seen.has(id)&&!NF.pop.has(n))NF.pop.set(n,{t:0,base:n.scale.clone()})}
  seen.clear();on.forEach(i=>seen.add(i));first=false};wdApply()}

/* --- the dressing tray: docked, with clear states, take off, turn and saved looks --- */
nwLift=function(){CAM.voT=0};  /* framing above replaces the old guess */
{const css=document.createElement('style');css.textContent=`
#nkWd.nfSide{left:auto;right:10px;top:10px;bottom:10px;transform:none;width:min(340px,44%);display:flex;flex-direction:column;box-sizing:border-box}
#nkWd.nfSide[hidden]{display:none}
#nkWd.nfSide .nwTop{align-items:flex-start}
#nkWd.nfSide #nkWTabs{flex-wrap:wrap;overflow:visible}
#nkWd.nfSide #nkWRow{flex:1;min-height:0;flex-wrap:wrap;align-content:flex-start;overflow:hidden auto;scrollbar-width:thin}
#nkWd.nfSide #nkWTry{position:static;flex-wrap:wrap;width:auto;height:auto;background:none;padding:0}
#nkWd.nfSide #nkWTry span{flex:1 0 100%}
.nwI{transition:transform .15s,box-shadow .2s}.nwI:hover{transform:translateY(-2px)}
.nwI.try{background:#E9DEFF;box-shadow:inset 0 0 0 3px #8B6FD6}
.nwI[aria-pressed=true] small,.nwI.try small{opacity:1}
#nkWLooks{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}
#nkWLooks button{min-height:36px;border:0;border-radius:18px;padding:2px 12px;background:#F1E8F7;font:700 12px system-ui,sans-serif;color:#3d3431;cursor:pointer}
#nkWLooks button.full{background:#C9B6F0}
#nkWLooks button.x{padding:2px 9px;margin-left:-4px}
#nkWLooks button:disabled{opacity:.45;cursor:default}
#nkWd button:focus-visible,#nkWLooks button:focus-visible{outline:3px solid #5B3FB0;outline-offset:2px}
@media(max-height:450px){#nkWHint{display:none}#nkWd.nfSide{width:min(320px,52%)}}
@media(prefers-reduced-motion:reduce){.nwI{transition:none}.nwI:hover{transform:none}}`;document.head.appendChild(css)}

const NF_LOOKS=(Array.isArray(RAW_SAVE.looks)?RAW_SAVE.looks:[]).slice(0,3);while(NF_LOOKS.length<3)NF_LOOKS.push(null);SV.looks=NF_LOOKS;
$('#nkWBack').textContent='Done';  /* "Back" is also a clothing tab */
const nfLooksEl=document.createElement('div');nfLooksEl.id='nkWLooks';nwEl.appendChild(nfLooksEl);
function nfLookWear(look){WDR.tryId='';WDR_SLOTS.forEach(s=>{const id=look[s];WDR.eq[s]=id&&WDR.own.includes(id)?id:''});wdSave();flash('happy',1.6);setPose('cheerUp',1.2);hopSmall()}
function nfLooks(){const worn=WDR_SLOTS.some(s=>WDR.eq[s]),here=WDR.eq[NWT.slot];
 let h='<button type="button" data-a="off"'+(here?'':' disabled')+'>Take off</button><button type="button" data-a="turn" aria-label="Turn Lumi around">Turn ↻</button>';
 NF_LOOKS.forEach((l,i)=>{h+=l?'<button type="button" class="full" data-a="wear" data-n="'+i+'">Look '+(i+1)+'</button><button type="button" class="x" data-a="drop" data-n="'+i+'" aria-label="Forget look '+(i+1)+'">×</button>':'<button type="button" data-a="keep" data-n="'+i+'"'+(worn?'':' disabled')+'>Save look '+(i+1)+'</button>'});
 nfLooksEl.innerHTML=h}
nfLooksEl.onclick=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();const a=b.dataset.a,n=+b.dataset.n;
 if(a==='off'){WDR.tryId='';WDR.eq[NWT.slot]='';wdSave()}
 else if(a==='turn')NF.turns=(NF.turns+1)%4;
 else if(a==='wear')nfLookWear(NF_LOOKS[n]);
 else{NF_LOOKS[n]=a==='keep'?{...WDR.eq}:null;save();nkSay(a==='keep'?'I will remember this one!':'Forgotten.')}
 nwRender()};
{const render=nwRender;nwRender=function(){render();
  nwEl.classList.toggle('nfSide',nfSideFits());
  nwEl.querySelectorAll('.nwI').forEach(b=>{const it=WDR_ITEMS.find(i=>i.id===b.dataset.i),on=WDR.eq[it.slot]===it.id,own=WDR.own.includes(it.id),trying=WDR.tryId===it.id;
   b.querySelector('small').textContent=trying?'Trying on':on?'✓ Wearing':own?'Owned':it.c?'\u{1F512} '+it.c+' ★':'Free';b.classList.toggle('try',trying)});
  nfLooks()}}
new ResizeObserver(()=>{if(NWT.open)nwEl.classList.toggle('nfSide',nfSideFits())}).observe(stage);
{const open=nwOpen;nwOpen=function(){if(NWT.open)return;NF.turns=0;open();
  /* step away from the furniture to a clear spot on the rug */
  if(NK.in&&!NCR.inT&&!NCR.sleeping){S.path=[];S.onArrive=null;ncHop({x:0,z:1.3})}}}
window.lumiWardrobe=()=>{if(!NK.in)return;if(NCR.sleeping)ncWake(1);ncClose();fedClose();nplClose();nyClose();nwOpen()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&NWT.open){e.stopImmediatePropagation();nwClose()}},true);
window.frameDebug={NF,looks:NF_LOOKS};
