/* ================= Advent calendar + daily / weekly quests (X1) =================
   Gentle by design: no timers that punish, missed doors can still be opened, nothing expires except
   the day's quest list (which simply changes). Progress is counted from COMBAT events and by watching
   festival totals, so no existing festival code had to change. */
const ADV={force:0,off:0,seen:null};
ADV.now=()=>{const d=new Date();d.setDate(d.getDate()+ADV.off);return d};
ADV.isDec=()=>ADV.force||ADV.now().getMonth()===11;
ADV.day=()=>{const d=ADV.now();return d.getMonth()===11?Math.min(24,d.getDate()):ADV.force?Math.min(24,1+Math.max(0,ADV.off)):0};
ADV.key=()=>{const d=ADV.now();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
ADV.wkey=()=>{const d=ADV.now();d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const ADV_REWARD=d=>d===24?20:d%6===0?8:2;
/* the pool: ev is the counter name, n the amount; a day gets 3 different ones */
const DAILY_POOL=[
{id:'settle',ev:'settled',n:2,t:'Settle 2 creatures',h:'Calm them with orbs, claps and warmth'},
{id:'calm',ev:'calm',n:8,t:'Calm creatures 8 times',h:'Any verb counts'},
{id:'dodge',ev:'dodge',n:2,t:'Dodge 2 rushes',h:'Dash or roll as a rush lands'},
{id:'counter',ev:'counter',n:1,t:'Counter 1 rush',h:'Hold Brace as it arrives'},
{id:'boing',ev:'boing',need:'boing',n:2,t:'Land 2 Boing waves',h:'Clap right after a dash'},
{id:'chain',ev:'chain',need:'chain',n:1,t:'Spark Chain 1 group',h:'Fire a small orb with 2+ creatures near'},
{id:'star',ev:'star',n:3,t:'Catch 3 falling stars',h:'Tap stars over the pond'},
{id:'gift',ev:'gift',n:1,t:'Find a present',h:'Look for faint sparkles'},
{id:'orn',ev:'orn',n:3,t:'Hang 3 ornaments',h:'Tap falling ornaments by the tree'},
{id:'wrap',ev:'wrap',n:5,t:'Wrap 5 presents in the Workshop',h:'Tap the cottage in the village'},
{id:'wood',ev:'wood',n:2,t:'Find 2 Winter Wood secrets',h:'The snowy grove on the east of the home island'},
{id:'window',ev:'window',n:1,t:'Relight a window',h:'Tap a dim window in the village'},
{id:'book',ev:'book',n:1,t:'Read a novel in the Book World',h:'Tap the glowing storybook on the home island'},
{id:'concert',ev:'concert',n:1,t:'Join the concert in Music World',h:'Tap the glowing speaker on the home island'}];
const ADV_WEEK={ev:'settled',n:10,t:'Settle 10 creatures this week',reward:15};
function advHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function advPick(key){const allow=DAILY_POOL.map((q,i)=>i).filter(i=>!DAILY_POOL[i].need||standHas(DAILY_POOL[i].need));let h=advHash(key);const ids=[];while(ids.length<3){h=(Math.imul(h,1664525)+1013904223)>>>0;const i=allow[(h>>>8)%allow.length];if(!ids.includes(i))ids.push(i)}return ids}
/* state, restored from the raw save (loadDB only keeps the keys it knows) */
(function(){const raw=RAW_SAVE;
SV.adv=Array.from({length:24},(_,i)=>raw.adv&&raw.adv[i]?1:0);
const d=raw.daily||{},w=raw.weekly||{};
SV.daily={ids:Array.isArray(d.ids)&&d.ids.length===3&&d.ids.every(i=>Number.isInteger(i)&&i>=0&&i<DAILY_POOL.length)?d.ids:null,k:typeof d.k==='string'?d.k:'',p:[0,1,2].map(i=>Math.max(0,Math.floor(+(d.p&&d.p[i])||0))),done:[0,1,2].map(i=>d.done&&d.done[i]?1:0),bonus:d.bonus?1:0};
SV.weekly={k:typeof w.k==='string'?w.k:'',n:Math.max(0,Math.floor(+w.n||0)),done:w.done?1:0}})();
function advRoll(){const k=ADV.key(),wk=ADV.wkey();let ch=false;
if(SV.daily.k!==k){SV.daily={k,ids:advPick(k),p:[0,0,0],done:[0,0,0],bonus:0};ch=true}
if(!SV.daily.ids){SV.daily.ids=advPick(k);ch=true}
if(SV.weekly.k!==wk){SV.weekly={k:wk,n:0,done:0};ch=true}
if(ch)save()}
const advToday=()=>(SV.daily.ids||advPick(SV.daily.k)).map(i=>DAILY_POOL[i]);
/* count something that happened */
function advBump(ev,n=1){advRoll();let ch=false;
advToday().forEach((q,i)=>{if(q.ev!==ev||SV.daily.done[i])return;SV.daily.p[i]=Math.min(q.n,SV.daily.p[i]+n);ch=true;
if(SV.daily.p[i]>=q.n){SV.daily.done[i]=1;award(3);tag('Daily done: '+q.t+' (+3 stardust)');sfx.star();
if(SV.daily.done.every(Boolean)&&!SV.daily.bonus){SV.daily.bonus=1;award(3);setTimeout(()=>tag('All three dailies done! +3 bonus stardust'),1900)}}});
if(ev===ADV_WEEK.ev&&!SV.weekly.done){SV.weekly.n=Math.min(ADV_WEEK.n,SV.weekly.n+n);ch=true;
if(SV.weekly.n>=ADV_WEEK.n){SV.weekly.done=1;award(ADV_WEEK.reward);setTimeout(()=>tag('Weekly goal done! +'+ADV_WEEK.reward+' stardust'),1200);sfx.bell()}}
if(ch){save();advRender()}}
['settled','calm','dodge','counter','boing','chain'].forEach(e=>COMBAT.on(e,()=>advBump(e)));
/* festival totals are watched rather than hooked: the deltas become events */
const advSnap=()=>({star:SV.caught,gift:SV.q.gifts.reduce((a,b)=>a+b,0),orn:SV.q.orn,window:SV.q.windows.reduce((a,b)=>a+b,0)});
let advPrev=advSnap(),advT=0;
function advStep(){if(T<advT)return;advT=T+.5;const s=advSnap();for(const k in s){const d=s[k]-advPrev[k];if(d>0)advBump(k,d)}advPrev=s;
if(ADV.seen!==ADV.key()){ADV.seen=ADV.key();advRender()}}
/* open a door */
function advOpen(i){if(!ADV.isDec()||i+1>ADV.day()||SV.adv[i])return false;SV.adv[i]=1;const r=ADV_REWARD(i+1);award(r);
setPose('cheerUp',1.3);flash('happy',1.6);kick(.5);hopSmall();spawnBurst('star',new THREE.Vector3(S.x,.9,S.z),0xFFD36A,{n:14,size:.3});sfx.door();
tag('Door '+(i+1)+' opened: +'+r+' stardust'+((i+1)%6===0?' (special day!)':''));save();advRender();return true}
/* UI */
function advRender(){advRoll();const dec=ADV.isDec(),day=ADV.day(),el=$('#advBody');if(!el)return;
const open=SV.adv.reduce((a,b)=>a+b,0),todayReady=dec&&day>0&&!SV.adv[day-1];
$('#advDot').hidden=!todayReady;
let h='';
if(dec){h+='<div class="advHd">Advent calendar · '+open+'/24 opened'+(day<24?' · today is door '+day:'')+'</div><div class="advGrid">';
for(let i=0;i<24;i++){const o=SV.adv[i],can=!o&&i+1<=day,st=o?'open':can?(i+1===day?'today':'ready'):'locked';
h+='<button type="button" class="advD '+st+'" data-d="'+i+'" '+(can?'':'aria-disabled="true"')+' aria-label="Door '+(i+1)+', '+(o?'opened':can?'ready to open, '+ADV_REWARD(i+1)+' stardust':'locked')+'">'+(o?'★':(i+1))+'</button>'}
h+='</div><div class="note">Missed a day? Earlier doors stay open for you. Doors 6, 12, 18 and 24 are special.</div>'}
else h+='<div class="advHd">Advent calendar</div><div class="note">The calendar opens on 1 December. Daily quests below are always on.</div>';
h+='<h3>Today</h3>'+advToday().map((q,i)=>{const dn=SV.daily.done[i],p=SV.daily.p[i];return '<div class="q"><div class="qh"><span>'+q.t+'</span><b>'+(dn?'Done':p+'/'+q.n)+'</b></div><div class="bar"><i style="width:'+(dn?100:p/q.n*100)+'%"></i></div>'+(dn?'':'<small>'+q.h+'</small>')+'</div>'}).join('')+'<div class="note">Each is +3 stardust, +3 more for all three.</div>';
h+='<h3>This week</h3><div class="q"><div class="qh"><span>'+ADV_WEEK.t+'</span><b>'+(SV.weekly.done?'Done':SV.weekly.n+'/'+ADV_WEEK.n)+'</b></div><div class="bar"><i style="width:'+(SV.weekly.n/ADV_WEEK.n*100)+'%"></i></div></div>';
el.innerHTML=h;
el.querySelectorAll('.advD').forEach(b=>b.onclick=()=>{const i=+b.dataset.d;if(!advOpen(i))tag(i+1>day?'Door '+(i+1)+' opens on December '+(i+1):'Already opened')})}
$('#dAdv').onclick=()=>{ADV.force=ADV.force?0:1;$('#dAdv').setAttribute('aria-pressed',String(!!ADV.force));tag('Debug: December '+(ADV.force?'forced on':'off'));advRender()};
$('#dAdvN').onclick=()=>{ADV.off++;tag('Debug: day +'+ADV.off);advRender()};
$('#dAdvR').onclick=()=>{SV.adv=SV.adv.map(()=>0);SV.daily={k:'',ids:null,p:[0,0,0],done:[0,0,0],bonus:0};SV.weekly={k:'',n:0,done:0};ADV.off=0;save();advRender()};
advRender();
