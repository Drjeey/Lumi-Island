/* ================= N1a: Lumi's mind (moods, wants, memory, closeness, whims, babble, speech bubbles) =================
   No rendering of its own beyond a speech bubble. Everything is slow and soft: wants drift up to a floor and never punish,
   nothing drains while you are away, closeness only goes up. Reactions come from pools and avoid repeating the last few.
   Design: design/lumi-nook-design.md (sections 3 and 4). */
SV.nk.cl=Number.isInteger(SV.nk.cl)&&SV.nk.cl>=0&&SV.nk.cl<1e5?SV.nk.cl:0;
SV.nk.fs=(Array.isArray(SV.nk.fs)?SV.nk.fs:[]).filter(x=>typeof x==='string'&&x.length<32).slice(0,60);
const NM={joy:.6,energy:.65,curio:.5,aff:.4,calm:.6,peck:.2,drow:.1,play:.3,cud:.3,mem:[],used:{},mood:'happy',huff:0,huffT:0,lw:[],sx:0,bt:0,bab:0};
const NM_XP=[0,20,50,100,180,300];
const nmLvl=()=>{let l=0;NM_XP.forEach((x,i)=>{if(SV.nk.cl>=x)l=i});return l};
const nmPick=a=>a[Math.floor(Math.random()*a.length)];
/* xp for new shared moments only (capped per session so it cannot be ground) */
function nmGain(xp,why){if(NM.sx>=70)return;const was=nmLvl();NM.sx+=xp;SV.nk.cl+=xp;const now=nmLvl();if(now>was){card('Lumi feels closer to you',RM?1.6:2.4);spawnBurst('heart',new THREE.Vector3(lumi.position.x,lumi.position.y+1.3,lumi.position.z),0xFFFFFF,{n:8,size:.36});if(sfx.plink)sfx.plink()}save()}
function nmFirst(id,label){if(SV.nk.fs.includes(id))return;SV.nk.fs.push(id);tag('First time: '+label);nmGain(10,id)}
/* how events change her feelings (all 0 to 1, clamped) */
const NM_E={stroke:{joy:.03,aff:.05,calm:.04,energy:-.01,cud:-.06},rub:{joy:.05,aff:.05,energy:.02,cud:-.04,play:-.03},tickle:{joy:.08,energy:.07,calm:-.06,play:-.1},hug:{aff:.1,joy:.05,calm:.06,cud:-.15},poke:{curio:.04,joy:.01,calm:-.02},lift:{energy:.05,curio:.05,joy:.04,play:-.05},hi5:{joy:.06,energy:.04,play:-.06},foot:{joy:.03,play:-.03,curio:.02},pat:{joy:.04,aff:.04,cud:-.03}};
function nmDo(type,mag=1){const c=v=>Math.max(0,Math.min(1,v)),e=NM_E[type]||{};for(const k in e)NM[k]=c(NM[k]+e[k]*mag);NM.mem.push({t:T,type});if(NM.mem.length>12)NM.mem.shift();nmMood()}
function nmMood(){NM.mood=NM.energy<.28?'sleepy':NM.huff?'huffy':(NM.joy>.8&&NM.energy>.62)?'excited':NM.aff>.72?'affectionate':(NM.energy>.72&&NM.joy>.6)?'playful':NM.curio>.66?'curious':NM.joy<.35?'calm':'happy'}
/* slow drift toward a calm baseline; wants rise gently to a ceiling */
function nmDrift(dt){const to=(k,b,r)=>{NM[k]+=(b-NM[k])*Math.min(1,dt*r)};to('joy',.55,.01);to('energy',.62,.008);to('curio',.5,.01);to('aff',.4,.006);to('calm',.6,.01);
 NM.peck=Math.min(.8,NM.peck+dt*.0015);NM.drow=Math.min(.8,NM.drow+dt*.001);NM.play=Math.min(.8,NM.play+dt*.002);NM.cud=Math.min(.8,NM.cud+dt*.002);
 if(NM.huff&&T>NM.huffT){NM.huff=0}nmMood()}
/* a reaction chosen from a pool: skips the last two used, prefers variants that match her mood */
const NM_R={
 stroke_head:[{f:'happy',fx:'heart',s:'hm'},{f:'love',fx:'heart',s:'aww'},{f:'sleepy',s:'hm',m:'sleepy'},{f:'touched',p:'cheeks',s:'aww',m:'affectionate'}],
 stroke_cheek:[{f:'shy',p:'cheeks',s:'hm'},{f:'giggle',p:'cheeks',k:.2,s:'giggle'},{f:'happy',s:'hm'}],
 stroke_belly:[{f:'giggle',k:.3,s:'giggle'},{f:'happy',p:'cheeks',k:.2,s:'hm'},{f:'excited',h:1,s:'happy',m:'playful'}],
 stroke_body:[{f:'calm',s:'hm'},{f:'happy',s:'hm'},{f:'touched',s:'aww',m:'affectionate'}],
 stroke_foot:[{f:'giggle',k:.3,s:'giggle'},{f:'surprised',s:'boop'}],
 tap_head:[{f:'happy',k:.3,h:1,s:'happy'},{f:'wink',p:'wave',s:'boop'},{f:'proud',s:'happy',m:'excited'}],
 tap_belly:[{f:'surprised',k:-.7,s:'boop'},{f:'giggle',k:-.4,s:'giggle'},{f:'wink',k:-.3,s:'boop',m:'playful'}],
 tap_cheek:[{f:'shy',p:'cheeks',s:'hm'},{f:'surprised',k:-.4,s:'boop'}],
 tap_hand:[{f:'excited',p:'wave',h:1,fx:'sparkle',s:'happy'},{f:'proud',p:'cheer',s:'happy'}],
 tap_foot:[{f:'giggle',k:.3,s:'giggle'},{f:'surprised',h:1,s:'boop'}],
 tap_back:[{f:'curious',s:'hm'},{f:'surprised',k:-.4,s:'boop'}],
 tickle:[{f:'giggle',p:'cheeks',k:.6,fx:'sparkle',s:'giggle'},{f:'dizzy',k:.5,s:'giggle'},{f:'giggle',p:'cheer',h:1,s:'giggle'}],
 hug:[{f:'love',p:'cheeks',fx:'heart',s:'aww'},{f:'touched',p:'cheeks',fx:'heart',s:'aww'}],
 hugback:[{f:'love',p:'hold',fx:'heart',s:'aww'}],
 lift:[{f:'excited',p:'cheer',fx:'star',s:'wow'},{f:'surprised',p:'surprise',s:'wow'}],
 drop:[{f:'giggle',k:-.7,s:'boop'},{f:'happy',k:-.5,p:'cheerUp',s:'happy'}],
 statue:[{f:'determined',fd:3,s:'hm'}],
 huff:[{f:'grumpy',p:'cheeks',fd:3,s:'huff'}],
 melt:[{f:'touched',p:'cheeks',fx:'heart',s:'aww'}]};
const NM_PH={stroke_head:['Mmm...','Ahh, nice','Right there','So soft','Hehe...'],stroke_cheek:['Hehe','Shy...','Mm!'],stroke_belly:['Hehe!','Tickly!','Ooh!','Again?'],stroke_body:['Mmm','Cosy','Nice...'],stroke_foot:['Toes!','Hehe!'],
 tap_head:['Pat pat!','Hi!','Yay!'],tap_belly:['Boop!','Oof!','Hehe!'],tap_cheek:['Oh!','Aww'],tap_hand:['High five!','Yay!','Pow!'],tap_foot:['Wiggle!','Hehe'],tap_back:['Hm?','Hey~'],tickle:['Hehehe!','Stahp! Hehe','Ahaha!'],hug:['Aww...','Warm!','Hug!','Stay a bit'],hugback:['Mwah!','Love you'],
 lift:['Wheee!','Up up!','Ooh!'],drop:['Plop!','Again!'],statue:['...','(I am a statue)'],huff:['Okay, okay!','Hmph!'],melt:['...fine. Mmm.']};
function nmReact(key,o){const pool=NM_R[key];if(!pool)return null;const used=NM.used[key]||(NM.used[key]=[]);
 let cand=pool.map((v,i)=>({v,i,w:(used.includes(i)&&pool.length>2?0:1)*(v.m===NM.mood?3:1)})).filter(c=>c.w>0);if(!cand.length)cand=pool.map((v,i)=>({v,i,w:1}));
 let r=Math.random()*cand.reduce((a,c)=>a+c.w,0),pick=cand[0];for(const c of cand){r-=c.w;if(r<=0){pick=c;break}}
 used.push(pick.i);if(used.length>2)used.shift();const v=pick.v;
 flash(v.f,v.fd||1.6);if(v.p)setPose(v.p,1.2);if(v.k)kick(v.k);if(v.h)hopSmall();
 if(v.fx)spawnBurst(v.fx,new THREE.Vector3(lumi.position.x,lumi.position.y+1.3,lumi.position.z),v.fx==='heart'?0xFFFFFF:0xFFD36A,{n:v.fx==='heart'?5:6,size:v.fx==='star'?.4:.3});
 nkBabble(v.s);if(!(o&&o.quiet)&&NM_PH[key]){const ph=NM_PH[key],pu=NM.used['p'+key]||(NM.used['p'+key]=[]);let i=0;for(let n=0;n<6;n++){i=Math.floor(Math.random()*ph.length);if(!pu.includes(i)||ph.length<3)break}pu.push(i);if(pu.length>2)pu.shift();nkSay(ph[i])}
 return v}
/* --- babble: short synthesised chirps, silent until Sound is on --- */
const NM_BB={hm:[[330,300,.22,'sine',.045]],happy:[[523,659,.1,'sine',.05],[784,784,.16,'sine',.045,.1]],giggle:[[700,900,.06,'triangle',.05],[900,700,.06,'triangle',.05,.07],[760,980,.06,'triangle',.05,.14],[980,760,.07,'triangle',.05,.21]],aww:[[440,330,.4,'sine',.05],[550,440,.3,'sine',.03,.08]],boop:[[260,520,.08,'triangle',.06]],wow:[[400,900,.2,'sine',.05]],yawn:[[520,240,.6,'sine',.04]],huff:[[300,200,.2,'sawtooth',.03]],hum:[[392,392,.18,'sine',.04],[440,440,.18,'sine',.04,.22],[523,494,.3,'sine',.04,.44]]};
function nkBabble(k){if(!k||typeof tone!=='function'||T<NM.bab)return;const s=NM_BB[k];if(!s)return;NM.bab=T+.12;const j=.95+Math.random()*.1;s.forEach(n=>tone(n[0]*j,n[1]*j,n[2],n[3],n[4],n[5]||0))}
/* --- speech bubble that follows Lumi (text only, never stored) --- */
const nkBubEl=document.createElement('div');nkBubEl.id='nkBub';nkBubEl.setAttribute('role','status');nkBubEl.hidden=true;$('#stage').appendChild(nkBubEl);
{const css=document.createElement('style');css.textContent='#nkBub{position:absolute;z-index:4;left:0;top:0;pointer-events:none;background:#fff;color:#3d3431;border-radius:16px;padding:6px 12px;font:700 14px system-ui,sans-serif;box-shadow:0 3px 12px rgba(60,30,80,.22);white-space:nowrap;opacity:0;transition:opacity .18s}#nkBub.on{opacity:1}#nkBub[hidden]{display:none}#nkBub::after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#fff}';document.head.appendChild(css)}
function nkSay(t,d){if(!t)return;nkBubEl.textContent=t;nkBubEl.hidden=false;void nkBubEl.offsetWidth;nkBubEl.classList.add('on');NM.bt=T+(d||(RM?2.6:2))}
const _nmV=new THREE.Vector3();
function nkBubPos(){if(nkBubEl.hidden)return;if(T>NM.bt||!NK.in){nkBubEl.classList.remove('on');if(T>NM.bt+.3||!NK.in)nkBubEl.hidden=true;return}
 _nmV.set(lumi.position.x,lumi.position.y+1.75*Math.max(.6,lumi.scale.x/LS),lumi.position.z).project(cam);const r=stage.getBoundingClientRect(),w=nkBubEl.offsetWidth;
 const x=clamp((_nmV.x*.5+.5)*r.width,w/2+6,r.width-w/2-6),y=clamp((-_nmV.y*.5+.5)*r.height,34,r.height-20);nkBubEl.style.transform='translate('+Math.round(x-w/2)+'px,'+Math.round(y-nkBubEl.offsetHeight-8)+'px)'}
/* --- whims: what she does on her own, weighted by mood and wants, never the same twice in a row --- */
const NM_W=[
 {id:'yawn',w:()=>.5+NM.drow*2+(NM.energy<.4?1:0),a:()=>{flash('yawn',2.2);nkBabble('yawn');nkSay(nmPick(['Yaaawn...','So cosy...']))}},
 {id:'stretch',w:()=>.8,a:()=>{setPose('cheerUp',1.4);flash('happy',1.4);kick(.4);nkSay('Stretch!')}},
 {id:'look',w:()=>.5+NM.curio*1.5,a:()=>{flash('curious',2.4);nkSay(nmPick(['Hm?','What is that?','Ooh?']))}},
 {id:'hello',w:()=>.4+NM.aff*1.2,a:()=>{setPose('wave',1.6);flash('wink',1.6);nkBabble('happy');nkSay('Hi!')}},
 {id:'belly',w:()=>nmLvl()>=1&&NM.cud>.5?2.2:0,a:()=>{flash('shy',2.8);setPose('cheeks',2.2);nkSay('Belly rub?')}},
 {id:'hum',w:()=>.4+NM.joy,a:()=>{flash('happy',2.6);nkBabble('hum');nkSay('la la~');spawnBurst('sparkle',new THREE.Vector3(lumi.position.x,lumi.position.y+1.4,lumi.position.z),0xFFD36A,{n:5,size:.25})}},
 {id:'peek',w:()=>.5+NM.curio,a:()=>{const s=nmPick(NK_ST);nkGo(s.id,true)}},
 {id:'wiggle',w:()=>NM.joy*NM.energy*2.4,a:()=>{flash('excited',2);setPose('cheer',1.6);hopSmall();setTimeout(()=>NK.in&&hopSmall(),380);nkBabble('happy')}},
 {id:'sneeze',w:()=>.2,a:()=>{flash('surprised',.7);kick(-.5);nkBabble('boop');nkSay('Achoo!')}},
 {id:'gift',w:()=>nmLvl()>=3?.6:0,a:()=>{spawnBurst('star',new THREE.Vector3(lumi.position.x,lumi.position.y+1.3,lumi.position.z),0xFFD36A,{n:6,size:.4});flash('proud',2);setPose('hold',2);nkSay('Found this for you!')}},
 {id:'nap',w:()=>NM.drow>.65&&NM.energy<.4?3:0,a:()=>{nkSay('So sleepy...');setTimeout(()=>{if(NK.in&&!S.asleep&&typeof nap==='function'){nap();NM.drow=.1}},1300)}}];
function nmWhim(){const c=NM_W.map(x=>({x,w:NM.lw.includes(x.id)?0:x.w()})).filter(c=>c.w>0);if(!c.length)return;let r=Math.random()*c.reduce((a,b)=>a+b.w,0),p=c[0];for(const k of c){r-=k.w;if(r<=0){p=k;break}}
 NM.lw.push(p.x.id);if(NM.lw.length>3)NM.lw.shift();p.x.a();NK.nextWhim=T+(NM.energy>.7?5:8)+Math.random()*(RM?9:6)}
const _santaNM=santaStep;santaStep=function(dt){_santaNM(dt);if(!NK.in){nkBubPos();return}nmDrift(dt);nkBubPos()};
window.mindDebug={NM,react:nmReact,say:nkSay,whim:nmWhim,do:nmDo,lvl:nmLvl,gain:nmGain,W:NM_W};
