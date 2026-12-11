/* ================= Santa's Workshop (X3) =================
   A lit cottage in the Frozen Village. Tap it (or press Interact nearby) and Lumi walks to the door,
   then helps wrap a batch of 5 presents: tap Wrap when the sliding bow is over the green zone.
   Missing is never a failure: the present is still wrapped, just with a plain bow.
   Reward per batch: 3 stardust plus 1 per perfect bow. Three paid batches a day; more is just for fun. */
const WSP={x:2.75,z:1.05},WS={open:false,n:0,perfect:0,wrapped:0,t0:0,raf:0,until:0};
const wsRot=Math.atan2(-WSP.x,-WSP.z),wsF={x:Math.sin(wsRot),z:Math.cos(wsRot)};
const WS_TOYS=['Teddy bear','Toy train','Drum','Spinning top','Little robot','Rocking horse','Music box','Jack in the box'];
/* ----- the building ----- */
const wsB=new THREE.Group();wsB.position.set(WSP.x,0,WSP.z);wsB.rotation.y=wsRot;
{const wall=new THREE.Mesh(new THREE.BoxGeometry(1.1,.62,.8),mat(0xE0A08C));wall.position.y=.31;
const roof=new THREE.Mesh(new THREE.ConeGeometry(.92,.5,4),mat(0xC9514C));roof.rotation.y=PI/4;roof.scale.z=.78;roof.position.y=.87;
const sn=new THREE.Mesh(new THREE.ConeGeometry(.86,.4,4),snowM);sn.rotation.y=PI/4;sn.scale.z=.78;sn.position.y=.93;
const ch=new THREE.Mesh(new THREE.BoxGeometry(.14,.3,.14),mat(0x8A5A4A));ch.position.set(.3,1.0,-.12);
const door=new THREE.Mesh(new THREE.BoxGeometry(.22,.36,.03),mat(0x6B4A3E));door.position.set(0,.18,.41);
const knob=new THREE.Mesh(new THREE.SphereGeometry(.02,8,6),mat(0xFFD36A,.3));knob.position.set(.07,.18,.43);
const wm=new THREE.MeshBasicMaterial({color:0xFFD27A});
[-.36,.36].forEach(x=>{const fr=new THREE.Mesh(new THREE.BoxGeometry(.26,.26,.02),mat(0x6B4A3E));fr.position.set(x,.36,.405);const pn=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.02),wm);pn.position.set(x,.36,.418);wsB.add(fr,pn)});
const sign=new THREE.Mesh(new THREE.BoxGeometry(.5,.14,.03),mat(0xFFF0D8));sign.position.set(0,.7,.42);
const star=new THREE.Mesh(new THREE.OctahedronGeometry(.05),new THREE.MeshBasicMaterial({color:0xFFC83D}));star.position.set(0,1.2,0);
const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFC866,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.55}));gl.scale.set(1.5,1.1,1);gl.position.set(0,.4,.6);
wsB.add(wall,roof,sn,ch,door,knob,sign,star,gl);
/* a little stack of wrapped presents by the door */
[[.62,.09,.5,0xC9514C,.18],[.82,.07,.46,0x4CAF6E,.14],[.7,.2,.5,0xFFD36A,.12]].forEach(a=>{const b=new THREE.Mesh(new THREE.BoxGeometry(a[4],a[4],a[4]),mat(a[3]));b.position.set(a[0],a[1]+(a[2]>.49?0:0),a[2]);b.rotation.y=a[0]*3;wsB.add(b)});
wsB.userData.star=star;wsB.userData.gl=gl}
wsB.scale.setScalar(.9);vil.add(wsB);obst.push({x:VX+WSP.x,z:WSP.z,r:.66,loc:'village'});
/* tap target and smoke */
const _fTw=fTargets;fTargets=function(){const o=_fTw();const p=new THREE.Vector3(VX+WSP.x,.5,WSP.z);o.push({p,loc:'village',nm:"Open Santa's Workshop",sz:1.1,fn:wsGo});return o};
function wsDoor(){return[VX+WSP.x+wsF.x*1.35,WSP.z+wsF.z*1.35]}
function wsGo(){const[x,z]=wsDoor();goFor('village',x,z,wsOpen)}
let wsSmoke=0;
function wsStep(dt){const s=wsB.userData.star;if(!RM){s.rotation.y+=dt*1.2;s.position.y=1.2+.03*Math.sin(T*2)}
if(S.loc==='village'&&T>wsSmoke){wsSmoke=T+(RM?1.6:.7);spawn('glow',VX+WSP.x+(.3*Math.cos(wsRot)+(-.12)*Math.sin(wsRot)),1.2,WSP.z+(-.3*Math.sin(wsRot)+(-.12)*Math.cos(wsRot)),{life:1.6,size:.28,grow:.3,a:.55,color:0xFFFFFF,vy:.3,top:false})}}
/* ----- daily allowance ----- */
function wsDay(){const k=ADV.key();if(SV.ws.k!==k){SV.ws.k=k;SV.ws.n=0}return SV.ws}
(function(){const raw=RAW_SAVE;const w=raw.ws||{};SV.ws={k:typeof w.k==='string'?w.k:'',n:Math.max(0,Math.floor(+w.n||0)),tot:Math.max(0,Math.floor(+w.tot||0))}})();
const WS_PAID=3;
/* ----- the mini-game ----- */
const wsEl=$('#wsh'),wsBar=$('#wsMk'),wsZone=$('#wsZn');
function wsPos(t){const per=RM?2.6:1.7,p=(t/per)%2;return p<1?p:2-p}   /* 0..1..0 */
function wsOpen(){if(WS.open)return;const d=wsDay();WS.open=true;WS.n=0;WS.perfect=0;WS.paid=d.n<WS_PAID;WS.t0=performance.now()/1000;
wsEl.hidden=false;wsRender();WS.raf=requestAnimationFrame(wsLoop);$('#wsWrap').focus();setPose('reach',1);sfx.plink()}
function wsClose(){if(!WS.open)return;WS.open=false;cancelAnimationFrame(WS.raf);wsEl.hidden=true;cv.focus({preventScroll:true})}
function wsLoop(){if(!WS.open)return;const t=performance.now()/1000-WS.t0;wsBar.style.left=(wsPos(t)*100)+'%';WS.raf=requestAnimationFrame(wsLoop)}
const WS_Z=RM?[.3,.7]:[.38,.62];   /* green zone, as a fraction of the track */
wsZone.style.left=(WS_Z[0]*100)+'%';wsZone.style.width=((WS_Z[1]-WS_Z[0])*100)+'%';
function wsRender(){const d=wsDay();const toy=WS_TOYS[(SV.ws.tot+WS.n)%WS_TOYS.length];
$('#wsToy').textContent=WS.n<5?'Next: '+toy:'Batch wrapped!';
$('#wsDots').innerHTML=Array.from({length:5},(_,i)=>'<i class="'+(i<WS.n?(WS.res&&WS.res[i]?'p':'o'):'')+'"></i>').join('');
$('#wsNote').textContent=WS.n<5?(WS.paid?'Tap Wrap when the bow is in the green. Missing is fine.':'The elves are resting, so no stardust now. Wrap for fun, or come back tomorrow.'):('+'+(WS.reward||0)+' stardust · '+WS.perfect+' perfect bows');
$('#wsInfo').textContent='Paid batches today: '+Math.min(d.n,WS_PAID)+'/'+WS_PAID;
$('#wsWrap').textContent=WS.n<5?'Wrap!':'Another batch';$('#wsWrap').dataset.done=WS.n>=5?'1':'0'}
function wsWrap(){if(!WS.open)return;if(WS.n>=5){WS.n=0;WS.perfect=0;WS.res=[];WS.reward=0;const d=wsDay();WS.paid=d.n<WS_PAID;wsRender();return}
const t=performance.now()/1000-WS.t0,p=wsPos(t),good=p>=WS_Z[0]&&p<=WS_Z[1];(WS.res||(WS.res=[]))[WS.n]=good;WS.n++;if(good)WS.perfect++;
if(good){sfx.star();flash('happy',1.2);kick(.4)}else{sfx.plink();kick(.2)}
const mk=$('#wsMk');mk.classList.toggle('hit',good);
advBump('wrap');
if(WS.n>=5){const d=wsDay();WS.reward=0;if(WS.paid){WS.reward=3+WS.perfect;d.n++;d.tot++;award(WS.reward);save();tag('Batch done: +'+WS.reward+' stardust')}else{d.tot++;save();tag('Batch done. The elves thank you!')}
setPose('cheerUp',1.4);hopSmall();spawnBurst('star',new THREE.Vector3(S.x,.9,S.z),0xFFD36A,{n:12,size:.3});sfx.bell();COMBAT.emit('wrapped',{perfect:WS.perfect})}
wsRender()}
$('#wsWrap').onclick=wsWrap;$('#wsClose').onclick=wsClose;
wsEl.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();wsClose()}});

/* P1 fix: leaving the village closes the Workshop panel */
const _trWs=travel;travel=function(to,cb){if(typeof WS!=="undefined"&&WS.open&&to!=="village")wsClose();return _trWs.apply(this,arguments)};
