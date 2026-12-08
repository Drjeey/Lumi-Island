/* ================= A1: your own Lumi (avatar) =================
   First visit: a small "Make your Lumi" sheet slides up from the bottom (Lumi stays visible above it). Pick a name,
   a body colour and an accessory; Lumi changes live. Saved on the phone (nothing is sent anywhere). Re-open it any
   time from Menu > My Lumi. The colour sits under the wardrobe's body outfits, and the accessory steps aside while a
   wardrobe hat, a Book World costume or the concert headphones are on. The name, colour and accessory are kept in
   AV so a future shared-rooms version can show other visitors' Lumis. */
const AV_COLS=[0xFFD9C4,0xFFC4D6,0xC9F0DA,0xC9E2FF,0xE2D6FF,0xFFF0B8,0xFFB8A8,0xEDEDF6];
const AV_ACCS=[['none','None'],['cat','Cat ears'],['bunny','Bunny ears'],['bear','Bear ears'],['flower','Flower'],['sprout','Sprout'],['horn','Unicorn horn'],['halo','Halo'],['phones','Headphones']];
const AV={n:'',c:AV_COLS[0],a:'none',done:0,node:null};
(function(){const r=RAW_SAVE.av&&typeof RAW_SAVE.av==='object'?RAW_SAVE.av:{};AV.n=typeof r.n==='string'?r.n.replace(/[^A-Za-z0-9 \-_.'À-ÿ]/g,'').slice(0,12).trim():'';AV.c=AV_COLS.includes(r.c)?r.c:AV_COLS[0];AV.a=AV_ACCS.some(a=>a[0]===r.a)?r.a:'none';AV.done=r.done?1:0;SV.av={n:AV.n,c:AV.c,a:AV.a,done:AV.done}})();
const avSave=()=>{SV.av={n:AV.n,c:AV.c,a:AV.a,done:AV.done};save()};
/* accessories (built on Lumi's body group like the wardrobe items) */
function avBuild(){const g=new THREE.Group(),sk=new THREE.Color(AV.c).multiplyScalar(.86),m=wdM(sk.getHex(),.85),pk=wdM(0xFF9AB5,.8);g.position.set(0,.92,.05);const a=AV.a;
 if(a==='cat')[-1,1].forEach(s=>{const e=wdMesh(new THREE.ConeGeometry(.2,.55,12),m,s*.45,.24,0);e.rotation.z=-s*.25;const i=wdMesh(new THREE.ConeGeometry(.11,.4,10),pk,s*.45,.22,.08);i.rotation.z=-s*.25;g.add(e,i)});
 else if(a==='bunny')[-1,1].forEach(s=>{const e=wdMesh(new THREE.SphereGeometry(1,14,10),m,s*.22,.5,0);e.scale.set(.1,.4,.07);e.rotation.z=-s*.14;const i=wdMesh(new THREE.SphereGeometry(1,12,8),pk,s*.22,.5,.05);i.scale.set(.05,.3,.03);i.rotation.z=-s*.14;g.add(e,i)});
 else if(a==='bear')[-1,1].forEach(s=>{g.add(wdMesh(new THREE.SphereGeometry(.16,12,10),m,s*.5,.06,0));g.add(wdMesh(new THREE.SphereGeometry(.09,10,8),pk,s*.5,.06,.08))});
 else if(a==='flower'){for(let i=0;i<6;i++){const t=i/6*PI*2;g.add(wdMesh(new THREE.SphereGeometry(.14,10,8),wdM(i%2?0xFF7FAF:0xFFD0E4,.7),Math.cos(t)*.26,.08,Math.sin(t)*.26))}g.add(wdMesh(new THREE.SphereGeometry(.13,10,8),wdM(0xFFD84A,.5),0,.1,0));g.position.set(.25,.9,.1)}
 else if(a==='sprout'){g.add(wdMesh(new THREE.CylinderGeometry(.03,.04,.3,8),wdM(0x4C9A5E),0,.15,0));[-1,1].forEach(s=>{const l=wdMesh(new THREE.SphereGeometry(.15,10,8),wdM(0x6FBF7A,.7),s*.15,.34,0);l.scale.set(1,.5,.7);l.rotation.z=s*.5;g.add(l)})}
 else if(a==='horn'){g.add(wdMesh(new THREE.ConeGeometry(.09,.42,10),wdM(0xFFE14A,.4),0,.2,.05));[0xFF7FB0,0x7FCBFF,0xB68AFF].forEach((c,i)=>g.add(wdMesh(new THREE.SphereGeometry(.1,10,8),wdM(c,.7),-.3,.0-i*.1,-.05)))}
 else if(a==='halo'){const t=wdMesh(new THREE.TorusGeometry(.32,.04,8,28),new THREE.MeshStandardMaterial({color:0xFFE9A0,emissive:0xFFD36A,emissiveIntensity:.7,roughness:.4}),0,.42,0);t.rotation.x=PI/2;g.add(t)}
 else if(a==='phones'){g.position.set(0,0,0);const band=wdMesh(new THREE.TorusGeometry(1.28,.09,10,32,PI),wdM(0xFF8FB8,.5));g.add(band);[-1,1].forEach(s=>{const cp=wdMesh(new THREE.CylinderGeometry(.36,.36,.26,16),wdM(0xFFB6D0,.5),s*1.32,0,0);cp.rotation.z=PI/2;g.add(cp)})}
 return g}
function avApply(){if(AV.node){tiltG.remove(AV.node);AV.node=null}if(AV.a!=='none'){AV.node=avBuild();tiltG.add(AV.node)}{const bi=WDR_ITEMS.find(i=>i.id===wdShown().body);PEACH.setHex(bi&&bi.tint?bi.tint:AV.c)}}
const _wdApplyAv=wdApply;wdApply=function(){_wdApplyAv();avApply()};
/* the accessory steps aside for hats, costumes and the concert headphones */
let avVt=0,avWas=false;const _sanAv=santaStep;santaStep=function(dt){_sanAv(dt);if(!avEl.hidden){avWas=true;if(T>avVt){avVt=T+.25;const sr=stage.getBoundingClientRect(),pr=avEl.firstChild.getBoundingClientRect();CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}}else if(avWas){avWas=false;shift()}if(AV.node)AV.node.visible=!wdShown().head&&!BK.costumeOf&&!(typeof MW!=='undefined'&&MW.in)};
/* the sheet */
const avEl=document.createElement('div');avEl.id='avD';avEl.hidden=true;avEl.setAttribute('role','dialog');avEl.setAttribute('aria-label','Make your Lumi');
avEl.innerHTML='<div class="p"><h2>Make your Lumi</h2><p class="note">Pick a name, a colour and an accessory. Lumi changes as you pick. Saved on this phone only.</p><label class="avL">Name <input id="avN" maxlength="12" autocomplete="off" autocapitalize="words" placeholder="Your name (optional)"></label><h3>Colour</h3><div class="avG" id="avC"></div><h3>Accessory</h3><div class="avG" id="avA"></div><div class="avR"><button type="button" class="b" id="avRand">Surprise me</button><button type="button" class="b" id="avDone">Done</button></div></div>';document.body.appendChild(avEl);
function avRender(){$('#avC').innerHTML=AV_COLS.map(c=>'<button type="button" class="avSw'+(c===AV.c?' on':'')+'" data-c="'+c+'" style="background:#'+c.toString(16).padStart(6,'0')+'" aria-label="Colour '+(AV_COLS.indexOf(c)+1)+'" aria-pressed="'+(c===AV.c)+'"></button>').join('');
 $('#avA').innerHTML=AV_ACCS.map(a=>'<button type="button" class="b'+(a[0]===AV.a?' on':'')+'" data-a="'+a[0]+'" aria-pressed="'+(a[0]===AV.a)+'">'+a[1]+'</button>').join('');
 $('#avC').querySelectorAll('button').forEach(b=>b.onclick=()=>{AV.c=+b.dataset.c;wdApply();avRender();flash('happy',1.2)});
 $('#avA').querySelectorAll('button').forEach(b=>b.onclick=()=>{AV.a=b.dataset.a;wdApply();avRender();flash('happy',1.2);kick(.4)})}
$('#avN').addEventListener('input',e=>{const v=e.target.value.replace(/[^A-Za-z0-9 \-_.'À-ÿ]/g,'');if(v!==e.target.value)e.target.value=v;AV.n=v.slice(0,12)});
function avOpen(){if(typeof TOUR!=='undefined'&&TOUR.on){tag('Finish the tour first');return}if(BK.in||MW.in){tag('Make your Lumi on the home island');return}if(menu&&S.menu)menu(false);$('#avN').value=AV.n;avRender();avEl.hidden=false;$('#avDone').focus({preventScroll:true})}
function avClose(){AV.n=AV.n.trim();AV.done=1;avSave();avEl.hidden=true;try{cv.focus({preventScroll:true})}catch(e){}flash('happy',2);setPose('cheerUp',1.4);kick(.6);hopSmall();tag(AV.n?'Hello, '+AV.n+'!':'Looking good!')}
$('#avDone').onclick=avClose;
$('#avRand').onclick=()=>{AV.c=AV_COLS[Math.floor(Math.random()*AV_COLS.length)];AV.a=AV_ACCS[Math.floor(Math.random()*AV_ACCS.length)][0];wdApply();avRender();flash('giggle',1.6);kick(.5)};
avEl.addEventListener('click',e=>{if(e.target===avEl)avClose()});addEventListener('keydown',e=>{if(e.key==='Escape'&&!avEl.hidden){avClose();e.stopImmediatePropagation()}},true);
/* Menu > My Lumi */
const avB=document.createElement('button');avB.type='button';avB.className='b';avB.id='mAv';avB.textContent='My Lumi';$('#mWave').before(avB);avB.onclick=avOpen;
/* first visit: offer it once the island has settled and nothing else is going on */
if(!RAW_SAVE.av){let tries=0,calm=0;const t=setInterval(()=>{tries++;if(tries>80){clearInterval(t);return}if(!SV.ux.w||!uxEl.hidden||(typeof TOUR!=='undefined'&&TOUR.on)||S.menu||BK.in||MW.in||KING.active||SAN.active||document.body.classList.contains('dlgOpen')){calm=0;return}if(++calm<2)return;clearInterval(t);tag('Tip: Menu, then My Lumi, to pick her name and colour')},1500)}
wdApply();
window.avatarDebug={open:avOpen,get:()=>({n:AV.n,c:AV.c.toString(16),a:AV.a,done:AV.done}),set:(c,a)=>{AV.c=c;AV.a=a;wdApply()}};
