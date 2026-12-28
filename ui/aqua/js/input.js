// Keyboard, mouse and gamepad. Click the scene to look around with the mouse; dragging works too, for anyone
// whose browser or taste does not lock the pointer.
const KEYS = {
    forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    up: ['Space'], down: ['KeyC', 'ControlLeft'], fast: ['ShiftLeft', 'ShiftRight'], burst: ['KeyQ', 'Mouse2'], use: ['KeyE'], journal: ['KeyJ'], call: ['KeyR'], tool: ['KeyF'], view: ['KeyV'], sense: ['KeyX'], pulse: ['KeyG'], door: ['KeyT'], photo: ['KeyO'],
};
export function createInput(canvas, settings, { onLock }) {
    const held = new Set(), tapped = new Set();
    let mx = 0, my = 0, drag = null, padWas = [], stick = null;
    const keys = Object.values(KEYS).flat(), on = id => KEYS[id].some(c => held.has(c) || tapped.has(c));
    addEventListener('keydown', e => {
        if (e.altKey || e.metaKey || e.target !== canvas && e.target !== document.body) return;  // menus keep their own keys
        if (keys.includes(e.code)) e.preventDefault();
        if (!e.repeat) { held.add(e.code); tapped.add(e.code); }
    });
    addEventListener('keyup', e => held.delete(e.code));
    addEventListener('blur', () => { held.clear(); drag = null; });
    canvas.addEventListener('pointerdown', e => {
        canvas.focus();
        if (e.button === 2) { held.add('Mouse2'); tapped.add('Mouse2'); return; }
        if (drag && e.pointerType === 'touch') return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, k: e.pointerType === 'touch' ? 2 : 1 }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
        if (e.pointerType === 'mouse' && document.pointerLockElement !== canvas && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {} }
    });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType !== 'touch') held.delete('Mouse' + e.button); if (drag && drag.id === e.pointerId) drag = null; });
    addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('pointermove', e => {
        if (document.pointerLockElement === canvas) { mx += e.movementX; my += e.movementY; }
        else if (drag && drag.id === e.pointerId) { mx += (e.clientX - drag.x) * drag.k; my += (e.clientY - drag.y) * drag.k; drag.x = e.clientX; drag.y = e.clientY; }
    });
    document.addEventListener('pointerlockchange', () => onLock(document.pointerLockElement === canvas));
    return {
        clear() { held.clear(); tapped.clear(); mx = my = 0; drag = null; },
        // for touch.js: its buttons press the same keys
        press(code) { held.add(code); tapped.add(code); }, release(code) { held.delete(code); }, stick(v) { stick = v; },
        free() { if (document.pointerLockElement) document.exitPointerLock(); },
        read(dt) {
            const pad = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean), b = pad ? pad.buttons.map(x => x.pressed) : [], just = i => b[i] && !padWas[i];
            const dead = v => (Math.abs(v || 0) > 0.16 ? v : 0);
            let x = (on('right') ? 1 : 0) - (on('left') ? 1 : 0), y = (on('forward') ? 1 : 0) - (on('back') ? 1 : 0), dx = mx * 0.0026 * settings.look, dy = my * 0.0026 * settings.look;
            if (stick) { x = x || stick.x; y = y || stick.y; }
            if (pad) { x = x || dead(pad.axes[0]); y = y || -dead(pad.axes[1]); dx += dead(pad.axes[2]) * dt * 2.8 * settings.look; dy += dead(pad.axes[3]) * dt * 2.1 * settings.look; }
            const out = { x, y, up: on('up') || !!b[0], down: on('down') || !!b[1], fast: on('fast') || !!(stick && stick.run) || !!b[7] || !!b[10], burst: on('burst') || !!b[2], use: tapped.has('KeyE') || !!just(3), journal: tapped.has('KeyJ') || !!just(8), call: tapped.has('KeyR') || !!just(4), tool: tapped.has('KeyF') || !!just(5), view: tapped.has('KeyV') || !!just(11), pause: tapped.has('KeyP') || !!just(9), sense: tapped.has('KeyX') || !!just(12), pulse: tapped.has('KeyG') || !!just(6), door: tapped.has('KeyT') || !!just(13), photo: tapped.has('KeyO') || !!just(15), turnX: dx, turnY: settings.invert ? dy : -dy };
            mx = my = 0; padWas = b; tapped.clear();
            return out;
        },
    };
}
