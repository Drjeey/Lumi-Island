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

/* every dialog gets the same corner x (it presses that dialog's own Close button); Help also closes with a tap outside it;
   while any dialog is open the corner buttons are hidden so nothing sits on top of it */
(function(){const MAP=[['#uxHelp','.p','#uxhClose',1],['#dsP','.p','#dsX',0],['#feP','.p','#feX',0],['#brD','.p','#brX',0],['#wsh','.p','#wsClose',0],['#mwPh','.mwPhBox','#mwPhX',0],['#avD','.p','#avDone',0],['#srD','.p','#srX',0],['#wmD','.p','#wmX',0],['#skI','.p','#skIC',0]],els=[$('#menu')];
 MAP.forEach(m=>{const el=$(m[0]);if(!el)return;const box=el.querySelector(m[1]),cl=$(m[2]);if(!box||!cl)return;els.push(el);box.classList.add('xBox');const x=document.createElement('button');x.type='button';x.className='mX';x.setAttribute('aria-label','Close');x.innerHTML='&times;';x.onclick=()=>cl.click();if(m[0]==='#mwPh')box.prepend(x);else{const w=document.createElement('div');w.className='mXw';w.appendChild(x);box.prepend(w)}if(m[3])el.addEventListener('click',e=>{if(e.target===el)cl.click()})});
 const upd=()=>document.body.classList.toggle('dlgOpen',els.some(e=>e&&!e.hidden));const mo=new MutationObserver(upd);els.forEach(e=>e&&mo.observe(e,{attributes:true,attributeFilter:['hidden']}));upd()})();

/* the Menu's own x moves into the same sticky wrapper so it stays visible when the menu scrolls on a short screen */
{const w=document.createElement('div');w.className='mXw';w.appendChild($('#mX'));$('#menu .p').prepend(w)}
