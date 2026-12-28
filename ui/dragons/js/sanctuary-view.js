// The Sanctuary as it looks: the courtyard, the hall, the habitats, the arches and whatever has been placed.
import { heightAt, SANCT, ARCHES, PLOTS, CARETAKER, MIRROR, POOL, ROOST, HALL } from './world.js';
import { weather, LOOKS } from './surface.js';
import { tufts, crowns } from './flora.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { SKINS, resolveLook } from '../../battle/js/skins.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 53;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;
const mat = (color, roughness = 0.85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const glow = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = false) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
const halo = (color, r, y) => mesh(new THREE.SphereGeometry(r, 12, 8), glow(color, { transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), 0, y, 0);

// Fixed scenery that looks alike is drawn in one go: hundreds of little meshes are slow on a modest PC
export function merge(group) {
    const sets = new Map();
    for (const o of [...group.children]) {
        const m = o.material;
        if (!o.isMesh || m.transparent || m.vertexColors || m.map) continue;
        const key = `${m.type} ${m.color.getHex()} ${m.roughness} ${m.metalness} ${m.emissive ? m.emissive.getHex() : ''} ${m.side} ${o.castShadow} ${m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile ? '' : m.uuid}`;
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(o);
    }
    for (const list of sets.values()) {
        const position = [], normal = [];
        for (const o of list) {
            o.updateMatrix();
            const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
            position.push(...q.attributes.position.array); normal.push(...q.attributes.normal.array);
            q.dispose(); group.remove(o);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
        group.add(mesh(g, list[0].material, 0, 0, 0, list[0].castShadow));
    }
}

export function buildSanctuaryView(scene, glade) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const stone = weather(mat(0x9C948A), LOOKS.ruin), pale = weather(mat(0xC9C0B0), LOOKS.marble), wood = weather(mat(0x6A4A34), { ...LOOKS.bark, scale: 1.8, topAmount: 0.15 }), water = mat(0x4FA8B8, 0.15, { metalness: 0.3, transparent: true, opacity: 0.85 });
    const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

    // grass, a paved court and a low wall of hills
    const ground = new THREE.PlaneGeometry(130, 130, 80, 80); ground.rotateX(-PI / 2); ground.translate(SANCT.x, 0, SANCT.z);
    const p = ground.attributes.position, colors = [], c = new THREE.Color(), grass = new THREE.Color(0x56733E), dry = new THREE.Color(0x8A8A4A), paved = new THREE.Color(0x9A9082);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), dx = x - SANCT.x, dz = z - SANCT.z;
        p.setY(i, heightAt(x, z));
        c.copy(grass).lerp(dry, 0.5 + 0.5 * Math.sin(dx * 0.31) * Math.sin(dz * 0.27));
        const court = Math.hypot(dx, dz) < 7 || (Math.abs(dx) < 2 && dz > 0 && dz < 22) || (Math.abs(dx) < 2.5 && dz < 0 && dz > -17);
        if (court) c.copy(paved).multiplyScalar(0.92 + 0.08 * Math.sin(dx * 2.1) * Math.sin(dz * 2.3));
        colors.push(c.r, c.g, c.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); ground.computeVertexNormals();
    g.add(mesh(ground, weather(mat(0xffffff, 0.95, { vertexColors: true }), LOOKS.meadow)));

    // the dragon hall: pillars, lintel, and an old monument of a wing
    for (const q of HALL) g.add(mesh(cyl(0.6, 0.8, 8), pale, q.x, 4, q.z, true), mesh(new THREE.BoxGeometry(1.8, 0.5, 1.8), stone, q.x, 8.2, q.z, true));
    g.add(mesh(new THREE.BoxGeometry(21, 1, 2.2), pale, SANCT.x, 8.9, SANCT.z - 19.8, true), mesh(new THREE.ConeGeometry(12, 4, 4), mat(0x7A4638), SANCT.x, 11.4, SANCT.z - 19.8, true));
    g.children[g.children.length - 1].scale.z = 0.22; g.children[g.children.length - 1].rotation.y = PI / 4;
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) { const feather = mesh(new THREE.ConeGeometry(0.35, 4.5 - k * 0.7, 5), stone, SANCT.x + side * (0.7 + k * 0.8), 2.8 - k * 0.3, SANCT.z - 20, true); feather.rotation.z = -side * (0.35 + k * 0.2); g.add(feather); }

    // the roost (warm stones), the pool, and the feeding trough
    const roostStone = weather(mat(0x6E4438), LOOKS.charred);
    for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2; g.add(mesh(new THREE.DodecahedronGeometry(0.6 + rnd() * 0.3), roostStone, ROOST.x + Math.cos(a) * 2.6, 0.2, ROOST.z + Math.sin(a) * 2.6, true)); }
    const bed = mesh(new THREE.CircleGeometry(2.3, 24), glow(0x7A3018), ROOST.x, 0.04, ROOST.z); bed.rotation.x = -PI / 2; g.add(bed);
    const pool = mesh(new THREE.CircleGeometry(POOL.r, 36), water, POOL.x, 0.12, POOL.z); pool.rotation.x = -PI / 2; g.add(pool);
    const rim = mesh(new THREE.TorusGeometry(POOL.r, 0.25, 8, 40), stone, POOL.x, 0.1, POOL.z); rim.rotation.x = -PI / 2; g.add(rim);
    g.add(mesh(new THREE.BoxGeometry(2.4, 0.5, 0.9), wood, SANCT.x + 12, 0.35, SANCT.z + 16, true));
    for (let k = 0; k < 7; k++) g.add(mesh(ball(0.18), mat(0xFF5A6E), SANCT.x + 11.1 + k * 0.3, 0.68, SANCT.z + 16 + (k % 2) * 0.25));

    // trees round the edge
    const trunk = cyl(0.3, 0.45, 3, 7), crown = ball(2), leaves = [mat(0x4A6A34), mat(0x6A7A34), mat(0x8A5A34)].map(m => weather(m, LOOKS.leaves)), sprays = [];
    for (let k = 0; k < 34; k++) {
        const a = k / 34 * PI * 2 + rnd() * 0.1, r = SANCT.radius + 3 + rnd() * 9, x = SANCT.x + Math.cos(a) * r, z = SANCT.z + Math.sin(a) * r, y = heightAt(x, z);
        g.add(mesh(trunk, wood, x, y + 1.3, z), mesh(crown, leaves[k % 3], x, y + 4, z)); sprays.push({ x, y: y + 4, z, r: 2 });
    }

    // the mirror stone, where Kindle tries on colours
    g.add(mesh(cyl(1.3, 1.5, 0.3), stone, MIRROR.x, 0.15, MIRROR.z), mesh(new THREE.BoxGeometry(1.6, 2.4, 0.2), mat(0xBFE0E8, 0.2, { emissive: 0x4A6A74 }), MIRROR.x, 1.6, MIRROR.z, true), mesh(new THREE.TorusGeometry(1, 0.12, 8, 28, PI), pale, MIRROR.x, 2.8, MIRROR.z, true));

    merge(g);
    crowns(g, sprays, 36, [0x5A7A3A, 0x7A8A3C, 0x9A6A3A], 0.36);
    tufts(g, 'grass', 900, () => { for (;;) { const a = rnd() * PI * 2, r = 8 + rnd() * (SANCT.radius + 3), dx = Math.cos(a) * r, dz = Math.sin(a) * r; if (Math.abs(dx) > 3) return { x: SANCT.x + dx, z: SANCT.z + dz, y: heightAt(SANCT.x + dx, SANCT.z + dz) }; } }, [0x7A9A44, 0x98A84C, 0x5E7E38], 0.55);

    // the circles for placing things
    const circles = PLOTS.map(q => { const o = mesh(new THREE.RingGeometry(1.5, 1.85, 28), glow(0xFFE2A0, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }), q.x, 0.06, q.z); o.rotation.x = -PI / 2; g.add(o); return o; });

    const keeper = buildLumi({ element: 'nature', color: 0xBFD8A8, accent: 0x6A8A4A, glow: 0xFFF2C0 }, resolveLook((SKINS.find(s => s.id === 'elf') || SKINS[0]).id));
    keeper.root.position.set(CARETAKER.x, 0, CARETAKER.z); g.add(keeper.root); keeper.snap(0.6);

    // an arch in each land
    const arch = (parent, q, colour) => {
        const y = heightAt(q.x, q.z), o = new THREE.Group(); o.position.set(q.x, y, q.z);
        o.add(mesh(cyl(0.3, 0.4, 3.4, 8), pale, -1.8, 1.7, 0, true), mesh(cyl(0.3, 0.4, 3.4, 8), pale, 1.8, 1.7, 0, true), mesh(new THREE.TorusGeometry(1.8, 0.3, 8, 24, PI), pale, 0, 3.4, 0, true));
        const veil = mesh(new THREE.PlaneGeometry(3.3, 3.8), glow(colour, { transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), 0, 2.2, 0);
        o.add(veil); parent.add(o); return veil;
    };
    const veils = [arch(glade.group, ARCHES.glade, 0xFFE2A0), arch(g, ARCHES.sanctuary, 0xA8E0C0)];

    // what can be placed
    const BUILD = {
        tree: o => { o.add(mesh(cyl(0.18, 0.3, 2.4, 7), wood, 0, 1.2, 0, true)); [[0, 3, 0, 1.3], [0.8, 2.6, 0.3, 0.8], [-0.7, 2.7, -0.4, 0.9]].forEach(([x, y, z, r]) => o.add(mesh(ball(r), mat(0xF2A8C0), x, y, z, true))); },
        fountain: o => { o.add(mesh(cyl(1.4, 1.6, 0.5, 20), pale, 0, 0.25, 0), mesh(cyl(1.2, 1.2, 0.05, 20), water, 0, 0.52, 0), mesh(cyl(0.2, 0.3, 1.4), pale, 0, 1, 0, true)); for (let k = 0; k < 10; k++) { const drop = mesh(ball(0.09, 0), water); drop.userData.arc = k; o.add(drop); } },
        toy: o => { const b = mesh(ball(0.8, 1), mat(0xE86A4A, 0.6, { flatShading: true }), 0, 0.8, 0, true); b.userData.roll = true; o.add(b, mesh(new THREE.TorusGeometry(0.82, 0.1, 6, 24), mat(0xF2D27A), 0, 0.8, 0)); },
        brazier: o => { o.add(mesh(cyl(0.25, 0.5, 1.2, 8), stone, 0, 0.6, 0, true), mesh(cyl(0.9, 0.4, 0.55, 10), mat(0x5A4638, 0.5, { metalness: 0.5 }), 0, 1.45, 0, true)); [[0, 1.3, 0.55, 0xFF7A1E], [0.15, 0.9, 0.35, 0xFFC24A]].forEach(([x, h, r, col]) => { const f = mesh(new THREE.ConeGeometry(r, h, 8), glow(col, { transparent: true, opacity: 0.85 }), x, 1.7 + h / 2, 0); f.userData.flicker = true; o.add(f); }); o.add(halo(0xFF8A30, 1.2, 2.2)); },
        statue: o => { o.add(mesh(new THREE.BoxGeometry(1.8, 0.9, 1.8), stone, 0, 0.45, 0, true)); const body = mesh(new THREE.ConeGeometry(0.8, 2.2, 7), pale, 0, 2, 0, true), neck = mesh(cyl(0.2, 0.35, 1.3, 7), pale, 0, 3.2, 0.25, true), head = mesh(new THREE.ConeGeometry(0.35, 0.9, 6), pale, 0, 3.9, 0.65, true); neck.rotation.x = 0.4; head.rotation.x = PI / 2; o.add(body, neck, head); for (const s of [-1, 1]) { const wing = mesh(new THREE.ConeGeometry(0.75, 2.2, 3), pale, s * 1, 2.8, -0.2, true); wing.rotation.z = -s * 0.8; wing.scale.z = 0.15; o.add(wing); } },
        crystals: o => { [[0, 2.8, 0.55, 0], [0.8, 1.6, 0.35, -0.3], [-0.7, 1.9, 0.4, 0.3]].forEach(([x, h, r, lean]) => { const s = mesh(new THREE.ConeGeometry(r, h, 5), mat(0x8FD8FF, 0.15, { emissive: 0x2A6AA0, metalness: 0.2 }), x, h / 2, x * 0.3, true); s.rotation.z = lean; o.add(s); }); o.add(halo(0x70C8FF, 1.5, 1.2)); },
        lamp: o => { o.add(mesh(cyl(0.1, 0.16, 2.6, 7), wood, 0, 1.3, 0, true), mesh(ball(0.3), glow(0xBFEFFF), 0, 2.85, 0), halo(0x6FD8FF, 0.8, 2.85)); for (let k = 0; k < 3; k++) { const w = mesh(ball(0.1), glow(0xFFF2A8)); w.userData.orbit = k; o.add(w); } },
    };
    const stands = PLOTS.map(() => ({ id: '', o: null }));

    return {
        group: g,
        update(time, dt, sim, save, calm) {
            veils.forEach((v, i) => { v.material.opacity = 0.18 + (calm ? 0 : 0.07 * Math.sin(time * 2 + i * 2)); });
            g.visible = sim.region === 'sanctuary';
            if (!g.visible) return;
            stands.forEach((s, i) => {
                const id = BUILD[save.decor[i]] ? save.decor[i] : '';
                if (s.id !== id) {
                    if (s.o) { g.remove(s.o); s.o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
                    s.id = id; s.o = null; circles[i].visible = !id;
                    if (id) { s.o = new THREE.Group(); BUILD[id](s.o); s.o.position.set(PLOTS[i].x, 0, PLOTS[i].z); g.add(s.o); }
                }
                if (s.o && !calm) for (const m of s.o.children) {
                    const u = m.userData;
                    if (u.arc !== undefined) { const k = (time * 0.7 + u.arc / 10) % 1, a = u.arc * 2.4; m.position.set(Math.cos(a) * k, 1.7 + Math.sin(k * PI) * 0.7 - k * 1.1, Math.sin(a) * k); }
                    else if (u.flicker) m.scale.y = 0.85 + 0.3 * Math.abs(Math.sin(time * 8 + m.position.x * 20));
                    else if (u.orbit !== undefined) { const a = time * 1.4 + u.orbit * 2.1; m.position.set(Math.cos(a) * 0.7, 2.85 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.7); }
                    else if (u.roll) m.rotation.set(Math.sin(time * 0.6) * 0.6, time * 0.4, 0);
                }
            });
            keeper.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: Math.atan2(sim.lumi.x - CARETAKER.x, sim.lumi.z - CARETAKER.z), vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: false, react: null }, dt, time);
        },
    };
}
