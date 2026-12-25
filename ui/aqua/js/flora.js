// The shapes of everything that grows: corals, sponges, kelp and grass, and the small things that lie on the sand.
// Each is grown once from a rule and a seed, then planted many times by scatter() in scenery.js.
import { random } from './world.js';
const THREE = window.THREE, PI = Math.PI, V3 = THREE.Vector3;

// Everything here can also be grown with fewer sides, for seeing from far away: the outline stays the same
let detail = 1;
const sides = (n, least = 3) => Math.max(least, Math.round(n * detail));
export const coarse = make => () => { detail = 0.45; const g = make(); detail = 1; return g; };

// Collects rings and strips of points into one shape. Colours here only shade the plant: its own colour comes later
function sheet() {
    const pos = [], col = [], idx = [];
    const point = (x, y, z, c = 1) => { pos.push(x, y, z); if (Array.isArray(c)) col.push(...c); else col.push(c, c, c); return pos.length / 3 - 1; };
    return {
        point, tri: (a, b, c) => idx.push(a, b, c), quad: (a, b, c, d) => idx.push(a, b, c, a, c, d),
        done() {
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
            return g;
        },
    };
}
const side = new V3(), up = new V3(), way = new V3();
// A limb through these points: [x, y, z, thickness, shade]. closed: ends in a round tip
function limb(s, pts, n = 5, closed = true) {
    n = sides(n);
    const rings = pts.map(([x, y, z, r, c], i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); side.set(0.31, 0.2, 0.93).cross(way).normalize(); up.crossVectors(way, side);
        return Array.from({ length: n }, (_, k) => { const t = k / n * PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r; return s.point(x + side.x * u + up.x * v, y + side.y * u + up.y * v, z + side.z * u + up.z * v, c); });
    });
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) s.quad(rings[i - 1][k], rings[i - 1][(k + 1) % n], rings[i][(k + 1) % n], rings[i][k]);
    if (closed) { const [x, y, z, r, c] = pts[pts.length - 1], t = s.point(x + way.x * r, y + way.y * r, z + way.z * r, c); for (let k = 0; k < n; k++) s.tri(rings[rings.length - 1][k], rings[rings.length - 1][(k + 1) % n], t); }
    return rings;
}
const V = (x, y, z) => new V3(x, y, z);
// Limbs that fork as they climb, always turning back up towards the light
function thicket(seed, { stems, splits, long, thick, spread, lift, n = 5 }) {
    const r = random(seed), s = sheet();
    const grow = (from, dir, len, w, left, c) => {
        const mid = from.clone().addScaledVector(dir, len * 0.5).add(V((r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08)), end = mid.clone().addScaledVector(dir.clone().add(V(0, lift, 0)).normalize(), len * 0.5), c2 = c + (1.25 - c) * (left ? 0.4 : 1);
        limb(s, [[from.x, from.y, from.z, w, c], [mid.x, mid.y, mid.z, w * 0.86, (c + c2) / 2], [end.x, end.y, end.z, w * (left ? 0.72 : 0.62), c2]], n, !left);
        if (!left) return;
        const twist = r() * 6.28; for (let i = 0; i < 2 + (r() < 0.3 ? 1 : 0); i++) { const a = twist + i * PI * (0.85 + r() * 0.3), d = dir.clone().add(V(Math.cos(a) * spread, lift * 0.6, Math.sin(a) * spread)).normalize(); grow(end.clone().addScaledVector(dir, -w * 0.4), d, len * (0.66 + r() * 0.24), w * 0.74, left - 1, c2); }
    };
    for (let i = 0; i < stems; i++) { const a = i / stems * 6.28 + r() * 0.5, t = 0.35 + r() * 0.55; grow(V(Math.cos(a) * 0.09, -0.04, Math.sin(a) * 0.09), V(Math.cos(a) * t, 1, Math.sin(a) * t).normalize(), long * (0.8 + r() * 0.4), thick, splits, 0.55); }
    return s.done();
}
// A round plate with a wandering edge. h(u, a): its height at u from the middle (0 to 1) along the way a
function plate(s, x, y, z, radius, seed, { cup = 0.12, thick = 0.05, n = 22, wave = 0.16, ruffle = 0 } = {}) {
    n = sides(n, 9); const r = random(seed), ph = [r() * 6, r() * 6, r() * 6], edge = a => 1 + (Math.sin(a * 2 + ph[0]) * 0.5 + Math.sin(a * 3 + ph[1]) * 0.35 + Math.sin(a * 7 + ph[2]) * 0.16) * wave;
    const ring = (u, low, c) => Array.from({ length: n }, (_, k) => { const a = k / n * PI * 2, d = u * radius * edge(a) * (low ? 0.97 : 1); return s.point(x + Math.cos(a) * d, y + u * u * cup + Math.sin(a * 9 + ph[1]) * ruffle * u * u - (low ? thick * (1.6 - u) : 0), z + Math.sin(a) * d, c); });
    const top = s.point(x, y, z, 0.72), rings = [ring(0.4, false, 0.76), ring(0.75, false, 0.9), ring(0.93, false, 1.05), ring(1, false, 1.35), ring(1, true, 1.1), ring(0.6, true, 0.5), ring(0.14, true, 0.4)];
    for (let k = 0; k < n; k++) { s.tri(top, rings[0][(k + 1) % n], rings[0][k]); for (let i = 1; i < rings.length; i++) s.quad(rings[i - 1][k], rings[i - 1][(k + 1) % n], rings[i][(k + 1) % n], rings[i][k]); }
}
// Fine branches spread flat, like lace held up in the current
function lace(seed, spread, levels, wide) {
    const r = random(seed), s = sheet(), z = (x, y) => Math.sin(x * 1.7) * 0.09 + y * 0.04 * Math.sin(y * 3);
    const grow = (x, y, a, len, w, left) => {
        const x2 = x + Math.sin(a) * len, y2 = y + Math.cos(a) * len, nx = Math.cos(a) * w, ny = -Math.sin(a) * w, w2 = left ? 0.75 : 0.5, c = 0.62 + (levels - left) * 0.09;
        s.quad(s.point(x - nx, y - ny, z(x, y), c), s.point(x + nx, y + ny, z(x, y) + 0.012, c), s.point(x2 + nx * w2, y2 + ny * w2, z(x2, y2) + 0.012, c + 0.1), s.point(x2 - nx * w2, y2 - ny * w2, z(x2, y2), c + 0.1));
        if (!left) return;
        const k = left > levels - 2 ? 3 : 2; for (let i = 0; i < k; i++) grow(x2, y2, a * 0.92 + ((i + 0.5) / k - 0.5) * spread + (r() - 0.5) * 0.24, len * (0.7 + r() * 0.2), Math.max(0.0085, w * 0.68), left - 1);
    };
    grow(0, -0.05, 0, 0.24, wide, levels);
    return s.done();
}
function sponge(seed, list) {
    const r = random(seed), s = sheet();
    for (const [x, z, h, w] of list) {
        const lx = x * 0.7 + (r() - 0.5) * 0.12, lz = z * 0.7 + (r() - 0.5) * 0.12, at = (u, k, c) => [x * 0.75 + lx * u * u, h * u, z * 0.75 + lz * u * u, w * k, c];
        limb(s, [at(-0.05, 0.75, 0.5), at(0.3, 0.85, 0.72), at(0.65, 1.04, 0.9), at(0.94, 1.1, 1.05), at(1, 1.02, 1.3), at(0.97, 0.78, 0.75), at(0.75, 0.62, 0.22), at(0.45, 0.4, 0.08)], 9, false);
    }
    return s.done();
}
export const starfish = () => {
    const s = sheet(), n = 40, top = s.point(0, 0.1, 0, 0.85), arm = a => 0.13 + 0.25 * Math.max(0, Math.cos(((a / (PI * 0.4)) % 1 - 0.5) * PI * 0.94)) ** 2.6;
    const ring = (u, h, c) => Array.from({ length: n }, (_, k) => { const a = k / n * PI * 2, spine = k % 8 === 4 ? 0.018 : 0; return s.point(Math.cos(a) * arm(a) * u, h + spine * (1 - u * 0.6), Math.sin(a) * arm(a) * u, c); });
    const rings = [ring(0.35, 0.095, 0.95), ring(0.7, 0.07, 1.15), ring(1, 0.02, 0.8)];
    for (let k = 0; k < n; k++) { s.tri(top, rings[0][(k + 1) % n], rings[0][k]); for (let i = 1; i < 3; i++) s.quad(rings[i - 1][k], rings[i - 1][(k + 1) % n], rings[i][(k + 1) % n], rings[i][k]); }
    return s.done();
};
const brain = (seed, wide = 0.62, tall = 0.46) => {
    const s = sheet(), r = random(seed), n = sides(22, 10), ph = [r() * 6, r() * 6], rows = [];
    const top = s.point(0, tall, 0, 1.1);
    for (let j = 1; j <= 7; j++) { const t = j / 7 * PI * 0.6; rows.push(Array.from({ length: n }, (_, k) => { const a = k / n * PI * 2, d = 1 + Math.sin(a * 2 + ph[0]) * 0.09 + Math.sin(a * 3 + t * 2 + ph[1]) * 0.06; return s.point(Math.sin(t) * Math.cos(a) * wide * d, Math.cos(t) * tall * d, Math.sin(t) * Math.sin(a) * wide * d, 1.15 - j * 0.07); })); }
    for (let k = 0; k < n; k++) { s.tri(top, rows[0][(k + 1) % n], rows[0][k]); for (let j = 1; j < rows.length; j++) s.quad(rows[j - 1][k], rows[j - 1][(k + 1) % n], rows[j][(k + 1) % n], rows[j][k]); }
    return s.done();
};

export const GROW = {
    branch: () => thicket(3, { stems: 6, splits: 2, long: 0.34, thick: 0.062, spread: 0.62, lift: 0.28 }),
    antler: () => thicket(17, { stems: 7, splits: 1, long: 0.55, thick: 0.075, spread: 0.55, lift: 0.4 }),
    finger: () => thicket(29, { stems: 9, splits: 1, long: 0.26, thick: 0.085, spread: 0.4, lift: 0.7 }),
    brain: () => brain(5),
    tubes: () => sponge(7, [[0, 0, 1, 0.15], [0.26, 0.1, 0.76, 0.13], [-0.22, 0.18, 0.86, 0.14], [0.06, -0.27, 0.6, 0.12], [-0.24, -0.15, 0.48, 0.11]]),
    vase: () => sponge(9, [[0, 0, 1.12, 0.42]]),
    table: () => { const s = sheet(); limb(s, [[0, -0.1, 0, 0.26, 0.4], [0.02, 0.2, 0, 0.13, 0.5], [0.03, 0.5, 0.02, 0.2, 0.5]], 9, false); plate(s, 0.03, 0.5, 0.02, 0.86, 13, { cup: 0.1 }); plate(s, 0.2, 0.7, 0.14, 0.5, 19, { cup: 0.09, n: 16 }); return s.done(); },
    shelf: () => { const s = sheet(); [[0, 0, 0, 0.6], [0.1, 0.2, 0.05, 0.46], [-0.06, 0.38, -0.02, 0.3]].forEach(([x, y, z, w], i) => plate(s, x, y, z, w, 23 + i, { cup: 0.07, n: 15, wave: 0.22 })); return s.done(); },
    rose: () => { const s = sheet(); [[0.62, 0.34, 0.05], [0.46, 0.5, 0.1], [0.28, 0.56, 0.14]].forEach(([w, h, b], i) => plate(s, 0, b, 0, w, 31 + i, { cup: h, thick: 0.02, n: 24, wave: 0.3, ruffle: 0.075 })); return s.done(); },
    mushroom: () => { const s = sheet(), r = random(37); for (let i = 0; i < 4; i++) { const a = i * 2.4, d = i ? 0.42 + r() * 0.15 : 0; plate(s, Math.cos(a) * d, 0.09 + r() * 0.05, Math.sin(a) * d, 0.3 - i * 0.03, 41 + i, { cup: -0.1, thick: 0.06, n: 14, wave: 0.07, ruffle: 0.02 }); } return s.done(); },
    pillar: () => { const s = sheet(), r = random(43); [[0, 0, 1.5], [0.32, 0.1, 1], [-0.24, 0.26, 1.15], [0.05, -0.32, 0.75], [-0.3, -0.12, 0.55]].forEach(([x, z, h]) => { const p = []; for (let i = 0; i <= 7; i++) { const u = i / 7; p.push([x + (r() - 0.5) * 0.05, h * u - 0.05, z + (r() - 0.5) * 0.05, (0.19 + (i % 2) * 0.035) * (1 - u ** 4 * 0.5), 0.55 + u * 0.6]); } limb(s, p, 9); }); return s.done(); },
    fan: () => lace(47, 0.86, 6, 0.036),
    plume() {  // soft coral: a trunk with feathers, for swaying
        const s = sheet(), r = random(53);
        for (let k = 0; k < 5; k++) {
            const a = k / 5 * 6.28, t = 0.16 + (k % 2) * 0.14, h = 0.75 + r() * 0.45, X = u => Math.cos(a) * (0.06 + u * u * t * 1.6), Z = u => Math.sin(a) * (0.06 + u * u * t * 1.6);
            limb(s, [0, 0.35, 0.7, 1].map(u => [X(u), h * u - 0.04, Z(u), 0.035 * (1.25 - u), 0.55 + u * 0.4]), 4);
            for (let i = 2; i < 13; i++) { const u = i / 13, len = 0.2 * Math.sin(u * PI) ** 0.6 + 0.03; for (const q of [-1, 1]) { const b = a + PI / 2 * q, x = X(u), y = h * u, z = Z(u), x2 = x + Math.cos(b) * len, z2 = z + Math.sin(b) * len; s.quad(s.point(x, y - 0.012, z, 0.75), s.point(x, y + 0.026, z, 0.8), s.point(x2, y + 0.115, z2, 1.35), s.point(x2, y + 0.085, z2, 1.2)); } }
        }
        return s.done();
    },
    star: starfish,
};

// A blade that bends, narrows to its tip and has a crease down the middle
function blade(s, x, z, turn, long, wide, bend, rows, c0, c1) {
    const cx = Math.cos(turn), cz = Math.sin(turn); let last = null;
    for (let i = 0; i <= rows; i++) {
        const u = i / rows, w = wide * (1 - u ** 1.7) * 0.5, out = bend * u * u, y = long * u, c = c0.map((v, k) => v + (c1[k] - v) * u), px = x + cx * out, pz = z + cz * out;
        const now = i === rows ? [s.point(px, y, pz, c)] : [s.point(px - cz * w, y, pz + cx * w, c), s.point(px + cx * w * 0.35, y, pz + cz * w * 0.35, c.map(v => v * 0.86)), s.point(px + cz * w, y, pz - cx * w, c)];
        if (last && now.length === 3) { s.quad(last[0], last[1], now[1], now[0]); s.quad(last[1], last[2], now[2], now[1]); } else if (last) { s.tri(last[0], last[1], now[0]); s.tri(last[1], last[2], now[0]); }
        last = now;
    }
}
// Leaves are lit from above whichever way they face, like the ground they stand on; seen edge-on they would go black
const lit = g => { const n = g.attributes.normal, v = new V3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i).multiplyScalar(0.55); v.y = Math.abs(v.y) + 0.75; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
const rgb = hex => [(hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
export function grassTuft(dark = 0x2F7A4C, light = 0x9FD86A, wide = 0.075, n = 7) {
    if (detail < 1) { n -= 2; wide *= 1.3; }
    const s = sheet(), r = random(59);
    for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.03 + Math.sqrt(i / n) * 0.15; blade(s, Math.cos(a) * d, Math.sin(a) * d, a + (r() - 0.5), 0.6 + r() * 0.55, wide * (0.8 + r() * 0.5), 0.12 + r() * 0.3, detail < 1 ? 2 : 3, rgb(dark), rgb(light)); }
    return lit(s.done());
}
// Kelp: a stem to the light, and leaves on alternate sides, each held up by a little float of gas. One high; scatter() stretches it.
// Sideways it is about four times narrower than it is tall, so sizes across are in those units
export function kelpStrand(seed = 61, n = 17) {
    const lean = detail < 1, joints = lean ? 7 : 11, rows = lean ? 3 : 6, s = sheet(), r = random(seed), stem = [0.33, 0.34, 0.13], leaf = [0.42, 0.45, 0.14], tip = [0.86, 0.76, 0.27], X = u => Math.sin(u * 7) * 0.05, Z = u => Math.cos(u * 6) * 0.05;
    for (const q of [0, PI / 2]) { let last = null; for (let i = 0; i <= joints; i++) { const u = i / joints, w = 0.021 * (1 - u * 0.5), now = [s.point(X(u) - Math.cos(q) * w, u * 0.97, Z(u) - Math.sin(q) * w, stem), s.point(X(u) + Math.cos(q) * w, u * 0.97, Z(u) + Math.sin(q) * w, stem)]; if (last) s.quad(last[0], last[1], now[1], now[0]); last = now; } }
    for (let i = 0; i < n; i++) {
        const u = 0.09 + i / n * 0.9, a = i * 2.51 + r() * 0.5, long = (0.62 - Math.abs(u - 0.55) * 0.35) * (0.85 + r() * 0.3), cx = Math.cos(a), cz = Math.sin(a), wide = 0.078 + r() * 0.03, rise = 0.085, base = [X(u), u, Z(u)];
        if (!lean) { const bx = base[0] + cx * 0.045, bz = base[2] + cz * 0.045, w = 0.026, h = 0.0075, ring = [0, 1, 2, 3].map(k => s.point(bx + Math.cos(k * PI / 2) * w, u + h, bz + Math.sin(k * PI / 2) * w, tip)), top = s.point(bx, u + h * 2.4, bz, tip), low = s.point(bx, u - h * 0.4, bz, leaf); for (let k = 0; k < 4; k++) { s.tri(ring[k], top, ring[(k + 1) % 4]); s.tri(ring[(k + 1) % 4], low, ring[k]); } }
        let last = null;
        for (let k = 0; k <= rows; k++) {
            const v = k / rows, w = wide * Math.sin(Math.min(1, v * 0.86 + 0.14) * PI) ** 0.65 * (v === 1 ? 0.12 : 1), d = 0.05 + long * v, y = u + rise * v - v * v * 0.075, wob = Math.sin(v * 9 + i) * 0.006, c = leaf.map((q, j) => q + (tip[j] - q) * (v * 0.7 + (i % 3) * 0.1));
            const now = [s.point(base[0] + cx * d - cz * w, y + wob, base[2] + cz * d + cx * w, c), s.point(base[0] + cx * d, y - 0.004, base[2] + cz * d, c.map(q => q * 0.72)), s.point(base[0] + cx * d + cz * w, y - wob, base[2] + cz * d - cx * w, c)];
            if (last) { s.quad(last[0], last[1], now[1], now[0]); s.quad(last[1], last[2], now[2], now[1]); } last = now;
        }
    }
    return lit(s.done());
}
// --- small things on the sea floor ---
// Fingers round a mouth, thick and dark below, pale and round at the tip. Sways like the old one did: height above 0.2
export function anemone(seed = 73, n = 34) {
    const s = sheet(), r = random(seed); limb(s, [[0, -0.06, 0, 0.36, 0.5], [0, 0.1, 0, 0.3, 0.62], [0, 0.22, 0, 0.42, 0.7], [0, 0.25, 0, 0.2, 0.42]], 12, true);
    for (let i = 0; i < n; i++) {
        const a = i * 2.4, d = 0.1 + Math.sqrt(i / n) * 0.3, out = 0.06 + d * 1.15 * (0.8 + r() * 0.4), h = 0.62 - d * 0.55 + r() * 0.16, cx = Math.cos(a), cz = Math.sin(a), P = (u, w, c) => [cx * (d + out * u * u), 0.2 + h * Math.sin(u * 1.45), cz * (d + out * u * u), w, c];
        limb(s, [P(0, 0.052, 0.62), P(0.45, 0.044, 0.8), P(0.85, 0.036, 1), P(0.97, 0.05, 1.4), P(1.03, 0.036, 1.45)], 5);
    }
    return s.done();
}
export const LITTER = {
    stones() { const s = sheet(), r = random(67); for (let i = 0; i < 6; i++) { const a = i * 2.4, d = 0.1 + Math.sqrt(i / 6) * 0.42, w = 0.05 + r() * 0.1, c = 0.62 + r() * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d, ring = [0, 1, 2, 3, 4, 5].map(k => s.point(x + Math.cos(k * 1.047) * w * (0.8 + r() * 0.5), w * 0.15, z + Math.sin(k * 1.047) * w * (0.8 + r() * 0.5), c * 0.8)), top = s.point(x, w * 0.8, z, c); for (let k = 0; k < 6; k++) s.tri(ring[(k + 1) % 6], ring[k], top); } return s.done(); },
    scallop() { const s = sheet(), n = 13, foot = s.point(0, 0.02, -0.16, 0.8); let last = null; for (const [u, h] of [[0.55, 0.075], [1, 0.02]]) { const now = Array.from({ length: n }, (_, k) => { const a = (k / (n - 1) - 0.5) * 2.5, d = u * 0.36 * (1 - Math.abs(a) * 0.14); return s.point(Math.sin(a) * d, h + (k % 2) * 0.022, -0.16 + Math.cos(a) * d, k % 2 ? 1.1 : 0.78); }); for (let k = 1; k < n; k++) if (last) s.quad(last[k - 1], now[k - 1], now[k], last[k]); else s.tri(foot, now[k - 1], now[k]); last = now; } return s.done(); },
    conch() { const s = sheet(), p = []; for (let i = 0; i <= 9; i++) { const u = i / 9; p.push([Math.sin(u * 15) * 0.02, 0.09 - u * 0.05, -0.24 + u * 0.46, (0.12 * Math.sin(Math.min(1, (1 - u) * 1.25) * PI * 0.62) + 0.008) * (i % 2 ? 1.12 : 0.94), i % 2 ? 1.1 : 0.72]); } limb(s, p, 8); return s.done(); },
    // an ammonite, pressed into the stone long before the reef was here
    fossil() { const s = sheet(); let last = null; for (let i = 0; i <= 74; i++) { const a = i * 0.24, d = 0.045 * Math.exp(a * 0.137), w = d * 0.34, rib = i % 3 ? 0.8 : 1.15, x = Math.cos(a), z = Math.sin(a), now = [s.point(x * (d - w), 0.012, z * (d - w), 0.45), s.point(x * d, 0.02 + w * 0.62 * (i % 3 ? 0.85 : 1.1), z * d, rib), s.point(x * (d + w), 0.012, z * (d + w), 0.6)]; if (last) { s.quad(last[0], now[0], now[1], last[1]); s.quad(last[1], now[1], now[2], last[2]); } last = now; } return s.done(); },
    urchin() { const s = sheet(), r = random(71); { const n = 9, top = s.point(0, 0.2, 0, 0.5); let last = null; for (const [y, w] of [[0.17, 0.1], [0.09, 0.15], [0, 0.1]]) { const now = Array.from({ length: n }, (_, k) => s.point(Math.cos(k / n * 6.28) * w, y, Math.sin(k / n * 6.28) * w, 0.5)); for (let k = 0; k < n; k++) if (last) s.quad(last[k], last[(k + 1) % n], now[(k + 1) % n], now[k]); else s.tri(top, now[(k + 1) % n], now[k]); last = now; } }
        for (let i = 0; i < 46; i++) { const u = 1 - i / 46 * 1.15, f = Math.sqrt(1 - u * u), a = i * 2.4, d = [Math.cos(a) * f, u, Math.sin(a) * f], long = 0.3 + r() * 0.16, w = 0.011, p = (k, o, q, c) => s.point(d[0] * k + o * -Math.sin(a) * w + q * d[1] * Math.cos(a) * w, 0.09 + d[1] * k - q * f * w, d[2] * k + o * Math.cos(a) * w + q * d[1] * Math.sin(a) * w, c), b = [p(0.1, 1, 0, 0.6), p(0.1, -0.5, 0.87, 0.6), p(0.1, -0.5, -0.87, 0.6)], t = s.point(d[0] * long, 0.09 + d[1] * long, d[2] * long, 1.6); s.tri(b[0], b[1], t); s.tri(b[1], b[2], t); s.tri(b[2], b[0], t); }
        return s.done(); },
};
