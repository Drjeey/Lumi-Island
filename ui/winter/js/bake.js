// Textures made on the graphics card at the start, once. Each recipe gives a colour (rgb) and a height (a); a second
// pass turns the height into a normal map with roughness beside it. All of them tile without a seam.
const THREE = window.THREE;

// Noise that repeats every `p` cells
export const NOISE = `
float h1(vec2 c, float p) { c = mod(c, p); return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 c, float p) { return vec2(h1(c, p), h1(c + 17.3, p)); }
float vn(vec2 x, float p) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h1(i, p), h1(i + vec2(1, 0), p), f.x), mix(h1(i + vec2(0, 1), p), h1(i + 1., p), f.x), f.y); }
float vn2(vec2 x, vec2 p) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); vec2 a = mod(i, p), b = mod(i + 1., p); return mix(mix(h1(a, 4096.), h1(vec2(b.x, a.y), 4096.), f.x), mix(h1(vec2(a.x, b.y), 4096.), h1(b, 4096.), f.x), f.y); }
float fbm(vec2 x, float p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(x, p); x *= 2.; p *= 2.; a *= .5; } return s; }
// distance to the nearest point, to the edge between cells, and that cell's own number
vec3 cells(vec2 x, float p) { vec2 n = floor(x), f = fract(x); float d1 = 9., d2 = 9., id = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), o = .5 + (h2(n + g, p) - .5) * .75; float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; id = h1(n + g + 3.7, p); } else if (d < d2) d2 = d; } return vec3(d1, d2 - d1, id); }
`;

// Which shingle, plank or stone a point is on. The live shader uses the same sums to tint each one by itself.
export const TILES = {
    // 8 x 8 to a repeat, laid in overlapping rows with rounded lower edges. xy: which, zw: where on it
    shingles: `vec4 tile(vec2 uv) { vec2 g = uv * 8.; float r = floor(g.y), f = fract(g.y), x = fract(g.x + .5 * mod(r, 2.)) - .5; float e = .34 * pow(abs(x) * 2., 3.); if (f < e) { r -= 1.; f += 1.; } float c = g.x + .5 * mod(r, 2.); return vec4(floor(c), r, fract(c) - .5, f); }`,
    // 8 planks to a repeat, each with one joint
    planks: `vec4 tile(vec2 uv) { float r = floor(uv.y * 8.), j = fract(sin(mod(r, 8.) * 91.7) * 437.5); return vec4(floor(uv.x - j), r, fract(uv.x - j), fract(uv.y * 8.)); }`,
    // 6 courses of 4 blocks
    stone: `vec4 tile(vec2 uv) { float r = floor(uv.y * 6.), c = uv.x * 4. + .5 * mod(r, 2.) + .22 * sin(mod(r, 6.) * 2.1); return vec4(floor(c), r, fract(c), fract(uv.y * 6.)); }`,
};

const RECIPES = {
    planks: { size: 1024, bump: 2.2, code: TILES.planks + `
        vec4 make(vec2 uv) {
            vec4 t = tile(uv); float r = mod(t.y, 8.), a = h1(vec2(r, 3.), 99.), b = h1(vec2(r, 8.), 99.);
            // the knot bends the grain that runs round it
            vec2 k = vec2((fract(uv.x - a + .5) - .5) * 5.2, (t.w - .3 - b * .4) * 1.0); float kn = exp(-dot(k, k) * 34.), ring = exp(-dot(k, k) * 9.);
            float bend = fbm(vec2(uv.x * 5., t.w * 1.5 + r * 7.), 5.) * 1.5 + ring * 1.6;
            float grain = .5 + .5 * sin((t.w * 5. + bend) * 9. + kn * 14.);
            float fine = vn2(vec2(uv.x * 14., uv.y * 420.), vec2(14., 420.)), pore = smoothstep(.72, .95, vn2(vec2(uv.x * 40., uv.y * 300.), vec2(40., 300.)));
            vec3 c = mix(vec3(.50, .37, .25), vec3(.80, .65, .47), .35 + grain * .4 + fine * .25);
            c = mix(c, vec3(.27, .17, .10), kn * .85 + pore * .28); c *= .86 + .28 * fbm(uv * 6., 6.);
            float e = min(t.w, 1. - t.w), j = min(t.z, 1. - t.z) * 8., gap = smoothstep(0., .055, e) * smoothstep(0., .05, j), wearing = smoothstep(.0, .2, e);
            // dark round the nails near each joint
            float nail = 0.; for (int s = 0; s < 2; s++) { vec2 q = vec2(min(t.z, 1. - t.z) * 8. - .28, t.w - (s == 0 ? .25 : .75)); nail = max(nail, smoothstep(.07, .035, length(q))); }
            c *= mix(.22, 1., gap) * mix(.82, 1., wearing) * (1. - nail * .65);
            return vec4(c, (.62 + grain * .12 + fine * .1 - kn * .15 - pore * .12) * mix(.1, 1., gap) - nail * .1);
        }`, rough: 'mix(.94, .72, c.a)' },
    shingles: { size: 1024, bump: 3.2, code: TILES.shingles + `
        vec4 make(vec2 uv) {
            vec4 t = tile(uv); vec2 id = mod(t.xy, 8.); float a = h1(id, 8.), g = vn2(vec2(uv.x * 220. + a * 9., uv.y * 16.), vec2(220., 16.)), n = fbm(uv * 16., 16.);
            vec3 c = mix(vec3(.55, .43, .36), vec3(.74, .62, .53), g * .6 + n * .5); c *= .9 + a * .2;
            float side = smoothstep(.5, .455, abs(t.z)), low = 1. - smoothstep(.0, .16, t.w - .34 * pow(abs(t.z) * 2., 3.) * step(t.w, 1.));
            c *= mix(.3, 1., side); c = mix(c, c * 1.25, low * .4); c *= mix(1., .55, smoothstep(.75, 1.05, t.w));
            return vec4(c, (.95 - t.w * .5 - a * .1 + g * .08) * mix(.35, 1., side));
        }`, rough: 'mix(.95, .7, c.a)' },
    cobbles: { size: 1024, bump: 3.4, code: `
        vec4 make(vec2 uv) {
            vec2 w = uv * 9. + (vec2(fbm(uv * 9., 9.), fbm(uv * 9. + 4., 9.)) - .5) * .35; vec3 v = cells(w, 9.); float n = fbm(uv * 36., 36.);
            float dome = smoothstep(.02, .3, v.y); vec3 c = mix(vec3(.44, .45, .50), vec3(.70, .65, .62), v.z); c = mix(c, vec3(.55, .43, .38), step(.82, v.z) * .55);
            c *= .75 + n * .5; c = mix(vec3(.24, .22, .22) * (.8 + n * .4), c, smoothstep(.015, .09, v.y));
            return vec4(c, dome * (.75 + v.z * .15) + n * .1);
        }`, rough: 'mix(.96, .62, c.a)' },
    stone: { size: 512, bump: 3, code: TILES.stone + `
        vec4 make(vec2 uv) {
            vec4 t = tile(uv); float a = h1(vec2(mod(t.x, 4.), mod(t.y, 6.)), 97.), n = fbm(uv * 14., 14.), e = min(min(t.z, 1. - t.z) * 1.5, min(t.w, 1. - t.w)) + (n - .5) * .09;
            vec3 c = mix(vec3(.46, .45, .47), vec3(.69, .64, .58), a) * (.68 + n * .62); float in_ = smoothstep(.03, .12, e);
            return vec4(mix(vec3(.55, .52, .49) * (.7 + n * .3), c, in_), in_ * (.7 + n * .35));
        }`, rough: 'mix(.97, .78, c.a)' },
    snow: { size: 1024, bump: 1.1, code: `
        vec4 make(vec2 uv) {
            float big = fbm(uv * 5., 5.), grain = vn(uv * 256., 256.), mid = fbm(uv * 32., 32.);
            // wind draws low ripples across it
            float rip = .5 + .5 * sin((uv.y * 11. + fbm(uv * 4. + 2., 4.) * 2.2) * 6.2832);
            float h = big * .42 + mid * .2 + grain * .12 + rip * rip * .16 * smoothstep(.35, .7, big); vec3 c = mix(vec3(.80, .86, .95), vec3(.97, .98, 1.), clamp(h * 1.25, 0., 1.));
            return vec4(c, h);
        }`, rough: 'mix(.95, .62, smoothstep(.45, .8, c.a))' },
    rock: { size: 512, bump: 4, code: `
        vec4 make(vec2 uv) {
            float n = fbm(uv * 6., 6.), r = 1. - abs(fbm(uv * 8. + 3., 8.) * 2. - 1.), lay = .5 + .5 * sin((uv.y * 9. + n * 2.4) * 6.2832), f = fbm(uv * 40., 40.);
            float h = r * .45 + lay * .25 + n * .2 + f * .2; vec3 c = mix(vec3(.30, .31, .37), vec3(.62, .60, .62), h) * (.8 + f * .4);
            return vec4(mix(c, c * vec3(1.1, .95, .85), smoothstep(.5, .8, n)), h);
        }`, rough: 'mix(.98, .8, c.a)' },
    ice: { size: 1024, bump: .7, code: `
        vec4 make(vec2 uv) {
            vec2 w = uv + (vec2(fbm(uv * 6., 6.), fbm(uv * 6. + 9., 6.)) - .5) * .12; vec3 a = cells(w * 4., 4.), b = cells(w * 11. + 5., 11.);
            float crack = smoothstep(.035, .0, a.y) + .4 * smoothstep(.03, .0, b.y) * step(.55, fbm(uv * 3., 3.)), n = fbm(uv * 5., 5.);
            // skates leave long arcs
            float cut = 0.; for (int i = 0; i < 7; i++) { float k = float(i); vec2 c = vec2(h1(vec2(k, 1.), 99.), h1(vec2(k, 2.), 99.)), q = fract(uv - c + .5) - .5; cut += smoothstep(.0022, .0, abs(length(q) - .12 - .3 * h1(vec2(k, 5.), 99.))) * smoothstep(.3, .8, vn(uv * 7. + k, 7.)); }
            return vec4(mix(vec3(.24, .43, .56), vec3(.50, .70, .80), n) + crack * vec3(.35, .32, .28) + cut * .22, .6 - crack * .3 - cut * .16 + n * .1);
        }`, rough: 'mix(.5, .1, smoothstep(.3, .6, c.a))' },
    cloth: { size: 256, bump: 1.6, code: `
        vec4 make(vec2 uv) { vec2 g = uv * 48.; float a = sin(g.x * 6.2832) * .5 + .5, b = sin(g.y * 6.2832) * .5 + .5, k = mod(floor(g.x) + floor(g.y), 2.), h = mix(a, b, k), n = fbm(uv * 8., 8.); return vec4(vec3(.72 + h * .2 + n * .12), h); }`, rough: '.93' },
    // not a material: r soft clouds, g speckle, b cracks, a a second cloud
    noise: { size: 512, code: `vec4 make(vec2 uv) { return vec4(fbm(uv * 8., 8.), vn(uv * 128., 128.), smoothstep(.0, .3, cells(uv * 12., 12.).y), fbm(uv * 8. + 31.7, 8.)); }` },
};

export function bakeTextures(renderer) {
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    scene.add(quad); quad.frustumCulled = false;
    const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    function pass(size, fragmentShader, uniforms, encoding) {
        const target = new THREE.WebGLRenderTarget(size, size, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
        target.texture.anisotropy = sharp;
        quad.material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false });
        renderer.setRenderTarget(target); renderer.render(scene, cam); quad.material.dispose();
        target.texture.encoding = encoding;
        return target.texture;
    }
    const out = {};
    for (const [name, r] of Object.entries(RECIPES)) {
        const map = pass(r.size, `precision highp float; varying vec2 vUv; ${NOISE} ${r.code} void main() { gl_FragColor = clamp(make(vUv), 0., 1.); }`, {}, THREE.LinearEncoding);
        out[name] = { map };
        if (!r.rough) continue;
        out[name].nrm = pass(r.size, `precision highp float; varying vec2 vUv; uniform sampler2D m; void main() { float e = 1. / ${r.size}.; vec4 c = texture2D(m, vUv);
            float x = texture2D(m, vUv + vec2(e, 0.)).a - texture2D(m, vUv - vec2(e, 0.)).a, y = texture2D(m, vUv + vec2(0., e)).a - texture2D(m, vUv - vec2(0., e)).a;
            vec3 n = normalize(vec3(-x * ${r.bump.toFixed(2)}, -y * ${r.bump.toFixed(2)}, 1.)); gl_FragColor = vec4(n.xy * .5 + .5, ${r.rough}, c.a); }`, { m: { value: map } }, THREE.LinearEncoding);
        map.encoding = THREE.sRGBEncoding;     // the colours were written as seen
    }
    renderer.setRenderTarget(null);
    return out;
}
