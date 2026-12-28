// The ground of the Skywater Islands: islands in the air, the lakes on them and the rivers that hang between them.
// Plain numbers with no imports, because the swimmer, the physics, the drawing and world.js all ask here.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// y: how high its meadow is. pool: a lake, r wide and deep metres deep. hill: a rise on one side
export const SKYISLES = [
    { id: 'step', name: 'the First Step', x: 94, z: -78, y: 26, r: 11, seed: 1, pool: { x: 94, z: -79, r: 4.6, deep: 4 }, hill: { x: 100, z: -73, r: 4.5, h: 1.6 } },
    { id: 'lake', name: 'the Great Lake', x: 106, z: -98, y: 33, r: 15, seed: 2, pool: { x: 105, z: -96.5, r: 8, deep: 5.6 }, hill: { x: 114, z: -106, r: 6, h: 2.4 } },
    { id: 'ruins', name: 'the Ruins in the Air', x: 84, z: -110, y: 41, r: 10, seed: 3, pool: { x: 86, z: -108.6, r: 3.4, deep: 3.6 }, hill: { x: 79, z: -115, r: 4, h: 1.4 } },
    { id: 'garden', name: 'the Hanging Garden', x: 114, z: -74, y: 44, r: 9.5, seed: 4, pool: { x: 113.4, z: -75.4, r: 3.5, deep: 3.6 }, hill: { x: 119, z: -69.6, r: 3.6, h: 1.5 } },
    { id: 'crown', name: 'the Crown', x: 95, z: -100, y: 57, r: 8.5, seed: 5, pool: { x: 95, z: -100, r: 3.2, deep: 3.6 }, hill: null },
];
export const air = { fill: 0, bridge: false };  // fill: how full the Great Lake is. bridge: does the last river reach the Crown
const edge = (i, a) => i.r * (1 + 0.085 * Math.sin(a * 3 + i.seed) + 0.05 * Math.sin(a * 7 + i.seed * 2.3) + 0.02 * Math.sin(a * 13 + i.seed * 5));
export const outOf = (i, x, z) => Math.hypot(x - i.x, z - i.z) / edge(i, Math.atan2(z - i.z, x - i.x));  // 0 in the middle, 1 at the rim
export function topOf(i, x, z) {
    const u = outOf(i, x, z), p = i.pool, d = Math.hypot(x - p.x, z - p.z), away = smooth(p.r, p.r + 2.4, d);
    let y = i.y + away * (0.28 * Math.sin(x * 0.7 + i.seed) + 0.22 * Math.sin(z * 0.9 + i.seed * 2)) - smooth(0.82, 1.02, u) * 1.5;
    if (i.hill) y += i.hill.h * smooth(i.hill.r, 0, Math.hypot(x - i.hill.x, z - i.hill.z));
    return y - p.deep * (1 - smooth(p.r - 2, p.r + 0.7, d));
}
export const bottomOf = (i, x, z) => { const u = Math.min(1, outOf(i, x, z)); return i.y - 1.5 - i.pool.deep * (1 - smooth(0.55, 0.95, u)) - (1 - u ** 1.5) * i.r * 0.85 * (0.8 + 0.2 * Math.sin(x * 0.9 + i.seed) * Math.cos(z * 0.8)); };
export const levelOf = i => i.y - 0.32 - (i.id === 'lake' ? (1 - air.fill) * 2.5 : 0);
// The island you are standing on or over, if there is one: the highest whose ground is not above you
export function isleUnder(x, y, z) {
    let best = null, top = -1e9;
    for (const i of SKYISLES) { if (Math.abs(x - i.x) > i.r * 1.2 || Math.abs(z - i.z) > i.r * 1.2 || outOf(i, x, z) > 1) continue; const h = topOf(i, x, z); if (y > h - 1.3 && h > top) { top = h; best = i; } }
    return best && { isle: best, top };
}

// --- rivers in the air: they carry you along, and hold you in their middle -------------------------------------------------
const path = (id, speed, r, points, extra = {}) => ({ id, speed, r, points: curve(points), ...extra });
function curve(p) {  // a smooth line through a few points
    const out = [], g = i => p[Math.max(0, Math.min(p.length - 1, i))];
    for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 6; k++) { const t = k / 6, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), f = n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); out.push({ x: f(0), y: f(1), z: f(2) }); }
    const e = p[p.length - 1]; out.push({ x: e[0], y: e[1], z: e[2] }); return out;
}
export const RISE = { x: 82, z: -62 };  // where the sea goes up into the sky
export const RIVERS = [
    path('rise', 8.5, 2.4, [[82, -4, -62], [82, 5, -62], [82, 15, -62.4], [83.2, 24.5, -65], [87, 29.6, -70], [91.4, 28, -75.6], [93.2, 26.2, -78]]),
    path('lake', 6, 2, [[95.4, 24.6, -80.4], [96, 28.4, -82.4], [97.6, 33.6, -85.4], [100, 36.6, -89.6], [102.8, 35, -93.4], [104, 32.4, -95.6]]),
    path('garden', 6, 2, [[108.6, 30.4, -94.4], [111, 35, -90.6], [113.8, 40.6, -87], [115.4, 46.4, -83.6], [114.8, 47.6, -79.6], [113.6, 44.4, -76]]),
    path('ruins', 6, 2, [[101.6, 30.4, -99], [97.6, 36.2, -101.6], [94, 41.4, -103.6], [90.6, 44.6, -105.8], [87.4, 43.6, -107.8], [86.2, 41.2, -108.6]]),
    path('crown', 7, 2, [[85.6, 40, -107.4], [83.6, 45, -102.6], [83, 51, -97], [85.6, 58, -92.8], [90, 61, -94.4], [93.4, 59.6, -98.2], [94.8, 57.2, -99.8]], { late: true }),
];
const BOXES = RIVERS.map(r => ({ x0: Math.min(...r.points.map(p => p.x)) - r.r, x1: Math.max(...r.points.map(p => p.x)) + r.r, y0: Math.min(...r.points.map(p => p.y)) - r.r, y1: Math.max(...r.points.map(p => p.y)) + r.r, z0: Math.min(...r.points.map(p => p.z)) - r.r, z1: Math.max(...r.points.map(p => p.z)) + r.r }));
export function riverAt(x, y, z, out) {
    let best = 1, found = false;
    for (let n = 0; n < RIVERS.length; n++) {
        const v = RIVERS[n], b = BOXES[n]; if (v.late && !air.bridge || x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1 || z < b.z0 || z > b.z1) continue;
        let near = v.r * best, on = -1, u = 0, px = 0, py = 0, pz = 0;
        for (let i = 1; i < v.points.length; i++) { const a = v.points[i - 1], c = v.points[i], dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz))), ox = a.x + dx * t, oy = a.y + dy * t, oz = a.z + dz * t, d = Math.hypot(x - ox, y - oy, z - oz); if (d < near) { near = d; on = i; u = t; px = ox; py = oy; pz = oz; } }
        if (on < 0 || on === 1 && u <= 0 || on === v.points.length - 1 && u >= 1) continue;  // it lets go at both ends
        best = near / v.r; found = true;
        const a = v.points[on - 1], c = v.points[on], l = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z), k = v.speed * (1 - 0.35 * (near / v.r) ** 2), pull = 2.6;
        out.x = (c.x - a.x) / l * k + (px - x) * pull; out.y = (c.y - a.y) / l * k + (py - y) * pull; out.z = (c.z - a.z) / l * k + (pz - z) * pull; out.river = n;
    }
    return found;
}
// What is round a place in the air. null: nothing special, the sea counts. Otherwise the height of the water and of the ground there
export function aloft(x, y, z, out) {
    if (y < -6 || x < 66 || z > -52) return null;
    if (riverAt(x, y, z, out)) return { water: y + 40, floor: y - 40, river: true };
    if (y < 18) return null;
    const on = isleUnder(x, y, z); if (!on) return null;
    const p = on.isle.pool, wet = Math.hypot(x - p.x, z - p.z) < p.r + 0.9;
    return { water: wet ? levelOf(on.isle) : on.top - 9, floor: on.top, isle: on.isle };
}
const on = (id, x, z, up = 0) => { const i = SKYISLES.find(q => q.id === id); return { x, z, y: topOf(i, x, z) + up, isle: id }; };
export { on as onIsle };
export const SKY_SHELLS = [on('step', 101.6, -76.6, 0.45), on('lake', 109, -94, 0.6), on('lake', 116.4, -108, 0.45), on('ruins', 80.4, -117, 0.45), on('garden', 120, -76, 0.45), on('crown', 89.6, -103, 0.45)];
export const SKY_PEOPLE = { nim: { ...on('step', 98.6, -79.6), turn: 2.4, r: 0.5 }, alba: { ...on('garden', 108.4, -72.6), turn: 1.6, r: 0.45 } };
