/* ================= Corrupted Santa: the secret boss (X5) =================
   Unlocked by the Heart of the Wood (X4): tap the glowing cracked lantern in the clearing. Lumi crosses to the
   Frozen Village where Santa waits, his lantern cracked and his coat gone dark. Soft rules as always: nothing is
   hurt, bumps only bounce, and the fight ends when he is calm.
   Santa is a big "rush" creature, so every verb, orb, beam, splash, Boing, Chain, Swarm, Aurora, dash, roll and
   brace already works on him. He has three stages, driven by his calm:
     1 Coal storm  (0-34%)   slow rushes: dash or roll to dodge, brace to counter
     2 Grumble guard (34-67%) two coal sprites shield him: calm both, then he can be calmed again, rushes faster
     3 Sad Santa   (67-100%) he slows and slumps: press and hold to soothe him */
ELEM.coal={eye:0xC9A6FF,spark:0xB08CFF,rim:{shape:'oct',place:'around',n:5,w:.13,h:.3,col:0x7A4FC0,flick:0}};
CREATURES.santa={id:'santa',name:'Corrupted Santa',body:'blob',element:'coal',behaviour:'rush',size:.95,calm:36,weakness:'warm',rarity:'boss',eyes:'pill',colors:{body:0x6B2A4A,eye:0xC9A6FF},drop:{stardust:30},hint:'His lantern cracked. Patience and warmth help.'};
(function(){const raw=RAW_SAVE;SV.santa={won:Math.max(0,Math.floor(+(raw.santa&&raw.santa.won)||0))}})();
const SAN={active:false,c:null,ph:0,tok:0,hud:0};
/* HUD */
const sanEl=document.createElement('div');sanEl.id='san';sanEl.hidden=true;
sanEl.innerHTML='<b>Santa</b><span id="sanP"></span><div class="bar"><i id="sanB" style="width:0"></i></div><button type="button" class="b" id="sanX" aria-label="Leave the fight">Leave</button><small id="sanH" role="status"></small>';
$('#menu').parentElement.appendChild(sanEl);
const SAN_HINT=['','Dash or roll away from his rush. Brace to counter.','Calm both coal sprites to break his guard','Press and hold to soothe him'];
function sanHud(){if(!SAN.active||!SAN.c)return;const c=SAN.c;$('#sanB').style.width=Math.round(c.calm/c.row.calm*100)+'%';$('#sanP').textContent=SAN.ph+'/3';sanEl.title=SAN_HINT[SAN.ph]||'';$('#sanH').textContent=SAN_HINT[SAN.ph]||''}
/* look: hat, beard, belt on the generic blob */
function santaDress(c){const S0=c.row.size,m=(col,r=.8)=>new THREE.MeshStandardMaterial({color:col,roughness:r});
const hat=new THREE.Mesh(new THREE.ConeGeometry(.55*S0,1.0*S0,18),m(0x7B2D4F));hat.position.set(.08*S0,2.0*S0,0);hat.rotation.z=-.3;
const br=new THREE.Mesh(new THREE.TorusGeometry(.52*S0,.1*S0,8,24),m(0xD8D0E0,.95));br.rotation.x=PI/2;br.position.y=1.62*S0;
const pom=new THREE.Mesh(GSPH,m(0xD8D0E0,.95));pom.scale.setScalar(.14*S0);pom.position.set(.4*S0,2.42*S0,0);
const beard=new THREE.Group();[[0,.55,.82,.42],[-.34,.62,.74,.28],[.34,.62,.74,.28],[0,.32,.78,.3]].forEach(a=>{const b=new THREE.Mesh(GSPH,m(0xD8D0E0,.95));b.scale.setScalar(a[3]*S0);b.position.set(a[0]*S0,a[1]*S0,a[2]*S0);beard.add(b)});
const belt=new THREE.Mesh(new THREE.TorusGeometry(.93*S0,.07*S0,8,28),m(0x2A2630,.6));belt.rotation.x=PI/2;belt.position.y=.6*S0;
c.body.add(hat,br,pom,beard,belt);c.dress=[hat,br,pom,belt,...beard.children]}
/* free the extra meshes when Santa is removed (the generic removeCreature only knows the blob) */
const _removeCreatureS=removeCreature;removeCreature=function(c){if(c.dress){c.dress.forEach(m=>{if(m.geometry!==GSPH)m.geometry.dispose();m.material.dispose()});c.dress=null}return _removeCreatureS(c)};
/* start / finish */
function santaGate(){if(!WOOD.heart)return;if(SAN.active)return;if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
if(KING.active||KING.cine){tag('Finish the Frost King first');return}
tag('A sleigh bell rings from the village...');travel('village',santaStart)}
function santaStart(){if(SAN.active||KING.active||KING.cine||S.loc!=='village')return;wake();CRS.slice().forEach(removeCreature);stopHold();SAN.tok++;
const row=Object.assign({},CREATURES.santa,{drop:{stardust:SV.santa.won?5:30}});const x=VX-.3,z=1.7,c=mkCreature(row,x,z);vclamp(c);BEHAVIOURS.rush.init(c);c.sPh=0;CRS.push(c);jrMet('santa');
santaDress(c);SAN.active=true;SAN.c=c;SAN.ph=0;sanEl.hidden=false;CR.next=T+999;
spawnBurst('sparkle',new THREE.Vector3(c.x,1.2,c.z),0xC9A6FF,{n:16,size:.25});sfx.lowBell();card('Corrupted Santa',RM?1.2:2.2);santaPhase(c,1)}
function santaClear(){SAN.tok++;CRS.filter(c=>c.helper||c===SAN.c).forEach(c=>{if(c.state==='active'||c.state==='settling')removeCreature(c)});SAN.active=false;SAN.c=null;SAN.ph=0;sanEl.hidden=true;CR.next=T+8}
function santaLeave(){if(!SAN.active)return;santaClear();tag('Santa wanders off for now. The cracked lantern is still glowing.')}
$('#sanX').onclick=santaLeave;
function santaPhase(c,ph){c.sPh=ph;SAN.ph=ph;const r=c.row;
if(ph===1){r.rushSp=2.1;r.rushPause=1.7;tag('Coal storm! Dash or roll away, brace to counter')}
else if(ph===2){r.rushSp=3;r.rushPause=1.1;c.shield=true;const tk=SAN.tok;COMBAT.emit('sphase',{n:2});spawnBurst('star',new THREE.Vector3(c.x,1.4,c.z),0xC9A6FF,{n:14,size:.3});sfx.lowBell();
FEST.q.push({t:T+1.2,fn:()=>{if(tk!==SAN.tok||!SAN.active)return;for(let i=0;i<2;i++){spawnCreature('ember');const h=CRS[CRS.length-1];h.helper=true}tag('Grumble guard! Calm both coal sprites')}})}
else{r.rushSp=1.4;r.rushPause=2.4;c.shield=false;CRS.filter(q=>q.helper).forEach(q=>{if(q.state==='active')removeCreature(q)});COMBAT.emit('sphase',{n:3});tag('He looks sad now. Press and hold to soothe him');sfx.note()}
sanHud()}
function santaWin(){const first=!SV.santa.won;SV.santa.won++;save();const c=SAN.c;SAN.active=false;sanEl.hidden=true;CR.next=T+8;CRS.filter(q=>q.helper).forEach(q=>removeCreature(q));
card('Santa is warm again',RM?1.4:2.6);spawnBurst('star',new THREE.Vector3(S.x,1.6,S.z),0xFFD36A,{n:26,size:.35});sfx.melody&&sfx.melody();
if(first){payOnce('sa0',20);if(!WDR.own.includes('coat')){WDR.own.push('coat');wdSave()}setTimeout(()=>tag('Santa gave you his coat and 50 stardust in all!'),2400)}
else setTimeout(()=>tag('Santa is warm again (+5 stardust)'),1800);
santaGateTone();SAN.c=null;COMBAT.emit('santaWon',{first})}
/* the gate lantern turns warm gold once he has been calmed */
function santaGateTone(){const u=WOOD.gate.userData;u.gl.material.color.setHex(0xFFE9A8);u.gl.material.emissive.setHex(0xFFC27A);u.sp.material.color.setHex(0xFFD27A)}
if(SV.santa.won)santaGateTone();
/* shield: calm does nothing while the sprites are up */
const _addCalmS=addCalm;addCalm=function(c,n,o){if(c.shield){c.bounce=T;if(T>(c.shT||0)){c.shT=T+.7;floatText('Guarded',c.x,c.row.size*2.2+.3,c.z,0xC9A6FF);spawnBurst('sparkle',new THREE.Vector3(c.x,c.row.size*1.2,c.z),0xC9A6FF,{n:4,size:.15})}return}_addCalmS(c,n,o)};
COMBAT.on('settled',d=>{const c=d.c;if(c.helper&&SAN.active&&SAN.c&&SAN.c.shield&&!CRS.some(q=>q.helper&&q.state==='active')){SAN.c.shield=false;spawnBurst('star',new THREE.Vector3(SAN.c.x,1.4,SAN.c.z),0xFFD36A,{n:16,size:.3});sfx.bell();tag('His guard is down! Calm Santa now');flash('happy',1.4)}
if(c===SAN.c&&SAN.active)santaWin()});
/* tap target on the cracked lantern, per-frame upkeep */
const _fTsn=fTargets;fTargets=function(){const o=_fTsn();if(WOOD.heart)o.push({p:new THREE.Vector3(WOODC.x,.7,WOODC.z),loc:'home',sz:1,fn:()=>goFor('home',WOODC.x,WOODC.z+.9,santaGate)});return o};
function santaStep(dt){if(!SAN.active)return;const c=SAN.c;if(S.loc!=='village'||!c||c.state==='gone'||!CRS.includes(c)&&c.state!=='settling'){santaClear();return}
CR.next=Math.max(CR.next,T+5);
if(c.state==='active'){const f=c.calm/c.row.calm,ph=c.shield?2:f<.34?1:f<.67?2:3;if(ph>c.sPh)santaPhase(c,ph)}
if(T>SAN.hud){SAN.hud=T+.2;sanHud()}}
