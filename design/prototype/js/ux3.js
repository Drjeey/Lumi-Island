/* ================= Final usability pass (ux3) =================
   Small fixes found while walking the whole experience as a first-time visitor:
   - the Frozen Village is on the World Map (it used to be reachable only from a bottom-bar button), and its
     button no longer says just "Village", which was easy to mistake for Stilt Village
   - hovering anything tappable on a desktop shows a pointer cursor and its name as a tooltip
   - the short toast messages always sit above the corner buttons so they are never cut off */
{const css=document.createElement('style');css.textContent='#tag{z-index:9}';document.head.appendChild(css)}
/* Frozen Village on the map */
if(typeof WM_DEF!=='undefined'){WM_DEF.push({id:'village',n:'Frozen Village',d:'A snowy village with a winter festival, a frost king and cosy lanterns.',c:'#7FB8FF',e:'❄️',go:()=>travel('village')});
 WM_FEAT.village={t:'Seasonal looks and festival fun',f:'Tap the glowing things in the snow. The Home button brings you back.'};
 const _wmwU=wmWhere;wmWhere=function(){return S.loc==='village'?'village':_wmwU()}}
{let was='';const _s=santaStep;santaStep=function(dt){_s(dt);if(S.loc!==was){was=S.loc;if(was==='village'){wmSeen('village');if(!SV.wm.vh){SV.wm.vh=1;save();setTimeout(()=>{if(S.loc==='village')tag('The buttons on the right are moves Lumi can do. Home brings you back.')},RM?900:2600)}}}}}
/* clearer name for the festival button on narrow screens */
{const _f=festUI;festUI=function(){_f();const b=$('#bFest');if(b&&b.textContent==='Village'){b.textContent='❄ Frozen';b.setAttribute('aria-label','Go to the Frozen Village')}else if(b){b.removeAttribute('aria-label')}}}
/* desktop hover: pointer cursor and a name on anything you can tap */
{const _r=new THREE.Vector3();let last=0,cur='';
 cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons)return;const n=performance.now();if(n-last<60)return;last=n;
  let nm='';if(!S.menu&&S.loc!=='bridge'){const r=cv.getBoundingClientRect();let bd=1e9;try{fTargets().forEach(t=>{_r.copy(t.p).project(cam);if(_r.z>1)return;const d=Math.hypot((_r.x+1)/2*r.width+r.left-e.clientX,(1-_r.y)/2*r.height+r.top-e.clientY);let rad=50;if(t.sz)rad=Math.max(50,t.sz/(2*cam.position.distanceTo(t.p)*Math.tan(16*PI/180))*r.height);if(d<rad&&d<bd){bd=d;nm=t.nm||'Tap'}})}catch(x){}}
  if(nm!==cur){cur=nm;cv.style.cursor=nm?'pointer':'';cv.title=nm}});
 cv.addEventListener('pointerleave',()=>{cur='';cv.style.cursor='';cv.title=''})}
festUI();try{reframe()}catch(e){}window.ux3Debug={};
