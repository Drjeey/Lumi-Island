// Phones as gamepads (lumi/pads.py). Python calls lumiPads with who plays and what they press; each open game sees
// ordinary standard gamepads through navigator.getGamepads, so real controllers and phones work the same way there.
// Loaded before app-home.js, which tells it what is open (lumiPlace) and asks it to visit a wanted game.
(function () {
    const $ = id => document.getElementById(id);
    const api = () => window.pywebview && window.pywebview.api;
    const COLOURS = ['#FF9F6E', '#5AA9FF', '#3FC78A', '#A97DFF'];
    const pads = [];            // by player: what the games see
    let place = '', game = null, before = [], polling = 0;

    function pad(slot) {
        const p = {
            id: 'Lumi phone', index: slot, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0],
            buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
            // Only phones have these
            lumi: { slot, name: '', colour: COLOURS[slot], shakes: 0, tell: message => { if (api()) api().pads_tell(slot, message); } },
            vibrationActuator: { type: 'dual-rumble', playEffect(kind, o = {}) { p.lumi.tell({ buzz: Math.round(Math.min(600, o.duration || 40)), hard: (o.strongMagnitude || 0) > 0.5 }); return Promise.resolve('complete'); }, reset: () => Promise.resolve('complete') },
        };
        return p;
    }

    window.lumiPads = rows => {
        const here = new Set();
        for (const [slot, name, bits, x, y, u, v, shakes, on] of rows) {
            if (!on) continue;
            here.add(slot);
            const p = pads[slot] || (pads[slot] = pad(slot));
            p.lumi.name = name; p.lumi.shakes = shakes; p.timestamp = performance.now();
            p.axes = [x / 100, y / 100, u / 100, v / 100];
            p.buttons = p.buttons.map((_, i) => { const down = !!(bits >> i & 1); return { pressed: down, touched: down, value: down ? 1 : 0 }; });
        }
        const joined = [...here].some(s => !before[s]);
        for (let s = 0; s < 4; s++) { if (!here.has(s)) delete pads[s]; before[s] = here.has(s); }
        if (joined) { inMenu = null; }
        if (joined || !$('pads-panel').hidden) look();
        chips();
        if (!place || place === 'room') homeKeys();
    };

    // Phones first, in player order, then any controller plugged into the PC
    const all = () => [...pads.filter(Boolean), ...[...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean)];

    // --- the open game --------------------------------------------------------------------------------------
    window.lumiPlace = (name, frame) => {
        place = name; game = frame || null;
        chips();
        if (api() && api().pads_opened) api().pads_opened(name);
    };
    // Called once the game's page has loaded
    window.lumiPlug = win => {
        try { Object.defineProperty(win.navigator, 'getGamepads', { configurable: true, value: all }); } catch (e) { return; }
        if (place !== 'party' && place !== 'room') menus(win, place === 'battle');
    };

    // Phones show menu buttons while a menu is open. The party's short intro is not one
    let inMenu = false;
    const SCREENS = '.screen:not([hidden]):not(#intro), dialog[open], [role="dialog"]:not([hidden]):not(.screen)';
    const openScreen = win => [...win.document.querySelectorAll(SCREENS)].filter(s => win.getComputedStyle(s).display !== 'none').pop();
    setInterval(() => {
        if (!pads.some(Boolean) || !game || place === 'room') { inMenu = false; return; }
        let now = false;
        try { now = !!openScreen(game.contentWindow); } catch (e) { return; }
        if (now === inMenu) return;
        inMenu = now;
        for (const p of pads) if (p) p.lumi.tell({ menu: now });
    }, 200);

    // Menus of the games that have none for controllers: the stick moves between buttons, A presses, B goes back
    // back: the game moves through its menus itself, and only misses the way back
    function menus(win, back) {
        let was = [], next = 0;
        const doc = win.document;
        (function step() {
            if (!game || game.contentWindow !== win) return;
            win.requestAnimationFrame(step);
            const first = all()[0];
            if (!first) return;
            const b = i => !!(first.buttons[i] && first.buttons[i].pressed), [x, y] = first.axes, now = performance.now();
            const way = b(14) || b(12) || x < -0.6 || y < -0.6 ? -1 : b(15) || b(13) || x > 0.6 || y > 0.6 ? 1 : 0;
            const keys = [way, b(0), b(1)], hit = keys.map((k, i) => k && !was[i]);
            if (way && now > next && was[0] === way) hit[0] = true;
            if (hit[0]) next = now + (was[0] === way ? 160 : 380);
            was = keys;
            if (back) hit[0] = hit[1] = false;
            if (!hit.some(Boolean)) return;
            const screen = openScreen(win);
            if (!screen) { const skip = doc.getElementById('skip'); if (hit[1] && skip && skip.offsetParent) skip.click(); return; }  // the opening scene
            const list = [...screen.querySelectorAll('button, select, input, [tabindex="0"]')].filter(e => !e.disabled && e.offsetParent), at = list.indexOf(doc.activeElement);
            if (hit[0] && list.length) { const e = at < 0 ? list.find(e => e.matches('.primary')) || list[0] : list[(at + way + list.length) % list.length]; e.focus(); e.scrollIntoView({ block: 'nearest' }); }
            else if (hit[1]) { const e = list[at] || list.find(e => e.matches('.primary')) || list[0]; if (e) e.click(); }  // nothing chosen yet: the main button
            else if (hit[2]) doc.body.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
        })();
    }

    // The home page: the Worlds grid as a menu, and Lumi's room played like its keyboard version
    const ROOM = [[12, 'ArrowUp'], [13, 'ArrowDown'], [14, 'ArrowLeft'], [15, 'ArrowRight'], [0, ' '], [2, 'e'], [3, '.'], [1, 'Escape'], [7, 'Shift']];
    const down = new Set();
    let last = [];
    function homeKeys() {
        const p = pads.find(Boolean);
        const on = i => !!(p && p.buttons[i].pressed), [x, y] = p ? p.axes : [0, 0];
        if (!$('worlds').hidden || !game) {
            const now = [on(14) || x < -0.6, on(15) || x > 0.6, on(12) || y < -0.6, on(13) || y > 0.6, on(0), on(1)], hit = now.map((v, i) => v && !last[i]);
            last = now;
            if ($('worlds').hidden) return;
            const cards = [...$('worlds').querySelectorAll('[data-world]')], at = cards.indexOf(document.activeElement);
            if (hit[4]) (cards[at] || cards[0]).click();
            else if (hit[5]) $('tab-room').click();
            else if (hit.slice(0, 4).some(Boolean)) {
                const from = (cards[at] || cards[0]).getBoundingClientRect(), dx = hit[0] ? -1 : hit[1] ? 1 : 0, dy = dx ? 0 : hit[2] ? -1 : 1;
                const far = c => { const r = c.getBoundingClientRect(), ax = (r.x + r.width / 2 - from.x - from.width / 2), ay = (r.y + r.height / 2 - from.y - from.height / 2), ahead = ax * dx + ay * dy; return ahead > 8 ? ahead + Math.abs(ax * dy + ay * dx) * 2 : Infinity; };
                const best = at < 0 ? cards[0] : cards.reduce((a, c) => (far(c) < far(a) ? c : a), cards[at]);
                best.focus();
            }
            return;
        }
        const win = game.contentWindow;
        for (const [i, key] of ROOM) {
            const want = on(i) || (key === 'ArrowLeft' && x < -0.4) || (key === 'ArrowRight' && x > 0.4) || (key === 'ArrowUp' && y < -0.4) || (key === 'ArrowDown' && y > 0.4);
            if (want === down.has(key)) continue;
            down[want ? 'add' : 'delete'](key);
            (win.document.activeElement || win.document.body).dispatchEvent(new win.KeyboardEvent(want ? 'keydown' : 'keyup', { key, bubbles: true, cancelable: true }));
        }
    }

    // --- who plays -------------------------------------------------------------------------------------------
    function chips() {
        const text = pads.filter(Boolean).map(p => `${p.lumi.slot}${p.lumi.name}`).join('|') + place;
        const bar = $('pads-chips');
        if (bar.dataset.now === text) return;
        bar.dataset.now = text;
        bar.replaceChildren(...pads.filter(Boolean).map(p => {
            const chip = document.createElement('span'), dot = document.createElement('i');
            dot.style.background = p.lumi.colour;
            chip.append(dot, p.lumi.name);
            return chip;
        }));
    }

    async function look() {
        if (!api() || !api().pads_state) return;
        const s = await api().pads_state();
        $('pads-list').replaceChildren(...[0, 1, 2, 3].map(slot => {
            const p = s.players.find(q => q.slot === slot), li = document.createElement('li'), dot = document.createElement('i'), name = document.createElement('b'), what = document.createElement('small');
            dot.style.background = p && p.here ? COLOURS[slot] : 'transparent';
            dot.style.borderColor = COLOURS[slot];
            name.textContent = p ? p.name : `Player ${slot + 1}`;
            what.textContent = !p ? 'Free' : !p.here ? 'Lost its connection' : p.yours ? 'Your phone' : 'Playing';
            li.append(dot, name, what);
            if (p) {
                const out = document.createElement('button');
                out.type = 'button'; out.textContent = 'Remove'; out.setAttribute('aria-label', `Remove ${p.name}`);
                out.addEventListener('click', async () => { await api().pads_remove(slot); look(); });
                li.append(out);
            }
            return li;
        }));
    }

    window.lumiInvite = async () => {
        $('pads-panel').hidden = false;
        $('pads-qr').hidden = true;
        $('pads-url').textContent = 'Getting the code…';
        $('pads-stop').focus();
        clearInterval(polling);
        polling = setInterval(look, 1500);
        look();
        const found = await api().pads_invite();
        if ($('pads-panel').hidden) { api().pads_uninvite(); return; }
        $('pads-url').textContent = found.error || found.url;
        if (found.qr) { $('pads-qr').src = found.qr; $('pads-qr').hidden = false; }
    };
    function close() {
        if ($('pads-panel').hidden) return;
        $('pads-panel').hidden = true;
        $('pads-qr').removeAttribute('src');
        clearInterval(polling);
        api().pads_uninvite();
        if (game) game.focus(); else $('pads-invite').focus();
    }
    $('pads-stop').addEventListener('click', close);
    $('pads-invite').addEventListener('click', () => window.lumiInvite());
    $('pads-panel').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
})();
