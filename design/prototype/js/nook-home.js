/* ================= Lumi's Nook: the things that make it home =================
   A lamp to switch, a window to change the weather, a plant that grows and a bookcase that fills with your
   focus rounds (the app's count, RAW_SAVE.appPaid), fairy lights and dust in the sunlight. */
const NH={g:new THREE.Group(),shown:-1,next:0,over:null};NKG.add(NH.g);
const nhM=(c,r=.8,extra)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r},extra));
const nhAdd=(p,geo,m,x,y,z,sx=1,sy=sx,sz=sx)=>{const o=nkM(geo,m,x,y,z,sx,sy,sz,p);o.castShadow=o.receiveShadow=true;return o};
const nhShade=(x,z,w)=>{const d=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:T_('shadow'),transparent:true,depthWrite:false}));d.rotation.x=-PI/2;d.position.set(x,.032,z);d.scale.set(w,w*.75,1);NH.g.add(d)};

/* floor lamp */
const NH_LAMP=new THREE.Group();NH_LAMP.position.set(-2.2,0,4.75);NH.g.add(NH_LAMP);
const nhShadeM=nhM(0xFFE3B8,.9,{emissive:0xFFB45E,emissiveIntensity:0,side:THREE.DoubleSide});
nhAdd(NH_LAMP,nkCyl,nhM(0xC9A06A,.3,{metalness:.55}),0,.06,0,.42,.1,.42);
nhAdd(NH_LAMP,nkCyl,nhM(0xC9A06A,.3,{metalness:.55}),0,1.15,0,.045,2.2,.045);
nhAdd(NH_LAMP,new THREE.CylinderGeometry(.34,.56,.6,24,1,true),nhShadeM,0,2.4,0).castShadow=false;
const nhGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFC98A,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));nhGlow.position.set(0,2.3,0);nhGlow.scale.set(3.2,3.2,1);NH_LAMP.add(nhGlow);
const nhLight=new THREE.PointLight(0xFFBE7D,0,9,2);nhLight.position.set(0,2.2,0);NH_LAMP.add(nhLight);
const nhPool=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:T_('glow'),color:0xFFB866,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));nhPool.rotation.x=-PI/2;nhPool.position.set(0,.04,0);nhPool.scale.set(4,4,1);NH_LAMP.add(nhPool);
nhShade(-2.2,4.75,1.6);

/* habit plant: a new leaf or two every other focus round, a flower when fully grown */
const NH_PLANT=new THREE.Group();NH_PLANT.position.set(-4.1,0,3.0);NH.g.add(NH_PLANT);
nhAdd(NH_PLANT,new THREE.CylinderGeometry(.42,.3,.6,24),nhM(0xF0A882,.92),0,.3,0);
nhAdd(NH_PLANT,new THREE.TorusGeometry(.43,.06,10,28),nhM(0xF7C3A2,.9),0,.6,0).rotation.x=PI/2;
const nhStem=new THREE.Group();nhStem.position.y=.6;NH_PLANT.add(nhStem);
const nhLeaves=[];{const green=[nhM(0x7FCF8C,.75),nhM(0x99DDA0,.75),nhM(0x66BB7B,.75)];
 for(let i=0;i<14;i++){const a=i*2.4,h=.1+i*.085,r=.26+(i%3)*.05,l=nhAdd(nhStem,nkSph,green[i%3],Math.cos(a)*r,h,Math.sin(a)*r,.24,.09,.15);l.rotation.set(0,-a,.45);nhLeaves.push(l)}}
const nhStalk=nhAdd(nhStem,nkCyl,nhM(0x66A86F,.8),0,.3,0,.04,.6,.04);
const nhBloom=nhAdd(nhStem,nkSph,nhM(0xFFB3CC,.6,{emissive:0xFF8AAE,emissiveIntensity:.25}),0,1.4,0,.17);
nhShade(-4.1,3.0,1.5);

/* bookcase on the wall: one book per focus round */
const NH_CASE=new THREE.Group();{const X=-3.55,R=NKR-.28,zp=-Math.sqrt(R*R-X*X);NH_CASE.position.set(X,1.95,zp);NH_CASE.rotation.y=Math.atan2(-X,-zp);NH.g.add(NH_CASE)}
const nhBooks=[];{const w=nhM(0xD9A47C,.65);nhAdd(NH_CASE,nkBox,w,0,0,.12,2.3,.09,.42);[-1.14,1.14].forEach(x=>nhAdd(NH_CASE,nkBox,w,x,.28,.12,.07,.55,.42));
 const col=[0xC9B6F0,0xFF9FB8,0x9FD8FF,0xFFD36A,0xA9DCC8,0xFFB36B];for(let i=0;i<14;i++){const h=.38+(i*7%5)*.035,b=nhAdd(NH_CASE,nkBox,nhM(col[i%6],.85),-1.0+i*.153,.05+h/2,.14,.12,h,.3);nhBooks.push(b)}}

/* fairy lights */
const nhBulbs=[];{const col=[0xFFE08A,0xFFB8C9,0xBFE6FF];for(let i=0;i<27;i++){const k=i/26,a=PI-1.9+k*3.8,R=NKR-.14,y=4.5-Math.abs(Math.sin(k*PI*4))*.2;
 const m=nhM(col[i%3],.5,{emissive:col[i%3],emissiveIntensity:.2});nkM(nkSph,m,R*Math.sin(a),y,R*Math.cos(a),.075,.1,.075,NH.g);nhBulbs.push(m)}}

/* dust in the light */
const NH_DUST=(()=>{const n=60,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(nlR()-.5)*9;p[i*3+1]=.4+nlR()*3.4;p[i*3+2]=(nlR()-.65)*8}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const pts=new THREE.Points(g,new THREE.PointsMaterial({map:T_('glow'),color:0xFFF3D0,size:.14,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));NH.g.add(pts);return pts})();

function nhGrow(){const n=Math.max(0,Math.floor(Number(RAW_SAVE.appPaid)||0));if(n===NH.shown)return;NH.shown=n;
 const leaves=Math.min(14,4+Math.floor(n/2));nhLeaves.forEach((l,i)=>l.visible=i<leaves);const top=.1+leaves*.085;nhStalk.scale.y=top;nhStalk.position.y=top/2;nhBloom.position.y=top+.08;nhBloom.visible=leaves>=14;
 nhBooks.forEach((b,i)=>b.visible=i<Math.min(14,n))}

for(const [x,z] of [[-2.2,4.75],[-4.1,3.0]])obst.push({x:NKX+x,z,r:.6,h:2,loc:'nook'});

/* --- things you can tap --- */
const nhRounds=()=>NH.shown===1?'1 focus round':NH.shown+' focus rounds';
const NH_HOT=[
 {n:()=>NL.lamp?'Turn the lamp off':'Turn the lamp on',at:[-2.2,2.3,4.75],r:48,fn(){NL.lamp=NL.lamp?0:1;nlSave();if(sfx.pop)sfx.pop();tag(NL.lamp?(NL_P[nlName()].lamp?'Lamp on':'Lamp on. It shows as the day gets darker.'):'Lamp off')}},
 {n:()=>'Change the weather',at:[0,2.8,-NKR+.1],r:52,fn(){const k=Object.keys(NL_P);nlSet(k[(k.indexOf(nlName())+1)%k.length]);flash('curious',1.6)}},
 {n:()=>'Your plant',at:[-4.1,1.3,3.0],r:46,fn(){NH.rustle=T+1.4;flash('happy',1.4);nkSay(NH.shown?'It grew with your '+nhRounds()+'!':'Finish a focus round and it will grow.')}},
 {n:()=>'Your bookshelf',at:[-3.55,2.2,-6.2],r:48,fn(){flash('curious',1.4);nkSay(NH.shown?'A book for every round: '+nhRounds()+'.':'Each focus round puts a book here.')}}];
const _nhP=new THREE.Vector3();
function nhAt(e){if(!NK.in||NK.busy||nfPanel()||NTH.cuddle||S.menu)return null;const r=cv.getBoundingClientRect();let best=null,bd=1e9;
 for(const h of NH_HOT){_nhP.set(NKX+h.at[0],h.at[1],h.at[2]).project(cam);if(_nhP.z>1)continue;const d=Math.hypot((_nhP.x+1)/2*r.width+r.left-e.clientX,(1-_nhP.y)/2*r.height+r.top-e.clientY);if(d<h.r&&d<bd){bd=d;best=h}}return best}
const nhTip=document.createElement('div');nhTip.id='nkTip';nhTip.hidden=true;nhTip.setAttribute('role','tooltip');document.body.appendChild(nhTip);
{const css=document.createElement('style');css.textContent='#nkTip{position:fixed;z-index:9;pointer-events:none;background:#3d3431;color:#fff;font:600 12px system-ui,sans-serif;padding:5px 10px;border-radius:12px;white-space:nowrap;transform:translate(-50%,-140%)}';document.head.appendChild(css)}
cv.addEventListener('pointerdown',e=>{const h=nhAt(e);if(!h)return;e.stopImmediatePropagation();e.preventDefault();wake();nhTip.hidden=true;h.fn()},true);
cv.addEventListener('pointermove',e=>{const h=nhAt(e);nhTip.hidden=!h;if(h){nhTip.textContent=h.n();nhTip.style.left=e.clientX+'px';nhTip.style.top=e.clientY+'px';cv.style.cursor='pointer'}else if(NH.over)cv.style.cursor='';NH.over=h});
cv.addEventListener('pointerleave',()=>{nhTip.hidden=true});
NF_HOOKS.push(dt=>{if(!NK.in)return;if(T>NH.next){NH.next=T+1;nhGrow()}
 const L=NL.cur.lamp;nhLight.intensity=L*1.1;nhShadeM.emissiveIntensity=.55*Math.min(1,L);nhGlow.material.opacity=.3*Math.min(1,L);nhPool.material.opacity=.22*Math.min(1,L);
 const night=Math.min(1,L);nhBulbs.forEach((m,i)=>m.emissiveIntensity=.2+night*(.8+(RM?0:.15*Math.sin(T*1.3+i))));
 NH_DUST.material.opacity=RM?0:NL.cur.motes*.6;if(!RM){NH_DUST.position.y=Math.sin(T*.18)*.25;NH_DUST.position.x=Math.sin(T*.11)*.3}
 nhStem.rotation.z=RM?0:Math.sin(T*.9)*.035+(T<NH.rustle?Math.sin(T*14)*.12*(NH.rustle-T):0)});
nhGrow();
window.homeDebug={NH,hot:NH_HOT,grow:nhGrow};
