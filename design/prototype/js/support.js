/* ================= Support note =================
   Every 2 minutes of on-screen play a small card asks whether the player would like to support the maker by
   mobile money. It only shows numbers (with a Copy button): no payment happens in the page. It waits for a calm
   moment, so it never lands on a focus timer, the tour, a fight, a flight, a menu or another card. */
const SUP_EVERY=120;
const SUP_NUMS=[['Kenya','from 50 KES','+254707582239'],['Uganda','from 3,000 UGX','+256752634420']];
{const css=document.createElement('style');css.textContent='#supD{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:14;width:min(380px,calc(100% - 24px));max-height:calc(100% - 110px);overflow:auto;background:#fff;border-radius:20px;box-shadow:0 10px 34px rgba(60,30,80,.34);padding:14px 16px 12px;color:#3d3431;font-size:14px;line-height:1.35}#supD[hidden]{display:none}#supD h3{margin:0 0 4px;font-size:17px}#supD p{margin:0 0 8px}#supD .supN{display:flex;align-items:center;gap:8px;background:#FFF1E9;border-radius:14px;padding:8px 8px 8px 12px;margin-bottom:8px}#supD .supN div{flex:1;min-width:0}#supD .supN b{display:block;font-size:16px;user-select:all;-webkit-user-select:all}#supD .supN small{color:#7a6c66}#supD .supR{display:flex;justify-content:flex-end}@media (orientation:landscape) and (max-height:500px){#supD{left:auto;right:12px;bottom:8px;transform:none;max-height:calc(100% - 16px)}}';document.head.appendChild(css)}
const supEl=document.createElement('div');supEl.id='supD';supEl.hidden=true;supEl.setAttribute('role','dialog');supEl.setAttribute('aria-label','Support the maker');
supEl.innerHTML='<h3>\u{1F49B} Enjoying Lumi?</h3><p>Would you like to support me? Send any amount you can by mobile money.</p>'+SUP_NUMS.map(([c,a,n])=>'<div class="supN"><div><small>'+c+' · '+a+'</small><b>'+n+'</b></div><button type="button" class="b" data-n="'+n+'" aria-label="Copy the '+c+' number">Copy</button></div>').join('')+'<div class="supR"><button type="button" class="b" id="supX">Maybe later</button></div>';
document.body.appendChild(supEl);
let supT=0;
const supShow=()=>{supEl.hidden=false};
function supHide(){if(supEl.hidden)return;supEl.hidden=true;supT=0;try{cv.focus({preventScroll:true})}catch(e){}}
$('#supX').onclick=supHide;
supEl.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{const done=ok=>{b.textContent=ok?'Copied':'Hold number';setTimeout(()=>{b.textContent='Copy'},2500)};
 try{navigator.clipboard.writeText(b.dataset.n).then(()=>done(true),()=>done(false))}catch(e){done(false)}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!supEl.hidden){supHide();if(S.menu)menu(false);e.stopImmediatePropagation();e.preventDefault()}},true);
/* is anything going on that the note should not interrupt? */
const supBusy=()=>S.menu||!wmEl.hidden||S.sit||(FS&&(FS.mode==='focus'||FS.mode==='break'))||(typeof KING!=='undefined'&&(KING.active||KING.cine))||(typeof SAN!=='undefined'&&SAN.active)||(typeof TOUR!=='undefined'&&TOUR.on)||(typeof FLY!=='undefined'&&FLY.on)||S.loc==='bridge'||(typeof uxEl!=='undefined'&&!uxEl.hidden)||(typeof avEl!=='undefined'&&!avEl.hidden)||!wgEl.hidden||document.body.classList.contains('dlgOpen');
setInterval(()=>{if(document.hidden||!supEl.hidden)return;if(++supT>=SUP_EVERY&&!supBusy())supShow()},1000);
window.supportDebug={show:supShow,hide:supHide,set:s=>{supT=s},busy:()=>!!supBusy()};
