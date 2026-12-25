// The boat and the submarine: how they move, at the same fixed 60 steps a second as Lumi. No browser needed.
import { TICK, HALF, floorAt, BERTHS, SUBDOCK, DEEPEST } from './world.js';
import { waterAt } from './waves.js';

export const BOAT = { sail: 8.5, full: 13, back: 3, turn: 1.15, r: 1.45, seat: { y: 0.45, z: -0.8 }, near: 3.9 };
export const SUB = { cruise: 6.5, fast: 11, r: 1.55, near: 4.8, limit: 33, strong: 58 };  // limit: metres down, before and after the strong hull
const KEEL = 1;     // metres of water the boat needs
const RIM = HALF - 12;  // the end of the chart
const ease = rate => 1 - Math.exp(-rate * TICK), turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const homeward = p => (Math.abs(p) > RIM ? -Math.sign(p) * Math.min(14, (Math.abs(p) - RIM) * 3) : 0);

export function createBoat(physics) {
    const hull = physics.hull(BOAT.r, BERTHS[0].x, 0.55, BERTHS[0].z), v = { x: 0, y: 0, z: 0 };
    const b = { yaw: BERTHS[0].yaw, pitch: 0, roll: 0, y: 0, speed: 0, lean: 0, quick: false, tied: BERTHS[0], get x() { return hull.x; }, get z() { return hull.z; } };
    let lift = 0;
    b.place = (x, z, yaw) => { hull.place(x, 0.55, z); b.yaw = yaw; b.speed = 0; v.x = v.z = 0; b.tied = null; };
    b.home = (berth = BERTHS[0]) => { b.place(berth.x, berth.z, berth.yaw); b.tied = berth; };
    b.berthNear = () => BERTHS.find(p => Math.hypot(p.x - b.x, p.z - b.z) < 7) || null;
    b.tie = berth => { b.tied = berth; };
    // input: { x, y, fast } from whoever is at the tiller, or null when nobody is
    b.step = (input, t) => {
        const events = [];
        if (input && (input.x || input.y)) b.tied = null;
        const push = input ? input.y : 0, steer = input ? input.x : 0;
        if (b.tied) {  // the rope draws it in, gently
            const p = b.tied, k = ease(1.6); v.x = (p.x - b.x) * 1.4; v.z = (p.z - b.z) * 1.4; b.yaw = turnTo(b.yaw, p.yaw, k); b.speed += (0 - b.speed) * k;
        } else {
            const want = push > 0 ? push * (input.fast ? BOAT.full : BOAT.sail) * (b.quick ? 1.25 : 1) : push * BOAT.back;
            b.speed += (want - b.speed) * ease(Math.abs(want) > Math.abs(b.speed) ? 0.85 : 0.6);
            b.yaw -= steer * BOAT.turn * Math.min(1, 0.22 + Math.abs(b.speed) / 6) * (b.speed < -0.3 ? -1 : 1) * TICK;
            const k = ease(2.4);  // the hull slides a little before it follows the bow
            v.x += (Math.sin(b.yaw) * b.speed - v.x) * k; v.z += (Math.cos(b.yaw) * b.speed - v.z) * k;
        }
        const w = { x: v.x + homeward(b.x), y: Math.max(-4, Math.min(4, (0.55 - hull.y) * 8)), z: v.z + homeward(b.z) }, ax = w.x, az = w.z, fast = Math.hypot(w.x, w.z);
        // Her keel needs water: in the shallows the sand turns her aside and slides her back
        const sand = floorAt(b.x, b.z) + KEEL;
        if (sand > 0) { let gx = floorAt(b.x + 1, b.z) - floorAt(b.x - 1, b.z), gz = floorAt(b.x, b.z + 1) - floorAt(b.x, b.z - 1); const g = Math.hypot(gx, gz) || 1; gx /= g; gz /= g; const up = Math.max(0, w.x * gx + w.z * gz) * Math.min(1, sand * 2.5) + sand * 1.5; w.x -= gx * up; w.z -= gz * up; }
        hull.move(w);
        const lost = Math.hypot(ax - w.x, az - w.z);
        v.x += w.x - ax; v.z += w.z - az;
        if (!b.tied) { if (lost > 0.4) b.speed = v.x * Math.sin(b.yaw) + v.z * Math.cos(b.yaw); if (lost > 3 && fast > 4) events.push({ type: 'bump', x: b.x, y: 0.2, z: b.z, size: Math.min(1.4, lost / 7) }); }
        // It sits on the sea it is really on: bow, stern and both sides each ask the waves
        const s = Math.sin(b.yaw), c = Math.cos(b.yaw), at = (f, r) => waterAt(b.x + s * f - c * r, b.z + c * f + s * r, t);
        const bow = at(2.3, 0), stern = at(-2.3, 0), right = at(0, 1.2), left = at(0, -1.2), rise = Math.max(0, b.speed) / BOAT.full;
        lift += (((bow + stern + right + left) / 4 + rise * 0.12 - b.y) * 42 - lift * 8) * TICK; b.y += lift * TICK;
        b.pitch += (Math.atan2(bow - stern, 4.6) + rise * 0.09 - b.pitch) * ease(6);
        b.lean += (steer * Math.min(1, Math.abs(b.speed) / 8) * 0.2 - b.lean) * ease(3);
        b.roll += (Math.atan2(right - left, 2.4) * 0.8 - b.lean - b.roll) * ease(5);
        return events;
    };
    // Where Lumi can get out: the berth's step, dry sand close by, or over the side
    b.stepOff = () => {
        if (b.tied && b.tied.step) return { ...b.tied.step, mode: 'land' };
        let best = null;
        for (let i = 0; i < 24; i++) { const a = b.yaw + i / 24 * Math.PI * 2, d = 2.4 + (i % 3) * 1.5, x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d, y = floorAt(x, z); if (y > -0.7 && y < 2.4 && (!best || d < best.d)) best = { x, y: y + 0.15, z, d, mode: 'land' }; }
        return best || { x: b.x - Math.cos(b.yaw) * 2.6, y: waterAt(b.x, b.z, 0) - 1, z: b.z + Math.sin(b.yaw) * 2.6, mode: 'surface' };
    };
    b.seat = () => { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), z = BOAT.seat.z; return { x: b.x + s * z, y: b.y + BOAT.seat.y + Math.sin(b.pitch) * z, z: b.z + c * z }; };
    return b;
}

export function createSub(physics) {
    const hull = physics.hull(SUB.r, SUBDOCK.x, SUBDOCK.y, SUBDOCK.z), v = { x: 0, y: 0, z: 0 };
    const b = { yaw: SUBDOCK.yaw, pitch: 0, roll: 0, speed: 0, spin: 0, depth: 0, strong: false, atLimit: false, get x() { return hull.x; }, get y() { return hull.y; }, get z() { return hull.z; } };
    b.place = (x, y, z, yaw = b.yaw) => { hull.place(x, y, z); b.yaw = yaw; v.x = v.y = v.z = 0; b.speed = 0; };
    b.home = () => b.place(SUBDOCK.x, SUBDOCK.y, SUBDOCK.z, SUBDOCK.yaw);
    // input: like swimming, { x, y, yaw, pitch, up, down, fast }: forward goes where you look
    b.step = (input, t) => {
        const events = [], water = waterAt(b.x, b.z, t);
        let wx = 0, wy = 0, wz = 0, top = 0;
        if (input) {
            const cp = Math.cos(input.pitch), s = Math.sin(input.yaw), c = Math.cos(input.yaw);
            wx = c * input.x - s * input.y * cp; wz = -s * input.x - c * input.y * cp; wy = Math.sin(input.pitch) * input.y + (input.up ? 1 : 0) - (input.down ? 1 : 0);
            const l = Math.hypot(wx, wy, wz); if (l > 1) { wx /= l; wy /= l; wz /= l; }
            top = input.fast ? SUB.fast : SUB.cruise;
        } else wy = Math.sin(t * 0.9) * 0.02;
        const going = Math.hypot(wx, wy, wz) > 0.05, k = ease(going && input ? 1.7 : 1.1);
        v.x += (wx * top - v.x) * k; v.z += (wz * top - v.z) * k; v.y += (wy * (top || 1) * 0.8 - v.y) * k;
        const w = { x: v.x + homeward(b.x), y: v.y, z: v.z + homeward(b.z) }, deepest = -(b.strong ? SUB.strong : SUB.limit);
        const was = b.atLimit;
        // The hull holds it at its depth, softly, and the surface holds it under
        b.atLimit = b.y < deepest + 0.6 && wy < -0.1;
        if (b.y < deepest) w.y = Math.max(w.y, Math.min(4, (deepest - b.y) * 3)); if (b.atLimit && !was) events.push({ type: 'limit' });
        if (b.y > water - 1.1) w.y = Math.min(w.y, (water - 1.1 - b.y) * 4);
        const ax = w.x, ay = w.y, az = w.z;
        hull.move(w);
        const lost = Math.hypot(ax - w.x, ay - w.y, az - w.z);
        v.x += w.x - ax; v.y += w.y - ay; v.z += w.z - az;
        if (lost > 3.5) events.push({ type: 'bump', x: b.x, y: b.y, z: b.z, size: 0.6 });
        const flat = Math.hypot(v.x, v.z), before = b.yaw;
        if (input && input.inside) b.yaw = turnTo(b.yaw, input.yaw + Math.PI, ease(6)); else if (going && input && flat > 0.8) b.yaw = turnTo(b.yaw, Math.atan2(v.x, v.z), ease(2.6));
        const bank = Math.atan2(Math.sin(b.yaw - before), Math.cos(b.yaw - before)) / TICK;
        b.roll += (Math.max(-0.4, Math.min(0.4, -bank * 0.22)) - b.roll) * ease(3);
        b.pitch += (Math.max(-0.6, Math.min(0.6, Math.atan2(v.y, Math.max(3, flat)))) - b.pitch) * ease(3);
        b.speed = Math.hypot(v.x, v.y, v.z); b.depth = Math.max(0, water - b.y); b.spin += TICK * (1 + b.speed * 2.4);
        return events;
    };
    b.canLeave = () => b.y > -DEEPEST + 1;
    b.seat = () => ({ x: b.x + Math.sin(b.yaw) * 0.25, y: b.y - 0.26, z: b.z + Math.cos(b.yaw) * 0.25 });
    return b;
}
