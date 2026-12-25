// Turns a list of tapered limbs into one seamless surface. Each part is a round cone from a to b; parts melt
// into each other, so shoulders and haunches grow out of the body instead of sitting on it.

// signed distance from (x,y,z) to one part
export function partDistance(p, x, y, z) {
    const s = p.s || [1, 1, 1];
    const px = (x - p.a[0]) / s[0], py = (y - p.a[1]) / s[1], pz = (z - p.a[2]) / s[2];
    const bx = (p.b[0] - p.a[0]) / s[0], by = (p.b[1] - p.a[1]) / s[1], bz = (p.b[2] - p.a[2]) / s[2];
    const len = bx * bx + by * by + bz * bz;
    const t = len ? Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / len)) : 0;
    const d = Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (p.ra + (p.rb - p.ra) * t);
    return d * Math.min(s[0], s[1], s[2]);
}
const melt = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };

export function fieldOf(parts, { blend = 0.12, carve = [] } = {}) {
    // a box round each part, so far-off parts are not measured
    const boxes = parts.map(p => { const r = Math.max(p.ra, p.rb) * Math.max(...(p.s || [1])) + (p.k || blend) + 0.1; return [0, 1, 2].flatMap(i => [Math.min(p.a[i], p.b[i]) - r, Math.max(p.a[i], p.b[i]) + r]); });
    return (x, y, z) => {
        let d = 1;
        for (let i = 0; i < parts.length; i++) {
            const q = boxes[i];
            if (x < q[0] || x > q[1] || y < q[2] || y > q[3] || z < q[4] || z > q[5]) continue;
            d = melt(d, partDistance(parts[i], x, y, z), parts[i].k || blend);
        }
        for (const c of carve) d = Math.max(d, -c(x, y, z));
        return d;
    };
}

// Surface nets: one vertex in every grid cell the surface passes through, joined to its neighbours
export function surface(field, min, max, cell) {
    const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / cell) + 1), [nx, ny, nz] = n;
    const value = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) value[at(i, j, k)] = field(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
    const id = new Int32Array(nx * ny * nz).fill(-1), positions = [], index = [];
    const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const v = new Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) { v[c] = value[at(i + corner[c][0], j + corner[c][1], k + corner[c][2])]; if (v[c] < 0) inside++; }
        if (!inside || inside === 8) continue;
        let x = 0, y = 0, z = 0, count = 0;
        for (const [a, b] of edges) {
            if ((v[a] < 0) === (v[b] < 0)) continue;
            const t = v[a] / (v[a] - v[b]);
            x += corner[a][0] + (corner[b][0] - corner[a][0]) * t; y += corner[a][1] + (corner[b][1] - corner[a][1]) * t; z += corner[a][2] + (corner[b][2] - corner[a][2]) * t; count++;
        }
        id[at(i, j, k)] = positions.length / 3;
        positions.push(min[0] + (i + x / count) * cell, min[1] + (j + y / count) * cell, min[2] + (k + z / count) * cell);
    }
    // every grid edge the surface crosses gets a square between the four cells around it
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const here = value[at(i, j, k)] < 0;
        if (here !== value[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !here);
        if (here !== value[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k - 1)], id[at(i, j, k)], !here);
        if (here !== value[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !here);
    }
    return { positions, index };
}
