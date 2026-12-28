// The sea as data: the lagoon, the Coral Kingdom and the ground under Sunken Atlantis (its buildings are in city.js). Floor, rocks, jetty, floating things, shells, currents and where
// everything in the kingdom stands. No browser needed.
import { SKY_SHELLS, SKY_PEOPLE } from './skyland.js';
export const TICK = 1 / 60;
export const GRID = 256;             // height samples a side, one metre apart
export const HALF = (GRID - 1) / 2;
export const EDGE = 74;              // the lagoon's reach; past it and outside the kingdom, a current turns you back
export const KINGDOM = { x: 0, z: 86, rx: 46, rz: 33 };  // an oval plateau beyond the drop at the end of the lagoon
export const START = { x: 0, z: -15, yaw: 0 };

// --- repeatable noise -----------------------------------------------------------------------------------------
const hash = (x, z, s = 0) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
export function noise(x, z, s = 0) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = hash(ix, iz, s), b = hash(ix + 1, iz, s), c = hash(ix, iz + 1, s), d = hash(ix + 1, iz + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function random(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// --- the sea floor --------------------------------------------------------------------------------------------
// Distance from the middle of the island, and the height there: dune, beach, lagoon, then the drop
const ISLAND = { x: 0, z: -34 };
const PROFILE = [[0, 4.4], [12, 3.3], [19, 1.6], [25, 0.2], [31, -1.3], [40, -3.6], [52, -6.6], [66, -9.6], [78, -15], [96, -22], [160, -26]];
function profile(r) {
    let i = 0;
    while (i < PROFILE.length - 2 && r > PROFILE[i + 1][0]) i++;
    const slope = j => { const a = PROFILE[Math.max(0, j - 1)], b = PROFILE[Math.min(PROFILE.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
    const [x0, y0] = PROFILE[i], [x1, y1] = PROFILE[i + 1], w = x1 - x0, t = Math.min(1, (r - x0) / w), t2 = t * t, t3 = t2 * t;
    return y0 * (2 * t3 - 3 * t2 + 1) + slope(i) * w * (t3 - 2 * t2 + t) + y1 * (3 * t2 - 2 * t3) + slope(i + 1) * w * (t3 - t2);
}
// How far into the kingdom a place is: 0 in the middle, 1 at its rim
export const inKingdom = (x, z) => Math.hypot((x - KINGDOM.x) / KINGDOM.rx, (z - KINGDOM.z) / KINGDOM.rz);
export const HEART = { x: 0, z: 88 }, GARDEN = { x: 27, z: 82, r: 9 };
function plateau(x, z) {
    const dunes = (noise(x * 0.07, z * 0.07, 12) - 0.5) * 4.6 + (noise(x * 0.24, z * 0.24, 13) - 0.5) * 0.9;
    const square = 1 - smooth(9, 17, Math.hypot(x - HEART.x, z - HEART.z)), garden = 1 - smooth(7, 15, Math.hypot(x - GARDEN.x, z - GARDEN.z)), flat = Math.max(square, garden);
    return -9.2 + dunes * (1 - flat * 0.85) - square * 0.9 + garden * 3.4;
}
// Out past the lagoon: an island with a lighthouse, for the boat, and a trench, for the submarine
export const ISLET = { x: 96, z: -34, r: 17 }, TRENCH = { x: -86, z: 56, rx: 25, rz: 35 }, DEEPEST = 27;  // DEEPEST: metres down that fins will take you
const CAY = [[0, 3.4], [6, 2.7], [11, 0.9], [14, -0.7], [20, -3.4], [30, -9], [44, -24]];
function cay(r) { let i = 0; while (i < CAY.length - 2 && r > CAY[i + 1][0]) i++; const [a, h] = CAY[i], [b, k] = CAY[i + 1]; return h + (k - h) * Math.min(1, (r - a) / (b - a)); }
export const inTrench = (x, z) => Math.hypot((x - TRENCH.x) / TRENCH.rx, (z - TRENCH.z) / TRENCH.rz);
function outside(x, z, h) {
    const r = Math.hypot(x - ISLET.x, z - ISLET.z) + (noise(x * 0.09, z * 0.09, 21) - 0.5) * 5;
    if (r < 44) h += (cay(Math.max(0, r)) - h) * (1 - smooth(32, 44, r));
    const d = inTrench(x, z) + (noise(x * 0.08, z * 0.08, 22) - 0.5) * 0.3;
    if (d < 1) h -= (smooth(1, 0.68, d) * 9 + smooth(0.6, 0.3, d) * 14) * (0.92 + noise(x * 0.15, z * 0.15, 23) * 0.16);  // down to a shelf, then down again
    return h;
}
// Sunken Atlantis: a drowned city on a terrace to the east, and the old road that leads there from the kingdom
export const CITY = { x: 86, z: 80, rx: 30, rz: 28, floor: -16, hall: -14.6 }, ROAD = { a: { x: 42, z: 84 }, b: { x: 60, z: 80 } }, PLAZA = { x: 78, z: 80, r: 10 };
export const inCity = (x, z) => Math.hypot((x - CITY.x) / CITY.rx, (z - CITY.z) / CITY.rz);
// Paved places are level: how many metres outside each one a point is
const PAVED = [[69, 80, 14, 5], [82, 62, 15, 5], [86, 99, 8, 6], [101, 80, 10.5, 9.5], [103, 64, 3, 3], [71, 94, 3, 3]], past = (x, z, [px, pz, hx, hz]) => Math.max(Math.abs(x - px) - hx, Math.abs(z - pz) - hz);
function city(x, z, h) {
    const u = Math.min(1, Math.max(0, ((x - ROAD.a.x) * (ROAD.b.x - ROAD.a.x) + (z - ROAD.a.z) * (ROAD.b.z - ROAD.a.z)) / (18 * 18 + 16))), off = Math.hypot(x - ROAD.a.x - u * 18, z - ROAD.a.z + u * 4);
    const want = -9.4 + u * (CITY.floor + 9.4); if (want > h) h += (want - h) * (1 - smooth(3.5, 11, off));
    const k = 1 - smooth(0.9, 1.2, inCity(x, z)); if (k <= 0) return h;
    let far = Math.hypot(x - PLAZA.x, z - PLAZA.z) - PLAZA.r; for (const p of PAVED) far = Math.min(far, past(x, z, p));
    const drift = smooth(0, 5, far) * ((noise(x * 0.11, z * 0.11, 41) - 0.35) * 3.4 + (noise(x * 0.3, z * 0.3, 42) - 0.5) * 0.7);
    return h + (CITY.floor + drift + (CITY.hall - CITY.floor) * (1 - smooth(0, 2.4, past(x, z, PAVED[3]))) - h) * k;
}
// The Crystal Caves: a hollow hill in the west. This is the floor of its halls; the rock round them is in caves.js
export const CAVES = { x: -90, z: -32, rx: 27, rz: 28 }, LAKE = { x: -91.5, z: -30 }, LEDGE = { x: -83.6, z: -31 };
export const inCaves = (x, z) => Math.hypot((x - CAVES.x) / CAVES.rx, (z - CAVES.z) / CAVES.rz);
function caves(x, z, h) {
    const k = 1 - smooth(0.95, 1.25, inCaves(x, z)); if (k <= 0) return h;
    const mirrors = 1 - smooth(0.85, 1.25, Math.hypot((x + 90) / 11, (z + 49) / 7)), hall = 1 - smooth(6, 9, Math.hypot(x + 74, z + 22)), lake = 1 - smooth(8, 12, Math.hypot(x - LAKE.x, z - LAKE.z)), flat = Math.max(mirrors, hall);
    let y = -10.3 - mirrors * 1.7 + hall * 0.3 - lake * 1.2 + (1 - flat) * ((noise(x * 0.21, z * 0.21, 61) - 0.5) * 1.5 + (noise(x * 0.5, z * 0.5, 62) - 0.5) * 0.4);
    // a small beach by the lake, dry on top, that shelves before it drops
    const d = Math.hypot(x - LEDGE.x, z - LEDGE.z) + (noise(x * 0.4, z * 0.4, 63) - 0.5) * 0.5;
    if (d < 8) y += ((d < 5 ? 0.95 - smooth(1.6, 5, d) * 2.4 : -1.45 - smooth(5, 8, d) * 10) - y) * (1 - smooth(6.8, 8, d));
    return h + (y - h) * k;
}
// Tropical Paradise: a chain of islands behind the beach you start on, round a clear lagoon. Each island is an oval that
// rises from its shore line; the biggest has a cliff with a pool at its foot, which a channel joins to the sea
export const TROPICS = { x: 4, z: -94, rx: 66, rz: 31 };
export const inTropics = (x, z) => Math.hypot((x - TROPICS.x) / TROPICS.rx, (z - TROPICS.z) / TROPICS.rz);
export const ISLES = {
    falls: { x: -22, z: -98, rx: 20, rz: 19, top: 2.6 }, village: { x: 27, z: -88, rx: 14, rz: 11, top: 1.5 }, bar: { x: 4, z: -82.5, rx: 6, rz: 3.6, top: 0.5 },
    dot: { x: 7, z: -112, rx: 5.6, rz: 4.6, top: 1.3 }, west: { x: -53, z: -87, rx: 7, rz: 6.4, top: 1.5 }, ring: { x: 58.4, z: -104, rx: 5.4, rz: 5, top: 1.3 },
};
export const POOL = { x: -20, z: -97 }, HILL = { x: -20, z: -109, y: 8.6 }, RINGED = { x: 53, z: -101, r: 11 };
const SAND = [[-6.5, -5.4], [-3.4, -2.7], [-1.4, -0.7], [0, 0.1], [3, 0.95], [7, 1.7], [13, 2.6]], WAY = [[-34, -89, 1.7], [-36, -101, 5], [-30, -109.5, 8.6], [-26, -109.5, 8.6]];
const rise = d => { let i = 0; while (i < SAND.length - 2 && d > SAND[i + 1][0]) i++; const [a, h] = SAND[i], [b, k] = SAND[i + 1]; return h + (k - h) * Math.max(-1, Math.min(1, (d - a) / (b - a))); };
function tropics(x, z, h) {
    const m = 1 - smooth(0.88, 1.12, Math.hypot((x - TROPICS.x) / 76, (z + 97) / 30)); if (m <= 0) return h;
    const wob = (noise(x * 0.16, z * 0.16, 81) - 0.5) * 3;
    let y = -4.6 + (noise(x * 0.12, z * 0.12, 82) - 0.5) * 2 + (noise(x * 0.35, z * 0.35, 83) - 0.5) * 0.5, land = false;
    for (const i of Object.values(ISLES)) { const d = (1 - Math.hypot((x - i.x) / i.rx, (z - i.z) / i.rz)) * Math.min(i.rx, i.rz) + wob * (i.rx > 10 ? 1 : 0.35), up = Math.min(i.top, rise(d)); if (up > y) { y = up; land = true; } }
    if (land && x < 0 && x > -46) {
        // the hill, flat on top, and a way up along its western side
        const out = Math.hypot(Math.max(0, Math.abs(x - HILL.x) - 8), Math.max(0, Math.abs(z - HILL.z) - 4.6)); y = Math.max(y, y + (HILL.y - y) * (1 - smooth(0, 7.5, out)));
        let off = 99, at = 0; for (let i = 1; i < WAY.length; i++) { const [ax, az, ay] = WAY[i - 1], [bx, bz, by] = WAY[i], t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))), d = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); if (d < off) { off = d; at = ay + (by - ay) * t; } }
        y += (at - y) * (1 - smooth(1.7, 4, off));
        if (z < -103) y -= 0.4 * (1 - smooth(0.5, 1.5, Math.abs(x - HILL.x))) * smooth(-113, -111.5, z);  // the bed of the brook
        // the pool: a cliff on the hill's side, a beach on the other, and the channel out to the lagoon
        const dx = x - POOL.x, dz = z - POOL.z, d = Math.hypot(dx, dz), north = smooth(-0.1, 0.55, -dz / Math.max(d, 0.1)), r0 = 3.4 + north * 2.8, w = 5 - north * 3.9, u = Math.min(1, Math.max(0, (x + 16) / 24)), way = Math.abs(z + 94.5 - u * 3) + Math.max(0, -16 - x) * 2;
        y = Math.min(y, y + (-2.5 - y) * (1 - smooth(1.6, 4.8, way))); y += (Math.min(y, -5.4) - y) * (1 - smooth(r0, r0 + w, d));
    }
    return h + (y - h) * m;
}
// The Abyss: a canyon leads out of the bottom of the trench into a wide basin, far below everything else
export const ABYSS = { x: -90, z: 104, rx: 34, rz: 21, floor: -49 }, CANYON = [[-86, 56], [-93, 74], [-92, 94]];
export const inAbyss = (x, z) => Math.hypot((x - ABYSS.x) / ABYSS.rx, (z - ABYSS.z) / ABYSS.rz);
const offPath = (path, x, z) => { let off = 1e9; for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); off = Math.min(off, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)); } return off; };
function abyss(x, z, h) {
    if (x > -48 || z < 40) return h;
    const rough = (noise(x * 0.13, z * 0.13, 91) - 0.5), way = offPath(CANYON, x, z) + rough * 3, cut = -47 + rough * 2.4;
    if (cut < h) h += (cut - h) * (1 - smooth(4.6, 9.5, way));
    const k = 1 - smooth(0.76, 1.02, inAbyss(x, z) + rough * 0.12), low = ABYSS.floor + (noise(x * 0.1, z * 0.1, 92) - 0.5) * 4.4 + (noise(x * 0.34, z * 0.34, 93) - 0.5) * 0.9;
    return low < h ? h + (low - h) * k : h;
}
// The Forgotten Ocean: a grey plain of wrecks in the north-west, and in it the Well, which goes down much further
export const FORGOTTEN = { x: -96, z: -97, rx: 30, rz: 28, floor: -23 }, WELL = { x: -104, z: -103, r: 7, floor: -44 };
export const inForgotten = (x, z) => Math.hypot((x - FORGOTTEN.x) / FORGOTTEN.rx, (z - FORGOTTEN.z) / FORGOTTEN.rz);
function forgotten(x, z, h) {
    const k = 1 - smooth(0.82, 1.06, inForgotten(x, z)); if (k <= 0) return h;
    const y = FORGOTTEN.floor + (noise(x * 0.08, z * 0.08, 95) - 0.5) * 5 + (noise(x * 0.27, z * 0.27, 96) - 0.5) * 1.1, d = Math.hypot(x - WELL.x, z - WELL.z);
    return h + (y - h) * k + (WELL.floor - FORGOTTEN.floor) * (1 - smooth(WELL.r - 1.5, WELL.r + 2, d));
}
function shape(x, z) { return forgotten(x, z, abyss(x, z, tropics(x, z, caves(x, z, city(x, z, outside(x, z, shore(x, z))))))); }
function shore(x, z) {
    const r = Math.hypot(x - ISLAND.x, z - ISLAND.z) + (noise(x * 0.055, z * 0.055, 1) - 0.5) * 9;
    const base = profile(Math.max(0, r)), sea = smooth(1, 7, -base);
    const open = base + sea * ((noise(x * 0.09, z * 0.09, 2) - 0.5) * 3.2 + (noise(x * 0.27, z * 0.27, 3) - 0.5) * 0.8), k = 1 - smooth(0.88, 1.14, inKingdom(x, z));
    return k > 0 ? open + (plateau(x, z) - open) * k : open;
}
const samples = new Float32Array(GRID * GRID);
for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) samples[j * GRID + i] = shape(i - HALF, j - HALF);
export const heights = samples;
// The same two triangles a square as the physics and the drawing, so nothing floats or sinks into the sand
export function floorAt(x, z) {
    const u = Math.min(GRID - 1.001, Math.max(0, x + HALF)), v = Math.min(GRID - 1.001, Math.max(0, z + HALF));
    const i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, n = j * GRID + i;
    const a = samples[n], d = samples[n + GRID + 1];
    return fx > fz ? a + (samples[n + 1] - a) * fx + (d - samples[n + 1]) * fz : a + (samples[n + GRID] - a) * fz + (d - samples[n + GRID]) * fx;
}

// --- rocks ----------------------------------------------------------------------------------------------------
// How far a rock's skin sits from its centre in a direction: drawing and physics both use it
export function rockSkin(x, y, z, seed) { return 0.82 + 0.3 * noise(x * 1.7 + seed * 3.1, z * 1.7 + y * 2.3, seed); }
export const rocks = [];
const rock = (x, y, z, rx, ry = rx, rz = rx) => rocks.push({ x, y, z, rx, ry, rz, seed: rocks.length + 1 });
function arch(x, z, turn, radius, thick, sink) {
    const n = Math.ceil(Math.PI * radius / (thick * 1.05)), ground = floorAt(x, z);
    for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI, side = Math.cos(a) * radius, wx = x + Math.cos(turn) * side, wz = z - Math.sin(turn) * side;
        rock(wx, ground - sink + Math.sin(a) * radius, wz, thick * 1.12, thick, thick * 1.12);
    }
}
export const ARCH = { x: 15, z: 13 };
arch(ARCH.x, ARCH.z, 0.5, 4, 1.35, 0.4);
// The grotto: arches close enough together to make a tunnel, with gaps that let light in
export const GROTTO = { x: -29, z: 28, turn: 0.6 };
for (let i = -2; i <= 2; i++) arch(GROTTO.x + Math.sin(GROTTO.turn) * i * 3.1, GROTTO.z + Math.cos(GROTTO.turn) * i * 3.1, GROTTO.turn, 5.4, 1.9, 1);
// Two stacks that stand out of the sea, and loose boulders
rock(40, -4, 2, 5, 9, 5); rock(44, -6, 8, 4, 6, 4); rock(-46, -5, -2, 5.5, 9, 4.6);
{
    const r = random(77);
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 38 + r() * 34, x = Math.cos(a) * d * 0.95, z = ISLAND.z + Math.abs(Math.sin(a)) * d + 8, s = 0.6 + r() * 1.5; rock(x, floorAt(x, z) + s * 0.25, z, s * 1.2, s * 0.85, s); }
}
export const LAGOON_ROCKS = rocks.length;
// Where coral grows thickest in the lagoon
export const BEDS = (() => { const r = random(41); return Array.from({ length: 17 }, () => ({ x: (r() - 0.5) * 78, z: 5 + r() * 40 })); })();

// --- the Coral Kingdom's stone: a gate, a winding tunnel, a hidden room, and outcrops -----------------------------
export const GATE = { x: 0, z: 60, radius: 7.6 };
arch(GATE.x, GATE.z, 0, GATE.radius, 1.9, 0.6);
// The tunnel bends, so you cannot see the far end from the way in
export const TUNNEL = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 1.45; return { x: -15 - Math.sin(a) * 19, z: 90 - Math.cos(a) * 19, turn: Math.PI * 1.5 + a }; });
for (const t of TUNNEL) arch(t.x, t.z, t.turn, 4.3, 1.55, 0.7);
// Rings of stone closing over a round room, with a hole in the top for the light and a door behind a curtain of kelp
export const ROOM = { x: 22, z: 102, r: 6.6, door: Math.PI * 1.25 };  // door: which way out, as x = sin, z = cos
{
    const y = floorAt(ROOM.x, ROOM.z) - 0.6;
    for (const [lift, n, size] of [[0.1, 14, 2.15], [0.62, 11, 2.2], [1.08, 6, 2.1]]) for (let i = 0; i < n; i++) {
        const a = ROOM.door + (i + (lift < 0.5 ? 0.5 : 0)) / n * Math.PI * 2;
        if (lift < 0.5 && (i === 0 || i === n - 1)) continue;  // the door
        rock(ROOM.x + Math.sin(a) * Math.cos(lift) * ROOM.r, y + Math.sin(lift) * ROOM.r, ROOM.z + Math.cos(a) * Math.cos(lift) * ROOM.r, size);
    }
}
for (const [x, z, w, h] of [[-10.5, 62, 2.6, 4.4], [11, 62, 2.4, 3.6], [-27, 66, 3, 2.6], [-20, 107, 3.4, 4.8], [-24, 103, 2.4, 2.8], [33, 68, 3.2, 3.8], [38, 90, 2.8, 5.2], [35, 101, 2.6, 2.6], [2, 112, 4, 3.4], [-5, 72, 1.5, 1.1]]) rock(x, floorAt(x, z) + h * 0.35, z, w, h, w * 0.92);

// --- the rocks of Tropical Paradise: a ring that hides a lagoon, shut above the water and open below it, and the cliff's shoulders ---
export const RINGDOOR = 2;  // which stone of the ring is lifted: the way in is under it
for (let i = 0; i < 14; i++) { const a = -2.6 + i / 14 * Math.PI * 2, x = RINGED.x + Math.sin(a) * RINGED.r, z = RINGED.z + Math.cos(a) * RINGED.r; if (i === RINGDOOR) rock(x, 1.9, z, 3.6, 2.9, 3.2); else rock(x, 0.6, z, 3.2, 6.2 + (i % 3) * 0.7, 3.2); }
for (const [x, z, w, h, y] of [[-27.6, -101.4, 2.4, 7.6, 1.2], [-12.6, -101.6, 2.4, 7.2, 1.1], [-28.2, -97.4, 1.7, 2.9, 0.9], [-11.6, -98.2, 1.4, 1.9, 0.4], [0.5, -103.5, 1.6, 1.7], [-44, -95, 1.6, 1.4], [40.5, -92, 1.5, 1.6], [12.5, -109, 1.1, 1], [-59.5, -88.5, 1.5, 1.7], [22, -98.5, 1.3, 1.1]]) rock(x, y ?? floorAt(x, z) + h * 0.35, z, w, h, w * 0.9);

// The old door: a small round vault facing the square, shut by a slab until its four stones are rung in order
export const VAULT = { x: 25, z: 66.5, r: 5.3, door: Math.atan2(-25, 21) };
VAULT.y = floorAt(VAULT.x, VAULT.z);
for (const [lift, n, size] of [[0.1, 12, 1.75], [0.66, 9, 1.75], [1.16, 5, 1.6], [1.57, 1, 1.5]]) for (let i = 0; i < n; i++) {
    const a = VAULT.door + (i + (lift < 0.5 ? 0.5 : 0)) / n * Math.PI * 2;
    if (lift < 0.5 && (i === 0 || i === n - 1) || lift === 0.66 && i === 0) continue;  // the doorway, two stones high
    rock(VAULT.x + Math.sin(a) * Math.cos(lift) * VAULT.r, VAULT.y + (lift < 0.5 ? -0.2 : 0.35) + Math.sin(lift) * VAULT.r, VAULT.z + Math.cos(a) * Math.cos(lift) * VAULT.r, size);
}
const before = (out, side) => { const x = VAULT.x + Math.sin(VAULT.door) * out + Math.cos(VAULT.door) * side, z = VAULT.z + Math.cos(VAULT.door) * out - Math.sin(VAULT.door) * side; return { x, z, y: floorAt(x, z) }; };
export const SLAB = { ...before(VAULT.r - 0.1, 0), half: [2.5, 2.6, 0.4], turn: VAULT.door };
export const CHIMES = [-5.4, -1.9, 1.9, 5.4].map(s => before(VAULT.r + 5.4 - Math.abs(s) * 0.35, s));

// Shell houses round the square, each looking at the Heart coral in the middle
export const HOUSES = [-2.45, -1.6, -0.75, 0.75, 1.6, 2.45].map((a, i) => { const d = 10.5 + (i % 2) * 1.4, x = HEART.x + Math.sin(a) * d, z = HEART.z + Math.cos(a) * d; return { x, z, y: floorAt(x, z), r: 1.55 + (i % 3) * 0.22, turn: a + Math.PI }; });
// Who you can talk to besides the shellfolk, and where they are. turn: the way they face when nobody is near
const stand = (x, z, turn, r) => ({ x, z, y: floorAt(x, z), turn, r });
export const PEOPLE = { pinch: stand(8.6, -15.5, 2.9, 0.5), marlow: stand(-6.9, 88, 1.9, 1.35), fern: stand(19.4, 83.4, -1.9, 0.4), pip: stand(94, -29.5, -1.2, 0.45), oona: { ...before(VAULT.r + 9.5, 4), turn: VAULT.door + Math.PI, r: 0.9 },
    bram: stand(61.5, 84, -1.3, 0.95), orin: stand(80.5, 61.2, 0.2, 0.7), sela: stand(105.5, 74.5, -0.9, 0.5),
    wick: stand(-78.6, -22.6, 1.5, 0.5), vesper: stand(-82.4, -31.6, -1.4, 0.4),
    nell: stand(-86.6, 96.6, 0.4, 0.75), odo: stand(-105.8, 104.2, 1.9, 0.75), captain: stand(-93.6, -86, 0.9, 0.6), isla: stand(-89.4, -99.4, -1.2, 0.5), ...SKY_PEOPLE,
    juno: stand(22.6, -80, 0.5, 0.45), kelo: stand(36, -83.6, 0.6, 0.4), bo: stand(-23.4, -88.6, 2.6, 0.75) };
// Buried treasure, the baby seahorses' hiding places, and the stands where finds are put on show
const spot = (x, z, up = 0) => ({ x, z, y: floorAt(x, z) + up });
export const DIGS = { grotto: spot(-23, 37), towers: spot(33, 1), tall: spot(-16.5, 111) };
export const BABIES = [spot(TUNNEL[5].x, TUNNEL[5].z, 1.6), spot(17, 93.5, 1.1), spot(8.5, 55.5, 1.2)];
export const STANDS = [0.8, 2.4, 3.95, 5.5].map(a => spot(HEART.x + Math.sin(a) * 3.7, HEART.z + Math.cos(a) * 3.7));
// --- boat, submarine and what they are for ---
export const LIGHTHOUSE = { x: 97, z: -33, r: 1.7, h: 9 }; LIGHTHOUSE.y = floorAt(LIGHTHOUSE.x, LIGHTHOUSE.z);
export const BERTHS = [{ x: 16.7, z: 1, yaw: 0, name: 'the jetty', step: { x: 13.6, y: 1.15, z: 1 } }, { x: 78.6, z: -33, yaw: Math.PI, name: 'the lighthouse island' }, { x: 29.8, z: -72.4, yaw: 0, name: 'Lantern Landing', step: { x: 26.6, y: 1.15, z: -72.4 } }];  // step: where Lumi gets out
export const SUBDOCK = { ...spot(9.5, 75.5, 2.6), yaw: Math.PI };
export const PARTS = [spot(106, -47.5, 0.7), spot(TUNNEL[2].x, TUNNEL[2].z, 0.8), spot(-52, 4, 0.7)];
export const COINS = [spot(-9, 26), spot(25, 29), spot(-33, 86), spot(19, 100), spot(86, -19.8)];
export const IRON = [spot(-68, 45, 0.9), spot(-80, 84, 0.9), spot(-104, 40, 0.9)];
export const LAMP = spot(TRENCH.x, TRENCH.z, 1.6);
// Great stones of the trench: leaning pillars on the shelf, and an arch to pass under on the way down
for (const [x, z, w, h] of [[-72, 58, 3, 9], [-74, 70, 2.6, 7], [-100, 66, 3.4, 11], [-98, 50, 2.6, 8], [-80, 36, 3, 8], [-82.5, 76.5, 2.8, 9], [-88, 31, 2.4, 6]]) rock(x, floorAt(x, z) + h * 0.55, z, w, h, w * 0.9);
arch(-85, 46, 0.4, 6.5, 1.9, 0.8);
// A round room of stone with one doorway. door: which way it looks
function den(p, sizes = [2, 2, 1.9]) {
    for (const [lift, n, size] of [[0.1, 13, sizes[0]], [0.64, 10, sizes[1]], [1.12, 6, sizes[2]], [1.57, 1, sizes[2]]]) for (let i = 0; i < n; i++) {
        const a = p.door + (i + (lift < 0.5 ? 0.5 : 0)) / n * Math.PI * 2;
        if (lift < 0.5 && (i === 0 || i === n - 1) || n === 10 && i === 0) continue;
        rock(p.x + Math.sin(a) * Math.cos(lift) * p.r, p.y + (lift < 0.5 ? -0.2 : 0.35) + Math.sin(lift) * p.r, p.z + Math.cos(a) * Math.cos(lift) * p.r, size);
    }
}
// The Abyss: one great arch over the basin, spires, a cave that bends, and the shut room of the old listeners
export const SPAN = { x: -92, z: 105, turn: 0.35, radius: 13 }; arch(SPAN.x, SPAN.z, SPAN.turn, SPAN.radius, 2.5, 1.5);
export const HUSH = { x: -69.5, z: 106, r: 5.6, door: -Math.PI / 2 }; HUSH.y = floorAt(HUSH.x, HUSH.z); den(HUSH);
export const DEEPCAVE = [[-108, 92.5, 2.2], [-112.5, 95.5, 2.45], [-115.4, 99.8, 2.8], [-116.6, 104.6, 3.1]].map(([x, z, turn]) => ({ x, z, turn })); for (const t of DEEPCAVE) arch(t.x, t.z, t.turn, 4.7, 1.6, 0.6);
for (const [x, z, w, h] of [[-81, 92, 2.4, 12], [-103, 116, 2.6, 15], [-78, 116.5, 2.2, 10], [-84.5, 101.5, 1.3, 5], [-71, 95, 2.4, 9], [-96, 118.5, 1.8, 7]]) rock(x, floorAt(x, z) + h * 0.5, z, w, h, w * 0.9);
// The Forgotten Ocean: standing stones round the Well, a passage under a fallen ridge, and loose rock
export const RINGSTONES = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2 + 0.2, x = WELL.x + Math.sin(a) * 11.4, z = WELL.z + Math.cos(a) * 11.4; return { x, z, y: floorAt(x, z), a, h: 5 + (i * 5 % 4) * 0.9 }; });
export const RIDGE = [[-85, -80, 2.35], [-81.8, -83, 2.2], [-79.6, -86.8, 1.9], [-79, -91, 1.65]].map(([x, z, turn]) => ({ x, z, turn: turn + Math.PI / 2 - 1.1 }));
for (const t of RIDGE) arch(t.x, t.z, t.turn, 4.7, 1.6, 0.6);
for (const [x, z, w, h] of [[-118, -88, 3, 6], [-112, -118, 3.4, 7], [-88, -119, 2.6, 4.6], [-72, -100, 2.6, 5], [-108, -82, 2, 3.4]]) rock(x, floorAt(x, z) + h * 0.35, z, w, h, w * 0.92);

// Plain round things to bump into
export const solids = [...Object.values(PEOPLE).map(p => ({ x: p.x, y: p.y + p.r * 0.8, z: p.z, r: p.r })), ...HOUSES.map(h => ({ x: h.x, y: h.y + h.r * 0.75, z: h.z, r: h.r })), { x: HEART.x, y: floorAt(HEART.x, HEART.z) + 0.6, z: HEART.z, r: 1.3 }];
// Coral that has gone pale. A spin close by washes the sand off and its colour comes back
export const PALE = [[-14, 65], [-10, 104], [-26, 95], [8, 105], [36, 80]].map(([x, z]) => ({ x, z, r: 6.5, y: floorAt(x, z) }));
export const CHEST = { x: ROOM.x - Math.sin(ROOM.door) * 3, z: ROOM.z - Math.cos(ROOM.door) * 3, turn: ROOM.door };
CHEST.y = floorAt(CHEST.x, CHEST.z);

export const palms = [[-9, -21, 0.3], [-9.5, -28, 1.9], [8.5, -23, 2.6], [-3, -29, 4], [18, -26, 5.2], [-20, -28, 1], [3, -38, 3], [12, -36, 0.8]].map(([x, z, turn]) => ({ x, z, turn, y: floorAt(x, z), h: 5.4 + noise(x, z, 9) * 2 }));

palms.push(...[[93, -43, 1.2], [90, -37, 2.8], [99, -27, 0.2], [101, -38, 5]].map(([x, z, turn]) => ({ x, z, turn, y: floorAt(x, z), h: 5 + noise(x, z, 9) * 2 })));

export const ISLAND_PALMS = [[-33.4, -86.6, 5.2], [-30.5, -83.5, 0.4], [-14, -84, 1.3], [-8.5, -87.5, 0.8], [-6, -99.5, 1.6], [-8, -104.5, 2.2], [-38.6, -95, 4.4], [-26.6, -111.5, 3.6], [-13.6, -111, 2.4], [-31.5, -91.8, 1.1],
    [18.5, -85, 5.4], [20.8, -94.8, 3.9], [26.5, -96.4, 3], [35.5, -92.4, 2.2], [38, -87.4, 1.4], [16.8, -90, 4.6], [6.4, -112.4, 2.4], [-52, -89.4, 3.4], [-55.4, -86, 5], [58, -105.6, 2.6], [60, -103, 1.4], [60.9, -105.2, 3.8]].map(([x, z, turn]) => ({ x, z, turn, y: floorAt(x, z), h: 4.8 + noise(x, z, 9) * 3 }));

// --- the jetty: a deck to run off -----------------------------------------------------------------------------
export const JETTY = { x: 13, y: 1.05, z0: -17, z1: 5, half: 1.5, thick: 0.14 };
export const LANDING = { x: 26, y: 1.05, z0: -81, z1: -70, half: 1.4, thick: 0.14 };  // the islanders' dock

// --- things that float or sink ---------------------------------------------------------------------------------
// lift is Jolt's buoyancy: 1 hangs in the water, more floats, less sinks. mass in kilograms.
export const PROPS = [
    { kind: 'ball', x: 4, z: -11, r: 0.55, mass: 3, lift: 3.2, bounce: 0.75 },
    { kind: 'coconut', x: -8, z: -14, r: 0.3, mass: 4, lift: 1.5, bounce: 0.3 },
    { kind: 'coconut', x: -11, z: -13, r: 0.3, mass: 4, lift: 1.5, bounce: 0.3 },
    { kind: 'crate', x: 9.5, z: -8, box: [0.45, 0.45, 0.45], mass: 22, lift: 1.7 },
    { kind: 'crate', x: 20, z: 1, box: [0.45, 0.45, 0.45], mass: 22, lift: 1.7 },
    { kind: 'barrel', x: -5, z: 6, r: 0.42, h: 1.1, mass: 26, lift: 1.55 },
    { kind: 'raft', x: -4, z: 1, box: [1.7, 0.17, 1.3], mass: 260, lift: 2.6, fixed: true },
    { kind: 'raft', x: 5, z: 12, box: [1.7, 0.17, 1.3], mass: 260, lift: 2.6, fixed: true },
    { kind: 'stone', x: 6, z: -15, r: 0.34, mass: 40, lift: 0.35, bounce: 0.05 },
    { kind: 'stone', x: 12.4, z: 3.5, y: 1.6, r: 0.34, mass: 40, lift: 0.35, bounce: 0.05 },
];

// --- shells to find -------------------------------------------------------------------------------------------
const shell = (x, z, up = 0.45) => ({ x, y: floorAt(x, z) + up, z });
export const shells = [
    shell(-6, -12), shell(3, 0), shell(13, 7), shell(ARCH.x, ARCH.z, 1.6), shell(-14, 4), shell(24, 10), shell(-2, 22),
    shell(GROTTO.x, GROTTO.z, 1.4), shell(GROTTO.x - 13, GROTTO.z - 2), shell(8, 36), shell(-12, 40), shell(33, 22),
    // in the Coral Kingdom, from here on
    shell(GATE.x, GATE.z - 4), shell(TUNNEL[4].x, TUNNEL[4].z, 1.3), shell(GARDEN.x + 5, GARDEN.z - 5), shell(-3, 103), shell(ROOM.x - 2.4, ROOM.z + 2.4, 1), shell(-39, 92), shell(-14, 80), shell(29, 95),
    // in Sunken Atlantis, from here on
    shell(62, 72), shell(99, 97), shell(87.4, 59.4), shell(84, 103), shell(107.5, 86.3), shell(74.5, 69.5),
    // in the Crystal Caves, from here on
    shell(-72.6, -17.2), shell(-83.8, -16.4), shell(-74.2, -41.4), shell(-82.6, -51.2), shell(-96, -33.6), shell(-93.6, -54.4),
    // in Tropical Paradise, from here on
    shell(-20.4, -100.6), shell(-15.4, -111.6), shell(26, -74.6), shell(48.4, -97.6), shell(2.6, -108.6), shell(-56.8, -83.6),
    // in the Abyss, from here on
    shell(-94, 87), shell(DEEPCAVE[2].x, DEEPCAVE[2].z, 1), shell(-85, 118), shell(-74.6, 99.4), shell(HUSH.x + 2, HUSH.z + 1.6, 0.8), shell(-111, 111),
    // in the Forgotten Ocean, from here on
    shell(RIDGE[2].x, RIDGE[2].z, 1), shell(-116, -98), shell(WELL.x + 2.4, WELL.z - 2, 0.7), shell(-99, -119), shell(-76, -106), shell(-93, -75.5),
    // on the Skywater Islands, from here on: these stand on islands of their own, see skywater.js
    ...SKY_SHELLS,
];
export const LAGOON_SHELLS = 12, KINGDOM_SHELLS = 8, CITY_SHELLS = 6, CAVE_SHELLS = 6, TROPIC_SHELLS = 6, ABYSS_SHELLS = 6, OLD_SHELLS = 6;
// Which place a shell belongs to: 0 the lagoon, 1 the Coral Kingdom, 2 Sunken Atlantis, 3 the Crystal Caves, 4 Tropical Paradise, 5 the Abyss, 6 the Forgotten Ocean, 7 the Skywater Islands
const UPTO = [LAGOON_SHELLS, KINGDOM_SHELLS, CITY_SHELLS, CAVE_SHELLS, TROPIC_SHELLS, ABYSS_SHELLS, OLD_SHELLS].map((n, i, all) => all.slice(0, i + 1).reduce((a, b) => a + b)); export const shellArea = i => { const a = UPTO.findIndex(n => i < n); return a < 0 ? 7 : a; };

// --- currents -------------------------------------------------------------------------------------------------
// Streams that carry you: from the arch to the grotto, from the lagoon over the drop to the kingdom's gate and back again,
// along the old road to Atlantis and back, and west to the hollow hill
// The river under the hill leaves the lake, bends twice and comes out in the open sea. Its pieces join, so it never lets go halfway
export const RIVER = [[-97, -8, -25.5], [-101.5, -8.2, -20], [-101.5, -8.2, -13.5], [-96, -8.2, -9.5], [-88, -8, -8.5], [-79, -7.8, -7.5], [-70, -7.4, -5]].map(([x, y, z]) => ({ x, y, z }));
// Warm water rises from the vents of the Abyss
export const VENTS = [[-99, 100.5], [-86.5, 111], [-77.5, 104.6]].map(([x, z]) => ({ x, z, y: floorAt(x, z) }));
export const STREAMS = [
    { a: { x: 12, y: -4, z: 20 }, b: { x: -19, y: -6.5, z: 25 }, radius: 2.8, speed: 5.5 },
    { a: { x: -2, y: -4.2, z: 27 }, b: { x: 0, y: -7, z: 66 }, radius: 3, speed: 6.5 },
    { a: { x: 17, y: -5, z: 58 }, b: { x: 16, y: -4.2, z: 26 }, radius: 3, speed: 6.5 },
    { a: { x: 39, y: -5.6, z: 85 }, b: { x: 62, y: -12.5, z: 80 }, radius: 3, speed: 6.5 },
    { a: { x: 60, y: -9, z: 71 }, b: { x: 38, y: -4.8, z: 76 }, radius: 3, speed: 6.5 },
    { a: { x: -36, y: -2.4, z: -12 }, b: { x: -61, y: -5.6, z: -24.5 }, radius: 1.9, speed: 5.5 },
    { a: { x: 24, y: -2.8, z: -69 }, b: { x: 15.5, y: -2.5, z: -75.5 }, radius: 2.2, speed: 5 },
    { a: { x: -64.5, y: -3, z: -93 }, b: { x: -80, y: -12.5, z: -99 }, radius: 2.6, speed: 6 }, { a: { x: -80, y: -12.5, z: -105 }, b: { x: -64, y: -3, z: -99 }, radius: 2.4, speed: 6 },
    ...VENTS.map(v => ({ a: { x: v.x, y: v.y + 0.5, z: v.z }, b: { x: v.x, y: v.y + 17, z: v.z }, radius: 2, speed: 5, warm: true })),
    ...RIVER.slice(1).map((b, i) => ({ a: RIVER[i], b, radius: 2.1, speed: 6.5, river: true })),
];
export const STREAM = STREAMS[0];
const SHORES = [{ x: 0, z: 0, rx: EDGE, rz: EDGE }, KINGDOM, { x: ISLET.x, z: ISLET.z, rx: ISLET.r, rz: ISLET.r }, { x: CITY.x, z: CITY.z, rx: CITY.rx, rz: CITY.rz }, { x: 51, z: 80, rx: 13, rz: 11 }, { x: CAVES.x, z: CAVES.z, rx: CAVES.rx, rz: CAVES.rz }, TROPICS, { x: 4, z: -72, rx: 46, rz: 14 },
    { x: FORGOTTEN.x, z: FORGOTTEN.z, rx: 37, rz: 31 }, { x: 97, z: -86, rx: 28, rz: 36 }, { ...ABYSS, deep: true }, { ...TRENCH, deep: true }, { x: -92, z: 86, rx: 12, rz: 10, deep: true }];
// With the glass helmet Lumi can follow the Long Dark all the way down; without it the water there lifts and turns it back
export const dive = { deep: false }, HELMET = 62, lowest = () => (dive.deep ? HELMET : DEEPEST);
// The nearest place where Lumi can swim, and how many metres outside it this is
export function shoreOf(x, z) {
    let past = 1e9, home = null;
    for (const h of SHORES) { if (h.deep && !dive.deep) continue; const far = (Math.hypot((x - h.x) / h.rx, (z - h.z) / h.rz) - 1) * h.rz; if (far < past) { past = far; home = h; } }
    return { past, home };
}
// The river goes along its nearest piece, and draws you to its middle so the bends do not catch you
function river(x, y, z, out) {
    let near = 3.4, on = -1, u = 0;
    for (let i = 1; i < RIVER.length; i++) {
        const a = RIVER[i - 1], b = RIVER[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz)));
        const d = Math.hypot(x - a.x - dx * t, y - a.y - dy * t, z - a.z - dz * t); if (d < near) { near = d; on = i; u = t; }
    }
    if (on < 0 || on === 1 && u <= 0 || on === RIVER.length - 1 && u >= 1) return;
    const a = RIVER[on - 1], b = RIVER[on], c = RIVER[Math.min(RIVER.length - 1, on + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), m = Math.hypot(c.x - b.x, c.z - b.z) || 1, bend = smooth(0.55, 1, u);
    const ends = Math.min(1, on === 1 ? u * 3 : 1, on === RIVER.length - 1 ? (1 - u) * 3 : 1), k = 6.5 * smooth(3.4, 1.6, near) * ends, pull = 1.6 * ends;
    out.x += ((b.x - a.x) / l * (1 - bend) + (on < RIVER.length - 1 ? (c.x - b.x) / m : (b.x - a.x) / l) * bend) * k + (a.x + (b.x - a.x) * u - x) * pull;
    out.z += ((b.z - a.z) / l * (1 - bend) + (on < RIVER.length - 1 ? (c.z - b.z) / m : (b.z - a.z) / l) * bend) * k + (a.z + (b.z - a.z) * u - z) * pull;
    out.y += (a.y + (b.y - a.y) * u - y) * pull;
}
export function flowAt(x, y, z, out = { x: 0, y: 0, z: 0 }) {
    out.x = out.y = out.z = 0;
    if (y > 0.6) return out;
    for (const s of STREAMS) {
        if (s.river) continue;
        const { a, b, radius, speed } = s;
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz);
        const t = ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (len * len);
        if (t <= 0 || t >= 1) continue;
        const off = Math.hypot(x - a.x - dx * t, y - a.y - dy * t, z - a.z - dz * t) / radius;
        if (off < 1) { const k = speed * (1 - off * off) / len * Math.min(1, t * 8, (1 - t) * 8); out.x += dx * k; out.y += dy * k; out.z += dz * k; }
    }
    if (Math.abs(x + 86) < 22 && z < 0 && z > -30 && y < -4) river(x, y, z, out);
    // The edge of all places together: whichever is nearest pulls you back. Below DEEPEST the water lifts a swimmer
    const { past, home } = shoreOf(x, z);
    if (past > 0) { const k = Math.min(16, past * 3) / Math.hypot(x - home.x, z - home.z); out.x -= (x - home.x) * k; out.z -= (z - home.z) * k; }
    const low = lowest(); if (y < -low) out.y += Math.min(8, (-low - y) * 2);
    return out;
}
