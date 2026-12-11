/* ================= P1: things to do together in a shared Music World room =================
   Four soft, can't-fail group activities that only appear when someone else is in the room (real friends or the robots):
   1. Dance challenge: one person calls a move, everyone taps Copy, the room combo grows and sets off fireworks.
   2. Conga line and a shared dance circle: tap a friend to join their line, the line snakes around the floor; players in the dance circle form an outer ring.
   3. Group photo and the song vote: the Photo button frames everyone in the room; tapping a song becomes a vote and the room's majority picks it.
   4. Star showers: every so often, at the same moment for everyone, stars fall; catch them together to reach the room goal and light up the sky.
   All messages are tiny ids and numbers and go through the same checks as everything else (SR_X.clean). */
const PY={ch:null,combo:0,best:0,cg:null,cgBy:0,vote:new Map(),vt:0,st:{idx:-1,caught:new Map(),told:false,pay:0},ban:'',banBtn:'',banFn:null,banT:0,ring:0,nextHop:0,goalPaid:0};
const PY_MV=['Shuffle','Twirl','Headbang','Disco','Wiggle','Clap','Slide','Kick','Flex','Cheer'];
/* ---- what arrives from others: checks ---- */
const pyOut=m=>srOut(Object.assign({t:'act'},m));
const pyIx=(v,n)=>Number.isInteger(v)&&v>=0&&v<n?v:null;
SR_X.clean.chal=(m,id)=>{const v=pyIx(m.v,PY_MV.length),r=pyIx(m.r,100);return v===null||r===null?null:{t:'act',id,k:'chal',v,r}};
SR_X.clean.copy=(m,id)=>{const r=pyIx(m.r,100);return r===null?null:{t:'act',id,k:'copy',r}};
SR_X.clean.cg=(m,id)=>{const to=typeof m.to==='string'&&(m.to===''||SR_ID.test(m.to))?m.to:null;return to===null||to===id?null:{t:'act',id,k:'cg',to}};
SR_X.clean.cgx=(m,id)=>({t:'act',id,k:'cgx'});
SR_X.clean.vote=(m,id)=>{const v=pyIx(m.v,60);return v===null?null:{t:'act',id,k:'vote',v}};
SR_X.clean.star=(m,id)=>{const v=pyIx(m.v,12),r=pyIx(m.r,100);return v===null||r===null?null:{t:'act',id,k:'star',v,r}};
/* ---- the banner above the panel ---- */
const pyB=document.createElement('div');pyB.id='pyB';pyB.hidden=true;pyB.setAttribute('role','status');pyB.innerHTML='<span id="pyT"></span><button type="button" class="b" id="pyBt" hidden></button>';document.body.appendChild(pyB);
function pyBan(text,btn,fn,dur){PY.ban=text;PY.banBtn=btn||'';PY.banFn=fn||null;PY.banT=dur?T+dur:0;pyShow()}
function pyShow(){const on=MW.in&&SR.on&&PY.ban&&!MJ.on&&!MW.busy;pyB.hidden=!on;if(!on)return;$('#pyT').textContent=PY.ban;const b=$('#pyBt');b.hidden=!PY.banBtn;b.textContent=PY.banBtn;b.disabled=!PY.banFn}
$('#pyBt').onclick=()=>{if(PY.banFn)PY.banFn()};
function pyBanPos(){const r=mwEl.getBoundingClientRect();pyB.style.bottom=Math.max(8,innerHeight-r.top+8)+'px'}
/* ---- 1. dance challenge ---- */
const pyChBtn=document.createElement('button');pyChBtn.type='button';pyChBtn.className='b bkN';pyChBtn.id='mwChal';pyChBtn.textContent='Challenge';pyChBtn.hidden=true;
const pyCgBtn=document.createElement('button');pyCgBtn.type='button';pyCgBtn.className='b bkN';pyCgBtn.id='mwCong';pyCgBtn.textContent='Conga';pyCgBtn.hidden=true;pyCgBtn.setAttribute('aria-pressed','false');
$('#mwCheer').before(pyChBtn,pyCgBtn);
function pyReady(){return SR.on&&SR.peers.size>0}
function pyChBegin(mv,r,lead,leadNick){PY.ch={on:true,r,mv,end:T+9,lead,copied:new Set(),did:false,rounds:(PY.ch&&PY.ch.lead===lead?PY.ch.rounds:0)+1};pyChBan(leadNick?leadNick+' calls: '+PY_MV[mv]+'!':'Copy the '+PY_MV[mv]+'!');tag('Dance challenge: copy the '+PY_MV[mv]+'!')}
function pyChBan(prefix){const c=PY.ch;pyBan((prefix||'Copy the '+PY_MV[c.mv]+'!')+(PY.combo>1?'  Combo x'+PY.combo:''),c.did?'Copied!':'Copy!',c.did?null:pyCopy)}
function pyCopy(){const c=PY.ch;if(!c||!c.on||c.did)return;c.did=true;c.copied.add(SR.me.id);pyOut({k:'copy',r:c.r});hopSmall();setPose(PY_MV[c.mv]==='Twirl'?'cheerUp':'cheer',1.2);flash('excited',1.4);if(PY_MV[c.mv]==='Twirl')MW.spin=T;spawnBurst('sparkle',new THREE.Vector3(S.x,1.3,S.z),0xFFE14A,{n:10,size:.25});pyChBan()}
function pyChalStart(){if(!pyReady()){tag('Waiting for a friend to join');return}if(PY.ch&&PY.ch.on){tag('A challenge is already on');return}const mv=Math.floor(Math.random()*PY_MV.length),r=1+Math.floor(Math.random()*99);pyOut({k:'chal',v:mv,r});pyChBegin(mv,r,SR.me.id,'');PY.ch.mine=true;PY.ch.rounds=1}
pyChBtn.onclick=pyChalStart;
SR_X.recv.chal=(m,p,mt)=>{if(mt||(PY.ch&&PY.ch.on))return;pyChBegin(m.v,m.r,m.id,p.nick);if(PY.ch.rounds<2)PY.ch.rounds=1;p.cp={name:DM_NAMES[m.v]||'shuffle',until:T+2.2}};
SR_X.recv.copy=(m,p,mt)=>{const c=PY.ch;if(!c||!c.on||m.r!==c.r)return;c.copied.add(m.id);if(!mt)p.cp={name:DM_NAMES[c.mv]||'shuffle',until:T+1.8};pyChBan()};
function pyChEnd(){const c=PY.ch;c.on=false;const players=SR.peers.size+1,n=c.copied.size,ok=n>=2&&n>=Math.ceil(players/2);
 if(ok){PY.combo++;PY.best=Math.max(PY.best,PY.combo);mwLaunch(MW.songs[MW.song].cols);if(PY.combo>=2)mwCheerNow();pyBan('Nice! '+n+' of '+players+' copied  ·  Combo x'+PY.combo,'',null,2.8);
  if(PY.combo===3&&payOnce('rc1',1))tag('Combo x3! +1 stardust');if(PY.combo===6&&payOnce('rc2',2))tag('Combo x6! +2 stardust')}
 else{PY.combo=0;pyBan('Good try! '+n+' of '+players+' copied. Next move coming...','',null,2.8)}
 if(c.mine&&c.rounds<5&&SR.on)setTimeout(()=>{if(SR.on&&MW.in&&pyReady()&&!(PY.ch&&PY.ch.on)){const mv=Math.floor(Math.random()*PY_MV.length),r=1+Math.floor(Math.random()*99);pyOut({k:'chal',v:mv,r});const rd=c.rounds;pyChBegin(mv,r,SR.me.id,'');PY.ch.mine=true;PY.ch.rounds=rd+1}},3000);
 else if(c.mine)setTimeout(()=>{pyBan('Challenge over. Best combo x'+PY.best,'',null,3.5)},3000)}
/* ---- 2. conga line and the dance circle ---- */
function pyTail(id){let cur=id,g=0;while(g++<10){let nx=null;SR.peers.forEach(q=>{if(q.cg===cur&&q.id!==cur)nx=q.id});if(nx===null)break;cur=nx}return cur}
function pyChain(){let n=0;SR.peers.forEach(q=>{if(q.cg!==undefined)n++});if(PY.cg)n++;return n}
function pyCgStart(){if(!pyReady()){tag('Waiting for a friend to join');return}if(PY.cg){pyCgLeave();return}PY.cg={lead:true,f:'',dance:!MW.dance};if(!MW.dance)mwDanceSet(true);pyOut({k:'cg',to:''});tag('Conga! Walk around and friends can tap you to join');pyCgBtn.setAttribute('aria-pressed','true');pyCgBtn.textContent='Conga: on'}
function pyCgJoin(p){if(!p||!SR.peers.has(p.id))return;if(PY.cg)pyCgLeave();const t=pyTail(p.id);PY.cg={lead:false,f:t,dance:!MW.dance};if(!MW.dance)mwDanceSet(true);pyOut({k:'cg',to:t});tag('You joined the conga!');pyCgBtn.setAttribute('aria-pressed','true');pyCgBtn.textContent='Conga: on'}
function pyCgLeave(){if(!PY.cg)return;const d=PY.cg.dance;PY.cg=null;pyOut({k:'cgx'});if(d)mwDanceSet(false);pyCgBtn.setAttribute('aria-pressed','false');pyCgBtn.textContent='Conga'}
pyCgBtn.onclick=pyCgStart;
SR_X.recv.cg=(m,p,mt)=>{p.cg=m.to;if(!mt)tag(p.nick+(m.to===''?' started a conga! Tap them to join':' joined the conga'))};
SR_X.recv.cgx=(m,p)=>{p.cg=undefined};
SR_X.recv.circle=(m,p)=>{p.circ=m.v;if(!m.v)p.ringOn=false};
/* a "Join conga" button in the friend sheet */
const _srOpenPY=srOpen;srOpen=function(p){_srOpenPY(p);if(p&&p.cg!==undefined){const b=document.createElement('button');b.type='button';b.className='b';b.textContent='Join conga';b.onclick=()=>{srClose();pyCgJoin(p)};$('#srB').appendChild(b)}};
/* ---- 3. group photo and the song vote ---- */
const _mwPhotoPY=mwPhoto;mwPhoto=function(){if(!(SR.on&&SR.peers.size>0)){_mwPhotoPY();return}const _cs=mwCamSet;mwCamSet=function(m){_cs(m==='close'?'wide':m)};try{_mwPhotoPY()}finally{mwCamSet=_cs}if(MW.shooting){const n=SR.peers.size;MW.who=n+' friend'+(n>1?'s':'');tag('Group photo! Everyone in the room is in it');if(payOnce('rp1',1))setTimeout(()=>tag('First group photo! +1 stardust'),2000)}};
$('#mwPhoto').onclick=mwPhoto;
let pyApply=false;const _mwSongPY=mwSong;mwSong=function(i,tap){if(tap===true&&!pyApply&&pyReady()&&MW.in&&MW.songs[i]){pyVoteMine(i);return}return _mwSongPY.apply(this,arguments)};
function pyVoteMine(i){PY.vote.set(SR.me.id,{s:i,t:T});pyOut({k:'vote',v:i});tag('You voted for '+MW.songs[i].n);pyTally()}
SR_X.recv.vote=(m,p,mt)=>{if(!MW.songs[m.v])return;PY.vote.set(m.id,{s:m.v,t:T});if(!mt)tag(p.nick+' voted for '+MW.songs[m.v].n);pyTally()};
function pyTally(){const now=T;PY.vote.forEach((v,k)=>{if(now-v.t>40||(k!==SR.me.id&&!SR.peers.has(k)))PY.vote.delete(k)});const cnt={};PY.vote.forEach(v=>{cnt[v.s]=(cnt[v.s]||0)+1});const q=Math.floor((SR.peers.size+1)/2)+1;PY.cnt=cnt;PY.q=q;
 for(const s in cnt){if(cnt[s]>=q){PY.vote.clear();PY.cnt={};pyApply=true;try{mwSong(+s,true)}finally{pyApply=false}tag('The room picked: '+MW.songs[+s].n);return}}
 pyBadges()}
function pyBadges(){const el=$('#mwSongs');if(!el)return;el.querySelectorAll('.bkN').forEach(b=>{const n=(PY.cnt||{})[b.dataset.s];if(n)b.setAttribute('data-v',n+'/'+PY.q);else b.removeAttribute('data-v')})}
/* ---- 4. star showers ---- */
function pyRng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PY_WIN=50000,PY_SPAN=26;
function pyStarsNow(){const now=Date.now()+(PY.off||0),idx=Math.floor(now/PY_WIN),ph=(now%PY_WIN)/1000;if((idx*2654435761>>>0)%2!==0||ph>PY_SPAN)return{idx,active:false,ph,list:[]};
 const rnd=pyRng(idx*7919+13),list=[];for(let k=0;k<12;k++){const a=rnd()*PI*2,r=1.8+rnd()*5.2,f=srFit(Math.cos(a)*r,-1+Math.sin(a)*r),born=k*1.6;list.push({k,x:f[0],z:f[1],born,age:ph-born,alive:ph>=born&&ph<born+9})}return{idx,active:true,ph,list}}
const pySt=[];for(let i=0;i<12;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('star'),transparent:true,depthWrite:false,color:0xFFE14A}));sp.scale.set(.9,.9,1);sp.visible=false;MG.add(sp);pySt.push(sp)}
SR_X.recv.star=(m,p,mt)=>{if(m.r!==PY.st.idx%100||PY.st.caught.has(m.v))return;PY.st.caught.set(m.v,m.id);pyStarFx(m.v)};
function pyStarFx(k){const s=pyStarsNow().list[k];if(!s)return;spawnBurst('star',new THREE.Vector3(MX+s.x,1,s.z),0xFFE14A,{n:12,size:.3})}
function pyGoal(){return Math.min(8,2+(SR.peers.size+1))}
function pyStarStep(){if(!MW.in||!SR.on){pySt.forEach(s=>s.visible=false);return}const S0=pyStarsNow();
 if(S0.idx!==PY.st.idx){const old=PY.st;if(old.idx>=0&&old.told){pyStarEnd(old)}PY.st={idx:S0.idx,caught:new Map(),told:false,pay:0,end:false}}
 const st=PY.st;
 if(!S0.active){pySt.forEach(s=>s.visible=false);if(st.told&&!st.end){st.end=true;pyStarEnd(st)}return}
 if(!st.told&&S0.ph<PY_SPAN&&SR.peers.size>0){st.told=true;tag('Star shower! Catch the falling stars together');pyBan('Star shower! 0 / '+pyGoal()+' caught','',null,PY_SPAN)}
 if(!st.told){pySt.forEach(s=>s.visible=false);return}
 const mx=S.x-MX,mz=S.z;S0.list.forEach(s=>{const sp=pySt[s.k],c=st.caught.has(s.k);sp.visible=s.alive&&!c;if(!sp.visible)return;sp.position.set(s.x,1.1+Math.sin(T*3+s.k)*.15+Math.max(0,(.6-s.age)*3),s.z);sp.material.opacity=Math.min(1,(9-s.age)*.6);sp.material.rotation=T*.8;
  if(Math.hypot(mx-s.x,mz-s.z)<1.15){st.caught.set(s.k,SR.me.id);pyOut({k:'star',v:s.k,r:st.idx%100});pyStarFx(s.k);hopSmall();flash('excited',1);kick(.3)}});
 if(!st.end){PY.ban='Star shower! '+st.caught.size+' / '+pyGoal()+' caught';PY.banBtn='';PY.banFn=null;PY.banT=0}}
function pyStarEnd(st){const goal=pyGoal(),n=st.caught.size;if(n>=goal){mwLaunch(MW.songs[MW.song].cols);setTimeout(()=>mwLaunch(MW.songs[MW.song].cols),400);mwCheerNow();let extra='';if(payOnce('rs1',1))extra=' +1 stardust';else if(PY.goalPaid<3&&typeof award==='function'){PY.goalPaid++;award(1);extra=' +1 stardust'}pyBan('Room goal reached! '+n+' stars caught.'+extra,'',null,4)}else if(n>0)pyBan('Nice! '+n+' stars caught. Next shower soon!','',null,3.5)}
/* ---- the shared dance circle: friends who turn Circle on stand in an outer ring ---- */
function pyRingStep(dt){const ring=[...SR.peers.values()].filter(p=>p.circ);if(!ring.length)return;if(MW.circ)ring.push({me:true,id:SR.me.id});
 ring.sort((a,b)=>a.id<b.id?-1:1);const N=ring.length,a0=MW.circA+PI/N;ring.forEach((p,i)=>{const a=a0+i/N*PI*2,f=srFit(Math.cos(a)*4.1,-1.3+Math.sin(a)*4.1);if(p.me){if(T>PY.nextHop&&MW.circ){PY.nextHop=T+.5;hopTo(MX+f[0],f[1],{keep:true})}}else{p.tx=f[0];p.tz=f[1];p.mv=T+.7;p.ringOn=true}})}
/* ---- every frame ---- */
const _sanPY=santaStep;santaStep=function(dt){_sanPY(dt);pyStep(dt)};
function pyStep(dt){const vis=MW.in&&SR.on;pyChBtn.hidden=pyCgBtn.hidden=!vis||SR.peers.size===0;
 if(!vis){if(PY.cg)PY.cg=null;PY.ch=null;PY.ban='';pyB.hidden=true;pySt.forEach(s=>s.visible=false);PY.vote.clear();return}
 if(T>PY.vt){PY.vt=T+.4;pyBanPos();if(PY.banT&&T>PY.banT){PY.ban='';PY.banT=0}pyShow();pyTally()}
 const c=PY.ch;if(c&&c.on&&T>c.end)pyChEnd();
 pyStarStep();
 /* conga: follow the Lumi in front */
 if(PY.cg){if(!PY.cg.lead){const f=SR.peers.get(PY.cg.f);if(!f||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight){if(!f)tag('Your conga line ended');pyCgLeave()}else if(T>PY.cgBy){PY.cgBy=T+.35;const rx=f.x-Math.sin(f.yaw)*1.3,rz=f.z-Math.cos(f.yaw)*1.3,d=Math.hypot(rx-(S.x-MX),rz-S.z);if(d>.8){const q=srFit(rx,rz);hopTo(MX+q[0],q[1],{keep:true})}}}
  const n=pyChain();if(n>=3&&payOnce('rg1',1))tag('Conga of '+n+'! +1 stardust');if(n>=5&&payOnce('rg2',2))tag('Conga of '+n+'! +2 stardust');
  if(T>PY.cgT){PY.cgT=T+1;const nn=n;pyCgBtn.textContent='Conga: '+nn}}
 pyRingStep(dt);
 /* friends copying a move: show it */
 SR.peers.forEach(p=>{if(p.cp&&T<p.cp.until&&!RM){dmApply(p.ch.g,p.ch.hands,0,dmEval(p.cp.name,MW.q,T),1,{y:0});p.ch.g.scale.multiplyScalar(.9);p.cpOn=true}else if(p.cpOn){p.cpOn=false;p.ch.g.rotation.x=0}})}
PY.cgT=0;
/* robots take part too (they live in rooms.js; these hooks give them manners) */
SR_X.botSend=(tr,bots,m,me)=>{if(m.t!=='act')return;const live=()=>bots.filter(b=>b.in);const say=(b,msg,d)=>setTimeout(()=>{if(b.in)tr.emit(Object.assign({t:'act',id:b.id},msg))},d);
 if(m.k==='chal'){live().forEach(b=>{if(Math.random()<.85)say(b,{k:'copy',r:m.r},700+Math.random()*4500)})}
 else if(m.k==='vote'){live().forEach(b=>{if(Math.random()<.65)say(b,{k:'vote',v:m.v},600+Math.random()*3000)})}
 else if(m.k==='cg'&&m.to===''){const L=live().filter(b=>!b.cgF&&!b.cgL).slice(0,4);L.forEach((b,i)=>{b.cgMine=1;b.cgF=i===0?'me':L[i-1].id;b.hold=T+999;say(b,{k:'cg',to:b.cgF==='me'?SR.me.id:b.cgF},900+i*900)})}
 else if(m.k==='cgx'){live().forEach(b=>{if(b.cgMine){b.cgMine=0;b.cgF=null;b.hold=0;tr.emit({t:'act',id:b.id,k:'cgx'})}})}
 else if(m.k==='circle'&&m.v){live().slice(0,3).forEach((b,i)=>say(b,{k:'circle',v:1},800+i*700));setTimeout(()=>{if(tr.onmsg)live().slice(0,3).forEach(b=>{if(b.in)tr.emit({t:'act',id:b.id,k:'circle',v:0})})},20000)}};
let pyBt=0,pyBotCh=0;
SR_X.botTick=(tr,bots,t,me,dt)=>{const live=bots.filter(b=>b.in);if(!live.length||!MW.in)return;
 /* conga followers walk behind the one in front */
 live.forEach(b=>{if(b.cgF&&b.cgL!==1){const tgt=b.cgF==='me'?{x:me.x,z:me.z,h:me.h||0}:bots.find(q=>q.id===b.cgF&&q.in);if(!tgt){b.cgF=null;b.hold=0;return}
   const hx=b.cgF==='me'?me.h:tgt.h,rx=tgt.x-Math.sin(hx||0)*1.3,rz=tgt.z-Math.cos(hx||0)*1.3;if(Math.hypot(rx-b.x,rz-b.z)>.9&&t>(b.cgT||0)){b.cgT=t+.4;const f=srFit(rx,rz);b.tx=f[0];b.tz=f[1];b.st='walk'}}});
 /* remember which way people are heading */
 live.forEach(b=>{if(b.px===undefined){b.px=b.x;b.pz=b.z;b.h=0}if(Math.hypot(b.x-b.px,b.z-b.pz)>.15){b.h=Math.atan2(b.x-b.px,b.z-b.pz);b.px=b.x;b.pz=b.z}});
 if(me.px===undefined){me.px=me.x;me.pz=me.z;me.h=0}if(Math.hypot(me.x-me.px,me.z-me.pz)>.15){me.h=Math.atan2(me.x-me.px,me.z-me.pz);me.px=me.x;me.pz=me.z}
 /* a bot sometimes starts a challenge or a conga of its own, so a lone tester sees the invitations */
 if(t>pyBotCh){pyBotCh=t+(pyBotCh?55:14);const b=live[0];if(b&&!(PY.ch&&PY.ch.on)&&!PY.cg){if(Math.random()<.5){const mv=Math.floor(Math.random()*PY_MV.length),r=1+Math.floor(Math.random()*99);tr.emit({t:'act',id:b.id,k:'chal',v:mv,r});live.forEach(q=>{if(Math.random()<.8)setTimeout(()=>{if(q.in)tr.emit({t:'act',id:q.id,k:'copy',r})},900+Math.random()*4500)})}
   else if(live.length>=3&&!live.some(q=>q.cgF||q.cgL)){b.cgL=1;b.hold=t+22;b.cga=0;tr.emit({t:'act',id:b.id,k:'cg',to:''});[live[1],live[2]].forEach((q,i)=>{q.cgF=i===0?b.id:live[1].id;q.hold=t+22;setTimeout(()=>{if(q.in)tr.emit({t:'act',id:q.id,k:'cg',to:q.cgF})},900+i*900)});setTimeout(()=>{[b,live[1],live[2]].forEach(q=>{if(q&&q.in&&!q.cgMine){q.cgL=0;q.cgF=null;q.hold=0;tr.emit({t:'act',id:q.id,k:'cgx'})}})},22000)}}}
 /* conga leader bot walks a slow circle */
 live.forEach(b=>{if(b.cgL===1&&t>(b.cgT||0)){b.cgT=t+.4;b.cga=(b.cga||0)+.35;const f=srFit(Math.cos(b.cga)*5,-1+Math.sin(b.cga)*5);b.tx=f[0];b.tz=f[1];b.st='walk'}});
 /* star showers: robots run after the stars too */
 const sn=pyStarsNow();if(sn.active&&t>pyBt){pyBt=t+.6;live.forEach((b,i)=>{if(b.cgF||b.cgL)return;const open=sn.list.filter(s=>s.alive&&!PY.st.caught.has(s.k));if(!open.length)return;const s=open[(i+Math.floor(t))%open.length];if(Math.hypot(b.x-s.x,b.z-s.z)<.9){tr.emit({t:'act',id:b.id,k:'star',v:s.k,r:sn.idx%100})}else if(b.st!=='walk'||Math.random()<.4){b.tx=s.x;b.tz=s.z;b.st='walk';b.hold=t+1.5}})}
};
window.partyDebug={ch:()=>PY.ch,startChal:pyChalStart,conga:pyCgStart,stars:pyStarsNow,vote:pyVoteMine,state:()=>({combo:PY.combo,cg:PY.cg,cnt:PY.cnt,st:{idx:PY.st.idx,caught:PY.st.caught.size,told:PY.st.told}}),
 forceStars:()=>{PY.off=0;for(let k=0;k<4;k++){const idx=Math.floor(Date.now()/PY_WIN)+k;if(pyStarsNow.call(null)&&((idx*2654435761>>>0)%2===0)){PY.off=idx*PY_WIN+1000-Date.now();return'shower window '+idx}}}};
