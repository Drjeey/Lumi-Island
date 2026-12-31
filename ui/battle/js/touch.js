// Touch controls for phones: a stick under the left thumb, a diamond of actions under the right,
// ability buttons in an arc above it, and a drag on empty space to turn the camera. They feed the same
// input as keys do, so the fight itself knows nothing about them.
import { RULES } from './data.js';
import { angleGap } from './sim.js';

const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text !== undefined) o.textContent = text; return o; };
// [action, label, distance from the right, distance from the bottom, size]; the sizes are CSS pixels.
// A thumb rests on Light, the attack, in the corner: moves are on an arc round it, skills on a wider one.
export const BUTTONS = [
    ['light', 'Light', 14, 14, 100],
    ['dodge', 'Dodge', 132, 34, 60],
    ['heavy', 'Heavy', 102, 102, 62],
    ['jump', 'Jump', 33, 131, 62],
    ['block', 'Block', 209, 37, 54],
    ['ranged', 'Shot', 195, 102, 56],
    ['signature', '', 157, 157, 58],
    ['special', '', 101, 194, 58],
    ['ultimate', '', 32, 204, 64],
    ['grab', 'Grab', 253, 83, 50],
    ['lock', 'Lock', 271, 21, 46],
];
export const TALL = 268;  // the top of the highest button
const BARS = 62;  // room for the health bars above them
const STICK = 56;  // how far the knob travels
const SLOP = 16;  // a thumb that lands this close to a button still presses it
// Line drawings on a 24 grid
const ICONS = {
    light: 'M14.5 4H20v5.5L10 19.5 4.5 14zM7 17l-3.5 3.5M3.5 13l7.5 7.5',
    heavy: 'M13 3l8 8-3 3-8-8zM12.5 8.5l-9 9 3 3 9-9',
    dodge: 'M5 6l6 6-6 6M13 6l6 6-6 6',
    jump: 'M12 20V5M5.500 11.5L12 5l6.500 6.500M7 21h10',
    block: 'M12 3l8 3v6c0 4.500-3.500 7.500-8 9-4.500-1.500-8-4.500-8-9V6z',
    ranged: 'M4 20L20 4M11 4h9v9M4 15v5h5',
    signature: 'M12 2.500l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z',
    special: 'M12 12a2 2 0 1 1 2 2 4.500 4.500 0 1 1-4.500-5 7 7 0 1 1-6 8',
    ultimate: 'M13.500 2L5 13.500h6L10 22l9-12h-6z',
    grab: 'M7 12V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V5.500a1.500 1.500 0 0 1 3 0V12V8.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6c-4 0-5-2-8.500-7.500a1.600 1.600 0 0 1 2.500-1.500z',
    lock: 'M12 2v4M12 18v4M2 12h4M18 12h4M12 6a6 6 0 1 0 .01 0zM12 11v2',
};
const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[id]}"/></svg>`;

export function createTouch(input, settings, { onTap }) {
    const root = el('div');
    root.id = 'touch';
    root.hidden = true;
    const move = el('div', 'zone left'), look = el('div', 'zone right');
    const stick = el('div', 'stick rest'), knob = el('i');  // waits where the thumb usually is
    stick.append(knob);
    root.append(move, look, stick);

    const buttons = BUTTONS.map(([id, label, right, bottom, size]) => {
        const b = el('button', 'tb ' + id), name = el('span', '', label), cover = el('i');
        b.type = 'button';
        b.dataset.id = id;
        b.setAttribute('aria-label', label || id);
        b.insertAdjacentHTML('beforeend', icon(id));
        b.append(cover, name);
        b.style.setProperty('--x', right + 'px');
        b.style.setProperty('--y', bottom + 'px');
        b.style.setProperty('--d', size + 'px');
        root.append(b);
        const up = () => { b.classList.remove('down'); input.release(id); };
        b.addEventListener('pointerdown', e => {
            e.preventDefault();
            b.setPointerCapture(e.pointerId);
            b.classList.add('down');
            onTap();
            input.press(id);
        });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, up);
        return { id, b, name, cover };
    });
    document.body.append(root);

    // The stick comes to where the thumb lands and follows it if it wanders; past its ring is a sprint
    let thumb = null;
    const place = () => { stick.style.left = thumb.x + 'px'; stick.style.top = thumb.y + 'px'; };
    function steer(e) {
        const far = Math.hypot(e.clientX - thumb.x, e.clientY - thumb.y), leash = STICK * 1.8;
        if (far > leash) {
            thumb.x += (e.clientX - thumb.x) * (1 - leash / far);
            thumb.y += (e.clientY - thumb.y) * (1 - leash / far);
            place();
        }
        const dx = e.clientX - thumb.x, dy = e.clientY - thumb.y, d = Math.hypot(dx, dy), k = d > STICK ? STICK / d : 1;
        knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        const dead = d < 8;
        input.stick(dead ? 0 : dx * k / STICK, dead ? 0 : -dy * k / STICK);
        const run = d > STICK * 1.35;
        stick.classList.toggle('run', run);
        if (run) input.press('sprint'); else input.release('sprint');
    }
    function letGo() {
        thumb = null;
        stick.classList.add('rest');
        stick.classList.remove('run');
        stick.style.left = stick.style.top = knob.style.transform = '';
        input.stick(0, 0);
        input.release('sprint');
    }
    move.addEventListener('pointerdown', e => {
        e.preventDefault();
        onTap();
        if (thumb) return;
        thumb = { id: e.pointerId, x: e.clientX, y: e.clientY };
        move.setPointerCapture(e.pointerId);
        place();
        stick.classList.remove('rest');
        steer(e);
    });
    move.addEventListener('pointermove', e => { if (thumb && e.pointerId === thumb.id) steer(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) move.addEventListener(type, e => { if (thumb && e.pointerId === thumb.id) letGo(); });

    // The button a near miss was meant for
    function near(x, y) {
        let best = null, gap = SLOP;
        for (const s of buttons) {
            if (s.b.hidden) continue;
            const r = s.b.getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) - r.width / 2;
            if (d < gap) { best = s; gap = d; }
        }
        return best;
    }
    let drag = null;
    const nudged = new Map();  // pointer: the button it pressed from just outside
    look.addEventListener('pointerdown', e => {
        e.preventDefault();
        onTap();
        look.setPointerCapture(e.pointerId);
        const s = near(e.clientX, e.clientY);
        if (s) { nudged.set(e.pointerId, s); s.b.classList.add('down'); input.press(s.id); return; }
        drag = { id: e.pointerId, x: e.clientX };
    });
    look.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { input.turn((drag.x - e.clientX) * 0.008); drag.x = e.clientX; } });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) look.addEventListener(type, e => {
        const s = nudged.get(e.pointerId);
        if (s) { nudged.delete(e.pointerId); s.b.classList.remove('down'); input.release(s.id); }
        if (drag && e.pointerId === drag.id) drag = null;
    });

    // Safari ignores the page's "no zoom" wish: taking the touches ourselves stops double-tap and pinch zoom
    root.addEventListener('touchstart', e => e.preventDefault(), { passive: false });

    function apply() {
        // Your button size, but never so big that the top buttons slide under the health bars
        root.style.setProperty('--size', Math.min(settings.touchSize, (innerHeight - BARS) / TALL));
        root.style.opacity = settings.touchSee;
        root.classList.toggle('lefty', settings.leftHanded);
        document.body.classList.toggle('lefty', settings.leftHanded);
    }
    apply();
    addEventListener('resize', apply);  // Safari's toolbars come and go

    return {
        apply,
        show(on) {
            if (root.hidden === !on) return;  // already so
            root.hidden = !on;
            if (!on) { letGo(); buttons.forEach(({ id, b }) => { b.classList.remove('down'); input.release(id); }); }
        },
        start(fighter) {
            for (const { id, name, b } of buttons) {
                const move = fighter.moves[id];
                if (['signature', 'special', 'ultimate'].includes(id)) { name.textContent = move.name; b.setAttribute('aria-label', move.name); }
            }
            root.style.setProperty('--element', '#' + fighter.accent.toString(16).padStart(6, '0'));
        },
        // Cooldowns sweep round each button; Grab only shows when it would do something
        update(match) {
            const [me, foe] = match.fighters;
            for (const { id, b, cover } of buttons) {
                const move = me.def.moves[id];
                if (!move) continue;
                const wait = id === 'ultimate' ? 1 - me.ult / RULES.ult : move.cooldown ? (me.cool[id] || 0) / move.cooldown : 0;
                cover.style.setProperty('--wait', Math.round(Math.max(0, wait) * 360) + 'deg');
                b.classList.toggle('off', !!move.energy && me.energy < move.energy);
                b.classList.toggle('ready', id === 'ultimate' && me.ult >= RULES.ult);
            }
            buttons.find(s => s.id === 'lock').b.classList.toggle('on', !!me.locked);
            const dx = foe.pos.x - me.pos.x, dz = foe.pos.z - me.pos.z;
            const near = Math.hypot(dx, dz) < me.def.moves.grab.range + 0.4 && (me.locked || Math.abs(angleGap(Math.atan2(dx, dz), me.face)) < 1.2);
            buttons.find(s => s.id === 'grab').b.hidden = !(near && foe.state === 'block');
        },
    };
}
