// What the ground, stone, bark and leaves are made of: grain, patches, strata, moss, snow and cracks, worked out
// from where each point is in the world, so nothing repeats in step with a mesh. One small noise picture is made
// in code and read by every surface.
const THREE = window.THREE;

export const clock = { value: 0 };

// Four kinds of noise in one tiling picture: r broad shapes, g fine grain, b cracks (dark lines), a patches
function noisePicture(size = 256) {
    let seed = 29; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lattice = n => { const v = Float32Array.from({ length: n * n }, rnd); return (x, y) => { const gx = x / size * n, gy = y / size * n, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy), at = (i, j) => v[(j % n) * n + (i % n)]; return (at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u) * (1 - w) + (at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u) * w; }; };
    const fbm = (...ns) => { const layers = ns.map(lattice); return (x, y) => { let t = 0, a = 1, s = 0; for (const f of layers) { t += f(x, y) * a; s += a; a *= 0.55; } return t / s; }; };
    const broad = fbm(4, 8, 16, 32), grain = fbm(64, 128), patch = fbm(6, 12, 24, 48), bendX = fbm(16, 32), bendY = fbm(16, 32);
    const N = 9, points = Array.from({ length: N * N }, () => [rnd(), rnd()]);
    const crack = (x, y) => {
        const px = x / size * N + (bendX(x, y) - 0.5) * 1.1, py = y / size * N + (bendY(x, y) - 0.5) * 1.1, cx = Math.floor(px), cy = Math.floor(py);
        let near = 9, next = 9;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
            const q = points[((cy + j + N * 2) % N) * N + ((cx + i + N * 2) % N)], d = Math.hypot(cx + i + q[0] - px, cy + j + q[1] - py);
            if (d < near) { next = near; near = d; } else if (d < next) next = d;
        }
        return Math.min(1, (next - near) * 3.2);
    };
    const data = new Uint8Array(size * size * 4), stretch = v => Math.max(0, Math.min(255, (v - 0.5) * 430 + 128));
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        data[i] = stretch(broad(x, y)); data[i + 1] = stretch(grain(x, y)); data[i + 2] = crack(x, y) * 255; data[i + 3] = stretch(patch(x, y));
    }
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
}
let round = null;
export function speck() {
    if (round) return round;
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 1, 16, 16, 16);
    g.addColorStop(0, '#fff'); g.addColorStop(0.55, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return (round = new THREE.CanvasTexture(c));
}
let picture = null;
export const noise = () => picture || (picture = noisePicture());

const NONE = 0x000000;
// scale: metres of one tile; stretch: squash the pattern upwards (bark) ; patch/steep/top are colours with strengths
const BASE = { scale: 9, stretch: 1, vary: 0.45, grain: 0.3, bump: 0.12, patch: NONE, patchAmount: 0, steep: NONE, steepAmount: 0, top: NONE, topAmount: 0, strata: 0, crack: 0, crackScale: 1, glow: NONE, gloss: 0 };

export function weather(material, look = {}) {
    const q = { ...BASE, ...look };
    const uniforms = {
        uNoise: { value: noise() }, uTime: clock, uScale: { value: new THREE.Vector3(1 / q.scale, q.stretch / q.scale, 1 / q.scale) },
        uMix: { value: new THREE.Vector4(q.vary, q.grain, q.bump, q.gloss) }, uPatch: { value: new THREE.Color(q.patch) }, uSteep: { value: new THREE.Color(q.steep) }, uTop: { value: new THREE.Color(q.top) },
        uAmount: { value: new THREE.Vector4(q.patchAmount, q.steepAmount, q.topAmount, q.strata) }, uCrack: { value: new THREE.Vector2(q.crack, q.crackScale) }, uGlow: { value: new THREE.Color(q.glow) },
    };
    material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = 'varying vec3 vWp;\nvarying vec3 vWn;\n' + shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
            {
                vec4 wp = vec4(transformed, 1.0); vec3 wn = objectNormal;
                #ifdef USE_INSTANCING
                    wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
                #endif
                vWp = (modelMatrix * wp).xyz; vWn = normalize(mat3(modelMatrix) * wn);
            }`);
        shader.fragmentShader = `varying vec3 vWp;
            varying vec3 vWn;
            uniform sampler2D uNoise; uniform float uTime; uniform vec3 uScale; uniform vec4 uMix; uniform vec4 uAmount; uniform vec2 uCrack;
            uniform vec3 uPatch; uniform vec3 uSteep; uniform vec3 uTop; uniform vec3 uGlow;
            vec4 tri(vec3 p, vec3 w) { return texture2D(uNoise, p.zy) * w.x + texture2D(uNoise, p.xz) * w.y + texture2D(uNoise, p.xy) * w.z; }
        ` + shader.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
                vec3 wn = normalize(vWn), w = pow(abs(wn), vec3(5.0)); w /= w.x + w.y + w.z;
                vec3 at = vWp * uScale;
                vec4 broad = tri(at * 0.37, w), fine = tri(at * 2.9 + 0.31, w), mid = tri(at * uCrack.y, w);
                float steep = smoothstep(0.93, 0.62, wn.y);
                float patchy = smoothstep(0.5, 0.72, broad.a * 0.7 + mid.a * 0.45) * uAmount.x;
                diffuseColor.rgb = mix(diffuseColor.rgb, uPatch, patchy);
                diffuseColor.rgb = mix(diffuseColor.rgb, uSteep * (0.75 + mid.r * 0.5), steep * uAmount.y);
                float band = sin(vWp.y * 3.1 + broad.r * 7.0) * 0.6 + sin(vWp.y * 8.3 + mid.r * 5.0) * 0.4;
                diffuseColor.rgb *= 1.0 + band * 0.22 * uAmount.w * smoothstep(0.85, 0.3, abs(wn.y));
                diffuseColor.rgb *= (1.0 - uMix.x * 0.5) + uMix.x * (broad.r * 0.55 + mid.r * 0.45);
                diffuseColor.rgb *= 1.0 + (fine.g - 0.5) * uMix.y;
                float split = (1.0 - smoothstep(0.0, 0.22, mid.b)) * smoothstep(0.3, 0.62, broad.r + 0.12);
                diffuseColor.rgb *= 1.0 - split * uCrack.x * 0.7;
                float cover = smoothstep(0.45, 0.85, wn.y + (mid.a - 0.5) * 0.9 + (fine.g - 0.5) * 0.3) * uAmount.z;
                diffuseColor.rgb = mix(diffuseColor.rgb, uTop * (0.82 + fine.g * 0.36), cover);`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
                roughnessFactor = clamp(roughnessFactor - uMix.w * smoothstep(0.45, 0.75, broad.r) + (fine.g - 0.5) * 0.25, 0.06, 1.0);`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                {
                    float fade = 1.0 - smoothstep(0.012, 0.06, length(fwidth(at)));
                    float h = (mid.r * 0.5 + fine.g * 0.22 - split * uCrack.x * 0.6) * uMix.z * fade;
                    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
                    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
                    float det = dot(sx, r1);
                    normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
                }`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                totalEmissiveRadiance += uGlow * split * smoothstep(0.5, 0.8, broad.a) * (0.75 + 0.25 * sin(uTime * 1.7 + broad.r * 20.0));`);
    };
    material.extensions = { derivatives: true };
    return material;
}

export const LOOKS = {
    glade: { scale: 11, vary: 0.6, bump: 0.16, patch: 0x3A2C1E, patchAmount: 0.75, steep: 0x4A4038, steepAmount: 0.7, top: 0x56602C, topAmount: 0.35, crack: 0.25, crackScale: 2.2 },
    basalt: { scale: 10, vary: 0.55, bump: 0.3, patch: 0x5A4A46, patchAmount: 0.6, steep: 0x1C1518, steepAmount: 0.8, strata: 0.5, crack: 0.9, crackScale: 1.2, glow: 0xFF5A10, gloss: 0.2 },
    snow: { scale: 12, vary: 0.22, grain: 0.16, bump: 0.12, patch: 0x6E8AB4, patchAmount: 0.55, steep: 0x55647A, steepAmount: 0.9, strata: 0.6, crack: 0.12, crackScale: 0.8, gloss: 0.4 },
    forest: { scale: 9, vary: 0.7, bump: 0.22, patch: 0x3A2814, patchAmount: 0.85, steep: 0x38301E, steepAmount: 0.6, top: 0x5C8A2A, topAmount: 0.4, crack: 0.3, crackScale: 2.4 },
    meadow: { scale: 9, vary: 0.4, bump: 0.12, patch: 0x7A6A42, patchAmount: 0.35, top: 0x66863C, topAmount: 0.15, crack: 0.25, crackScale: 2.6 },
    rock: { scale: 4, vary: 0.6, grain: 0.5, bump: 0.32, patch: 0x6E6658, patchAmount: 0.5, top: 0x4E5E2C, topAmount: 0.75, strata: 0.8, crack: 0.7, crackScale: 1 },
    charred: { scale: 4, vary: 0.6, grain: 0.5, bump: 0.3, patch: 0x3E302E, patchAmount: 0.6, strata: 0.7, crack: 0.8, crackScale: 1.1, gloss: 0.35 },
    frosted: { scale: 4, vary: 0.4, bump: 0.22, top: 0xAFC4E0, topAmount: 0.95, strata: 0.9, crack: 0.45 },
    ruin: { scale: 3, vary: 0.45, grain: 0.45, bump: 0.2, patch: 0x5E5446, patchAmount: 0.55, top: 0x59662F, topAmount: 0.6, crack: 0.85, crackScale: 1.4 },
    marble: { scale: 4, vary: 0.28, grain: 0.2, bump: 0.09, patch: 0x8C8674, patchAmount: 0.45, top: 0x6A7A3E, topAmount: 0.3, crack: 0.5, crackScale: 1.3 },
    bark: { scale: 2.6, stretch: 0.16, vary: 0.8, grain: 0.5, bump: 0.3, patch: 0x241A12, patchAmount: 0.6, top: 0x4C5E28, topAmount: 0.6, crack: 0.9, crackScale: 1.6 },
    leaves: { scale: 1.8, vary: 0.95, grain: 0.7, bump: 0.45, patch: 0x16200F, patchAmount: 0.6, crack: 0.55, crackScale: 2.5 },
};
