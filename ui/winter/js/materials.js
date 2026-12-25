// The materials of Winterlight. Each is a normal lit material with named additions: tile variation, peeling paint,
// snow that settles on what faces up, rooms behind glass, splatted ground. Which object uses what is listed in
// design/winterlight-materials.md. Everything shares one set of uniforms, U.
import { TILES } from './bake.js';
const THREE = window.THREE;

export const MAP = 116;            // metres covered by the glow, ground and trail maps, centred on the square
export const U = {
    uLeaf: { value: 2 },             // needles: sky light, standing in for the reflection map they do not read
    uTime: { value: 0 }, uWind: { value: 0.4 }, uSnow: { value: 1 }, uGlow: { value: null }, uGlowOn: { value: 1 }, uNoise: { value: null }, uGround: { value: null }, uTrail: { value: null },
    uTrailPx: { value: 1 / 2048 }, uSunDir: { value: new THREE.Vector3(0, 0.1, -1) }, uSunFog: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uFog: { value: 0.009 }, uRooms: { value: null }, uRoomPower: { value: 1 }, uEye: { value: new THREE.Vector3() },
    uFloor: { value: 0 }, uTintS: { value: new THREE.Vector3(1, 1, 1) }, uTintC: { value: new THREE.Vector3(1, 1, 1) }, uTintE: { value: new THREE.Vector3(1, 1, 1) }, uTintR: { value: new THREE.Vector3(1, 1, 1) },   // each region's own snow, paving and earth
};
export const lin = hex => new THREE.Color(hex).convertSRGBToLinear();

const PARS_V = 'varying vec3 vW; varying vec3 vWN; uniform float uTime; uniform float uWind;\n';
const PARS_F = `varying vec3 vW; varying vec3 vWN; uniform float uTime, uSnow, uGlowOn, uFog, uFloor; uniform sampler2D uGlow, uNoise; uniform vec3 uSunDir, uSunFog, uHaze, uEye;
vec3 haze(vec3 c) { vec3 d = vW - uEye; float l = length(d); d /= max(l, .001);
    // thicker low down, and coloured by the low sun when looking towards it
    float f = 1. - exp(-l * uFog * (.35 + .65 * exp(-max(vW.y, 0.) * .05)) - l * l * uFog * uFog * .35); float s = max(dot(d, uSunDir), 0.); return mix(c, uHaze + uSunFog * (pow(s, 6.) * .8 + .12 * s), clamp(f, 0., 1.)); }
vec3 lampGlow() { return texture2D(uGlow, vW.xz / ${MAP}. + .5).rgb * uGlowOn * exp(-max(0., vW.y - uFloor - 1.4) * .42); }
`;
const FOG = '#include <fog_fragment>', swap = (s, a, b) => { if (!s.includes(a)) throw new Error('No ' + a + ' in this shader'); return s.replace(a, b); };

// o.pars/colour/normal/rough/emit: GLSL added at those points. o.vert: moves `transformed`. o.lit false: unlit material
export function patch(m, o = {}) {
    const key = o.key || JSON.stringify([o.snow, o.tiles, o.pars, o.colour, o.vert]);
    m.fog = false;                 // ours replaces it
    m.customProgramCacheKey = () => 'winter' + key;
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, U, o.uniforms);
        let v = s.vertexShader, f = s.fragmentShader; const lit = f.includes('#include <lights_fragment_end>');
        v = PARS_V + (o.parsV || '') + v;
        if (o.vert) v = swap(v, '#include <begin_vertex>', '#include <begin_vertex>\n' + o.vert);
        v = swap(v, '#include <project_vertex>', `#include <project_vertex>
            vec4 wp = vec4(transformed, 1.); vec3 wn = ${lit || o.matt ? 'objectNormal' : 'vec3(0., 1., 0.)'};
            #ifdef USE_INSTANCING
                wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
            #endif
            vW = (modelMatrix * wp).xyz; vWN = normalize(mat3(modelMatrix) * wn); ${o.vertEnd || ''}`);
        f = swap(f, '#include <common>', '#include <common>\n' + PARS_F + (o.tiles ? TILES[o.tiles] : '') + (o.pars || ''));
        f = swap(f, '#include <color_fragment>', '#include <color_fragment>\n' + (o.colour || ''));
        if (lit) {
            f = swap(f, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough || ''}`);
            f = swap(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal || ''}\n${o.snow ? SETTLE : ''}`);
            f = swap(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.emit || ''));
            f = swap(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += lampGlow() * material.diffuseColor;' + (o.lightEnd || ''));
        }
        // matt things lit at their corners (Lambert): the same lamp glow, and the same light on both sides of a card
        if (o.matt) { v = '#undef DOUBLE_SIDED\n' + v; f = '#undef DOUBLE_SIDED\n' + f; // one shadow mask covers sun and lamps here, so it only dims
            f = swap(f, 'getShadowMask()', 'mix(.3, 1., getShadowMask())'); f = swap(f, '#include <aomap_fragment>', '#include <aomap_fragment>\n' + o.matt); }
        f = swap(f, FOG, (o.end || '') + '\ngl_FragColor.rgb = haze(gl_FragColor.rgb);');
        s.vertexShader = v; s.fragmentShader = f;
    };
    return m;
}

// Snow accumulation: anything facing up turns to snow, its edge broken up by noise. vTile.z is how much this piece may hold
const SETTLE = `{ vec3 wn = normalize(vWN); float edge = texture2D(uNoise, vW.xz * .21 + vW.y * .13).r * .5 + texture2D(uNoise, vW.xz * 1.7).g * .12;
    float lay = smoothstep(.62, .82, wn.y * (faceDirection) + (edge - .3) * .55) * vTile.z * uSnow; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .85, .95), lay); roughnessFactor = mix(roughnessFactor, .82, lay); metalnessFactor *= 1. - lay; normal = normalize(mix(normal, normalize(vNormal) * faceDirection, lay * .8)); }`;

// Baked surface: normal from rg, roughness from b, and every tile tinted on its own. aTile: x seed, y wear, z snow
const SURFACE = {
    parsV: 'attribute vec3 aTile; varying vec3 vTile;\n', vertEnd: 'vTile = aTile;',
    normal: `{ vec4 q = texture2D(uNrm, vUv); vec2 xy = q.xy * 2. - 1.; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 a = dFdx(vUv), b = dFdy(vUv); vec3 N = normal; vec3 p1 = cross(dy, N), p0 = cross(N, dx);
        vec3 T = p1 * a.x + p0 * b.x, B = p1 * a.y + p0 * b.y; float k = max(dot(T, T), dot(B, B)); k = k == 0. ? 0. : inversesqrt(k); normal = normalize(T * xy.x * k * bumpy + B * xy.y * k * bumpy + N); }`,
    rough: 'roughnessFactor *= texture2D(uNrm, vUv).b * tileRough;',
};
const VARY = { shingles: ['.16', '.26', '.3'], planks: ['.05', '.2', '.18'], stone: ['.05', '.18', '.12'] };
function surface(tex, tiles, { snow = true, peel = false, vary = VARY[tiles], ...mat } = {}) {
    return patch(new THREE.MeshStandardMaterial({ map: tex.map, vertexColors: true, roughness: 1, ...mat }), {
        ...SURFACE, key: 'surface' + tiles + snow + peel, tiles, snow, uniforms: { uNrm: { value: tex.nrm } },
        pars: 'varying vec3 vTile; uniform sampler2D uNrm; float tileRough, bumpy, paint;',
        // hue, brightness and roughness of each single shingle, plank or stone
        colour: `bumpy = 1.; vec4 tl = tile(vUv); vec3 rv = fract(sin(vec3(dot(tl.xy, vec2(12.9, 78.2)), dot(tl.xy, vec2(39.3, 11.1)), dot(tl.xy, vec2(73.1, 52.2))) + vTile.x * 9.7) * 43758.5);
            diffuseColor.rgb *= 1. + (rv.x - .5) * ${vary[1]} * 2.; diffuseColor.r *= 1. + (rv.y - .5) * ${vary[0]} * 2.; diffuseColor.b *= 1. - (rv.y - .5) * ${vary[0]} * 2.; tileRough = 1. - rv.z * ${vary[2]};
            // weather: darker streaks and damp near the ground
            diffuseColor.rgb *= mix(1., .55 + .6 * texture2D(uNoise, vec2(vW.x + vW.z, vW.y * .25) * .3).r, .55);
            ${peel ? PEEL : ''}`,
    });
}
// Peeling paint: a paint layer over the wood, gone wherever the mask falls below this piece's wear. The lip casts a thin dark line
const PEEL = `{ vec3 wood = texture2D(map, vUv).rgb; wood *= wood; float m = texture2D(uNoise, vUv * vec2(.9, 1.7) + vTile.x).r * .72 + texture2D(uNoise, vUv * vec2(3.1, 7.) + vTile.x).a * .28; float e = min(tl.w, 1. - tl.w); m -= smoothstep(.16, 0., e) * .1;
    float w = mix(.2, .66, vTile.y); paint = smoothstep(w, w + .025, m); float lip = smoothstep(w - .03, w, m) * (1. - paint); vec3 col = vColor * (.75 + .4 * texture2D(map, vUv).g) * (.92 + rv.x * .16);
    diffuseColor.rgb = mix(wood * .95 * (1. - lip * .6), col, paint); tileRough = mix(1., .62 + .25 * m, paint); bumpy = mix(1.2, .45, paint); }`;

// Interior mapping: the eye's ray goes on through the glass into a room that is only sums and one picture sheet
const ROOM = `
    uniform sampler2D uRooms; uniform float uRoomPower; varying vec4 vRoom; varying vec2 vPane;
    vec3 roomAt(vec3 d, out float frost) {
        vec2 size = vRoom.xy; float seed = vRoom.z, kind = floor(vRoom.w), lit = fract(vRoom.w) * 1.25; vec3 R = vec3(size.x * 2.3 + 1., 2.7, 2.6 + seed);
        vec3 q = vec3(vPane.x * size.x + (R.x - size.x) * (.25 + seed * .5), vPane.y * size.y + .8, 0.); d.z = max(d.z, .02);
        vec3 t3 = (step(0., d) * R - q) / (d + vec3(equal(d, vec3(0.))) * 1e-4); float t = min(t3.x, min(t3.y, t3.z)); vec3 h = q + d * t, c;
        if (t == t3.z) { vec2 uv = clamp(h.xy / R.xy, .004, .996); c = texture2D(uRooms, vec2((kind + uv.x) * .25, .5 + uv.y * .5)).rgb; }
        else if (t == t3.y) { c = d.y < 0. ? mix(vec3(.20, .10, .05), vec3(.30, .17, .09), step(.1, fract(h.x * 3.))) : vec3(.16, .09, .05) * (.6 + .4 * step(.25, fract(h.z * 1.6)));
            if (d.y < 0.) c = mix(c, vec3(.34, .07, .06), step(length((h.xz - R.xz * .5) / vec2(R.x * .3, R.z * .28)), 1.)); }
        else c = mix(vec3(.36, .22, .13), vec3(.46, .31, .19), step(.12, fract(h.y * 2.4)));
        // lamp in the middle of the ceiling, and a fire that flickers on the back wall of rooms that have one
        vec3 lamp = vec3(R.x * .5, R.y * .82, R.z * .45), v = h - lamp; float shine = 1.9 / (.7 + dot(v, v)); float fl = kind < .5 ? (.8 + .2 * sin(uTime * 9. + seed * 40.) * sin(uTime * 5.3)) : 0.;
        vec3 f = h - vec3(R.x * .5, .5, R.z); c *= vec3(1., .74, .44) * (.32 + shine) + vec3(1., .36, .10) * fl * 1.7 / (.35 + dot(f, f));
        // furniture and people stand on their own plane, nearer than the wall
        float tm = (R.z * .55 - q.z) / d.z; if (tm < t) { vec3 m = q + d * tm; float mv = kind > 2.5 ? sin(uTime * .35 + seed * 30.) * .16 : sin(uTime * .8 + seed * 20.) * .006; vec2 uv = m.xy / R.xy + vec2(mv, 0.);
            if (uv.x > .005 && uv.x < .995 && uv.y > .005 && uv.y < .995) { vec4 s = texture2D(uRooms, vec2((kind + uv.x) * .25, uv.y * .5)); vec3 e = m - lamp; c = mix(c, s.rgb * vec3(1., .72, .44) * (.25 + 1.5 / (.7 + dot(e, e))), step(.5, s.a)); } }
        float fold = .5 + .5 * sin(vPane.x * size.x * 42.), cur = smoothstep(.30, .27, min(vPane.x, 1. - vPane.x) + (1. - vPane.y) * .10 * sin(seed * 9.));
        c = mix(c, mix(vec3(.42, .10, .08), vec3(.62, .42, .22), step(.5, seed)) * (.35 + fold * .55), cur);
        vec2 b = min(vPane, 1. - vPane) * size; frost = smoothstep(.2, 0., min(b.x, b.y) + (texture2D(uNoise, vPane * size * .9 + seed).r - .45) * .42) * .75;
        return c * mix(lit, lit * .6, frost) * uRoomPower;
    }`;

export function createMaterials(tex) {
    U.uNoise.value = tex.noise.map;
    U.uRooms.value = roomSheet();
    const M = {
        wood: surface(tex.planks, 'planks'), painted: surface(tex.planks, 'planks', { peel: true }), roof: surface(tex.shingles, 'shingles', { side: THREE.DoubleSide }), stone: surface(tex.stone, 'stone'),
        cloth: patch(new THREE.MeshStandardMaterial({ map: tex.cloth.map, vertexColors: true, roughness: 1, side: THREE.DoubleSide }), { ...SURFACE, key: 'cloth', snow: true, uniforms: { uNrm: { value: tex.cloth.nrm } }, pars: 'varying vec3 vTile; uniform sampler2D uNrm; float tileRough, bumpy;', colour: 'tileRough = 1.; bumpy = .6; diffuseColor.rgb *= mix(vec3(1.), vec3(1.9, 1.75, 1.5), step(.5, fract(vUv.x * 1.6)) * vTile.y);' }),
        iron: patch(new THREE.MeshStandardMaterial({ color: lin(0x5E6672), roughness: 0.48, metalness: 0.85, vertexColors: true }), { key: 'plain', snow: true, parsV: SURFACE.parsV, vertEnd: SURFACE.vertEnd, pars: 'varying vec3 vTile;' }),
        // satin things of any colour: cups, candy, snowman's coal
        plain: patch(new THREE.MeshStandardMaterial({ roughness: 0.6, vertexColors: true }), { key: 'plain', snow: true, parsV: SURFACE.parsV, vertEnd: SURFACE.vertEnd, pars: 'varying vec3 vTile;' }),
        // heaped snow: roof slabs, drifts, the snowman
        drift: patch(new THREE.MeshStandardMaterial({ map: tex.snow.map, roughness: 1, vertexColors: true, side: THREE.DoubleSide }), { ...SURFACE, key: 'drift', uniforms: { uNrm: { value: tex.snow.nrm } }, pars: 'varying vec3 vTile; uniform sampler2D uNrm; float tileRough, bumpy;' + GLINT, colour: 'tileRough = 1.; bumpy = .8;', lightEnd: SOFTSNOW }),
        icicle: patch(new THREE.MeshStandardMaterial({ color: lin(0xCFE8F6), roughness: 0.08, metalness: 0, transparent: true, opacity: 0.62, vertexColors: true }), { key: 'icicle' }),
        window: patch(new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.12, metalness: 0 }), {
            key: 'window', parsV: 'attribute vec4 aRoom; varying vec4 vRoom; varying vec2 vPane;\n', vertEnd: 'vRoom = aRoom; vPane = uv;', pars: ROOM,
            emit: `{ vec3 n = normalize(vWN), r = normalize(cross(vec3(0., 1., 0.), n)), d = normalize(vW - uEye); float frost; vec3 c = roomAt(vec3(dot(d, r), d.y, -dot(d, n)), frost); totalEmissiveRadiance += c * (1. - frost * .4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .65, .75), frost); roughnessFactor = mix(roughnessFactor, .8, frost); }`,
        }),
        gold: patch(new THREE.MeshStandardMaterial({ color: lin(0xFFC252), roughness: 0.3, metalness: 0.72 }), { key: 'bare' }),
        silver: patch(new THREE.MeshStandardMaterial({ color: lin(0xDCE4EC), roughness: 0.16, metalness: 1 }), { key: 'bare' }),
        glass: patch(new THREE.MeshPhysicalMaterial({ color: lin(0xC22A34), roughness: 0.05, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 }), { key: 'bare' }),
    };
    M.clay = patch(new THREE.MeshStandardMaterial({ roughness: 0.86, vertexColors: true }), { key: 'plain', snow: true, parsV: SURFACE.parsV, vertEnd: SURFACE.vertEnd, pars: 'varying vec3 vTile;' });
    M.trunk = patch(new THREE.MeshStandardMaterial({ map: tex.planks.map, color: lin(0xB4AAA2), roughness: 0.95 }), { key: 'trunk', colour: 'diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.33))), diffuseColor.rgb, .45) * vec3(1., .9, .82); diffuseColor.rgb *= .5 + texture2D(uNoise, vW.xz * .4 + vW.y * .35).r;' });
    M.wind = 'float sway = uWind * (.5 + .5 * sin(uTime * .9 + wpos.x * .13 + wpos.z * .09)); transformed.x += sin(uTime * 1.9 + wpos.x * .7 + position.y) * sway * bend * .05; transformed.z += cos(uTime * 1.5 + wpos.z * .6 + position.x) * sway * bend * .035;';
    return M;
}

// Tiny facets that catch the light as you move, and light that has travelled a little way through the snow
const GLINT = `vec3 snowGlint(vec3 view, vec3 light, vec2 at) { float a = texture2D(uNoise, at * 3.1).g, b = texture2D(uNoise, at * 3.7 + view.xz * .6).g; return light * smoothstep(1.62, 1.8, a + b) * smoothstep(26., 5., length(vW - uEye)); }`;
const SOFTSNOW = `
    { float back = max(0., dot(normalize(vWN), -uSunDir) * .5 + .3); reflectedLight.directDiffuse += uSunFog * .10 * back * vec3(1., .92, .95) * material.diffuseColor;
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directSpecular += snowGlint(normalize(vW - uEye), reflectedLight.directDiffuse * 1.6 + lampGlow() * 1.2, vW.xz);
      #endif
    }`;

// The ground: snow, cobbles, earth and rock, chosen by the painted map, the slope and noise, then pressed by the trail map
export function groundMaterial(tex) {
    return patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
        key: 'ground', uniforms: { sMap: { value: tex.snow.map }, sNrm: { value: tex.snow.nrm }, cMap: { value: tex.cobbles.map }, cNrm: { value: tex.cobbles.nrm }, rMap: { value: tex.rock.map }, rNrm: { value: tex.rock.nrm } },
        pars: `uniform vec3 uTintS, uTintC, uTintE, uTintR; uniform sampler2D sMap, sNrm, cMap, cNrm, rMap, rNrm, uGround, uTrail; uniform float uTrailPx; float gRough, gSnow; vec3 gN; ${GLINT}
            vec3 dec(vec3 c) { return c * c * (c * .305 + .695); }`,
        colour: `{ vec2 p = vW.xz, m = p / ${MAP}. + .5; vec4 gm = texture2D(uGround, m); vec3 g = gm.rgb; vec4 n1 = texture2D(uNoise, p * .045), n2 = texture2D(uNoise, p * .31); vec3 wn = normalize(vWN);
            vec2 in_ = step(abs(m - .5), vec2(.498)); float inside = in_.x * in_.y, banks = smoothstep(.02, .18, gm.a) * inside, packed = smoothstep(.2, .95, gm.a) * inside * (.75 + .5 * n2.r); g = mix(vec3(0., 1., 0.), g, inside);
            float tr = texture2D(uTrail, m).r * inside, tx = (texture2D(uTrail, m + vec2(uTrailPx, 0.)).r - texture2D(uTrail, m - vec2(uTrailPx, 0.)).r) * inside, ty = (texture2D(uTrail, m + vec2(0., uTrailPx)).r - texture2D(uTrail, m - vec2(0., uTrailPx)).r) * inside;
            // the same snow at two sizes, so its repeat never shows
            vec4 s1 = texture2D(sMap, p * .19), s2 = texture2D(sMap, p * .057 + .37), sn = texture2D(sNrm, p * .19), sn2 = texture2D(sNrm, p * .057 + .37), co = texture2D(cMap, p * .3), cn = texture2D(cNrm, p * .3);
            vec3 snow = dec(mix(s1.rgb, s2.rgb, .5)) * mix(.9, 1.03, n1.r) * uTintS;
            // swept streets: snow stays in the joints and in patches
            float street = smoothstep(.35, .62, g.r + (n2.r - .5) * .5), keep = smoothstep(.36, .60, n1.r * .55 + n2.r * .42 + (1. - co.a) * .30 - g.r * .10); gSnow = 1. - street * (1. - keep);
            float melt = smoothstep(.3, .7, g.b + (n2.a - .5) * .6), steep = smoothstep(.79, .69, wn.y + (n1.r - .5) * .34 + (n2.r - .5) * .1);
            vec3 cob = dec(co.rgb) * mix(.7, 1.12, n1.a) * .82 * uTintC, earth = mix(vec3(.052, .036, .026), vec3(.12, .085, .055), n2.r) * uTintE;
            vec3 c = mix(cob, snow, gSnow); vec2 b = mix(cn.xy * 2. - 1., (sn.xy + sn2.xy - 1.) * .9, gSnow); gRough = mix(cn.b, sn.b, gSnow);
            c = mix(c, earth, melt * (1. - street)); gSnow *= 1. - melt; gRough = mix(gRough, .7, melt);
            steep *= 1. - banks;
            if (steep > .01) { // rock seen from the side it faces, at two sizes, with snow caught on its ledges
                float sideX = smoothstep(.35, .65, abs(wn.x) / (abs(wn.x) + abs(wn.z) + .001)); vec2 ra = vec2(p.x, vW.y) * .13, rb = vec2(p.y, vW.y) * .13; vec3 ro = dec(mix(texture2D(rMap, ra).rgb, texture2D(rMap, rb).rgb, sideX)); vec4 rn = mix(texture2D(rNrm, ra), texture2D(rNrm, rb), sideX); float big = mix(texture2D(rMap, ra * .27).g, texture2D(rMap, rb * .27).g, sideX);
                ro *= (.55 + big * 1.1) * uTintR; ro = mix(ro, snow, smoothstep(.56, .70, rn.y + (n2.a - .5) * .25) * .8); c = mix(c, ro * .85, steep); b = mix(b, rn.xy * 2. - 1., steep); gSnow *= 1. - steep; }
            // the sleigh run: snow ridden smooth
            c *= mix(vec3(1.), vec3(.74, .82, .93), packed * gSnow); b *= 1. - packed * .6; gRough = mix(gRough, .5, packed * gSnow * .7);
            // pressed snow is darker, bluer, smoother, and has a rim
            float press = tr * gSnow; c *= mix(vec3(1.), vec3(.60, .70, .84), press * .85); gRough = mix(gRough, .55, press * .5); b += vec2(tx, ty) * 1.7 * gSnow;
            gN = normalize(wn + vec3(b.x, 0., b.y)); diffuseColor.rgb = c * mix(.35, 1., g.g); }`,
        rough: 'roughnessFactor = gRough;', normal: 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);',
        lightEnd: `{ float back = max(0., dot(gN, -uSunDir) * .5 + .3); reflectedLight.directDiffuse += uSunFog * .10 * back * material.diffuseColor * gSnow; reflectedLight.directSpecular += snowGlint(normalize(vW - uEye), reflectedLight.directDiffuse * 1.6 + lampGlow() * 1.2, vW.xz) * gSnow; }`,
    });
}

// Four back walls (top row) and what stands in front of each (bottom row, cut out)
function roomSheet() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), W = 256;
    const r = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); }, o = (col, a, b, p, q = p) => { x.fillStyle = col; x.beginPath(); x.ellipse(a, b, p, q, 0, 0, 7); x.fill(); };
    ['#8a5a38', '#7a5a48', '#6d6248', '#8f6b45'].forEach((col, k) => { r(col, k * W, 0, W, W); for (let i = 0; i < 9; i++) r('rgba(0,0,0,.12)', k * W + i * 29, 0, 3, W); r('#4a2c1a', k * W, 190, W, 6); r('rgba(0,0,0,.18)', k * W, 196, W, 60); });
    // fire
    r('#7c7470', 78, 96, 100, 160); for (let i = 0; i < 26; i++) r(i % 2 ? '#8f8681' : '#6a625e', 80 + (i % 5) * 20 + (Math.floor(i / 5) % 2) * 6, 98 + Math.floor(i / 5) * 26, 16, 20); r('#120a08', 98, 160, 60, 80); o('#ff7a22', 128, 218, 24, 26); o('#ffc04a', 128, 224, 14, 18); r('#4a2c1a', 66, 88, 124, 12); [80, 104, 150, 172].forEach((a, i) => { r(['#b3322e', '#2f6b57'][i % 2], a, 100, 9, 20); r('#efe6d6', a - 1, 98, 11, 5); });
    o('#d9b36a', 128, 52, 26, 26); o('#5d7f9a', 128, 52, 20, 20); r('#c9a24a', 30, 60, 26, 34); r('#c9a24a', 200, 60, 26, 34);
    // shelves
    for (let s = 0; s < 4; s++) { r('#4a2c1a', W + 24, 62 + s * 44, 208, 6); for (let i = 0; i < 13; i++) { const h = 16 + (i * 7 + s * 5) % 18; r(['#b3322e', '#2f6b57', '#c58a2e', '#35608f', '#d8cbb2'][(i * 3 + s) % 5], W + 28 + i * 15.5, 62 + s * 44 - h, 11, h); } }
    // a small tree of their own
    x.fillStyle = '#23523c'; [[128, 40, 60], [128, 78, 78], [128, 120, 96]].forEach(([a, b, w]) => { x.beginPath(); x.moveTo(2 * W + a, b); x.lineTo(2 * W + a - w * 0.7, b + 74); x.lineTo(2 * W + a + w * 0.7, b + 74); x.fill(); }); r('#5a3a22', 2 * W + 120, 194, 16, 40); for (let i = 0; i < 30; i++) { const b = 60 + (i * 37) % 130, w = (b - 30) * 0.42; o(['#ffd36a', '#ff6a5a', '#8fd0ff', '#fff3c8'][i % 4], 2 * W + 128 + Math.sin(i * 5.1) * w, b, 4); } o('#ffe9a0', 2 * W + 128, 38, 8); r('#b3322e', 2 * W + 60, 214, 34, 28); r('#35608f', 2 * W + 166, 220, 30, 22);
    // a kitchen
    r('#6a625e', 3 * W + 30, 120, 90, 136); r('#120a08', 3 * W + 46, 160, 56, 46); o('#ff8a32', 3 * W + 74, 196, 22, 10); r('#d8cbb2', 3 * W + 136, 170, 100, 12); r('#4a2c1a', 3 * W + 140, 182, 92, 70); for (let i = 0; i < 5; i++) o('#c98a4a', 3 * W + 152 + i * 18, 164, 9, 7); for (let i = 0; i < 4; i++) { r('#2b2f3a', 3 * W + 146 + i * 24, 40, 2, 22); o('#b8773a', 3 * W + 147 + i * 24, 70, 9, 9); }
    // in front. Someone in each chair by the fire
    const y = 256, folk = (a, b, s, coat, hat) => { o(coat, a, b, 22 * s, 32 * s); o('#e6b48c', a, b - 38 * s, 13 * s); o(hat, a, b - 46 * s, 14 * s, 9 * s); };
    folk(52, y + 180, 1.1, '#35506f', '#b3322e'); r('#3a2114', 22, y + 150, 10, 106); r('#3a2114', 22, y + 214, 62, 12); folk(206, y + 184, 1, '#7a3b2c', '#efe6d6'); r('#3a2114', 226, y + 150, 10, 106); r('#3a2114', 174, y + 216, 62, 12);
    r('#4a2c1a', W + 60, y + 178, 136, 10); r('#4a2c1a', W + 72, y + 188, 8, 68); r('#4a2c1a', W + 176, y + 188, 8, 68); o('#efe6d6', W + 104, y + 170, 9, 9); o('#ffd98a', W + 148, y + 160, 5, 12); r('#efe6d6', W + 144, y + 166, 8, 14);
    r('#5b4a86', 2 * W + 14, y + 176, 64, 60); r('#6a5896', 2 * W + 10, y + 140, 16, 100); o('#efe6d6', 2 * W + 48, y + 176, 26, 9);
    folk(3 * W + 128, y + 176, 1.3, '#efe6d6', '#ffffff'); r('#efe6d6', 3 * W + 106, y + 190, 44, 66);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
