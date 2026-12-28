// Frostfang: snow, a frozen lake, ice spires, an aurora and Neve who watches over it.
// Also the blue rings that lead there and back.
import { heightAt, FROST, NEVE, SEALS, LAKE, ICICLES, FROST_GATES } from './world.js';
import { merge } from './sanctuary-view.js';
import { weather, LOOKS, speck } from './surface.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { SKINS, resolveLook } from '../../battle/js/skins.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 71;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;
const mat = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const glow = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = false) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };

export function buildFrostView(scene, glade) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const ice = mat(0xA8DCF4, 0.15, { metalness: 0.2, emissive: 0x1A4A6A }), rock = weather(mat(0x6A7686), LOOKS.frosted), pine = weather(mat(0x2F5A55), { ...LOOKS.leaves, top: 0xC8DCF0, topAmount: 0.75 }), snow = mat(0xB8CADF);

    const ground = new THREE.PlaneGeometry(190, 190, 120, 120); ground.rotateX(-PI / 2); ground.translate(FROST.x, 0, FROST.z);
    const p = ground.attributes.position, colors = [], c = new THREE.Color(), white = new THREE.Color(0x93A8C4), shade = new THREE.Color(0x5E7496);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        p.setY(i, heightAt(x, z));
        c.copy(white).lerp(shade, 0.5 + 0.5 * Math.sin(x * 0.23) * Math.sin(z * 0.19 + x * 0.08));
        colors.push(c.r, c.g, c.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); ground.computeVertexNormals();
    g.add(mesh(ground, weather(mat(0xffffff, 0.85, { vertexColors: true }), LOOKS.snow)));
    const lake = mesh(new THREE.CircleGeometry(LAKE.r, 40), weather(mat(0x3E7AA8, 0.1, { metalness: 0.45 }), { scale: 9, vary: 0.35, grain: 0.1, bump: 0.02, patch: 0xA8C8E8, patchAmount: 0.6, crack: 0.5, crackScale: 1.1 }), LAKE.x, 0.07, LAKE.z); lake.rotation.x = -PI / 2; g.add(lake);

    const spike = (x, y, z, r, h, m) => { const o = mesh(new THREE.ConeGeometry(r, h, 6), m, x, y + h / 2, z, true); g.add(o); return o; };
    for (const s of ICICLES) {
        const y = heightAt(s.x, s.z);
        spike(s.x, y, s.z, s.r, s.h, ice);
        for (let k = 0; k < 3; k++) spike(s.x + Math.cos(k * 2.1) * s.r, y - 0.3, s.z + Math.sin(k * 2.1) * s.r, s.r * 0.45, s.h * 0.45, ice).rotation.z = Math.cos(k * 2.1) * -0.3;
    }
    for (let i = 0; i < 46; i++) {  // pines, and mountains beyond them
        const a = rnd() * PI * 2, r = FROST.radius + 2 + rnd() * 16, x = FROST.x + Math.cos(a) * r, z = FROST.z + Math.sin(a) * r, y = heightAt(x, z), h = 4 + rnd() * 4;
        spike(x, y, z, h * 0.3, h * 0.75, pine); spike(x, y + h * 0.35, z, h * 0.22, h * 0.65, pine); spike(x, y + h * 0.82, z, h * 0.09, h * 0.2, snow);
    }
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.3, x = FROST.x + Math.cos(a) * 100, z = Math.sin(a) * 100, h = 40 + rnd() * 30; spike(x, 0, z, 26, h, rock).castShadow = false; spike(x, h * 0.62, z, 26 * 0.38 * 1.04, h * 0.39, snow).castShadow = false; }

    merge(g);

    const seals = SEALS.map(q => {
        const o = new THREE.Group(); o.position.set(q.x, heightAt(q.x, q.z), q.z);
        const block = mesh(new THREE.OctahedronGeometry(1.2), mat(0xBFE8FF, 0.1, { metalness: 0.2, emissive: 0x2A6A9A, transparent: true, opacity: 0.85 }), 0, 1.5, 0, true);
        const puddle = mesh(new THREE.CircleGeometry(1.4, 20), mat(0x4A8AB0, 0.08, { metalness: 0.4 }), 0, 0.09, 0); puddle.rotation.x = -PI / 2;
        o.add(block, puddle); g.add(o);
        return { block, puddle, size: 1 };
    });

    const keeper = buildLumi({ element: 'ice', color: 0xD8ECFF, accent: 0x6AA0D0, glow: 0xBFEFFF }, resolveLook((SKINS.find(s => s.id === 'jumper') || SKINS[0]).id));
    keeper.root.position.set(NEVE.x, heightAt(NEVE.x, NEVE.z), NEVE.z); g.add(keeper.root); keeper.snap(PI);

    // snow that falls round wherever you are looking from
    const flakes = new THREE.BufferGeometry();
    flakes.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 500 * 3 }, (_, i) => (i % 3 === 1 ? rnd() * 24 : (rnd() - 0.5) * 60)), 3));
    const falling = new THREE.Points(flakes, new THREE.PointsMaterial({ color: 0xFFFFFF, map: speck(), size: 0.19, transparent: true, opacity: 0.85, depthWrite: false })); falling.frustumCulled = false; g.add(falling);

    // the aurora: three slow curtains high in the north
    const curtains = [0x5AFFC0, 0x6AC8FF, 0xB48CFF].map((colour, i) => {
        const geo = new THREE.PlaneGeometry(120, 16, 48, 1);
        const o = mesh(geo, glow(colour, { transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), FROST.x + (i - 1) * 25, 46 + i * 7, -90 - i * 8);
        g.add(o); return { o, at: geo.attributes.position, base: Array.from(geo.attributes.position.array) };
    });

    const ringShape = new THREE.TorusGeometry(5, 0.55, 10, 40), heart = new THREE.CircleGeometry(4.6, 40);
    const gate = (parent, q) => {
        const o = new THREE.Group(); o.position.set(q.x, q.y, q.z); o.rotation.y = q === FROST_GATES.out ? PI / 2 : 0;
        o.add(mesh(ringShape, mat(0x3A4450, 0.5, { emissive: 0x6AC8FF, emissiveIntensity: 0.65 })), mesh(heart, glow(0x9FDcFF, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })));
        parent.add(o);
    };
    gate(glade.group, FROST_GATES.out); gate(g, FROST_GATES.home);

    return {
        group: g,
        update(time, dt, sim, save, calm, camera) {
            g.visible = sim.region === 'frostfang';
            if (!g.visible) return;
            seals.forEach((s, i) => {
                const melted = !!(save.seals & (1 << i));
                s.size = melted ? Math.max(0, s.size - (calm ? 1 : dt / 1.2)) : 1;
                s.block.visible = s.size > 0; s.block.scale.setScalar(s.size); s.block.position.y = 0.3 + 1.2 * s.size;
                if (!calm && !melted) s.block.rotation.y += dt * 0.4;
                s.puddle.visible = melted;
            });
            keeper.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: Math.atan2(sim.lumi.x - NEVE.x, sim.lumi.z - NEVE.z), vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: false, react: null }, dt, time);
            falling.position.set(camera.position.x, Math.max(0, camera.position.y - 12), camera.position.z);
            if (!calm) {
                const a = flakes.attributes.position;
                for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (1.2 + (i % 4) * 0.3); if (y < 0) y += 24; a.setY(i, y); }
                a.needsUpdate = true;
                curtains.forEach(({ at, base }, k) => { for (let i = 0; i < at.count; i++) { const x = base[i * 3]; at.setZ(i, Math.sin(x * 0.08 + time * 0.3 + k) * 7); at.setY(i, base[i * 3 + 1] + Math.sin(x * 0.13 - time * 0.5 + k * 2) * 3); } at.needsUpdate = true; });
            }
        },
    };
}
