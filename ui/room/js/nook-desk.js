/* ================= Lumi's Nook: the desk =================
   A little computer whose screen really changes, a notebook she draws in, headphones she wears, a speaker and a
   desk lamp. All of it is for play: nothing here is a productivity app, and the screen is only a drawing. */
const ND={g:new THREE.Group(),mode:'off',t:0,paint:0,typed:0,keys:0,page:0,music:false,beat:0,n:0,phones:0};
ND.g.position.set(3.85,0,3.65);ND.g.rotation.y=-.93;NKG.add(ND.g);
{const G=ND.g,wood=ntM(0xD9A47C,.6,{map:NL_TX.grain}),dark=ntM(0x4A4156,.45),white=ntM(0xFFF8F0,.6),lilac=ntM(0xC9B6F0,.8),gold=ntM(0xC9A06A,.3,{metalness:.55});
 const part=()=>{const p=new THREE.Group();G.add(p);return p};
 const table=part(),chair=part(),pc=part(),book=part(),phones=part(),spk=part(),lamp=part();
 /* desk and chair */
 nkaMesh(table,nkBox,wood,0,.82,0,2.3,.11,1);[[-1.02,-.38],[1.02,-.38],[-1.02,.38],[1.02,.38]].forEach(p=>nkaMesh(table,nkCyl,wood,p[0],.4,p[1],.07,.78,.07));
 nkaMesh(table,nkBox,wood,.72,.62,0,.6,.28,.9);nkaMesh(table,nkSph,gold,.72,.62,.47,.05);
 [[0xFF9FB8,0],[0x9FD8FF,1],[0xFFD36A,2]].forEach(([c,i])=>nkaMesh(table,nkBox,ntM(c,.8),.92,.91+i*.07,-.2,.34,.065,.44).rotation.y=(i-1)*.14);
 nkaMesh(table,nkCyl,lilac,-.98,.98,.22,.09,.2,.09);[0xFF6F6F,0x57CC7F,0x5B8DEF].forEach((c,i)=>nkaMesh(table,nkCyl,ntM(c,.6),-1.01+i*.04,1.13,.2+i*.025,.016,.24,.016).rotation.z=(i-1)*.18);
 [[0xFFF3A0,-.08],[0xFFC9DA,.14]].forEach(([c,x])=>nkaMesh(table,nkBox,ntM(c,.9),x,.882,.36,.17,.008,.17).rotation.y=x);
 nkaMesh(chair,nkCyl,lilac,-.3,.4,1.05,.46,.14,.46);nkaMesh(chair,nkCyl,dark,-.3,.18,1.05,.07,.36,.07);nkaMesh(chair,nkCyl,dark,-.3,.04,1.05,.34,.05,.34);
 nkaMesh(chair,nkBox,lilac,-.3,.78,1.5,.62,.5,.1);nkaMesh(chair,nkBox,dark,-.3,.5,1.48,.08,.3,.06);
 /* computer */
 const cvs=document.createElement('canvas');cvs.width=256;cvs.height=160;ND.cx=cvs.getContext('2d');ND.tex=new THREE.CanvasTexture(cvs);
 nkaMesh(pc,nkBox,white,.28,1.42,-.27,1.02,.68,.07);nkaMesh(pc,nkCyl,white,.28,1,-.3,.05,.24,.05);nkaMesh(pc,nkCyl,white,.28,.9,-.3,.22,.035,.22);
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(.92,.575),new THREE.MeshBasicMaterial({map:ND.tex,fog:false}));scr.position.set(.28,1.42,-.229);pc.add(scr);
 ND.board=nkaMesh(pc,nkBox,white,-.18,.9,.2,.7,.04,.26);ND.keycaps=[];for(let r=0;r<3;r++)for(let c=0;c<8;c++)ND.keycaps.push(nkaMesh(pc,nkBox,lilac,-.47+c*.083,.928,.12+r*.077,.062,.022,.056));
 nkaMesh(pc,nkSph,white,.3,.9,.23,.075,.04,.11);
 /* notebook */
 const pg=document.createElement('canvas');pg.width=pg.height=128;ND.px=pg.getContext('2d');ND.page_=new THREE.CanvasTexture(pg);
 nkaMesh(book,nkBox,ntM(0x8B6FD6,.8),-.76,.892,-.14,.54,.03,.44);
 const leaf=new THREE.Mesh(new THREE.PlaneGeometry(.5,.4),new THREE.MeshStandardMaterial({map:ND.page_,roughness:.9}));leaf.rotation.x=-PI/2;leaf.position.set(-.76,.911,-.14);book.add(leaf);
 ND.pencil=nkaMesh(book,nkCyl,ntM(0xFFD36A,.5),-.48,.93,.04,.018,.3,.018);ND.pencil.rotation.z=PI/2;
 /* headphones on a stand */
 const hp=()=>{const h=new THREE.Group(),m=ntM(0xFF9FB8,.55),c=ntM(0xFFF3E8,.8);const band=new THREE.Mesh(new THREE.TorusGeometry(1,.085,10,30,PI),m);h.add(band);[-1,1].forEach(s=>{nkaMesh(h,nkSph,m,s*1.02,-.04,0,.17,.26,.26);nkaMesh(h,nkSph,c,s*.9,-.04,0,.08,.2,.2)});return h};
 nkaMesh(phones,nkCyl,gold,.98,.9,.28,.13,.03,.13);nkaMesh(phones,nkCyl,gold,.98,1.03,.28,.025,.26,.025);
 ND.stand=hp();ND.stand.position.set(.98,1.17,.28);ND.stand.scale.setScalar(.2);phones.add(ND.stand);
 ND.worn=hp();ND.worn.scale.set(1.17,1.05,1);ND.worn.position.set(0,.05,0);ND.worn.visible=false;tiltG.add(ND.worn);
 /* speaker */
 nkaMesh(spk,nkBox,ntM(0x9FD8FF,.6),-.55,1.04,-.34,.3,.34,.24);ND.cone=nkaMesh(spk,nkSph,dark,-.55,1,-.215,.09,.09,.025);nkaMesh(spk,nkSph,dark,-.55,1.14,-.215,.035,.035,.015);
 /* desk lamp */
 const sm_=ntM(0xFFD36A,.6,{emissive:0xFFB45E,emissiveIntensity:0,side:THREE.DoubleSide});ND.shade=sm_;
 nkaMesh(lamp,nkCyl,gold,-1,.9,-.3,.13,.035,.13);nkaMesh(lamp,nkCyl,gold,-1,1.16,-.3,.022,.52,.022);
 nkaMesh(lamp,new THREE.CylinderGeometry(.09,.2,.2,18,1,true),sm_,-.9,1.46,-.22,1,1,1).rotation.z=.4;
 ND.glow=new THREE.Sprite(new THREE.SpriteMaterial({map:T_('glow'),color:0xFFC98A,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));ND.glow.position.set(-.86,1.34,-.18);ND.glow.scale.set(1.2,1.2,1);lamp.add(ND.glow);
 ND.light=new THREE.PointLight(0xFFC080,0,3.2,2);ND.light.position.set(-.8,1.35,-.1);lamp.add(ND.light);
 ND.parts={table,chair,pc,book,phones,spk,lamp};
 const d=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:T_('shadow'),transparent:true,depthWrite:false}));d.rotation.x=-PI/2;d.position.set(0,.032,.2);d.scale.set(3.2,2.4,1);G.add(d)}
for(const [x,z,r] of [[-.45,0,.6],[.55,0,.6]]){const v=nkaAt_(ND.g,x,0,z);obst.push({x:v.x,z:v.z,r,h:2,loc:'nook'})}

/* --- the screen --- */
const ND_TEXT=['dear diary,','today i sat on the bed','and bounced very high.','then i saw the fish.','the end. love, lumi','','p.s. more snacks pls'];
function ndScreen(){const x=ND.cx,m=ND.mode,W=256,H=160;x.fillStyle=m==='off'?'#2A2438':m==='fish'?'#1F5F8B':'#FFF8F0';x.fillRect(0,0,W,H);
 if(m==='off'){x.fillStyle='rgba(255,255,255,.08)';x.beginPath();x.moveTo(0,0);x.lineTo(110,0);x.lineTo(30,H);x.lineTo(0,H);x.fill()}
 else if(m==='home'){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#C9B6F0');g.addColorStop(1,'#FFD6E2');x.fillStyle=g;x.fillRect(0,0,W,H);
  [['#FFD36A',22],['#9FD8FF',72],['#9AE59A',122]].forEach(([c,px])=>{x.fillStyle=c;x.fillRect(px,28,34,34)});x.fillStyle='#3d3431';x.font='bold 20px system-ui,sans-serif';x.fillText('hi, lumi ♡',22,130)}
 else if(m==='type'){x.fillStyle='#8B6FD6';x.fillRect(0,0,W,20);x.fillStyle='#3d3431';x.font='16px monospace';let left=Math.floor(ND.typed),y=42;
  for(const line of ND_TEXT){if(left<=0)break;const s=line.slice(0,left);x.fillText(s,12,y);left-=line.length+1;if(left<=0&&T%1<.6)x.fillRect(13+x.measureText(s).width,y-13,8,16);y+=18}}
 else if(m==='draw'){const n=Math.floor(ND.typed),col=['#FF6FA0','#FFB000','#57CC7F','#5B8DEF'];x.lineWidth=7;x.lineCap='round';
  for(let i=1;i<=n;i++){const p=k=>{const a=k*.11;return[128+Math.sin(a*2.1)*88*Math.cos(a*.33),80+Math.cos(a*2.9)*56]};x.strokeStyle=col[Math.floor(i/18)%4];x.beginPath();x.moveTo(...p(i-1));x.lineTo(...p(i));x.stroke()}}
 else if(m==='fish'){const t=RM?2:T;[['#FF9552',40,30,1],['#FFE066',88,22,1.4],['#FF6FA0',125,38,.8]].forEach(([c,y,v,s],i)=>{const px=((t*v+i*90)%330)-40;x.fillStyle=c;x.beginPath();x.ellipse(px,y,18*s,11*s,0,0,7);x.fill();x.beginPath();x.moveTo(px-16*s,y);x.lineTo(px-30*s,y-10*s);x.lineTo(px-30*s,y+10*s);x.fill()});
  x.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<8;i++){x.beginPath();x.arc((i*37+10)%W,H-((t*25+i*41)%H),3,0,7);x.fill()}}
 ND.tex.needsUpdate=true}
function ndPage(n){const x=ND.px;x.fillStyle='#FFFDF6';x.fillRect(0,0,128,128);x.strokeStyle='#CFE3F5';x.lineWidth=1;for(let y=22;y<128;y+=18){x.beginPath();x.moveTo(6,y);x.lineTo(122,y);x.stroke()}
 x.strokeStyle='#8B6FD6';x.lineWidth=4;x.lineCap='round';x.beginPath();
 const pic=[t=>[64+38*Math.cos(t*PI*2),66+34*Math.sin(t*PI*2)],t=>{const a=t*PI*2;return[64+2.4*16*Math.sin(a)**3,60-2.4*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]},t=>{const a=-PI/2+Math.floor(t*10)*PI/5,b=-PI/2+Math.ceil(t*10+1e-6)*PI/5,u=t*10%1,r=i=>Math.floor(i)%2?18:44,i=Math.floor(t*10);return[64+lerp(r(i)*Math.cos(a),r(i+1)*Math.cos(b),u),66+lerp(r(i)*Math.sin(a),r(i+1)*Math.sin(b),u)]}][ND.page%3];
 for(let i=0;i<=n;i++){const p=pic(i/40);i?x.lineTo(...p):x.moveTo(...p)}x.stroke();
 if(n>=40&&ND.page%3===0){x.fillStyle='#3d3431';[[50,56],[78,56]].forEach(p=>{x.beginPath();x.arc(...p,5,0,7);x.fill()});x.fillStyle='#FFB8C9';[[40,76],[88,76]].forEach(p=>{x.beginPath();x.arc(...p,7,0,7);x.fill()})}
 ND.page_.needsUpdate=true}
ndScreen();ndPage(40);
const ndPower=v=>{SV.nka.pc=v?1:0;ND.mode=v?'home':'off';save();ndScreen();tone(v?440:520,v?880:260,.2,'sine',.05)};
if(SV.nka.pc){ND.mode='home';ndScreen()}

/* --- doing things at the desk --- */
const ndSpot=()=>{const v=nkaAt_(ND.g,-.3,0,2.05);return[v.x,v.z]};
function ndSit(o){const v=nkaAt_(ND.g,-.3,0,1.02),c=nkaAt_(ND.g,0,0,.2);return nkaPlay(Object.assign({on:{x:v.x,z:v.z,y:.46},yaw:nkaYaw(ND.g)+PI,cam:{x:c.x-.2,z:c.z+.9,y:1.1,zoom:.34,az:.25,el:.6}},o))}
const ndType=()=>{nkaSeen('type','typing on the computer');if(ND.mode==='off')ndPower(1);ND.mode='type';ND.typed=0;
 ndSit({dur:10,at:[[.7,()=>nkSay('Clickety clack.')],[5,()=>{flash('curious',2);nkSay('How do you spell "snack"?')}],[8.6,()=>{flash('proud',1.4);setPose('cheerUp',1);nkSay('Sent. To nobody.')}]],
  frame(a,p){if(a.t>.6&&a.t<8.6){ND.typed=(a.t-.6)*12;ND.keys=T+.2;if(!RM){p.y+=Math.abs(Math.sin(a.t*14))*.04;p.roll=Math.sin(a.t*7)*.05}}},end(){ND.mode=SV.nka.pc?'home':'off';ndScreen()}})};
const ndDraw=()=>{nkaSeen('draw-pc','drawing on the computer');if(ND.mode==='off')ndPower(1);ND.mode='draw';ND.typed=0;
 ndSit({dur:9,at:[[.7,()=>nkSay('Art time.')],[7.4,()=>{flash('proud',1.6);setPose('cheer',1.2);nkSay('A masterpiece!');nkaAbove(1.3,'star',0xFFD36A,5)}]],
  frame(a,p){if(a.t>.6){ND.typed=Math.min(110,(a.t-.6)*17);if(!RM&&a.t<7.2)p.roll=Math.sin(a.t*3)*.08}},end(){ND.mode=SV.nka.pc?'home':'off';ndScreen()}})};
const ndFish=()=>{nkaSeen('saver','watching the screen fish');if(ND.mode==='off')ndPower(1);ND.mode='fish';
 ndSit({dur:8,at:[[1,()=>{flash('awe',2.5);nkSay('Screen fish!')}],[4.5,()=>{flash('happy',2);nkSay('Can they see me?')}]],end(){ND.mode=SV.nka.pc?'home':'off';ndScreen()}})};
const ndSwitchLamp=()=>{SV.nka.dl=SV.nka.dl?0:1;save();tone(SV.nka.dl?700:500,SV.nka.dl?900:380,.07,'square',.03);flash('happy',1);tag(SV.nka.dl?'Desk lamp on':'Desk lamp off')};
const ndDoodle=()=>{nkaSeen('doodle','doodling in the notebook');ND.page++;ND.n=0;const home=ND.pencil.position.clone();
 ndSit({dur:6.5,at:[[.7,()=>nkSay('Let me draw you something.')],[5,()=>{flash('proud',1.4);nkSay(['It is me!','A heart, for you.','A star!'][ND.page%3]);nkaAbove(1.3,'heart',0xFFFFFF,3)}]],
  frame(a,p){const k=clamp((a.t-.8)/4,0,1),n=Math.floor(k*40);p.pitch=-.25;if(n!==ND.n){ND.n=n;ndPage(n);if(n%4===0)tone(1800+n*8,1500,.03,'triangle',.02)}
   if(a.t>.8&&a.t<4.8){ND.pencil.position.set(-.76+Math.sin(k*19)*.15,.99,-.14+Math.cos(k*13)*.12);ND.pencil.rotation.set(.6,0,.5)}else{ND.pencil.position.copy(home);ND.pencil.rotation.set(0,0,PI/2)}},
  end(){ndPage(40);ND.pencil.position.copy(home);ND.pencil.rotation.set(0,0,PI/2)}})};
const ndPhones=()=>{nkaSeen('phones','listening on headphones');const notes=[523,659,784,659,587,698,880,698];
 nkaDance({at:[[.1,()=>{ND.stand.visible=false;ND.worn.visible=true;flash('happy',1.5);nkSay('Ooh, my song.')}],...Array.from({length:12},(_,i)=>[.6+i*.4,()=>{tone(notes[i%8],notes[i%8],.25,'sine',.05);if(i%3===0){flash('calm',1.2);nkaAbove(1.6,'sparkle',0xC9B6F0,3)}}])],
  dur:6,cam:{x:NKX+ND.g.position.x-1,z:ND.g.position.z+1,y:1,zoom:.36},frame(a,p){if(RM)return;const b=a.t/.4*PI;p.roll=Math.sin(b/2)*.18;p.y=Math.abs(Math.sin(b))*.1},end(){ND.worn.visible=false;ND.stand.visible=true}})};
const ndMusic=()=>{ND.music=!ND.music;ND.beat=T;ND.n=0;flash('happy',1.4);tag(ND.music?'Music on':'Music off');if(ND.music){nkaSeen('speaker','music from the speaker');nkSay('Turn it up!')}};

{const P=ND.parts;
 nkaAdd({id:'desk',name:'Writing desk',blurb:'Where the thinking happens.',parts:[P.table,P.chair],spot:ndSpot,
  acts:()=>[{id:'sit',label:'Sit',icon:'🪑',run:()=>{nkaSeen('desk','sitting at the desk');ndSit({dur:9,at:[[.8,()=>{flash('calm',3);nkSay('Very busy. Very important.')}],[5,()=>{flash('curious',2)}]],frame(a,p){if(!RM)p.yaw+=Math.sin(a.t*1.4)*.4}})}},{id:'doodle',label:'Doodle',icon:'✏️',run:ndDoodle}],idle:['sit','doodle']});
 nkaAdd({id:'pc',name:'Little computer',blurb:()=>SV.nka.pc?'It is on.':'It is off.',parts:[P.pc],spot:ndSpot,
  acts:()=>[{id:'power',label:SV.nka.pc?'Turn off':'Turn on',icon:'⏻',run:()=>{ndPower(!SV.nka.pc);flash('curious',1.2)}},{id:'type',label:'Type',icon:'⌨️',run:ndType},{id:'draw',label:'Draw',icon:'🎨',run:ndDraw},{id:'fish',label:'Screen fish',icon:'🐟',run:ndFish}],idle:['type','draw']});
 nkaAdd({id:'note',name:'Notebook',blurb:'Full of small drawings.',parts:[P.book],spot:ndSpot,acts:()=>[{id:'doodle',label:'Doodle',icon:'✏️',run:ndDoodle}]});
 nkaAdd({id:'phones',name:'Headphones',blurb:'Pink, and a bit too big.',parts:[P.phones],spot:ndSpot,acts:()=>[{id:'wear',label:'Put them on',icon:'🎧',run:ndPhones}],idle:['wear']});
 nkaAdd({id:'speaker',name:'Speaker',blurb:'Plays one gentle tune. Needs Sound on.',parts:[P.spk],spot:ndSpot,acts:()=>[{id:'play',label:ND.music?'Stop music':'Play music',icon:'🎵',run:ndMusic}]});
 nkaAdd({id:'dlamp',name:'Desk lamp',blurb:()=>SV.nka.dl?'It is on.':'It is off.',parts:[P.lamp],spot:ndSpot,acts:()=>[{id:'switch',label:SV.nka.dl?'Turn off':'Turn on',icon:'💡',walk:false,run:ndSwitchLamp}]});}

const ND_TUNE=[392,440,523,440,392,330,392,523,587,523,440,392];
NF_HOOKS.push(dt=>{if(!NK.in){ND.music=false;return}
 const L=SV.nka.dl?1:0;ND.light.intensity=L*.9;ND.shade.emissiveIntensity=L*.75;ND.glow.material.opacity=L*.4;
 if(ND.mode!=='off'&&ND.mode!=='home'&&T>ND.paint){ND.paint=T+.09;ndScreen()}
 ND.keycaps.forEach((k,i)=>k.position.y=.928-(T<ND.keys&&(Math.floor(T*13)*7+i)%9===0?.014:0));
 if(ND.music&&T>ND.beat){ND.beat=T+.45;const f=ND_TUNE[ND.n++%ND_TUNE.length];mixAs('room',()=>tone(f,f,.4,'sine',.03));if(ND.n%3===0){const v=nkaAt_(ND.cone);nkaBurst('sparkle',v.x,v.y+.35,v.z,0xBFE6FF,2,.18)}}
 const s=ND.music&&!RM?1+.25*Math.max(0,1-(ND.beat-T)/.45*2):1;ND.cone.scale.set(.09*s,.09*s,.025)});
window.deskDebug={ND,power:ndPower};
