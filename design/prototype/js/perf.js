/* ================= P2: adaptive sharpness (keeps the frame rate smooth on weaker phones and laptops) =================
   Measured: the scene is about 250 to 340 draw calls on the home island and in the village (almost all of it
   the island's many small props), and a Santa fight adds only about 10 more. Merging props is risky because
   many of them animate, so instead the game watches its own frame time and, if it stays slow for a few
   seconds, steps the canvas resolution down (100 percent, then about 80, 65 and 50 percent of the device
   pixel ratio). It only ever steps down during a session, so it cannot flip back and forth.
   Nothing about play changes; the picture is just a little softer on slow devices. */
const PF={base:renderer.getPixelRatio(),lv:0,ema:16.7,last:0,slow:0,cool:0,steps:[1,.8,.65,.5]};
PF.min=Math.min(PF.base,.75);
function pfApply(){const r=Math.max(PF.min,PF.base*PF.steps[PF.lv]);renderer.setPixelRatio(r);resize()}
function pfTick(now){requestAnimationFrame(pfTick);const dt=now-PF.last;PF.last=now;
 if(dt<=0||dt>120||document.hidden){PF.slow=0;return}
 PF.ema=PF.ema*.94+dt*.06;
 if(now<PF.cool)return;
 if(PF.ema>24){PF.slow+=dt;if(PF.slow>2500&&PF.lv<PF.steps.length-1&&PF.base*PF.steps[PF.lv+1]>=PF.min-.001){PF.lv++;pfApply();PF.slow=0;PF.ema=16.7;PF.cool=now+4000}}
 else PF.slow=0}
requestAnimationFrame(pfTick);
window.perfDebug={state:()=>({level:PF.lv,ratio:renderer.getPixelRatio(),ema:+PF.ema.toFixed(1),calls:renderer.info.render.calls,tris:renderer.info.render.triangles}),force:n=>{PF.lv=Math.max(0,Math.min(PF.steps.length-1,n));pfApply()}};
