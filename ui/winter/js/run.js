// The sleigh run: a banked track from the hill in the north-east, round the outside of the village, to the gate.
// Only its shape is here. world.js cuts it into the hills, sleigh.js drives on it, track.js puts lanterns beside it.
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const WAY = [[26, -53], [14, -51], [2, -54], [-11, -51], [-24, -54], [-37, -49], [-47, -40.5], [-52.5, -29], [-52, -17], [-54, -4], [-52, 9], [-51.5, 21], [-44, 32], [-35, 41], [-23, 46], [-12, 47], [-5, 43.5], [-1, 39]];
export const HALF = 3.6;                         // from the middle to where the snow banks start
const REACH = 16, STEP = 1.5, BLOCK = 8;         // how far the run changes the hill, and how finely it is measured

// a smooth line through the points, cut into equal steps
const P = (() => {
    const fine = [], at = i => WAY[Math.max(0, Math.min(WAY.length - 1, i))];
    for (let i = 0; i < WAY.length - 1; i++) for (let k = 0; k < 40; k++) {
        const t = k / 40, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
        fine.push([f(0), f(1)]);
    }
    fine.push(WAY[WAY.length - 1]);
    const out = [fine[0]]; let left = STEP;
    for (let i = 1; i < fine.length; i++) { let [ax, az] = fine[i - 1]; const [bx, bz] = fine[i]; let d = Math.hypot(bx - ax, bz - az); while (d >= left) { ax += (bx - ax) * left / d; az += (bz - az) * left / d; d -= left; left = STEP; out.push([ax, az]); } left -= d; }
    return out;
})();
export const LENGTH = (P.length - 1) * STEP;
const blocks = []; for (let i = 0; i < P.length - 1; i += BLOCK) { const e = Math.min(P.length - 1, i + BLOCK), m = P[(i + e) >> 1]; let r = 0; for (let k = i; k <= e; k++) r = Math.max(r, Math.hypot(P[k][0] - m[0], P[k][1] - m[1])); blocks.push({ i, e, x: m[0], z: m[1], r }); }

// The nearest place on the run: s along it from the top, off to the left (+) or right (-), d away. Null when far off
export function runAt(x, z, reach = REACH) {
    let best = reach * reach, at = -1, part = 0;
    for (const b of blocks) {
        const bx = x - b.x, bz = z - b.z, far = Math.sqrt(best) + b.r; if (bx * bx + bz * bz > far * far) continue;
        for (let i = b.i; i < b.e; i++) {
            const a = P[i], n = P[i + 1], dx = n[0] - a[0], dz = n[1] - a[1], px = x - a[0], pz = z - a[1]; let t = (px * dx + pz * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
            const ox = px - dx * t, oz = pz - dz * t, d = ox * ox + oz * oz; if (d < best) { best = d; at = i; part = t; }
        }
    }
    if (at < 0) return null;
    const a = P[at], n = P[at + 1], dx = n[0] - a[0], dz = n[1] - a[1], cx = a[0] + dx * part, cz = a[1] + dz * part, d = Math.sqrt(best);
    return { s: (at + part) * STEP, d, off: Math.sign((x - cx) * dz - (z - cz) * dx) * d, x: cx, z: cz };
}
// A point on the run, `off` metres to its left, and the way downhill
export function along(s, off = 0) {
    const f = Math.max(0, Math.min(LENGTH - 0.001, s)) / STEP, i = Math.floor(f), [ax, az] = P[i], [bx, bz] = P[i + 1], yaw = Math.atan2(bx - ax, bz - az);
    return { x: ax + (bx - ax) * (f - i) + Math.cos(yaw) * off, z: az + (bz - az) * (f - i) - Math.sin(yaw) * off, yaw };
}

// How high the track lies: gentle and steep in turn, with two little ramps to jump from
const FALL = [[0, 11.6], [0.05, 11.5], [0.2, 8.6], [0.31, 7.5], [0.37, 7.3], [0.52, 4.6], [0.6, 4], [0.7, 2.5], [0.76, 2.3], [0.87, 0.45], [0.93, 0.1], [1, 0]];
export const RAMPS = [77, 156];
export function trackY(s) {
    const k = Math.max(0, Math.min(1, s / LENGTH)); let y = 0;
    for (let i = 1; i < FALL.length; i++) if (k <= FALL[i][0]) { const [a, ya] = FALL[i - 1], [b, yb] = FALL[i], t = (k - a) / (b - a); y = ya + (yb - ya) * (t * 0.45 + smooth(0, 1, t) * 0.55); break; }
    for (const r of RAMPS) y += 0.85 * (s < r ? smooth(r - 6, r + 1.2, s) * (s > r - 6 ? 1 : 0) : 1 - smooth(r, r + 1.8, s)) * (s < r ? 1 / smooth(r - 6, r + 1.2, r) : 1);
    return y;
}
// The hill with the run cut into it
export function carve(x, z, hill) {
    const r = runAt(x, z); if (!r) return hill;
    const end = 1 - smooth(LENGTH - 16, LENGTH - 3, r.s), bank = smooth(HALF - 0.4, HALF + 1.6, r.d) * 1.05 * (1 - smooth(LENGTH - 34, LENGTH - 20, r.s));
    return hill + (trackY(r.s) + bank - hill) * (1 - smooth(HALF + 1.8, REACH, r.d)) * end;
}
// How much a point belongs to the packed snow of the track, 0 to 1
export const packedAt = (x, z) => { const r = runAt(x, z, 6); return r ? (1 - smooth(HALF - 1.4, HALF + 0.3, r.d)) * (1 - smooth(LENGTH - 8, LENGTH, r.s)) : 0; };

// The same for the ground's painted map: 0.2 and up is the track, below that its snowy banks, which never wear down to rock
export const paintAt = (x, z) => { const r = runAt(x, z, 18); return r ? (packedAt(x, z) * 0.8 + 0.2) * (1 - smooth(14, 18, r.d)) : 0; };

export const START = 9, FINISH = LENGTH - 24;
// Pairs of lanterns to steer between, now on one side and now on the other
export const GATES = [[29, 1], [48, -0.6], [67, -1.3], [99, -0.3], [122, -1.2], [143, 1], [174, -1.4]].map(([s, off], id) => { const c = along(s, off); return { id, s, off, half: 2, x: c.x, z: c.z, yaw: c.yaw }; });
