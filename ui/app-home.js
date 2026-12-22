// The home page is Lumi's room. The 3D room only exists while you're on that page, so it costs nothing elsewhere.
(function () {
    const $ = id => document.getElementById(id);
    const GOAL = 3;  // focus rounds that fill today's energy
    const KEY = 'lumiIsland';  // the room's own save
    let frame = null, timer = null, wait = null, ready = false, kept = '', going = '';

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
        if (frame || !document.body.classList.contains('at-room')) return;
        if (saved) localStorage.setItem(KEY, saved);
        kept = saved;
        ready = false;
        frame = document.createElement('iframe');
        frame.title = "Lumi's room";
        frame.src = 'room/index.html';
        $('room-wait').textContent = "Opening Lumi's room…";
        $('room-stage').append(frame);
        // A slow first start (antivirus scanning the room's 70 files) is not a failure: say so and keep waiting.
        wait = setTimeout(() => { $('room-wait').textContent = "Lumi's room is taking a while to open (your antivirus may be checking it)…"; wait = setTimeout(failed, 90000); }, 15000);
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
        showGrid(false);
        going = world;
        if (ready && frame && frame.contentWindow.lumiWorld) { frame.contentWindow.lumiWorld(world); going = ''; }
    }

    function enter(on) {
        document.body.classList.toggle('at-room', on);
        clearInterval(timer);
        clearTimeout(wait);
        if (!on) {
            keep();  // before the room goes
            if (frame) frame.remove();
            frame = null;
            ready = false;
            going = '';
            showGrid(false);
            return;
        }
        if (!window.pywebview || !window.pywebview.api || !window.pywebview.api.room_load) return;  // pywebviewready calls again
        if (!frame) open();
        refresh();
        timer = setInterval(refresh, 3000);
    }

    function failed(why) {
        if (frame) frame.remove();
        frame = null;
        $('room-wait').textContent = "The room couldn't open on this PC" + (why ? ' (' + why + ')' : '') + ". Everything else still works.";
    }

    addEventListener('message', e => {
        if (!frame || e.source !== frame.contentWindow || !e.data) return;
        if (e.data.lumiRoom === 'ready') { clearTimeout(wait); ready = true; refresh(); if (going) visit(going); }
        if (e.data.lumiRoom === 'worlds') showGrid(true);
        if (e.data.lumiRoom === 'failed') failed(String(e.data.why || '').slice(0, 80));
    });
    $('room-focus').addEventListener('click', async () => { await window.pywebview.api.room_focus(); refresh(); });
    $('tab-room').addEventListener('click', () => showGrid(false));
    $('tab-worlds').addEventListener('click', () => showGrid(true));
    $('worlds').addEventListener('click', e => { const card = e.target.closest('[data-world]'); if (card) visit(card.dataset.world); });
    $('room-wardrobe').addEventListener('click', () => { visit('nook'); if (ready && frame && frame.contentWindow.lumiWardrobe) frame.contentWindow.lumiWardrobe(); });
    $('room-menu').addEventListener('click', () => $('room-menu').setAttribute('aria-expanded', document.body.classList.toggle('menu')));
    addEventListener('lumi-page', e => enter(e.detail === 'home'));
    addEventListener('pywebviewready', () => { if (!location.hash || location.hash === '#home') enter(true); });
    if (!location.hash) enter(true);
})();
