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
    uHero: { value: new THREE.Vector4(0, -99, 0, 1.5) },  // Lumi keeps some of its own colour under water, however deep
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
    // the hour and the weather, from heavens.js
    uTop: vec(0.075, 0.34, 0.79), uMiddleSky: vec(0.29, 0.66, 0.95), uGlow: vec(1, 0.88, 0.62), uLit: vec(1, 0.995, 0.965), uShade: vec(0.68, 0.79, 0.93),
    uBeam: vec(1, 0.93, 0.78), uDayC: vec(1, 1, 1), uDisc: vec(0.62, 0.66, 0.34), uMoon: vec(0, -1, 0),  // light on the water, daylight in it, and where sun and moon stand
    uCool: vec(0, 0.022, 0.06), uWarmth: vec(1.02, 1.005, 0.965),  // the grading: what shadows and lights lean to
    uSky: { value: new THREE.Vector4(0.42, 0, 0, 0) },  // cloud, stars, dusk, rainbow
    uAir: { value: new THREE.Vector4(1, 0, 0, 0) },     // waves, rain, mist, lightning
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
uniform vec3 uCool, uWarmth, uDayC, uBeam; uniform vec4 uAir;
// The grading, the same for everything drawn: richer colour, a gentle curve, shadows that lean cool and lights that lean warm
vec3 grade(vec3 c){
    float l = dot(c, vec3(0.3, 0.58, 0.12));
    c = max(vec3(0.0), mix(vec3(l), c, 1.17)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.26 * step(l, 1.0));
    float d = 1.0 - clamp(l * 1.5, 0.0, 1.0); return c * mix(vec3(1.0), uWarmth, clamp(l * 1.3, 0.0, 1.0)) + uCool * d * d;
}
uniform vec4 uGlows[${GLOWS}]; uniform vec3 uGlowC[${GLOWS}];
vec3 seaFace = vec3(0.0);  // which way the surface being drawn faces, if known
vec3 glowOn(vec3 p){
    vec3 s = vec3(0.0);
    for (int i = 0; i < ${GLOWS}; i++) { vec3 l = uGlows[i].xyz - p; float r = length(l), k = max(0.0, 1.0 - r / uGlows[i].w); s += uGlowC[i] * k * k * (0.62 + 0.38 * dot(seaFace, l / max(r, 0.01))); }
    s *= 1.7; return s / (1.0 + 0.55 * max(s.r, max(s.g, s.b)));  // many lights together do not burn out
}
uniform vec3 uAbsorb, uShallow, uDeep, uHaze, uSun, uEye, uWarm, uLampTo;
uniform vec4 uLamp, uHero;
uniform sampler2D uNoise;
float net(vec2 p, float t, float soft){  // a moving net of light: two copies of one pattern sliding over each other. soft: deeper water blurs it
    vec2 q = vec2(p.x * 0.83 - p.y * 0.56, p.x * 0.56 + p.y * 0.83);
    float a = textureLod(uNoise, p * 0.17 + vec2(t * 0.021, t * 0.014), soft).b, b = textureLod(uNoise, q * 0.139 - vec2(t * 0.017, -t * 0.022), soft).b;
    return min(a, b) * 1.5 + a * b * 0.9;
}
vec3 waterGlow(float depth, float up){  // the water's own colour, seen from this depth looking up or down
    float k = exp(-max(0.0, depth) * 0.06);
    return mix(uDeep, uShallow, k * (0.4 + 0.6 * up * (0.45 + 0.55 * up))) * (0.6 + 0.4 * k) * (0.82 + 0.3 * up) * uDayC;
}
vec3 towardsSun(vec3 d, float depth){  // light the water itself throws forward: brighter the nearer you look to the sun
    float s = 0.5 + 0.5 * dot(d, uSun), s2 = s * s, s4 = s2 * s2, s8 = s4 * s4;
    return uBeam * (uShallow * (s4 * s * 0.3) + vec3(1.0, 0.98, 0.88) * (s8 * s8 * s4 * s2 * 0.26)) * exp(-max(0.0, depth) * 0.075) * (1.0 - uCave) * uUnder;
}
vec3 throughWater(vec3 col, vec3 p, float sunny){
    vec3 c = uEye, d = p - c;
    float len = max(0.001, length(d)), pu = uSurf * uUnder - p.y, cu = uUnder > 0.5 ? max(0.0, uSurf - c.y) : -max(0.001, c.y);
    float share = pu > 0.0 ? (cu >= 0.0 ? 1.0 : pu / (pu - cu)) : (cu > 0.0 ? cu / (cu - pu) : 0.0);
    float wet = len * share;
    vec3 glow = uGlowOn > 0.5 ? glowOn(p) : vec3(0.0);
    if (pu > 0.0) {
        if (wet < 34.0) { float n = net(p.xz + uSun.xz * pu * 0.9, uTime, max(0.0, log2(len * 0.0013 * 44.0)) + pu * 0.11); col *= 1.0 + smoothstep(34.0, 22.0, wet) * (n - 0.16) * vec3(1.06, 1.0, 0.9) * uBeam * uCaustic * sunny * smoothstep(0.0, 0.7, pu) * exp(-pu * 0.075) * 1.9; }
        vec3 day = uWarm * mix(vec3(1.0), uDayC, 0.55) * exp(-uAbsorb * pu * 0.55);  // sunlight already lost on the way down
        day = mix(day, max(day, vec3(0.98, 0.88, 0.8) * max(vec3(0.6), uDayC)), 0.62 * (1.0 - smoothstep(uHero.w * 0.8, uHero.w, length(p - uHero.xyz))));
        if (uLamp.w > 0.0) { vec3 l = p - uLamp.xyz; float r = length(l); day += vec3(1.0, 0.92, 0.72) * uLamp.w * 1.5 * smoothstep(0.7, 0.93, dot(l / max(r, 0.01), uLampTo)) * smoothstep(34.0, 3.0, r) + vec3(1.0, 0.86, 0.62) * uLamp.w * 0.75 * smoothstep(7.0, 1.0, r); }
        col *= day + glow;
    } else col = col * (1.0 - uCave * 0.25 + glow * 0.6) + uCave * vec3(0.012, 0.014, 0.034);
    vec3 keep = exp(-uAbsorb * wet * 1.25);
    if (uUnder > 0.5) keep *= 1.0 - smoothstep(uReach * 0.5, uReach * 0.96, wet);  // clear close by, and nothing pops into view far off
    col = col * keep + (waterGlow(cu > 0.0 ? cu : pu * 0.4, 0.5 + 0.5 * d.y / len) + towardsSun(d / len, cu)) * (1.0 - keep);
    if (cu <= 0.0) col = mix(col, uHaze, (1.0 - exp(-len * (1.0 - share) * (0.0034 + uAir.z * 0.03))) * (1.0 - uCave));
    return grade(col * (1.0 + 0.1 * (1.0 - uUnder))) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;  // a grain too fine to see, so slow changes of blue show no steps
}`;

// --- 1. every ordinary material -------------------------------------------------------------------------------
// Three.js runs its fog code last in every material: ours goes there. A scene with fog switches it on.
Object.assign(THREE.ShaderChunk, {
    fog_pars_vertex: 'varying vec3 vSea;\n#if defined(SKIN) || defined(STANDARD)\nvarying vec3 vFace, vHide;\n#endif',
    fog_vertex: 'vec4 seaP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nseaP = instanceMatrix * seaP;\n#endif\nvSea = (modelMatrix * seaP).xyz;\n#if defined(SKIN) || defined(STANDARD)\nvFace = inverseTransformDirection(transformedNormal, viewMatrix); vHide = position;\n#endif',
    fog_pars_fragment: 'varying vec3 vSea;\n#if defined(SKIN) || defined(STANDARD)\nvarying vec3 vFace, vHide;\n#endif\n' + LIGHT + SURFACE.replace(/HALF_/g, HALF.toFixed(1)).replace(/GRID_/g, GRID.toFixed(1)),
    fog_fragment: '#if (defined(SKIN) || defined(STANDARD)) && !defined(FLAT_SHADED)\nvec3 seaN = normalize(vFace);\n#else\nvec3 seaN = normalize(cross(dFdx(vSea), dFdy(vSea)));\n#endif\nif (dot(seaN, uEye - vSea) < 0.0) seaN = -seaN; seaFace = seaN;\n#if defined(SKIN) && SKIN > 0\ngl_FragColor.rgb = surface(gl_FragColor.rgb, vSea, seaN);\n#endif\n#if defined(STANDARD)\nif (vSea.y > uSurf * uUnder - 0.05 && uUnder < 0.5) { float rim = 1.0 - abs(dot(seaN, normalize(uEye - vSea))); gl_FragColor.rgb += uHaze * rim * rim * rim * (0.35 + 0.65 * max(0.0, seaN.y)) * 0.2 * (1.0 - uCave); }\n#endif\ngl_FragColor.rgb = throughWater(gl_FragColor.rgb, vSea, clamp(seaN.y * 1.2 + 0.1, 0.0, 1.0));',
});
const share = shader => { for (const k of ['uTime', 'uSurf', 'uUnder', 'uAbsorb', 'uShallow', 'uDeep', 'uHaze', 'uSun', 'uCaustic', 'uReach', 'uEye', 'uWarm', 'uNoise', 'uLamp', 'uLampTo', 'uCave', 'uGlowOn', 'uGlows', 'uGlowC', 'uGrain', 'uFloor', 'uPix', 'uCool', 'uWarmth', 'uDayC', 'uBeam', 'uAir', 'uMiddleSky', 'uHero']) shader.uniforms[k] = sea[k]; if (shader.defines && shader.defines.SKIN === PLANT) shader.fragmentShader = shader.fragmentShader.replace(/gl_FrontFacing/g, 'true'); };  // both sides of a leaf take the light of its upper side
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
    [[0.036, 0.009, 0.0065], [0.3, 0.86, 0.93], [0.05, 0.6, 0.78], [0.96, 0.92, 1.0]],
    // the Forgotten Ocean: grey-green mist with a pale light in it. The Abyss: indigo, and teal once its flowers are awake
    [[0.031, 0.0195, 0.0205], [0.46, 0.74, 0.66], [0.14, 0.3, 0.34], [1.12, 1.16, 0.98]], [[0.03, 0.0125, 0.009], [0.08, 0.5, 0.62], [0.05, 0.17, 0.36], [0.86, 1.1, 1.26]]];
// isle: how far into Tropical Paradise, k: into the kingdom, city: into Atlantis, dark: into the trench, cave: under the hill, each 0 to 1
// lost: into the Forgotten Ocean, abyss: into the Abyss, awake: how many of its flowers are
export function waterOf(k, t, dark = 0, city = 0, cave = 0, isle = 0, lost = 0, abyss = 0, awake = 0) {
    ['uAbsorb', 'uShallow', 'uDeep', 'uWarm'].forEach((name, i) => { const [a, b, c, d, e, l] = PLACES.map(p => p[i]), at = n => { let v = a[n] + (b[n] - a[n]) * k; v += (c[n] - v) * city; v += (d[n] - v) * cave; v += (e[n] - v) * isle; return v + (l[n] - v) * lost; }; sea[name].value.set(at(0), at(1), at(2)); });
    if (dark > 0) { const f = (name, a, b, c) => { const v = sea[name].value; v.set(v.x + (a - v.x) * dark, v.y + (b - v.y) * dark, v.z + (c - v.z) * dark); }; f('uAbsorb', 0.026, 0.014, 0.011); f('uShallow', 0.02, 0.16, 0.3); f('uDeep', 0.008, 0.05, 0.13); f('uWarm', 0.42, 0.5, 0.72); }
    if (abyss > 0) ['uAbsorb', 'uShallow', 'uDeep', 'uWarm'].forEach((name, i) => { const v = sea[name].value, to = PLACES[6][i], k = abyss * (0.6 + awake * 0.38); v.set(v.x + (to[0] - v.x) * k, v.y + (to[1] - v.y) * k, v.z + (to[2] - v.z) * k); });
    sea.uCave.value = cave; sea.uCaustic.value = (1 - lost * 0.55) * (1 - dark) * (1 - cave * 0.9) * (0.75 + k * 0.12 - isle * 0.22) * (0.88 + 0.12 * Math.sin(t * 0.13) + 0.06 * Math.sin(t * 0.31));  // thin clouds pass over
}

// The hour and the weather. s: from skyAt, w: the weather, cave: under rock the hour makes no difference
export function skyOf(s, w, cave = 0, isle = 0) {
    const put = (name, c, k = 0, to = 1) => sea[name].value.set(...c.map(v => v + (to - v) * k));
    put('uTop', s.top); put('uMiddleSky', s.middle); put('uHaze', [s.low[0] + isle * 0.03, s.low[1], s.low[2] - isle * 0.02]); put('uGlow', s.glow); put('uLit', s.lit); put('uShade', s.shade); put('uDayC', s.water, cave); put('uCool', s.cool); put('uWarmth', s.warm);
    const b = Math.min(1.15, s.strength * 1.95) * s.beam; put('uBeam', [s.light[0] * b, s.light[1] * 0.985 * b, s.light[2] * 0.93 * b]); put('uSun', s.from); put('uDisc', s.sun); put('uMoon', s.moon);
    sea.uSky.value.set(w.cloud, s.stars, s.dusk * (1 - w.dim), w.bow || 0); sea.uAir.value.set(w.swell, w.rain, w.mist, w.flash || 0);
}

// --- sky ------------------------------------------------------------------------------------------------------
const SKY = `
uniform vec3 uTop, uMiddleSky, uGlow, uLit, uShade, uDisc, uMoon; uniform vec4 uSky;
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
    float h = max(d.y, 0.0), s = max(dot(d, uDisc), 0.0), side = 0.5 + 0.5 * dot(normalize(d.xz + 0.0001), normalize(uDisc.xz + 0.0001));
    vec3 c = mix(uHaze, uMiddleSky, smoothstep(0.0, 0.3, h)); c = mix(c, uTop, smoothstep(0.16, 0.86, h));
    c = mix(c, uGlow, uSky.z * exp(-h * 6.5) * side * side * 0.62);                             // the band of colour where the sun goes down
    c += uGlow * (pow(s, 7.0) * 0.12 + pow(s, 60.0) * 0.26) * (1.0 - uSky.y * 0.8);
    if (clouds > 0.0 && d.y > 0.012) {
        // piled clouds: the same noise looked up again a little nearer the sun says which side of each heap is lit
        vec2 q = d.xz / (d.y + 0.16) * 0.075 + uTime * vec2(0.0012, 0.0005) * (0.6 + uAir.x), to = uDisc.xz * 0.016;
        float big = textureLod(uNoise, q, 1.0).a, n = big * 0.6 + textureLod(uNoise, q * 2.6 + 0.31, 0.6).a * 0.27 + textureLod(uNoise, q * 6.3, 0.4).a * 0.13;
        float near = clouds > 0.9 ? textureLod(uNoise, q + to, 1.0).a * 0.6 + textureLod(uNoise, (q + to) * 2.6 + 0.31, 0.6).a * 0.27 : n * 0.87 - 0.02, cut = 0.74 - uSky.x * 0.4;
        float k = smoothstep(cut, cut + 0.13, n) * smoothstep(0.012, 0.15, d.y) * clouds, light = clamp(0.62 + (n * 0.87 - near) * 5.5 - (n - cut) * 0.9, 0.0, 1.0);
        vec3 puff = mix(uShade, uLit, light) + uGlow * pow(s, 9.0) * 0.22 * (1.0 - k * 0.6);
        c = mix(c, mix(puff, c, exp(-d.y * 9.0) * 0.42), k * 0.95);                             // the far ones melt into the air
    }
    return c + uAir.w * vec3(0.3, 0.34, 0.42) * (0.4 + h);
}
float dot_(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
// What only the dome itself shows: far headlands in the haze, banks of cloud over them, stars, moon, rainbow
vec3 heaven(vec3 d){
    vec3 c = sky(d, 1.0); float around = atan(d.z, d.x) / 6.28318, clearAir = 1.0 - uAir.z * 0.85;
    if (uSky.y > 0.01 && d.y > 0.0) {
        float cover = smoothstep(0.35, 0.7, dot(abs(c - mix(uMiddleSky, uTop, smoothstep(0.16, 0.86, d.y))), vec3(1.6)));
        for (int i = 0; i < 2; i++) { vec3 q = d * (i == 0 ? 62.0 : 120.0); vec3 id = floor(q); float r = dot_(id.xy + id.z * 17.0); if (r > 0.972) { vec3 f = fract(q) - 0.5; c += (vec3(0.75, 0.85, 1.0) + vec3(0.3, 0.1, -0.2) * sin(r * 900.0)) * smoothstep(0.24, 0.03, length(f)) * 1.3 * uSky.y * (0.6 + 0.4 * sin(uTime * (1.0 + r) + r * 700.0)) * (1.0 - cover) * smoothstep(0.02, 0.25, d.y) * (i == 0 ? 1.0 : 0.55); } }
        float river = textureLod(uNoise, d.xz * 0.4 + 0.2, 1.5).a * exp(-pow((d.x * 0.7 + d.z * 0.5 - 0.1) * 3.0, 2.0)); c += vec3(0.16, 0.2, 0.36) * river * uSky.y * (1.0 - cover);
        float m = dot(d, uMoon), disc = smoothstep(0.99925, 0.99945, m), bite = smoothstep(0.99915, 0.99955, dot(d, normalize(uMoon + vec3(0.016, 0.006, 0.0))));
        c += vec3(0.5, 0.6, 0.85) * (pow(max(m, 0.0), 40.0) * 0.14 + pow(max(m, 0.0), 400.0) * 0.22) * uSky.y; c = mix(c, vec3(1.0, 0.98, 0.9), disc * (1.0 - bite * 0.88) * uSky.y);
    }
    if (d.y < 0.3) {
        // heaped banks far out, flat below and round on top
        float t = uTime * 0.0004, b = textureLod(uNoise, vec2(around * 3.0 + t, 0.21), 1.0).a * 0.6 + textureLod(uNoise, vec2(around * 11.0 + t * 2.0, d.y * 1.6 + 0.4), 0.6).a * 0.3 + textureLod(uNoise, vec2(around * 31.0, d.y * 4.0), 0.0).a * 0.12, top = (b - 0.42 + uSky.x * 0.16) * 0.52;
        float bank = smoothstep(0.0, 0.022, top - d.y) * smoothstep(0.012, 0.05, d.y); c = mix(c, mix(mix(uShade, uHaze, 0.45), uLit, smoothstep(0.1, 0.0, top - d.y) * 0.75 + 0.12), bank * 0.8 * clearAir);
        for (int i = 2; i >= 0; i--) {
            float f = float(i), ridge = textureLod(uNoise, vec2(around * (3.0 + f) + f * 0.43, 0.63 + f * 0.17), 1.0).a * 0.62 + textureLod(uNoise, vec2(around * (9.0 + f * 3.0), 0.3 + f * 0.2), 0.6).a * 0.26 + textureLod(uNoise, vec2(around * 37.0, 0.9 - f * 0.1), 0.0).a * 0.1, y = (ridge - 0.47) * (0.2 + f * 0.1) + f * 0.004;
            vec3 rock = mix(mix(uTop, uShade, 0.62) * 0.94, uHaze, 0.42 + f * 0.17 + smoothstep(0.06, 0.0, d.y) * 0.3); rock += uGlow * 0.05 * smoothstep(0.012, 0.0, y - d.y);
            c = mix(c, rock, smoothstep(-0.0008, 0.0012, y - d.y) * 0.9 * clearAir);
        }
    }
    if (uSky.w > 0.01) { float a = acos(clamp(dot(d, -normalize(vec3(uDisc.x, 0.12, uDisc.z))), -1.0, 1.0)), k = (a - 0.66) / 0.075; if (k > 0.0 && k < 1.0) c += clamp(vec3(1.0 - abs(k - 0.86) * 3.6, 1.0 - abs(k - 0.52) * 3.4, 1.0 - abs(k - 0.18) * 3.8), 0.0, 1.0) * 0.3 * uSky.w * smoothstep(0.0, 0.3, k) * smoothstep(1.0, 0.7, k) * smoothstep(-0.02, 0.1, d.y); }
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
            uniform float uTime; uniform vec4 uAir; uniform vec2 uMiddle; uniform sampler2D uFloor; varying vec3 vP; varying float vDeep;
            ${WAVES_GLSL}
            void main(){
                vec3 q = position + vec3(uMiddle.x, 0.0, uMiddle.y);  // the fine part goes where you go
                vec2 uv = (q.xz + ${HALF.toFixed(1)} + 0.5) / ${GRID}.0;
                vDeep = max(abs(q.x), abs(q.z)) > ${(HALF - 1).toFixed(1)} ? 24.0 : -texture2D(uFloor, uv).r;
                q.y = wave(q.xz, uTime).x * uAir.x * calm(vDeep) * hush(q.xz) * (1.0 - smoothstep(120.0, 320.0, length(position.xz)));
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
                vec2 lean = wave(at, uTime).yz * uAir.x * calm(deep) * (1.0 - still_);
                vec2 fine = texture2D(uNoise, at * 0.052 + vec2(uTime * 0.012, uTime * 0.017)).rg + texture2D(uNoise, at * 0.131 - vec2(uTime * 0.021, uTime * 0.011)).rg - 1.0;
                lean += fine * 0.27 * (1.0 - cave * 0.45) / (1.0 + dist * 0.022);
                // broad cat's-paws where the wind touches down, so open water is never one flat texture
                float gust = texture2D(uNoise, at * 0.009 + uTime * vec2(0.0016, 0.0009)).a; lean *= 0.72 + gust * 0.7;
                if (uAir.y > 0.02 && uUnder < 0.5 && dist < 40.0) for (int i = 0; i < 2; i++) {  // rain: a ring in some of the squares, each with its own beat
                    vec2 cell = at * (i == 0 ? 1.3 : 2.1) + float(i) * 7.7, id = floor(cell); float r = dot_(id), age = fract(uTime * 1.25 + r * 9.0); vec2 d = fract(cell) - 0.5 - (vec2(dot_(id + 3.1), dot_(id + 5.7)) - 0.5) * 0.4; float l = length(d) + 0.001;
                    lean += d / l * sin((l - age * 0.42) * 44.0) * smoothstep(0.07, 0.0, abs(l - age * 0.42)) * (1.0 - age) * step(1.0 - uAir.y * 0.85, dot_(id + floor(uTime * 1.25 + r * 9.0))) * 0.5 * smoothstep(40.0, 16.0, dist);
                }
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
                    vec3 over = grade(sky(r, 0.8));
                    if (cave > 0.0) {  // no sky under the hill: the lake shows dark rock, and every crystal as a long bright streak
                        vec3 q = vec3(0.07, 0.08, 0.19);
                        for (int i = 0; i < ${GLOWS}; i++) { vec3 l = uGlows[i].xyz - vP; l.y = abs(l.y) + 0.4; float d = length(l), k = max(0.0, dot(r, l / d)); q += uGlowC[i] * (pow(k, 90.0) * 1.5 + pow(k, 9.0) * 0.28) * smoothstep(26.0, 8.0, d); }
                        over = mix(over, q, cave); mirror = mix(mirror, 0.16 + 0.84 * mirror, cave);
                    }
                    col = mix(below, over, clamp(mirror, 0.0, 0.92));
                    float s = max(dot(r, uSun), 0.0) * (1.0 - cave);
                    col += uBeam * (pow(s, 420.0) * 1.6 + pow(s, 60.0) * 0.13);
                    // sparks on the ripples all along the way to the sun, and threads of light that live in the surface itself
                    float path = pow(max(0.0, dot(normalize(vec3(view.x, 0.0, view.z)), normalize(vec3(uSun.x, 0.0, uSun.z)))), 10.0), grain = texture2D(uNoise, at * 0.31 + uTime * vec2(0.03, -0.021)).r * texture2D(uNoise, at * 0.23 - uTime * vec2(0.024, 0.017)).g;
                    col += uBeam * smoothstep(0.4, 0.52, grain) * path * smoothstep(3.0, 14.0, dist) * 0.55 * (1.0 - cave) * (1.0 - uAir.y);
                    float web = net(at * 0.62, uTime * 0.8, max(0.0, log2(dist * 0.07)));
                    col += mix(uShallow, vec3(1.0), 0.35) * uDayC * (smoothstep(0.2, 0.6, web) * 0.2 - 0.02) * smoothstep(60.0, 6.0, dist) * (0.4 + 0.6 * smoothstep(9.0, 1.0, deep)) * (1.0 - cave) * facing;
                    col += uShallow * uDayC * (gust - 0.45) * 0.16 * (1.0 - cave);
                    // light coming through the thin tops of waves
                    col += uShallow * uDayC * smoothstep(0.03, 0.34, vP.y) * (0.13 + 0.16 * max(0.0, dot(view, uSun)));
                    foam += smoothstep(0.42, 0.8, vP.y + (gust - 0.5) * 0.4) * smoothstep(0.5, 0.7, texture2D(uNoise, at * 0.21 + uTime * 0.02).a) * 0.8;  // white tops, only when it blows
                    // foam where the sea meets the sand: a line that comes and goes, broken up by noise
                    float speck = texture2D(uNoise, at * 0.17 + uTime * 0.01).a * 0.6 + texture2D(uNoise, at * 0.53 - uTime * 0.017).a * 0.4;
                    float line = deep + vP.y, swash = 0.16 + 0.12 * sin(uTime * 0.9 + at.x * 0.16 + speck * 4.0);
                    foam += smoothstep(swash + 0.2, swash - 0.06, line) * smoothstep(0.3, 0.62, speck + 0.2);
                    foam += smoothstep(0.12, 0.0, abs(line - 0.75 - 0.3 * sin(uTime * 0.7 + at.x * 0.11))) * smoothstep(0.5, 0.68, speck) * 0.6;
                    col = mix(col, vec3(0.97, 1.0, 1.0) * mix(vec3(1.0), uDayC, 0.75), clamp(foam, 0.0, 0.92));
                    col = mix(col, grade(uHaze), (1.0 - exp(-dist * (0.0034 + uAir.z * 0.03))) * (1.0 - uCave));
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
                    col += uBeam * (pow(s, 160.0) * 1.2 + pow(s, 14.0) * 0.22);
                    // the same threads of light that dance on the sand gather here first
                    float shine = net(at, uTime, max(0.0, log2(dist * 0.06))); col += uShallow * uDayC * (shine - 0.12) * (0.5 + 0.9 * max(0.0, dot(view, uSun))) * smoothstep(48.0, 8.0, dist) * (1.0 - cave);
                    col += vec3(0.8, 1.0, 1.0) * uDayC * clamp(foam, 0.0, 0.8) * 0.35;
                    vec3 keep = exp(-uAbsorb * dist * 1.25) * (1.0 - smoothstep(uReach * 0.35, uReach * 0.85, dist));
                    col = col * keep + grade(farAway(view, down_)) * (1.0 - keep);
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
                    if (k > 0.0) c = mix(c, sky(d, 1.0), k);
                }
                else if (d.y < 0.0) c = mix(waterGlow(5.0, 0.3), uHaze, smoothstep(-0.14, -0.05, d.y));  // haze to well below the edge of the sea, which shows from a height
                else { c = heaven(d); c += uGlow * vec3(1.0, 1.1, 1.3) * smoothstep(0.9991, 0.9996, dot(d, uDisc)) * step(0.004, d.y); c = mix(c, uHaze, max(smoothstep(0.035, 0.0, d.y) * 0.6, uAir.z * smoothstep(0.35, 0.0, d.y))); }
                gl_FragColor = vec4(grade(c) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0, 1.0);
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
        fragmentShader: `uniform float uTime, uShine; uniform vec3 uShallow, uAbsorb, uBeam; uniform sampler2D uNoise; varying vec2 vUv; varying float vA, vDist, vK;
            void main(){
                float edge = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x), streak = 0.25 + 1.25 * texture2D(uNoise, vec2(vUv.x * 0.21 + vK * 0.17, uTime * 0.011 + vUv.y * 0.02)).a * (0.7 + 0.3 * sin(vUv.x * 23.0 + vK));
                float a = edge * streak * vA * smoothstep(0.0, 0.06, vUv.y) * pow(1.0 - vUv.y, 1.35) * smoothstep(2.0, 9.0, vDist) * smoothstep(40.0, 22.0, vDist);
                gl_FragColor = vec4(mix(uShallow, vec3(1.0, 0.97, 0.82), 0.45 * (1.0 - vUv.y)) * uBeam * exp(-uAbsorb * vDist) * a * 0.3 * uShine, 1.0);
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
