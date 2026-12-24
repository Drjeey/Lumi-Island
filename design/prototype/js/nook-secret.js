/* ================= Lumi's Nook: secrets and things that work together =================
   Nine small surprises, found by putting two things together. Nothing can be lost or failed: each has a clue in the
   Secrets list, a faint twinkle now and then, and the bookshelf and notebook will read a clue out. A found secret
   plays again whenever it is set up again. */
const NKS={f:[],seen:null,pend:null,rest:{},fx:[],twinkle:0,float:0,open:false};
/* when: looked at every frame. act: the player's own action it follows (after a moment). at: where a twinkle shows */
const NKS_LIST=[
 {id:'sock',name:'The lost sock',clue:'Something soft is missing. Where do lost things hide?',at:()=>nksObj('bed'),when:()=>SV.nka.fd,quiet:true},
 {id:'wish',name:'A shooting star',clue:'Look out of the window after dark.',at:()=>[NKX,2.8,-NKR+.5],act:/^window\.gaze$/,ok:()=>nksDark()},
 {id:'lullaby',name:'Rain lullaby',clue:'Rain on the glass makes the bed extra cosy.',at:()=>nksObj('bed'),act:/^bed\.lie$/,ok:()=>decWx()==='rain',when:()=>NCR.sleeping&&decWx()==='rain'},
 {id:'disco',name:'Living room disco',clue:'A dance is better with a song on.',at:()=>nksObj('speaker'),act:/^(rug|dec-starrug)\.dance$/,ok:()=>ND.music},
 {id:'choir',name:'Fish choir',clue:'The fish like to listen too.',at:()=>nksObj('tank'),act:/^tank\.watch$/,ok:()=>ND.music},
 {id:'picnic',name:'Teddy\'s soft spot',clue:'The teddy would love somewhere squashy to sit beside.',at:()=>nksOut('teddy'),when:()=>!DEC.drag&&nksNear('teddy','beanbag',1.45)},
 {id:'sky',name:'Stars indoors',clue:'The little star light is shy while bigger lamps are on.',at:()=>nksOut('starlamp'),when:()=>nksDark()&&!NL.lamp&&!SV.nka.dl&&DEC.glow&&DEC.items.starlamp.g.visible},
 {id:'breeze',name:'Floating ball',clue:'What would a strong breeze do to something light and round?',at:()=>nksOut('fan'),when:()=>nksBreeze()},
 {id:'mighty',name:'Small but mighty',clue:'Something tiny is in a drawer. Try it on the tower.',at:()=>nksObj('drawer'),when:()=>{const m=NTY.by.marble;return!!SV.nka.mb&&!m.asleep&&Math.hypot(m.vx,m.vz)>1.2&&[0,1,2,3].some(i=>{const c=NTY.by['cube'+i];return Math.hypot(c.x-m.x,c.z-m.z)<.75})}}];
{const r=RAW_SAVE.nks&&Array.isArray(RAW_SAVE.nks.f)?RAW_SAVE.nks.f:[];NKS.f=NKS_LIST.map(s=>s.id).filter(id=>r.includes(id))}
SV.nks={f:NKS.f};

const nksDark=()=>nlName()==='night'||nlName()==='moonlight';
const nksObj=id=>{const t=actDebug.NKA.by[id];if(!t)return null;const b=nkaBounds(t);if(b.isEmpty())return null;return[(b.min.x+b.max.x)/2,b.max.y+.2,(b.min.z+b.max.z)/2]};
const nksOut=id=>{const o=DEC.items[id];return o.g.visible?[NKX+o.g.position.x,(o.tall||1)+.25,o.g.position.z]:null};
const nksNear=(a,b,d)=>{const p=DEC.items[a].g,q=DEC.items[b].g;return p.visible&&q.visible&&p.position.distanceTo(q.position)<d};
function nksBreeze(){const f=DEC.items.fan.g,b=NTY.by.beach;return DEC.fan&&f.visible&&!NTY.down&&Math.hypot(b.x-f.position.x,b.z-f.position.z)<1.7}

/* --- what each one looks like --- */
const nksGlow=(c,size)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));s.scale.set(size,size,1);s.visible=false;NKG.add(s);return s};
const nksDrop=f=>f.list.forEach(s=>{NKG.remove(s);s.material.dispose()});
/* a run of sprites that lasts a few seconds; k goes from 0 to 1 */
function nksFx(dur,list,move){NKS.fx.push({t:0,dur,list,move})}
const nksTune=(notes,gap=.22)=>notes.forEach((f,i)=>tone(f,f,.35,'sine',.045,i*gap));
/* stars painted across the walls while the room is set up for them */
const nksSky=[];for(let i=0;i<34;i++){const a=PI-1.9+(i*.618%1)*3.8,y=1.9+(i*.377%1)*2.4,s=nksGlow(i%5?0xFFF2B8:0xBFD8FF,.22+(i%4)*.09);s.position.set((NKR-.3)*Math.sin(a),y,(NKR-.3)*Math.cos(a));nksSky.push(s)}
const nksShow={
 wish(){const s=nksGlow(0xFFF6C8,1.1),wz=-NKR+.45;nksFx(2.2,[s],k=>{s.position.set(-1+k*2,3.7-k*1.5,wz);s.material.opacity=Math.sin(k*PI)});nksTune([784,988,1175,1568],.16);nkSay('A wish! Quick!',3)},
 lullaby(){nksTune([523,494,440,392,440,392],.5);for(let i=0;i<5;i++){const s=nksGlow(0xBFD8FF,.5),p=nksObj('bed');s.userData.d=i*.12;nksFx(5,[s],k=>{const q=clamp(k*1.6-s.userData.d,0,1);s.position.set(p[0]+Math.sin(q*6+i)*.5,p[1]+q*1.8,p[2]);s.material.opacity=Math.sin(q*PI)*.9})}nkSay('Rain song...',3)},
 disco(){const c=[0xFF6FA0,0x6FD6FF,0xFFE066,0x9AE59A,0xC9A0FF,0xFF9552];c.forEach((h,i)=>{const s=nksGlow(h,2.2);nksFx(9,[s],(k,t)=>{const a=i*PI/3+(RM?0:t*1.6);s.position.set(Math.sin(a)*2.6,.25,.2+Math.cos(a)*2.1);s.material.opacity=Math.min(1,(1-k)*5)*.85})});nksTune([523,659,784,659,880,784],.18);nkSay('Disco time!',3)},
 choir(){const p=nksObj('tank');for(let i=0;i<7;i++){const s=nksGlow(0x9FE3FF,.32);nksFx(5,[s],k=>{const q=(k*2+i/7)%1;s.position.set(p[0]+Math.sin(i*2.4)*.45,p[1]-.3+q*1.4,p[2]);s.material.opacity=(1-q)*(k<.9?1:0)})}nksTune([659,659,784,659,880,988],.3);nkSay('They are singing bubbles!',3)},
 picnic(){const p=nksOut('teddy');nkaBurst('heart',p[0],p[1],p[2],0xFFFFFF,7,.3);nksTune([440,554,659],.2);nkSay('Teddy is so comfy.',3)},
 sky(){nksTune([988,1319,1175,1568],.25);nkSay('The stars came inside!',3)},
 breeze(){nksTune([392,523,659,784],.1);nkSay('It flies!',3)},
 mighty(){const b=NTY.by;[0,1,2,3].forEach(i=>{const c=b['cube'+i];ntyShove(c,(Math.random()-.5)*4,3+Math.random()*2,(Math.random()-.5)*4)});nksTune([262,330,392,523,659],.09);nkSay('The little one did it!',3)},
 sock(){}};

/* --- the keepsake for finding them all --- */
const nksStar=nkaMesh(NKG,nplStarGeo,new THREE.MeshStandardMaterial({color:0xFFD36A,roughness:.3,metalness:.6,emissive:0xFFAA20,emissiveIntensity:.45}),(NKR-.3)*Math.sin(PI-.52),3.75,(NKR-.3)*Math.cos(PI-.52),1.5,1.5,1.5);
nksStar.rotation.y=-.52;

function nksFire(s){const first=!NKS.f.includes(s.id);if(T<(NKS.rest[s.id]||0))return;NKS.rest[s.id]=T+45;
 nksShow[s.id]();flash('awe',2.6);
 if(!first)return;NKS.f.push(s.id);SV.nks={f:NKS.f};save();if(NKS.open)nksRender();nksCount();
 nkaBurst('sparkle',S.x,1.9,S.z+.2,0xFFE066,10,.35);
 if(!s.quiet)tag('Secret found: '+s.name+' ('+NKS.f.length+' of '+NKS_LIST.length+')');
 if(NKS.f.length===NKS_LIST.length)setTimeout(()=>{tag('All secrets found! A golden star is on the wall.');sfx.pop&&sfx.pop()},3500)}
/* the next clue still to be solved */
const nksClue=()=>{const left=NKS_LIST.filter(s=>!NKS.f.includes(s.id));return left.length?left[Math.floor(Math.random()*left.length)].clue:'You found every secret here. Well done!'};

/* --- the Secrets card, opened from the room's panel --- */
const nksRow=document.createElement('div');nksRow.id='nkSecrets';nksRow.hidden=true;nksRow.setAttribute('role','dialog');nksRow.setAttribute('aria-label','Secrets');$('#menu').parentElement.appendChild(nksRow);
const nksBtn=document.createElement('button');nksBtn.type='button';nksBtn.className='b bkN';nksBtn.id='nkSecretB';$('#nkTools').appendChild(nksBtn);
{const css=document.createElement('style');css.textContent='#nkSecrets{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(600px,calc(100% - 24px));box-sizing:border-box;z-index:7;background:rgba(255,255,255,.96);color:#3d3431;border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font:13px system-ui,sans-serif}#nkSecrets[hidden]{display:none}#nkSecrets header{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;font-size:15px}#nkSecrets button{min-height:36px;border:0;border-radius:12px;background:#F3ECFA;color:#3d3431;font:700 13px system-ui,sans-serif;padding:2px 14px;cursor:pointer}#nkSecrets button:focus-visible{outline:3px solid #5B3FB0;outline-offset:1px}#nkSecrets ul{list-style:none;margin:0;padding:0;max-height:24vh;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));column-gap:12px}#nkSecrets li{padding:3px 2px;border-bottom:1px solid #0001}';document.head.appendChild(css)}
const nksCount=()=>{nksBtn.textContent='Secrets '+NKS.f.length+'/'+NKS_LIST.length};nksCount();
function nksRender(){nksRow.innerHTML='<header><b>Secrets '+NKS.f.length+' of '+NKS_LIST.length+'</b><button type="button">Done</button></header><ul tabindex="0">'+NKS_LIST.map(s=>'<li>'+(NKS.f.includes(s.id)?'⭐ <b>'+s.name+'</b>':'❔ '+s.clue)+'</li>').join('')+'</ul>'}
function nksOpen(){if(NKS.open||!NK.in||NK.busy)return;nyCloseAll('');nkaClose();nkaStop();ntCuddle(0);NKS.open=true;nkEl.hidden=true;nksRow.hidden=false;nksRender();nksRow.querySelector('button').focus({preventScroll:true})}
function nksClose(){if(!NKS.open)return;NKS.open=false;nksRow.hidden=true;if(NK.in)nkEl.hidden=false;cv.focus({preventScroll:true})}
NY_TR.push(['nksOpen','nksClose']);
nksBtn.onclick=nksOpen;
nksRow.onclick=e=>{if(e.target.closest('button'))nksClose()};
addEventListener('keydown',e=>{if(NKS.open&&!S.menu&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();nksClose()}},true);

/* --- per frame --- */
const _santaNKS=santaStep;santaStep=function(dt){_santaNKS(dt);
 if(!NK.in){nksClose();nksSky.forEach(s=>s.visible=false);NKS.fx.splice(0).forEach(nksDrop);NKS.pend=null;return}
 /* a new action the player chose: remember it, and see a moment later whether it was not cut short */
 const a=NKA.act;if(a!==NKS.seen){NKS.seen=a;NKS.pend=a&&!a.auto?{a,key:NKA.last,at:T+1.6}:null}
 const p=NKS.pend;if(p&&T>=p.at){NKS.pend=null;if(NKA.act===p.a){
  for(const s of NKS_LIST)if(s.act&&s.act.test(p.key)&&s.ok()){NKS.rest[s.id]=0;nksFire(s)}
  if(p.key==='books.read'||p.key==='note.doodle')setTimeout(()=>{if(NK.in)nkSay((p.key==='books.read'?'It says: ':'I drew a hint: ')+nksClue(),6)},2200)}}
 for(const s of NKS_LIST)if(s.when){const on=!!s.when();
  /* shown once each time it becomes true; the found sock needs no show */
  if(on&&!s.on&&!(s.quiet&&NKS.f.includes(s.id)))nksFire(s);s.on=on}
 /* the floating ball keeps bobbing for as long as the fan blows on it */
 if(nksBreeze()&&T>NKS.float){const b=NTY.by.beach,f=DEC.items.fan.g.position;NKS.float=T+1.1;ntyShove(b,(f.x-b.x)*.25+(Math.random()-.5)*.3,4.2,(f.z+1-b.z)*.35)}
 const starry=NKS_LIST.find(s=>s.id==='sky').on;nksSky.forEach((s,i)=>{s.visible=!!starry;if(starry)s.material.opacity=RM?.9:.55+.45*Math.sin(T*1.8+i*1.7)});
 nksStar.visible=NKS.f.length===NKS_LIST.length;
 for(let i=NKS.fx.length-1;i>=0;i--){const f=NKS.fx[i];f.t+=dt;const k=f.t/f.dur;if(k>=1){nksDrop(f);NKS.fx.splice(i,1);continue}f.list.forEach(s=>s.visible=true);f.move(k,f.t)}
 /* a faint twinkle over something with a secret still in it */
 if(T>NKS.twinkle){const wait=NKS.twinkle>0;NKS.twinkle=T+22+Math.random()*14;if(wait&&!NKA.menu&&!nkaTray()){const left=NKS_LIST.filter(s=>!NKS.f.includes(s.id)).map(s=>s.at()).filter(Boolean);
  if(left.length){const q=left[Math.floor(Math.random()*left.length)];nkaBurst('sparkle',q[0],q[1],q[2],0xFFE9A0,3,.2)}}}};

/* --- on her own, she notices the weather and what you put out --- */
nflDo('weather',()=>decWx()!=='clear'&&!SV.nka.c?1.5:0,200,()=>{nkSay(decWx()==='snow'?'Snow! I want to see.':'I can hear rain.');nflUse('window','gaze')});
/* only things that change nothing you set */
{const LIKE={teddy:'hug',cactus:'hi',globe:'spin',beanbag:'flop'};
 nflDo('admire',()=>Object.keys(LIKE).some(k=>DEC.items[k].g.visible)?1.2:0,100,()=>{const k=nmPick(Object.keys(LIKE).filter(q=>DEC.items[q].g.visible));nflUse('dec-'+k,LIKE[k])})}

window.secretDebug={NKS,list:NKS_LIST,fire:id=>{NKS.rest[id]=0;nksFire(NKS_LIST.find(s=>s.id===id))},sky:nksSky,star:nksStar};
