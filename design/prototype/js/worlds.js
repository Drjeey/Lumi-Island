/* ================= W0: the Sky Boat and the World Map =================
   One landmark on the home island (a little sailboat with a balloon) opens a World Map sheet with a card for every
   world. Each card has a picture, one line, a tick once visited, and a Go button. "Soon" cards are shown for worlds
   that are not built yet. Every world panel also gets a "Worlds" button to hop straight to another world.
   Nothing here can fail: closing the map or tapping Go never blocks play. Visited ticks are saved in SV.wm. */
SV.wm=Object.assign({seen:[]},RAW_SAVE.wm&&typeof RAW_SAVE.wm==='object'?RAW_SAVE.wm:{});if(!Array.isArray(SV.wm.seen))SV.wm.seen=[];
const WM_BOAT={x:2.1,z:6.3};
const WM_DEF=[
 {id:'music',n:'Music World',d:'A glowing dance floor, a stage and songs to jam to.',c:'#8B5CFF',e:'\u{1F3B5}',go:()=>mwGate()},
 {id:'books',n:'Book World',d:'Open a storybook and wander into its pages.',c:'#FF9A3D',e:'\u{1F4D6}',go:()=>bkGate()},
 {id:'cove',n:'Dockside Cove',d:'Piers, boats and a campfire. Fish to focus.',c:'#2EC4B6',e:'\u{1F3A3}',go:()=>cvGate()},
 {id:'stilt',n:'Stilt Village',d:'Houses on planks over the water.',c:'#E4572E',e:'\u{1F3E0}',go:()=>skGate()},
 {id:'planet',n:'Little Planet',d:'Walk all the way round a tiny green world.',c:'#6FD36F',e:'\u{1F30D}',go:()=>plGate()},
 {id:'pond',n:'Pond Planet',d:'A quiet planet with a pond and sheep.',c:'#4FA3FF',e:'\u{1F411}',go:()=>ppGate()},
 {id:'roost',n:'Dragon World',d:'A volcano roost above the clouds. Meet five sleepy dragons.',c:'#FF7A59',e:'\u{1F409}',go:()=>dwGate()}
];
/* S5: what the player has actually tried, per world (a tick appears on its card) */
const WM_LEARN={
 music:{n:'Music',ok:()=>SV.wm.seen.includes('music'),h:'Visit the concert'},
 cove:{n:'Focus',ok:()=>SV.cv&&SV.cv.n>0,h:'Catch a fish (try the 30-second fishing)'},
 stilt:{n:'Command bar and more',ok:()=>SV.sk&&SV.sk.dem.length>=5,h:'Visit all five houses',p:()=>SV.sk?SV.sk.dem.length+'/5 houses':''},
 planet:{n:'Weather and looks',ok:()=>SV.pl&&(SV.pl.rs||SV.pl.ss),h:'Walk into the rain or snow zone'},
 pond:{n:'Play and friendship',ok:()=>SV.pp&&(SV.pp.play>0||SV.pp.bond>0),h:'Try Play with Lumi'}};
function wmTry(id){const L=WM_LEARN[id];if(!L)return'';return L.ok()?'<small class="wmL ok">✓ Tried</small>':'<small class="wmL">To try: '+L.h+(L.p&&L.p()?' ('+L.p()+')':'')+'</small>'}
function wmSeen(id){if(!SV.wm.seen.includes(id)){SV.wm.seen.push(id);save();if(typeof wmRender==='function'&&!wmEl.hidden)wmRender()}}
/* the Sky Boat on the home island */
const WMB=new THREE.Group();WMB.position.set(WM_BOAT.x,0,WM_BOAT.z);island.add(WMB);
{const hull=new THREE.Mesh(GBOX,mat(0xFFB36B,.8));hull.scale.set(1.5,.32,.64);hull.position.y=.38;WMB.add(hull);
 const rim=new THREE.Mesh(GBOX,mat(0xFFF1DC,.8));rim.scale.set(1.56,.06,.7);rim.position.y=.56;WMB.add(rim);
 const bow=new THREE.Mesh(new THREE.ConeGeometry(.32,.5,4),mat(0xFFB36B,.8));bow.rotation.z=-PI/2;bow.rotation.x=PI/4;bow.position.set(.95,.38,0);bow.scale.set(1,1,1.3);WMB.add(bow);
 const mast=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.5,8),mat(0x8A5A3C,.9));mast.position.y=1.3;WMB.add(mast);
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute([0,.6,0,0,2,0,.85,.7,0],3));sg.computeVertexNormals();
 const sail=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:0xFFFFFF,roughness:.9,side:THREE.DoubleSide}));sail.position.set(.05,.1,0);WMB.add(sail);WMB.userData.sail=sail;
 const flag=new THREE.Mesh(GBOX,mat(0xFF6FA3,.7));flag.scale.set(.32,.14,.02);flag.position.set(.16,2.07,0);WMB.add(flag);
 const bal=new THREE.Mesh(GSPH,mat(0x7FD6FF,.55));bal.scale.set(.62,.74,.62);bal.position.set(-.1,2.9,0);WMB.add(bal);WMB.userData.bal=bal;
 [-.18,.18].forEach(o=>{const r=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.9,5),mat(0x8A5A3C,.9));r.position.set(-.1+o,2.25,0);WMB.add(r)});
 WMB.rotation.y=-.5;obst.push({x:WM_BOAT.x,z:WM_BOAT.z,r:1.1})}
/* the World Map sheet */
const wmEl=document.createElement('div');wmEl.id='wmD';wmEl.hidden=true;wmEl.setAttribute('role','dialog');wmEl.setAttribute('aria-label','World Map');
wmEl.innerHTML='<div class="p"><h2>World Map</h2><p class="note" id="wmN"></p><div id="wmL"></div><div class="avR"><button type="button" class="b" id="wmX">Close</button></div></div>';document.body.appendChild(wmEl);
function wmWhere(){return S.loc==='concert'?'music':S.loc==='books'?'books':S.loc==='cove'?'cove':S.loc==='planet'?'planet':S.loc==='stilt'?'stilt':S.loc==='pond'?'pond':S.loc==='roost'?'roost':'home'}
function wmRender(){const L=$('#wmL'),here=wmWhere(),seen=SV.wm.seen;const fl=Object.keys(WM_LEARN),left=fl.filter(k=>!WM_LEARN[k].ok());$('#wmN').textContent=seen.length+' of '+WM_DEF.length+' worlds visited. Features tried: '+(fl.length-left.length)+' of '+fl.length+(left.length?'. Still to try: '+left.map(k=>WM_LEARN[k].n).join(', ')+'.':'. You have tried them all!')+' Tap Go and the Sky Boat takes you there.';L.innerHTML='';
 WM_DEF.forEach(w=>{const r=document.createElement('div');r.className='wmC'+(w.soon?' soon':'');r.innerHTML='<i class="wmI" style="background:'+w.c+'">'+w.e+'</i><span class="wmT"><b>'+w.n+(seen.includes(w.id)?' <em>visited</em>':'')+'</b><small>'+w.d+'</small><small class="wmF">Teaches: '+(WM_FEAT[w.id]||{}).t+'</small>'+wmTry(w.id)+'</span>';
  const b=document.createElement('button');b.type='button';b.className='b';if(w.soon){b.textContent='Soon';b.disabled=true}else if(here===w.id){b.textContent='You are here';b.disabled=true}else{b.textContent='Go';b.onclick=()=>goWorld(w.id)}
  r.appendChild(b);L.appendChild(r)})}
function wmOpen(){if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
 wmRender();wmEl.hidden=false;$('#wmX').focus({preventScroll:true});if(typeof advBump==='function')advBump('wmap')}
function wmClose(){wmEl.hidden=true;cv.focus({preventScroll:true})}
$('#wmX').onclick=wmClose;wmEl.addEventListener('click',e=>{if(e.target===wmEl)wmClose()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!wmEl.hidden){wmClose();e.stopImmediatePropagation()}},true);
/* go to a world from anywhere: back to the island first (each world fades itself out), then through its gate */
function goWorld(id){const w=WM_DEF.find(x=>x.id===id);if(!w||w.soon)return;wmClose();if(wmWhere()===id)return;
 const go=()=>setTimeout(()=>{if(wmWhere()==='home')w.go()},60);
 if(S.loc==='home')go();else travel('home',go)}
/* seen ticks */
const _mwEnW=mwEnter;mwEnter=function(){const r=_mwEnW.apply(this,arguments);wmSeen('music');return r};
const _bkEnW=bkEnter;bkEnter=function(){const r=_bkEnW.apply(this,arguments);wmSeen('books');return r};
/* tapping the boat */
const _fTwm=fTargets;fTargets=function(){const o=_fTwm();if(S.loc==='home')o.push({p:new THREE.Vector3(WM_BOAT.x,1.1,WM_BOAT.z),loc:'home',nm:'Open the World Map',sz:1.6,fn:()=>goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)});return o};
/* "Worlds" buttons on the Music and Book panels, and the Cove one */
function wmBtn(beforeSel,id){const b=document.createElement('button');b.type='button';b.className='b';b.id=id;b.textContent='Worlds';b.onclick=wmOpen;const t=$(beforeSel);if(t)t.before(b)}
wmBtn('#mwLeave','mwWorlds');wmBtn('#bkLeave','bkWorlds');if($('#cvWorlds'))$('#cvWorlds').onclick=wmOpen;
/* a Worlds button in the Menu too */
{const m=document.createElement('button');m.type='button';m.className='b';m.id='mWorlds';m.textContent='World Map';m.onclick=()=>{menu(false);wmOpen()};$('#mHelp').before(m)}
/* a little life for the boat: it rocks, the balloon bobs */
const _santaWm=santaStep;santaStep=function(dt){_santaWm(dt);if(S.loc==='home'&&!RM){const t=T;WMB.rotation.z=Math.sin(t*1.2)*.035;WMB.position.y=Math.sin(t*1.6)*.04;WMB.userData.bal.position.y=2.9+Math.sin(t*1.1)*.08}};
if(typeof DS!=='undefined'){DS.push({id:'wmap',t:'Open the World Map',h:'Tap the little Sky Boat on the home island',ok:()=>SV.wm.seen.length>0||!wmEl.hidden,pos:{loc:'home',x:WM_BOAT.x,z:WM_BOAT.z},go:()=>{goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)}},
 {id:'planet',t:'Visit the Little Planet',h:'Take the Sky Boat and walk all the way round',ok:()=>SV.wm.seen.includes('planet'),go:()=>{goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)}},
 {id:'plflower',t:'Pick all the planet flowers',h:'Walk over flowers on the Little Planet',ok:()=>SV.pl&&SV.pl.fl.length>=24,go:()=>{S.loc==='planet'?tag('Walk over the flowers'):goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)}},
 {id:'stilt',t:'Visit Stilt Village',h:'Take the Sky Boat. Every house shows a Lumi feature',ok:()=>SV.wm.seen.includes('stilt'),go:()=>{goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)}},
 {id:'skpar',t:'Deliver 3 parcels in Stilt Village',h:'Pick up the parcel at a house door and carry it to the arrow',ok:()=>SV.sk&&SV.sk.par>=3,go:()=>{S.loc==='stilt'?tag('Look for the floating parcel'):goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)}},
 {id:'pond',t:'Visit the Pond Planet',h:'Take the Sky Boat. Sit by the pond and feed the sheep',ok:()=>SV.wm.seen.includes('pond'),go:()=>{goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)}},
 {id:'ppbond',t:'Become best friends on the Pond Planet',h:'Sit by the pond, feed the sheep and play until the bond is full',ok:()=>SV.pp&&SV.pp.bond>=100,go:()=>{S.loc==='pond'?tag('Sit by the pond or feed the sheep'):goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)}},
 {id:'cove',t:'Visit Dockside Cove',h:'Take the Sky Boat to the cove and catch a fish',ok:()=>SV.wm.seen.includes('cove'),go:()=>{goFor('home',WM_BOAT.x-1.3,WM_BOAT.z-.6,wmOpen)}})}
/* S1: every world says which real Lumi feature it shows, and what to do first (text follows Lumi's own guides) */
const WM_FEAT={
 music:{t:'Music: play, pause and skip from the island',r:'Music: whatever is playing (Spotify, a browser tab, any player) shows on the island, and you can play, pause and skip from there.',f:'Tap a song at the bottom and watch the crowd dance.',p:'#mwd'},
 books:{t:'An island extra: a quiet story break',f:'Walk up to a reader and say hi.'},
 cove:{t:'Focus sessions',r:'Focus sessions: pick 15, 25, 45 or 60 minutes. The countdown stays on the island, and Lumi turns amber and keeps quiet.',f:'Walk to a pier end and tap "Fish: try 30 s".',p:'#cvd'},
 stilt:{t:'Command bar, reminders, music, agents and PC at a glance',r:'Five houses, five things Lumi can do: reminders, the command bar, music, coding agents and your PC at a glance.',f:'Tap the Post Office chip, then visit each house.',p:'#skd'},
 planet:{t:'Weather, seasonal looks and skins',r:'Lumi can show your local weather, and wears skins and seasonal looks (Settings, "Lumi").',f:'Walk with the pad or tap the ground. The barn has outfits.',p:'#pld'},
 roost:{t:'An island extra: a dragon to fly with (flying is coming)',f:'Say hi to a sleeping dragon, then meet Juno the keeper.'},
 pond:{t:'Playing together and your friendship',r:'Play with Lumi: rub to pet, double-click for a giggle, hold to squish. Playing together makes you closer, and being away never costs anything.',f:'Tap "Sit by the pond", then try "Play with Lumi".',p:'#ppd'}};
Object.keys(WM_FEAT).forEach(k=>{const F=WM_FEAT[k];if(!F.r||!F.p)return;const el=$(F.p);if(!el)return;const hd=el.querySelector('.bkHd'),p=document.createElement('p');p.className='wFeat';p.innerHTML='<b>In the real Lumi app:</b> ';p.appendChild(document.createTextNode(F.r));if(hd)hd.after(p);else el.prepend(p)});
function wmArrive(id){const F=WM_FEAT[id];if(F&&F.f)setTimeout(()=>{if(wmWhere()===id)tag(F.f)},RM?600:2300)}
[['mwEnter','music'],['bkEnter','books'],['cvEnter','cove'],['skEnter','stilt'],['plEnter','planet'],['ppEnter','pond'],['dwEnter','roost']].forEach(([fn,id])=>{const o=window[fn]||eval(fn);if(typeof o!=='function')return;const w=function(){const r=o.apply(this,arguments);wmArrive(id);return r};eval(fn+'=w')});
/* S6: an early hint that the Sky Boat opens the World Map (shown once, after the player has walked around a little) */
if(typeof UX_HINTS!=='undefined'){const at=UX_HINTS.findIndex(h=>h.id==='village');UX_HINTS.splice(at<0?UX_HINTS.length:at+1,0,{id:'boat',ok:()=>S.loc==='home'&&UX.moved&&UX.t>50&&wmEl.hidden,msg:()=>'See the little Sky Boat with the balloon? '+(UXT?'Tap':'Click')+' it to open the World Map and visit new worlds.'})}
window.worldsDebug={open:wmOpen,go:goWorld,seen:()=>SV.wm.seen.slice()};
