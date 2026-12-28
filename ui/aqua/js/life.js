// Who lives in the Coral Kingdom besides the fish: turtles you can ride, shy little neighbours in the shell houses,
// and slow giants that keep to their own paths. No browser needed.
import { floorAt, flowAt, rocks, solids, HOUSES, HEART, GATE, PALE, smooth } from './world.js';
import { keepOut } from './caves.js';

const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const blocks = [...rocks, ...solids.map(b => ({ ...b, rx: b.r, ry: b.r, rz: b.r }))];

// Pushes a point out of rock, sand and air. room: how wide the animal is
export function keepClear(p, room = 1.1) {
    for (const r of blocks) {
        const dx = p.x - r.x, dy = p.y - r.y, dz = p.z - r.z, ax = r.rx + room, ay = r.ry + room, az = r.rz + room;
        if (Math.abs(dx) > ax || Math.abs(dy) > ay || Math.abs(dz) > az) continue;
        const d = Math.hypot(dx / ax, dy / ay, dz / az);
        if (d < 1 && d > 0.001) { p.x = r.x + dx / d; p.y = r.y + dy / d; p.z = r.z + dz / d; }
    }
    keepOut(p, room);
    p.y = Math.min(-1.5, Math.max(floorAt(p.x, p.z) + room, p.y));
}

// --- turtles --------------------------------------------------------------------------------------------------
// The first one goes back and forth between the lagoon and the kingdom, so following it shows the way
export const TURTLES = [
    { size: 1.15, route: [[4, -3, 13], [-3, -4.6, 28], [0, -7, 46], [GATE.x, -7.2, GATE.z], [-3, -6.5, 74], [-6, -5, 90], [3, -5, 97], [6, -5.5, 84], [2, -6.8, 72], [GATE.x, -7.2, GATE.z], [4, -6.6, 46], [10, -3.4, 26]] },
    { size: 0.9, route: [[13, -6, 70], [22, -4.2, 78], [30, -3.6, 88], [18, -5, 92], [10, -6, 80]] },
    { size: 0.75, route: [[-10, -5.5, 78], [-20, -5, 88], [-16, -5.5, 101], [-3, -5, 106], [-9, -4.5, 92]] },
];
export const RIDE = { speed: 7, seat: 0.42 };
export function createTurtle(def) {
    const [x, y, z] = def.route[0], t = { def, x, y, z, yaw: 0, pitch: 0, roll: 0, speed: 1.6, beat: 0, next: 1, mood: 'roaming', ridden: false, left: 0, rest: 0, called: 0 };
    t.call = () => { t.called = 25; t.mood = 'friendly'; t.left = 25; t.rest = 0; };  // Oona's whistle
    // lumi: { x, y, z, speed, wet, yaw }. steer: { on, x, y, z }, the way the rider points
    t.step = (dt, lumi, steer = null) => {
        const goal = def.route[t.next], dx = goal[0] - t.x, dz = goal[2] - t.z, away = Math.hypot(lumi.x - t.x, lumi.y - t.y, lumi.z - t.z);
        if (Math.hypot(dx, goal[1] - t.y, dz) < 2.6) t.next = (t.next + 1) % def.route.length;
        t.rest -= dt;
        if (t.called > 0) { t.called -= dt; if (away < 4 || t.ridden) t.called = 0; }
        // A calm Lumi close by gets company for a while; a rushing one is given room
        if (!t.ridden && t.mood === 'roaming' && lumi.wet && lumi.speed < 6 && away < 6.5 && t.rest <= 0) { t.mood = 'friendly'; t.left = 11; }
        if (t.mood === 'friendly' && ((t.left -= dt) < 0 || away > 13 && t.called <= 0)) { t.mood = 'roaming'; t.rest = 9; }
        let wx = dx, wy = goal[1] - t.y, wz = dz, want = 2.1;
        if (t.ridden) { want = RIDE.speed; if (steer && steer.on) { wx = steer.x; wy = steer.y; wz = steer.z; } }
        else if (t.mood === 'friendly') {  // beside Lumi, at its height, on whichever side it already is
            const side = Math.sign((t.x - lumi.x) * Math.cos(lumi.yaw) - (t.z - lumi.z) * Math.sin(lumi.yaw)) || 1;
            wx = lumi.x + Math.cos(lumi.yaw) * side * 2.6 + Math.sin(lumi.yaw) * 1.6 - t.x; wz = lumi.z - Math.sin(lumi.yaw) * side * 2.6 + Math.cos(lumi.yaw) * 1.6 - t.z; wy = lumi.y + 0.3 - t.y;
            want = Math.min(t.called > 0 ? 10 : 5.6, 0.5 + Math.hypot(wx, wz) * 1.1);
        }
        const flat = Math.hypot(wx, wz), quick = t.ridden ? 2.3 : 1.5, was = t.yaw;
        if (flat > 0.3) t.yaw = turn(t.yaw, Math.atan2(wx, wz), 1 - Math.exp(-dt * quick));
        t.pitch += (Math.max(-0.9, Math.min(0.9, Math.atan2(wy, Math.max(flat, 1)))) - t.pitch) * (1 - Math.exp(-dt * 2));
        t.roll += (Math.max(-0.6, Math.min(0.6, -Math.atan2(Math.sin(t.yaw - was), Math.cos(t.yaw - was)) / dt * 0.35)) - t.roll) * (1 - Math.exp(-dt * 3));
        t.speed += (want - t.speed) * (1 - Math.exp(-dt * 1.6));
        const f = Math.cos(t.pitch), edge = flowAt(t.x, t.y, t.z), pull = t.ridden ? 1 : 0;  // a rider is turned back at the edge too
        t.x += (Math.sin(t.yaw) * f * t.speed + edge.x * pull) * dt; t.y += Math.sin(t.pitch) * t.speed * dt; t.z += (Math.cos(t.yaw) * f * t.speed + edge.z * pull) * dt;
        keepClear(t, def.size + (t.ridden ? 0.5 : 0));
        if (t.ridden) t.y = Math.min(-2.5, t.y);  // room for the rider under the surface
        t.beat += dt * (1.3 + t.speed * 0.55);
    };
    return t;
}

// --- neighbours: they look out when it is calm, wave when you come to say hello, and duck when you rush -------------
export function createNeighbours() {
    const list = HOUSES.map((h, i) => ({ x: h.x + Math.sin(h.turn) * (h.r + 0.75), z: h.z + Math.cos(h.turn) * (h.r + 0.75), home: h, out: 0, wave: 0, yaw: h.turn, met: false, i }));
    for (const n of list) n.y = floorAt(n.x, n.z);
    return {
        list,
        step(dt, lumi) {
            let hello = null;
            for (const n of list) {
                const away = Math.hypot(lumi.x - n.x, lumi.y - n.y, lumi.z - n.z), rush = lumi.wet && lumi.speed > 6.5 && away < 7, close = lumi.wet && away < 5.5 && lumi.speed < 5;
                n.out += ((rush ? 0 : 1) - n.out) * (1 - Math.exp(-dt * (rush ? 14 : 1.1)));
                n.wave += ((close && n.out > 0.7 ? 1 : 0) - n.wave) * (1 - Math.exp(-dt * 5));
                n.yaw = turn(n.yaw, close ? Math.atan2(lumi.x - n.x, lumi.z - n.z) : n.home.turn, 1 - Math.exp(-dt * 4));
                if (n.wave > 0.8 && !n.met) { n.met = true; hello = n; }
                if (away > 14) n.met = false;
            }
            return hello;
        },
    };
}

// --- slow ones, on paths that only depend on the time ----------------------------------------------------------------
export const JELLIES = 16, MANTAS = 2;
export function jellyAt(i, t, out) {
    const a = i * 2.4, r = 5 + (i * 3.7) % 13, over = i % 3 ? [0, 49] : [-30, 97], beat = t * 1.1 + i * 1.7;
    out.x = over[0] + Math.cos(a + t * 0.012) * r * 1.6; out.z = over[1] + Math.sin(a + t * 0.012) * r * 0.55;
    out.y = -3.4 - (i % 5) * 0.75 + Math.sin(beat - 0.9) * 0.22 + Math.sin(t * 0.11 + i) * 0.7;
    out.beat = beat; out.size = 0.42 + (i % 4) * 0.13;
    return out;
}
export function mantaAt(i, t, out) {
    const a = t * 0.085 * (i ? -1 : 1) + i * 2.6, dir = i ? -1 : 1;
    out.x = HEART.x + Math.cos(a) * 29; out.z = HEART.z + Math.sin(a) * 19 - 2; out.y = -2.9 - i * 0.9 + Math.sin(t * 0.3 + i) * 0.45;
    out.yaw = Math.atan2(-Math.sin(a) * 29 * dir, Math.cos(a) * 19 * dir); out.beat = t * 1.7 + i * 2;
    return out;
}
// The whale goes by outside the reef, then is gone for a while. near: 0 far off to 1 passing
export const WHALE = { every: 95, pass: 52 };
export function whaleAt(t, out) {
    const s = (t + 60) % WHALE.every / WHALE.pass, back = Math.floor((t + 60) / WHALE.every) % 2;
    out.here = s < 1;
    const u = back ? 1 - s : s, k = -1.25 + u * 2.5;  // round the far side of the reef
    out.x = Math.sin(k) * 74; out.z = HEART.z - 6 + Math.cos(k) * 52; out.y = -11.5 + Math.sin(t * 0.21) * 1.2 + 6 * smooth(30, 52, out.x);  // it rises to pass over the roofs of Atlantis
    const d = back ? -1 : 1;
    out.yaw = Math.atan2(Math.cos(k) * 74 * d, -Math.sin(k) * 52 * d); out.beat = t * 0.9;
    return out;
}

// --- pale coral -----------------------------------------------------------------------------------------------
// Which patch a spin at this place would wake, or -1
export const paleNear = (x, y, z, woken) => PALE.findIndex((p, i) => !woken.includes(i) && Math.hypot(x - p.x, z - p.z) < p.r && y - p.y < 5.5);
