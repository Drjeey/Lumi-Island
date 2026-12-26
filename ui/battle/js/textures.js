// Surfaces painted in code: no picture files. Noise that tiles, rock shapes, and albedo with a matching normal map.
const THREE = globalThis.window?.THREE;  // absent on the painting thread

// A repeatable random
export function random(seed = 7) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const N = 256, lattice = new Float32Array(N * N);
{ const r = random(4127); for (let i = 0; i < N * N; i++) lattice[i] = r(); }
const at = (x, y) => lattice[(y & (N - 1)) * N + (x & (N - 1))];
const smooth = t => t * t * (3 - 2 * t);
// Value noise, 0 to 1, repeating every `period` cells
export function noise(x, y, period = N) {
    const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
    const x0 = ((xi % period) + period) % period, y0 = ((yi % period) + period) % period, x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
    const a = at(x0, y0), b = at(x1, y0), c = at(x0, y1), d = at(x1, y1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, period = N, octaves = 4) {
    let sum = 0, amp = 0.5;
    for (let i = 0; i < octaves; i++) { sum += noise(x, y, period) * amp; x *= 2; y *= 2; period *= 2; amp *= 0.5; }
    return sum;
}
// Distance to the nearest and second nearest scattered point, for stones, cracks and ice; tiles like noise
export function cells(x, y, period = N) {
    const xi = Math.floor(x), yi = Math.floor(y);
    let near = 9, next = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const cx = xi + i, cy = yi + j, wx = ((cx % period) + period) % period, wy = ((cy % period) + period) % period;
        const d = Math.hypot(cx + at(wx, wy) - x, cy + at(wx + 37, wy + 91) - y);
        if (d < near) { next = near; near = d; id = at(wx + 11, wy + 53); } else if (d < next) next = d;
    }
    return { near, edge: next - near, id };
}

export const rgb = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255];
export const blend = (a, b, t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTexture(c, repeat) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 4;
    return t;
}
export function painted(w, h, draw, repeat = 1) { const c = canvas(w, h); draw(c.getContext('2d'), w, h); return toTexture(c, repeat); }

// paint(u, v) gives { c: [r, g, b], h: height 0 to 1, glow: [r, g, b] or nothing }. The sums only, with no page
// needed, so a background thread can do them: albedo, normal map and glow as raw pixels
export function paintSurface(size, paint, { depth = 3, glows = false } = {}) {
    const a = new Uint8ClampedArray(size * size * 4), n = new Uint8ClampedArray(size * size * 4), e = glows ? new Uint8ClampedArray(size * size * 4) : null;
    const heights = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const p = paint(x / size, y / size), i = y * size + x, k = i * 4;
        heights[i] = p.h;
        a[k] = p.c[0]; a[k + 1] = p.c[1]; a[k + 2] = p.c[2]; a[k + 3] = 255;
        if (e) { const g = p.glow || [0, 0, 0]; e[k] = g[0]; e[k + 1] = g[1]; e[k + 2] = g[2]; e[k + 3] = 255; }
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const k = (y * size + x) * 4;
        const dx = (heights[y * size + ((x + 1) % size)] - heights[y * size + ((x + size - 1) % size)]) * depth;
        const dy = (heights[((y + 1) % size) * size + x] - heights[((y + size - 1) % size) * size + x]) * depth;
        const len = Math.hypot(dx, dy, 1);
        n[k] = 128 - dx / len * 127; n[k + 1] = 128 + dy / len * 127; n[k + 2] = 128 + 127 / len; n[k + 3] = 255;
    }
    return { size, a, n, e };
}
// Raw pixels made into the three textures
export function toSurface({ size, a, n, e }, repeat = 1) {
    const texture = pixels => { const c = canvas(size); c.getContext('2d').putImageData(new ImageData(pixels, size, size), 0, 0); return toTexture(c, repeat); };
    return { map: texture(a), normalMap: texture(n), emissiveMap: e ? texture(e) : null };
}
export const surface = (size, paint, options = {}) => toSurface(paintSurface(size, paint, options), options.repeat);

// A lump of stone. square under 1 makes it blocky; uvs are laid on from whichever side each face looks at
export function chunk(sx, sy, sz, { detail = 1, rough = 0.14, square = 0.62, seed = 1, scale = 0.9 } = {}) {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position;
    const shape = v => Math.sign(v) * Math.pow(Math.abs(v), square);
    for (let i = 0; i < p.count; i++) {
        const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
        const k = 1 + (noise(a * 2.3 + seed * 7, b * 2.3 + c * 1.7 + seed * 3) - 0.5) * 2 * rough;
        p.setXYZ(i, shape(a) * k * sx, shape(b) * k * sy, shape(c) * k * sz);
    }
    g.computeVertexNormals();
    boxUv(g, scale);
    return g;
}
// For shapes made of separate triangles
export function boxUv(g, scale = 1) {
    const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i + 2 < p.count; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
        n.subVectors(b, a).cross(c.clone().sub(a));
        const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
        [a, b, c].forEach((v, j) => { uv[(i + j) * 2] = (x > y && x > z ? v.z : v.x) * scale; uv[(i + j) * 2 + 1] = (y >= x && y > z ? v.z : v.y) * scale; });
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
}

// Every separate piece is its own trip to the graphics card, twice with shadows. This welds the pieces of one
// thing that share a material into one, leaving alone anything with parts of its own or listed in `keep`
export function weld(node, keep = new Set()) {
    const by = new Map();
    for (const o of node.children) {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || keep.has(o) || Array.isArray(o.material)) continue;
        if (!by.has(o.material)) by.set(o.material, []);
        by.get(o.material).push(o);
    }
    for (const [material, parts] of by) {
        if (parts.length < 2) continue;
        const pieces = parts.map(o => { o.updateMatrix(); return (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); });
        const whole = new THREE.BufferGeometry();
        for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
            const all = new Float32Array(pieces.reduce((n, g) => n + g.attributes.position.count * size, 0));
            let at = 0;
            for (const g of pieces) { all.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
            whole.setAttribute(name, new THREE.BufferAttribute(all, size));
        }
        const o = new THREE.Mesh(whole, material);
        o.castShadow = parts.some(x => x.castShadow);
        o.receiveShadow = parts.some(x => x.receiveShadow);
        for (const x of parts) { node.remove(x); x.geometry.dispose(); }
        for (const g of pieces) g.dispose();
        node.add(o);
    }
}
