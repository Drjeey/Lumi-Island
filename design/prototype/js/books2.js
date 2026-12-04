/* ================= B2: Book World expanded (library, readers, librarian) =================
   Five readers sit around the library island with their own books. Walk up to one (or tap) to meet them: they look up,
   greet Lumi, and Lumi reacts with a face that suits them. They also react to every story beat while Lumi reads, and
   cheer at the end. A librarian at the back desk runs a quick "find my book" quiz and shows a library card (novels read,
   readers met, wall shelves browsed). The five wall shelves can be browsed for funny titles.
   Soft rules kept: nothing can fail, no timers, reduced motion stops the bobbing, and every dialog has a Close button. */
const BR_DEF=[
 {id:'ollie', n:'Ollie', acc:'bear',   col:0xC9A27E,cush:0x8F6AD8,g:'fantasy',  lx:2.8, lz:1.6, lf:'awe',        lp:'cheerUp',hi:'Shh... dragons!', say:'Ollie: "Shh! A dragon is about to sneeze in chapter three."',rec:'Try "The Lantern Dragon" at the Fantasy shelf.',
  lines:[['Dragons are shy.','Ollie: "Dragons are shy. Just like me."'],['Seen the moon?','Ollie: "Have you read The Moon Library? The moon is so sleepy."'],['Wizard hat!','Ollie: "I wish I had a wizard hat. A big purple one."']]},
 {id:'zip',   n:'Zip',   acc:'frog',   col:0x7FD06A,cush:0xE8643A,g:'action',   lx:0,   lz:3.3, lf:'determined', lp:'cheer',  hi:'Chapter on fire!',say:'Zip: "Can\'t talk! The chapter is on fire! ...okay, hi."',rec:'Try "Skybridge Run" at the Action shelf.',
  lines:[['Go go go!','Zip: "The hero is running so fast my page is flapping!"'],['One more page','Zip: "Just one more page. I said that ten pages ago."'],['Cake chase!','Zip: "The cake chase is the best chase. Boing!"']]},
 {id:'marlow',n:'Marlow',acc:'cat',    col:0x9AA4D8,cush:0x4A5FA8,g:'mystery',  lx:-2.8,lz:1.6, lf:'sly',        lp:'reach',  hi:'Psst... clue!',   say:'Marlow: "Psst. The butler did not do it. The squirrel did."',rec:'Try "The Missing Mitten of Maple Street" at the Mystery shelf.',
  lines:[['I have a theory.','Marlow: "I have a theory. It involves a mitten."'],['Whisper...','Marlow: "Whisper. The clock tower is listening."'],['Case closed?','Marlow: "Never say case closed. Say case napping."']]},
 {id:'nova',  n:'Nova',  acc:'alien',  col:0x8FE6D0,cush:0x2FB6C9,g:'scifi',    lx:-2.8,lz:-1.6,lf:'curious',    lp:'reach',  hi:'Greetings!',      say:'Nova: "Greetings, small round friend. Do you read in orbit?"',rec:'Try "Starship Marshmallow" at the Sci-fi shelf.',
  lines:[['Beep boop!','Nova: "I am reading about a robot who gardens. Beep, beep."'],['Pudding planet','Nova: "Planet Pudding is real. I checked."'],['Stardust!','Nova: "Collect stardust. It is the best bookmark."']]},
 {id:'rosie', n:'Rosie', acc:'flower', col:0xFFC0D4,cush:0xE0719A,g:'romance',  lx:2.8, lz:-1.6,lf:'shy',        lp:'cheeks', hi:'Oh! Hello...',    say:'Rosie: "Oh! Hello... I was just at the good part."',rec:'Try "Two Kites, One Sky" at the Romance shelf.',
  lines:[['Aww...','Rosie: "The kites tangled into a ribbon. I am not crying, you are."'],['Letters!','Rosie: "I wish someone left me letters in the snow."'],['So sweet','Rosie: "Romance shelf smells like roses. Have you noticed?"']]}];
const BR_LIB={x:0,z:-5.6};
const BR_SHELF=[[-4.5,3.95],[-5.55,2.05],[-6,0],[-5.55,-2.05],[-4.5,-3.95]].map(p=>({x:p[0],z:p[1]}));
const BR_TITLES=[['"Soup: A Love Story"','"The Cloud Who Forgot His Rain"','"101 Ways to Hug a Cactus"'],['"Dragons Do Not Do Dishes"','"How to Train Your Teapot"','"Pocket Guide to Puddles"'],['"The Secret Life of Socks"','"Cakes of the Galaxy"','"Moon Maps for Beginners"'],['"Pirates Hate Sunscreen"','"Quiet Please (Loudly)"','"The Very Long Hello"'],['"Snails in Space"','"The Tiny Detective Mouse"','"Grandma\'s Cloud Recipes"']];
const BRS={met:[],shelves:[],quiz:0,lib:0,fans:0,bm:[]};
(function(){const r=RAW_SAVE.brd&&typeof RAW_SAVE.brd==='object'?RAW_SAVE.brd:{};BRS.met=(Array.isArray(r.met)?r.met:[]).filter(id=>BR_DEF.some(d=>d.id===id));BRS.shelves=(Array.isArray(r.shelves)?r.shelves:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<5);BRS.quiz=r.quiz?1:0;BRS.lib=r.lib?1:0;BRS.bm=(Array.isArray(r.bm)?r.bm:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<6);SV.brd=BRS})();
const brSave=()=>{SV.brd={met:BRS.met,shelves:BRS.shelves,quiz:BRS.quiz,lib:BRS.lib,bm:BRS.bm};save()};
/* ---------- the readers ---------- */
const BRD={rs:[],bub:[]};
BR_DEF.forEach((d,i)=>{const g=new THREE.Group(),cu=new THREE.Mesh(new THREE.CylinderGeometry(.55,.62,.22,18),mat(d.cush,.85));cu.position.y=.11;g.add(cu);
 const c=mwChar({col:d.col,acc:d.acc});c.g.position.y=.2;c.g.scale.setScalar(.85);g.add(c.g);c.hands.forEach((h,k)=>h.position.set((k?1:-1)*.32,.42,.44));
 const bk=new THREE.Group(),cv=BK_DEF.find(x=>x.id===d.g).col;[-1,1].forEach(s=>{const p=new THREE.Mesh(GBOX,mat(0xFFF7EA,.9));p.scale.set(.3,.03,.4);p.position.x=s*.15;p.rotation.z=s*.35;bk.add(p);const b2=new THREE.Mesh(GBOX,mat(cv,.7));b2.scale.set(.32,.025,.42);b2.position.set(s*.16,-.03,0);b2.rotation.z=s*.35;bk.add(b2)});bk.position.set(0,.66,.52);bk.rotation.x=-.45;g.add(bk);
 const wx=BX+d.lx,yaw=Math.atan2(-d.lx,-d.lz);g.position.set(d.lx,0,d.lz);g.rotation.y=yaw;BG.add(g);const ob={x:wx,z:d.lz,r:.6,loc:'books'};obst.push(ob);
 BRD.rs.push(Object.assign({},d,{i,g,body:c.body,hands:c.hands,bk,wx,wz:d.lz,yaw,up:0,hop:0,k:0,cool:0,ph:i*1.7}))});
/* the librarian and the desk */
const BRL=(()=>{const g=new THREE.Group(),desk=new THREE.Mesh(GBOX,mat(0x8B6B4C,.85));desk.scale.set(2.2,.8,.8);desk.position.set(0,.4,.6);g.add(desk);const top=new THREE.Mesh(GBOX,mat(0xB88E6A,.8));top.scale.set(2.4,.08,.95);top.position.set(0,.82,.6);g.add(top);
 [[-.7,0xE05A5A],[-.5,0x5A8FE0],[.7,0x6FBF7A]].forEach((b,i)=>{const s=new THREE.Mesh(GBOX,mat(b[1],.7));s.scale.set(.4,.12,.3);s.position.set(b[0],.92+i*.0,.6);s.rotation.y=i*.4;g.add(s)});
 const c=mwChar({col:0xFFE9B0,acc:'moon'});c.g.position.set(0,.2,-.35);g.add(c.g);[-1,1].forEach(s=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.12,.015,6,16),mat(0x6B4A2C,.5));r.position.set(s*.2,.8,.58);c.g.add(r)});
 g.position.set(BR_LIB.x,0,BR_LIB.z);g.rotation.y=PI*0;BG.add(g);const ob={x:BX+BR_LIB.x,z:BR_LIB.z,r:.95,loc:'books'};obst.push(ob);return{g,c,wx:BX+BR_LIB.x,wz:BR_LIB.z,hop:0}})();
/* speech bubbles: four pooled sprites */
for(let i=0;i<4;i++){const c=document.createElement('canvas');c.width=256;c.height=96;const t=new THREE.CanvasTexture(c),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));sp.scale.set(2,.75,1);sp.visible=false;BG.add(sp);BRD.bub.push({sp,c,t,until:0})}
function brSay(x,z,txt,dur){const b=BRD.bub.reduce((a,q)=>q.until<a.until?q:a,BRD.bub[0]);const g=b.c.getContext('2d');g.clearRect(0,0,256,96);g.fillStyle='rgba(255,255,255,.96)';g.beginPath();g.moveTo(22,6);g.arcTo(250,6,250,66,20);g.arcTo(250,66,22,66,20);g.lineTo(138,66);g.lineTo(118,92);g.lineTo(104,66);g.arcTo(6,66,6,6,20);g.arcTo(6,6,250,6,20);g.closePath();g.fill();g.fillStyle='#3a2a60';g.font='bold 26px system-ui,sans-serif';g.textAlign='center';g.fillText(txt,128,45,230);b.t.needsUpdate=true;b.sp.position.set(x,2.2,z);b.until=T+(dur||2.6);b.sp.visible=true}
/* ---------- meeting a reader ---------- */
function brMeet(r){if(!BK.in||BK.reading||BK.busy)return;r.up=T+3.4;r.hop=T;r.cool=T+8;const first=!BRS.met.includes(r.id),fan=BK.costumeOf===r.cost||BK.costumeOf===r.g;
 let b,t;if(first){b=r.hi;t=r.say+' '+r.rec}else{const L=r.lines[r.k++%r.lines.length];b=L[0];t=L[1]}
 brSay(r.lx,r.lz,b);tag(t);flash(r.lf,2.2);setPose(r.lp,1.8);kick(.5);hopSmall();spawnBurst('sparkle',new THREE.Vector3(r.wx,1.4,r.wz),r.col,{n:12,size:.25});
 if(fan)setTimeout(()=>{if(!BK.in)return;brSay(r.lx,r.lz,'A fellow fan!',2.2);flash('excited',2);spawnBurst('star',new THREE.Vector3(r.wx,1.5,r.wz),r.col,{n:10,size:.26});if(payOnce('bf'+(r.i+1),1))tag('A fellow '+BK_DEF.find(x=>x.id===r.g).n+' fan! +1 stardust')},1300);
 if(first){BRS.met.push(r.id);brSave();payOnce('br'+(r.i+1),1);if(BRS.met.length===BR_DEF.length&&payOnce('br99',5))setTimeout(()=>tag('You met every reader! +5 stardust'),3200);bkRenderList()}}
/* the readers react to every story beat, and cheer at the end */
const BR_EMO={awe:'Ooh!',curious:'Hmm?',surprised:'Gasp!',determined:'Go go!',excited:'Yay!',touched:'Aww...',spooked:'Eek!',shy:'Aww!',love:'Heart!',happy:'Hehe!',thinking:'Hmm...',sly:'Ha!',calm:'Mmm.'};
function brNear(n){return BRD.rs.slice().sort((a,b)=>Math.hypot(a.wx-S.x,a.wz-S.z)-Math.hypot(b.wx-S.x,b.wz-S.z)).slice(0,n)}
function brReact(face,txt){const near=brNear(3);near.forEach((r,k)=>setTimeout(()=>{if(!BK.in)return;r.up=T+1.8;r.hop=T;brSay(r.lx,r.lz,txt||BR_EMO[face]||'Ooh!',1.8)},k*260));BRD.rs.forEach(r=>{if(!near.includes(r))r.hop=T})}
const _bkBeatB2=bkBeat;bkBeat=function(i){_bkBeatB2(i);const R=BK.reading;if(R&&R.i===i)brReact(R.nv.b[i][1])};
const _bkFinB2=bkFinish;bkFinish=function(){const R=BK.reading;_bkFinB2();if(R){brReact('happy','Bravo!');setTimeout(()=>{if(BK.in)BRD.rs.forEach(r=>{r.hop=T;spawnBurst('star',new THREE.Vector3(r.wx,1.5,r.wz),r.col,{n:6,size:.22})})},500)}};
/* ---------- the wall shelves ---------- */
function brBrowse(i){const T3=BR_TITLES[i],k=(BRD.sk=(BRD.sk||0)+1)%T3.length;const first=!BRS.shelves.includes(i);flash(['curious','giggle','awe','thinking','sly'][Math.floor(Math.random()*5)],2.2);setPose('reach',1.2);kick(.4);hopSmall();tag('Lumi pulls out '+T3[k]+'...');
 if(first){BRS.shelves.push(i);brSave();if(payOnce('bs'+(i+1),1))setTimeout(()=>tag('Shelves browsed '+BRS.shelves.length+'/5 (+1 stardust)'),2300)}}
/* ---------- the librarian dialog ---------- */
const brEl=document.createElement('div');brEl.id='brD';brEl.hidden=true;brEl.setAttribute('role','dialog');brEl.setAttribute('aria-label','Librarian');brEl.innerHTML='<div class="p"><h2>Hazel the Librarian</h2><p id="brSay"></p><div id="brBody"></div><button type="button" class="b" id="brX">Close</button></div>';document.body.appendChild(brEl);
const BR_Q=[['Pick a snack:',[['Moon cake','fantasy'],['Hot chili popcorn','action'],['Tea and shortbread','mystery'],['Space jelly','scifi']]],['Pick a kind of weather:',[['Soft pink drizzle','romance'],['Big blue sea breeze','adventure'],['Glittery snow','fantasy'],['Aurora night','scifi']]],['Pick something for your pocket:',[['A magnifying glass','mystery'],['An old map','adventure'],['A love letter','romance'],['A stopwatch','action']]]];
const brSayEl=$('#brSay'),brBody=$('#brBody');
function brSet(say,html){brSayEl.textContent=say;brBody.innerHTML=html;brBody.querySelectorAll('button[data-a]').forEach(b=>b.onclick=()=>brAct(b.dataset.a))}
function brNextNovel(gid){const gi=gid?BK_DEF.filter(g=>g.id===gid):BK_DEF;for(const g of gi)for(let i=0;i<g.novels.length;i++)if(!BK.read.includes(g.id+i))return{g,i,id:g.id+i};return null}
function brHome(){brSet('Welcome to the library! I can find a book for you, or stamp your card.'+(BRS.bm.length<BM_DEF.length?' I also lost '+(BM_DEF.length-BRS.bm.length)+' bookmarks around the island. Look for little glints!':''),'<div class="brG"><button type="button" class="b" data-a="quiz">Find my book (quick quiz)</button><button type="button" class="b" data-a="next">What should I read next?</button><button type="button" class="b" data-a="card">My library card</button></div>')}
let brQ=null;
function brAct(a){
 if(a==='quiz'){brQ={n:0,sc:{}};brAsk()}
 else if(a.startsWith('pick:')){const g=a.slice(5);brQ.sc[g]=(brQ.sc[g]||0)+1;brQ.n++;if(brQ.n>=BR_Q.length)brResult();else brAsk()}
 else if(a==='next'){const n=brNextNovel();if(!n)brSet('You have read every novel! Try one again, or chat with the readers.','<div class="brG"><button type="button" class="b" data-a="home">Back</button></div>');else brOffer(n,'How about "'+n.g.novels[n.i].n+'"? It is on the '+n.g.n+' shelf.')}
 else if(a==='card')brCard();
 else if(a==='home')brHome();
 else if(a.startsWith('go:')){const g=a.slice(3);brClose();const s=BK.stations.find(q=>q.def.id===g);if(s)goFor('books',s.fx,s.fz,()=>{BK.zone=s.def.id;bkApplyZone();bkRenderList()})}}
function brAsk(){const q=BR_Q[brQ.n];brSet(q[0]+' ('+(brQ.n+1)+'/'+BR_Q.length+')','<div class="brG">'+q[1].map(o=>'<button type="button" class="b" data-a="pick:'+o[1]+'">'+o[0]+'</button>').join('')+'</div>')}
function brResult(){let best=null,bs=-1;BK_DEF.forEach(g=>{const s=(brQ.sc[g.id]||0)+Math.random()*.01;if(s>bs){bs=s;best=g.id}});const n=brNextNovel(best)||brNextNovel(),g=BK_DEF.find(x=>x.id===best);BRS.quiz=1;brSave();let bonus='';if(payOnce('bq1',1))bonus=' (+1 stardust)';flash(g.sig,2.4);spawnBurst('star',new THREE.Vector3(S.x,1.4,S.z),g.col,{n:14,size:.28});
 if(n)brOffer(n,'You are a '+g.n+' reader!'+bonus+' Try "'+n.g.novels[n.i].n+'" on the '+n.g.n+' shelf.');else brSet('You are a '+g.n+' reader!'+bonus+' And you have read everything. Wonderful!','<div class="brG"><button type="button" class="b" data-a="home">Back</button></div>')}
function brOffer(n,say){brSet(say,'<div class="brG"><button type="button" class="b" data-a="go:'+n.g.id+'">Take me there</button><button type="button" class="b" data-a="home">Back</button></div>')}
function brCard(){const rd=BK.read.length,pts=rd+BRS.met.length+BRS.shelves.length+BRS.bm.length,max=BK_DEF.length*2+BR_DEF.length+5+BM_DEF.length,lvl=pts>=max?'Head Librarian':pts>=max*.6?'Bookworm':pts>=max*.25?'Page Turner':'New Reader';
 if(pts>=max&&payOnce('bg1',5))setTimeout(()=>tag('Library card complete! +5 stardust'),600);
 brSet('Your library card: '+lvl+' ('+pts+'/'+max+' stamps)','<div class="brCard">'+BK_DEF.map(g=>'<div><b style="color:'+bkHex(g.col)+'">'+g.n+'</b> '+g.novels.map((_,i)=>BK.read.includes(g.id+i)?'★':'☆').join(' ')+'</div>').join('')+'<div>Readers met: '+BRS.met.length+'/'+BR_DEF.length+'</div><div>Wall shelves browsed: '+BRS.shelves.length+'/5</div><div>Lost bookmarks found: '+BRS.bm.length+'/'+BM_DEF.length+'</div></div><div class="brG"><button type="button" class="b" data-a="home">Back</button></div>')}
function brOpen(){if(!BK.in||BK.busy)return;if(BK.reading)return;BRS.lib=1;brSave();brLibHop();brHome();brEl.hidden=false;brEl.firstChild.scrollTop=0;$('#brX').focus({preventScroll:true})}
function brClose(){brEl.hidden=true;try{cv.focus({preventScroll:true})}catch(e){}}
function brLibHop(){BRL.hop=T;brSay(BR_LIB.x,BR_LIB.z,'Welcome in!',2.2);flash('happy',1.8);setPose('wave',1.4)}
$('#brX').onclick=brClose;brEl.addEventListener('click',e=>{if(e.target===brEl)brClose()});addEventListener('keydown',e=>{if(e.key==='Escape'&&!brEl.hidden){brClose();e.stopImmediatePropagation()}},true);
/* a Librarian button in the Book World panel, so the dialog is one tap away */
const brBtn=document.createElement('button');brBtn.type='button';brBtn.className='b';brBtn.id='brLib';brBtn.textContent='Librarian';$('#bkLeave').before(brBtn);brBtn.onclick=brOpen;
/* header and hint text */
const _bkRLB2=bkRenderList;bkRenderList=function(){_bkRLB2();if(BK.in){$('#bkT').textContent+=' · '+BRS.met.length+'/'+BR_DEF.length+' met';const h=$('#bkList .bkHint');if(h&&!BK.zone)h.textContent='Walk to a shelf to see its novels. Chat with the readers, browse the wall shelves, or tap Librarian.'}};
/* tap targets */
const _fTbk2=fTargets;fTargets=function(){const o=_fTbk2();if(BK.in){BRD.rs.forEach(r=>o.push({p:new THREE.Vector3(r.wx,1,r.wz),loc:'books',sz:1.4,fn:()=>{const dx=S.x-r.wx,dz=S.z-r.wz,L=Math.hypot(dx,dz)||1;goFor('books',r.wx+dx/L*1.7,r.wz+dz/L*1.7,()=>brMeet(r))}}));
 o.push({p:new THREE.Vector3(BX+BR_LIB.x,1,BR_LIB.z),loc:'books',sz:1.6,fn:()=>goFor('books',BX+BR_LIB.x,BR_LIB.z+1.9,brOpen)});
 BR_SHELF.forEach((s,i)=>o.push({p:new THREE.Vector3(BX+s.x,.8,s.z),loc:'books',sz:1.3,fn:()=>{const L=Math.hypot(s.x,s.z)||1;goFor('books',BX+s.x*(1-1.3/L),s.z*(1-1.3/L),()=>brBrowse(i))}}))}return o};
/* per frame */
const _sanBr=santaStep;santaStep=function(dt){_sanBr(dt);brStep(dt)};
function brStep(dt){BRD.bub.forEach(b=>{if(b.sp.visible&&T>b.until)b.sp.visible=false});if(!BK.in){BRD.was=false;return}const t=T;if(!BRD.was){BRD.was=true;BRD.t0=t}
 BRD.rs.forEach(r=>{const up=t<r.up,ty=up?Math.atan2(S.x-r.wx,S.z-r.wz):r.yaw;let dy=ty-r.g.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));r.g.rotation.y+=dy*(1-Math.exp(-dt*6));
  const hp=t-r.hop,hy=hp>=0&&hp<.5&&!RM?Math.abs(Math.sin(hp/.5*PI))*.28:0;r.g.position.y=hy;
  if(!RM){r.body.scale.y=.56*(1+Math.sin(t*1.4+r.ph)*.03);r.bk.rotation.x=-.45+(up?-.25:Math.sin(t*.9+r.ph)*.04)}
  if(t>BRD.t0+2.5&&!BK.reading&&!S.hop&&!S.path.length&&!up&&t>r.cool&&!BRS.met.includes(r.id)&&Math.hypot(S.x-r.wx,S.z-r.wz)<1.95)brMeet(r)});
 const lp=t-BRL.hop;BRL.g.position.y=lp>=0&&lp<.5&&!RM?Math.abs(Math.sin(lp/.5*PI))*.25:0}

/* ---------- lost bookmarks: six ribbons hidden around the island, each shows as a small glint ---------- */
const BM_DEF=[[-1.2,.9,0xE05A5A],[1.5,-.9,0x5A8FE0],[4.9,-3.0,0xF0C74A],[3.6,4.6,0x6FBF7A],[-1.0,5.2,0xB58AE0],[.2,-3.0,0xF29A5A]].map((a,i)=>({i,lx:a[0],lz:a[1],col:a[2]}));
BM_DEF.forEach(b=>{const g=new THREE.Group(),r=new THREE.Mesh(GBOX,mat(b.col,.6));r.scale.set(.55,.05,.16);r.rotation.y=b.i*1.1;r.position.y=.05;g.add(r);const t=new THREE.Mesh(GBOX,mat(b.col,.6));t.scale.set(.16,.05,.3);t.position.set(.18,.05,.2);t.rotation.y=b.i*1.1+.5;g.add(t);const gl=spk(0xFFF1A6,1.5);gl.position.y=.35;g.add(gl);g.position.set(b.lx,0,b.lz);BG.add(g);Object.assign(b,{g,gl,wx:BX+b.lx,wz:b.lz,got:BRS.bm.includes(b.i)});g.visible=!b.got});
function bmGet(b){if(b.got||!BK.in)return;b.got=true;b.g.visible=false;BRS.bm.push(b.i);brSave();spawnBurst('star',new THREE.Vector3(b.wx,.8,b.wz),b.col,{n:14,size:.28});flash('excited',2);setPose('cheerUp',1.4);kick(.5);hopSmall();
 const n=BRS.bm.length;tag('Found a lost bookmark! '+n+'/'+BM_DEF.length+(payOnce('bm'+(b.i+1),1)?' (+1 stardust)':''));if(n===BM_DEF.length&&payOnce('bm99',5))setTimeout(()=>{tag('Every bookmark found! +5 stardust');brSay(BR_LIB.x,BR_LIB.z,'You found them all!',3)},2800)}
const _fTbm=fTargets;fTargets=function(){const o=_fTbm();if(BK.in)BM_DEF.forEach(b=>{if(!b.got)o.push({p:new THREE.Vector3(b.wx,.5,b.wz),loc:'books',sz:1.3,fn:()=>goFor('books',b.wx,b.wz,()=>bmGet(b))})});return o};
const _brStepBm=brStep;brStep=function(dt){_brStepBm(dt);if(!BK.in)return;BM_DEF.forEach(b=>{if(b.got)return;if(!RM)b.gl.material.opacity=.45+.3*Math.sin(T*3+b.i);if(T>BRD.t0+2.5&&!BK.reading&&Math.hypot(S.x-b.wx,S.z-b.wz)<1.3)bmGet(b)})};
window.brDebug={bm:i=>bmGet(BM_DEF[i]),meet:i=>brMeet(BRD.rs[i]),open:brOpen,state:()=>({bm:BRS.bm.slice(),met:BRS.met.slice(),shelves:BRS.shelves.slice(),quiz:BRS.quiz,lib:BRS.lib}),browse:brBrowse,react:brReact};
