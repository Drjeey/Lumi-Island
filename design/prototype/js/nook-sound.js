/* ================= Lumi's Nook: sound levels and the sound of the room =================
   One "Sound" button in the room's panel: sound and music on or off, and a level each for effects, Lumi's voice,
   the room and the music. The choice is kept. Everything is synthesised here; there are no sound files. */
const NSD={open:false,next:{bird:0,cricket:0,tick:0},amb:null};
const NSD_LV=[['fx','Effects'],['voice','Lumi\'s voice'],['room','Room sounds']];
{const r=RAW_SAVE.snd&&typeof RAW_SAVE.snd==='object'?RAW_SAVE.snd:{};
 for(const [k] of NSD_LV)if(typeof r[k]==='number')MIX[k]=clamp(r[k],0,1);
 SV.snd={on:r.on?1:0,fx:MIX.fx,voice:MIX.voice,room:MIX.room};
 if(r.on){snd=true;['#bSnd','#mSnd'].forEach(s=>$(s).setAttribute('aria-pressed','true'));$('#mSnd').textContent='Sound: on'}}
const nsdSave=()=>{SV.snd={on:snd?1:0,fx:MIX.fx,voice:MIX.voice,room:MIX.room};save()};
/* the switch in the pause menu is remembered too */
{const set=setSnd;setSnd=function(v){set(v);nsdSave();if(NSD.open)nsdRender()}}
/* a browser only lets sound start after a click or a key */
const nsdWake=()=>{if(snd&&AC&&AC.state==='suspended'&&!document.hidden)AC.resume().catch(()=>{})};
addEventListener('pointerdown',nsdWake,true);addEventListener('keydown',nsdWake,true);
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend().catch(()=>{});else nsdWake()});
{const babble=nkBabble;nkBabble=function(k){mixAs('voice',()=>babble(k))}}

/* --- the running sounds: rain on the window and the fan --- */
function nsdAmbient(){if(NSD.amb)return NSD.amb;AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const src=AC.createBufferSource();src.buffer=buf;src.loop=true;src.start();
 const make=(type,freq)=>{const f=AC.createBiquadFilter(),g=AC.createGain();f.type=type;f.frequency.value=freq;g.gain.value=0;src.connect(f);f.connect(g);g.connect(AC.destination);return g};
 return NSD.amb={rain:make('lowpass',1700),fan:make('lowpass',420),to:{rain:0,fan:0}}}
/* how loud each should be right now */
function nsdWant(){const on=snd&&NK.in&&!S.menu;return{rain:on&&decWx()==='rain'?(SV.nka.c?.02:.04)*MIX.room:0,fan:on&&DEC.fan&&DEC.items.fan.g.visible?.05*MIX.room:0}}
function nsdStep(){const w=nsdWant();if(!NSD.amb&&!w.rain&&!w.fan)return;const a=nsdAmbient();
 for(const k of ['rain','fan'])if(Math.abs(a.to[k]-w[k])>.0005){a.to[k]=w[k];a[k].gain.setTargetAtTime(w[k],AC.currentTime,.4)}}
/* now and then: birds by day, crickets by night, and the wall clock */
function nsdOccasional(){if(!snd||!NK.in||S.menu||NL.focus)return;const n=NSD.next,name=nlName(),wet=decWx()!=='clear';
 mixAs('room',()=>{
  if((name==='morning'||name==='afternoon')&&!wet&&!SV.nka.c&&T>n.bird){const first=!n.bird;n.bird=T+8+Math.random()*10;if(!first){const f=2100+Math.random()*900;[0,.13,.3].forEach((t,i)=>tone(f+i*180,f+520,.08,'sine',.012,t))}}
  if((name==='night'||name==='moonlight')&&!wet&&T>n.cricket){n.cricket=T+2.5+Math.random()*3.5;[0,.07,.14].forEach(t=>tone(4300,4250,.04,'triangle',.005,t))}
  if(DEC.items.clock.g.visible&&T>n.tick){n.tick=T+1;tone(1900,1500,.025,'square',.0035)}})}

/* --- the card --- */
const nsdEl=document.createElement('div');nsdEl.id='nkSound';nsdEl.hidden=true;nsdEl.setAttribute('role','dialog');nsdEl.setAttribute('aria-label','Sound');$('#menu').parentElement.appendChild(nsdEl);
const nsdBtn=document.createElement('button');nsdBtn.type='button';nsdBtn.className='b bkN';nsdBtn.id='nkSoundB';nsdBtn.textContent='Sound';$('#nkTools').appendChild(nsdBtn);
{const css=document.createElement('style');css.textContent='#nkSound{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(460px,calc(100% - 24px));box-sizing:border-box;z-index:7;background:rgba(255,255,255,.96);color:#3d3431;border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font:700 13px system-ui,sans-serif}#nkSound[hidden]{display:none}#nkSound div{display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap}#nkSound label{display:flex;align-items:center;gap:10px;min-height:34px}#nkSound label span{width:108px}#nkSound input{flex:1;min-width:0;accent-color:#7B5FD0}#nkSound button{min-height:36px;border:0;border-radius:12px;background:#F3ECFA;color:#3d3431;font:700 13px system-ui,sans-serif;padding:2px 14px;cursor:pointer}#nkSound button[aria-pressed=true]{background:#C9B6F0}#nkSound button:focus-visible,#nkSound input:focus-visible{outline:3px solid #5B3FB0;outline-offset:1px}';document.head.appendChild(css)}
const nsdSlider=(k,n,v)=>'<label><span>'+n+'</span><input type="range" min="0" max="100" step="5" data-v="'+k+'" value="'+Math.round(v*100)+'"></label>';
function nsdRender(){const had=nsdEl.contains(document.activeElement)?document.activeElement.dataset.a:'';
 nsdEl.innerHTML='<div><button type="button" data-a="snd" aria-pressed="'+snd+'">Sound: '+(snd?'on':'off')+'</button><button type="button" data-a="music" aria-pressed="'+MU.on+'">Music: '+(MU.on?'on':'off')+'</button><span style="flex:1"></span><button type="button" data-a="done">Done</button></div>'+NSD_LV.map(([k,n])=>nsdSlider(k,n,MIX[k])).join('')+nsdSlider('music','Music',MU.v);
 if(had){const b=nsdEl.querySelector('[data-a="'+had+'"]');b&&b.focus()}}
function nsdOpen(){if(NSD.open||!NK.in||NK.busy)return;nyCloseAll('');nkaClose();nkaStop();ntCuddle(0);NSD.open=true;nkEl.hidden=true;nsdEl.hidden=false;nsdRender();nsdEl.querySelector('button').focus({preventScroll:true})}
function nsdClose(){if(!NSD.open)return;NSD.open=false;nsdEl.hidden=true;if(NK.in)nkEl.hidden=false;cv.focus({preventScroll:true})}
NY_TR.push(['nsdOpen','nsdClose']);nsdBtn.onclick=nsdOpen;
nsdEl.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(a==='done')nsdClose();else if(a==='snd')setSnd(!snd);else{muSet(!MU.on);nsdRender()}};
nsdEl.oninput=e=>{const k=e.target.dataset.v;if(!k)return;const v=e.target.value/100;if(k==='music'){MU.v=v;SV.music.v=v;muLevel();$('#mMusV').value=e.target.value}else MIX[k]=v};
/* a short sample on letting go, so the level can be heard */
nsdEl.onchange=e=>{const k=e.target.dataset.v;if(!k)return;nsdSave();if(k==='fx')sfx.pop();else if(k==='voice')nkBabble('aww');else if(k==='room')mixAs('room',()=>[0,.13].forEach(t=>tone(2300,2900,.08,'sine',.03,t)))};
addEventListener('keydown',e=>{if(NSD.open&&!S.menu&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();nsdClose()}},true);

const _santaNSD=santaStep;santaStep=function(dt){_santaNSD(dt);if(!NK.in&&NSD.open)nsdClose();nsdStep();nsdOccasional()};
window.soundDebug={NSD,MIX,want:nsdWant,open:nsdOpen,close:nsdClose};
