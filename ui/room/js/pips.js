/* ================= C1 item 5: calm pips above creatures =================
   Each creature shows one small dot per calm point it needs, filled as Lumi calms it. They appear on the first
   calm and fade out two seconds after the last change. Cosmetic only: nothing depends on them. With reduced motion
   they do not pop in; they just show and hide. */
const PIP_ON=new THREE.SpriteMaterial({map:T_('dot'),color:0xFFD36A,transparent:true,depthTest:false,depthWrite:false}),
 PIP_OFF=new THREE.SpriteMaterial({map:T_('dot'),color:0xFFFFFF,transparent:true,opacity:.35,depthTest:false,depthWrite:false});
function pipMake(c){const n=c.row.calm,g=new THREE.Group(),dots=[];for(let i=0;i<n;i++){const s=new THREE.Sprite(PIP_OFF);s.scale.setScalar(.22);s.position.x=(i-(n-1)/2)*.28;s.renderOrder=9;g.add(s);dots.push(s)}
 g.position.y=c.row.size*2+.45;g.visible=false;c.g.add(g);c.pips={g,dots,v:-1,t:0}}
const _snPip=santaStep;santaStep=function(dt){_snPip(dt);
 for(const c of CRS){if(!c.g)continue;if(!c.pips){if(c.state!=='active'||!c.row||!c.row.calm)continue;pipMake(c)}const p=c.pips;
  if(c.state!=='active'){p.g.visible=false;continue}
  if(c.calm!==p.v){p.v=c.calm;p.t=T+2.2;p.dots.forEach((s,i)=>{const on=i<c.calm;if(s.material!==(on?PIP_ON:PIP_OFF))s.material=on?PIP_ON:PIP_OFF;if(on)s.scale.setScalar(RM?.22:.3)})}
  else if(!RM)p.dots.forEach(s=>{if(s.scale.x>.221)s.scale.setScalar(Math.max(.22,s.scale.x-dt*.2))});
  p.g.visible=c.calm>0&&T<p.t}};
