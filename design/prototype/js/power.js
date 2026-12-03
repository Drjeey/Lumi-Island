/* ================= A7: Spark meter, Spark Chain, Lantern Swarm, Aurora Burst ================= */
ABILITIES.chain ={id:'chain', name:'Spark Chain',   input:'hold Orb to level 1 with 2+ targets',range:7,hops:3,calm:1,mimicCalm:2,cd:.7};
ABILITIES.swarm ={id:'swarm', name:'Lantern Swarm', input:'Power button at 40 Spark (needs friends)',cost:40,dur:3.2,tick:1,orbit:.75};
ABILITIES.aurora={id:'aurora',name:'Aurora Burst',  input:'Power button at 100 Spark',cost:100,calm:2,range:9,slow:.4,slowSecs:.55};
/* ----- Spark: a soft meter filled by good play; nothing ever drains it or punishes you ----- */
const SP={v:0,max:100};
const SPARK_GAIN={pop:2,clap:2,orb:3,chain:3,dash:3,swarm:0,beam:1,brace:0,boing:3,splash:3,dodge:0,aurora:0};
function addSpark(n){SP.v=clamp(SP.v+n,0,SP.max);sparkUI()}
COMBAT.on('calm',d=>{if(d.soft&&d.verb!=='beam')return;addSpark((SPARK_GAIN[d.verb]??2)+(d.weak?2:0))});
COMBAT.on('dodge',()=>addSpark(6));
COMBAT.on('counter',d=>addSpark(d.perfect?12:8));
COMBAT.on('breath',d=>addSpark(d.kind==='clash'?15:d.kind==='counter'?10:6));
COMBAT.on('settled',()=>addSpark(10));
function sparkUI(){const b=$('#vPower');if(!b)return;const p=Math.round(SP.v);b.style.setProperty('--p',p+'%');
 const ready=p>=ABILITIES.aurora.cost?2:p>=ABILITIES.swarm.cost?1:0;b.dataset.ready=ready;b.textContent=ready===2?'Aurora!':ready===1?'Swarm':'Power';b.setAttribute('aria-label','Power: '+p+' of 100 Spark. '+(ready===2?'Aurora Burst ready (Q)':ready===1?'Lantern Swarm ready (Q)':'Fill it by dodging, countering and combos'))}
/* ----- time scale and flash for big moments (off with reduced motion) ----- */
const FXF=document.createElement('div');FXF.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;z-index:3;background:radial-gradient(circle at 50% 55%,rgba(255,255,255,.9) 0,rgba(180,255,235,.55) 38%,rgba(185,140,255,0) 75%)';stage.appendChild(FXF);
const FXT={t0:-9,slowUntil:0};
function bigMoment(slow,secs){if(RM)return;FXF.style.transition='none';FXF.style.opacity='.85';requestAnimationFrame(()=>{FXF.style.transition='opacity .6s ease-out';FXF.style.opacity='0'});FXT.slowUntil=performance.now()/1000+secs;TS.target=slow}
function tsStep(){const n=performance.now()/1000;if(n>FXT.slowUntil)TS.target=1;TS.v+=(TS.target-TS.v)*.25}
/* ----- Spark Chain: zig-zag between up to 3 targets ----- */
function chainPoints(){
 const pts=[];CRS.forEach(c=>{if(c.state==='active'&&Math.hypot(c.x-S.x,c.z-S.z)<ABILITIES.chain.range)pts.push({x:c.x,z:c.z,y:c.row.size*1,hit:()=>{const m=c.row.behaviour==='wait';if(m&&c.b&&c.b.ph==='hid'){c.b.ph='up';c.b.t=T+3.2}applyCalm(c,m?ABILITIES.chain.mimicCalm:ABILITIES.chain.calm,{verb:'chain',weak:m});react(c,null,m)}})});
 if(kingLive())KING.ics.forEach(ic=>pts.push({x:VX+ic.x,z:ic.z,y:ic.state==='warn'?.4:ic.y,hit:()=>popIcicle(ic)}));
 const out=[];let cx=S.x,cz=S.z;while(out.length<ABILITIES.chain.hops&&pts.length){let bi=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.hypot(p.x-cx,p.z-cz);if(d<bd){bd=d;bi=i}});const p=pts.splice(bi,1)[0];out.push(p);cx=p.x;cz=p.z}
 return out}
function bolt(x0,y0,z0,x1,y1,z1){const n=RM?5:10,px=-(z1-z0),pz=x1-x0,pl=Math.hypot(px,pz)||1;for(let i=0;i<=n;i++){const u=i/n,j=(i===0||i===n)?0:(i%2?1:-1)*.22*(RM?.5:1);spawn('sparkle',lerp(x0,x1,u)+px/pl*j,lerp(y0,y1,u),lerp(z0,z1,u)+pz/pl*j,{life:.45,size:.28,grow:-.4,a:.95,color:i%3===0?0xFFFFFF:0xFFE08A,top:true})}}
function sparkChain(pts){
 let px=S.x,py=.3+.45*S.sc,pz=S.z;CH.cd=T+ABILITIES.chain.cd;setPose('reach',.6);kick(.6);camNudge(-.05);sfx.star();aimAt(pts[0].x,pts[0].z,.7);
 pts.forEach((p,i)=>{FEST.q.push({t:T+i*.12,fn:()=>{bolt(px,py,pz,p.x,p.y+.2,p.z);p.hit();spawnBurst('sparkle',new THREE.Vector3(p.x,p.y+.2,p.z),0xFFE08A,{n:6,size:.16})}});px=p.x;py=p.y+.2;pz=p.z});
 COMBAT.emit('chain',{n:pts.length})}
/* ----- Lantern Swarm: settled friends fly out and calm a target; more friends, more help ----- */
const SW={on:false,t0:0,tk:0,tg:[]};
function swarm(){
 if(!FR.length){tag('Settle a friend first: friends make the swarm');return false}
 const cs=CRS.filter(c=>c.state==='active'&&Math.hypot(c.x-S.x,c.z-S.z)<ABILITIES.aurora.range),boss=kingLive();
 if(!cs.length&&!boss){tag('Nothing to help right now');return false}
 SW.on=true;SW.t0=T;SW.tk=0;SW.tg=FR.map((f,i)=>({f,c:cs.length?cs[i%cs.length]:null,a:i*PI*2/FR.length,x:f.x,z:f.z}));
 addSpark(-ABILITIES.swarm.cost);setPose('clap',.6);flash('happy',1.5);kick(.5);sfx.bell();tag('Lantern Swarm! '+FR.length+(FR.length>1?' friends':' friend')+' help');COMBAT.emit('swarm',{n:FR.length});return true}
function swarmStep(dt){
 if(!SW.on)return;const A=ABILITIES.swarm,u=(T-SW.t0)/A.dur;
 if(u>=1||S.loc!=='village'){SW.on=false;return}
 const k=sm(clamp((T-SW.t0)/.5,0,1)),pull=u>.85?1-(u-.85)/.15:1;
 SW.tg.forEach((s,i)=>{if(!FR.includes(s.f))return;s.a+=dt*3.2;const tx=s.c&&s.c.state==='active'?s.c.x:VX+KV.x,tz=s.c&&s.c.state==='active'?s.c.z:KV.z,r=A.orbit*(s.c?1:1.8),
  gx=tx+Math.cos(s.a)*r,gz=tz+Math.sin(s.a)*r;s.x=lerp(s.f.x,gx,k*.6);s.z=lerp(s.f.z,gz,k*.6);s.f.x=s.x;s.f.z=s.z;s.f.g.position.set(s.x,.7+Math.sin(T*6+i)*.12,s.z);
  if(!RM&&Math.random()<.5)spawn('glow',s.x,.7,s.z,{life:.4,size:.25,grow:-.3,a:.6,color:0xFFD36A,top:true})});
 SW.tk-=dt;if(SW.tk<=0&&pull>0){SW.tk=A.tick;
  SW.tg.forEach((s,i)=>{if(!FR.includes(s.f))return;
   if(s.c&&s.c.state==='active'){applyCalm(s.c,1,{verb:'swarm',soft:true});spawnBurst('sparkle',new THREE.Vector3(s.c.x,s.c.row.size*1.1,s.c.z),0xFFD36A,{n:4,size:.14})}
   else if(kingLive()){if(KING.ics.length){const ic=KING.ics.reduce((a,b)=>Math.hypot(b.x-(s.x-VX),b.z-s.z)<Math.hypot(a.x-(s.x-VX),a.z-s.z)?b:a);popIcicle(ic)}else if(KING.phase===3)kingWarmth(.015);else if(KING.phase===2){const cr=KING.crys.find(q=>!q.thawed);if(cr&&i===0)thawCrystal(cr)}}})}
}
/* ----- Aurora Burst: the ultimate. A sweep of light that calms everything nearby ----- */
function aurora(){
 const A=ABILITIES.aurora;addSpark(-A.cost);S.noNapUntil=T+60;setPose('clap',1.2);flash('happy',2);kick(.9);camNudge(-.2);sfx.bell();bigMoment(A.slow,A.slowSecs);
 ringFx(S.x,S.z,0x7FFFD4,A.range,.9);ringFx(S.x,S.z,0xB98CFF,A.range*.7,.7);spawnBurst('star',new THREE.Vector3(S.x,1.1,S.z),0xB98CFF,{n:20,size:.34});
 for(let i=0;i<(RM?6:18);i++){const a=Math.random()*PI*2,r=1+Math.random()*3;spawn('glow',S.x+Math.cos(a)*r,.2,S.z+Math.sin(a)*r,{life:1.1,size:.7,grow:.2,a:.6,color:i%2?0x7FFFD4:0xB98CFF,vy:1.4,top:true})}
 let n=0;CRS.forEach(c=>{if(c.state!=='active'||Math.hypot(c.x-S.x,c.z-S.z)>A.range)return;n++;if(c.b&&c.b.ph==='hid'){c.b.ph='up';c.b.t=T+3.2}applyCalm(c,A.calm,{verb:'aurora',weak:true})});
 if(kingLive()){KING.ics.slice().forEach(popIcicle);if(KING.phase===2){const cr=KING.crys.find(q=>!q.thawed);if(cr)thawCrystal(cr)}
  if(KING.phase===3){kingWarmth(.25);if(KB.st!=='idle')KB.clash=true}}
 tag('Aurora Burst!');COMBAT.emit('aurora',{n})}
function powerPress(){
 if(S.loc!=='village'||S.menu||S.sit)return;wake();
 if(SP.v>=ABILITIES.aurora.cost)aurora();
 else if(SP.v>=ABILITIES.swarm.cost)swarm();
 else tag('Spark '+Math.floor(SP.v)+'/'+ABILITIES.swarm.cost+'. Dodge, counter and combo to fill it')}
function powerStep(dt){tsStep();swarmStep(dt)}
(()=>{const b=$('#vPower');if(!b)return;b.addEventListener('click',powerPress);sparkUI();
 addEventListener('keydown',e=>{if((e.key==='q'||e.key==='Q')&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!(e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)))powerPress()})})();
