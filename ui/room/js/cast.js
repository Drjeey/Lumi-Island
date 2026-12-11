/* ================= C1: Pip the courier and a simple memory (first of the world cast) =================
   Design: design/worlds-cast.md. Pip is a small frog who delivers parcels between worlds. He stands in two of his
   three worlds each day (Home by the Sky Boat, Dockside Cove, Stilt Village), says a short line that teaches that world's
   Lumi feature, and remembers where Lumi last met him. Soft rules: nothing can fail or be missed, reduced motion stops
   the bobbing, he never moves during Focus or a boss fight, and he is never needed for progress.
   Memory: SV.npc = { met:[ids], n:{ id:{ world:count } }, last:{ id:world } }.
   Reuses mwChar (the Music World and Book World character builder). */
const CAST_NAMES={home:'the home island',cove:'Dockside Cove',stilt:'Stilt Village',planet:'Little Planet',pond:'Pond Planet',books:'Book World',music:'Music World',village:'the Frozen Village',roost:'the Dragon Roost'};
const CAST=[{id:'pip',n:'Pip',col:0xF2A04A,acc:'frog',
 prop:'parcel',
 where:{home:{x:3.9,z:7.1,y:0},cove:{x:CVX+.4,z:6.7,y:.3},stilt:{x:SKX-1.5,z:1.2,y:.1},roost:{x:DWX+3.6,z:10.2,y:0}},
 hi:'Hi! I am Pip, the courier. I get around.',
 lines:{
  home:['Parcels for every world! Tap the Sky Boat to see where you can go.','Nobody ever loses a parcel on my watch.','I hear a traveller collects postcards. Maybe you will bump into her.'],
  cove:['Fishing makes time slow down on purpose. That is Focus: pick 15, 25, 45 or 60 minutes.','While you focus, Lumi turns amber and keeps quiet.','Wrong cove for my next parcel. I get lost a lot.'],
  roost:['Parcels will go by dragon soon. Dragons are faster than boats and much fluffier.','Do not tell the Sky Boat I said that.','I have never lost a parcel on a dragon. Yet.'],
  stilt:['Five houses, five jobs: reminders, the command bar, music, coding agents and your PC at a glance. Start at the Post Office.','Reminders live in the Post Office. I just deliver them.','I know every plank in this village.']}},
{id:'bram',n:'Old Bram',col:0x9A7455,acc:'bear',prop:'lantern',
 where:{village:{x:VX-3.0,z:-3.6,y:.12},stilt:{x:SKX+1.6,z:-1.0,y:.1},roost:{x:DWX-8.4,z:2.2,y:0}},
 hi:'Hello, little one. They call me Old Bram.',
 lines:{
  village:['A dark window is just a window waiting for you. Tap one to light it up.','The Frost King is not angry. He is cold.','Ice is for sliding. Try the pond.'],
  roost:['The pads face the sunset. Sit there when the sky turns orange.','Dragons remember who is kind to them.','Slow down. The clouds are not going anywhere.'],
  stilt:['Houses are friendlier than they look. Each one does a different job for Lumi.','Slow down. The planks hold.','Reminders ring even when you are busy with something else.']}},
{id:'mira',n:'Mira',col:0xB59AE8,acc:'cat',prop:'pack',
 where:{home:{x:-6.2,z:5.4,y:0},village:{x:VX+3.1,z:2.9,y:0},books:{x:BX+4.6,z:3.8,y:0}},
 hi:'Hi, I am Mira. I collect postcards.',
 lines:{
  home:['I am collecting a postcard from every world. The World Map shows which ones I have missed.','Pip has my parcels. Probably.','Every world teaches Lumi something new.'],
  village:['Lumi wears seasonal looks, even in winter. The barn on Little Planet has outfits.','The village is cold, but the windows are warm once they are lit.','I wrote a postcard here. The ink froze.'],
  books:['Stories are a quiet break. Walk up to a reader and say hi.','I trade postcards for stories.','Ollie says dragons are shy.']}},
{id:'juno',n:'Juno',col:0x3FB8AF,acc:'bear',prop:'scarf',
 where:{roost:{x:DWX+2.4,z:-8.6,y:0}},
 hi:'Hi, I am Juno. I keep the roost.',
 lines:{
  roost:['Five dragons live here. Tap one to say hello. They like it.','Dragons nap a lot. That is their job.','Soon you will fly with one. Slow and steady first, I promise.']}},
{id:'rook',n:'Rook',col:0x3D4F7A,acc:'penguin',prop:'none',
 where:{cove:{pier:1,t:.55,off:.35,y:.3},village:{x:VX+.2,z:3.4,y:0}},
 hi:'I am Rook. Friendly rivals, you and me.',
 lines:{
  cove:['Shh. You scare the fish. Focus keeps Lumi quiet too, so we are even.','Fifteen minutes feels long until you start fishing.','I would beat you in a fishing race. Probably.'],
  village:['I can relight windows faster than you. ...Okay, maybe not.','Race you to the workshop?','The King is only grumpy. Be kind to him.']}}];
(function(){const r=RAW_SAVE.npc&&typeof RAW_SAVE.npc==='object'?RAW_SAVE.npc:{};const ids=CAST.map(c=>c.id),w=Object.keys(CAST_NAMES);
 const met=(Array.isArray(r.met)?r.met:[]).filter(id=>ids.includes(id)),n={},last={};
 ids.forEach(id=>{n[id]={};const rn=r.n&&r.n[id]&&typeof r.n[id]==='object'?r.n[id]:{};w.forEach(k=>{const v=rn[k];if(Number.isInteger(v)&&v>=0&&v<1e6)n[id][k]=v});
  const lw=r.last&&r.last[id];if(typeof lw==='string'&&w.includes(lw))last[id]=lw});
 SV.npc={met,n,last}})();
const castSave=()=>save();
/* which two of his three worlds today */
function castToday(c){const ws=Object.keys(c.where);if(ws.length<3)return ws;const d=Math.floor(Date.now()/864e5),skip=(d+CAST.indexOf(c))%ws.length;return ws.filter((w,i)=>i!==skip)}
/* meshes */
const castBub=document.createElement('div');castBub.id='castB';castBub.hidden=true;castBub.setAttribute('role','status');
castBub.style.cssText='position:absolute;left:0;top:0;z-index:3;pointer-events:none;max-width:240px;padding:8px 12px;border-radius:16px;background:rgba(255,255,255,.96);color:#3d3431;font:600 13px/1.35 system-ui,sans-serif;box-shadow:0 4px 14px rgba(60,80,120,.25);transform:translate(-50%,-100%)';
document.body.appendChild(castBub);
const CASTN=[];
const castPos=p=>{if(p.pier==null)return p;const q=CV_PIERS[p.pier],L=q.L*p.t;return{x:CVX+q.ax+q.ux*L+q.nx*p.off,z:q.az+q.uz*L+q.nz*p.off,y:p.y}};
CAST.forEach(c=>Object.keys(c.where).forEach(w=>{const p=castPos(c.where[w]),ch=mwChar({col:c.col,acc:c.acc}),g=new THREE.Group();ch.g.scale.setScalar(.8);g.add(ch.g);
 if(c.prop==='parcel'){const box=new THREE.Mesh(GBOX,mat(0xE8C9A0,.8));box.scale.set(.3,.24,.3);box.position.set(0,.55,.5);g.add(box);const rib=new THREE.Mesh(GBOX,mat(0xE0719A,.7));rib.scale.set(.32,.05,.1);rib.position.set(0,.68,.5);g.add(rib)}
 if(c.prop==='pack'){const bp=new THREE.Mesh(GBOX,mat(0xE0719A,.8));bp.scale.set(.34,.4,.2);bp.position.set(0,.5,-.5);g.add(bp)}
 if(c.prop==='scarf'){const sc=new THREE.Mesh(new THREE.TorusGeometry(.3,.09,8,18),mat(0xFFD36A,.8));sc.rotation.x=PI/2;sc.position.set(0,.62,0);g.add(sc)}
 if(c.prop==='lantern'){const st=new THREE.Mesh(GBOX,mat(0x6B4F3A,.8));st.scale.set(.04,.7,.04);st.position.set(.55,.4,.35);g.add(st);const lm=new THREE.Mesh(GSPH,mat(0xFFE08A,.4));lm.scale.setScalar(.12);lm.position.set(.55,.85,.35);g.add(lm)}
 g.position.set(p.x,p.y,p.z);g.visible=false;scene.add(g);obst.push({x:p.x,z:p.z,r:.5,loc:w});
 CASTN.push({c,w,g,body:ch.body,x:p.x,z:p.z,y:p.y,on:castToday(c).includes(w),ph:Math.random()*6,bub:0})}));
const castNow=n=>n.on&&S.loc===n.w&&!(typeof KING!=='undefined'&&(KING.active||KING.cine));
function castLine(n){const c=n.c,id=c.id,w=n.w,N=SV.npc.n[id],k=N[w]||0,met=SV.npc.met.includes(id),lw=SV.npc.last[id],ls=c.lines[w];let t;
 if(k===0)t=(met?'':c.hi+' ')+ls[0];
 else if(lw&&lw!==w)t='Fancy meeting you here! Last time we talked was at '+CAST_NAMES[lw]+'.';
 else{const seen=SV.wm.seen,miss=['music','books','cove','stilt','planet','pond','roost'].filter(x=>!seen.includes(x)&&x!==w);
  if(k%4===3&&miss.length)t='Have you been to '+CAST_NAMES[miss[k%miss.length]]+' yet? Lovely this time of day.';else t=ls[k%ls.length]}
 N[w]=k+1;SV.npc.last[id]=w;if(!met)SV.npc.met.push(id);castSave();return t}
function castTalk(n){const t=castLine(n);n.bub=T+(RM?6:5);castBub.textContent=n.c.n+': '+t;castBub.hidden=false;n.said=n.c.n+': '+t;
 const dx=S.x-n.x,dz=S.z-n.z;lumi.rotation.y=Math.atan2(-dx,-dz);flash('happy',1.4);if(!RM)setPose('wave',1.2);sfx.plink&&sfx.plink();castTargetBub=n}
let castTargetBub=null;
const _fTcast=fTargets;fTargets=function(){const o=_fTcast();CASTN.forEach(n=>{if(!castNow(n))return;o.push({p:new THREE.Vector3(n.x,1,n.z),loc:n.w,nm:'Say hi to '+n.c.n,sz:1.2,fn:()=>{const dx=S.x-n.x,dz=S.z-n.z,L=Math.hypot(dx,dz)||1;goFor(n.w,n.x+dx/L*1.2,n.z+dz/L*1.2,()=>castTalk(n))}})});return o};
const _snCast=santaStep;santaStep=function(dt){_snCast(dt);
 const busy=FS.mode==='focus'||FS.mode==='break'||(typeof KING!=='undefined'&&KING.active);let vis=0;
 CASTN.forEach(n=>{const on=castNow(n);if(n.g.visible!==on)n.g.visible=on;if(!on)return;
  if(!busy&&!RM){n.body.scale.y=.56*(1+Math.sin(T*2.2+n.ph)*.03)}
  const dx=S.x-n.x,dz=S.z-n.z,d=Math.hypot(dx,dz);if(d<5&&!busy){const want=Math.atan2(dx,dz);let df=want-n.g.rotation.y;df=Math.atan2(Math.sin(df),Math.cos(df));n.g.rotation.y+=df*Math.min(1,dt*(RM?30:4))}});
 const t=castTargetBub;if(t&&T<t.bub&&castNow(t)){_cw=_cw||new THREE.Vector3();_cw.set(t.x,t.y+1.5,t.z).project(cam);const r=cv.getBoundingClientRect();castBub.style.left=((_cw.x+1)/2*r.width+r.left)+'px';castBub.style.top=((1-_cw.y)/2*r.height+r.top)+'px';castBub.hidden=_cw.z>1}
 else if(!castBub.hidden){castBub.hidden=true;castTargetBub=null}};
let _cw=null;
window.castDebug={CASTN,castTalk,mem:()=>SV.npc,force:(id,w)=>{CASTN.forEach(n=>{if(n.c.id===id&&n.w===w)n.on=true})}};
/* ---------- Neighbours row in the World Map (C1 item 3) ---------- */
const wmNb=document.createElement('div');wmNb.id='wmNb';{const l=document.getElementById('wmL');if(l)l.after(wmNb)}
function castNeighbours(){const met=SV.npc.met;wmNb.innerHTML='';const h=document.createElement('p');h.className='note';h.style.cssText='margin:14px 0 6px;font-weight:700';h.textContent='Neighbours: '+met.length+' of '+CAST.length+' met';wmNb.appendChild(h);
 CAST.forEach(c=>{const m=met.includes(c.id),r=document.createElement('div');r.className='wmC';
  const i=document.createElement('i');i.className='wmI';i.style.background='#'+c.col.toString(16).padStart(6,'0');i.textContent=c.n.replace(/^Old /,'')[0];i.style.color='#fff';i.style.fontStyle='normal';
  const t=document.createElement('span');t.className='wmT';const b=document.createElement('b');b.textContent=c.n;if(m){const e=document.createElement('em');e.textContent=' met';b.append(' ',e)}t.appendChild(b);
  const sm=document.createElement('small'),lw=SV.npc.last[c.id],worlds=Object.keys(c.where).map(w=>CAST_NAMES[w]).join(', ');
  sm.textContent=m?(lw?'Last talked at '+CAST_NAMES[lw]+'. ':'')+'Often in: '+worlds+'.':'Not met yet. Often in: '+worlds+'.';t.appendChild(sm);r.append(i,t);wmNb.appendChild(r)})}
const _wmRCast=wmRender;wmRender=function(){_wmRCast.apply(this,arguments);castNeighbours()};

/* ---------- Snow Lookout (C1 item 4): a small snowy rise with a bench and a lamp where Old Bram keeps watch ---------- */
{const LK={x:VX-3.0,z:-3.6},g=new THREE.Group(),snow=mat(0xF4F8FF,.9);
 const m=new THREE.Mesh(GSPH,snow);m.scale.set(1.0,.14,1.0);m.position.y=0;g.add(m);
 const b=new THREE.Mesh(GBOX,mat(0x9A7455,.8));b.scale.set(.8,.1,.3);b.position.set(.95,.2,.15);g.add(b);[-.3,.3].forEach(s=>{const l=new THREE.Mesh(GBOX,mat(0x6B4F3A,.8));l.scale.set(.08,.2,.08);l.position.set(.95+s,.1,.15);g.add(l)});
 const post=new THREE.Mesh(GBOX,mat(0x6B4F3A,.8));post.scale.set(.05,.8,.05);post.position.set(-.85,.4,-.1);g.add(post);
 const lamp=new THREE.Mesh(GSPH,new THREE.MeshBasicMaterial({color:0xFFE08A}));lamp.scale.setScalar(.13);lamp.position.set(-.85,.86,-.1);g.add(lamp);
 g.position.set(LK.x,.02,LK.z);scene.add(g)}
