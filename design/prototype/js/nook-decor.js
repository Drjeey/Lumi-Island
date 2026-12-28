/* ================= Lumi's Nook: themes, decorations, saved layouts and weather =================
   "Decorate" opens a small tray. Colours change the whole room; extra things can be put out, dragged about (or moved
   with the arrow keys) and kept in three layouts. The furniture stays where it is: what it does is tied to its spot.
   Weather shows in the window, softens the light and pitter-patters if Sound is on. */
const DEC={on:false,tab:'colour',sel:'',drag:null,items:{},th:0,wx:'clear',it:{},lay:[null,null,null],fan:false,glow:true,spin:0,drip:0,seen:''};
const DEC_Z=4.3,DEC_R=5.7;
/* wall, lower wall, floor, rug, rug middle, curtains, sky behind */
const DEC_TH=[['Peach',0xFFF3E6,0xD6C4EC,0xEFC79C,0xC7B3EC,0xFFE6EE,0xFFB8C9],['Mint',0xEFFBF1,0xAEDCC4,0xE3C79A,0x9FD8C0,0xF1FFF6,0x8FD1B4],['Sky',0xEDF6FF,0xAFCBF0,0xE9D3B4,0x9CC2F2,0xF0F7FF,0x8FB6EC],
 ['Berry',0xFFEAF2,0xE7A6C4,0xD9A58A,0xE58FB4,0xFFE3EE,0xD96C9B],['Cocoa',0xF6EADB,0xC49F82,0xB98A66,0xD9A86C,0xFFF0DC,0xB5765A],['Lavender',0xF3EEFF,0xB7A4E6,0xD8C0C9,0xA58FE0,0xF0EAFF,0x9A82D8]];
const DEC_WX=[['clear','☀️','Clear'],['rain','🌧️','Rain'],['snow','❄️','Snow'],['daily','🎲','Surprise me']];

/* --- what was chosen before --- */
const decPlace=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Math.hypot(v[0],v[1])<7?v.slice():null;
const decSet=o=>{const out={};if(o&&typeof o==='object')for(const k of Object.keys(o).slice(0,16)){const v=decPlace(o[k]);if(v&&/^[a-z]{2,10}$/.test(k))out[k]=v}return out};
const decTh=n=>Number.isInteger(n)&&n>=0&&n<DEC_TH.length?n:0;
{const r=RAW_SAVE.nkd&&typeof RAW_SAVE.nkd==='object'?RAW_SAVE.nkd:{};DEC.th=decTh(r.th);DEC.wx=DEC_WX.some(w=>w[0]===r.wx)?r.wx:'clear';DEC.it=decSet(r.it);
 DEC.lay=[0,1,2].map(i=>{const l=Array.isArray(r.lay)&&r.lay[i];return l?{th:decTh(l.th),it:decSet(l.it)}:null})}
const decKeep=()=>{SV.nkd={th:DEC.th,wx:DEC.wx,it:DEC.it,lay:DEC.lay}};decKeep();
const decSave=()=>{decKeep();save()};

/* --- colours --- */
const decMats={wall:[],low:[],floor:[],rug:[],mid:[],curtain:[]};
NKG.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.parameters||{},t=o.geometry.type;
 if(t==='CylinderGeometry'&&p.radiusTop===NKR)decMats.wall.push(o.material);
 else if(t==='CylinderGeometry'&&Math.abs(p.radiusTop-(NKR-.035))<.001)decMats.low.push(o.material);
 else if(t==='CircleGeometry'&&p.radius>NKR)decMats.floor.push(o.material);
 else if(t==='CircleGeometry'&&p.radius===2.5)decMats.rug.push(o.material);
 else if(t==='CircleGeometry'&&p.radius===1.7)decMats.mid.push(o.material);
 else if(t==='PlaneGeometry'&&p.height===2.95)decMats.curtain.push(o.material)});
function decPaint(){const c=DEC_TH[DEC.th];['wall','low','floor','rug','mid','curtain'].forEach((k,i)=>decMats[k].forEach(m=>m.color.setHex(c[i+1])))}

/* --- the things that can be put out --- r: room it takes up on the floor (0 = flat, walk over it) */
const DEC_CAT=[];
function decThing(o){const g=new THREE.Group();g.visible=false;NKG.add(g);o.build(g);
 if(!o.wall){const hit=new THREE.Mesh(nkBox,new THREE.MeshBasicMaterial({visible:false}));hit.scale.set(Math.max(.7,o.r*1.6||1.6),o.tall||.6,Math.max(.7,o.r*1.6||1.6));hit.position.y=(o.tall||.6)/2;g.add(hit)}
 o.g=g;o.ob={x:0,z:0,r:o.r,h:2,loc:'nook'};DEC_CAT.push(o);DEC.items[o.id]=o;return o}
const decM=(c,r=.8,x)=>ntM(c,r,x);
decThing({id:'cactus',name:'Cactus',icon:'🌵',r:.32,tall:1.2,at:[-2.4,-2.6],build(g){nkaMesh(g,nkCyl,decM(0xE08A5E,.8),0,.18,0,.26,.36,.26);nkaMesh(g,nkSph,decM(0x57B87A,.7),0,.7,0,.2,.42,.2);[-1,1].forEach(s=>{nkaMesh(g,nkSph,decM(0x57B87A,.7),s*.24,.66+s*.08,0,.1,.18,.1)});nkaMesh(g,nkSph,decM(0xFF7FA8,.6),0,1.13,0,.09)},
 acts:[['hi','Say hello','👋',()=>{flash('curious',2);nkSay(nkaPick_(['Hello, pointy friend.','No hugs for you.','Ouch? No, just looking.']))}]]});
decThing({id:'teddy',name:'Teddy bear',icon:'🧸',r:.36,tall:1.1,at:[2.3,-2.4],build(g){const f=decM(0xC89268,.97,{map:NL_TX.plush}),l=decM(0xF3D9BE,.97);nkaMesh(g,nkSph,f,0,.34,0,.34,.36,.3);nkaMesh(g,nkSph,f,0,.84,0,.28);[-1,1].forEach(s=>{nkaMesh(g,nkSph,f,s*.2,1.07,0,.11);nkaMesh(g,nkSph,f,s*.32,.44,.08,.12,.17,.12);nkaMesh(g,nkSph,f,s*.2,.12,.22,.14,.13,.19);nkaMesh(g,nkSph,decM(0x2A2330,.4),s*.1,.9,.255,.035)});nkaMesh(g,nkSph,l,0,.79,.24,.12,.09,.08)},
 acts:[['hug','Hug it','🤗',()=>{flash('love',3);setPose('cheeks',2);nkSay('Soft bear.');nkaAbove(1.3,'heart',0xFFFFFF,4)}]]});
decThing({id:'beanbag',name:'Beanbag',icon:'🫘',r:.6,tall:.7,at:[-3.6,.9],build(g){const m=decM(0xFFB36B,.95,{map:NL_TX.cloth});nkaMesh(g,nkSph,m,0,.24,0,.66,.3,.66);nkaMesh(g,nkSph,m,0,.44,-.25,.46,.34,.3)},
 acts:[['flop','Flop into it','😌',null]]});
decThing({id:'globe',name:'Little globe',icon:'🌍',r:.3,tall:1.1,at:[1.6,-3],build(g){nkaMesh(g,nkCyl,decM(0xC9A06A,.3,{metalness:.55}),0,.05,0,.22,.08,.22);nkaMesh(g,nkCyl,decM(0xC9A06A,.3,{metalness:.55}),0,.32,0,.03,.5,.03);const b=new THREE.Group();b.position.y=.82;g.add(b);nkaMesh(b,nkSph,decM(0x6FB6FF,.4),0,0,0,.33);[[.22,.12,.2],[-.24,-.05,.18],[.02,-.16,-.27],[-.1,.24,-.18]].forEach(p=>nkaMesh(b,nkSph,decM(0x7FD08A,.7),p[0],p[1],p[2],.12,.09,.12));this.ball=b},
 acts:[['spin','Spin it','🌀',()=>{DEC.spin=9;flash('excited',1.6);tone(600,900,.2,'sine',.04);nkSay(nkaPick_(['Round and round.','I landed on... here!','So many places.']))}]]});
decThing({id:'fan',name:'Desk fan',icon:'🌀',r:.34,tall:1.4,at:[-1.6,-3.2],build(g){const m=decM(0x9FD8FF,.5);nkaMesh(g,nkCyl,m,0,.05,0,.3,.1,.3);nkaMesh(g,nkCyl,m,0,.45,0,.05,.75,.05);const ring=nkaMesh(g,new THREE.TorusGeometry(1,.07,8,28),m,0,1.02,.04,.34);const b=new THREE.Group();b.position.set(0,1.02,.05);g.add(b);[0,1,2].forEach(i=>{const a=i*PI*2/3,q=nkaMesh(b,nkSph,decM(0xFFF8F0,.6),Math.cos(a)*.14,Math.sin(a)*.14,0,.15,.08,.02);q.rotation.z=a});nkaMesh(b,nkSph,m,0,0,.02,.07);this.blade=b},
 acts:[['switch','On or off','🔌',()=>{DEC.fan=!DEC.fan;tone(DEC.fan?300:500,DEC.fan?520:260,.18,'triangle',.04);if(DEC.fan){flash('happy',2);setPose('cheerUp',1);nkSay('Aaah, breeze!')}else nkSay('Still now.')}]]});
decThing({id:'starlamp',name:'Star light',icon:'⭐',r:.3,tall:1.1,at:[3,-1.8],build(g){nkaMesh(g,nkCyl,decM(0xC9B6F0,.6),0,.1,0,.24,.2,.24);nkaMesh(g,nkCyl,decM(0xC9B6F0,.6),0,.42,0,.035,.5,.035);const m=new THREE.MeshStandardMaterial({color:0xFFE08A,roughness:.4,emissive:0xFFC23D,emissiveIntensity:.9});nkaMesh(g,nplStarGeo,m,0,.95,0,1.1,1.1,1.1);this.m=m;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFD36A,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));s.scale.set(1.7,1.7,1);s.position.y=.95;g.add(s);this.s=s},
 acts:[['switch','On or off','💡',()=>{DEC.glow=!DEC.glow;tone(DEC.glow?700:400,DEC.glow?1000:300,.12,'sine',.04);nkSay(DEC.glow?'Twinkle!':'Goodnight, star.')}]]});
decThing({id:'starrug',name:'Star rug',icon:'🟡',r:0,tall:.1,at:[0,-1.6],build(g){const s=nkaMesh(g,nplStarGeo,decM(0xFFE08A,.97,{map:NL_TX.cloth}),0,.045,0,3.6,3.6,.3);s.rotation.x=-PI/2;s.castShadow=false},
 acts:[['dance','Dance on it','💃',()=>{nkaDance({})}]]});
decThing({id:'clock',name:'Wall clock',icon:'🕰️',r:0,wall:true,at:[0,0],build(g){const a=PI-.86,R=NKR-.16;g.position.set(R*Math.sin(a),3.25,R*Math.cos(a));g.rotation.y=a+PI;
  const face=nkaMesh(g,nkCyl,decM(0xFFF8F0,.6),0,0,0,.55,.07,.55);face.rotation.x=PI/2;nkaMesh(g,new THREE.TorusGeometry(1,.1,8,32),decM(0xC9A06A,.3,{metalness:.55}),0,0,.04,.55);
  for(let i=0;i<12;i++){const t=i*PI/6;nkaMesh(g,nkSph,decM(0x4A4156,.5),Math.sin(t)*.43,Math.cos(t)*.43,.05,.025)}
  const hand=(len,w,c)=>{const p=new THREE.Group();p.position.z=.07;g.add(p);nkaMesh(p,nkBox,decM(c,.5),0,len/2,0,w,len,.02);return p};this.hh=hand(.26,.05,0x4A4156);this.mm=hand(.4,.032,0xFF6FA0)},
 acts:[['time','What time is it?','🕒',()=>{const d=new Date();flash('curious',2);nkSay('It is '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')+'.',3);tone(900,900,.08,'sine',.04);tone(700,700,.12,'sine',.035,.18)}]]});

/* each thing gets its own menu, once it is out */
for(const o of DEC_CAT){const spot=o.wall?()=>[NKX+3,-2.4]:()=>{const x=o.g.position.x,z=o.g.position.z,d=Math.hypot(x,z)||1,off=(o.r||.2)+.85,k=Math.max(0,d-off)/d;return d<off?[NKX+x,z+off]:[NKX+x*k,z*k]};
 const run=a=>()=>nkaPlay({dur:3.4,yaw:Math.atan2(NKX+o.g.position.x-S.x,o.g.position.z-S.z),at:[[.3,a]]});
 const flop=()=>nkaPlay({dur:6,on:{x:NKX+o.g.position.x,z:o.g.position.z,y:.35},yaw:0,at:[[.7,()=>{flash('calm',3);nkSay('Squish.');tone(220,160,.2,'sine',.04)}]]});
 nkaAdd({id:'dec-'+o.id,name:o.name,blurb:'Something you put out.',parts:[o.g],spot,when:()=>o.g.visible,acts:()=>o.acts.map(([id,label,icon,fn])=>({id,label,icon,run:fn?run(fn):flop,walk:o.wall?false:undefined})),idle:o.id==='starrug'?undefined:[o.acts[0][0]]})}

/* --- where a thing may stand --- */
function decClear(o,x,z){if(Math.hypot(x,z)>DEC_R-(o.r||.6)||z>DEC_Z)return false;if(!o.r)return true;
 return!obst.some(q=>q.loc==='nook'&&q!==o.ob&&Math.hypot(q.x-NKX-x,q.z-z)<q.r+o.r)}
/* the nearest free place to where it was wanted */
function decFind(o,x,z){if(decClear(o,x,z))return[x,z];for(let d=.3;d<7;d+=.3)for(let a=0;a<16;a++){const nx=x+Math.sin(a*PI/8)*d,nz=z+Math.cos(a*PI/8)*d;if(decClear(o,nx,nz))return[nx,nz]}return null}
function decBlock(o){const i=obst.indexOf(o.ob);if(o.g.visible&&o.r){o.ob.x=NKX+o.g.position.x;o.ob.z=o.g.position.z;if(i<0)obst.push(o.ob)}else if(i>=0)obst.splice(i,1)}
function decMove(o,x,z,rot){o.g.position.set(x,0,z);o.g.rotation.y=rot;DEC.it[o.id]=[+x.toFixed(2),+z.toFixed(2),+rot.toFixed(2)];decBlock(o)}
function decPut(id,want){const o=DEC.items[id];if(!o)return false;o.g.visible=true;
 if(o.wall){DEC.it[id]=[0,0,0];return true}
 const w=want||DEC.it[id]||[o.at[0],o.at[1],0];decBlock(o);const p=decFind(o,w[0],w[1]);if(!p){o.g.visible=false;delete DEC.it[id];decBlock(o);tag('No room for that just now');return false}
 decMove(o,p[0],p[1],w[2]||0);return true}
function decTake(id){const o=DEC.items[id];if(!o)return;o.g.visible=false;delete DEC.it[id];decBlock(o);if(DEC.sel===id)DEC.sel=''}
/* show exactly what a list of places says */
function decApply(it){for(const o of DEC_CAT)decTake(o.id);for(const [id,v] of Object.entries(it))decPut(id,v)}

/* --- weather --- */
const decWx=()=>{if(DEC.wx!=='daily')return DEC.wx;const d=new Date(),n=(d.getFullYear()*372+d.getMonth()*31+d.getDate())*7%11;return n<3?'rain':n<5&&d.getMonth()===11?'snow':'clear'};
const decFlake=[];for(let i=0;i<60;i++)decFlake.push([(i*89)%256,(i*47)%270,14+(i*13)%22,1.6+(i%4)*.7]);
{const paint=nlPaint;nlPaint=function(P,t){paint(P,t);const w=decWx();if(w==='clear'||(w==='rain'&&P.rain))return;const x=nlWin.getContext('2d');
 if(w==='rain'){x.fillStyle='rgba(95,115,150,.35)';x.fillRect(0,0,256,256);x.strokeStyle='rgba(235,244,255,.75)';x.lineWidth=2;NL.drops.forEach(d=>{const y=RM?d.y:(d.y+t*d.v)%270;x.beginPath();x.moveTo(d.x,y);x.lineTo(d.x-2,y+d.l);x.stroke()})}
 else{x.fillStyle='rgba(255,255,255,.95)';decFlake.forEach(([fx,fy,v,r],i)=>{const y=RM?fy:(fy+t*v)%270;x.beginPath();x.arc(fx+(RM?0:Math.sin(t+i)*5),y,r,0,7);x.fill()})}
 x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=7;x.beginPath();x.moveTo(128,0);x.lineTo(128,256);x.moveTo(0,128);x.lineTo(256,128);x.stroke();nlWinT.needsUpdate=true;if(!RM)NL.draw=T+.08}}
function decWeather(id){if(!DEC_WX.some(w=>w[0]===id))return;DEC.wx=id;NL.draw=0;decSave();const w=decWx();nkSay(w==='rain'?'Pitter patter.':w==='snow'?'Snow! Look!':'Blue sky.');flash(w==='snow'?'awe':w==='rain'?'calm':'happy',2.2)}
NF_HOOKS.push(dt=>{if(!NK.in)return;const w=decWx();if(w==='clear')return;const k=w==='rain'?.7:.9;hemi.intensity*=w==='rain'?.88:1;key.intensity*=k});

/* --- the tray --- */
const decEl=document.createElement('div');decEl.id='nkDecor';decEl.hidden=true;decEl.setAttribute('role','dialog');decEl.setAttribute('aria-label','Decorate the room');$('#menu').parentElement.appendChild(decEl);
{const css=document.createElement('style');css.textContent='#nkDecor{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(600px,calc(100% - 24px));box-sizing:border-box;z-index:7;background:rgba(255,255,255,.96);color:#3d3431;border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font:14px system-ui,sans-serif}#nkDecor[hidden]{display:none}#nkDecor div{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;align-items:center}#nkDecor button{min-height:36px;border:0;border-radius:12px;background:#F3ECFA;color:#3d3431;font:700 13px system-ui,sans-serif;padding:2px 12px;cursor:pointer}#nkDecor button[aria-pressed=true]{background:#C9B6F0}#nkDecor button:focus-visible{outline:3px solid #5B3FB0;outline-offset:1px}#nkDecor button:disabled{opacity:.45;cursor:default}#nkDecor p{margin:0;font-size:12px;opacity:.75}';document.head.appendChild(css)}
const decBtnH=(d,label,pressed,off)=>'<button type="button" data-d="'+d+'"'+(pressed===undefined?'':' aria-pressed="'+!!pressed+'"')+(off?' disabled':'')+'>'+label+'</button>';
function decRender(){const had=document.activeElement&&decEl.contains(document.activeElement)?document.activeElement.dataset.d:'';
 let h='<div>'+[['colour','Colours'],['things','Things'],['weather','Weather'],['layouts','Layouts']].map(([k,n])=>decBtnH('tab:'+k,n,DEC.tab===k)).join('')+'<span style="flex:1"></span>'+decBtnH('done','Done')+'</div>',hint='';
 if(DEC.tab==='colour'){h+='<div>'+DEC_TH.map((t,i)=>decBtnH('th:'+i,'<span aria-hidden="true" style="display:inline-block;width:11px;height:11px;border-radius:6px;margin-right:5px;background:#'+t[2].toString(16).padStart(6,'0')+'"></span>'+t[0],DEC.th===i)).join('')+'</div>';hint='Walls, floor, rug and curtains change together.'}
 else if(DEC.tab==='things'){h+='<div>'+DEC_CAT.map(o=>decBtnH('it:'+o.id,o.icon+' '+o.name,o.g.visible)).join('')+'</div>';const s=DEC.items[DEC.sel];
  if(s&&!s.wall)h+='<div><b>'+s.name+'</b>'+decBtnH('turn','↻ Turn')+decBtnH('take','Put away')+'</div>';hint=s&&!s.wall?'Drag it, or use the arrow keys, R to turn and Delete to put it away.':'Choose a thing to put it out. Drag it where you like.'}
 else if(DEC.tab==='weather'){h+='<div>'+DEC_WX.map(([k,i,n])=>decBtnH('wx:'+k,i+' '+n,DEC.wx===k)).join('')+'</div>';hint='Watch the window. Turn Sound on to hear it.'}
 else{h+=DEC.lay.map((l,i)=>'<div><b>Layout '+(i+1)+'</b>'+decBtnH('save:'+i,'Keep this room')+decBtnH('load:'+i,'Use it',undefined,!l)+'</div>').join('');hint='A layout remembers the colours and the things you put out.'}
 decEl.innerHTML=h+'<p>'+hint+'</p>';if(had){const b=decEl.querySelector('[data-d="'+had+'"]');b&&b.focus()}}
function decDo(d){const [k,v]=d.split(':');
 if(k==='tab')DEC.tab=v;else if(k==='done'){decClose();return}
 else if(k==='th'){DEC.th=decTh(+v);decPaint();flash('awe',1.6);nkSay(nkaPick_(['Ooh, new colours!','So pretty.','I like it!']))}
 else if(k==='it'){const o=DEC.items[v];if(o.g.visible&&(o.wall||DEC.sel===v))decTake(v);else if(o.g.visible)DEC.sel=v;else if(decPut(v)){DEC.sel=v;flash('excited',1.4);tone(500,800,.12,'sine',.04);nkSay(nkaPick_(['For me?','Ooh!','That can go there.']))}}
 else if(k==='turn'){const o=DEC.items[DEC.sel];o&&decMove(o,o.g.position.x,o.g.position.z,(o.g.rotation.y+PI/4)%(PI*2))}
 else if(k==='take')decTake(DEC.sel)
 else if(k==='wx'){decWeather(v)}
 else if(k==='save'){DEC.lay[+v]={th:DEC.th,it:JSON.parse(JSON.stringify(DEC.it))};tag('Layout '+(+v+1)+' kept')}
 else if(k==='load'){const l=DEC.lay[+v];if(l){DEC.th=l.th;decPaint();decApply(l.it);DEC.sel='';tag('Layout '+(+v+1));flash('happy',1.8)}}
 decSave();decRender()}
decEl.onclick=e=>{const b=e.target.closest('[data-d]');if(b)decDo(b.dataset.d)};
function decOpen(){if(DEC.on||!NK.in||NK.busy)return;nyCloseAll('');nkaClose();nkaStop();ntCuddle(0);DEC.on=true;DEC.sel='';nkEl.hidden=true;decEl.hidden=false;nkCam();decRender();const b=decEl.querySelector('button');b&&b.focus({preventScroll:true})}
function decClose(){if(!DEC.on)return;DEC.on=false;DEC.drag=null;DEC.sel='';decEl.hidden=true;if(NK.in)nkEl.hidden=false;cv.focus({preventScroll:true})}
NY_TR.push(['decOpen','decClose']);   /* so that opening any other tray puts this one away */
{const b=document.createElement('button');b.type='button';b.className='b bkN';b.id='nkDecorB';b.textContent='Decorate';$('#nkTools').appendChild(b);b.onclick=decOpen}

/* --- dragging and keys, only while the tray is open --- */
const decRay=new THREE.Raycaster(),decNdc=new THREE.Vector2(),decFloor=new THREE.Plane(new THREE.Vector3(0,1,0),0),decPt=new THREE.Vector3();
function decRayAt(e){const r=cv.getBoundingClientRect();decNdc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);decRay.setFromCamera(decNdc,cam)}
window.addEventListener('pointerdown',e=>{if(!DEC.on||!NK.in||e.target!==cv)return;e.stopImmediatePropagation();e.preventDefault();decRayAt(e);
 const out=DEC_CAT.filter(o=>o.g.visible&&!o.wall),hits=decRay.intersectObjects(out.map(o=>o.g),true);if(!hits.length)return;
 /* what is actually drawn under the pointer beats a roomy hit box, and a solid thing beats the flat rug */
 const own=h=>out.find(o=>{let q=h.object;while(q&&q!==o.g)q=q.parent;return!!q}),seen=hits.filter(h=>h.object.isMesh&&h.object.material.visible),
  found=(seen.length?seen:hits).map(own),o=found.find(q=>q.r)||found[0];
 if(!decRay.ray.intersectPlane(decFloor,decPt))return;DEC.sel=o.id;DEC.tab='things';DEC.drag={id:e.pointerId,o,dx:o.g.position.x-(decPt.x-NKX),dz:o.g.position.z-decPt.z};decRender()},true);
window.addEventListener('pointermove',e=>{const d=DEC.drag;if(!d||e.pointerId!==d.id)return;e.stopImmediatePropagation();decRayAt(e);if(!decRay.ray.intersectPlane(decFloor,decPt))return;
 const x=decPt.x-NKX+d.dx,z=decPt.z+d.dz;if(decClear(d.o,x,z))decMove(d.o,x,z,d.o.g.rotation.y)},true);
['pointerup','pointercancel'].forEach(n=>window.addEventListener(n,e=>{if(DEC.drag&&e.pointerId===DEC.drag.id){DEC.drag=null;tone(400,500,.07,'sine',.035);decSave()}},true));
addEventListener('keydown',e=>{if(!DEC.on||S.menu||e.ctrlKey||e.metaKey||e.altKey)return;const o=DEC.items[DEC.sel],stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(e.key==='Escape'){stop();decClose();return}
 if(!o||o.wall||!o.g.visible)return;const step={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,-.25],ArrowDown:[0,.25]}[e.key];
 if(step){stop();const x=o.g.position.x+step[0],z=o.g.position.z+step[1];if(decClear(o,x,z)){decMove(o,x,z,o.g.rotation.y);decSave()}}
 else if(e.key==='r'||e.key==='R'){stop();decDo('turn')}else if(e.key==='Delete'||e.key==='Backspace'){stop();decDo('take')}},true);

/* --- per frame --- */
const decRing=nkaSprite(nkaRingTex,0xFFFFFF);
const _santaDEC=santaStep;santaStep=function(dt){_santaDEC(dt);
 if(!NK.in){if(DEC.on)decClose();decRing.visible=false;return}
 const s=DEC.on&&DEC.items[DEC.sel];decRing.visible=!!(s&&s.g.visible);if(decRing.visible){decRing.position.set(NKX+s.g.position.x,s.wall?s.g.position.y:.5,s.g.position.z);decRing.scale.setScalar(s.wall?1.6:Math.max(1.2,s.r*3))}
 const it=DEC.items,d=new Date();
 if(it.fan.g.visible&&DEC.fan){it.fan.blade.rotation.z+=dt*(RM?2:18)}
 if(DEC.spin>.05){it.globe.ball.rotation.y+=DEC.spin*dt;DEC.spin*=Math.exp(-dt*.9)}
 it.starlamp.m.emissiveIntensity=DEC.glow?.9:0;it.starlamp.s.visible=DEC.glow;
 it.clock.hh.rotation.z=-((d.getHours()%12)+d.getMinutes()/60)*PI/6;it.clock.mm.rotation.z=-d.getMinutes()*PI/30;
 const w=decWx();if(w==='rain'&&T>DEC.drip){DEC.drip=T+.09+Math.random()*.16;const f=900+Math.random()*900;mixAs('room',()=>tone(f,f*.6,.04,'sine',.008))}};

decPaint();decApply(Object.assign({},DEC.it));
window.decorDebug={DEC,open:decOpen,close:decClose,do:decDo,clear:decClear,weather:decWx,cat:DEC_CAT};
