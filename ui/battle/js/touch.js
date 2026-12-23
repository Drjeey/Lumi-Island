// Touch controls for phones: a stick under the left thumb, a diamond of actions under the right,
// ability buttons in an arc above it, and a drag on empty space to turn the camera. They feed the same
// input as keys do, so the fight itself knows nothing about them.
import { RULES } from './data.js';
import { angleGap } from './sim.js';

const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text !== undefined) o.textContent = text; return o; };
// [action, label, distance from the right, distance from the bottom, size]; the sizes are CSS pixels.
// Kept low (nothing above TALL) so it fits under the health bars on a phone held sideways in a browser.
export const BUTTONS = [
    ['light', 'Light', 14, 14, 80],
    ['dodge', 'Dodge', 104, 10, 58],
    ['jump', 'Jump', 18, 104, 58],
    ['heavy', 'Heavy', 88, 82, 58],
    ['block', 'Block', 172, 10, 54],
    ['ranged', 'Shot', 160, 76, 54],
    ['signature', '', 232, 10, 56],
    ['special', '', 240, 78, 56],
    ['ultimate', '', 226, 144, 62],
    ['grab', 'Grab', 154, 140, 50],
];
export const TALL = 206;  // the top of the highest button
const BARS = 62;  // room for the health bars above them
const STICK = 56;  // how far the knob travels

export function createTouch(input, settings, { onTap }) {
    const root = el('div');
    root.id = 'touch';
    root.hidden = true;
    const move = el('div', 'zone left'), look = el('div', 'zone right');
    const stick = el('div', 'stick'), knob = el('i');
    stick.append(knob);
    stick.hidden = true;
    root.append(move, look, stick);

    const buttons = BUTTONS.map(([id, label, right, bottom, size]) => {
        const b = el('button', 'tb ' + id), name = el('span', '', label), cover = el('i');
        b.type = 'button';
        b.dataset.id = id;
        b.setAttribute('aria-label', label || id);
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

    // The stick appears where the thumb lands; past its ring is a sprint
    let thumb = null;
    function steer(e) {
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
        stick.hidden = true;
        input.stick(0, 0);
        input.release('sprint');
    }
    move.addEventListener('pointerdown', e => {
        e.preventDefault();
        onTap();
        if (thumb) return;
        thumb = { id: e.pointerId, x: e.clientX, y: e.clientY };
        move.setPointerCapture(e.pointerId);
        stick.style.left = e.clientX + 'px';
        stick.style.top = e.clientY + 'px';
        stick.hidden = false;
        steer(e);
    });
    move.addEventListener('pointermove', e => { if (thumb && e.pointerId === thumb.id) steer(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) move.addEventListener(type, e => { if (thumb && e.pointerId === thumb.id) letGo(); });

    let drag = null;
    look.addEventListener('pointerdown', e => { e.preventDefault(); onTap(); drag = { id: e.pointerId, x: e.clientX }; look.setPointerCapture(e.pointerId); });
    look.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { input.turn((drag.x - e.clientX) * 0.008); drag.x = e.clientX; } });
    for (const type of ['pointerup', 'pointercancel']) look.addEventListener(type, () => { drag = null; });

    // Safari ignores the page's "no zoom" wish: taking the touches ourselves stops double-tap and pinch zoom
    root.addEventListener('touchstart', e => e.preventDefault(), { passive: false });

    function apply() {
        // Your button size, but never so big that the top buttons slide under the health bars
        root.style.setProperty('--size', Math.min(settings.touchSize, (innerHeight - BARS) / TALL));
        root.style.opacity = settings.touchSee;
        root.classList.toggle('lefty', settings.leftHanded);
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
            const dx = foe.pos.x - me.pos.x, dz = foe.pos.z - me.pos.z;
            const near = Math.hypot(dx, dz) < me.def.moves.grab.range + 0.4 && (me.locked || Math.abs(angleGap(Math.atan2(dx, dz), me.face)) < 1.2);
            buttons.find(s => s.id === 'grab').b.hidden = !(near && foe.state === 'block');
        },
    };
}
