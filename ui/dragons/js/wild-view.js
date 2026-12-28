// The Verdant Wildlands: an old forest with great trees, a clear pool, glowing caps, three sleeping buds and
// Bracken who looks after it. Also the gold rings that lead there and back.
import { heightAt, WILD, BRACKEN, BUDS, POOL_WILD, GIANTS, WILD_GATES } from './world.js';
import { merge } from './sanctuary-view.js';
import { weather, LOOKS, speck } from './surface.js';
import { tufts, crowns } from './flora.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { SKINS, resolveLook } from '../../battle/js/skins.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 133;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;
const mat = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const glow = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = false) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };

export function buildWildView(scene, glade) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const bark = weather(mat(0x5A4230), LOOKS.bark), moss = mat(0x4A6A2A), leaf = weather(mat(0x2F5A28), LOOKS.leaves), leaf2 = weather(mat(0x437032), LOOKS.leaves), cap = mat(0x9AF0C0, 0.5, { emissive: 0x3AD08A, emissiveIntensity: 0.8 }), stem = mat(0xD8E0C8);

    const ground = new THREE.PlaneGeometry(190, 190, 120, 120); ground.rotateX(-PI / 2); ground.translate(WILD.x, 0, WILD.z);
    const p = ground.attributes.position, colors = [], c = new THREE.Color(), grass = new THREE.Color(0x4E6E2C), soil = new THREE.Color(0x2E3A1E);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        p.setY(i, heightAt(x, z));
        c.copy(grass).lerp(soil, 0.5 + 0.5 * Math.sin(x * 0.27) * Math.sin(z * 0.23 + x * 0.09));
        colors.push(c.r, c.g, c.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); ground.computeVertexNormals();
    g.add(mesh(ground, weather(mat(0xffffff, 0.95, { vertexColors: true }), LOOKS.forest)));
    const water = mesh(new THREE.CircleGeometry(POOL_WILD.r, 36), mat(0x2E8A8A, 0.06, { metalness: 0.45 }), POOL_WILD.x, 0.07, POOL_WILD.z); water.rotation.x = -PI / 2; g.add(water);
    for (let i = 0; i < 9; i++) { const a = rnd() * PI * 2, r = rnd() * (POOL_WILD.r - 1), pad = mesh(new THREE.CircleGeometry(0.35 + rnd() * 0.3, 10, 0.4, PI * 1.8), moss, POOL_WILD.x + Math.cos(a) * r, 0.1, POOL_WILD.z + Math.sin(a) * r); pad.rotation.x = -PI / 2; g.add(pad); }

    const sprays = [];
    const ball = (x, y, z, r, m) => { const o = mesh(new THREE.IcosahedronGeometry(r, 1), m, x, y, z, true); o.scale.y = 0.7; g.add(o); sprays.push({ x, y, z, r }); };
    const trunk = (x, y, z, r, h) => g.add(mesh(new THREE.CylinderGeometry(r * 0.65, r, h, 9), bark, x, y + h / 2, z, true));
    for (const t of GIANTS) {
        const y = heightAt(t.x, t.z);
        trunk(t.x, y - 0.5, t.z, t.r, t.h);
        for (let k = 0; k < 5; k++) { const a = k * PI * 0.4 + t.x; const root = mesh(new THREE.ConeGeometry(t.r * 0.4, t.r * 2.2, 6), bark, t.x + Math.cos(a) * t.r, y + 0.2, t.z + Math.sin(a) * t.r, true); root.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); g.add(root); }
        for (let k = 0; k < 4; k++) { const a = k * 1.7 + t.z; ball(t.x + Math.cos(a) * t.r * 1.6, y + t.h - 1 + rnd() * 3, t.z + Math.sin(a) * t.r * 1.6, t.r * (1.4 + rnd() * 0.6), k % 2 ? leaf : leaf2); }
    }
    for (let i = 0; i < 70; i++) {  // the wood all round
        const a = rnd() * PI * 2, r = WILD.radius + 1 + rnd() * 24, x = WILD.x + Math.cos(a) * r, z = WILD.z + Math.sin(a) * r, y = heightAt(x, z), h = 5 + rnd() * 6;
        trunk(x, y - 0.4, z, 0.5 + rnd() * 0.3, h); ball(x, y + h + 0.6, z, 2.2 + rnd() * 1.6, i % 2 ? leaf : leaf2);
    }
    for (let i = 0; i < 60; i++) {  // glowing caps in little families
        const a = rnd() * PI * 2, r = 9 + rnd() * (WILD.radius - 10), x = WILD.x + Math.cos(a) * r, z = WILD.z + Math.sin(a) * r, s = 0.25 + rnd() * 0.4;
        if (Math.hypot(x - POOL_WILD.x, z - POOL_WILD.z) < POOL_WILD.r + 1) continue;
        const y = heightAt(x, z);
        g.add(mesh(new THREE.CylinderGeometry(s * 0.18, s * 0.25, s, 6), stem, x, y + s / 2, z), mesh(new THREE.SphereGeometry(s * 0.6, 10, 5, 0, PI * 2, 0, PI / 2), cap, x, y + s, z));
    }
    merge(g);
    crowns(g, sprays, 22, [0x3E6A2C, 0x55822E, 0x2F5426, 0x6A8A34], 0.42);
    const floorSpot = (min, max) => () => { for (;;) { const a = rnd() * PI * 2, r = min + rnd() * (max - min), x = WILD.x + Math.cos(a) * r, z = WILD.z + Math.sin(a) * r; if (Math.hypot(x - POOL_WILD.x, z - POOL_WILD.z) > POOL_WILD.r + 0.4) return { x, z, y: heightAt(x, z) }; } };
    tufts(g, 'fern', 420, floorSpot(7, WILD.radius + 12), [0x4E7A2A, 0x6A9A34, 0x3A6228], 1.25);
    tufts(g, 'grass', 800, floorSpot(2, WILD.radius + 6), [0x6A8A34, 0x88A040, 0x4A6A28], 0.6);
    // moss hanging from the great boughs
    tufts(g, 'grass', 120, () => { const t = GIANTS[Math.floor(rnd() * GIANTS.length)], a = rnd() * PI * 2, r = t.r * (1.1 + rnd()); return { x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r, y: heightAt(t.x, t.z) + t.h * (0.72 + rnd() * 0.1) }; }, [0x5A7A38, 0x748A48], -2.4);

    const petalShape = new THREE.SphereGeometry(0.9, 10, 8); petalShape.scale(0.6, 0.18, 1.1); petalShape.translate(0, 0, 0.9);
    const petal = mat(0xF2A8C8, 0.6, { emissive: 0x702848 }), heartMat = mat(0xFFE08A, 0.5, { emissive: 0xC08A20 });
    const buds = BUDS.map(q => {
        const o = new THREE.Group(); o.position.set(q.x, heightAt(q.x, q.z), q.z);
        o.add(mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.1, 8), moss, 0, 0.55, 0, true), mesh(new THREE.SphereGeometry(0.35, 12, 8), heartMat, 0, 1.25, 0));
        const petals = Array.from({ length: 6 }, (_, i) => { const hinge = new THREE.Group(); hinge.position.y = 1.1; hinge.rotation.y = i * PI / 3; const pt = mesh(petalShape, petal, 0, 0, 0, true); hinge.add(pt); o.add(hinge); return pt; });
        g.add(o);
        return { petals, open: 0 };
    });

    const keeper = buildLumi({ element: 'nature', color: 0xDCF0C0, accent: 0x6A9A40, glow: 0xC8FF8A }, resolveLook((SKINS.find(s => s.id === 'pumpkin') || SKINS[0]).id));
    keeper.root.position.set(BRACKEN.x, heightAt(BRACKEN.x, BRACKEN.z), BRACKEN.z); g.add(keeper.root); keeper.snap(PI);

    // motes that drift over the forest floor
    const motes = new THREE.BufferGeometry(), at = Array.from({ length: 160 * 3 }, (_, i) => (i % 3 === 1 ? 0.5 + rnd() * 6 : (i % 3 ? 0 : WILD.x) + (rnd() - 0.5) * 60));
    motes.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    const drift = new THREE.Points(motes, new THREE.PointsMaterial({ color: 0xE8FF9A, map: speck(), size: 0.22, transparent: true, opacity: 0.8, depthWrite: false })); drift.frustumCulled = false; g.add(drift);

    const ringShape = new THREE.TorusGeometry(5, 0.55, 10, 40), heart = new THREE.CircleGeometry(4.6, 40);
    const gate = (parent, q, turn) => {
        const o = new THREE.Group(); o.position.set(q.x, q.y, q.z); o.rotation.y = turn;
        o.add(mesh(ringShape, mat(0x4A4424, 0.5, { emissive: 0xE8D040, emissiveIntensity: 0.6 })), mesh(heart, glow(0xFFF09A, { transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })));
        parent.add(o);
    };
    gate(glade.group, WILD_GATES.out, PI / 2); gate(g, WILD_GATES.home, 0);

    return {
        group: g,
        update(time, dt, sim, save, calm) {
            g.visible = sim.region === 'wildlands';
            if (!g.visible) return;
            buds.forEach((b, i) => {
                const shaken = !!(save.blooms & (1 << i));
                b.open = shaken ? Math.min(1, b.open + (calm ? 1 : dt / 1.4)) : 0;
                for (const pt of b.petals) pt.rotation.x = -1.4 + b.open * 1.2 + (calm || shaken ? 0 : Math.sin(time * 1.6 + i) * 0.04);
            });
            keeper.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: Math.atan2(sim.lumi.x - BRACKEN.x, sim.lumi.z - BRACKEN.z), vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: false, react: null }, dt, time);
            if (!calm) { drift.position.y = Math.sin(time * 0.5) * 0.4; drift.position.z = Math.sin(time * 0.17) * 1.5; }
        },
    };
}
