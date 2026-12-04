/* ================= D1: Discover (a guided checklist of everything in the world) =================
   An "Explore" button (top right, under the minimap) opens a checklist of every place and thing to find, with
   how many are done. Each undone line has a "Take me" button that walks Lumi there (or opens the thing), and the
   next suggested stop gets a bobbing golden arrow in the world. Items tick themselves when the player does them
   (no manual ticking). First time on each line pays 1 stardust; finding all the main ones pays 10 more once.
   Nothing here can fail or block play: the panel is optional, and combat stops are marked as bonus. */
const DS=[
 {id:'hi',t:'Wave hello to Lumi',h:'Open the Menu and tap Wave, or tap Lumi',ok:()=>S.pose==='wave'&&T<S.poseUntil,go:()=>{wave()}},
 {id:'move',t:'Walk around the home island',h:'Tap the ground and Lumi walks there',ok:()=>typeof UX!=='undefined'&&!!UX.moved,go:()=>{goFor('home',-1.2,2.2,()=>{})}},
 {id:'star',t:'Catch a falling star at the pond',h:'Stars drop over the pond. Tap one for stardust',ok:()=>SV.caught>0,pos:{loc:'home',x:PX,z:PZ},go:()=>{goFor('home',PX,PZ+1.4,()=>{tag('Watch the sky: tap a falling star')})}},
 {id:'tour',t:'Take the guided tour',h:'Tap Tour at the bottom for a walk through what Lumi can do',ok:()=>TOUR.on,go:()=>{tourOpen()}},
 {id:'books',t:'Visit the Book World',h:'The glowing storybook on the home island',ok:()=>BK.in,pos:{loc:'home',x:BK_GATE.x,z:BK_GATE.z},go:()=>{goFor('home',BK_GATE.x+1.2,BK_GATE.z+1.4,bkGate)}},
 {id:'village',t:'Cross the bridge to the Frozen Village',h:'The snowy island to the right. Use the Frozen Village button',ok:()=>S.loc==='village',go:()=>{travel('village')}},
 {id:'workshop',t:"Open Santa's Workshop",h:'The cottage in the village. Wrap presents for stardust',ok:()=>WS.open,pos:{loc:'village',x:VX+WSP.x,z:WSP.z},go:()=>{wsGo()}},
 {id:'relight',t:'Relight a dim window',h:'Tap a dark window in the village houses',ok:()=>HOUSES.some(H=>H.lit),go:()=>{const H=HOUSES.find(h=>!h.lit);if(!H)return;const p=H.pane.getWorldPosition(new THREE.Vector3());goFor('village',p.x,p.z+.6,()=>relight(H))}},
 {id:'focus',t:'Try the Focus meadow',h:'Walk to the meadow and press Interact to start a focus session',ok:()=>FS.mode==='focus'||FS.mode==='break',pos:{loc:'home',x:MC.x,z:MC.z},go:()=>{goFor('home',MC.x,MC.z,()=>{tag('Press Interact to start a focus session')})}},
 {id:'music',t:'Join the concert in Music World',h:'The glowing speaker on the home island',ok:()=>MW.in,pos:{loc:'home',x:MW_GATE.x,z:MW_GATE.z},go:()=>{goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate)}},
 {id:'friends',t:'Meet 5 friends at the concert',h:'Tap the friends on the dance floor to say hi',ok:()=>MW.met.length>=5,go:()=>{MW.in?tag('Tap the friends on the dance floor'):goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate)}},
 {id:'circle',t:'Start a dance circle',h:'In Music World, tap Circle',ok:()=>MW.circ,go:()=>{MW.in?mwCircSet(true):goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate)}},
 {id:'photo',t:'Take a photo with a friend',h:'In Music World, tap Photo and pick a frame',ok:()=>!!SV.pd.mp1,go:()=>{MW.in?mwPhoto():goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate)}},
 {id:'jam',t:'Play Jam: tap on the beat',h:'In Music World, tap Jam. You cannot lose',ok:()=>!!SV.pd.mj1,go:()=>{MW.in?mwJamStart():goFor('home',MW_GATE.x-1.2,MW_GATE.z+1.4,mwGate)}},
 {id:'feel',t:'Try 5 feelings',h:'Tap Feelings (top right) and pick faces like Wink and Giggle',ok:()=>feelSeen.size>=5,go:()=>{feOpen()}},
 {id:'wander',t:'Watch Lumi wander',h:'In Feelings, turn Wander on and watch her explore',ok:()=>WAN.on,go:()=>{feOpen()}},
 {id:'readers',t:'Meet 3 readers in the Book World',h:'Walk up to the readers sitting around the library island',ok:()=>typeof BRS!=='undefined'&&BRS.met.length>=3,go:()=>{BK.in?tag('Walk up to a reader and say hi'):goFor('home',BK_GATE.x+1.2,BK_GATE.z+1.4,bkGate)}},
 {id:'lib',t:'Ask the librarian for a book',h:'In the Book World, tap Librarian and try the quick quiz',ok:()=>typeof BRS!=='undefined'&&!!BRS.quiz,go:()=>{BK.in?brOpen():goFor('home',BK_GATE.x+1.2,BK_GATE.z+1.4,bkGate)}},
 {id:'bookmarks',t:'Find 3 lost bookmarks',h:'In the Book World, look for small glints on the floor. Ask the librarian',ok:()=>typeof BRS!=='undefined'&&BRS.bm.length>=3,go:()=>{BK.in?tag('Look for small glints on the floor'):goFor('home',BK_GATE.x+1.2,BK_GATE.z+1.4,bkGate)}},
 {id:'avatar',t:'Make your own Lumi',h:'Menu, then My Lumi: pick a name, colour and accessory',ok:()=>typeof AV!=='undefined'&&!!AV.done,go:()=>{avOpen()}},
 {id:'santa',t:'Bonus: face Corrupted Santa',h:'A soft fight in the Frozen Village. Lumi cannot lose',bonus:1,ok:()=>SAN.active,go:()=>{tag('Look for the dark gift in the village')}},
 {id:'king',t:'Bonus: meet the Frost King',h:'A big moment in the Frozen Village',bonus:1,ok:()=>KING.active||KING.cine,go:()=>{tag('Look for the ice throne in the village')}}];
(function(){const r=RAW_SAVE.disc&&typeof RAW_SAVE.disc==='object'?RAW_SAVE.disc:{};SV.disc={};DS.forEach(d=>{if(r[d.id])SV.disc[d.id]=1});SV.dsSeen=!!RAW_SAVE.dsSeen})();
const dsMain=()=>DS.filter(d=>!d.bonus),dsDone=()=>DS.filter(d=>SV.disc[d.id]).length,dsMainDone=()=>dsMain().filter(d=>SV.disc[d.id]).length;
const dsNext=()=>dsMain().find(d=>!SV.disc[d.id])||DS.find(d=>!SV.disc[d.id])||null;
/* chip */
const dsChip=document.createElement('button');dsChip.type='button';dsChip.id='dsChip';dsChip.setAttribute('aria-label','Explore: everything to find');document.body.appendChild(dsChip);
/* panel */
const dsEl=document.createElement('div');dsEl.id='dsP';dsEl.hidden=true;dsEl.setAttribute('role','dialog');dsEl.setAttribute('aria-label','Discover Lumi Island');
dsEl.innerHTML='<div class="p"><h2>Discover Lumi Island</h2><p id="dsSum"></p><div class="dsBar"><i id="dsFill"></i></div><div id="dsList"></div><div class="dsRow"><button type="button" class="b" id="dsNextB">Take me to the next one</button><button type="button" class="b" id="dsX">Close</button></div></div>';document.body.appendChild(dsEl);
const dsEsc=s=>String(s).replace(/</g,'&lt;');
function dsRender(){const n=dsDone(),m=DS.length,nx=dsNext();dsChip.textContent='Explore '+dsMainDone()+'/'+dsMain().length;dsChip.classList.toggle('new',!SV.dsSeen);
 $('#dsSum').textContent=!nx?'You found everything. Wonderful!':dsMainDone()===dsMain().length?'You found everything on the list! Two optional bonus moments are left.':'Tap Take me and Lumi walks you there. Things tick themselves when you do them.';
 $('#dsFill').style.width=Math.round(n/m*100)+'%';
 $('#dsList').innerHTML=DS.map((d,i)=>{const done=!!SV.disc[d.id],isN=nx&&nx.id===d.id;return'<div class="dsR'+(done?' done':'')+(isN?' next':'')+'"><span class="dsK" aria-hidden="true">'+(done?'✓':(d.bonus?'★':'○'))+'</span><div><b>'+dsEsc(d.t)+'</b><small>'+(isN?'<em>Next up</em> · ':'')+dsEsc(d.h)+'</small></div>'+(done?'<span class="dsOk">Done</span>':'<button type="button" class="b" data-i="'+i+'">Take me</button>')+'</div>'}).join('');
 $('#dsList').querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>dsGo(DS[+b.dataset.i]));
 $('#dsNextB').hidden=!nx;$('#dsNextB').textContent=nx?'Next: '+nx.t:''}
function dsOpen(){if(typeof TOUR!=='undefined'&&TOUR.on){tag('Finish the tour first, then tap Explore');return}if(MW&&MW.busy)return;SV.dsSeen=true;save();dsRender();dsEl.hidden=false;dsEl.firstChild.scrollTop=0;$('#dsX').focus({preventScroll:true})}
function dsClose(){dsEl.hidden=true;try{cv.focus({preventScroll:true})}catch(e){}}
function dsGo(d){if(!d)return;dsClose();if(S.sit||FS.mode==='focus'||FS.mode==='break'){if(d.id!=='focus'){tag('Lumi is focusing right now');return}}if(KING.active||KING.cine||SAN.active){tag('Finish this moment first');return}d.go()}
dsChip.onclick=dsOpen;$('#dsX').onclick=dsClose;$('#dsNextB').onclick=()=>dsGo(dsNext());
dsEl.addEventListener('click',e=>{if(e.target===dsEl)dsClose()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!dsEl.hidden){dsClose();e.stopImmediatePropagation()}},true);
/* ticking, and a short note when something new is found */
let dsT=0;
function dsCheck(){let found=null;DS.forEach((d,i)=>{if(SV.disc[d.id])return;let ok=false;try{ok=!!d.ok()}catch(e){}if(ok){SV.disc[d.id]=1;found=d;payOnce('ds'+(i+1),1)}});
 if(found){save();dsChip.classList.add('pop');setTimeout(()=>dsChip.classList.remove('pop'),1600);const n=dsMainDone(),tot=dsMain().length;
  tag('Discovered: '+found.t+' ('+n+'/'+tot+')');
  if(n===tot&&payOnce('ds99',10))setTimeout(()=>tag('You found everything! +10 stardust'),2600);
  else{const nx=dsNext();if(nx)setTimeout(()=>{if(dsEl.hidden)tag('Next: '+nx.t+'. Tap Explore for a guide')},2800)}
  dsRender()}}
/* the golden arrow over the next stop */
const dsArrow=new THREE.Group();{const c=new THREE.Mesh(new THREE.ConeGeometry(.28,.6,12),new THREE.MeshBasicMaterial({color:0xFFD84A,transparent:true,opacity:.95,depthTest:false}));c.rotation.x=PI;c.renderOrder=20;dsArrow.add(c);const g=spk(0xFFE9A0,2.2);g.position.y=.1;dsArrow.add(g)}dsArrow.visible=false;scene.add(dsArrow);
const _sanDs=santaStep;santaStep=function(dt){_sanDs(dt);dsStep(dt)};
function dsStep(dt){const t=T;
 if(t>dsT){dsT=t+.6;dsCheck();
}
 const nx=dsNext(),p=nx&&nx.pos;
 if(p&&p.loc===S.loc&&dsEl.hidden&&!(typeof TOUR!=='undefined'&&TOUR.on)&&Math.hypot(S.x-p.x,S.z-p.z)>2.2){dsArrow.visible=true;dsArrow.position.set(p.x,3.2+(RM?0:Math.sin(t*3)*.35),p.z);dsArrow.scale.setScalar(2.6*(1+(RM?0:.08*Math.sin(t*6))))}
 else dsArrow.visible=false}
dsRender();
window.discoverDebug={state:()=>({done:dsDone(),main:dsMainDone(),next:dsNext()&&dsNext().id}),open:dsOpen,ids:()=>Object.keys(SV.disc)};
