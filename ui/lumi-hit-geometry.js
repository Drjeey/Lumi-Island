/* A shared inner hit area while a native window's visible shape is resizing. */
(function(root) {
    function intersectHitRects(a,b) {
        const x=Math.max(a.x,b.x), y=Math.max(a.y,b.y);
        return {x,y,w:Math.max(0,Math.min(a.x+a.w,b.x+b.w)-x),h:Math.max(0,Math.min(a.y+a.h,b.y+b.h)-y)};
    }
    function transitionHitBounds(el) {
        const live=el.getBoundingClientRect();
        const start={x:live.left,y:live.top,w:live.width,h:live.height}, end={...start};
        // The shared paint must also fit the spring's undershoot on collapse.
        // This bound tracks --spring in island.css, whose largest overshoot is 7%.
        const overshoot=Math.max(0,parseFloat(getComputedStyle(el).getPropertyValue('--spring-overshoot'))||0);
        let bottom=live.bottom;
        let changing=false;
        for(const animation of el.getAnimations()) {
            const property=animation.transitionProperty;
            if(!['width','height','top'].includes(property)) continue;
            const frames=animation.effect.getKeyframes();
            const first=parseFloat(frames[0][property]), last=parseFloat(frames.at(-1)[property]);
            if(!Number.isFinite(first)||!Number.isFinite(last)) continue;
            changing=true;
            if(property==='width') {
                const safe=Math.max(0,Math.min(first,last)-Math.abs(last-first)*overshoot);
                start.w=end.w=safe;
                start.x=end.x=live.left+(live.width-safe)/2;
            } else if(property==='height') {
                start.h=end.h=Math.max(0,Math.min(first,last)-Math.abs(last-first)*overshoot);
                bottom=Math.max(bottom,live.top+Math.max(first,last)+Math.abs(last-first)*overshoot);
            } else {
                start.y=first;end.y=last;
                bottom=Math.max(bottom,Math.max(first,last)+live.height+Math.abs(last-first)*overshoot);
            }
        }
        return {inner:changing?intersectHitRects(start,end):start,
            bottom,changing};
    }
    root.intersectHitRects=intersectHitRects;
    root.transitionHitBounds=transitionHitBounds;
    if(typeof module!=='undefined')module.exports={intersectHitRects,transitionHitBounds};
})(typeof window!=='undefined'?window:globalThis);
