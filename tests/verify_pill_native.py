"""Lumi in the pill: does it cover anything, in any state? Needs the window started by run_character.py."""
import sys, time, json
from verify_character_native import evaluate
for _ in range(8):
    try:
        if evaluate('typeof pillShape==="function" && pageReady && !!api()'): break
    except RuntimeError: pass
    time.sleep(1)
evaluate(r"""(()=>{toast=null;notice=null;statusActive=false;currentRun=null;focusRunning=false;window.R=null;window.w=ms=>new Promise(r=>setTimeout(r,ms));
const seen=e=>{for(let n=e;n&&n!==document.body;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false}return true};
window.rect=r=>[r.left,r.top,r.right,r.bottom].map(v=>Math.round(v*10)/10);
window.lumiBox=()=>{let u=null;for(const e of dom.lumi.querySelectorAll('path,rect,circle,ellipse,i,span,#lumi-body,button')){if(e.closest('defs')||e.id==='mic-btn'||e.closest('#mic-btn'))continue;if(!seen(e))continue;const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;
 if(!u)u={left:r.left,top:r.top,right:r.right,bottom:r.bottom};else{u.left=Math.min(u.left,r.left);u.top=Math.min(u.top,r.top);u.right=Math.max(u.right,r.right);u.bottom=Math.max(u.bottom,r.bottom)}}return u};
window.things=()=>{const out=[];for(const root of [dom.island,dom.card,dom.bubble,$('island-mini')]){if(!seen(root)||(root===$('island-mini')&&!root.classList.contains('shown')))continue;const t=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=t.nextNode()){if(!n.data.trim()||!seen(n.parentElement)||n.parentElement.closest('.sr-only'))continue;const g=document.createRange();g.selectNodeContents(n);const r=g.getBoundingClientRect();if(r.width)out.push([n.data.trim().slice(0,24),r])}
 for(const e of root.querySelectorAll('svg.icon,img,.art,.gauge,.eq,.wave,button,input,.head-lumi,.nt-badge'))if(seen(e)){const r=e.getBoundingClientRect();if(r.width)out.push([e.id||e.className.baseVal||e.className||e.tagName,r])}}return out};
window.check=()=>{const l=lumiBox();if(!l)return {lumi:null};const s=getComputedStyle(dom.lumi);if(s.visibility==='hidden')return {lumi:'hidden'};const c=things().filter(([,r])=>r.left<l.right-.5&&r.right>l.left+.5&&r.top<l.bottom-.5&&r.bottom>l.top+.5).map(([n,r])=>[n,rect(r)]);const i=dom.island.getBoundingClientRect();return {lumi:rect(l),island:rect(i),covers:c,out:[i.left-l.left,i.top-l.top,l.right-i.right,l.bottom-i.bottom].map(v=>Math.max(0,Math.round(v*10)/10))}};
window.run=f=>{R=null;f().then(v=>R=JSON.stringify(v),e=>R='ERR '+e.stack)};return true})()""")
def go(name, js, wait=200):
    evaluate('run(async()=>{'+js+'});true')
    for _ in range(wait):
        r = evaluate('R')
        if r: print(name, r[:3500], flush=True); return
        time.sleep(.1)
    print(name, 'TIMEOUT')
go('compact', r"""hideCard();hideBubble();previewing=true;currentRun=null;media={active:false};agents={sessions:[]};applyPrefs({lumi_layout:'pill',motion:'full',skin:'hologram',accessory:'bow',outfits:true});const o={};
const base=()=>{statusActive=false;notice=null;toast=null;focusRunning=false;media={active:false};agents={sessions:[]};upcoming=[];deadlineList=[];currentRun=null};
const S={status:()=>{statusActive=true;setStatus('listening','i-mic','Listening')},stop:()=>{statusActive=true;currentRun='t';setStatus('working','i-spin','Checking your notes')},toast:()=>{toast={kind:'toast'};dom.toastText.textContent='Copied to the clipboard'},volume:()=>{toast={kind:'volume'}},battery:()=>{power={level:80,plugged:true};$('bt-text').textContent='Charging';$('bt-level').textContent='80%';toast={kind:'battery'}},notice:()=>{notice={app:'Mail',title:'x'};$('nt-app').textContent='Mail';$('nt-title').textContent='A new message has arrived';$('nt-badge').textContent='M'},focus:()=>{focusRunning=true},media:()=>{media={active:true,playing:true,title:'A long song title here',artist:'x',art:''};renderMedia()},due:()=>{const d=new Date(Date.now()+2*864e5);deadlineList=[{title:'Biology essay',date:d.toISOString().slice(0,10)}]},agent:()=>{agents={running:1,sessions:[{id:'a',status:'running',agent:'claude',agent_name:'Claude Code',current:'x',nodes:[]}]}},both:()=>{focusRunning=true;media={active:true,playing:true,title:'Song',artist:'x',art:''}}};
for(const k in S)for(const near of [false,true]){base();S[k]();pillNear=near;renderCompact();syncProps();await w(480);const c=check();o[k+(near?'+hover':'')]=[c.covers,c.out]}
base();renderCompact();syncProps();pillNear=false;return o""")
go('skins', r"""const o={};for(const s of Object.keys(LUMI_SKIN_ART).concat('classic')){setSkin(s);await w(120);const c=check();o[s]=[c.lumi,c.out]}setSkin('hologram');return o""")
go('text', r"""const o={};overIsland=true;showBubble('Your next reminder is at 4:00. You have time.',0);await w(500);o.bubble=check();hideBubble();showCard({html:'Take a five minute break?',primary:'Yes',secondary:'Not now'});await w(500);o.card=check();hideCard();return o""")
# Each panel: opening, settled (the pointer keeps it open), and closing, looked at on every frame
go('panels', r"""const o={};agents={running:1,sessions:[{id:'a',status:'running',agent:'claude',agent_name:'Claude Code',title:'Fix the sheet',current:'Reading',nodes:[]}]};
const watch=async ms=>{const hit={},end=performance.now()+ms;let n=0;while(performance.now()<end){await new Promise(requestAnimationFrame);n++;if(+getComputedStyle(dom.lumi).opacity<.05)continue;for(const [k] of check().covers||[])hit[k]=(hit[k]||0)+1}return [n,hit]};
for(const s of ['chat','agents','permission','command','dashboard','music','notes','focus','menu','tools','controls']){overIsland=true;updatePointer();if(s==='command')openCommandBar([]);else setIslandState(s);const open=await watch(500),c=check();overIsland=false;const at=state;setIslandState('idle');o[s]={at,open,settled:c.covers||c.lumi,close:await watch(500)}}agents={sessions:[]};return o""")
go('moves', r"""const o={};renderCompact();await w(400);const clip=getComputedStyle(dom.lumi).clipPath;for(const s of ['elf','party','bunny','hologram']){setSkin(s);await w(150);o[s]=check().out}lumiState.react('twirl',true);await w(300);o.clip=clip;lumiState.reset();
agents={running:1,sessions:[{id:'a',status:'running',agent:'claude',agent_name:'Claude Code',current:'x',nodes:[]}]};renderCompact();await w(500);const t=dom.agentCurrent;o.agent=[rect(dom.island.getBoundingClientRect()),t.scrollWidth<=t.clientWidth];agents.sessions[0].agent='codex';renderCompact();o.codex=t.scrollWidth<=t.clientWidth;agents={sessions:[]};showSnack('cake');o.snackClip=getComputedStyle(dom.lumi).clipPath;showSnack('');applyPrefs({lumi_layout:'under'});await w(300);o.under=[getComputedStyle(dom.lumi).clipPath,rect(dom.lumi.getBoundingClientRect())];return o""")
