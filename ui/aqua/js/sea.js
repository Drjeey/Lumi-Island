// The look of the sea. Three parts share one set of numbers:
//  1. every material: light is lost on its way through water, red first, so depth and distance colour themselves
//  2. the surface: refraction, sky and sun reflection, foam, rings, and the round window seen from below
//  3. the sky dome and the light shafts
import { WAVES_GLSL } from './waves.js';
import { GRID, HALF, heights } from './world.js';
import { SURFACE, PLANT, grainTexture, threads } from './surface.js';

const THREE = window.THREE;
export const RINGS = 12, GLOWS = 6;  // GLOWS: lights that colour what is near them, in the caves
const vec = (r, g, b) => ({ value: new THREE.Vector3(r, g, b) });

// Shared by reference: change a value here and every material sees it
export const sea = {
    uTime: { value: 0 },
    uSurf: { value: 0 },                       // water height at the camera
    uUnder: { value: 0 },                      // 1 while the camera is below it
    uAbsorb: vec(0.055, 0.016, 0.012),          // light lost per metre: red, green, blue
    uEye: { value: new THREE.Vector3() },      // the camera. Three.js gives its own cameraPosition only to some materials
    uLamp: { value: new THREE.Vector4(0, 0, 0, 0) },  // Bubble's headlight: where, and how strong
    uLampTo: { value: new THREE.Vector3(0, 0, 1) },   // and which way it points
    uCave: { value: 0 },                       // 1 while the camera is under the hollow hill: no daylight there
    uGlowOn: { value: 0 }, uGlows: { value: Array.from({ length: GLOWS }, () => new THREE.Vector4(0, -999, 0, 1)) }, uGlowC: { value: Array.from({ length: GLOWS }, () => new THREE.Color(0, 0, 0)) },  // where and how far, and their colours
    uWarm: vec(1, 1, 1),                       // how sunlit things under water are
    uReach: { value: 70 },                     // metres you can see under water
    uShallow: vec(0.24, 0.82, 0.85),
    uDeep: vec(0.02, 0.27, 0.5),
    uHaze: vec(0.74, 0.9, 0.97),
    uSun: vec(0.62, 0.66, 0.34),
    uCaustic: { value: 0.75 },
    uFloor: { value: null },                   // sea floor heights
    uGrain: { value: null }, uPix: { value: 0.0013 },  // surfaces close up, and how wide one pixel is a metre away
    uNoise: { value: null },                   // surface detail (rgb) and clouds (a)
    uScene: { value: null },                   // the picture without water, for refraction
    uMiddle: { value: new THREE.Vector2(0, 0) }, // where the water's fine mesh is centred
    uSize: { value: new THREE.Vector2(1, 1) },
    uRings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)) },
};
sea.uSun.value.normalize();

export const LIGHT = `
uniform float uTime, uSurf, uUnder, uCaustic, uReach, uCave, uGlowOn;
uniform vec4 uGlows[${GLOWS}]; uniform vec3 uGlowC[${GLOWS}];
vec3 seaFace = vec3(0.0);  // which way the surface being drawn faces, if known
vec3 glowOn(vec3 p){
    vec3 s = vec3(0.0);
    for (int i = 0; i < ${GLOWS}; i++) { vec3 l = uGlows[i].xyz - p; float r = length(l), k = max(0.0, 1.0 - r / uGlows[i].w); s += uGlowC[i] * k * k * (0.62 + 0.38 * dot(seaFace, l / max(r, 0.01))); }
    s *= 1.7; return s / (1.0 + 0.55 * max(s.r, max(s.g, s.b)));  // many lights together do not burn out
}
uniform vec3 uAbsorb, uShallow, uDeep, uHaze, uSun, uEye, uWarm, uLampTo;
uniform vec4 uLamp;
uniform sampler2D uNoise;
float net(vec2 p, float t, float soft){  // a moving net of light: two copies of one pattern sliding over each other. soft: deeper water blurs it
    vec2 q = vec2(p.x * 0.83 - p.y * 0.56, p.x * 0.56 + p.y * 0.83);
    float a = textureLod(uNoise, p * 0.17 + vec2(t * 0.021, t * 0.014), soft).b, b = textureLod(uNoise, q * 0.139 - vec2(t * 0.017, -t * 0.022), soft).b;
    return min(a, b) * 1.5 + a * b * 0.9;
}
vec3 waterGlow(float depth, float up){  // the water's own colour, seen from this depth looking up or down
    float k = exp(-max(0.0, depth) * 0.06);
    return mix(uDeep, uShallow, k * (0.4 + 0.6 * up * (0.45 + 0.55 * up))) * (0.6 + 0.4 * k) * (0.82 + 0.3 * up);
}
vec3 towardsSun(vec3 d, float depth){  // light the water itself throws forward: brighter the nearer you look to the sun
    float s = 0.5 + 0.5 * dot(d, uSun), s2 = s * s, s4 = s2 * s2, s8 = s4 * s4;
    return (uShallow * (s4 * s * 0.3) + vec3(1.0, 0.93, 0.7) * (s8 * s8 * s4 * s2 * 0.26)) * exp(-max(0.0, depth) * 0.075) * (1.0 - uCave) * uUnder;
}
vec3 throughWater(vec3 col, vec3 p, float sunny){
    vec3 c = uEye, d = p - c;
    float len = max(0.001, length(d)), pu = uSurf * uUnder - p.y, cu = uUnder > 0.5 ? max(0.0, uSurf - c.y) : -max(0.001, c.y);
    float share = pu > 0.0 ? (cu >= 0.0 ? 1.0 : pu / (pu - cu)) : (cu > 0.0 ? cu / (cu - pu) : 0.0);
    float wet = len * share;
    vec3 glow = uGlowOn > 0.5 ? glowOn(p) : vec3(0.0);
    if (pu > 0.0) {
        if (wet < 34.0) { float n = net(p.xz + uSun.xz * pu * 0.9, uTime, max(0.0, log2(len * 0.0013 * 44.0)) + pu * 0.11); col *= 1.0 + smoothstep(34.0, 22.0, wet) * (n - 0.16) * vec3(1.06, 1.0, 0.9) * uCaustic * sunny * smoothstep(0.0, 0.7, pu) * exp(-pu * 0.075) * 1.9; }
        vec3 day = uWarm * exp(-uAbsorb * pu * 0.55);  // sunlight already lost on the way down
        if (uLamp.w > 0.0) { vec3 l = p - uLamp.xyz; float r = length(l); day += vec3(1.0, 0.92, 0.72) * uLamp.w * 1.5 * smoothstep(0.7, 0.93, dot(l / max(r, 0.01), uLampTo)) * smoothstep(34.0, 3.0, r) + vec3(1.0, 0.86, 0.62) * uLamp.w * 0.75 * smoothstep(7.0, 1.0, r); }
        col *= day + glow;
    } else col = col * (1.0 - uCave * 0.25 + glow * 0.6) + uCave * vec3(0.012, 0.014, 0.034);
    vec3 keep = exp(-uAbsorb * wet * 1.25);
    if (uUnder > 0.5) keep *= 1.0 - smoothstep(uReach * 0.5, uReach * 0.96, wet);  // clear close by, and nothing pops into view far off
    col = col * keep + (waterGlow(cu > 0.0 ? cu : pu * 0.4, 0.5 + 0.5 * d.y / len) + towardsSun(d / len, cu)) * (1.0 - keep);
    if (cu <= 0.0) col = mix(col, uHaze, (1.0 - exp(-len * (1.0 - share) * 0.0035)) * (1.0 - uCave));
    return col + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;  // a grain too fine to see, so slow changes of blue show no steps
}`;

// --- 1. every ordinary material -------------------------------------------------------------------------------
// Three.js runs its fog code last in every material: ours goes there. A scene with fog switches it on.
Object.assign(THREE.ShaderChunk, {
    fog_pars_vertex: 'varying vec3 vSea;\n#if defined(SKIN) || defined(STANDARD)\nvarying vec3 vFace, vHide;\n#endif',
    fog_vertex: 'vec4 seaP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nseaP = instanceMatrix * seaP;\n#endif\nvSea = (modelMatrix * seaP).xyz;\n#if defined(SKIN) || defined(STANDARD)\nvFace = inverseTransformDirection(transformedNormal, viewMatrix); vHide = position;\n#endif',
    fog_pars_fragment: 'varying vec3 vSea;\n#if defined(SKIN) || defined(STANDARD)\nvarying vec3 vFace, vHide;\n#endif\n' + LIGHT + SURFACE.replace(/HALF_/g, HALF.toFixed(1)).replace(/GRID_/g, GRID.toFixed(1)),
    fog_fragment: '#if (defined(SKIN) || defined(STANDARD)) && !defined(FLAT_SHADED)\nvec3 seaN = normalize(vFace);\n#else\nvec3 seaN = normalize(cross(dFdx(vSea), dFdy(vSea)));\n#endif\nif (dot(seaN, uEye - vSea) < 0.0) seaN = -seaN; seaFace = seaN;\n#if defined(SKIN) && SKIN > 0\ngl_FragColor.rgb = surface(gl_FragColor.rgb, vSea, seaN);\n#endif\ngl_FragColor.rgb = throughWater(gl_FragColor.rgb, vSea, clamp(seaN.y * 1.2 + 0.1, 0.0, 1.0));',
});
const share = shader => { for (const k of ['uTime', 'uSurf', 'uUnder', 'uAbsorb', 'uShallow', 'uDeep', 'uHaze', 'uSun', 'uCaustic', 'uReach', 'uEye', 'uWarm', 'uNoise', 'uLamp', 'uLampTo', 'uCave', 'uGlowOn', 'uGlows', 'uGlowC', 'uGrain', 'uFloor', 'uPix']) shader.uniforms[k] = sea[k]; if (shader.defines && shader.defines.SKIN === PLANT) shader.fragmentShader = shader.fragmentShader.replace(/gl_FrontFacing/g, 'true'); };  // both sides of a leaf take the light of its upper side
THREE.Material.prototype.onBeforeCompile = share;
THREE.Material.prototype.customProgramCacheKey = () => 'sea';
// An ordinary material whose shape also moves. move: GLSL that changes "transformed"; p is where the piece stands
// planted: many pieces joined in one shape, each remembering its own ("own") and where it stands ("stand")
export function moving(material, key, move, head = '', planted = false) {
    if (planted) { head += 'attribute vec3 own; attribute vec4 stand;\n'; move = `p = stand.xyz; vec3 rest = transformed; ${move.replace(/\bposition\b/g, 'own')} transformed = rest + (transformed - rest) * stand.w;`; }
    material.onBeforeCompile = shader => {
        share(shader);
        shader.vertexShader = head + 'uniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            vec3 p = vec3(0.0);
            #ifdef USE_INSTANCING
            p = instanceMatrix[3].xyz;
            #endif
            ${move}`);
    };
    material.customProgramCacheKey = () => key;
    return material;
}

// Each place has its own water: the lagoon, the Coral Kingdom, where it is clearer, warmer and brighter, and Sunken
// Atlantis, still and green with old gold light in it, and the Crystal Caves, violet and only lit from within. Lost per metre, the glow near the top, the glow below, the warmth
const PLACES = [[[0.055, 0.016, 0.012], [0.24, 0.82, 0.85], [0.02, 0.27, 0.5], [1, 1, 1]], [[0.021, 0.0095, 0.009], [0.2, 0.76, 0.86], [0.04, 0.33, 0.62], [1.34, 1.2, 1.13]], [[0.0115, 0.0088, 0.0098], [0.36, 0.8, 0.76], [0.05, 0.3, 0.46], [1.62, 1.42, 1.3]], [[0.022, 0.0135, 0.009], [0.3, 0.42, 0.86], [0.075, 0.085, 0.29], [0.6, 0.62, 0.86]],
    // Tropical Paradise: the clearest of all, turquoise to the bottom, in warm sun
    [[0.036, 0.009, 0.0065], [0.3, 0.86, 0.93], [0.05, 0.6, 0.78], [0.96, 0.92, 1.0]]];
// isle: how far into Tropical Paradise, k: into the kingdom, city: into Atlantis, dark: into the trench, cave: under the hill, each 0 to 1
export function waterOf(k, t, dark = 0, city = 0, cave = 0, isle = 0) {
    ['uAbsorb', 'uShallow', 'uDeep', 'uWarm'].forEach((name, i) => { const [a, b, c, d, e] = PLACES.map(p => p[i]), at = n => { let v = a[n] + (b[n] - a[n]) * k; v += (c[n] - v) * city; v += (d[n] - v) * cave; return v + (e[n] - v) * isle; }; sea[name].value.set(at(0), at(1), at(2)); });
    if (dark > 0) { const f = (name, a, b, c) => { const v = sea[name].value; v.set(v.x + (a - v.x) * dark, v.y + (b - v.y) * dark, v.z + (c - v.z) * dark); }; f('uAbsorb', 0.026, 0.014, 0.011); f('uShallow', 0.02, 0.16, 0.3); f('uDeep', 0.008, 0.05, 0.13); f('uWarm', 0.42, 0.5, 0.72); }
    sea.uHaze.value.set(0.74 + isle * 0.1, 0.9 + isle * 0.02, 0.97 - isle * 0.05); sea.uCave.value = cave; sea.uCaustic.value = (1 - dark) * (1 - cave * 0.9) * (0.75 + k * 0.12 - isle * 0.22) * (0.88 + 0.12 * Math.sin(t * 0.13) + 0.06 * Math.sin(t * 0.31));  // thin clouds pass over
}

// --- sky ------------------------------------------------------------------------------------------------------
const SKY = `
// Where the water ends for the eye: its own blue, and in it mountains, three ranges, each paler than the one before
vec3 farAway(vec3 d, float deep){
    vec3 c = waterGlow(deep, 0.5 + 0.5 * d.y) + towardsSun(d, deep), bulk = waterGlow(deep + 8.0, 0.3);
    if (d.y > 0.4 || d.y < -0.25) return c;
    float around = atan(d.z, d.x) / 6.28318, open_ = smoothstep(2.0, 6.0, deep) * (1.0 - uCave);
    for (int i = 2; i >= 0; i--) {
        float f = float(i), h = textureLod(uNoise, vec2(around * (2.0 + f) + f * 0.37, 0.13 + f * 0.31), 1.0).a * 0.62 + textureLod(uNoise, vec2(around * (7.0 + f * 2.0), 0.7 + f * 0.17), 1.0).a * 0.2 + textureLod(uNoise, vec2(around * 23.0, 0.4), 0.0).a * 0.05;
        c = mix(c, bulk, smoothstep(0.012, -0.03, d.y - (h - 0.4) * (0.5 + f * 0.16)) * (0.34 - f * 0.09) * open_);
    }
    return c;
}
vec3 sky(vec3 d, float clouds){
    float h = max(d.y, 0.0);
    vec3 c = mix(vec3(0.79,0.93,0.97), vec3(0.36,0.72,0.95), smoothstep(0.0,0.32,h));
    c = mix(c, vec3(0.16,0.47,0.86), smoothstep(0.25,0.95,h));
    float s = max(dot(d, uSun), 0.0);
    c += vec3(1.0,0.86,0.6) * (pow(s, 12.0) * 0.16 + pow(s, 90.0) * 0.3);
    if (clouds > 0.0 && d.y > 0.015) {
        vec2 q = d.xz / (d.y + 0.14) * 0.085 + uTime * 0.0011;
        float n = texture2D(uNoise, q).a * 0.6 + texture2D(uNoise, q * 2.7 + 0.31).a * 0.28 + texture2D(uNoise, q * 6.1).a * 0.12;
        float k = smoothstep(0.52, 0.72, n) * smoothstep(0.015, 0.16, d.y) * clouds;
        c = mix(c, mix(vec3(0.86,0.92,0.98), vec3(1.0,0.995,0.97), smoothstep(0.55,0.85,n)), k * 0.92);
    }
    return c;
}`;

// Tiling detail: rg is a surface direction made of many small waves, b is the net of light, a is soft cloud noise
function detail() {
    const n = 256, out = new Uint8Array(n * n * 4), waves = [];
    let s = 9;
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, f = 2 + Math.floor(rnd() * 13), kx = Math.round(Math.cos(a) * f), kz = Math.round(Math.sin(a) * f); if (kx || kz) waves.push([kx, kz, rnd() * 6.28, 0.42 / Math.hypot(kx, kz) ** 0.35]); }
    const cell = (x, y, m, k) => { const h = Math.sin((x % m + m) % m * 127.1 + (y % m + m) % m * 311.7 + k * 74.7) * 43758.5453; return h - Math.floor(h); };
    const cloud = (x, y) => { let v = 0, a = 0.5, m = 6; for (let o = 0; o < 4; o++) { const px = x * m, py = y * m, ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy); v += a * ((cell(ix, iy, m, o) * (1 - u) + cell(ix + 1, iy, m, o) * u) * (1 - w) + (cell(ix, iy + 1, m, o) * (1 - u) + cell(ix + 1, iy + 1, m, o) * u) * w); a /= 2; m *= 2; } return v / 0.9375; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let dx = 0, dz = 0;
        for (const [kx, kz, ph, a] of waves) { const c = Math.cos((kx * x + kz * y) / n * Math.PI * 2 + ph) * a; dx += c * kx / Math.hypot(kx, kz); dz += c * kz / Math.hypot(kx, kz); }
        const i = (y * n + x) * 4;
        out[i] = 128 + Math.max(-127, Math.min(127, dx * 46)); out[i + 1] = 128 + Math.max(-127, Math.min(127, dz * 46)); out[i + 2] = threads(x / n, y / n) * 255; out[i + 3] = cloud(x / n, y / n) * 255;
    }
    const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
}
function floorTexture() {
    const data = new Uint16Array(GRID * GRID);
    for (let i = 0; i < heights.length; i++) data[i] = THREE.DataUtils.toHalfFloat(heights[i]);
    const t = new THREE.DataTexture(data, GRID, GRID, THREE.RedFormat, THREE.HalfFloatType);
    t.internalFormat = 'R16F'; t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 2; t.needsUpdate = true;
    return t;
}

// --- 2. the surface -------------------------------------------------------------------------------------------
export const UNDER_LAYER = 0, WATER_LAYER = 1, FRONT_LAYER = 2;

export function buildSea(scene) {
    sea.uNoise.value = detail(); sea.uGrain.value = grainTexture();
    sea.uFloor.value = floorTexture();
    scene.fog = new THREE.Fog(0xffffff, 1, 2);  // only switches the water light on

    // Fine near the lagoon, coarse at the horizon
    const cells = 120, geo = new THREE.PlaneGeometry(2, 2, cells, cells), p = geo.attributes.position;
    const far = u => Math.sign(u) * (Math.abs(u) * 62 + Math.abs(u) ** 7 * 560);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, far(p.getX(i)), 0, far(p.getY(i)));
    const surface = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        uniforms: sea, side: THREE.DoubleSide, extensions: { derivatives: true },
        vertexShader: `
            uniform float uTime; uniform vec2 uMiddle; uniform sampler2D uFloor; varying vec3 vP; varying float vDeep;
            ${WAVES_GLSL}
            void main(){
                vec3 q = position + vec3(uMiddle.x, 0.0, uMiddle.y);  // the fine part goes where you go
                vec2 uv = (q.xz + ${HALF.toFixed(1)} + 0.5) / ${GRID}.0;
                vDeep = max(abs(q.x), abs(q.z)) > ${(HALF - 1).toFixed(1)} ? 24.0 : -texture2D(uFloor, uv).r;
                q.y = wave(q.xz, uTime).x * calm(vDeep) * hush(q.xz) * (1.0 - smoothstep(120.0, 320.0, length(position.xz)));
                vP = q;
                gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
            }`,
        fragmentShader: `
            varying vec3 vP; varying float vDeep;
            uniform sampler2D uScene, uFloor; uniform vec2 uSize; uniform vec4 uRings[${RINGS}];
            ${LIGHT} ${SKY} ${WAVES_GLSL}
            void main(){
                vec3 view = vP - cameraPosition; float dist = length(view); view /= dist;
                vec2 at = vP.xz;
                float deep = max(abs(at.x), abs(at.y)) > ${(HALF - 1).toFixed(1)} ? 24.0 : -texture2D(uFloor, (at + ${HALF.toFixed(1)} + 0.5) / ${GRID}.0).r;
                // which way the surface leans: waves, fine ripples, and rings from whatever touched it
                float still_ = 1.0 - hush(at), cave = min(1.0, still_ / 0.88) * uCave;
                vec2 lean = wave(at, uTime).yz * calm(deep) * (1.0 - still_);
                vec2 fine = texture2D(uNoise, at * 0.052 + vec2(uTime * 0.012, uTime * 0.017)).rg + texture2D(uNoise, at * 0.131 - vec2(uTime * 0.021, uTime * 0.011)).rg - 1.0;
                lean += fine * 0.27 * (1.0 - cave * 0.45) / (1.0 + dist * 0.022);
                float foam = 0.0;
                for (int i = 0; i < ${RINGS}; i++) {
                    vec4 r = uRings[i]; float age = uTime - r.z;
                    if (age > 3.2 || r.w <= 0.0) continue;
                    vec2 d = at - r.xy; float l = length(d) + 0.001, front = age * 2.3 + 0.2, x = l - front;
                    if (abs(x) > 1.6) continue;
                    float e = r.w * exp(-age * 1.35) * exp(-x * x * 3.2);
                    lean += d / l * cos(x * 7.0) * e * 0.62;
                    foam += e * smoothstep(0.45, 1.0, cos(x * 7.0)) * 0.5;
                }
                vec3 n = normalize(vec3(-lean.x, 1.0, -lean.y));
                vec2 screen = gl_FragCoord.xy / uSize;
                vec3 col;
                if (uUnder < 0.5) {
                    float bend = 0.055 * clamp(deep * 0.6, 0.0, 1.0) / (1.0 + dist * 0.05);
                    vec3 below = texture2D(uScene, clamp(screen + n.xz * bend * vec2(1.0, 1.4), 0.002, 0.998)).rgb;
                    float facing = max(dot(-view, n), 0.0), mirror = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
                    vec3 r = reflect(view, n); r.y = abs(r.y);
                    r = normalize(r);
                    vec3 over = sky(r, 0.8);
                    if (cave > 0.0) {  // no sky under the hill: the lake shows dark rock, and every crystal as a long bright streak
                        vec3 q = vec3(0.07, 0.08, 0.19);
                        for (int i = 0; i < ${GLOWS}; i++) { vec3 l = uGlows[i].xyz - vP; l.y = abs(l.y) + 0.4; float d = length(l), k = max(0.0, dot(r, l / d)); q += uGlowC[i] * (pow(k, 90.0) * 1.5 + pow(k, 9.0) * 0.28) * smoothstep(26.0, 8.0, d); }
                        over = mix(over, q, cave); mirror = mix(mirror, 0.16 + 0.84 * mirror, cave);
                    }
                    col = mix(below, over, clamp(mirror, 0.0, 0.92));
                    float s = max(dot(r, uSun), 0.0) * (1.0 - cave);
                    col += vec3(1.0, 0.93, 0.78) * (pow(s, 420.0) * 1.6 + pow(s, 60.0) * 0.13);
                    // light coming through the thin tops of waves
                    col += uShallow * smoothstep(0.05, 0.34, vP.y) * 0.13;
                    // foam where the sea meets the sand: a line that comes and goes, broken up by noise
                    float speck = texture2D(uNoise, at * 0.17 + uTime * 0.01).a * 0.6 + texture2D(uNoise, at * 0.53 - uTime * 0.017).a * 0.4;
                    float line = deep + vP.y, swash = 0.16 + 0.12 * sin(uTime * 0.9 + at.x * 0.16 + speck * 4.0);
                    foam += smoothstep(swash + 0.2, swash - 0.06, line) * smoothstep(0.3, 0.62, speck + 0.2);
                    foam += smoothstep(0.12, 0.0, abs(line - 0.75 - 0.3 * sin(uTime * 0.7 + at.x * 0.11))) * smoothstep(0.5, 0.68, speck) * 0.6;
                    col = mix(col, vec3(0.97, 1.0, 1.0), clamp(foam, 0.0, 0.92));
                    col = mix(col, uHaze, (1.0 - exp(-dist * 0.0035)) * (1.0 - uCave));
                } else {
                    // From below: a bright window overhead, a mirror of the deep around it
                    vec3 out_ = refract(view, -n, 1.33);
                    float down_ = max(0.0, uSurf - cameraPosition.y);
                    vec3 back = reflect(view, -n);  // outside the window the surface is a mirror of the water below it
                    vec3 mirrorCol = waterGlow(down_ + 1.5, 0.5 + 0.5 * back.y) + towardsSun(vec3(back.x, -back.y, back.z), down_ + 2.0) * 0.6;
                    vec3 seen = texture2D(uScene, clamp(screen + n.xz * 0.07, 0.002, 0.998)).rgb;
                    float open = dot(out_, out_) < 0.01 ? 0.0 : 1.0 - pow(1.0 - clamp(out_.y, 0.0, 1.0), 5.0);
                    col = mix(mirrorCol, seen, open * 0.95);
                    float s = open > 0.0 ? max(dot(normalize(out_ + vec3(0.0001)), uSun), 0.0) * (1.0 - cave) : 0.0;
                    col += vec3(1.0, 0.95, 0.8) * (pow(s, 160.0) * 1.2 + pow(s, 14.0) * 0.22);
                    // the same threads of light that dance on the sand gather here first
                    float shine = net(at, uTime, max(0.0, log2(dist * 0.06))); col += uShallow * (shine - 0.12) * (0.5 + 0.9 * max(0.0, dot(view, uSun))) * smoothstep(48.0, 8.0, dist) * (1.0 - cave);
                    col += vec3(0.8, 1.0, 1.0) * clamp(foam, 0.0, 0.8) * 0.35;
                    vec3 keep = exp(-uAbsorb * dist * 1.25) * (1.0 - smoothstep(uReach * 0.35, uReach * 0.85, dist));
                    col = col * keep + farAway(view, down_) * (1.0 - keep);
                }
                gl_FragColor = vec4(col, 1.0);
            }`,
    }));
    surface.frustumCulled = false;
    surface.layers.set(WATER_LAYER);
    scene.add(surface);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({
        uniforms: sea, side: THREE.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 q = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = q.xyww; }',
        fragmentShader: `varying vec3 vD; ${LIGHT} ${SKY}
            void main(){
                vec3 d = normalize(vD), c;
                if (uUnder > 0.5) {
                    float k = smoothstep(0.12, 0.34, d.y); c = farAway(d, uSurf - cameraPosition.y);
                    c = mix(c, sky(d, 1.0), k);
                }
                else if (d.y < 0.0) c = mix(waterGlow(5.0, 0.3), uHaze, smoothstep(-0.14, -0.05, d.y));  // haze to well below the edge of the sea, which shows from a height
                else { c = sky(d, 1.0); c += vec3(1.0,0.96,0.85) * smoothstep(0.9993, 0.9997, dot(d, uSun)); c = mix(c, uHaze, smoothstep(0.06, 0.0, d.y) * 0.7); }
                gl_FragColor = vec4(c, 1.0);
            }`,
    }));
    dome.frustumCulled = false; dome.renderOrder = 500;  // after everything solid, so only the sky you can see is worked out
    scene.add(dome);

    // --- 3. light shafts, only while the camera is under water ---
    const SHAFTS = 22, shaftGeo = new THREE.PlaneGeometry(1, 1, 1, 6);
    shaftGeo.translate(0, -0.5, 0);
    const shaftMat = new THREE.ShaderMaterial({
        uniforms: { ...sea, uShine: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: `uniform float uTime, uSurf; uniform vec3 uSun; varying vec2 vUv; varying float vA, vDist, vK;
            void main(){
                vec3 c = instanceMatrix[3].xyz, k = instanceMatrix[0].xyz;  // where it enters; width, length, own number
                vec3 to = normalize(cameraPosition - c), side = normalize(cross(vec3(0.0,1.0,0.0), to));
                vec3 w = c + side * position.x * k.x * (1.0 - position.y * 0.7) + vec3(uSun.x, -1.35, uSun.z) * vec3(-1.0,1.0,-1.0) * -position.y * k.y * 0.75;
                w.y = min(w.y, uSurf + 0.1);
                vUv = vec2(position.x + 0.5, -position.y); vDist = distance(w, cameraPosition);
                vA = 0.5 + 0.5 * sin(uTime * 0.31 + k.z * 2.4); vK = k.z;
                gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
            }`,
        fragmentShader: `uniform float uTime, uShine; uniform vec3 uShallow, uAbsorb; uniform sampler2D uNoise; varying vec2 vUv; varying float vA, vDist, vK;
            void main(){
                float edge = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x), streak = 0.25 + 1.25 * texture2D(uNoise, vec2(vUv.x * 0.21 + vK * 0.17, uTime * 0.011 + vUv.y * 0.02)).a * (0.7 + 0.3 * sin(vUv.x * 23.0 + vK));
                float a = edge * streak * vA * smoothstep(0.0, 0.06, vUv.y) * pow(1.0 - vUv.y, 1.35) * smoothstep(2.0, 9.0, vDist) * smoothstep(40.0, 22.0, vDist);
                gl_FragColor = vec4(mix(uShallow, vec3(1.0, 0.97, 0.82), 0.45 * (1.0 - vUv.y)) * exp(-uAbsorb * vDist) * a * 0.3 * uShine, 1.0);
            }`,
    });
    const shafts = new THREE.InstancedMesh(shaftGeo, shaftMat, SHAFTS), m = new THREE.Matrix4();
    shafts.frustumCulled = false;
    shafts.layers.set(FRONT_LAYER);
    scene.add(shafts);

    let ring = 0;
    return {
        surface, shafts,
        ripple(x, z, strength) { sea.uRings.value[ring++ % RINGS].set(x, z, sea.uTime.value, strength); },
        update(t, camera, water, under, shine) {
            sea.uTime.value = t; sea.uSurf.value = water; sea.uUnder.value = under ? 1 : 0;
            const cell = 62 / 60; sea.uMiddle.value.set(Math.round(camera.position.x / cell) * cell, Math.round(camera.position.z / cell) * cell);  // whole cells, so waves do not swim
            shafts.visible = under && shine > 0;
            if (!shafts.visible) return;
            shaftMat.uniforms.uShine.value = shine;
            // The same shafts stay put in the sea; far ones hop round to the other side, where they are faded out
            const span = 44;
            for (let i = 0; i < SHAFTS; i++) {
                const hx = (i * 7.31) % span, hz = (i * 17.83) % span;
                const x = camera.position.x + ((hx - camera.position.x) % span + span * 1.5) % span - span / 2, z = camera.position.z + ((hz - camera.position.z) % span + span * 1.5) % span - span / 2;
                m.identity(); m.elements[0] = 1.1 + (i % 5) * 0.9; m.elements[1] = 13 + (i % 4) * 4; m.elements[2] = i;
                m.setPosition(x, 0.05, z);
                shafts.setMatrixAt(i, m);
            }
            shafts.instanceMatrix.needsUpdate = true;
        },
    };
}
