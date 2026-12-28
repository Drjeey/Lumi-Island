// The people of story.js and their things, drawn: Pinch, Old Marlow, Fern and her three, Oona, the old door and its
// singing stones, buried treasure, and the stands round the Heart.
import { floorAt, random, PEOPLE, VAULT, SLAB, CHIMES, DIGS, BABIES, STANDS } from './world.js';
import { moving } from './sea.js';
import { mat, C, join, at } from './scenery.js';
import { turtleMesh } from './kingdom.js';
import { RELICS, MAPS } from './story.js';
import { FOLK, moveFolk } from './folk.js';

const THREE = window.THREE, PI = Math.PI, W = 0xffffff, INK = 0x1C1C1E;
const V = (more = {}) => mat(W, 0.8, { vertexColors: true, ...more });
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));
const cone = (a, b, h, n = 8) => { const g = new THREE.CylinderGeometry(a, b, h, n); g.translate(0, h / 2, 0); return g; };
const eyes = (list, x, y, z, r) => { for (const s of [-1, 1]) list.push([ball(r), W, at(s * x, y, z)], [ball(r * 0.62, 9), INK, at(s * x * 1.04, y, z + r * 0.55)], [ball(r * 0.2, 6), W, at(s * x * 1.04 + r * 0.2, y + r * 0.28, z + r * 1.08)]); };
const smile = (list, y, z, r = 0.07) => list.push([new THREE.TorusGeometry(r, r * 0.24, 5, 12, PI), 0x3A2030, at(0, y, z, 0, 0, PI)]);
const cast = o => { o.traverse(m => { if (m.isMesh) m.castShadow = true; }); return o; };
// A tube along points that gets thinner towards its end
function taper(points, from, to, sides = 7, steps = 14) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(path, steps, 1, sides), p = g.attributes.position, c = new THREE.Vector3();
    for (let i = 0; i <= steps; i++) { path.getPointAt(i / steps, c); const w = from + (to - from) * i / steps; for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * w, c.y + (p.getY(k) - c.y) * w, c.z + (p.getZ(k) - c.z) * w); } }
    return g;
}

export { V, ball, cone, eyes, smile, cast, taper };

export function crabMesh() {
    const red = 0xFF7A59, deep = 0xE25B48, parts = [[ball(0.5, 18), red, at(0, 0.45, 0, 0, 0, 0, 1.08, 0.66, 0.82)], [ball(0.46, 14), 0xFFD9B8, at(0, 0.36, 0.05, 0, 0, 0, 0.98, 0.55, 0.8)]];
    for (const s of [-1, 1]) {
        parts.push([cone(0.035, 0.05, 0.26), red, at(s * 0.16, 0.7, 0.2)]);
        for (let i = 0; i < 3; i++) parts.push([taper([[s * 0.42, 0.36, 0.2 - i * 0.2], [s * 0.72, 0.42, 0.24 - i * 0.24], [s * 0.86, 0, 0.28 - i * 0.28]], 0.06, 0.03, 6, 8), deep, null]);
        parts.push([ball(0.06, 7), 0xFFA9A0, at(s * 0.3, 0.44, 0.36, 0, 0, 0, 1, 0.7, 0.5)]);
    }
    eyes(parts, 0.16, 1.0, 0.22, 0.125); smile(parts, 0.45, 0.445);
    // a straw hat between the eyes, and a trader's satchel
    parts.push([new THREE.CylinderGeometry(0.3, 0.33, 0.035, 18), 0xF6DB8E, at(0, 0.79, -0.12, -0.2)], [new THREE.CylinderGeometry(0.15, 0.19, 0.18, 14), 0xF6DB8E, at(0, 0.89, -0.14, -0.2)], [new THREE.CylinderGeometry(0.197, 0.2, 0.055, 14), 0x2F9FB4, at(0, 0.83, -0.13, -0.2)],
        [new THREE.BoxGeometry(0.3, 0.24, 0.14), 0x9A6240, at(-0.3, 0.3, -0.4, 0.1, 0.5)], [new THREE.BoxGeometry(0.31, 0.1, 0.15), 0xC98B58, at(-0.3, 0.4, -0.41, 0.1, 0.5)]);
    const root = new THREE.Group(), m = V(); root.add(new THREE.Mesh(join(parts), m));
    const claws = [-1, 1].map(s => { const o = new THREE.Group(); o.add(new THREE.Mesh(join([[taper([[0, 0, 0], [s * 0.16, 0.05, 0.12], [s * 0.2, 0.2, 0.2]], 0.07, 0.06, 6, 6), deep, null], [ball(0.19), red, at(s * 0.22, 0.34, 0.22, 0, 0, 0, 0.85, 1.05, 0.6)], [cone(0.02, 0.1, 0.28), red, at(s * 0.13, 0.44, 0.22, 0, 0, s * 0.25)], [cone(0.02, 0.1, 0.3), red, at(s * 0.31, 0.43, 0.22, 0, 0, -s * 0.2)]]), m)); o.position.set(s * 0.45, 0.42, 0.18); root.add(o); return o; });
    return { root: cast(root), claws };
}
export function puffinMesh() {
    const ink = 0x2C3A4E, orange = 0xFF8A3C, parts = [[ball(0.5, 20), ink, at(0, 0.72, 0, 0, 0, 0, 0.92, 1.25, 0.9)], [ball(0.44, 18), W, at(0, 0.66, 0.13, 0, 0, 0, 0.86, 1.2, 0.86)], [ball(0.37, 18), ink, at(0, 1.4, 0.02)], [ball(0.31, 16), W, at(0, 1.38, 0.1, 0, 0, 0, 1.05, 0.92, 0.88)]];
    parts.push([new THREE.ConeGeometry(0.17, 0.4, 14), orange, at(0, 1.33, 0.5, PI / 2, 0, 0, 0.62, 1, 1.1)], [ring_(0.125), 0xFFD23E, at(0, 1.33, 0.42, 0, 0, 0, 0.62, 1.1, 1)], [ring_(0.155), 0x4A5E78, at(0, 1.33, 0.35, 0, 0, 0, 0.62, 1.1, 1)]);
    eyes(parts, 0.17, 1.47, 0.31, 0.075);
    for (const s of [-1, 1]) parts.push([ball(0.06, 7), 0xFFB08A, at(s * 0.25, 1.32, 0.3, 0, 0, 0, 1, 0.7, 0.6)], [ball(0.16, 9), orange, at(s * 0.2, 0.05, 0.14, 0, 0, 0, 1, 0.36, 1.5)], [cone(0.04, 0.05, 0.2), orange, at(s * 0.2, 0.05, 0.02)]);
    // a keeper's cap and a scarf
    parts.push([new THREE.CylinderGeometry(0.33, 0.29, 0.17, 18), 0x2F9FB4, at(0, 1.82, -0.03, -0.12)], [new THREE.CylinderGeometry(0.295, 0.295, 0.08, 18), 0xFFF3DC, at(0, 1.72, -0.01, -0.12)], [ball(0.2, 12), ink, at(0, 1.71, 0.24, 0.05, 0, 0, 1.15, 0.14, 0.9)], [ball(0.055, 8), 0xFFD23E, at(0, 1.81, 0.29)], [new THREE.TorusGeometry(0.33, 0.085, 8, 22), 0xFF6F61, at(0, 1.1, 0.02, PI / 2)], [new THREE.BoxGeometry(0.16, 0.42, 0.07), 0xFF6F61, at(0.16, 0.9, 0.44, -0.15, 0.2, 0.1)]);
    const root = new THREE.Group(), m = V(); root.add(new THREE.Mesh(join(parts), m));
    const wings = [-1, 1].map(s => { const o = new THREE.Group(); o.add(new THREE.Mesh(join([[ball(0.3, 12), ink, at(s * 0.05, -0.28, 0, 0, 0, s * 0.12, 0.32, 1.25, 0.75)]]), m)); o.position.set(s * 0.44, 1.05, 0); root.add(o); return o; });
    return { root: cast(root), wings };
}
const ring_ = r => new THREE.TorusGeometry(r, 0.022, 6, 18);
export function seahorseMesh(color = 0xFFC45A, fin = 0xFF8FA8, crown = true) {
    const parts = [[taper([[0, 1.42, 0.02], [0, 1.2, -0.1], [0, 0.95, 0], [0, 0.66, 0.08], [0, 0.4, -0.02], [0, 0.2, -0.1]], 0.13, 0.12, 10, 16), color, null], [taper([[0, 0.22, -0.1], [0, 0.04, -0.12], [0, -0.1, -0.02], [0, -0.1, 0.14], [0, 0.02, 0.18], [0, 0.07, 0.09], [0, 0.0, 0.05]], 0.12, 0.03, 8, 18), color, null]];
    parts.push([ball(0.2, 14), color, at(0, 0.78, 0.05, 0.1, 0, 0, 0.85, 1.3, 1)], [ball(0.17, 12), 0xFFF0CE, at(0, 0.76, 0.11, 0.1, 0, 0, 0.78, 1.25, 0.9)], [ball(0.19, 14), color, at(0, 1.44, 0.07)], [cone(0.065, 0.09, 0.3), color, at(0, 1.4, 0.18, PI / 2 + 0.12)], [ball(0.075, 8), color, at(0, 1.365, 0.48)]);
    for (let i = 0; i < 5; i++) parts.push([new THREE.TorusGeometry(0.158 - Math.abs(i - 2) * 0.016, 0.016, 5, 14), fin, at(0, 0.56 + i * 0.12, 0.05, PI / 2, 0, 0, 1, 1.12, 1)]);
    eyes(parts, 0.14, 1.5, 0.15, 0.07);
    for (const s of [-1, 1]) parts.push([ball(0.12, 9), fin, at(s * 0.17, 1.4, -0.04, 0, s * 0.6, 0, 0.2, 0.9, 0.8)]);
    parts.push([ball(0.24, 10), fin, at(0, 0.86, -0.18, 0, 0, 0, 0.1, 1, 0.75)]);
    if (crown) for (let i = 0; i < 3; i++) parts.push([cone(0.01, 0.045, 0.2), fin, at((i - 1) * 0.08, 1.6, 0, -0.25, 0, (1 - i) * 0.4)], [ball(0.03, 6), 0xFFF4C0, at((i - 1) * 0.155, 1.79, -0.05)]);
    const root = new THREE.Group(); root.add(new THREE.Mesh(join(parts), V()));
    return { root: cast(root) };
}
// Bram: a round guardian of stone with a garden on one shoulder and a spear that has become a perch
export function golemMesh() {
    const stone = 0xD9CBB4, dark = 0xA8997F, parts = [[ball(0.85, 18), stone, at(0, 1.05, 0, 0, 0, 0, 1, 1.02, 0.86)], [ball(0.56, 16), stone, at(0, 2.02, 0.08, 0, 0, 0, 1.08, 0.86, 0.95)], [new THREE.TorusGeometry(0.8, 0.09, 6, 26), 0x3FB8B4, at(0, 0.86, 0, PI / 2, 0, 0, 1.03, 0.9, 1)], [new THREE.CylinderGeometry(0.2, 0.2, 0.1, 18), 0xFFCF5A, at(0, 1.3, 0.73, PI / 2 - 0.25)]];
    parts.push([new THREE.CylinderGeometry(0.5, 0.62, 0.3, 14), dark, at(0, 2.42, 0.02)], [new THREE.CylinderGeometry(0.16, 0.42, 0.26, 12), dark, at(0, 2.66, 0.02)], [ball(0.12, 9), 0xFFCF5A, at(0, 2.84, 0.02)], [ball(0.16, 10), stone, at(0, 1.92, 0.62)]);
    for (const s of [-1, 1]) parts.push([ball(0.15, 12), 0x2A2436, at(s * 0.23, 2.08, 0.5)], [ball(0.085, 10), 0xBFFFF0, at(s * 0.23, 2.09, 0.6)], [new THREE.BoxGeometry(0.26, 0.08, 0.1), dark, at(s * 0.24, 2.27, 0.55, 0, 0, s * -0.18)], [ball(0.34, 12), dark, at(s * 0.42, 0.18, 0.1, 0, 0, 0, 1, 0.75, 1.25)], [ball(0.32, 12), stone, at(s * 0.92, 1.5, 0)]);
    smile(parts, 1.76, 0.6, 0.12);
    const r = random(14); for (let i = 0; i < 13; i++) { const a = i * 2.4, d = Math.sqrt(i / 13) * 0.34; parts.push(i % 3 ? [ball(0.09 + r() * 0.06, 7), [0x7FBF6A, 0x5FA87A, 0xF2A0B4][i % 3], at(-0.92 + Math.cos(a) * d, 1.76, Math.sin(a) * d, 0, 0, 0, 1, 0.7, 1)] : [cone(0.02, 0.04, 0.3 + r() * 0.2, 5), 0xF2A0B4, at(-0.92 + Math.cos(a) * d, 1.72, Math.sin(a) * d, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4)]); }
    const root = new THREE.Group(), m = V(); root.add(new THREE.Mesh(join(parts), m));
    const arms = [-1, 1].map(s => { const o = new THREE.Group(), p = [[ball(0.2, 10), stone, at(s * 0.12, -0.38, 0.06, 0, 0, 0, 1, 1.7, 1)], [ball(0.26, 12), dark, at(s * 0.16, -0.78, 0.14)]]; if (s > 0) p.push([new THREE.CylinderGeometry(0.045, 0.045, 3.1, 8), 0xB98A4A, at(0.18, -0.1, 0.36)], [new THREE.ConeGeometry(0.14, 0.42, 6), 0xFFCF5A, at(0.18, 1.6, 0.36)], [ball(0.12, 9), 0xFF9F6A, at(0.18, 1.0, 0.44, 0, 0, 0, 1, 0.8, 1)]); o.add(new THREE.Mesh(join(p), m)); o.position.set(s * 0.95, 1.5, 0); root.add(o); return o; });
    return { root: cast(root), arms };
}
// Orin: a nautilus in half-moon glasses, his library on his back
export function nautilusMesh() {
    const parts = [], cream = 0xFFF1DC, rust = 0xC96A4A;
    for (let i = 0; i < 40; i++) { const u = i / 39, a = 0.5 - u * 8.2, k = Math.exp(-u * 1.75), d = 0.72 * k, w = 0.5 * k; parts.push([ball(w, 12), i % 4 < 2 ? cream : rust, at(0, 1.25 + Math.sin(a) * d, -0.42 + Math.cos(a) * d, 0, 0, 0, 1.02, 1, 1)]); }
    parts.push([ball(0.42, 16), 0xFFC9A0, at(0, 0.98, 0.5, 0, 0, 0, 1.05, 0.95, 0.9)], [ball(0.5, 14), rust, at(0, 1.38, 0.3, 0.35, 0, 0, 0.98, 0.42, 0.95)]);
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.3, s = Math.sin(a), l = 0.5 - Math.abs(i - 4) * 0.03; parts.push([taper([[s * 0.28, 0.76, 0.66], [s * 0.42, 0.55, 0.92], [s * 0.5, 0.42 + (i % 2) * 0.06, 0.95 + l * 0.5], [s * 0.46, 0.56, 1.05 + l * 0.6]], 0.075, 0.03, 6, 10), 0xFFC9A0, null]); }
    eyes(parts, 0.24, 1.08, 0.78, 0.125); smile(parts, 0.85, 0.87, 0.07);
    for (const s of [-1, 1]) parts.push([new THREE.TorusGeometry(0.145, 0.018, 6, 18), 0xF2B84B, at(s * 0.24, 1.05, 0.93, -0.1, s * 0.18)], [ball(0.05, 7), 0xFF9F8A, at(s * 0.36, 0.92, 0.76)]);
    parts.push([new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5), 0xF2B84B, at(0, 1.06, 0.95, 0, 0, PI / 2)], [new THREE.BoxGeometry(0.34, 0.09, 0.26), 0x3F8F99, at(0.5, 0.62, 1.12, 0.2, -0.3, 0.1)], [new THREE.BoxGeometry(0.31, 0.06, 0.24), 0xFFF6E2, at(0.5, 0.65, 1.13, 0.2, -0.3, 0.1)]);
    const root = new THREE.Group(); root.add(new THREE.Mesh(join(parts), V()));
    return { root: cast(root) };
}
// Sela: a sea angel, more light than body
export function angelMesh() {
    const root = new THREE.Group(), pale = 0xD8FFFA, glow = V({ emissive: 0x6FE8E0, emissiveIntensity: 0.55 });
    const parts = [[taper([[0, 1.3, 0], [0, 1.0, 0], [0, 0.6, 0.02], [0, 0.2, -0.05], [0, -0.25, -0.16]], 0.27, 0.05, 14, 16), pale, null], [ball(0.33, 18), pale, at(0, 1.5, 0.03, 0, 0, 0, 1, 0.95, 0.95)], [ball(0.13, 12), 0xFFB58A, at(0, 0.92, 0.17, 0, 0, 0, 1, 1.5, 0.8)]];
    for (const s of [-1, 1]) parts.push([ball(0.075, 10), 0x24405A, at(s * 0.14, 1.52, 0.3, 0, 0, 0, 0.9, 1.25, 0.6)], [ball(0.024, 6), W, at(s * 0.14 + 0.02, 1.56, 0.345)], [ball(0.045, 7), 0xFFB8C8, at(s * 0.22, 1.42, 0.27, 0, 0, 0, 1, 0.6, 0.5)], [taper([[s * 0.13, 1.76, 0], [s * 0.2, 2.0, -0.05], [s * 0.32, 2.14, -0.03]], 0.05, 0.03, 6, 8), pale, null], [ball(0.07, 9), 0xFFE9A8, at(s * 0.33, 2.16, -0.03)]);
    smile(parts, 1.42, 0.335, 0.05);
    root.add(new THREE.Mesh(join(parts), glow));
    const arms = [-1, 1].map(s => { const o = new THREE.Group(), m = new THREE.Mesh(join([[ball(0.46, 14), 0xB8FFF4, at(s * 0.42, 0.04, 0, 0, 0, s * 0.35, 1, 0.52, 0.1)]]), V({ emissive: 0x6FE8E0, emissiveIntensity: 0.6, transparent: true, opacity: 0.78 })); o.add(m); o.position.set(s * 0.2, 1.05, 0); root.add(o); return o; });
    return { root, arms };
}
export function octopusMesh() {
    const skin = 0xB07BFF, pale = 0xE6D3FF, parts = [[ball(0.72, 22), skin, at(0, 1.3, -0.1, -0.25, 0, 0, 0.95, 1.12, 1)], [ball(0.52, 16), skin, at(0, 0.62, 0, 0, 0, 0, 1.05, 0.7, 1)]];
    for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) / 8 * PI * 2, c = Math.cos(a), s = Math.sin(a), k = i % 2, p = (d, y, w = 0) => [c * d - s * w, y, s * d + c * w];
        parts.push([taper([p(0.25, 0.55), p(0.7, 0.3), p(1.15, 0.1 + k * 0.06), p(1.55, 0.2 + k * 0.12, 0.1), p(1.68, 0.46 + k * 0.1, 0.25), p(1.52, 0.6 + k * 0.1, 0.32)], 0.21, 0.05, 8, 18), skin, null]);
        for (let j = 0; j < 5; j++) parts.push([ball(0.055 - j * 0.006, 6), pale, at(...p(0.75 + j * 0.16, 0.12 - j * 0.02 + k * j * 0.012))]);
    }
    eyes(parts, 0.27, 1.0, 0.5, 0.17); smile(parts, 0.74, 0.55, 0.1);
    for (const s of [-1, 1]) parts.push([ball(0.08, 7), 0xFF9FC8, at(s * 0.43, 0.82, 0.42, 0, 0, 0, 1, 0.65, 0.6)], [new THREE.TorusGeometry(0.19, 0.055, 7, 18), 0xF2B84B, at(s * 0.23, 1.6, 0.55, -0.42, s * 0.3)], [new THREE.CircleGeometry(0.18, 16), 0x9FF0FF, at(s * 0.23, 1.6, 0.56, -0.42, s * 0.3)]);
    parts.push([new THREE.TorusGeometry(0.715, 0.05, 6, 28), 0x7E5230, at(0, 1.5, -0.1, PI / 2 + 0.2)]);
    // the spanner it always carries
    parts.push([new THREE.CylinderGeometry(0.04, 0.04, 0.6, 7), 0xC4D2DC, at(1.42, 1.0, 0.72, 0.2, 0, -0.3)], [new THREE.TorusGeometry(0.1, 0.045, 6, 12, PI * 1.5), 0xC4D2DC, at(1.52, 1.33, 0.78, 0, 0, 2.1)]);
    const root = new THREE.Group();
    root.add(new THREE.Mesh(join(parts), moving(V(), 'octopus', 'float out_ = smoothstep(0.55, 1.6, length(position.xz)) * step(position.y, 0.95) + step(0.95, position.y) * step(1.2, position.x); float turn_ = atan(position.z, position.x); transformed.y += sin(uTime * 1.7 + floor(turn_ * 1.2732) * 1.9) * out_ * 0.17; transformed.xz *= 1.0 + sin(uTime * 1.1 + floor(turn_ * 1.2732) * 2.6) * out_ * 0.05;')));
    return { root: cast(root) };
}
export function marlowMesh() {
    const m = turtleMesh(1.75), parts = [];
    // round spectacles, bushy brows, and a garden that has grown on its back
    for (const s of [-1, 1]) parts.push([new THREE.TorusGeometry(0.12, 0.018, 6, 18), 0xF2B84B, at(s * 0.2, 0.17, 0.585, 0, s * 0.5, 0)], [ball(0.07, 7), 0xF4F4EA, at(s * 0.17, 0.33, 0.5, 0, 0, -s * 0.35, 1.6, 0.6, 0.8)]);
    parts.push([new THREE.CylinderGeometry(0.014, 0.014, 0.14, 5), 0xF2B84B, at(0, 0.19, 0.64, 0, 0, PI / 2)]);
    for (let i = 0; i < 5; i++) parts.push([ball(0.1 - Math.abs(i - 2) * 0.012, 7), 0xF4F4EA, at((i - 2) * 0.09, -0.14 - (2 - Math.abs(i - 2)) * 0.05, 0.42, 0, 0, 0, 0.8, 1.3, 0.7)]);
    m.face.add(new THREE.Mesh(join(parts), V()));
    const back = [], r = random(4);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.15 + Math.sqrt(i / 16) * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d, y = Math.sqrt(Math.max(0, 1 - (x / 0.86) ** 2 - (z / 1.08) ** 2)) * 0.48; back.push(i % 3 ? [ball(0.07 + r() * 0.07, 7), [0x7FBF6A, 0xA8D878, 0xFF9FC0][i % 3], at(x, y, z, 0, 0, 0, 1, 0.6, 1)] : [cone(0.02, 0.045, 0.2 + r() * 0.15, 5), 0xFF8FA8, at(x, y, z, z * 0.6, 0, -x * 0.6)]); }
    m.root.add(new THREE.Mesh(join(back), V()));
    return { ...m, root: cast(m.root) };
}

export function relicMesh(key) {
    const gold = 0xFFCF5A, parts = {
        compass: () => [[new THREE.CylinderGeometry(0.42, 0.42, 0.13, 24), gold, null], [new THREE.CylinderGeometry(0.35, 0.35, 0.02, 24), 0xE9FBFF, at(0, 0.07, 0)], [new THREE.TorusGeometry(0.39, 0.045, 7, 26), 0xE0A03A, at(0, 0.07, 0, PI / 2)], [new THREE.ConeGeometry(0.06, 0.28, 4), 0xFF5F6F, at(0.09, 0.1, 0.09, PI / 2, 0, -0.8)], [new THREE.ConeGeometry(0.06, 0.28, 4), 0x2F9FB4, at(-0.09, 0.1, -0.09, -PI / 2, 0, -0.8)], [ball(0.045, 8), gold, at(0, 0.1, 0)], [new THREE.TorusGeometry(0.1, 0.03, 6, 14), gold, at(0, 0, -0.5, PI / 2)]],
        flute: () => [[cone(0.17, 0.06, 1.1, 12), 0xFFE7CF, at(0, -0.5, 0)], ...[0, 1, 2, 3].map(i => [new THREE.TorusGeometry(0.075 + i * 0.027, 0.022, 6, 14), 0xFF9FB8, at(0, -0.4 + i * 0.27, 0, PI / 2)]), ...[0, 1, 2].map(i => [ball(0.03, 7), 0x5A3A3A, at(0, -0.1 + i * 0.17, 0.115 + i * 0.015)]), [new THREE.ConeGeometry(0.27, 0.32, 14, 1, true), 0xFFC9A8, at(0, 0.68, 0, PI)]],
        cup: () => [[new THREE.LatheGeometry([[0.02, -0.42], [0.26, -0.42], [0.26, -0.36], [0.07, -0.28], [0.06, -0.12], [0.24, 0], [0.33, 0.26], [0.35, 0.42], [0.3, 0.42], [0.27, 0.24], [0.02, 0.04]].map(([x, y]) => new THREE.Vector2(x, y)), 22), gold, null], ...[0, 1, 2, 3, 4, 5].map(i => [new THREE.OctahedronGeometry(0.055), [0xFF7F6F, 0xFFF0A6][i % 2], at(Math.sin(i * 1.047) * 0.325, 0.24, Math.cos(i * 1.047) * 0.325)]), ...[-1, 1].map(s => [new THREE.TorusGeometry(0.14, 0.03, 6, 14, PI * 1.2), gold, at(s * 0.36, 0.18, 0, 0, 0, s > 0 ? -1.9 : 1.3)])],
        crown: () => [[new THREE.TorusGeometry(0.36, 0.06, 8, 26), 0xFF8FA8, at(0, -0.14, 0, PI / 2)], ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * PI * 2, h = i % 3 ? 0.26 : 0.42; return [[cone(0.02, 0.055, h, 6), 0xFF8FA8, at(Math.sin(a) * 0.36, -0.12, Math.cos(a) * 0.36, Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22)], [ball(i % 3 ? 0.05 : 0.075, 8), i % 3 ? 0xFFF4E2 : gold, at(Math.sin(a) * (0.36 + h * 0.22), -0.12 + h, Math.cos(a) * (0.36 + h * 0.22))]]; }).flat()],
    }[key]();
    const m = new THREE.Mesh(join(parts), V({ emissive: 0xFFB04A, emissiveIntensity: 0.16, side: THREE.DoubleSide }));
    m.castShadow = true;
    return m;
}

// Wick: soft and pink, feathery gills, a hat with a candle on it and a pencil behind them
export function axolotlMesh() {
    const pink = 0xFFB3CC, deep = 0xF2668F, parts = [[ball(0.42, 20), pink, at(0, 0.95, 0.08, 0, 0, 0, 1.22, 0.86, 0.98)], [ball(0.34, 16), pink, at(0, 0.42, -0.02, 0, 0, 0, 0.92, 1.1, 0.86)], [ball(0.27, 14), 0xFFE0E8, at(0, 0.42, 0.1, 0, 0, 0, 0.86, 1.05, 0.8)]];
    for (const s of [-1, 1]) {
        parts.push([ball(0.075, 12), INK, at(s * 0.3, 1.0, 0.42)], [ball(0.024, 7), W, at(s * 0.285, 1.03, 0.49)], [ball(0.07, 8), 0xFF8FAE, at(s * 0.38, 0.86, 0.34, 0, 0, 0, 1, 0.65, 0.6)]);
        for (let i = 0; i < 3; i++) { const a = 0.75 - i * 0.55, ex = s * (0.46 + Math.cos(a) * 0.42), ey = 1.0 + Math.sin(a) * 0.44; parts.push([taper([[s * 0.4, 1.0 + (1 - i) * 0.12, -0.04], [(s * 0.4 + ex) / 2, (1 + ey) / 2 + 0.04, -0.1], [ex, ey, -0.14]], 0.05, 0.02, 6, 6), deep, null]); for (let k = 1; k < 5; k++) for (const side of [-1, 1]) { const u = k / 4.6; parts.push([ball(0.055 - k * 0.006, 6), deep, at(s * 0.4 + (ex - s * 0.4) * u - Math.sin(a) * side * 0.05 * s, 1 + (ey - 1) * u + (1 - u) * (1 - i) * 0.1 + Math.cos(a) * side * 0.05, -0.05 - u * 0.09)]); } }
        parts.push([taper([[s * 0.28, 0.52, 0.1], [s * 0.42, 0.4, 0.22], [s * 0.4, 0.34, 0.36]], 0.075, 0.05, 6, 6), pink, null], [taper([[s * 0.16, 0.2, 0], [s * 0.2, 0.08, 0.08], [s * 0.2, 0.04, 0.2]], 0.1, 0.07, 6, 6), pink, null]);
    }
    parts.push([taper([[0, 0.34, -0.22], [0, 0.2, -0.6], [0.1, 0.3, -1.0], [0.16, 0.5, -1.2]], 0.2, 0.03, 8, 12), pink, null], [ball(0.3, 12), deep, at(0.06, 0.36, -0.82, 0.1, 0.12, 0, 0.09, 0.75, 1.25)]);
    smile(parts, 0.84, 0.475, 0.09);
    parts.push([new THREE.CylinderGeometry(0.34, 0.38, 0.05, 18), 0xE8B04A, at(0, 1.29, 0.02, -0.08)], [new THREE.SphereGeometry(0.27, 16, 8, 0, PI * 2, 0, PI / 2), 0xF2C46A, at(0, 1.3, 0.02, -0.08)], [new THREE.CylinderGeometry(0.075, 0.09, 0.07, 10), 0x9A6240, at(0, 1.46, 0.22, 0.6)],
        [new THREE.CylinderGeometry(0.022, 0.022, 0.5, 6), 0xFFD23E, at(-0.42, 1.18, 0.12, 1.2, 0, 0.2)], [new THREE.CylinderGeometry(0.09, 0.09, 0.62, 10), 0xF7E9C8, at(0.44, 0.36, 0.34, 0, 0.3, 1.2)], [new THREE.CylinderGeometry(0.095, 0.095, 0.08, 10), 0xE25B48, at(0.44, 0.36, 0.34, 0, 0.3, 1.2)]);
    const root = new THREE.Group(); root.add(new THREE.Mesh(join(parts), V()), new THREE.Mesh(join([[ball(0.085, 10), 0xFFF0B0, at(0, 1.55, 0.28, 0, 0, 0, 0.8, 1.35, 0.8)]]), V({ emissive: 0xFFB84A, emissiveIntensity: 1.3 })));
    return { root: cast(root) };
}
// Vesper, the right way up; buildPeople turns the root over. Wings fold round like a cloak and open to wave
export function batMesh() {
    const fur = 0x7A6AA8, soft = 0xA896D0, wing = 0x5A4C8C, parts = [[ball(0.36, 18), fur, at(0, 0.52, 0, 0, 0, 0, 0.9, 1.15, 0.85)], [ball(0.28, 14), soft, at(0, 0.5, 0.12, 0, 0, 0, 0.82, 1.05, 0.72)], [ball(0.36, 20), fur, at(0, 1.08, 0.04, 0, 0, 0, 1.06, 0.92, 0.95)], [ball(0.2, 14), soft, at(0, 0.98, 0.26, 0, 0, 0, 1.15, 0.75, 0.75)], [ball(0.05, 9), 0xFF9FB8, at(0, 1.05, 0.42, 0, 0, 0, 1.3, 0.8, 0.8)]];
    eyes(parts, 0.17, 1.17, 0.31, 0.095); smile(parts, 0.95, 0.4, 0.05);
    for (const s of [-1, 1]) parts.push([new THREE.ConeGeometry(0.17, 0.52, 14), fur, at(s * 0.25, 1.52, 0, 0, 0, -s * 0.22, 1, 1, 0.45)], [new THREE.ConeGeometry(0.1, 0.36, 12), 0xFFB0D0, at(s * 0.245, 1.49, 0.05, 0, 0, -s * 0.22, 1, 1, 0.35)], [taper([[s * 0.12, 0.2, 0], [s * 0.13, 0.05, 0.02], [s * 0.13, -0.04, 0.08]], 0.05, 0.035, 5, 5), 0x3E3468, null], [ball(0.055, 7), 0xFFA9C8, at(s * 0.27, 1.03, 0.29, 0, 0, 0, 1, 0.6, 0.5)]);
    parts.push([new THREE.TorusGeometry(0.27, 0.045, 7, 22), 0x7FE8E0, at(0, 0.83, 0.03, PI / 2)], [new THREE.OctahedronGeometry(0.075), 0xBFFFF4, at(0, 0.78, 0.31)]);
    const root = new THREE.Group(); root.add(new THREE.Mesh(join(parts), V({ emissive: 0x8A78C8, emissiveIntensity: 0.22 })));
    const arms = [-1, 1].map(s => {
        const shape = new THREE.Shape(); shape.moveTo(0, 0.18); shape.quadraticCurveTo(0.42, 0.4, 0.82, 0.14); shape.quadraticCurveTo(0.7, -0.05, 0.68, -0.3); shape.quadraticCurveTo(0.52, -0.2, 0.42, -0.5); shape.quadraticCurveTo(0.28, -0.32, 0.04, -0.52); shape.closePath();
        const g = new THREE.Group(), m = new THREE.Mesh(join([[new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false, curveSegments: 8 }), wing, null], ...[[0.82, 0.14], [0.68, -0.3], [0.42, -0.5]].map(([x, y]) => [taper([[0, 0.16, 0.02], [x * 0.5, y * 0.4 + 0.16, 0.03], [x, y, 0.02]], 0.035, 0.018, 5, 6), fur, null])]), V({ side: THREE.DoubleSide }));
        m.scale.x = s; g.add(m); g.position.set(s * 0.26, 0.62, 0.02); root.add(g); return g;
    });
    return { root: cast(root), arms };
}

export const CHIME_COLORS = [0xFF7F9E, 0xFFC857, 0x5BE0C0, 0x8F9BFF];
// Juno the otter: a straw hat, a red scarf and wet whiskers
export function otterMesh() {
    const fur = 0x9A6844, cream = 0xF6E2C4, parts = [[ball(0.42, 16), fur, at(0, 0.58, 0, 0, 0, 0, 0.95, 1.3, 0.88)], [ball(0.36, 14), cream, at(0, 0.56, 0.09, 0, 0, 0, 0.86, 1.2, 0.86)], [ball(0.37, 16), fur, at(0, 1.3, 0.02, 0, 0, 0, 1.12, 0.94, 1)], [ball(0.2, 12), cream, at(0, 1.2, 0.27, 0, 0, 0, 1.3, 0.8, 0.8)], [ball(0.06, 8), INK, at(0, 1.29, 0.42, 0, 0, 0, 1.3, 0.85, 0.8)]];
    parts.push([taper([[0, 0.24, -0.25], [0.12, 0.12, -0.62], [0.36, 0.1, -0.98]], 0.17, 0.06, 8), fur, null], [new THREE.TorusGeometry(0.31, 0.085, 8, 20), 0xFF6F61, at(0, 0.99, 0.02, PI / 2)], [ball(0.12, 8), 0xFF6F61, at(0.14, 0.86, 0.3, 0, 0, 0.4, 0.7, 1.3, 0.4)]);
    for (const s of [-1, 1]) { parts.push([ball(0.09, 8), fur, at(s * 0.37, 1.42, -0.02)], [ball(0.15, 9), 0x7C5236, at(s * 0.2, 0.08, 0.14, 0, 0, 0, 0.95, 0.5, 1.4)], [ball(0.05, 6), 0xFFB0A0, at(s * 0.29, 1.2, 0.27, 0, 0, 0, 1, 0.7, 0.5)]); for (const k of [-1, 1]) parts.push([cone(0.007, 0.004, 0.26, 4), 0x4A3428, at(s * 0.17, 1.2 + k * 0.03, 0.38, 0, 0, -s * (1.45 + k * 0.12))]); }
    eyes(parts, 0.155, 1.38, 0.29, 0.075); smile(parts, 1.17, 0.425, 0.06);
    parts.push([cone(0.52, 0.5, 0.05, 22), 0xF2D079, at(0, 1.55, -0.03, -0.1)], [cone(0.31, 0.25, 0.24, 18), 0xF7DB92, at(0, 1.58, -0.03, -0.1)], [cone(0.315, 0.305, 0.07, 18), 0xFF6F61, at(0, 1.59, -0.03, -0.1)]);
    const root = new THREE.Group(); root.add(new THREE.Mesh(join(parts), V())); const arms = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.34, 0.86, 0.06); g.add(new THREE.Mesh(join([[taper([[0, 0, 0], [s * 0.13, -0.16, 0.05], [s * 0.15, -0.33, 0.14]], 0.1, 0.075, 8, 8), fur, null], [ball(0.095, 9), 0x7C5236, at(s * 0.15, -0.35, 0.15)]]), V())); root.add(g); return g; });
    return { root: cast(root), arms };
}
// Kelo the gecko: overalls, sticky fingers, and more paint than on the boat
export function geckoMesh() {
    const skin = 0x8FD35F, pale = 0xE4F7B8, blue = 0x3FA7B8, parts = [[ball(0.33, 14), skin, at(0, 0.62, 0, 0, 0, 0, 0.95, 1.25, 0.85)], [ball(0.345, 14), blue, at(0, 0.48, 0, 0, 0, 0, 0.98, 0.95, 0.9)], [new THREE.BoxGeometry(0.34, 0.26, 0.06), blue, at(0, 0.78, 0.25, -0.18)], [ball(0.4, 18), skin, at(0, 1.27, 0.04, 0, 0, 0, 1.22, 0.78, 1)], [ball(0.33, 14), pale, at(0, 1.18, 0.14, 0, 0, 0, 1.24, 0.6, 0.98)]];
    parts.push([taper([[0, 0.34, -0.2], [0, 0.14, -0.6], [0.2, 0.2, -0.95], [0.44, 0.5, -0.92], [0.36, 0.72, -0.72]], 0.15, 0.045, 8, 20), skin, null]);
    for (const [x, y, z, r] of [[0.16, 1.55, -0.02, 0.07], [-0.12, 1.56, -0.12, 0.06], [0, 1.57, 0.1, 0.05]]) parts.push([ball(r, 7), 0xFFB347, at(x, y, z, 0, 0, 0, 1, 0.45, 1)]);
    for (const s of [-1, 1]) parts.push([ball(0.18, 12), skin, at(s * 0.32, 1.45, 0.14)], [new THREE.BoxGeometry(0.06, 0.3, 0.05), blue, at(s * 0.14, 0.95, 0.24, -0.3)], [ball(0.035, 6), 0xFFD23E, at(s * 0.13, 0.87, 0.3)], [ball(0.15, 9), skin, at(s * 0.17, 0.07, 0.12, 0, 0, 0, 1.05, 0.45, 1.4)]);
    eyes(parts, 0.33, 1.48, 0.21, 0.13); parts.push([new THREE.TorusGeometry(0.19, 0.018, 5, 16, PI), 0x3A5A20, at(0, 1.23, 0.43, 0.1, 0, PI)], [ball(0.06, 7), 0xFF7FA0, at(0.3, 1.2, 0.38, 0, 0, 0, 1, 0.7, 0.4)], [ball(0.05, 7), 0xFFC93D, at(-0.12, 0.45, 0.31, 0, 0, 0, 1, 1, 0.4)], [ball(0.04, 7), 0xFF6F61, at(0.13, 0.5, 0.31, 0, 0, 0, 1, 1, 0.4)]);
    const root = new THREE.Group(); root.add(new THREE.Mesh(join(parts), V())); const arms = [-1, 1].map(s => {
        const g = new THREE.Group(), own = [[taper([[0, 0, 0], [s * 0.14, -0.13, 0.08], [s * 0.18, -0.24, 0.22]], 0.075, 0.055, 7, 8), skin, null]]; for (const k of [-1, 0, 1]) own.push([ball(0.045, 7), 0x7CC24E, at(s * 0.18 + k * 0.06, -0.25, 0.27)]);
        if (s > 0) own.push([cone(0.022, 0.022, 0.5, 6), 0xC98B58, at(0.18, -0.4, 0.28)], [cone(0.05, 0.05, 0.08, 8), 0xD8DEE4, at(0.18, 0.08, 0.28)], [cone(0.055, 0.02, 0.15, 8), 0xFF6F61, at(0.18, 0.15, 0.28)]);
        g.position.set(s * 0.29, 0.86, 0.06); g.add(new THREE.Mesh(join(own), V())); root.add(g); return g; });
    return { root: cast(root), arms };
}
// Bo the capybara, sitting. The orange has been on that head since the morning
export function capybaraMesh() {
    const fur = 0xB98257, dark = 0x94623E, parts = [[ball(0.72, 18), fur, at(0, 0.62, -0.28, -0.25, 0, 0, 0.92, 0.88, 1.12)], [ball(0.5, 14), 0xCB986C, at(0, 0.6, 0.14, 0, 0, 0, 0.9, 1.05, 0.85)], [ball(0.42, 16), fur, at(0, 1.32, 0.3, 0, 0, 0, 0.92, 0.88, 1.12)], [ball(0.34, 14), fur, at(0, 1.24, 0.62, 0, 0, 0, 0.92, 0.86, 0.95)], [ball(0.24, 12), dark, at(0, 1.29, 0.8, 0, 0, 0, 1.05, 0.72, 0.62)]];
    for (const s of [-1, 1]) parts.push([ball(0.035, 6), INK, at(s * 0.09, 1.34, 0.94)], [ball(0.1, 9), dark, at(s * 0.29, 1.62, 0.1, 0, 0, 0, 0.8, 1, 0.6)], [ball(0.075, 9), INK, at(s * 0.31, 1.42, 0.55)], [ball(0.09, 9), dark, at(s * 0.3, 1.455, 0.54, 0, 0, 0, 1, 0.72, 1.1)], [ball(0.02, 5), W, at(s * 0.37, 1.425, 0.59)], [cone(0.16, 0.13, 0.62, 10), fur, at(s * 0.27, 0.02, 0.34, -0.1)], [ball(0.16, 9), dark, at(s * 0.27, 0.07, 0.46, 0, 0, 0, 1, 0.5, 1.3)], [ball(0.24, 10), dark, at(s * 0.52, 0.14, 0.1, 0, 0, 0, 0.8, 0.55, 1.5)], [ball(0.06, 7), 0xFFA98F, at(s * 0.27, 1.22, 0.72, 0, 0, 0, 0.6, 0.6, 1)]);
    smile(parts, 1.16, 0.915, 0.08); parts.push([ball(0.19, 12), 0xFF9A3D, at(0, 1.83, 0.28)], [cone(0.02, 0.015, 0.08, 5), 0x6B4A2E, at(0, 2.0, 0.28)], [ball(0.1, 8), 0x5FB85A, at(0.09, 2.04, 0.28, 0, 0, 0.3, 1, 0.2, 0.55)]);
    const root = new THREE.Group(); root.add(new THREE.Mesh(join(parts), V())); return { root: cast(root) };
}

const LAND = new Set(['pinch', 'pip', 'vesper', 'juno', 'kelo', 'bo', 'nim', 'alba']);  // the ones who live in the air
export function buildPeople(scene, addStill, facts) {
    // What never moves: the stands, the rings of pebbles, the door frame's lamps
    const still = [], r = random(91);
    for (const p of STANDS) still.push([new THREE.CylinderGeometry(0.42, 0.55, 0.22, 14), 0xE9D5CC, at(p.x, p.y + 0.08, p.z)], [new THREE.CylinderGeometry(0.26, 0.34, 0.75, 12), 0xF7EBDD, at(p.x, p.y + 0.5, p.z)], [new THREE.CylinderGeometry(0.44, 0.34, 0.16, 14), 0xFFB9C4, at(p.x, p.y + 0.92, p.z)]);
    still.push([new THREE.CylinderGeometry(0.6, 0.8, 0.8, 12), 0xF7EBDD, at(VAULT.x, VAULT.y + 0.3, VAULT.z)], [new THREE.CylinderGeometry(0.72, 0.62, 0.14, 12), 0xFFB9C4, at(VAULT.x, VAULT.y + 0.74, VAULT.z)]);
    const stone = (list, tones) => { const m = new THREE.Mesh(join(list), V()); m.receiveShadow = true; addStill(m); };
    stone(still);
    for (const d of Object.values(DIGS)) stone(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * PI * 2, x = d.x + Math.cos(a) * 1.35, z = d.z + Math.sin(a) * 1.35; return [ball(0.17 + r() * 0.1, 8), [0xFFF4E2, 0xFFB9C4, 0xBFE6EA][i % 3], at(x, floorAt(x, z) + 0.05, z, 0, r() * 3, 0, 1.2, 0.7, 1)]; }));
    const mounds = Object.entries(DIGS).map(([key, d]) => { const m = new THREE.Mesh(join([[ball(0.85, 16), 0xF3DDA6, at(0, -0.08, 0, 0, 0, 0, 1, 0.36, 1)], [new THREE.BoxGeometry(0.9, 0.07, 0.13), 0xE2574C, at(0, 0.25, 0, 0, 0.78)], [new THREE.BoxGeometry(0.9, 0.07, 0.13), 0xE2574C, at(0, 0.25, 0, 0, -0.78)]]), V()); m.position.set(d.x, d.y, d.z); scene.add(m); return { m, key, d }; });

    // The door and its four stones
    const swirl = []; for (let i = 0; i < 22; i++) { const a = 0.6 + i * 0.5 - i * i * 0.006, d = 0.14 + i * 0.056; swirl.push([ball(0.085 + i * 0.0035, 8), CHIME_COLORS[i % 4], at(Math.cos(a) * d * 1.15, 2.4 + Math.sin(a) * d * 1.15, SLAB.half[2] + 0.1)]); }
    const face = new THREE.Shape(), [wide, tall, deep] = SLAB.half; face.moveTo(-wide, -0.5); face.lineTo(-wide, tall * 2 - 2.4); face.absarc(0, tall * 2 - 2.4, wide, PI, 0, true); face.lineTo(wide, -0.5);
    const block = new THREE.ExtrudeGeometry(face, { depth: deep * 2 - 0.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 14 }); block.translate(0, 0, -deep);
    const slab = new THREE.Mesh(join([[block, 0xD8C6E6, null], [new THREE.CylinderGeometry(1.85, 1.85, 0.1, 30), 0xF1E6F6, at(0, 2.4, SLAB.half[2], PI / 2)], ...swirl]), V());
    slab.position.set(SLAB.x, SLAB.y, SLAB.z); slab.rotation.y = SLAB.turn; slab.castShadow = slab.receiveShadow = true; scene.add(slab);
    let down = facts.has('door') ? 1 : 0;
    const stones = CHIMES.map((p, i) => {
        const h = 1.7 - i * 0.22, m = new THREE.Mesh(join([[new THREE.CylinderGeometry(0.3, 0.55, h, 7), CHIME_COLORS[i], at(0, h / 2, 0)], [new THREE.OctahedronGeometry(0.4), CHIME_COLORS[i], at(0, h + 0.25, 0)], [new THREE.CylinderGeometry(0.62, 0.75, 0.2, 9), 0xD9CCE4, at(0, 0.05, 0)]]), V({ emissive: CHIME_COLORS[i], emissiveIntensity: 0, flatShading: true }));
        m.position.set(p.x, p.y, p.z); m.castShadow = true; scene.add(m); return m;
    });

    // Treasures: in the vault or on their stands, and one rising out of the sand just after a dig
    const relics = Object.keys(RELICS).map((key, i) => { const m = relicMesh(key); scene.add(m); return { m, key, i, rise: 9, from: null }; });

    const folk = { pinch: crabMesh(), marlow: marlowMesh(), fern: seahorseMesh(), oona: octopusMesh(), pip: puffinMesh(), bram: golemMesh(), orin: nautilusMesh(), sela: angelMesh(), wick: axolotlMesh(), vesper: batMesh(), juno: otterMesh(), kelo: geckoMesh(), bo: capybaraMesh(), ...Object.fromEntries(Object.entries(FOLK).map(([id, make]) => [id, make()])) }, state = {};
    for (const [id, f] of Object.entries(folk)) { const p = PEOPLE[id]; f.root.rotation.order = 'YXZ'; scene.add(f.root); state[id] = { yaw: p.turn, talk: 0, joy: 0, shy: 0 }; }
    const babies = BABIES.map((b, i) => { const m = seahorseMesh([0xFFD98A, 0x9FE8D0, 0xFFB0D0][i], [0xFF8FA8, 0x5FB8D8, 0xB07BFF][i], false); m.root.scale.setScalar(0.42); scene.add(m.root); return { ...m, x: b.x, y: b.y, z: b.z, yaw: i }; });
    // A golden sign over whoever has something for you
    const sign = () => { const m = new THREE.Mesh(join([[cone(0.11, 0.05, 0.36, 10), 0xFFD23E, at(0, 0.18, 0)], [ball(0.075, 9), 0xFFD23E, at(0, 0.05, 0)]]), new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })); scene.add(m); m.visible = false; return m; };
    const signs = {};

    const ease = (dt, k) => 1 - Math.exp(-dt * k), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
    return {
        joy(id) { if (state[id]) state[id].joy = 2.4; },
        rise(key, from) { const q = relics.find(x => x.key === key); q.rise = 0; q.from = from; },
        babies,
        // who: { id: { x, y, z, wants } }, everybody that can be talked to. trail: where the little ones swim behind Lumi
        update(dt, t, eye, under, lumi, reach, facts, talking, chimes, who) {
            const near = (p, far = reach) => Math.hypot(p.x - eye.x, p.z - eye.z) < far;
            for (const [id, f] of Object.entries(folk)) {
                const p = PEOPLE[id], s = state[id], land = LAND.has(id);
                f.root.visible = id === 'vesper' ? near(p, 34) : land ? near(p, 60) : under && near(p);
                if (!f.root.visible) continue;
                const away = Math.hypot(lumi.x - p.x, lumi.z - p.z), close = away < 8 && Math.abs(lumi.y - p.y) < 7, busy = talking === id;
                s.yaw = turn(s.yaw, close ? Math.atan2(lumi.x - p.x, lumi.z - p.z) : p.turn, ease(dt, id === 'marlow' ? 0 : 3.5));
                s.talk += ((busy ? 1 : 0) - s.talk) * ease(dt, 6); s.joy = Math.max(0, s.joy - dt);
                s.shy += ((lumi.wet && lumi.speed > 7 && away < 6 ? 1 : 0) - s.shy) * ease(dt, 7);  // a rush makes them flinch
                const chat = s.talk * Math.sin(t * 11) * 0.05, hop = Math.min(1, s.joy) * Math.abs(Math.sin(t * 7)) * 0.35;
                f.root.rotation.y = s.yaw;
                if (FOLK[id]) moveFolk(id, f, s, p, t, dt, { chat, hop, close, busy, ease });
                else if (id === 'pinch') {
                    f.root.position.set(p.x + (close ? 0 : Math.sin(t * 0.7) * 0.35 * Math.cos(p.turn)), p.y + hop + Math.abs(Math.sin(t * 7)) * (close ? 0 : 0.03), p.z - (close ? 0 : Math.sin(t * 0.7) * 0.35 * Math.sin(p.turn)));
                    f.root.scale.set(1.15 - chat, 1.15 + chat, 1.15);
                    const wave = close && !busy ? 1 : 0; s.wave = (s.wave || 0) + (wave - (s.wave || 0)) * ease(dt, 5);
                    f.claws[1].rotation.z = 0.15 + s.wave * (0.5 + Math.sin(t * 8) * 0.35) + s.talk * Math.sin(t * 5) * 0.3; f.claws[0].rotation.z = -0.15 - Math.max(0, Math.sin(t * 1.3)) * 0.25 - s.talk * Math.cos(t * 5) * 0.3 - Math.min(1, s.joy) * 0.6;
                } else if (id === 'pip') {
                    f.root.position.set(p.x, p.y + hop, p.z); f.root.scale.set(1.12 - chat, 1.12 + chat, 1.12); f.root.rotation.z = close ? 0 : Math.sin(t * 1.4) * 0.05;
                    s.wave = (s.wave || 0) + ((close && !busy ? 1 : 0) - (s.wave || 0)) * ease(dt, 5); const flap = Math.min(1, s.joy) * (1.2 + Math.sin(t * 22) * 0.6);
                    f.wings[0].rotation.z = -0.08 - flap - s.talk * Math.max(0, Math.sin(t * 5)) * 0.6; f.wings[1].rotation.z = 0.08 + flap + s.wave * (1.7 + Math.sin(t * 9) * 0.4);
                } else if (id === 'juno' || id === 'kelo') {
                    f.root.position.set(p.x, p.y + hop, p.z); f.root.scale.set(1.1 - chat, 1.1 + chat, 1.1); f.root.rotation.z = Math.sin(t * (id === 'juno' ? 1.2 : 1.9)) * 0.04;
                    s.wave = (s.wave || 0) + ((close && !busy ? 1 : 0) - (s.wave || 0)) * ease(dt, 5); const joy = Math.min(1, s.joy) * 2, work = id === 'kelo' && !close ? Math.sin(t * 3.4) * 0.35 : 0;
                    f.arms[0].rotation.z = -s.wave * (2 + Math.sin(t * 9) * 0.35) - joy - s.talk * Math.max(0, Math.sin(t * 5)) * 0.6; f.arms[1].rotation.z = joy + s.talk * Math.max(0, Math.cos(t * 4)) * 0.5; f.arms[1].rotation.x = work - 0.15;
                } else if (id === 'bo') {  // breathes, and now and then looks round. That is all, and it is plenty
                    f.root.position.set(p.x, p.y + hop * 0.15, p.z); const puff = Math.sin(t * 1.1) * 0.012 + chat * 0.6; f.root.scale.set(1.1 - puff, 1.1 + puff, 1.1); f.root.rotation.z = Math.sin(t * 0.4) * 0.015;
                } else if (id === 'marlow') {
                    f.root.position.set(p.x, p.y + 0.42 + Math.sin(t * 0.8) * 0.04 + hop * 0.4, p.z);
                    const look = close ? Math.atan2(Math.sin(Math.atan2(lumi.x - p.x, lumi.z - p.z) - p.turn), Math.cos(Math.atan2(lumi.x - p.x, lumi.z - p.z) - p.turn)) : Math.sin(t * 0.3) * 0.35;
                    f.face.rotation.y += (Math.max(-0.95, Math.min(0.95, look)) - f.face.rotation.y) * ease(dt, 1.6);
                    f.face.rotation.x = 0.05 + Math.sin(t * 0.55) * 0.05 + chat * 1.6 + (close ? -0.08 : 0.12); f.face.position.z = 1 - s.shy * 0.45;
                    f.fins.forEach((o, k) => { const side = k % 2 ? -1 : 1; o.rotation.z = side * (-0.22 + Math.sin(t * 0.7 + k) * 0.04 + Math.min(1, s.joy) * Math.sin(t * 7) * 0.4); });
                } else if (id === 'fern') {
                    f.root.position.set(p.x, p.y + 0.55 + Math.sin(t * 1.3) * 0.14 + hop, p.z); f.root.rotation.x = 0.06 + chat * 2 + s.shy * -0.35; f.root.rotation.z = Math.sin(t * 0.9) * 0.05; f.root.scale.setScalar(1.05);
                } else if (id === 'bram') {  // heavy: he leans rather than hops, and greets with his free hand
                    f.root.position.set(p.x, p.y + hop * 0.25, p.z); f.root.rotation.z = Math.sin(t * 0.6) * 0.02 + chat * 0.6; f.root.rotation.x = chat + (close ? 0.06 : 0);
                    s.wave = (s.wave || 0) + ((close && !busy ? 1 : 0) - (s.wave || 0)) * ease(dt, 3); f.arms[0].rotation.z = -s.wave * (1.9 + Math.sin(t * 5) * 0.3) - Math.min(1, s.joy) * 0.8; f.arms[1].rotation.z = 0.05 + Math.min(1, s.joy) * 0.3;
                } else if (id === 'orin') {
                    f.root.position.set(p.x, p.y + 0.25 + Math.sin(t * 1.1) * 0.12 + hop, p.z); f.root.rotation.x = Math.sin(t * 0.8) * 0.05 + chat * 2 - s.shy * 0.2; f.root.scale.setScalar(1.12 - s.shy * 0.12);
                } else if (id === 'wick') {
                    f.root.position.set(p.x, p.y + 0.18 + Math.sin(t * 1.5) * 0.07 + hop, p.z); f.root.rotation.x = Math.sin(t * 0.9) * 0.04 + chat * 2 - s.shy * 0.2; f.root.rotation.z = Math.sin(t * 1.1) * 0.05; f.root.scale.setScalar(1.15);
                } else if (id === 'vesper') {  // upside down on the bough. The wings are a cloak until somebody comes
                    s.wave = (s.wave || 0) + ((close ? 1 : 0) - (s.wave || 0)) * ease(dt, 3); const flap = Math.min(1, s.joy) * Math.sin(t * 16) * 0.5;
                    f.root.position.set(p.x, p.y + 3.0 - hop * 0.2, p.z); f.root.rotation.z = PI + Math.sin(t * 1.1) * 0.05 + chat * 0.5; f.root.scale.setScalar(1.15);
                    f.arms.forEach((o, k) => { const side = k ? 1 : -1; o.rotation.y = -side * (1.9 - s.wave * 1.55); o.rotation.z = side * (s.wave * (0.1 + (k && !busy ? Math.sin(t * 6) * 0.22 : 0)) + flap); });
                } else if (id === 'sela') {
                    f.root.position.set(p.x, p.y + 0.95 + Math.sin(t * 0.9) * 0.22 + hop, p.z); f.root.rotation.x = 0.05 + chat; f.root.scale.setScalar(1.25);
                    f.arms.forEach((o, k) => { o.rotation.z = (k ? 1 : -1) * (0.15 + Math.sin(t * (2.6 + s.joy)) * 0.5); });
                } else {
                    f.root.position.set(p.x, p.y + 0.05 + hop, p.z); const puff = 1 + Math.sin(t * 1.9) * 0.025 + chat - s.shy * 0.28; f.root.scale.set(0.95 * (2 - puff), 0.95 * puff, 0.95 * (2 - puff));
                }
            }
            // The little ones: hiding, then in a line behind Lumi, then home with Fern
            const home = facts.has('done:babies');
            babies.forEach((b, i) => {
                const found = facts.has('baby:' + i), a = t * 0.5 + i * 2.1, g = home ? { x: PEOPLE.fern.x + Math.cos(a) * 1.6, y: PEOPLE.fern.y + 1 + Math.sin(t * 1.1 + i) * 0.4, z: PEOPLE.fern.z + Math.sin(a) * 1.6 } : found ? { x: lumi.x - Math.sin(lumi.yaw || 0) * (1.5 + i * 0.7) + Math.cos(a) * 0.3, y: Math.max(floorAt(lumi.x, lumi.z) + 0.6, Math.min(-1, lumi.y + 0.2 + Math.sin(t * 2 + i) * 0.2)), z: lumi.z - Math.cos(lumi.yaw || 0) * (1.5 + i * 0.7) + Math.sin(a) * 0.3 } : { ...BABIES[i], y: BABIES[i].y + Math.sin(t * 1.8 + i) * 0.1 };
                const k = found && !home ? ease(dt, 2.6) : home ? ease(dt, 2) : 1, ox = b.x, oz = b.z;
                if (Math.hypot(g.x - b.x, g.z - b.z) > 40) Object.assign(b, g); else { b.x += (g.x - b.x) * k; b.y += (g.y - b.y) * k; b.z += (g.z - b.z) * k; }
                b.yaw = found && Math.hypot(b.x - ox, b.z - oz) > dt * 0.3 ? turn(b.yaw, Math.atan2(b.x - ox, b.z - oz), ease(dt, 5)) : turn(b.yaw, Math.atan2(lumi.x - b.x, lumi.z - b.z), ease(dt, 2));
                b.root.visible = under && near(b); b.root.position.set(b.x, b.y - 0.35, b.z); b.root.rotation.set(0.1, b.yaw, Math.sin(t * 3 + i) * 0.1);
            });

            if (facts.has('door') && down < 1) down = Math.min(1, down + dt * 0.32);
            slab.visible = down < 1 && under && near(SLAB);
            const sink = down * down * (3 - 2 * down); slab.position.y = SLAB.y - sink * 5; if (down > 0 && down < 1) slab.position.x = SLAB.x + Math.sin(t * 50) * 0.02;
            stones.forEach((m, i) => { m.visible = under && near(CHIMES[i]); m.material.emissiveIntensity = 0.05 + chimes.glow[i] * 0.42; m.scale.setScalar(1 + chimes.glow[i] * 0.07); });
            for (const q of mounds) q.m.visible = !facts.has('relic:' + MAPS[q.key].relic) && under && near(q.d);
            for (const q of relics) {
                const have = facts.has('relic:' + q.key), s = STANDS[q.i];
                if (q.rise < 2.6) { q.rise += dt; const u = Math.min(1, q.rise / 1.1); q.m.visible = true; q.m.position.set(q.from.x, q.from.y + u * (2 - u) * 2.1, q.from.z); q.m.rotation.y = q.rise * 3.4; q.m.scale.setScalar(q.rise > 2.2 ? Math.max(0.01, (2.6 - q.rise) / 0.4) : 1.15); continue; }
                const p = have ? { x: s.x, y: s.y + 1.62, z: s.z } : q.key === 'crown' ? { x: VAULT.x, y: VAULT.y + 1.45, z: VAULT.z } : null;
                q.m.visible = !!p && under && near(p); if (!q.m.visible) continue;
                q.m.position.set(p.x, p.y + Math.sin(t * 1.2 + q.i) * 0.08, p.z); q.m.rotation.y = t * 0.5 + q.i; q.m.scale.setScalar(1);
            }
            for (const [id, p] of Object.entries(who)) {
                const show = p.wants && talking !== id && near(p, 50) && (under || LAND.has(id) && (id !== 'vesper' || near(p, 24)));
                if (show && !signs[id]) signs[id] = sign();
                if (!signs[id]) continue;
                signs[id].visible = !!show; signs[id].position.set(p.x, p.top + 0.35 + Math.sin(t * 2.6) * 0.1, p.z); signs[id].rotation.y = t * 1.6; signs[id].scale.setScalar(1.35);
            }
        },
    };
}
