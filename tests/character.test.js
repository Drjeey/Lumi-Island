const test=require('node:test'), assert=require('node:assert/strict');
const {POSES,createCharacterBehavior}=require('../ui/lumi-character.js');
const {createLumiState}=require('../ui/lumi-state.js');
const {intersectHitRects,transitionHitBounds}=require('../ui/lumi-hit-geometry.js');
test('all core emotions have finite independent facial controls',()=>{
    const names=['happy','excited','curious','sleepy','relaxed','surprised','shocked','confused','sad','disappointed','frustrated','shy','embarrassed','proud','confident','affectionate','playful','mischievous'];
    for(const name of names){assert.equal(POSES[name].length,10);assert(POSES[name].slice(0,9).every(Number.isFinite));}
});
test('quiet sleep sequence wakes on attention; hidden or busy suppresses idle',()=>{
    let time=0,allowed=true; const shown=[];
    const behavior=createCharacterBehavior({now:()=>time,random:()=>0,allowed:()=>allowed,personality:()=> 'calm',react:n=>shown.push(n)});
    time=151000; behavior.tick();assert.equal(shown.at(-1),'sleepy');
    time=181000;behavior.tick();assert.equal(shown.at(-1),'sleeping');
    time=230000;behavior.tick();assert.equal(shown.at(-1),'dreaming');
    assert(behavior.attention());assert.equal(shown.at(-1),'waking');assert.equal(behavior.snapshot().sleepStage,0);
    allowed=false;time=999999;const count=shown.length;behavior.tick();assert.equal(shown.length,count);
});
test('urgent listening cancels idle reactions and bounded queue never leaks them',()=>{
    const timers=new Map();let sequence=0;const shown=[];
    const state=createLumiState({apply:n=>shown.push(n),now:()=>10000,setTimer:fn=>{timers.set(++sequence,fn);return sequence;},clearTimer:id=>timers.delete(id)});
    state.react('stretch');state.react('curious');state.setActivity('listening');
    assert.equal(state.snapshot().shown,'listening');assert.deepEqual(state.snapshot().queued,[]);
    state.setActivity(null);assert.equal(state.snapshot().shown,'idle');
});
test('new chat activity interrupts waking without replaying it later',()=>{
    const state=createLumiState({apply:()=>{},setTimer:()=>1,clearTimer:()=>{}});
    state.react('waking');state.setActivity('replying');
    assert.equal(state.snapshot().shown,'replying');assert.equal(state.snapshot().reaction,null);
});
test('resize hit area stays within both endpoints and disappears for disjoint positions',()=>{
    const a={x:240,y:10,w:120,h:34},b={x:26,y:10,w:548,h:104};
    assert.deepEqual(intersectHitRects(a,b),a);
    assert.deepEqual(intersectHitRects(b,a),a);
    const disjoint=intersectHitRects({x:270,y:60,w:60,h:50},{x:270,y:150,w:60,h:50});
    assert.equal(disjoint.h,0);
});
test('shared paint fits the full spring undershoot, then restores the settled rectangle',()=>{
    global.getComputedStyle=()=>({getPropertyValue:()=>'.08'});
    const live={left:133,top:10,width:334,height:69,bottom:79};
    const transition=(property,a,b)=>({transitionProperty:property,effect:{getKeyframes:()=>[{[property]:a+'px'},{[property]:b+'px'}]}});
    const el={getBoundingClientRect:()=>live,getAnimations:()=>[transition('width',548,120),transition('height',104,34)]};
    const result=transitionHitBounds(el);
    for(let i=0;i<=116;i++){
        const t=-.08+i*.01,w=548+(120-548)*t,h=104+(34-104)*t;
        const left=300-w/2;
        assert(result.inner.x>=left-1e-6);
        assert(result.inner.x+result.inner.w<=left+w+1e-6);
        assert(result.inner.y+result.inner.h<=10+h+1e-6);
    }
    el.getAnimations=()=>[];
    assert.deepEqual(transitionHitBounds(el).inner,{x:133,y:10,w:334,h:69});
    delete global.getComputedStyle;
});
