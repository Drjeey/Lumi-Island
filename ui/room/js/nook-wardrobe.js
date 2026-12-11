/* ================= Lumi's Nook, N3: wardrobe and mirror =================
   Extends wardrobe.js (same save SV.wd, same buy/try flow) with six slots and ~25 new pieces.
   Outfits are shells (offset copies of her body surface) so they squash and lean with her; hats, glasses,
   neck pieces and back pieces sit on tiltG; shoes sit on the Nook feet. The Mirror corner opens a tray. */
const NW_ICON={santa:'\u{1F385}',elf:'\u{1F9DD}',antlers:'\u{1F98C}',star:'⭐',wreath:'\u{1F33F}',fox:'\u{1F98A}',scarf:'\u{1F9E3}',candy:'\u{1F36C}',coat:'\u{1F9E5}',ginger:'\u{1F36A}',frosty:'⛄',
bunny:'\u{1F430}',cat:'\u{1F431}',bow:'\u{1F380}',flowers:'\u{1F338}',party:'\u{1F389}',halo:'\u{1F607}',round:'\u{1F453}',shades:'\u{1F576}',hearts:'\u{1F496}',stache:'\u{1F978}',
bowtie:'\u{1F454}',bell:'\u{1F514}',bandana:'\u{1F9E3}',wings:'\u{1F98B}',pack:'\u{1F392}',cape:'\u{1F9B8}',sneak:'\u{1F45F}',boots:'\u{1F97E}',slip:'\u{1FA74}',
jumper:'\u{1F9F6}',dress:'\u{1F457}',hoodie:'\u{1F9E5}',pj:'\u{1F319}'};
[{id:'bunny',slot:'head',n:'Bunny Ears',c:12},{id:'cat',slot:'head',n:'Cat Ears',c:12},{id:'bow',slot:'head',n:'Big Bow',c:8},{id:'flowers',slot:'head',n:'Flower Crown',c:16},{id:'party',slot:'head',n:'Party Hat',c:10},{id:'halo',slot:'head',n:'Little Halo',c:20},
{id:'round',slot:'face',n:'Round Specs',c:10},{id:'shades',slot:'face',n:'Sunnies',c:12},{id:'hearts',slot:'face',n:'Heart Specs',c:14},{id:'stache',slot:'face',n:'Moustache',c:8},
{id:'bowtie',slot:'neck',n:'Bow Tie',c:8},{id:'bell',slot:'neck',n:'Bell Collar',c:8},{id:'bandana',slot:'neck',n:'Bandana',c:10},
{id:'wings',slot:'back',n:'Fairy Wings',c:20},{id:'pack',slot:'back',n:'Backpack',c:14},{id:'cape',slot:'back',n:'Hero Cape',c:16},
{id:'sneak',slot:'feet',n:'Sneakers',c:10,nk:1},{id:'boots',slot:'feet',n:'Rain Boots',c:12,nk:1},{id:'slip',slot:'feet',n:'Slippers',c:12,nk:1},
{id:'jumper',slot:'body',n:'Striped Jumper',c:0,nk:1,shell:1},{id:'dress',slot:'body',n:'Polka Dress',c:15,nk:1,shell:1},{id:'hoodie',slot:'body',n:'Blue Hoodie',c:18,nk:1,shell:1},{id:'pj',slot:'body',n:'Star Pyjamas',c:16,nk:1,shell:1}].forEach(i=>WDR_ITEMS.push(i));
/* re-read the saved wardrobe now that the new ids exist (wardrobe.js validated before they were known) */
(function(){const w=RAW_SAVE.wd||{},ok=id=>WDR_ITEMS.some(i=>i.id===id);
 WDR.own.length=0;(Array.isArray(w.own)?w.own.filter(ok).filter((v,i,a)=>a.indexOf(v)===i):[]).forEach(x=>WDR.own.push(x));
 const n=RAW_SAVE.nk;if(n&&n.jm&&!WDR.own.includes('jumper'))WDR.own.push('jumper');
 WDR_SLOTS.forEach(s=>{const id=w.eq&&w.eq[s];const it=WDR_ITEMS.find(i=>i.id===id);WDR.eq[s]=it&&it.slot===s&&WDR.own.includes(id)?id:''});
 if(n&&n.jm&&!WDR.eq.body&&!(w.eq&&w.eq.body))WDR.eq.body='jumper';SV.wd={own:WDR.own,eq:WDR.eq}})();
/* --- builders (the existing wdApply attaches them to tiltG) --- */
const nwM=(c,r=.85)=>wdM(c,r),nwS=(g,m,x,y,z,sx,sy,sz)=>{const o=wdMesh(g,m,x,y,z);o.scale.set(sx,sy,sz);return o},NW_SPH=new THREE.SphereGeometry(1,14,10);
function nwRing(c,y,t){const g=new THREE.Group(),r=wdMesh(new THREE.TorusGeometry(1,t,10,36),wdM(c,.9));r.rotation.x=PI/2;g.add(r);g.scale.set(1.08,1,.84);g.position.y=y;return g}
function nwLens(x,y,m,r,heart,off){let geo;if(heart){const sh=new THREE.Shape();sh.moveTo(0,-.6);sh.bezierCurveTo(-1.2,.1,-.7,1,0,.45);sh.bezierCurveTo(.7,1,1.2,.1,0,-.6);geo=new THREE.ShapeGeometry(sh)}else geo=new THREE.CircleGeometry(1,22);const o=new THREE.Mesh(geo,m);o.scale.set(r,r*(heart?1:.92),1);place(o,x,y,off||.06);return o}
Object.assign(WDR_BUILD,{
bunny(){const g=new THREE.Group(),w=nwM(0xFFFFFF,.95),p=nwM(0xFFB7CB,.9);[-1,1].forEach(s=>{const a=new THREE.Group();a.add(nwS(NW_SPH,w,0,.4,0,.13,.5,.07),nwS(NW_SPH,p,0,.4,.04,.07,.38,.03));a.position.set(s*.28,.82,0);a.rotation.z=-s*.2;g.add(a)});return g},
cat(){const g=new THREE.Group(),o=nwM(0xB9A3E6),p=nwM(0xFFB7CB);[-1,1].forEach(s=>{const e=wdMesh(new THREE.ConeGeometry(.2,.38,4),o,s*.5,.86,0);e.rotation.set(0,PI/4,-s*.3);const i=wdMesh(new THREE.ConeGeometry(.11,.24,4),p,s*.5,.84,.06);i.rotation.set(0,PI/4,-s*.3);g.add(e,i)});return g},
bow(){const g=new THREE.Group(),r=nwM(0xFF6FA0,.7);[-1,1].forEach(s=>{const c=wdMesh(new THREE.ConeGeometry(.2,.34,14),r,s*.2,0,0);c.rotation.z=s*PI/2;g.add(c)});g.add(nwS(NW_SPH,nwM(0xE0467F,.7),0,0,0,.09,.09,.09));g.position.set(.5,.74,.22);g.rotation.set(.5,0,-.5);return g},
flowers(){const g=new THREE.Group(),cols=[0xFFB7CB,0xFFF3A0,0xFFFFFF,0xC9B6F0,0xFFB7CB,0xFFF3A0,0xFFFFFF];const t=wdMesh(new THREE.TorusGeometry(.44,.05,8,26),wdM(0x6DBE7A));t.rotation.x=PI/2;g.add(t);cols.forEach((c,i)=>{const a=i/cols.length*PI*2;g.add(nwS(NW_SPH,nwM(c,.7),Math.cos(a)*.44,.04,Math.sin(a)*.44,.1,.1,.1))});g.position.set(0,.84,.05);g.rotation.x=.18;return g},
party(){const g=new THREE.Group(),m=[0xFF6FA0,0x6FD6FF,0xFFD36A];const c=wdMesh(new THREE.ConeGeometry(.34,.8,18),nwM(0x6FD6FF,.7),0,.4,0);g.add(c);[.18,.42,.62].forEach((y,i)=>{const r=wdMesh(new THREE.TorusGeometry(.3-y*.3,.04,6,18),nwM(m[i],.7),0,y,0);r.rotation.x=PI/2;g.add(r)});g.add(nwS(NW_SPH,nwM(0xFFD36A,.5),0,.82,0,.1,.1,.1));g.position.set(.12,.82,.06);g.rotation.z=-.22;return g},
halo(){const g=new THREE.Group();const r=wdMesh(new THREE.TorusGeometry(.4,.045,8,30),new THREE.MeshStandardMaterial({color:0xFFE066,emissive:0xFFC83D,emissiveIntensity:.7,roughness:.3}));r.rotation.x=PI/2-.15;g.add(r);g.position.set(0,1.26,0);return g},
round(){const g=new THREE.Group(),m=wdM(0x5A4A66,.5),gl=new THREE.MeshBasicMaterial({color:0xCDEBFF,transparent:true,opacity:.28,depthWrite:false});[-1,1].forEach(s=>{const o=new THREE.Mesh(new THREE.RingGeometry(.9,1.08,24),m);o.scale.set(.2,.2,1);place(o,s*.31,.1,.07);g.add(o);g.add(nwLens(s*.31,.1,gl,.19))});const b=wdMesh(new THREE.BoxGeometry(.16,.03,.02),m);place(b,0,.12,.08);g.add(b);return g},
shades(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0x1F1B2B,roughness:.15,metalness:.3});[-1,1].forEach(s=>g.add(nwLens(s*.31,.1,m,.2,0,.15)));const b=wdMesh(new THREE.BoxGeometry(.2,.035,.02),m);place(b,0,.13,.15);g.add(b);return g},
hearts(){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0xFF5C8A,transparent:true,opacity:.82});[-1,1].forEach(s=>g.add(nwLens(s*.31,.12,m,.2,true,.15)));const b=wdMesh(new THREE.BoxGeometry(.18,.03,.02),wdM(0xE0467F));place(b,0,.12,.15);g.add(b);return g},
stache(){const g=new THREE.Group(),m=wdM(0x5A3A2A,.9);[-1,1].forEach(s=>{const o=nwS(NW_SPH,m,0,0,0,.2,.07,.05);o.rotation.z=s*.35;place(o,s*.14,-.16,.06);o.rotateZ(-s*.35);g.add(o)});return g},
bowtie(){const g=new THREE.Group(),r=nwM(0xD94B4B,.7);[-1,1].forEach(s=>{const c=wdMesh(new THREE.ConeGeometry(.17,.3,14),r,s*.17,0,0);c.rotation.z=s*PI/2;g.add(c)});g.add(nwS(NW_SPH,nwM(0xA83232,.7),0,0,0,.08,.08,.08));const h=new THREE.Group();h.add(g);place(h,0,-.6,.06);return h},
bell(){const g=new THREE.Group();g.add(nwRing(0xD94B4B,-.42,.06));const b=nwS(NW_SPH,new THREE.MeshStandardMaterial({color:0xFFD36A,roughness:.25,metalness:.5}),0,0,0,.11,.11,.11);const h=new THREE.Group();h.add(b);place(h,0,-.6,.05);g.add(h);return g},
bandana(){const g=new THREE.Group();g.add(nwRing(0x4D8FEF,-.42,.09));const c=wdMesh(new THREE.ConeGeometry(.36,.5,3),nwM(0x4D8FEF,.9),0,0,0);c.rotation.set(PI,0,0);c.scale.z=.3;const h=new THREE.Group();h.add(c);place(h,0,-.7,.04);g.add(h);return g},
wings(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xBFE6FF,roughness:.4,transparent:true,opacity:.8,side:THREE.DoubleSide}),m2=new THREE.MeshStandardMaterial({color:0xFFD0E6,roughness:.4,transparent:true,opacity:.8,side:THREE.DoubleSide});[-1,1].forEach(s=>{const a=new THREE.Group();a.add(nwS(NW_SPH,m,s*.5,.3,0,.55,.4,.05),nwS(NW_SPH,m2,s*.38,-.12,0,.38,.26,.05));a.position.set(s*.75,.05,-.5);a.rotation.set(0,s*.6,-s*.35);g.add(a)});return g},
pack(){const g=new THREE.Group();g.add(nwS(new THREE.BoxGeometry(1,1,1),nwM(0xFF9F6B,.8),0,-.05,-.92,.62,.74,.34),nwS(NW_SPH,nwM(0xE07A45,.8),0,.32,-.92,.31,.2,.17),nwS(new THREE.BoxGeometry(1,1,1),nwM(0xFFD36A,.7),0,-.2,-1.1,.34,.26,.06));return g},
cape(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xD94B4B,roughness:.85,side:THREE.DoubleSide});const c=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.25,1.2,28,1,true,PI*.4,PI*1.2),m);c.scale.set(1.12,1,.74);c.position.y=-.2;g.add(c);g.add(nwRing(0xFFD36A,-.4,.05));return g},
sneak(){return new THREE.Group()},boots(){return new THREE.Group()},slip(){return new THREE.Group()},jumper(){return new THREE.Group()},dress(){return new THREE.Group()},hoodie(){return new THREE.Group()},pj(){return new THREE.Group()}});
/* --- shell outfits: one geometry (NK.shell), a pattern each --- */
const NW_SH={
jumper:{hem:0xFFF3E8,draw:(c)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?'#FFF3E8':'#FF9FB8';c.fillRect(0,i*8,64,8)}}},
dress:{hem:0xFFFFFF,draw:(c)=>{c.fillStyle='#D9C8F5';c.fillRect(0,0,64,64);c.fillStyle='#FFFFFF';[[10,10],[42,10],[26,30],[58,30],[10,50],[42,50]].forEach(([x,y])=>{c.beginPath();c.arc(x,y,5,0,7);c.fill()})}},
hoodie:{hem:0x3B6FD0,draw:(c)=>{c.fillStyle='#5B8DEF';c.fillRect(0,0,64,64);c.fillStyle='rgba(255,255,255,.16)';c.fillRect(0,0,64,6)}},
pj:{hem:0xFFD36A,draw:(c)=>{c.fillStyle='#2F3C7E';c.fillRect(0,0,64,64);c.fillStyle='#FFD36A';[[12,14],[44,10],[28,36],[56,40],[10,56],[40,58]].forEach(([x,y])=>{c.beginPath();for(let i=0;i<10;i++){const r=i%2?2.5:6,a=-PI/2+i*PI/5;c[i?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r)}c.fill()})}}};
for(const k in NW_SH){const cv3=document.createElement('canvas');cv3.width=cv3.height=64;NW_SH[k].draw(cv3.getContext('2d'));const t=new THREE.CanvasTexture(cv3);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(k==='jumper'?1:3,k==='jumper'?1:1.4);NW_SH[k].tx=t}
/* --- shoes on the Nook feet --- */
const NW_SHOE={sneak:{c:0xFFFFFF,cap:0xFF6FA0,sc:[.31,.18,.42]},boots:{c:0xFFD23F,cap:0xE0A800,sc:[.31,.3,.42]},slip:{c:0xFFB7CB,cap:0xFFFFFF,sc:[.33,.2,.44]}};
NK.shoes=NK.feet.map(f=>{const o={};for(const k in NW_SHOE){const d=NW_SHOE[k],g=new THREE.Group();g.add(nwS(NW_SPH,nwM(d.c,.8),0,d.sc[1]*.15,0,d.sc[0],d.sc[1],d.sc[2]),nwS(NW_SPH,nwM(d.cap,.8),0,0,d.sc[2]*.55,d.sc[0]*.8,d.sc[1]*.75,d.sc[2]*.45));if(k==='boots')g.add(nwS(new THREE.CylinderGeometry(1,1,1,14),nwM(0xFFD23F,.8),0,.28,-.05,.25,.3,.25));g.visible=false;f.g.add(g);o[k]=g}return o});
const _wdApplyNw=wdApply;wdApply=function(){_wdApplyNw();nwApply()};
function nwApply(){const sh=wdShown();const bi=WDR_ITEMS.find(i=>i.id===sh.body),def=bi&&bi.shell?NW_SH[bi.id]:null;
 if(NK.shell){NK.shell.sh.visible=!!def&&NK.in;NK.shell.hem.visible=!!def&&NK.in;if(def){NK.shell.sh.material.map=def.tx;NK.shell.sh.material.needsUpdate=true;NK.shell.hem.material.color.setHex(def.hem)}}
 SV.nk.jm=def?1:0;
 NK.shoes.forEach(o=>{for(const k in o)o[k].visible=sh.feet===k})}
nkWear=function(on){const w=WDR,cur=WDR_ITEMS.find(i=>i.id===w.eq.body);if(on&&cur&&cur.shell)return;if(on){if(!w.own.includes('jumper'))w.own.push('jumper');w.eq.body='jumper'}else if(w.eq.body==='jumper')w.eq.body='';wdSave()};
if(typeof nkEnter==='function'){const _nkEnNw=nkEnter;nkEnter=function(){_nkEnNw();nwApply()}}
/* shells and shoes show only inside the Nook (nkExit hides the meshes itself) */
wdApply();wdRender();
/* --- the mirror tray --- */
const NWT={open:0,slot:'head'};
{const css=document.createElement('style');css.textContent='#nkWd{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(600px,calc(100% - 24px));z-index:7;background:rgba(255,255,255,.95);backdrop-filter:blur(8px);border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font-size:14px;color:#3d3431}#nkWd[hidden]{display:none}#nkWd .nwTop{display:flex;align-items:center;gap:6px}#nkWTabs{display:flex;gap:6px;overflow-x:auto;flex:1;scrollbar-width:none;touch-action:pan-x}#nkWTabs::-webkit-scrollbar{display:none}#nkWd .nwT{flex:0 0 auto;min-height:44px;padding:4px 14px;border:0;border-radius:22px;background:#F1E8F7;font:700 13px system-ui,sans-serif;color:#3d3431;cursor:pointer}#nkWd .nwT[aria-pressed=true]{background:#C9B6F0}#nkWd .b{min-height:44px;padding:4px 14px}#nkWRow{display:flex;gap:8px;overflow-x:auto;padding:8px 2px 4px;scrollbar-width:none;touch-action:pan-x}#nkWRow::-webkit-scrollbar{display:none}.nwI{flex:0 0 auto;width:72px;min-height:72px;border:0;border-radius:18px;background:#FFE9DD;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:700 11px system-ui,sans-serif;color:#3d3431;cursor:pointer;padding:3px}.nwI b{font-size:26px;line-height:1.1;font-weight:400}.nwI small{font-weight:600;opacity:.75;font-size:10px}.nwI[aria-pressed=true]{background:#CFF2DB;box-shadow:inset 0 0 0 2px #7FD08A}.nwI.try{box-shadow:inset 0 0 0 2px #C9B6F0}.nwI:active{transform:scale(.95)}#nkWTry{display:flex;align-items:center;gap:8px;margin-top:2px;font-size:13px}#nkWTry[hidden]{display:none}#nkWTry span{flex:1}@media(max-height:450px){#nkWd{padding:6px 10px}#nkWd{left:auto;right:12px;transform:none;width:min(56%,470px)}#nkWTry{position:absolute;left:10px;right:88px;top:6px;height:44px;margin:0;background:#fff;border-radius:22px;padding:0 4px 0 12px;z-index:1}.nwI{width:62px;min-height:58px}.nwI b{font-size:22px}}';document.head.appendChild(css)}
const nwEl=document.createElement('div');nwEl.id='nkWd';nwEl.hidden=true;nwEl.setAttribute('role','dialog');nwEl.setAttribute('aria-label','Mirror: dress-up tray');
nwEl.innerHTML='<div class="nwTop"><div id="nkWTabs" role="tablist"></div><button type="button" class="b" id="nkWBack">Back</button></div><div id="nkWRow" role="list"></div><div id="nkWTry" hidden><span></span><button type="button" class="b" id="nkWBuy">Buy</button><button type="button" class="b" id="nkWNo">Cancel</button></div>';
$('#menu').parentElement.appendChild(nwEl);
function nwRender(){const tb=$('#nkWTabs');tb.innerHTML='';WDR_SLOTS.forEach(s=>{const b=document.createElement('button');b.type='button';b.className='nwT';b.dataset.s=s;b.setAttribute('role','tab');b.setAttribute('aria-pressed',s===NWT.slot);b.textContent=s==='body'?'Outfit':WDR_SL[s];tb.appendChild(b)});
 const row=$('#nkWRow');row.innerHTML='';WDR_ITEMS.filter(i=>i.slot===NWT.slot&&(!i.secret||WDR.own.includes(i.id))).forEach(i=>{const own=WDR.own.includes(i.id),on=WDR.eq[i.slot]===i.id;const b=document.createElement('button');b.type='button';b.className='nwI'+(WDR.tryId===i.id?' try':'');b.dataset.i=i.id;b.setAttribute('role','listitem');b.setAttribute('aria-pressed',on);
  b.setAttribute('aria-label',i.n+', '+(on?'wearing, tap to take off':own?'owned, tap to wear':'costs '+i.c+' stardust, tap to try on'));b.innerHTML='<b>'+(NW_ICON[i.id]||'✨')+'</b>'+i.n+'<small>'+(on?'Wearing':own?'Owned':i.c+' ★')+'</small>';row.appendChild(b)});
 const it=WDR_ITEMS.find(i=>i.id===WDR.tryId),tr=$('#nkWTry');tr.hidden=!it;if(it){tr.firstElementChild.textContent='Trying '+it.n+' · '+SV.dust+' stardust';const bb=$('#nkWBuy');bb.textContent='Buy '+it.c;bb.setAttribute('aria-disabled',SV.dust<it.c)}if(NWT.open)nwLift()}
const NW_SAY={head:['Ooh, on my head!','Is it straight?','Hat day!'],face:['I can see you... fancy!','Do I look clever?','Very mysterious.'],neck:['So snug.','A little dapper.','Jingle jingle!'],body:['It fits just right!','So cosy!','Twirl time?'],back:['Is it on my back? I can\'t see!','Ta-da from behind.','Tiny hero!'],feet:['New toes!','Stomp stomp!','Squeaky clean shoes.']};
function nwReact(id){const it=WDR_ITEMS.find(i=>i.id===id);if(!it)return;const w=WDR_SLOTS.filter(s=>WDR.eq[s]).length;
 nmFirst('wear-'+id,'wearing '+it.n.toLowerCase());flash('happy',1.8);setPose(w>=3?'cheerUp':'cheeks',1.4);hopSmall();spawnBurst('heart',new THREE.Vector3(lumi.position.x,lumi.position.y+1.2,lumi.position.z),0xFFFFFF,{n:4,size:.3});
 const L=w>=3?['Fancy! Look at me!','The whole outfit! Wow.']:NW_SAY[it.slot];nkSay(L[Math.floor(Math.random()*L.length)])}
/* lift Lumi into the space above the tray so the tray never covers her */
function nwLift(){if(!NWT.open){CAM.voT=0;return}const sr=stage.getBoundingClientRect(),pr=nwEl.getBoundingClientRect();CAM.voT=Math.max(0,(sr.bottom-pr.top)*.62)}
function nwOpen(){if(NWT.open)return;NWT.open=1;nwRender();nwEl.hidden=false;nwLift();nkEl.hidden=true;ntCuddle(1);ntBar.hidden=true;NTH.idle=T+1e6;if(typeof fedClose==='function')fedClose()}
function nwClose(){if(!NWT.open)return;NWT.open=0;if(WDR.tryId){WDR.tryId='';wdApply()}nwEl.hidden=true;nwLift();if(NK.in)nkEl.hidden=false;NTH.idle=T;ntCuddle(0)}
$('#nkWBack').onclick=nwClose;
nwEl.addEventListener('click',e=>{const t=e.target.closest('.nwT');if(t){NWT.slot=t.dataset.s;nwRender();return}
 const i=e.target.closest('.nwI');if(i){const id=i.dataset.i,it=WDR_ITEMS.find(x=>x.id===id),own=WDR.own.includes(id);wdTap(id);if(own&&WDR.eq[it.slot]===id)nwReact(id);else if(!own&&WDR.tryId===id){flash('happy',1);nkSay('Try it on!')}nwRender();return}
 if(e.target.id==='nkWBuy'){const id=WDR.tryId;wdBuy();nwRender();if(WDR.own.includes(id))nwReact(id)}
 if(e.target.id==='nkWNo'){WDR.tryId='';wdApply();wdRender();nwRender()}});
const _nkAtNw=nkAt;nkAt=function(id,q){if(id==='mirror'){nwOpen();nkSay('Mirror time!');return}return _nkAtNw(id,q)};
for(const s of NK_ST)if(s.id==='mirror')s.h='Pick something to wear in the mirror.';
window.wardDebug={NWT,open:nwOpen,close:nwClose,apply:nwApply,WDR,items:WDR_ITEMS};
