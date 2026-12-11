/* ================= A8: Spark Stand (unlocks and upgrades) =================
   Decision (from the combat proposal): only the BIG abilities are locked. Pop, Clap, Cool, Warm, Hold, the
   charged Orb, Dash, Roll and Brace are always available, so Lumi is never stuck. Six bigger moves are bought
   with stardust, and five small upgrades tune the basics. Locked moves fall back gently (a charged element
   orb becomes a normal orb, Boing becomes a clap, Spark Chain becomes a normal orb, a full Spark meter just
   explains what to buy), so nothing breaks and nothing is punished. */
const STAND_UNLOCKS=[
 {id:'beam',   n:'Warm Beam',     c:20, how:'Press Warm, then hold Orb to level 1'},
 {id:'splash', n:'Frost Splash',  c:20, how:'Press Cool, then hold Orb to level 1'},
 {id:'boing',  n:'Boing Wave',    c:15, how:'Dash, then Clap right after'},
 {id:'chain',  n:'Spark Chain',   c:25, how:'Hold Orb to level 1 with 2+ creatures near'},
 {id:'swarm',  n:'Lantern Swarm', c:30, how:'Power button at 40 Spark, needs friends'},
 {id:'aurora', n:'Aurora Burst',  c:40, how:'Power button at 100 Spark'}];
const STAND_UPGRADES=[
 {id:'ubeam',  n:'Wider Beam',     c:25, need:'beam',  how:'Warm Beam is wider and lasts longer'},
 {id:'uchain', n:'Longer Chain',   c:25, need:'chain', how:'Spark Chain hops to 5 targets'},
 {id:'udash',  n:'Quick Feet',     c:20, need:null,    how:'Dash and roll recover faster'},
 {id:'ubrace', n:'Steady Brace',   c:20, need:null,    how:'The perfect-counter window is longer'},
 {id:'uspark', n:'Spark Flow',     c:30, need:null,    how:'The Spark meter fills 30 percent faster'}];
const STAND={own:[],hintT:{}};
(function(){const s=RAW_SAVE.stand||{},ok=Array.isArray(s.own)?s.own.filter(id=>STAND_UNLOCKS.concat(STAND_UPGRADES).some(i=>i.id===id)):[];STAND.own=ok.filter((v,i,a)=>a.indexOf(v)===i);SV.stand={own:STAND.own}})();
const standHas=id=>STAND.own.includes(id);
const standSave=()=>{SV.stand={own:STAND.own};save()};
/* base numbers, so upgrades can be applied and removed cleanly */
const STAND_BASE={beamW:ABILITIES.beam.width,beamD:ABILITIES.beam.dur,hops:ABILITIES.chain.hops,dashCd:ABILITIES.dash.cd,rollCd:ABILITIES.roll.cd,perfect:ABILITIES.brace.perfect,boingW:ABILITIES.boing.window};
let sparkMul=1;
function standApply(){const A=ABILITIES;
A.beam.width=standHas('ubeam')?STAND_BASE.beamW*1.5:STAND_BASE.beamW;A.beam.dur=standHas('ubeam')?STAND_BASE.beamD+.4:STAND_BASE.beamD;
A.chain.hops=standHas('uchain')?5:STAND_BASE.hops;
A.dash.cd=standHas('udash')?STAND_BASE.dashCd*.65:STAND_BASE.dashCd;A.roll.cd=standHas('udash')?STAND_BASE.rollCd*.65:STAND_BASE.rollCd;
A.brace.perfect=standHas('ubrace')?STAND_BASE.perfect*1.55:STAND_BASE.perfect;
sparkMul=standHas('uspark')?1.3:1;
A.boing.window=standHas('boing')?STAND_BASE.boingW:-1}   /* a negative window means the dash-then-clap check never passes */
const _addSpark=addSpark;addSpark=function(n){return _addSpark(n>0?n*sparkMul:n)};
function standHint(id,msg){const t=performance.now();if(t-(STAND.hintT[id]||-1e9)<6000)return;STAND.hintT[id]=t;tag(msg)}
/* locks */
const _fireOrb=fireOrb;fireOrb=function(lvl){
 const raw=T<BUF.warm?'warm':T<BUF.cool?'cool':null;
 if(lvl>=1&&raw){const need=raw==='warm'?'beam':'splash';if(!standHas(need)){standHint(need,(raw==='warm'?'Warm Beam':'Frost Splash')+' is at the Spark Stand. A normal orb for now.');const w=BUF.warm,c=BUF.cool;BUF.warm=BUF.cool=0;try{return _fireOrb(lvl)}finally{BUF.warm=w;BUF.cool=c}}}
 return _fireOrb(lvl)};
const _chainPoints=chainPoints;chainPoints=function(){const p=_chainPoints();if(!standHas('chain')){if(p.length>=2)standHint('chain','Spark Chain is at the Spark Stand. A normal orb for now.');return[]}return p};
const _powerPress=powerPress;powerPress=function(){
 if(S.loc!=='village'||S.menu||S.sit)return;const v=SP.v,sw=ABILITIES.swarm.cost,au=ABILITIES.aurora.cost;
 if(v>=au&&!standHas('aurora')){if(standHas('swarm')){wake();return swarm()}standHint('aurora','Aurora Burst is at the Spark Stand');return}
 if(v>=sw&&v<au&&!standHas('swarm')){standHint('swarm','Lantern Swarm is at the Spark Stand');return}
 return _powerPress()};
/* buying */
function standBuy(id){const it=STAND_UNLOCKS.concat(STAND_UPGRADES).find(i=>i.id===id);if(!it||standHas(id))return;
if(it.need&&!standHas(it.need)){tag('Unlock '+STAND_UNLOCKS.find(i=>i.id===it.need).n+' first');return}
if(SV.dust<it.c){tag('Need '+(it.c-SV.dust)+' more stardust');return}
SV.dust-=it.c;STAND.own.push(id);stat();standSave();standApply();standRender();
setPose('cheerUp',1.4);flash('happy',1.8);kick(.6);hopSmall();spawnBurst('star',new THREE.Vector3(S.x,.9,S.z),0xFFD36A,{n:14,size:.3});sfx.star();tag((it.id[0]==='u'?'Upgrade: ':'Unlocked: ')+it.n);
if(typeof advRender==='function')advRender()}
function standRender(){const el=$('#stBody');if(!el)return;
const row=(it,up)=>{const own=standHas(it.id),lock=it.need&&!standHas(it.need);return '<div class="stR"><div><b>'+it.n+'</b><small>'+it.how+(lock?' · needs '+STAND_UNLOCKS.find(i=>i.id===it.need).n:'')+'</small></div>'+(own?'<span class="stOk">Owned</span>':'<button type="button" class="b stBuy" data-i="'+it.id+'"'+(lock||SV.dust<it.c?' aria-disabled="true"':'')+'>'+it.c+'</button>')+'</div>'};
el.innerHTML='<div class="advHd">Spark Stand · Stardust '+SV.dust+'</div><h3>Big moves</h3>'+STAND_UNLOCKS.map(i=>row(i)).join('')+'<h3>Upgrades</h3>'+STAND_UPGRADES.map(i=>row(i,1)).join('')+'<div class="note">Pop, Clap, Cool, Warm, Hold, Orb, Dash and Brace are always yours.</div>';
el.querySelectorAll('.stBuy').forEach(b=>b.onclick=()=>standBuy(b.dataset.i))}
$('#stn').addEventListener('toggle',()=>{if($('#stn').open)standRender()});
$('#dUnl').onclick=()=>{STAND.own=STAND_UNLOCKS.concat(STAND_UPGRADES).map(i=>i.id);standSave();standApply();standRender();tag('Debug: everything unlocked')};
$('#dUnR').onclick=()=>{STAND.own=[];standSave();standApply();standRender();tag('Debug: stand reset')};
standApply();standRender();
