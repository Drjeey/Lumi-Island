/* ================= M1: music =================
   Original music, synthesised live with Web Audio (no files, nothing borrowed). Off until the player turns on
   "Music" in the Menu (a tap, so the browser allows sound). Separate from Sound (the short cues) and with its own
   volume, saved. One theme per place, cross-fading when Lumi travels:
   home, Frozen Village, Santa's Workshop, Book World (library + one per genre shelf), Focus sessions,
   the Frost King and Corrupted Santa. It ducks under the tour voice and while a novel is read, and is
   suspended while the tab is hidden. Nothing here can fail the game: if audio is unavailable it stays silent. */
const MU={on:false,v:.5,ctx:null,master:null,cur:null,duck:1,noise:null,tick:0};
(function(){const u=RAW_SAVE.music||{};MU.v=typeof u.v==='number'?Math.min(1,Math.max(0,u.v)):.5;SV.music={v:MU.v}})();
/* chord sets, as semitones above each theme's root note */
const MU_MAJ=[[0,4,7,14],[-5,-1,2,7],[-3,0,4,9],[-7,-3,0,5]];
const MU_LYD=[[0,4,7,11],[2,6,9,14],[0,4,7,11],[-5,-1,2,6]];
const MU_MIN=[[0,3,7,10],[-4,0,3,7],[3,7,10,14],[-2,2,5,8]];
/* bpm, root note (MIDI), chords, arp pattern (8 eighth notes, indexes into the chord tones, -1 rest), arp octave,
   waveform, and levels for pad, arp, bass, drum tick; cut = low-pass cutoff in Hz. Mostly major and lively. */
const MU_T={
 home:    {bpm:100,root:64,ch:MU_MAJ,arp:[0,2,4,2,5,4,2,1],oct:12,w:'triangle',pad:.03,ap:.055,bass:.035,tick:.012,cut:4200},
 village: {bpm:92, root:67,ch:MU_LYD,arp:[4,-1,6,5,-1,6,7,-1],oct:12,w:'sine',pad:.03,ap:.06,bass:.03,tick:.01,cut:5000},
 workshop:{bpm:116,root:65,ch:MU_MAJ,arp:[0,2,4,2,0,2,4,6],oct:12,w:'triangle',pad:.03,ap:.055,bass:.04,tick:.025,cut:4500},
 focus:   {bpm:66, root:60,ch:MU_MAJ,arp:[0,-1,2,-1,4,-1,2,-1],oct:12,w:'sine',pad:.035,ap:.04,bass:.025,tick:0,cut:2600},
 lib:     {bpm:88, root:62,ch:MU_MAJ,arp:[0,-1,2,3,-1,2,4,-1],oct:12,w:'sine',pad:.03,ap:.05,bass:.03,tick:0,cut:3600},
 fantasy: {bpm:104,root:62,ch:MU_LYD,arp:[0,2,4,5,4,2,6,4],oct:12,w:'triangle',pad:.03,ap:.055,bass:.035,tick:.012,cut:4500},
 action:  {bpm:132,root:57,ch:MU_MAJ,arp:[0,0,2,0,4,0,2,4],oct:0,w:'sawtooth',pad:.025,ap:.03,bass:.07,tick:.05,cut:2200},
 mystery: {bpm:76, root:61,ch:MU_MIN,arp:[-1,-1,3,-1,2,-1,4,-1],oct:12,w:'sine',pad:.04,ap:.045,bass:.035,tick:0,cut:2200},
 scifi:   {bpm:110,root:60,ch:MU_LYD,arp:[0,2,4,6,4,2,0,2],oct:12,w:'square',pad:.025,ap:.022,bass:.04,tick:.025,cut:2600},
 romance: {bpm:84, root:65,ch:MU_MAJ,arp:[0,2,3,2,4,2,3,1],oct:12,w:'sine',pad:.035,ap:.05,bass:.03,tick:0,cut:3800},
 adventure:{bpm:122,root:55,ch:MU_MAJ,arp:[0,-1,2,4,-1,2,4,5],oct:12,w:'triangle',pad:.03,ap:.055,bass:.05,tick:.035,cut:4200},
 king:    {bpm:104,root:50,ch:MU_MIN,arp:[0,-1,-1,2,-1,-1,4,-1],oct:12,w:'sawtooth',pad:.035,ap:.03,bass:.08,tick:.05,cut:1700},
 santa:   {bpm:124,root:52,ch:MU_MIN,arp:[0,3,-1,3,2,-1,4,-1],oct:12,w:'triangle',pad:.03,ap:.05,bass:.05,tick:.04,cut:2800}};
const muHz=m=>440*Math.pow(2,(m-69)/12);
function muCtx(){if(MU.ctx)return MU.ctx;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
 try{MU.ctx=new A();MU.master=MU.ctx.createGain();MU.master.gain.value=0;MU.master.connect(MU.ctx.destination);
  const n=MU.ctx.createBuffer(1,MU.ctx.sampleRate*.3,MU.ctx.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;MU.noise=n}catch(e){MU.ctx=null}
 return MU.ctx}
function muLevel(){if(!MU.master)return;const c=MU.ctx;MU.master.gain.setTargetAtTime(MU.on?MU.v*.5*MU.duck:0,c.currentTime,.35)}
/* one note: oscillator with a soft attack and an exponential fade, into the theme's filter */
function muNote(th,f,t,dur,type,vol,att){const c=MU.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(th.f);o.start(t);o.stop(t+dur+.05)}
function muNoise(th,t,dur,vol,hp){const c=MU.ctx,s=c.createBufferSource(),g=c.createGain(),h=c.createBiquadFilter();s.buffer=MU.noise;h.type='highpass';h.frequency.value=hp;
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(h);h.connect(g);g.connect(th.g);s.start(t);s.stop(t+dur+.02)}
function muStep(th){const d=th.d,c=MU.ctx,sd=60/d.bpm/2,n=th.n++,s=n%8,bar=Math.floor(n/8)%d.ch.length,ch=d.ch[bar],t=th.t;th.t+=sd;
 if(s===0){ch.forEach((m,i)=>muNote(th,muHz(d.root+m-12),t,sd*7,'triangle',d.pad*(i?1:1.2),.5))}
 if(d.bass&&(s===0||s===4))muNote(th,muHz(d.root+ch[0]-24),t,sd*3.4,'sine',d.bass,.02);
 const tones=ch.concat(ch.map(x=>x+12)),ix=d.arp[s];
 if(ix>=0&&Math.random()<.92)muNote(th,muHz(d.root+tones[ix%tones.length]+d.oct),t,sd*2.2,d.w,d.ap,.01);
 if(d.tick>0){if(s%4===0){const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);g.gain.setValueAtTime(d.tick*2.4,t);g.gain.exponentialRampToValueAtTime(.0001,t+.14);o.connect(g);g.connect(th.g);o.start(t);o.stop(t+.16)}
  else if(s%2===1)muNoise(th,t,.04,d.tick*.8,6000)}}
function muStart(id){const c=muCtx();if(!c||!MU_T[id])return;if(c.state==='suspended')c.resume().catch(()=>{});
 const old=MU.cur,th={id,d:MU_T[id],g:c.createGain(),f:c.createBiquadFilter(),n:0,t:c.currentTime+.1,iv:0};
 th.f.type='lowpass';th.f.frequency.value=th.d.cut;th.f.connect(th.g);th.g.gain.value=0;th.g.connect(MU.master);th.g.gain.setTargetAtTime(1,c.currentTime,.7);
 th.iv=setInterval(()=>{if(MU.ctx.state!=='running')return;if(th.t<MU.ctx.currentTime)th.t=MU.ctx.currentTime+.05;while(th.t<MU.ctx.currentTime+.45)muStep(th)},120);
 MU.cur=th;if(old)muStop(old)}
function muStop(th){clearInterval(th.iv);try{th.g.gain.setTargetAtTime(0,MU.ctx.currentTime,.7)}catch(e){}setTimeout(()=>{try{th.g.disconnect();th.f.disconnect()}catch(e){}},4500)}
/* which theme fits the moment */
function muWant(){
 if(typeof SAN!=='undefined'&&SAN.active)return'santa';
 if(typeof KING!=='undefined'&&(KING.active||KING.cine))return'king';
 if(FS.mode==='focus'||FS.mode==='break')return'focus';
 if(typeof WS!=='undefined'&&WS.open)return'workshop';
 if(S.loc==='books')return(typeof BK!=='undefined'&&BK.zone&&MU_T[BK.zone])?BK.zone:'lib';
 if(S.loc==='village')return'village';
 if(S.loc==='bridge')return MU.cur?MU.cur.id:'home';
 return'home'}
function muTick(){
 if(MU.ctx){if(document.hidden&&MU.ctx.state==='running')MU.ctx.suspend().catch(()=>{});else if(!document.hidden&&MU.on&&MU.ctx.state==='suspended')MU.ctx.resume().catch(()=>{})}
 const quiet=(typeof TOUR!=='undefined'&&TOUR.on&&TOUR.voice&&TOUR.ph==='say'&&!TOUR.paused)||(typeof BK!=='undefined'&&!!BK.reading);
 const d=quiet?.3:1;if(d!==MU.duck){MU.duck=d;muLevel()}
 if(!MU.on)return;const w=muWant();if(!MU.cur||MU.cur.id!==w)muStart(w)}
function muSet(on){MU.on=on;const b=$('#mMus');b.setAttribute('aria-pressed',String(on));b.textContent='Music: '+(on?'on':'off');
 if(on){if(!muCtx()){MU.on=false;b.setAttribute('aria-pressed','false');b.textContent='Music: unavailable';return}MU.ctx.resume().catch(()=>{});muLevel();muTick()}
 else{muLevel();if(MU.cur){muStop(MU.cur);MU.cur=null}}}
/* Menu: a Music button and a volume slider under Sound */
$('#mSnd').insertAdjacentHTML('afterend','<button class="b" id="mMus" type="button" aria-pressed="false">Music: off</button><label id="mMusL">Music volume <input id="mMusV" type="range" min="0" max="100" step="5" aria-label="Music volume"></label>');
$('#mMusV').value=Math.round(MU.v*100);
$('#mMus').onclick=()=>muSet(!MU.on);
$('#mMusV').oninput=e=>{MU.v=e.target.value/100;SV.music.v=MU.v;muLevel()};$('#mMusV').onchange=()=>save();
setInterval(muTick,500);
window.musicDebug={set:muSet,theme:id=>{if(MU_T[id]&&MU.on)muStart(id)},state:()=>({on:MU.on,theme:MU.cur&&MU.cur.id,ctx:MU.ctx&&MU.ctx.state,gain:MU.master&&MU.master.gain.value,duck:MU.duck})};
