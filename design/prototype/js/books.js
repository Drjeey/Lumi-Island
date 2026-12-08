/* ================= Book World (B1): a library island of novels =================
   Reached by tapping the glowing storybook on the home island. Six genre shelves stand on a round library
   island: Fantasy, Action, Mystery, Sci-fi, Romance and Adventure. Walk to a shelf and Lumi puts on that genre's
   costume, her face changes, and the sky takes the genre's colour. Tap a shelf to pick one of its two short novels;
   reading plays three story beats as captions while Lumi acts each one with a different expression.
   Soft rules kept: every story is gentle, nothing can fail, sound is only the existing effects (off by default),
   reduced motion shortens fades and stops the floating, and Leave is always on screen. */
const BX=-44,LBR=6.8,BKR=4.3,BK_DEF=[
{id:'fantasy',  n:'Fantasy',   col:0x8F6AD8,sky:0xE6D8F7,sig:'awe',        cost:'fantasy',  tag:'Wizard hat on. A world of dragons and lanterns.',
 novels:[{n:'The Lantern Dragon',b:[['In the Hollow Mountain, a tiny dragon could not light her lantern.','curious','reach'],['Lumi shared one warm spark, and the lantern glowed gold.','awe','cheerUp'],['She carried light through every cave, and nobody feared the dark again.','happy','cheerUp']]},
         {n:'The Moon Library',b:[['A wizard kept the moon on a shelf, and it had gone quiet.','thinking','shrug'],['Lumi read it a bedtime story, one slow page at a time.','touched','cheeks'],['The moon hummed, brightened, and rolled back into the sky.','awe','cheerUp']]}]},
{id:'action',   n:'Action',    col:0xE8643A,sky:0xFAD9C4,sig:'determined', cost:'action',   tag:'Headband on. Fast, bold and brave.',
 novels:[{n:'Skybridge Run',b:[['The bridges across the sky began to fold, and the parcel had to arrive by noon.','determined','reach'],['Lumi leapt, rolled and bounced from plank to plank.','excited','cheerUp'],['The last bridge held. The parcel arrived, and everyone cheered.','happy','cheerUp']]},
         {n:'The Great Cake Chase',b:[['A runaway cake rolled down Market Hill, picking up speed.','surprised','surprise'],['Lumi dashed ahead and set a soft cushion across the road.','determined','reach'],['The cake landed with a boing, and the whole town shared it.','happy','cheerUp']]}]},
{id:'mystery',  n:'Mystery',   col:0x4A5FA8,sky:0xCBD3EE,sig:'thinking',   cost:'mystery',  tag:'Detective cap on. Every clue matters.',
 novels:[{n:'The Missing Mitten of Maple Street',b:[['One red mitten had vanished from the washing line.','thinking','shrug'],['Lumi followed small tracks to a hollow tree.','sly','reach'],['A sleepy squirrel had borrowed it for a nap. Case closed.','happy','cheerUp']]},
         {n:'Whispers in the Clock Tower',b:[['Every night at nine, the old clock whispered a word.','spooked','surprise'],['Lumi climbed the tower and listened closely.','curious','reach'],['The clock was only reading its bedtime poem. The tower smiled.','touched','cheeks']]}]},
{id:'scifi',    n:'Sci-fi',    col:0x2FB6C9,sky:0xC6EEF4,sig:'curious',    cost:'scifi',    tag:'Space helmet on. Stars, robots and wonder.',
 novels:[{n:'Starship Marshmallow',b:[['A fluffy ship drifted past the ring of Planet Pudding.','curious','reach'],['Lumi pressed the big green button, and the engines purred.','excited','cheerUp'],['They floated home with a pocket full of stardust.','awe','cheerUp']]},
         {n:'The Last Robot Gardener',b:[['One robot still watered the garden on a quiet moon.','touched','cheeks'],['Lumi planted a seed beside it, and they waited together.','calm','hold'],['A blue flower opened, and the robot beeped for joy.','happy','cheerUp']]}]},
{id:'romance',  n:'Romance',   col:0xE0719A,sky:0xF8D9E6,sig:'love',       cost:'romance',  tag:'A rose in her hair. Warm, shy and sweet.',
 novels:[{n:'Two Kites, One Sky',b:[['Two kites from two hills kept dancing in the same wind.','curious','cheeks'],['Their strings tangled into a ribbon, and both flyers laughed.','shy','cheeks'],['They met halfway and shared one very big picnic.','love','cheerUp']]},
         {n:'Letters in the Snow',b:[['Every morning, a letter appeared in the snow.','curious','reach'],['Lumi wrote back with a tiny star at the end.','shy','cheeks'],['The sender turned out to be the lantern-keeper next door.','love','cheerUp']]}]},
{id:'adventure',n:'Adventure', col:0x4FA46A,sky:0xD5EBC9,sig:'excited',    cost:'adventure',tag:'Explorer hat on. Maps, islands and treasure.',
 novels:[{n:'Map of the Singing Island',b:[['A torn map showed an island that hummed when the tide came in.','curious','reach'],['Lumi sailed through fog by following the humming.','determined','cheerUp'],['The island sang back, and the map filled itself in.','awe','cheerUp']]},
         {n:'Treasure Under the Tide',b:[['At the lowest tide, a red X appeared on the sand.','surprised','surprise'],['Lumi dug with a spoon and found a chest of seashell coins.','excited','cheerUp'],['She shared them with every crab on the beach.','happy','cheerUp']]}]}];
const BK={in:false,zone:null,costumeOf:null,read:[],w:0,tint:new THREE.Color(0xF2E8F7),stations:[],cost:{},step:null,gate:null,reading:null,vt:0,fade:0};
(function(){const r=RAW_SAVE.books&&Array.isArray(RAW_SAVE.books.read)?RAW_SAVE.books.read:[];const ok=BK_DEF.flatMap(g=>g.novels.map((_,i)=>g.id+i));BK.read=r.filter(id=>ok.includes(id)).filter((v,i,a)=>a.indexOf(v)===i);SV.books={read:BK.read}})();
const bkTotal=BK_DEF.length*2,bkSave=()=>{SV.books={read:BK.read};save()};
/* new face expressions, used by the costumes and the stories (the face only has eyes, blush and a mouth, so each is a mix of those) */
Object.assign(EXPR,{awe:{wide:1.2,open:1.35,mouth:.35,blush:.35},determined:{open:.55,wide:1.05,blush:.15},thinking:{open:.85,away:1,lx:-.55,ly:.55,blush:.3},sly:{open:.5,away:1,lx:.9,ly:-.05,blush:.45,mouth:.12},spooked:{wide:1.3,open:1.55,mouth:.7,blush:0},love:{aw:1,blush:1,mouth:.22},excited:{aw:1,blush:.85,mouth:.75},curious:{wide:1.1,open:1.2,away:1,lx:.6,ly:.5,blush:.3},touched:{aw:1,sr:.35,blush:.9,mouth:.1}});
/* ---------- the island ---------- */
const BG=new THREE.Group();BG.position.x=BX;scene.add(BG);
const bkAdd=(m,x=0,y=0,z=0,p=BG)=>{m.position.set(x,y,z);p.add(m);return m};
{const top=new THREE.Mesh(new THREE.CylinderGeometry(LBR,LBR*.96,.5,56),mat(0xF3E6D3,.95));bkAdd(top,0,-.25,0);
const under=new THREE.Mesh(new THREE.ConeGeometry(LBR*.96,2.8,36),mat(0xB88E6A,.95));under.rotation.x=PI;bkAdd(under,0,-1.9,0);
const rug=new THREE.Mesh(new THREE.CircleGeometry(2.3,40),mat(0xE9B8C4,.95));rug.rotation.x=-PI/2;bkAdd(rug,0,.012,0);
const rug2=new THREE.Mesh(new THREE.RingGeometry(1.5,1.7,40),mat(0xFFF3E6,.95));rug2.rotation.x=-PI/2;bkAdd(rug2,0,.016,0);
const path=new THREE.Mesh(new THREE.RingGeometry(BKR-.6,BKR+.6,64),mat(0xE8D4B6,.95));path.rotation.x=-PI/2;bkAdd(path,0,.008,0);
/* a reading lamp and a stack of books on the rug */
const lamp=new THREE.Group();lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,1.1,10),mat(0x7B5E45)));const sh=new THREE.Mesh(new THREE.ConeGeometry(.42,.4,16,1,true),new THREE.MeshStandardMaterial({color:0xFFE3A6,roughness:.7,side:THREE.DoubleSide,emissive:0xFFD27A,emissiveIntensity:.35}));sh.position.y=.62;lamp.add(sh);lamp.children[0].position.y=.55;bkAdd(lamp,-1.0,0,-.4);
[[0xE05A5A,.5],[0x5A8FE0,.42],[0xF0C74A,.34]].forEach((b,i)=>{const bk=new THREE.Mesh(new THREE.BoxGeometry(.9-i*.1,.14,.62-i*.05),mat(b[0],.8));bk.rotation.y=i*.35;bkAdd(bk,.9,.07+i*.15,-.3)});
/* a bookshelf wall along the back */
const cv2=document.createElement('canvas');cv2.width=256;cv2.height=64;const g2=cv2.getContext('2d');g2.fillStyle='#8B6B4C';g2.fillRect(0,0,256,64);const cols=['#E05A5A','#5A8FE0','#F0C74A','#6FBF7A','#B58AE0','#F29A5A','#4FC0C9','#E27BA6'];for(let r=0;r<2;r++){let x=4;while(x<250){const w=10+Math.floor((x*7+r*13)%9),h=22+((x*5+r*11)%8);g2.fillStyle=cols[(x+r*3)%cols.length];g2.fillRect(x,r*32+(30-h)+2,w,h);x+=w+2}}
const tx=new THREE.CanvasTexture(cv2);
for(let i=0;i<5;i++){const a=PI+(i-2)*.36,x=Math.cos(a)*(LBR-.8),z=Math.sin(a)*(LBR-.8);const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(1.9,1.4,.4),mat(0x8B6B4C,.9)));const f=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.2),new THREE.MeshStandardMaterial({map:tx,roughness:.9}));f.position.z=.21;g.add(f);g.position.set(x,.7,z);g.rotation.y=Math.atan2(-x,-z);BG.add(g);obst.push({x:BX+x,z,r:.5,loc:'books'})}}
/* ---------- genre stations ---------- */
const bkHeart=(()=>{const s=new THREE.Shape();s.moveTo(.25,.25);s.bezierCurveTo(.25,.25,.2,0,0,0);s.bezierCurveTo(-.3,0,-.3,.35,-.3,.35);s.bezierCurveTo(-.3,.55,-.1,.77,.25,.95);s.bezierCurveTo(.6,.77,.8,.55,.8,.35);s.bezierCurveTo(.8,.35,.8,0,.5,0);s.bezierCurveTo(.35,0,.25,.25,.25,.25);const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false});g.translate(-.25,-.45,-.08);return g})();
const bkBolt=(()=>{const s=new THREE.Shape();[[.1,.6],[-.25,.05],[-.02,.05],[-.18,-.55],[.28,.12],[.04,.12],[.3,.6]].forEach((p,i)=>s[i?'lineTo':'moveTo'](p[0],p[1]));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false});g.translate(0,0,-.07);return g})();
const bkEmi=(c,i=.5)=>new THREE.MeshStandardMaterial({color:c,roughness:.45,emissive:c,emissiveIntensity:i});
const BK_DIO={
fantasy(g,c){const m=mat(0xCDB8F0);[[0,0,.5,.55],[-.5,-.1,.28,.5],[.5,-.1,.28,.5]].forEach(a=>{bkAdd(new THREE.Mesh(new THREE.BoxGeometry(a[2],a[3],a[2]),m),a[0],a[3]/2-.15,0,g);bkAdd(new THREE.Mesh(new THREE.ConeGeometry(a[2]*.75,.38,10),mat(0x7B4FC0)),a[0],a[3]-.15+.19,0,g)});bkAdd(new THREE.Mesh(GSPH,bkEmi(0xFFD36A,.8)),0,.95,0,g).scale.setScalar(.09)},
action(g,c){const rk=new THREE.Group();rk.add(new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.7,12),mat(0xF4F1EC,.5)));bkAdd(new THREE.Mesh(new THREE.ConeGeometry(.16,.3,12),mat(0xE8433A,.5)),0,.5,0,rk);[-1,1].forEach(s=>{const f=new THREE.Mesh(new THREE.BoxGeometry(.04,.28,.2),mat(0xE8433A,.5));f.position.set(s*.2,-.28,0);rk.add(f)});bkAdd(new THREE.Mesh(new THREE.ConeGeometry(.12,.35,10),bkEmi(0xFFA63A,.9)),0,-.52,0,rk).rotation.x=PI;rk.rotation.z=-.5;bkAdd(rk,0,.35,0,g);const b=new THREE.Mesh(bkBolt,bkEmi(0xFFC93A,.8));b.scale.setScalar(.85);bkAdd(b,.62,.3,0,g)},
mystery(g,c){const t=new THREE.Mesh(new THREE.TorusGeometry(.3,.05,8,24),mat(0xD9B24A,.35));bkAdd(t,0,.4,0,g);const h=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.4,8),mat(0xD9B24A,.35));h.rotation.z=.6;bkAdd(h,.3,.15,0,g);const gl=new THREE.Mesh(new THREE.CircleGeometry(.27,20),new THREE.MeshStandardMaterial({color:0xBFE3FF,transparent:true,opacity:.4,roughness:.1}));bkAdd(gl,0,.4,.01,g);const l=new THREE.Mesh(new THREE.BoxGeometry(.22,.28,.22),bkEmi(0xFFD27A,.9));bkAdd(l,-.6,.1,0,g);[[-.1,-.1,.4],[.2,-.2,.34],[-.3,.05,.28]].forEach(a=>{const f=new THREE.Mesh(GSPH,new THREE.MeshBasicMaterial({color:0xFFFFFF,transparent:true,opacity:.3}));f.scale.setScalar(a[2]);bkAdd(f,a[0],a[1],.35,g)})},
scifi(g,c){bkAdd(new THREE.Mesh(GSPH,mat(0x7FD6E6,.4)),0,.45,0,g).scale.setScalar(.38);const r=new THREE.Mesh(new THREE.TorusGeometry(.62,.045,8,36),bkEmi(0xB59CFF,.5));r.rotation.x=1.15;r.rotation.y=.25;bkAdd(r,0,.45,0,g);bkAdd(new THREE.Mesh(GSPH,bkEmi(0xFFF1A6,.9)),.75,.95,0,g).scale.setScalar(.07);bkAdd(new THREE.Mesh(GSPH,bkEmi(0xFFF1A6,.9)),-.7,.9,.2,g).scale.setScalar(.05)},
romance(g,c){const h=new THREE.Mesh(bkHeart,bkEmi(0xF0749E,.45));h.scale.setScalar(.8);bkAdd(h,0,.4,0,g);const h2=new THREE.Mesh(bkHeart,bkEmi(0xFFB3C9,.4));h2.scale.setScalar(.38);bkAdd(h2,.6,.75,0,g);bkAdd(new THREE.Mesh(GSPH,mat(0xD94B6B,.5)),-.55,.25,0,g).scale.setScalar(.15);bkAdd(new THREE.Mesh(new THREE.ConeGeometry(.08,.2,8),mat(0x4C9A5E)),-.42,.15,0,g).rotation.z=-1.1},
adventure(g,c){const tr=new THREE.Group();tr.add(new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,.7,8),mat(0x9A6B45)));[0,2.1,4.2].forEach(a=>{const l=new THREE.Mesh(new THREE.ConeGeometry(.12,.55,6),mat(0x4FA46A));l.position.y=.4;l.rotation.z=1.2;l.rotation.y=a;l.position.x=Math.cos(a)*.12;l.position.z=Math.sin(a)*.12;tr.add(l)});bkAdd(tr,-.4,.35,0,g);bkAdd(new THREE.Mesh(new THREE.BoxGeometry(.5,.3,.34),mat(0xA9703A,.7)),.35,.15,0,g);const lid=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.5,12,1,false,0,PI),mat(0x8A5A2E,.7));lid.rotation.z=PI/2;lid.rotation.y=PI/2;bkAdd(lid,.35,.3,0,g);bkAdd(new THREE.Mesh(new THREE.BoxGeometry(.08,.08,.06),bkEmi(0xFFD36A,.7)),.35,.22,.18,g)}};
BK_DEF.forEach((def,i)=>{const a=i*PI/3,cx=Math.cos(a)*BKR,cz=Math.sin(a)*BKR,g=new THREE.Group();g.position.set(cx,0,cz);g.rotation.y=Math.atan2(-cx,-cz);BG.add(g);
bkAdd(new THREE.Mesh(new THREE.CylinderGeometry(.8,.9,.55,20),mat(def.col,.8)),0,.275,0,g);bkAdd(new THREE.Mesh(new THREE.CylinderGeometry(.86,.86,.08,20),mat(0xFFF3E6,.9)),0,.58,0,g);
const bk=new THREE.Group();[-1,1].forEach(s=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.5,.05,.6),mat(0xFFF7EA,.9));p.position.x=s*.26;p.rotation.z=s*.2;bk.add(p);const cvr=new THREE.Mesh(new THREE.BoxGeometry(.54,.03,.64),mat(def.col,.7));cvr.position.set(s*.27,-.04,0);cvr.rotation.z=s*.2;bk.add(cvr)});bkAdd(bk,0,.76,.05,g);
const dio=new THREE.Group();BK_DIO[def.id](dio,def.col);dio.position.y=1.15;g.add(dio);
const gl=spk(def.col,2.6);gl.position.set(0,1.5,0);g.add(gl);
const wx=BX+cx,fx=BX+Math.cos(a)*(BKR-1.5),fz=Math.sin(a)*(BKR-1.5);
BK.stations.push({def,i,g,dio,gl,x:wx,z:cz,fx,fz,ph:i*1.3});obst.push({x:wx,z:cz,r:.95,loc:'books'})});
/* ---------- costumes (small primitives on Lumi's body group, like the wardrobe) ---------- */
const BK_COST={
fantasy(){const g=new THREE.Group(),p=wdM(0x5B3FA8),gold=wdM(0xFFC83D,.4);g.add(wdMesh(new THREE.ConeGeometry(.52,1.15,20),p,0,.58,0));const b=wdMesh(new THREE.TorusGeometry(.5,.08,10,26),wdM(0x4A3190));b.rotation.x=PI/2;g.add(b);[[.2,.5,.46],[-.25,.7,.4],[.1,.25,.5]].forEach(a=>g.add(wdMesh(new THREE.SphereGeometry(.055,8,6),gold,a[0],a[1],a[2])));g.add(wdMesh(new THREE.SphereGeometry(.09,10,8),gold,.1,1.17,0));g.position.set(0,.8,.04);g.rotation.set(.06,0,-.22);return g},
action(){const g=new THREE.Group(),r=wdM(0xE0453A,.7);const t=wdMesh(new THREE.TorusGeometry(1,.075,10,36),r);t.rotation.x=PI/2;const gr=new THREE.Group();gr.add(t);gr.scale.set(.9,1,.86);gr.position.y=.48;g.add(gr);[-1,1].forEach(s=>{const k=wdMesh(new THREE.BoxGeometry(.5,.1,.04),r,s*.3,.42,-.82);k.rotation.z=s*.5;g.add(k)});g.add(wdMesh(new THREE.BoxGeometry(.18,.12,.04),wdM(0xFFD36A,.35),0,.48,.87));return g},
mystery(){const g=new THREE.Group(),br=wdM(0x7A6248,.9);g.add(wdMesh(new THREE.CylinderGeometry(.58,.68,.3,22),br,0,.12,0));g.add(wdMesh(new THREE.BoxGeometry(.9,.06,.5),wdM(0x5E4A35,.9),0,-.02,.62));g.add(wdMesh(new THREE.SphereGeometry(.07,8,6),wdM(0x3E2F22),0,.3,0));g.position.set(0,.78,.02);g.rotation.x=.08;
const m=new THREE.Group(),gold=wdM(0xD9B24A,.35);const t=wdMesh(new THREE.TorusGeometry(.3,.05,8,22),gold);m.add(t);const h=wdMesh(new THREE.CylinderGeometry(.045,.045,.42,8),gold,.22,-.3,0);h.rotation.z=.7;m.add(h);m.add(wdMesh(new THREE.CircleGeometry(.27,18),new THREE.MeshStandardMaterial({color:0xBFE3FF,transparent:true,opacity:.35,roughness:.1,depthWrite:false}),0,0,0));m.position.set(1.18,-.62,.6);g.userData.mag=m;return g},
scifi(){const g=new THREE.Group();g.add(wdMesh(new THREE.SphereGeometry(1.32,22,16),new THREE.MeshStandardMaterial({color:0xBFEFFF,transparent:true,opacity:.16,roughness:.05,depthWrite:false}),0,0,0));g.add(wdMesh(new THREE.CylinderGeometry(.03,.03,.5,8),wdM(0x9FB3C4,.4),0,1.5,0));g.add(wdMesh(new THREE.SphereGeometry(.1,10,8),bkEmi(0x6FFFE0,.9),0,1.8,0));const r=wdMesh(new THREE.TorusGeometry(1.3,.05,8,32),wdM(0x9FB3C4,.4),0,-.52,0);r.rotation.x=PI/2;g.add(r);return g},
romance(){const g=new THREE.Group();g.add(wdMesh(new THREE.SphereGeometry(.16,12,9),wdM(0xD94B6B,.5),0,0,0));for(let i=0;i<5;i++){const a=i*1.26;g.add(wdMesh(new THREE.SphereGeometry(.09,8,6),wdM(0xE6708C,.5),Math.cos(a)*.13,Math.sin(a)*.13,.03))}[-1,1].forEach(s=>{const l=wdMesh(new THREE.ConeGeometry(.07,.24,8),wdM(0x4C9A5E),s*.22,-.14,0);l.rotation.z=-s*1.1;g.add(l)});g.position.set(.6,.78,.14);return g},
adventure(){const g=new THREE.Group(),tan=wdM(0xC9A25E,.85);g.add(wdMesh(new THREE.SphereGeometry(.62,18,10,0,PI*2,0,PI/2),tan,0,.12,0));g.add(wdMesh(new THREE.CylinderGeometry(1.0,1.0,.06,28),wdM(0xB28947,.85),0,.1,0));const b=wdMesh(new THREE.TorusGeometry(.62,.055,8,24),wdM(0x6B4A2C),0,.2,0);b.rotation.x=PI/2;g.add(b);g.position.set(0,.74,.02);g.rotation.x=.1;return g}};
function bkDress(id){if(BK.costumeOf===id)return;bkUndress(true);if(!id)return;if(!BK.cost[id])BK.cost[id]=BK_COST[id]();const n=BK.cost[id];if(!n.parent)tiltG.add(n);n.visible=true;if(n.userData.mag){if(!n.userData.magAdded){tiltG.add(n.userData.mag);n.userData.magAdded=1}n.userData.mag.visible=true}BK.costumeOf=id;lcrown.visible=false;wdHeadHide()}
function bkUndress(keep){const n=BK.cost[BK.costumeOf];if(n){n.visible=false;if(n.userData.mag)n.userData.mag.visible=false}BK.costumeOf=null;if(!keep){wdApply()}}
const wdHeadHide=()=>{WDR_ITEMS.forEach(it=>{const n=WDR.nodes[it.id];if(n&&(it.slot==='head'||it.slot==='neck'))n.visible=false})};
const _wdApplyB=wdApply;wdApply=function(){_wdApplyB();if(BK.costumeOf)wdHeadHide()};
/* the sky takes the genre's colour while Lumi is in the Book World */
const _festEnvB=festEnv;festEnv=function(){_festEnvB();if(BK.w>.002)cur.sky.lerp(BK.tint,BK.w)};
/* ---------- the gate on the home island ---------- */
const BK_GATE={x:-5.0,z:-3.3};
{const g=new THREE.Group();g.position.set(BK_GATE.x,0,BK_GATE.z);island.add(g);g.add(new THREE.Mesh(new THREE.CylinderGeometry(.75,.85,.4,20),mat(0xDCD6E4,.9)).translateY(.2));const bk=new THREE.Group();[-1,1].forEach(s=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.7,.06,.9),mat(0xFFF7EA,.9));p.position.x=s*.36;p.rotation.z=s*.55;bk.add(p);const c=new THREE.Mesh(new THREE.BoxGeometry(.74,.04,.94),mat(0x8F6AD8,.7));c.position.set(s*.38,-.05,0);c.rotation.z=s*.55;bk.add(c)});bk.position.y=1.1;bk.rotation.x=-.5;g.add(bk);const gl=spk(0xC8A6FF,3);gl.position.y=1.3;g.add(gl);BK.gate={g,bk,gl};obst.push({x:BK_GATE.x,z:BK_GATE.z,r:.9})}
/* ---------- UI ---------- */
const bkEl=document.createElement('div');bkEl.id='bkd';bkEl.hidden=true;bkEl.setAttribute('role','dialog');bkEl.setAttribute('aria-label','Book World');
bkEl.innerHTML='<div class="bkHd"><b id="bkT"></b><button type="button" class="b" id="bkLeave" aria-label="Leave the Book World">Leave</button></div><div id="bkList"></div><div id="bkRead" hidden><div class="bar"><i id="bkB" style="width:0"></i></div><p id="bkCap" role="status" aria-live="polite"></p><div class="bkRow"><button type="button" class="b" id="bkNext">Next</button><button type="button" class="b" id="bkStop">Stop</button></div></div>';
$('#menu').parentElement.appendChild(bkEl);
const bkFade=document.createElement('div');bkFade.id='bkfade';document.body.appendChild(bkFade);
const bkHex=c=>'#'+c.toString(16).padStart(6,'0');
function bkRenderList(){const z=BK.zone,def=BK_DEF.find(g=>g.id===z);$('#bkT').textContent=BK.in?'Book World · '+BK.read.length+'/'+bkTotal+' read':'';
if(!def){$('#bkList').innerHTML='<p class="bkHint">Walk to a shelf, or tap one, to see its novels.</p>';return}
$('#bkList').innerHTML='<p class="bkHint"><b style="color:'+bkHex(def.col)+'">'+def.n+'</b> · '+def.tag+'</p><div class="bkRow">'+def.novels.map((n,i)=>'<button type="button" class="b bkN" data-n="'+def.id+i+'">'+n.n+'<small>'+(BK.read.includes(def.id+i)?'Read':'Start reading')+'</small></button>').join('')+'</div>';
$('#bkList').querySelectorAll('.bkN').forEach(b=>b.onclick=()=>bkStart(b.dataset.n))}
/* enter and leave, with a short fade */
function bkFadeDo(fn){if(RM){fn();return}bkFade.classList.add('on');setTimeout(()=>{fn();bkFade.classList.remove('on')},450)}
function bkGate(){if(BK.in||BK.busy)return;if(typeof TOUR!=='undefined'&&TOUR.on){tag('Leave the tour first');return}if(KING.active||KING.cine){tag('Finish the Frost King first');return}if(SAN.active){tag('Leave the Santa fight first');return}if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}
tag('The storybook opens...');sfx.bell&&sfx.bell();BK.busy=true;bkFadeDo(()=>{BK.busy=false;bkEnter()})}
function bkEnter(){wake();stopHold();S.hop=null;S.path=[];S.onArrive=null;S.loc='books';S.x=BX;S.z=5.0;BK.in=true;BK.zone=null;BK.reading=null;document.body.classList.add('books');GL.until=T+1e9;GL.x=BX;GL.z=5;GL.y=.5;GL.zoom=.55;camT.set(BX,.5,5);CAM.tZ=.55;CAM.tAz=0;CR.next=T+9999;festUI();bkEl.hidden=false;bkRenderList();flash('awe',1.6);setPose('cheerUp',1.2);hopSmall();card('Book World',RM?1.2:2)}
function bkLeave(cb){if(!BK.in||BK.busy)return;BK.busy=true;bkFadeDo(()=>{BK.busy=false;bkExit();cb&&cb()})}
function bkExit(){BK.in=false;BK.zone=null;BK.reading=null;bkUndress();S.hop=null;S.path=[];S.loc='home';S.x=BK_GATE.x+1.2;S.z=BK_GATE.z+1.4;document.body.classList.remove('books');GL.until=0;CAM.tAz=0;CAM.tZ=.62;camT.set(S.x,.2,S.z);CR.next=T+8;bkEl.hidden=true;$('#bkRead').hidden=true;festUI();reframe();flash('happy',1.4)}
const _travelB=travel;travel=function(to,cb){if(S.loc==='books'){bkLeave(()=>_travelB(to,cb));return}return _travelB(to,cb)};
const _festUIB=festUI;festUI=function(){_festUIB();if(S.loc==='books'){$('#verbs').hidden=true;$('#top h1').textContent='Book World'}};
const _blockedB=blocked;blocked=function(x,z){if(S.loc!=='books')return _blockedB(x,z);for(const o of obst){if(o.loc!=='books')continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=o.r+.8*S.sc;if(d<m){const k=d>1e-3?m/d:1;x=o.x+(d>1e-3?dx*k:m);z=o.z+(d>1e-3?dz*k:0)}}const ddx=x-BX,rr=Math.hypot(ddx,z),R=Math.abs(Math.abs(Math.atan2(z,ddx))-PI)<.95?4.9:LBR-.7;if(rr>R){x=BX+ddx*R/rr;z*=R/rr}return[x,z]};
$('#bkLeave').onclick=()=>bkLeave();
/* reading a novel */
function bkStart(id){const gi=BK_DEF.find(g=>id.startsWith(g.id)),ni=+id.slice(gi.id.length),nv=gi.novels[ni];BK.reading={id,gi,nv,i:-1,tm:0,need:0};$('#bkList').hidden=true;$('#bkRead').hidden=false;bkBeat(0)}
function bkBeat(i){const R=BK.reading;if(!R)return;if(i>=R.nv.b.length){bkFinish();return}R.i=i;R.tm=0;const b=R.nv.b[i];R.need=Math.max(4,b[0].split(/\s+/).length/2.4+1.2);$('#bkCap').textContent=b[0];$('#bkB').style.width=Math.round((i+1)/R.nv.b.length*100)+'%';$('#bkT').textContent=R.nv.n+' · '+(i+1)+'/'+R.nv.b.length;$('#bkNext').textContent=i>=R.nv.b.length-1?'The end':'Next';
flash(b[1],R.need);setPose(b[2],Math.min(R.need,2.6));kick(.4);spawnBurst(i===R.nv.b.length-1?'star':'sparkle',new THREE.Vector3(S.x,1.2,S.z),R.gi.col,{n:10,size:.22});(i===R.nv.b.length-1?sfx.star:sfx.note)&&(i===R.nv.b.length-1?sfx.star():sfx.note())}
function bkFinish(){const R=BK.reading;BK.reading=null;if(!R)return;const first=!BK.read.includes(R.id);if(first){BK.read.push(R.id);bkSave();payOnce('bk'+(BK_DEF.indexOf(R.gi)*2+ +R.id.slice(R.gi.id.length)),2);if(typeof advBump==='function')advBump('book');if(BK.read.length===bkTotal){payOnce('bk99',10);setTimeout(()=>tag('Every novel read! +10 stardust'),2400)}}
card('The end',RM?1:2);spawnBurst('star',new THREE.Vector3(S.x,1.4,S.z),R.gi.col,{n:18,size:.3});flash('happy',2);setPose('cheerUp',1.6);hopSmall();tag(first?'"'+R.nv.n+'" finished (+2 stardust)':'"'+R.nv.n+'" read again');
$('#bkRead').hidden=true;$('#bkList').hidden=false;bkRenderList()}
$('#bkNext').onclick=()=>{if(BK.reading)bkBeat(BK.reading.i+1)};$('#bkStop').onclick=()=>{BK.reading=null;$('#bkRead').hidden=true;$('#bkList').hidden=false;bkRenderList();flash('calm',1)};
/* tap targets: the gate on the home island, and each shelf */
const _fTbk=fTargets;fTargets=function(){const o=_fTbk();if(!BK.in)o.push({p:new THREE.Vector3(BK_GATE.x,1,BK_GATE.z),loc:'home',sz:1.4,fn:()=>goFor('home',BK_GATE.x+1.2,BK_GATE.z+1.4,bkGate)});
else BK.stations.forEach(s=>o.push({p:new THREE.Vector3(s.x,1,s.z),loc:'books',sz:1.5,fn:()=>goFor('books',s.fx,s.fz,()=>{BK.zone=s.def.id;bkApplyZone();bkRenderList()})}));return o};
/* zone: which shelf Lumi is standing at decides the costume, face and sky */
function bkApplyZone(){const def=BK_DEF.find(g=>g.id===BK.zone);if(def){bkDress(def.cost);flash(def.sig,2.4);setPose('cheerUp',1);kick(.5);hopSmall();spawnBurst('sparkle',new THREE.Vector3(S.x,1.2,S.z),def.col,{n:10,size:.22});tag(def.n+': '+def.tag);BK.tint.setHex(def.sky)}else{bkUndress();BK.tint.setHex(0xF2E8F7)}}
/* per-frame */
const _sanBk=santaStep;santaStep=function(dt){_sanBk(dt);bkStep(dt)};
function bkStep(dt){const t=T;BK.w+=((BK.in?.75:0)-BK.w)*(1-Math.exp(-dt*2.5));
if(BK.gate&&!RM){BK.gate.bk.position.y=1.1+Math.sin(t*1.6)*.06;BK.gate.gl.material.opacity=.45+.2*Math.sin(t*2)}
if(!BK.in)return;CR.next=Math.max(CR.next,T+5);GL.until=T+1e9;const k=1-Math.exp(-dt*3.5);GL.x+=(S.x-GL.x)*k;GL.z+=(S.z-GL.z)*k;GL.y=.5;GL.zoom=Math.min(.55,CAM.tZ);
BK.stations.forEach(s=>{if(!RM){s.dio.position.y=1.15+Math.sin(t*1.3+s.ph)*.08;s.dio.rotation.y=Math.sin(t*.6+s.ph)*.35}s.gl.material.opacity=.4+.2*Math.sin(t*1.7+s.ph)});
/* zone follows where Lumi stands (not while she is reading) */
if(!BK.reading&&!S.hop){let z=null,bd=2.4;BK.stations.forEach(s=>{const d=Math.hypot(S.x-s.x,S.z-s.z);if(d<bd){bd=d;z=s.def.id}});if(z!==BK.zone&&T>(BK.zT||0)){BK.zone=z;BK.zT=T+.8;bkApplyZone();bkRenderList()}}
if(BK.zone==='romance'&&!RM&&t>(BK.hT||0)){BK.hT=t+.7;spawn('heart',S.x+(Math.random()-.5)*1.2,1.2,S.z+.3,{size:.35,vy:.7,vx:(Math.random()-.5)*.2,life:1.3,top:true})}
const R=BK.reading;if(R){R.tm+=dt;if(R.tm>=R.need)bkBeat(R.i+1)}
if(t>BK.vt){BK.vt=t+.25;const sr=stage.getBoundingClientRect(),pr=bkEl.getBoundingClientRect();if(!document.querySelector('#feP:not([hidden]),#avD:not([hidden]),#srD:not([hidden])'))CAM.voT=Math.max(0,(sr.height-78-(pr.top-sr.top))/2)}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&BK.in&&!BK.busy&&!(typeof TOUR!=='undefined'&&TOUR.on))bkLeave()});
/* journal line */
if(typeof renderJournal==='function'){const _rjB=renderJournal;renderJournal=function(){_rjB();const el=$('#jList');if(el&&!el.querySelector('.bkLn')){const d=document.createElement('div');d.className='bkLn note';d.textContent='Book World '+BK.read.length+'/'+bkTotal+' novels read';el.appendChild(d)}}}
/* debug: jump in and out */
window.bkDebug={enter:()=>{S.loc==='home'?bkEnter():tag('Go home first')},leave:()=>bkLeave(),zone:id=>{BK.zone=id;bkApplyZone();bkRenderList()}};
