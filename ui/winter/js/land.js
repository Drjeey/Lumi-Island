// The ground, the mountains round it, and the trail map: a picture seen from above in which every step, paw and
// snowball leaves a mark. The ground shader reads it, and falling snow slowly fills it in.
import { heightAt, TRACKS } from './world.js';
import { MAP, U, groundMaterial, patch, lin } from './materials.js';
import { seeded } from './village.js';
const THREE = window.THREE, PI = Math.PI;

let soil = null;
export function terrain(tex, heightAt) {
    soil = soil || groundMaterial(tex);
    // fine squares where people walk, coarse ones further out
    const inner = 62, step = 0.75, xs = []; for (let x = -inner; x <= inner; x += step) xs.push(x); for (let x = inner + 2, d = 2.4; x < 200; x += d, d *= 1.22) { xs.push(x); xs.unshift(-x); }
    const n = xs.length, p = new Float32Array(n * n * 3), ix = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) p.set([xs[i], heightAt(xs[i], xs[j]), xs[j]], (j * n + i) * 3);
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const land = new THREE.Mesh(g, soil); land.receiveShadow = true; land.matrixAutoUpdate = false; return land;
}
export const groundOf = tex => (soil = soil || groundMaterial(tex));

// The village's land, and the far mountains. `far` is lent to the regions while Lumi is there
export function buildLand(scene, tex) {
    const land = terrain(tex, heightAt), far_ = new THREE.Group(); scene.add(land, far_);

    // --- mountains: two rings whose points are really moved by a ridged height function (displacement, done once) ------
    const h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, k = y - j; f *= f * (3 - 2 * f); k *= k * (3 - 2 * k); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - k) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * k; };
    const ridge = (x, y) => { let s = 0, a = 0.55, w = 1; for (let o = 0; o < 6; o++) { const r = 1 - Math.abs(vn(x, y) * 2 - 1); s += a * r * r * w; w = Math.min(1, r * 1.5); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= 0.5; } return s; };
    const rock = patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
        key: 'cliff', uniforms: { rMap: { value: tex.rock.map }, rNrm: { value: tex.rock.nrm }, sMap: { value: tex.snow.map } }, pars: 'uniform sampler2D rMap, rNrm, sMap; vec3 cN; float cR;',
        // snow lies where the slope lets it; bare layered rock shows on the steep faces
        colour: `{ vec3 wn = normalize(vWN); float s = abs(wn.x) > abs(wn.z) ? vW.z : vW.x; vec2 ruv = vec2(s, vW.y * 1.4) * .035; vec4 q = texture2D(rNrm, ruv), n = texture2D(uNoise, vW.xz * .012 + vW.y * .008); vec3 r = texture2D(rMap, ruv).rgb; float lay = smoothstep(.50, .68, wn.y + (n.r - .5) * .55 + (q.a - .5) * .22);
            diffuseColor.rgb = mix(r * r * vec3(.62, .60, .70), vec3(.72, .80, .93) * mix(.85, 1., texture2D(sMap, vW.xz * .02).r), lay); cR = mix(q.b, .8, lay); vec2 b = (q.xy * 2. - 1.) * (1. - lay); cN = normalize(wn + vec3(b.x, b.y * .6, b.x) * .9); }`,
        rough: 'roughnessFactor = cR;', normal: 'normal = normalize((viewMatrix * vec4(cN, 0.)).xyz);',
    });
    for (const [r0, r1, high, seed, base] of [[104, 235, 62, 3, 6], [220, 430, 150, 11, 0]]) {
        const A = 300, R = 44, q = [], f = [];
        for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) {
            const a = i / A * PI * 2, k = j / R, d = r0 + (r1 - r0) * k, cx = Math.cos(a), sz = Math.sin(a);
            // lower to the west, where the harbour will be, and at the road in the south
            const low = 1 - 0.62 * Math.exp(-(((a - PI) / 0.5) ** 2)) - 0.55 * Math.exp(-(((a - PI / 2) / 0.4) ** 2));
            const y = ridge(cx * d * 0.012 + seed, sz * d * 0.012 + seed * 2) * high * Math.sin(Math.min(1, k * 1.25) * PI * 0.5) ** 1.3 * low * (0.75 + 0.5 * vn(a * 3 + seed, seed));
            q.push(cx * d + (vn(d * 0.05, a * 30) - 0.5) * 9 * k, y * (k > 0.85 ? (1 - k) / 0.15 * 0.6 + 0.4 : 1) + base - 3 + k * 4, sz * d + (vn(a * 30, d * 0.05) - 0.5) * 9 * k);
            if (j < R && i < A) { const c = j * (A + 1) + i; f.push(c, c + 1, c + A + 1, c + 1, c + A + 2, c + A + 1); }
        }
        const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); m.setIndex(f); m.computeVertexNormals();
        const o = new THREE.Mesh(m, rock); o.matrixAutoUpdate = false; far_.add(o);
    }
    // far houses: a few warm windows on the slopes, so the valley does not end at the trees
    const rnd = seeded(6), far = []; for (let i = 0; i < 16; i++) { const c = i % 4, a = [-2.5, -0.75, 2.75, 0.4][c] + rnd() * 0.12, d = 118 + rnd() * 9; far.push(Math.cos(a) * d, 11 + rnd() * 5 + c * 1.5, Math.sin(a) * d); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(far, 3)); const lights = new THREE.Points(fg, new THREE.PointsMaterial({ color: new THREE.Color(3.2, 1.7, 0.6), size: 0.95, fog: false })); far_.add(lights);
    return { land, far: far_ };
}

export function createTrails(renderer) {
    let size = 2048, target = null;
    const cam = new THREE.OrthographicCamera(-MAP / 2, MAP / 2, MAP / 2, -MAP / 2, 0, 10), scene = new THREE.Scene(), MAX = 64;
    const g = new THREE.PlaneGeometry(1, 1), info = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), extra = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    g.setAttribute('aPut', info); g.setAttribute('aKind', extra);
    // x, z, turn, half width | half length, strength, kind (0 round, 1 paw, 2 boot)
    const mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        vertexShader: `attribute vec4 aPut; attribute vec3 aKind; varying vec2 vP; varying vec3 vK; void main() { vP = position.xy * 2.; vK = aKind; vec2 l = vec2(position.x * 2. * aPut.w, position.y * 2. * aKind.x); float c = cos(aPut.z), s = sin(aPut.z); vec2 w = aPut.xy + vec2(l.x * c + l.y * s, -l.x * s + l.y * c); gl_Position = vec4(w / ${MAP / 2}., 0., 1.); }`,
        fragmentShader: `varying vec2 vP; varying vec3 vK; void main() { float a; if (vK.z < .5) a = smoothstep(1., .55, length(vP)); else if (vK.z < 1.5) { a = smoothstep(.55, .3, length(vP - vec2(0., -.25))); for (int i = 0; i < 4; i++) { float k = (float(i) - 1.5) * .46; a = max(a, smoothstep(.3, .14, length(vP - vec2(k, .55 - k * k * .35)))); } } else a = smoothstep(1., .7, length(vec2(vP.x * (1.15 + .25 * vP.y), vP.y))); gl_FragColor = vec4(a * vK.y, 0., 0., 1.); }` });
    const marks = new THREE.InstancedMesh(g, mat, MAX); marks.frustumCulled = false; scene.add(marks);
    const fadeScene = new THREE.Scene(), fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(1. / 255., 0., 0., 0.); }' })); fade.frustumCulled = false; fadeScene.add(fade);
    const queue = []; let owed = 0;
    const api = {
        resize(s) { if (target && size === s) return; size = s; if (target) target.dispose(); target = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); renderer.setRenderTarget(target); const c = renderer.getClearColor(new THREE.Color()).clone(), a = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.clear(); renderer.setClearColor(c, a); renderer.setRenderTarget(null); U.uTrail.value = target.texture; U.uTrailPx.value = 1 / s; },
        put(x, z, turn, w, l, strength, kind) { if (queue.length < 400) queue.push([x, z, turn, w, l, strength, kind]); },
        clear() { queue.length = 0; if (!target) return; const c = renderer.getClearColor(new THREE.Color()).clone(), a = renderer.getClearAlpha(); renderer.setRenderTarget(target); renderer.setClearColor(0, 1); renderer.clear(); renderer.setClearColor(c, a); renderer.setRenderTarget(null); },
        // The fox's way to the cabin, pressed again now and then so it is still there however long Lumi takes
        story() { let side = 1; for (let i = 1; i < TRACKS.length; i++) { const [ax, az] = TRACKS[i - 1], [bx, bz] = TRACKS[i], d = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); for (let s = 0; s < d; s += 0.62) { side = -side; const b = Math.sin(s * 0.9 + i) * 0.25; api.put(ax + (bx - ax) * s / d + Math.cos(yaw) * (side * 0.17 + b), az + (bz - az) * s / d - Math.sin(yaw) * (side * 0.17 + b), yaw, 0.19, 0.21, 1, 1); } } },
        update(dt, snowfall) {
            owed += dt * (0.25 + snowfall * 1.1);
            const pass = queue.length || owed >= 1; if (!pass) return;
            const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(target);
            if (owed >= 1) { owed %= 1; renderer.render(fadeScene, cam); }
            while (queue.length) { const n = Math.min(MAX, queue.length); for (let i = 0; i < n; i++) { const m = queue.shift(); info.setXYZW(i, m[0], m[1], m[2], m[3]); extra.setXYZ(i, m[4], m[5], m[6]); } marks.count = n; info.needsUpdate = extra.needsUpdate = true; renderer.render(scene, cam); }
            renderer.setRenderTarget(null); renderer.autoClear = auto;
        },
    };
    return api;
}
