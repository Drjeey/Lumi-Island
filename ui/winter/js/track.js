// What stands beside the sleigh run, and the sleigh itself: lantern posts that lean when brushed, two arches with
// pennants, and Ansgar's mended sleigh. sim.js and sleigh.js decide where the sleigh is; this only draws it.
import { GATES, START, FINISH, HALF, along } from './run.js';
import { groundAt } from './world.js';
import { Bag, box, metres } from './bag.js';
import { lin, patch } from './materials.js';
import { lampFlames } from './village.js';
const THREE = window.THREE, PI = Math.PI, V = THREE.Vector3, M4 = THREE.Matrix4;
const at = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new M4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new V(s, s, s) : new V(...s));
const bare = o => patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), { key: 'bare' });
const tube = (p, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new V(...q))), n, r, 7);

export function buildTrack(scene, M) {
    // --- lantern posts: one shape drawn fourteen times ---
    const post = new Bag(bare({ roughness: 0.55 })), iron = { color: 0x3A4048 }, red = { color: 0xB3322E };
    post.add(new THREE.CylinderGeometry(0.045, 0.065, 2.5, 7), at(0, 0.9, 0), { color: 0x6B4A34 }); post.add(new THREE.CylinderGeometry(0.17, 0.12, 0.05, 6), at(0, 2.13, 0), iron); post.add(new THREE.ConeGeometry(0.24, 0.2, 6), at(0, 2.68, 0), iron);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; post.add(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 4), at(Math.cos(a) * 0.17, 2.36, Math.sin(a) * 0.17), iron); }
    for (const s of [-1, 1]) post.add(new THREE.TorusGeometry(0.11, 0.035, 5, 10), at(s * 0.1, 1.85, 0.06, 0, 0, s * 0.5, [1.2, 0.8, 1]), red);
    const one = post.mesh(), spots = GATES.flatMap(g => [-1, 1].map(k => { const p = along(g.s, g.off + k * g.half); return { x: p.x, z: p.z, y: groundAt(p.x, p.z), yaw: g.yaw, gate: g.id, lean: 0, push: 0, dir: 0 }; }));
    const posts = new THREE.InstancedMesh(one.geometry, one.material, spots.length); posts.castShadow = true; posts.frustumCulled = false; scene.add(posts);
    const flames = lampFlames(scene, spots.map(p => ({ x: p.x, y: p.y + 2.36, z: p.z })), 0.8), m = new M4(), up = new V(0, 1, 0), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), axis = new V(), pos = new V(), size = new V(1, 1, 1), tip = new V();
    function stand(p, i) {
        turn.setFromAxisAngle(up, p.yaw); q.setFromAxisAngle(axis.set(Math.cos(p.dir), 0, -Math.sin(p.dir)), p.lean).multiply(turn); posts.setMatrixAt(i, m.compose(pos.set(p.x, p.y, p.z), q, size)); posts.instanceMatrix.needsUpdate = true;
        flames.move(i, m.compose(tip.set(0, 2.36, 0).applyQuaternion(q).add(pos), q, size.setScalar(0.8))); size.setScalar(1);
    }
    spots.forEach(stand);

    // --- an arch over the start and one over the finish: two poles, a rope and pennants ---
    const wood = new Bag(M.wood), cloth = new Bag(bare({ roughness: 0.9 })), COL = [0xB3322E, 0xEFE6D6, 0x2F6B57, 0xE8B04A];
    for (const s of [START, FINISH]) {
        const c = along(s), ends = [-1, 1].map(k => { const p = along(s, k * (HALF + 2)); return new V(p.x, groundAt(p.x, p.z), p.z); }), high = Math.max(groundAt(c.x, c.z) + 4.7, ends[0].y + 3.2, ends[1].y + 3.2);
        for (const e of ends) { const h = high - e.y + 0.9; wood.add(metres(new THREE.CylinderGeometry(0.09, 0.13, h, 8), 'y'), at(e.x, e.y + h / 2 - 0.6, e.z), { color: 0x7E5638 }); }
        const rope = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return new V().lerpVectors(ends[0], ends[1], t).setY(high - Math.sin(t * PI) * 0.75); });
        cloth.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rope), 28, 0.022, 5), new M4(), { color: 0x8A6A48 });
        for (let i = 1; i < 14; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.24, 0, 0, 0.24, 0, 0, 0, -0.55, 0.05], 3)); g.computeVertexNormals(); cloth.add(g, at(rope[i].x, rope[i].y, rope[i].z, c.yaw, 0.12 * Math.sin(i * 2.1)), { color: COL[i % 4] }); }
    }
    scene.add(wood.mesh(), cloth.mesh());

    const lit = spots.map(() => 1);
    return {
        // who: the sleigh. race: which gates are lit now. Outside a run every lantern burns low
        update(dt, sled, race) {
            spots.forEach((p, i) => {
                const want = race.on ? (race.lit[p.gate] ? 1.25 : 0.22) : 0.7; if (Math.abs(lit[i] - want) > 0.004) { lit[i] += (want - lit[i]) * Math.min(1, dt * 7); flames.set(i, lit[i]); }
                if (sled.riding) { const dx = p.x - sled.x, dz = p.z - sled.z; if (dx * dx + dz * dz < 1.7 && Math.abs(sled.speed) > 1) { p.dir = Math.atan2(dx, dz); p.push = Math.max(p.push, Math.min(6, Math.abs(sled.speed) * 0.5)); } }
                if (Math.abs(p.lean) > 0.002 || Math.abs(p.push) > 0.02) { p.push += (-p.lean * 70 - p.push * 4.5) * Math.min(dt, 0.03); p.lean = Math.max(-0.9, Math.min(0.9, p.lean + p.push * Math.min(dt, 0.03))); stand(p, i); }
            });
        },
    };
}

// Lacquered wood on iron runners, a stuffed seat, a lantern in front, bells along the sides. Its nose points to +z
export function buildSled(scene) {
    const wood = new Bag(bare({ roughness: 0.32 })), soft = new Bag(bare({ roughness: 0.95 })), metal = new Bag(bare({ roughness: 0.3, metalness: 0.75 })), RED = { color: 0x9E2420 }, DARK = { color: 0x6E1A1C }, GOLD = { color: 0xD9A441 }, IRON = { color: 0x59616C };
    for (const s of [-1, 1]) {
        metal.add(tube([[s * 0.62, 0.05, -1.5], [s * 0.62, 0.03, -0.6], [s * 0.62, 0.03, 0.8], [s * 0.62, 0.16, 1.45], [s * 0.62, 0.6, 1.86], [s * 0.62, 1.0, 1.72], [s * 0.62, 1.06, 1.48]], 0.05, 34), new M4(), IRON);
        for (const z of [-0.95, 0, 0.9]) metal.add(new THREE.CylinderGeometry(0.03, 0.035, 0.4, 7), at(s * 0.64, 0.22, z, 0, 0, s * 0.12), IRON);
        // the side: low in front, sweeping up behind the seat
        const line = [[1.32, 0.42], [1.42, 0.86], [1.05, 0.8], [0.45, 0.72], [-0.2, 0.78], [-0.75, 0.94], [-1.15, 1.24], [-1.42, 1.34], [-1.36, 1.05], [-1.22, 0.42]], shape = new THREE.Shape(line.map(p => new THREE.Vector2(...p)));
        const g = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 1 }); wood.add(g, at(s * 0.86 + 0.035, 0, 0, -PI / 2), RED);
        metal.add(tube(line.slice(1, 8).map(([z, y]) => [s * 0.86, y + 0.03, z]), 0.028, 30), new M4(), GOLD);
        for (let i = 0; i < 5; i++) metal.add(new THREE.SphereGeometry(0.055, 9, 7), at(s * 0.93, 0.62, -0.8 + i * 0.42), GOLD);
    }
    wood.add(box(1.7, 0.09, 2.6, 'z'), at(0, 0.43, 0.02), DARK); wood.add(box(1.7, 0.6, 0.08), at(0, 0.66, 1.36, 0, 0.12), RED); wood.add(box(1.7, 0.86, 0.09), at(0, 0.88, -1.26, 0, -0.13), RED); wood.add(box(0.16, 0.1, 0.16), at(0, 0.98, 1.42), DARK);
    for (let i = 0; i < 4; i++) soft.add(new THREE.SphereGeometry(0.24, 12, 9), at(-0.6 + i * 0.4, 0.95, -1.14, 0, 0, 0, [0.95, 1.3, 0.5]), { color: 0x2F6B57 }); soft.add(new THREE.SphereGeometry(0.8, 20, 10), at(0, 0.5, -0.35, 0, 0, 0, [1, 0.28, 0.95]), { color: 0x2F6B57 });
    soft.add(new THREE.TorusGeometry(0.13, 0.05, 6, 12), at(-0.14, 0.72, 1.46, 0, 0, 0.5, [1.25, 0.8, 1]), { color: 0xE8B04A }); soft.add(new THREE.TorusGeometry(0.13, 0.05, 6, 12), at(0.14, 0.72, 1.46, 0, 0, -0.5, [1.25, 0.8, 1]), { color: 0xE8B04A });
    metal.add(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 6), at(0, 1.05, 1.42), IRON); metal.add(new THREE.ConeGeometry(0.17, 0.13, 6), at(0, 1.42, 1.42), IRON);
    const root = new THREE.Group(), glow = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.27, 6), patch(new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.8, 0.65) }), { key: 'bareBasic' })); glow.position.set(0, 1.21, 1.42);
    for (const b of [wood, soft, metal]) root.add(b.mesh()); root.add(glow); scene.add(root);
    return root;
}
