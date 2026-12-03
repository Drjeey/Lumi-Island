/* ================= A2: game feel (wind-up, follow-through, hit feedback, lean, idle life) ================= */
const FEEL={nudge:{x:0,v:0},nextLook:6,nextYawn:30};
/* brief squash before an action; the action itself still fires from its own timer */
function windUp(d=.14){S.windUntil=T+d}
/* lean the body toward a point for a moment */
function aimAt(x,z,d=.4){S.aim={x,z,until:T+d}}
function aimLean(){const a=S.aim;if(!a||T>a.until)return 0;const dx=a.x-S.x,dz=a.z-S.z,l=Math.hypot(dx,dz)||1;return -((dx*Math.cos(CAM.az)-dz*Math.sin(CAM.az))/l)*.22}
/* tiny camera nudge on impacts; off with reduced motion */
function camNudge(v){if(!RM)FEEL.nudge.v+=v*60}  /* v is a small fraction; x60 turns it into world units at this camera distance */
/* hit feedback in one place: reacts to every calm event, so new abilities get it for free */
COMBAT.on('calm',d=>{
 if(d.soft)return;
 const c=d.c;aimAt(c.x,c.z,.45);
 kick(d.weak?.55:.28);              /* follow-through stretch after the wind-up squash */
 camNudge(d.weak?-.05:-.02);
 if(d.weak)flash('happy',.9)
});
COMBAT.on('settled',()=>{kick(.7);camNudge(-.07);flash('happy',1.2)});
function feelStep(dt){
 const nu=FEEL.nudge,n=Math.ceil(dt/.008),h=dt/n;for(let i=0;i<n;i++){nu.v+=(160*(0-nu.x)-12*nu.v)*h;nu.x+=nu.v*h}
 const idle=!S.asleep&&!S.hop&&!S.path.length&&!S.sit&&!S.menu&&S.loc!=='bridge'&&FS.mode!=='focus'&&FS.mode!=='break';
 if(!idle)return;
 /* eyes follow the nearest creature (or the King) when the pointer has been still */
 if(T-look.t>2){
  let best=null,bd=6;if(S.loc==='village')CRS.forEach(c=>{if(c.state!=='active')return;const d=Math.hypot(c.x-S.x,c.z-S.z);if(d<bd){bd=d;best=c}});
  if(best){_w.set(best.x,best.row.size*.7,best.z).project(cam);look.tx=clamp(_w.x,-1,1);look.ty=clamp(_w.y,-1,1);look.t=T-1.2}
  else if(KING.active){look.tx=0;look.ty=.7;look.t=T-1.2}
 }
 /* idle life: look around now and then, rare yawn */
 if(T>FEEL.nextLook){FEEL.nextLook=T+5+Math.random()*5;if(T-look.t>2){look.tx=(Math.random()-.5)*1.6;look.ty=(Math.random()-.5)*.5;look.t=T-1.5}}
 if(T>FEEL.nextYawn){FEEL.nextYawn=T+30+Math.random()*25;if(T-S.lastInput>15&&T>S.exprUntil){flash('yawn',1.6)}}
}
