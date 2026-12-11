/* ================= A9: sound pass and small polish =================
   Sound is still off by default (every cue goes through tone(), which stays silent until the player turns
   Sound on). Each ability and moment now has its own short synthesised cue instead of sharing star/plink/bell.
   Also: the Power button no longer promises a move that is locked at the Spark Stand. */
Object.assign(sfx,{
 charge:l=>{const f=[520,720,980][Math.min(2,Math.max(0,l))];tone(f*.8,f*1.15,.16,'sine',.045);tone(f*1.5,f*1.7,.12,'triangle',.02,.05)},
 dodge:()=>tone(620,240,.14,'triangle',.05),
 counter:()=>{tone(1175,1568,.14,'triangle',.05);tone(1760,1760,.35,'sine',.03,.08)},
 boing:()=>{tone(150,70,.28,'sine',.11);tone(280,640,.18,'triangle',.05,.02)},
 splash:()=>[0,.07,.15].forEach((a,i)=>tone(480+i*130,820+i*140,.09,'sine',.045,a)),
 beam:()=>{tone(330,520,1,'triangle',.045);tone(495,780,.9,'sine',.02,.06)},
 chain:()=>[0,.07,.14].forEach((a,i)=>tone(988+i*220,1320+i*260,.1,'triangle',.05,a)),
 swarm:()=>[523,659,784,988].forEach((f,i)=>tone(f,f*.995,.7,'sine',.035,i*.12)),
 aurora:()=>{[523,784,1047,1568,2093].forEach((f,i)=>tone(f*.98,f,1.1,'sine',.035,i*.1));tone(131,131,1.4,'sine',.06)},
 door:()=>{tone(392,392,.5,'triangle',.04);tone(784,784,.7,'sine',.03,.12)},
 guard:()=>{tone(220,330,.35,'sawtooth',.02);tone(277,415,.35,'sine',.03)},
 creak:()=>tone(180,120,.18,'sawtooth',.015)});
COMBAT.on('dodge',()=>sfx.dodge());
COMBAT.on('counter',()=>sfx.counter());
COMBAT.on('boing',()=>sfx.boing());
COMBAT.on('splash',()=>sfx.splash());
COMBAT.on('chain',()=>sfx.chain());
COMBAT.on('swarm',()=>sfx.swarm());
COMBAT.on('aurora',()=>sfx.aurora());
COMBAT.on('sphase',d=>d.n===2?sfx.guard():sfx.note());
const _warmBeamA=warmBeam;warmBeam=function(){const r=_warmBeamA.apply(this,arguments);sfx.beam();return r};
/* Power button label follows what is actually unlocked */
const _sparkUIA=sparkUI;sparkUI=function(){_sparkUIA();const b=$('#vPower');if(!b)return;const p=Math.round(SP.v),au=p>=ABILITIES.aurora.cost&&standHas('aurora'),sw=p>=ABILITIES.swarm.cost&&standHas('swarm');
 const ready=au?2:sw?1:0;b.dataset.ready=ready;b.textContent=ready===2?'Aurora!':ready===1?'Swarm':'Power';
 b.setAttribute('aria-label','Power: '+p+' of 100 Spark. '+(ready===2?'Aurora Burst ready (Q)':ready===1?'Lantern Swarm ready (Q)':p>=ABILITIES.swarm.cost?'Full, but the move is locked: see the Spark Stand':'Fill it by dodging, countering and combos'))};
sparkUI();
