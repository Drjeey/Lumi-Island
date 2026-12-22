/* The app's own part of the room: go straight into Lumi's Nook, let the app's Worlds grid jump to the other worlds,
   and put away the home island. Loaded last. The rest of this folder is copied from the prototype by design/make_room.py. */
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
    // Worlds: the app's grid jumps straight between them. The home island is never shown here.
    const WORLDS = {  // id: [where Lumi is, how to arrive, how to leave]
        nook: ['nook', 'nkEnter', 'nkExit'], cove: ['cove', 'cvEnter', 'cvExit'], stilt: ['stilt', 'skEnter', 'skExit'],
        planet: ['planet', 'plEnter', 'plExit'], pond: ['pond', 'ppEnter', 'ppExit'], music: ['concert', 'mwEnter', 'mwExit'],
        books: ['books', 'bkEnter', 'bkExit'], roost: ['roost', 'dwEnter', 'dwExit'],
    };
    let moving = false;
    const here = () => Object.keys(WORLDS).find(id => WORLDS[id][0] === S.loc);
    window.lumiWorld = function (id) {
        if (!Object.prototype.hasOwnProperty.call(WORLDS, id) || !NK.feet) return false;
        const from = here();
        if (from === id) return true;
        if (from === 'roost' && (DW.fly || DW.pend)) { tag('Land first'); return false; }
        // Nook trays (mirror, bath, food, toys) would otherwise stay open over the next world
        if (from === 'nook') [window.nwClose, window.ncClose, window.fedClose, window.nplClose, window.nxClose].forEach(close => close && close());
        moving = true;
        try {
            if (from) window[WORLDS[from][2]]();
            window[WORLDS[id][1]]();
        } finally { moving = false; }
        return true;
    };
    // A world's own Leave button would show the home island: go back to the Nook instead
    Object.keys(WORLDS).forEach(id => {
        if (id === 'nook') return;
        const [loc, , name] = WORLDS[id], leave = window[name];
        window[name] = function () {
            const was = S.loc === loc;
            leave.apply(this, arguments);
            if (was && !moving) nkEnter();
        };
    });
    // "Fly home" rings and a world's "Worlds" button belong to the app now
    goWorld = function (id) { window.lumiWorld(id); };
    document.addEventListener('click', e => {
        if (!e.target.closest || !e.target.closest('button[id$="Worlds"]')) return;
        e.stopImmediatePropagation();
        parent.postMessage({ lumiRoom: 'worlds' }, location.origin);
    }, true);
    let tries = 0;
    (function enter() {
        if (typeof nkEnter === 'function' && typeof NK !== 'undefined' && NK.feet) {
            if (!NK.in) nkEnter();
            nkLeave = function () {};  // the Nook's own way out leads to the home island
            parent.postMessage({ lumiRoom: 'ready' }, location.origin);
        } else if (++tries < 100) setTimeout(enter, 100);
        else {
            let gl = false;
            try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) {}
            parent.postMessage({ lumiRoom: 'failed', why: gl ? 'the room script did not finish loading' : 'no 3D graphics (WebGL) available' }, location.origin);
        }
    })();
})();
