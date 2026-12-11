/* ================= N2: the kitchen (feeding) =================
   Tap the Kitchen: Lumi comes to the table and a food tray opens. Tap a food and it floats to her mouth, or drag it up onto her
   (she leans in as it gets close). She sniffs, chews three bites with a real chewing mouth, then reacts to what it was: her
   favourite (a happy twirl and hearts), a food she is not keen on (a funny face, then a shrug), something sour or cool (comic),
   or a plain "yum". Foods are data. Fullness is gentle: when she is full she says so politely and offers a game instead; there is
   no hunger meter that can run out, nothing to feed on a schedule, and nothing is lost while you are away.
   New foods unlock from closeness, from other worlds (a fish from Dockside Cove, a star-fruit from a dragon flight) and from the season. */
const NK_FD=[
 {id:'apple',n:'Apple',e:'\u{1F34E}',kind:'snack',c:0xE8473F,u:{s:1}},
 {id:'berries',n:'Berries',e:'\u{1F353}',kind:'snack',c:0xD0456F,u:{s:1}},
 {id:'toast',n:'Toast',e:'\u{1F35E}',kind:'meal',c:0xE0B070,u:{s:1}},
 {id:'soup',n:'Soup',e:'\u{1F372}',kind:'meal',c:0xF2A04A,taste:'warm',u:{s:1}},
 {id:'cookie',n:'Cookie',e:'\u{1F36A}',kind:'treat',c:0xC48A52,u:{s:1}},
 {id:'milk',n:'Milk',e:'\u{1F95B}',kind:'drink',c:0xF4F8FF,u:{s:1}},
 {id:'lemon',n:'Lemon',e:'\u{1F34B}',kind:'snack',c:0xFFE14A,taste:'sour',u:{s:1}},
 {id:'mint',n:'Mint leaf',e:'\u{1F33F}',kind:'snack',c:0x66CC88,taste:'cool',u:{s:1}},
 {id:'honey',n:'Honey',e:'\u{1F36F}',kind:'treat',c:0xF0A92A,u:{cl:2},hint:'Get a little closer to Lumi'},
 {id:'fish',n:'Fish',e:'\u{1F41F}',kind:'meal',c:0x7FB6D9,u:{cove:1},hint:'Catch a fish in Dockside Cove'},
 {id:'starfruit',n:'Star-fruit',e:'⭐',kind:'snack',c:0xFFD23F,u:{stars:1},hint:'Collect a sky star on a dragon flight'},
 {id:'pie',n:'Pumpkin pie',e:'\u{1F967}',kind:'treat',c:0xE8893A,u:{cl:3},hint:'Get really close to Lumi'},
 {id:'ginger',n:'Gingerbread',e:'\u{1F3E0}',kind:'treat',c:0xC98A4B,u:{dec:1},hint:'A December treat'},
 {id:'cocoa',n:'Hot cocoa',e:'☕',kind:'drink',c:0x7A4A36,taste:'warm',u:{dec:1},hint:'A December treat'},
 {id:'cane',n:'Candy cane',e:'\u{1F36C}',kind:'treat',c:0xF0384A,u:{dec:1},hint:'A December treat'}];
const NK_FDIDS=NK_FD.map(f=>f.id);
{const s=SV.nk,ok=id=>NK_FDIDS.includes(id),pickFrom=a=>a[Math.floor(Math.random()*a.length)];
 s.fd=(s.fd&&typeof s.fd==='object'&&!Array.isArray(s.fd))?Object.fromEntries(Object.entries(s.fd).filter(([k,v])=>ok(k)&&Number.isInteger(v)&&v>=0&&v<1e4)):{};
 s.fu=(Array.isArray(s.fu)?s.fu:[]).filter(ok).slice(0,40);
 if(!ok(s.fav))s.fav=pickFrom(['apple','berries','toast','soup','cookie','milk']);
 if(!ok(s.dis)||s.dis===s.fav)s.dis=pickFrom(['mint','toast','milk','soup'].filter(x=>x!==s.fav));
 s.fr=s.fr?1:0}
NM.full=0;
const FED={open:0,busy:0,food:null,item:null,ph:'',t0:0,bites:0,out:'',drag:null,near:0,pend:null,meshes:{},tsum:0};
const fedUnlocked=f=>{const u=f.u;if(u.s)return true;if(u.cl)return nmLvl()>=u.cl;if(u.cove)return!!(SV.cv&&SV.cv.n>0);if(u.stars)return!!(SV.dw&&SV.dw.st>0);if(u.dec)return new Date().getMonth()===11;return false};
function fedCheck(quiet){NK_FD.forEach(f=>{if(fedUnlocked(f)&&!SV.nk.fu.includes(f.id)){SV.nk.fu.push(f.id);if(!f.u.s&&!quiet){card('New food: '+f.n,RM?1.6:2.4);if(sfx.plink)sfx.plink()}}});}
/* --- little food models, drawn in code --- */
function fedMesh(id){if(FED.meshes[id])return FED.meshes[id];const g=new THREE.Group(),m=(c,r=.7)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
 const P=(geo,c,x,y,z,sx=1,sy=sx,sz=sx,rz=0)=>{const o=new THREE.Mesh(geo,m(c));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.z=rz;g.add(o);return o},S=nkSph,B=nkBox,C=nkCyl;
 if(id==='apple'){P(S,0xE8473F,0,0,0,.5,.46,.5);P(C,0x7A5A3A,0,.5,0,.03,.16,.03);P(S,0x6CC070,.14,.48,0,.12,.05,.07,.5)}
 else if(id==='berries'){[[0,0,0],[.28,-.05,.05],[-.25,-.08,.08]].forEach(p=>P(S,0xD0456F,p[0],p[1],p[2],.22));P(S,0x6CC070,0,.2,0,.1,.04,.1)}
 else if(id==='toast'){P(B,0xE0B070,0,0,0,.8,.8,.16);P(B,0xFFE3B0,0,0,.02,.6,.6,.16);P(S,0xE0B070,0,.42,0,.4,.2,.08)}
 else if(id==='soup'){P(S,0xFFFFFF,0,0,0,.5,.3,.5);P(C,0xF2A04A,0,.14,0,.42,.04,.42);P(S,0x6CC070,.1,.2,0,.07)}
 else if(id==='cookie'){P(C,0xC48A52,0,0,0,.45,.07,.45);[[.15,.1],[-.15,.12],[0,-.18],[.2,-.1]].forEach(p=>P(S,0x5A3A28,p[0],.08,p[1],.07))}
 else if(id==='milk'){P(C,0xF4F8FF,0,0,0,.28,.4,.28);P(C,0xFFFFFF,0,.38,0,.24,.04,.24)}
 else if(id==='lemon'){P(S,0xFFE14A,0,0,0,.5,.36,.36);P(S,0xFFE14A,.5,0,0,.1,.08,.08);P(S,0xFFE14A,-.5,0,0,.1,.08,.08)}
 else if(id==='mint'){P(S,0x66CC88,.14,.05,0,.32,.1,.18,.4);P(S,0x4FB872,-.14,.05,0,.32,.1,.18,-.4);P(C,0x4A9A60,0,-.15,0,.03,.3,.03)}
 else if(id==='honey'){P(C,0xF0A92A,0,0,0,.34,.42,.34);P(C,0x7A5A3A,0,.44,0,.36,.07,.36);P(S,0xF0A92A,.2,.42,0,.07,.16,.07)}
 else if(id==='fish'){P(S,0x7FB6D9,0,0,0,.5,.26,.18);P(B,0x6AA3C8,-.52,0,0,.22,.26,.04,.6);P(S,0xFFFFFF,.3,.05,.13,.06);P(S,0x1C1C1E,.31,.05,.16,.03)}
 else if(id==='starfruit'){for(let i=0;i<5;i++){const a=i/5*PI*2;P(S,0xFFD23F,Math.sin(a)*.2,Math.cos(a)*.2,0,.14,.2,.1,-a)}P(S,0xFFE680,0,0,0,.18,.18,.1)}
 else if(id==='pie'){P(C,0xE8893A,0,0,0,.45,.14,.45);P(new THREE.TorusGeometry(1,.18,8,20),0xC96A28,0,.12,0,.45,.45,.45).rotation.x=PI/2;P(S,0xFFF1D6,0,.2,0,.14,.06,.14)}
 else if(id==='ginger'){P(S,0xC98A4B,0,-.1,0,.28,.34,.1);P(S,0xC98A4B,0,.32,0,.18,.18,.1);P(S,0xFFFFFF,-.05,.34,.1,.03);P(S,0xFFFFFF,.05,.34,.1,.03);P(S,0xF0384A,0,0,.1,.04);P(S,0xF0384A,0,-.15,.1,.04)}
 else if(id==='cocoa'){P(C,0xFFF1E6,0,0,0,.3,.34,.3);P(C,0x7A4A36,0,.34,0,.26,.02,.26);P(new THREE.TorusGeometry(1,.2,6,14),0xFFF1E6,.34,0,0,.16,.16,.16);P(S,0xFFFFFF,-.06,.42,0,.1);P(S,0xFFFFFF,.1,.42,.05,.08)}
 else if(id==='cane'){P(C,0xF0384A,0,-.05,0,.07,.45,.07);P(new THREE.TorusGeometry(1,.3,6,12,PI),0xFFFFFF,-.15,.4,0,.16,.16,.16);P(C,0xFFFFFF,0,.1,0,.075,.06,.075);P(C,0xFFFFFF,0,-.25,0,.075,.06,.075)}
 g.visible=false;scene.add(g);FED.meshes[id]=g;return g}
/* --- the tray --- */
const fedEl=document.createElement('div');fedEl.id='nkFood';fedEl.hidden=true;fedEl.setAttribute('role','dialog');fedEl.setAttribute('aria-label','Kitchen: food tray');
fedEl.innerHTML='<div class="bkHd"><b>Kitchen</b><span id="nkTum" role="img" aria-label="Tummy"><i></i></span><button type="button" class="b" id="nkFBack">Back</button></div><div id="nkFRow" role="list"></div><p class="bkHint" id="nkFH">Tap a food, or drag it up onto Lumi.</p>';
$('#menu').parentElement.appendChild(fedEl);
const fedGhost=document.createElement('div');fedGhost.id='nkGhost';fedGhost.hidden=true;fedGhost.setAttribute('aria-hidden','true');document.body.appendChild(fedGhost);
{const css=document.createElement('style');css.textContent='#nkFood{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(560px,calc(100% - 24px));z-index:7;background:rgba(255,255,255,.95);backdrop-filter:blur(8px);border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font-size:14px;color:#3d3431}#nkFood[hidden]{display:none}#nkFood .bkHd{display:flex;align-items:center;gap:8px}#nkFood .bkHd b{flex:1}#nkFood .b{min-height:44px;padding:4px 14px}#nkTum{display:block;width:70px;height:10px;border-radius:6px;background:rgba(0,0,0,.1);overflow:hidden}#nkTum i{display:block;height:100%;width:0;background:#FFB02E;border-radius:6px;transition:width .4s}#nkFRow{display:flex;gap:8px;overflow-x:auto;padding:8px 2px 4px;scrollbar-width:none;touch-action:pan-x}#nkFRow::-webkit-scrollbar{display:none}.nkFb{flex:0 0 auto;width:68px;min-height:68px;border:0;border-radius:18px;background:#FFE9DD;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 11px system-ui,sans-serif;color:#3d3431;cursor:pointer;position:relative;touch-action:pan-x;-webkit-user-select:none;user-select:none}.nkFb b{font-size:26px;line-height:1;font-weight:400}.nkFb.lk{opacity:.55;background:#EEE}.nkFb.fv::after{content:"\\2665";position:absolute;top:3px;right:6px;color:#FF5C8A;font-size:13px}.nkFb:active{transform:scale(.95)}#nkFood .bkHint{margin:4px 2px 0;font-size:12px;opacity:.85}#nkGhost{position:fixed;z-index:50;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;font-size:48px;line-height:64px;text-align:center;pointer-events:none;filter:drop-shadow(0 4px 8px rgba(60,30,80,.3))}#nkGhost[hidden]{display:none}@media(max-height:450px){#nkFood{padding:6px 10px}.nkFb{width:60px;min-height:56px}#nkFood .bkHint{display:none}}';document.head.appendChild(css)}
function fedRender(){const row=$('#nkFRow');row.innerHTML='';NK_FD.forEach(f=>{const lk=!SV.nk.fu.includes(f.id);const b=document.createElement('button');b.type='button';b.dataset.id=f.id;b.className='nkFb'+(lk?' lk':'')+(SV.nk.fr&&f.id===SV.nk.fav?' fv':'');b.setAttribute('role','listitem');
  b.setAttribute('aria-label',lk?'Locked food. '+f.hint:f.n+(SV.nk.fr&&f.id===SV.nk.fav?', her favourite':''));b.innerHTML='<b>'+(lk?'\u{1F512}':f.e)+'</b>'+(lk?'?':f.n);row.appendChild(b)});
 $('#nkTum i').style.width=Math.round(Math.min(1,NM.full)*100)+'%'}
/* --- open / close --- */
function fedOpen(){if(FED.open)return;FED.open=1;fedCheck(false);fedRender();fedEl.hidden=false;nkEl.hidden=true;ntCuddle(1);ntBar.hidden=true;NTH.idle=T+1e6;$('#nkFH').textContent=nmLvl()>=1?'Tap a food, or drag it up onto Lumi. A heart marks her favourite once you have found it.':'Tap a food, or drag it up onto Lumi.'}
function fedClose(){if(!FED.open)return;FED.open=0;fedEl.hidden=true;if(NK.in)nkEl.hidden=false;NTH.idle=T;ntCuddle(0);if(FED.drag)fedDragEnd(null)}
$('#nkFBack').onclick=fedClose;
const _nkAtFd=nkAt;nkAt=function(id,q){if(id==='kitchen'){fedOpen();return}return _nkAtFd(id,q)};
for(const s of NK_ST)if(s.id==='kitchen')s.h='Tap a food and Lumi will eat it.';
/* --- taps and drags on the tray --- */
{let d=null;const row=$('#nkFRow');
 row.addEventListener('pointerdown',e=>{const b=e.target.closest('.nkFb');if(!b||d)return;d={id:b.dataset.id,x:e.clientX,y:e.clientY,pid:e.pointerId,drag:0,b}});
 row.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.pid)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.drag&&dy<-14&&Math.abs(dy)>Math.abs(dx)*1.1&&SV.nk.fu.includes(d.id)){d.drag=1;try{row.setPointerCapture(d.pid)}catch(x){}fedDragStart(d.id)}
  if(d.drag)fedDragMove(e.clientX,e.clientY)});
 const up=e=>{if(!d||e.pointerId!==d.pid)return;const dd=d;d=null;if(dd.drag){fedDragEnd([e.clientX,e.clientY]);return}
  if(Math.hypot(e.clientX-dd.x,e.clientY-dd.y)<14&&e.type!=='pointercancel')fedTap(dd.id)};
 row.addEventListener('pointerup',up);row.addEventListener('pointercancel',up)}
function fedTap(id){const f=NK_FD.find(x=>x.id===id);if(!f)return;if(!SV.nk.fu.includes(id)){tag(f.hint||'Not yet');return}fedFeed(id,null)}
function fedLumiXY(){const r=cv.getBoundingClientRect();const v=lumi.position.clone();v.y+=.9*Math.max(.6,lumi.scale.x/LS);v.project(cam);return[(v.x*.5+.5)*r.width+r.left,(-v.y*.5+.5)*r.height+r.top]}
function fedDragStart(id){const f=NK_FD.find(x=>x.id===id);FED.drag=f;FED.near=0;fedGhost.textContent=f.e;fedGhost.hidden=false}
function fedDragMove(x,y){fedGhost.style.transform='translate('+x+'px,'+(y-30)+'px)';const [lx,ly]=fedLumiXY(),near=Math.hypot(x-lx,y-ly)<120;
 if(near&&!FED.near&&!FED.busy){FED.near=1;const f=FED.drag;flash(f.kind==='treat'||f.id===SV.nk.fav?'excited':'curious',1.6);nkBabble('wow');if(f.kind==='treat')nkSay('Ooh, a treat?')}else if(!near)FED.near=0}
function fedDragEnd(pt){const f=FED.drag;FED.drag=null;fedGhost.hidden=true;FED.near=0;if(!f||!pt)return;const [lx,ly]=fedLumiXY();if(Math.hypot(pt[0]-lx,pt[1]-ly)<120)fedFeed(f.id,pt)}
/* --- feeding --- */
function fedMouth(v){mouth.getWorldPosition(v);return v}
const _fdV=new THREE.Vector3(),_fdV2=new THREE.Vector3();
function fedFeed(id,from){const f=NK_FD.find(x=>x.id===id);if(!f||FED.busy)return;if(S.asleep)wake();
 const need={meal:.35,snack:.15,treat:.2,drink:.1}[f.kind];
 if(NM.full>.85||(f.kind==='meal'&&NM.full>.55)){flash('shy',2);setPose('cheeks',1.4);nkBabble('hm');nkSay(nmPick(['Too full! Later?','Tummy says later','Full! Maybe a game?']));if(!FED.fullN){FED.fullN=1;nmFirst('full','a full tummy')}return}
 FED.busy=1;FED.food=f;FED.t0=T;FED.ph='fly';FED.bites=0;FED.tsum=0;
 FED.out=f.id===SV.nk.dis?'yuck':f.id===SV.nk.fav?'love':(f.taste||'like');
 const g=fedMesh(id);g.visible=true;FED.item=g;
 const k=lumi.scale.x/LS;g.position.set(lumi.position.x+(Math.random()-.5)*.6,lumi.position.y+2.3*k,lumi.position.z+1.0*k);g.scale.setScalar(.5*k);
 FED.sx=g.position.x;FED.sy=g.position.y;FED.sz=g.position.z;
 flash('curious',.7);nkBabble('wow')}
function fedFinish(){const f=FED.food,o=FED.out,p=new THREE.Vector3(lumi.position.x,lumi.position.y+1.3,lumi.position.z);FED.item.visible=false;
 const need={meal:.35,snack:.15,treat:.2,drink:.1}[f.kind];NM.full=Math.min(1,NM.full+need);NM.peck=Math.max(0,NM.peck-({meal:.4,snack:.18,treat:.15,drink:.1}[f.kind]));
 NM.joy=Math.min(1,NM.joy+(o==='love'?.15:o==='yuck'?-.04:.07));if(f.kind==='meal'||f.kind==='treat')NM.energy=Math.min(1,NM.energy+.04);nmMood();
 SV.nk.fd[f.id]=(SV.nk.fd[f.id]||0)+1;nmFirst('food-'+f.id,'tasting '+f.n.toLowerCase());
 if(o==='love'){flash('love',2.8);setPose('cheer',1.8);hopSmall();setTimeout(()=>NK.in&&hopSmall(),420);spawnBurst('heart',p,0xFFFFFF,{n:8,size:.38});nkBabble('happy');nkSay(nmPick(['Yummy!!','My favourite!','More?']));
  if(!SV.nk.fr&&SV.nk.fd[f.id]>=2){SV.nk.fr=1;setTimeout(()=>{tag('Her favourite is '+f.n.toLowerCase()+'!');fedRender()},900);nmFirst('fav-found','her favourite food')}}
 else if(o==='yuck'){flash('dizzy',1.6);kick(-.6);nkBabble('huff');nkSay(nmPick(['Bleh!','Whoa, weird!','...hm']));setTimeout(()=>{if(NK.in){flash('shy',2);setPose('cheeks',1.4);nkSay('Okay, okay...')}},1500);nmFirst('dislike','a food she is not keen on')}
 else if(o==='sour'){flash('giggle',2.2);setPose('cheeks',1.4);kick(.4);nkBabble('giggle');nkSay('Sour! Again?')}
 else if(o==='cool'){flash('awe',2.2);nkBabble('wow');nkSay('So cool!');spawnBurst('sparkle',p,0xBFF0FF,{n:6,size:.3})}
 else if(o==='warm'){flash('calm',2.4);setPose('cheeks',1.6);nkBabble('aww');nkSay('Warm...')}
 else{flash('happy',2.2);setPose('cheeks',1.6);nkBabble('happy');nkSay(nmPick(['Yum!','Mmm!','Tasty','So good']));if(f.kind==='treat')spawnBurst('sparkle',p,0xFFD36A,{n:5,size:.28})}
 save();fedRender();FED.ph='done';FED.t0=T}
/* --- per frame --- */
EXPR.chew={aw:1,blush:.7,mouth:.3};
const _santaFd=santaStep;santaStep=function(dt){_santaFd(dt);
 if(!NK.in){if(FED.open){FED.open=0;fedEl.hidden=true;fedGhost.hidden=true;FED.drag=null}if(FED.busy&&FED.item){FED.item.visible=false;FED.busy=0}return}
 NM.full=Math.max(0,NM.full-dt*.004);
 if(FED.open){NTH.idle=T+1e6;ntBar.hidden=true;nkEl.hidden=true;if(T>FED.tv){FED.tv=T+1.5;const w=Math.round(Math.min(1,NM.full)*100);if($('#nkTum i').style.width!==w+'%')$('#nkTum i').style.width=w+'%';fedCheck(false)}}
 if(!FED.busy)return;const g=FED.item,k=lumi.scale.x/LS,f=FED.food;
 if(FED.ph==='fly'){const u=Math.min(1,(T-FED.t0)/(RM?.25:.5)),e=1-Math.pow(1-u,3);fedMouth(_fdV);g.position.set(lerp(FED.sx,_fdV.x,e),lerp(FED.sy,_fdV.y,e)+Math.sin(u*PI)*.5*k,lerp(FED.sz,_fdV.z,e));g.rotation.y+=dt*3;
  if(u>=.7)flash('surprised',.4);if(u>=1){FED.ph='chew';FED.t0=T;FED.bites=0;nkBabble('hm')}}
 else if(FED.ph==='chew'){const el=T-FED.t0,b=Math.floor(el/.62);fedMouth(_fdV);g.position.copy(_fdV);g.position.z+=.05*k;g.scale.setScalar(.5*k*Math.max(.05,1-b/3)*(.92+.08*Math.sin(el*18)));
  EXPR.chew.mouth=.12+.3*Math.abs(Math.sin(el*Math.PI/.31));EXPR.chew.aw=FED.out==='yuck'?0:1;
  if(FED.out==='yuck'&&b>=1)flash('dizzy',.3);else if(FED.out==='sour'&&b<2)flash('spooked',.3);else flash('chew',.3);
  if(b>FED.bites){FED.bites=b;if(b<3){kick(FED.out==='sour'?-.5:.16);nkBabble(FED.out==='yuck'?'huff':'hm');spawnBurst('sparkle',_fdV,f.c,{n:3,size:.16})}}
  if(b>=3)fedFinish()}
 else if(FED.ph==='done'){if(T-FED.t0>(RM?1.2:2)){FED.busy=0;FED.item=null}}};
FED.tv=0;
window.foodDebug={FED,feed:fedFeed,open:fedOpen,close:fedClose,check:fedCheck,foods:NK_FD,unlocked:fedUnlocked,render:fedRender};
fedCheck(true);
NM_W.push({id:'rumble',w:()=>NM.peck>.5?2:0,a:()=>{flash('surprised',1);kick(-.3);nkBabble('boop');nkSay('Tummy rumble!')}});
