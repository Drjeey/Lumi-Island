/* ================= FESTIVAL F1: Frozen Village ================= */
const VX=21,VR=2.5*VS,FEST={state:0,sparkUntil:0,intro:false,q:[],gold:0,iceSp:0,onIce:0,svT:0,qT:0,nextOrn:0,nextSmoke:0},V={lights:0,friends:0,wonder:0},GL={until:0,x:VX,y:.9,z:0,zoom:.5};let vilW=0,warmV=-1,pondV=1,smkI=0;
const _w=new THREE.Vector3(),_o=new THREE.Object3D(),_c2=new THREE.Color();
Object.assign(TD,{
dot:x=>{const g=x.createRadialGradient(64,64,0,64,64,60);g.addColorStop(0,'#fff');g.addColorStop(.55,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)},
sparkle:x=>{const g=x.createRadialGradient(64,64,0,64,64,40);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);x.fillStyle='#fff';x.beginPath();for(let i=0;i<8;i++){const a=i*PI/4-PI/2,r=i%2?9:60;x[i?'lineTo':'moveTo'](64+Math.cos(a)*r,64+Math.sin(a)*r)}x.closePath();x.fill()},
orn:x=>{const g=x.createRadialGradient(50,58,4,64,72,46);g.addColorStop(0,'#fff');g.addColorStop(1,'#B5B5B5');x.fillStyle=g;x.beginPath();x.arc(64,72,42,0,7);x.fill();x.fillStyle='#E0E0E0';x.fillRect(56,16,16,16)},
frost:x=>{x.fillStyle='rgb(232,242,255)';x.fillRect(0,0,128,128);x.strokeStyle='rgba(150,180,222,.9)';x.lineWidth=2;[[10,20,60,60],[60,60,118,40],[60,60,70,118],[60,60,20,100],[90,50,100,12],[40,40,30,5]].forEach(l=>{x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke()})}});
const sfxB=[];
