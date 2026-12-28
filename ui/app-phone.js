// The Phone page: pairing Lumi on your phone, sending Lumi there and back, and removing the phone (lumi/phone_link.py)
(function () {
    const $ = id => document.getElementById(id);
    const api = () => window.pywebview && window.pywebview.api;
    let timer = 0, until = 0, was = null, away = false;

    function showCode(on) { $('link-code').hidden = !on; if (!on) { until = 0; $('link-qr').removeAttribute('src'); } }

    async function look() {
        if ($('page-phone').hidden || document.hidden || !api() || !api().phone_state) return;
        const s = await api().phone_state();
        const left = Math.ceil((until - Date.now()) / 1000);
        if (until && !s.waiting) {
            const joined = s.paired && left > 0;
            showCode(false);
            if (!joined) $('msg-link').textContent = 'That code has expired. Show a new one.';
        }
        if (until) $('link-left').textContent = `It works once, for ${Math.max(0, left)} more seconds.`;
        away = s.away;
        $('link-start').hidden = s.paired || !!until;
        $('link-paired').hidden = !s.paired || !!until;
        const now = JSON.stringify(s);
        if (now === was) return;
        was = now;
        $('link-name').textContent = s.name;
        $('link-status').textContent = s.error || (!s.connected ? 'Not connected. Open Lumi on the phone, on the same Wi-Fi.'
            : s.away ? 'Connected. Lumi is on your phone.' : 'Connected. Lumi is on this PC.');
        $('link-hop').textContent = s.away ? 'Call Lumi back' : 'Send Lumi over';
        $('link-hop').disabled = !s.connected && !s.away;
    }

    $('link-pair').addEventListener('click', async () => {
        $('msg-link').textContent = '';
        $('link-pair').disabled = true;
        const found = await api().phone_pair();
        $('link-pair').disabled = false;
        if (found.error) { $('msg-link').textContent = found.error; return; }
        $('link-qr').src = found.qr;
        until = Date.now() + found.seconds * 1000;
        showCode(true);
        $('link-cancel').focus();
        look();
    });
    $('link-cancel').addEventListener('click', async () => { showCode(false); await api().phone_cancel(); look(); });
    $('link-hop').addEventListener('click', async () => { await api().phone_hop(away ? 'pc' : 'phone'); look(); });
    $('link-forget').addEventListener('click', async () => {
        const b = $('link-forget');
        if (b.textContent !== 'Remove?') { b.textContent = 'Remove?'; setTimeout(() => { b.textContent = 'Remove'; }, 4000); return; }
        b.textContent = 'Remove';
        await api().phone_forget();
        look();
    });
    window.addEventListener('lumi-page', e => {
        clearInterval(timer);
        if (e.detail === 'phone') { look(); timer = setInterval(look, 1000); }
        else if (until) { showCode(false); api().phone_cancel(); }  // a code nobody can see shouldn't keep working
    });
    window.addEventListener('pywebviewready', look);
})();
