/* ================= Place guides: a short "how this place works" card for every world =================
   The first time you step into a world a small card slides in with three steps. Dismiss it with "Got it" or Escape.
   It is never a tutorial you have to finish: the world stays playable behind it. Open it again any time from
   Menu, "Guide for this place" (also works on the home island). Seen guides are saved in SV.wm.gd.
   The old one-line toast for a world is skipped when its guide card is about to show. */
if(!Array.isArray(SV.wm.gd))SV.wm.gd=[];SV.wm.gd=SV.wm.gd.filter(x=>typeof x==='string'&&x.length<12).slice(0,20);
const WG={music:{e:'\u{1F3B5}',n:'Music World',s:['Tap a song at the bottom to start the party.','Cheer, Jam and Dance make the crowd move. View changes the camera.','Leave takes you back to the island.']},
 books:{e:'\u{1F4D6}',n:'Book World',s:['Walk up to a reader and say hi.','Pick a book to wander into its pages.','Leave takes you back to the island.']},
 cove:{e:'\u{1F3A3}',n:'Dockside Cove',s:['Walk to the end of a pier and tap Fish: try 30 s for a quick catch.','The 5, 15 and 25 minute buttons are a real focus timer. Lumi goes quiet while it runs.','Warm up by the fire, or tap Worlds to go somewhere else.']},
 stilt:{e:'\u{1F3E0}',n:'Stilt Village',s:['Walk the planks, or tap anywhere to send Lumi there.','Five houses show five things the real Lumi can do. Tap the Post Office chip to start.','Tap Worlds to hop to another place.']},
 planet:{e:'\u{1F30D}',n:'Little Planet',s:['Walk with the pad, or tap the ground, all the way round.','The barn has outfits, the bus waves back and the cows like a visit.','Globe view shows the whole planet at once.']},
 pond:{e:'\u{1F411}',n:'Pond Planet',s:['Tap Sit by the pond, or Feed the sheep.','Play with Lumi: rub to pet, double-tap for a giggle, hold to squish.','Playing together makes you closer. Being away never costs anything.']},
 roost:{e:'\u{1F409}',n:'Dragon World',s:['Say hi to a sleeping dragon. Juno is the keeper.','Tap Choose a dragon, then Ride, and steer with the stick. The round buttons boost, dive and land.','Fly through golden rings, or along a sky route to another world.']},
 nook:{e:'\u{1F6CB}️',n:"Lumi's Nook",s:['Tap a corner to visit it: Bed, Mirror, Kitchen, Bath, Play, Window.','Stroke Lumi, tap her, or hold to give a hug. She has feelings.','Diary keeps her moments and the keepsakes you bring home.']},
 village:{e:'❄️',n:'Frozen Village',s:['Tap the glowing things in the snow.','The buttons on the right are moves Lumi can do.','Home brings you back to the island.']},
 home:{e:'\u{1F3DD}️',n:'Lumi Island',s:['Tap the ground to move Lumi. Tap things to use them.','The small round icons by the bridges lead to other worlds. The boat opens the World Map.','Menu has Recentre, World Map and Help whenever you get lost.']}};
{const css=document.createElement('style');css.textContent='#wgd{position:fixed;left:50%;top:calc(112px + var(--sat,0px));transform:translateX(-50%);z-index:12;width:min(400px,calc(100% - 24px));background:rgba(255,255,255,.96);backdrop-filter:blur(8px);border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.28);padding:12px 14px 10px;color:#3d3431;font-size:14px;line-height:1.35;animation:wgIn .35s ease-out}#wgd[hidden]{display:none}#wgd h3{margin:0 0 6px;font-size:16px}#wgd ol{margin:0;padding:0;list-style:none;counter-reset:s}#wgd li{counter-increment:s;display:flex;gap:10px;align-items:flex-start;padding:5px 0}#wgd li::before{content:counter(s);flex:0 0 22px;height:22px;border-radius:50%;background:#EDE3FF;font:700 12px/22px system-ui,sans-serif;text-align:center}#wgd .wgR{display:flex;justify-content:flex-end;margin-top:6px}#wgd .b{min-height:44px;padding:4px 20px}@keyframes wgIn{from{opacity:0;transform:translate(-50%,-8px)}}@media(prefers-reduced-motion:reduce){#wgd{animation:none}}@media(max-height:450px){#wgd{left:auto;right:12px;top:8px;transform:none;width:min(46%,380px);padding:8px 12px 6px;font-size:13px}#wgd h3{font-size:14px}#wgd .b{min-height:40px}}';document.head.appendChild(css)}
const wgEl=document.createElement('div');wgEl.id='wgd';wgEl.hidden=true;wgEl.setAttribute('role','dialog');wgEl.setAttribute('aria-label','How this place works');
wgEl.innerHTML='<h3 id="wgT"></h3><ol id="wgL"></ol><div class="wgR"><button type="button" class="b" id="wgX">Got it</button></div>';document.body.appendChild(wgEl);
let wgCur='';
function wgShow(id,force){const g=WG[id];if(!g)return;wgCur=id;$('#wgT').textContent=g.e+' '+g.n;$('#wgL').innerHTML=g.s.map(t=>'<li><span></span></li>').join('');[...$('#wgL').children].forEach((li,i)=>li.lastChild.textContent=g.s[i]);wgEl.hidden=false;if(!force){if(!SV.wm.gd.includes(id)){SV.wm.gd.push(id);save()}}$('#wgX').focus({preventScroll:true})}
function wgHide(){if(wgEl.hidden)return;wgEl.hidden=true;wgCur='';cv.focus({preventScroll:true})}
$('#wgX').onclick=wgHide;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!wgEl.hidden){wgHide();if(S.menu)menu(false);e.stopImmediatePropagation();e.preventDefault()}},true);
/* first visit: show the card a moment after arriving (and skip the old one-line toast) */
const wgWhere=()=>{try{return wmWhere()}catch(e){return'home'}};
const wgDue=id=>id!=='home'&&!!WG[id]&&!SV.wm.gd.includes(id)&&!(typeof TOUR!=='undefined'&&TOUR.on);
{const _wa=wmArrive;wmArrive=function(id){if(wgDue(id))return;return _wa.apply(this,arguments)}}
{let was='home',t0=0;const _s=santaStep;santaStep=function(dt){_s(dt);const w=S.loc==='bridge'?was:wgWhere();if(w!==was){was=w;t0=T;if(!wgEl.hidden&&wgCur!==w)wgHide()}
 if(was!=='home'&&t0&&T-t0>(RM?1:1.8)){t0=0;if(wgDue(was)&&!S.menu&&wmEl.hidden&&(typeof uxEl==="undefined"||uxEl.hidden))wgShow(was)}}}
/* Menu: "Guide for this place" */
{const h=$('#mHelp'),b=document.createElement('button');b.className='b';b.id='mGuide';b.type='button';b.textContent='Guide for this place';h.before(b);b.onclick=()=>{menu(false);const w=wgWhere();wgShow(WG[w]?w:'home',true)}}
window.guideDebug={WG,show:wgShow,hide:wgHide};
