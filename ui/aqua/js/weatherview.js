// Draws the rain, the falling stars and the lamp jellies of the night. heavens.js and nightlife.js say when.
import { sea, FRONT_LAYER } from './sea.js';
import { join, at } from './scenery.js';
import { V, ball, taper } from './people.js';
import { lit } from './deepsea.js';
import { LAMPJELLIES, lampjellyAt } from './nightlife.js';
const THREE = window.THREE, PI = Math.PI, DROPS = 900;

// One lamp jelly: a clear bell with a warm lamp in it and eight little ribs of light
export function lampjellyMesh(n = LAMPJELLIES.length) {
    const parts = [[new THREE.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI * 0.56), 0x9FD8FF, null], [ball(0.34, 12), 0xFFE9A8, at(0, 0.2, 0)]];
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; parts.push([taper([[0, 0.98, 0], [Math.cos(a) * 0.72, 0.7, Math.sin(a) * 0.72], [Math.cos(a) * 0.99, 0.02, Math.sin(a) * 0.99]], 0.035, 0.05, 6, 9), i % 2 ? 0x8FFFE0 : 0xFFF0B8, null], [taper([[Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85], [Math.cos(a) * 0.95, -0.8, Math.sin(a + 0.2) * 0.95], [Math.cos(a) * 0.7, -1.7, Math.sin(a) * 0.7]], 0.035, 0.012, 5, 8), 0xBFE8FF, null]); }
    const m = new THREE.InstancedMesh(join(parts), lit(V({ side: THREE.DoubleSide, transparent: true, opacity: 0.86, depthWrite: false }), 0.75), n); m.frustumCulled = false; return m;
}
export function buildWeather(scene) {
    const g = new THREE.BufferGeometry(), seed = new Float32Array(DROPS * 6), end = new Float32Array(DROPS * 2);
    for (let i = 0; i < DROPS; i++) { const s = [Math.random(), Math.random(), Math.random()]; seed.set([...s, ...s], i * 6); end[i * 2 + 1] = 1; }
    g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    const uRain = { value: 0 }, uLean = { value: 0 }, rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: { uTime: sea.uTime, uEye: sea.uEye, uSurf: sea.uSurf, uDayC: sea.uDayC, uRain, uLean }, transparent: true, depthWrite: false,
        vertexShader: 'attribute float aEnd; uniform float uTime, uRain, uLean; uniform vec3 uEye; varying float vA; varying float vY; void main(){ vec3 box = vec3(30.0, 20.0, 30.0), p = position * box; float fast = 19.0 + fract(position.x * 91.7) * 8.0; p.y -= uTime * fast; p.x += uTime * fast * uLean; p = mod(p - uEye, box) - box * 0.5; float far = length(p.xz); p.y += aEnd * (0.5 + uRain * 0.45); p.x -= aEnd * (0.5 + uRain * 0.45) * uLean; vA = step(fract(position.z * 57.3), uRain) * smoothstep(15.0, 9.0, far) * smoothstep(0.7, 2.4, far) * (0.35 + 0.65 * aEnd); p += uEye; vY = p.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'uniform float uSurf; uniform vec3 uDayC; varying float vA; varying float vY; void main(){ if (vY < uSurf || vA < 0.01) discard; gl_FragColor = vec4(vec3(0.84, 0.93, 1.0) * (0.35 + 0.65 * uDayC), vA * 0.5); }' }));
    rain.frustumCulled = false; rain.layers.set(FRONT_LAYER); rain.visible = false; scene.add(rain);
    // A falling star: a long thin sliver, brightest at its head
    const sg = new THREE.PlaneGeometry(1, 1); sg.translate(-0.5, 0, 0); const uHead = { value: 0 }, star = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: { uHead }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uHead; varying vec2 vUv; void main(){ float across = 1.0 - abs(vUv.y - 0.5) * 2.0, tail = vUv.x * vUv.x; gl_FragColor = vec4(mix(vec3(0.5, 0.75, 1.0), vec3(1.0, 0.98, 0.88), tail), pow(across, 1.6) * tail * uHead); }' }));
    star.frustumCulled = false; star.layers.set(FRONT_LAYER); star.visible = false; scene.add(star); const fly = { t: 9, wait: 4, a: 0, h: 0, lean: 0, side: 1 }, v = new THREE.Vector3(), x_ = new THREE.Vector3(), y_ = new THREE.Vector3(), z_ = new THREE.Vector3(), m4 = new THREE.Matrix4();
    const jellies = lampjellyMesh(), q = {}, o = new THREE.Object3D(); scene.add(jellies);
    return {
        rain, star, jellies,
        // on: how hard it rains, 0 to 1. night: 0 to 1. shower: a night of falling stars. → 'star' when one begins to fall
        update(dt, t, eye, under, reach, { on, night, shower, swell, clear }) {
            let news = ''; uRain.value = on; uLean.value = Math.max(0, swell - 1) * 0.16; rain.visible = !under && on > 0.02;
            fly.t += dt; if (night > 0.85 && clear && fly.t > 1.3 && (fly.wait -= dt) < 0) { fly.wait = shower ? 0.8 + Math.random() * 2.6 : 22 + Math.random() * 30; fly.t = 0; fly.a = Math.random() * PI * 2; fly.h = 0.42 + Math.random() * 0.35; fly.side = Math.random() < 0.5 ? -1 : 1; fly.lean = 0.25 + Math.random() * 0.3; news = 'star'; }
            star.visible = !under && fly.t < 1.1; if (star.visible) { const u = fly.t / 1.1, a = fly.a + fly.side * u * 0.42, h = fly.h - u * fly.lean * 0.5, R = 150, put = (w, aa, hh) => w.set(Math.sin(aa) * Math.cos(hh) * R, Math.sin(hh) * R, Math.cos(aa) * Math.cos(hh) * R); put(v, a, h); put(x_, a - fly.side * 0.02, h + fly.lean * 0.024); x_.subVectors(v, x_).normalize(); z_.copy(v).normalize(); y_.crossVectors(z_, x_).normalize(); m4.makeBasis(x_, y_, z_); star.quaternion.setFromRotationMatrix(m4); star.position.copy(v).add(eye); star.scale.set(26 * Math.min(1, u * 5), 0.75, 1); uHead.value = Math.sin(Math.min(1, u * 1.15) * PI) * 1.1; }
            jellies.visible = night > 0.05 && Math.hypot(5 - eye.x, 34 - eye.z) < reach + 30; if (jellies.visible) { LAMPJELLIES.forEach((j, i) => { lampjellyAt(i, t, night, q); const s = Math.sin(q.beat) * 0.09; o.position.set(q.x, q.y, q.z); o.rotation.set(Math.sin(t * 0.4 + i) * 0.14, i + t * 0.1, Math.cos(t * 0.33 + i) * 0.14); o.scale.set(q.size * (1 + s), q.size * (1 - s), q.size * (1 + s)); o.updateMatrix(); jellies.setMatrixAt(i, o.matrix); }); jellies.instanceMatrix.needsUpdate = true; }
            return news;
        },
    };
}
