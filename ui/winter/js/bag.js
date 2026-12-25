// Many small pieces, one draw call: a bag collects shapes that share a material and turns them into a single mesh.
import { lin } from './materials.js';
const THREE = window.THREE;
const WHITE = new THREE.Color(1, 1, 1), n3 = new THREE.Matrix3(), v = new THREE.Vector3();

export class Bag {
    constructor(material, { cast = true, receive = true, room = false } = {}) { this.m = material; this.cast = cast; this.receive = receive; this.room = room; this.p = []; this.n = []; this.u = []; this.c = []; this.t = []; this.r = []; }
    // seed: this piece's own tint, wear: 0 to 1, snow: how much may settle on it
    add(g, matrix, { color, seed = 0, wear = 0, snow = 1, room } = {}) {
        const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, ix = g.index, col = color === undefined ? WHITE : lin(color);
        n3.getNormalMatrix(matrix);
        const count = ix ? ix.count : pos.count;
        for (let k = 0; k < count; k++) {
            const i = ix ? ix.getX(k) : k;
            v.fromBufferAttribute(pos, i).applyMatrix4(matrix); this.p.push(v.x, v.y, v.z);
            v.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize(); this.n.push(v.x, v.y, v.z);
            this.u.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
            if (this.room) this.r.push(...room); else { this.c.push(col.r, col.g, col.b); this.t.push(seed, wear, snow); }
        }
        return this;
    }
    mesh() {
        const g = new THREE.BufferGeometry(), set = (name, a, n) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(a), n));
        set('position', this.p, 3); set('normal', this.n, 3); set('uv', this.u, 2);
        if (this.room) set('aRoom', this.r, 4); else { set('color', this.c, 3); set('aTile', this.t, 3); }
        const o = new THREE.Mesh(g, this.m); o.castShadow = this.cast; o.receiveShadow = this.receive; o.matrixAutoUpdate = false;
        return o;
    }
}

// Texture coordinates in metres with the grain along one axis ('x', 'y' or 'z'), whatever the size of the piece
export function metres(g, along = 'x', scale = 1 / 2.4, shift = 0) {
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), A = { x: 0, y: 1, z: 2 }[along];
    for (let i = 0; i < p.count; i++) {
        const q = [p.getX(i), p.getY(i), p.getZ(i)], m = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], f = m.indexOf(Math.max(...m)), rest = [0, 1, 2].filter(a => a !== f);
        const a = rest.includes(A) ? A : rest[0], b = rest.find(k => k !== a);
        uv[i * 2] = q[a] * scale + shift; uv[i * 2 + 1] = q[b] * scale + shift * 1.7;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
}
// A box with slightly worn, rounded-looking edges: the corners are pulled in a little
export const box = (w, h, d, along = 'x', shift = 0) => metres(new THREE.BoxGeometry(w, h, d), along, 1 / 2.4, shift);
