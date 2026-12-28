// Everything you see in the lagoon except the water, Lumi and the effects. Solid things use world.js's numbers.
import { GRID, HALF, heights, floorAt, noise, random, smooth, rocks, rockSkin, palms, JETTY, shells, GROTTO, LAGOON_ROCKS, inKingdom, inCaves, ISLAND_PALMS, LANDING, inTropics } from './world.js';
import { moving } from './sea.js';
import { skin, PLAIN, SAND, ROCK, CORAL as POLYPS, BRAIN, PLANT } from './surface.js';
import { SCHOOLS } from './fish.js';
import { fishMesh, placeFish, placed } from './fishes.js';
import { GROW, LITTER, coarse, grassTuft, kelpStrand } from './flora.js';

const THREE = window.THREE, PI = Math.PI;
// Matte things use the cheap material; only glossy or faceted ones need the full one
export const mat = (color, roughness = 0.85, extra = {}) => (roughness >= 0.5 && !extra.flatShading && !extra.metalness ? skin(new THREE.MeshLambertMaterial({ color, ...extra }), PLAIN) : new THREE.MeshStandardMaterial({ color, roughness, ...extra }));
export const tint = (a, b, k) => a.clone().lerp(b, Math.min(1, Math.max(0, k)));
export const C = hex => new THREE.Color(hex);

// Joins shapes into one, each with its own colour, so a palm or a coral is a single draw
export function join(parts) {
    let count = 0, o = 0;
    const flat = parts.map(([g, color, m]) => { const x = g.clone(); if (m) x.applyMatrix4(m); count += x.attributes.position.count; return [x, C(color)]; });
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), idx = [];
    for (const [g, c] of flat) {
        const shade = g.attributes.color;  // a shape that brings its own shading keeps it
        const n = g.attributes.position.count;
        pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
        for (let i = 0; i < n; i++) col.set(shade ? [c.r * shade.getX(i), c.g * shade.getY(i), c.b * shade.getZ(i)] : [c.r, c.g, c.b], (o + i) * 3);
        if (g.index) for (const i of g.index.array) idx.push(i + o); else for (let i = 0; i < n; i++) idx.push(i + o);
        o += n;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setIndex(idx);
    return out;
}
export const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

function land() {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(GRID * GRID * 3), col = new Float32Array(GRID * GRID * 3), uv = new Float32Array(GRID * GRID * 2), idx = [];
    const dry = C(0xFFE9BF), wet = C(0xD9B47C), under = C(0xEBDCB6), deep = C(0xB9C2B4), weed = C(0x8FB07A), grass = C(0x8ECF6B), lush = C(0x5FB45E), coral = C(0xF8E6C8), blush = C(0xF6CDBB), slate = C(0x8C88B8), dusk = C(0x6E7FAE), pebble = C(0xCFC4DE), white = C(0xFFF7E6), damp = C(0xEBD3A6), pale = C(0xF6EED4), cliff = C(0xC9B99C), crag = C(0x9F8F7C), jungle = C(0x4FA653);
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
        const n = j * GRID + i, h = heights[n], x = i - HALF, z = j - HALF, patch = noise(x * 0.16, z * 0.16, 7);
        pos.set([x, h, z], n * 3); uv.set([x / 5, z / 5], n * 2);
        let c = h > 0 ? tint(wet, dry, smooth(0.16, 0.62, h)) : tint(wet, under, smooth(0, -0.9, h));
        if (h < -1.5) c = tint(tint(c, weed, smooth(0.62, 0.86, patch) * 0.55), deep, smooth(-7, -16, h));
        { const k = 1 - smooth(0.85, 1.12, inKingdom(x, z)); if (k > 0) c = tint(c, tint(coral, blush, smooth(0.35, 0.75, patch)), k * 0.85); }
        { const k = 1 - smooth(0.7, 0.98, inCaves(x, z)); if (k > 0) c = tint(c, tint(h > -0.6 ? pebble : slate, dusk, smooth(0.4, 0.7, patch)), k * 0.88); }
        const isle = 1 - smooth(1.08, 1.3, inTropics(x, z));
        if (isle > 0) {  // whiter sand, green from lower down, and bare rock wherever it is steep
            c = tint(c, h > 0 ? tint(damp, white, smooth(0.16, 0.7, h)) : tint(damp, pale, smooth(0, -0.7, h)), isle);
            const near = (a, b) => heights[Math.min(GRID - 1, Math.max(0, j + b)) * GRID + Math.min(GRID - 1, Math.max(0, i + a))], steep = Math.hypot(near(1, 0) - near(-1, 0), near(0, 1) - near(0, -1)) / 2, path = x < -26 && x > -39 && z > -112 && z < -89 && steep < 0.55 && h > 1.9 && h < 8.4 ? smooth(0.62, 0.4, steep) : 0;
            c = tint(c, tint(grass, jungle, patch * 0.7 + smooth(3, 8, h) * 0.3), isle * smooth(1.35, 2.1, h + (patch - 0.5) * 1.1) * (1 - path * 0.75)); c = tint(c, tint(crag, cliff, noise(x * 0.8, z * 0.8 + h, 86)), isle * smooth(0.95, 1.7, steep) * smooth(-5, -1, h));
        } else c = tint(c, tint(grass, lush, patch), smooth(2.7, 3.5, h + (patch - 0.5) * 1.6));
        col.set([c.r, c.g, c.b], n * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const quad = (i, j) => { const n = j * GRID + i; idx.push(n, n + GRID, n + GRID + 1, n, n + GRID + 1, n + 1); };  // the same diagonal as Jolt
    for (let j = 0; j < GRID - 1; j++) for (let i = 0; i < GRID - 1; i++) quad(i, j);
    g.setIndex(idx); g.computeVertexNormals();
    // Drawn in tiles, so what is behind the camera costs nothing
    const material = skin(mat(0xffffff, 0.95, { vertexColors: true }), SAND), tiles = [], SIZE = 32;
    for (let a = 0; a < GRID - 1; a += SIZE) for (let b = 0; b < GRID - 1; b += SIZE) {
        idx.length = 0;
        for (let j = a; j < Math.min(GRID - 1, a + SIZE); j++) for (let i = b; i < Math.min(GRID - 1, b + SIZE); i++) quad(i, j);
        const t = new THREE.BufferGeometry();
        for (const k of ['position', 'normal', 'color', 'uv']) t.setAttribute(k, g.attributes[k]);
        t.setIndex(idx.slice());
        const x = b + SIZE / 2 - HALF, z = a + SIZE / 2 - HALF;
        t.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, floorAt(x, z), z), 27);
        const m = new THREE.Mesh(t, material); m.receiveShadow = true; tiles.push(m);
    }
    return tiles;
}

const cellOf = (x, z) => Math.floor((x + 100) / 26) * 10 + Math.floor((z + 100) / 26);
function boulders() {
    const areas = new Map(), v = new THREE.Vector3();
    for (const r of rocks) {
        const big = Math.max(r.rx, r.ry, r.rz), g = new THREE.SphereGeometry(1, big > 2.6 ? 32 : big > 1.3 ? 18 : 12, big > 2.6 ? 20 : big > 1.3 ? 12 : 8), p = g.attributes.position, worn = Math.min(0.3, big * 0.1);
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).normalize();
            const d = rockSkin(v.x, v.y, v.z, r.seed), s = r.seed * 1.7;
            // hollows and ledges, only ever inwards, so nothing you see is outside what you bump into
            const x = v.x * r.rx, y = v.y * r.ry, z = v.z * r.rz, rough = Math.abs(noise(x * 0.8 + y * 0.5 + s, z * 0.8 - y * 0.4, 91) * 2 - 1), step = (r.y + y) * 0.9 + noise(x * 0.4 + s, z * 0.4, 92) * 1.6, ledge = smooth(0.55, 0.95, step - Math.floor(step)) * (1 - Math.abs(v.y)), k = 1 - ((1 - rough) ** 3 * 0.75 + ledge * 0.55) * worn / big;
            p.setXYZ(i, x * d * k, y * d * k, z * d * k);
        }
        // smooth shading: take the direction from the shape, not from each triangle
        g.computeVertexNormals();
        const nn = g.attributes.normal;
        for (let i = 0; i < p.count; i++) { v.set(p.getX(i) / r.rx ** 2, p.getY(i) / r.ry ** 2, p.getZ(i) / r.rz ** 2).normalize(); nn.setXYZ(i, nn.getX(i) * 0.72 + v.x * 0.28, nn.getY(i) * 0.72 + v.y * 0.28, nn.getZ(i) * 0.72 + v.z * 0.28); }
        const cell = cellOf(r.x, r.z);
        if (!areas.has(cell)) areas.set(cell, []);
        areas.get(cell).push([g, 0xffffff, at(r.x, r.y, r.z)]);
    }
    const material = skin(mat(0xffffff, 0.92, { vertexColors: true }), ROCK);
    return [...areas.values()].map(parts => rockArea(join(parts), material));
}
function rockArea(g, material) {
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    const stone = C(0x8E8AA6), dark = C(0x5E5C7C), pink = C(0xD98BA6), moss = C(0x7FA878), pale = C(0xC9C2C4), hot = C(0xFF7F9E), gold = C(0xFFB763), lilac = C(0xB08CFF), teal = C(0x58CDBE);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = noise(x * 0.9 + y, z * 0.9, 21), b = noise(x * 0.45, z * 0.45 + y * 0.6, 22);
        let k = tint(dark, stone, 0.35 + a * 0.8);
        if (y > 0.35) k = tint(tint(k, pale, 0.45), moss, smooth(0.5, 0.95, n.getY(i)) * 0.9);
        else k = tint(tint(k, pink, smooth(0.56, 0.78, b) * 0.75), moss, smooth(0.55, 1, n.getY(i)) * smooth(0.45, 0.2, b) * 0.8);
        if (z < -66 && inTropics(x, z) < 1.25) { const lime = tint(C(0xA8967F), C(0xDCCBAA), 0.25 + a * 0.75); k = y > 0.35 ? tint(lime, tint(C(0x5CAF58), C(0x8FD068), b), smooth(0.25, 0.7, n.getY(i) + (a - 0.5) * 0.4) * 0.95) : tint(lime, C(0xE8A68F), smooth(0.56, 0.78, b) * 0.6); if (y > -0.3 && y < 0.5) k = tint(k, C(0x7F7262), 0.35); }
        if (z > 54 && inKingdom(x, z) < 1.1) { const w = noise(x * 0.11, z * 0.11, 23), skin = tint(tint(teal, lilac, smooth(0.34, 0.46, w)), tint(hot, gold, smooth(0.6, 0.72, w)), smooth(0.48, 0.58, w)); k = tint(tint(k, pale, 0.4), skin, 0.42 + 0.3 * smooth(0.3, 0.8, a) * smooth(-0.6, 0.6, n.getY(i))); }  // grown over, each outcrop in a colour of its own
        c.setXYZ(i, k.r, k.g, k.b);
    }
    const m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    return m;
}

function palmTrees(list = palms, seed = 31) {
    const trunk = [], leaves = [], r = random(seed);
    for (const p of list) {
        const lean = 0.9 + r() * 0.8, sx = Math.sin(p.turn), cx = Math.cos(p.turn), bend = u => u * u * lean;
        for (let i = 0; i < 11; i++) { const u = i / 11, w = 0.27 - u * 0.12; trunk.push([new THREE.CylinderGeometry(w * 0.86, w * 1.1, p.h / 10.4, 8), i % 2 ? 0xB98A5E : 0xA97A50, at(p.x + sx * bend(u), p.y + u * p.h + 0.2, p.z + cx * bend(u), cx * u * lean * 0.3, 0, -sx * u * lean * 0.3)]); }
        const tx = p.x + sx * lean, ty = p.y + p.h, tz = p.z + cx * lean;
        for (let i = 0; i < 3; i++) trunk.push([new THREE.SphereGeometry(0.19, 8, 6), 0x7A5236, at(tx + Math.cos(i * 2.1) * 0.24, ty - 0.18, tz + Math.sin(i * 2.1) * 0.24)]);
        for (let i = 0; i < 11; i++) {
            const g = new THREE.PlaneGeometry(0.95, 3.4, 6, 9), q = g.attributes.position, long = 0.8 + r() * 0.35;
            for (let k = 0; k < q.count; k++) {
                const u = (q.getY(k) + 1.7) / 3.4, side = q.getX(k) / 0.475, w = Math.sin(Math.min(1, u * 1.05 + 0.06) * PI) ** 0.6 * 0.5;
                q.setXYZ(k, side * w, Math.sin(u * 1.5) * 0.75 - u * u * 2.3 - Math.abs(side) * 0.17 - (k % 7 % 2) * 0.1 * Math.abs(side), u * 3.1 * long);
            }
            g.computeVertexNormals();
            leaves.push([g, [0x4FAE57, 0x68C25F, 0x3F9B55][i % 3], at(tx, ty, tz, (i % 2) * -0.22, i / 11 * PI * 2 + r() * 0.3, 0)]);
        }
    }
    const a = new THREE.Mesh(join(trunk), mat(0xffffff, 0.9, { vertexColors: true }));
    const b = new THREE.Mesh(join(leaves), moving(mat(0xffffff, 0.7, { vertexColors: true, side: THREE.DoubleSide }), 'palm', 'transformed.y += sin(uTime * 1.3 + position.x * 0.9 + position.z * 0.7) * 0.06; transformed.x += sin(uTime * 0.9 + position.z) * 0.05;'));
    a.castShadow = b.castShadow = true;
    return [a, b];
}

function jetty(deck = JETTY) {
    const parts = [], r = random(8), { x, y, z0, z1, half } = deck;
    for (let z = z0 + 0.2; z < z1; z += 0.44) parts.push([new THREE.BoxGeometry(half * 2 + (r() - 0.5) * 0.2, 0.12, 0.38), [0xD9A878, 0xCF9B69, 0xE3B78A][Math.floor(r() * 3)], at(x + (r() - 0.5) * 0.06, y - 0.06, z, 0, (r() - 0.5) * 0.03, 0)]);
    for (const s of [-1, 1]) {
        parts.push([new THREE.BoxGeometry(0.16, 0.16, z1 - z0), 0xA87650, at(x + s * (half - 0.25), y - 0.2, (z0 + z1) / 2)]);
        for (let z = z0 + 1; z <= z1; z += 4.2) { const f = floorAt(x + s * half, z), h = y + 0.55 - f; parts.push([new THREE.CylinderGeometry(0.15, 0.18, h + 1, 8), 0x96683F, at(x + s * half, f + h / 2 - 0.5, z)], [new THREE.CylinderGeometry(0.19, 0.19, 0.16, 8), 0xFFF3E0, at(x + s * half, y + 0.52, z)]); }
    }
    const m = new THREE.Mesh(join(parts), mat(0xffffff, 0.85, { vertexColors: true }));
    m.castShadow = m.receiveShadow = true;
    return m;
}

// --- reef -----------------------------------------------------------------------------------------------------
const WHITE = new THREE.Color(1, 1, 1), W = 0xffffff, SOFT = 0xE8E8F0;
export const CORAL = Object.fromEntries(['branch', 'brain', 'tubes', 'table', 'fan'].map(k => [k, GROW[k]]));
// what each kind is made of. Shapes that share a material share a draw
export const living = (more = {}, kind = POLYPS) => skin(mat(W, 0.75, { vertexColors: true, ...more }), kind);
export const CORAL_COLORS = [0xFF6F91, 0xFF9A4D, 0xA57BFF, 0xFFD24D, 0x3FD1BE, 0xFF5470, 0xF7A8D8];
export const SWAY = 'float bend = position.y * position.y; transformed.x += sin(uTime * 1.1 + p.x * 0.6 + position.y * 0.5) * bend * AMOUNT; transformed.z += cos(uTime * 0.8 + p.z * 0.7 + position.y * 0.4) * bend * AMOUNT * 0.7;';

// The whole strand leans with the swell; its leaves flutter faster and further out
export const KELP = 'transformed.x += sin(uTime * 0.8 + p.x * 0.5 + position.y * 4.5) * position.y * 0.5; transformed.z += cos(uTime * 0.6 + p.z * 0.5 + position.y * 3.6) * position.y * 0.4; float leaf_ = length(position.xz); transformed.y += sin(uTime * 1.7 + p.x + position.y * 31.0 + leaf_ * 5.0) * leaf_ * 0.022;';

// Everything that grows is laid out once and joined, area by area, so each area is a single draw and is skipped when
// out of view. sets: [[shape, places], ...]. A plant that sways also remembers its own shape and where it stands.
// reach: small things are not drawn further off than this
export function scatter(sets, material, { shadow = false, sways = false, reach = 0, cell = 26 } = {}) {
    // what has a simpler shape for far away is planted twice, and near() shows one or the other
    if (sets.some(s => s[2])) {
        const fine = scatter(sets.map(s => s.slice(0, 2)), material, { shadow, sways, cell: 17 }), far = scatter(sets.map(([g, spots, c]) => [c || g, spots]), material, { shadow: false, sways, cell: 17 });  // shadows only fall close to Lumi
        fine.forEach((m, i) => { m.userData.till = far[i].userData.from = 4; far[i].geometry.boundingSphere = m.geometry.boundingSphere; });
        return [...fine, ...far];
    }
    const areas = new Map();
    for (const [geometry, spots] of sets) for (const s of spots) { const c = cell === 26 ? cellOf(s.x, s.z) : Math.floor((s.x + 150) / cell) * 100 + Math.floor((s.z + 150) / cell); if (!areas.has(c)) areas.set(c, []); areas.get(c).push([geometry, s]); }
    return [...areas.values()].map(list => {
        list.sort((a, b) => a[1].x * 7.3 % 1 - b[1].x * 7.3 % 1);  // mixed, so drawing only the first part thins it evenly
        const n = list.reduce((a, [g]) => a + g.attributes.position.count, 0), m3 = new THREE.Matrix3(), o = new THREE.Object3D(), index = [];
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), own = sways && new Float32Array(n * 3), stand = sways && new Float32Array(n * 4);
        let at = 0;
        for (const [g, s] of list) {
            const w = s.s * (s.w || 1), p = g.attributes.position, q = g.attributes.normal, c = g.attributes.color, tint = s.color || WHITE;
            o.position.set(s.x, s.y, s.z); o.rotation.set(s.rx || 0, s.turn, s.rz || 0); o.scale.set(w, s.s, w); o.updateMatrix(); m3.getNormalMatrix(o.matrix);
            const e = o.matrix.elements, f = m3.elements, P = p.array, Q = q.array, K = c.array;  // plain numbers: this runs a few hundred thousand times
            for (let i = 0; i < p.count * 3; i += 3) {
                const k = at * 3 + i, x = P[i], y = P[i + 1], z = P[i + 2], nx = Q[i], ny = Q[i + 1], nz = Q[i + 2];
                pos[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
                const a = f[0] * nx + f[3] * ny + f[6] * nz, b = f[1] * nx + f[4] * ny + f[7] * nz, d = f[2] * nx + f[5] * ny + f[8] * nz, l = 1 / (Math.sqrt(a * a + b * b + d * d) || 1);
                nor[k] = a * l; nor[k + 1] = b * l; nor[k + 2] = d * l; col[k] = K[i] * tint.r; col[k + 1] = K[i + 1] * tint.g; col[k + 2] = K[i + 2] * tint.b;
                if (sways) { own[k] = x; own[k + 1] = y; own[k + 2] = z; const w4 = (at + i / 3) * 4; stand[w4] = s.x; stand[w4 + 1] = s.y; stand[w4 + 2] = s.z; stand[w4 + 3] = w; }
            }
            for (const i of g.index.array) index.push(i + at);
            at += p.count;
        }
        const g = new THREE.BufferGeometry(), put = (name, array, size) => g.setAttribute(name, new THREE.BufferAttribute(array, size));
        put('position', pos, 3); put('normal', nor, 3); put('color', col, 3);
        if (sways) { put('own', own, 3); put('stand', stand, 4); }
        g.setIndex(index); g.computeBoundingSphere(); g.boundingSphere.radius += sways ? 1 : 0;
        const m = new THREE.Mesh(g, material);
        m.castShadow = shadow; m.receiveShadow = true;
        m.userData.whole = index.length; if (reach) m.userData.till = reach;
        return m;
    });
}
function reef() {
    const r = random(41), out = [], kinds = Object.keys(CORAL), spots = Object.fromEntries(kinds.map(k => [k, []]));
    const inTunnel = (x, z) => { const dx = x - GROTTO.x, dz = z - GROTTO.z, along = dx * Math.sin(GROTTO.turn) + dz * Math.cos(GROTTO.turn), across = dx * Math.cos(GROTTO.turn) - dz * Math.sin(GROTTO.turn); return Math.abs(along) < 13 && Math.abs(across) < 2.6; };
    const beds = Array.from({ length: 17 }, () => ({ x: (r() - 0.5) * 78, z: 5 + r() * 40 }));
    let tries = 0;
    for (let n = 0; n < 300 && tries < 4000; tries++) {
        const a = r() * 6.28, bed = r() < 0.35 ? rocks[Math.floor(r() * LAGOON_ROCKS)] : beds[Math.floor(r() * beds.length)], d = (bed.rx ? bed.rx * 0.9 : 0) + Math.sqrt(r()) * 4.6;
        const x = bed.x + Math.cos(a) * d, z = bed.z + Math.sin(a) * d, y = floorAt(x, z);
        if (y > -2 || y < -17 || inKingdom(x, z) < 1.05 || inTunnel(x, z) || Math.abs(x - JETTY.x) < 2.4 && z < 8 || shells.some(s => Math.hypot(s.x - x, s.z - z) < 1.3)) continue;
        const kind = kinds[Math.floor(r() * kinds.length)], c = C(CORAL_COLORS[Math.floor(r() * CORAL_COLORS.length)]);
        spots[kind].push({ x, y: y - 0.05, z, turn: r() * 6.28, s: 0.7 + r() * r() * 1.5, rx: (r() - 0.5) * 0.25, rz: (r() - 0.5) * 0.25, color: c.offsetHSL(0, 0, (r() - 0.5) * 0.1) });
        n++;
    }
    // Coral that has taken hold on the lagoon's own stone: arch, grotto and boulders. Its own dice, so the beds above stay put
    const q = random(141), extra = { shelf: [], finger: [], mushroom: [], plume: [] };
    for (const k of rocks.slice(0, LAGOON_ROCKS)) for (let i = 0; i < (k.rx > 1.6 ? 3 : 1); i++) {
        const a = q() * 6.28, up = 0.15 + q() * 0.8, flat = Math.sqrt(1 - up * up), dx = Math.cos(a) * flat, dz = Math.sin(a) * flat, d = rockSkin(dx, up, dz, k.seed) * 0.95, x = k.x + dx * d * k.rx, y = k.y + up * d * k.ry, z = k.z + dz * d * k.rz;
        if (y > -1.4 || y < floorAt(x, z) + 0.2 || rocks.some(o => o !== k && Math.hypot((x - o.x) / o.rx, (y - o.y) / o.ry, (z - o.z) / o.rz) < 0.85) || shells.some(s => Math.hypot(s.x - x, s.y - y, s.z - z) < 1.2)) continue;
        const kind = up < 0.5 ? (q() < 0.55 ? 'shelf' : 'fan') : ['branch', 'finger', 'plume', 'brain', 'shelf'][Math.floor(q() * 5)], lean = kind === 'shelf' ? 0.1 : 0.75;
        (extra[kind] || spots[kind]).push({ x, y: y - 0.06, z, turn: kind === 'fan' ? Math.atan2(dx, dz) + PI / 2 : q() * 6.28, s: 0.45 + q() * 0.75, rx: dz * lean, rz: -dx * lean, color: C(CORAL_COLORS[Math.floor(q() * CORAL_COLORS.length)]) });
    }
    for (let n = 0; n < 1500 && extra.plume.length + extra.finger.length + extra.mushroom.length < 150; n++) {
        const bed = beds[Math.floor(q() * beds.length)], a = q() * 6.28, d = Math.sqrt(q()) * 5.5, x = bed.x + Math.cos(a) * d, z = bed.z + Math.sin(a) * d, y = floorAt(x, z);
        if (y > -2.2 || y < -17 || inKingdom(x, z) < 1.05 || inTunnel(x, z) || Math.abs(x - JETTY.x) < 2.4 && z < 8 || shells.some(s => Math.hypot(s.x - x, s.z - z) < 1.3)) continue;
        extra[['finger', 'mushroom', 'plume'][n % 3]].push({ x, y: y - 0.05, z, turn: q() * 6.28, s: 0.55 + q() * 0.8, rx: (q() - 0.5) * 0.2, rz: (q() - 0.5) * 0.2, color: C([0xFF8A6B, 0xC9A0FF, 0xFFC861, 0x7FE0C0, 0xFF7FA8, 0xF2E2C4][Math.floor(q() * 6)]) });
    }
    Object.assign(spots, extra);
    const set = k => [GROW[k](), spots[k], coarse(GROW[k])()];
    out.push(...scatter([set('brain')], living({}, BRAIN), { shadow: true }));
    out.push(...scatter([set('table'), set('shelf'), set('branch'), set('tubes'), set('finger'), set('mushroom')], living({ side: THREE.DoubleSide }), { shadow: true }));
    out.push(...scatter([set('fan'), set('plume')], moving(living({ side: THREE.DoubleSide }), 'fan', SWAY.replace(/AMOUNT/g, '0.06'), '', true), { sways: true }));

    // Seagrass in the shallows, kelp where it is deeper
    const tuft = grassTuft(), grass = [], kelp = [];
    for (let n = 0; n < 9000 && grass.length < 950; n++) { const x = (r() - 0.5) * 100, z = -26 + r() * 66, y = floorAt(x, z); if (y < -1.2 && y > -9.5 && noise(x * 0.13, z * 0.13, 5) > 0.6 && !inTunnel(x, z)) grass.push({ x, y: y - 0.04, z, turn: r() * 6.28, s: 0.55 + r() * 0.75 }); }
    out.push(...scatter([[tuft, grass, coarse(grassTuft)()]], moving(living({ side: THREE.DoubleSide }, PLANT), 'grass', SWAY.replace(/AMOUNT/g, '0.2'), '', true), { sways: true }));
    for (let n = 0; n < 6000 && kelp.length < 130; n++) { const x = (r() - 0.5) * 110, z = 14 + r() * 40, y = floorAt(x, z); if (y < -7.5 && y > -15 && noise(x * 0.1, z * 0.1, 6) > 0.66 && !inTunnel(x, z)) kelp.push({ x, y: y - 0.1, z, turn: r() * 6.28, s: Math.min(-y - 1.4, 3.6 + r() * 4.5), w: 0.24 }); }
    out.push(...scatter([[kelpStrand(61), kelp.filter((k, i) => i % 2), coarse(() => kelpStrand(61))()], [kelpStrand(83, 15), kelp.filter((k, i) => i % 2 === 0), coarse(() => kelpStrand(83, 15))()]], moving(living({ side: THREE.DoubleSide }, PLANT), 'kelp', KELP, '', true), { sways: true, shadow: true }));
    out.push(...litter());

    // Lit crystals inside the grotto
    const gems = [];
    for (let i = 0; i < 26; i++) { const along = (r() - 0.5) * 17, side = r() < 0.5 ? -1 : 1, across = side * (3 + r() * 1), x = GROTTO.x + Math.sin(GROTTO.turn) * along + Math.cos(GROTTO.turn) * across, z = GROTTO.z + Math.cos(GROTTO.turn) * along - Math.sin(GROTTO.turn) * across; gems.push({ x, y: floorAt(x, z) + 0.1, z, turn: r() * 6, s: 0.5 + r() * 0.9, rx: (r() - 0.5) * 0.9, rz: side * (0.2 + r() * 0.4) }); }
    const gem = join([[new THREE.CylinderGeometry(0.02, 0.16, 0.9, 6), 0x9DF6FF, at(0, 0.45, 0)], [new THREE.CylinderGeometry(0.01, 0.1, 0.55, 6), 0xC9B6FF, at(0.16, 0.25, 0.05, 0, 0, -0.4)]]);
    out.push(...scatter([[gem, gems]], mat(0xffffff, 0.2, { vertexColors: true, emissive: 0x38C8E8, emissiveIntensity: 0.75, flatShading: true })));
    return out;
}

// What the sea has dropped: stones, shells and their pieces, urchins, and fossils worn out of the rock
function litter() {
    const r = random(151), spots = Object.fromEntries(Object.keys(LITTER).map(k => [k, []])), want = { stones: 520, scallop: 150, conch: 70, urchin: 74, fossil: 40 }, tones = { stones: [0x9A98A6, 0xB8AFA4, 0x7F8794, 0xC9BBA6], scallop: [0xFFE3D2, 0xF7B9A4, 0xF4EFE4, 0xD9B8D8], conch: [0xF6D9B8, 0xE8B49A, 0xF7EFE2], urchin: [0x3A2C52, 0x5A2A4C, 0x2E3350], fossil: [0xCDBFA6, 0xB9AC9C] };
    for (const kind in want) for (let n = 0; n < want[kind] * 14 && spots[kind].length < want[kind]; n++) {
        const isles = r() < 0.25, x = isles ? 4 + (r() - 0.5) * 124 : (r() - 0.5) * 112, z = isles ? -97 + (r() - 0.5) * 50 : -24 + r() * 142, y = floorAt(x, z), slope = Math.abs(floorAt(x + 0.5, z) - floorAt(x - 0.5, z)) + Math.abs(floorAt(x, z + 0.5) - floorAt(x, z - 0.5));
        if (y > (kind === 'urchin' ? -2 : -0.4) || slope > 1.1 || inCaves(x, z) < 1.2 || noise(x * 0.17, z * 0.17, 95) < (kind === 'stones' ? 0.45 : 0.3) || kind === 'urchin' && (Math.abs(x) < 4 || !rocks.some(o => Math.hypot(o.x - x, o.z - z) < Math.max(o.rx, o.rz) + 1.6))) continue;
        spots[kind].push({ x, y: y - (kind === 'fossil' ? 0.015 : 0.02), z, turn: r() * 6.28, s: kind === 'fossil' ? 0.6 + r() * r() * 1.8 : 0.6 + r() * 0.75, rx: (floorAt(x, z + 0.4) - floorAt(x, z - 0.4)) * -1.1, rz: (floorAt(x + 0.4, z) - floorAt(x - 0.4, z)) * 1.1, color: C(tones[kind][Math.floor(r() * tones[kind].length)]) });
    }
    return scatter(Object.keys(LITTER).map(k => [LITTER[k](), spots[k]]), living({ side: THREE.DoubleSide }, PLAIN), { reach: 12, cell: 17 });
}

// --- shells, floating things, fish ------------------------------------------------------------------------------
export function shellMesh() {
    const g = new THREE.SphereGeometry(0.42, 26, 8, 0, PI * 2, 0, PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z + 0.4), k = 1 + Math.cos(a * 15) * 0.045; p.setXYZ(i, x * k * (0.75 + 0.35 * (z + 0.42)), y * 0.42 * k, z * k); }
    g.computeVertexNormals();
    const o = new THREE.Group(), pearl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), mat(0xFFFFFF, 0.15, { emissive: 0xBFEFFF, emissiveIntensity: 0.5 }));
    const make = (c, rx) => { const s = new THREE.Mesh(g, mat(c, 0.35, { side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.28 })); const h = new THREE.Group(); h.position.z = -0.4; s.position.z = 0.4; h.rotation.x = rx; h.add(s); s.castShadow = true; return h; };
    const low = make(0xFFD9A8, PI - 0.12);
    o.add(make(0xFF9FC0, -0.62), low, pearl);
    pearl.position.set(0, 0.03, 0.12);
    return o;
}
function propMesh(p) {
    if (p.kind === 'ball') {
        const c = document.createElement('canvas'); c.width = 256; c.height = 8;
        const x = c.getContext('2d'); ['#FF6F91', '#FFFFFF', '#FFC93D', '#FFFFFF', '#3DB8FF', '#FFFFFF'].forEach((k, i) => { x.fillStyle = k; x.fillRect(i * 256 / 6, 0, 43, 8); });
        return new THREE.Mesh(new THREE.SphereGeometry(p.r, 26, 18), mat(0xffffff, 0.35, { map: new THREE.CanvasTexture(c) }));
    }
    if (p.kind === 'coconut') return new THREE.Mesh(join([[new THREE.SphereGeometry(p.r, 14, 10), 0x7A5236, null], ...[[0.08, 0.1], [-0.08, 0.1], [0, -0.03]].map(([x, y]) => [new THREE.SphereGeometry(0.045, 6, 5), 0x3A2416, at(x, y, p.r * 0.93)])]), mat(0xffffff, 0.95, { vertexColors: true }));
    if (p.kind === 'crate') { const b = p.box[0], parts = [[new THREE.BoxGeometry(b * 1.86, b * 1.86, b * 1.86), 0xC08A58, null]]; for (const a of [-1, 1]) for (const d of [-1, 1]) parts.push([new THREE.BoxGeometry(b * 2, 0.13, 0.13), 0xE0B07C, at(0, a * (b - 0.06), d * (b - 0.06))], [new THREE.BoxGeometry(0.13, b * 2, 0.13), 0xE0B07C, at(a * (b - 0.06), 0, d * (b - 0.06))], [new THREE.BoxGeometry(0.13, 0.13, b * 2), 0xE0B07C, at(a * (b - 0.06), d * (b - 0.06), 0)]); return new THREE.Mesh(join(parts), mat(0xffffff, 0.85, { vertexColors: true })); }
    if (p.kind === 'barrel') return new THREE.Mesh(join([[new THREE.CylinderGeometry(p.r * 0.86, p.r * 0.86, p.h, 16), 0xB87B4B, null], [new THREE.CylinderGeometry(p.r, p.r, p.h * 0.5, 16), 0xC98B58, null], ...[-0.34, 0.34].map(y => [new THREE.CylinderGeometry(p.r * 0.98, p.r * 0.98, 0.09, 16), 0x5E6A80, at(0, y, 0)])]), mat(0xffffff, 0.7, { vertexColors: true }));
    if (p.kind === 'raft') { const [w, h, d] = p.box, parts = []; for (let i = 0; i < 6; i++) parts.push([new THREE.CylinderGeometry(h * 1.15, h * 1.15, w * 2, 10), i % 2 ? 0xC99A68 : 0xB98655, at(0, 0, (i - 2.5) * d / 3, 0, 0, PI / 2)]); for (const s of [-1, 1]) parts.push([new THREE.BoxGeometry(0.16, 0.1, d * 2.05), 0xFFF0D8, at(s * w * 0.68, h * 1.05, 0)]); return new THREE.Mesh(join(parts), mat(0xffffff, 0.9, { vertexColors: true })); }
    return new THREE.Mesh(new THREE.DodecahedronGeometry(p.r * 1.06, 1), mat(0x7E7C96, 0.95, { flatShading: true }));
}
export { fishMesh };

export function buildScenery(scene, found) {
    // Lights stay on for every drawing pass, or Three.js would rebuild each material's lighting every frame
    const day = new THREE.HemisphereLight(0xDDF3FF, 0xE8CFA0, 0.52), sun = new THREE.DirectionalLight(0xFFF1D6, 0.5), fill = new THREE.DirectionalLight(0xFFF6EA, 0.16);  // fill: a little light from the camera, so Lumi's face is never in the dark
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
    sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.12;
    day.layers.enableAll(); sun.layers.enableAll(); fill.layers.enableAll();
    scene.add(day, sun, sun.target, fill, fill.target, ...palmTrees(), jetty());
    let share = 1;
    const ground = land(), still = [...ground, ...boulders(), ...reef()];
    // the palms of the islands, one island at a time
    for (const [a, b] of [[-70, -44], [-44, 0], [0, 14], [14, 44], [44, 80]]) { const own = ISLAND_PALMS.filter(p => p.x > a && p.x <= b); if (own.length) still.push(...palmTrees(own, 60 + b)); }
    still.push(jetty(LANDING)); still.forEach(addStill);
    function addStill(m) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.matrixAutoUpdate = false; scene.add(m); }

    const shellList = shells.map((s, i) => { const o = shellMesh(); o.position.set(s.x, s.y, s.z); o.visible = !found.includes(i); scene.add(o); return o; });
    let props = [];
    const schools = SCHOOLS.map(def => { const m = fishMesh(def); scene.add(m); return m; });
    const o = new THREE.Object3D(), ahead = new THREE.Vector3();
    return {
        sun, fill, shells: shellList,
        setProps(list) { props.forEach(m => scene.remove(m)); props = list.map(p => { const m = propMesh(p); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }); },
        placeProp(i, q) { props[i].position.set(q.x, q.y, q.z); props[i].quaternion.set(q.qx, q.qy, q.qz, q.qw); },
        addStill(m) { still.push(m); addStill(m); },
        // What the water hides at a distance is not drawn. plants: how much of what grows is drawn, 0 to 1
        near(eye, under, reach) {
            for (const m of still) {
                const b = m.geometry.boundingSphere, top = b.center.y + b.radius, d = Math.hypot(b.center.x - eye.x, b.center.y - eye.y, b.center.z - eye.z) - b.radius;
                m.renderOrder = 1 + Math.max(0, Math.floor(d / 4)) + (ground.includes(m) ? 40 : 0);  // nearest first, sand last: what is hidden is then never coloured in
                m.visible = d < (under ? reach : top < 1 ? reach * 0.9 : 400) && d < (m.userData.till || (under && m.userData.whole ? reach * 0.64 : 1e9)) && d >= (m.userData.from || -1e9);
                // what grows gets thinner with distance, a plant at a time, where the water already hides most of it
                if (m.userData.whole && m.visible) m.geometry.setDrawRange(0, Math.floor(m.userData.whole * share * Math.min(1, Math.max(0.2, 1.3 - d / reach)) / 3) * 3);
            }
        },
        thin(plants) { share = plants; },
        // the sun of Tropical Paradise: warmer and stronger. k: 0 to 1
        // s: the hour, from skyAt. under: how much the rock overhead shuts it out
        warm(k, s, under = 0) {
            const mixIn = (v, to) => v + (to - v) * under, dim = Math.max(0.3, s.water[0] * 0.3 + s.water[1] * 0.5 + s.water[2] * 0.2);
            sun.color.setRGB(s.light[0], s.light[1] - k * 0.03, s.light[2] - k * 0.1); sun.intensity = mixIn((s.strength + k * 0.1) * s.beam, 0.5);
            day.color.setRGB(mixIn(0.62 + s.low[0] * 0.28, 0.87), mixIn(0.66 + s.low[1] * 0.3, 0.95), mixIn(0.7 + s.low[2] * 0.32, 1)); day.groundColor.setRGB(0.91 * mixIn(0.6 + s.day * 0.4, 1), 0.81 * mixIn(0.68 + s.day * 0.32, 1), 0.63 * mixIn(1 + (1 - s.day) * 0.3, 1)); day.intensity = mixIn((0.6 - k * 0.04) * (0.42 + dim * 0.58), 0.52); fill.intensity = 0.2 + s.dusk * 0.14 + s.night * 0.08;
        },
        hideSchool(i) { schools[i].visible = false; },
        drawSchool(i, school) {
            schools[i].visible = true;
            school.fish.forEach((f, k) => placeFish(schools[i], k, f)); placed(schools[i]);
        },
        update(t, focus, sunDir) {
            shellList.forEach((s, i) => { if (s.visible) { s.scale.setScalar(0.75); s.rotation.y = t * 0.9 + i; s.position.y = shells[i].y + Math.sin(t * 1.6 + i) * 0.09; } });
            // Shadows follow Lumi, moving in whole texels so they do not shimmer
            const step = 34 / sun.shadow.mapSize.x, x = Math.round(focus.x / step) * step, y = Math.round(focus.y / step) * step, z = Math.round(focus.z / step) * step;
            sun.target.position.set(x, y, z);
            sun.position.set(x + sunDir.x * 36, y + sunDir.y * 36, z + sunDir.z * 36);
        },
    };
}
