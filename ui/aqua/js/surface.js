// What things are made of, close up: ripples in the sand, layers and cracks in the rock, polyps on the coral, light
// through a leaf. It is worked out for each point as it is drawn, from one small tiling picture, so nothing here needs
// image files, and it fades out with distance before it could shimmer.
//   skin(material, SAND)  gives an ordinary material one of these surfaces
const THREE = window.THREE;
export const PLAIN = 0, SAND = 1, ROCK = 2, CORAL = 3, BRAIN = 4, PLANT = 5, HIDE = 6, MARBLE = 7, OWN = 9;
export const skin = (material, kind) => { material.defines = { ...material.defines, SKIN: kind }; return material; };
// animals: 0 anything, 1 a turtle's shell, 2 its skin, 3 manta, 4 whale, 5 jelly
export const beast = (material, kind) => { skin(material, HIDE); material.defines.BEAST = kind; return material; };

// Tiling, 384 points a side. rg: which way the stone leans here, b: its height, a: small round bumps packed together
export function grainTexture() {
    const n = 384, out = new Uint8Array(n * n * 4), h = new Float32Array(n * n);
    const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
    for (let o = 0, m = 5, amp = 0.5; o < 6; o++, m *= 2, amp *= 0.5) {
        const grid = new Float32Array(m * m); for (let i = 0; i < m * m; i++) grid[i] = hash(i % m, Math.floor(i / m), o);
        for (let y = 0; y < n; y++) {
            const py = y / n * m, iy = Math.floor(py), fy = py - iy, v = fy * fy * (3 - 2 * fy), a = iy * m, b = (iy + 1) % m * m;
            for (let x = 0; x < n; x++) {
                const px = x / n * m, ix = Math.floor(px), fx = px - ix, u = fx * fx * (3 - 2 * fx), jx = (ix + 1) % m;
                const w = (grid[a + ix] * (1 - u) + grid[a + jx] * u) * (1 - v) + (grid[b + ix] * (1 - u) + grid[b + jx] * u) * v;
                h[y * n + x] += amp * (o === 1 || o === 2 ? Math.min(1, Math.abs(2 * w - 1) * 2.4) * 0.72 + w * 0.28 : w);  // the middle sizes are cracked
            }
        }
    }
    const m = 18, cx = [], cy = []; for (let i = 0; i < m * m; i++) { cx.push(0.2 + hash(i % m, Math.floor(i / m), 11) * 0.6); cy.push(0.2 + hash(i % m, Math.floor(i / m), 12) * 0.6); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = y * n + x, px = x / n * m, py = y / n * m, ix = Math.floor(px), iy = Math.floor(py); let d = 9;
        for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const c = (iy + j + m) % m * m + (ix + k + m) % m, dx = ix + k + cx[c] - px, dy = iy + j + cy[c] - py; d = Math.min(d, dx * dx + dy * dy); }
        const sx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], sy = h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x], clip = v => 128 + Math.max(-127, Math.min(127, v * 1125));
        out[i * 4] = clip(sx); out[i * 4 + 1] = clip(sy); out[i * 4 + 2] = Math.min(255, h[i] * 262); out[i * 4 + 3] = Math.max(0, 1 - Math.sqrt(d) * 1.55) * 255;
    }
    const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
}

// Light as it gathers under moving water: bright threads that meet in knots. Tiling, x and y from 0 to 1, gives 0 to 1
export function threads(x, y) {
    const TAU = Math.PI * 2, px = x * TAU - 250, py = y * TAU - 250, time = 23.4; let ix = px, iy = py, c = 1;
    for (let n = 0; n < 5; n++) {
        const t = time * (1 - 3.5 / (n + 1)), nx = px + Math.cos(t - ix) + Math.sin(t + iy); iy = py + Math.sin(t - iy) + Math.cos(t + ix); ix = nx;
        c += 1 / Math.hypot(px / (Math.sin(ix + t) / 0.005), py / (Math.cos(iy + t) / 0.005));
    }
    return Math.min(1, Math.abs(1.17 - (c / 5) ** 1.4) ** 8);
}

// p: the point, n: the way the surface faces, away: metres from the eye. Colour in, colour out
export const SURFACE = `
#if defined(SKIN) && SKIN > 0
uniform sampler2D uGrain, uFloor; uniform float uPix;
float gAway, gPx;  // metres one pixel covers here
vec4 grain(vec2 p, float s){ return textureLod(uGrain, p * s, max(0.0, log2(gPx * 384.0 * s))); }
// the same picture laid on from three sides, by how much the surface faces each
void three(vec3 p, vec3 n, float s, out vec4 g, out vec3 lean){
    vec3 w = abs(n); w = max(w - 0.22, 0.0); w /= w.x + w.y + w.z;
    vec4 a = grain(p.zy, s), b = grain(p.xz, s), c = grain(p.xy, s);
    g = a * w.x + b * w.y + c * w.z;
    vec3 k = vec3(128.0 / 255.0);
    a.rg -= k.rg; b.rg -= k.rg; c.rg -= k.rg;
    lean = vec3(0.0, a.g, a.r) * w.x + vec3(b.r, 0.0, b.g) * w.y + vec3(c.rg, 0.0) * w.z;
}
float overFloor(vec3 p){ return p.y - texture2D(uFloor, (p.xz + HALF_ + 0.5) / GRID_).r; }
// how much brighter or darker a dent or a bump is than the plain surface
float relief(vec3 n, vec3 lean){ vec3 b = normalize(n - lean); return clamp(1.0 + (dot(b, uSun) - dot(n, uSun)) * 0.95 + (b.y - n.y) * 0.3, 0.3, 1.8); }
#if SKIN == ${OWN}
vec3 own_(vec3 col, vec3 p, vec3 n, vec3 view, float side);  // written where that material is made
#endif
vec3 surface(vec3 col, vec3 p, vec3 n){
    vec3 view = uEye - p; gAway = length(view); view /= gAway;
    float side = clamp(dot(n, view), 0.12, 1.0); gPx = gAway * uPix / side;
    float fine = 1.0 - smoothstep(17.0, 27.0, gAway);
#if SKIN == ${SAND}
    vec4 big = texture2D(uNoise, p.xz * 0.021);
    float wet = smoothstep(0.35, -0.4, p.y), slope = smoothstep(0.95, 0.7, n.y);
    col *= 0.86 + 0.3 * big.a;
    if (fine > 0.0) {
        // ripples run across the current, bend, and fade out where the bottom is sheltered
        float turn_ = (big.a - 0.5) * 2.6; vec2 way = normalize(vec2(sin(turn_ * 0.35) * 0.5, 1.0)), q = p.xz + (big.rg - 0.5) * 3.2;
        float ph = dot(q, way) * 9.5 + big.a * 9.0 + sin(dot(q, vec2(way.y, -way.x)) * 1.3) * 0.9, there_ = smoothstep(0.36, 0.56, big.a) * wet * (1.0 - slope) * (1.0 - smoothstep(0.05, 0.22, gPx));
        float crest = 0.5 + 0.5 * sin(ph); vec4 g = grain(p.xz, 0.17), f = grain(p.xz, 0.9);
        vec3 lean = vec3(way.x, 0.0, way.y) * cos(ph) * (0.6 + 0.4 * crest) * 0.42 * there_ + vec3(g.r - 0.502, 0.0, g.g - 0.502) * 0.9 + vec3(f.r - 0.502, 0.0, f.g - 0.502) * 0.7;
        float bed = smoothstep(0.54, 0.7, g.b * 0.6 + big.b * 0.0 + (1.0 - big.a) * 0.42);  // where stones and bits of shell gather
        float bit = smoothstep(0.6, 0.72, f.a - 0.22 * step(fract(floor(p.x * 1.7) * 0.37 + floor(p.z * 1.7) * 0.61), 0.5)) * bed, kind = fract(f.b * 7.0 + g.b * 5.0);
        vec3 c = col * mix(1.0, 0.8 + 0.26 * crest, there_) * (0.86 + 0.28 * f.b);
        c = mix(c, col * mix(vec3(0.58, 0.55, 0.56), vec3(1.16, 1.08, 1.02), step(0.6, kind)), bit * 0.85 * wet);
        lean += vec3(f.r - 0.502, 0.0, f.g - 0.502) * bit * 1.6;
        col = mix(col, c * relief(n, lean), fine);
    }
#elif SKIN == ${ROCK} || SKIN == ${MARBLE}
    vec4 big = texture2D(uNoise, p.xz * 0.03 + p.y * 0.021);
    float up = overFloor(p);
    if (fine > 0.0) {
        vec4 g, f; vec3 a, b; three(p, n, 0.13, g, a); three(p + 3.7, n, 0.62, f, b);
  #if SKIN == ${ROCK}
        // layers laid down one on another, tilted and bent; the soft ones have worn back
        float l = p.y * 1.35 + p.x * 0.16 - p.z * 0.1 + big.a * 2.2 + g.b * 0.7, layer = fract(l), ledge = smoothstep(0.0, 0.16, layer) * smoothstep(1.0, 0.7, layer), tone = fract(sin(floor(l) * 12.9) * 43.7);
        float crack = smoothstep(0.4, 0.27, g.b), wall = 1.0 - smoothstep(0.55, 0.9, abs(n.y));
        vec3 c = col * (0.8 + 0.4 * f.b) * mix(1.0, (0.74 + 0.34 * ledge) * (0.9 + 0.2 * tone), wall * 0.85);
        c *= 1.0 - crack * 0.5;
        // what grows flat on the stone: crusts in warm colours below, algae where light falls
        float alive = smoothstep(-0.7, -2.2, p.y) * (1.0 - uCave), crust = smoothstep(0.56, 0.66, big.a * 0.55 + g.b * 0.5) * alive;
        vec3 hue = mix(vec3(0.86, 0.42, 0.5), mix(vec3(0.93, 0.62, 0.32), vec3(0.62, 0.45, 0.78), step(0.5, fract(big.a * 9.0))), step(0.5, fract(big.a * 5.0)));
        c = mix(c, hue * dot(col, vec3(0.5, 0.55, 0.35)) * (0.72 + 0.7 * f.a), crust * 0.6);
        float moss = smoothstep(0.35, 0.85, n.y + (f.b - 0.5) * 0.7) * alive * smoothstep(0.62, 0.4, big.a);
        c = mix(c, c * vec3(0.72, 1.02, 0.62), moss * 0.7);
        // barnacles in bands near the top of the water
        float tide = smoothstep(-1.6, -0.6, p.y) * smoothstep(0.7, 0.1, p.y) * (1.0 - uCave) * smoothstep(0.45, 0.6, g.b);
        c = mix(c, vec3(0.86, 0.84, 0.78) * dot(col, vec3(0.5)), tide * smoothstep(0.35, 0.6, f.a) * 0.8);
        vec3 lean = a * 2.4 + b * (1.2 + crust * 0.8) + vec3(0.0, (step(0.5, layer) - 0.5) * 0.0 + (1.0 - smoothstep(0.0, 0.14, layer)) * -0.5, 0.0) * wall;
  #else
        // old marble: veins, stains that ran down the walls, and a green skin where nobody has swept for a thousand years
        float vein = 1.0 - smoothstep(0.0, 0.05, abs(g.b - 0.52)), run = texture2D(uNoise, vec2(p.x + p.z, p.y * 0.12) * 0.17).a, wall = 1.0 - abs(n.y);
        vec3 c = col * (0.9 + 0.2 * f.b) * (1.0 - vein * 0.13) * (1.0 - wall * 0.24 * smoothstep(0.45, 0.72, run));
        c = mix(c, col * vec3(0.52, 0.72, 0.5), smoothstep(0.45, 0.8, n.y + (g.b - 0.5) * 1.3) * smoothstep(0.42, 0.66, big.a) * 0.75);
        c = mix(c, col * vec3(0.55, 0.68, 0.5), (1.0 - smoothstep(0.1, 1.3 + g.b, up)) * 0.55);
        vec3 lean = a * 0.6 + b * 0.55;
  #endif
        col = mix(col, c * relief(n, lean), fine);
    }
    col *= 0.62 + 0.38 * smoothstep(-0.1, 1.1, up);  // no light gets in where stone meets sand
#elif SKIN == ${CORAL} || SKIN == ${BRAIN}
    float rim = pow(1.0 - side, 2.5);
    if (gAway < 21.0) {
        float near_ = 1.0 - smoothstep(12.0, 21.0, gAway); vec4 g; vec3 a;
  #if SKIN == ${BRAIN}
        // valleys that wander without ever crossing
        three(p, n, 0.42, g, a); float maze = abs(fract(g.b * 8.0) - 0.5) * 2.0, soft_ = 1.0 - smoothstep(0.01, 0.05, gPx);
        vec3 c = col * mix(1.0, mix(0.5, 1.14, smoothstep(0.12, 0.62, maze)), soft_); c = mix(c, c * vec3(0.8, 1.12, 0.78), smoothstep(0.35, 0.1, maze) * 0.5 * soft_);
        vec3 lean = a * 1.1 * soft_;
  #else
        three(p, n, 1.15, g, a);  // each little cup is an animal
        float cup = smoothstep(0.22, 0.62, g.a); vec3 c = col * (0.74 + 0.34 * g.b + 0.24 * cup); c = mix(c, c * 1.2 + 0.05, smoothstep(0.66, 0.85, g.a));
        vec3 lean = a * 1.7;
  #endif
        col = mix(col, c * relief(n, lean), near_);
    }
    col += col * rim * 0.5;  // thin living skin lets light through at the edge
    col *= 0.52 + 0.48 * smoothstep(-0.05, 0.75, overFloor(p));
#elif SKIN == ${PLANT}
    float through = pow(max(0.0, dot(-view, uSun)), 3.0), flat_ = 1.0 - abs(dot(n, uSun));
    vec4 g = grain(vec2(p.x + p.z, p.y * 0.35), 0.8);
    col *= 0.82 + 0.34 * g.b;
    col += col * vec3(0.9, 1.0, 0.35) * (through * 1.3 + 0.12);  // a leaf between you and the sun lights up
    if (p.y < -0.6) col *= 0.45 + 0.55 * smoothstep(0.0, 0.9, overFloor(p));
#elif SKIN == ${HIDE}
    vec3 q = vHide, ln = normalize(cross(dFdx(q), dFdy(q)) + 1e-9); float close_ = 1.0 - smoothstep(13.0, 26.0, gAway);
  #ifndef BEAST
  #define BEAST 0
  #endif
  #if BEAST == 1
    // a turtle's shell: every plate with its rings of growth and streaks running out from its middle
    if (q.y > 0.03) { vec2 c = q.xz * vec2(2.5, 2.0); c.x += 0.5 * mod(floor(c.y + 0.5), 2.0); vec2 f = fract(c + vec2(0.5)) - 0.5; float d = max(abs(f.x), abs(f.y) * 0.9 + abs(f.x) * 0.35), a_ = atan(f.y, f.x);
        col *= mix(1.0, (0.8 + 0.35 * smoothstep(0.1, 0.45, 0.5 + 0.5 * sin(a_ * 11.0 + d * 5.0))) * (0.9 + 0.12 * sin(d * 62.0)), close_); col *= 1.0 - 0.42 * smoothstep(0.42, 0.49, d) * close_; }
  #elif BEAST == 2
    { vec4 g; vec3 a; three(q, ln, 0.75, g, a); col *= mix(1.0, mix(1.35, 0.72, smoothstep(0.12, 0.4, g.a)), close_); }  // skin: dark scales with pale seams
  #elif BEAST == 3
    { vec4 big = texture2D(uNoise, q.xz * 0.23 + 0.3); float top_ = step(0.0, q.y), shoulder = smoothstep(0.2, 0.1, abs(q.z - 0.42 + abs(q.x) * 0.5 + (big.a - 0.5) * 0.35)) * smoothstep(0.12, 0.3, abs(q.x)) * smoothstep(1.3, 0.9, abs(q.x));
      col = mix(col, dot(col, vec3(0.5, 0.6, 0.4)) * vec3(1.45, 1.6, 1.7), shoulder * top_ * 0.75); vec2 f = fract(q.xz * 5.0) - 0.5; col *= 1.0 - 0.6 * (1.0 - top_) * smoothstep(0.3, 0.2, length(f)) * step(0.62, texture2D(uNoise, floor(q.xz * 5.0) * 0.137).a) * step(abs(q.x), 0.9); col *= 0.75 + 0.5 * smoothstep(0.0, 0.5, big.a); }
  #elif BEAST == 4
    { vec4 g; vec3 a; three(q, ln, 0.12, g, a); float belly = smoothstep(-0.3, -0.6, q.y) * smoothstep(-1.5, 0.5, q.z); col *= 0.74 + 0.5 * g.b; col *= 1.0 - belly * 0.42 * smoothstep(0.3, 0.9, sin(atan(q.x, -q.y) * 26.0) * 0.5 + 0.5);
      float crust = smoothstep(0.62, 0.7, g.a) * smoothstep(3.6, 5.6, q.z + g.b * 1.5) * smoothstep(0.52, 0.62, g.b); col = mix(col, vec3(0.8, 0.82, 0.76) * dot(col, vec3(0.8)), crust * 0.8);
      float scar = smoothstep(0.012, 0.0, abs(texture2D(uNoise, q.zy * 0.06).a - 0.5)) * 0.25; col *= 1.0 + scar; }
  #elif BEAST == 5
    { float veins = 0.5 + 0.5 * sin(atan(q.z, q.x) * 16.0); col *= 0.8 + 0.35 * veins * step(-0.05, q.y); col += col * pow(1.0 - side, 2.0) * 1.6; }  // a jelly is brightest where you look along its skin
  #endif
    float shine = pow(max(0.0, dot(reflect(-view, n), uSun)), 14.0);
  #if BEAST == 0
    if (gAway < 24.0) { vec4 g; vec3 a; three(q, ln, 0.9, g, a); col *= mix(1.0, (0.78 + 0.42 * g.b) * (1.0 - 0.28 * smoothstep(0.5, 0.75, g.a)), close_); }
  #endif
    col += (col * 0.6 + 0.08) * shine * 0.55; col += col * pow(1.0 - side, 3.0) * 0.35;
#elif SKIN == ${OWN}
    col = own_(col, p, n, view, side);
#endif
    return col;
}
#endif
`;
