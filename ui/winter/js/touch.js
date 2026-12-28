// Phone controls: a ring with four arrows that rests in the corner and follows the left thumb (push past the ring to run), and
// round buttons fanned about one big one under the right thumb. Drag anywhere on the right to look about; two fingers there
// move the camera nearer or further. Every button presses the key a keyboard would, so the game knows nothing about phones.
const el = (tag, cls) => { const o = document.createElement(tag); if (cls) o.className = cls; return o; };
// id: [key, distance from the right, from the bottom, size]
// what a thumb can reach: the big one, two on the arc beside it, and the one for whatever Lumi is standing next to
const BIG = [18, 18, 86], SIDE = [116, 12, 58], ARC = [98, 90, 60], NEXT = [20, 118, 70];
export const BUTTONS = { jump: ['Space', ...BIG], up: ['Space', ...BIG], drift: ['KeyC', ...BIG], slide: ['KeyC', ...SIDE], down: ['KeyC', ...SIDE], toss: ['KeyF', ...ARC], fast: ['ShiftLeft', ...ARC], top: ['KeyR', ...ARC], use: ['KeyE', ...NEXT] };
const ICONS = {
    jump: 'M12 13V3.500M7.500 8 12 3.500 16.500 8M5 20c2-3.600 4.300-5 7-5s5 1.400 7 5', up: 'M12 20V5M5.500 11.500 12 5l6.500 6.500', down: 'M12 4v15M5.500 12.500 12 19l6.500-6.500', slide: 'M3 19.500 21 15.500M6.500 14.500l11-2.500M9 10.500a3 3 0 1 1 5.800-1.300M3 8h3M2 11.500h2.500', drift: 'M4 19h12a4 4 0 0 0 4-4M6 15h11l1.500-7M6 15 4.500 8H9l1 3h7.300M7 15v4M14 15v4',
    toss: 'M14.500 9.500a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12.500 16.500c3 .8 5.500 0 7.500-2.500M20 18v-4h-4M8 8.500h.01M10.500 11h.01', fast: 'M4 6l6 6-6 6M12 6l6 6-6 6', top: 'M2.500 20 10 7l3.500 6L16 9.500 21.500 20zM10 7V2.500l4 1.500-4 1.500',
    use: 'M8.500 12V6a1.500 1.500 0 0 1 3 0v5M11.500 10V4.500a1.500 1.500 0 0 1 3 0V11M14.500 10V6.500a1.500 1.500 0 0 1 3 0V14c0 4-2 6.500-5.500 6.500S7 18.500 4.500 14c-.6-1.300 1.200-2.300 2.200-1.200l1.800 2', talk: 'M4 5h16v11h-8l-4.500 4V16H4zM8 9.500h8M8 12.500h5', open: 'M5 20.500V4.500h10v16M15 6.500l4 1v13M3 20.500h18M12 12.500h.01',
};
const iconFor = (id, text) => ICONS[id !== 'use' ? id : /^(Talk|Pet|Say)/.test(text) ? 'talk' : /^(Open|Go|Back|The map)/.test(text) ? 'open' : 'use'];
const draw = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const STICK = 56, TALL = 190, ROOM = 168;

export function createTouch(pad, settings) {
    const root = el('div'); root.id = 'touch'; root.hidden = true; const move = el('div', 'zone left'), look = el('div', 'zone right'), stick = el('div', 'stick'), knob = el('i'); for (const w of ['n', 'e', 's', 'w']) stick.append(el('b', w)); stick.append(knob); root.append(move, look, stick);
    const buttons = {}; for (const [id, [key, x, y, d]] of Object.entries(BUTTONS)) {
        const b = el('button', 'tb ' + id); b.type = 'button'; const face = el('span', 'face'), word = el('span', 'word'); b.append(face, word); b.face = face; b.word = word; b.hidden = true; b.style.setProperty('--x', x + 'px'); b.style.setProperty('--y', y + 'px'); b.style.setProperty('--d', d + 'px'); root.append(b); buttons[id] = b; let down = false;
        b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); down = true; b.classList.add('down'); pad.press(key); if (navigator.vibrate && !settings.reducedMotion) try { navigator.vibrate(8); } catch (x) {} });
        for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { if (!down) return; down = false; b.classList.remove('down'); pad.release(key); });
    }
    document.body.append(root);
    let thumb = null; const letGo = () => { thumb = null; stick.classList.remove('held', 'run'); stick.style.left = stick.style.top = knob.style.transform = ''; delete stick.dataset.way; pad.stick(null); };
    const steer = e => { const dx = e.clientX - thumb.x, dy = e.clientY - thumb.y, d = Math.hypot(dx, dy), k = d > STICK ? STICK / d : 1, run = d > STICK * 1.35; knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`; stick.classList.toggle('run', run); if (d < 8) delete stick.dataset.way; else stick.dataset.way = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n'; pad.stick(d < 8 ? { x: 0, y: 0, run: false } : { x: dx * k / STICK, y: -dy * k / STICK, run }); };
    move.addEventListener('pointerdown', e => { e.preventDefault(); if (thumb) return; thumb = { id: e.pointerId, x: e.clientX, y: e.clientY }; move.setPointerCapture(e.pointerId); stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('held'); steer(e); });
    move.addEventListener('pointermove', e => { if (thumb && e.pointerId === thumb.id) steer(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) move.addEventListener(t, e => { if (thumb && e.pointerId === thumb.id) letGo(); });
    const fingers = new Map(); let wide = 0; const span = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    look.addEventListener('pointerdown', e => { e.preventDefault(); look.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) wide = span(); pad.dragging(true); });
    look.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (fingers.size === 1) pad.turn(dx * 1.35, dy * 1.2); else if (fingers.size === 2) { const s = span(); pad.zoom((wide - s) * 0.03); wide = s; } });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) look.addEventListener(t, e => { fingers.delete(e.pointerId); if (!fingers.size) pad.dragging(false); else if (fingers.size === 2) wide = span(); });
    // Safari ignores "no zoom": taking the touches ourselves stops its double-tap and pinch zoom
    root.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    function apply() { root.style.setProperty('--size', Math.min(settings.touchSize, Math.max(0.6, (innerHeight - ROOM) / TALL))); root.classList.toggle('lefty', settings.leftHanded); }
    apply(); addEventListener('resize', apply); let was = '';
    return {
        apply, get on() { return !root.hidden; },
        show(on) { if (root.hidden === !on) return; root.hidden = !on; if (!on) { if (thumb) letGo(); fingers.clear(); pad.dragging(false); for (const id in buttons) if (buttons[id].classList.contains('down')) { buttons[id].classList.remove('down'); pad.release(BUTTONS[id][0]); } } },
        // which buttons make sense now: { id: label }
        set(labels) { const key = JSON.stringify(labels); if (key === was) return; was = key; for (const id in buttons) { const t = labels[id], b = buttons[id]; if (!t && !b.hidden && b.classList.contains('down')) { b.classList.remove('down'); pad.release(BUTTONS[id][0]); } b.hidden = !t; if (t) { b.word.textContent = t; b.setAttribute('aria-label', t); const d = iconFor(id, t); if (b.drawn !== d) { b.drawn = d; b.face.innerHTML = draw(d); } } } },
    };
}
