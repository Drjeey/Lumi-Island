/* ================= Lumi's Nook: light, shade and an easier view =================
   Light from the window on the floor, soft shade under the things you put out, Lumi showing faintly through
   whatever stands in front of her, and a button that brings the view back. */

/* --- light through the window --- */
const NPO_SUN={morning:.15,afternoon:.09,sunset:.2,night:.06,moonlight:.11,rainy:.03,focus:.05};
const npoSun=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
 x.filter='blur(7px)';x.fillStyle='#fff';[[36,14,25,46],[67,14,25,46],[30,68,30,48],[68,68,30,48]].forEach(([a,b,w,h])=>x.fillRect(a,b,w,h));
 const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
 const q=new THREE.Mesh(new THREE.PlaneGeometry(3.4,4),m);q.rotation.x=-PI/2;q.position.set(-.4,.034,-2.2);q.renderOrder=1;NKG.add(q);return q})();
const npoC=new THREE.Color();

/* --- soft shade under decorations --- */
{const shade=new THREE.MeshBasicMaterial({map:T_('shadow'),transparent:true,depthWrite:false,opacity:.6});
 for(const o of DEC_CAT)if(!o.wall&&o.r){const q=new THREE.Mesh(new THREE.PlaneGeometry(1,1),shade);q.rotation.x=-PI/2;q.position.y=.031;q.scale.setScalar(o.r*3.4);o.g.add(q)}}

/* --- Lumi seen faintly through furniture: a copy of her body drawn only where something is already in front --- */
const npoGhost=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:0xFFC2A8,opacity:.42,transparent:false,blending:THREE.CustomBlending,depthFunc:THREE.GreaterDepth,depthWrite:false,fog:false}));
npoGhost.visible=false;npoGhost.renderOrder=.5;npoGhost.scale.setScalar(.96);tiltG.add(npoGhost);

/* --- back to the usual view --- */
const npoBtn=document.createElement('button');npoBtn.type='button';npoBtn.className='b bkN';npoBtn.id='nkViewB';npoBtn.textContent='Centre view';npoBtn.hidden=true;$('#nkTools').appendChild(npoBtn);
{const css=document.createElement('style');css.textContent='#nkViewB[hidden]{display:none}';document.head.appendChild(css)}
const npoMoved=()=>Math.abs(CAM.tAz)>.04||Math.abs(CAM.tEl-.55)>.04||Math.abs(CAM.tZ-nkZoom())>.04||Math.hypot(CAM.px,CAM.pz)>.3;
function npoCentre(){CAM.px=0;CAM.pz=0;nkCam()}
npoBtn.onclick=npoCentre;
addEventListener('keydown',e=>{if(e.key==='0'&&NK.in&&!S.menu&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!NKA.act)npoCentre()});

let npoOrder=false;
const _santaNPO=santaStep;santaStep=function(dt){_santaNPO(dt);
 npoGhost.visible=NK.in;if(!NK.in){if(npoOrder){npoOrder=false;lumi.traverse(o=>{if(o!==npoGhost&&o.renderOrder===.75)o.renderOrder=0})}return}
 /* she is drawn after the ghost, or her own face would count as being in front */
 npoOrder=true;lumi.traverse(o=>{if(o!==npoGhost&&o.renderOrder===0)o.renderOrder=.75});
 const name=nlName(),m=npoSun.material,want=(NPO_SUN[name]||0)*(SV.nka.c?.12:decWx()!=='clear'?.45:1),k=RM?1:1-Math.exp(-dt*2);
 m.opacity+=(want-m.opacity)*k;m.color.lerp(npoC.setHex(NL_P[name].key),k);
 const moved=!NKA.act&&npoMoved();if(npoBtn.hidden===moved)npoBtn.hidden=!moved};
window.polishDebug={sun:npoSun,ghost:npoGhost,moved:npoMoved,centre:npoCentre};
