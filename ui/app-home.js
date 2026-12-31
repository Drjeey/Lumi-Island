// The home page is Lumi's room. The 3D room only exists while you're on that page, so it costs nothing elsewhere.
(function () {
    const $ = id => document.getElementById(id);
    const GOAL = 3;  // focus rounds that fill today's energy
    const KEY = 'lumiIsland';  // the room's own save
    let frame = null, timer = null, wait = null, ready = false, kept = '', going = '';
    // Places with their own page and save. The name is also the start of their two calls in app_api.py
    const PLACES = {
        battle: { key: 'lumiBattle', title: 'Lumi Battle Realm', opening: 'Opening the Battle Realm…' },
        aqua: { key: 'lumiAqua', title: 'Aqua Adventures', opening: 'Opening Aqua Adventures…' },
        dragons: { key: 'lumiDragons', title: 'Dragon Realms', opening: 'Opening Dragon Realms…' },
        winter: { key: 'lumiWinter', title: 'Winterlight Realms', opening: 'Opening Winterlight Realms…' },
        party: { key: 'lumiParty', title: 'Lumi Party', opening: 'Opening Lumi Party…' },
    };
    let arena = null, arenaKept = '', place = '';  // the open one, and which it is

    // The room keeps its progress in the browser's storage, which this window loses on closing: Python holds it
    async function keep() {
        let text = null;
        try { text = frame && frame.contentWindow.localStorage.getItem(KEY); } catch (e) { return; }
        if (!ready || !text || text === kept) return;
        kept = text;
        await window.pywebview.api.room_save(text);
    }

    async function open() {
        const saved = await window.pywebview.api.room_load();
        if (frame || arena || !document.body.classList.contains('at-room')) return;
        if (saved) localStorage.setItem(KEY, saved);
        kept = saved;
        ready = false;
        frame = document.createElement('iframe');
        frame.title = "Lumi's room";
        frame.src = 'room/index.html';
        window.lumiPlace('room', frame);
        $('room-wait').textContent = "Opening Lumi's room…";
        $('room-stage').append(frame);
        // A slow first start (antivirus scanning the room's 70 files) is not a failure: say so and keep waiting.
        wait = setTimeout(() => { $('room-wait').textContent = "Lumi's room is taking a while to open (your antivirus may be checking it)…"; wait = setTimeout(failed, 90000); }, 15000);
    }

    // Such a place replaces the room while you're in it, so only one 3D scene is ever running
    async function keepPlace() {
        const text = localStorage.getItem(PLACES[place].key);
        if (!text || text === arenaKept) return;
        arenaKept = text;
        await window.pywebview.api[place + '_save'](text);
    }

    async function openPlace(name) {
        if (arena || !window.pywebview || !window.pywebview.api[name + '_load']) return;
        await keep();  // Lumi may wear your colour and clothes, from the room's save
        const saved = await window.pywebview.api[name + '_load']();
        if (arena || !document.body.classList.contains('at-room')) return;
        place = name;
        if (saved) localStorage.setItem(PLACES[name].key, saved);
        arenaKept = saved;
        clearTimeout(wait);
        if (frame) frame.remove();
        frame = null;
        ready = false;
        going = '';
        showGrid(false);
        document.body.classList.add('at-place');
        arena = document.createElement('iframe');
        arena.title = PLACES[name].title;
        arena.src = name + '/index.html';
        arena.addEventListener('load', () => { if (!arena) return; window.lumiPlug(arena.contentWindow); arena.focus(); });
        window.lumiPlace(name, arena);
        $('room-wait').textContent = PLACES[name].opening;
        $('room-stage').append(arena);
    }

    // The QR code that opens the Battle Realm's web copy on a phone
    async function showPhone() {
        if (!window.pywebview.api.battle_phone) return;
        $('phone-play').hidden = false;
        $('phone-qr').hidden = true;
        $('phone-url').textContent = 'Getting the code…';
        const found = await window.pywebview.api.battle_phone();
        if ($('phone-play').hidden || !arena) return;
        $('phone-note').hidden = !!found.error;
        $('phone-url').textContent = found.error || found.url;
        if (found.qr) { $('phone-qr').src = found.qr; $('phone-qr').hidden = false; }
        $('phone-stop').focus();
    }

    function hidePhone() {
        if ($('phone-play').hidden) return;
        $('phone-play').hidden = true;
        $('phone-qr').removeAttribute('src');
    }

    function closePlace() {
        hidePhone();
        document.body.classList.remove('at-place');
        if (!arena) return;
        keepPlace();
        arena.remove();
        arena = null;
        window.lumiPlace('', null);
    }

    async function refresh() {
        const api = window.pywebview && window.pywebview.api;
        if (!api || !api.room_state) return;
        const state = await api.room_state();
        const rounds = Math.min(state.rounds, GOAL);
        $('energy-bar').value = rounds;
        $('energy-text').textContent = rounds >= GOAL ? "Today's energy is full" : `Today's energy: ${rounds} of ${GOAL} focus rounds`;
        $('room-focus').textContent = state.running ? 'Focus is running' : 'Focus 25 min';
        $('room-focus').disabled = state.running;
        if (ready && frame && frame.contentWindow.lumiPay) frame.contentWindow.lumiPay(state.all_rounds);  // stars for focusing
        if (ready && frame && frame.contentWindow.lumiFocus) frame.contentWindow.lumiFocus(state.running);  // calm light
        keep();
        if (arena) keepPlace();
    }

    // "My room" shows the 3D worlds, "Worlds" shows the grid laid over them
    function showGrid(on) {
        $('worlds').hidden = !on;
        $('tab-worlds').setAttribute('aria-selected', String(on));
        $('tab-room').setAttribute('aria-selected', String(!on));
        if (frame) frame.inert = on;  // keys and focus stay with the grid
    }

    // Before the room is ready the choice waits, and happens when it is
    function visit(world) {
        if (PLACES[world]) { openPlace(world); return; }
        showGrid(false);
        going = world;
        if (ready && frame && frame.contentWindow.lumiWorld) { frame.contentWindow.lumiWorld(world); going = ''; }
    }

    function enter(on) {
        document.body.classList.toggle('at-room', on);
        clearInterval(timer);
        clearTimeout(wait);
        if (!on) {
            closePlace();
            keep();  // before the room goes
            if (frame) frame.remove();
            frame = null;
            window.lumiPlace('', null);
            ready = false;
            going = '';
            showGrid(false);
            return;
        }
        if (!window.pywebview || !window.pywebview.api || !window.pywebview.api.room_load) return;  // pywebviewready calls again
        if (!frame && !arena) open();
        refresh();
        timer = setInterval(refresh, 3000);
    }

    function failed(why) {
        if (frame) frame.remove();
        frame = null;
        $('room-wait').textContent = "The room couldn't open on this PC" + (why ? ' (' + why + ')' : '') + ". Everything else still works.";
    }

    addEventListener('message', e => {
        if (arena && e.source === arena.contentWindow && e.data) {  // "Leave" goes back to the Worlds grid
            if (e.data.lumiBattle === 'phone') showPhone();
            if (e.data.lumiPads === 'invite') window.lumiInvite();
            if (e.data[PLACES[place].key] === 'leave') { closePlace(); $('room-wait').textContent = "Opening Lumi's room…"; open(); showGrid(true); }
            return;
        }
        if (!frame || e.source !== frame.contentWindow || !e.data) return;
        if (e.data.lumiRoom === 'ready') { clearTimeout(wait); ready = true; refresh(); if (going) visit(going); }
        if (e.data.lumiRoom === 'worlds') showGrid(true);
        if (e.data.lumiRoom === 'failed') failed(String(e.data.why || '').slice(0, 80));
    });
    $('phone-stop').addEventListener('click', () => { hidePhone(); if (arena) arena.focus(); });
    $('room-focus').addEventListener('click', async () => { await window.pywebview.api.room_focus(); refresh(); });
    $('tab-room').addEventListener('click', () => showGrid(false));
    $('tab-worlds').addEventListener('click', () => showGrid(true));
    $('worlds').addEventListener('click', e => { const card = e.target.closest('[data-world]'); if (card) visit(card.dataset.world); });
    $('room-wardrobe').addEventListener('click', () => { visit('nook'); if (ready && frame && frame.contentWindow.lumiWardrobe) frame.contentWindow.lumiWardrobe(); });
    $('room-menu').addEventListener('click', () => $('room-menu').setAttribute('aria-expanded', document.body.classList.toggle('menu')));
    // Your phone picked a game (lumi/pads.py keeps which, for a window that was still opening)
    window.lumiPlay = async () => {
        const api = window.pywebview && window.pywebview.api, wanted = api && api.pads_wanted ? await api.pads_wanted() : '';
        if (!wanted || wanted === place && arena) return;
        if (!document.body.classList.contains('at-room')) { window.showPage('home'); }
        if (arena) { closePlace(); if (wanted === 'room') { open(); return; } }
        if (wanted === 'room') showGrid(false); else openPlace(wanted);
    };
    addEventListener('pywebviewready', () => { if (window.pywebview.api.pads_opened) window.pywebview.api.pads_opened(place || (frame ? 'room' : '')); window.lumiPlay(); });
    addEventListener('lumi-page', e => enter(e.detail === 'home'));
    addEventListener('pywebviewready', () => { if (!location.hash || location.hash === '#home') enter(true); });
    if (!location.hash) enter(true);
})();
