// Water effects by name: fx.play('splash', x, y, z, size). One pool of soft points, so the cost is fixed.
// An Effekseer effect could take over any of these names later without touching the game.
import { sea, LIGHT, FRONT_LAYER } from './sea.js';
import { floorAt, STREAMS, random } from './world.js';

const THREE = window.THREE, POOL = 900, MOTES = 700;
const DROP = 0, BUBBLE = 1, FOAM = 2, SPARK = 3;
const RAINBOW = [0xFF8FA8, 0xFFC07A, 0xFFF08A, 0x8FF5B0, 0x8FE0FF, 0xB8A0FF, 0xFFA8E8];
const any = (a, b) => a + Math.random() * (b - a);

export function createFx(scene, water, settings) {
    const pos = new Float32Array(POOL * 3), look = new Float32Array(POOL * 3), color = new Float32Array(POOL * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('look', new THREE.BufferAttribute(look, 3)); geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
    const uSide = { value: 0 }, uScale = { value: 800 };
    const points = new THREE.Points(geo, new THREE.ShaderMaterial({
        uniforms: { ...sea, uSide, uScale }, transparent: true, depthWrite: false,
        vertexShader: `attribute vec3 look, color; uniform float uScale; varying vec3 vC, vL, vW;
            void main(){ vC = color; vL = look; vL.y *= smoothstep(0.4, 2.6, distance(position, cameraPosition)); vW = position; vec4 v = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = look.y <= 0.0 ? 0.0 : clamp(look.x * uScale / max(0.3, -v.z), 1.0, 170.0); }`,
        // uSide: draw what is on the far side of the surface before the water, what is on this side after it
        fragmentShader: `varying vec3 vC, vL, vW; uniform float uSide; ${LIGHT}
            void main(){
                bool under = vW.y < uSurf * uUnder; bool near = under == (uUnder > 0.5);
                if (near != (uSide > 0.5)) discard;
                vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0 || vL.y <= 0.0) discard;
                float a = 1.0; vec3 c = vC;
                if (vL.z < 0.5) a = smoothstep(1.0, 0.45, r);
                else if (vL.z < 1.5) { a = 0.14 + 0.75 * smoothstep(0.55, 0.92, r) * smoothstep(1.0, 0.94, r) + 0.9 * smoothstep(0.075, 0.02, dot(p - vec2(-0.36, -0.38), p - vec2(-0.36, -0.38))); }
                else if (vL.z < 2.5) a = (1.0 - r) * 0.75;
                else { a = pow(1.0 - r, 3.0) + 0.7 * smoothstep(0.1, 0.0, min(abs(p.x), abs(p.y))) * (1.0 - r); c *= 1.15; }
                gl_FragColor = vec4(throughWater(c, vW, 0.0), a * vL.y);
            }`,
    }));
    points.frustumCulled = false;
    points.layers.enable(FRONT_LAYER);
    scene.add(points);

    // Specks hanging in the water, always around the camera
    const uPush = { value: new THREE.Vector4(0, 99, 0, 0) };
    const seeds = new Float32Array(MOTES * 3), rnd = random(12);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rnd() * 26;
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
    const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
        uniforms: { ...sea, uScale, uPush }, transparent: true, depthWrite: false,
        vertexShader: `uniform float uTime, uScale, uSurf, uCave, uCaustic; uniform vec4 uPush; uniform vec3 uShallow, uSun; uniform sampler2D uNoise; varying float vA; varying vec4 vC;
            void main(){
                // four sorts: dust, flakes sinking from above, plankton that moves by itself, and scraps of weed
                float sort_ = fract(position.y * 3.7), r_ = fract(position.x * 7.3), snow = step(0.55, sort_) * step(sort_, 0.78), alive = step(0.78, sort_) * step(sort_, 0.95), scrap = step(0.95, sort_);
                vec3 p = position + vec3(sin(uTime * 0.21 + position.y) + uTime * 0.05, -uTime * (0.05 + snow * 0.22 + scrap * 0.1), cos(uTime * 0.17 + position.x));
                p += alive * vec3(sin(uTime * 1.3 + r_ * 40.0), sin(uTime * 2.1 + r_ * 70.0) * 0.6, cos(uTime * 1.1 + r_ * 50.0)) * 0.22;
                p = cameraPosition + mod(p - cameraPosition, 26.0) - 13.0;
                vec3 off_ = p - uPush.xyz; float l_ = length(off_); p += off_ / max(l_, 0.05) * uPush.w * smoothstep(2.6, 0.4, l_);  // pushed aside by whoever swims through
                float depth_ = uSurf - p.y, dark_ = max(smoothstep(15.0, 30.0, depth_), uCave), lit_ = textureLod(uNoise, (p.xz + uSun.xz * depth_ * 0.9) * 0.17 + vec2(uTime * 0.021, uTime * 0.014), 1.0).b * exp(-depth_ * 0.08) * uCaustic * (1.0 - dark_);
                float blink_ = pow(0.5 + 0.5 * sin(uTime * (0.7 + r_) + r_ * 60.0), 6.0) * alive * dark_;  // in the dark some of them make their own light
                vC = vec4(mix(mix(vec3(0.86, 1.0, 0.96), uShallow * 1.4, 0.25) * (0.7 + lit_ * 1.6), vec3(0.35, 1.0, 0.95), min(1.0, blink_ * 2.0)), 0.3 + lit_ * 0.7 + blink_ * 1.6); vC = mix(vC, vec4(0.42, 0.46, 0.2, 0.8), scrap * (1.0 - dark_));
                vec4 v = viewMatrix * vec4(p, 1.0); float d = length(v.xyz);
                vA = smoothstep(13.0, 6.0, d) * smoothstep(0.5, 1.6, d) * step(p.y, uSurf - 0.1) * (0.35 + 0.65 * r_);
                gl_Position = projectionMatrix * v; gl_PointSize = clamp((0.022 + 0.02 * r_ + 0.022 * snow + 0.03 * scrap + blink_ * 0.05) * uScale / max(0.4, -v.z), 1.0, 9.0);
            }`,
        fragmentShader: 'varying float vA; varying vec4 vC; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; gl_FragColor = vec4(vC.rgb, (1.0 - dot(p, p)) * vA * min(1.0, vC.a)); if (dot(p, p) > 1.0 || vA < 0.01) discard; }',
    }));
    motes.frustumCulled = false; motes.layers.set(FRONT_LAYER);
    scene.add(motes);

    const list = Array.from({ length: POOL }, () => ({ life: 0 }));
    let next = 0, leak = 0;
    function put(kind, x, y, z, vx, vy, vz, size, life, c = 0xFFFFFF, grow = 0) {
        const p = list[next];
        Object.assign(p, { kind, x, y, z, vx, vy, vz, size, life, full: life, grow, sway: Math.random() * 6 });
        color[next * 3] = (c >> 16 & 255) / 255; color[next * 3 + 1] = (c >> 8 & 255) / 255; color[next * 3 + 2] = (c & 255) / 255;
        next = (next + 1) % POOL;
    }
    const many = n => Math.max(1, Math.round(n * settings.particles));
    const bubbles = (n, x, y, z, spread, size = 0.12, vx = 0, vy = 0, vz = 0) => { for (let i = many(n); i--;) put(BUBBLE, x + any(-spread, spread), y + any(-spread, spread), z + any(-spread, spread), vx + any(-0.7, 0.7), vy + any(0, 1), vz + any(-0.7, 0.7), size * any(0.4, 1.5), any(1.2, 3.4), 0xE6FFFF); };
    function crown(x, y, z, size, tall = 1) {
        for (let i = many(16 + size * 26); i--;) { const a = Math.random() * 6.28, out = any(0.7, 2.6) * (0.5 + size * 0.7); put(DROP, x + Math.cos(a) * size * 0.45, y, z + Math.sin(a) * size * 0.45, Math.cos(a) * out, any(1.6, 4.6) * (0.45 + size * 0.75) * tall, Math.sin(a) * out, any(0.05, 0.15) * (0.7 + size * 0.4), any(0.5, 1.2), i % 3 ? 0xF2FEFF : 0xBDF1F5); }
        for (let i = many(7 + size * 9); i--;) { const a = Math.random() * 6.28, d = size * any(0.2, 0.8); put(FOAM, x + Math.cos(a) * d, y + 0.06, z + Math.sin(a) * d, Math.cos(a) * 0.8, any(0.3, 1.3) * size * tall, Math.sin(a) * 0.8, any(0.16, 0.4) * size, any(0.4, 0.9), 0xFFFFFF, 0.5); }
        water.ripple(x, z, Math.min(1.5, 0.45 + size * 0.6));
    }
    const effects = {
        // flowers off a garland, on a leap
        petals: (x, y, z) => { for (let i = many(26); i--;) { const a = Math.random() * 6.28, v = any(0.6, 2.6); put(FOAM, x + any(-0.4, 0.4), y + any(0.4, 1.6), z + any(-0.4, 0.4), Math.cos(a) * v, any(1, 3.6), Math.sin(a) * v, any(0.09, 0.17), any(1, 2.2), [0xFF7FA0, 0xFFB0D0, 0xFFD24D, 0xFFFFFF][i % 4]); } },
        // where the falling water lands
        spray: (x, y, z, s) => { for (let i = many(5); i--;) { const a = Math.random() * 6.28, d = Math.random() * s; put(FOAM, x + Math.cos(a) * d, y + 0.1, z + Math.sin(a) * d * 0.6, Math.cos(a) * 0.9, any(0.5, 1.7), Math.sin(a) * 0.9, any(0.16, 0.42), any(0.5, 1), 0xE4F2FF, 0.5); } if (Math.random() < 0.5) water.ripple(x + any(-s, s) * 0.6, z + any(-s, s) * 0.4, 0.5); },
        splash: (x, y, z, s) => { crown(x, y, z, s); bubbles(10 + s * 24, x, y - 0.7, z, 0.4 + s * 0.35, 0.15, 0, -1.6 * s, 0); },
        plop: (x, y, z, s) => crown(x, y, z, 0.35 + s * 0.4, 0.8),
        wade: (x, y, z, s) => { for (let i = many(7); i--;) put(DROP, x + any(-0.4, 0.4), y + 0.03, z + any(-0.4, 0.4), any(-1.1, 1.1), any(1, 2.4) * (0.6 + s), any(-1.1, 1.1), any(0.04, 0.1), 0.6, 0xF2FEFF); water.ripple(x, z, 0.3 + s * 0.3); },
        dive: (x, y, z, s) => { crown(x, y, z, 0.6 * s, 0.8); bubbles(20, x, y - 0.8, z, 0.6); },
        surface: (x, y, z) => { crown(x, y, z, 0.42, 0.7); },
        breach: (x, y, z, s) => { crown(x, y, z, s, 1.35); },
        leap: (x, y, z, s) => crown(x, y, z, s),
        ashore: (x, y, z) => effects.wade(x, y, z, 0.6),
        burst: (x, y, z) => bubbles(26, x, y, z, 0.5, 0.15),
        spring: (x, y, z) => { for (let i = many(14); i--;) { const a = Math.random() * 6.28, v = any(1, 3); put(FOAM, x + Math.cos(a) * 0.5, y + 0.1, z + Math.sin(a) * 0.5, Math.cos(a) * v, any(0.4, 2), Math.sin(a) * v, any(0.08, 0.2), any(0.5, 1), [0xBCE896, 0xFFFFFF, 0xFFD0E0][i % 3]); } },
        bubble: (x, y, z) => { for (let i = many(16); i--;) { const a = i / 16 * 6.28; put(DROP, x + Math.cos(a) * 0.5, y + 0.1, z + Math.sin(a) * 0.5, Math.cos(a) * 2.2, any(0.2, 1.4), Math.sin(a) * 2.2, any(0.06, 0.14), 0.6, 0xCFF6FF); } },
        jump: () => {}, land: (x, y, z) => { for (let i = many(6); i--;) put(FOAM, x + any(-0.5, 0.5), floorAt(x, z) + 0.1, z + any(-0.5, 0.5), any(-1, 1), any(0.2, 0.7), any(-1, 1), 0.3, 0.5, 0xF6DFB0, 0.6); },
        // sand stirred up from the bottom: it hangs, spreads and thins out
        silt: (x, y, z, s) => { for (let i = many(5 + s * 9); i--;) { const a = Math.random() * 6.28, v = any(0.2, 0.9) * s; put(FOAM, x + Math.cos(a) * s * 0.3, y + 0.08, z + Math.sin(a) * s * 0.3, Math.cos(a) * v, any(0.1, 0.55) * s, Math.sin(a) * v, any(0.14, 0.4) * (0.5 + s * 0.5), any(1.1, 2.6), 0xCDBB90, 0.45); } },
        crumbs: (x, y, z, s) => { for (let i = many(6); i--;) put(FOAM, x, y, z, any(-0.4, 0.4), any(-0.5, 0.1), any(-0.4, 0.4), any(0.03, 0.09), any(0.8, 1.8), 0xEFE3C8, 0.05 * s); },
        breath: (x, y, z) => { for (let i = 0; i < 4; i++) put(BUBBLE, x + any(-0.08, 0.08), y + i * 0.09, z + any(-0.08, 0.08), any(-0.2, 0.2), any(0.4, 1), any(-0.2, 0.2), any(0.07, 0.17), any(2.4, 4), 0xE6FFFF); },
        // colour coming back: a ring of light running out over the sand
        wake: (x, y, z) => { for (let i = many(70); i--;) { const a = Math.random() * 6.28, v = any(3, 8); put(SPARK, x + Math.cos(a) * 0.6, y + any(0.2, 1.4), z + Math.sin(a) * 0.6, Math.cos(a) * v, any(0.2, 2.4), Math.sin(a) * v, any(0.14, 0.4), any(1, 2.4), [0xFFE27A, 0xFF9FC0, 0x9DF6FF, 0xC9A8FF][i % 4]); } for (let i = many(26); i--;) put(FOAM, x + any(-3, 3), y + any(0, 0.6), z + any(-3, 3), any(-1.4, 1.4), any(0.4, 1.2), any(-1.4, 1.4), any(0.3, 0.7), 1.5, 0xEAD9BC, 0.6); bubbles(24, x, y + 1, z, 2, 0.14); },
        heart: (x, y, z) => { for (let i = many(120); i--;) { const a = Math.random() * 6.28, v = any(1, 5); put(SPARK, x + any(-1.5, 1.5), y + any(2, 5), z + any(-1.5, 1.5), Math.cos(a) * v, any(1, 5), Math.sin(a) * v, any(0.18, 0.5), any(1.4, 3.6), [0xFFE27A, 0xFF9FC0, 0x9DF6FF, 0xC9A8FF][i % 4]); } bubbles(40, x, y + 2, z, 3, 0.16); },
        dig: (x, y, z) => { for (let i = many(60); i--;) { const a = Math.random() * 6.28, v = any(0.5, 3.4); put(FOAM, x + any(-0.5, 0.5), y + 0.2, z + any(-0.5, 0.5), Math.cos(a) * v, any(0.8, 4), Math.sin(a) * v, any(0.2, 0.6), any(0.8, 1.8), 0xF0D9A4, 0.5); } effects.collect(x, y + 1.6, z); },
        chime: (x, y, z, c) => { for (let i = many(22); i--;) { const a = Math.random() * 6.28, v = any(0.8, 2.6); put(SPARK, x + Math.cos(a) * 0.4, y + any(0.6, 2), z + Math.sin(a) * 0.4, Math.cos(a) * v, any(0.2, 1.8), Math.sin(a) * v, any(0.14, 0.34), any(0.6, 1.5), c); } },
        collect: (x, y, z) => { for (let i = many(34); i--;) { const a = Math.random() * 6.28, b = any(-1, 1), v = any(1.5, 4); put(SPARK, x, y, z, Math.cos(a) * v, b * v, Math.sin(a) * v, any(0.16, 0.42), any(0.6, 1.5), [0xFFE27A, 0xFF9FC0, 0x9DF6FF][i % 3]); } bubbles(10, x, y, z, 0.3); },
    };
    const wake = { paddle: 0, trail: 0, breath: 2 };

    return {
        points, motes, uSide,
        resize(height, fov) { uScale.value = height / (2 * Math.tan(fov * Math.PI / 360)); },
        play(name, x, y, z, size = 1) { effects[name](x, y, z, size); },
        // What swimming leaves behind it
        follow(s, dt) {
            const cx = s.x, cy = s.y + 0.8, cz = s.z, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
            if (s.mode === 'surface') {
                wake.paddle -= dt * (0.6 + s.speed * 0.55);
                if (wake.paddle < 0) { wake.paddle = 1; water.ripple(cx + fx * 0.3, cz + fz * 0.3, 0.16 + Math.min(0.5, s.speed * 0.07)); if (s.speed > 2) for (let i = many(3 + s.speed); i--;) { const side = i % 2 ? 1 : -1; put(DROP, cx + fz * side * 0.8 + fx * 0.4, s.water + 0.03, cz - fx * side * 0.8 + fz * 0.4, fz * side * any(0.4, 1.5), any(0.7, 2) * (0.5 + s.speed * 0.09), -fx * side * any(0.4, 1.5), any(0.04, 0.1), 0.7, 0xF2FEFF); } }
                if (s.speed > 3.2 && Math.random() < dt * 24 * settings.particles) put(FOAM, cx - fx * 0.9 + any(-0.5, 0.5), s.water + 0.02, cz - fz * 0.9 + any(-0.5, 0.5), 0, 0, 0, any(0.14, 0.3), 1.2, 0xFFFFFF, 0.25);
            }
            uPush.value.set(cx, cy, cz, s.mode === 'under' ? Math.min(1.4, 0.35 + s.speed * 0.12) : 0);
            if (s.mode === 'under') {
                const floor = floorAt(cx, cz), over = s.y - floor;  // swimming low stirs up the sand
                if (over < 1.1 && s.speed > 2 && floor < -1) { wake.silt = (wake.silt || 0) - dt * settings.particles * (2 + s.speed) * (1.2 - over); while (wake.silt < 0) { wake.silt++; put(FOAM, cx - fx * 0.8 + any(-0.5, 0.5), floor + 0.1, cz - fz * 0.8 + any(-0.5, 0.5), -fx * 0.3 + any(-0.3, 0.3), any(0.15, 0.6), -fz * 0.3 + any(-0.3, 0.3), any(0.2, 0.5), any(1, 2.2), 0xCDBB90, 0.4); } }
                // on a dark night the sea itself lights up where it is stirred
                if (settings.glow > 0.4 && s.speed > 1.2) { wake.glow = (wake.glow || 0) - dt * settings.particles * settings.glow * (6 + s.speed * 3.4); while (wake.glow < 0) { wake.glow++; put(SPARK, cx - fx * 0.5 + any(-0.8, 0.8), cy + any(-0.7, 0.7), cz - fz * 0.5 + any(-0.8, 0.8), any(-0.25, 0.25), any(-0.15, 0.25), any(-0.25, 0.25), any(0.05, 0.15), any(0.8, 2.2), Math.random() < 0.8 ? 0x5FF0FF : 0x9FFFC8); } }
                wake.breath -= dt;
                if (wake.breath < 0) { wake.breath = any(1.8, 3.4); effects.breath(cx + fx * 0.75, cy + 0.1, cz + fz * 0.75); }
                wake.trail -= dt * settings.particles * (s.burst > 0 ? 70 : s.speed > 6.3 ? 26 : s.speed > 2 ? 6 : 0);
                while (wake.trail < 0) { wake.trail++; put(BUBBLE, cx - fx * 0.7 + any(-0.7, 0.7), cy + any(-0.6, 0.6), cz - fz * 0.7 + any(-0.7, 0.7), any(-0.3, 0.3), any(0.1, 0.6), any(-0.3, 0.3), any(0.04, 0.13), any(1, 2.4), settings.prism ? RAINBOW[Math.floor(Math.random() * RAINBOW.length)] : 0xE6FFFF); }
            }
        },
        // The boat's bow wave and wake; Bubble's string of bubbles
        craft(kind, b, dt) {
            const sx = Math.sin(b.yaw), cz = Math.cos(b.yaw), v = Math.max(0, b.speed);
            if (kind === 'sub') { wake.craft = (wake.craft || 0) - dt * settings.particles * (4 + v * 4); while (wake.craft < 0) { wake.craft++; put(BUBBLE, b.x - sx * 2.6 + any(-0.4, 0.4), b.y + any(-0.4, 0.3), b.z - cz * 2.6 + any(-0.4, 0.4), -sx * 2, any(0.1, 0.8), -cz * 2, any(0.05, 0.16), any(1, 2.6), 0xE6FFFF); } return; }
            if (v < 0.8) return;
            wake.ring = (wake.ring || 0) - dt * (0.8 + v * 0.22);
            if (wake.ring < 0) { wake.ring = 1; water.ripple(b.x + sx * 1.6, b.z + cz * 1.6, 0.25 + v * 0.045); }
            wake.craft = (wake.craft || 0) - dt * settings.particles * v * 6;
            while (wake.craft < 0) {
                wake.craft++; const side = Math.random() < 0.5 ? 1 : -1, back = Math.random() < 0.55;
                if (back) put(FOAM, b.x - sx * 2.2 + cz * any(-0.8, 0.8), b.y + 0.05, b.z - cz * 2.2 - sx * any(-0.8, 0.8), cz * side * 0.7, 0, -sx * side * 0.7, any(0.08, 0.2), any(0.9, 1.9), 0xFFFFFF, 0.2);
                else put(v > 5 && Math.random() < 0.5 ? DROP : FOAM, b.x + sx * 1.7 + cz * side * 0.55, b.y + 0.15, b.z + cz * 1.7 - sx * side * 0.55, cz * side * any(1, 2.6) + sx * v * 0.4, any(0.4, 0.22 * v), -sx * side * any(1, 2.6) + cz * v * 0.4, any(0.06, 0.2), any(0.5, 1), 0xF6FFFF, 0.1);
            }
        },
        update(dt, eye, under) {
            motes.visible = under && settings.particles > 0.3;
            // Bubbles ride the stream so you can see where it goes, and seep from the sand here and there
            leak -= dt * settings.particles;
            if (leak < 0) {
                leak = 0.02;
                const near_ = STREAMS.filter(q => Math.hypot((q.a.x + q.b.x) / 2 - eye.x, (q.a.z + q.b.z) / 2 - eye.z) < 34 + Math.hypot(q.a.x - q.b.x, q.a.z - q.b.z) / 2), { a, b, speed } = near_[Math.floor(Math.random() * near_.length)] || STREAMS[0], t = Math.random() * 0.8, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t, l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
                if (Math.hypot(x - eye.x, z - eye.z) < 34) put(BUBBLE, x + any(-1.8, 1.8), y + any(-1.6, 1.2), z + any(-1.8, 1.8), (b.x - a.x) / l * speed, (b.y - a.y) / l * speed, (b.z - a.z) / l * speed, any(0.05, 0.13), 2.6, 0xE6FFFF);
                if (Math.random() < 0.12) { const sx = Math.round(eye.x / 9 + any(-2, 2)) * 9, sz = Math.round(eye.z / 9 + any(-2, 2)) * 9, f = floorAt(sx, sz); if (f < -2.5) put(BUBBLE, sx + any(-0.1, 0.1), f, sz + any(-0.1, 0.1), 0, 0.8, 0, any(0.06, 0.16), 6, 0xE6FFFF); }
            }
            for (let i = 0; i < POOL; i++) {
                const p = list[i];
                if (p.life <= 0) { look[i * 3 + 1] = 0; continue; }
                p.life -= dt;
                if (p.kind === DROP) { p.vy -= 11 * dt; if (p.y < -0.12 && p.vy < 0) p.life = 0; }
                else if (p.kind === BUBBLE) {  // big bubbles rise faster, all of them wobble, none leaves the water
                    const slow = Math.exp(-dt * 1.7), rise = 0.7 + p.size * 7;
                    p.vx *= slow; p.vz *= slow; p.vy += (rise - p.vy) * (1 - slow);
                    p.x += Math.sin(p.life * 7 + p.sway) * dt * 0.35; p.z += Math.cos(p.life * 6 + p.sway) * dt * 0.35;
                    if (p.y > -0.05 && p.y < 14) p.life = 0;
                } else { const slow = Math.exp(-dt * 2.4); p.vx *= slow; p.vy *= slow; p.vz *= slow; }
                p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt;
                pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
                look[i * 3] = p.size; look[i * 3 + 1] = Math.min(1, p.life / (p.full * 0.4)) * (p.kind === FOAM ? 0.5 : 0.92); look[i * 3 + 2] = p.kind;
            }
            for (const k of ['position', 'look', 'color']) geo.attributes[k].needsUpdate = true;
        },
    };
}
