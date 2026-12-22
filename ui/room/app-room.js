/* The app's own part of the room: go straight into Lumi's Nook and put away everything that belongs to the
   wider world. Loaded last. The rest of this folder is copied from the prototype by design/make_room.py. */
(function () {
    const style = document.createElement('style');
    style.textContent = `
        #top, #mm, #dock, #verbs, #hint, #dsChip, #feChip, #uxc, #uxh, #bk, #card, #tag-world, #nkLeave, #nkOut, #nkWorlds { display: none !important; }
        #app, #stage { position: fixed !important; inset: 0 !important; }
    `;
    document.head.appendChild(style);
    // Each focus session you finish in Lumi earns 5 stars for the wardrobe, once
    window.lumiPay = function (rounds) {
        const paid = Number(RAW_SAVE.appPaid) || 0;
        if (!(rounds > paid)) return;
        RAW_SAVE.appPaid = rounds;
        award((rounds - paid) * 5);
    };
    window.wardEarn = 'Each focus round you finish earns 5 ★.';
    window.lumiFocus = function (running) { if (typeof NL !== 'undefined') NL.focus = !!running; };
    // Notes that point to the wider world (Explore, the World Map) have nothing to point at here
    const say = tag;
    tag = function (message) { if (!/^(Discovered|Next):/.test(message)) say(message); };
    let tries = 0;
    (function enter() {
        if (typeof nkEnter === 'function' && typeof NK !== 'undefined' && NK.feet) {
            if (!NK.in) nkEnter();
            nkLeave = function () {};  // there is nowhere else to go from here
            parent.postMessage({ lumiRoom: 'ready' }, location.origin);
        } else if (++tries < 100) setTimeout(enter, 100);
        else {
            let gl = false;
            try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) {}
            parent.postMessage({ lumiRoom: 'failed', why: gl ? 'the room script did not finish loading' : 'no 3D graphics (WebGL) available' }, location.origin);
        }
    })();
})();
