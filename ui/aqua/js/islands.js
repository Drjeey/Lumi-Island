// Tropical Paradise, drawn: the village, its dock and lanterns, what grows on the islands and in the lagoon, the waterfall
// and its brook, the ribbon Lumi fishes with, and the dolphins, hermit crabs and gulls.
import { floorAt, noise, random, smooth, inTropics, ISLES, POOL, HILL, RINGED, LANDING, ISLAND_PALMS, PEOPLE, shells, rocks } from './world.js';
import { PLAZA_, HUTS, POLES, CANOE, BENCH, FALLS, STONES, LANTERNS, FISHING, CATCH, DOLPHINS, dolphinAt, HERMITS, hermitAt, GULLS, gullAt } from './tropics.js';
import { waterAt } from './waves.js';
import { sea, moving, FRONT_LAYER, LIGHT } from './sea.js';
import { mat, C, join, at, scatter, living, SWAY, CORAL, fishMesh } from './scenery.js';
import { starfish, grassTuft } from './flora.js';
import { BRAIN, PLANT } from './surface.js';

const THREE = window.THREE, PI = Math.PI, W = 0xffffff;
const V = (more = {}) => mat(W, 0.8, { vertexColors: true, ...more });
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), tube = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), slab = (x, y, z) => new THREE.BoxGeometry(x, y, z), ring = (r, w, n = 18) => new THREE.TorusGeometry(r, w, 6, n);
const to = (x, y, z, turn, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) => at(x, y, z, 0, turn).multiply(at(0, 0, 0, rx, 0, rz, sx, sy, sz));  // lean first, then turn
const cast = o => { o.traverse(m => { if (m.isMesh) m.castShadow = true; }); return o; };
const LANTERN = [0xFF7F6F, 0xFFC93D, 0x6FD0C8, 0xFF9FC0, 0xFFA94D, 0x9FB8FF];

// --- creatures ----------------------------------------------------------------------------------------------------------
export function dolphinMesh() {
    const back = 0x5E93B8, belly = 0xE9F4F6, body = new THREE.SphereGeometry(1, 20, 14), p = body.attributes.position, col = new Float32Array(p.count * 3), a = C(back), b = C(belly);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i), k = z < 0 ? 1 - 0.72 * z * z : 1 - 0.18 * z * z; p.setXYZ(i, p.getX(i) * 0.36 * k, y * 0.4 * k + (z < -0.4 ? (-0.4 - z) * 0.1 : 0), z * 1.35); (y < -0.18 ? b : a).toArray(col, i * 3); }
    body.computeVertexNormals();
    const fin = (x, y, z, rx, ry, rz, sx, sy, sz) => [ball(0.3, 10), back, at(x, y, z, rx, ry, rz, sx, sy, sz)], parts = [[body, W, null], [ball(0.17, 12), back, at(0, -0.02, 1.36, 0, 0, 0, 0.75, 0.6, 1.7)], [ball(0.15, 10), belly, at(0, -0.09, 1.36, 0, 0, 0, 0.7, 0.45, 1.6)]];
    parts.push(fin(0, 0.46, -0.12, -0.7, 0, 0, 0.16, 1, 0.55)); for (const s of [-1, 1]) parts.push(fin(s * 0.4, -0.2, 0.35, 0.2, s * 0.6, s * -0.6, 1.1, 0.16, 0.5), fin(s * 0.26, 0.09, -1.45, 0, s * 0.55, 0, 1.15, 0.14, 0.55), [ball(0.055, 8), 0x1C1C1E, at(s * 0.3, 0.06, 0.86)], [ball(0.018, 5), W, at(s * 0.335, 0.085, 0.885)], [ball(0.05, 6), 0xFFA9B8, at(s * 0.3, -0.06, 0.92, 0, 0, 0, 0.6, 0.6, 1)]);
    const g = join(parts), c = g.attributes.color; for (let i = 0; i < p.count; i++) c.setXYZ(i, col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
    return cast(new THREE.Mesh(g, moving(mat(W, 0.6, { vertexColors: true }), 'dolphin', 'transformed.y += sin(uTime * 6.0 - position.z * 1.4) * 0.16 * smoothstep(0.4, -1.5, position.z);')));
}
export function hermitMesh(i = 0) {
    const shell = [0xFF9F7A, 0x7FD0C8, 0xF2C46A, 0xC79FF0][i % 4], red = 0xFF7F6A, parts = [];
    for (let k = 0; k < 16; k++) { const u = k / 15, a = u * 7, d = 0.17 * (1 - u); parts.push([ball(0.25 * (1 - u * 0.78), 10), k % 2 ? shell : 0xFFF1DC, at(Math.cos(a) * d, 0.3 + u * 0.32, -0.12 - u * 0.12 + Math.sin(a) * d)]); }
    parts.push([ball(0.17, 10), red, at(0, 0.16, 0.18, 0, 0, 0, 1.1, 0.75, 1)]);
    for (const s of [-1, 1]) { parts.push([tube(0.018, 0.022, 0.18, 5), red, at(s * 0.08, 0.32, 0.27)], [ball(0.055, 8), W, at(s * 0.08, 0.42, 0.28)], [ball(0.034, 7), 0x1C1C1E, at(s * 0.082, 0.42, 0.315)], [ball(0.085, 8), red, at(s * 0.2, 0.13, 0.33, 0, 0, 0, 0.8, 0.7, 1.2)]); for (let k = 0; k < 3; k++) parts.push([tube(0.022, 0.014, 0.24, 5), red, at(s * 0.23, 0.09, 0.14 - k * 0.12, 0, 0, s * 1.0)]); }
    return cast(new THREE.Mesh(join(parts), V()));
}
function gulls() {
    const wing = s => { const g = new THREE.PlaneGeometry(1.1, 0.42, 4, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 0.55) / 1.1; p.setXYZ(i, s * (0.1 + u * 1.05), 0, p.getY(i) * (1 - u * 0.75) - u * u * 0.3); } g.computeVertexNormals(); return g; };
    const g = join([[ball(0.17, 8), W, at(0, 0, 0, 0, 0, 0, 0.8, 0.75, 2.1)], [ball(0.1, 7), W, at(0, 0.05, 0.36)], [new THREE.ConeGeometry(0.035, 0.16, 5), 0xFFB03A, at(0, 0.03, 0.51, PI / 2)], [wing(1), 0xDCE6EE, null], [wing(-1), 0xDCE6EE, null], [ball(0.12, 6), 0xDCE6EE, at(0, 0.01, -0.4, 0, 0, 0, 1, 0.2, 1.3)]]);
    g.setAttribute('aBeat', new THREE.InstancedBufferAttribute(new Float32Array(GULLS), 1));
    const m = new THREE.InstancedMesh(g, moving(mat(W, 0.8, { vertexColors: true, side: THREE.DoubleSide }), 'gull', 'float far_ = max(0.0, abs(position.x) - 0.1); transformed.y += far_ * aBeat - far_ * far_ * 0.16;', 'attribute float aBeat;\n'), GULLS); m.frustumCulled = false; return m;
}
export function lanternMesh(i = 0) {
    const g = new THREE.LatheGeometry([[0.12, -0.36], [0.3, -0.24], [0.37, 0], [0.3, 0.24], [0.12, 0.36]].map(p => new THREE.Vector2(...p)), 14), color = LANTERN[i % 6];
    const m = new THREE.Mesh(join([[g, color, null], ...[-0.24, 0, 0.24].map(y => [ring(y ? 0.3 : 0.37, 0.016, 16), 0xFFF6E0, at(0, y, 0, PI / 2)]), [tube(0.13, 0.13, 0.06), 0x8A5A3A, at(0, 0.38, 0)], [tube(0.13, 0.13, 0.05), 0x8A5A3A, at(0, -0.38, 0)], [tube(0.02, 0.05, 0.26, 6), 0xFFD98A, at(0, -0.52, 0)]]), V({ side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.22 }));
    m.castShadow = true; return m;
}

export function buildIslands(scene, addStill, facts) {
    const r = random(53), add = (o, layer = 0) => { if (layer) o.layers.set(layer); scene.add(o); return o; };
    const put = (more, parts) => { const m = new THREE.Mesh(join(parts), V(more)); m.castShadow = m.receiveShadow = true; addStill(m); return m; };

    // --- the village: thatched huts, poles with bunting, a round table, and a boat that is always wet paint ---
    const wood = 0xC98B58, dark = 0x94603C, straw = [0xE8C77A, 0xDDB865, 0xF2D68E], home = [];
    HUTS.forEach((h, i) => {
        const o = at(h.x, h.y, h.z, 0, h.turn, 0), own = (g, c, m) => home.push([g, c, o.clone().multiply(m)]), wall = [0xFFF0D8, 0xFFE0CC, 0xE6F2E4][i], trim = [0xFF8A6A, 0x3FB4B0, 0xF2B23E][i];
        own(tube(h.r * 0.96, h.r, 2.1, 22), wall, at(0, 0.95, 0)); own(tube(h.r * 1.02, h.r * 1.05, 0.22, 22), dark, at(0, 0.08, 0)); own(ring(h.r * 0.98, 0.06, 26), trim, at(0, 1.72, 0, PI / 2));
        for (let k = 0; k < 4; k++) own(new THREE.ConeGeometry(h.r * (1.62 - k * 0.36), 0.95, 22, 1, true), straw[k % 3], at(0, 2.3 + k * 0.42, 0)); own(ball(0.17), trim, at(0, 4.08, 0));
        own(slab(0.86, 1.5, 0.16), trim, at(0, 0.82, h.r * 0.97)); own(tube(0.43, 0.43, 0.16, 18), trim, at(0, 1.55, h.r * 0.97, PI / 2)); own(ball(0.06, 7), 0xFFF3DC, at(0.27, 0.85, h.r * 0.97 + 0.12)); own(slab(1.2, 0.12, 0.7), wood, at(0, 0.06, h.r + 0.3));
        for (const s of [-1, 1]) { const a = s * 1.05; own(tube(0.27, 0.27, 0.1, 16), 0xFFF6E8, at(Math.sin(a) * h.r * 0.97, 1.15, Math.cos(a) * h.r * 0.97, PI / 2, 0, -a)); own(tube(0.2, 0.2, 0.13, 16), 0x7FC4D0, at(Math.sin(a) * h.r * 0.97, 1.15, Math.cos(a) * h.r * 0.97, PI / 2, 0, -a)); own(tube(0.2, 0.15, 0.26), 0xD9805A, at(s * 0.82, 0.25, h.r + 0.25)); for (let k = 0; k < 4; k++) own(ball(0.1, 7), [0xFF7FA0, 0xFFD24D, 0x6FBF6A, 0xFF9F6A][k], at(s * 0.82 + Math.cos(k * 1.57) * 0.1, 0.46 + (k % 2) * 0.07, h.r + 0.25 + Math.sin(k * 1.57) * 0.1)); }
    });
    put({ side: THREE.DoubleSide }, home);
    const square = [];
    for (const p of POLES) square.push([tube(0.07, 0.1, p.h + 0.5, 8), wood, at(p.x, p.y + p.h / 2 - 0.2, p.z)], [ball(0.14, 9), 0xFFD23E, at(p.x, p.y + p.h + 0.12, p.z)]);
    const hang = [];  // the middle of each string, where its lantern belongs
    POLES.forEach((p, i) => { const q = POLES[(i + 1) % 6]; for (let k = 0; k <= 10; k++) { const u = k / 10, x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u, y = p.y + p.h - Math.sin(u * PI) * 0.55, turn = Math.atan2(q.x - p.x, q.z - p.z); if (k === 5) hang.push({ x, y: y - 0.55, z }); if (k < 10) square.push([tube(0.014, 0.014, Math.hypot(q.x - p.x, q.z - p.z) / 10 * 1.03, 4), 0xF7E9C8, to(x + (q.x - p.x) / 20, p.y + p.h - (Math.sin(u * PI) + Math.sin((u + 0.1) * PI)) * 0.275, z + (q.z - p.z) / 20, turn, PI / 2 + Math.atan2((Math.sin((u + 0.1) * PI) - Math.sin(u * PI)) * 0.55, Math.hypot(q.x - p.x, q.z - p.z) / 10))]); if (k % 5) square.push([new THREE.ConeGeometry(0.13, 0.28, 3), LANTERN[(k + i) % 6], to(x, y - 0.15, z, turn + PI / 2, PI, 0, 1, 1, 0.25)]); } });
    { const b = BENCH; square.push([tube(1.15, 1.15, 0.1, 24), 0xE3B27E, at(b.x, b.y + 0.72, b.z)], [tube(0.32, 0.45, 0.72, 10), dark, at(b.x, b.y + 0.34, b.z)], [tube(0.42, 0.28, 0.16, 16), 0xFFF3DC, at(b.x, b.y + 0.86, b.z)]); [[0xFF9A3D, 0, 0.18], [0xFFD23E, 0.2, 0.1], [0xFF6F7F, -0.2, 0.05], [0x8FCB5A, 0.05, -0.18]].forEach(([c, x, z]) => square.push([ball(0.15, 9), c, at(b.x + x, b.y + 1.0, b.z + z)])); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + 0.5, x = b.x + Math.sin(a) * 2.1, z = b.z + Math.cos(a) * 2.1; square.push([tube(0.32, 0.36, 0.42, 12), i % 2 ? wood : 0xB57A4C, at(x, floorAt(x, z) + 0.18, z)], [tube(0.31, 0.31, 0.03, 12), 0xF0D0A0, at(x, floorAt(x, z) + 0.4, z)]); } }
    // Kelo's boat upside down on trestles, pots of paint, a chart on an easel
    { const o = at(CANOE.x, CANOE.y, CANOE.z, 0, CANOE.turn, 0), own = (g, c, m) => square.push([g, c, o.clone().multiply(m)]); own(ball(1, 18), 0x3FB4B0, at(0, 0.85, 0, 0, 0, 0, 0.58, 0.45, 1.75)); own(ring(1, 0.07, 28), 0xFFF3DC, at(0, 0.84, 0, PI / 2, 0, 0, 0.58, 1.75, 1)); own(ball(1, 14), 0xFFC93D, at(0, 0.88, 0.0, 0, 0, 0, 0.592, 0.455, 0.42)); for (const z of [-0.9, 0.9]) for (const s of [-1, 1]) own(tube(0.05, 0.05, 1.0, 6), dark, at(s * 0.32, 0.4, z, 0, 0, s * 0.35)); [0xFF6F61, 0xFFC93D, 0x6F8FFF].forEach((c, i) => { own(tube(0.16, 0.14, 0.26), 0xDDE4E8, at(1.15 + (i % 2) * 0.35, 0.12, -0.6 + i * 0.45)); own(tube(0.14, 0.14, 0.03), c, at(1.15 + (i % 2) * 0.35, 0.25, -0.6 + i * 0.45)); });
        const e = PEOPLE.kelo, ex = e.x - 1.5, ez = e.z - 0.9, ey = floorAt(ex, ez); square.push([slab(1.15, 0.85, 0.05), 0xFFF3D6, to(ex, ey + 1.15, ez, 0.7, -0.2)], [slab(0.3, 0.2, 0.06), 0x6FC48A, to(ex - 0.12, ey + 1.2, ez + 0.09, 0.7, -0.2)], [slab(0.16, 0.13, 0.06), 0x6FC48A, to(ex + 0.22, ey + 1.05, ez - 0.11, 0.7, -0.2)]); for (const s of [-1, 1]) square.push([tube(0.035, 0.035, 1.7, 6), wood, to(ex + s * 0.35, ey + 0.75, ez - s * 0.28 - 0.05, 0.7, -0.1, s * 0.1)]); }
    // mooring posts, crates and nets on the dock, and a rod stand at every fishing place
    for (const z of [-70.6, -74.4]) square.push([tube(0.12, 0.15, 1.5, 8), dark, at(LANDING.x + LANDING.half - 0.1, LANDING.y + 0.25, z)], [ball(0.17, 9), 0xFFF3DC, at(LANDING.x + LANDING.half - 0.1, LANDING.y + 1.05, z)]);
    square.push([slab(0.6, 0.5, 0.6), 0xD9A878, at(LANDING.x - 1, LANDING.y + 0.25, -77.6, 0, 0.2)], [slab(0.62, 0.08, 0.62), wood, at(LANDING.x - 1, LANDING.y + 0.45, -77.6, 0, 0.2)], [tube(0.3, 0.26, 0.4, 12), 0xE0B878, at(LANDING.x - 1.02, LANDING.y + 0.2, -76.5)]);
    for (const p of FISHING) { const s = Math.sin(p.turn + 0.9), c = Math.cos(p.turn + 0.9), x = p.id === 'dock' ? LANDING.x - 1.15 : p.x + s * 0.95, z = p.id === 'dock' ? LANDING.z1 - 1.9 : p.z + c * 0.95, y = p.id === 'dock' ? p.y : floorAt(x, z); square.push([tube(0.05, 0.07, 1, 7), wood, at(x, y + 0.45, z)], [ring(0.12, 0.03, 12), 0xFFD23E, to(x, y + 0.92, z, p.turn)], [tube(0.02, 0.035, 2.2, 6), 0xB5774A, to(x, y + 1.05, z, p.turn, 0.35)], [ball(0.1, 8), 0xFF6F61, at(x + Math.sin(p.turn) * 0.38, y + 2.05, z + Math.cos(p.turn) * 0.38)]); }
    put({}, square);

    // --- what grows: ferns, broad leaves, flowering bushes and grass on land; corals, grass and starfish in the lagoon ---
    const people = ['juno', 'kelo', 'bo'].map(id => PEOPLE[id]), busy = [...HUTS.map(h => ({ ...h, r: h.r + 1.3 })), { ...PLAZA_, r: 6 }, { ...CANOE, r: 2.8 }, ...people.map(p => ({ ...p, r: 1.7 })), ...FISHING.map(p => ({ ...p, r: 1.9 })), ...LANTERNS.map(p => ({ ...p, r: 1.4 })), ...STONES.flatMap(p => [{ ...p, r: 1.6 }, { ...p.to, r: 1.2 }]), ...shells.map(s => ({ ...s, r: 1.2 })), ...ISLAND_PALMS.map(p => ({ ...p, r: 0.7 }))];
    const way = [[-34, -89], [-36, -101], [-30, -109.5], [-22, -106]], onWay = (x, z) => way.slice(1).some(([bx, bz], i) => { const [ax, az] = way[i], t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < 1.7; });
    const inRock = (x, y, z) => rocks.some(q => Math.hypot((x - q.x) / q.rx, (y - q.y) / q.ry, (z - q.z) / q.rz) < 1.05), free = (x, z) => busy.every(b => Math.hypot(b.x - x, b.z - z) > b.r) && !onWay(x, z) && !(Math.abs(x - HILL.x) < 1.6 && z < -103 && z > -114) && !(Math.abs(x - LANDING.x) < 2.2 && z > -83);
    const frond = (long, wide, bend) => { const g = new THREE.PlaneGeometry(wide, long, 2, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) / long + 0.5, side = p.getX(i) / wide * 2; p.setXYZ(i, side * wide / 2 * Math.sin(Math.min(1, u * 0.92 + 0.1) * PI) ** 0.7, long * (u * 0.85 - u * u * bend) - Math.abs(side) * 0.05, u * long * 0.75); } g.computeVertexNormals(); return g; };
    const tuft = (n, long, wide, bend, tones) => join(Array.from({ length: n }, (_, i) => [frond(long * (0.8 + (i * 7 % 5) * 0.08), wide, bend), tones[i % tones.length], at(0, 0, 0, 0, i / n * PI * 2 + (i % 2) * 0.2, 0)]));
    const flower = (color, x, y, z) => [...Array.from({ length: 5 }, (_, i) => [ball(0.09, 6), color, at(x + Math.cos(i * 1.257) * 0.09, y, z + Math.sin(i * 1.257) * 0.09, 0, 0, 0, 1, 0.45, 1)]), [ball(0.045, 6), 0xFFE27A, at(x, y + 0.05, z)]];
    const bush = color => join([...[[0, 0.3, 0, 0.45], [0.36, 0.22, 0.1, 0.32], [-0.3, 0.2, 0.2, 0.33], [0.02, 0.2, -0.34, 0.33]].map(([x, y, z, s], i) => [ball(s, 9), [0x4FA05A, 0x62B45F, 0x57A85C, 0x458F55][i], at(x, y, z, 0, 0, 0, 1, 0.85, 1)]), ...flower(color, 0.1, 0.72, 0.12), ...flower(color, 0.5, 0.46, 0.22), ...flower(color, -0.42, 0.44, 0.36), ...flower(color, -0.12, 0.5, -0.4)]);
    const kinds = { fern: tuft(9, 1.25, 0.34, 0.75, [0x5FB85A, 0x4BA357, 0x79CC62]), broad: tuft(7, 2.1, 0.75, 0.55, [0x4DAE62, 0x6CC468, 0x3E9A5C]), red: bush(0xFF5F6F), pink: bush(0xFF9FD0), gold: bush(0xFFB03A), grass: tuft(7, 0.62, 0.07, 0.35, [0x86CF66, 0x6FBF5C]) }, spots = Object.fromEntries(Object.keys(kinds).map(k => [k, []]));
    for (let n = 0; n < 9000 && Object.values(spots).reduce((a, s) => a + s.length, 0) < 430; n++) {
        const isle = [ISLES.falls, ISLES.falls, ISLES.falls, ISLES.village, ISLES.west, ISLES.dot, ISLES.ring][Math.floor(r() * 7)], a = r() * 6.28, d = Math.sqrt(r()), x = isle.x + Math.cos(a) * d * isle.rx, z = isle.z + Math.sin(a) * d * isle.rz, y = floorAt(x, z), high = y > 1.45;
        const steep = Math.abs(floorAt(x + 0.8, z) - floorAt(x - 0.8, z)) + Math.abs(floorAt(x, z + 0.8) - floorAt(x, z - 0.8)); if (y < 0.75 || steep > 2.6 || !free(x, z) || inRock(x, y + 0.4, z) || !high && r() < 0.6) continue;
        const k = r(), kind = !high ? (k < 0.7 ? 'grass' : 'fern') : k < 0.3 ? 'fern' : k < 0.48 ? 'broad' : k < 0.56 ? 'red' : k < 0.64 ? 'pink' : k < 0.7 ? 'gold' : 'grass'; spots[kind].push({ x, y: y - 0.06, z, turn: r() * 6.28, s: 0.65 + r() * 0.6 });
    }
    scatter(Object.keys(kinds).map(k => [kinds[k], spots[k]]), moving(mat(W, 0.8, { vertexColors: true, side: THREE.DoubleSide }), 'island', 'float up_ = max(0.0, position.y); transformed.x += sin(uTime * 1.3 + p.x * 0.7 + position.z) * up_ * 0.045; transformed.z += cos(uTime * 1.0 + p.z * 0.8) * up_ * 0.035;', '', true), { sways: true, shadow: true }).forEach(addStill);
    const bed = { table: [], brain: [], branch: [], fan: [], star: [], blade: [] }, tones = [0xFFA06A, 0xFFD070, 0xFF8FA8, 0xF7C8D8, 0x8FDCC8];
    const weed = grassTuft(0x3E9A64, 0xC4EE86, 0.07, 6), star = starfish();
    for (let n = 0; n < 7000; n++) {
        const x = 4 + (r() - 0.5) * 126, z = -97 + (r() - 0.5) * 50, y = floorAt(x, z), k = r(); if (inTropics(x, z) > 1.02 || y > -0.5 || !free(x, z) || inRock(x, y + 0.3, z) || Math.hypot(x - POOL.x, z - POOL.z) < 7 && k > 0.4) continue;
        const o = { x, y: y - 0.04, z, turn: r() * 6.28, s: 0.6 + r() * 0.7, color: C(tones[Math.floor(r() * 5)]) };
        if (y > -1.4) { if (k < 0.2 && bed.star.length < 46) bed.star.push({ ...o, y: y + 0.01, s: 0.9 + r() * 0.5 }); continue; }
        if (noise(x * 0.14, z * 0.14, 84) > 0.55) { if (bed.blade.length < 360) bed.blade.push({ ...o, s: 0.5 + r() * 0.5, color: undefined }); } else if (noise(x * 0.17, z * 0.17, 85) > 0.56 && bed.table.length + bed.brain.length + bed.branch.length + bed.fan.length < 150) bed[['table', 'brain', 'branch', 'fan'][Math.floor(k * 4)]].push(o);
    }
    scatter([[CORAL.brain(), bed.brain]], living({}, BRAIN)).forEach(addStill); scatter([[CORAL.table(), bed.table], [CORAL.branch(), bed.branch], [CORAL.fan(), bed.fan], [star, bed.star]], living({ side: THREE.DoubleSide })).forEach(addStill);
    scatter([[weed, bed.blade]], moving(living({ side: THREE.DoubleSide }, PLANT), 'grass', SWAY.replace(/AMOUNT/g, '0.2'), '', true), { sways: true }).forEach(addStill);

    // --- the waterfall: a sheet over the edge, and the brook that feeds it. uFlow: 0 a trickle to 1 in full voice ---
    const uFlow = { value: 0.25 }, pour = body => new THREE.ShaderMaterial({ uniforms: { ...sea, uFlow }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }', fragmentShader: `uniform float uFlow; varying vec2 vUv; varying vec3 vW; ${LIGHT} void main(){ ${body} }` });
    const sheet = new THREE.PlaneGeometry(1, 1, 12, 28), sp = sheet.attributes.position;
    for (let i = 0; i < sp.count; i++) { const u = 0.5 - sp.getY(i), s = sp.getX(i), out = Math.min(1, u * 6); sp.setXYZ(i, s * (0.86 + u * 0.3) * FALLS.w, 8.42 - Math.max(0, u - 0.07) / 0.93 * 8.75, -2.2 + out * 1.75 + u * 1.1 + Math.cos(s * PI) * 0.25); }
    sheet.computeVertexNormals();
    const fall = add(new THREE.Mesh(sheet, pour(`float d = 1.0 - vUv.y, s = d * d * 0.35 + d * 0.5, side = abs(vUv.x - 0.5) * 2.0, wide = 0.2 + 0.8 * uFlow;
        float a = texture2D(uNoise, vec2(vUv.x * 0.9, s - uTime * 0.42)).a, b = texture2D(uNoise, vec2(vUv.x * 2.3 + 0.4, s * 0.7 - uTime * 0.6)).a, f = smoothstep(0.34, 0.7, a * 0.6 + b * 0.5);
        float edge = smoothstep(wide, wide * 0.72, side + (a - 0.5) * 0.3); vec3 c = mix(vec3(0.5, 0.82, 0.92), vec3(1.0), f + d * 0.2); gl_FragColor = vec4(throughWater(c, vW, 0.0), edge * (0.36 + 0.56 * f) * (0.55 + 0.45 * uFlow)); `)), FRONT_LAYER);
    fall.position.set(FALLS.x, 0, FALLS.z);
    const brook = new THREE.PlaneGeometry(1.9, 9.2, 4, 14), bp = brook.attributes.position; for (let i = 0; i < bp.count; i++) { const z = -0.5 * 9.2 + bp.getY(i) + 4.6, u = bp.getY(i) / 9.2 + 0.5; bp.setXYZ(i, bp.getX(i) * (0.55 + 0.45 * Math.sin(Math.min(1, u * 3) * PI / 2)) + Math.sin(u * 5) * 0.16, 8.42, z); }
    const stream = add(new THREE.Mesh(brook, pour(`float side = abs(vUv.x - 0.5) * 2.0, a = texture2D(uNoise, vec2(vUv.x * 0.5, vUv.y * 1.6 + uTime * 0.16)).a, b = texture2D(uNoise, vec2(vUv.x * 1.3, vUv.y * 3.1 + uTime * 0.22)).a; float f = smoothstep(0.5, 0.75, a * 0.55 + b * 0.5);
        vec3 c = mix(vec3(0.36, 0.72, 0.8), vec3(0.96, 1.0, 1.0), f); gl_FragColor = vec4(throughWater(c, vW, 0.0), smoothstep(0.35 + 0.65 * uFlow, 0.2 + 0.4 * uFlow, side) * (0.6 + 0.35 * f) * smoothstep(0.0, 0.1, 1.0 - vUv.y)); `)), FRONT_LAYER);
    stream.position.set(HILL.x, 0, -108.4); stream.scale.z = -1;
    // a rainbow in the spray, there once the falls are in full voice
    const bow = add(new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.55, 2, 60, PI), new THREE.ShaderMaterial({ uniforms: { uPower: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uPower; varying vec2 vP; void main(){ float u = clamp((length(vP) - 3.75) / 1.1, 0.0, 1.0); vec3 c = clamp(abs(mod((1.0 - u) * 4.8 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); gl_FragColor = vec4(c * uPower * smoothstep(0.0, 0.25, u) * smoothstep(1.0, 0.75, u) * smoothstep(-0.2, 1.6, vP.y), 1.0); }' })), FRONT_LAYER);
    bow.position.set(POOL.x + 1.2, 0.2, -99.6); bow.scale.z = 0.02;
    const stones = STONES.map((p, i) => { const m = add(new THREE.Mesh(join([[new THREE.DodecahedronGeometry(p.r, 1), [0xB9AE9C, 0xA99F92, 0xC4B8A2][i], null], [ball(p.r * 0.75, 9), 0x7DB868, at(0.1, p.r * 0.4, 0, 0, 0, 0.2, 1, 0.55, 1)]]), V())); m.castShadow = true; return { m, p, go: facts.has('stone:' + i) ? 1 : 0 }; });

    // --- lanterns: where the wind left them, then over the square ---
    const lamps = LANTERNS.map((p, i) => add(lanternMesh(i)));
    // --- the ribbon: a rod in Lumi's hands, a line, a float, and whoever comes up to say hello ---
    const rod = add(cast(new THREE.Group())); { const m = new THREE.Mesh(join([[tube(0.018, 0.045, 2.5, 7), 0xB5774A, at(0, 1.25, 0)], [tube(0.055, 0.055, 0.4, 8), 0xFFF3DC, at(0, 0.18, 0)], [ring(0.09, 0.025, 12), 0xFFD23E, at(0, 0.55, 0.07)], [ball(0.05, 7), 0xFF6F61, at(0, 2.5, 0)]]), V()); m.castShadow = true; rod.add(m); }
    const line = add(new THREE.Mesh(tube(0.012, 0.012, 1, 4).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xFF8FA8 }))), float_ = add(new THREE.Mesh(join([[ball(0.2, 14), 0xFF6F61, null], [ball(0.202, 14), W, at(0, -0.06, 0, 0, 0, 0, 0.98, 0.8, 0.98)], [tube(0.025, 0.025, 0.34, 5), 0xFFD23E, at(0, 0.32, 0)]]), V()));
    const fish = {}, tip = new THREE.Vector3(), end = new THREE.Vector3(), upward = new THREE.Vector3(0, 1, 0);
    const caught = id => { if (!fish[id]) { const m = fishMesh({ ...CATCH[id], n: 1 }); m.setMatrixAt(0, new THREE.Matrix4()); add(m); fish[id] = m; } return fish[id]; };

    const dolphins = Array.from({ length: DOLPHINS }, () => add(dolphinMesh())), hermits = HERMITS.map((h, i) => add(hermitMesh(i))), birds = add(gulls()), pose = {}, o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    dolphins.forEach(m => { m.rotation.order = 'YXZ'; }); let bloom = facts.has('done:lanterns') ? 1 : 0;
    return {
        get flow() { return uFlow.value; },
        // game: { facts, fishing, lumi: { x, y, z, yaw } }
        update(dt, t, eye, under, reach, game) {
            const { facts, fishing, lumi } = game, dist = Math.max(0, Math.hypot((TROP.x - eye.x) * 0.45, TROP.z - eye.z)), here = dist < (under ? reach + 26 : 120), near = (p, far = under ? reach : 90) => here && Math.hypot(p.x - eye.x, p.z - eye.z) < far, ease = k => 1 - Math.exp(-dt * k);
            uFlow.value += (0.22 + facts.stones / STONES.length * 0.78 - uFlow.value) * ease(1.1);
            fall.visible = near(FALLS, under ? reach : 170); stream.visible = near(FALLS, 90) && !under; bow.visible = near(FALLS, 80) && !under && facts.stones >= STONES.length; bow.material.uniforms.uPower.value = 0.13 * smooth(0.8, 1, uFlow.value) * (0.85 + 0.15 * Math.sin(t * 0.7));
            for (const s of stones) { const i = stones.indexOf(s); if (facts.has('stone:' + i)) s.go = Math.min(1, s.go + dt * 0.9); s.m.visible = near(s.p, 70); const k = s.go * s.go * (3 - 2 * s.go); s.m.position.set(s.p.x + (s.p.to.x - s.p.x) * k, s.p.y + (s.p.to.y - s.p.y) * k + s.p.r * 0.6 + Math.sin(k * PI) * 0.35, s.p.z + (s.p.to.z - s.p.z) * k); s.m.rotation.set(0, i * 1.7, -k * (s.p.to.x > s.p.x ? 1 : -1) * 2.6); }
            const evening = facts.has('done:lanterns'); bloom += ((evening ? 1 : 0) - bloom) * ease(0.8);
            lamps.forEach((m, i) => { const mine = facts.has('lantern:' + i), p = mine ? hang[i] : LANTERNS[i]; m.visible = mine ? evening && near(p) : near(p, 60); if (!m.visible) return; const y = p.floats ? waterAt(p.x, p.z, t) + 0.3 : p.y + Math.sin(t * 1.3 + i) * (mine ? 0.02 : 0.1); m.position.set(p.x, y, p.z); m.rotation.set(Math.sin(t * 1.1 + i) * (mine ? 0.1 : 0.16), i + (mine ? 0 : t * 0.35), Math.cos(t * 0.9 + i) * 0.1); m.scale.setScalar(mine ? 0.6 + bloom * 0.4 : 1.1); m.material.emissiveIntensity = mine ? 0.25 + bloom * 0.3 + Math.sin(t * 2 + i) * 0.03 : 0.22 + Math.sin(t * 2.4 + i) * 0.06; });
            // fishing
            const on = fishing.at >= 0; rod.visible = line.visible = on; float_.visible = on && fishing.state !== 'up'; for (const id in fish) fish[id].visible = false;
            if (on) {
                const f = FISHING[fishing.at], s = Math.sin(f.turn), c = Math.cos(f.turn), cast_ = fishing.state === 'cast' ? Math.min(1, fishing.t / 0.7) : 1, up = fishing.state === 'up' ? fishing.t : -1, lean = (fishing.state === 'cast' ? -0.5 + cast_ * 1.4 : 0.9) + fishing.dip * 0.3 - (up >= 0 ? Math.max(0, 0.75 - Math.abs(up - 0.5)) : 0);
                rod.position.set(lumi.x + s * 0.55 + c * 0.32, lumi.y + 0.75, lumi.z + c * 0.55 - s * 0.32); rod.rotation.set(0, 0, 0); rod.quaternion.setFromEuler(o.rotation.set(lean, f.turn, 0, 'YXZ')); tip.set(0, 2.5, 0).applyQuaternion(rod.quaternion).add(rod.position);
                const w = waterAt(f.to.x, f.to.z, t); end.set(f.to.x, w + 0.06 - fishing.dip * 0.42 + Math.sin(t * 2.2) * 0.02, f.to.z);
                if (cast_ < 1) { end.lerpVectors(tip, end, cast_); end.y += Math.sin(cast_ * PI) * 1.8; } float_.position.copy(end); float_.rotation.set(Math.sin(t * 1.7) * 0.12, 0, Math.cos(t * 1.3) * 0.12);
                if (up >= 0) { const m = caught(fishing.fish), d = CATCH[fishing.fish].size, ax = lumi.x + s * 2, az = lumi.z + c * 2, ay = lumi.y + 1.35, k = up < 0.6 ? up / 0.6 : up < 1.8 ? 1 : Math.max(0, 1 - (up - 1.8) / 0.65), e = k * k * (3 - 2 * k); m.visible = true; m.position.set(f.to.x + (ax - f.to.x) * e, w - 0.4 + (ay - w + 0.4) * e + Math.sin(k * PI) * 1.1 + (k === 1 ? Math.sin(t * 5) * 0.05 : 0), f.to.z + (az - f.to.z) * e); m.scale.setScalar(d); m.rotation.set(k < 1 ? (up < 1 ? -0.6 : 0.7) * (1 - e) : 0, k === 1 ? f.turn + PI / 2 + Math.sin(t * 2.2) * 0.35 : f.turn + (up < 1 ? PI : 0), 0); m.geometry.attributes.aBeat.array[0] = t * 13; m.geometry.attributes.aBeat.needsUpdate = true; end.copy(m.position); }
                line.position.copy(tip); end.sub(tip); line.scale.set(1, end.length(), 1); line.quaternion.setFromUnitVectors(upward, end.normalize());
            }
            dolphins.forEach((m, i) => { dolphinAt(i, t, pose); m.visible = near(pose); m.position.set(pose.x, pose.y, pose.z); m.rotation.set(-pose.pitch, pose.yaw, 0.1); m.scale.setScalar(i === 1 ? 0.8 : 1); });
            hermits.forEach((m, i) => { hermitAt(i, t, pose); m.visible = !under && near(pose, 38); if (!m.visible) return; const shy = Math.hypot(lumi.x - pose.x, lumi.z - pose.z) < 1.3; m.position.set(pose.x, pose.y + (pose.walks && !shy ? Math.abs(Math.sin(t * 11 + i)) * 0.03 : 0) - (shy ? 0.12 : 0), pose.z); m.rotation.set(0, pose.yaw, pose.walks ? Math.sin(t * 11 + i) * 0.06 : 0); m.scale.set(1.1, shy ? 0.85 : 1.1, 1.1); });
            birds.visible = here && !under; if (birds.visible) { const b = birds.geometry.attributes.aBeat; for (let i = 0; i < GULLS; i++) { gullAt(i, t, pose); o.position.set(pose.x, pose.y, pose.z); o.rotation.set(0, pose.yaw, pose.bank, 'YXZ'); o.scale.setScalar(1.15); o.updateMatrix(); birds.setMatrixAt(i, o.matrix); b.array[i] = pose.flap; } birds.instanceMatrix.needsUpdate = b.needsUpdate = true; }
        },
    };
}
const TROP = { x: 4, z: -97 };
