/* ================= P1 fix: gentle idle hint in the Frost King fight =================
   If nothing changes for 10 seconds, the current step is said again, with a bit more help. It repeats every 14 s,
   and never costs anything: the fight has no fail state. */
const KH={sig:'',t:0,next:0};
const KH_TXT=['','Pop an icicle by tapping it, before it lands','Tap the Warm button (or calm a frost wisp), then tap a glowing crystal','Press and hold on the King until he warms up'];
const _kuKh=kingUpdate;kingUpdate=function(dt){_kuKh(dt);
 if(!KING.active||KING.cine||KING.advancing){KH.t=0;KH.sig='';return}
 const sig=KING.phase+'|'+KING.p1+'|'+KING.p2+'|'+KING.p3;
 if(sig!==KH.sig){KH.sig=sig;KH.t=0;return}
 KH.t+=dt;if(KH.t>10&&T>KH.next){KH.next=T+14;if(KH_TXT[KING.phase])tag(KH_TXT[KING.phase])}};
