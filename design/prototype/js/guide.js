/* ================= First-time guidance and a calmer screen (U1, U2) =================
   Fixes from the UX research (see PHASES.md):
   - a skippable welcome on the very first visit, then one small hint at a time, each shown once at the moment
     it matters (moving, the pond, the Focus meadow, the storybook), never while a panel, the tour or a fight is open
   - a Help and controls panel in the Menu that works for touch and for keyboard, with "Replay hints"
   - fewer buttons: the dock keeps the tour, the Collection (all drawers behind one button), the Frozen Village
     (once found), a contextual Interact (only near something) and Menu; Wave, Nap and Sound live in the Menu;
     the Debug drawer is hidden unless the address has ?debug.
   Soft rules kept: nothing can fail, every card can be skipped, reduced motion respected. */
const UX={t:0,next:0,cool:0,shown:null,hideAt:0,moved:false,x0:null,z0:null,welcomeAt:null};
(function(){const u=RAW_SAVE.ux||{};SV.ux={w:u.w?1:0,v:u.v?1:0,h:(u.h&&typeof u.h==='object')?Object.fromEntries(Object.entries(u.h).filter(([k,v])=>/^[a-z]{1,12}$/.test(k)&&v).map(([k])=>[k,1])):{}}})();
const uxSave=()=>save();
const uxDebug=/[?&]debug\b/.test(location.search)||localStorage.getItem('lumiDebug')==='1';
/* ---------- calmer screen ---------- */
if(!uxDebug)$('#dbg').hidden=true;
$('#bTour').textContent=innerWidth<480?'Tour':'Show me around';$('#bTour').setAttribute('aria-label','Show me around: a guided tour');
$('#bCol').onclick=()=>{const s=$('#side'),on=!s.classList.contains('show');s.classList.toggle('show',on);$('#bCol').setAttribute('aria-expanded',String(on));if(!on)DRW.forEach(d=>{d.open=false});shift()};
$('#bCol').setAttribute('aria-expanded','false');
/* closing the last open drawer leaves the tray of tabs up, a second press of Collection puts it away */
$('#mNap').onclick=()=>{menu(false);nap()};
const _festUIU=festUI;festUI=function(){_festUIU();const b=$('#bFest');if(S.loc==='home'){b.textContent='Frozen Village';b.hidden=!(SV.ux.v||FEST.state>0)}else b.hidden=false};
/* ---------- the card: welcome, and one-line hints ---------- */
const uxEl=document.createElement('div');uxEl.id='uxc';uxEl.hidden=true;uxEl.setAttribute('role','dialog');uxEl.setAttribute('aria-label','Welcome');
uxEl.className='hero';uxEl.innerHTML='<b>Welcome to Lumi Island</b><p>Lumi is a small companion that lives at the top of your Windows screen. This island is a playable tour of what Lumi can do, and Lumi will show you around in about four minutes.</p><div class="uxRow"><button type="button" class="b" id="uxTour">Start the tour</button><button type="button" class="b" id="uxGo">Explore on my own</button></div><small>'+(COARSE?'Tap':'Click')+' the ground to move Lumi. The tour has captions, and you can add voice. An experiment built with Claude Code.</small>';
const uxHint=document.createElement('div');uxHint.id='uxh';uxHint.hidden=true;uxHint.setAttribute('role','status');uxHint.innerHTML='<span id="uxhT"></span><button type="button" class="b" id="uxhX" aria-label="Dismiss hint">Got it</button>';
const uxHelp=document.createElement('div');uxHelp.id='uxHelp';uxHelp.hidden=true;
uxHelp.innerHTML='<div class="p" role="dialog" aria-label="Help and controls"><h2>Help and controls</h2><ul id="uxHL"></ul><div class="uxRow"><button type="button" class="b" id="uxhTour">Show me around</button><button type="button" class="b" id="uxhRe">Replay hints</button><button type="button" class="b" id="uxhClose">Close</button></div></div>';
$('#menu').parentElement.append(uxEl,uxHint);document.body.appendChild(uxHelp);
const UXT=COARSE;
$('#uxHL').innerHTML=(UXT?['<li><b>Move Lumi:</b> tap the ground.</li><li><b>Look around:</b> drag the ground; pinch to zoom.</li><li><b>Pet Lumi:</b> touch and drag her gently.</li>']:['<li><b>Move Lumi:</b> click the ground, or use the arrow keys.</li><li><b>Look around:</b> drag the ground; scroll to zoom; Shift-drag to orbit.</li><li><b>Pet Lumi:</b> drag her gently.</li>'])
 .concat(['<li><b>About:</b> Lumi Island is an experiment built with Claude Code, a tour of the Lumi desktop companion.</li><li><b>Explore:</b> the Explore button (top right) lists every place and thing to find, ticks them off, and walks Lumi there.</li><li><b>Interact:</b> a button appears when something is near'+(UXT?'':' (or press E)')+'.</li><li><b>Worlds:</b> on the home island, the glowing storybook opens the Book World and the glowing speaker opens Music World, a concert.</li><li><b>Collection:</b> quests, the Advent calendar, wardrobe, journal and the Spark Stand.</li><li><b>Menu:</b> wave, nap, sound, music and view.</li>'+(UXT?'':'<li><b>Keys:</b> Space waves, E interacts, Esc opens the menu.</li>')]).join('');
function uxHelpOpen(){uxHelp.hidden=false;$('#uxhClose').focus()}
$('#uxhClose').onclick=()=>{uxHelp.hidden=true;cv.focus({preventScroll:true})};
$('#uxhTour').onclick=()=>{uxHelp.hidden=true;tourOpen()};
$('#bInt').textContent='Use here';$('#bInt').setAttribute('aria-label','Use what is near Lumi');
$('#uxhRe').onclick=()=>{SV.ux.h={};uxSave();UX.cool=0;UX.next=T+1;uxHelp.hidden=true;tag('Hints will appear again as you explore')};
$('#mHelp').onclick=()=>{menu(false);uxHelpOpen()};
$('#uxGo').onclick=()=>{SV.ux.w=1;uxSave();uxEl.hidden=true;UX.cool=T+2};
$('#uxTour').onclick=()=>{SV.ux.w=1;uxSave();uxEl.hidden=true;tourOpen();if(TOUR.on)tourBegin(false)};
$('#uxhX').onclick=()=>{uxHint.hidden=true;UX.shown=null};
const uxBusy=()=>!!(typeof TOUR!=='undefined'&&TOUR.on)||!!(typeof BK!=='undefined'&&BK.reading)||KING.active||KING.cine||SAN.active||S.menu||S.sit||FS.mode==='focus'||FS.mode==='break'||$('#side').classList.contains('hasOpen')||(typeof WS!=='undefined'&&WS.open)||!uxHelp.hidden||!uxEl.hidden||S.loc==='bridge';
function uxShow(id,msg,extra){SV.ux.h[id]=1;uxSave();UX.shown=id;$('#uxhT').textContent=msg;uxHint.hidden=false;UX.hideAt=T+8;UX.cool=T+14;if(extra)extra()}
const UX_HINTS=[
{id:'move',  ok:()=>!UX.moved,msg:()=>(UXT?'Tap':'Click')+' the ground to move Lumi.'},
{id:'pet',   ok:()=>UX.moved&&UX.t>18,msg:()=>(UXT?'Touch and drag Lumi gently to pet her.':'Drag Lumi gently to pet her.')},
{id:'pond',  ok:()=>S.loc==='home'&&Math.hypot(S.x-PX,S.z-PZ)<3.4,msg:()=>'Stars sometimes fall over the pond. '+(UXT?'Tap':'Click')+' one to catch it for stardust.'},
{id:'meadow',ok:()=>S.loc==='home'&&Math.hypot(S.x-MC.x,S.z-MC.z)<2.8,msg:()=>'This is the Focus meadow. Press Interact to start a focus session here.'},
{id:'gate',  ok:()=>S.loc==='home'&&Math.hypot(S.x-BK_GATE.x,S.z-BK_GATE.z)<4.2,msg:()=>'The glowing storybook opens the Book World, a library of short novels. '+(UXT?'Tap':'Click')+' it to visit.'},
{id:'village',ok:()=>S.loc==='home'&&UX.moved&&UX.t>45,msg:()=>'Look to the right: that is the Frozen Village. The Frozen Village button takes you there.',run:()=>{SV.ux.v=1;festUI()}},
{id:'col',   ok:()=>UX.moved&&UX.t>70,msg:()=>'Your Collection holds quests, the wardrobe and your journal.',run:()=>{$('#bCol').classList.add('pulse');setTimeout(()=>$('#bCol').classList.remove('pulse'),4000)}},
{id:'menu',  ok:()=>UX.moved&&UX.t>95,msg:()=>'The Menu has Help, sound, nap and more.'},
{id:'explore',ok:()=>UX.moved&&UX.t>28&&S.loc==='home',msg:()=>'Tap Explore (top right) to see everything to find. It can walk Lumi to each place for you.'}];
/* contextual Interact: only when something is within reach */
function uxCanInteract(){if(S.loc==='bridge'||S.menu)return false;if(FS.mode==='focus'||FS.mode==='break')return false;
if(S.loc==='books'||S.loc==='concert')return false;
const near=fTargets().some(a=>a.loc===S.loc&&Math.hypot(a.p.x-S.x,a.p.z-S.z)<(S.loc==='village'?4:3.2));if(near)return true;
if(S.loc!=='home')return false;if(Math.hypot(S.x-MC.x,S.z-MC.z)<2.4)return true;return trees.some(t=>Math.hypot(t.x-S.x,t.z-S.z)<2.2)}
/* per-frame */
const _sanUx=santaStep;santaStep=function(dt){_sanUx(dt);uxStep(dt)};
function uxStep(dt){
 if(UX.x0===null){UX.x0=S.x;UX.z0=S.z}
 if(!UX.moved&&(S.hop||S.path.length||Math.hypot(S.x-UX.x0,S.z-UX.z0)>.6)){UX.moved=true;if(UX.shown==='move'){uxHint.hidden=true;UX.shown=null}}
 const busy=uxBusy();if(!busy&&SV.ux.w)UX.t+=dt;
 if(UX.shown&&(busy||T>UX.hideAt)){uxHint.hidden=true;UX.shown=null}
 /* the Interact button */
 if(T>(UX.iT||0)){UX.iT=T+.25;$('#bColDot').hidden=$('#advDot').hidden;const on=uxCanInteract(),b=$('#bInt');if(b.hidden===on)b.hidden=!on;if(on){let lb='Use here';try{let bt=null,bd=1e9;fTargets().forEach(a=>{if(a.loc!==S.loc)return;const d=Math.hypot(a.p.x-S.x,a.p.z-S.z);if(d<bd){bd=d;bt=a}});if(bt&&bt.nm&&bd<(S.loc==='village'?4:3.2))lb=bt.nm}catch(e){}if(b.textContent!==lb){b.textContent=lb;b.setAttribute('aria-label',lb==='Use here'?'Use what is near Lumi':lb)}}}
 if(busy)return;
 if(!SV.ux.w&&UX.welcomeAt===null)UX.welcomeAt=T+.6;
 if(!SV.ux.w&&T>UX.welcomeAt&&!S.asleep){uxEl.hidden=false;return}
 if(!SV.ux.w||T<UX.cool||T<UX.next)return;
 UX.next=T+1;
 for(const h of UX_HINTS){if(SV.ux.h[h.id])continue;if(!h.ok())continue;uxShow(h.id,h.msg(),h.run);break}}
festUI();
