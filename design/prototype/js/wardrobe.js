/* ================= Wardrobe: Christmas dress-up for Lumi (X2) =================
   Three slots (head, neck, body tint). Items are bought with stardust, tried on before buying, and
   saved in SV.wd. Everything is built from simple primitives that sit on Lumi's body group (tiltG),
   so they squash, lean and bob with her. */
const WDR_ITEMS=[
{id:'santa',slot:'head',n:'Santa Hat',c:10},{id:'elf',slot:'head',n:'Elf Hat',c:12},{id:'antlers',slot:'head',n:'Reindeer Antlers',c:15},
{id:'star',slot:'head',n:'Star Topper',c:18},{id:'wreath',slot:'head',n:'Holly Wreath',c:15},{id:'fox',slot:'head',n:'Fox Ears',c:0,secret:1},
{id:'scarf',slot:'neck',n:'Winter Scarf',c:8},{id:'candy',slot:'neck',n:'Candy Scarf',c:12},
{id:'coat',slot:'body',n:'Santa Coat',c:0,secret:1,tint:0xD94B4B},{id:'ginger',slot:'body',n:'Gingerbread',c:25,tint:0xD9A066},{id:'frosty',slot:'body',n:'Frosty',c:20,tint:0xE3F0FF}];
const WDR_SLOTS=['head','face','neck','body','back','feet'],WDR_SL={head:'Head',face:'Face',neck:'Neck',body:'Body',back:'Back',feet:'Shoes'};
const WDR={own:[],eq:{head:'',face:'',neck:'',body:'',back:'',feet:''},tryId:'',nodes:{}};
(function(){const raw=RAW_SAVE;
const w=raw.wd||{},ok=id=>WDR_ITEMS.some(i=>i.id===id);
WDR.own=Array.isArray(w.own)?w.own.filter(ok).filter((v,i,a)=>a.indexOf(v)===i):[];
WDR_SLOTS.forEach(s=>{const id=w.eq&&w.eq[s];const it=WDR_ITEMS.find(i=>i.id===id);WDR.eq[s]=it&&it.slot===s&&WDR.own.includes(id)?id:''});
SV.wd={own:WDR.own,eq:WDR.eq}})();
const wdM=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),WSH={};
function wdMesh(g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);return o}
const WDR_BUILD={
santa(){const g=new THREE.Group(),red=wdM(0xD94B4B),wh=wdM(0xFFFFFF,.95);g.add(wdMesh(new THREE.ConeGeometry(.46,.85,20),red,0,.42,0));const p=wdMesh(new THREE.SphereGeometry(.12,14,10),wh,0,.86,0);g.add(p);const b=wdMesh(new THREE.TorusGeometry(.44,.09,10,24),wh);b.rotation.x=PI/2;g.add(b);g.position.set(0,.8,.04);g.rotation.set(.08,0,-.28);return g},
elf(){const g=new THREE.Group(),gr=wdM(0x4CAF6E);const c=wdMesh(new THREE.ConeGeometry(.4,1.1,18),gr,0,.55,0);g.add(c);g.add(wdMesh(new THREE.SphereGeometry(.09,12,8),wdM(0xFFD36A,.4),0,1.1,0));const b=wdMesh(new THREE.TorusGeometry(.38,.08,10,22),wdM(0xD94B4B));b.rotation.x=PI/2;g.add(b);g.position.set(0,.8,.04);g.rotation.set(.05,0,.4);return g},
antlers(){const g=new THREE.Group(),br=wdM(0x9A6B45),cy=(r,l)=>new THREE.CylinderGeometry(r*.7,r,l,8);[-1,1].forEach(s=>{const a=new THREE.Group();a.add(wdMesh(cy(.045,.6),br,0,.3,0));[[.25,.3],[.42,.24]].forEach(([y,l])=>{const t=wdMesh(cy(.035,l),br,s*.1,y+.08,0);t.rotation.z=-s*.9;a.add(t)});a.position.set(s*.42,.88,-.02);a.rotation.z=-s*.35;g.add(a)});return g},
star(){const sh=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.11:.27,a=PI/2+i*PI/5;sh[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}sh.closePath();const geo=new THREE.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:false});geo.translate(0,0,-.045);const g=new THREE.Group();g.add(wdMesh(geo,new THREE.MeshStandardMaterial({color:0xFFC83D,roughness:.35,emissive:0x6a4a00,emissiveIntensity:.5})));g.position.set(0,1.18,.05);g.rotation.z=.12;return g},
wreath(){const g=new THREE.Group(),gr=wdM(0x3E8E55);const t=wdMesh(new THREE.TorusGeometry(.38,.1,10,24),gr);t.rotation.x=PI/2;g.add(t);for(let i=0;i<5;i++){const a=i/5*PI*2+.4;g.add(wdMesh(new THREE.SphereGeometry(.065,10,8),wdM(0xD94B4B,.5),Math.cos(a)*.38,.08,Math.sin(a)*.38))}g.position.set(0,.9,.06);g.rotation.x=.18;return g},
scarf(){const g=new THREE.Group(),r=wdM(0xD94B4B,.9);const t=wdMesh(new THREE.TorusGeometry(1,.1,10,36),r);t.rotation.x=PI/2;g.add(t);const w=wdM(0xFFFFFF,.9);for(let i=0;i<6;i++){const a=i/6*PI*2+.3,s=wdMesh(new THREE.BoxGeometry(.2,.21,.07),w,Math.cos(a),0,Math.sin(a));s.rotation.y=-a;g.add(s)}g.scale.set(1.08,1,.84);g.position.y=-.42;return g},
candy(){const g=new THREE.Group(),r=wdM(0xF2F2F2,.6),re=wdM(0xE04848,.6);const t=wdMesh(new THREE.TorusGeometry(1,.1,10,36),r);t.rotation.x=PI/2;g.add(t);for(let i=0;i<10;i++){const a=i/10*PI*2,s=wdMesh(new THREE.SphereGeometry(.11,10,8),re,Math.cos(a),0,Math.sin(a));s.scale.set(1,.9,1);g.add(s)}g.scale.set(1.08,1,.84);g.position.y=-.42;return g},
ginger(){const g=new THREE.Group(),w=wdM(0xFFFFFF,.9);[[0,-.12],[0,-.4],[0,-.68]].forEach(([x,y])=>{const o=wdMesh(new THREE.SphereGeometry(.07,10,8),w);place(o,x,y,.02);g.add(o)});return g},
fox(){const g=new THREE.Group(),o=wdM(0xE8863A),w=wdM(0xFFFFFF,.9);[-1,1].forEach(s=>{const e=wdMesh(new THREE.ConeGeometry(.15,.42,12),o,s*.42,.22,0);e.rotation.z=-s*.25;const i=wdMesh(new THREE.ConeGeometry(.08,.3,10),w,s*.42,.2,.07);i.rotation.z=-s*.25;g.add(e,i)});g.position.set(0,.92,.05);return g},
coat(){const g=new THREE.Group(),w=wdM(0xFFFFFF,.95),k=wdM(0x2A2630,.6);const b=wdMesh(new THREE.TorusGeometry(1,.09,10,36),k);b.rotation.x=PI/2;const gr=new THREE.Group();gr.add(b);gr.scale.set(1.06,1,.82);gr.position.y=-.5;g.add(gr);const bk=wdMesh(new THREE.BoxGeometry(.16,.13,.05),wdM(0xFFD36A,.35),0,-.5,.8);g.add(bk);[-.25,-.55,-.85].forEach(y=>{const o=wdMesh(new THREE.SphereGeometry(.05,10,8),w);place(o,0,y+.28,.02);g.add(o)});return g},
frosty(){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0xFFFFFF});[[-.55,-.2],[.5,-.35],[-.15,-.62]].forEach(([x,y])=>{const o=wdMesh(new THREE.CircleGeometry(.07,10),m);place(o,x,y,.02);g.add(o)});return g}};
function wdShown(){const s={...WDR.eq};if(WDR.tryId){const it=WDR_ITEMS.find(i=>i.id===WDR.tryId);if(it)s[it.slot]=it.id}return s}
function wdApply(){const sh=wdShown();WDR_ITEMS.forEach(it=>{let n=WDR.nodes[it.id];const on=sh[it.slot]===it.id;if(on&&!n){n=WDR.nodes[it.id]=WDR_BUILD[it.id]();tiltG.add(n)}if(n)n.visible=on});
const bd=WDR_ITEMS.find(i=>i.id===sh.body);PEACH.setHex(bd&&bd.tint?bd.tint:0xFFD9C4);
if(sh.head)lcrown.visible=false;else if(typeof crownUI==='function')crownUI()}
const _crownUI=crownUI;crownUI=function(){_crownUI();if(wdShown().head)lcrown.visible=false};
function wdRender(){const el=$('#wdBody');if(!el)return;const it=WDR_ITEMS.find(i=>i.id===WDR.tryId);let h='<div class="advHd">Dress-up · Stardust '+SV.dust+'</div>';
if(it)h+='<div class="wdTry"><span>Trying <b>'+it.n+'</b></span><span><button type="button" class="b" id="wdBuy"'+(SV.dust<it.c?' aria-disabled="true"':'')+'>Buy '+it.c+'</button> <button type="button" class="b" id="wdNo">Cancel</button></span></div>';
WDR_SLOTS.filter(s=>s!=='feet').map(s=>[s,WDR_SL[s]]).forEach(([s,l])=>{h+='<h3>'+l+'</h3><div class="wdGrid">'+WDR_ITEMS.filter(i=>i.slot===s&&!i.nk&&(!i.secret||WDR.own.includes(i.id))).map(i=>{const own=WDR.own.includes(i.id),on=WDR.eq[s]===i.id;return '<button type="button" class="b wdI" data-i="'+i.id+'" aria-pressed="'+(on?'true':'false')+'">'+i.n+'<small>'+(on?'Wearing':own?'Owned':i.c+' stardust')+'</small></button>'}).join('')+'</div>'});
h+='<div class="g"><button type="button" class="b" id="wdOff">Take everything off</button></div><div class="note">Tap an item to try it on. Buy it to keep it. A hat replaces the Frost Crown while worn.</div>';
el.innerHTML=h;
el.querySelectorAll('.wdI').forEach(b=>b.onclick=()=>wdTap(b.dataset.i));
const buy=$('#wdBuy');if(buy)buy.onclick=wdBuy;const no=$('#wdNo');if(no)no.onclick=()=>{WDR.tryId='';wdApply();wdRender()};
$('#wdOff').onclick=()=>{WDR_SLOTS.forEach(k=>WDR.eq[k]='');WDR.tryId='';wdSave();tag('All outfits off')}}
function wdSave(){SV.wd={own:WDR.own,eq:WDR.eq};save();wdApply();wdRender()}
function wdTap(id){const it=WDR_ITEMS.find(i=>i.id===id);if(!it)return;
if(WDR.own.includes(id)){WDR.tryId='';WDR.eq[it.slot]=WDR.eq[it.slot]===id?'':id;wdSave();if(WDR.eq[it.slot]){setPose('cheerUp',1);flash('happy',1.4);kick(.4);sfx.plink()}}
else{WDR.tryId=WDR.tryId===id?'':id;wdApply();wdRender();if(WDR.tryId){kick(.3);flash('happy',1)}}}
function wdBuy(){const it=WDR_ITEMS.find(i=>i.id===WDR.tryId);if(!it||WDR.own.includes(it.id))return;if(SV.dust<it.c){tag('Need '+(it.c-SV.dust)+' more stardust');return}
SV.dust-=it.c;WDR.own.push(it.id);WDR.eq[it.slot]=it.id;WDR.tryId='';stat();wdSave();setPose('cheerUp',1.6);flash('happy',2);kick(.7);hopSmall();spawnBurst('star',new THREE.Vector3(S.x,.9,S.z),0xFFD36A,{n:14,size:.3});sfx.star();tag('New outfit: '+it.n)}
$('#wdr').addEventListener('toggle',()=>{if($('#wdr').open){wdRender()}else if(WDR.tryId){WDR.tryId='';wdApply()}});
wdApply();wdRender();
