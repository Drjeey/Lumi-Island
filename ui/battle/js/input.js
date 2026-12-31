// Keyboard, mouse and gamepad, turned into the match's buttons. Keys only reach this page while it has focus,
// so they never clash with Lumi's own global shortcuts (which all need Ctrl, Alt or Win).
import { ACTIONS } from './data.js';
import { emptyInput } from './sim.js';

export const defaultKeys = () => Object.fromEntries(ACTIONS.map(([id, , codes]) => [id, [...codes]]));
// Standard gamepad layout
const PAD = { jump: 0, dodge: 1, light: 2, heavy: 3, block: 4, ranged: 5, grab: 6, signature: 7, lock: 10, sprint: 11, special: 12, ultimate: 13 };

export const keyName = code => ({ Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Space: 'Space', ShiftLeft: 'Shift', Semicolon: ';' }[code] || code.replace(/^(Key|Digit|Arrow)/, ''));

// Which controllers there are: phones (ui/app-pads.js) and real ones look the same here
export const allPads = () => (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(Boolean);

// The second player: a controller alone, with no keys
export function createPadInput() {
    let before = [];
    return {
        read(cameraYaw, pad) {
            const out = emptyInput(), buttons = pad ? pad.buttons.map(b => b.pressed) : [];
            for (const k in out) if (typeof out[k] === 'boolean') out[k] = !!buttons[PAD[k]];
            let x = pad && Math.hypot(pad.axes[0], pad.axes[1]) > 0.2 ? pad.axes[0] : 0, y = pad && Math.hypot(pad.axes[0], pad.axes[1]) > 0.2 ? -pad.axes[1] : 0;
            const len = Math.hypot(x, y);
            if (len > 1) { x /= len; y /= len; }
            out.mx = Math.cos(cameraYaw) * x - Math.sin(cameraYaw) * y;
            out.mz = -Math.sin(cameraYaw) * x - Math.cos(cameraYaw) * y;
            const lock = !!buttons[PAD.lock] && !before[PAD.lock], pause = !!buttons[9] && !before[9];
            before = buttons;
            return { buttons: out, lock, pause };
        },
    };
}

export function createInput(canvas, settings) {
    const held = new Set(), tapped = new Set();
    let listening = null, dragX = null, turnBy = 0, padPrev = [];
    const stick = { x: 0, y: 0 };  // the touch stick
    const bound = code => ACTIONS.some(([id]) => settings.keys[id].includes(code));

    function down(code, e) {
        if (listening) { e.preventDefault(); const done = listening; listening = null; done(code); return; }
        held.add(code); tapped.add(code);
    }
    addEventListener('keydown', e => {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        if (!listening && e.target !== canvas && e.target !== document.body) return;  // menus keep their own keys
        if (bound(e.code)) e.preventDefault();
        down(e.code, e);
    });
    addEventListener('keyup', e => held.delete(e.code));
    canvas.addEventListener('pointerdown', e => {
        canvas.focus();
        if (e.pointerType === 'touch') return;  // a finger on the scenery is not a mouse click
        if (e.button === 1) { dragX = e.clientX; e.preventDefault(); return; }
        down('Mouse' + e.button, e);
    });
    addEventListener('pointerup', e => { held.delete('Mouse' + e.button); if (e.button === 1) dragX = null; });
    addEventListener('pointermove', e => { if (dragX !== null) { turnBy += (dragX - e.clientX) * 0.006; dragX = e.clientX; } });
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('blur', () => { held.clear(); dragX = null; });

    const on = id => held.has('Touch:' + id) || tapped.has('Touch:' + id) || settings.keys[id].some(c => held.has(c) || tapped.has(c));

    return {
        listen(done) { listening = done; },
        clear() { held.clear(); tapped.clear(); stick.x = stick.y = 0; },
        // Touch controls press the same actions as keys
        press(id) { if (!held.has('Touch:' + id)) { held.add('Touch:' + id); tapped.add('Touch:' + id); } },
        release(id) { held.delete('Touch:' + id); },
        stick(x, y) { stick.x = x; stick.y = y; },
        turn(amount) { turnBy += amount; },
        // cameraYaw turns "up the screen" into a direction in the arena
        // pad: this player's controller, null for none; the first one there is when left out
        read(cameraYaw, pad = allPads()[0]) {
            const buttons = pad ? pad.buttons.map(b => b.pressed) : [];
            const padOn = id => !!buttons[PAD[id]];
            const out = emptyInput();
            for (const k in out) if (typeof out[k] === 'boolean') out[k] = on(k) || padOn(k);
            let x = (on('right') ? 1 : 0) - (on('left') ? 1 : 0), y = (on('up') ? 1 : 0) - (on('down') ? 1 : 0);
            if (pad) { if (Math.abs(pad.axes[0]) > 0.2) x = pad.axes[0]; if (Math.abs(pad.axes[1]) > 0.2) y = -pad.axes[1]; }
            if (stick.x || stick.y) { x = stick.x; y = stick.y; }
            const len = Math.hypot(x, y);
            if (len > 1) { x /= len; y /= len; }
            out.mx = Math.cos(cameraYaw) * x - Math.sin(cameraYaw) * y;
            out.mz = -Math.sin(cameraYaw) * x - Math.cos(cameraYaw) * y;
            const lock = tapped.has('Touch:lock') || tapped.has(settings.keys.lock[0]) || tapped.has(settings.keys.lock[1]) || (padOn('lock') && !padPrev[PAD.lock]);
            const pause = tapped.has('Escape') || tapped.has('KeyP') || (buttons[9] && !padPrev[9]);
            let turn = turnBy + ((on('camLeft') ? 1 : 0) - (on('camRight') ? 1 : 0)) * 0.035;
            if (pad && Math.abs(pad.axes[2] || 0) > 0.2) turn -= pad.axes[2] * 0.04;
            turnBy = 0;
            padPrev = buttons;
            tapped.clear();
            return { buttons: out, lock, pause, turn, any: len > 0 || buttons.some(Boolean) };
        },
    };
}
