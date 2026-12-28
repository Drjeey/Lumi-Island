// What gives each land depth: ridges beyond its edge fading into the haze, soft pools of light under whatever
// glows, shafts of light through the trees, and dragons wheeling far off.
import { heightAt, EMBER, FROST, WILD, STORM, BEACONS, SANCT, LAVA, BRAZIERS, LANTERNS, BUDS, SEALS, ICICLES, GIANTS, TREE, NEST, DEN, ELDER } from './world.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 17;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;

// --- ridges ---------------------------------------------------------------------------------------------------
// each ring: distance, height, colour at the crest, how sharp, and a snow line (0 for none)
const RANGES = {
    glade: { at: { x: 0, z: 0 }, haze: 0x6E5E54, rings: [[190, 42, 0x3E3438, 1, 0], [250, 70, 0x57474A, 1.4, 0]] },
    emberfall: { at: EMBER, haze: 0x6A2E22, rings: [[170, 36, 0x1E1214, 2.2, 0], [240, 64, 0x3A1C1C, 1.8, 0]] },
    frostfang: { at: FROST, haze: 0x2E4668, rings: [[180, 58, 0x34466A, 2.4, 0.5], [250, 96, 0x4A5C86, 2, 0.45]] },
    wildlands: { at: WILD, haze: 0x4A6648, rings: [[175, 30, 0x1E3A28, 0.5, 0], [245, 58, 0x34544A, 0.8, 0]] },
    stormreach: { at: STORM, haze: 0x3A3660, rings: [[185, 34, 0x252240, 2.4, 0], [255, 60, 0x34305A, 1.8, 0]] },
    sanctuary: { at: SANCT, haze: 0x9A8684, rings: [[180, 30, 0x5A5A5A, 0.8, 0], [255, 56, 0x76707A, 1.2, 0.6]] },
};
function ridge(distance, height, colour, haze, sharp, snowLine) {
    const n = 220, position = [], colors = [], index = [], peak = [];
    const c = new THREE.Color(), crest = new THREE.Color(colour), foot = new THREE.Color(haze), snow = new THREE.Color(0xB8C8E4), phase = rnd() * 9;
    for (let i = 0; i <= n; i++) {
        const a = (i % n) / n * PI * 2;
        const broad = 0.5 + 0.3 * Math.sin(a * 5 + phase) + 0.2 * Math.sin(a * 11 + phase * 2), jag = Math.abs(Math.sin(a * 23 + phase)) * 0.16 + Math.abs(Math.sin(a * 53)) * 0.08;
        peak.push(height * (0.3 + 0.62 * Math.pow(Math.max(0, broad), sharp) + jag * Math.min(1.4, sharp)));
    }
    // three rows: foot (in the haze), snow line or shoulder, crest
    for (let i = 0; i <= n; i++) {
        const a = i / n * PI * 2, h = peak[i], line = height * (snowLine || 0.55);
        for (const [y, t] of [[-20, 0], [Math.min(h, line), 0.65], [h, 1]]) {
            position.push(Math.cos(a) * distance, y, Math.sin(a) * distance);
            c.copy(foot).lerp(crest, t);
            if (snowLine && t === 1 && h > line) c.lerp(snow, Math.min(1, (h - line) / (height * 0.2)));
            colors.push(c.r, c.g, c.b);
        }
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, b = a + 3; index.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setIndex(index);
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
    m.frustumCulled = false;
    return m;
}

// --- pools of light ------------------------------------------------------------------------------------------
function softPicture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
}

export function buildAtmosphere(scene) {
    const soft = softPicture(), flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-PI / 2);
    const lands = {};
    for (const [name, r] of Object.entries(RANGES)) {
        const g = new THREE.Group(); g.visible = false; scene.add(g); lands[name] = g;
        for (const [distance, height, colour, sharp, line] of r.rings) { const m = ridge(distance, height, colour, r.haze, sharp, line); m.position.set(r.at.x, 0, r.at.z); g.add(m); }
    }
    const pool = (land, x, z, size, color, strength, lift = 0.16) => {
        const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: soft, color, transparent: true, opacity: strength, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.position.set(x, heightAt(x, z) + lift, z); m.scale.set(size, 1, size); m.renderOrder = 1; lands[land].add(m);
        return { m, strength };
    };
    const lit = [];  // pools that only shine once something is done: [pool, test]
    for (const l of LAVA) lit.push([pool('emberfall', l.x, l.z, l.r * 4.6, 0xFF5A14, 0.55), null]);
    BRAZIERS.forEach((b, i) => lit.push([pool('emberfall', b.x, b.z, b.high ? 20 : 11, 0xFF8A2A, 0.6), s => s.kindled & (1 << i)]));
    lit.push([pool('emberfall', ELDER.x, ELDER.z, 17, 0xFFB04A, 0.3, 1.1), s => s.elder]);
    LANTERNS.forEach((q, i) => lit.push([pool('glade', q.x, q.z, 7, 0xFFC257, 0.5), s => s.lanterns & (1 << i)]));
    lit.push([pool('glade', TREE.x, TREE.z + 2, 17, 0xC98A2A, 0.22, 0.5), null]);
    lit.push([pool('glade', NEST.x, NEST.z, 4.5, 0xFFB060, 0.3), null]);
    SEALS.forEach((q, i) => lit.push([pool('frostfang', q.x, q.z, 7, 0x58C8FF, 0.4), s => !(s.seals & (1 << i))]));
    for (const q of ICICLES) lit.push([pool('frostfang', q.x, q.z, q.r * 5, 0x3A8AE0, 0.25), null]);
    BUDS.forEach((q, i) => lit.push([pool('wildlands', q.x, q.z, 7, 0xFF8AC0, 0.35), s => s.blooms & (1 << i)]));

    BEACONS.forEach((q, i) => lit.push([pool('stormreach', q.x, q.z, 10, 0xFFE060, 0.45), s => s.beacons & (1 << i)]));

    // shafts of low light slanting through the leaves
    const fade = document.createElement('canvas'); fade.width = 64; fade.height = 128;
    const fx = fade.getContext('2d'), down = fx.createLinearGradient(0, 0, 0, 128);
    down.addColorStop(0, 'rgba(255,255,255,0)'); down.addColorStop(0.35, 'rgba(255,255,255,1)'); down.addColorStop(1, 'rgba(255,255,255,0)');
    fx.fillStyle = down; fx.fillRect(0, 0, 64, 128); fx.globalCompositeOperation = 'destination-in';
    const across = fx.createLinearGradient(0, 0, 64, 0);
    across.addColorStop(0, 'rgba(255,255,255,0)'); across.addColorStop(0.5, 'rgba(255,255,255,1)'); across.addColorStop(1, 'rgba(255,255,255,0)');
    fx.fillStyle = across; fx.fillRect(0, 0, 64, 128);
    const beam = new THREE.CanvasTexture(fade), shafts = [];
    const shaft = (land, x, z, wide, tall, color, strength) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map: beam, color, transparent: true, opacity: strength, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        m.position.set(x, heightAt(x, z) + tall * 0.42, z); m.rotation.z = 0.42; lands[land].add(m); shafts.push({ m, strength, phase: rnd() * 6 });
    };
    for (let i = 0; i < 9; i++) { const g = GIANTS[i % GIANTS.length]; shaft('wildlands', g.x * 1 - (g.x - WILD.x) * (0.3 + rnd() * 0.25), g.z * 0.6 + (rnd() - 0.5) * 10, 3 + rnd() * 4, 24, 0xFFE9A0, 0.11); }
    for (let i = 0; i < 4; i++) shaft('glade', TREE.x - 6 + i * 4, TREE.z + 4 + rnd() * 3, 2 + rnd() * 2, 18, 0xFFB45C, 0.08);
    shaft('glade', DEN.x, DEN.z, 4, 16, 0xFFC870, 0.1);

    // dragons far off, wheeling: two wings and a body, dark against the sky
    const shape = pts => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); return g; };
    const trunk = shape([[0, 0, 2.6], [0.28, 0, 0.2], [-0.28, 0, 0.2], [0.28, 0, 0.2], [0, 0, -3.4], [-0.28, 0, 0.2], [0, 0, 2.6], [0.5, 0, 3], [0, 0, 3.4]]);
    const half = s => shape([[0, 0, 0.6], [s * 1.9, 0, 1.1], [s * 1.5, 0, -0.9], [s * 1.9, 0, 1.1], [s * 4.6, 0, -0.1], [s * 3, 0, -0.5], [s * 1.9, 0, 1.1], [s * 3, 0, -0.5], [s * 1.5, 0, -0.9], [0, 0, 0.6], [s * 1.5, 0, -0.9], [0, 0, -0.8]]);
    const far = { glade: [{ x: 0, z: 0 }, 0x241C20, 3], emberfall: [EMBER, 0x1A0C0C, 3], frostfang: [FROST, 0x26344E, 2], wildlands: [WILD, 0x14261C, 2], sanctuary: [SANCT, 0x3A3440, 2], stormreach: [STORM, 0x1E1A36, 3] };
    const flyers = [];
    for (const [land, [at, color, count]] of Object.entries(far)) for (let i = 0; i < count; i++) {
        const ink = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), o = new THREE.Group(), wings = [-1, 1].map(s => { const w = new THREE.Mesh(half(s), ink); o.add(w); return { w, s }; });
        o.add(new THREE.Mesh(trunk, ink)); o.scale.setScalar(0.8 + rnd() * 0.9); lands[land].add(o);
        flyers.push({ land, at, o, wings, r: 55 + rnd() * 45, y: 30 + rnd() * 22, pace: (0.05 + rnd() * 0.05) * (rnd() < 0.5 ? -1 : 1), phase: rnd() * 9 });
    }

    return {
        update(time, sim, save, calm) {
            const here = sim.region;
            for (const name in lands) lands[name].visible = name === here;
            for (const [p, when] of lit) { p.m.visible = !when || !!when(save); if (!calm) p.m.material.opacity = p.strength * (0.88 + 0.12 * Math.sin(time * 2.3 + p.m.position.x)); }
            if (!calm) for (const s of shafts) s.m.material.opacity = s.strength * (0.7 + 0.3 * Math.sin(time * 0.35 + s.phase));
            for (const f of flyers) {
                if (f.land !== here) continue;
                const a = f.phase + time * f.pace * (calm ? 0.4 : 1);
                f.o.position.set(f.at.x + Math.cos(a) * f.r, f.y + Math.sin(a * 2.3 + f.phase) * 4, f.at.z + Math.sin(a) * f.r);
                f.o.rotation.set(0, Math.atan2(-Math.sin(a) * f.pace, Math.cos(a) * f.pace), -Math.sign(f.pace) * -0.3, 'YXZ');
                // a few beats, then a long glide
                const beat = Math.sin(time * 0.33 + f.phase) > 0.2 && !calm ? Math.sin(time * 3.4 + f.phase) * 0.55 : 0.12;
                for (const { w, s } of f.wings) w.rotation.z = s * beat;
            }
        },
    };
}
