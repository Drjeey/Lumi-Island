/* ================= D1: more dance moves and music reactions in Music World =================
   Every dancer keeps their own signature style (bounce, sway, robot...) but now also learns a repertoire of extra moves
   that change every 8 beats, each dancer on a different one, so the floor never looks the same for long.
   Every 4th phrase the whole crowd does one move together. Dancers also react: little hearts, stars and sparkles pop up
   on the bars, they hop and throw their hands up when the song changes or the music hits hard, and nearby friends
   clap along when Lumi dances. Reduced motion keeps everything still. */
const DM={
 shuffle:(q,b,t)=>({x:Math.sin(q*PI)*.35,rz:Math.sin(q*PI)*.18,y:Math.abs(Math.sin(q*PI*2))*.06,hl:Math.sin(q*PI)*.35,hr:-Math.sin(q*PI)*.35}),
 twirl:(q,b,t)=>({ry:q*PI,y:.12+Math.abs(Math.sin(q*PI*.5))*.14,hl:.55,hr:.55}),
 headbang:(q,b,t)=>({rx:.28*Math.abs(Math.sin(q*PI)),y:b*.1,hl:.1,hr:.1,sc:1-b*.05}),
 disco:(q,b,t)=>({rz:-.14,ry:Math.sin(q*PI*.5)*.35,y:b*.1,hl:.95,hr:.05}),
 wiggle:(q,b,t)=>({rz:Math.sin(t*16)*.2,y:b*.08,hl:Math.sin(t*16)*.2,hr:-Math.sin(t*16)*.2}),
 clap:(q,b,t)=>({y:b*.1,hl:.3+b*.4,hr:.3+b*.4,sc:1+b*.04}),
 slide:(q,b,t)=>({x:Math.sin(q*PI*.5)*.7,ry:Math.cos(q*PI*.5)>0?1.2:-1.2,rz:Math.sin(q*PI*.5)*.08,y:b*.05,hl:.2,hr:.2}),
 kick:(q,b,t)=>({y:Math.abs(Math.sin(q*PI))*.28,ry:Math.sin(q*PI)*.5,rz:Math.sin(q*PI)*.15,hl:Math.sin(q*PI)*.6,hr:-Math.sin(q*PI)*.6}),
 flex:(q,b,t)=>({sc:1.1+b*.08,y:b*.04,rz:Math.sin(q*PI)*.05,hl:.85,hr:.85}),
 cheer:(q,b,t)=>({y:Math.abs(Math.sin(q*PI*.5))*.5,hl:.9,hr:.9,sc:1+b*.05})
};
const DM_NAMES=Object.keys(DM);
/* the pose of one move at beat q (null fields mean "leave the normal dance alone") */
function dmEval(name,q,t){const b=Math.abs(Math.sin(PI*q)),f=DM[name]||DM.shuffle;return f(q,b,t)}
/* blend a move on top of whatever the dancer is already doing; w is 0 (normal) to 1 (the move) */
function dmApply(g,hands,y0,o,w,rest){const L=(a,b)=>a+(b-a)*w;
 g.position.y=L(g.position.y,y0+(o.y||0)+(rest.y||0));
 g.position.x+=(o.x||0)*w;
 g.rotation.z=L(g.rotation.z,o.rz||0);
 g.rotation.y+=(o.ry||0)*w;
 g.rotation.x=(o.rx||0)*w;
 const sc=o.sc||1;g.scale.set(L(g.scale.x,1+(1-sc)*.5),L(g.scale.y,sc),L(g.scale.z,1+(1-sc)*.5));
 hands[0].position.y=L(hands[0].position.y,.45+(o.hl||0));hands[1].position.y=L(hands[1].position.y,.45+(o.hr||0))}
const DM_EMO=['heart','star','sparkle'];
function dmEmote(wx,wz,i){const k=DM_EMO[i%3];spawn(k,wx+(Math.random()-.5)*.3,1.7,wz,{size:.34,vy:.8,vx:(Math.random()-.5)*.3,life:1.5,top:true,color:k==='heart'?0xFFFFFF:0xFFD36A})}
function dmReact(d,dur,emo){d.rh=T+(dur||.8);d.rh0=T;if(emo!==false)dmEmote(d.wx,d.z,Math.floor(Math.random()*3))}
const _mwSongDM=mwSong;mwSong=function(i,tap){const was=MW.song;_mwSongDM.apply(this,arguments);if(MW.in&&!RM&&(i!==was||tap))MW.dancers.forEach((d,k)=>{if(d.style!=='dj')setTimeout(()=>{if(MW.in)dmReact(d,.9)},120+k*90)})};
const _sanDM=santaStep;santaStep=function(dt){_sanDM(dt);dmStep(dt)};
function dmStep(dt){if(!MW.in||RM||!MW.dancers)return;const t=T,q=MW.q,phrase=Math.floor(q/8),u=q%8,bar=Math.floor(q/4),env=Math.min(1,u/.5,(8-u)/.5);
 const lx=S.x,lz=S.z,lumiDance=MW.dance&&!MW.circ;
 MW.dancers.forEach(d=>{if(d.style==='dj')return;const g=d.g,y0=d.wy||0;
  let name,tw=0;
  if(MW.circ){name=d.dn||'shuffle';tw=0}
  else if(lumiDance&&Math.hypot(MX+d.x-lx,d.z-lz)<3.6){name='clap';tw=1}
  else if(phrase%4===3&&u>=4){name='cheer';tw=env}
  else{const sel=(phrase*7+d.i*3)%(DM_NAMES.length+3);if(sel<DM_NAMES.length){name=DM_NAMES[sel];tw=env}else{name=d.dn||'shuffle';tw=0}}
  if(d.dn!==name){tw=0;if((d.dw||0)<.06)d.dn=name}
  d.dw=(d.dw||0)+(tw-(d.dw||0))*Math.min(1,dt*7);
  /* reactions: bars, big hits, and a hop with hands up */
  if(bar!==d.db){d.db=bar;if(Math.random()<.2&&t>(d.rt||0)){d.rt=t+2.5;dmReact(d,.7)}}
  if(MW.pulse>.9&&MW.realOn&&t>(d.rt||0)&&Math.random()<.12){d.rt=t+2;dmReact(d,.7)}
  const rest={y:0};let w=d.dw;
  if(d.rh&&t<d.rh){const k=(t-d.rh0)/(d.rh-d.rh0);rest.y=Math.sin(k*PI)*.3;if(w<.6){w=Math.max(w,.6);d.dn='cheer';name='cheer'}}
  if(w<.01&&!(d.rh&&t<d.rh)){g.rotation.x=0;return}
  dmApply(g,d.hands,y0,dmEval(d.dn||name,q,t),w,rest)})}
window.dmDebug={names:DM_NAMES,react:i=>dmReact(MW.dancers[i],1),state:()=>MW.dancers.map(d=>[d.n,d.dn,+(d.dw||0).toFixed(2)])};
