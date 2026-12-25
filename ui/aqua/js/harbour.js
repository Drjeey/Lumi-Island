// The boat, the submarine Bubble, the lighthouse and the Long Dark, drawn. How they move is in craft.js.
import { floorAt, noise, random, rocks, LIGHTHOUSE, BERTHS, SUBDOCK, PARTS, IRON, COINS, LAMP, TRENCH, inTrench } from './world.js';
import { sea, moving, FRONT_LAYER } from './sea.js';
import { mat, join, at, scatter, C } from './scenery.js';

const THREE = window.THREE, PI = Math.PI, W = 0xffffff;
const V = (more = {}) => mat(W, 0.8, { vertexColors: true, ...more });
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));
const tube = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const ring = (r, w, n = 24, arc = PI * 2) => new THREE.TorusGeometry(r, w, 7, n, arc);
const cast = o => { o.traverse(m => { if (m.isMesh) m.castShadow = true; }); return o; };
const mesh = (parts, more) => new THREE.Mesh(join(parts), V(more));

// --- the boat: a round little sailing boat ----------------------------------------------------------------------
export function boatMesh() {
    // The shell of the hull: ribs from stern to bow, each a U
    const hull = (grow, drop) => {
        const rows = 15, sides = 12, pos = [], idx = [];
        for (let i = 0; i <= rows; i++) {
            const u = i / rows, z = -2.05 + u * 4.3, w = 1.14 * Math.pow(Math.sin(PI * (0.17 + u * 0.83)), 0.62) * grow + 0.01, top = 0.66 + 0.5 * u ** 3 + 0.12 * (1 - u) ** 3 - drop, low = -0.42 + 0.5 * u ** 4;
            for (let j = 0; j <= sides; j++) { const a = -PI / 2 + j / sides * PI, x = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.75 * w, y = low + (top - low) * (1 - Math.cos(a) ** 0.9); pos.push(x, y, z * (grow < 1 ? 0.965 : 1)); }
        }
        for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
        for (let j = 1; j < sides; j++) idx.push(0, j + 1, j);  // the flat stern
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const edge = s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const u = i / 12, w = 1.14 * Math.pow(Math.sin(PI * (0.17 + u * 0.83)), 0.62) + 0.01; return new THREE.Vector3(s * w, 0.68 + 0.5 * u ** 3 + 0.12 * (1 - u) ** 3, -2.05 + u * 4.3); })), 26, 0.07, 7);
    const floor = new THREE.CircleGeometry(1, 28), p = floor.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.98, 0, p.getY(i) * 1.92 + 0.02);
    floor.computeVertexNormals(); { const n = floor.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
    const parts = [[hull(1, 0), 0xFF7A59, null], [hull(0.94, 0.02), 0xF3C58F, null], [edge(1), 0xFFF3DC, null], [edge(-1), 0xFFF3DC, null], [floor, 0xD79A62, at(0, 0.34, 0)]];
    parts.push([new THREE.BoxGeometry(1.7, 0.09, 0.4), 0xFFE3B8, at(0, 0.62, 0.42)], [new THREE.BoxGeometry(1.86, 0.1, 0.1), 0xFFF3DC, at(0, 0.8, -2.04, 0, 0, 0, 0.82, 1, 1)]);
    parts.push([tube(0.05, 0.075, 3.5, 9), 0xE7B77F, at(0, 2.05, 0.75)], [ball(0.1), 0xFFD23E, at(0, 3.85, 0.75)], [tube(0.045, 0.045, 0.75, 7), 0xE7B77F, at(0, 0.98, -1.75, 0.9)], [ring(0.3, 0.075, 20), 0xFFFFFF, at(0, 0.55, -2.13)], [ring(0.3, 0.08, 6, 0.9), 0xFF5F6F, at(0, 0.55, -2.13)], [ring(0.3, 0.08, 6, 0.9), 0xFF5F6F, at(0, 0.55, -2.13, 0, 0, PI)]);
    const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.add(mesh(parts, { side: THREE.DoubleSide }));
    // The sail hangs on a pole that swings; its belly fills with speed
    const cloth = new THREE.PlaneGeometry(1, 1, 12, 10), q = cloth.attributes.position, col = new Float32Array(q.count * 3), a = C(0xFFF9EC), b = C(0x33B8C9);
    for (let i = 0; i < q.count; i++) { const u = q.getX(i) + 0.5, v = q.getY(i) + 0.5; q.setXYZ(i, 0, v * 2.45, -u * 1.75 * (1 - v * 0.86)); (Math.floor(v * 5) % 2 ? b : a).toArray(col, i * 3); }
    cloth.setAttribute('color', new THREE.BufferAttribute(col, 3)); cloth.computeVertexNormals();
    const fill = { value: 0 }, sailMat = V({ side: THREE.DoubleSide }); moving(sailMat, 'sail', 'float out_ = -position.z * (1.75 + position.z) * 1.1; transformed.x += out_ * (uFill * 0.62 + sin(uTime * 3.4 + position.z * 4.0) * 0.05);', 'uniform float uFill;\n');
    const before = sailMat.onBeforeCompile; sailMat.onBeforeCompile = s => { before(s); s.uniforms.uFill = fill; };
    const boom = new THREE.Group(); boom.position.set(0, 1.3, 0.72); boom.add(new THREE.Mesh(cloth, sailMat), mesh([[tube(0.035, 0.035, 1.9, 7), 0xE7B77F, at(0, -0.02, -0.92, PI / 2)]])); root.add(boom);
    const flag = mesh([[new THREE.BoxGeometry(0.02, 0.2, 0.42), 0xFFD23E, at(0, 0, -0.22)]]); flag.position.set(0, 3.68, 0.75); root.add(flag);
    root.scale.setScalar(1.25);
    return { root: cast(root), boom, fill, flag, cloth: sailMat };
}

// --- Bubble ------------------------------------------------------------------------------------------------------
export function subMesh() {
    const yellow = 0xFFC93D, cream = 0xFFF3DC, teal = 0x2FA9BC, root = new THREE.Group(), bowl = new THREE.SphereGeometry(1.32, 30, 14, 0, PI * 2, PI * 0.42, PI * 0.58); root.rotation.order = 'YXZ';
    const parts = [[bowl, yellow, at(0, 0, 0, 0, 0, 0, 1, 1, 1.12)], [ring(1.29, 0.11, 34), cream, at(0, 0.3, 0, PI / 2, 0, 0, 1, 1.12, 1)], [new THREE.CircleGeometry(1.15, 28), 0x8C5A3A, at(0, -0.64, 0, -PI / 2)]];
    parts.push([ball(0.75, 18), yellow, at(0, -0.12, -1.35, 0, 0, 0, 0.92, 0.85, 1.05)], [tube(0.3, 0.52, 0.5, 14), teal, at(0, -0.12, -2.1, -PI / 2)]);
    for (const s of [-1, 1]) parts.push([tube(0.27, 0.27, 1.7, 14), teal, at(s * 1.2, -0.92, -0.1, PI / 2)], [ball(0.27, 12), teal, at(s * 1.2, -0.92, 0.75)], [ball(0.27, 12), teal, at(s * 1.2, -0.92, -0.95)], [new THREE.BoxGeometry(0.6, 0.08, 0.5), yellow, at(s * 0.95, -0.12, -1.55, 0, s * 0.4)], [ring(0.24, 0.06, 18), cream, at(s * 0.72, -0.05, -1.5, 0, s * 1.35)], [new THREE.CircleGeometry(0.23, 16), 0x9FEFFF, at(s * 0.735, -0.05, -1.5, 0, s * 1.35)]);
    parts.push([new THREE.BoxGeometry(0.09, 0.75, 0.55), yellow, at(0, 0.5, -1.95, -0.3)]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; parts.push([ball(0.05, 6), 0xE0A03A, at(Math.sin(a) * 1.4, 0.3, Math.cos(a) * 1.55)]); }
    // a smile under the window
    parts.push([ring(0.34, 0.04, 14, PI), 0x9A5B1E, at(0, -0.36, 1.43, 0.42, 0, PI)], [ball(0.09, 8), 0xFF9F7A, at(0.55, -0.32, 1.27)], [ball(0.09, 8), 0xFF9F7A, at(-0.55, -0.32, 1.27)]);
    root.add(cast(mesh(parts, { side: THREE.DoubleSide })));
    const pane = new THREE.Mesh(new THREE.SphereGeometry(1.3, 30, 14, 0, PI * 2, 0, PI * 0.43), mat(0xDDFBFF, 0.08, { transparent: true, opacity: 0.3, depthWrite: false })); pane.scale.z = 1.12; pane.renderOrder = 60; root.add(pane);
    const shine = new THREE.Mesh(join([[new THREE.TorusGeometry(1.24, 0.035, 5, 14, 0.8), W, at(0, 0, 0, 0, -0.75, 0.55)], [new THREE.TorusGeometry(1.24, 0.035, 5, 5, 0.12), W, at(0, 0, 0, 0, -0.75, 1.5)]]), new THREE.MeshBasicMaterial({ color: W, transparent: true, opacity: 0.6, depthWrite: false })); shine.renderOrder = 61; root.add(shine);
    // The three lost parts, each its own piece
    const screw = cast(mesh(partShape(0))); screw.position.set(0, -0.12, -2.45); root.add(screw);
    const lamp = cast(mesh(partShape(1))); lamp.position.set(0, 0.42, 1.52); lamp.scale.setScalar(0.72); root.add(lamp);
    const wheel = cast(mesh(partShape(2))); wheel.position.set(0, 0.16, 0.86); wheel.rotation.x = -0.5; wheel.scale.setScalar(0.72); root.add(wheel);
    const plates = cast(mesh([[ring(1.36, 0.1, 30), 0x8FA3B5, at(0, -0.35, 0, PI / 2, 0, 0, 1, 1.12, 1)], [ring(1.05, 0.1, 26), 0x8FA3B5, at(0, -0.85, 0, PI / 2, 0, 0, 1, 1.12, 1)], [ring(0.8, 0.09, 24), 0x8FA3B5, at(0, -0.12, -1.35, 0)]])); root.add(plates);
    // What the lamp throws ahead: a soft cone, brighter the darker it gets
    const cone = new THREE.CylinderGeometry(0.25, 3.6, 13, 24, 1, true); cone.translate(0, -6.5, 0); cone.rotateX(-PI / 2);
    const beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ uniforms: { uPower: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying float vL, vF; void main(){ vL = position.z / 13.0; vec4 v = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(v.xyz))); gl_Position = projectionMatrix * v; }',
        fragmentShader: 'uniform float uPower; varying float vL, vF; void main(){ gl_FragColor = vec4(vec3(1.0, 0.93, 0.7) * uPower * pow(1.0 - vL, 1.8) * vF * vF * 0.3, 1.0); }' }));
    beam.position.set(0, 0.45, 1.75); beam.layers.set(FRONT_LAYER); root.add(beam);
    return { root, screw, lamp, wheel, plates, beam };
}
// propeller, lamp, wheel: as found on the sand and as fitted
function partShape(i) {
    if (i === 0) return [...[0, 1, 2, 3].map(k => [ball(0.3, 10), 0xE0A03A, at(Math.cos(k * PI / 2) * 0.36, Math.sin(k * PI / 2) * 0.36, 0, 0.45, 0.3, k * PI / 2, 1.05, 0.55, 0.14)]), [ball(0.16, 10), 0xFFD98A, at(0, 0, 0, 0, 0, 0, 1, 1, 1.5)]];
    if (i === 1) return [[tube(0.22, 0.36, 0.42, 16), 0x2FA9BC, at(0, 0, 0, PI / 2 + PI)], [tube(0.31, 0.31, 0.06, 18), 0xFFF6C8, at(0, 0, 0.23, PI / 2)], [ring(0.33, 0.06, 20), 0xFFF3DC, at(0, 0, 0.21)], [tube(0.07, 0.07, 0.3, 8), 0x2FA9BC, at(0, -0.36, 0)]];
    return [[ring(0.4, 0.06, 22), 0xC9763F, null], ...[0, 1, 2, 3].map(k => [tube(0.035, 0.035, 1.1, 6), 0xE7B77F, at(0, 0, 0, 0, 0, k * PI / 4)]), [ball(0.1, 9), 0xFFD23E, null]];
}
// Seen from the seat: the rim of the window, the shelf and its dials
function cabinMesh() {
    const root = new THREE.Group(), lit = [], keep = m => { lit.push(m.material); return m; }, parts = [[ring(1, 0.09, 44), 0xFFC93D, at(0, 0.03, -1.02, 0, 0, 0, 0.83, 0.5, 1)], [ring(0.9, 0.03, 44), 0xFFF3DC, at(0, 0.03, -1.0, 0, 0, 0, 0.85, 0.5, 1)], [new THREE.BoxGeometry(1.5, 0.3, 0.36), 0xA56A42, at(0, -0.56, -0.98, 0.3)], [new THREE.BoxGeometry(1.56, 0.05, 0.42), 0xFFE3B8, at(0, -0.41, -1.0, 0.3)]];
    for (const s of [-1, 1]) parts.push([tube(0.11, 0.11, 0.05, 20), 0xFFF3DC, at(s * 0.4, -0.335, -0.94, PI / 2 - 0.35)], [ring(0.115, 0.018, 20), 0xE0A03A, at(s * 0.4, -0.33, -0.91, -0.35)]);
    root.add(keep(mesh(parts, { emissive: 0x8A5A30, emissiveIntensity: 0 })));
    const wheel = keep(mesh([[ring(0.17, 0.022, 26), 0xC9763F, null], ...[0, 1, 2].map(k => [tube(0.011, 0.011, 0.41, 6), 0xE7B77F, at(0, 0, 0, 0, 0, k * PI / 3)])], { emissive: 0x7A4420, emissiveIntensity: 0 })); wheel.position.set(0, -0.36, -0.88); wheel.rotation.x = -0.45; root.add(wheel);
    const needles = [-1, 1].map(s => { const n = mesh([[new THREE.BoxGeometry(0.014, 0.085, 0.01), 0xE2574C, at(0, 0.035, 0)]]); n.position.set(s * 0.4, -0.325, -0.9); n.rotation.x = -0.35; root.add(n); return n; });
    root.traverse(m => { m.renderOrder = 70; });
    return { root, wheel, needles, lit };
}
export function scooterMesh() {
    const root = new THREE.Group(); root.rotation.order = 'YXZ';
    root.add(mesh([[tube(0.2, 0.24, 0.62, 16), 0xFF7A59, at(0, 0, 0, PI / 2)], [ball(0.2, 14), 0xFFF3DC, at(0, 0, 0.31, 0, 0, 0, 1, 1, 1.3)], [ring(0.27, 0.04, 20), 0x2FA9BC, at(0, 0, -0.36)], [tube(0.035, 0.035, 0.95, 7), 0x33506A, at(0, 0.02, -0.12, 0, 0, PI / 2)], [ball(0.07, 8), 0xFFD23E, at(0.48, 0.02, -0.12)], [ball(0.07, 8), 0xFFD23E, at(-0.48, 0.02, -0.12)]]));
    const screw = mesh([[ball(0.12, 8), 0xE0A03A, at(0.11, 0, 0, 0.5, 0, 0, 1, 0.5, 0.2)], [ball(0.12, 8), 0xE0A03A, at(-0.11, 0, 0, -0.5, 0, 0, 1, 0.5, 0.2)]]); screw.position.z = -0.38; root.add(screw);
    return { root, screw };
}

export function buildHarbour(scene, addStill) {
    const r = random(77), still = list => { const m = mesh(list); m.receiveShadow = m.castShadow = true; addStill(m); return m; };
    // Mooring posts, a landing stage and a path of flat stones up to the lighthouse
    const posts = [], b1 = BERTHS[1];
    for (const p of [{ x: 15.1, z: 3.1 }, { x: 80.4, z: -30.6 }, { x: 80.4, z: -35.4 }]) { const y = floorAt(p.x, p.z); posts.push([tube(0.14, 0.17, 2.1 - y, 9), 0xA56A42, at(p.x, 0.15 + y / 2, p.z)], [ball(0.19, 10), 0xFFF3DC, at(p.x, 1.24, p.z)], [ring(0.18, 0.045, 14), 0xFF7A59, at(p.x, 0.92, p.z, PI / 2)]); }
    for (let i = 0; i < 9; i++) { const t = i / 8, x = 83.4 + (LIGHTHOUSE.x - 85.6) * t, z = b1.z + Math.sin(t * PI) * 1.6; posts.push([tube(0.5, 0.56, 0.16, 9), i % 2 ? 0xF7EBDD : 0xE9D5CC, at(x, floorAt(x, z) + 0.03, z, 0, i)]); }
    still(posts);
    // The lighthouse: broad stripes, a red cap, and a room for the lamp
    const L = LIGHTHOUSE, tower = [], bands = 6;
    for (let i = 0; i < bands; i++) { const a = 1.7 - i * 0.115, h = L.h * 0.76 / bands; tower.push([tube(a - 0.115, a, h, 26), i % 2 ? 0xFF6F61 : 0xFFFAF0, at(L.x, L.y - 0.3 + h * (i + 0.5), L.z)]); }
    const top = L.y - 0.3 + L.h * 0.76;
    tower.push([tube(1.45, 1.2, 0.26, 26), 0x2FA9BC, at(L.x, top + 0.13, L.z)], [ring(1.36, 0.045, 30), 0xFFF3DC, at(L.x, top + 0.75, L.z, PI / 2)], [new THREE.ConeGeometry(1.25, 1.0, 26), 0xFF6F61, at(L.x, top + 2.45, L.z)], [ball(0.17), 0xFFD23E, at(L.x, top + 3.0, L.z)], [tube(1.9, 2.1, 0.4, 26), 0xE9D5CC, at(L.x, L.y - 0.1, L.z)]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; tower.push([tube(0.03, 0.03, 0.6, 5), 0xFFF3DC, at(L.x + Math.sin(a) * 1.36, top + 0.46, L.z + Math.cos(a) * 1.36)]); if (i % 2) tower.push([tube(0.045, 0.045, 1.7, 5), 0xFFF3DC, at(L.x + Math.sin(a) * 0.86, top + 1.1, L.z + Math.cos(a) * 0.86)]); }
    const door = Math.atan2(84 - L.x, 0); tower.push([new THREE.BoxGeometry(0.95, 1.7, 0.2), 0x2FA9BC, at(L.x + Math.sin(door) * 1.62, L.y + 0.95, L.z, 0, door)], [ball(0.07, 8), 0xFFD23E, at(L.x - 1.75, L.y + 0.95, L.z + 0.3)]);
    for (const [h, a] of [[2.9, door + 0.2], [4.6, door - 0.3]]) { const d = 1.68 - h * 0.1; tower.push([tube(0.3, 0.3, 0.12, 16), 0xFFF3DC, at(L.x + Math.sin(a) * d, L.y + h, L.z + Math.cos(a) * d, PI / 2, 0, -a)], [tube(0.21, 0.21, 0.15, 16), 0x4FA8C8, at(L.x + Math.sin(a) * d, L.y + h, L.z + Math.cos(a) * d, PI / 2, 0, -a)]); }
    still(tower);
    const lampRoom = { x: L.x, y: top + 1.05, z: L.z };
    const glow = more => new THREE.Mesh(ball(0.46, 18), new THREE.MeshStandardMaterial({ color: 0xFFF4C9, roughness: 0.2, emissive: 0xFFD872, emissiveIntensity: more }));
    const lit = glow(1); lit.position.set(lampRoom.x, lampRoom.y, lampRoom.z); scene.add(lit);
    const raysGeo = new THREE.CylinderGeometry(0.3, 2.4, 26, 18, 1, true); raysGeo.translate(0, -13, 0); raysGeo.rotateX(-PI / 2);
    const raysMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float vL; void main(){ vL = position.z / 26.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vL; void main(){ gl_FragColor = vec4(1.0, 0.95, 0.68, 0.34 * pow(1.0 - vL, 1.5)); }' });
    const rays = new THREE.Group(); for (const a of [0, PI]) { const m = new THREE.Mesh(raysGeo, raysMat); m.rotation.y = a; m.layers.set(FRONT_LAYER); rays.add(m); } rays.position.copy(lit.position); scene.add(rays);

    // The Long Dark: plants that make their own light. The brightness is far past white because the water takes most of it
    const spots = [[], [], []];
    for (let n = 0; n < 9000 && spots[0].length + spots[1].length + spots[2].length < 330; n++) {
        const a = r() * 6.28, d = Math.sqrt(r()), x = TRENCH.x + Math.cos(a) * d * TRENCH.rx, z = TRENCH.z + Math.sin(a) * d * TRENCH.rz, y = floorAt(x, z);
        if (y > -28 || noise(x * 0.12, z * 0.12, 31) < 0.42 || rocks.some(o => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 1) || [LAMP, ...IRON].some(p => Math.hypot(p.x - x, p.z - z) < 1.8)) continue;
        const k = Math.floor(r() * 3), s = 0.6 + r() * 1.1; spots[k].push({ x, y: y - 0.08, z, turn: r() * 6.28, s, rx: (r() - 0.5) * 0.3, rz: (r() - 0.5) * 0.3 });
    }
    const bulb = join([...[0, 1, 2].map(i => [tube(0.03, 0.05, 1.1 + i * 0.35, 5), 0x3E8FA8, at(Math.cos(i * 2.1) * 0.18, 0.55 + i * 0.17, Math.sin(i * 2.1) * 0.18, Math.sin(i * 2.1) * 0.16, 0, -Math.cos(i * 2.1) * 0.16)]), ...[0, 1, 2].map(i => [ball(0.16 - i * 0.02, 9), 0x8FFFE8, at(Math.cos(i * 2.1) * 0.28, 1.12 + i * 0.35, Math.sin(i * 2.1) * 0.28)])]);
    const cap = join([[tube(0.07, 0.12, 0.6, 8), 0xD9C8FF, at(0, 0.3, 0)], [new THREE.SphereGeometry(0.44, 16, 8, 0, PI * 2, 0, PI / 2), 0xB48BFF, at(0, 0.56, 0, 0, 0, 0, 1, 0.75, 1)], ...[0, 1, 2, 3, 4].map(i => [ball(0.055, 6), 0xFFF2FF, at(Math.cos(i * 1.257) * 0.27, 0.8, Math.sin(i * 1.257) * 0.27)])]);
    const fan = join(Array.from({ length: 7 }, (_, i) => [tube(0.012, 0.05, 1.25 - Math.abs(i - 3) * 0.1, 5), i % 2 ? 0xFF9FD8 : 0xFFC0A0, at((i - 3) * 0.13, 0.55, 0, 0, 0, (3 - i) * 0.2)]));
    const shine = color => { const m = V({ emissive: color, emissiveIntensity: 1 }); m.userData.glow = true; return m; };
    const glows = [shine(0x4FFFE0), shine(0x9A6BFF), shine(0xFF78B8)];
    [bulb, cap, fan].forEach((g, i) => scatter([[g, spots[i]]], glows[i]).forEach(addStill));

    const boat = boatMesh(), sub = subMesh(), cabin = cabinMesh(), scooter = scooterMesh();
    scene.add(boat.root, sub.root, cabin.root, scooter.root); cabin.root.visible = scooter.root.visible = false;
    const find = (list, make) => list.map((p, i) => { const m = make(i); m.position.set(p.x, p.y, p.z); m.castShadow = true; scene.add(m); return m; });
    const parts = find(PARTS, i => mesh(partShape(i), { emissive: 0xFFB04A, emissiveIntensity: 0.3 })), iron = find(IRON, () => new THREE.Mesh(join([[new THREE.DodecahedronGeometry(0.55), 0x9DB4C8, null], [new THREE.OctahedronGeometry(0.3), 0xFF9A5A, at(0.42, 0.2, 0.2)], [new THREE.OctahedronGeometry(0.22), 0xFF9A5A, at(-0.35, 0.34, -0.1)]]), V({ flatShading: true, emissive: 0xFF8A4A, emissiveIntensity: 1.6 })));
    const pearl = glow(5); pearl.position.set(LAMP.x, LAMP.y, LAMP.z); pearl.scale.setScalar(1.5); scene.add(pearl);
    const coins = COINS.map((p, i) => { const m = mesh([[tube(0.36, 0.36, 0.07, 22), 0xFFCF5A, null], [ring(0.31, 0.04, 22), 0xE0A03A, at(0, 0.03, 0, PI / 2)], [ring(0.31, 0.04, 22), 0xE0A03A, at(0, -0.03, 0, PI / 2)], [new THREE.OctahedronGeometry(0.15), 0xFFF4C9, at(0, 0, 0, 0, 0, 0, 1, 0.45, 1)]], { emissive: 0xFFB04A, emissiveIntensity: 0.25 }); m.visible = false; scene.add(m); return { m, rise: 9, p }; });

    return {
        boat, sub, cabin,
        coin(i) { coins[i].rise = 0; },
        // game: { aboard, inside, boat, sub: craft with their smoothed places, scooter: on?, lumi, facts, dark }
        update(dt, t, eye, under, reach, game) {
            const { facts, aboard } = game, near = (p, far = reach) => Math.hypot(p.x - eye.x, p.z - eye.z) < far;
            const b = game.boat, s = game.sub;
            boat.root.visible = under ? near(b) : near(b, 220);
            boat.root.position.set(b.x, b.y, b.z); boat.root.rotation.set(-b.pitch, b.yaw, -b.roll);
            const go = Math.min(1, Math.max(0, b.speed) / 9), swing = 0.5 + b.lean * 2.2;
            boat.boom.rotation.y += (swing * (0.35 + go * 0.65) - boat.boom.rotation.y) * (1 - Math.exp(-dt * 3)); boat.fill.value += (go - boat.fill.value) * (1 - Math.exp(-dt * 2)); boat.flag.rotation.y = Math.sin(t * 5) * 0.35;

            boat.cloth.color.setHex(facts.has('sail') ? 0xFFB487 : 0xFFFFFF);  // Kelo's paint
            const ready = facts.has('sub');
            sub.root.visible = !(aboard === 'sub' && game.inside) && (under || s.depth < 4) && near(s);
            sub.root.position.set(s.x, s.y + (aboard === 'sub' ? 0 : Math.sin(t * 1.1) * 0.05), s.z); sub.root.rotation.set(-s.pitch * 0.7, s.yaw, s.roll);
            sub.screw.visible = sub.lamp.visible = sub.wheel.visible = ready; sub.screw.rotation.z = s.spin; sub.plates.visible = facts.has('strong');
            sub.wheel.rotation.z = -s.roll * 3;
            const power = aboard === 'sub' ? 0.25 + game.dark * 0.75 : 0;
            sub.beam.visible = power > 0 && under && !game.inside; sub.beam.material.uniforms.uPower.value = power;
            const c = Math.cos(s.pitch), fx = Math.sin(s.yaw) * c, fy = Math.sin(s.pitch), fz = Math.cos(s.yaw) * c, q = game.look && game.inside ? game.look : { x: fx, y: fy, z: fz };
            sea.uLamp.value.set(s.x + fx * 1.6, s.y + 0.4, s.z + fz * 1.6, power); sea.uLampTo.value.set(q.x, q.y, q.z);

            cabin.root.visible = aboard === 'sub' && !!game.inside;
            if (cabin.root.visible) { cabin.root.position.copy(eye); cabin.root.quaternion.copy(game.turn); cabin.root.scale.x = game.aspect / 1.6; cabin.lit.forEach(m => { m.emissiveIntensity = game.dark * 2.4; }); cabin.wheel.rotation.z = s.roll * 3; cabin.needles[0].rotation.z = 2 - Math.min(1, s.depth / (s.strong ? 58 : 33)) * 4; cabin.needles[1].rotation.z = 2 - Math.min(1, s.speed / 11) * 4; }

            scooter.root.visible = !!game.scooter;
            if (game.scooter) { const l = game.lumi, f = Math.cos(l.pitch), d = 1.12; scooter.root.position.set(l.x + Math.sin(l.yaw) * f * d, l.y + 0.72 + Math.sin(l.pitch) * d, l.z + Math.cos(l.yaw) * f * d); scooter.root.rotation.set(-l.pitch, l.yaw, l.roll); scooter.screw.rotation.z = t * 22; }

            parts.forEach((m, i) => { m.visible = !facts.has('part:' + i) && (under || PARTS[i].x > 60) && near(m.position); m.rotation.y = t * 0.8; m.position.y = PARTS[i].y + 0.25 + Math.sin(t * 1.5 + i) * 0.1; });
            iron.forEach((m, i) => { m.visible = !facts.has('iron:' + i) && under && near(m.position); m.rotation.y = i + t * 0.3; });
            pearl.visible = !facts.has('lamp') && under && near(pearl.position); pearl.position.y = LAMP.y + Math.sin(t) * 0.15;
            for (const o of coins) { o.m.visible = o.rise < 2; if (o.rise < 2) { o.rise += dt; const u = Math.min(1, o.rise / 0.9); o.m.position.set(o.p.x, o.p.y + u * (2 - u) * 1.9, o.p.z); o.m.rotation.set(PI / 2, 0, o.rise * 6); o.m.scale.setScalar(o.rise > 1.7 ? Math.max(0.01, (2 - o.rise) / 0.3) : 1); } }
            const beat = 1.15 + Math.sin(t * 0.9) * 0.3; glows.forEach((m, i) => { m.emissiveIntensity = beat + Math.sin(t * 0.7 + i * 2) * 0.2; });
            const on = facts.has('done:lamp'); lit.visible = on && !under && near(lit.position, 300); rays.visible = on && !under && near(lit.position, 260); rays.rotation.y = t * 0.45;
        },
    };
}
export { SUBDOCK, inTrench };
