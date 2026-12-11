/* ================= P1 fix: soft glide on the frozen pond =================
   The Frozen Village looked icy but moved like grass. When Lumi's hop lands on the frozen pond she now slides a
   little further in the same direction and slows to a stop. It is cosmetic and can't fail: the slide stops at the
   pond's edge, at any solid, and never pushes Lumi off the island. Off with reduced motion. */
const ICE={pHop:false,lx:0,lz:0,dx:0,dz:0,v:null,sparkT:0};
const iceOn=(x,z,m)=>{const a=(x-VX-PVX)/.75,b=(z-PVZ)/.52;return a*a+b*b<m};
const _snIce=santaStep;santaStep=function(dt){
 if(S.loc!=='village'||RM||S.sit){ICE.v=null;ICE.pHop=false;_snIce(dt);return}
 const hop=!!S.hop;
 if(hop){const mx=S.x-ICE.lx,mz=S.z-ICE.lz,L=Math.hypot(mx,mz);if(L>1e-4){ICE.dx=mx/L;ICE.dz=mz/L}ICE.v=null}
 else if(ICE.pHop&&iceOn(S.x,S.z,1.6)&&(ICE.dx||ICE.dz)){ICE.v=1.5}
 if(ICE.v&&!hop){
  const nx=S.x+ICE.dx*ICE.v*dt,nz=S.z+ICE.dz*ICE.v*dt,[bx,bz]=blocked(nx,nz);
  if(iceOn(nx,nz,2.2)&&bx===nx&&bz===nz&&groundOK({x:nx,z:nz})){S.x=nx;S.z=nz;ICE.v*=Math.exp(-3.2*dt);
   if((ICE.sparkT-=dt)<=0){ICE.sparkT=.18;spawnBurst('sparkle',new THREE.Vector3(S.x,.12,S.z),0xCFE8FF,{n:3,size:.14,speed:.5})}
   if(ICE.v<.12)ICE.v=null}else ICE.v=null}
 ICE.pHop=hop;ICE.lx=S.x;ICE.lz=S.z;_snIce(dt)};
