/* ================= U1: mobile layout helpers =================
   - keeps --dockH in step with the bottom dock so floating buttons ("Use here", Frost King) sit just above it
   - shortens "Frozen Village" to "Village" on narrow screens so it is not cut off */
(function(){const dock=$('#dock');const setH=()=>document.documentElement.style.setProperty('--dockH',Math.round(dock.getBoundingClientRect().height)+'px');
 new ResizeObserver(setH).observe(dock);setH();
 const _fu=festUI;festUI=function(){_fu();const b=$('#bFest');if(innerWidth<=560&&b.textContent==='Frozen Village')b.textContent='Village'};
 let w=innerWidth<=560;addEventListener('resize',()=>{const n=innerWidth<=560;if(n!==w){w=n;festUI()}});festUI()})();

/* the Menu closes with the x, the Close button, Escape, or a tap outside it */
$('#mX').onclick=()=>menu(false);$('#menu').addEventListener('click',e=>{if(e.target===$('#menu'))menu(false)});
const _menuU=menu;menu=function(v){_menuU(v);document.body.classList.toggle('menuOpen',!!v)};
