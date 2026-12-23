// The Ember Colosseum's scenery. Its solid parts use the same numbers as the Jolt bodies (data.js).
import { ARENA } from './data.js';

const THREE = window.THREE;
const PI = Math.PI;

function canvasTexture(size, draw, repeat = 1) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 4;
    return t;
}
// A repeatable random, so the arena looks the same every time
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const speckle = (base, shades, count, size) => (x, s) => {
    x.fillStyle = base; x.fillRect(0, 0, s, s);
    for (let i = 0; i < count; i++) { x.fillStyle = shades[i % shades.length]; x.beginPath(); x.ellipse(rnd() * s, rnd() * s, rnd() * size + 1, rnd() * size * 0.6 + 1, rnd() * PI, 0, 7); x.fill(); }
};

export function buildArena(scene) {
    seed = 11;
    const sky = document.createElement('canvas');
    sky.width = 4; sky.height = 256;
    const sx = sky.getContext('2d'), grad = sx.createLinearGradient(0, 0, 0, 256);
    [[0, '#241A4A'], [0.45, '#6B3566'], [0.72, '#D8695C'], [0.86, '#FFB07A'], [1, '#FFD7A0']].forEach(([a, c]) => grad.addColorStop(a, c));
    sx.fillStyle = grad; sx.fillRect(0, 0, 4, 256);
    scene.background = new THREE.CanvasTexture(sky);
    scene.fog = new THREE.Fog(0x8A4566, 38, 120);

    const hemi = new THREE.HemisphereLight(0xB8A8F0, 0xB04A28, 0.55);
    const sun = new THREE.DirectionalLight(0xFFE2C0, 0.72);
    sun.position.set(-9, 18, 11);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, far: 60 });
    sun.shadow.bias = -0.0015;
    const rim = new THREE.DirectionalLight(0xFF8A5C, 0.45);
    rim.position.set(6, 4, -12);
    scene.add(hemi, sun, rim);

    const stoneTex = canvasTexture(256, (x, s) => {
        speckle('#8D7580', ['#98808A', '#7F6874', '#948080'], 900, 5)(x, s);
        x.strokeStyle = 'rgba(70,45,60,.45)'; x.lineWidth = 3;
        for (let y = 0; y <= s; y += 64) { x.beginPath(); x.moveTo(0, y); x.lineTo(s, y); x.stroke(); for (let k = (y / 64 % 2) * 48; k <= s; k += 96) { x.beginPath(); x.moveTo(k, y); x.lineTo(k, y + 64); x.stroke(); } }
    }, 4);
    const rockTex = canvasTexture(128, speckle('#6E4F5C', ['#7C5B66', '#5E4250', '#8A6468'], 500, 6), 3);
    const woodTex = canvasTexture(128, (x, s) => { x.fillStyle = '#C98F63'; x.fillRect(0, 0, s, s); x.strokeStyle = '#96613F'; x.lineWidth = 6; x.strokeRect(3, 3, s - 6, s - 6); x.lineWidth = 3; [32, 64, 96].forEach(y => { x.beginPath(); x.moveTo(0, y); x.lineTo(s, y); x.stroke(); }); });
    const stone = new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneTex, bumpScale: 0.04, roughness: 0.9 });
    const rock = new THREE.MeshStandardMaterial({ map: rockTex, bumpMap: rockTex, bumpScale: 0.12, roughness: 0.95, flatShading: true });
    const metal = new THREE.MeshStandardMaterial({ color: 0x8E7FA8, roughness: 0.35, metalness: 0.55 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xFFC27A, roughness: 0.4, metalness: 0.3, emissive: 0x7A3A10, emissiveIntensity: 0.5 });

    const add = (geo, material, x, y, z, cast = true) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; scene.add(o); return o; };
    const R = ARENA.radius;
    add(new THREE.CylinderGeometry(R, R, 2, 64), [rock, stone, rock], 0, -1, 0, false);
    const ring = (r, w, y, material) => { const o = add(new THREE.RingGeometry(r - w, r, 72), material, 0, y, 0, false); o.rotation.x = -PI / 2; return o; };
    ring(R - 0.15, 0.35, 0.012, trim);
    ring(4.2, 0.14, 0.012, trim);
    add(new THREE.CylinderGeometry(R * 0.93, R * 0.25, 7, 18, 3, true), rock, 0, -5.4, 0, false);

    const ledges = ARENA.ledges.map(l => {
        const top = metal.clone(), edge = trim.clone();
        add(new THREE.BoxGeometry(l.hx * 2, l.hy * 2, l.hz * 2), top, l.x, l.y, l.z);
        add(new THREE.BoxGeometry(l.hx * 2 + 0.1, 0.08, l.hz * 2 + 0.1), edge, l.x, l.y - l.hy, l.z);
        top.transparent = edge.transparent = true;
        return { x: l.x, z: l.z, r: l.hz, materials: [top, edge] };
    });
    // Pillars turn see-through when they stand between the camera and the fight, so each has its own materials
    const pillars = ARENA.pillars.map(p => {
        const body = rock.clone(), cap = trim.clone();
        add(new THREE.CylinderGeometry(p.r, p.r, p.h, 10), body, p.x, p.h / 2, p.z);
        add(new THREE.CylinderGeometry(p.r * 1.12, p.r * 1.12, 0.22, 10), cap, p.x, p.h - 0.11, p.z);
        body.transparent = cap.transparent = true;
        return { ...p, materials: [body, cap] };
    });
    const m = ARENA.mover;
    const mover = add(new THREE.BoxGeometry(m.hx * 2, m.hy * 2, m.hz * 2), metal, m.x, m.y, m.z);
    mover.add(new THREE.Mesh(new THREE.BoxGeometry(m.hx * 2 + 0.1, 0.07, m.hz * 2 + 0.1), trim));

    const crateMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });
    const crates = ARENA.crates.map(c => add(new THREE.BoxGeometry(1.1, 1.1, 1.1), crateMat, c.x, 0.55, c.z));

    const pad = add(new THREE.CylinderGeometry(ARENA.pad.r, ARENA.pad.r, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0x7FE9E2, emissive: 0x2FB8C0, emissiveIntensity: 0.8 }), ARENA.pad.x, 0.04, ARENA.pad.z, false);
    const padRing = add(new THREE.TorusGeometry(0.6, 0.05, 6, 30), new THREE.MeshBasicMaterial({ color: 0xE8FFFD }), ARENA.pad.x, 0.2, ARENA.pad.z, false);
    padRing.rotation.x = PI / 2;

    // Lava, far below
    const lavaTex = canvasTexture(256, (x, s) => {
        speckle('#D9421C', ['#FF8A2A', '#FFB648', '#A82A18', '#FF6A1E'], 420, 16)(x, s);
        speckle.call(null, 'rgba(0,0,0,0)', ['rgba(60,16,20,.75)'], 70, 18)(x, s);
    }, 9);
    const lava = add(new THREE.PlaneGeometry(260, 260), new THREE.MeshBasicMaterial({ map: lavaTex }), 0, ARENA.lavaY - 1.4, 0, false);
    lava.rotation.x = -PI / 2;

    // Cliffs and torches around the edge of the world
    for (let i = 0; i < 26; i++) {
        const a = i / 26 * PI * 2, r = 32 + rnd() * 16, h = 8 + rnd() * 16;
        const spire = add(new THREE.ConeGeometry(3 + rnd() * 3.5, h, 6), rock, Math.cos(a) * r, ARENA.lavaY - 2 + h / 2, Math.sin(a) * r, false);
        spire.rotation.y = rnd() * PI;
    }
    const flames = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xFFC14D });
    for (let i = 0; i < 8; i++) {
        const a = i / 8 * PI * 2 + PI / 8, x = Math.cos(a) * (R - 0.7), z = Math.sin(a) * (R - 0.7);
        add(new THREE.CylinderGeometry(0.09, 0.15, 1.1, 8), rock, x, 0.55, z);
        flames.push(add(new THREE.ConeGeometry(0.19, 0.55, 8), flameMat, x, 1.35, z, false));
    }

    return {
        sun, crates,
        // eye: the camera; spots: what must stay in view
        clearView(eye, spots) {
            for (const p of [...pillars, ...ledges]) {
                const blocking = spots.some(s => {
                    const dx = s.x - eye.x, dz = s.z - eye.z, t = Math.max(0, Math.min(1, ((p.x - eye.x) * dx + (p.z - eye.z) * dz) / (dx * dx + dz * dz || 1)));
                    return t < 0.97 && Math.hypot(eye.x + dx * t - p.x, eye.z + dz * t - p.z) < p.r + 0.9;
                });
                for (const m of p.materials) { m.opacity += ((blocking ? 0.22 : 1) - m.opacity) * 0.25; m.depthWrite = m.opacity > 0.9; }
            }
        },
        update(time, moverState, crateStates) {
            if (moverState) mover.position.set(moverState.x, moverState.y, moverState.z);
            crateStates.forEach((c, i) => {
                crates[i].visible = !!c;
                if (c) { crates[i].position.set(c.x, c.y, c.z); crates[i].quaternion.set(c.qx, c.qy, c.qz, c.qw); }
            });
            lavaTex.offset.set(time * 0.006, Math.sin(time * 0.1) * 0.05);
            flames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(time * 11 + i * 2) * 0.22, 1));
            padRing.position.y = 0.15 + (time * 0.9 % 1) * 0.7;
            padRing.scale.setScalar(1.2 - (time * 0.9 % 1) * 0.6);
            pad.material.emissiveIntensity = 0.7 + Math.sin(time * 4) * 0.2;
        },
    };
}
