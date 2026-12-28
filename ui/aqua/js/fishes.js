// What a fish looks like. One recipe grows every kind: a body from a side and a top outline, fins from rays, a tail,
// eyes; the colours, scales and markings are worked out for each point as it is drawn. Who swims where is in fish.js.
import { moving } from './sea.js';
import { skin, OWN } from './surface.js';
const THREE = window.THREE, PI = Math.PI;

// deep, wide: half height and half width. front: where it is deepest, 0 tail to 1 nose. snout: how pointed.
// tail: [shape, length, spread]. top, under: fins along the back and the belly: [from, to, height, swept back, taller at the front 0 to 1]
// mark: [kind, how many, how wide], in colour c. kinds: 0 none, 1 bars, 2 lines, 3 mask and tail root, 4 spots, 5 two halves, 6 one bright line
// swim: [how much it bends, how long the wave is, how hard the side fins row]. eye: size
const D = { deep: 0.42, wide: 0.21, front: 0.62, snout: 0.6, tail: ['fork', 0.62, 0.72], top: [0.32, -0.5, 0.26, 0.25, 0.4], under: [-0.05, -0.5, 0.22, 0.25, 0.5], mark: [0, 0, 0], c: 0xffffff, belly: 0xFFF4DC, swim: [1, 2.2, 0.6], eye: 0.13, shine: 0.6 };
export const LOOKS = {
    'Sunny damsel': { deep: 0.52, wide: 0.24, snout: 0.45, mark: [5, 0.34, 0.12], c: 0xFF7A2E, belly: 0xFFF3B0, top: [0.4, -0.55, 0.28, 0.3, 0.2] },
    'Blue chromis': { deep: 0.44, tail: ['fork', 0.8, 0.62], mark: [6, 0.62, 0.05], c: 0x9FF4FF, belly: 0xBFE9FF, shine: 1 },
    'Rose anthias': { deep: 0.4, tail: ['moon', 0.95, 0.66], top: [0.4, -0.55, 0.36, 0.2, 0.9], mark: [6, 0.2, 0.06], c: 0xFFC94D, belly: 0xFFE3C8 },
    'Lantern wrasse': { deep: 0.29, wide: 0.19, snout: 0.8, tail: ['round', 0.46, 0.6], top: [0.42, -0.58, 0.17, 0.1, 0.4], mark: [2, 3, 0.3], c: 0x2FC4D8, belly: 0xFFE9A8, swim: [0.7, 2, 1.2] },
    'Ribbon tang': { deep: 0.6, wide: 0.17, front: 0.55, snout: 0.75, tail: ['moon', 0.62, 0.8], top: [0.5, -0.62, 0.2, 0.15, 0.3], under: [0.3, -0.62, 0.18, 0.15, 0.3], mark: [3, 0.5, 0.1], c: 0x1B1F52, belly: 0x7F8CFF, swim: [0.6, 1.6, 1.3], eye: 0.11 },
    'Petal goby': { deep: 0.25, wide: 0.22, front: 0.8, snout: 0.25, tail: ['round', 0.42, 0.62], top: [0.38, -0.1, 0.34, 0.1, 0.8], under: [-0.2, -0.55, 0.14, 0.1, 0.4], mark: [4, 9, 0.34], c: 0xFFE4F2, belly: 0xFFFFFF, swim: [1.3, 3, 0.8], eye: 0.15 },
    'Mint chromis': { deep: 0.46, tail: ['fork', 0.74, 0.6], mark: [5, 0.16, 0.2], c: 0x2F9FC0, belly: 0xF4FFF2, shine: 1 },
    'Midnight glowfish': { deep: 0.43, wide: 0.25, front: 0.72, snout: 0.3, tail: ['fan', 0.6, 0.85], mark: [4, 7, 0.24], c: 0x8FFBFF, belly: 0x2C4C9C, glow: 1.5, eye: 0.17 },
    'Mirror sprat': { deep: 0.28, wide: 0.13, snout: 0.8, tail: ['fork', 0.62, 0.62], top: [0.12, -0.2, 0.2, 0.3, 0.8], under: [-0.3, -0.55, 0.12, 0.2, 0.6], mark: [6, 0.6, 0.12], c: 0x5F88B0, belly: 0xFFFFFF, shine: 2.2, swim: [0.8, 2.4, 0.3], eye: 0.11 },
    'Glass tetra': { deep: 0.38, wide: 0.14, tail: ['fork', 0.6, 0.66], mark: [6, 0.55, 0.12], c: 0x7FFFF2, belly: 0xE9C8F2, glow: 1.1, shine: 1.4 },
    'Sunstripe angelfish': { deep: 0.7, wide: 0.15, front: 0.56, snout: 0.95, tail: ['fan', 0.46, 0.6], top: [0.3, -0.6, 0.62, 0.75, 0.15], under: [0.05, -0.6, 0.6, 0.75, 0.15], mark: [1, 3.2, 0.34], c: 0x2F5BD0, belly: 0xFFFBE0, swim: [0.45, 1.5, 1.4], eye: 0.11 },
    // the ribbon fish of Tropical Paradise
    'Ribbon mullet': { deep: 0.3, wide: 0.2, tail: ['fork', 0.62, 0.62], mark: [2, 4, 0.24], c: 0xFFE27A }, 'Button bream': { deep: 0.62, wide: 0.36, snout: 0.35, tail: ['fan', 0.44, 0.7], mark: [4, 6, 0.3], c: 0xFFF1D6 },
    'Moon perch': { deep: 0.56, mark: [6, 0.72, 0.1], c: 0x9A8CFF, shine: 1.8, tail: ['moon', 0.7, 0.76] }, 'Lemon dart': { deep: 0.25, wide: 0.15, snout: 0.9, tail: ['moon', 0.7, 0.6], mark: [6, 0.5, 0.08], c: 0xFFFFFF },
    'Peach wrasse': { deep: 0.33, tail: ['round', 0.5, 0.62], mark: [2, 3, 0.3], c: 0xFF6F91, snout: 0.75 }, 'Fern perch': { deep: 0.45, mark: [1, 5, 0.3], c: 0x2F8A58 }, 'Raindrop minnow': { deep: 0.28, wide: 0.15, shine: 2, mark: [6, 0.5, 0.1], c: 0xFFFFFF },
    'Starlit snapper': { deep: 0.48, mark: [4, 8, 0.24], c: 0xFFE27A, tail: ['fork', 0.7, 0.68] }, 'Old Opal': { deep: 0.5, wide: 0.28, tail: ['fan', 0.95, 0.8], top: [0.4, -0.6, 0.5, 0.5, 0.4], under: [0, -0.6, 0.42, 0.5, 0.4], mark: [5, 0.5, 0.5], c: 0x7FF0DC, shine: 2.4 },
    // those that live round the corals, see reeflife.js
    clown: { deep: 0.44, wide: 0.24, snout: 0.35, tail: ['round', 0.42, 0.66], mark: [1, 2.35, 0.32], c: 0xFFFFFF, belly: 0xFFB45A, line: 1, swim: [1.2, 2.4, 1.6], eye: 0.13 },
    butterfly: { deep: 0.62, wide: 0.13, front: 0.5, snout: 1.35, tail: ['fan', 0.34, 0.5], top: [0.3, -0.62, 0.26, 0.3, 0.1], under: [0.05, -0.62, 0.24, 0.3, 0.1], mark: [3, 0.7, 0.06], c: 0x1E1A2C, belly: 0xFFFDF0, swim: [0.5, 1.6, 1.4], eye: 0.09 },
    parrot: { deep: 0.4, wide: 0.24, snout: 0.3, front: 0.66, tail: ['moon', 0.5, 0.7], top: [0.42, -0.6, 0.16, 0.1, 0.5], mark: [4, 11, 0.42], c: 0xFF7FA8, belly: 0xFFE08A, swim: [0.4, 1.6, 1.9], eye: 0.09, scaly: 1 },
    lion: { deep: 0.34, wide: 0.22, snout: 0.5, tail: ['fan', 0.46, 0.6], top: [0.5, -0.45, 0.72, 0.15, 0.5], under: [-0.2, -0.55, 0.3, 0.3, 0.4], mark: [1, 8, 0.44], c: 0xFFF1DC, belly: 0xFFE9D8, spines: true, wings: 2.6, swim: [0.35, 1.6, 0.5], eye: 0.1, shine: 0.2 },
};

export function fishShape(look) {
    const pos = [], part = [], idx = [], put = (x, y, z, a, b, c) => { pos.push(x, y, z); part.push(a, b, c); return pos.length / 3 - 1; }, quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    const nose = 0.9, root = -0.74, clamp = v => Math.min(1, Math.max(0, v));
    // half height at z: full where it is deepest, drawn in to the nose and to the root of the tail
    const tall = z => { const u = clamp((z - root) / (nose - root)), f = look.front; return u > f ? look.deep * Math.pow(clamp(1 - ((u - f) / (1 - f)) ** 2), 0.3 + look.snout * 0.45) : look.deep * (0.2 + 0.8 * Math.sin(u / f * PI / 2) ** (0.8 + look.deep * 0.6)); };
    const thick = z => { const u = clamp((z - root) / (nose - root)); return look.wide * (u > 0.68 ? Math.pow(clamp(1 - ((u - 0.68) / 0.32) ** 2), 0.5) : 0.12 + 0.88 * Math.sin(u / 0.68 * PI / 2)); };
    const rings = 13, round = 10, rows = [];
    for (let i = 0; i <= rings; i++) { const u = i / rings, z = nose - (nose - root) * (u * 0.75 + u * u * 0.25) - 0.002, h = tall(z), w = thick(z); rows.push(Array.from({ length: round }, (_, k) => { const a = k / round * PI * 2, y = Math.cos(a); return put(Math.sin(a) * w * (1 - 0.12 * y), y * h - (z > 0.4 ? (z - 0.4) * 0.06 : 0), z, clamp((z - root) / (nose - root)), y, 0); })); }
    for (let i = 1; i <= rings; i++) for (let k = 0; k < round; k++) quad(rows[i - 1][k], rows[i][k], rows[i][(k + 1) % round], rows[i - 1][(k + 1) % round]);
    const tip = put(0, -0.02, nose + 0.012, 1, 0, 0); for (let k = 0; k < round; k++) idx.push(tip, rows[0][k], rows[0][(k + 1) % round]);
    // fins along the back and belly: rays from the body, joined by skin. The third number says what a point is: 1 fin, 2 eye, 3 side fin
    const along = ([from, to, high, swept, first], up) => {
        const n = look.spines && up > 0 ? 13 : 8; let last = null;
        for (let i = 0; i <= n; i++) {
            const t = i / n, z = from + (to - from) * t, shape = Math.sin(Math.min(1, t * 2.6 + 0.12) * PI / 2) * (first * (1 - t) ** 1.2 + (1 - first) * (0.55 + 0.45 * Math.sin(t * PI * 0.9))) * (look.spines && up > 0 && i % 2 ? 0.45 : 1), h = high * (shape * 1.15 + 0.05), y = tall(z) * 0.94 * up;
            const now = [put(0, y, z, 0, t, 1), put(0, y + h * 0.55 * up, z - swept * h * 0.7, 0.55, t, 1), put(0, y + h * up, z - swept * h * 1.7 - 0.03, 1, t, 1)];
            if (last) { quad(last[0], now[0], now[1], last[1]); quad(last[1], now[1], now[2], last[2]); } last = now;
        }
    };
    along(look.top, 1); along(look.under, -1);
    { const [kind, long, spread] = look.tail, n = 10, reach = a => kind === 'fork' ? 0.42 + 0.62 * Math.abs(a) ** 1.25 : kind === 'moon' ? 0.32 + 0.85 * Math.abs(a) ** 2.2 : kind === 'round' ? 1 - 0.28 * a * a : 0.86 + 0.16 * Math.cos(a * 6), h = tall(root); let last = null;
        for (let i = 0; i <= n; i++) { const a = i / n * 2 - 1, d = long * reach(a) * 1.05, y = Math.sin(a * spread), c = Math.cos(a * spread), now = [put(0, a * h * 0.9, root + 0.03, 0, i / n, 1), put(0, a * h * 0.6 + y * d * 0.5, root - c * d * 0.5, 0.5, i / n, 1), put(0, a * h * 0.4 + y * d, root - c * d, 1, i / n, 1)]; if (last) { quad(last[0], now[0], now[1], last[1]); quad(last[1], now[1], now[2], last[2]); } last = now; } }
    for (const s of [-1, 1]) {
        const big = look.wings || 1, n = look.wings ? 9 : 4, x0 = thick(0.24) * 0.93; let last = null;
        for (let i = 0; i <= n; i++) { const t = i / n, a = (t - 0.35) * (look.wings ? 2.1 : 1.15), d = 0.36 * big * (0.72 + 0.28 * Math.sin(t * PI)) * (look.spines && i % 2 ? 0.7 : 1), out = look.wings ? 0.8 : 0.52, now = [put(s * x0, -0.06 - t * 0.07, 0.24 - t * 0.05, 0, t, 3), put(s * (x0 + d * out), -0.08 - Math.sin(a) * d, 0.2 - Math.cos(a) * d * 0.78, 1, t, 3)]; if (last) quad(last[0], now[0], now[1], last[1]); last = now; }
        { const z = 0.1, y = -tall(z) * 0.86, a = put(s * 0.03, y, z, 0, 0.2, 1), b = put(s * 0.03, y, z - 0.14, 0, 0.8, 1), c = put(s * 0.1, y - 0.2, z - 0.24, 1, 0.5, 1); idx.push(a, b, c); }
        const ez = nose - 0.27 - look.snout * 0.1, ey = tall(ez) * 0.24, e = look.eye, ex = thick(ez) * 0.9, ring = [0.96, 0.6].map((w, j) => Array.from({ length: 9 }, (_, k) => put(s * (ex + (j ? e * 0.36 : e * 0.06)), ey + Math.sin(k / 9 * PI * 2) * e * w, ez + Math.cos(k / 9 * PI * 2) * e * w, w, k / 9, 2))), mid = put(s * (ex + e * 0.46), ey, ez, 0, 0, 2);
        for (let k = 0; k < 9; k++) { quad(ring[0][k], ring[0][(k + 1) % 9], ring[1][(k + 1) % 9], ring[1][k]); idx.push(ring[1][k], ring[1][(k + 1) % 9], mid); }
        look.eyeAt = [ez, ey, e];
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 3)); g.setIndex(idx); g.computeVertexNormals();
    // outwards for the body whichever way its triangles were wound
    const p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) if (part[i * 3 + 2] === 0 && q.getX(i) * p.getX(i) + q.getY(i) * p.getY(i) < 0) q.setXYZ(i, -q.getX(i), -q.getY(i), -q.getZ(i));
    return g;
}

const COLOURS = `
uniform vec3 uA, uB, uC, uBelly, uEyeAt; uniform vec4 uMark, uMore; varying vec3 vPart;
vec3 own_(vec3 light, vec3 p, vec3 n, vec3 view, float side){
    float near_ = 1.0 - smoothstep(9.0, 20.0, gAway); vec3 q = vHide; light = light * 1.22 + 0.16;
    if (vPart.z > 1.5 && vPart.z < 2.5) {  // an eye: a dark ring, a coloured one, the pupil, and the light of the surface in it
        vec2 e = (q.zy - uEyeAt.xy) / uEyeAt.z; float d = length(e);
        vec3 c = mix(mix(uB, vec3(1.0), 0.72), vec3(0.03, 0.03, 0.06), smoothstep(0.63, 0.56, length(e - vec2(0.06, 0.0)))); c = mix(c, uA * 0.35, smoothstep(0.84, 0.92, d));
        return c * (light * 0.8 + 0.2) + smoothstep(0.24, 0.16, length(e - vec2(0.2, 0.3))) * 0.95;
    }
    vec3 c; float bright = 0.0;
    if (vPart.z > 0.5) {  // a fin: rays with skin between them, thin at the edge, lit through from behind
        float u = vPart.x, ray = 0.5 + 0.5 * sin(vPart.y * 62.0); c = mix(uA, uB, smoothstep(0.05, 0.6, u));
        if (uMark.x == 1.0) c = mix(c, uC, uMore.w * smoothstep(0.4, 0.6, 0.5 + 0.5 * sin(u * 16.0)));  // spines banded like the body
        c *= mix(1.0, 0.74 + 0.36 * ray, near_); c = mix(c, uC, smoothstep(0.86, 0.97, u) * 0.4);
        c = mix(c * light, uShallow * 0.75 + c * 0.25, 0.22 * u);
        return c + c * vec3(0.9, 0.95, 0.7) * pow(max(0.0, dot(-view, uSun)), 2.0) * 0.9;
    }
    float u = vPart.x, v = vPart.y; float k = uMark.x, m = 0.0, w = uMark.z;
    c = mix(uA, uBelly, smoothstep(-0.15, -0.85, v)); c *= 1.0 - 0.2 * smoothstep(0.35, 1.0, v);  // dark above, pale below, as fish are
    float soft = clamp(gPx * 1.2, 0.03, 0.4);
    if (k == 1.0) { float s = abs(fract(u * uMark.y + 0.12 + v * v * 0.05) - 0.5) * 2.0; m = smoothstep(1.0 - w - soft, 1.0 - w + soft, s); if (uMore.y > 0.0) c = mix(c, vec3(0.05, 0.04, 0.08), smoothstep(1.0 - w - 0.2, 1.0 - w - 0.12, s) * (1.0 - m)); }
    else if (k == 2.0) m = smoothstep(1.0 - w - soft, 1.0 - w + soft, abs(fract((v + sin(u * 9.0) * 0.05) * uMark.y * 0.5) - 0.5) * 2.0) * smoothstep(-0.75, -0.45, v);
    else if (k == 3.0) { float e = abs(q.z - uEyeAt.x + v * 0.05) / (0.12 + w * 0.4); m = max(smoothstep(1.0, 0.75, e), smoothstep(0.17, 0.12, u)); float arc = abs(length(vec2((u - 0.34) * 1.9, v - 0.35)) - 0.62); m = max(m, smoothstep(w + soft * 0.5, w, arc) * step(u, 0.62) * step(0.6, 1.0 - uMark.y + 0.4)); }
    else if (k == 4.0) { vec2 g = vec2(u * uMark.y * 1.6, q.y * uMark.y * 0.95), i = floor(g); g.y += 0.5 * mod(i.x, 2.0); m = smoothstep(w + soft * 2.0, w - 0.06, length(fract(g) - 0.5)) * smoothstep(-0.9, -0.3, v); }
    else if (k == 5.0) m = smoothstep(uMark.y + w, uMark.y - w, u + v * 0.12);
    else if (k == 6.0) m = smoothstep(w + soft, w * 0.5, abs(v - 0.7 + uMark.y));
    c = mix(c, uC, m * smoothstep(1.0, 0.96, u)); bright = m * uMore.x;
    c = mix(c, uB, smoothstep(0.14, 0.0, u) * 0.8);
    // scales: rows of half circles, each overlapping the next, with a glint that runs along the row
    vec2 s = vec2(u * 26.0, q.y * 21.0); s.x += 0.5 * mod(floor(s.y), 2.0); vec2 f = fract(s) - vec2(0.5, 0.0);
    float plate_ = smoothstep(0.62, 0.42, length(f)), fade = near_ * smoothstep(0.06, 0.02, gPx) * smoothstep(0.86, 0.74, u);
    c *= mix(1.0, 0.86 + 0.2 * plate_, fade * (0.6 + 0.4 * uMore.z));
    c *= 1.0 - 0.3 * smoothstep(0.018, 0.0, abs(u - 0.72 - v * v * 0.05)) * step(abs(v), 0.7) * near_;  // the gill
    // light slides along a fish in a band, because every scale leans the same way
    vec3 h = normalize(uSun + view); float a = dot(n, h), band = pow(max(0.0, a), 18.0) + 0.5 * pow(max(0.0, 1.0 - abs(a - 0.55) * 3.0), 3.0) * (0.6 + 0.4 * plate_);
    vec3 pearl = 0.5 + 0.5 * cos(6.283 * (side * 0.9 + u * 0.4 + vec3(0.0, 0.33, 0.67)));
    return c * light + light * band * uMore.z * mix(vec3(1.0), pearl, 0.35) * 0.42 + c * bright + uC * bright * 0.7 + c * pow(1.0 - side, 3.0) * 0.4;
}`;
const HEAD = 'attribute float aBeat; attribute vec2 aMove; attribute vec3 aPart; uniform vec3 uSwim; varying vec3 vPart;\n';
// aBeat: where in its stroke. aMove: how sharply it is turning, and how hard it swims
const SWIM = `vPart = aPart; float back_ = 0.9 - position.z, far_ = clamp(back_ / 2.2, 0.0, 1.0);
    transformed.x += sin(aBeat - back_ * uSwim.y) * uSwim.x * aMove.y * (0.035 + 0.24 * far_ * far_) + aMove.x * (back_ - 0.9) * (back_ - 0.9) * 0.2 * sign(back_ - 0.55);
    if (aPart.z > 2.5) { float row_ = sin(aBeat * 0.62 + sign(position.x) * 0.25) * uSwim.z * aPart.x; transformed.x += sign(position.x) * row_ * 0.09; transformed.y += row_ * 0.13; transformed.z -= abs(row_) * 0.05; }
    else if (aPart.z > 0.5 && aPart.z < 1.5) transformed.x += sin(aBeat * 0.8 + aPart.y * 7.0) * 0.03 * aPart.x;`;

export const lookOf = (def, name = def.name) => { const look = { ...D, ...(LOOKS[name] || {}) }; return look; };
// def: { n, color, tip, name }. One draw for a whole school
export function fishMesh(def, look = lookOf(def)) {
    const g = fishShape(look), n = def.n, c = v => ({ value: new THREE.Color(v) });
    g.setAttribute('aBeat', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); g.setAttribute('aMove', new THREE.InstancedBufferAttribute(new Float32Array(n * 2).fill(0).map((_, i) => i % 2), 2));
    const own = { uA: c(def.color), uB: c(def.tip), uC: c(look.c), uBelly: c(look.belly), uEyeAt: { value: new THREE.Vector3(...look.eyeAt) }, uMark: { value: new THREE.Vector4(...look.mark, 0) }, uMore: { value: new THREE.Vector4(look.glow || 0, look.line || 0, look.shine, look.spines ? 1 : 0) }, uSwim: { value: new THREE.Vector3(...look.swim) } };
    const material = skin(moving(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 'fish', SWIM, HEAD), OWN), before = material.onBeforeCompile;
    material.onBeforeCompile = shader => { before(shader); Object.assign(shader.uniforms, own); shader.fragmentShader = shader.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + COLOURS); };
    const m = new THREE.InstancedMesh(g, material, n); m.frustumCulled = false; m.castShadow = false; return m;
}
const o = new THREE.Object3D(), ahead = new THREE.Vector3();
// Puts fish k of a mesh where f is. It leans into its turns and bends the way it is going
export function placeFish(m, k, f, size = f.size) {
    const v = Math.hypot(f.vx, f.vz), yaw = v > 0.02 ? Math.atan2(f.vx, f.vz) : f.yaw || 0; if (f.yaw === undefined) { f.yaw = yaw; f.bend = 0; f.tilt = 0; }
    let turn = yaw - f.yaw; turn -= Math.round(turn / (PI * 2)) * PI * 2; const step = turn * 0.22; f.yaw += step;
    f.bend += (Math.max(-1, Math.min(1, step * 9)) - f.bend) * 0.14; f.tilt += (Math.atan2(f.vy * 0.7, v + 0.35) - f.tilt) * 0.14;
    o.position.set(f.x, f.y, f.z); o.rotation.set(-f.tilt + (f.nod || 0), f.yaw, -f.bend * 0.45, 'YXZ'); o.scale.setScalar(size); o.updateMatrix(); m.setMatrixAt(k, o.matrix);
    const a = m.geometry.attributes, w = Math.min(1.5, 0.45 + Math.hypot(v, f.vy) * 0.28); a.aBeat.array[k] = f.beat; a.aMove.array[k * 2] = f.bend; a.aMove.array[k * 2 + 1] = w;
}
export const placed = m => { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aBeat.needsUpdate = m.geometry.attributes.aMove.needsUpdate = true; };
