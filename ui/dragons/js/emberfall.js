// Emberfall: black stone, lava, a smoking mountain, three braziers, Ashka who keeps them, and the Elder.
// Also the two great rings that lead between the lands, and the change of sky when you pass through one.
import { heightAt, EMBER, KEEPER, BRAZIERS, ELDER, LAVA, SPIRES, VENTS, GATES } from './world.js';
import { buildDragon } from './dragon.js';
import { weather, LOOKS } from './surface.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { SKINS, resolveLook } from '../../battle/js/skins.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 91;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;
const mat = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const glowing = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = false) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };

function lavaTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#E2570F'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${rnd() < 0.55 ? '60,10,4' : '255,205,80'},${0.35 + rnd() * 0.5})`; x.beginPath(); x.ellipse(rnd() * 128, rnd() * 128, 3 + rnd() * 16, 2 + rnd() * 8, rnd() * PI, 0, PI * 2); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
}

export function buildEmberfall(scene, glade, species) {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const stone = weather(mat(0x3A3234, 0.75), LOOKS.charred), glass = weather(mat(0x241E2A, 0.3, { metalness: 0.4 }), { ...LOOKS.charred, glow: 0x000000, gloss: 0.15, strata: 1 });

    // ground: black basalt, rust where it is hot
    const ground = new THREE.PlaneGeometry(190, 190, 120, 120); ground.rotateX(-PI / 2); ground.translate(EMBER.x, 0, EMBER.z);
    const p = ground.attributes.position, colors = [], c = new THREE.Color(), dark = new THREE.Color(0x2A2225), ash = new THREE.Color(0x4A3D3A), hot = new THREE.Color(0x7A2E14);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        p.setY(i, heightAt(x, z));
        c.copy(dark).lerp(ash, 0.5 + 0.5 * Math.sin(x * 0.29) * Math.sin(z * 0.23 + x * 0.1));
        for (const l of LAVA) c.lerp(hot, Math.max(0, 1 - Math.abs(Math.hypot(x - l.x, z - l.z) - l.r) / 2.5));
        colors.push(c.r, c.g, c.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    ground.computeVertexNormals();
    g.add(mesh(ground, weather(mat(0xffffff, 0.9, { vertexColors: true }), LOOKS.basalt)));

    const lava = lavaTexture(), molten = glowing(0xffffff, { map: lava });
    for (const l of LAVA) { const o = mesh(new THREE.CircleGeometry(l.r, 36), molten, l.x, heightAt(l.x, l.z) + 0.12, l.z); o.rotation.x = -PI / 2; g.add(o); }
    for (const s of SPIRES) {
        const y = heightAt(s.x, s.z);
        g.add(mesh(new THREE.ConeGeometry(s.r * 1.15, s.h, 6), glass, s.x, y + s.h / 2, s.z, true));
        for (let k = 0; k < 3; k++) { const o = mesh(new THREE.ConeGeometry(s.r * 0.5, s.h * 0.5, 5), glass, s.x + Math.cos(k * 2.2) * s.r, y + s.h * 0.2, s.z + Math.sin(k * 2.2) * s.r, true); o.rotation.z = Math.cos(k * 2.2) * -0.3; g.add(o); }
    }
    for (let i = 0; i < 90; i++) {  // loose rock, and a jagged rim
        const a = rnd() * PI * 2, rim = i < 50, r = rim ? EMBER.radius + 6 + rnd() * 24 : 6 + rnd() * 30, x = EMBER.x + Math.cos(a) * r, z = EMBER.z + Math.sin(a) * r;
        const size = rim ? 2 + rnd() * 5 : 0.25 + rnd() * 0.6, o = mesh(new THREE.DodecahedronGeometry(size, 0), stone, x, heightAt(x, z), z, !rim);
        o.scale.y = rim ? 1.6 : 0.6; o.rotation.set(rnd(), rnd() * 6, rnd() * 0.4); g.add(o);
    }
    // the mountain, far to the north
    g.add(mesh(new THREE.CylinderGeometry(9, 62, 58, 24, 1, true), weather(mat(0x2E2024, 1, { side: THREE.DoubleSide }), { ...LOOKS.basalt, scale: 30, bump: 0.2 }), EMBER.x, 24, -128));
    const crater = mesh(new THREE.CircleGeometry(9, 24), glowing(0xFF7A22, { fog: false }), EMBER.x, 52, -128); crater.rotation.x = -PI / 2; g.add(crater);
    for (let k = 0; k < 3; k++) { const run = mesh(new THREE.PlaneGeometry(1.6, 56), glowing(0xFF6418, { fog: false }), EMBER.x + (k - 1) * 9, 27, -128 + 33 - Math.abs(k - 1) * 3); run.rotation.set(-0.74, 0, (k - 1) * 0.12); g.add(run); }
    const smoke = Array.from({ length: 9 }, (_, i) => { const o = mesh(new THREE.SphereGeometry(4 + i * 0.8, 10, 8), glowing(0x2F282B, { transparent: true, opacity: 0.55 - i * 0.04, depthWrite: false }), EMBER.x, 56, -128); g.add(o); return o; });

    // braziers
    const flames = BRAZIERS.map(b => {
        const base = heightAt(b.x, b.z), top = b.y;
        g.add(mesh(new THREE.CylinderGeometry(b.high ? b.r * 0.75 : 0.45, b.high ? b.r : 0.7, top - 0.5, 8), stone, b.x, base + (top - 0.5) / 2, b.z, true));
        g.add(mesh(new THREE.CylinderGeometry(1.1, 0.55, 0.7, 10, 1, true), mat(0x5A4638, 0.5, { metalness: 0.5, side: THREE.DoubleSide }), b.x, base + top - 0.2, b.z, true));
        const fire = new THREE.Group(); fire.position.set(b.x, base + top, b.z);
        [[0, 0.9, 0.8, 0xFF7A1E], [0.25, 0.6, 0.5, 0xFFC24A], [-0.3, 0.5, 0.45, 0xFF5212]].forEach(([x, h, r, col]) => fire.add(mesh(new THREE.ConeGeometry(r, h * 2.2, 8), glowing(col, { transparent: true, opacity: 0.85 }), x, h, x * 0.6)));
        g.add(fire);
        return fire;
    });

    // steam vents, with soft round puffs
    const dot = document.createElement('canvas'); dot.width = dot.height = 32;
    const dc = dot.getContext('2d'), soft = dc.createRadialGradient(16, 16, 1, 16, 16, 16);
    soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(1, 'rgba(255,255,255,0)'); dc.fillStyle = soft; dc.fillRect(0, 0, 32, 32);
    const puff = new THREE.CanvasTexture(dot);
    const vents = VENTS.map(v => {
        const y = heightAt(v.x, v.z), o = mesh(new THREE.RingGeometry(0.6, v.r, 24), glowing(0xFFB070, { transparent: true, opacity: 0.35, side: THREE.DoubleSide }), v.x, y + 0.1, v.z); o.rotation.x = -PI / 2; g.add(o);
        const geo = new THREE.BufferGeometry(), at = Array.from({ length: 90 * 3 }, (_, i) => (i % 3 === 1 ? rnd() * 30 : (rnd() - 0.5) * v.r * 1.6));
        geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
        const steam = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xF2D5C0, map: puff, size: 1.2, transparent: true, opacity: 0.45, depthWrite: false }));
        steam.position.set(v.x, y, v.z); steam.frustumCulled = false; g.add(steam);
        return geo.attributes.position;
    });

    // ember newts, who do not like to be stared at
    const newts = Array.from({ length: 7 }, () => {
        const o = new THREE.Group(), skin = mat(0x4A1A0E, 0.5, { emissive: 0xFF5A14, emissiveIntensity: 0.55 });
        const body = mesh(new THREE.SphereGeometry(0.16, 8, 6), skin); body.scale.set(0.8, 0.6, 2); const head = mesh(new THREE.SphereGeometry(0.12, 8, 6), skin, 0, 0.03, 0.36); const tail = mesh(new THREE.ConeGeometry(0.08, 0.5, 6), skin, 0, 0, -0.52); tail.rotation.x = -PI / 2;
        o.add(body, head, tail); g.add(o);
        const x = EMBER.x + (rnd() - 0.5) * 40, z = EMBER.z + 4 + rnd() * 26;
        return { o, home: { x, z }, x, z, a: rnd() * 6, flee: 0 };
    });

    // Ashka, who keeps the braziers
    const keeper = buildLumi({ element: 'nature', color: 0xC9B8A8, accent: 0x8A6A4A, glow: 0xFFD9A0 }, resolveLook((SKINS[2] || SKINS[0]).id));
    keeper.root.position.set(KEEPER.x, heightAt(KEEPER.x, KEEPER.z), KEEPER.z); g.add(keeper.root); keeper.snap(PI);
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 8), mat(0x4A3726), KEEPER.x + 1.1, heightAt(KEEPER.x, KEEPER.z) + 1.3, KEEPER.z, true), mesh(new THREE.IcosahedronGeometry(0.22, 1), glowing(0xFFB347), KEEPER.x + 1.1, heightAt(KEEPER.x, KEEPER.z) + 2.75, KEEPER.z));

    // the Elder, asleep on its rock. Built the first time you arrive
    const ey = heightAt(ELDER.x, ELDER.z);
    g.add(mesh(new THREE.CylinderGeometry(6, 7.5, 1.2, 14), stone, ELDER.x, ey + 0.4, ELDER.z, true));
    let elder = null, woke = 0;

    // the rings between the lands
    const ringShape = new THREE.TorusGeometry(5, 0.55, 10, 40), heart = new THREE.CircleGeometry(4.6, 40);
    const gate = (parent, q, colour) => {
        const o = new THREE.Group(); o.position.set(q.x, q.y, q.z);
        o.add(mesh(ringShape, mat(0x3A302C, 0.5, { emissive: colour, emissiveIntensity: 0.55 })), mesh(heart, glowing(colour, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })));
        parent.add(o); return o;
    };
    const rings = [gate(glade.group, GATES.glade, 0xFF7A22), gate(g, GATES.emberfall, 0x6FD6B0)];

    let region = 'glade';
    function enter(next) {
        region = next;
        const hot = next === 'emberfall';
        const calmHome = next === 'sanctuary';
        if (next === 'frostfang') {
            g.visible = false; glade.group.visible = false;
            scene.fog.color.setHex(0x2E4668); scene.fog.near = 30; scene.fog.far = 180;
            glade.hemi.color.setHex(0x8AA4D0); glade.hemi.groundColor.setHex(0x283450); glade.sunLight.color.setHex(0xA8C4F0);
            glade.dome.material.uniforms.heat.value = 0; glade.dome.material.uniforms.frost.value = 1;
            return;
        }
        glade.dome.material.uniforms.frost.value = 0; glade.dome.material.uniforms.wild.value = 0; glade.dome.material.uniforms.storm.value = 0;
        if (next === 'stormreach') {
            g.visible = false; glade.group.visible = false;
            scene.fog.color.setHex(0x3A3660); scene.fog.near = 40; scene.fog.far = 200;
            glade.hemi.color.setHex(0xA8A0E0); glade.hemi.groundColor.setHex(0x2A2448); glade.sunLight.color.setHex(0xD0C8FF);
            glade.dome.material.uniforms.heat.value = 0; glade.dome.material.uniforms.storm.value = 1;
            return;
        }
        if (next === 'wildlands') {
            g.visible = false; glade.group.visible = false;
            scene.fog.color.setHex(0x4A6648); scene.fog.near = 28; scene.fog.far = 165;
            glade.hemi.color.setHex(0xC8E0A8); glade.hemi.groundColor.setHex(0x2A3A20); glade.sunLight.color.setHex(0xFFE6B0);
            glade.dome.material.uniforms.heat.value = 0; glade.dome.material.uniforms.wild.value = 1;
            return;
        }
        g.visible = hot; glade.group.visible = next === 'glade';
        scene.fog.color.setHex(hot ? 0x4A2520 : calmHome ? 0x9A8684 : 0x645C5A); scene.fog.near = hot ? 28 : calmHome ? 34 : 22; scene.fog.far = hot ? 165 : calmHome ? 175 : 140;
        glade.hemi.color.setHex(hot ? 0xB0705C : calmHome ? 0xD8D0E0 : 0x9AA0B0); glade.hemi.groundColor.setHex(hot ? 0x3A1508 : calmHome ? 0x55503C : 0x2A2A28);
        glade.sunLight.color.setHex(hot ? 0xFF7A3A : calmHome ? 0xFFD29A : 0xFFAE55);
        glade.dome.material.uniforms.heat.value = hot ? 1 : 0;
    }

    return {
        group: g,
        update(time, dt, sim, save, calm, camera) {
            if (sim.region !== region) enter(sim.region);
            glade.dome.position.copy(camera.position);
            rings.forEach((o, i) => { o.children[1].scale.setScalar(1 + (calm ? 0 : 0.05 * Math.sin(time * 2 + i))); });
            if (region !== 'emberfall') return;
            if (!elder) {
                elder = buildDragon({ ...species, body: { wing: 1.05 }, colors: { ...species.colors, back: 0x231A20, side: 0x46303A, belly: 0x9A7440, membrane: 0x5A1E28, horn: 0xC9A24A, eye: 0xFFD24A } });
                elder.root.scale.setScalar(2.1); elder.root.position.set(ELDER.x, ey + 1, ELDER.z); g.add(elder.root);
                woke = save.elder ? 99 : 0;
            }
            woke = save.elder ? woke + dt : 0;
            const act = !save.elder ? 'sleep' : woke < 3 ? 'greet' : 'sit';
            const look = save.elder && sim.lumi.z < EMBER.z + 30 ? { x: sim.lumi.x, y: sim.lumi.y + 1, z: sim.lumi.z } : null;
            elder.animate({ act, t: act === 'greet' ? woke : time % 100, mood: save.elder ? 'calm' : 'sleepy', speed: 0, turn: 0, look: look && new THREE.Vector3(look.x, look.y, look.z), calm }, dt, time);
            keeper.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: Math.atan2(sim.lumi.x - KEEPER.x, sim.lumi.z - KEEPER.z), vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: save.elder && woke < 5, react: null }, dt, time);
            lava.offset.x = (lava.offset.x + dt * 0.02) % 1; lava.offset.y = (lava.offset.y + dt * 0.035) % 1;
            flames.forEach((f, i) => { f.visible = !!(save.kindled & (1 << i)); if (f.visible && !calm) f.children.forEach((c, k) => c.scale.set(1, 0.85 + 0.3 * Math.abs(Math.sin(time * 7 + k * 2 + i)), 1)); });
            smoke.forEach((o, i) => { const u = ((time * 0.03 + i / smoke.length) % 1); o.position.set(EMBER.x + u * u * 30, 54 + u * 44, -128); o.scale.setScalar(0.5 + u); });
            vents.forEach(a => { if (calm) return; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + dt * (7 + (i % 5)); if (y > 30) y = 0; a.setY(i, y); } a.needsUpdate = true; });
            for (const n of newts) {
                const near = Math.hypot(n.x - sim.lumi.x, n.z - sim.lumi.z) < 3.5 && !sim.riding;
                if (near) { n.a = Math.atan2(n.x - sim.lumi.x, n.z - sim.lumi.z); n.flee = 1.4; }
                else if ((n.flee -= dt) <= 0 && Math.hypot(n.x - n.home.x, n.z - n.home.z) > 3) n.a = Math.atan2(n.home.x - n.x, n.home.z - n.z);
                const pace = n.flee > 0 ? 5 : Math.sin(time * 0.7 + n.home.x) > 0.4 ? 0.8 : 0;
                n.x += Math.sin(n.a) * pace * dt; n.z += Math.cos(n.a) * pace * dt; if (!pace) n.a += Math.sin(time + n.home.z) * dt;
                n.o.position.set(n.x, heightAt(n.x, n.z) + 0.12, n.z); n.o.rotation.y = n.a + Math.sin(time * 14) * 0.12 * (pace > 0 ? 1 : 0);
            }
        },
    };
}
