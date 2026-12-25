// The last steps of every frame: the scene is drawn in linear light, bright parts are blurred at two sizes (bloom), then a
// film curve, a gentle colour grade and a vignette turn it into the picture on screen.
const THREE = window.THREE;
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function createPost(renderer) {
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
    const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    let main = null, b = [], bloom = true, W = 1, H = 1;
    const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv; ' + frag, uniforms, depthTest: false, depthWrite: false });
    // a pixel counts as bright by its strongest channel; the knee keeps snow in daylight out of it
    const bright = pass('uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 4; i++) { vec3 s = min(texture2D(t, vUv + px * (vec2(mod(float(i), 2.), floor(float(i) / 2.)) * 2. - 1.)).rgb, vec3(9.)); float k = 1. / (1. + max(s.r, max(s.g, s.b))); c += s * k; w += k; } c /= w; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.95, 2.1, m), 1.); }', { t: { value: null }, px: { value: new THREE.Vector2() } });
    const blur = pass('uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + px * 1.385).rgb + texture2D(t, vUv - px * 1.385).rgb) * .316; c += (texture2D(t, vUv + px * 3.231).rgb + texture2D(t, vUv - px * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { t: { value: null }, px: { value: new THREE.Vector2() } });
    const last = pass(`uniform sampler2D t, b0, b1; uniform float uBloom, uExp, uNight, uFade, uSoft; uniform vec2 px;
        // edge smoothing (FXAA, short form) for the quality steps that go without multisampling
        vec3 tm(vec2 u) { vec3 c = texture2D(t, u).rgb; return c / (1. + max(c.r, max(c.g, c.b))); }
        vec3 smoothed() { vec3 L = vec3(.299, .587, .114), m = tm(vUv); float nw = dot(tm(vUv - px), L), ne = dot(tm(vUv + vec2(px.x, -px.y)), L), sw = dot(tm(vUv + vec2(-px.x, px.y)), L), se = dot(tm(vUv + px), L), c = dot(m, L), lo = min(c, min(min(nw, ne), min(sw, se))), hi = max(c, max(max(nw, ne), max(sw, se)));
            vec2 d = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se)); d = clamp(d / (min(abs(d.x), abs(d.y)) + max((nw + ne + sw + se) * .03, .002)), -8., 8.) * px;
            vec3 a = .5 * (tm(vUv - d / 6.) + tm(vUv + d / 6.)), b = a * .5 + .25 * (tm(vUv - d * .5) + tm(vUv + d * .5)); float q = dot(b, L); vec3 r = q < lo || q > hi ? a : b; return r / max(1. - max(r.r, max(r.g, r.b)), .02); }
        vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
        void main() { vec3 c = uSoft > .5 ? smoothed() : texture2D(t, vUv).rgb; c += (texture2D(b0, vUv).rgb * .42 + texture2D(b1, vUv).rgb * .36) * uBloom; c = film(c * uExp * .78);
            // cool shadows, warm lights
            float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, mix(1.08, .98, uNight)); c += (1. - smoothstep(0., .45, l)) * vec3(-.003, .001, .008); c *= mix(vec3(1.), vec3(1.03, 1., .965), smoothstep(.35, .95, l));
            vec2 q = vUv - .5; c *= 1. - dot(q, q) * .42; c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255.; gl_FragColor = vec4(c * uFade, 1.); }`,
        { t: { value: null }, b0: { value: null }, b1: { value: null }, uBloom: { value: 1 }, uExp: { value: 1 }, uNight: { value: 0 }, uFade: { value: 1 }, uSoft: { value: 0 }, px: { value: new THREE.Vector2() } });
    const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
    const spread = (a, c, w, h) => { blur.uniforms.t.value = a.texture; blur.uniforms.px.value.set(1 / w, 0); draw(blur, c); blur.uniforms.t.value = c.texture; blur.uniforms.px.value.set(0, 1 / h); draw(blur, a); };
    return {
        last: last.uniforms,
        resize(w, h, { samples, glow }) {
            W = Math.max(2, w); H = Math.max(2, h); bloom = glow; last.uniforms.uSoft.value = samples ? 0 : 1; last.uniforms.px.value.set(1 / W, 1 / H); if (main) { main.dispose(); b.forEach(x => x.dispose()); }
            const o = { ...opts, depthBuffer: true, stencilBuffer: false }; main = samples ? new THREE.WebGLMultisampleRenderTarget(W, H, o) : new THREE.WebGLRenderTarget(W, H, o); if (samples) main.samples = samples;
            b = [4, 4, 12, 12].map(k => new THREE.WebGLRenderTarget(Math.max(2, W / k | 0), Math.max(2, H / k | 0), opts));
        },
        render(world, camera) {
            renderer.setRenderTarget(main); renderer.clear(); renderer.render(world, camera); const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
            if (bloom) { bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(1 / W, 1 / H); draw(bright, b[0]); spread(b[0], b[1], b[0].width, b[0].height); blur.uniforms.t.value = b[0].texture; blur.uniforms.px.value.set(1 / b[0].width, 0); draw(blur, b[2]); spread(b[2], b[3], b[2].width, b[2].height); spread(b[2], b[3], b[2].width, b[2].height); }
            last.uniforms.t.value = main.texture; last.uniforms.b0.value = b[0].texture; last.uniforms.b1.value = b[2].texture; last.uniforms.uBloom.value = bloom ? 1 : 0; draw(last, null); renderer.shadowMap.autoUpdate = auto;
        },
    };
}
