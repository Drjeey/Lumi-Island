// Particles: puffs of snow, sparkles, smoke, steam, breath, hearts and flames. One draw call for all of them.
const THREE = window.THREE;
import { U, lin } from './materials.js';
const SOFT = 0, STAR = 1, HEART = 2, MAX = 520;
// The campfire: one upright card that always turns to the camera, with flames cut out of two layers of rising noise
export function createFlame(scene, x, y, z) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uNoise: U.uNoise, uWind: U.uWind, uEye: U.uEye },
        vertexShader: 'uniform vec3 uEye; uniform float uWind, uTime; varying vec2 vP; void main() { vP = position.xy; vec3 o = (modelMatrix * vec4(0., 0., 0., 1.)).xyz; vec2 d = normalize(uEye.xz - o.xz); vec3 w = o + vec3(d.y, 0., -d.x) * position.x * 1.7 + vec3(0., position.y * 2.1, 0.) + vec3(d.x, 0., d.y) * .42; w.x += uWind * position.y * position.y * (.35 + .2 * sin(uTime * 5.)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
        fragmentShader: 'uniform float uTime; uniform sampler2D uNoise; varying vec2 vP; void main() { vec2 p = vP; float n = texture2D(uNoise, vec2(p.x * .32, p.y * .2 - uTime * .34)).r * .65 + texture2D(uNoise, vec2(p.x * .7 + .3, p.y * .42 - uTime * .62)).a * .35; float x = abs(p.x + (n - .5) * .55 * p.y) * 2.; float edge = (1. - p.y) * (.55 + .8 * n) * smoothstep(-.02, .22, p.y + .08) - x * .92; float a = smoothstep(.0, .16, edge); float hot = smoothstep(.05, .62, edge); vec3 c = mix(vec3(1.6, .22, .02), vec3(2.8, 1.25, .18), hot); c = mix(c, vec3(3.4, 2.5, 1.1), smoothstep(.45, .85, edge)); a *= smoothstep(1., .6, p.y); if (a < .01) discard; gl_FragColor = vec4(c * a, a * .55); }' });
    const g = new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0), o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = 7; o.frustumCulled = false; scene.add(o); return o;
}
export function createFx(scene) {
    const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), inf = new Float32Array(MAX * 3), g = new THREE.BufferGeometry(), attr = (n, a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    const A = attr('position', pos, 3), C = attr('aCol', col, 4), I = attr('aInf', inf, 3), u = { uPx: { value: 600 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: 'attribute vec4 aCol; attribute vec3 aInf; uniform float uPx; varying vec4 vC; varying vec3 vI; void main() { vC = aCol; vI = aInf; vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(uPx * aInf.x / max(-v.z, .2), 420.); }',
        fragmentShader: 'varying vec4 vC; varying vec3 vI; void main() { vec2 p = gl_PointCoord * 2. - 1.; float a; if (vI.y < .5) { a = smoothstep(1., 0., length(p)); a *= a * 1.4; } else if (vI.y < 1.5) { vec2 q = abs(p); a = smoothstep(.5, 0., q.x * q.y * 26. + dot(q, q) * .5) + smoothstep(.35, 0., length(p)); } else { p.y = -p.y * 1.1 + .1; p.x *= 1.1; float r = length(p), s = abs(atan(p.x, p.y)) / 3.1416; float h = (13. * s - 22. * s * s + 10. * s * s * s) / (6. - 5. * s); a = smoothstep(h + .05, h - .05, r); } a = min(a, 1.) * vC.a; if (a < .004) discard; gl_FragColor = vec4(vC.rgb * a, a * vI.z); }' });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 9; scene.add(o);
    const live = []; const r = k => (Math.random() - 0.5) * k, many = (n, f) => { for (let i = 0; i < n; i++) f(i); };
    // glow: 0 adds light, 1 covers what is behind
    const one = (x, y, z, c, power, v, life, size, o2 = {}) => { if (live.length >= MAX) live.shift(); const k = lin(c); live.push({ x, y, z, r: k.r * power, g: k.g * power, b: k.b * power, v, life, max: life, size, grow: 0, pull: 0, drag: 0, a: 1, kind: SOFT, cover: 0, ...o2 }); };
    const snowy = { cover: 1, drag: 2.4, pull: 3, a: 0.75 };
    return {
        object: o,
        play(kind, x, y, z, k = 1, dx = 0, dz = 0) {
            const day = U.uSunFog.value.r * 0.9 + U.uHaze.value.b * 0.55 + 0.14;
            if (kind === 'puff') many(10 * k, () => one(x + r(0.4), y + 0.08, z + r(0.4), 0xDCE8F8, day, [r(2.4), 0.6 + Math.random() * 1.5, r(2.4)], 0.7, 0.16, { ...snowy, grow: 1.4 }));
            if (kind === 'burst') many(34, () => one(x, y + 0.2, z, 0xE6EFFC, day, [r(5.5), 1 + Math.random() * 3.6, r(5.5)], 1.1, 0.24, { ...snowy, grow: 1.2, pull: 6 }));
            if (kind === 'splat') many(12, () => one(x, y, z, 0xE6EFFC, day, [r(3), r(2.4) + 0.6, r(3)], 0.55, 0.13, { ...snowy, pull: 6, grow: 0.8 }));
            // thrown up beside a runner, the way (dx, dz) it is pushed
            if (kind === 'spray') many(Math.ceil(k * 3), () => one(x + r(0.35), y + 0.06, z + r(0.35), 0xE6EFFC, day, [dx + r(1.6), 0.7 + Math.random() * (0.8 + k * 1.3), dz + r(1.6)], 0.5 + Math.random() * 0.35, 0.12 + k * 0.05, { ...snowy, grow: 1.5, pull: 5, a: 0.6 }));
            if (kind === 'step') many(3, () => one(x + r(0.2), y + 0.05, z + r(0.2), 0xDCE8F8, day, [r(0.8), 0.5 + Math.random() * 0.4, r(0.8)], 0.45, 0.09, { ...snowy, grow: 1 }));
            if (kind === 'scrape') many(4, () => one(x + r(0.4), y + 0.04, z + r(0.3), 0xDCEFFF, day, [r(1.4), 0.7 + Math.random(), r(1.4)], 0.4, 0.07, { ...snowy, pull: 5 }));
            if (kind === 'gold') many(26 * k, () => one(x, y, z, 0xFFC766, 2.6, [r(3.4), Math.random() * 3, r(3.4)], 0.9 + Math.random() * 0.7, 0.2, { kind: STAR, drag: 1.6, pull: 1.2 }));
            if (kind === 'twinkle') one(x, y, z, 0xFFE2A0, 2.2, [r(0.2), 0.1, r(0.2)], 0.9, 0.24, { kind: STAR });
            if (kind === 'heart') many(5, i => one(x + r(0.7), y + r(0.3), z + r(0.7), 0xFF6F98, 1.3, [r(0.4), 0.7 + Math.random() * 0.5, r(0.4)], 1.5, 0.17, { kind: HEART, cover: 1 }));
            if (kind === 'smoke') one(x, y, z, 0x9AA2BC, day * 0.8, [0.12 + r(0.1), 0.62, r(0.14)], 5.5, 0.5, { cover: 1, grow: 3.4, a: 0.2, wind: 0.5 });
            if (kind === 'steam') one(x + r(0.06), y, z + r(0.06), 0xE8E4EC, Math.max(day, 0.7), [r(0.08), 0.42, r(0.08)], 1.1, 0.1, { cover: 1, grow: 1.8, a: 0.3 });
            if (kind === 'breath') many(3, () => one(x, y, z, 0xE4ECF8, day, [r(0.2), 0.16 + Math.random() * 0.1, r(0.2)], 1.3, 0.13, { cover: 1, grow: 2.2, a: 0.22 }));
            if (kind === 'fire') { if (Math.random() < 0.6) one(x + r(0.3), y + 0.5, z + r(0.3), 0xFFA04A, 3.2, [r(0.7), 1.7 + Math.random(), r(0.7)], 1.4, 0.045, { wind: 0.6 }); }
            if (kind === 'mote') one(x, y, z, Math.random() < 0.5 ? 0xFFD98A : 0x9FE8FF, 1.6, [r(0.3), 0.15 + Math.random() * 0.2, r(0.3)], 3.4, 0.075, { a: 0.8 });
            if (kind === 'rise') many(5, () => { const a = Math.random() * 6.28, d = 1 + Math.random() * 3.4; one(x + Math.cos(a) * d, y + Math.random() * 3, z + Math.sin(a) * d, 0xFFD07A, 2.6, [-Math.sin(a) * 1.4, 2.6 + Math.random() * 2, Math.cos(a) * 1.4], 2, 0.16, { kind: STAR }); });
        },
        update(dt, height) {
            u.uPx.value = height; let n = 0;
            for (let i = live.length - 1; i >= 0; i--) { const q = live[i]; if ((q.life -= dt) <= 0) { live.splice(i, 1); continue; } const d = 1 - Math.min(1, q.drag * dt); q.v[0] *= d; q.v[2] *= d; q.v[1] = q.v[1] * d - q.pull * dt; q.x += (q.v[0] + (q.wind || 0) * U.uWind.value) * dt; q.y += q.v[1] * dt; q.z += q.v[2] * dt; }
            for (const q of live) { const age = 1 - q.life / q.max; pos.set([q.x, q.y, q.z], n * 3); col.set([q.r, q.g, q.b, q.a * Math.min(1, age * 9, (1 - age) * 2.2)], n * 4); inf.set([q.size * (1 + q.grow * age), q.kind, q.cover], n * 3); n++; }
            g.setDrawRange(0, n); A.needsUpdate = C.needsUpdate = I.needsUpdate = true;
        },
    };
}
