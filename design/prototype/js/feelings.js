/* ================= F1: Feelings and ways to look around =================
   More of Lumi's faces from the desktop app (wink, giggle, sad, dizzy, proud, grumpy, nervous, sleepy, love, awe, curious...),
   picked from a "Feelings" chip. The same panel has "Look" camera angles and a "Wander" mode where Lumi strolls the island by
   herself while you watch. All optional; nothing can fail. */
D.wk=0;P.wk=0;
Object.assign(EXPR,{wink:{wk:1,blush:.8,mouth:.22},giggle:{aw:1,blush:1,mouth:.5},sad:{open:.55,wide:.95,low:.05,mouth:.1,blush:0,away:1,ly:.6},dizzy:{away:1,wide:1.1,open:1.1,mouth:.3,blush:.5},proud:{aw:1,sr:0,blush:.7,mouth:.18},grumpy:{open:.42,wide:1.05,blush:0,mouth:.08,low:-.01},nervous:{wide:1.1,open:1.15,blush:.9,mouth:.15,away:1,lx:-.6,ly:.1},sleepy:{sr:1,aw:1,blush:.5,mouth:.3}});
const FEL=[{id:'happy',t:'Happy',s:'happy'},{id:'wink',t:'Wink',s:'wink'},{id:'giggle',t:'Giggle',s:'giggle'},{id:'love',t:'Love',s:'love'},{id:'excited',t:'Excited',s:'excited'},{id:'proud',t:'Proud',s:'proud'},{id:'awe',t:'Wow',s:'awe'},{id:'surprised',t:'Surprised',s:'surprised'},{id:'curious',t:'Curious',s:'curious'},{id:'thinking',t:'Thinking',s:'thinking'},{id:'sly',t:'Sly',s:'sly'},{id:'shy',t:'Shy',s:'shy'},{id:'nervous',t:'Nervous',s:'nervous'},{id:'spooked',t:'Spooked',s:'spooked'},{id:'sad',t:'Sad',s:'sad'},{id:'touched',t:'Touched',s:'touched'},{id:'grumpy',t:'Grumpy',s:'grumpy'},{id:'dizzy',t:'Dizzy',s:'dizzy'},{id:'sleepy',t:'Sleepy',s:'sleepy'},{id:'determined',t:'Determined',s:'determined'}];
const FEL_POSE={wink:'wave',giggle:'cheeks',love:'cheeks',excited:'cheer',proud:'cheer',surprised:'surprise',awe:'surprise',shy:'cheeks',touched:'cheeks'};
const feelSeen=new Set();
function feelDo(f){if(!f)return;if(S.asleep)wake();flash(f.s,3);const ps=FEL_POSE[f.id];if(ps)setPose(ps,2.2);kick(.5);if(f.id==='giggle'||f.id==='excited')try{sfx.giggle()}catch(e){}tag(f.t);feelSeen.add(f.id);feelRender()}
/* little animation for the moving faces */
function feelStep(){if(T<S.exprUntil){if(S.expr==='giggle')EXPR.giggle.mouth=.35+.25*Math.sin(T*22);else if(S.expr==='dizzy'){EXPR.dizzy.lx=Math.cos(T*7)*.8;EXPR.dizzy.ly=Math.sin(T*7)*.8}else if(S.expr==='nervous')EXPR.nervous.lx=Math.sin(T*3.2)*.6}}
/* wander: Lumi strolls by herself */
const WAN={on:false,next:0};
function wanStep(){if(!WAN.on||S.menu||S.sit||S.asleep||S.hop||S.path.length||T<WAN.next||S.loc==='concert'||S.loc==='books'||S.loc==='bridge'||(FS.mode&&FS.mode!=='idle'))return;
 if(T-S.lastInput<2.5)return;WAN.next=T+2.2+Math.random()*3;let x,z;for(let i=0;i<12;i++){const a=Math.random()*PI*2,r=1.2+Math.random()*(S.loc==='village'?VR-2.5:4.3);x=(S.loc==='village'?VX:0)+Math.cos(a)*r;z=Math.sin(a)*r;if(groundOK({x,z}))break}
 if(groundOK({x,z})){hopTo(x,z,{step:1.1,dur:.4,h:.5});if(Math.random()<.35){const f=FEL[Math.floor(Math.random()*FEL.length)];if(['happy','curious','giggle','proud','awe','thinking','sly','excited'].includes(f.id))flash(f.s,2)}}}
/* camera angles (they reuse the normal orbit controls, so dragging still works afterwards) */
const LOOKS=[{t:'Wide',f:()=>{CAM.tAz=0;CAM.tEl=.82;refit()}},{t:'Close-up',f:()=>{CAM.tAz=0;CAM.tEl=.62;CAM.tZ=.45}},{t:'From above',f:()=>{CAM.tAz=0;CAM.tEl=1.15;refit();CAM.tEl=1.15}},{t:'Left side',f:()=>{CAM.tAz=.6;CAM.tEl=.65;CAM.tZ=Math.max(.45,CAM.tZ*.9)}},{t:'Right side',f:()=>{CAM.tAz=-.6;CAM.tEl=.65;CAM.tZ=Math.max(.45,CAM.tZ*.9)}}];
function lookDo(l){if(S.loc==='concert'&&typeof MW!=='undefined'&&MW.in){const w=l.t==='Close-up'?'close':'wide';mwCamSet(w);if(w==='wide'){CAM.tZ=1.3;CAM.tAz=l.t==='Left side'?.6:l.t==='Right side'?-.6:0;CAM.tEl=l.t==='From above'?1.15:l.t==='Wide'?(MW.el0||.82):.65}tag('View: '+l.t);return}if(S.loc==='books'||(typeof BK!=='undefined'&&BK.in)){tag('Camera angles work on the islands');return}l.f();tag('View: '+l.t)}
/* chip and panel */
const feChip=document.createElement('button');feChip.type='button';feChip.id='feChip';feChip.textContent='Feelings';feChip.setAttribute('aria-label','Feelings, look angles and wander');document.body.appendChild(feChip);
const feEl=document.createElement('div');feEl.id='feP';feEl.hidden=true;feEl.setAttribute('role','dialog');feEl.setAttribute('aria-label','Feelings and ways to explore');
feEl.innerHTML='<div class="p"><h2>Feelings</h2><p class="note" id="feSum"></p><div class="feG" id="feG"></div><h3>Look around</h3><div class="feG" id="feL"></div><h3>Explore</h3><div class="feG"><button type="button" class="b" id="feW" aria-pressed="false">Wander: off</button></div><p class="note">Wander lets Lumi stroll the islands by herself while you watch (not in Music World). Tap the ground or press an arrow key to take over.</p><button type="button" class="b" id="feX">Close</button></div>';document.body.appendChild(feEl);
function feelRender(){$('#feSum').textContent='Tap a feeling and Lumi makes the face. '+feelSeen.size+' of '+FEL.length+' tried.';$('#feG').innerHTML=FEL.map((f,i)=>'<button type="button" class="b" data-i="'+i+'">'+f.t+(feelSeen.has(f.id)?' ✓':'')+'</button>').join('');$('#feG').querySelectorAll('button').forEach(b=>b.onclick=()=>feelDo(FEL[+b.dataset.i]))}
$('#feL').innerHTML=LOOKS.map((l,i)=>'<button type="button" class="b" data-i="'+i+'">'+l.t+'</button>').join('');$('#feL').querySelectorAll('button').forEach(b=>b.onclick=()=>lookDo(LOOKS[+b.dataset.i]));
function wanSet(on){WAN.on=on;WAN.next=T+.5;$('#feW').textContent='Wander: '+(on?'on':'off');$('#feW').setAttribute('aria-pressed',on?'true':'false');tag(on?'Lumi is wandering. Watch her explore':'Wander off')}
$('#feW').onclick=()=>wanSet(!WAN.on);
function feOpen(){if(typeof TOUR!=='undefined'&&TOUR.on){tag('Finish the tour first');return}if(typeof MW!=='undefined'&&MW.busy)return;feelRender();feEl.hidden=false;feEl.firstChild.scrollTop=0;$('#feX').focus({preventScroll:true})}
function feClose(){feEl.hidden=true;try{cv.focus({preventScroll:true})}catch(e){}}
feChip.onclick=feOpen;$('#feX').onclick=feClose;feEl.addEventListener('click',e=>{if(e.target===feEl)feClose()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!feEl.hidden){feClose();e.stopImmediatePropagation()}},true);
const _sanFeP=santaStep;santaStep=function(dt){_sanFeP(dt);feelStep();wanStep()};
window.feelDebug={open:feOpen,do:id=>feelDo(FEL.find(f=>f.id===id)),wander:wanSet,seen:()=>[...feelSeen],ids:()=>FEL.map(f=>f.id)};

let feVt2=0,feWas2=false;const _sanFeSheet=santaStep;santaStep=function(dt){_sanFeSheet(dt);if(!feEl.hidden){feWas2=true;if(T>feVt2){feVt2=T+.25;const sr=stage.getBoundingClientRect(),pr=feEl.firstChild.getBoundingClientRect();CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}}else if(feWas2){feWas2=false;if(typeof shift==='function')shift()}};
