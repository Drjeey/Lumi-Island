// The Crystal Caves as data: a hollow hill, the crystals in it, the beams of light and the mirrors that turn them.
// The rock is one solid with the halls and tunnels taken out, made into triangles once. Physics and drawing share them.
// Drawn by crystals.js, solid through physics.js, told by story.js. No browser needed.
import { floorAt, noise, random, smooth, CAVES, inCaves, LAKE, LEDGE, RIVER, PEOPLE, shells } from './world.js';

const PI = Math.PI;
// --- the hill and what is hollow in it. A room: middle, half sizes. A tunnel: points and how wide ---
const HILL = [[0, 14], [0.35, 11.5], [0.6, 7.5], [0.8, 3], [0.9, -0.5], [1, -8], [1.25, -32]];
function hillTop(d) { let i = 0; while (i < HILL.length - 2 && d > HILL[i + 1][0]) i++; const [a, h] = HILL[i], [b, k] = HILL[i + 1]; return h + (k - h) * (d - a) / (b - a); }
export const HALLS = {
    hall: { x: -74, y: -7, z: -22, rx: 7.4, ry: 5.4, rz: 7 }, lake: { x: LAKE.x, y: -2, z: LAKE.z, rx: 10.5, ry: 11.5, rz: 9.6 }, mirrors: { x: -90, y: -8.4, z: -49, rx: 11.6, ry: 6, rz: 8.4 },
    nook: { x: -75.6, y: -7.6, z: -40, rx: 4.6, ry: 4.4, rz: 4.4 }, hoard: { x: -107.6, y: -7, z: -37, rx: 4.4, ry: 4.6, rz: 4.6 },
};
export const TUNNELS = [
    { r: 3, points: [[-56, -6, -25], [-64, -6.4, -24.4], [-69, -7, -23]] },                                                    // the way in
    { r: 2.2, points: [[-79, -7.8, -20], [-84, -7.8, -16.6], [-89, -7.6, -17.4], [-91, -7.2, -22]] },                         // bends to the lake
    { r: 2.1, points: [[-76, -8.2, -27], [-76, -8.2, -37]] },                                                                 // behind the wall of crystal
    { r: 1.9, points: [[-77, -8.4, -42.5], [-79, -9, -47.5], [-83, -9.6, -48.5]] },                                           // from the nook to the mirrors
    { r: 2.1, points: [[-92, -9.4, -43], [-92, -9.2, -37]] },                                                                 // the round window
    { r: 2.1, points: [[-99, -8, -34], [-104.5, -7.8, -36.3]] },                                                              // to the treasure
    { r: 2.4, points: RIVER.map(p => [p.x, p.y, p.z]).concat([[-64, -7, -3]]) },
    { r: 1.7, points: [[-94.5, 6, -32.5], [-95.5, 22, -33]] },                                                                // where the sky looks in
];
// Metres of open space round a point: above 0 inside a hall or tunnel, below 0 in rock. Only halls count, not the sea outside
export function hollow(x, y, z) {
    let best = -99;
    for (const k in HALLS) {
        const h = HALLS[k], dx = (x - h.x) / h.rx, dy = (y - h.y) / h.ry, dz = (z - h.z) / h.rz, m = Math.min(h.rx, h.ry, h.rz);
        const q = Math.sqrt(dx * dx + dy * dy + dz * dz), d = (1 - q) * m; if (d > best) best = d;
    }
    for (const t of TUNNELS) for (let i = 1; i < t.points.length; i++) {
        const [ax, ay, az] = t.points[i - 1], [bx, by, bz] = t.points[i], ex = bx - ax, ey = by - ay, ez = bz - az;
        const u = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / (ex * ex + ey * ey + ez * ez)));
        const d = t.r - Math.hypot(x - ax - ex * u, y - ay - ey * u, z - az - ez * u); if (d > best) best = d;
    }
    if (best < -3) return best;
    return best + (noise(x * 0.34 + y * 0.21, z * 0.34 - y * 0.27, 64) - 0.42) * 1.1 + (noise(x * 0.9 + y * 0.6, z * 0.9 + y * 0.5, 65) - 0.5) * 0.35;
}
// How deep inside the outer skin of the hill a point is, above 0 when it is within
export function buried(x, y, z) {
    const lump = (noise(x * 0.13, z * 0.13, 66) - 0.5) * 0.16 + (noise(x * 0.4 + y * 0.2, z * 0.4 - y * 0.2, 67) - 0.5) * 0.09;
    return (hillTop(Math.max(0, inCaves(x, z) + lump)) - y) * 0.45;
}
// Metres of water or air between a point and the nearest rock of the hill (the sand is floorAt)
export const gapAt = (x, y, z) => Math.max(hollow(x, y, z), -buried(x, y, z));
// How far under the hill a point is: 0 outside, 1 in the dark
export const underHill = (x, y, z) => (inCaves(x, z) > 1.1 ? 0 : smooth(0.2, 1.7, buried(x, y, z)));
export const inHall = (x, y, z) => underHill(x, y, z) > 0.6 && hollow(x, y, z) > 0;
// Pushes a point out of the rock. room: how wide the animal is
export function keepOut(p, room = 0.8) {
    if (inCaves(p.x, p.z) > 1.3) return;
    const g = gapAt(p.x, p.y, p.z); if (g >= room) return;
    const e = 0.5, x = gapAt(p.x + e, p.y, p.z) - gapAt(p.x - e, p.y, p.z), y = gapAt(p.x, p.y + e, p.z) - gapAt(p.x, p.y - e, p.z), z = gapAt(p.x, p.y, p.z + e) - gapAt(p.x, p.y, p.z - e), l = Math.hypot(x, y, z) || 1, k = Math.min(1.5, room - g) / l;
    p.x += x * k; p.y += y * k; p.z += z * k;
}

// --- triangles: one point in every metre of space that the skin of the rock passes through, joined to its neighbours ---
function skin() {
    const X = -122, Y = -27, Z = -65, nx = 66, ny = 44, nz = 66, n = nx * ny * nz, at = (i, j, k) => (k * ny + j) * nx + i, v = new Float32Array(n), id = new Int32Array(n).fill(-1), pos = [], index = [];
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
        const x = X + i, z = Z + k, far = inCaves(x, z) > 1.45, ground = floorAt(x, z);
        for (let j = 0; j < ny; j++) {
            const y = Y + j, out = far ? 9 : -buried(x, y, z);
            v[at(i, j, k)] = out > 1.5 ? out : y < ground - 3 ? Math.max(out, -1) : Math.max(out, hollow(x, y, z));  // what cannot change the skin is not worked out
        }
    }
    const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], edges = [];
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const o = at(i, j, k); let open = 0; for (let c = 0; c < 8; c++) if (v[o + corner[c]] > 0) open++;
        if (!open || open === 8) continue;
        let x = 0, y = 0, z = 0, m = 0;
        for (const [a, b] of edges) { const p = v[o + corner[a]], q = v[o + corner[b]]; if (p > 0 === q > 0) continue; const u = p / (p - q); x += (a & 1) + ((b & 1) - (a & 1)) * u; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * u; z += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * u; m++; }
        id[o] = pos.length / 3; pos.push(X + i + x / m, Y + j + y / m, Z + k + z / m);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const o = at(i, j, k), s = v[o] > 0;
        if (s !== v[o + 1] > 0) quad(id[o - nx - nx * ny], id[o - nx * ny], id[o], id[o - nx], s);
        if (s !== v[o + nx] > 0) quad(id[o - nx * ny - 1], id[o - 1], id[o], id[o - nx * ny], s);
        if (s !== v[o + nx * ny] > 0) quad(id[o - 1 - nx], id[o - nx], id[o], id[o - 1], s);
    }
    // what lies well under the sand is never seen or touched
    const keep = []; for (let i = 0; i < index.length; i += 3) { let deep = true; for (let c = 0; c < 3; c++) { const a = index[i + c] * 3; if (pos[a + 1] > floorAt(pos[a], pos[a + 2]) - 1.5) deep = false; } if (!deep) keep.push(index[i], index[i + 1], index[i + 2]); }
    return { pos: new Float32Array(pos), index: new Uint32Array(keep) };
}
export const rockface = skin();

const spot = (x, z, up = 0) => ({ x, z, y: floorAt(x, z) + up });
// --- light ---------------------------------------------------------------------------------------------------------
// Two puzzles, one rule: light flies straight, and a mirror sends it on. from: where it starts, way: which way, home: what it must reach
// A mirror's face is given in eighths of a turn; half a turn looks the same, so four settings are all there are
export const PUZZLES = {
    curtain: { from: { x: -70.6, z: -26.2 }, way: 0, y: -8.3, home: { x: -76, z: -29.6, r: 1.5 }, mirrors: [{ x: -70.6, z: -18.4, start: 2 }, { x: -76, z: -18.4, start: 0 }] },
    crystal: { from: { x: -81, z: -48.4 }, way: 6, y: -10.2, home: { x: LAKE.x - 0.5, z: LAKE.z, r: 2 }, mirrors: [{ x: -86, z: -48.4, start: 0 }, { x: -86, z: -53, start: 2 }, { x: -97, z: -53, start: 3 }, { x: -97, z: -47.4, start: 0 }, { x: -92, z: -47.4, start: 2 }] },
};
for (const p of Object.values(PUZZLES)) p.mirrors.forEach(m => { m.y = floorAt(m.x, m.z); });
export const MIRRORS = Object.entries(PUZZLES).flatMap(([key, p]) => p.mirrors.map((m, i) => ({ ...m, key, i })));
const DIRS = Array.from({ length: 8 }, (_, i) => ({ x: Math.round(Math.sin(i * PI / 4)) / (i % 2 ? Math.SQRT2 : 1), z: Math.round(Math.cos(i * PI / 4)) / (i % 2 ? Math.SQRT2 : 1) }));
// Follows the light. Returns the points it passes and whether it came home. face: each mirror's setting, 0 to 3
export function shine(key, face) {
    const p = PUZZLES[key], points = [{ ...p.from }], hit = []; let { x, z } = p.from, way = p.way, last = -1;
    for (let n = 0; n < 12; n++) {
        const d = DIRS[way]; let near = 60, what = -1;
        p.mirrors.forEach((m, i) => { if (i === last) return; const along = (m.x - x) * d.x + (m.z - z) * d.z, off = Math.abs((m.x - x) * d.z - (m.z - z) * d.x); if (along > 0.2 && along < near && off < 0.5) { near = along; what = i; } });
        const home = (p.home.x - x) * d.x + (p.home.z - z) * d.z, aside = Math.abs((p.home.x - x) * d.z - (p.home.z - z) * d.x), end = home > 0 && aside < p.home.r && home < near;
        if (end) { near = home; what = -2; }
        for (let s = 0.6; s < near - (end ? p.home.r : 0.4); s += 0.4) if (hollow(x + d.x * s, p.y, z + d.z * s) < 0) { points.push({ x: x + d.x * s, z: z + d.z * s }); return { points, home: false, hit }; }
        if (what === -1) return { points: [...points, { x: x + d.x * near, z: z + d.z * near }], home: false, hit };
        x += d.x * near; z += d.z * near; points.push({ x, z }); if (what === -2) return { points, home: true, hit };
        hit.push(what); last = what;
        const turn = (2 * face[what] - way + 16 + 4) % 8;  // off the glass, as light goes
        if (turn === way) { last = what; continue; }       // edge on: it slips past
        way = turn;
    }
    return { points, home: false, hit };
}
// The wall of crystal across the hidden tunnel, and the crystal door of the treasure room
export const CURTAIN = { x: -76, z: -29.8, y: floorAt(-76, -29.8) - 0.6, half: [2.6, 2.7, 0.35], turn: 0 };
export const SEAL = { x: -101.6, z: -35.1, y: floorAt(-101.6, -35.1) - 0.8, half: [2.7, 3, 0.35], turn: Math.atan2(-5.5, -2.3) };

// --- crystals ------------------------------------------------------------------------------------------------------
// The great one stands in the lake and out of it. The rest grow in clusters: size, colour, and whether they grow from above
export const GREAT = { ...spot(LAKE.x - 0.5, LAKE.z), r: 1.7, h: 15.5 };
export const COLORS = [0x49E3FF, 0xB07BFF, 0xFF7FC4, 0x5CFFC0, 0xFFC45A, 0x6F8CFF];
const roofAt = (x, z, from) => { let y = from; while (hollow(x, y, z) > 0 && y < 14) y += 0.25; return y; };
export const CLUSTERS = [
    [-67, -21, 0.9, 0], [-78.6, -26.2, 1.1, 1], [-71, -16.6, 0.9, 3], [-73, -23, 1, 0, 1], [-81.5, -16.2, 0.8, 3], [-86.6, -18.8, 0.9, 5], [-89.6, -15.6, 0.7, 2], [-98.6, -26.8, 1.6, 1], [-99, -32.4, 1.3, 0], [-88, -36.8, 1.4, 2], [-86.6, -24, 1.3, 5],
    [-95.8, -36, 1, 3], [-81.8, -33.8, 0.7, 1], [-82, -28.6, 0.6, 2], [-96, -25.2, 1.5, 5, 1], [-87.5, -27, 1.2, 1, 1], [-90, -36.6, 1.3, 0, 1], [-98.6, -52.8, 1.3, 1], [-90, -55.6, 1.5, 5], [-82.4, -54, 1.2, 2], [-89.4, -42.8, 1, 3], [-99.6, -45.6, 1.1, 0], [-90, -50, 1.6, 1, 1],
    [-73, -42.4, 1, 4], [-78.4, -38, 0.8, 2], [-75.4, -39.6, 0.9, 4, 1], [-110, -35.2, 1, 4], [-109.8, -39.4, 1.1, 2], [-107.6, -37, 0.8, 4, 1], [-102.8, -17, 0.8, 0], [-93, -7.4, 0.8, 3], [-82, -6, 0.8, 5],
].map(([x, z, size, color, top]) => ({ x, z, size, color, top: !!top, y: top ? roofAt(x, z, -6) + 0.4 : floorAt(x, z) - 0.2 }));
// Five rare ones, each the only one of its kind
export const GEMS = [{ ...spot(-73.4, -38.6, 1.1), color: 0xFFB24A }, { x: -102.2, z: -13, y: -8.4, color: 0x7CF5D8 }, { ...spot(-89.6, -33.4, 1), color: 0xFF8FD0 }, { ...spot(-100, -49.4, 1.2), color: 0xDDE6FF }, { ...spot(-86.8, -16.9, 1.1), color: 0x9C7BFF }];
export const HOARD = { ...spot(-108.8, -37.6), turn: PI / 2 };
// Water falls from a crack high in the wall into the lake
export const FALL = { x: LAKE.x, z: LAKE.z, top: 5.2, w: 2.6, turn: Math.atan2(5.5, 3.6) };
while (hollow(FALL.x, FALL.top - 0.4, FALL.z) > 0.4) { FALL.x -= Math.sin(FALL.turn) * 0.2; FALL.z -= Math.cos(FALL.turn) * 0.2; }
// Glowing plants, on the floor of every hall and on the beach by the lake. kind: 0 cap, 1 fern, 2 lantern stalk. And threads of light from the roof
export const GLOWING = [], THREADS = [];
{
    const r = random(404), taken = [...MIRRORS.map(m => [m.x, m.z, 1.6]), ...GEMS.map(g => [g.x, g.z, 1]), ...CLUSTERS.filter(c => !c.top).map(c => [c.x, c.z, c.size * 0.9]), ...shells.map(s => [s.x, s.z, 0.8]), [PEOPLE.wick.x, PEOPLE.wick.z, 1.7], [PEOPLE.vesper.x, PEOPLE.vesper.z, 1.5], [GREAT.x, GREAT.z, 3], [HOARD.x, HOARD.z, 2]];
    for (const p of Object.values(PUZZLES)) taken.push([p.from.x, p.from.z, 1.5]);
    const rooms = Object.values(HALLS), pick = () => rooms[[0, 0, 1, 1, 1, 2, 2, 3, 4][Math.floor(r() * 9)]];
    for (let n = 0; n < 6000 && GLOWING.length < 230; n++) {
        const beach = n % 11 === 0, h = pick(), a = r() * 6.28, d = Math.sqrt(r()), x = beach ? LEDGE.x + Math.cos(a) * d * 3.4 : h.x + Math.cos(a) * d * h.rx, z = beach ? LEDGE.z + Math.sin(a) * d * 3.4 : h.z + Math.sin(a) * d * h.rz, y = floorAt(x, z);
        if (y > -7 && y < 0.35 || hollow(x, y + 0.4, z) < 0.15 || taken.some(([tx, tz, w]) => Math.hypot(tx - x, tz - z) < w)) continue;
        GLOWING.push({ x, y: y - 0.04, z, kind: y > 0 ? 0 : Math.floor(r() * 3), turn: r() * 6.28, s: (y > 0 ? 0.4 : 0.6) + r() * 0.8, color: Math.floor(r() * 4) });
    }
    for (let n = 0; n < 4000 && THREADS.length < 210; n++) {
        const h = pick(), a = r() * 6.28, d = Math.sqrt(r()) * 0.92, x = h.x + Math.cos(a) * d * h.rx, z = h.z + Math.sin(a) * d * h.rz, y = roofAt(x, z, h.y); if (y > 9) continue;
        THREADS.push({ x, y: y + 0.15, z, long: 0.7 + r() * (h === HALLS.lake ? 3 : 1.5), phase: r() * 6.28 });
    }
}
// Slow snails with a garden of crystal on their backs: each goes round and round its own small circle
export const SNAILS = [[-72, -26, 1.6], [-95.5, -33, 1.6], [-86, -44.8, 1.3], [-93.4, -51, 1.5], [-105.6, -38.6, 1]];
export function snailAt(i, t, out) { const [x, z, r] = SNAILS[i], a = t * 0.13 / r + i * 2; out.x = x + Math.cos(a) * r; out.z = z + Math.sin(a) * r; out.y = floorAt(out.x, out.z); out.yaw = -a; return out; }
