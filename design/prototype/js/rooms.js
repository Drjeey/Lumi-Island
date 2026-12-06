/* ================= R0: shared rooms, with robot visitors (no real network yet) =================
   This is the groundwork for shared rooms (see design/multiplayer-plan.md). Everything goes through one small message
   format and one "transport" object, so a real service can be plugged in later instead of the robots.
   - Messages are tiny and contain ids and numbers only, never text: join, leave, move, act.
   - Every incoming message is checked and rate-limited before it is used (srClean / srRecv).
   - Visitors are drawn as cheap Lumi-like blobs with a name tag, smoothed between updates.
   - Visitors only exist while you are in Music World, at most 8 at a time.
   - OFF by default. It runs only when the page is opened with ?robots=5 (any number 1 to 8) or via roomsDebug.start(n).
   Robots join, wander, dance, wave, make faces, say preset phrases, and leave, and they answer waves and high-fives. */
const SR_ACCS=AV_ACCS.map(a=>a[0]).filter(a=>a!=='none');
const SR_PH=['Hi!','Nice moves!','Love this song','Photo?','Thanks!','Wow!'];
const SR_NA=['Sunny','Mint','Cosy','Misty','Peachy','Lilac','Bubbly','Fuzzy','Zesty','Dozy'],SR_NB=['Pip','Moth','Otter','Bean','Puff','Fox','Mochi','Owl','Pebble','Newt'];
const SR_R=9,SR={on:false,peers:new Map(),cap:8,tr:null,botN:0,ts:0,lx:-99,lz:-99,hfWait:0,hfTo:'',bub:[],mute:new Set()};
SR.me=(()=>{const r=RAW_SAVE.sr&&typeof RAW_SAVE.sr==='object'?RAW_SAVE.sr:{},rnd=n=>Math.floor(Math.random()*n),ok=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;let id='';for(let i=0;i<6;i++)id+='abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)];return{id,na:ok(r.na,SR_NA.length)?r.na:rnd(SR_NA.length),nb:ok(r.nb,SR_NB.length)?r.nb:rnd(SR_NB.length)}})();
SV.sr={na:SR.me.na,nb:SR.me.nb,on:!!(RAW_SAVE.sr&&RAW_SAVE.sr.on),w:{cove:!!(RAW_SAVE.sr&&RAW_SAVE.sr.w&&RAW_SAVE.sr.w.cove),stilt:!!(RAW_SAVE.sr&&RAW_SAVE.sr.w&&RAW_SAVE.sr.w.stilt)}};
/* W5: the same room code works in the flat new worlds. Each world has its own group, x offset, ground check and spokes
   (the lines peers are placed on). Music World keeps its original behaviour exactly. */
const SRW={
 concert:{loc:'concert',grp:()=>MG,ox:()=>MX,inw:()=>MW.in,room:'lumi-music'},
 cove:{loc:'cove',grp:()=>CG,ox:()=>CVX,inw:()=>CV.in&&!CV.ride,room:'lumi-cove',ok:(x,z)=>cvOK(CVX+x,z),spokes:()=>CV_PIERS.map(q=>[q.ax,q.az,q.bx,q.bz])},
 stilt:{loc:'stilt',grp:()=>SKG,ox:()=>SKX,inw:()=>SK.in,room:'lumi-stilt',ok:(x,z)=>skOK(SKX+x,z),spokes:()=>SKH.map(h=>[0,0,h.dx,h.dz])}};
SR.w='';
const srIn=()=>{const w=SRW[SR.w];return !!(w&&w.inw())},srOx=()=>SRW[SR.w]?SRW[SR.w].ox():MX,srLoc=()=>SRW[SR.w]?SRW[SR.w].loc:'concert',srGrp=()=>SRW[SR.w]?SRW[SR.w].grp():MG;
/* a random spot on one of the world's spokes (for robots), and a clamp that moves a point toward the hub until it is on ground */
function srSpot(){const w=SRW[SR.w];if(!w||!w.spokes){const p=srFit((Math.random()-.5)*10,1+Math.random()*5);return p}const sp=w.spokes(),q=sp[Math.floor(Math.random()*sp.length)],t=.1+Math.random()*.8;return[q[0]+(q[2]-q[0])*t,q[1]+(q[3]-q[1])*t]}
function srFitW(x,z){const w=SRW[SR.w];if(!w||!w.ok)return srFit(x,z);let n=0;while(!w.ok(x,z)&&n++<30){x*=.9;z*=.9}return w.ok(x,z)?[x,z]:[0,0]}
const srCfg=()=>{const c=window.LUMI_ROOMS;return c&&/^https?:\/\/[^\s]+$/.test(c.url||'')&&typeof c.key==='string'&&c.key.length>20?c:null};
const srNick=(na,nb)=>SR_NA[na]+' '+SR_NB[nb];
/* --- checking what arrives (never trust the sender) --- */
const SR_ID=/^[a-z0-9]{4,8}$/;
function srFit(x,z){if(z<-5.1&&Math.abs(x)<5.1)z=-5.1;const r=Math.hypot(x,z);if(r>SR_R){x*=SR_R/r;z*=SR_R/r}return[x,z]}
const SR_X={clean:{},recv:{},botSend:null,botTick:null};
function srClean(m){if(!m||typeof m!=='object')return null;const id=typeof m.id==='string'&&SR_ID.test(m.id)?m.id:null;if(!id||id===SR.me.id)return null;
 const ix=(v,len)=>Number.isInteger(v)&&v>=0&&v<len?v:null,nm=v=>Number.isFinite(v)?Math.max(-14,Math.min(14,v)):null;
 switch(m.t){
  case'join':{const na=ix(m.na,SR_NA.length),nb=ix(m.nb,SR_NB.length),c=ix(m.c,AV_COLS.length),a=ix(m.a,SR_ACCS.length+1);return[na,nb,c,a].includes(null)?null:{t:'join',id,na,nb,c,a}}
  case'leave':return{t:'leave',id};
  case'move':{const x=nm(m.x),z=nm(m.z);if(x===null||z===null)return null;const f=srFitW(x,z);return{t:'move',id,x:+f[0].toFixed(1),z:+f[1].toFixed(1)}}
  case'act':{const k=m.k,to=typeof m.to==='string'&&SR_ID.test(m.to)?m.to:'';
   if(k==='wave'||k==='hf'||k==='hfok')return{t:'act',id,k,to};
   if(k==='dance'||k==='circle')return{t:'act',id,k,v:m.v?1:0};
   if(k==='feel'){const v=ix(m.v,FEL.length);return v===null?null:{t:'act',id,k,v}}
   if(k==='say'){const v=ix(m.v,SR_PH.length);return v===null?null:{t:'act',id,k,v}}
   if(typeof k==='string'&&Object.prototype.hasOwnProperty.call(SR_X.clean,k))return SR_X.clean[k](m,id);
   return null}}
 return null}
/* --- the visitors --- */
const srMat=mat(0x6B4A2C,.5);
function srBody(c,a){const acc=SR_ACCS[a-1],map={sprout:'mushroom',horn:'unicorn',halo:'moon',phones:'none'},ch=mwChar({col:AV_COLS[c],acc:map[acc]||acc||'none'});
 if(acc==='phones'){const band=new THREE.Mesh(new THREE.TorusGeometry(.62,.045,8,24,PI),mat(0xFF8FB8,.5));band.position.set(0,.56,0);ch.acc.add(band);[-1,1].forEach(s=>{const cp=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.12,14),mat(0xFFB6D0,.6));cp.rotation.z=PI/2;cp.position.set(s*.63,.56,0);ch.acc.add(cp)})}
 return ch}
function srTag(text){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.fillStyle='rgba(255,255,255,.88)';g.beginPath();g.roundRect?g.roundRect(8,10,240,42,20):g.rect(8,10,240,42);g.fill();g.fillStyle='#3a2a60';g.font='bold 26px system-ui,sans-serif';g.textAlign='center';g.fillText(text,128,40,220);const t=new THREE.CanvasTexture(c),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));sp.scale.set(1.7,.425,1);return sp}
for(let i=0;i<5;i++){const c=document.createElement('canvas');c.width=256;c.height=96;const t=new THREE.CanvasTexture(c),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));sp.scale.set(2,.75,1);sp.visible=false;MG.add(sp);SR.bub.push({sp,c,t,until:0})}
function srBubble(x,z,txt,dur){const b=SR.bub.reduce((a,q)=>q.until<a.until?q:a,SR.bub[0]);const g=b.c.getContext('2d');g.clearRect(0,0,256,96);g.fillStyle='rgba(255,255,255,.96)';g.beginPath();g.moveTo(22,6);g.arcTo(250,6,250,66,20);g.arcTo(250,66,22,66,20);g.lineTo(138,66);g.lineTo(118,92);g.lineTo(104,66);g.arcTo(6,66,6,6,20);g.arcTo(6,6,250,6,20);g.closePath();g.fill();g.fillStyle='#3a2a60';g.font='bold 26px system-ui,sans-serif';g.textAlign='center';g.fillText(txt,128,45,230);b.t.needsUpdate=true;b.sp.position.set(x,2.2,z);b.until=T+(dur||2.4);b.sp.visible=true}
function srJoinPeer(m){if(SR.peers.has(m.id)){return}if(SR.peers.size>=SR.cap)return;const ch=srBody(m.c,m.a),nick=srNick(m.na,m.nb),tag=srTag(nick);ch.g.add(tag);tag.position.set(0,1.75,0);ch.g.scale.setScalar(.9);const sp=srFitW((Math.random()-.5)*6,2+Math.random()*4);ch.g.position.set(sp[0],0,sp[1]);const grp=srGrp();grp.add(ch.g);
 SR.peers.set(m.id,{id:m.id,grp,nick,ch,tag,x:sp[0],z:sp[1],tx:sp[0],tz:sp[1],yaw:0,dance:0,waveT:-9,ph:Math.random()*6,tok:24,tt:T,mv:0,seen:T});
 if(!SR.mute.has(m.id))tag.visible=true;srCount()}
function srLeavePeer(id){const p=SR.peers.get(id);if(!p)return;(p.grp||MG).remove(p.ch.g);SR.peers.delete(id);SR.mute.delete(id);srCount()}
function srRecv(raw){const m=srClean(raw);if(!m)return;if(m.t==='join'){const had=SR.peers.has(m.id);srJoinPeer(m);if(!had&&SR.peers.has(m.id)&&SR.tr&&SR.tr.real){srJoinMe();srOut({t:'move',x:+(S.x-srOx()).toFixed(1),z:+S.z.toFixed(1)})}return}const p=SR.peers.get(m.id);if(!p)return;
 p.seen=T;p.tok=Math.min(24,p.tok+(T-p.tt)*12);p.tt=T;if(p.tok<1)return;p.tok--;
 if(m.t==='leave'){srLeavePeer(m.id);return}
 if(m.t==='move'){p.tx=m.x;p.tz=m.z;p.mv=T+.7;return}
 if(m.t==='act'){const mt=SR.mute.has(m.id);
  if(m.k==='dance')p.dance=m.v;else if(m.k==='wave'){p.waveT=T;if(!mt&&m.to===SR.me.id)tag(p.nick+' waves at you!')}
  else if(m.k==='feel'&&!mt)srBubble(p.x,p.z,FEL[m.v].t+'!',2);else if(m.k==='say'&&!mt)srBubble(p.x,p.z,SR_PH[m.v],2.6);
  else if(m.k==='hf'&&m.to===SR.me.id&&!mt){srBubble(p.x,p.z,'High-five?',3);tag(p.nick+' wants a high-five! Tap them')}
  else if(m.k==='hfok'&&m.to===SR.me.id&&SR.hfTo===m.id&&T<SR.hfWait){SR.hfWait=0;srHighFive(p)}
  if(Object.prototype.hasOwnProperty.call(SR_X.recv,m.k))SR_X.recv[m.k](m,p,mt)}}
function srCount(){if(MW.in)mwRender();srBtn2()}
/* --- sending --- */
function srOut(msg){if(SR.on&&SR.tr)SR.tr.send(Object.assign({id:SR.me.id},msg))}
function srJoinMe(){srOut({t:'join',na:SR.me.na,nb:SR.me.nb,c:Math.max(0,AV_COLS.indexOf(AV.c)),a:SR_ACCS.indexOf(AV.a)+1})}
/* --- joining and leaving Music World --- */
function srEnter(w){w=w||'concert';if(SR.on)srExit();SR.w=w;SR.bub.forEach(b=>srGrp().add(b.sp));let tr=null;if(SR.botN)tr=srRobots(SR.botN);else if(srWant(w)&&srCfg())tr=srRealtime(srCfg(),SRW[w].room);if(!tr)return;SR.on=true;SR.tr=tr;tr.onmsg=srRecv;tr.onready=()=>{srJoinMe();SR.lx=-99};tr.onfail=()=>{if(SR.tr===tr){srExit();tag('Shared room unavailable, playing solo');if(MW.in)mwRender()}};SR.lx=-99;SR.ls=T;if(!tr.real)srJoinMe();srBtn();srBtn2()}
function srExit(){if(!SR.on)return;srOut({t:'leave'});SR.tr&&SR.tr.close();SR.tr=null;SR.on=false;[...SR.peers.keys()].forEach(srLeavePeer);SR.bub.forEach(b=>{b.sp.visible=false});srBtn2()}
/* --- the real service: Supabase Realtime Broadcast over a plain WebSocket (no library) --- */
function srRealtime(cfg,room){const base=cfg.url.replace(/^http/,'ws').replace(/\/+$/,''),topic='realtime:'+(room==='lumi-music'||!room?(cfg.room||'lumi-music'):room),tr={real:true,ready:false,onmsg:null,onready:null,onfail:null};let n=0,ws,hb,dead=false;
 const raw=(ev,pl,tp)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify({topic:tp||topic,event:ev,payload:pl,ref:String(++n),join_ref:'1'}))};
 const fail=()=>{if(dead)return;dead=true;clearInterval(hb);tr.ready=false;try{ws.close()}catch(e){}tr.onfail&&tr.onfail()};
 try{ws=new WebSocket(base+'/realtime/v1/websocket?apikey='+encodeURIComponent(cfg.key)+'&vsn=1.0.0')}catch(e){setTimeout(fail,0);tr.send=()=>{};tr.close=()=>{};return tr}
 ws.onopen=()=>{raw('phx_join',{config:{broadcast:{self:false,ack:false},presence:{key:''},private:false}});hb=setInterval(()=>raw('heartbeat',{},'phoenix'),25000)};
 ws.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>2000)return;let m;try{m=JSON.parse(e.data)}catch(x){return}if(!m||typeof m!=='object')return;
  if(m.topic===topic&&m.event==='phx_reply'&&m.payload&&m.payload.status==='ok'&&!tr.ready){tr.ready=true;tr.onready&&tr.onready()}
  else if(m.topic===topic&&(m.event==='phx_error'||m.event==='phx_close'||(m.event==='phx_reply'&&m.payload&&m.payload.status==='error')))fail();
  else if(m.topic===topic&&m.event==='broadcast'&&m.payload&&m.payload.event==='m'&&tr.onmsg)tr.onmsg(m.payload.payload)};
 ws.onerror=fail;ws.onclose=fail;
 tr.send=msg=>{if(tr.ready)raw('broadcast',{type:'broadcast',event:'m',payload:msg})};
 tr.close=()=>{dead=true;clearInterval(hb);tr.ready=false;try{ws.close()}catch(e){}};
 setTimeout(()=>{if(!tr.ready)fail()},8000);
 return tr}
const _mwEnterSR=mwEnter;mwEnter=function(){_mwEnterSR.apply(this,arguments);srEnter()};
const _mwExitSR=mwExit;mwExit=function(){srExit();_mwExitSR.apply(this,arguments)};
const _mwRenderSR=mwRender;mwRender=function(){_mwRenderSR();if(SR.on&&!MJ.on)$('#mwT').textContent+=' · '+SR.peers.size+' here'};
/* my own actions are shared too */
const _mwDanceSR=mwDanceSet;mwDanceSet=function(on){_mwDanceSR(on);srOut({t:'act',k:'dance',v:on?1:0})};
const _mwCircSR=mwCircSet;mwCircSet=function(on,q){_mwCircSR(on,q);if(!q)srOut({t:'act',k:'circle',v:on?1:0})};
const _feelDoSR=feelDo;feelDo=function(f){_feelDoSR(f);if(f&&SR.on)srOut({t:'act',k:'feel',v:Math.max(0,FEL.indexOf(f))})};
const _waveSR=wave;wave=function(){_waveSR();if(SR.on&&srIn()){const n=srNearest();srOut({t:'act',k:'wave',to:n?n.id:''})}};
function srNearest(){let b=null,bd=1e9;SR.peers.forEach(p=>{const d=Math.hypot(p.x-(S.x-srOx()),p.z-S.z);if(d<bd){bd=d;b=p}});return b}
/* --- doing things with a visitor --- */
const srEl=document.createElement('div');srEl.id='srD';srEl.hidden=true;srEl.setAttribute('role','dialog');srEl.setAttribute('aria-label','Visitor');
srEl.innerHTML='<div class="p"><h2 id="srT"></h2><p class="note" id="srN"></p><div class="avG" id="srB"></div><h3>Say something</h3><div class="avG" id="srP"></div><div class="avR"><button type="button" class="b" id="srMute">Mute</button><button type="button" class="b" id="srX">Close</button></div></div>';document.body.appendChild(srEl);
let srSel=null;
function srOpen(p){if(!p||!SR.peers.has(p.id))return;srSel=p;$('#srT').textContent=p.nick;$('#srN').textContent=SR.mute.has(p.id)?'Muted: you do not see their faces or phrases.':'Tap something to do with '+p.nick+'.';
 $('#srB').innerHTML='<button type="button" class="b" data-a="wave">Wave</button><button type="button" class="b" data-a="hf">High-five</button><button type="button" class="b" data-a="dance">Dance together</button>';
 $('#srP').innerHTML=SR_PH.map((t,i)=>'<button type="button" class="b" data-p="'+i+'">'+t+'</button>').join('');
 $('#srMute').textContent=SR.mute.has(p.id)?'Unmute':'Mute';
 $('#srB').querySelectorAll('button').forEach(b=>b.onclick=()=>srAct(b.dataset.a));$('#srP').querySelectorAll('button').forEach(b=>b.onclick=()=>srSay(+b.dataset.p));srEl.hidden=false;$('#srX').focus({preventScroll:true})}
function srClose(){srEl.hidden=true;srSel=null;try{cv.focus({preventScroll:true})}catch(e){}}
$('#srX').onclick=srClose;srEl.addEventListener('click',e=>{if(e.target===srEl)srClose()});addEventListener('keydown',e=>{if(e.key==='Escape'&&!srEl.hidden){srClose();e.stopImmediatePropagation()}},true);
$('#srMute').onclick=()=>{if(!srSel)return;const p=srSel;if(SR.mute.has(p.id)){SR.mute.delete(p.id);p.tag.visible=true}else SR.mute.add(p.id);srOpen(p)};
function srSay(i){srBubble(S.x-srOx(),S.z,SR_PH[i],2.4);srOut({t:'act',k:'say',v:i});flash('happy',1.4);kick(.3)}
function srAct(a){const p=srSel;if(!p)return;srClose();
 const go=fn=>{const tx=p.x+1.5,tz=p.z+.6;goFor(srLoc(),srOx()+tx,tz,fn)};
 if(a==='wave'){go(()=>{wave();srOut({t:'act',k:'wave',to:p.id})})}
 else if(a==='dance'){go(()=>{if(SR.w==='concert'){mwDanceSet(true);srOut({t:'act',k:'dance',v:1})}else{setPose('cheer',1.6);flash('happy',2);hopSmall();srOut({t:'act',k:'dance',v:1});setTimeout(()=>srOut({t:'act',k:'dance',v:0}),5000)}tag('Dancing with '+p.nick)})}
 else if(a==='hf'){go(()=>{setPose('cheerUp',1.2);flash('excited',1.4);SR.hfTo=p.id;SR.hfWait=T+4.5;srOut({t:'act',k:'hf',to:p.id});srBubble(S.x-srOx(),S.z,'High-five!',2.4);setTimeout(()=>{if(SR.hfWait&&SR.hfTo===p.id&&T>=SR.hfWait-.2){SR.hfWait=0;tag(p.nick+' is busy right now')}},4800)})}}
function srHighFive(p){const pos=new THREE.Vector3(srOx()+(S.x-srOx()+p.x)/2,1.5,(S.z+p.z)/2);spawnBurst('star',pos,0xFFD36A,{n:16,size:.3});flash('excited',2);setPose('cheer',1.4);kick(.6);hopSmall();p.waveT=T;p.hop=T;tag('High-five with '+p.nick+'!'+(payOnce('rh1',1)?' (+1 stardust)':''))}
/* tap targets: tap a visitor to open their sheet */
const _fTsr=fTargets;fTargets=function(){const o=_fTsr();if(SR.on&&srIn()&&srEl.hidden)SR.peers.forEach(p=>o.push({p:new THREE.Vector3(srOx()+p.x,1,p.z),loc:srLoc(),nm:'Say hi to '+p.nick,sz:1.3,fn:()=>srOpen(p)}));return o};
/* --- per frame: smooth, animate, send my position --- */
const _sanSR=santaStep;santaStep=function(dt){_sanSR(dt);srStep(dt)};
function srStep(dt){SR.bub.forEach(b=>{if(b.sp.visible&&T>b.until)b.sp.visible=false});if(!SR.on)return;if(SR.tr&&SR.tr.tick)SR.tr.tick(dt);if(!srIn())return;const t=T;
 const mx=S.x-srOx(),mz=S.z;if(t>SR.ts+.33&&Math.hypot(mx-SR.lx,mz-SR.lz)>.15){SR.ts=t;SR.lx=mx;SR.lz=mz;srOut({t:'move',x:+mx.toFixed(1),z:+mz.toFixed(1)})}
 if(SR.tr&&SR.tr.real){if(t>SR.ts+8&&SR.tr.ready){SR.ts=t;srOut({t:'move',x:+mx.toFixed(1),z:+mz.toFixed(1)})}[...SR.peers.values()].forEach(p=>{if(t-p.seen>25)srLeavePeer(p.id)})}
 const k=1-Math.exp(-dt*7);SR.peers.forEach(p=>{const dx=p.tx-p.x,dz=p.tz-p.z,moving=t<p.mv||Math.hypot(dx,dz)>.08;p.x+=dx*k;p.z+=dz*k;const g=p.ch.g;g.position.x=p.x;g.position.z=p.z;
  let ty=Math.atan2(-p.x*.25,-(p.z-6));if(moving&&Math.hypot(dx,dz)>.2)ty=Math.atan2(dx,dz);let dy=ty-p.yaw;dy-=Math.round(dy/(PI*2))*PI*2;p.yaw+=dy*Math.min(1,dt*6);g.rotation.y=p.yaw;
  let y=0,rz=0,o=null;if(!RM){if(p.dance){if(!p.hs){p.hs=0;for(const c of p.id)p.hs+=c.charCodeAt(0)}{const q=MW.in?MW.q:T*2;o=dmEval(DM_NAMES[(p.hs+Math.floor(q/8))%DM_NAMES.length],q,t)};y=(o.y||0)+.04;rz=o.rz||0}else if(moving)y=Math.abs(Math.sin(t*9+p.ph))*.1;else p.ch.body.scale.y=.56*(1+Math.sin(t*1.5+p.ph)*.03)}
  g.position.y=y;g.rotation.z=rz;if(o){g.position.x+=o.x||0;g.rotation.y+=o.ry||0}const wv=t-p.waveT<1.3;p.ch.hands.forEach((h,i)=>{h.position.y=(i===1&&wv)?.8+Math.sin(t*14)*.1:(o?.45+((i?o.hr:o.hl)||0):.45)});
  p.tag.visible=!SR.mute.has(p.id)&&Math.hypot(p.x-mx,p.z-mz)<14})}
/* --- robot visitors: a stand-in for a real service --- */
function srRobots(n){const bots=[],rnd=a=>Math.floor(Math.random()*a),pick=a=>a[rnd(a.length)];let me={x:0,z:6,t:0},nextChurn=T+20,spawned=0,joinQ=[],joinT=T+.5;
 const used=()=>bots.filter(b=>b.in).length,mkId=()=>{let s='';for(let i=0;i<5;i++)s+='abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)];return s};
 const tr={onmsg:null,emit(m){const c=JSON.parse(JSON.stringify(m));tr.onmsg&&tr.onmsg(c)},
  send(m){/* what I send; the robots react to it */
   if(SR_X.botSend)SR_X.botSend(tr,bots,m,me);
   if(m.t==='move'){me.x=m.x;me.z=m.z}
   else if(m.t==='act'&&m.k==='wave'){const b=bots.filter(q=>q.in).sort((a,c)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(c.x-me.x,c.z-me.z))[0];if(b&&Math.hypot(b.x-me.x,b.z-me.z)<9)b.reply={k:'wave',at:T+.7}}
   else if(m.t==='act'&&m.k==='hf'){const b=bots.find(q=>q.id===m.to);if(b&&b.in){b.reply={k:'hf',at:T+.6};b.tx=me.x-1.2;b.tz=me.z+.3;b.st='walk'}}
   else if(m.t==='act'&&m.k==='dance'&&m.v){const b=bots.filter(q=>q.in).sort((a,c)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(c.x-me.x,c.z-me.z))[0];if(b){b.tx=me.x+1.6;b.tz=me.z+.5;b.st='walk';b.reply={k:'dance',at:T+1.5}}}
   else if(m.t==='act'&&m.k==='say'){const b=bots.filter(q=>q.in)[0];if(b&&Math.random()<.6)b.reply={k:'say',at:T+1.2}}},
  close(){bots.forEach(b=>b.in=false)},
  tick(dt){const t=T;if(SR_X.botTick)SR_X.botTick(tr,bots,t,me,dt);
   if(joinQ.length&&t>joinT){const b=joinQ.shift();b.in=true;[b.x,b.z]=srSpot();b.tx=b.x;b.tz=b.z;b.st='idle';b.next=t+1+Math.random()*3;tr.emit({t:'join',id:b.id,na:b.na,nb:b.nb,c:b.c,a:b.a});joinT=t+.4+Math.random()*.6}
   if(spawned<n){const b={id:mkId(),na:rnd(SR_NA.length),nb:rnd(SR_NB.length),c:rnd(AV_COLS.length),a:rnd(SR_ACCS.length+1),in:false,x:0,z:0,tx:0,tz:0,st:'idle',next:0,mt:0,dn:0,reply:null};bots.push(b);joinQ.push(b);spawned++}
   if(t>nextChurn){nextChurn=t+18+Math.random()*20;const act=bots.filter(b=>b.in);if(act.length>Math.max(1,n-1)&&Math.random()<.6){const b=pick(act);b.in=false;tr.emit({t:'leave',id:b.id});setTimeout(()=>{if(tr.onmsg){b.in=false;b.id=mkId();b.na=rnd(SR_NA.length);b.nb=rnd(SR_NB.length);joinQ.push(b)}},4000)}}
   bots.forEach(b=>{if(!b.in)return;
    if(b.reply&&t>b.reply.at){const r=b.reply;b.reply=null;if(r.k==='wave'){tr.emit({t:'act',id:b.id,k:'wave',to:SR.me.id});setTimeout(()=>tr.emit({t:'act',id:b.id,k:'say',v:0}),500)}else if(r.k==='hf'){tr.emit({t:'act',id:b.id,k:'hfok',to:SR.me.id})}else if(r.k==='dance'){tr.emit({t:'act',id:b.id,k:'dance',v:1});b.dn=t+6}else if(r.k==='say'){tr.emit({t:'act',id:b.id,k:'say',v:1+rnd(SR_PH.length-1)})}}
    if(b.st==='walk'){const dx=b.tx-b.x,dz=b.tz-b.z,L=Math.hypot(dx,dz),sp=1.6*dt;if(L<=sp+.05){b.x=b.tx;b.z=b.tz;b.st='idle';b.next=t+2+Math.random()*4;tr.emit({t:'move',id:b.id,x:+b.x.toFixed(1),z:+b.z.toFixed(1)})}else{b.x+=dx/L*sp;b.z+=dz/L*sp;if(t>b.mt){b.mt=t+.33;tr.emit({t:'move',id:b.id,x:+b.x.toFixed(1),z:+b.z.toFixed(1)})}}}
    else if(t>b.next&&!(b.hold>t)){const r=Math.random();if(r<.5){const p=SR.w==='concert'?srFit((Math.random()-.5)*14,-3+Math.random()*10):srSpot();b.tx=p[0];b.tz=p[1];b.st='walk'}else if(r<.68){tr.emit({t:'act',id:b.id,k:'dance',v:1});b.dn=t+4+Math.random()*4;b.next=b.dn+.5}else if(r<.78){tr.emit({t:'act',id:b.id,k:'wave',to:''});b.next=t+3}else if(r<.9){tr.emit({t:'act',id:b.id,k:'say',v:rnd(SR_PH.length)});b.next=t+3}else{tr.emit({t:'act',id:b.id,k:'feel',v:rnd(FEL.length)});b.next=t+3}}
    if(b.dn&&t>b.dn){b.dn=0;tr.emit({t:'act',id:b.id,k:'dance',v:0})}})}};
 return tr}
/* opt-in switch in the Music World panel (only shown when a service is configured) */
const srBt=document.createElement('button');srBt.type='button';srBt.className='b';srBt.id='mwRoom';srBt.hidden=true;srBt.setAttribute('aria-pressed','false');$('#mwLeave').before(srBt);
function srBtn(){srBt.hidden=!(srCfg()&&!SR.botN);srBt.textContent='Others: '+(SV.sr.on?'on':'off');srBt.setAttribute('aria-pressed',String(!!SV.sr.on))}
srBt.onclick=()=>{if(!srCfg())return;if(!SV.sr.on&&!SV.sr.ok){SV.sr.ok=1}SV.sr.on=!SV.sr.on;save();if(SV.sr.on){tag('Others on: they see your nickname, colour and position. Nothing is saved.');if(MW.in&&!SR.on)srEnter()}else{srExit();tag('Others off: playing solo')}srBtn();mwRender()};
const _mwEnterBtn=mwEnter;mwEnter=function(){_mwEnterBtn.apply(this,arguments);srBtn()};
/* ---------- W5: shared rooms in Dockside Cove and Stilt Village ----------
   Real sharing is a separate opt-in per world (SV.sr.w), so turning it on in Music World never shares you anywhere else.
   Robot visitors (?robots=N) work in all three worlds for local testing. Music World's party activities (challenge,
   copy the dance, song vote, star showers) stay in Music World; here visitors can wave, high-five, say a phrase, share
   a feeling and "dance together" (a little hop dance). */
const srWant=w=>w==='concert'?!!SV.sr.on:!!(SV.sr.w&&SV.sr.w[w]);
const SR_BTN={};
[['cove','#cvLeave','cvRoom'],['stilt','#skLeave','skRoom']].forEach(([w,leave,id])=>{const l=$(leave);if(!l)return;const b=document.createElement('button');b.type='button';b.className='b';b.id=id;b.hidden=true;b.setAttribute('aria-pressed','false');l.before(b);SR_BTN[w]=b;
 b.onclick=()=>{if(!srCfg())return;SV.sr.w[w]=!SV.sr.w[w];save();if(SV.sr.w[w]){tag('Others on here: they see your nickname, colour and position. Nothing is saved.');if(srIn()&&SR.w===w&&!SR.on)srEnter(w)}else{if(SR.w===w)srExit();tag('Others off: playing solo')}srBtn2()}});
function srBtn2(){for(const w in SR_BTN){const b=SR_BTN[w],on=!!(SV.sr.w&&SV.sr.w[w]);b.hidden=!(srCfg()&&!SR.botN);b.setAttribute('aria-pressed',String(on));b.textContent='Others: '+(on?'on'+(SR.on&&SR.w===w?' · '+SR.peers.size+' here':''):'off')}}
{const cvE=cvEnter,cvX=cvExit,skE=skEnter,skX=skExit;
 cvEnter=function(){cvE.apply(this,arguments);srEnter('cove');srBtn2()};cvExit=function(){srExit();cvX.apply(this,arguments)};
 skEnter=function(){skE.apply(this,arguments);srEnter('stilt');srBtn2()};skExit=function(){srExit();skX.apply(this,arguments)}}
/* switches */
{const q=new URLSearchParams(location.search).get('robots'),n=Math.max(0,Math.min(8,parseInt(q,10)||0));if(n)SR.botN=n}
window.roomsDebug={start:n=>{SR.botN=Math.max(0,Math.min(8,n|0));tag(SR.botN?'Robot visitors on: enter Music World':'Robot visitors off')},peers:()=>[...SR.peers.values()].map(p=>({id:p.id,nick:p.nick,x:p.x,z:p.z,dance:p.dance})),open:id=>srOpen(SR.peers.get(id)),me:()=>SR.me,clean:srClean,recv:srRecv,inject:m=>srRecv(m)};
