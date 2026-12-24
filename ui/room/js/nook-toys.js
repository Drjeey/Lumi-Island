/* ================= Lumi's Nook: loose toys and the desk drawer =================
   Things to pick up, drag and throw: a beach ball, two floor cushions, a pile of books, a block tower and, once
   found in the drawer, a marble. A very small physics of its own (round footprints, gravity, the round wall,
   the furniture circles and Lumi): enough for soft toys, with nothing to load and nothing that can fail.
   Every toy is also in the object menu, so the keyboard reaches all of it without dragging. */
const NTY={list:[],by:{},held:null,down:null,say:0,snd:0,nextHit:0,px:0,pz:0,strike:0};
/* NTY_Z keeps toys out of the front strip, where the room's panel would hide them */
const NTY_R=5.7,NTY_G=14,NTY_Z=4.3;

/* r: footprint radius, h: half height, m: weight, b: bounce, f: floor drag, roll: turns as it moves */
function ntyMake(o){const g=new THREE.Group();NKG.add(g);o.build(g);
 if(o.r<.3){const hit=new THREE.Mesh(nkSph,new THREE.MeshBasicMaterial({visible:false}));hit.scale.setScalar(.36);g.add(hit)}
 const t=Object.assign({m:1,b:.35,f:4,roll:false,stack:'',level:0},o,{g,home:o.at.slice(),x:o.at[0],y:o.at[1]===undefined?o.h:o.at[1],z:o.at[2],vx:0,vy:0,vz:0,sx:0,sz:0,asleep:true,fly:null});
 g.position.set(t.x,t.y,t.z);g.rotation.y=o.yaw||0;NTY.list.push(t);NTY.by[t.id]=t;return t}
const ntyBall=(g,r,a,b)=>{nkaMesh(g,nkSph,ntM(a,.45),0,0,0,r);const band=nkaMesh(g,new THREE.TorusGeometry(1,.13,8,28),ntM(b,.5),0,0,0,r*.99);band.rotation.x=PI/2;nkaMesh(g,nkSph,ntM(b,.5),0,r*.9,0,r*.28,r*.14,r*.28)};

ntyMake({id:'beach',name:'Beach ball',r:.4,h:.4,m:.6,b:.7,f:1.1,roll:true,at:[-1.9,.4,1.7],build:g=>ntyBall(g,.4,0x6FC3FF,0xFFFFFF)});
[['cushA',0xFF9FB8,[-2.8,.17,-.6],.3],['cushB',0xA9DCC8,[2.8,.17,0],-.4]].forEach(([id,c,at,yaw])=>ntyMake({id,name:'Floor cushion',r:.52,h:.17,m:1.6,b:.22,f:7,at,yaw,cushion:true,build(g){nkaMesh(g,nkSph,ntM(c,.95,{map:NL_TX.cloth}),0,0,0,.58,.2,.58);nkaMesh(g,nkSph,ntM(0xFFF3E8,.9),0,.19,0,.08,.04,.08)}}));
[0xC9B6F0,0xFFD36A,0x9FD8FF].forEach((c,i)=>ntyMake({id:'book'+i,name:'Loose books',r:.3,h:.07,m:.7,b:.15,f:8,stack:'books',level:i,at:[2,.07+i*.14,2.2],yaw:(i-1)*.25,build(g){nkaMesh(g,nkBox,ntM(c,.85),0,0,0,.52,.13,.4);nkaMesh(g,nkBox,ntM(0xFFF8F0,.95),.03,0,0,.5,.085,.41)}}));
[0xFF9FB8,0x9AE59A,0xFFD36A,0x9FD8FF].forEach((c,i)=>ntyMake({id:'cube'+i,name:'Block tower',r:.22,h:.19,m:.5,b:.3,f:6,stack:'blocks',level:i,at:[-.9,.19+i*.38,-1.7],yaw:(i%2?.3:-.2),build(g){nkaMesh(g,nkBox,ntM(c,.6),0,0,0,.37);nkaMesh(g,nkSph,ntM(0xFFF8F0,.7),0,0,.19,.07,.07,.02)}}));
const ntyMarble=ntyMake({id:'marble',name:'Glass marble',r:.14,h:.14,m:.3,b:.55,f:1.3,roll:true,at:[4.2,.14,1.6],build(g){nkaMesh(g,nkSph,ntM(0x7FE0D0,.1,{metalness:.3,emissive:0x1F7A70,emissiveIntensity:.6}),0,0,0,.14);nkaMesh(g,nkSph,ntM(0xFFFFFF,.2,{emissive:0xffffff,emissiveIntensity:.5}),.05,.07,.09,.035)}});
ntyMarble.g.visible=!!SV.nka.mb;

/* --- moving things --- */
/* a knocked or lifted thing also frees whatever was resting on it */
function ntyWake(t){t.asleep=false;t.fly=null;if(t.stack)for(const q of NTY.list)if(q.stack===t.stack&&q.level>t.level&&q.asleep){q.asleep=false;q.vx+=(Math.random()-.5)*1.6;q.vz+=(Math.random()-.5)*1.6;q.sx=(Math.random()-.5)*6;q.sz=(Math.random()-.5)*6}
 t.stack='';t.level=0}
function ntyShove(t,vx,vy,vz){ntyWake(t);t.vx=vx;t.vy=vy;t.vz=vz;if(!t.roll&&!t.cushion){t.sx=(Math.random()-.5)*7;t.sz=(Math.random()-.5)*7}}
function ntyKnock(speed){if(T<NTY.snd||speed<1)return;NTY.snd=T+.07;tone(180+Math.min(speed,8)*30,120,.07,'sine',Math.min(.05,speed*.008))}
function ntyWords(list,mood,dur=1.2){if(T<NTY.say||S.asleep)return;NTY.say=T+2.6;flash(mood,dur);nkSay(nkaPick_(list))}
function ntyTower(){const down=NTY.list.filter(q=>q.id.startsWith('cube')&&!q.stack&&q.y<.3).length;
 if(down>=3&&NTY.strike){NTY.strike=0;ntyWords(['Strike!','All fall down!','Boom!'],'excited',1.6);nkaAbove(1.3);nmFirst('toy-strike','knocking the tower over')}}

function ntyMove(t,dt){
 if(t.fly){const f=t.fly;f.k=Math.min(1,f.k+dt/(RM?.25:.7));const e=nkaEase(f.k);t.x=lerp(f.x,t.home[0],e);t.z=lerp(f.z,t.home[2],e);t.y=lerp(f.y,f.to,e)+(RM?0:Math.sin(f.k*PI)*1.4);
  t.g.rotation.x*=1-f.k;t.g.rotation.z*=1-f.k;if(f.k>=1){t.fly=null;t.y=f.to;t.asleep=true;t.stack=f.stack;t.level=f.level;t.g.rotation.set(0,f.yaw,0);ntyKnock(1.5)}return}
 if(t.asleep||NTY.held===t)return;
 t.vy-=NTY_G*dt;t.x+=t.vx*dt;t.y+=t.vy*dt;t.z+=t.vz*dt;
 if(t.y<=t.h){const hit=-t.vy;t.y=t.h;if(hit>1.4){t.vy=hit*t.b;ntyKnock(hit)}else t.vy=0;const k=Math.exp(-t.f*dt);t.vx*=k;t.vz*=k;
  if(!t.roll){const j=1-Math.exp(-dt*10);t.g.rotation.x+=(Math.round(t.g.rotation.x/PI)*PI-t.g.rotation.x)*j;t.g.rotation.z+=(Math.round(t.g.rotation.z/PI)*PI-t.g.rotation.z)*j;t.sx*=.8;t.sz*=.8}}
 else if(!t.roll){t.g.rotation.x+=t.sx*dt;t.g.rotation.z+=t.sz*dt}
 /* the round wall, then the furniture */
 const d=Math.hypot(t.x,t.z),R=NTY_R-t.r;if(d>R){const nx=t.x/d,nz=t.z/d,v=t.vx*nx+t.vz*nz;t.x=nx*R;t.z=nz*R;if(v>0){t.vx-=(1+t.b)*v*nx;t.vz-=(1+t.b)*v*nz;ntyKnock(v)}}
 if(t.z>NTY_Z){t.z=NTY_Z;if(t.vz>0){ntyKnock(t.vz);t.vz*=-t.b}}
 if(t.y<1.4)for(const o of obst){if(o.loc!=='nook')continue;const dx=t.x-(o.x-NKX),dz=t.z-o.z,q=Math.hypot(dx,dz)||.001,m=o.r+t.r*.7;if(q<m){const nx=dx/q,nz=dz/q,v=t.vx*nx+t.vz*nz;t.x=o.x-NKX+nx*m;t.z=o.z+nz*m;if(v<0){t.vx-=(1+t.b)*v*nx;t.vz-=(1+t.b)*v*nz;ntyKnock(-v)}}}
 if(t.roll){t.g.rotation.x+=t.vz*dt/t.r;t.g.rotation.z-=t.vx*dt/t.r}
 if(t.y<=t.h+.001&&t.vy===0&&Math.hypot(t.vx,t.vz)<.08){t.asleep=true;t.vx=t.vz=0;t.y=t.h}}

/* toys against toys: round footprints, shoved apart by weight */
function ntyPairs(){const L=NTY.list;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];
 if((a.asleep&&b.asleep)||a.fly||b.fly||!a.g.visible||!b.g.visible||Math.abs(a.y-b.y)>=a.h+b.h)continue;
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.001,m=(a.r+b.r)*.9;if(d>=m)continue;
 const nx=dx/d,nz=dz/d,ha=NTY.held===a,hb=NTY.held===b,wa=ha?0:hb?1:b.m/(a.m+b.m),wb=1-wa,push=m-d,v=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
 if(a.asleep&&!ha)ntyWake(a);if(b.asleep&&!hb)ntyWake(b);
 a.x-=nx*push*wa;a.z-=nz*push*wa;b.x+=nx*push*wb;b.z+=nz*push*wb;
 if(v>0){const k=1.5*v;a.vx-=nx*k*wa;a.vz-=nz*k*wa;b.vx+=nx*k*wb;b.vz+=nz*k*wb;if(v>2){a.vy+=ha?0:v*.15;b.vy+=hb?0:v*.25;ntyKnock(v)}}}}

/* Lumi is round too: she nudges what she walks into, and a toy thrown at her bounces off */
function ntyLumi(dt){const x=S.x-NKX,z=S.z;if(!Number.isFinite(x+z))return;const lv=Math.min(6,Math.hypot(x-NTY.px,z-NTY.pz)/Math.max(dt,.001));NTY.px=x;NTY.pz=z;
 if(NKA.act&&NKA.act.on)return;
 for(const t of NTY.list){if(t===NTY.held||t.fly||!t.g.visible||t.y>1.5)continue;const dx=t.x-x,dz=t.z-z,d=Math.hypot(dx,dz)||.001,m=.55+t.r*.8;if(d>=m)continue;
  const nx=dx/d,nz=dz/d,v=t.vx*nx+t.vz*nz;t.x=x+nx*m;t.z=z+nz*m;
  if(v<-2.5&&T>NTY.nextHit){NTY.nextHit=T+.8;kick(.5);if(t.roll&&!NKA.act&&!S.path.length){ntyShove(t,nx*2.5,4.5,Math.abs(nz)*2+2);ntyWords(['Boing! Catch!','Got it!','Your turn!'],'excited');setPose('cheerUp',.8);nmFirst('toy-catch','a game of catch')}
    else{ntyShove(t,nx*-v*.5,2,nz*-v*.5);ntyWords(['Oof! Soft.','Hey!','Hehe, again!'],'surprised')}}
  else if(lv>.3&&T>NTY.nextHit){ntyShove(t,nx*(.7+lv*.22),t.roll?.8:.4,nz*(.7+lv*.22))}}}

/* --- by hand: press on a toy and drag; let go while moving to throw it --- */
const ntyPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-1),ntyPt=new THREE.Vector3();
function ntyAim(e){const r=cv.getBoundingClientRect();nkaNdc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);nkaRay.setFromCamera(nkaNdc,cam);
 if(!nkaRay.ray.intersectPlane(ntyPlane,ntyPt))return null;let x=ntyPt.x-NKX,z=ntyPt.z;const d=Math.hypot(x,z),R=NTY_R-.3;if(d>R){x*=R/d;z*=R/d}return{x,z:Math.min(z,NTY_Z)}}
function ntyUnder(e){if(e.target!==cv)return null;const h=nkaPick(e);return h&&h.toy?h:null}
window.addEventListener('pointerdown',e=>{if(!NK.in||NTY.down||e.button>0)return;const h=ntyUnder(e);if(!h)return;
 e.stopImmediatePropagation();e.preventDefault();wake();nkaClose();nkaHover(null);NTY.down={id:e.pointerId,x:e.clientX,y:e.clientY,t:h.toy(e),menu:h.id,trail:[]}},true);
window.addEventListener('pointermove',e=>{const d=NTY.down;if(!d||e.pointerId!==d.id)return;e.stopImmediatePropagation();e.preventDefault();
 if(!NTY.held){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<12)return;nkaStop();const t=d.t;ntyWake(t);NTY.held=t;cv.style.cursor='grabbing';tone(420,640,.08,'sine',.04);if(t.stack==='')ntyWords(['Ooh, what now?','Wheee!','Careful!'],'curious')}
 const p=ntyAim(e);if(!p)return;const now=performance.now();d.trail.push({t:now,x:p.x,z:p.z});while(d.trail.length>2&&now-d.trail[0].t>120)d.trail.shift();NTY.held.x=p.x;NTY.held.z=p.z},true);
function ntyRelease(throwIt){const d=NTY.down,t=NTY.held;NTY.down=NTY.held=null;if(!t)return;cv.style.cursor='';let vx=0,vz=0;
 const tr=d.trail,a=tr[0],b=tr[tr.length-1];if(throwIt&&tr.length>1&&performance.now()-b.t<100){const s=Math.max(.016,(b.t-a.t)/1000);vx=(b.x-a.x)/s;vz=(b.z-a.z)/s;const v=Math.hypot(vx,vz),max=9/Math.sqrt(Math.max(1,t.m));if(v>max){vx*=max/v;vz*=max/v}}
 const v=Math.hypot(vx,vz);ntyShove(t,vx,v>1?2+v*.3:0,vz);if(v>3){NTY.strike=1;tone(300,700,.14,'triangle',.04);nmFirst('toy-throw','a toy being thrown')}}
window.addEventListener('pointerup',e=>{const d=NTY.down;if(!d||e.pointerId!==d.id)return;e.stopImmediatePropagation();
 if(!NTY.held){NTY.down=null;nkaOpen(d.menu)}else ntyRelease(true)},true);
window.addEventListener('pointercancel',()=>ntyRelease(false),true);
window.addEventListener('blur',()=>ntyRelease(false));

/* --- from the menu --- */
const ntySpot=(t,off=.9)=>{const d=Math.hypot(t.x,t.z)||1,k=Math.max(0,d-off)/d;return d<off?[NKX+t.x,t.z+off]:[NKX+t.x*k,t.z*k]};
const ntyFace=t=>Math.atan2(NKX+t.x-S.x,t.z-S.z);
function ntyToss(t,tx,tz,sp=6){const dx=tx-t.x,dz=tz-t.z,d=Math.hypot(dx,dz)||1;NTY.strike=1;ntyShove(t,dx/d*sp,3,dz/d*sp);tone(300,700,.14,'triangle',.04)}
function ntyKick(t){nkaSeen('toy-kick','kicking a toy about');nkaPlay({dur:2.4,yaw:ntyFace(t),at:[[.15,()=>flash('excited',1.2)],[.5,()=>{kick(.6);ntyToss(t,(Math.random()-.5)*5,(Math.random()-.5)*4,4.5);ntyWords(['Kick!','Off you go!','Boing!'],'happy')}]],frame(a,p){if(!RM&&a.t>.3&&a.t<.8)p.y=Math.sin((a.t-.3)/.5*PI)*.3}})}
function ntyFlop(t){nkaSeen('toy-flop','a flop on a cushion');ntyWake(t);t.asleep=true;t.y=t.h;t.g.rotation.x=t.g.rotation.z=0;
 nkaPlay({dur:6,on:{x:NKX+t.x,z:t.z,y:.22},yaw:0,at:[[.7,()=>{flash('calm',3);ntyWords(['So squashy.','Ahh.','Comfy!'],'calm',3);tone(220,160,.2,'sine',.04)}],[3.6,()=>setPose('cheeks',1.2)]],frame(a,p){if(!RM&&a.t>.6&&a.t<1.4)p.sy=1-Math.sin((a.t-.6)/.8*PI)*.18}})}
/* everything back where it started */
function ntyHome(t){const b=NTY.born[t.id];t.asleep=true;t.vx=t.vy=t.vz=0;t.stack='';t.fly={k:0,x:t.x,y:t.y,z:t.z,to:b.y,yaw:b.yaw,stack:b.stack,level:b.level}}
function ntyTidy(){ntyRelease(false);for(const t of NTY.list)if(t.g.visible)ntyHome(t);
 NTY.strike=0;ntyWords(['Tidy time!','Everything home.','Hop hop, back you go.'],'happy');tone(500,800,.3,'sine',.04)}
NTY.born={};for(const t of NTY.list)NTY.born[t.id]={y:t.y,yaw:t.g.rotation.y,stack:t.stack,level:t.level};

/* one menu entry per kind of toy; for piles it stands for the piece you pressed */
{const entry=(id,name,blurb,bodies,acts,idle)=>{const it=nkaAdd({id,name,blurb,parts:bodies.map(t=>t.g),acts:()=>acts(it.cur||bodies[0]),idle,when:()=>bodies[0].g.visible,
  spot:()=>ntySpot(it.cur||bodies[0]),
  toy:e=>{const h=nkaRay.intersectObjects(it.meshes,false)[0];let o=h&&h.object;while(o&&!bodies.some(t=>t.g===o))o=o.parent;return it.cur=bodies.find(t=>t.g===o)||bodies[0]}})};
 const put={id:'tidy',label:'Tidy up',icon:'🧺',walk:false,run:ntyTidy};
 const ball=t=>[{id:'kick',label:'Kick it',icon:'🦶',run:()=>ntyKick(t)},{id:'bowl',label:'Bowl at tower',icon:'🎳',walk:false,run:()=>{const c=NTY.by.cube0;ntyToss(t,c.x,c.z,7.5)}},put];
 entry('beach','Beach ball','Drag and let go to throw it.',[NTY.by.beach],ball,['kick']);
 entry('marble','Glass marble','From the desk drawer. It rolls a long way.',[NTY.by.marble],ball,['kick']);
 for(const id of ['cushA','cushB'])entry(id,'Floor cushion','Drag it anywhere you like.',[NTY.by[id]],t=>[{id:'flop',label:'Flop on it',icon:'😌',run:()=>ntyFlop(t)},put],['flop']);
 const pile=(id,name,blurb,pre,n)=>entry(id,name,blurb,[...Array(n)].map((q,i)=>NTY.by[pre+i]),t=>[{id:'kick',label:'Give it a bump',icon:'🦶',run:()=>ntyKick(t)},put]);
 pile('pile','Loose books','A small pile, for now.','book',3);
 pile('tower','Block tower','Throw the ball at it.','cube',4);}
{const chest=NKA.by.toys,acts=chest.acts;chest.acts=()=>[...acts(),{id:'tidy',label:'Tidy up',icon:'🧺',walk:false,run:ntyTidy}]}

/* --- the desk drawer --- */
const NDW={open:0,k:0,g:new THREE.Group()};
{NDW.g.position.set(.72,.62,0);ND.g.add(NDW.g);const G=NDW.g,wood=ntM(0xD9A47C,.6,{map:NL_TX.grain}),inside=ntM(0x9B7358,.8);
 nkaMesh(G,nkBox,wood,0,0,.465,.56,.24,.04);nkaMesh(G,nkBox,inside,0,-.09,.22,.5,.03,.46);[-.25,.25].forEach(x=>nkaMesh(G,nkBox,wood,x,-.02,.22,.03,.13,.46));
 const knob=ND.g.children[0].children.find(o=>o.geometry===nkSph&&o.position.z===.47);if(knob){G.add(knob);knob.position.set(0,0,.5)}
 [[0xFF6F6F,-.14],[0x57CC7F,-.07],[0x5B8DEF,0]].forEach(([c,x])=>nkaMesh(G,nkCyl,ntM(c,.6),x,-.05,.27,.022,.26,.022).rotation.x=PI/2);
 nkaMesh(G,nkSph,ntM(0xFFD36A,.5,{emissive:0x8a5a00,emissiveIntensity:.5}),-.1,-.06,.37,.06,.015,.06);
 NDW.prize=nkaMesh(G,nkSph,ntM(0x7FE0D0,.1,{metalness:.3,emissive:0x1F7A70,emissiveIntensity:.6}),.14,-.02,.34,.09);NDW.prize.visible=!SV.nka.mb;
 /* she stands beside it, so we can see in */
 const spot=()=>{const v=nkaAt_(ND.g,-.2,0,1.75);return[v.x,v.z]};
 const peek=()=>{const d=nkaAt_(G,0,0,.55),v=spot();return{yaw:Math.atan2(d.x-v[0],d.z-v[1]),cam:{x:d.x,z:d.z,y:.8,zoom:.3,az:-.95,el:.9}}};
 const open=v=>{NDW.open=v;tone(v?220:320,v?340:200,.14,'triangle',.04)};
 const look=()=>{open(1);nkaPlay({dur:3.6,...peek(),at:[[.7,()=>{flash('curious',1.6);nkSay(nkaPick_(SV.nka.mb?['Crayons and a sticker.','So tidy. Ish.']:['Ooh, something shiny!']))}]],end(){open(0)}})};
 const take=()=>{open(1);nkaPlay({dur:3.4,...peek(),at:[[.9,()=>{if(SV.nka.mb)return;SV.nka.mb=1;save();NDW.prize.visible=false;const t=ntyMarble,v=nkaAt_(NDW.g,.14,.1,.34),f=nkaAt_(ND.g,.72,0,3);
    t.g.visible=true;t.x=v.x-NKX;t.y=v.y;t.z=v.z;ntyShove(t,(f.x-v.x)*.6,2.2,(f.z-v.z)*.6);nkaBurst('sparkle',v.x,v.y+.3,v.z,0x9FFFF0,6,.25);tone(900,1500,.3,'sine',.05)}],[1.7,()=>{flash('awe',1.8);setPose('cheerUp',1);nkSay('A marble! Roll, roll!');nkaSeen('marble','a marble from the desk drawer')}]],end(){open(0)}})};
 nkaAdd({id:'drawer',name:'Desk drawer',blurb:'It sticks a little.',parts:[G],spot,acts:()=>[{id:'open',label:'Look inside',icon:'🗄️',run:look},...(SV.nka.mb?[]:[{id:'take',label:'Take the shiny',icon:'✨',run:take}])],idle:['open']});}

/* --- per frame --- */
const _santaNTY=santaStep;santaStep=function(dt){_santaNTY(dt);
 if(!NK.in){if(NTY.down)ntyRelease(false);return}
 if(NTY.held&&nkaTray())ntyRelease(false);
 const n=Math.ceil(dt/.02)||1,h=dt/n;for(let i=0;i<n;i++){for(const t of NTY.list)if(t.g.visible)ntyMove(t,h);ntyPairs()}
 ntyLumi(dt);
 const t=NTY.held;if(t){const j=1-Math.exp(-dt*14);t.y+=(1.1-t.y)*j;t.asleep=false;if(!NKA.act&&!S.path.length&&!S.asleep)yawG.rotation.y=ntyFace(t)}
 for(const q of NTY.list)q.g.position.set(q.x,q.y,q.z);
 ntyTower();
 NDW.k+=(NDW.open-NDW.k)*(1-Math.exp(-dt*9));NDW.g.position.z=NDW.k*.42};
window.toyDebug={NTY,NDW,tidy:ntyTidy,toss:ntyToss};
