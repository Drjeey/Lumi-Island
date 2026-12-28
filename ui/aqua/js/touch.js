// Touch controls: a joystick ring for the left thumb, one big button for whatever makes sense here with small ones fanned
// about it for the right, and a row of small icons at the top. Drag anywhere else to look. Each button presses the key a
// keyboard would, so the game itself does not know about phones.
const el = (tag, cls) => { const o = document.createElement(tag); if (cls) o.className = cls; return o; };
const ICONS = {
    jump: 'M12 14V4M7.500 8.500 12 4l4.500 4.500M5 20c2-3 4.300-4 7-4s5 1 7 4', up: 'M12 19.500V5M5.500 11.500 12 5l6.500 6.500', down: 'M12 4.500V19M5.500 12.500 12 19l6.500-6.500', dive: 'M12 3v9.500M8 9l4 4 4-4M3 17.500c1.500-1.500 3-1.500 4.500 0s3 1.500 4.500 0 3-1.500 4.500 0 3 1.500 4.500 0',
    spin: 'M12 12a2 2 0 1 0-2-2c0 3.500 5 5 7.500 2S18 4.500 12 4.500 3.500 9 4 14s5 7 10 6', use: 'M8.500 12V6a1.500 1.500 0 0 1 3 0v5M11.500 10V4.500a1.500 1.500 0 0 1 3 0V11M14.500 10V6.500a1.500 1.500 0 0 1 3 0V14c0 4-2 6.500-5.500 6.500S7 18.500 4.500 14c-.6-1.300 1.200-2.300 2.200-1.200l1.800 2', talk: 'M4 5h16v11h-8l-4.500 4V16H4zM8 9h8M8 12h5',
    ride: 'M3 14c0-4 3.500-7 8-7s7.500 3 7.500 6.500H3M18.500 11.500c1.500-1.500 3-.5 3 .8 0 1.600-1.500 2.200-3 2.200M6 14l-2 4M14 14l2 4', fish: 'M5 4c7 0 9 5 9 10M14 14v2.500a2.500 2.500 0 0 1-5 0M5 4v16', glide: 'M2.500 12C6 6.500 18 6.500 21.500 12 17 10.500 7 10.500 2.500 12zM12 10.500V19M8 11l4 8 4-8', out: 'M13 4H5v16h8M10 12h11M17 8l4 4-4 4',
    fast: 'M5 6l6 6-6 6M12.500 6l6 6-6 6', scooter: 'M3 12h11l4-3v6l-4-3M18 12h3M5 12v4h5v-4M8 12V9', sense: 'M12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4.500a10.600 10.600 0 0 0 0 15M20 4.500a10.600 10.600 0 0 1 0 15', pulse: 'M4 12c3-7 13-7 16 0-3 7-13 7-16 0zM8.500 12c1.500-3 5.500-3 7 0-1.500 3-5.500 3-7 0z', view: 'M2.500 12c4.500-7 14.500-7 19 0-4.500 7-14.500 7-19 0zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
    journal: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6', photo: 'M4 7.500h3.500L9 5h6l1.500 2.500H20V19H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7', call: 'M4 14c0-4 3.500-6.500 7.500-6.500S18 10 18 14zM18 12.500c2-1 3.500 0 3.500 1.500H4M7 14l-1.500 3.500M14.500 14l1.500 3.500M8.500 7.800 11.500 14l3-6', door: 'M6 20V10a6 6 0 0 1 12 0v10M3.500 20h17M9.500 20v-9.500a2.500 2.500 0 0 1 5 0V20', pause: 'M8.500 5v14M15.500 5v14',
};
const draw = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[id]}"/></svg>`;
// where the thumb finds them: distance from the right edge, from the bottom, and size
const FAN = { main: [20, 20, 92], a: [126, 14, 58], b: [118, 84, 58], c: [64, 126, 58], d: [4, 134, 48], e: [184, 56, 48] };
const TOP = { journal: ['KeyJ', 'Journal and map'], photo: ['KeyO', 'Camera'], call: ['KeyR', 'Call the turtle'], door: ['KeyT', 'Tide door'], view: ['KeyV', 'Look out of the window'], pause: ['KeyP', 'Pause'] };
const FACE = { talk: ['talk', 'Talk'], ride: ['ride', 'Ride'], wander: ['ride', 'Ride'], fish: ['fish', 'Fish'], pull: ['fish', 'Pull'], sail: ['ride', 'Sail'], board: ['ride', 'Get in'], throw: ['use', 'Throw'], take: ['use', 'Pick up'], read: ['use', 'Read'], turn: ['use', 'Turn'], mirror: ['use', 'Turn'], roll: ['use', 'Roll'], race: ['fast', 'Race'], show: ['use', 'Show'], dial: ['use', 'Turn'], lamp: ['use', 'Touch'], bell: ['use', 'Ring'], ship: ['use', 'Ring'] };
const SPINS = { wake: 'Wake', bloom: 'Wake', dig: 'Dig', coin: 'Dig', ring: 'Ring', push: 'Push' };
// What each button is at this moment. → { slot: [key, icon, word] }. s: { mode, aboard, riding, talking, more, near, free, has }
export function layout(s) {
    const out = {};
    if (s.talking) { out.main = ['KeyE', 'talk', s.more ? 'Next' : 'Bye']; return out; }
    if (s.riding) { out.main = ['KeyE', 'out', 'Let go']; out.a = ['Space', 'up', 'Up']; out.b = ['KeyC', 'down', 'Down']; return out; }
    if (s.aboard === 'boat') { out.main = ['ShiftLeft', 'fast', 'More wind']; out.b = ['KeyE', 'out', 'Step out']; return out; }
    if (s.aboard === 'sub') { out.main = ['ShiftLeft', 'fast', 'Faster']; out.a = ['KeyC', 'down', 'Down']; out.b = ['Space', 'up', 'Up']; out.c = ['KeyE', 'out', 'Get out']; return out; }
    const land = s.mode === 'land', under = s.mode === 'under', f = FACE[s.near], spin = SPINS[s.near];
    if (land) { out.main = s.air && s.has('glider') ? ['Space', 'glide', 'Glide'] : ['Space', 'jump', 'Jump']; out.a = ['KeyQ', 'spin', 'Spin']; }
    else if (under) { out.main = ['KeyQ', 'spin', spin || 'Burst']; out.a = ['KeyC', 'down', 'Down']; out.b = ['Space', 'up', 'Up']; }
    else { out.main = ['KeyC', 'dive', 'Dive']; out.a = ['KeyQ', 'spin', 'Burst']; out.b = ['Space', 'jump', 'Leap']; }
    // Something to do with the hands takes the big button, and what was there moves up the fan
    if (f) { if (land) out.b = out.main; else if (under) out.c = ['KeyQ', 'spin', 'Burst']; else out.c = out.main; out.main = ['KeyE', ...f]; }
    else if (land && spin) { out.b = out.main; out.main = ['KeyQ', 'spin', spin]; delete out.a; }
    else if (under && s.turtle) out.c = ['KeyE', 'ride', 'Ride'];
    if (s.has('scooter') && !land) out.e = ['KeyF', 'scooter', 'Scooter'];
    if (s.has('sense')) out[out.c ? 'd' : 'c'] = ['KeyX', 'sense', 'Sense'];
    if (s.has('pulse')) out[!out.d ? 'd' : !out.e ? 'e' : 'f'] = ['KeyG', 'pulse', 'Pulse'];
    return out;
}
export function createTouch(pad, settings, { openMap }) {
    const root = el('div'); root.id = 'touch'; root.hidden = true;
    const move = el('div', 'move'), stick = el('div', 'stick'), knob = el('i'); stick.append(knob); root.append(move, stick);
    const buzz = () => { if (navigator.vibrate && !settings.reducedMotion) try { navigator.vibrate(8); } catch (e) {} };
    const make = (cls, key) => {
        const b = el('button', cls); b.type = 'button'; b.key = key || ''; b.now = '';
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) {} if (b.now) pad.release(b.now); b.now = b.key; b.classList.add('down'); if (b.now) pad.press(b.now); buzz(); });
        for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { if (!b.now) return; pad.release(b.now); b.now = ''; b.classList.remove('down'); });
        return b;
    };
    const fan = {}; for (const [id, [x, y, d]] of Object.entries({ ...FAN, f: [186, 116, 48] })) { const b = make('tb ' + (id === 'main' ? 'main' : 'slot-' + id)); b.face = el('span', 'face'); b.word = el('span', 'word'); b.append(b.face, b.word); b.style.setProperty('--x', x + 'px'); b.style.setProperty('--y', y + 'px'); b.style.setProperty('--d', d + 'px'); b.hidden = true; fan[id] = b; root.append(b); }
    const top = el('div', 'tools'), tools = {}; for (const [id, [key, name]] of Object.entries(TOP)) { const b = make('tool', key); b.innerHTML = draw(id); b.setAttribute('aria-label', name); tools[id] = b; top.append(b); } root.append(top);
    document.body.append(root); let thumb = null;
    const R = () => stick.offsetWidth * 0.36 || 44, rest = () => { thumb = null; stick.classList.remove('held', 'run'); stick.style.left = stick.style.top = knob.style.transform = ''; pad.stick(null); };
    const steer = e => { const r = R(), dx = e.clientX - thumb.x, dy = e.clientY - thumb.y, d = Math.hypot(dx, dy), k = d > r ? r / d : 1, run = d > r * 1.45; knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`; stick.classList.toggle('run', run); pad.stick(d < r * 0.16 ? { x: 0, y: 0, run: false } : { x: dx * k / r, y: -dy * k / r, run }); };
    move.addEventListener('pointerdown', e => { e.preventDefault(); if (thumb) return; pad.wake(); thumb = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { move.setPointerCapture(e.pointerId); } catch (x) {} stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('held'); steer(e); });
    move.addEventListener('pointermove', e => { if (thumb && e.pointerId === thumb.id) steer(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) move.addEventListener(t, e => { if (thumb && e.pointerId === thumb.id) rest(); });
    root.addEventListener('touchstart', e => e.preventDefault(), { passive: false });   // no double-tap zoom in Safari
    const map = document.getElementById('minimap'); map.addEventListener('click', openMap);
    const apply = () => { const low = Math.min(innerHeight, innerWidth * 1.15); document.documentElement.style.setProperty('--touch', (settings.touchSize * Math.max(0.74, Math.min(1.12, low / 400))).toFixed(3)); document.body.classList.toggle('lefty', settings.leftHanded); };
    apply(); addEventListener('resize', apply); let was = '';
    return {
        apply, get on() { return !root.hidden; },
        show(on) { if (root.hidden === !on) return; root.hidden = !on; if (!on) { if (thumb) rest(); for (const b of [...Object.values(fan), ...Object.values(tools)]) if (b.now) { pad.release(b.now); b.now = ''; b.classList.remove('down'); } } },
        set(s) {
            const now = layout(s), key = JSON.stringify(now) + s.aboard + s.riding + s.has('portal') + s.talking; if (key === was) return; was = key;
            for (const [id, b] of Object.entries(fan)) { const n = now[id]; b.hidden = !n; if (!n) { if (b.now) { pad.release(b.now); b.now = ''; b.classList.remove('down'); } continue; } b.key = n[0]; if (b.icon !== n[1]) { b.icon = n[1]; b.face.innerHTML = draw(n[1]); } b.word.textContent = n[2]; b.setAttribute('aria-label', n[2]); }
            fan.main.classList.toggle('hand', now.main[0] === 'KeyE'); tools.door.hidden = !s.has('portal') || !!s.aboard; tools.view.hidden = s.aboard !== 'sub'; tools.call.hidden = !!s.aboard || !!s.riding; tools.photo.hidden = !!s.talking;
        },
    };
}
