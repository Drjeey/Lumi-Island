// The sky by the hour: colours, sun and moon, stars, the aurora, the snowfall, and the reflections metals pick up.
import { MAP, U, lin } from './materials.js';
const THREE = window.THREE, PI = Math.PI;

// clock 0 to 1: sunset, dusk, night, first light, morning, and round again.
// light: [azimuth, height] of the sun or moon
const KEYS = [
    { at: 0.00, zen: 0x4E5F9C, hor: 0xF0A48C, sun: 0xFF9A5C, light: 0xFFB488, power: 2.5, dir: [-2.62, 0.16], sky: 0x98A2CC, land: 0xA08C94, amb: 0.66, fog: 0.0052, haze: 0xB08CA0, sunFog: 0xD8764A, stars: 0, aur: 0, room: 1.35, exp: 1.0 },
    { at: 0.12, zen: 0x36407F, hor: 0xD87A86, sun: 0xFF7A56, light: 0xFF9478, power: 1.35, dir: [-2.62, 0.085], sky: 0x7E88B8, land: 0x86748A, amb: 0.6, fog: 0.0062, haze: 0x7E6890, sunFog: 0xC05A50, stars: 0.15, aur: 0.05, room: 1.5, exp: 1.06 },
    { at: 0.22, zen: 0x18224F, hor: 0x5C5490, sun: 0xA04C70, light: 0x8088C8, power: 0.02, dir: [-2.62, 0.05], sky: 0x5A6698, land: 0x54526E, amb: 0.55, fog: 0.007, haze: 0x3C4470, sunFog: 0x4A2C50, stars: 0.7, aur: 0.35, room: 1.6, exp: 1.12 },
    { at: 0.30, zen: 0x0B1230, hor: 0x2A3860, sun: 0x2A3A70, light: 0xB6C8EC, power: 0.62, dir: [0.75, 0.62], sky: 0x51639A, land: 0x454A68, amb: 0.5, fog: 0.0075, haze: 0x222E50, sunFog: 0x0A1230, stars: 1, aur: 1, room: 1.6, exp: 1.16 },
    { at: 0.70, zen: 0x0B1230, hor: 0x2A3860, sun: 0x2A3A70, light: 0xB6C8EC, power: 0.62, dir: [0.25, 0.7], sky: 0x51639A, land: 0x454A68, amb: 0.5, fog: 0.0075, haze: 0x222E50, sunFog: 0x0A1230, stars: 1, aur: 1, room: 1.6, exp: 1.16 },
    { at: 0.79, zen: 0x2A3D78, hor: 0xB08AA8, sun: 0xE88A7A, light: 0xE8A890, power: 0.03, dir: [1.2, 0.06], sky: 0x6474B4, land: 0x6A6284, amb: 0.55, fog: 0.0085, haze: 0x6A6C9C, sunFog: 0x905068, stars: 0.3, aur: 0.2, room: 1.3, exp: 1.08 },
    { at: 0.88, zen: 0x4C84C8, hor: 0xDCE4EE, sun: 0xFFE2B4, light: 0xFFE6C4, power: 2.7, dir: [1.2, 0.42], sky: 0xA8C4EC, land: 0xB4B0BC, amb: 0.68, fog: 0.0052, haze: 0xB4C8E2, sunFog: 0x8A6C4C, stars: 0, aur: 0, room: 0.8, exp: 0.9 },
    { at: 0.95, zen: 0x5274B4, hor: 0xEAC8B4, sun: 0xFFC08A, light: 0xFFCC9C, power: 2.6, dir: [-2.2, 0.32], sky: 0x9CAEDC, land: 0xA89CAC, amb: 0.66, fog: 0.006, haze: 0xB8ACC0, sunFog: 0xB07850, stars: 0, aur: 0, room: 1.1, exp: 0.95 },
];
KEYS.push({ ...KEYS[0], at: 1 });
const COLS = ['zen', 'hor', 'sun', 'light', 'sky', 'land', 'haze', 'sunFog'], NUMS = ['power', 'amb', 'fog', 'stars', 'aur', 'room', 'exp'];
for (const k of KEYS) for (const c of COLS) if (!k[c].isColor) k[c] = lin(k[c]);
export const FIXED = { sunset: 0.04, night: 0.5, morning: 0.88 };

export function createSky(scene, renderer) {
    const now = { dir: new THREE.Vector3() }; for (const c of COLS) now[c] = new THREE.Color();
    const u = { uZen: { value: now.zen }, uHor: { value: now.hor }, uSunC: { value: now.sun }, uStars: { value: 0 }, uAur: { value: 0 }, uMoon: { value: new THREE.Vector3(0, 1, 0) }, uCalm: { value: 1 }, uNoise: U.uNoise, uTime: U.uTime, uSunDir: U.uSunDir };
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, defines: { STEPS: 14 },
        vertexShader: 'varying vec3 vD; void main() { vD = (modelMatrix * vec4(position, 0.)).xyz; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * vD, 1.); gl_Position = p.xyww; }',
        fragmentShader: `varying vec3 vD; uniform vec3 uZen, uHor, uSunC, uSunDir, uMoon; uniform float uStars, uAur, uTime, uCalm; uniform sampler2D uNoise;
            float hs(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
            void main() {
                vec3 d = normalize(vD); float y = max(d.y, 0.), s = max(dot(d, uSunDir), 0.); vec3 c = mix(uHor, uZen, pow(smoothstep(0., .62, y), .62));
                c += uSunC * (pow(s, 6.) * .38 + pow(s, 48.) * .55 + pow(s, 900.) * 5.) * smoothstep(-.05, .04, d.y);
                // thin high cloud, lit from below by the low sun
                vec2 q = d.xz / (y + .16); float cl = smoothstep(.46, .78, texture2D(uNoise, q * .07 + uTime * .0008).r * .7 + texture2D(uNoise, q * vec2(.05, .17)).a * .42); c = mix(c, uHor * .75 + uSunC * (.16 + pow(s, 3.) * .5), cl * .5 * smoothstep(.02, .2, y) * (1. - uStars * .75));
                if (uStars > .01) { for (int k = 0; k < 2; k++) { vec2 g = q * (k == 0 ? 34. : 62.), i = floor(g), f = fract(g) - .5; float r = hs(i + float(k) * 9.); vec2 o = (vec2(hs(i + 3.), hs(i + 7.)) - .5) * .7; float b = smoothstep(k == 0 ? .11 : .1, 0., length(f - o)) * step(.86, r); c += b * mix(vec3(.7, .8, 1.), vec3(1., .85, .7), hs(i + 1.)) * (.55 + .45 * sin(uTime * (1. + r * 3.) + r * 90.)) * uStars * (k == 0 ? 1.3 : .6) * smoothstep(.03, .3, y); }
                    float m = dot(d, uMoon); vec3 e = d - uMoon * m; float disc = smoothstep(.99935, .9995, m); c += (disc * vec3(1.9, 1.95, 2.1) * (.72 + .4 * texture2D(uNoise, e.xy * 6. + .2).r) + pow(max(m, 0.), 220.) * vec3(.10, .13, .2) + pow(max(m, 0.), 14.) * vec3(.012, .02, .045)) * uStars; }
                // aurora: a ray through stacked sheets. Each sheet is a bright folded line, so the stack hangs like a curtain
                if (uAur > .01 && d.y > .03) { vec3 a = vec3(0.); float jit = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .005837))));
                    for (int i = 0; i < STEPS; i++) { float k = (float(i) + jit) / float(STEPS); vec2 p = d.xz / (d.y + .10) * (.70 + k * .24); p.y += 1.1; p *= .11; float t = uTime * .004 * uCalm; vec2 w = vec2(texture2D(uNoise, p * .55 + t).r, texture2D(uNoise, p * .55 - t * .8 + .4).a) - .5; p += w * .55;
                        float band = 1. - abs(texture2D(uNoise, p * vec2(.5, 1.15) + vec2(t * .7, 0.)).r * 2. - 1.); band = pow(smoothstep(.70, 1., band), 2.6); float rays = .55 + .45 * texture2D(uNoise, vec2(p.x * 7. + t * 6., p.y * .8)).r * 1.6;
                        vec3 tint = mix(vec3(.20, .92, .52), vec3(.20, .60, .80), smoothstep(.1, .55, k)); tint = mix(tint, vec3(.58, .22, .82), smoothstep(.5, 1., k)); a += tint * band * rays * exp(-k * 2.3) * smoothstep(0., .09, k + .02); }
                    float high = smoothstep(.04, .24, d.y) * smoothstep(1., .55, d.y); c += a / float(STEPS) * 1.9 * uAur * high * (.7 + .3 * sin(uTime * .11)); }
                gl_FragColor = vec4(c, 1.); }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat); dome.frustumCulled = false; dome.renderOrder = 5; scene.add(dome);

    const key = new THREE.DirectionalLight(0xffffff, 1); key.castShadow = true; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.045; const cam = key.shadow.camera; cam.left = cam.bottom = -31; cam.right = cam.top = 31; cam.near = 5; cam.far = 170; key.shadow.radius = 2.2; scene.add(key, key.target);
    const fill = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(fill);

    // reflections: the sky itself, with a ring of warm village windows, turned into a blurred environment
    const pmrem = new THREE.PMREMGenerator(renderer), env = new THREE.Scene(), warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 0.95) }), floor = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: 0x8090B0 }));
    const twin = new THREE.Mesh(dome.geometry, mat); twin.frustumCulled = false; env.add(twin); for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + 0.3, b = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + i % 3, 1.9), warm); b.position.set(Math.cos(a) * 13, 1 + (i % 4) * 0.8, Math.sin(a) * 13); b.lookAt(0, 1, 0); env.add(b); } floor.rotation.x = -PI / 2; floor.position.y = -1.6; env.add(floor);
    let made = null, madeAt = -9;
    function reflect(clock) { const old = made, aur = u.uAur.value; u.uAur.value = aur * 0.7; floor.material.color.copy(now.sky).multiplyScalar(0.35); made = pmrem.fromScene(env, 0.02, 0.1, 100); u.uAur.value = aur; scene.environment = made.texture; if (old) old.dispose(); madeAt = clock; }

    const sky = {
        now, key, fill, dome, mat,
        set(clock) {
            let i = 0; while (KEYS[i + 1].at < clock) i++;
            const a = KEYS[i], b = KEYS[i + 1], k = (clock - a.at) / (b.at - a.at), e = k * k * (3 - 2 * k);
            for (const c of COLS) now[c].copy(a[c]).lerp(b[c], e); for (const n of NUMS) now[n] = a[n] + (b[n] - a[n]) * e;
            // the sun and the moon swap while neither is bright
            const swap = a.at === 0.22 || a.at === 0.70 || a.at === 0.88, d = swap ? (a.at === 0.88 ? [a.dir[0] + (b.dir[0] - a.dir[0]) * e, a.dir[1] + (b.dir[1] - a.dir[1]) * e] : k < 0.12 === (a.at === 0.22) ? a.dir : k < 0.12 ? a.dir : a.at === 0.70 && k < 0.85 ? a.dir : b.dir) : [a.dir[0] + (b.dir[0] - a.dir[0]) * e, a.dir[1] + (b.dir[1] - a.dir[1]) * e];
            if (a.at === 0.22) now.power = k < 0.12 ? 0.02 * (1 - k / 0.12) : 0.62 * ((k - 0.12) / 0.88); if (a.at === 0.70) now.power = k < 0.85 ? 0.62 * (1 - k / 0.85) : 0.03 * (k - 0.85) / 0.15;
            const h = Math.asin(Math.min(1, d[1])); now.dir.set(Math.sin(d[0]) * Math.cos(h), Math.sin(h), Math.cos(d[0]) * Math.cos(h)).normalize();
            const sunset = clock < 0.3 || clock > 0.93; U.uSunDir.value.set(...(sunset ? [-0.49, 0.07, -0.86] : clock > 0.74 ? [Math.sin(1.2) * 0.95, 0.12, Math.cos(1.2) * 0.95] : [now.dir.x, 0.2, now.dir.z])).normalize(); u.uMoon.value.set(0.52, 0.5, -0.7).normalize();
            u.uStars.value = now.stars; u.uAur.value = now.aur; U.uFog.value = now.fog; U.uHaze.value.copy(now.haze); U.uSunFog.value.copy(now.sunFog); U.uRoomPower.value = now.room;
            key.color.copy(now.light); key.intensity = now.power; fill.color.copy(now.sky); fill.groundColor.copy(now.land); fill.intensity = now.amb;
            const gone = Math.abs(clock - madeAt); if (Math.min(gone, 1 - gone) > 0.035) reflect(clock);
        },
        // The shadow follows Lumi in whole texels, so its edges do not crawl
        follow(x, z) { const t = 62 / key.shadow.mapSize.x * 4; x = Math.round(x / t) * t; z = Math.round(z / t) * t; key.target.position.set(x, 0, z); key.position.set(x, 0, z).addScaledVector(now.dir, 85); },
        quality(q) { mat.defines.STEPS = q.aurora; mat.needsUpdate = true; if (key.shadow.mapSize.x !== q.shadow) { key.shadow.mapSize.set(q.shadow, q.shadow); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } } },
        calm(on) { u.uCalm.value = on ? 0.15 : 1; },
    };
    return sky;
}

// Snowfall: every flake is worked out on the graphics card inside a box that travels with the camera. Three depths, each
// flake with its own size, speed and flutter, streaked a little by the wind, and lit by the same lamp map as the ground
export function createSnowfall(scene) {
    const MAX = 9000, p = new Float32Array(MAX * 3), s = new Float32Array(MAX * 4); for (let i = 0; i < MAX; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); s.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4));
    const u = { uPx: { value: 600 }, uFall: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uAmbient: { value: new THREE.Color() }, uTime: U.uTime, uWind: U.uWind, uGlow: U.uGlow, uGlowOn: U.uGlowOn, uEye: U.uEye };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
        vertexShader: `attribute vec4 aS; uniform float uPx, uFall, uTime, uWind, uGlowOn; uniform vec2 uDrift; uniform vec3 uEye, uAmbient; uniform sampler2D uGlow; varying vec3 vC; varying vec3 vR;
            void main() { vec3 box = mix(vec3(9., 8., 9.), vec3(54., 26., 54.), aS.x * aS.x); float sp = mix(.75, 1.7, aS.y); vec3 w = position * box; w.y -= uFall * sp; w.xz += uDrift * (.7 + aS.z * .6); w.x += sin(uTime * (.7 + aS.y) + aS.w * 40.) * .32; w.z += cos(uTime * (.6 + aS.z) + aS.w * 70.) * .32;
                w = mod(w - uEye + box * .5, box) + uEye - box * .5; vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; float d = -v.z; float sz = mix(.018, .05, aS.z * aS.z) * (1. + aS.x * .7); gl_PointSize = clamp(uPx * sz / max(d, .1), 1., uPx * .02) * step(.35, d);
                vec3 glow = texture2D(uGlow, w.xz / ${MAP}. + .5).rgb * uGlowOn * exp(-max(0., w.y - 2.6) * .4); vC = uAmbient + glow * 1.5; vR = vec3(aS.w * 6.28 + uTime * (aS.y - .5) * 2., uWind * .35, smoothstep(.35, 1.2, d) * smoothstep(30., 17., d) * .85); }`,
        fragmentShader: `varying vec3 vC, vR; void main() { vec2 p = gl_PointCoord * 2. - 1.; float c = cos(vR.x), s = sin(vR.x); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); p.y *= 1. + vR.y + .35; float a = smoothstep(1., .25, length(p)) * vR.z; if (a < .01) discard; gl_FragColor = vec4(vC, a); }` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; scene.add(o);
    return { object: o, update(dt, amount, max, height, ambient) { u.uFall.value += dt * (1 + U.uWind.value * 0.35); u.uDrift.value.x += dt * U.uWind.value * 1.5; u.uDrift.value.y += dt * U.uWind.value * 0.5; u.uPx.value = height; u.uAmbient.value.copy(ambient); g.setDrawRange(0, Math.min(MAX, Math.floor(max * amount))); } };
}
