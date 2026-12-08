/* ================= Lumi's Nook, N8: diary, keepsakes and little rewards =================
   A "Diary" button in the Nook header opens a tray with three tabs: Pages (what happened, in her words),
   Keepsakes (a souvenir for each world you have visited, sitting on two wall shelves) and Notes (about 24 warm
   milestones, no streaks, no timers). Closeness unlocks small decor: bunting at level 2, a star lamp at level 4.
   Souvenirs come from SV.wm.seen (worlds already visited); Lumi "brings them home" the next time you step into
   the Nook. Nothing here ever expires or costs anything. */
{const r=RAW_SAVE.nk&&RAW_SAVE.nk.sd;SV.nk.sd=(Array.isArray(r)?r:[]).filter(x=>typeof x==='string'&&x.length<12).slice(0,12)}
const NY={open:0,tab:'pages',pop:[],sh:[],wait:0};
const NY_SV=[['cove','\u{1F41F}','Little fish','Dockside Cove'],['stilt','\u{1F3EE}','Paper lantern','Stilt Village'],['planet','\u{1F340}','Lucky clover','Little Planet'],['pond','\u{1F411}','Wool tuft','Pond Planet'],['roost','\u{1F409}','Dragon scale','Dragon World'],['music','\u{1F3B5}','Song note','Music World'],['books','\u{1F516}','Bookmark','Book World'],['village','❄️','Snowflake','Frozen Village']];
const nyM=(c,r=.7)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const NYG=new THREE.Group();NKG.add(NYG);
/* two wall shelves either side of the round window */
const NY_SLOT=[];
[-1,1].forEach(sd=>{const X=sd*3.7,R=NKR-.2,zp=-Math.sqrt(R*R-X*X),g=new THREE.Group();g.position.set(X,3.25,zp);g.rotation.y=Math.atan2(-X,-zp);NYG.add(g);
 nkM(nkBox,nyM(0xE9C9B4,.9),0,0,.12,2.5,.1,.5,g);[-1.05,1.05].forEach(x=>nkM(nkBox,nyM(0xD8B49C,.9),x,-.18,.05,.1,.28,.3,g));
 for(let i=0;i<4;i++){const s=new THREE.Group();s.position.set(-.9+i*.6,.05,.12);s.visible=false;g.add(s);NY_SLOT.push(s)}});
function nyItem(id){const g=new THREE.Group();const S_=nkSph;
 if(id==='cove'){nkM(S_,nyM(0xFF9E5E),0,.17,0,.22,.14,.1,g);nkM(new THREE.ConeGeometry(1,1,3),nyM(0xFF7A3E),-.25,.17,0,.14,.2,.04,g).rotation.z=PI/2}
 else if(id==='stilt'){nkM(S_,nyM(0xE4572E,.5),0,.2,0,.15,.19,.15,g);nkM(S_,nkEm(0xFFE08A,.9),0,.2,0,.08,.1,.08,g)}
 else if(id==='planet'){[[0,.09],[-.09,0],[.09,0]].forEach(p=>nkM(S_,nyM(0x4FB35A),p[0],.1+p[1],0,.09,.09,.03,g))}
 else if(id==='pond'){nkM(S_,nyM(0xFFFFFF,.95),0,.16,0,.2,.15,.18,g);nkM(S_,nyM(0xFFF4EA,.95),.08,.26,.02,.1,.08,.1,g)}
 else if(id==='roost'){nkM(S_,nyM(0xFF7A59,.4),0,.12,0,.2,.09,.12,g).rotation.z=.4;nkM(S_,nkEm(0xFFB08A,.4),0,.15,.1,.1,.04,.02,g)}
 else if(id==='music'){nkM(S_,nyM(0x3d3431,.5),-.04,.08,0,.1,.08,.07,g);nkM(nkBox,nyM(0x3d3431,.5),.05,.22,0,.025,.28,.025,g)}
 else if(id==='books'){nkM(nkBox,nyM(0xFF6F91),0,.2,0,.12,.4,.03,g);nkM(nkBox,nyM(0xFFE066),0,.4,0,.17,.05,.034,g)}
 else{[0,PI/3,PI*2/3].forEach(a=>{const b=nkM(nkBox,nyM(0xCFEFFF,.3),0,.18,0,.4,.04,.03,g);b.rotation.z=a});nkM(S_,nkEm(0xFFFFFF,.5),0,.18,0,.05,.05,.05,g)}
 return g}
const NY_ITEM=NY_SV.map(s=>{const g=nyItem(s[0]);return g});
NY_SV.forEach((s,i)=>{const slot=NY_SLOT[i];slot.add(NY_ITEM[i])});
function nyShelf(){NY_SV.forEach((s,i)=>{NY_SLOT[i].visible=SV.nk.sd.includes(s[0])})}
/* decor tied to closeness */
const NY_BUNT=new THREE.Group();NYG.add(NY_BUNT);
{const cols=[0xFFB8C9,0xFFE066,0x9FD8FF,0xB8E6B8,0xD9C4F5];for(let i=0;i<13;i++){const k=i/12,X=-4.6+k*9.2,R=NKR-.12,zp=-Math.sqrt(R*R-X*X),y=4.35-Math.sin(k*PI)*.45;const b=nkM(nkBox,nyM(cols[i%5],.85),X,y,zp,.3,.3,.03,NY_BUNT);b.rotation.y=Math.atan2(-X,-zp);b.rotation.z=PI/4}}
const NY_LAMP=new THREE.Group();NYG.add(NY_LAMP);
{const X=2.1,R=NKR-.2,zp=-Math.sqrt(R*R-X*X);NY_LAMP.position.set(X,3.7,zp);NY_LAMP.rotation.y=Math.atan2(-X,-zp);const m=new THREE.Mesh(NXM.star.geometry,new THREE.MeshStandardMaterial({color:0xFFE08A,emissive:0xFFC83D,emissiveIntensity:.9,roughness:.4}));m.scale.setScalar(1.5);NY_LAMP.add(m);const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFE9A8,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));gl.scale.set(2.2,2.2,1);NY_LAMP.add(gl);NY_LAMP.userData.m=m}
function nyDecor(){const l=nmLvl();NY_BUNT.visible=l>=2;NY_LAMP.visible=l>=4}
/* --- milestones (about 24) --- */
const nyF=id=>SV.nk.fs.includes(id),nyN=p=>SV.nk.fs.filter(x=>x.startsWith(p)).length;
const NY_NOTES=[
 ['First visit','You came to my room.',()=>SV.nk.v>=1],['First hug','A hug! I felt very safe.',()=>nyF('hug')],['Head pat','Pat pat. I like it.',()=>nyN('tap-head')+nyN('pet-head')>0],
 ['Belly boop','Boop! Hee.',()=>nyF('tap-belly')],['Ticklish','You found my ticklish spot.',()=>nyF('tickle')],['Picked up','The room looked so small from up there.',()=>nyF('lift')],
 ['A playful huff','I pouted. You said sorry.',()=>nyF('huff')],['Forgiven','We are good again.',()=>nyF('melt')],['First bath','Bubbles! I smell like clouds.',()=>nyF('bath')],
 ['First nap','I woke up all fluffy.',()=>nyF('nap')],['Tried 3 foods','Yum yum yum.',()=>nyN('food-')>=3],['Tried 8 foods','You know my tummy well.',()=>nyN('food-')>=8],
 ['Favourite found','You worked out my favourite snack.',()=>nyF('fav-found')],['First outfit','Look at me!',()=>nyN('wear-')>=1],['Three outfits','A whole wardrobe.',()=>nyN('wear-')>=3],
 ['Rubber duck','Squeak squeak.',()=>nyF('duck')],['Stacked blocks','Tall tall tall.',()=>nyF('blocks')],['Music box','La la la.',()=>nyF('music')],
 ['First ornament','We decorated the tree together.',()=>nyF('orn')],['A full tree','The tree is full. It is beautiful.',()=>nyF('treefull')],
 ['Three worlds','You took me out to see the sky.',()=>SV.wm.seen.filter(x=>x!=='nook').length>=3],['Every world','We have been everywhere.',()=>NY_SV.filter(s=>s[0]!=='village'&&SV.wm.seen.includes(s[0])).length>=7],
 ['A shelf of keepsakes','Look at all our treasures.',()=>SV.nk.sd.length>=4],['Close friends','You are my favourite person.',()=>nmLvl()>=5]];
const nyDone=()=>NY_NOTES.filter(n=>n[2]()).length;
/* --- text for the pages --- */
const NY_T={hug:'You gave me a hug. I felt very safe.',bath:'A bubble bath! I smell like clouds now.',nap:'I had a nap and woke up all fluffy.',tickle:'You found my ticklish spot. Hee!',melt:'I pouted, you said sorry. All good.',huff:'I huffed a little, just for fun.',lift:'You picked me up. The room looked so small.',duck:'The rubber duck squeaks. I love it.',blocks:'We stacked blocks, tall tall tall.',music:'The music box plays a tune I hum all day.',orn:'We hung an ornament on the tree.',treefull:'The tree is full. It is beautiful.','fav-found':'You worked out my favourite food!'};
const nyPretty=s=>s.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase());
function nyText(id){if(NY_T[id])return NY_T[id];if(id.startsWith('food-'))return'I tried a new snack: '+nyPretty(id.slice(5)).toLowerCase()+'.';if(id.startsWith('wear-'))return'I wore the '+nyPretty(id.slice(5)).toLowerCase()+' look.';
 if(id.startsWith('pet-'))return'You stroked my '+id.slice(4)+'.';if(id.startsWith('tap-'))return'You tapped my '+id.slice(4)+'.';if(id.startsWith('sv-')){const s=NY_SV.find(q=>'sv-'+q[0]===id);return s?'I brought home a '+s[2].toLowerCase()+' from '+s[3]+'.':nyPretty(id)}return nyPretty(id)+'.'}
/* --- tray --- */
{const css=document.createElement('style');css.textContent='#nkDy{position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(600px,calc(100% - 24px));z-index:7;background:rgba(255,255,255,.95);backdrop-filter:blur(8px);border-radius:20px;box-shadow:0 10px 30px rgba(60,30,80,.25);padding:8px 12px;font-size:14px;color:#3d3431}#nkDy[hidden]{display:none}#nkDy .bkHd{display:flex;align-items:center;gap:8px}#nkDy .bkHd b{flex:1}#nkDy .b{min-height:44px;padding:4px 14px}#nkDyT{display:flex;gap:6px;padding:6px 0 2px}#nkDyT button{flex:1;min-height:40px;border:0;border-radius:14px;background:#F3EAF8;font:700 13px system-ui,sans-serif;color:#3d3431;cursor:pointer}#nkDyT button[aria-pressed=true]{background:#DDD0F5}#nkDyL{max-height:min(19vh,150px);overflow-y:auto;padding:4px 2px;margin:0;list-style:none;scrollbar-width:thin}#nkDyL li{display:flex;gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid rgba(61,52,49,.08);font-size:13px;line-height:1.3}#nkDyL li b{font-size:22px;font-weight:400;flex:0 0 30px;text-align:center}#nkDyL li small{display:block;opacity:.65;font-size:11px}#nkDyL li.lk{opacity:.5}#nkDy .bkHint{margin:4px 2px 0;font-size:12px;opacity:.85}@media(max-height:450px){#nkDy{left:auto;right:12px;transform:none;width:min(52%,420px);padding:6px 10px}#nkDyL{max-height:96px}#nkDyT button{min-height:34px}#nkDy .bkHd .b{min-height:36px}#nkDy .bkHint{display:none}}';document.head.appendChild(css)}
const nyEl=document.createElement('div');nyEl.id='nkDy';nyEl.hidden=true;nyEl.setAttribute('role','dialog');nyEl.setAttribute('aria-label',"Lumi's diary");
nyEl.innerHTML='<div class="bkHd"><b id="nkDyH">Lumi\'s diary</b><button type="button" class="b" id="nkDyBack">Back</button></div><div id="nkDyT"><button type="button" data-t="pages">Pages</button><button type="button" data-t="keep">Keepsakes</button><button type="button" data-t="notes">Notes</button></div><ul id="nkDyL"></ul><p class="bkHint" id="nkDyHi"></p>';
$('#menu').parentElement.appendChild(nyEl);
const nyHearts=()=>{const l=nmLvl();return'♥'.repeat(l)+'♡'.repeat(5-l)};
function nyRender(){const L=$('#nkDyL');let h='',hint='';
 nyEl.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===NY.tab));
 if(NY.tab==='pages'){const a=SV.nk.fs.slice().reverse();h=a.length?a.map(id=>'<li><b>\u{1F4D6}</b><span>'+nyText(id)+'</span></li>').join(''):'<li class="lk"><b>✏️</b><span>Nothing written yet. Play with me and I will write it down.</span></li>';hint='Closeness '+nyHearts()+' · it only grows with new moments, never shrinks.'}

 if(NY.tab==='keep'){h=NY_SV.map(s=>{const own=SV.nk.sd.includes(s[0]),seen=s[0]==='village'?(SV.wm.seen.includes('village')):SV.wm.seen.includes(s[0]);return own?'<li><b>'+s[1]+'</b><span>'+s[2]+'<small>from '+s[3]+'</small></span></li>':'<li class="lk"><b>?</b><span>'+(seen?'Waiting to be brought home':'A keepsake from '+s[3])+'<small>'+(seen?'Step into the Nook to get it':'Visit it to find one')+'</small></span></li>'}).join('');hint=SV.nk.sd.length+'/'+NY_SV.length+' keepsakes on the shelves.'}
 if(NY.tab==='notes'){h=NY_NOTES.map(n=>n[2]()?'<li><b>✅</b><span>'+n[0]+'<small>'+n[1]+'</small></span></li>':'<li class="lk"><b>·</b><span>'+n[0]+'<small>Not yet</small></span></li>').join('');hint=nyDone()+'/'+NY_NOTES.length+' notes. No rush.'}
 L.innerHTML=h;L.scrollTop=0;$('#nkDyHi').textContent=hint}
function nyOpen(){if(NY.open)return;nyCloseAll('nyClose');NY.open=1;nyRender();nyEl.hidden=false;nkEl.hidden=true;ntCuddle(1);ntBar.hidden=true;NTH.idle=T+1e6}
function nyClose(){if(!NY.open)return;NY.open=0;nyEl.hidden=true;if(NK.in)nkEl.hidden=false;NTH.idle=T;ntCuddle(0)}
$('#nkDyBack').onclick=nyClose;nyEl.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{NY.tab=b.dataset.t;nyRender()});
{const b=document.createElement('button');b.type='button';b.className='b';b.id='nkDiary';b.textContent='Diary';b.setAttribute('aria-label',"Open Lumi's diary");$('#nkWorlds').before(b);b.onclick=nyOpen}
/* only one tray at a time: opening any tray closes every other one */
const NY_TR=[['fedOpen','fedClose'],['nwOpen','nwClose'],['ncOpen','ncClose'],['nplOpen','nplClose'],['nxOpen','nxClose'],['nyOpen','nyClose']];
const nyCloseAll=except=>NY_TR.forEach(t=>{if(t[1]!==except&&typeof window[t[1]]==='function')try{window[t[1]]()}catch(e){}});
NY_TR.forEach(t=>{if(t[0]==='nyOpen')return;const o=window[t[0]];if(typeof o==='function')window[t[0]]=function(){nyCloseAll(t[1]);return o.apply(this,arguments)}});
/* Escape closes an open tray (the page-wide Escape has already opened the Menu by then, so shut it again) */
addEventListener('keydown',e=>{if(e.key!=='Escape'||!NK.in)return;if([FED.open,NWT.open,NCR.open,NPL.open,NXM.open,NY.open].some(x=>x)){nyCloseAll('');if(S.menu)menu(false);e.stopImmediatePropagation();e.preventDefault()}},true);
/* bring new souvenirs home when she steps into the Nook */
const _nkEnterNY=nkEnter;nkEnter=function(){_nkEnterNY();nyShelf();nyDecor();NY.wait=T+2.2;NY.dl=1};
const _nkExitNY=nkExit;nkExit=function(){nyClose();_nkExitNY()};
function nyDeliver(){const nw=NY_SV.filter(s=>SV.wm.seen.includes(s[0])&&!SV.nk.sd.includes(s[0]));if(!nw.length)return;const s=nw[0];SV.nk.sd.push(s[0]);const i=NY_SV.indexOf(s);NY_SLOT[i].visible=true;NY.pop.push({g:NY_ITEM[i],t0:T});NY_ITEM[i].scale.setScalar(.01);
 flash('proud',2);setPose('hold',1.8);hopSmall();spawnBurst('star',new THREE.Vector3(NKX+(i<4?-3.7:3.7),3.5,-4.8),0xFFD36A,{n:6,size:.4});nkSay('I brought a '+s[2].toLowerCase()+' from '+s[3]+'!',3);tag('Keepsake: '+s[2]);nmFirst('sv-'+s[0],'a keepsake from '+s[3]);save();NY.wait=T+3.5}
const _santaNY=santaStep;santaStep=function(dt){_santaNY(dt);
 if(NK.in){if(NY.dl&&T>NY.wait&&!NY.open){NY.dl=0;nyDeliver()}else if(!NY.dl&&NY.wait&&T>NY.wait&&!NY.open){NY.wait=0;if(NY_SV.some(s=>SV.wm.seen.includes(s[0])&&!SV.nk.sd.includes(s[0])))NY.dl=1}
  for(let i=NY.pop.length-1;i>=0;i--){const p=NY.pop[i],k=clamp((T-p.t0)/(RM?.01:.55),0,1),e=k<1?1-Math.pow(1-k,3)*Math.cos(k*7):1;p.g.scale.setScalar(Math.max(.01,e));if(k>=1)NY.pop.splice(i,1)}
  const l=nmLvl();if(NY_BUNT.visible!==(l>=2)||NY_LAMP.visible!==(l>=4))nyDecor();if(NY_LAMP.visible&&!RM)NY_LAMP.children[1].material.opacity=.3+.1*Math.sin(T*1.8)}};
nyShelf();nyDecor();
window.diaryDebug={NY,open:nyOpen,close:nyClose,deliver:nyDeliver,notes:NY_NOTES,sv:NY_SV,shelf:nyShelf,decor:nyDecor,done:nyDone};
