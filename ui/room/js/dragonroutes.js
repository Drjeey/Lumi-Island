/* ================= D5: sky routes to the other worlds (Dragon World, checkpoint 5) =================
   Six glowing ribbons of rings leave the Roost, one per world. At the end of each, a landing ring floats in front of a
   cheap low-poly silhouette of that world (never the real world, so it costs almost nothing). Flying through a landing ring
   fades out and drops Lumi in that world. The arrow chip (tap it, or press G) picks which route the arrow points to.
   Every route ring refills a little energy. In the flat worlds a "Fly home" ring floats near where Lumi arrives (once the
   Roost has been visited); tapping it swoops back to the Roost. Nothing can fail. Design: dragon-world-design.md section 3. */
const RT={sel:-1,defs:[],lock:0,prev:new THREE.Vector3(),have:0,cool:{},fh:null,t:0};
const RT_ORDER=[['stilt',90],['cove',30],['pond',150],['planet',210],['music',270],['books',330]];
const rtG=new THREE.Group();rtG.visible=false;scene.add(rtG);
FLY.lim=240;
const rtPol=(deg,r,y)=>new THREE.Vector3(DWX+Math.cos(deg*PI/180)*r,y,Math.sin(deg*PI/180)*r);
const rtLabel=(txt,col)=>{const c=document.createElement('canvas');c.width=320;c.height=84;const x=c.getContext('2d');x.fillStyle='rgba(255,255,255,.92)';x.beginPath();x.roundRect?x.roundRect(4,6,312,72,36):x.rect(4,6,312,72);x.fill();x.fillStyle=col;x.beginPath();x.arc(44,42,22,0,7);x.fill();
 x.fillStyle='#3d3431';x.font='700 30px system-ui,sans-serif';x.textAlign='left';x.textBaseline='middle';x.fillText(txt,78,44);const t=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false}));s.scale.set(22,5.8,1);return s};
const rtGeo={sph:new THREE.SphereGeometry(1,8,6),cyl:new THREE.CylinderGeometry(1,1,1,10),cone:new THREE.ConeGeometry(1,1,8),box:new THREE.BoxGeometry(1,1,1),tor:new THREE.TorusGeometry(1,.1,6,24),torL:new THREE.TorusGeometry(1,.13,8,32),cir:new THREE.CircleGeometry(.95,24)};
const rtMat=(c,e=.3)=>new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:.95,emissive:c,emissiveIntensity:e});
function rtSil(id,col){const g=new THREE.Group(),M=(geo,mat,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(rtGeo[geo],mat);o.position.set(x,y,z);o.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);g.add(o);return o},c=rtMat(col),sand=rtMat(0xF1DFC4,.25),rock=rtMat(0xC9A27E,.2),white=rtMat(0xFFFFFF,.4);
 const island=(r)=>{M('cyl',sand,0,0,0,r,1.6,r);M('cone',rock,0,-r*.6-.8,0,r,r*1.2,r).rotation.x=PI};
 if(id==='planet'){M('sph',c,0,0,0,10);M('sph',rtMat(0x4FB86B,.3),3,8,2,3.4,2.2,3.4);M('cone',rtMat(0x2E8B57,.3),-4,9.6,-3,1.6,4,1.6)}
 else if(id==='pond'){M('sph',rtMat(0x8EC5FF,.3),0,0,0,10);M('cyl',rtMat(0x4FA3FF,.5),0,9.6,0,4.2,.4,4.2);M('sph',white,-5.5,8,3,1.6,1.2,1.6)}
 else if(id==='cove'){island(10);M('box',c,-2,2.2,0,3.6,2.6,3);M('cyl',rtMat(0x8A5A3C,.2),4.5,3.2,2,.25,5,.25);M('box',white,4.5,4.4,2,2.4,2,.1)}
 else if(id==='stilt'){island(10);for(let i=0;i<3;i++){M('box',c,-4+i*4,3,(i%2)*2-1,2.8,2.4,2.8);M('cone',rtMat(0x8A3B2A,.2),-4+i*4,5,(i%2)*2-1,2.2,1.8,2.2)}}
 else if(id==='music'){island(10);M('box',c,0,3,-1,5,4,2.6);M('sph',white,-4,2.4,3,1,1,1);M('sph',rtMat(0xFFD36A,.6),4,2.4,3,1,1,1)}
 else{island(10);M('box',c,0,3.2,0,6,.9,4.4);M('box',rtMat(0xFFE9C4,.4),0,3.75,0,5.4,.3,4);M('cone',rtMat(0x2E8B57,.3),-6,3.6,3,1.6,3.2,1.6)}
 return g}
RT_ORDER.forEach(([id,deg],k)=>{const w=WM_DEF.find(x=>x.id===id),col=new THREE.Color(w.c).getHex(),pts=[],N=8;
 for(let i=0;i<N;i++){const u=i/(N-1);pts.push(rtPol(deg+Math.sin(u*PI*1.2)*9,26+u*160,12+5*Math.sin(u*PI*2)+u*6))}
 const land=rtPol(deg,198,20),nrm=pts.map((p,i)=>(i<N-1?pts[i+1].clone().sub(p):p.clone().sub(pts[i-1])).normalize()),landN=land.clone().sub(rtPol(deg,150,18)).normalize();
 const mat=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.5,depthWrite:false}),im=new THREE.InstancedMesh(rtGeo.tor,mat,N),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),zax=new THREE.Vector3(0,0,1),sc=new THREE.Vector3(3.4,3.4,3.4);
 pts.forEach((p,i)=>{q.setFromUnitVectors(zax,nrm[i]);m4.compose(p,q,sc);im.setMatrixAt(i,m4)});im.frustumCulled=false;rtG.add(im);
 const lg=new THREE.Group();lg.position.copy(land);lg.lookAt(land.clone().add(landN));lg.scale.setScalar(6.6);const lm=new THREE.Mesh(rtGeo.torL,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.9,depthWrite:false}));lg.add(lm);
 const ld=new THREE.Mesh(rtGeo.cir,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide}));lg.add(ld);rtG.add(lg);
 const sil=rtSil(id,col);sil.position.copy(rtPol(deg,216,18));sil.scale.setScalar(1.5);rtG.add(sil);
 const lab=rtLabel(w.n,w.c);lab.position.copy(rtPol(deg,216,40));rtG.add(lab);
 RT.defs.push({id,n:w.n,deg,col,pts,nrm,land,landN,im,mat,lg,lm,ld,sil,lab})});
/* --- guide: which route does the arrow point to --- */
function rtSel(i){RT.sel=i;RT.defs.forEach((d,k)=>{d.mat.opacity=k===i?.95:.5;d.lg.scale.setScalar(k===i?7.4:6.6)});if(i>=0){tag('Guide: '+RT.defs[i].n);const e=flyHud;RG.gt=0}else tag('Guide: ring course')}
function rtCycle(){const n=RT.defs.length;rtSel(((RT.sel+2)%(n+1))-1)}
$('#dwGd').addEventListener('click',()=>{rtCycle()});
/* --- fly through a landing ring: off to that world --- */
function rtTravel(k){const d=RT.defs[k],n=FLY.n;if(RT.lock||!n||!FLY.on)return;RT.lock=1;FLY.lock=1;card('Off to '+d.n+'!',RM?1.2:1.8);spawnBurst('sparkle',d.land,d.col,{n:8,size:.5});sfx.plink&&sfx.plink();
 if(!SV.dw.rt.includes(d.id)){SV.dw.rt.push(d.id);save();if(typeof payOnce==='function')payOnce('dwr'+d.id,1)}
 bkFadeDo(()=>{const a=n.rot0,spot={x:DWX+n.lx+Math.sin(a)*3.2,z:n.z+Math.cos(a)*3.2};flyEnd(n,spot,true);FLY.lock=0;RT.lock=0;RT.have=0;goWorld(d.id);setTimeout(()=>{if(typeof wmWhere==='function'&&wmWhere()===d.id)tag(n.d.n+' dropped you off')},RM?500:2000)})}
/* --- per frame --- */
{const _fs=flyStep;flyStep=function(dt){_fs(dt);rtStep(dt)}}
function rtStep(dt){rtG.visible=DW.in;if(!DW.in)return;const t=T;
 if(!RM){RT.defs.forEach((d,k)=>{const lit=RT.sel===k,pu=Math.sin(t*3+k)*.5+.5;d.ld.material.opacity=lit?.22+.12*pu:.1+.05*pu;d.sil.rotation.y+=dt*.05})}
 if(!FLY.on||FLY.ph!=='fly'||FLY.lock){RT.have=0;return}
 const P=FLY.tmp2.set(FLY.x,FLY.y+.9,FLY.z);
 if(RT.have){RT.defs.forEach((d,k)=>{
  /* the landing ring */
  if(Math.hypot(P.x-d.land.x,P.z-d.land.z)<40){const s0=(RT.prev.x-d.land.x)*d.landN.x+(RT.prev.y-d.land.y)*d.landN.y+(RT.prev.z-d.land.z)*d.landN.z,s1=(P.x-d.land.x)*d.landN.x+(P.y-d.land.y)*d.landN.y+(P.z-d.land.z)*d.landN.z;
   if(s0!==s1&&s0*s1<=0){const u=s0/(s0-s1),hx=RT.prev.x+(P.x-RT.prev.x)*u-d.land.x,hy=RT.prev.y+(P.y-RT.prev.y)*u-d.land.y,hz=RT.prev.z+(P.z-RT.prev.z)*u-d.land.z;if(Math.hypot(hx,hy,hz)<=7.6)rtTravel(k)}}
  /* the route rings: a little energy each */
  for(let i=0;i<d.pts.length;i++){const p=d.pts[i];if(Math.abs(P.x-p.x)>16||Math.abs(P.z-p.z)>16)continue;const nn=d.nrm[i],s0=(RT.prev.x-p.x)*nn.x+(RT.prev.y-p.y)*nn.y+(RT.prev.z-p.z)*nn.z,s1=(P.x-p.x)*nn.x+(P.y-p.y)*nn.y+(P.z-p.z)*nn.z;
   if(s0!==s1&&s0*s1<=0){const u=s0/(s0-s1),hx=RT.prev.x+(P.x-RT.prev.x)*u-p.x,hy=RT.prev.y+(P.y-RT.prev.y)*u-p.y,hz=RT.prev.z+(P.z-RT.prev.z)*u-p.z,key=k*10+i;
    if(Math.hypot(hx,hy,hz)<=4.4&&t>(RT.cool[key]||0)){RT.cool[key]=t+8;flyEnergy(10);spawnBurst('sparkle',p,d.col,{n:5,size:.2});sfx.plink&&sfx.plink();flyBond(FLY.n,1);typeof plHit==='function'&&plHit(p)}}}})}
 RT.prev.copy(P);RT.have=1}
/* --- "Fly home" rings in the flat worlds, once the Roost has been visited --- */
const rtFH=new THREE.Group();rtFH.visible=false;scene.add(rtFH);
{const r=new THREE.Mesh(new THREE.TorusGeometry(1.5,.15,8,32),new THREE.MeshBasicMaterial({color:0xFF7A59,transparent:true,opacity:.9,depthWrite:false}));rtFH.add(r);
 const d=new THREE.Mesh(new THREE.CircleGeometry(1.4,24),new THREE.MeshBasicMaterial({color:0xFFB08A,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide}));rtFH.add(d);
 const l=rtLabel('Fly home',  '#FF7A59');l.scale.set(4.4,1.15,1);l.position.y=2.1;rtFH.add(l);RT.fh={g:rtFH}}
const rtFHPos=()=>{if(!(SV.dw&&SV.dw.v>0)||DW.in||DW.fly)return null;switch(S.loc){
 case'home':return new THREE.Vector3(WM_BOAT.x,3.4,WM_BOAT.z);case'concert':return new THREE.Vector3(MX+2.6,3.4,8.2);case'books':return new THREE.Vector3(BX+2.6,3.4,5);
 case'cove':return new THREE.Vector3(CVX+3,3.4,2.4);case'stilt':return new THREE.Vector3(SKX+3,3.4,.9);default:return null}};
{const _fT=fTargets;fTargets=function(){const o=_fT(),p=rtFHPos();if(p&&rtFH.visible)o.push({p:p.clone(),loc:S.loc,nm:'Fly home to the Dragon Roost',sz:2.4,fn:()=>{wake();tag('Your dragon swoops in...');goWorld('roost')}});return o}}
{const _fs=flyStep;flyStep=function(dt){_fs(dt);const p=rtFHPos();if(!p||(typeof KING!=='undefined'&&(KING.active||KING.cine))||(typeof TOUR!=='undefined'&&TOUR.on)){rtFH.visible=false;return}
 rtFH.visible=true;rtFH.position.copy(p);if(!RM)rtFH.position.y+=Math.sin(T*1.6)*.12;rtFH.children[0].lookAt(cam.position);rtFH.children[1].lookAt(cam.position)}}
window.routeDebug={RT,sel:rtSel,travel:rtTravel,fh:rtFHPos,tp:(k,back)=>{const d=RT.defs[k],b=back==null?16:back;FLY.x=d.land.x-d.landN.x*b;FLY.y=d.land.y-.9;FLY.z=d.land.z-d.landN.z*b;FLY.h=Math.atan2(d.landN.x,d.landN.z);FLY.ch=FLY.h;RT.have=0}};
