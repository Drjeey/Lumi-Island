// The Ember Glade at dusk: sky, ground, the old tree, the pond and its waterfall, ruins, dead trees and far islands.
import { heightAt, RADIUS, TREE, POND, TREES, ROCKS, PILLARS, BUSHES, ARRIVE, TOWERS } from './world.js';
import { weather, LOOKS, noise, clock, speck } from './surface.js';
import { tufts, crowns } from './flora.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 7;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;
const mat = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };

// A lumpy ball: rocks and leaf clumps
function lump(r, amount, detail = 1) {
    const g = new THREE.SphereGeometry(r, 8 + detail * 3, 6 + detail * 2), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + amount * Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7)); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    return g;
}
// Many copies of one shape in one draw
function scatter(group, geometry, material, places, cast = false) {
    const m = new THREE.InstancedMesh(geometry, material, places.length), d = new THREE.Object3D(), c = new THREE.Color();
    places.forEach((q, i) => {
        d.position.set(q.x, q.y, q.z); d.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0); d.scale.set(q.sx || 1, q.sy || 1, q.sz || q.sx || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
        if (q.c !== undefined) m.setColorAt(i, c.setHex(q.c));
    });
    m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    return m;
}

export function buildScenery(scene) {
    const g = new THREE.Group(); scene.add(g);
    scene.fog = new THREE.Fog(0x645C5A, 22, 140);

    // Sky: a heavy dusk, with a band of old gold where the sun is going down
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { heat: { value: 0 }, frost: { value: 0 }, wild: { value: 0 }, storm: { value: 0 }, uNoise: { value: noise() }, uTime: clock },
        vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 p; uniform float heat; uniform float frost; uniform float wild; uniform float storm; uniform sampler2D uNoise; uniform float uTime; void main(){ float h = normalize(p).y; vec3 c = mix(vec3(0.42,0.37,0.33), vec3(0.45,0.33,0.24), smoothstep(0.0,0.16,h)); c = mix(c, vec3(0.13,0.13,0.17), smoothstep(0.14,0.6,h)); vec3 n = normalize(p); vec2 up = n.xz / (abs(n.y) + 0.22); float drift = uTime * 0.0025; vec4 a1 = texture2D(uNoise, up * 0.11 + vec2(drift, 0.0)), a2 = texture2D(uNoise, up * 0.31 - vec2(0.0, drift * 1.6)); float cloud = smoothstep(0.4, 0.85, a1.a * 0.7 + a2.r * 0.45) * smoothstep(0.02, 0.2, h); float lit = smoothstep(0.35, 0.8, a2.a); c = mix(c, mix(vec3(0.17,0.13,0.15), vec3(0.72,0.46,0.28), lit * (1.0 - smoothstep(0.1, 0.7, h))), cloud * 0.72); float s = max(0.0, dot(normalize(p), normalize(vec3(-0.55,0.28,-0.78)))); c += vec3(1.0,0.66,0.26) * (0.8 * pow(s, 500.0) + 0.45 * pow(s, 10.0)); c = mix(c, c * vec3(1.35, 0.55, 0.4) + vec3(0.08, 0.0, 0.0), heat); c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(0.3, 0.45, 0.85), frost); c = mix(c, c.bgr * vec3(0.7, 1.05, 0.75), wild); c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(0.55, 0.45, 0.95), storm); vec4 sk = texture2D(uNoise, up * 1.9); c += vec3(0.85,0.92,1.0) * smoothstep(0.93, 1.0, texture2D(uNoise, up * 3.7).g * 0.55 + sk.g * 0.48) * frost * smoothstep(0.08, 0.35, h) * (1.0 - cloud); gl_FragColor = vec4(c, 1.0); }',
    }));
    scene.add(sky);

    const hemi = new THREE.HemisphereLight(0x9AA0B0, 0x2A2A28, 0.66);
    const sun = new THREE.DirectionalLight(0xFFAE55, 0.78);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 170 });
    sun.shadow.camera.updateProjectionMatrix();
    const rim = new THREE.DirectionalLight(0x7F9BD0, 0.34); rim.position.set(12, 8, 14);
    scene.add(hemi, sun, sun.target, rim);  // the lights and sky serve both lands

    // Ground, coloured by height and a little noise
    const ground = new THREE.PlaneGeometry(280, 280, 140, 140); ground.rotateX(-PI / 2);
    const p = ground.attributes.position, colors = [], c = new THREE.Color();
    const grass = new THREE.Color(0x454A2C), light = new THREE.Color(0x776538), earth = new THREE.Color(0x574536), wet = new THREE.Color(0x242D28);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = heightAt(x, z);
        p.setY(i, y);
        c.copy(grass).lerp(light, 0.5 + 0.5 * Math.sin(x * 0.31) * Math.sin(z * 0.27 + x * 0.11));
        const path = Math.abs(x - Math.sin(z * 0.16) * 2.4);
        if (z > -10 && z < ARRIVE.z + 3 && path < 2.4) c.lerp(earth, (1 - path / 2.4) * 0.8);
        if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.2) c.lerp(wet, 0.7);
        colors.push(c.r, c.g, c.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    ground.computeVertexNormals();
    g.add(mesh(ground, weather(mat(0xffffff, 0.95, { vertexColors: true }), LOOKS.glade), 0, 0, 0, false));

    const spot = (min, max) => { for (;;) { const a = rnd() * PI * 2, r = Math.sqrt(min * min + rnd() * (max * max - min * min)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - POND.x, z - POND.z) > POND.r + 0.5) return { x, z, y: heightAt(x, z) }; } };
    const blade = new THREE.ConeGeometry(0.055, 0.46, 3); blade.translate(0, 0.2, 0);
    tufts(g, 'grass', 1500, () => spot(3, RADIUS + 9), [0x8A7A45, 0xA08A4C, 0x5F6236, 0x6E6A34], 0.75);
    tufts(g, 'fern', 160, () => spot(RADIUS - 8, RADIUS + 14), [0x4A5A2A, 0x6A5A28, 0x3A4A26], 1.3);
    scatter(g, blade, mat(0xffffff), Array.from({ length: 400 }, () => ({ ...spot(3, RADIUS + 8), ry: rnd() * PI, rx: (rnd() - 0.5) * 0.5, rz: (rnd() - 0.5) * 0.5, sx: 0.8 + rnd() * 0.8, sy: 0.6 + rnd() * 0.8, c: [0x8A7A45, 0xA08A4C, 0x5F6236][Math.floor(rnd() * 3)] })));
    const bloom = new THREE.IcosahedronGeometry(0.13, 0);
    scatter(g, bloom, mat(0xffffff, 0.7, { emissive: 0x17140E }), Array.from({ length: 190 }, () => { const q = spot(2, RADIUS); return { ...q, y: q.y + 0.22 + rnd() * 0.15, sx: 0.5 + rnd() * 0.5, sy: 0.6, c: [0xC9A855, 0xD8D2C0, 0xD8D2C0, 0x9A3B32, 0x8C86A8][Math.floor(rnd() * 5)] }; }));

    // Trees round the edge
    const bark = weather(mat(0x4A3A30), LOOKS.bark), leaves = [mat(0x2B3A2A), mat(0x39412A), mat(0x6E4A1F)].map(m => weather(m, LOOKS.leaves));
    const sprays = [], spray = [0x31442C, 0x44502C, 0x2A3A26, 0x6E5422];  // leaf cards round every near crown
    const trunk = new THREE.CylinderGeometry(0.55, 0.9, 1, 9); trunk.translate(0, 0.5, 0);
    const clump = lump(1, 0.14, 2);
    TREES.forEach((t, i) => {
        const y = heightAt(t.x, t.z), o = mesh(trunk, bark, t.x, y - 0.2, t.z);
        o.scale.set(t.r, t.h * 0.6, t.r); g.add(o);
        const m = leaves[i % 5 === 0 ? 2 : i % 2];
        [[0, 0.72, 0, 2.6], [1.5, 0.6, 0.6, 1.7], [-1.3, 0.62, -0.8, 1.9], [0.2, 0.93, -0.2, 1.8]].forEach(([dx, h, dz, r]) => { const l = mesh(clump, m, t.x + dx * t.r, y + t.h * h, t.z + dz * t.r); l.scale.setScalar(r * t.r); l.rotation.y = i + dx; g.add(l); sprays.push({ x: l.position.x, y: l.position.y, z: l.position.z, r: r * t.r }); });
    });

    // A second ring of far trees, one draw each for trunks and crowns
    const far = Array.from({ length: 130 }, () => spot(RADIUS + 6, 62));
    scatter(g, trunk, bark, far.map(q => ({ ...q, sx: 0.8, sy: 3 })));
    scatter(g, lump(1, 0.14, 0), mat(0xffffff), far.map(q => ({ ...q, y: q.y + 4.5, sx: 2 + rnd() * 1.6, sy: 2.2 + rnd() * 2, c: [0x222E26, 0x2E3627, 0x3A3B28, 0x55401F][Math.floor(rnd() * 4)] })));

    // The ancient tree, with roots and hanging lanterns of warm seeds
    const old = new THREE.Group(); old.position.set(TREE.x, heightAt(TREE.x, TREE.z), TREE.z); g.add(old);
    const bigTrunk = new THREE.CylinderGeometry(1.5, 2.6, 9, 16, 8), tp = bigTrunk.attributes.position;
    for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.11 * Math.sin(a * 9 + y * 0.8) + 0.06 * Math.sin(a * 4 - y * 1.7); tp.setXYZ(i, x * k + Math.sin(y * 0.35) * 0.35, y, z * k); }
    bigTrunk.computeVertexNormals();
    const oldBark = weather(mat(0x54423A), { ...LOOKS.bark, scale: 4.5 });
    old.add(mesh(bigTrunk, oldBark, 0, 4.3, 0));
    // roots that flare out of the trunk and dip into the ground
    for (let i = 0; i < 7; i++) {
        const a = i / 7 * PI * 2 + 0.3, far = 3.7 + (i % 3) * 0.6, at = (r, y, turn) => new THREE.Vector3(Math.cos(a + turn) * r, y, Math.sin(a + turn) * r);
        const curve = new THREE.CatmullRomCurve3([at(1.4, 2.2, 0), at(2.4, 0.75, 0.04), at(3.1, 0.25, 0.1), at(far, -0.25, 0.2)]);
        const tube = new THREE.TubeGeometry(curve, 16, 0.6, 9, false), q = tube.attributes.position, mid = new THREE.Vector3(), v = new THREE.Vector3();
        for (let k = 0; k <= 16; k++) { curve.getPointAt(k / 16, mid); for (let j = 0; j <= 9; j++) { const n = k * 10 + j; v.fromBufferAttribute(q, n).sub(mid).multiplyScalar(1 - 0.85 * k / 16).add(mid); q.setXYZ(n, v.x, v.y, v.z); } }
        tube.computeVertexNormals();
        old.add(mesh(tube, oldBark, 0, 0, 0));
    }
    [[0, 11.5, 0, 5.2], [4.2, 9.6, 1, 3.4], [-4.4, 10, -0.6, 3.6], [1.4, 13.6, -2, 3.3], [-1.8, 9.4, 2.8, 2.8], [2.2, 9.2, -3.2, 3]].forEach(([x, y, z, r], i) => { const l = mesh(clump, leaves[i % 3 === 2 ? 2 : i % 2], x, y, z); l.scale.setScalar(r); old.add(l); sprays.push({ x: TREE.x + x, y: old.position.y + y, z: TREE.z + z, r }); });
    crowns(g, sprays, 46, spray, 0.34);
    const seeds = [];
    for (let i = 0; i < 9; i++) {
        const a = i / 9 * PI * 2, r = 3.2 + (i % 3), y = 5.2 + (i * 5 % 7) * 0.35;
        const s = mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFC257 }), Math.cos(a) * r, y, Math.sin(a) * r, false);
        old.add(s, mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.4, 4), bark, s.position.x, y + 1.3, s.position.z, false)); seeds.push(s);
    }

    // Pond, lily pads and a waterfall from a rock shelf behind it
    const water = mesh(new THREE.CircleGeometry(POND.r + 0.3, 48), mat(0x17333A, 0.08, { transparent: true, opacity: 0.92, metalness: 0.55, emissive: 0x081A1E }), POND.x, -0.28, POND.z, false);
    water.rotation.x = -PI / 2; g.add(water);
    for (let i = 0; i < 6; i++) { const a = i * 2.3, pad = mesh(new THREE.CircleGeometry(0.45, 14, 0.4, PI * 1.8), mat(0x2F4A30, 0.8, { side: THREE.DoubleSide }), POND.x + Math.cos(a) * (2 + i % 3), -0.24, POND.z + Math.sin(a) * (2 + i % 3), false); pad.rotation.x = -PI / 2; g.add(pad); }
    const cliff = lump(1, 0.22, 2), stone = weather(mat(0x665E55), LOOKS.rock);
    [[9.5, 1.2, -3, 2.8, 3.6], [9.8, 1, 0.8, 2.4, 2.8], [9, 0.8, 4, 2.2, 2.2]].forEach(([x, y, z, r, h]) => { const o = mesh(cliff, stone, POND.x + x - 2, y, POND.z + z); o.scale.set(r, h, r); g.add(o); });
    const fallCanvas = document.createElement('canvas'); fallCanvas.width = 32; fallCanvas.height = 64;
    const fc = fallCanvas.getContext('2d');
    fc.fillStyle = '#4E6E72'; fc.fillRect(0, 0, 32, 64);
    for (let i = 0; i < 40; i++) { fc.fillStyle = `rgba(206,220,214,${0.2 + rnd() * 0.45})`; fc.fillRect(rnd() * 31, rnd() * 64, 1 + rnd() * 2, 6 + rnd() * 14); }
    const flow = new THREE.CanvasTexture(fallCanvas); flow.wrapS = flow.wrapT = THREE.RepeatWrapping;
    const fall = mesh(new THREE.PlaneGeometry(2.2, 4.4), new THREE.MeshBasicMaterial({ map: flow, transparent: true, opacity: 0.75, side: THREE.DoubleSide }), POND.x + 4.7, 1.8, POND.z - 2.2, false);
    fall.rotation.y = -PI / 2 + 0.35; g.add(fall);

    // Rocks, and the ruin with its sleeping runes
    ROCKS.forEach((r, i) => { const o = mesh(lump(r.r, 0.2), stone, r.x, heightAt(r.x, r.z) + r.r * 0.35, r.z); o.scale.y = 0.75; o.rotation.y = i; g.add(o); });
    const carved = weather(mat(0x8A8074), LOOKS.ruin), rune = new THREE.MeshBasicMaterial({ color: 0xFFA93A }), runes = [];
    PILLARS.forEach((q, i) => {
        const h = [5, 3.4, 2.4, 4.6][i], y = heightAt(q.x, q.z);
        g.add(mesh(new THREE.CylinderGeometry(q.r * 0.75, q.r * 0.9, h, 10), carved, q.x, y + h / 2, q.z), mesh(new THREE.BoxGeometry(q.r * 2.3, 0.4, q.r * 2.3), carved, q.x, y + h + 0.1, q.z));
        for (let k = 0; k < 3; k++) { const m = mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12, PI * (1 + k * 0.4)), rune, q.x, y + 1 + k * 0.55, q.z + q.r * 0.83, false); m.rotation.z = k * 2 + i; g.add(m); runes.push(m); }
    });
    const arch = mesh(new THREE.TorusGeometry(3.05, 0.42, 8, 28, PI * 0.72), carved, -17, heightAt(-17, -6) + 4.4, -6); arch.rotation.z = 0.12; g.add(arch);

    // Berry bushes: the berries hide while they regrow
    const berries = BUSHES.map(b => {
        const y = heightAt(b.x, b.z), bush = new THREE.Group(), fruit = new THREE.Group(); bush.position.set(b.x, y, b.z); fruit.position.copy(bush.position);
        [[0, 0.6, 0, 0.9], [0.6, 0.45, 0.3, 0.65], [-0.55, 0.45, -0.2, 0.7]].forEach(([x, h, z, r]) => { const l = mesh(clump, leaves[0], x, h, z); l.scale.setScalar(r); bush.add(l); });
        for (let i = 0; i < 14; i++) { const a = i * 2.4, h = 0.45 + (i % 5) * 0.2, r = 1.05 - Math.max(0, h - 0.8) * 0.8; fruit.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(0xC22F45, 0.35, { emissive: 0x6A0E1C }), Math.cos(a) * r, h, Math.sin(a) * r, false)); }
        g.add(bush, fruit);
        return fruit;
    });

    // Islands far off, with their own falls: somewhere to fly to one day
    const islands = [[-70, 26, -90, 9], [45, 38, -115, 13], [95, 22, -40, 7], [-110, 46, -10, 11]].map(([x, y, z, r], i) => {
        const isle = new THREE.Group(); isle.position.set(x, y, z);
        const under = mesh(new THREE.ConeGeometry(r, r * 1.7, 9), weather(mat(0x4A4044), { ...LOOKS.rock, scale: 9 }), 0, -r * 0.85, 0, false); under.rotation.x = PI; isle.add(under);
        isle.add(mesh(new THREE.CylinderGeometry(r * 1.03, r, r * 0.16, 9), mat(0x3B422C), 0, 0, 0, false));
        for (let k = 0; k < 5; k++) { const l = mesh(clump, leaves[k % 3], Math.cos(k * 2) * r * 0.55, r * 0.3, Math.sin(k * 2) * r * 0.55, false); l.scale.setScalar(r * 0.2); isle.add(l); }
        if (i % 2 === 0) isle.add(mesh(new THREE.PlaneGeometry(r * 0.22, r * 2.4), new THREE.MeshBasicMaterial({ color: 0x9AA9A8, transparent: true, opacity: 0.4, side: THREE.DoubleSide }), 0, -r * 1.2, r * 0.98, false));
        g.add(isle);
        return { isle, y, i };
    });

    // Broken towers lost in the haze, and bare dead trees between the living ones
    const ruin = weather(mat(0x3A3432), { ...LOOKS.ruin, scale: 7 });
    TOWERS.forEach(({ x, z, h, r }, i) => {
        g.add(mesh(new THREE.CylinderGeometry(r * 0.78, r, h, 9), ruin, x, h / 2, z, false));
        for (let k = 0; k < 4; k++) if ((k + i) % 3) g.add(mesh(new THREE.BoxGeometry(r * 0.42, h * (0.06 + 0.05 * k), r * 0.42), ruin, x + Math.cos(k * PI / 2) * r * 0.6, h * (1.02 + 0.02 * k), z + Math.sin(k * PI / 2) * r * 0.6, false));
    });
    const limbShape = new THREE.CylinderGeometry(0.05, 0.3, 1, 6); limbShape.translate(0, 0.5, 0);
    const dead = [], up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3(), turn = new THREE.Euler(), q = new THREE.Quaternion();
    const branch = (x, y, z, dx, dy, dz, len, thick, depth) => {
        way.set(dx, dy, dz).normalize(); turn.setFromQuaternion(q.setFromUnitVectors(up, way));
        dead.push({ x, y, z, rx: turn.x, ry: turn.y, rz: turn.z, sx: thick, sy: len });
        if (!depth) return;
        const ex = x + way.x * len * 0.85, ey = y + way.y * len * 0.85, ez = z + way.z * len * 0.85;
        for (const side of [-1, 1]) branch(ex, ey, ez, dx + side * (0.5 + rnd() * 0.5), dy * 0.6 + rnd() * 0.7, dz + (rnd() - 0.5) * 1.2, len * 0.66, thick * 0.55, depth - 1);
    };
    for (let i = 0; i < 16; i++) { const q0 = spot(RADIUS + 1, RADIUS + 16); branch(q0.x, q0.y - 0.3, q0.z, (rnd() - 0.5) * 0.4, 1, (rnd() - 0.5) * 0.4, 3.4 + rnd() * 2, 1.5 + rnd(), 3); }
    scatter(g, limbShape, weather(mat(0x665648), { ...LOOKS.bark, topAmount: 0 }), dead, true);

    // Ash and embers drifting on the air
    const motes = new THREE.BufferGeometry(), drift = Array.from({ length: 260 * 3 }, (_, i) => (i % 3 === 1 ? rnd() * 9 : (rnd() - 0.5) * 44));
    motes.setAttribute('position', new THREE.Float32BufferAttribute(drift, 3));
    const ash = new THREE.Points(motes, new THREE.PointsMaterial({ color: 0xFFB35C, map: speck(), size: 0.09, transparent: true, opacity: 0.8, depthWrite: false }));
    ash.frustumCulled = false; g.add(ash);

    // Sky embers: only there when you are up to find them
    const embers = [];
    const ringShape = new THREE.TorusGeometry(2.2, 0.09, 8, 36), coreShape = new THREE.IcosahedronGeometry(0.45, 1), glow = new THREE.MeshBasicMaterial({ color: 0xFFB347, fog: false });
    const emberAt = i => { if (!embers[i]) { const o = new THREE.Group(); o.add(new THREE.Mesh(ringShape, glow), new THREE.Mesh(coreShape, glow)); g.add(o); embers[i] = o; } return embers[i]; };

    // Butterfly
    const butterfly = new THREE.Group();
    const wings = [-1, 1].map(s => { const w = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), new THREE.MeshBasicMaterial({ color: 0x8FE9FF, side: THREE.DoubleSide })); m.position.x = s * 0.2; m.rotation.x = -PI / 2; w.add(m); butterfly.add(w); return { w, s }; });
    g.add(butterfly);

    return {
        sun, butterfly, berries, group: g, hemi, sunLight: sun, dome: sky,
        update(time, dt, sim, calm) {
            flow.offset.y = (flow.offset.y + dt * 0.9) % 1;
            if (!calm) { seeds.forEach((s, i) => s.scale.setScalar(1 + Math.sin(time * 1.6 + i) * 0.18)); islands.forEach(o => { o.isle.position.y = o.y + Math.sin(time * 0.25 + o.i * 2) * 1.2; }); }
            runes.forEach((r, i) => r.scale.setScalar(0.92 + 0.12 * Math.sin(time * 1.2 + i * 0.7)));
            sim.embers.forEach((e, i) => { const o = emberAt(i); o.visible = e.lit && sim.riding; o.position.set(e.x, e.y, e.z); if (o.visible) { o.children[0].rotation.y = time * (calm ? 0.3 : 1.2) + i; o.children[1].scale.setScalar(1 + 0.15 * Math.sin(time * 3 + i)); } });
            butterfly.position.set(sim.butterfly.x, sim.butterfly.y, sim.butterfly.z);
            wings.forEach(({ w, s }) => { w.rotation.z = s * Math.sin(time * 18) * 1.1; });
            sim.bushes.forEach((b, i) => { berries[i].visible = b.ripe; });
            ash.position.set(sim.lumi.x, 0, sim.lumi.z);
            if (!calm) { const a = motes.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + dt * (0.12 + (i % 7) * 0.035); if (y > 9) y = 0; a.setXY(i, a.getX(i) + Math.sin(time * 0.6 + i) * dt * 0.15, y); } a.needsUpdate = true; }
            sun.position.set(sim.lumi.x - 48, 72, sim.lumi.z + 30); sun.target.position.set(sim.lumi.x, 0, sim.lumi.z);
        },
    };
}
