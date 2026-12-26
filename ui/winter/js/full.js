// The whole screen for the game, without the browser's bars. A browser only allows it on a tap or click, so it is asked for on
// "Walk in". Leaving it (Esc, or the phone's back gesture) is respected until it is chosen again. Inside Lumi the window is Lumi's own.
export function createFull({ $, settings, save, lost, root = document.documentElement, doc = document, win = window }) {
    const boxes = [$('full'), $('full2')], inside = win.parent !== win, ask = root.requestFullscreen || root.webkitRequestFullscreen, can = !inside && !!ask && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled || false);
    const on = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement), installed = () => win.navigator.standalone === true || win.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
    let declined = false, was = false;
    const tick = () => boxes.forEach(b => { b.checked = settings.fullScreen && !declined; });
    async function enter() { if (!can || on() || !settings.fullScreen || declined) return; try { await ask.call(root, { navigationUI: 'hide' }); } catch (e) { /* the browser said no: the game goes on as it is */ } }
    function exit() { if (on()) { const p = (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); if (p && p.catch) p.catch(() => {}); } }
    boxes.forEach(b => { b.closest('label').hidden = !can; b.addEventListener('change', () => { settings.fullScreen = b.checked; declined = false; save(); tick(); if (b.checked) enter(); else exit(); }); });
    // an iPhone has no such button for a page; opened from the home screen it does fill the screen
    $('fullHint').hidden = inside || can || installed() || !/iPhone|iPod/.test(win.navigator.userAgent);
    for (const name of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(name, () => { const now = on(); if (was && !now && settings.fullScreen && !doc.hidden) { declined = true; tick(); lost(); } was = now; });
    tick(); return { enter, on, get can() { return can; } };
}
