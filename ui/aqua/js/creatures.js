// The small lives of the reef, drawn. What they do is in reeflife.js.
import { moving } from './sea.js';
import { mat, join, at, living } from './scenery.js';
import { fishMesh, placeFish, placed } from './fishes.js';
import { skin, HIDE, PLAIN } from './surface.js';
const THREE = window.THREE, PI = Math.PI, W = 0xffffff;
const ball = (r, n = 8) => new THREE.SphereGeometry(r, n, Math.max(4, Math.round(n * 0.7))), cone = (a, b, h, n = 5) => new THREE.CylinderGeometry(a, b, h, n);
const HEAD = 'attribute float aBeat; attribute vec2 aMove; uniform float uKind;\n';
// How each of them moves. One program serves all four, because building a program takes the graphics card a while. uKind: 0 ray, 1 crab, 2 shrimp, 3 eel
const MOVES = `if (uKind < 0.5) { float edge_ = smoothstep(0.2, 0.85, abs(position.x)); transformed.y += sin(aBeat - position.z * 3.4 - edge_) * edge_ * 0.16 * aMove.x - edge_ * 0.03; transformed.x += sin(aBeat * 0.5 + position.z) * smoothstep(-0.7, -2.0, position.z) * 0.12; }
    else if (uKind < 1.5) { float leg_ = smoothstep(0.3, 0.42, abs(position.x)) * step(position.z, 0.2); transformed.y += max(0.0, sin(aBeat + position.z * 26.0 + step(0.0, position.x) * 3.14)) * leg_ * 0.09 + sin(uTime * 2.0 + p.x) * 0.02 * step(0.25, position.z); }
    else if (uKind < 2.5) { transformed.y += sin(aBeat + position.z * 18.0) * 0.012 * step(position.y, 0.12); transformed.x += sin(uTime * 1.7 + p.x * 3.0) * max(0.0, position.y - 0.25) * 0.4; }
    else { transformed.x += sin(uTime * 1.1 + aBeat + position.y * 3.0) * position.y * 0.16; transformed.z += cos(uTime * 0.8 + aBeat * 1.7 + position.y * 2.4) * position.y * 0.1; }`;
function hide(kind) { const m = skin(moving(mat(W, 0.8, { vertexColors: true, side: THREE.DoubleSide }), 'small', MOVES, HEAD), HIDE), before = m.onBeforeCompile; m.onBeforeCompile = s => { before(s); s.uniforms.uKind = { value: kind }; }; return m; }

function many(geometry, material, n) {
    geometry.setAttribute('aBeat', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); geometry.setAttribute('aMove', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2));
    const m = new THREE.InstancedMesh(geometry, material, n); m.frustumCulled = false; return m;
}
function rayMesh(n) {
    const g = new THREE.PlaneGeometry(2, 2, 16, 12), p = g.attributes.position; g.rotateX(-PI / 2);
    // a round disc, pointed in front, with a body along the middle
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.abs(x), k = Math.sqrt(Math.max(0, 1 - z * z * 0.92)); p.setXYZ(i, x * k * 0.82, 0.02 + Math.max(0, 1 - a * a * 6 * k) * Math.max(0, 1 - (z * 1.1) ** 2) * 0.17 + (1 - a) * 0.03 * k, z * 0.72 + (1 - a) * (z > 0 ? 0.12 : 0)); }
    const low = g.clone(); { const q = low.attributes.position, idx = low.index.array; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) * -0.15); for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } low.computeVertexNormals(); } g.computeVertexNormals();
    const shape = join([[g, 0xC9AE7C, null], [low, 0xF6EBD8, null], [cone(0.006, 0.045, 1.5, 6), 0xA98C60, at(0, 0.05, -1.35, PI / 2 + PI)], ...[-1, 1].flatMap(s => [[ball(0.06, 9), 0xB4986A, at(s * 0.13, 0.2, 0.36)], [ball(0.036, 8), 0x14141C, at(s * 0.158, 0.215, 0.375)]])]);
    return many(shape, hide(0), n);
}
function crabMesh(n) {
    const c = 0xF2734A, d = 0xC94E38, parts = [[ball(0.26, 12), c, at(0, 0.17, 0, 0, 0, 0, 1.15, 0.5, 0.85)], [ball(0.2, 10), 0xFFC9A0, at(0, 0.12, 0.02, 0, 0, 0, 1.1, 0.35, 0.9)]];
    for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) parts.push([cone(0.02, 0.03, 0.24), d, at(s * 0.34, 0.2, 0.08 - i * 0.12, 0, (i - 1) * s * -0.3, s * -1.05)], [cone(0.004, 0.02, 0.24), c, at(s * 0.47, 0.1, 0.1 - i * 0.15, 0, 0, s * 0.4)]);
        parts.push([cone(0.025, 0.035, 0.2), d, at(s * 0.27, 0.18, 0.22, 0.9, 0, s * -0.6)], [ball(0.085, 8), c, at(s * 0.31, 0.2, 0.34, 0, s * 0.4, 0, 0.8, 0.8, 1.25)], [cone(0.006, 0.035, 0.12), 0xFFE0C4, at(s * 0.29, 0.21, 0.46, PI / 2)], [cone(0.006, 0.03, 0.1), 0xFFE0C4, at(s * 0.35, 0.18, 0.45, PI / 2)], [cone(0.01, 0.012, 0.1), d, at(s * 0.08, 0.31, 0.16)], [ball(0.035, 7), 0x16161E, at(s * 0.08, 0.37, 0.165)]);
    }
    return many(join(parts), hide(1), n);
}
function shrimpMesh(n) {
    const parts = []; for (let i = 0; i < 7; i++) { const u = i / 6; parts.push([ball(0.085 * (1 - u * 0.5), 8), i % 2 ? 0xFFF6EE : 0xE8485A, at(0, 0.16 + Math.sin(u * 2.4) * 0.07 - u * u * 0.08, 0.2 - u * 0.5, 0, 0, 0, 0.8, 0.95, 0.8)]); }
    for (let i = 0; i < 3; i++) parts.push([cone(0.06, 0.008, 0.13, 4), i === 1 ? 0xE8485A : 0xFFF6EE, at((i - 1) * 0.06, 0.1, -0.38, -1.3, 0, (i - 1) * -0.5, 1, 1, 0.3)]);
    for (const s of [-1, 1]) { parts.push([ball(0.022, 6), 0x14141C, at(s * 0.055, 0.2, 0.27)], [cone(0.001, 0.007, 0.62, 3), 0xFFF6EE, at(s * 0.1, 0.36, 0.42, 0.75, 0, s * -0.3)], [cone(0.001, 0.006, 0.5, 3), 0xFFF6EE, at(s * 0.17, 0.26, 0.42, 1.1, 0, s * -0.6)]); for (let i = 0; i < 4; i++) parts.push([cone(0.004, 0.011, 0.17, 3), 0xFFD9D0, at(s * 0.07, 0.075, 0.16 - i * 0.09, 0, 0, s * 0.35)]); }
    return many(join(parts), hide(2), n);
}
function eelMesh(n) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 7, 12, true), p = g.attributes.position, c = new Float32Array(p.count * 3), tone = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
        const u = p.getY(i) + 0.5, w = u > 0.9 ? 0.034 * Math.sqrt(Math.max(0, 1 - ((u - 0.9) / 0.1) ** 2)) + 0.001 : 0.026 + u * 0.009, hook = Math.max(0, u - 0.72), lean = Math.atan2(hook * 8.8, 0.72 - hook * 3.8), side = p.getZ(i) * w;
        p.setXYZ(i, p.getX(i) * w, u * 0.72 - hook * hook * 1.9 - Math.sin(lean) * side, hook * hook * 4.4 + Math.cos(lean) * side); tone.set(Math.floor(u * 22) % 2 ? 0xFFF3D8 : 0xE0A04C); if (u > 0.93) tone.set(0xFFF3D8); tone.toArray(c, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    const body = join([[g, W, null], ...[-1, 1].map(s => [ball(0.014, 6), 0x14141C, at(s * 0.03, 0.605, 0.25)])]);
    return many(body, hide(3), n);
}
// Fry: far too many to think about one by one, so the graphics card works out where each is from its number alone
const EACH = 34, uGuest = { value: new THREE.Vector4(0, 99, 0, 0) };
function fryMesh(places) {
    const g = new THREE.BufferGeometry(), v = [[0, 0, 1], [0.24, 0, 0.25], [0, 0.42, 0.2], [-0.24, 0, 0.25], [0, -0.42, 0.2], [0, 0, -0.75], [0, 0.42, -1.35], [0, -0.42, -1.35]], c = [1, 0.9, 0.55, 0.9, 1.4, 0.8, 1.1, 1.1];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.flatMap(([x, y]) => { const l = Math.hypot(x, y, 0.3); return [x / l, y / l + 0.3, 0.3]; }), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.flatMap(k => [k, k, k]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 1, 4, 5, 6, 7]);
    const n = places.length * EACH, seed = new Float32Array(n * 4), m4 = new THREE.Matrix4(), tones = [0xFFB347, 0x7FE0FF, 0xFF8FB0, 0xC9F27A].map(k => new THREE.Color(k));
    const material = moving(living({ side: THREE.DoubleSide }, PLAIN), 'fry', `float h1 = aSeed.x, h2 = aSeed.y, w_ = aSeed.w, a_ = uTime * (0.35 + h1 * 0.5) * (h2 > 0.5 ? 1.0 : -1.0) + h1 * 40.0;
        float in_ = 1.0 - smoothstep(1.6, 4.2 + uGuest.w, distance(uGuest.xyz, p) + h2 * 0.8), spread_ = (0.25 + 0.75 * aSeed.z) * w_ * (1.0 - in_ * 0.72);
        float dart_ = sin(a_ * 3.0 + h2 * 9.0) * 0.3, turn_ = a_ + dart_; vec3 at_ = vec3(cos(turn_) * spread_, (h2 - 0.3) * 1.1 * (1.0 - in_ * 0.85) + sin(uTime * 0.9 + h1 * 30.0) * 0.12 - in_ * 0.45, sin(turn_) * spread_);
        float s_ = 0.055 + h1 * 0.03, face_ = h2 > 0.5 ? -turn_ : 3.1416 - turn_; vec3 q_ = position * s_; q_.x += sin(uTime * 17.0 + h1 * 60.0 - position.z * 2.0) * s_ * 0.22 * smoothstep(0.6, -1.3, position.z);
        transformed = at_ + vec3(q_.x * cos(face_) + q_.z * sin(face_), q_.y, -q_.x * sin(face_) + q_.z * cos(face_));`, 'attribute vec4 aSeed; uniform vec4 uGuest;\n'), before = material.onBeforeCompile;
    material.onBeforeCompile = s => { before(s); s.uniforms.uGuest = uGuest; };
    const m = new THREE.InstancedMesh(g, material, n); let i = 0, s = 1;
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    places.forEach((p, k) => { for (let j = 0; j < EACH; j++, i++) { m.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); m.setColorAt(i, tones[k % 4]); seed.set([rnd(), rnd(), rnd(), p.wide], i * 4); } });
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); m.frustumCulled = false; return m;
}

// reef: from createReef()
export function buildCreatures(scene, reef) {
    const fishes = [['clowns', { name: 'clown', color: 0xFF7A1F, tip: 0xFF8A2E }], ['butterflies', { name: 'butterfly', color: 0xFFE04A, tip: 0xFFC41F }], ['parrots', { name: 'parrot', color: 0x2FC2B4, tip: 0x4F8FFF }], ['lions', { name: 'lion', color: 0xB8402F, tip: 0xF7D9C0 }]].map(([key, def]) => ({ key, list: reef[key], m: fishMesh({ ...def, n: Math.max(1, reef[key].length) }) }));
    const others = [['rays', rayMesh], ['crabs', crabMesh], ['shrimps', shrimpMesh], ['eels', eelMesh]].map(([key, make]) => ({ key, list: reef[key], m: make(Math.max(1, reef[key].length)) })), fry = fryMesh(reef.fry), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    scene.add(fry, ...fishes.map(f => f.m), ...others.map(f => f.m)); others[0].m.castShadow = true;
    const far = { clowns: 26, butterflies: 40, parrots: 48, lions: 36, rays: 45, crabs: 17, shrimps: 14, eels: 28 };
    return {
        update(eye, under, lumi, reach) {
            uGuest.value.set(lumi.wet ? lumi.x : 1e4, lumi.y, lumi.z, Math.min(3, lumi.speed * 0.35)); fry.visible = under && reef.fry.some(p => Math.hypot(p.x - eye.x, p.z - eye.z) < Math.min(reach, 34));
            const near = (p, key) => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) < Math.min(far[key], reach);
            // only those close enough to see are handed over, so far ones cost nothing
            for (const { key, list, m } of fishes) { let n = 0; if (under) for (const f of list) if (near(f, key)) placeFish(m, n++, f); m.count = n; m.visible = n > 0; if (n) placed(m); }
            for (const { key, list, m } of others) {
                let n = 0; const a = m.geometry.attributes;
                if (under) for (const f of list) if (near(f, key)) {
                    o.position.set(f.x, f.y - (key === 'rays' ? f.sunk * 0.05 : key === 'eels' ? (1 - f.out) * 0.72 * f.size : 0), f.z); o.rotation.set(0, f.yaw || 0, key === 'rays' ? -(f.turn || 0) * 0.35 * f.flap : 0); o.scale.setScalar(f.size); o.updateMatrix(); m.setMatrixAt(n, o.matrix);
                    a.aBeat.array[n] = f.beat; a.aMove.array[n * 2] = f.flap || 0; n++;
                }
                m.count = n; m.visible = n > 0; if (n) placed(m);
            }
        },
    };
}
