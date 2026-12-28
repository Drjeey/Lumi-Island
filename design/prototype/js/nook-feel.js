/* ================= Lumi's Nook: moods you can see, and what she does about the room =================
   Builds on the mind in nook-mind.js. Three things: what happens to her changes how she feels, how she feels shows
   in how she stands, and now and then she does something that fits the room (dusk, scattered books, music).
   One rule above all: the player comes first. Nothing starts while you are doing something, and any tap or key
   takes back whatever she started on her own. */
const NFL={cd:{},going:false,once:{},last:'',word:'',light:'',greet:0,wasIn:false,face:0,hop:0,quiet:0,touch:-99,down:false};
const nflReady=id=>T>=(NFL.cd[id]||0),nflWait=(id,s)=>{NFL.cd[id]=T+s};
const nflDark=()=>['night','moonlight'].includes(nlName());
/* nothing of hers is going on, and nothing of yours either */
const nflIdle=()=>NK.in&&!NK.busy&&!S.asleep&&!S.path.length&&!S.hop&&!NKA.act&&!nkaTray()&&!NTH.on&&!NTH.cuddle&&!NTY.held;
const nflFree=()=>nflIdle()&&!NKA.menu&&!NTY.down&&!S.menu&&!NFL.down&&!NL.focus&&T-S.lastInput>6;

/* --- the player comes first --- */
function nflYield(){if(NFL.going){NFL.going=false;NKA.next++;S.path=[];S.onArrive=null}if(NKA.act&&NKA.act.auto)nkaStop()}
window.addEventListener('pointerdown',()=>{if(!NK.in)return;NFL.down=true;S.lastInput=T;nflYield()},true);
['pointerup','pointercancel','blur'].forEach(n=>window.addEventListener(n,()=>{NFL.down=false},true));
window.addEventListener('keydown',()=>{if(!NK.in)return;S.lastInput=T;nflYield()},true);
{const whim=nmWhim;nmWhim=function(){if(!nflFree()){NK.nextWhim=T+4;return}whim()}}

/* --- what happens to her --- */
function nflAdd(e){for(const k in e)NM[k]=clamp(NM[k]+e[k],0,1);nmMood()}
const NFL_DOES=[[/^bed\.(lie|nap)$/,{energy:.25,drow:-.4,calm:.1}],[/^bed\.bounce$/,{joy:.12,energy:-.08,play:-.2}],[/^bed\.(hide|bunny)$/,{calm:.1,aff:.08}],
 [/\.(dance|wear)$|^speaker\.play$/,{joy:.14,energy:-.1,play:-.15}],[/^(tank|window|seat)\./,{calm:.16}],[/^(pc|note|books|drawer|desk)\.|\.under$/,{curio:.14}],[/^fridge\./,{energy:.12}],
 [/\.(kick|bowl|flop|roll)$/,{joy:.1,play:-.3}],[/^plant\.chat$|^mirror\./,{joy:.05,aff:.05}]];
{const go=nkaDo;nkaDo=function(id,act,auto){if(!auto){NFL.going=false;if(id in NTY.by||/^(pile|tower|toys)$/.test(id))NFL.touch=T}
  const key=id+'.'+act,e=NFL_DOES.find(q=>q[0].test(key));if(e&&NK.in&&!NK.busy)nflAdd(e[1]);return go(id,act,auto)}}
{const release=ntyRelease;ntyRelease=function(x){const t=NTY.held;release(x);if(t){NFL.touch=T;if(x&&nflReady('threw')){nflWait('threw',6);nflAdd({joy:.06,play:-.12,energy:.03})}}}}
/* the hour counts too: she winds down at night and is brisk in the morning */
{const drift=nmDrift;nmDrift=function(dt){drift(dt);const h=nlName();if(nflDark())NM.energy+=(.12-NM.energy)*Math.min(1,dt*.03);else if(h==='morning')NM.energy+=(.82-NM.energy)*Math.min(1,dt*.012);nmMood()}}

/* --- walking somewhere of her own accord --- */
function nflWalk(x,z,then){const go=++NKA.next;NFL.going=true;const run=()=>{if(go!==NKA.next||!NK.in)return;NFL.going=false;then()};
 if(Math.hypot(S.x-x,S.z-z)<.3)run();else goFor('nook',x,z,run)}
const nflUse=(id,act)=>{NFL.going=true;nkaDo(id,act,true)};

/* --- things she does about the room; each rests for a while afterwards --- */
const nflAway=t=>Math.hypot(t.x-t.home[0],t.z-t.home[2]);
/* only books and blocks: cushions and the ball stay where you put them */
const nflMess=()=>NTY.list.find(t=>/^(book|cube)/.test(t.id)&&t.asleep&&!t.fly&&nflAway(t)>.6&&NTY.list.every(q=>q.id.slice(0,4)!==t.id.slice(0,4)||q.home[1]>=t.home[1]||nflAway(q)<.1&&q.stack));
function nflDo(id,w,rest,run){NM_W.push({id,w:()=>nflReady(id)?w():0,a:()=>{nflWait(id,rest);NFL.last=id;run()}})}
nflDo('lamp',()=>nflDark()&&!NFL.once.lamp&&!NL.lamp&&!SV.nka.dl?4:0,60,()=>{NFL.once.lamp=1;nkSay('Getting dark. Little light!');nflUse('lamp','switch')});
nflDo('curtain',()=>nlName()==='morning'&&SV.nka.c&&!NFL.once.curtain?4:0,60,()=>{NFL.once.curtain=1;nkSay('Morning! Curtains!');nflUse('window','curtain')});
nflDo('tidy',()=>T-NFL.touch>45&&nflMess()?3:0,25,()=>{const t=nflMess(),d=Math.hypot(t.x,t.z)||1,k=Math.max(0,d-1)/d;nkSay(t.id[0]==='b'?'That book goes over there.':'One block, back home.');
 nflWalk(NKX+t.x*k,t.z*k,()=>{if(!t.asleep||T-NFL.touch<10)return;setPose('reach',1);flash('determined',1.4);hopSmall();ntyHome(t);tone(500,760,.14,'sine',.04)})});
nflDo('invite',()=>T-NFL.touch>40&&NM.play>.45&&NTY.by.beach.asleep?NM.play*3:0,150,()=>{const b=NTY.by.beach;
 nflWalk(NKX+b.x,b.z-.9,()=>{ntyShove(b,(0-b.x)*.35,2.6,(3.4-b.z)*.6);kick(.5);setPose('wave',1.8);flash('excited',2);nkSay('Throw it back?',3)})});
nflDo('song',()=>ND.music?3:0,18,()=>{setPose('cheer',1.6);flash('excited',2.2);hopSmall();nkSay(nmPick(['This is my song!','La la la!','Dum di dum.']));nkaAbove(1.4,'sparkle',0xC9B6F0,4)});
nflDo('doze',()=>NM.energy<.34?3:0,180,()=>{nkSay('Just a little lie down.');nflUse('bed','lie')});
nflDo('stars',()=>nflDark()&&!SV.nka.c?1.2:0,240,()=>{nkSay('Are the stars out?');nflUse('window','gaze')});
nflDo('missyou',()=>T-S.lastInput>75?1.5+NM.aff:0,420,()=>{setPose('wave',1.6);flash('touched',2.4);nkBabble('aww');nkSay("I'm here if you want me.",3)});

/* the older "peek" whim walked to a corner and then opened its tray over you: now she only goes and looks */
{const q=NM_W.find(w=>w.id==='peek');if(q)q.a=()=>{const c=nmPick(NK_ST),o=NK.stations[c.id];if(o)nflWalk(NKX+o.sx,o.sz,()=>{flash('curious',2.2);nkSay(nmPick(['Hm?','Just looking.','Ooh?']))})}}

/* --- how it shows while she stands about --- */
const NFL_WORD={happy:'happy',sleepy:'sleepy',huffy:'a bit huffy',excited:'excited',affectionate:'cuddly',playful:'playful',curious:'curious',calm:'calm'};
const NFL_FACE={sleepy:'sleepy',huffy:'grumpy',excited:'excited',affectionate:'touched',playful:'wink',curious:'curious',calm:'calm',happy:'happy'};
const nflEl=document.createElement('small');nflEl.id='nkMood';nflEl.style.cssText='display:block;font-weight:400;font-size:12px;opacity:.7';$('#nkT').appendChild(nflEl);
function nflShow(){const w=NFL_WORD[NM.mood]||'happy';if(w===NFL.word)return;NFL.word=w;nflEl.textContent='Lumi feels '+w}
function nflCarry(){const m=NM.mood,fast=NTY.list.find(t=>t.g.visible&&!t.asleep&&!t.fly&&Math.hypot(t.vx,t.vz)>2.5);
 /* she watches anything that flies past */
 if(fast){yawG.rotation.y=ntyFace(fast);return}
 if(T>NFL.face&&T>S.moodUntilNook){NFL.face=T+9+Math.random()*7;if(m!=='happy'&&m!=='huffy')flash(NFL_FACE[m],2.2)}
 if(RM)return;
 if(m==='sleepy'){tiltG.rotation.x+=.11+.06*Math.sin(T*.9);tiltG.rotation.z+=.05*Math.sin(T*.6)}
 else if(m==='excited'||m==='playful'){const k=(T%3.4)/.9;if(k<1)hopG.position.y+=Math.abs(Math.sin(k*PI*2))*.14}
 else if(m==='curious'){tiltG.rotation.z+=.16*Math.sin(T*.7);yawG.rotation.y+=.35*Math.sin(T*.43)}
 else if(m==='affectionate'){tiltG.rotation.x-=.06;tiltG.rotation.z+=.09*Math.sin(T*1.4)}
 else if(m==='huffy')yawG.rotation.y+=2.3;
 else if(m==='calm')tiltG.rotation.z+=.05*Math.sin(T*.5)}
S.moodUntilNook=0;
{const say=nkSay;nkSay=function(t,d){if(t)S.moodUntilNook=T+4;say(t,d)}}

/* --- per frame --- */
const _santaNFL=santaStep;santaStep=function(dt){_santaNFL(dt);
 if(!NK.in){NFL.wasIn=false;NFL.going=false;return}
 if(!NFL.wasIn){NFL.wasIn=true;NFL.light=nlName();NFL.greet=T+3.5;NFL.once={};NFL.touch=T}
 if(NFL.going&&(!S.path.length&&!S.hop))NFL.going=false;
 nflShow();
 if(NFL.greet&&T>NFL.greet){NFL.greet=0;const h=nlName();if(nflIdle()&&(h==='morning'||nflDark())){flash(h==='morning'?'happy':'sleepy',2.4);setPose('wave',1.4);nkSay(h==='morning'?'Good morning!':'Still up? Hello.')}}
 const light=nlName();if(light!==NFL.light){NFL.light=light;if(nflIdle()&&nflReady('light')){nflWait('light',6);const dark=nflDark();flash(dark?'sleepy':'awe',2);nkSay(dark?'Ooh, night time.':light==='focus'?'Shh. Quiet time.':'So bright!')}}
 if(nflIdle())nflCarry()};
window.nflDebug={NFL,free:nflFree,idle:nflIdle,mess:nflMess,whim:id=>{const w=NM_W.find(q=>q.id===id);if(w)w.a();return!!w},weights:()=>NM_W.map(q=>[q.id,+q.w().toFixed(2)])};
