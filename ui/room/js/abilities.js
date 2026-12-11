/* ================= A1: abilities data and the single calm entry point ================= */
/* Every verb is a row. The runner code still lives in creatures.js; new abilities add a row here first. */
const ABILITIES={
 pop:  {id:'pop',  name:'Pop',  input:'tap',          range:'touch', calm:1, weakBonus:1, charge:0, cd:0, element:null,   fx:'sparkle'},
 clap: {id:'clap', name:'Clap', input:'button or C',  range:2.6,    calm:1, weakBonus:1, charge:0, cd:0, element:null,   fx:'sparkle'},
 cool: {id:'cool', name:'Cool', input:'button',       range:1.3,    calm:0, weakBonus:0, charge:0, cd:0, element:'ice',  fx:'snow',   buff:{key:'cool',secs:30,vs:'ember'}},
 warm: {id:'warm', name:'Warm', input:'button',       range:0,      calm:0, weakBonus:0, charge:0, cd:0, element:'fire', fx:'sparkle',buff:{key:'warm',secs:30,vs:'frost'}},
 hold: {id:'hold', name:'Hold', input:'press and hold',range:2.3,   calm:1, weakBonus:0, charge:0, cd:0, element:null,   fx:'sparkle',perSecond:1}
};
const TS={v:1,target:1};   /* global time scale: slow-motion moments change it, everything else just runs */
/* Tiny event bus so hit-stop, text, sound, journal and future abilities react in one place. */
const COMBAT={h:{},on(e,f){(this.h[e]||(this.h[e]=[])).push(f)},emit(e,d){(this.h[e]||[]).forEach(f=>f(d))}};
/* The ONE way anything adds calm to a creature. Later abilities (orb, beam, chain) call this too. */
function applyCalm(c,n,o={}){if(!c||c.state!=='active')return;addCalm(c,n,o);COMBAT.emit('calm',{c,n,verb:o.verb||null,weak:!!o.weak,soft:!!o.soft})}
