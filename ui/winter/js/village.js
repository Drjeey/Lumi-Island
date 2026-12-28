// The buildings and everything people made: cottages, stalls, lamps, fountain, gate, and the things worth finding.
import { HOUSES, STALLS, LAMPS, BENCHES, BARRELS, LOGS, DRIFTS, FOUNTAIN, FIRE, SNOWMAN, SLEIGH, BELL, GATE, TARGETS, FINDS, heightAt, groundAt, streetAt, houseOf, doorOf, smooth } from './world.js';
import { paintAt } from './run.js';
import { Bag, box, metres } from './bag.js';
import { MAP, lin, patch, U } from './materials.js';
const THREE = window.THREE, PI = Math.PI;
const M4 = THREE.Matrix4, V = THREE.Vector3;
export const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const place = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new M4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new V(s, s, s) : new V(...s));
const ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b), rod = (r0, r1, h, n = 9) => metres(new THREE.CylinderGeometry(r0, r1, h, n), 'y');

// The roof line: how high it is `t` of the way (0 ridge, 1 eave) down, with an upturned eave
const LINE = (t, roof) => roof * (1 - t) - Math.sin(t * PI) * roof * 0.075 + Math.max(0, t - 0.8) ** 2 * roof * 1.5;

// Builds one house after another out of the bags it is given: the village's, and those in the regions beyond
export function houseMaker({ M, B, rnd, group, bulbs, chimneys, glow, garlands, heightAt: high = heightAt }) {
    // --- one house, in its own axes: door towards +z -------------------------------------------------------------
    return function house(h, n) {
        const y0 = high(h.x, h.z), root = place(h.x, y0, h.z, h.turn), on = (bag, g, m, o = {}) => B[bag].add(g, root.clone().multiply(m), { seed: n * 1.37 + (o.seed || 0), ...o });
        const { w, d } = h, H = h.h, over = 0.62, half = w / 2 + over, dark = new THREE.Color(h.wall).multiplyScalar(0.62).getHex(), T = 0.24;
        on('stone', box(w + 0.34, 1.3, d + 0.34), place(0, -0.18, 0), { color: 0xE6E2DC });
        on('wood', box(w, H, d, 'x', n * 0.31), place(0, H / 2 + 0.3, 0), { color: h.wall, snow: 0 });
        // gable ends follow the roof line
        const seg = 9, eave = t => H + 0.3 + LINE(t, h.roof), tIn = w / 2 / half;
        for (const s of [1, -1]) {
            const p = [], uv = [], ix = []; let k = 0;
            for (let i = -seg; i <= seg; i++) { const x = i / seg * w / 2; p.push(x * s, H + 0.25, s * d / 2, x * s, eave(Math.abs(i) / seg * tIn) - 0.02, s * d / 2); uv.push((H + 0.25) / 2.4, x / 2.4, eave(Math.abs(i) / seg * tIn) / 2.4, x / 2.4); if (i < seg) { ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); k += 2; } }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
            on('wood', g, new M4(), { color: h.wall, seed: 0.4, snow: 0 });
        }
        // timber frame, a little proud of the boards
        const beam = (l, x, y, z, along, rz = 0) => on('wood', along === 'y' ? box(T, l, T, 'y', x) : along === 'z' ? box(T, T, l, 'z', y) : box(l, T, T, 'x', y), place(x, y, z, 0, 0, rz), { color: dark, seed: 0.7, snow: 0.7 });
        for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) beam(H + 0.1, x, H / 2 + 0.3, z, 'y');
        for (const z of [-d / 2, d / 2]) { beam(w + T, 0, H + 0.3, z, 'x'); beam(w + T, 0, 0.52, z, 'x'); beam(h.roof * 0.8, 0, H + 0.3 + h.roof * 0.4, z, 'y'); for (const s of [-1, 1]) on('wood', box(T * 0.8, w * 0.34, T * 0.8, 'y'), place(s * w * 0.2, H + 0.3 + h.roof * 0.22, z, 0, 0, s * 0.95), { color: dark, seed: 0.9, snow: 0.6 }); }
        for (const x of [-w / 2, w / 2]) { beam(d + T, x, H + 0.3, 0, 'z'); beam(d + T, x, 0.52, 0, 'z'); }

        // roof: a thick curved sheet of shingles, then a slab of snow that has slid part of the way down
        const len = d + 1.5, nt = 12, nz = 14, sheet = (lift, from, to, bag, opts, lump) => {
            for (const s of [-1, 1]) {
                const p = [], uv = [], c = [], ix = []; let run = 0, px = 0, py = 0;
                for (let i = 0; i <= nt; i++) {
                    for (let j = 0; j <= nz; j++) {
                        const z = (j / nz - 0.5) * len, end = to(z, s), t = from + (end - from) * i / nt, x = s * t * half, y = eave(t);
                        const e = 0.01, tx = s * half * e, ty = eave(t + e) - y, l = Math.hypot(tx, ty), nx = -ty / l * s, ny = Math.abs(tx) / l, up = lump ? lump(t, z, i / nt, j / nz, s) : lift;
                        p.push(x + nx * up * s * s, y + ny * up, z);
                        if (!j) { if (i) run += Math.hypot(x - px, y - py); px = x; py = y; }
                        uv.push(lump ? x * 0.3 : z / 2.6, lump ? z * 0.3 : -run / 2.6);
                    }
                }
                for (let i = 0; i < nt; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; s > 0 ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); }
                const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
                on(bag, g, new M4(), opts);
            }
        };
        sheet(0.14, 0, () => 1, 'roof', { color: h.id === 'cabin' ? 0x9A8C84 : h.tile || [0xD98B72, 0x9DB0BE, 0xC79A78, 0xB9877C][n % 4], snow: 0.35 });
        sheet(-0.02, 0, () => 0.995, 'wood', { color: dark, snow: 0 });
        const ph = n * 2.1, slid = (z, s) => 0.72 + Math.sin(z * 1.3 + ph + s) * 0.07 + Math.sin(z * 2.9 + ph * 2 + s * 2) * 0.045 + (h.id === 'cabin' ? 0.2 : 0);
        sheet(0, 0, slid, 'drift', {}, (t, z, i, j) => { const edge = Math.min(1, (1 - i) * 5) ** 0.5, side = Math.min(1, Math.min(j, 1 - j) * 9) ** 0.5; return 0.13 + (0.27 + Math.sin(z * 1.7 + ph) * 0.05 + Math.sin(t * 9 + z) * 0.03) * edge * side; });
        // boards along the gable edges and icicles under the eaves
        for (const z of [-len / 2, len / 2]) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, x0 = s * a * half, x1 = s * b * half, y1 = eave(a), y2 = eave(b), l = Math.hypot(x1 - x0, y2 - y1); on('painted', box(l + 0.05, 0.3, 0.12, 'x', a), place((x0 + x1) / 2, (y1 + y2) / 2, z, 0, 0, Math.atan2(y2 - y1, x1 - x0)), { color: h.paint, wear: h.wear, snow: 0.5 }); }
        for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const l = 0.12 + rnd() ** 2 * 0.62; on('ice', new THREE.ConeGeometry(0.035 + l * 0.05, l, 6), place(s * (half - 0.03), eave(1) - l / 2 + 0.05, (rnd() - 0.5) * len * 0.94, 0, PI)); }

        // windows: pane (a virtual room), frame, sill with snow, shutters
        const pane = (x, y, ww, hh, z, ry, kind, lit, shutters = true) => {
            const at = place(0, 0, 0, ry).multiply(place(x, y, z)), add = (bag, g, mm, o) => on(bag, g, at.clone().multiply(mm), o);
            add('window', new THREE.PlaneGeometry(ww, hh), place(0, 0, 0.03), { room: [ww, hh, rnd(), kind + Math.min(0.96, lit)] });
            const bar = (bw, bh, bx, by, dz = 0.07) => add('painted', box(bw, bh, 0.1, bw > bh ? 'x' : 'y', bx + by), place(bx, by, dz), { color: 0xE9DDC4, wear: h.wear * 0.8, snow: 0.8 });
            bar(ww + 0.22, 0.13, 0, hh / 2 + 0.05); bar(0.13, hh + 0.1, -ww / 2 - 0.05, 0); bar(0.13, hh + 0.1, ww / 2 + 0.05, 0); bar(0.06, hh, 0, 0, 0.05); bar(ww, 0.06, 0, hh * 0.12, 0.05);
            add('painted', box(ww + 0.42, 0.11, 0.34), place(0, -hh / 2 - 0.08, 0.14), { color: 0xE9DDC4, wear: h.wear, snow: 0 });
            add('drift', new THREE.SphereGeometry(0.5, 10, 6), place(0, -hh / 2 - 0.03, 0.17, 0, 0, 0, [ww * 0.95 + 0.28, 0.2, 0.3]));
            if (shutters) for (const s of [-1, 1]) { const loose = h.id === 'cabin' && s > 0 ? 0.16 : 0; add('painted', box(ww * 0.42, hh + 0.12, 0.07, 'y', s), place(s * (ww * 0.72 + 0.1), -loose * 0.5, 0.1, s * 0.12, 0, loose), { color: h.paint, wear: h.wear + 0.06, seed: s, snow: 0.5 }); for (const v of [-0.3, 0.3]) add('painted', box(ww * 0.4, 0.09, 0.05), place(s * (ww * 0.72 + 0.1), v * hh, 0.15, s * 0.12, 0, loose), { color: h.paint, wear: h.wear + 0.1, seed: 3, snow: 0.5 }); }
            const p = new V(0, 0, 0.6).applyMatrix4(root.clone().multiply(at)); if (lit > 0.3) glow.push({ x: p.x, z: p.z, r: 2.6 + ww, c: [255, 176, 92], a: 0.42 * lit, kind: 'window' });
        };
        const kinds = h.kinds || { tavern: [0, 3], bakery: [3, 1], toys: [1, 2], tove: [0, 2], west: [2, 0], east: [1, 0], cabin: [0, 1] }[h.id], lit = h.lit !== undefined ? h.lit : h.id === 'cabin' ? 0.12 : 0.85, wx = w * 0.31, big = h.w > 8 ? 1.75 : 1.3;
        for (const s of [-1, 1]) pane(s * wx, H * 0.5 + 0.45, big, 1.35, d / 2, 0, kinds[s > 0 ? 1 : 0], lit);
        pane(0, H + 0.3 + h.roof * 0.36, 0.95, 1.05, d / 2 + 0.02, 0, kinds[1], lit * 0.85, false);
        for (const [ry, off] of [[PI / 2, w / 2], [-PI / 2, w / 2]]) for (const s of [-1, 1]) pane(s * d * 0.23, H * 0.5 + 0.4, 1, 1.2, off, ry, kinds[(s + 1) / 2], lit);
        pane(0, H * 0.5 + 0.4, 1.1, 1.2, d / 2, PI, kinds[0], lit);

        // door, step, wreath
        const dz = d / 2;
        on('painted', box(1.24, 2.3, 0.14, 'y', n * 0.2), place(0, 1.6, dz + 0.05), { color: h.paint, wear: h.wear + 0.1, seed: 5, snow: 0 });
        for (const y of [0.85, 2.3]) on('iron', box(1.1, 0.07, 0.05), place(0, y, dz + 0.14), { snow: 0 });
        for (const s of [-1, 1]) on('wood', box(0.2, 2.6, 0.26, 'y'), place(s * 0.74, 1.7, dz + 0.06), { color: dark, snow: 0 });
        on('wood', box(1.9, 0.24, 0.3), place(0, 2.95, dz + 0.08), { color: dark });
        on('gold', ball(0.07), place(0.44, 1.5, dz + 0.17));
        on('stone', box(2, 0.42, 1.1), place(0, 0.1, dz + 0.65), { color: 0xD8D4CE, snow: 0.8 });
        // little pointed hood above the door
        for (const s of [-1, 1]) { on('roof', metres(new THREE.BoxGeometry(1.35, 0.1, 1.05), 'z', 1 / 2.6), place(s * 0.55, 3.35, dz + 0.5, 0, 0, -s * 0.6), { color: 0xC79A78, seed: 2, snow: 1 }); on('wood', box(0.13, 0.95, 0.13, 'y'), place(s * 0.95, 2.72, dz + 0.42, 0, 0.75), { color: dark }); }
        if (h.id !== 'cabin') garlands.push({ m: root.clone().multiply(place(0, 1.95, dz + 0.2)), kind: 'wreath' });

        // chimney
        const cx = -w * 0.24, cy = eave(Math.abs(cx) / half) + 0.55;
        on('stone', box(0.95, 2.5, 0.95), place(cx, cy, -d * 0.18), { color: 0xD6CFC9, seed: 1, snow: 0.4 }); on('stone', box(1.15, 0.22, 1.15), place(cx, cy + 1.25, -d * 0.18), { color: 0xC9C2BC, seed: 2 });
        on('drift', new THREE.SphereGeometry(0.6, 10, 6), place(cx - 0.12, cy + 1.38, -d * 0.18, 0, 0, 0, [1.05, 0.34, 0.9]));
        if (h.id !== 'cabin') { const c = new V(cx, cy + 1.6, -d * 0.18).applyMatrix4(root); chimneys.push(c); }
        // coloured lights along the front and the eaves
        if (h.id !== 'cabin') {
            const string = (a, b, count, sag) => { for (let i = 0; i <= count; i++) { const u = i / count, p = new V().lerpVectors(a, b, u); p.y -= Math.sin(((u * 3) % 1) * PI) * sag; bulbs.push({ p: p.applyMatrix4(root), i: bulbs.length }); } };
            for (const s of [-1, 1]) { for (let i = 1; i < 14; i++) { const t = i / 13; bulbs.push({ p: new V(s * t * half, eave(t) - 0.12 - Math.sin((t * 4 % 1) * PI) * 0.1, len / 2 + 0.1).applyMatrix4(root), i: bulbs.length }); } string(new V(s * (half - 0.02), eave(1) - 0.05, -len / 2), new V(s * (half - 0.02), eave(1) - 0.05, len / 2), 14, 0.14); }
        }
        // sign on an iron arm
        if (h.sign) {
            const at = root.clone().multiply(place(w / 2 - 0.15, 3.1, dz + 0.12)), arm = (g, m) => B.iron.add(g, at.clone().multiply(m), {});
            arm(box(0.07, 0.07, 1.4), place(0, 0.62, 0.7)); arm(box(0.05, 0.05, 0.9), place(0, 0.35, 0.35, 0, -0.75));
            const sign = new THREE.Mesh(box(0.09, 0.92, 1.05, 'z', n), signMaterial(M, h)); sign.matrixAutoUpdate = false; sign.matrix.copy(at.multiply(place(0, 0.06, 0.82))); sign.castShadow = true; signUv(sign.geometry); group.add(sign);
        }
    };
}

// A street lamp: iron post, glass box. The flame is drawn by lampFlames
export function lampPost(B, px, y, pz, garlands) {
    const on = (bag, g, m, o) => B[bag].add(g, place(px, y, pz).multiply(m), o);
    on('stone', new THREE.CylinderGeometry(0.27, 0.34, 0.45, 10), place(0, 0.15, 0)); on('iron', new THREE.CylinderGeometry(0.055, 0.085, 3, 9), place(0, 1.8, 0), { snow: 0 }); on('iron', ball(0.12), place(0, 0.55, 0)); on('iron', ball(0.1), place(0, 2.6, 0));
    on('iron', new THREE.CylinderGeometry(0.2, 0.12, 0.1, 6), place(0, 3.32, 0)); on('iron', new THREE.ConeGeometry(0.36, 0.3, 6), place(0, 4.02, 0)); on('drift', new THREE.SphereGeometry(0.3, 9, 6), place(0.02, 4.06, 0, 0, 0, 0, [1.05, 0.5, 1]));
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; on('iron', new THREE.CylinderGeometry(0.014, 0.014, 0.52, 4), place(Math.cos(a) * 0.23, 3.62, Math.sin(a) * 0.23, 0, 0, 0), { snow: 0 }); }
    garlands.push({ m: place(px, y + 2.42, pz), kind: 'bow' });
    on('cloth', new THREE.TorusGeometry(0.13, 0.045, 6, 12), place(-0.12, 2.5, 0.1, 0, 0, 0.5, [1.25, 0.8, 1]), { color: 0xB3322E }); on('cloth', new THREE.TorusGeometry(0.13, 0.045, 6, 12), place(0.12, 2.5, 0.1, 0, 0, -0.5, [1.25, 0.8, 1]), { color: 0xB3322E }); on('cloth', ball(0.07), place(0, 2.5, 0.14), { color: 0xB3322E });
}

export const bagsOf = M => ({ wood: new Bag(M.wood), painted: new Bag(M.painted), roof: new Bag(M.roof), stone: new Bag(M.stone), drift: new Bag(M.drift), cloth: new Bag(M.cloth), iron: new Bag(M.iron), plain: new Bag(M.plain), gold: new Bag(M.gold, { }), ice: new Bag(M.icicle, { cast: false, receive: false }), window: new Bag(M.window, { room: true, cast: false }) });
export function buildVillage(scene, M, tex) {
    const rnd = seeded(41), group = new THREE.Group(); scene.add(group);
    const B = bagsOf(M);
    const bulbs = [], chimneys = [], glow = [], garlands = [];

    const house = houseMaker({ M, B, rnd, group, bulbs, chimneys, glow, garlands });
    HOUSES.forEach(house);

    // --- the market -----------------------------------------------------------------------------------------------
    for (const [n, s] of STALLS.entries()) {
        const root = place(s.x, groundAt(s.x, s.z), s.z, s.turn), on = (bag, g, m, o) => B[bag].add(g, root.clone().multiply(m), { seed: 20 + n, ...o });
        for (const x of [-1.5, 1.5]) for (const z of [-0.75, 0.75]) on('wood', box(0.13, z > 0 ? 2.5 : 2.9, 0.13, 'y'), place(x, z > 0 ? 1.25 : 1.45, z), { color: 0x7A5638 });
        on('painted', box(3.2, 0.95, 0.12, 'x', n), place(0, 0.5, 0.72), { color: s.cloth, wear: 0.3 }); on('wood', box(3.4, 0.1, 0.95), place(0, 1.02, 0.42), { color: 0xB98B5E, snow: 0 });
        on('wood', box(3, 0.08, 0.5), place(0, 1.75, -0.55), { color: 0x9A6A44, snow: 0 }); on('wood', box(3.1, 2.4, 0.08), place(0, 1.2, -0.8), { color: 0x7A5638, snow: 0 });
        const g = new THREE.PlaneGeometry(3.7, 2.35, 12, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getY(i) / 2.35 + 0.5) * PI) * -0.16 + Math.cos(p.getX(i) * 5.1) * 0.03); g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.98, p.getY(i) / 2); on('cloth', g, place(0, 2.72, 0.12, 0, -PI / 2 + 0.24), { color: s.cloth, wear: 1, snow: 0.55 });
        on('drift', new THREE.SphereGeometry(0.5, 14, 7), place(-0.25, 2.92, -0.5, 0, 0.1, 0, [2.9, 0.34, 0.95]));
        const q = root.clone();
        if (s.id === 'cocoa') { for (let i = 0; i < 6; i++) on('plain', new THREE.CylinderGeometry(0.1, 0.085, 0.2, 12), place(-1.1 + (i % 3) * 0.28, 1.17, 0.25 + Math.floor(i / 3) * 0.3), { color: [0xB3322E, 0xF1E6D2, 0x2F6B57][i % 3], snow: 0 }); on('gold', new THREE.CylinderGeometry(0.3, 0.34, 0.6, 16), place(0.7, 1.37, 0.3)); on('gold', ball(0.3, 16, 8), place(0.7, 1.66, 0.3, 0, 0, 0, [1, 0.45, 1])); for (let i = 0; i < 9; i++) on('plain', new THREE.TorusGeometry(0.09, 0.04, 6, 12), place(-1.2 + i * 0.3, 1.84, -0.5, 0, PI / 2), { color: 0xC98A4A, snow: 0 }); }
        if (s.id === 'knits') for (let i = 0; i < 9; i++) { on('cloth', metres(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 10), 'y', 3), place(-1.2 + (i % 5) * 0.55, 1.2 + Math.floor(i / 5) * 0.24, 0.35 + (i % 2) * 0.12, 0, 0, PI / 2), { color: [0xB3322E, 0x35608F, 0xEFE6D6, 0x5B4A86, 0x2F6B57][i % 5], wear: i % 2, snow: 0 }); if (i < 6) on('cloth', box(0.3, 0.95, 0.05), place(-1.25 + i * 0.5, 2.05, -0.3), { color: [0xEFE6D6, 0xC58A2E, 0xB3322E][i % 3], wear: 1, snow: 0 }); }
        if (s.id === 'glass') for (let i = 0; i < 22; i++) B[i % 3 ? 'plain' : 'gold'].add(ball(0.09 + (i % 4) * 0.018, 14, 10), root.clone().multiply(i < 12 ? place(-1.35 + i * 0.245, 1.16, 0.2 + (i % 3) * 0.17) : place(-1.2 + (i - 12) * 0.27, 2.12 - (i % 3) * 0.14, 0.62)), { color: [0x8FD0FF, 0xE4574F, 0x4FA07A, 0xF1E6D2][i % 4], snow: 0 });
        for (let i = 0; i <= 11; i++) bulbs.push({ p: new V(-1.75 + i * 0.318, 2.42 - Math.sin((i / 11 * 3 % 1) * PI) * 0.1, 1.27).applyMatrix4(q), i: bulbs.length });
        glow.push({ x: s.x + Math.sin(s.turn) * 1.4, z: s.z + Math.cos(s.turn) * 1.4, r: 4.2, c: [255, 180, 96], a: 0.5, kind: 'stall' });
    }

    for (const l of LAMPS) lampPost(B, l.x, groundAt(l.x, l.z), l.z, garlands);

    // --- fountain, frozen in mid-splash -----------------------------------------------------------------------------
    {
        const on = (bag, g, m, o) => B[bag].add(g, place(FOUNTAIN.x, 0, FOUNTAIN.z).multiply(m), o), wall = (r, h) => { const g = new THREE.CylinderGeometry(r, r + 0.08, h, 24, 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * r * 2.6, u.getY(i) * h / 2.4); return g; };
        on('stone', wall(2.35, 0.75), place(0, 0.36, 0), { color: 0xE2DDD8 }); on('stone', new THREE.TorusGeometry(2.3, 0.17, 8, 30), place(0, 0.76, 0, 0, PI / 2), { color: 0xE2DDD8 });
        on('ice', new THREE.CylinderGeometry(2.12, 2.12, 0.06, 30), place(0, 0.79, 0)); on('stone', wall(0.34, 1.8), place(0, 1.3, 0), { seed: 3 }); on('stone', new THREE.CylinderGeometry(1.15, 0.4, 0.42, 20), place(0, 2.15, 0), { seed: 4 }); on('stone', wall(0.2, 0.9), place(0, 2.75, 0), { seed: 5 }); on('gold', new THREE.SphereGeometry(0.27, 18, 14), place(0, 3.4, 0)); on('gold', new THREE.ConeGeometry(0.09, 0.42, 12), place(0, 3.8, 0));
        for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + rnd() * 0.1, l = 0.5 + rnd() * 0.85; on('ice', new THREE.ConeGeometry(0.06 + rnd() * 0.05, l, 6), place(Math.cos(a) * 1.1, 2.3 - l / 2, Math.sin(a) * 1.1, 0, PI)); }
        for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; const c = new THREE.CatmullRomCurve3([new V(0, 3.05, 0), new V(Math.cos(a) * 0.4, 3.3, Math.sin(a) * 0.4), new V(Math.cos(a) * 0.85, 2.85, Math.sin(a) * 0.85), new V(Math.cos(a) * 1.02, 2.3, Math.sin(a) * 1.02)]); on('ice', new THREE.TubeGeometry(c, 8, 0.045, 5), new M4()); }
    }
    // --- the gate at the south end ------------------------------------------------------------------------------------
    for (const s of [-1, 1]) { const y = heightAt(s * GATE.half, GATE.z); B.stone.add(box(0.95, 1.5, 0.95), place(s * GATE.half, y + 0.6, GATE.z)); B.wood.add(box(0.36, 4, 0.36, 'y'), place(s * GATE.half, y + 3, GATE.z), { color: 0x7E5638 }); B.wood.add(box(0.22, 1.7, 0.22, 'y'), place(s * (GATE.half - 0.55), y + 4.2, GATE.z, 0, 0, s * 0.8), { color: 0x7E5638 }); }
    B.wood.add(box(8, 0.38, 0.42), place(0, 5, GATE.z), { color: 0x7E5638 }); B.wood.add(box(7, 0.26, 0.3), place(0, 5.75, GATE.z), { color: 0x7E5638 }); B.drift.add(new THREE.SphereGeometry(0.5, 16, 7), place(0, 5.95, GATE.z, 0, 0, 0, [6.6, 0.36, 0.55]));
    { const sign = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.86, 0.12), boardMaterial(M, 'Evergreen', 0x9E2F2B)); sign.position.set(0, 4.32, GATE.z); sign.castShadow = true; group.add(sign); for (const s of [-1, 1]) B.iron.add(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 5), place(s * 1.5, 4.8, GATE.z)); garlands.push({ m: place(0, 5.35, GATE.z + 0.1), kind: 'swag', w: 6.6 }); for (let i = 0; i <= 26; i++) bulbs.push({ p: new V(-3.6 + i * 0.277, 4.75 - Math.sin((i / 26 * 4 % 1) * PI) * 0.2, GATE.z + 0.24), i: bulbs.length }); }

    // --- small things --------------------------------------------------------------------------------------------------
    for (const b of BENCHES) { const at = place(b.x, groundAt(b.x, b.z), b.z, b.turn); for (const z of [-0.22, 0.02, 0.26]) B.wood.add(box(1.7, 0.07, 0.2, 'x', z), at.clone().multiply(place(0, 0.5, z)), { color: 0xA3714A, snow: z < 0 ? 1 : 0 }); for (const y of [0.78, 1.02]) B.wood.add(box(1.7, 0.18, 0.06, 'x', y), at.clone().multiply(place(0, y, -0.38, 0, -0.18)), { color: 0xA3714A }); for (const x of [-0.72, 0.72]) B.iron.add(box(0.07, 1.05, 0.55), at.clone().multiply(place(x, 0.4, -0.06)), {}); B.drift.add(new THREE.SphereGeometry(0.5, 12, 6), at.clone().multiply(place(-0.5, 0.56, -0.1, 0, 0, 0, [0.62, 0.22, 0.5]))); }
    for (const [i, b] of BARRELS.entries()) { const at = place(b.x, groundAt(b.x, b.z), b.z, i), g = new THREE.CylinderGeometry(0.4, 0.4, 1.05, 14, 5), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), f = 1 + 0.17 * Math.cos(y * 2.9); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); } const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getY(k) * 0.45 + i, u.getX(k) * 1.75); g.computeVertexNormals(); B.wood.add(g, at.clone().multiply(place(0, 0.5, 0)), { color: 0xA3714A, seed: i, snow: 0.4 }); for (const y of [0.2, 0.8]) B.iron.add(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 14, 1, true), at.clone().multiply(place(0, y, 0)), { snow: 0 }); B.drift.add(new THREE.SphereGeometry(0.42, 10, 6), at.clone().multiply(place(0, 1.02, 0, 0, 0, 0, [1, 0.4, 1]))); }
    for (const l of LOGS) { const at = place(l.x, heightAt(l.x, l.z) + 0.3, l.z, l.turn, 0, PI / 2 - 0.05); B.wood.add(rod(0.32, 0.38, 3.4, 10), at, { color: 0x6B4A34 }); B.drift.add(new THREE.SphereGeometry(0.4, 10, 6), place(l.x, heightAt(l.x, l.z) + 0.6, l.z, l.turn, 0, 0, [2.6, 0.32, 0.7])); }
    // fire pit
    for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2; B.stone.add(new THREE.DodecahedronGeometry(0.24, 0), place(FIRE.x + Math.cos(a) * 0.82, 0.12, FIRE.z + Math.sin(a) * 0.82, i, i * 2), { color: 0xB9B4B0, seed: i, snow: 0.3 }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; B.wood.add(rod(0.075, 0.09, 1.1, 7), place(FIRE.x + Math.cos(a) * 0.22, 0.42, FIRE.z + Math.sin(a) * 0.22, -a, 0, 0.55), { color: 0x4A2F20, snow: 0 }); }
    // the bell on its post
    { const y = groundAt(BELL.x, BELL.z); B.wood.add(box(0.2, 2.7, 0.2, 'y'), place(BELL.x, y + 1.3, BELL.z), { color: 0x7E5638 }); B.wood.add(box(1.1, 0.16, 0.16), place(BELL.x + 0.4, y + 2.55, BELL.z), { color: 0x7E5638 }); }
    // cups on their rail
    { const at = place(TARGETS.x, groundAt(TARGETS.x, TARGETS.z), TARGETS.z, -1.2); for (const x of [-1.5, 0, 1.5]) B.wood.add(box(0.15, 1.1, 0.15, 'y'), at.clone().multiply(place(x, 0.45, 0)), { color: 0x8C6142 }); for (const v of [0.55, 0.96]) B.wood.add(box(3.3, 0.12, 0.17, 'x', v), at.clone().multiply(place(0, v, 0)), { color: 0x8C6142, snow: v > 0.9 ? 0.3 : 1 }); }
    // the sleigh that stopped, one runner under the snow
    { const at = place(SLEIGH.x, heightAt(SLEIGH.x, SLEIGH.z) + 0.18, SLEIGH.z, SLEIGH.turn, 0.06, 0.2), on = (bag, g, m, o) => B[bag].add(g, at.clone().multiply(m), { seed: 31, ...o }), P = { color: 0x9E2F2B, wear: 0.5 };
        on('painted', box(1.5, 0.12, 2.5, 'z'), place(0, 0.5, 0), P); for (const s of [-1, 1]) { on('painted', box(0.1, 0.65, 2.3, 'z'), place(s * 0.75, 0.85, -0.1), P); const c = new THREE.CatmullRomCurve3([new V(s * 0.62, 0.1, -1.5), new V(s * 0.62, 0.06, 0.6), new V(s * 0.62, 0.2, 1.5), new V(s * 0.62, 0.75, 1.95), new V(s * 0.62, 1.05, 1.65)]); on('iron', new THREE.TubeGeometry(c, 18, 0.05, 6), new M4()); for (const z of [-0.8, 0.7]) on('iron', box(0.06, 0.45, 0.06), place(s * 0.62, 0.3, z)); }
        on('painted', box(1.5, 1.05, 0.12), place(0, 1.05, -1.2, 0, -0.18), P); on('painted', box(1.5, 0.55, 0.1), place(0, 0.8, 1.12, 0, 0.3), P);
        [[-0.3, 0.86, 0.25, 0.62, 0x35608F], [0.36, 0.8, 0.4, 0.5, 0xC58A2E], [0.1, 1.28, 0.2, 0.42, 0x2F6B57], [0.3, 0.82, -0.5, 0.55, 0xEFE6D6]].forEach(([x, y, z, s, c], i) => { on('cloth', metres(new THREE.BoxGeometry(s, s * 0.8, s), 'x', 2.2), place(x, y, z, i), { color: c, wear: i % 2 }); on('gold', box(s * 1.02, s * 0.82, 0.07), place(x, y, z, i)); }); on('drift', new THREE.SphereGeometry(0.8, 12, 7), place(-0.5, 0.75, -0.75, 0, 0, 0, [0.85, 0.5, 0.8])); }
    // a broken lantern, a camp, a marked stone, the bauble that is not there
    { const f = FINDS.find(i => i.id === 'lantern'), y = heightAt(f.x, f.z), at = place(f.x, y + 0.14, f.z, 0.4, 0, 1.25); B.iron.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 6), at); B.iron.add(new THREE.ConeGeometry(0.26, 0.2, 6), at.clone().multiply(place(0, 0.55, 0))); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; if (i !== 2) B.iron.add(new THREE.CylinderGeometry(0.013, 0.013, 0.46, 4), at.clone().multiply(place(Math.cos(a) * 0.18, 0.24, Math.sin(a) * 0.18))); } for (let i = 0; i < 6; i++) B.ice.add(new THREE.TetrahedronGeometry(0.07 + rnd() * 0.06), place(f.x + (rnd() - 0.5) * 0.9, y + 0.05, f.z + 0.4 + rnd() * 0.5, i, i)); }
    { const f = FINDS.find(i => i.id === 'camp'), y = heightAt(f.x, f.z), g = new THREE.ConeGeometry(1.3, 1.9, 5, 1, true, 0.5, 5); B.cloth.add(metres(g, 'y', 0.6), place(f.x + 1.6, y + 0.85, f.z - 0.4), { color: 0xB98B5E, wear: 0.4 }); for (const s of [-1, 1]) B.plain.add(new THREE.CylinderGeometry(0.1, 0.085, 0.19, 12), place(f.x + s * 0.35, y + 0.12, f.z + 0.5), { color: 0xB3322E }); B.cloth.add(metres(new THREE.BoxGeometry(1.1, 0.08, 0.8), 'x', 1.4), place(f.x - 0.4, y + 0.09, f.z - 0.5, 0.3), { color: 0x35608F, wear: 1, snow: 0.4 }); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; B.stone.add(new THREE.DodecahedronGeometry(0.13, 0), place(f.x + Math.cos(a) * 0.4, y + 0.07, f.z + 0.1 + Math.sin(a) * 0.4, i), { seed: i }); } }
    { const f = FINDS.find(i => i.id === 'marks'), y = heightAt(f.x, f.z), stone = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.95, 2.5, 7), markMaterial(M, tex)); stone.position.set(f.x, y + 1, f.z); stone.rotation.set(0.05, 0.62, -0.07); stone.castShadow = stone.receiveShadow = true; group.add(stone); B.drift.add(new THREE.SphereGeometry(0.7, 10, 6), place(f.x - 0.1, y + 2.26, f.z, 0, 0, 0, [1.05, 0.36, 1])); }

    for (const k in B) if (B[k].p.length) group.add(B[k].mesh());
    return { group, bulbs, chimneys, glow, garlands };
}

// A board with its own painted picture: a decal drawn onto the wood, chipped by the same mask as the paint
export function picture(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
export const chipped = (map, extra = {}) => patch(new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...extra }), { key: 'board', colour: 'float chip = smoothstep(.30, .33, texture2D(uNoise, vUv * vec2(1.3, 1.1) + vW.x * .07).r * .75 + texture2D(uNoise, vUv * 5.).a * .2); vec3 bare = vec3(.23, .13, .07) * (.6 + .8 * texture2D(uNoise, vUv * vec2(1., 14.)).r); diffuseColor.rgb = mix(bare, diffuseColor.rgb, chip);' });
const css = c => '#' + new THREE.Color(c).getHexString();
function signUv(g) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getZ(i) / 1.05 * (g.attributes.normal.getX(i) >= 0 ? -1 : 1), 0.5 + p.getY(i) / 0.92); }
function signMaterial(M, h) {
    return chipped(picture(256, 224, (x, W, H) => {
        x.fillStyle = css(h.paint); x.fillRect(0, 0, W, H); x.strokeStyle = '#E8C36A'; x.lineWidth = 9; x.strokeRect(12, 12, W - 24, H - 24); x.translate(W / 2, H / 2); x.fillStyle = '#F4E8CF'; x.strokeStyle = '#F4E8CF'; x.lineWidth = 12; x.lineCap = 'round';
        if (h.sign === 'mug') { x.fillRect(-42, -30, 70, 80); x.beginPath(); x.arc(32, 8, 24, -1.4, 1.4); x.stroke(); x.beginPath(); x.arc(-24, -34, 18, 0, 7); x.arc(6, -40, 22, 0, 7); x.fill(); }
        if (h.sign === 'pretzel') { x.beginPath(); x.arc(-26, 0, 30, 0.6, 5.4); x.stroke(); x.beginPath(); x.arc(26, 0, 30, -2.3, 2.5); x.stroke(); x.beginPath(); x.moveTo(-34, 46); x.lineTo(20, -24); x.moveTo(34, 46); x.lineTo(-20, -24); x.stroke(); }
        if (h.sign === 'star') { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? 24 : 60; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
        if (h.sign === 'tree') { for (const [y, w] of [[-58, 30], [-28, 44], [4, 58]]) { x.beginPath(); x.moveTo(0, y); x.lineTo(-w, y + 46); x.lineTo(w, y + 46); x.fill(); } x.fillRect(-7, 48, 14, 16); }
    }));
}
export function boardMaterial(M, text, color) { return chipped(picture(768, 168, (x, W, H) => { x.fillStyle = css(color); x.fillRect(0, 0, W, H); x.strokeStyle = '#E8C36A'; x.lineWidth = 8; x.strokeRect(12, 12, W - 24, H - 24); x.fillStyle = '#F7EBD0'; x.font = '700 104px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 6, W - 80); })); }
function markMaterial(M, tex) {
    const mark = picture(256, 256, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.translate(128, 128); x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 92, 0, 7); x.stroke(); x.beginPath(); for (let i = 0; i <= 12; i++) { const a = i * PI / 6 - PI / 2, r = i % 2 ? 28 : 74; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); });
    return patch(new THREE.MeshStandardMaterial({ map: tex.rock.map, roughness: 0.95 }), { key: 'mark', uniforms: { uMark: { value: mark } }, pars: 'uniform sampler2D uMark;', colour: 'vec2 mq = vec2(fract(vUv.x + .5) * 5. - 2., vUv.y * 2.2 - .75); float mk = mq.x > 0. && mq.x < 1. && mq.y > 0. && mq.y < 1. ? texture2D(uMark, mq).r : 0.; diffuseColor.rgb *= 1. - mk * .6;', emit: 'totalEmissiveRadiance += vec3(.25, .75, .85) * mk * (.35 + .2 * sin(uTime * 1.3));' });
}

// --- flames in the lamps: they turn on when Lumi lights them --------------------------------------------------------
export function lampFlames(scene, spots = LAMPS.map(l => ({ x: l.x, y: groundAt(l.x, l.z) + 3.62, z: l.z })), size = 1) {
    const g = new THREE.CylinderGeometry(0.17, 0.12, 0.46, 6), m = patch(new THREE.MeshBasicMaterial({ color: 0xffffff }), { key: 'flame', parsV: 'attribute float aOn; varying float vOn; varying float vH;\n', vertEnd: 'vOn = aOn; vH = position.y;', pars: 'varying float vOn, vH;', colour: 'float fk = .9 + .1 * sin(uTime * 7. + vW.x * 5.); diffuseColor.rgb = mix(vec3(.05, .07, .10), vec3(4.6, 2.3, .82) * fk * (1.1 - abs(vH + .04) * 1.8), vOn);' });
    const o = new THREE.InstancedMesh(g, m, spots.length), on = new THREE.InstancedBufferAttribute(new Float32Array(spots.length), 1);
    g.setAttribute('aOn', on); spots.forEach((p, i) => o.setMatrixAt(i, place(p.x, p.y, p.z, 0, 0, 0, size))); o.frustumCulled = false; scene.add(o);
    return { set(i, v) { on.setX(i, v); on.needsUpdate = true; }, get: i => on.getX(i), move(i, m) { o.setMatrixAt(i, m); o.instanceMatrix.needsUpdate = true; } };
}

// --- strings of coloured bulbs, one draw call ------------------------------------------------------------------------
const FESTIVE = [0xFF5A3C, 0xFFC14A, 0x5CD08A, 0x5AB4FF, 0xFF8AC0];
export function bulbStrings(scene, list, { size = 0.075, colors = FESTIVE, uniforms } = {}) {
    const g = new THREE.SphereGeometry(size, 9, 6), m = patch(new THREE.MeshBasicMaterial({ color: 0xffffff }), { key: 'bulb', uniforms, parsV: 'attribute vec4 aBulb; varying vec4 vBulb;\n', vertEnd: 'vBulb = aBulb; vWN = normalize(position);', pars: 'varying vec4 vBulb; uniform float uLit, uPattern;',
        // each bulb wakes when the light reaches it; three patterns: steady, twinkle, wave
        colour: 'float wake = smoothstep(vBulb.a, vBulb.a + .06, uLit); float tw = uPattern < .5 ? 1. : uPattern < 1.5 ? .45 + .55 * sin(uTime * 2.6 + vBulb.a * 91.) : .35 + .65 * pow(.5 + .5 * sin(uTime * 2.2 - vBulb.a * 16.), 2.); diffuseColor.rgb = mix(vBulb.rgb * .16 * (.35 + .9 * max(normalize(vWN).y, 0.)), (vBulb.rgb * 1.7 + .03) * max(tw, .12) * (.75 + .5 * max(dot(normalize(vWN), normalize(uEye - vW)), 0.)), wake);' });
    const o = new THREE.InstancedMesh(g, m, list.length), a = new Float32Array(list.length * 4), q = new M4();
    list.forEach((b, i) => { const c = lin(colors[i % colors.length]); a.set([c.r, c.g, c.b, b.wake === undefined ? (i * 0.37) % 0.9 : b.wake], i * 4); o.setMatrixAt(i, q.makeTranslation(b.p.x, b.p.y, b.p.z)); });
    g.setAttribute('aBulb', new THREE.InstancedBufferAttribute(a, 4)); o.frustumCulled = false; scene.add(o);
    return o;
}

// --- maps seen from above, 512 pixels for the whole village --------------------------------------------------------------
// r: street, g: how open to the sky (dark beside walls and under things), b: bare earth, a: the sleigh run and its banks
export function groundMap() {
    const N = 512, d = new Uint8Array(N * N * 4), warm = [[doorOf(houseOf('bakery'), -8.6), 2.6], [FIRE, 1.9], [doorOf(houseOf('tavern'), 0.8), 1.2], [{ x: 0, z: -3 }, 3.2]];
    const round = [...LAMPS.map(l => [l, 0.5]), ...BENCHES.map(l => [l, 1]), ...BARRELS.map(l => [l, 0.7]), [FOUNTAIN, 2.7], [SLEIGH, 1.5], [{ x: 0, z: -3 }, 3.6], [SNOWMAN, 0.9]];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N - 0.5) * MAP, z = ((j + 0.5) / N - 0.5) * MAP; let open = 1, bare = 0;
        for (const h of HOUSES) { const dx = x - h.x, dz = z - h.z; if (dx * dx + dz * dz > 90) continue; const c = Math.cos(h.turn), s = Math.sin(h.turn), q = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - h.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - h.d / 2)); open *= 0.42 + 0.58 * smooth(-0.1, 1.7, q); }
        for (const h of STALLS) { const dx = x - h.x, dz = z - h.z; if (dx * dx + dz * dz > 20) continue; const c = Math.cos(h.turn), s = Math.sin(h.turn); open *= 0.5 + 0.5 * smooth(-0.3, 0.9, Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - 1.6), Math.max(0, Math.abs(dx * s + dz * c) - 0.85))); }
        for (const [p, r] of round) { const q = Math.hypot(x - p.x, z - p.z); if (q < r * 1.8) open *= 0.55 + 0.45 * smooth(r * 0.4, r * 1.7, q); }
        for (const [p, r] of warm) bare = Math.max(bare, 1 - smooth(r * 0.4, r, Math.hypot(x - p.x, z - p.z)));
        const k = (j * N + i) * 4; d[k] = streetAt(x, z) * 255; d[k + 1] = open * 255; d[k + 2] = bare * 255; d[k + 3] = paintAt(x, z) * 255;
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// Light from every lamp, window and stall, painted from above. Repainted only when one of them changes
export function glowMap(fixed) {
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.flipY = false;
    const spot = (px, pz, r, [cr, cg, cb], a) => { const u = (px / MAP + 0.5) * N, v = (pz / MAP + 0.5) * N, q = r / MAP * N, g = x.createRadialGradient(u, v, 0, u, v, q); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgba(${cr},${cg},${cb},${a * (1 - i / 6) ** 1.7})`); x.fillStyle = g; x.fillRect(u - q, v - q, q * 2, q * 2); };
    return { texture: t, paint(lamps, tree) { x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighter'; for (const g of fixed) spot(g.x, g.z, g.r, g.c, g.a); spot(FIRE.x, FIRE.z, 6, [255, 130, 50], 0.85); LAMPS.forEach((l, i) => lamps[i] > 0 && spot(l.x, l.z, 7, [255, 166, 80], 0.74 * lamps[i])); if (tree > 0) { spot(0, -3, 17, [255, 190, 110], 0.46 * tree); spot(0, -3, 8, [255, 205, 130], 0.4 * tree); } t.needsUpdate = true; } };
}
