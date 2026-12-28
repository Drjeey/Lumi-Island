// Sunken Atlantis, drawn: its stone, crystal lamps, watchers, wheels, doors, the great globe and the ribbon dragon.
// Where everything stands is in city.js, how the puzzles behave is in story.js.
import { floorAt, noise, random, smooth, CITY, PLAZA, inCity } from './world.js';
import { blocks, pillars, domes, SPANS, PIERS, GIANT, DOME, DOORS, GLOBE, SHELF, CASES, FALLEN, WATCHERS, PAGES, WHEELS, STAR, LAMPS, DRAGON, dragonAt } from './city.js';
import { moving, FRONT_LAYER } from './sea.js';
import { mat, join, at, scatter, C, tint, CORAL, SWAY, living } from './scenery.js';
import { skin, BRAIN, PLANT, MARBLE as WORN } from './surface.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { resolveLook } from '../../battle/js/skins.js';

const THREE = window.THREE, PI = Math.PI, W = 0xffffff, F = CITY.floor, H = CITY.hall;
const MARBLE = 0xF4ECDD, SAND = 0xE6C99C, DARK = 0x6E6480, BRONZE = 0xC08A48, GOLD = 0xFFCF5A, TEAL = 0x3FB8B4, ROSE = 0xF0A596, BLUE = 0x3E7FB8;
const TONES = [MARBLE, SAND, DARK, BRONZE];
const V = (more = {}) => mat(W, 0.8, { vertexColors: true, ...more });
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));
const tube = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const ring = (r, w, n = 28, arc = PI * 2) => new THREE.TorusGeometry(r, w, 7, n, arc);
const slab = (x, y, z) => new THREE.BoxGeometry(x, y, z, ...[x, y, z].map(s => Math.min(12, Math.ceil(s / 1.3))));
const mesh = (parts, more) => { const m = new THREE.Mesh(join(parts), V(more)); m.castShadow = m.receiveShadow = true; return m; };

// Two thousand years under water: stains climbing from the ground, green on whatever faces up, a little pink crust
function weather(g) {
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, k = new THREE.Color(), moss = C(0x7FB59A), stain = C(0x8C8F9E), crust = C(0xE2A3A8);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = noise(x * 0.55 + y * 0.8, z * 0.55, 51), b = noise(x * 0.23 + 9, z * 0.23 + y * 0.3, 52);
        k.fromBufferAttribute(c, i);
        const low = smooth(2.6, 0, y - floorAt(x, z));
        const out = tint(tint(tint(k, stain, low * 0.45 * (0.4 + a)), crust, smooth(0.66, 0.85, b) * 0.4), moss, smooth(0.5, 1, n.getY(i)) * smooth(0.35, 0.75, a) * 0.75 + low * smooth(0.6, 0.8, b) * 0.4);
        c.setXYZ(i, out.r, out.g, out.b);
    }
    return g;
}
// A fluted column with foot and head; a broken one ends in a rough edge
function column(p, list) {
    const shaft = new THREE.CylinderGeometry(p.r * 0.86, p.r, p.h, 24, 5), s = shaft.attributes.position;
    for (let i = 0; i < s.count; i++) {
        const a = Math.atan2(s.getZ(i), s.getX(i)), f = 1 - 0.07 * (Math.round((a / PI + 1) * 12) % 2), top = s.getY(i) > p.h / 2 - 0.01;
        s.setXYZ(i, s.getX(i) * f, s.getY(i) - (top && !p.whole ? noise(Math.cos(a) * 1.7 + p.x, Math.sin(a) * 1.7 + p.z, 6) * 0.9 : 0), s.getZ(i) * f);
    }
    shaft.computeVertexNormals();
    list.push([shaft, MARBLE, at(p.x, p.y + p.h / 2, p.z)], [slab(p.r * 2.5, 0.35, p.r * 2.5), SAND, at(p.x, p.y + 0.4, p.z)], [ring(p.r * 1.02, 0.12, 20), MARBLE, at(p.x, p.y + 0.66, p.z, PI / 2)]);
    if (p.whole) list.push([ring(p.r * 0.92, 0.1, 20), GOLD, at(p.x, p.y + p.h - 0.62, p.z, PI / 2)], [tube(p.r * 1.3, p.r * 0.86, 0.4, 16), MARBLE, at(p.x, p.y + p.h - 0.42, p.z)], [slab(p.r * 2.7, 0.24, p.r * 2.7), SAND, at(p.x, p.y + p.h - 0.12, p.z)]);
}

export function starMesh() {
    const parts = [[new THREE.IcosahedronGeometry(0.3), 0xFFF6CF, null]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; parts.push([new THREE.ConeGeometry(0.17, 0.62, 5), 0xFFE08A, at(Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0, 0, 0, -a)]); }
    for (const s of [-1, 1]) parts.push([new THREE.ConeGeometry(0.15, 0.4, 5), 0xFFE08A, at(0, 0, s * 0.36, s * PI / 2)]);
    return new THREE.Mesh(join(parts), V({ emissive: 0xFFC94A, emissiveIntensity: 1 }));
}
const SILVER = 0xD9EEF2, FIN = 0xFF9FB4;
function dragonHead() {
    const parts = [[ball(0.72, 20), SILVER, at(0, 0, 0, 0, 0, 0, 0.86, 0.8, 1.25)], [ball(0.5, 16), W, at(0, -0.16, 0.78, 0, 0, 0, 0.92, 0.6, 1.1)]];
    for (const s of [-1, 1]) parts.push([ball(0.2, 14), W, at(s * 0.47, 0.2, 0.5)], [ball(0.135, 12), 0x1C1C1E, at(s * 0.55, 0.21, 0.585)], [ball(0.045, 8), W, at(s * 0.6, 0.27, 0.68)], [ball(0.05, 7), 0x7FA8B4, at(s * 0.16, 0.0, 1.31)],
        [ball(0.12, 9), 0xFFB8C4, at(s * 0.5, -0.08, 0.86, 0, 0, 0, 0.6, 0.6, 1)],
        [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[s * 0.3, 0.45, -0.1], [s * 0.45, 0.95, -0.4], [s * 0.4, 1.3, -0.95], [s * 0.62, 1.55, -1.3]].map(p => new THREE.Vector3(...p))), 12, 0.065, 6), GOLD, null], [ball(0.1, 8), GOLD, at(s * 0.62, 1.55, -1.3)],
        [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[s * 0.3, -0.2, 1.15], [s * 0.8, -0.35, 1.0], [s * 1.15, -0.2, 0.3], [s * 1.4, -0.45, -0.6]].map(p => new THREE.Vector3(...p))), 14, 0.028, 5), FIN, null], [ball(0.36, 10), FIN, at(s * 0.68, 0.05, -0.25, 0, s * 0.6, 0, 0.12, 1, 0.9)]);
    parts.push([new THREE.TorusGeometry(0.2, 0.025, 5, 14, PI), 0x5E7680, at(0, -0.2, 1.27, 0.3, 0, PI)]);
    return mesh(parts, { emissive: 0x6FC8D8, emissiveIntensity: 0.22 });
}
function dragonBody() {
    const parts = [[ball(0.5, 14), SILVER, at(0, 0, 0, 0, 0, 0, 0.8, 0.95, 0.85)], [ball(0.46, 12), 0xFFF4E4, at(0, -0.1, 0, 0, 0, 0, 0.72, 0.9, 0.84)], [ball(0.4, 10), FIN, at(0, 0.56, -0.12, -0.5, 0, 0, 0.09, 1, 0.62)]];
    for (const s of [-1, 1]) parts.push([ball(0.1, 7), GOLD, at(s * 0.37, 0.08, 0, 0, 0, 0, 0.5, 1, 1)]);
    const g = join(parts), m = new THREE.InstancedMesh(g, V({ emissive: 0x6FC8D8, emissiveIntensity: 0.18 }), DRAGON.parts); m.frustumCulled = false; m.castShadow = true;
    return m;
}
// The giant on the plaza is Lumi itself, as somebody remembered it two thousand years ago
function giant() {
    const m = buildLumi({ element: 'ice', color: 0xffffff, accent: 0xffffff, glow: 0xffffff }, resolveLook('classic')), parts = [];
    m.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, hurtFlash: 0, won: false, react: null }, 0.016, 0);
    m.root.position.set(0, 0, 0); m.root.updateMatrixWorld(true);
    const box = new THREE.Box3(), part = new THREE.Box3();
    (function walk(o) { if (!o.visible) return; if (o.isMesh && !o.material.transparent && o.geometry.attributes.normal) { parts.push([o.geometry, o.material.color && o.material.color.getHex() < 0x505050 ? 0x8A8496 : MARBLE, o.matrixWorld.clone()]); o.geometry.computeBoundingBox(); box.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } o.children.forEach(walk); })(m.root);
    const s = GIANT.h / Math.max(0.1, box.max.y - box.min.y), place = at(GIANT.x, GIANT.y + 1.2 - box.min.y * s, GIANT.z, 0, GIANT.turn, 0, s);
    return parts.map(([g, c, w]) => [g, c, place.clone().multiply(w)]);
}

export function buildAtlantis(scene, addStill, facts) {
    const r = random(303), areas = new Map(), stone = (x, z, ...parts) => { const k = Math.floor(x / 15) * 50 + Math.floor(z / 15); if (!areas.has(k)) areas.set(k, []); areas.get(k).push(...parts); };
    const put = (x, z, more, ...parts) => { const m = new THREE.Mesh(join(parts), V(more)); m.receiveShadow = true; addStill(m); return m; };

    // --- walls, columns, roofs ---
    for (const b of blocks) if (b.tone < 3) stone(b.x, b.z, [slab(b.hx * 2, b.hy * 2, b.hz * 2), TONES[b.tone], at(b.x, b.y, b.z, 0, b.turn)]);
    for (const p of pillars) { if (p.hidden) continue; const l = []; if (p.plain) l.push([tube(p.r * 0.92, p.r, p.h, 26), MARBLE, at(p.x, p.y + p.h / 2, p.z)], [ring(p.r * 0.93, 0.1, 30), GOLD, at(p.x, p.y + p.h - 0.04, p.z, PI / 2)]); else column(p, l); stone(p.x, p.z, ...l); }
    for (const d of domes) {
        stone(d.x, d.z, [new THREE.SphereGeometry(1, 36, 14, 0, PI * 2, 0, PI / 2), TEAL, at(d.x, d.y, d.z, 0, 0, 0, d.r, d.h, d.r)], [ring(d.r * 0.99, 0.26, 40), GOLD, at(d.x, d.y + 0.1, d.z, PI / 2)], [tube(0.12, 0.3, 1, 10), GOLD, at(d.x, d.y + d.h + 0.35, d.z)]);
        for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; stone(d.x, d.z, [ring(1, 0.018, 14, PI / 2), GOLD, at(d.x, d.y, d.z, 0, a, 0, d.r * 1.005, d.h * 1.01, d.r * 1.005)]); }
    }
    // the pediment over the palace door, with a sun on it
    const tri = new THREE.Shape(); tri.moveTo(-9.6, 0); tri.lineTo(9.6, 0); tri.lineTo(0, 2.7); const ped = new THREE.ExtrudeGeometry(tri, { depth: 0.9, bevelEnabled: false });
    stone(88.6, 80, [ped, MARBLE, at(89.2, H + 8.15, 80, 0, -PI / 2)], [tube(0.85, 0.85, 0.2, 26), GOLD, at(88.25, H + 9.2, 80, 0, 0, PI / 2)], ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2; return [new THREE.ConeGeometry(0.13, 0.42, 4), GOLD, at(88.25, H + 9.2 + Math.cos(a) * 1.12, 80 + Math.sin(a) * 1.12, a)]; }));
    stone(88.6, 80, ...[-1, 1].map(s => [slab(0.2, 0.3, 19.4), GOLD, at(88.24 + (s + 1) * 0.02, H + 7.8 + s * 0.38, 80)]));
    // arches under the water bridge, and the channel on top
    for (const [a, b] of SPANS) { const z = (a + b) / 2, half = (b - a) / 2 - 0.85; stone(67.2, z, [new THREE.TorusGeometry(half, 0.42, 8, 18, PI), SAND, at(67.2, F + 8.2 - half * 0.98, z, 0, PI / 2, 0, 1, 0.94, 1.9)], ...[-1, 1].map(s => [slab(0.35, 0.55, b - a + 1.7), MARBLE, at(67.2 + s * 1.12, F + 9.45, z)])); }
    for (const p of PIERS) stone(p.x, p.z, [slab(2.1, 0.4, 2.1), MARBLE, at(p.x, F + 0.2, p.z)], [slab(2.1, 0.35, 2.1), MARBLE, at(p.x, F + 6.2, p.z)]);
    // the gate's sun disc, its band and tops
    stone(58.5, 80, [tube(1.25, 1.25, 2.9, 28), GOLD, at(58.5, F + 8.6, 80, 0, 0, PI / 2)], [tube(0.85, 0.85, 3.0, 28), ROSE, at(58.5, F + 8.6, 80, 0, 0, PI / 2)], [slab(3, 0.35, 12.8), MARBLE, at(58.5, F + 9.4, 80)], ...[75.4, 84.6].flatMap(z => [[slab(2.8, 0.5, 2.8), MARBLE, at(58.5, F + 0.25, z)], [slab(2.45, 0.22, 2.45), TEAL, at(58.5, F + 6.6, z)], [slab(2.45, 0.22, 2.45), GOLD, at(58.5, F + 2.4, z)]]));
    for (const p of FALLEN) { const y = floorAt(p.x, p.z) + p.r * 0.7; for (let i = 0; i < 3; i++) stone(p.x, p.z, [tube(p.r, p.r, p.l / 3 - 0.1, 14), MARBLE, at(p.x + Math.sin(p.turn) * (i - 1) * p.l / 3, y + (i === 1 ? 0.06 : 0), p.z + Math.cos(p.turn) * (i - 1) * p.l / 3, PI / 2, 0, -p.turn + i * 0.04)]); }
    stone(GIANT.x, GIANT.z, ...giant());

    // --- floors: a star of coloured stone on the plaza, slabs along the road, tiles in the halls ---
    const flat = (g, c, x, y, z, turn = 0) => [g, c, at(x, y, z, -PI / 2, 0, turn)], RINGS = [[9.6, 10, GOLD], [8.4, 9.6, 0xF2E3C6], [7.8, 8.4, TEAL], [5, 7.8, 0xEFE6D8], [4.6, 5, ROSE], [0, 4.6, 0xF7F0E2]];
    const plaza = RINGS.map(([a, b, c]) => flat(new THREE.RingGeometry(a, b, 56, 3), c, PLAZA.x, F + 0.05, PLAZA.z));
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, long = i % 2 ? 1.9 : 2.7, g = new THREE.CircleGeometry(1, 3); plaza.push([g, i % 2 ? TEAL : BLUE, at(PLAZA.x + Math.sin(a) * 6.2, F + 0.075, PLAZA.z + Math.cos(a) * 6.2, -PI / 2, 0, a - PI / 6 + PI, long * 0.34, long * 0.5, 1)]); }
    put(PLAZA.x, PLAZA.z, {}, ...plaza);
    const tiles = (x0, x1, z0, z1, y, size, colors, skip = 0) => { const l = []; for (let x = x0; x < x1 - 0.1; x += size) for (let z = z0; z < z1 - 0.1; z += size) { if (r() < skip) continue; const c = tint(C(colors[(Math.round((x - x0) / size) + Math.round((z - z0) / size)) % colors.length]), C(0xB8A68C), r() * 0.35); l.push([new THREE.BoxGeometry(size - 0.07, 0.12, size - 0.07), c.getHex(), at(x + size / 2, y - 0.02 + r() * 0.035, z + size / 2, 0, (r() - 0.5) * 0.03)]); } return l; };
    put(63, 80, {}, ...tiles(56.4, 68, 77.6, 82.4, F, 1.2, [0xEAD9BC, 0xDCC7A4], 0.1));
    put(82, 62, {}, ...tiles(75.4, 88.6, 58, 65.6, F, 1.1, [0xDCCFBE, 0x9FBFC4], 0.08), ...tiles(89.4, 95.8, 58, 65.6, F, 1.1, [0xF0D9B0, 0xC98F7A]));
    put(101.5, 80, {}, ...tiles(93.4, 109.6, 72, 88, H, 1.3, [0xF7F0E2, 0x86C4C6]));
    put(86, 99, {}, ...tiles(79, 93, 94, 104, F, 1.4, [0xEADFCB, 0xDDB7A0], 0.16));

    // --- books of stone and shell in the library ---
    const books = [];
    for (const c of CASES) for (let row = 0; row < 4; row++) { let x = c.x - 1.2; while (x < c.x + 1.05) { const w = 0.1 + r() * 0.13, h = 0.5 + r() * 0.25; if (r() < 0.86) books.push([new THREE.BoxGeometry(w, h, 0.34), [0xC9705E, 0x3F8F99, 0xE0B050, 0x7A6AA8, 0xEFE3CC, 0x5E9A78][Math.floor(r() * 6)], at(x + w / 2, F + 0.45 + row * 0.92 + h / 2, c.z + 0.42, 0, 0, r() < 0.12 ? 0.22 : 0)]); x += w + 0.02; } books.push([slab(2.6, 0.08, 0.5), SAND, at(c.x, F + 0.42 + row * 0.92, c.z + 0.42)]); }
    for (let i = 0; i < 9; i++) books.push([new THREE.BoxGeometry(0.6, 0.12, 0.45), [0xC9705E, 0x3F8F99, 0xE0B050][i % 3], at(83.6 + (r() - 0.5) * 0.12, F + 0.14 + i * 0.125, 60.3 + (r() - 0.5) * 0.1, 0, r() * 0.6)]);
    put(82, 58.6, {}, ...books);
    // palace windows and the painted band inside
    const glass = []; for (const z of [71.5, 88.5]) for (let x = 95.4; x < 109; x += 2.9) glass.push([slab(1.15, 3.8, 0.92), 0x8FE6E0, at(x, H + 4, z)], [new THREE.CylinderGeometry(0.575, 0.575, 0.92, 18), 0x8FE6E0, at(x, H + 5.9, z, PI / 2)]);
    for (const z of [74.6, 80, 85.4]) glass.push([slab(0.92, 3.8, 1.3), 0xFFD9A0, at(110, H + 4, z)]);
    const panes = put(102, 80, { emissive: 0x4FD8CC, emissiveIntensity: 0.2 }, ...glass);

    // Inside the palace: half columns between the windows, painted bands, and a ceiling of stars that wakes with the globe
    const hall = [], sky = [];
    for (const s of [-1, 1]) {
        const z = 80 + s * 8.02;
        for (let x = 93.95; x < 110; x += 2.9) hall.push([tube(0.27, 0.32, 6.4, 12), MARBLE, at(x, H + 3.2, z)], [slab(0.85, 0.3, 0.6), GOLD, at(x, H + 6.5, z)], [slab(0.85, 0.35, 0.6), ROSE, at(x, H + 0.17, z)]);
        hall.push([slab(16.2, 0.5, 0.12), BLUE, at(101.5, H + 7.0, 80 + s * 8.06)], [slab(16.2, 0.1, 0.18), GOLD, at(101.5, H + 6.72, 80 + s * 8.06)], [slab(16.2, 1.1, 0.12), 0x4FA8A6, at(101.5, H + 0.55, 80 + s * 8.08)]);
        for (let i = 0; i < 13; i++) hall.push([ring(0.17, 0.035, 14, PI), 0xFFF0C8, at(94.5 + i * 1.18, H + 6.9, 80 + s * 7.98)]);
        hall.push([slab(0.12, 0.5, 16), BLUE, at(s > 0 ? 109.56 : 93.44, H + 7.0, 80)], [slab(0.18, 0.1, 16), GOLD, at(s > 0 ? 109.54 : 93.46, H + 6.72, 80)]);
    }
    // on the end wall, the day the stranger came: a wave, a tower, and somebody small and round
    const art = (g, c, y, z, sy = 1, sz = 1) => hall.push([g, c, at(109.5, H + y, z, 0, -PI / 2, 0, sz, sy, 1)]);
    for (const z of [77.3, 82.7]) { art(new THREE.CircleGeometry(1.05, 28), 0x2F6E9E, 3.9, z); art(new THREE.RingGeometry(1.02, 1.16, 32), GOLD, 3.9, z); }
    hall.push([new THREE.CircleGeometry(0.44, 24), 0xFFE3CC, at(109.46, H + 3.95, 77.3, 0, -PI / 2, 0, 1.08, 1, 1)], [new THREE.CircleGeometry(0.06, 10), 0x2A2436, at(109.44, H + 4.02, 77.16, 0, -PI / 2, 0, 1, 1.6, 1)], [new THREE.CircleGeometry(0.06, 10), 0x2A2436, at(109.44, H + 4.02, 77.44, 0, -PI / 2, 0, 1, 1.6, 1)]);
    for (let i = 0; i < 5; i++) hall.push([ring(0.2, 0.04, 12, PI), 0xBFF6F0, at(109.45, H + 3.12 + (i % 2) * 0.05, 76.5 + i * 0.4, 0, PI / 2)]);
    for (const [z, h] of [[82.2, 0.7], [82.7, 1.15], [83.2, 0.55]]) hall.push([new THREE.PlaneGeometry(0.32, h), 0xF4ECDD, at(109.46, H + 3.2 + h / 2, z, 0, -PI / 2)], [new THREE.CircleGeometry(0.2, 3), GOLD, at(109.45, H + 3.27 + h, z, 0, -PI / 2, PI / 6)]);
    put(101.5, 80.5, { side: THREE.DoubleSide, emissive: 0x6A5A48, emissiveIntensity: 0.35 }, ...hall);
    sky.push([new THREE.CircleGeometry(6.9, 48), 0x28567E, at(GLOBE.x, H + 7.36, GLOBE.z, PI / 2)]);
    put(101, 79.5, {}, ...sky, [new THREE.RingGeometry(6.8, 7.15, 56), GOLD, at(GLOBE.x, H + 7.35, GLOBE.z, PI / 2)]);
    const lights = []; for (let i = 0; i < 74; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 74) * 6.4; lights.push([new THREE.OctahedronGeometry(i % 7 ? 0.05 + r() * 0.05 : 0.15), 0xFFF0B8, at(GLOBE.x + Math.cos(a) * d, H + 7.31, GLOBE.z + Math.sin(a) * d, 0, r() * 3, 0, 1, 0.4, 1)]); }
    const heaven = put(101, 80, { emissive: 0xFFD27A, emissiveIntensity: 0.25 }, ...lights);

    // --- crystal lamps, one mesh for each wheel's district ---
    for (const p of LAMPS) stone(p.x, p.z, [tube(0.13, 0.2, 2.2, 10), BRONZE, at(p.x, p.y + 1.1, p.z)], [tube(0.42, 0.5, 0.25, 12), MARBLE, at(p.x, p.y + 0.1, p.z)], [tube(0.36, 0.14, 0.25, 10), GOLD, at(p.x, p.y + 2.25, p.z)]);
    const crystal = join([[new THREE.OctahedronGeometry(0.42), 0xBFF6F0, at(0, 0.62, 0, 0, 0, 0, 0.62, 1.3, 0.62)], [new THREE.OctahedronGeometry(0.24), 0xFFF0C0, at(0.22, 0.32, 0.05, 0, 0, -0.5, 0.6, 1.2, 0.6)], [new THREE.OctahedronGeometry(0.22), 0xFFF0C0, at(-0.2, 0.3, 0.08, 0, 0, 0.5, 0.6, 1.2, 0.6)]]);
    const lamps = [0, 1, 2].map(i => { const m = mat(W, 0.3, { vertexColors: true, flatShading: true, emissive: 0x7FFFE6, emissiveIntensity: 0.1 }); scatter([[crystal, LAMPS.filter(p => p.wheel === i).map(p => ({ x: p.x, y: p.y + 2.3, z: p.z, turn: r() * 6, s: 1.15 }))]], m).forEach(addStill); return m; });
    // the light they throw: a soft gold pool on the ground only while the wheel turns
    const glow = (parts, frag, vert) => { const m = new THREE.Mesh(parts, new THREE.ShaderMaterial({ uniforms: { uPower: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: vert, fragmentShader: frag })); m.layers.set(FRONT_LAYER); m.visible = false; scene.add(m); return m; };
    const pools = [0, 1, 2].map(i => {
        const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
        for (const p of LAMPS.filter(q => q.wheel === i)) { const n = pos.length / 3, R = 3.4; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(p.x + a * R, floorAt(p.x + a * R, p.z + b * R) + 0.2, p.z + b * R); uv.push(a, b); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        return glow(g, 'uniform float uPower; varying vec2 vUv; varying float vD; void main(){ float r = length(vUv); gl_FragColor = vec4(vec3(1.0, 0.78, 0.4) * uPower * pow(max(0.0, 1.0 - r), 1.6) * smoothstep(55.0, 20.0, vD), 1.0); }', 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); vD = -v.z; gl_Position = projectionMatrix * v; }');
    });
    const shaftUp = new THREE.CylinderGeometry(2.6, 0.7, 4.5, 28, 1, true); shaftUp.translate(DOME.x, DOME.y + DOME.h + 2.1, DOME.z);
    const tower = glow(shaftUp, 'uniform float uPower; varying float vL, vF; void main(){ gl_FragColor = vec4(vec3(1.0, 0.84, 0.5) * uPower * vF * vF * (1.0 - vL * 0.6), 1.0); }', 'varying float vL, vF; void main(){ vL = uv.y; vec4 v = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(v.xyz))) * smoothstep(75.0, 30.0, -v.z); gl_Position = projectionMatrix * v; }');
    [...areas.values()].forEach(parts => { const m = new THREE.Mesh(weather(join(parts)), skin(V({ side: THREE.FrontSide }), WORN)); m.castShadow = m.receiveShadow = true; addStill(m); });

    // --- what has grown since: coral between the streets, weed hanging from every edge ---
    const grown = { tubes: [], fan: [], brain: [], table: [] }, kinds = Object.keys(grown), colors = [0x57C9B8, 0xF2B45E, 0x9E86E8, 0xF08FA0, 0xE8E0C8];
    for (let n = 0, made = 0; n < 5000 && made < 170; n++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * 1.02, x = CITY.x + Math.cos(a) * d * CITY.rx, z = CITY.z + Math.sin(a) * d * CITY.rz, y = floorAt(x, z);
        if (Math.abs(y - F) < 0.06 || Math.abs(y - H) < 0.06 || inCity(x, z) > 1 || blocks.some(b => Math.abs(b.x - x) < b.hx + 0.7 && Math.abs(b.z - z) < b.hz + 0.7) || [...LAMPS, ...PAGES].some(p => Math.hypot(p.x - x, p.z - z) < 1.6)) continue;
        grown[kinds[Math.floor(r() * 4)]].push({ x, y: y - 0.05, z, turn: r() * 6.28, s: 0.7 + r() * 1.1, color: C(colors[Math.floor(r() * 5)]) }); made++;
    }
    scatter([['tubes'], ['table']].map(([k]) => [CORAL[k](), grown[k]]), living({ side: THREE.DoubleSide }), { shadow: true }).forEach(addStill); scatter([[CORAL.brain(), grown.brain]], living({}, BRAIN), { shadow: true }).forEach(addStill);
    scatter([[CORAL.fan(), grown.fan]], moving(living({ side: THREE.DoubleSide }), 'fan', SWAY.replace(/AMOUNT/g, '0.05'), '', true), { sways: true }).forEach(addStill);
    const leaf = new THREE.PlaneGeometry(0.3, 1, 1, 7); leaf.translate(0, 0.5, 0); { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 - p.getY(i) * 0.7), p.getY(i), Math.sin(p.getY(i) * 11) * 0.06); leaf.computeVertexNormals(); }
    const vine = join([[leaf, 0x5FAE7E, null], [leaf, 0x86CFA0, at(0.16, 0, 0.05, 0, 0.9, 0, 0.9, 0.7, 0.9)], [leaf, 0x4B9474, at(-0.15, 0, -0.05, 0, -0.7, 0, 0.9, 0.5, 0.9)]]), hang = [];
    const edge = (x0, z0, x1, z1, y, n) => { for (let i = 0; i < n; i++) { const u = r(); hang.push({ x: x0 + (x1 - x0) * u, y, z: z0 + (z1 - z0) * u, turn: r() * 6, rx: PI, s: 0.6 + r() * r() * 1.9, w: 0.42 }); } };
    for (const [a, b] of SPANS) for (const s of [-1, 1]) edge(67.2 + s * 1.3, a, 67.2 + s * 1.3, b, F + 8.2, 7);
    edge(88.25, 70.6, 88.25, 89.4, H + 7.45, 13); edge(79.5, 67.05, 89, 67.05, F + 6.05, 9); edge(79.45, 57.4, 79.45, 66.6, F + 6.05, 7); for (const x of [57.1, 59.9]) { edge(x, 76.4, x, 77.7, F + 7.8, 4); edge(x, 82.3, x, 83.6, F + 7.8, 4); } edge(80, 94.1, 84, 94.1, F + 6.4, 4);
    scatter([[vine, hang]], moving(living({ side: THREE.DoubleSide }, PLANT), 'vine', SWAY.replace(/AMOUNT/g, '0.16'), '', true), { sways: true }).forEach(addStill);

    // --- what moves ---
    const add = o => { scene.add(o); return o; };
    const eyes = (list, x, y, z, s) => { for (const k of [-1, 1]) list.push([ball(s, 14), 0xBFF6F0, at(k * x, y, z)]); };
    const watchers = WATCHERS.map((p, i) => {
        const base = [[tube(0.95, 1.1, 0.5, 20), SAND, at(p.x, p.y + 0.2, p.z)]], face = Math.atan2(PLAZA.x - p.x, PLAZA.z - p.z);
        // its number in shells, on the side you come from and on the side of the plaza
        for (const side of [0, PI / 2, PI, PI * 1.5]) for (let k = 0; k <= i; k++) { const a = face + side + (k - i / 2) * 0.27; base.push([ball(0.13, 10), GOLD, at(p.x + Math.sin(a) * 1.06, p.y + 0.24, p.z + Math.cos(a) * 1.06, 0, a, 0, 1, 1, 0.5)]); }
        put(p.x, p.z, {}, ...base);
        const parts = [[new THREE.LatheGeometry([[0.72, 0], [0.7, 0.25], [0.52, 1.2], [0.5, 1.7], [0.3, 2.0], [0, 2.05]].map(q => new THREE.Vector2(...q)), 22), MARBLE, null], [ball(0.52, 20), MARBLE, at(0, 2.35, 0.05, 0, 0, 0, 1, 0.95, 1)], [ring(0.62, 0.07, 28), GOLD, at(0, 2.4, -0.18)], [new THREE.ConeGeometry(0.1, 0.3, 8), GOLD, at(0, 2.3, 0.6, PI / 2)], [tube(0.26, 0.26, 0.12, 20), GOLD, at(0, 1.25, 0.52, PI / 2 - 0.1)]];
        for (const s of [-1, 1]) parts.push([ball(0.3, 12), MARBLE, at(s * 0.56, 1.25, 0.08, 0, 0, s * 0.25, 0.35, 1.7, 0.8)]);
        const lens = []; eyes(lens, 0.2, 2.45, 0.42, 0.13); lens.push([ball(0.17, 14), 0xBFF6F0, at(0, 1.27, 0.58, 0, 0, 0, 1, 1, 0.5)]);
        const g = add(new THREE.Group()), light = mesh(lens, { emissive: 0x6FFFE8, emissiveIntensity: 0.1 }); g.add(mesh(parts), light); g.position.set(p.x, p.y + 0.42, p.z);
        // the light it throws at the dome
        const to = new THREE.Vector3(DOME.x - 3, DOME.y + 1.6, DOME.z), from = new THREE.Vector3(p.x, p.y + 2.85, p.z), long = from.distanceTo(to), shaft = new THREE.CylinderGeometry(0.2, 0.09, long, 10, 1, true); shaft.translate(0, long / 2, 0); shaft.rotateX(PI / 2);
        const beam = add(new THREE.Mesh(shaft, new THREE.ShaderMaterial({ uniforms: { uPower: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vF; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(v.xyz))) * smoothstep(60.0, 25.0, -v.z); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float uPower; varying float vF; void main(){ gl_FragColor = vec4(vec3(0.5, 1.0, 0.86) * uPower * vF * 0.5, 1.0); }' })));
        beam.position.copy(from); beam.lookAt(to); beam.layers.set(FRONT_LAYER);
        return { g, light, beam, p, yaw: null };
    });
    const wheels = WHEELS.map(p => {
        const g = add(new THREE.Group()), parts = [[ring(1.75, 0.13, 40), BRONZE, null], [ring(1.2, 0.07, 32), GOLD, null], [ball(0.38, 16), GOLD, at(0, 0, 0, 0, 0, 0, 1, 1, 0.9)]];
        for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; parts.push([slab(0.12, 1.7, 0.12), BRONZE, at(Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0, 0, 0, -a)], [new THREE.SphereGeometry(0.42, 12, 8, 0, PI * 2, 0, PI / 2), i % 2 ? TEAL : ROSE, at(Math.sin(a) * 1.92, Math.cos(a) * 1.92, 0, 0, 0, -a + PI / 2, 0.8, 0.5, 1)]); }
        const wheel = mesh(parts), frame = [[slab(1.3, 0.35, 1.7), SAND, at(0, 0.15, 0)]]; for (const s of [-1, 1]) for (const k of [-1, 1]) frame.push([tube(0.11, 0.15, 2.6, 10), MARBLE, at(k * 0.42, 1.25, s * 0.52, 0, 0, k * 0.32)]); frame.push([tube(0.14, 0.14, 1.4, 12), GOLD, at(0, 2.45, 0, PI / 2)]);
        wheel.position.y = 2.45; g.add(wheel, mesh(frame)); g.position.set(p.x, p.y, p.z); g.rotation.y = p.turn; return { g, wheel, p, a: 0 };
    });
    const pages = PAGES.map((p, i) => {
        const g = add(new THREE.Group()), shape = new THREE.Shape(); shape.moveTo(-0.55, 0); shape.lineTo(-0.55, 1.35); shape.absarc(0, 1.35, 0.55, PI, 0, true); shape.lineTo(0.55, 0);
        const stoneG = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 12 }), lines = [];
        for (let k = 0; k < 6; k++) { let x = -0.4; while (x < 0.36) { const w = 0.06 + r() * 0.13; lines.push([new THREE.BoxGeometry(Math.min(w, 0.4 - x), 0.05, 0.03), 0xFFE7A6, at(x + w / 2, 1.18 - k * 0.15, 0.22)]); x += w + 0.05; } }
        for (let k = 0; k <= i; k++) lines.push([ball(0.055, 8), 0xFFE7A6, at((k - i / 2) * 0.16, 1.55, 0.21)]);
        const text = mesh(lines, { emissive: 0xFFC24A, emissiveIntensity: 0.4 }); g.add(mesh([[stoneG, 0xCFC4D6, null], [slab(1.5, 0.3, 0.7), SAND, at(0, 0.05, 0.08)]]), text); g.position.set(p.x, p.y, p.z); g.rotation.set(0, p.turn, 0); g.rotation.order = 'YXZ'; g.rotation.x = -0.1;
        return { g, text, p };
    });
    // The palace doors: two leaves with half a sun on each; they sink into the step
    const leafs = [-1, 1].map(s => { const [a, b, c] = DOORS.half, parts = [[slab(a * 2, b * 2, c - 0.03), TEAL, at(0, b, s * c / 2)], [slab(a * 2 + 0.1, 0.25, c - 0.1), GOLD, at(0, 0.5, s * c / 2)], [slab(a * 2 + 0.1, 0.25, c - 0.1), GOLD, at(0, b * 2 - 0.5, s * c / 2)], [new THREE.CylinderGeometry(1, 1, a * 2 + 0.16, 20, 1, false, s > 0 ? 0 : PI, PI), GOLD, at(0, b, s * 0.02, 0, 0, PI / 2)]]; const m = add(mesh(parts)); m.position.set(DOORS.x, DOORS.y, DOORS.z); return m; });
    const shelf = (() => { const [a, b, c] = SHELF.half, parts = [[slab(a * 2, b * 2, c * 2), DARK, at(0, b, 0)]]; for (let row = 0; row < 4; row++) for (let z = -c + 0.15; z < c - 0.2; z += 0.2) if (r() < 0.9) { const h = 0.5 + r() * 0.25; parts.push([new THREE.BoxGeometry(0.3, h, 0.15), [0xC9705E, 0x3F8F99, 0xE0B050, 0x7A6AA8, 0xEFE3CC][Math.floor(r() * 5)], at(-a - 0.02, 0.35 + row * 0.92 + h / 2, z)]); } const m = add(mesh(parts)); m.position.set(SHELF.x, SHELF.y, SHELF.z); return m; })();
    // The great globe: three rings round an empty middle, little worlds on them
    const globe = add(new THREE.Group()), hoops = [2.25, 1.85, 1.45].map((d, i) => { const m = mesh([[ring(d, 0.075, 60), i === 1 ? 0xD8E6EA : GOLD, null], [ball(0.2 - i * 0.02, 14), [TEAL, ROSE, BLUE][i], at(d, 0, 0)], [ball(0.13, 12), [ROSE, GOLD, TEAL][i], at(-d, 0, 0)]], { emissive: 0xFFB84A, emissiveIntensity: 0.12 }); globe.add(m); return m; });
    globe.position.set(GLOBE.x, GLOBE.y + 3.55, GLOBE.z);
    const star = add(starMesh()), body = add(dragonBody()), head = add(dragonHead());

    let open = facts.has('palace') ? 1 : 0, aside = facts.has('done:pages') ? 1 : 0, lit = facts.has('globe') ? 1 : 0, spin = 0;
    const o = new THREE.Object3D(), q = { x: 0, y: 0, z: 0 }, ahead = new THREE.Vector3(), sink = u => u * u * (3 - 2 * u), power = [0, 0, 0];
    star.position.set(STAR.x, STAR.y, STAR.z);
    return {
        get lit() { return lit; },
        portrait() { const g = new THREE.Group(), h = dragonHead(); h.rotation.y = 0.2; g.add(h); return g; },
        // game: { facts, watchers, wheels } from story.js, lumi: where it is
        update(dt, t, eye, under, reach, game) {
            const { facts, lumi } = game, near = (p, far = reach) => under && Math.hypot(p.x - eye.x, p.z - eye.z) < far, ease = k => 1 - Math.exp(-dt * k);
            const here = near(CITY, reach + 32);
            if (facts.has('palace')) open = Math.min(1, open + dt * 0.28); if (facts.has('done:pages')) aside = Math.min(1, aside + dt * 0.35); lit += ((facts.has('globe') ? 1 : 0) - lit) * ease(0.6);
            for (const m of leafs) { m.visible = here && open < 1 && near(DOORS); m.position.y = DOORS.y - sink(open) * 5.6; m.position.x = DOORS.x + (open > 0 && open < 1 ? Math.sin(t * 47) * 0.015 : 0); }
            shelf.visible = here && aside < 1 && near(SHELF); shelf.position.y = SHELF.y - sink(aside) * 4.5;
            watchers.forEach((w, i) => {
                w.g.visible = here && near(w.p); const off = game.watchers.off[i], right = off === 0, want = w.p.aim + off * PI / 2;
                if (w.yaw === null) w.yaw = want; w.yaw += Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw)) * ease(4.5); w.g.rotation.y = w.yaw;
                w.light.material.emissiveIntensity += ((right ? 1.5 : 0.08) - w.light.material.emissiveIntensity) * ease(3);
                const u = w.beam.material.uniforms.uPower; u.value += ((right ? 0.75 + Math.sin(t * 1.7 + i) * 0.12 : 0) - u.value) * ease(2); w.beam.visible = here && u.value > 0.02;
            });
            wheels.forEach((w, i) => { w.a -= dt * game.wheels.speed[i] * 1.5; w.g.visible = here && near(w.p); w.wheel.rotation.z = w.a; });
            pages.forEach((p, i) => { p.g.visible = here && near(p.p); p.text.material.emissiveIntensity = facts.has('page:' + i) ? 0.2 : 0.75 + Math.sin(t * 2.2 + i) * 0.35; });
            for (let i = 0; i < 3; i++) { power[i] += ((facts.has('wheel:' + i) ? 1 : 0) - power[i]) * ease(1.2); lamps[i].emissiveIntensity = 0.1 + power[i] * (0.5 + lit * 0.12 + Math.sin(t * 1.3 + i * 2) * 0.05); pools[i].visible = here && power[i] > 0.02; pools[i].material.uniforms.uPower.value = power[i] * (0.3 + lit * 0.24 + Math.sin(t * 1.3 + i * 2) * 0.03); }
            heaven.material.emissiveIntensity = 0.25 + lit * 1.3 + Math.sin(t * 2.3) * 0.06 * (1 + lit);
            panes.material.emissiveIntensity = 0.16 + power[1] * 0.12 + lit * 0.16; tower.visible = here && lit > 0.02; tower.material.uniforms.uPower.value = lit * (0.42 + Math.sin(t * 0.8) * 0.06);
            // the star: in the reading room, then beside Lumi, then where it belongs
            const mine = facts.has('star'), home = facts.has('globe'), goal = home ? globe.position : mine ? ahead.set(lumi.x - Math.sin(lumi.yaw) * 1.1 + Math.cos(t) * 0.3, lumi.y + 2.3 + Math.sin(t * 1.6) * 0.15, lumi.z - Math.cos(lumi.yaw) * 1.1 + Math.sin(t) * 0.3) : ahead.set(STAR.x, STAR.y + Math.sin(t * 1.4) * 0.1, STAR.z);
            if (star.position.distanceTo(goal) > 30) star.position.copy(goal); else star.position.lerp(goal, mine ? ease(home ? 1.4 : 5) : 1);
            star.visible = under && near(star.position) || mine && !home; star.rotation.y = t * 0.8; star.scale.setScalar(home ? 1 + lit * 0.9 : mine ? 0.6 : 1); star.material.emissiveIntensity = 0.9 + lit * 1.1;
            globe.visible = here && near(GLOBE); spin += dt * (0.05 + lit * 0.75); hoops.forEach((m, i) => { m.rotation.set(1.2 + i * 0.55 + spin * [0.5, -0.7, 0.9][i], spin * [1, 0.8, -1.1][i] + i, 0); m.material.emissiveIntensity = 0.1 + lit * 0.45; });
            // the dragon, a string of beads along its path
            body.visible = head.visible = under && Math.hypot(CITY.x - eye.x, CITY.z - eye.z) < reach + 40; if (!body.visible) return;
            const step = DRAGON.length / DRAGON.parts;
            dragonAt(t, 0, q); head.position.set(q.x, q.y, q.z); dragonAt(t, -1, q); head.lookAt(q.x, q.y, q.z);
            for (let i = 0; i < DRAGON.parts; i++) { dragonAt(t, 0.7 + i * step, q); o.position.set(q.x, q.y, q.z); dragonAt(t, 0.2 + i * step, q); o.lookAt(q.x, q.y, q.z); const u = i / (DRAGON.parts - 1), w = (0.78 + 0.62 * Math.sin(Math.min(1, u * 1.6 + 0.2) * PI * 0.62)) * (1 - u ** 3 * 0.86); o.scale.set(w, w * (1 + Math.sin(t * 2 - i * 0.5) * 0.03), Math.max(w, 0.62)); o.updateMatrix(); body.setMatrixAt(i, o.matrix); }
            body.instanceMatrix.needsUpdate = true;
        },
    };
}
