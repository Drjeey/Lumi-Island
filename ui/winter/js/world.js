// Evergreen Village: what stands where, how high the ground is, and what is solid. No drawing here, so it can be
// tested on its own. Metres; Lumi is about 1.7 tall. North is -z.
import { runAt, carve, HALF as TRACK } from './run.js';

export const RADIUS = 46;                       // how far Lumi can wander
export const ARRIVE = { x: 0, z: 41, yaw: Math.PI };
export const TREE = { x: 0, z: -3, r: 3.9, h: 14 };
export const FOUNTAIN = { x: 0, z: 11, r: 2.5 };
export const POND = { x: -26, z: 10, r: 9.5 };
export const ICE_Y = -0.3;
export const FIRE = { x: 7.6, z: 8.6, r: 0.9 };
export const SNOWMAN = { x: 10, z: 21.5, r: 0.95 };
export const SLEIGH = { x: -34, z: -12, turn: 0.7, r: 1.5 };
export const RIDE = { x: -7.4, z: 40.6, yaw: -1.05, r: 1.25 };   // where the mended sleigh waits, facing up the run
export const MAP_POST = { x: -4.4, z: 13.6, r: 0.25 }, MAILBOX = { x: 4.2, z: 12.2, r: 0.4 }, GIFT = { x: -2.2, z: 1.6 };   // the way to the other regions, where gifts are wrapped, and where one waits
export const BELL = { x: -6.6, z: 5.4, r: 0.45 };
export const GATE = { x: 0, z: 34, half: 3.3 };
export const DIG = { x: 33.5, z: -17 };         // where the ornament is buried, beside the old cabin
export const TARGETS = { x: 21.5, z: 13.5 };    // three tin cups on a fence rail

// turn: which way the front door looks (0 is +z). w along the front, d deep, h to the eaves, roof above that
const face = (x, z, tx = 0, tz = -1) => Math.atan2(tx - x, tz - z);
export const HOUSES = [
    { id: 'tavern', name: 'The Warm Mitten', x: -16.5, z: -12, w: 9.6, d: 7.2, h: 3.9, roof: 3.9, wall: 0x9A6A44, paint: 0x9E2F2B, wear: 0.42, sign: 'mug' },
    { id: 'bakery', name: "Oskar's Bakery", x: 16.5, z: -11, w: 8.4, d: 6.6, h: 3.5, roof: 3.7, wall: 0xB98B5E, paint: 0x2F6B57, wear: 0.16, sign: 'pretzel' },
    { id: 'toys', name: 'Tin & Timber Toys', x: 20.5, z: 3.5, w: 7.4, d: 6.2, h: 4.3, roof: 3.6, wall: 0x7E5638, paint: 0x35608F, wear: 0.22, sign: 'star' },
    { id: 'tove', name: "Tove's house", x: 1.5, z: -21, w: 7, d: 6, h: 3.3, roof: 3.8, wall: 0xA87A50, paint: 0xB5792C, wear: 0.25, sign: 'tree' },
    { id: 'west', name: 'Lantern Cottage', x: -14, z: 23.5, w: 6.8, d: 5.8, h: 3.2, roof: 3.6, wall: 0x8C6142, paint: 0x5B4A86, wear: 0.2 },
    { id: 'east', name: 'Robin Cottage', x: 16, z: 28, w: 6.6, d: 5.8, h: 3.2, roof: 3.7, wall: 0xA3714A, paint: 0x8E3A4C, wear: 0.2 },
    { id: 'cabin', name: 'The old cabin', x: 34, z: -22.5, w: 6, d: 5, h: 2.7, roof: 3, wall: 0x6E5A49, paint: 0x5F7F86, wear: 0.72, tx: 20, tz: -8 },
].map(h => ({ ...h, turn: face(h.x, h.z, h.tx, h.tz) }));
export const houseOf = id => HOUSES.find(h => h.id === id);
// A point in front of a house's door
export const doorOf = (h, out = 2) => ({ x: h.x + Math.sin(h.turn) * (h.d / 2 + out), z: h.z + Math.cos(h.turn) * (h.d / 2 + out) });

export const STALLS = [
    { id: 'cocoa', x: -9.6, z: -0.5, cloth: 0xB3322E }, { id: 'glass', x: 9.8, z: -3.8, cloth: 0x2F6B57 }, { id: 'knits', x: -8, z: 13.5, cloth: 0xC58A2E },
].map(s => ({ ...s, turn: face(s.x, s.z, 0, 3), w: 3.2, d: 1.7 }));

// The first is by the gate; `lit` ones already burn when Lumi arrives
export const LAMPS = [[-3.9, 30, 1], [3.9, 25, 0], [-4.2, 18, 0], [6.2, 14.2, 0], [-7.4, 9, 0], [8.4, 1.8, 0], [-7.4, -7.5, 0], [6.6, -12.5, 0], [-17.6, 9.5, 0], [22.5, -5, 0]]
    .map(([x, z, lit], id) => ({ id, x, z, lit: !!lit, r: 0.3 }));
export const BENCHES = [[-4.6, 9.4, 1.9], [4.4, 15.6, -2.4], [5.2, -7.6, -0.75], [-16.2, 13.5, -1.45]].map(([x, z, turn], id) => ({ id, x, z, turn, r: 0.75 }));
export const DRIFTS = [[-9.5, 18.5], [12.4, 16], [-3.4, -14.6], [24, 21], [27, -10]].map(([x, z]) => ({ x, z, r: 1.7 }));
export const LOGS = [{ x: 26.5, z: -14.8, turn: 0.4, r: 0.6 }, { x: -20, z: -24, turn: 1.9, r: 0.6 }];
export const BARRELS = [[-10.7, -8.1], [-10, -9.2], [12, -7.2], [22.8, 8.6], [-9.9, 15.2]].map(([x, z]) => ({ x, z, r: 0.5 }));

// The five glass baubles that fell from the tree. Each lies where something in the village hints at it
export const BAUBLES = [
    { x: -30.6, z: 16.2, clue: 'Skates scratched a line across the pond, straight to its far bank.' },
    { x: -35.9, z: -9.8, clue: 'Someone left a sleigh half buried in the west. It was carrying boxes.' },
    { x: 20.6, z: -16.6, clue: 'Warm air comes out behind the bakery. Snow melts there first.' },
    { x: -13.9, z: 28.6, clue: 'Lantern Cottage has a back garden nobody has walked in.' },
    { x: 4.9, z: -26.2, clue: "Things roll downhill and stop behind Tove's house." },
].map((b, id) => ({ ...b, id }));

// Little things worth stopping for. They need no quest and only add a page to the journal
export const FINDS = [
    { id: 'sleigh', x: SLEIGH.x, z: SLEIGH.z, r: 3.2, name: 'The sleigh that stopped', text: 'One runner is cracked. The boxes are still tied on, each with a Snowfall Harbor label. Whoever drove it unharnessed the animals first, and walked.' },
    { id: 'cabin', x: 0, z: 0, at: 'cabin', r: 2.2, name: 'A warm hearth', text: 'Nobody has lived here for years. The ash in the fireplace is still warm.' },
    { id: 'lantern', x: 9.8, z: 33.2, r: 2, name: 'A broken lantern', text: 'The glass broke from the inside. The wick never burned down.' },
    { id: 'camp', x: 30, z: 7.5, r: 2.4, name: 'A camp for two', text: 'Two mugs, one blanket, and a drawing in the snow of a bird with a very long tail.' },
    { id: 'marks', x: -13, z: -23, r: 2.2, name: 'A mark in the stone', text: 'A six-pointed star inside a ring. The same mark is on the foot of the great tree, much older than the village.' },
];
{ const c = doorOf(houseOf('cabin'), 0.6), f = FINDS.find(i => i.at); f.x = c.x; f.z = c.z; }

// The fox's tracks, from the great tree to the old cabin
export const TRACKS = [[3, -5.5], [8, -8.4], [10.5, -15], [16, -19.5], [23, -17.5], [28.5, -13.4], [33.9, -15.7]];

// Pines: a thick ring outside the play area, some among the houses
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const PINES = (() => {
    const rnd = seeded(77), out = [[-7.5, -17, 1], [9.5, -19.5, 1.15], [-24.5, -4.5, 1.1], [27.2, 12.5, 1], [-8.5, 30, 1.1], [9, 35.5, 0.9], [-20.5, 29.5, 1.2], [24.5, 27, 1.1], [28, -3, 1.2], [-37.5, 4, 1.2], [-31, 21.5, 1], [-26, -14.5, 0.9], [-10.5, -28, 1.1], [13, -28.5, 1.2], [27.8, -24, 1], [40, -17, 1.1], [38.5, 1.5, 1.2]]
        .map(([x, z, s]) => ({ x, z, s, r: 0.55, spin: rnd() * 6.28 }));
    for (let i = 0; i < 900 && out.length < 150; i++) {
        const a = rnd() * Math.PI * 2, d = 47.5 + rnd() ** 1.6 * 40, x = Math.sin(a) * d, z = Math.cos(a) * d;
        if (Math.abs(x) < 6 && z > 0) continue;                      // the road in
        if (Math.hypot(x - 36, z + 33) < 6) continue;                // the way to the forest
        if (runAt(x, z, 8.4)) continue;                              // the sleigh run
        if (out.some(t => Math.hypot(t.x - x, t.z - z) < 3.1)) continue;
        out.push({ x, z, s: 0.95 + rnd() * 0.95, r: 0.6, spin: rnd() * 6.28 });
    }
    return out;
})();

// Streets as strokes: [half width, points...]. How strongly a point is on one, 0 to 1
export const STREETS = [
    [2.5, [0, 60], [0, 34], [0, 11]], [1.5, [0, 11], [-14, 9.6], [-17.5, 9.8]], [1.4, [6, 6], [14, 3.5]],
    [1.4, [-5, -7], [-13, -8.2]], [1.4, [5, -7], [12.5, -8.2]], [1.3, [1, -9], [1.5, -17]], [1.1, [-3, 17], [-10.5, 19.8]], [1.1, [3, 20], [12.5, 24.6]],
];
export const SQUARE = { x: 0, z: 3, r: 12.6 };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function streetAt(x, z) {
    let on = 1 - smooth(SQUARE.r - 1.4, SQUARE.r + 0.6, Math.hypot(x - SQUARE.x, z - SQUARE.z));
    for (const [w, ...p] of STREETS) for (let i = 1; i < p.length; i++) on = Math.max(on, 1 - smooth(w - 0.7, w + 0.5, seg(x, z, p[i - 1], p[i])));
    return on;
}

// Rolling snow, flat where people live, dipping to the pond and climbing to the woods
export function heightAt(x, z) {
    const d = Math.hypot(x, z);
    let h = (Math.sin(x * 0.19 + 1.1) * Math.cos(z * 0.16 - 0.4) + Math.sin(x * 0.08 - z * 0.11 + 2)) * 0.42 + 0.35;
    let flat = Math.max(1 - smooth(13, 21, d), streetAt(x, z));
    for (const b of HOUSES) flat = Math.max(flat, 1 - smooth(4.6, 8, Math.hypot(x - b.x, z - b.z)));
    h *= 1 - flat;
    if (!(Math.abs(x) < 9 && z > 0)) h += smooth(RADIUS - 6, RADIUS + 30, d) * 9;
    else h += smooth(RADIUS - 6, RADIUS + 30, d) * 9 * smooth(3, 9, Math.abs(x));
    if (d > RADIUS - 14) h = carve(x, z, h);
    for (const q of DRIFTS) { const k = Math.hypot(x - q.x, z - q.z) / q.r; if (k < 1) h += (1 - k * k) ** 2 * 0.85; }
    const p = Math.hypot(x - POND.x, z - POND.z);
    return h * smooth(POND.r - 0.5, POND.r + 5, p) - (1 - smooth(POND.r - 2.2, POND.r + 0.9, p)) * 0.9;
}
export const onIce = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.2 && heightAt(x, z) < ICE_Y;
export const groundAt = (x, z) => Math.max(ICE_Y * (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.5 ? 1 : 99), heightAt(x, z));

const ROUND = [MAP_POST, MAILBOX, TREE, FOUNTAIN, FIRE, SNOWMAN, SLEIGH, BELL, ...LAMPS, ...BENCHES, ...BARRELS, ...LOGS, ...PINES,
    { x: -GATE.half, z: GATE.z, r: 0.5 }, { x: GATE.half, z: GATE.z, r: 0.5 }];
const BOXES = [...HOUSES.map(h => ({ x: h.x, z: h.z, turn: h.turn, hx: h.w / 2 + 0.15, hz: h.d / 2 + 0.15, h: h.h + h.roof })), ...STALLS.map(s => ({ x: s.x, z: s.z, turn: s.turn, hx: s.w / 2, hz: s.d / 2, h: 3 })),
    { x: TARGETS.x, z: TARGETS.z, turn: -1.2, hx: 1.6, hz: 0.15, h: 1 }];
export const solids = { round: ROUND, boxes: BOXES };

// Nobody goes further than the village and the sleigh run
export function within(p, track = TRACK) {
    const d = Math.hypot(p.x, p.z); if (d <= RADIUS) return p;
    const r = runAt(p.x, p.z), out = r ? r.d - track : 99; if (out <= 0) return p;
    if (out < d - RADIUS) { p.x = r.x + (p.x - r.x) * track / r.d; p.z = r.z + (p.z - r.z) * track / r.d; } else { p.x *= RADIUS / d; p.z *= RADIUS / d; }
    return p;
}
// Moves a round body out of anything solid and keeps it in the village
export function collide(p, radius) {
    for (let pass = 0; pass < 2; pass++) {
        for (const s of ROUND) {
            const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), min = s.r + radius;
            if (d < min) { const k = min / (d || 1); p.x = s.x + (d ? dx : 1) * k; p.z = s.z + dz * k; }
        }
        for (const b of BOXES) {
            const c = Math.cos(b.turn), s = Math.sin(b.turn), dx = p.x - b.x, dz = p.z - b.z;
            let lx = dx * c - dz * s, lz = dx * s + dz * c;       // into the box's own axes
            const cx = Math.max(-b.hx, Math.min(b.hx, lx)), cz = Math.max(-b.hz, Math.min(b.hz, lz)), d = Math.hypot(lx - cx, lz - cz);
            if (d >= radius) continue;
            if (d > 1e-6) { lx = cx + (lx - cx) / d * radius; lz = cz + (lz - cz) / d * radius; }
            else if (b.hx - Math.abs(lx) < b.hz - Math.abs(lz)) lx = Math.sign(lx || 1) * (b.hx + radius); else lz = Math.sign(lz || 1) * (b.hz + radius);
            p.x = b.x + lx * c + lz * s; p.z = b.z - lx * s + lz * c;
        }
    }
    return within(p);
}

// How far from a to b (0 to 1) the view is clear of houses
export function clearView(a, b) {
    let best = 1;
    for (const h of BOXES) {
        const c = Math.cos(h.turn), s = Math.sin(h.turn), hx = h.hx + 0.35, hz = h.hz + 0.35;
        const px = (a.x - h.x) * c - (a.z - h.z) * s, pz = (a.x - h.x) * s + (a.z - h.z) * c, dx = (b.x - a.x) * c - (b.z - a.z) * s, dz = (b.x - a.x) * s + (b.z - a.z) * c;
        let t0 = 0, t1 = best;
        for (const [p, d, e] of [[px, dx, hx], [pz, dz, hz]]) {
            if (Math.abs(d) < 1e-9) { if (Math.abs(p) > e) t1 = -1; continue; }
            const u = (-e - p) / d, v = (e - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
        }
        if (t0 < t1 && t0 > 0 && a.y + (b.y - a.y) * t0 < h.h) best = t0;
    }
    // the fountain's ice, which would otherwise hang right in front of the lens
    const fx = a.x - FOUNTAIN.x, fz = a.z - FOUNTAIN.z, dx = b.x - a.x, dz = b.z - a.z, A = dx * dx + dz * dz, B = fx * dx + fz * dz, D = B * B - A * (fx * fx + fz * fz - 1.5 * 1.5);
    if (A > 0 && D > 0) { const t = (-B - Math.sqrt(D)) / A; if (t > 0 && t < best && a.y + (b.y - a.y) * t < 3.4) best = t; }
    return best;
}
