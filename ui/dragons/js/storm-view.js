// Stormreach: bare rock above the clouds, rain, far lightning, three beacon rings on stacks of rock and Gale
// who tends them. Also the violet rings that lead there and back.
import { heightAt, STORM, GALE, BEACONS, CRAGS, STORM_GATES } from './world.js';
import { merge } from './sanctuary-view.js';
import { weather, LOOKS } from './surface.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { SKINS, resolveLook } from '../../battle/js/skins.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 211;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;
const mat = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true, ...more });
const glow = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = false) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };

export function buildStormView(scene, glade) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const rock = weather(mat(0x5A546E), LOOKS.rock), dark = weather(mat(0x3A3452), LOOKS.charred);

    const ground = new THREE.PlaneGeometry(120, 120, 90, 90); ground.rotateX(-PI / 2); ground.translate(STORM.x, 0, STORM.z);
    const p = ground.attributes.position, colors = [], c = new THREE.Color(), pale = new THREE.Color(0x6A6486), deep = new THREE.Color(0x35304E);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        p.setY(i, heightAt(x, z));
        c.copy(pale).lerp(deep, 0.5 + 0.5 * Math.sin(x * 0.31) * Math.sin(z * 0.26 + x * 0.11));
        colors.push(c.r, c.g, c.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); ground.computeVertexNormals();
    g.add(mesh(ground, weather(mat(0xffffff, 0.75, { vertexColors: true }), { ...LOOKS.basalt, glow: 0x000000, crack: 0.45, bump: 0.18 })));

    const stack = (x, z, r, h) => { const y = heightAt(x, z) - 1; g.add(mesh(new THREE.CylinderGeometry(r * 0.6, r * 1.15, h + 1, 7), rock, x, y + (h + 1) / 2, z, true)); g.add(mesh(new THREE.DodecahedronGeometry(r * 0.85), dark, x, y + h + 1, z, true)); };
    for (const s of [...CRAGS, ...BEACONS]) stack(s.x, s.z, s.r, s.h);
    for (let i = 0; i < 16; i++) {  // other rocks adrift, further out
        const a = i / 16 * PI * 2 + rnd() * 0.3, r = 62 + rnd() * 30, x = STORM.x + Math.cos(a) * r, z = STORM.z + Math.sin(a) * r, s = 3 + rnd() * 6, y = rnd() * 16 - 4;
        const top = mesh(new THREE.DodecahedronGeometry(s), rock, x, y, z); top.scale.y = 0.5; const under = mesh(new THREE.ConeGeometry(s * 0.8, s * 2, 6), dark, x, y - s * 1.2, z); under.rotation.x = PI; g.add(top, under);
    }
    merge(g);

    const cloudMat = glow(0x6A6890, { transparent: true, opacity: 0.55, depthWrite: false }), puff = new THREE.IcosahedronGeometry(9, 1);
    const clouds = new THREE.Group(); g.add(clouds);
    for (let i = 0; i < 46; i++) { const a = rnd() * PI * 2, r = 42 + rnd() * 50, o = new THREE.Mesh(puff, cloudMat); o.position.set(Math.cos(a) * r, -15 - rnd() * 8, Math.sin(a) * r); o.scale.set(1 + rnd(), 0.45, 1 + rnd()); clouds.add(o); }
    clouds.position.x = STORM.x;

    const ringShape = new THREE.TorusGeometry(4.2, 0.4, 10, 36), heart = new THREE.CircleGeometry(3.8, 36);
    const beacons = BEACONS.map(b => {
        const o = new THREE.Group(); o.position.set(b.x, b.y, b.z); o.rotation.y = Math.atan2(STORM.x - b.x, STORM.z + 36 - b.z);
        const ring = mesh(ringShape, mat(0x3A3650, 0.4, { emissive: 0x2A2450 })), light = mesh(heart, glow(0xFFE860, { transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
        const beam = mesh(new THREE.CylinderGeometry(0.12, 0.3, 50, 8, 1, true), glow(0xFFF09A, { transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, fog: false }), 0, 36, 0);
        o.add(ring, light, beam); g.add(o);
        return { ring, light, beam, lit: null };
    });

    const keeper = buildLumi({ element: 'volt', color: 0xF0E8FF, accent: 0x7A60C0, glow: 0xFFE860 }, resolveLook((SKINS.find(s => s.id === 'star') || SKINS[0]).id));
    keeper.root.position.set(GALE.x, heightAt(GALE.x, GALE.z), GALE.z); g.add(keeper.root); keeper.snap(PI);

    const drops = new THREE.BufferGeometry(), at = Array.from({ length: 420 * 6 }, () => 0);
    for (let i = 0; i < 420; i++) { const x = (rnd() - 0.5) * 60, y = rnd() * 26, z = (rnd() - 0.5) * 60; at.splice(i * 6, 6, x, y, z, x + 0.08, y + 0.8, z); }
    drops.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    const rain = new THREE.LineSegments(drops, new THREE.LineBasicMaterial({ color: 0xA8C0F0, transparent: true, opacity: 0.45, depthWrite: false })); rain.frustumCulled = false; g.add(rain);

    // far-off lightning: a soft branch in the distance now and then, never a full-screen flash
    const bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 9 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: 0xE8E0FF, transparent: true, fog: false }));
    bolt.frustumCulled = false; bolt.visible = false; g.add(bolt);
    let wait = 4, left = 0;
    function strike() {
        const a = rnd() * PI * 2, x = STORM.x + Math.cos(a) * 110, z = Math.sin(a) * 110, pts = bolt.geometry.attributes.position;
        for (let i = 0; i < pts.count; i++) pts.setXYZ(i, x + (rnd() - 0.5) * 9, 70 - i * 8, z + (rnd() - 0.5) * 9);
        pts.needsUpdate = true; left = 0.35; wait = 5 + rnd() * 7;
    }

    return {
        group: g,
        update(time, dt, sim, save, calm, camera) {
            g.visible = sim.region === 'stormreach';
            if (!g.visible) return;
            beacons.forEach((b, i) => {
                const lit = !!(save.beacons & (1 << i));
                if (lit !== b.lit) { b.lit = lit; b.ring.material.emissive.setHex(lit ? 0xE8C830 : 0x2A2450); b.light.visible = b.beam.visible = lit; }
            });
            keeper.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: Math.atan2(sim.lumi.x - GALE.x, sim.lumi.z - GALE.z), vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: false, react: null }, dt, time);
            rain.position.set(camera.position.x, camera.position.y - 14, camera.position.z);
            if (calm) { rain.visible = bolt.visible = false; return; }
            rain.visible = true;
            const r = drops.attributes.position;
            for (let i = 0; i < r.count; i += 2) { let y = r.getY(i) - dt * 22; if (y < 0) y += 26; r.setY(i, y); r.setY(i + 1, y + 0.8); }
            r.needsUpdate = true;
            clouds.rotation.y += dt * 0.012;
            if ((wait -= dt) <= 0) strike();
            left -= dt; bolt.visible = left > 0; bolt.material.opacity = Math.max(0, left / 0.35);
        },
    };
}
