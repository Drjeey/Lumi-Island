/* ================= World bridges: a glowing path from the home island to each world =================
   Like the star bridge to the Frozen Village: five short bridges lead from the rim of the home island to
   little floating islets, one per world (Dockside Cove, Stilt Village, Little Planet, Pond Planet, Dragon
   World). Lumi hops along the stones and, at the islet, steps into that world. Tapping the islet or the
   bridge sends her there. The Sky Boat and the World Map still work as before. */
const BRG_R0=10.9,BRG_R1=15.6;
const BRG=[
 {id:'cove',n:'Dockside Cove',e:'\u{1F3A3}',a:62,col:0x2EC4B6,gate:()=>cvGate(),kind:'shell'},
 {id:'stilt',n:'Stilt Village',e:'\u{1F3E0}',a:118,col:0xE4572E,gate:()=>skGate(),kind:'plank'},
 {id:'pond',n:'Pond Planet',e:'\u{1F411}',a:238,col:0x4FA3FF,gate:()=>ppGate(),kind:'pad'},
 {id:'roost',n:'Dragon World',e:'\u{1F409}',a:270,col:0xFF7A59,gate:()=>dwGate(),kind:'ember'},
 {id:'planet',n:'Little Planet',e:'\u{1F30D}',a:302,col:0x6FD36F,gate:()=>plGate(),kind:'leaf'}];
const brM=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),brS=new THREE.SphereGeometry(1,14,10),brB=new THREE.BoxGeometry(1,1,1);
function brMesh(g,m,x,y,z,sx,sy,sz,p){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);if(p)p.add(o);return o}
const BRG_ST=[];
BRG.forEach(w=>{const ca=Math.cos(w.a*PI/180),sa=Math.sin(w.a*PI/180);w.dx=ca;w.dz=sa;
 w.sx=ca*(BRG_R0-1.1);w.sz=sa*(BRG_R0-1.1);          /* where Lumi starts, on the island */
 w.ex=ca*(BRG_R1-1.0);w.ez=sa*(BRG_R1-1.0);          /* where she stands on the islet */
 w.cx=ca*BRG_R1;w.cz=sa*BRG_R1;                       /* islet centre */
 const g=new THREE.Group();island.add(g);w.g=g;
 /* stepping stones */
 const N=5;w.stones=[];for(let i=0;i<N;i++){const k=(i+.5)/N,r=BRG_R0+k*(BRG_R1-1.2-BRG_R0),o=new THREE.Group();o.position.set(ca*r,0,sa*r);o.rotation.y=-w.a*PI/180+i*.5;
  const col=new THREE.Color(w.col).lerp(new THREE.Color(0xFFFFFF),.45).getHex();
  if(w.kind==='shell'){brMesh(brS,brM(col,.5),0,.08,0,.5,.12,.4,o);brMesh(brS,brM(0xFFFFFF,.5),0,.16,0,.22,.05,.18,o)}
  else if(w.kind==='plank'){brMesh(brB,brM(0xB98258,.9),0,.1,0,.95,.14,.5,o);brMesh(brB,brM(0x8A5A3A,.9),-.35,0,0,.08,.2,.5,o)}
  else if(w.kind==='pad'){brMesh(new THREE.CylinderGeometry(.42,.42,.08,16),brM(0x59C27A,.8),0,.07,0,1,1,1,o);if(i%2===0)brMesh(brS,brM(0xFFB7CB,.6),.1,.16,.05,.1,.07,.1,o)}
  else if(w.kind==='ember'){brMesh(new THREE.DodecahedronGeometry(.4,0),new THREE.MeshStandardMaterial({color:0x6B3A33,roughness:.9,emissive:0xFF5A2A,emissiveIntensity:.3}),0,.14,0,1,.5,.9,o)}
  else{brMesh(brS,brM(0x6FD36F,.8),0,.08,0,.5,.1,.32,o);brMesh(brS,brM(0x4FB35A,.8),0,.14,0,.3,.04,.12,o)}
  const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:new THREE.Color(w.col).lerp(new THREE.Color(0xFFFFFF),.4),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.4}));gl.scale.set(1.6,1.6,1);gl.position.y=.12;o.add(gl);g.add(o);w.stones.push({o,gl})}
 /* the islet: a grassy disc with a soft cloud underneath and a little themed prop */
 const il=new THREE.Group();il.position.set(w.cx,0,w.cz);g.add(il);w.il=il;
 brMesh(new THREE.CylinderGeometry(1.7,1.4,.45,28),brM(0x9FE0A4,.9),0,-.2,0,1,1,1,il);brMesh(new THREE.CylinderGeometry(1.45,.9,.7,24),brM(0xC9A98A,.95),0,-.75,0,1,1,1,il);
 [[0,-1.3,0,1.3],[-.9,-1.15,.2,.8],[.9,-1.2,-.2,.9]].forEach(c=>brMesh(brS,cloudM,c[0],c[1],c[2],c[3]*1.1,c[3]*.45,c[3],il));
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.05,8,32),new THREE.MeshBasicMaterial({color:w.col,transparent:true,opacity:.8}));ring.rotation.x=PI/2;ring.position.y=.05;il.add(ring);w.ring=ring;
 if(w.id==='cove'){brMesh(brB,brM(0xFFB36B,.8),0,.28,0,.9,.22,.4,il);brMesh(new THREE.CylinderGeometry(.03,.03,.9,6),brM(0x8A5A3C,.9),-.1,.8,0,1,1,1,il);const s=brMesh(brB,brM(0xFFFFFF,.9),.15,.85,0,.5,.55,.03,il);s.rotation.z=-.15}
 else if(w.id==='stilt'){[[-.3,-.25],[.3,-.25],[-.3,.25],[.3,.25]].forEach(p=>brMesh(new THREE.CylinderGeometry(.04,.04,.55,6),brM(0x8A5A3C,.9),p[0],.3,p[1],1,1,1,il));brMesh(brB,brM(0xFFD9C4,.8),0,.75,0,.8,.45,.6,il);brMesh(new THREE.ConeGeometry(.6,.4,4),brM(0xE4572E,.8),0,1.18,0,1,1,.8,il).rotation.y=PI/4}
 else if(w.id==='planet'){brMesh(brS,brM(0x6FD36F,.8),0,.8,0,.75,.75,.75,il);brMesh(brS,brM(0x4FB35A,.8),.3,1.45,.1,.2,.28,.2,il);brMesh(brS,brM(0xFFE066,.8),-.35,1.1,.5,.12,.12,.12,il)}
 else if(w.id==='pond'){brMesh(new THREE.CylinderGeometry(.85,.85,.06,24),new THREE.MeshStandardMaterial({color:0x8FD0FF,roughness:.2,transparent:true,opacity:.9}),0,.07,0,1,1,1,il);brMesh(brS,brM(0xFFFFFF,.95),.2,.5,.3,.32,.26,.3,il);brMesh(brS,brM(0x3d3431,.8),.45,.6,.35,.1,.1,.1,il)}
 else{brMesh(new THREE.ConeGeometry(.75,1.1,14),brM(0x7A4A42,.9),0,.65,0,1,1,1,il);brMesh(new THREE.CylinderGeometry(.25,.25,.1,12),new THREE.MeshStandardMaterial({color:0xFF7A2A,emissive:0xFF5A2A,emissiveIntensity:.9}),0,1.18,0,1,1,1,il)}
 w.head=new THREE.Vector3(w.cx,2.6,w.cz);BRG_ST.push(w)});
/* crossing: hop to the start of the bridge, along the stones, then into the world */
function brCross(w){if(S.sit||FS.mode==='focus'||FS.mode==='break'){tag('Lumi is focusing right now');return}if(S.loc==='bridge')return;
 if(S.loc!=='home'){goWorld(w.id);return}
 S.noNapUntil=T+60;wake();cancelChase();
 hopTo(w.sx,w.sz,{force:true,step:1.4,arr:()=>{S.loc='bridge';festUI();hopTo(w.ex,w.ez,{force:true,keep:true,step:1.1,h:.5,arr:()=>{S.loc='home';BRX.at=w;BRX.t=T;BRX.ret=w;w.gate();tag(w.n)}})}})}
const BRX={at:null,t:0,ret:null,prev:'home'};
/* if the gate refused (focus, a boss fight...) walk back to the island instead of standing on the islet */
const _santaBr=santaStep;santaStep=function(dt){_santaBr(dt);
 /* coming back from a world you entered by its bridge: step out at that bridge, not at the south edge */
 if(S.loc==='home'&&BRX.prev!=='home'&&BRX.prev!=='bridge'&&BRX.ret){const w=BRX.ret;BRX.ret=null;if(Math.hypot(S.x+.6,S.z-7.4)<.5){S.x=w.ex;S.z=w.ez}}
 if(S.loc!=='bridge')BRX.prev=S.loc;
 if(BRX.at&&T-BRX.t>1.6){const w=BRX.at;BRX.at=null;if(S.loc==='home'&&!S.hop&&!S.path.length&&Math.hypot(S.x,S.z)>10.6){BRX.ret=null;S.loc='bridge';festUI();hopTo(w.sx,w.sz,{force:true,keep:true,step:1.1,h:.5,arr:()=>{S.loc='home';festUI()}})}}
 if(S.loc==='home'&&!RM){BRG.forEach((w,i)=>{w.il.position.y=Math.sin(T*1.1+i*1.7)*.06;w.stones.forEach((s,j)=>{const p=.5+.5*Math.sin(T*2-j*.7+i);s.gl.material.opacity=.28+.25*p})})}};
const _fTbr=fTargets;fTargets=function(){const o=_fTbr();if(S.loc==='home')BRG.forEach(w=>o.push({p:new THREE.Vector3(w.cx,.8,w.cz),loc:'home',nm:'Cross to '+w.n,sz:1.9,fn:()=>brCross(w)}));return o};
window.bridgeDebug={BRG,cross:id=>brCross(BRG.find(w=>w.id===id))};
