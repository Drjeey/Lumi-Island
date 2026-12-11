/* ================= Lumi tour (T2): the world as a guided explainer =================
   A fixed path of stops. At each one the camera glides to a place, Lumi acts a little, and a line is shown as a
   caption (and spoken, if the player chose voice and the audio files exist). The lines are the ones in TOUR.md.
   Soft rules kept: sound only after a tap, captions always on, reduced motion respected, Skip / Back / Next / Pause
   / Exit always available, nothing can fail. The camera uses the existing glance override (GL). */
const TOUR_STOPS=[
{id:'welcome', t:'Welcome',            loc:'home',    x:0,  z:0,    zoom:1.0, y:.2, az:0,    act:'wave',  line:'Welcome to Lumi Island. This little world is a tour of Lumi, the companion that lives at the top of your Windows screen. Follow me, and tap anything you like.'},
{id:'island',  t:'The island',         loc:'home',    lumi:1,       zoom:.42, y:.7, az:.3,   act:'happy', line:'At the top of your screen sits the island, a small black pill. Lumi tucks under it until there is something to say, and peeks out when you come near.'},
{id:'dash',    t:'Dashboard',          loc:'home',    x:-0.5, z:-2.5, zoom:.5, y:.5, az:-.35, act:'cheer', line:'Click the island and you see your PC at a glance: memory, battery and network, with quick buttons for your note, focus sessions and coding agents.'},
{id:'note',    t:'Quick note',         loc:'home',    x:-0.5, z:5.5,  zoom:.5, y:.5, az:.3,   act:'happy', line:'Your quick note saves as you type, and it stays on your PC.'},
{id:'focus',   t:'Focus sessions',     loc:'home',    x:-1.5, z:0.5,  zoom:.5, y:.4, az:-.2,  act:'happy', open:'foc', line:'Pick fifteen, twenty-five, forty-five or sixty minutes. The countdown stays on the island, and Lumi turns amber and keeps quiet while you work.'},
{id:'command', t:'Command bar',        loc:'home',    x:-3.8, z:4.6,  zoom:.5, y:.5, az:.4,   act:'cheer', line:'Press Windows, Alt and Space anywhere to open the command bar. Open apps, start a focus session, add to your note, or type guide to find every tour.'},
{id:'agents',  t:'Coding agents',      loc:'home',    x:1.4,  z:-5.4, zoom:.5, y:.5, az:-.4,  act:'happy', line:'The Agents panel hands a task to Claude Code or Codex. Choose the folder, run it read only or with edits, and follow every step on the island.'},
{id:'chat',    t:'Chat with Lumi',     loc:'home',    x:-6.8, z:1.0,  zoom:.5, y:.5, az:.35,  act:'happy', line:'Click Lumi to chat. Ask a question, or ask Lumi to do something on your PC. You choose which AI provider answers, in Settings.'},
{id:'voice',   t:'Talking to Lumi',    loc:'home',    x:3.4,  z:8.0,  zoom:.5, y:.5, az:-.3,  act:'surprised', line:'Hover Lumi and press the microphone to talk. Standard mode listens and replies out loud. Live mode, a preview that needs Gemini, lets you interrupt.'},
{id:'music',   t:'Music and volume',   loc:'home',    x:4.86, z:2.34, zoom:.5, y:.3, az:.3,   act:'cheer', line:'When something is playing, it shows on the island with simple controls, and Lumi dances. Scroll over the island to change the volume.'},
{id:'menu',    t:'Menu and hiding',    loc:'home',    x:-5.2, z:-6.4, zoom:.5, y:.6, az:-.35, act:'happy', line:'Right-click the island for Settings, Guides, Hide for an hour, or Quit. It also steps out of the way of videos, games and slideshows.'},
{id:'guides',  t:'Guides',             loc:'village', x:VX,   z:.8,   zoom:.5, y:.6, az:.2,   act:'wave',  line:'Lumi has ten short guides, from getting started to coding agents. Open one and the island opens the panel, rings the control and explains it.'},
{id:'moods',   t:'Moods',              loc:'village', lumi:1,       zoom:.4, y:.7, az:-.3,  act:'moods', line:'Lumi has moods. Settings has a Try a reaction panel with more than thirty: happy, shy, dizzy, thinking, listening, even dancing.'},
{id:'touch',   t:'Touch',              loc:'village', lumi:1,       zoom:.33,y:.7, az:.25,  act:'pet',   line:'Pet Lumi, double-click, press and hold, or shake the island, and Lumi reacts.'},
{id:'skins',   t:'Skins and colour',   loc:'village', lumi:1,       zoom:.4, y:.7, az:0,    act:'cheer', open:'wdr', line:'Nineteen skins: animals, tech, nature, and a whole seasonal wardrobe. Pick one and Lumi changes at once. The classic skin has six colours.'},
{id:'season',  t:'Seasons and sounds', loc:'village', wsx:1,        zoom:.45,y:.6, az:-.4,  act:'happy', line:'Dress up for the season is off until you turn it on: a pumpkin for Halloween, a different Christmas look each day, a party hat for New Year. Sounds are off until you say yes.'},
{id:'celebrate',t:'Celebrations',      loc:'village', lumi:1,       zoom:.4, y:.7, az:.3,   act:'cheer', open:'adv', line:'Lumi spins and sparkles when you finish five focus sessions in a day. A weekly recap offers a short summary of your focus time.'},
{id:'settings',t:'Settings',           loc:'village', lumi:1,       zoom:.45,y:.7, az:-.2,  act:'happy', open:'stn', line:'Behind it all is Settings: General, Lumi and voice, Guides, and About. Here you choose the AI model, Lumi\'s voice, the shortcut, and where the island lives.'},
{id:'privacy', t:'Privacy',            loc:'home',    x:6.2,  z:-3.2, zoom:.5, y:.5, az:.3,   act:'happy', line:'Your keys are kept in Windows Credential Manager, not in a file. Nothing leaves your PC except when you talk to Lumi.'},
{id:'finish',  t:'That is Lumi',       loc:'home',    x:0,  z:0,    zoom:1.0, y:.2, az:0,    act:'wave',  line:'That is Lumi. Discover Lumi: a different kind of desktop experience.'}];

/* What each stop is about, shown from the real Lumi app (recordings and screenshots made for the films, copied to assets/tour/media). */
const TOUR_MEDIA={island:['idle.mp4','Lumi under the island'],dash:['dashboard.mp4','Memory, battery, network and quick buttons'],note:['notes.mp4','The quick note saves as you type'],focus:['focus.mp4','Focus sessions on the island'],command:['command.mp4','The command bar (Win + Alt + Space)'],agents:['agents.mp4','The Agents panel'],chat:['chat.mp4','Chat with Lumi'],voice:['crop_voicecard.png','Voice settings'],music:['music.mp4','Music controls on the island'],menu:['menu.mp4','The right-click menu'],guides:['guide_start.mp4','A guide on the island'],moods:['crop_tryout.png','Try a reaction in Settings'],skins:['crop_skinrow.png','All 19 skins (tap to enlarge)'],season:['crop_seasonal.png','Dress up for the season'],celebrate:['crop_color.png','Colour and celebrations in Settings'],settings:['set_general.png','The Settings window (tap to enlarge)'],privacy:['crop_aicard.png','AI model and key storage']};
const TOUR_START={'dashboard.mp4':2.0,'notes.mp4':2.7,'focus.mp4':2.4,'agents.mp4':3.0,'chat.mp4':2.0,'music.mp4':1.4,'menu.mp4':1.3,'guide_start.mp4':1.0};
const TOUR={on:false,i:-1,ph:'off',tok:0,voice:false,canVoice:false,paused:false,aud:null,tm:0,need:0,want:null,tw:null,stop:null,from:null};
(function(){const s=(RAW_SAVE.tour&&Array.isArray(RAW_SAVE.tour.seen))?RAW_SAVE.tour.seen:[];SV.tour={seen:s.filter(id=>TOUR_STOPS.some(t=>t.id===id)).filter((v,i,a)=>a.indexOf(v)===i)}})();
/* UI */
const tourEl=document.createElement('div');tourEl.id='tour';tourEl.hidden=true;tourEl.setAttribute('role','dialog');tourEl.setAttribute('aria-label','Lumi tour');
tourEl.innerHTML='<div id="tuIntro"><b>Lumi Island tour</b><p>'+TOUR_STOPS.length+' short stops that show what Lumi can do. You can pause, skip or leave at any time.</p><div class="tuRow"><button type="button" class="b" id="tuVoice" hidden>Start with voice</button><button type="button" class="b" id="tuQuiet">Start with captions</button><button type="button" class="b" id="tuClose">Not now</button></div></div>'+
'<div id="tuRun" hidden><div class="tuHd"><span id="tuN"></span><b id="tuT"></b><span id="tuSeen"></span></div><div class="bar"><i id="tuB" style="width:0"></i></div><figure id="tuMedia" hidden></figure><p id="tuCap" role="status" aria-live="polite"></p><div class="tuRow"><button type="button" class="b" id="tuBack" aria-label="Previous stop">Back</button><button type="button" class="b" id="tuPause" aria-pressed="false">Pause</button><button type="button" class="b" id="tuNext" aria-label="Next stop">Next</button><button type="button" class="b" id="tuTry" hidden>Try it</button><button type="button" class="b" id="tuSnd" aria-pressed="false" hidden>Voice: off</button><button type="button" class="b" id="tuExit">Exit</button></div></div>';
$('#menu').parentElement.appendChild(tourEl);
const tuShow=r=>{$('#tuIntro').hidden=r!=='intro';$('#tuRun').hidden=r!=='run'};
function tuRender(){const st=TOUR.stop;if(!st)return;tuMedia(st);const n=TOUR.i+1,N=TOUR_STOPS.length;$('#tuN').textContent=n+'/'+N;$('#tuT').textContent=st.t;$('#tuSeen').textContent='Seen '+SV.tour.seen.length+'/'+N;$('#tuB').style.width=Math.round(n/N*100)+'%';$('#tuCap').textContent=TOUR.ph==='say'||TOUR.ph==='gap'||TOUR.ph==='hold'?st.line:(TOUR.cross||'');
$('#tuBack').setAttribute('aria-disabled',TOUR.i<=0?'true':'false');$('#tuNext').textContent=TOUR.i>=N-1?'Finish':'Next';$('#tuPause').textContent=TOUR.paused?'Resume':'Pause';$('#tuPause').setAttribute('aria-pressed',String(TOUR.paused));
$('#tuTry').hidden=!st.open;$('#tuSnd').hidden=!TOUR.canVoice;$('#tuSnd').textContent=TOUR.voice?'Voice: on':'Add voice';$('#tuSnd').setAttribute('aria-pressed',String(TOUR.voice))}
/* the picture of the real app for this stop */
function tuMedia(st){const el=$('#tuMedia'),m=TOUR_MEDIA[st.id];if(el.dataset.k===st.id)return;el.dataset.k=st.id;el.classList.remove('big');el.innerHTML='';
$('#tuRun').classList.toggle('hasM',!!m);if(!m){el.hidden=true;return}const f='assets/tour/media/'+m[0];let node;
if(/[.]mp4$/.test(m[0])){node=document.createElement('video');node.poster=f.replace('.mp4','_poster.jpg');node.src=f;node.muted=true;node.loop=true;node.playsInline=true;node.preload='auto';node.setAttribute('aria-label',m[1]);if(!RM)node.autoplay=true;const t0=TOUR_START[m[0]]||0;node.addEventListener('loadeddata',()=>{node.currentTime=t0;if(!RM)node.play().catch(()=>{})});node.addEventListener('timeupdate',()=>{if(node.currentTime<t0-.05)node.currentTime=t0});node.addEventListener('ended',()=>{node.currentTime=t0;if(!RM)node.play().catch(()=>{})});node.loop=false}
else{node=document.createElement('img');node.src=f;node.alt=m[1]}
const tg=document.createElement('span');tg.className='tuTag';tg.textContent='On your PC: '+m[1];el.append(node,tg);el.hidden=false}
$('#tuMedia').onclick=()=>$('#tuMedia').classList.toggle('big');
/* audio */
const tuFile=i=>'assets/tour/t'+String(i+1).padStart(2,'0')+'.wav';
function tuStopAudio(){if(TOUR.aud){TOUR.aud.onended=TOUR.aud.onerror=null;try{TOUR.aud.pause()}catch(e){}TOUR.aud=null}}
function tuSpeak(tok){TOUR.need=Math.max(3.2,TOUR.stop.line.split(/\s+/).length/2.6+.8);TOUR.tm=0;
if(!TOUR.voice||!TOUR.canVoice)return;try{const a=new Audio(tuFile(TOUR.i));a.volume=.9;a.onended=()=>{if(tok===TOUR.tok)TOUR.tm=TOUR.need};a.onerror=()=>{if(tok===TOUR.tok){TOUR.aud=null;TOUR.need=Math.max(3.2,TOUR.stop.line.split(/\s+/).length/2.6+.8)}};TOUR.aud=a;TOUR.need=Math.max(TOUR.need,45);a.play().catch(()=>{TOUR.aud=null;TOUR.need=Math.max(3.2,TOUR.stop.line.split(/\s+/).length/2.6+.8)})}catch(e){TOUR.aud=null}}
/* start, stop, navigate */
function tourGate(){if(typeof BK!=='undefined'&&BK.in){tag('Leave the Book World first');return false}if(KING.active||KING.cine){tag('Finish the Frost King first');return false}if(SAN.active){tag('Leave the Santa fight first');return false}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return false}return true}
function tourOpen(){if(TOUR.on||!tourGate())return;S.menu&&$('#mResume').click();TOUR.on=true;TOUR.ph='intro';tuShow('intro');tourEl.hidden=false;document.body.classList.add('touring');
fetch(tuFile(0),{method:'HEAD'}).then(r=>{TOUR.canVoice=!!r.ok&&TOUR.on;$('#tuVoice').hidden=!TOUR.canVoice;if(TOUR.stop)tuRender()}).catch(()=>{TOUR.canVoice=false});$('#tuQuiet').focus()}
function tourBegin(voice){TOUR.voice=!!voice&&TOUR.canVoice;TOUR.paused=false;CRS.slice().forEach(removeCreature);stopHold();wake();tuShow('run');tourGo(0)}
function tourExit(done){if(!TOUR.on)return;TOUR.tok++;tuStopAudio();TOUR.on=false;$('#tuMedia').dataset.k='';$('#tuMedia').classList.remove('big');TOUR.ph='off';TOUR.stop=null;TOUR.want=null;TOUR.tw=null;GL.until=0;CAM.tAz=0;CAM.tZ=.62;CR.next=T+8;tourEl.hidden=true;if(typeof shift==='function')shift();document.body.classList.remove('touring');
if(done){card('Tour complete',RM?1.2:2.4);tag('You have seen all of Lumi. Tap anything to explore.')}else tag('Tour closed. Reopen it from the Tour button')}
function tourGo(i){const N=TOUR_STOPS.length;if(i<0)i=0;if(i>=N){tourExit(true);return}
if(S.loc==='bridge'){TOUR.want=i;return}TOUR.want=null;TOUR.tok++;const tok=TOUR.tok;document.querySelectorAll('#side details[open]').forEach(d=>{d.open=false});$('#side').classList.remove('show');tuStopAudio();TOUR.i=i;TOUR.stop=TOUR_STOPS[i];TOUR.ph='travel';TOUR.tw=null;TOUR.paused=false;GL.until=0;TOUR.cross=S.loc!==TOUR.stop.loc?(TOUR.stop.loc==='village'?'Crossing the bridge to the Frozen Village. This snowy island holds the rest of the tour.':'Heading back to the home island.'):'';tuRender();
const go=()=>tourArrive(tok);if(S.loc===TOUR.stop.loc)go();else travel(TOUR.stop.loc,go)}
const tuTarget=st=>{if(st.lumi)return{x:S.x,z:S.z};if(st.wsx)return{x:VX+WSP.x,z:WSP.z};return{x:st.x,z:st.z}};
function tourArrive(tok){if(tok!==TOUR.tok||!TOUR.on)return;const st=TOUR.stop,tg=tuTarget(st);
if(st.id==='music'&&typeof MU!=='undefined')tag(MU.on?'This island has its own music, set in the Menu':'This island has its own music: Menu, then Music');
if(!st.lumi){const cx=S.loc==='village'?VX:0,dx=cx-tg.x,dz=-tg.z,l=Math.hypot(dx,dz)||1,off=st.wsx?2.2:1.7;hopTo(tg.x+dx/l*off,tg.z+dz/l*off,{})}
const rm=RM;TOUR.tw={t:0,d:rm?.05:2.4,fx:camT.x,fy:camT.y,fz:camT.z,fz2:CAM.tZ,faz:CAM.az,zoom:st.zoom,az:rm?0:(st.az||0),y:st.y||.5};TOUR.ph='glide';GL.until=T+1e6;GL.x=camT.x;GL.y=camT.y;GL.z=camT.z;GL.zoom=Math.min(CAM.tZ,st.zoom);tuRender()}
function tuAct(st,tok){const q=(d,fn)=>FEST.q.push({t:T+d,fn:()=>{if(tok===TOUR.tok&&TOUR.on)fn()}});
switch(st.act){case'wave':wave();break;case'cheer':setPose('cheerUp',1.4);flash('happy',1.6);kick(.5);hopSmall();break;case'surprised':flash('surprised',1.6);kick(.3);break;case'pet':flash('happy',2.4);S.petUntil=T+1.6;break;
case'moods':flash('happy',1.3);q(1.6,()=>flash('surprised',1.3));q(3.2,()=>flash('shy',1.5));q(4.8,()=>{flash('happy',1.4);setPose('cheerUp',1.2)});break;default:flash('happy',1.8);kick(.4)}}
function tuSeen(st){if(!SV.tour.seen.includes(st.id)){SV.tour.seen.push(st.id);save()}}
/* keep the scene's centre in the free space above the panel (the panel and the top bar take the rest) */
function tuFrame(){const sr=stage.getBoundingClientRect(),pr=tourEl.getBoundingClientRect(),top=78,panelTop=pr.top-sr.top;if(tourEl.hidden)return;CAM.voT=Math.max(0,(sr.height-top-panelTop)/2)}
/* per-frame */
const _tourSan=santaStep;santaStep=function(dt){_tourSan(dt);tourStep(dt)};
function tourStep(dt){if(!TOUR.on)return;if(T>(TOUR.voT||0)){TOUR.voT=T+.25;tuFrame()}CR.next=Math.max(CR.next,T+5);if(TOUR.want!=null&&S.loc!=='bridge'){tourGo(TOUR.want);return}
const w=TOUR.tw;if(TOUR.ph==='glide'&&w){const tg=tuTarget(TOUR.stop);w.t+=TOUR.paused?0:dt;const u=clamp(w.t/w.d,0,1),e=u*u*(3-2*u);GL.x=lerp(w.fx,tg.x,e);GL.z=lerp(w.fz,tg.z,e);GL.y=lerp(w.fy,w.y,e);const z=lerp(w.fz2,w.zoom,e);CAM.tZ=z;GL.zoom=z;CAM.tAz=lerp(w.faz,w.az,e);
if(u>=1){TOUR.ph='say';const tok=TOUR.tok;tuSeen(TOUR.stop);tuAct(TOUR.stop,tok);tuSpeak(tok);tuRender()}return}
if(TOUR.ph==='glide')return;
if(TOUR.ph==='say'||TOUR.ph==='gap'){if(TOUR.stop.lumi||TOUR.tw){const tg=tuTarget(TOUR.stop);GL.x=tg.x;GL.z=tg.z}if(TOUR.paused)return;TOUR.tm+=dt;
if(TOUR.ph==='say'&&TOUR.tm>=TOUR.need){tuStopAudio();TOUR.ph='gap';TOUR.tm=0;TOUR.need=RM?.6:1.1}else if(TOUR.ph==='gap'&&TOUR.tm>=TOUR.need){tourGo(TOUR.i+1)}}}
/* buttons */
$('#tuVoice').onclick=()=>tourBegin(true);$('#tuQuiet').onclick=()=>tourBegin(false);$('#tuClose').onclick=()=>tourExit(false);$('#tuExit').onclick=()=>tourExit(false);
$('#tuNext').onclick=()=>{if(TOUR.ph==='travel'||TOUR.ph==='intro')return;tourGo(TOUR.i+1)};
$('#tuBack').onclick=()=>{if(TOUR.i>0&&TOUR.ph!=='travel')tourGo(TOUR.i-1)};
$('#tuPause').onclick=()=>{TOUR.paused=!TOUR.paused;if(TOUR.aud){TOUR.paused?TOUR.aud.pause():TOUR.aud.play().catch(()=>{})}tuRender()};
$('#tuSnd').onclick=()=>{TOUR.voice=!TOUR.voice;if(!TOUR.voice)tuStopAudio();else if(TOUR.ph==='say')tuSpeak(TOUR.tok);tuRender()};
$('#tuTry').onclick=()=>{const st=TOUR.stop;if(!st||!st.open)return;const d=$('#'+st.open);if(d){d.open=true;TOUR.paused=true;if(TOUR.aud)TOUR.aud.pause();tuRender();tag('Tour paused. Press Resume to go on')}};
$('#bTour').onclick=()=>{if(TOUR.on){tourExit(false)}else tourOpen()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&TOUR.on)tourExit(false)});
/* the Journal shows how many stops were seen */
if(typeof renderJournal==='function'){const _rjT=renderJournal;renderJournal=function(){_rjT();const el=$('#jList');if(el&&!el.querySelector('.tourLn')){const d=document.createElement('div');d.className='tourLn note';d.textContent='Tour '+SV.tour.seen.length+'/'+TOUR_STOPS.length+' stops seen';el.appendChild(d)}}}

/* ---------- landmarks for the stops that had none (T4): the Dashboard table, the notice board, the guide signpost, floating music notes ---------- */
const TOUR_PROPS={g:[],rings:[],notes:[]};
(function(){
 const stoneM=mat(0xAEB8E0),woodM=mat(0xFFE2C9),darkM=mat(0x8B6F5A);
 const place=(g,P,x,z,r,col)=>{const dk=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.03,32),new THREE.MeshStandardMaterial({color:col,roughness:.6,emissive:col,emissiveIntensity:.35}));dk.position.y=.02;g.add(dk);const gl=spk(col,1.1);gl.material.opacity=.3;gl.position.y=1.5;g.add(gl);g.scale.setScalar(1.35);g.position.set(x,0,z);P.add(g);TOUR_PROPS.g.push(g);if(r)obst.push({x:P===vil?VX+x:x,z,r:r*1.35,loc:P===vil?'village':'home'})};
 /* Dashboard: a stone table with three rings (memory, battery, network) */
 const tb=new THREE.Group(),top=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.08,20),stoneM),leg=new THREE.Mesh(new THREE.CylinderGeometry(.14,.2,.4,12),stoneM);
 top.position.y=.44;leg.position.y=.2;tb.add(top,leg);
 [0xC9F0DA,0xFFD9C4,0xCFE2FF].forEach((c,i)=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,8,24),new THREE.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.25}));r.position.set((i-1)*.32,.78,0);tb.add(r);TOUR_PROPS.rings.push(r)});
 const tg=spk(0xFFF0B8,1.4);tg.position.y=.8;tb.add(tg);place(tb,island,-0.5,-2.5,.55,0xFFB36B);
 /* Quick note: a notice board with pinned notes */
 const nb=new THREE.Group();[-.5,.5].forEach(s=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,.9,8),woodM);p.position.set(s,.45,0);nb.add(p)});
 const bd=new THREE.Mesh(GBOX,woodM);bd.scale.set(1.3,.7,.06);bd.position.set(0,.8,0);nb.add(bd);
 [[-.35,.88,0xFFF0B8],[.05,.78,0xFFB7C9],[.38,.9,0xC9F0DA]].forEach(a=>{const n=new THREE.Mesh(GBOX,new THREE.MeshStandardMaterial({color:a[2],roughness:.8}));n.scale.set(.28,.3,.02);n.position.set(a[0],a[1],.05);n.rotation.z=(a[0]>0?-.08:.07);nb.add(n)});
 place(nb,island,-0.5,5.5,.6,0x6FD6A8);
 /* Guides: a signpost with three arrows */
 const sp=new THREE.Group(),po=new THREE.Mesh(new THREE.CylinderGeometry(.05,.06,1.4,8),woodM);po.position.y=.7;sp.add(po);
 [[0xFFB7C9,1.15,.35],[0xC9F0DA,.95,-.1],[0xCFE2FF,.75,-.55]].forEach((a,i)=>{const ar=new THREE.Mesh(GBOX,mat(a[0],.7));ar.scale.set(.7,.17,.05);ar.position.set(.28*(i%2?-1:1),a[1],0);ar.rotation.y=a[2];sp.add(ar)});
 place(sp,vil,0,.8,.4,0x7FB2FF);
 /* Music: three floating notes over the pond */
 for(let i=0;i<3;i++){const n=new THREE.Group(),hd=new THREE.Mesh(GSPH,new THREE.MeshStandardMaterial({color:[0xFFB7C9,0xE2D6FF,0xC9F0DA][i],roughness:.4,emissive:[0xFFB7C9,0xE2D6FF,0xC9F0DA][i],emissiveIntensity:.3})),st=new THREE.Mesh(GBOX,darkM),fl=new THREE.Mesh(GBOX,darkM);
  hd.scale.set(.12,.09,.09);st.scale.set(.025,.3,.025);st.position.set(.1,.16,0);fl.scale.set(.1,.03,.025);fl.position.set(.15,.3,0);n.add(hd,st,fl);n.position.set(4.86+(i-1)*.55,1.4,2.34);n.userData.p=i;island.add(n);TOUR_PROPS.notes.push(n)}
})();
const _tourPropS=santaStep;santaStep=function(dt){_tourPropS(dt);if(S.loc!=='home'&&S.loc!=='village')return;TOUR_PROPS.rings.forEach((r,i)=>{r.rotation.y+=RM?0:dt*(.8+i*.3);r.rotation.x=RM?0:Math.sin(T*1.2+i)*.25});
 TOUR_PROPS.notes.forEach((n,i)=>{n.visible=S.loc==='home';if(!RM){n.position.y=1.4+Math.sin(T*1.6+i*1.7)*.18;n.rotation.y=Math.sin(T*.8+i)*.5}})};
