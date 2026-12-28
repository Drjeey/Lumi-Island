// Things that grow, drawn in one go each: grass and fern tufts, and leaf cards that roughen the outline of a
// crown. They sway together in the same breeze.
import { clock } from './surface.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 37;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;

function picture(draw) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    return t;
}
const leaf = (x, px, py, a, len, wide, shade) => {
    x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = `rgb(${shade},${shade},${shade})`;
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.5, -wide, len, 0); x.quadraticCurveTo(len * 0.5, wide, 0, 0); x.fill(); x.restore();
};
const SHAPES = {
    grass: () => picture(x => { for (let i = 0; i < 26; i++) leaf(x, 40 + rnd() * 48, 128, -PI / 2 + (rnd() - 0.5) * 1.1, 45 + rnd() * 75, 3 + rnd() * 2, 150 + rnd() * 105 | 0); }),
    fern: () => picture(x => { for (let f = 0; f < 5; f++) { const a = -PI / 2 + (f - 2) * 0.55, len = 88 + rnd() * 30; for (let k = 1; k < 12; k++) { const u = k / 12, px = 64 + Math.cos(a) * len * u, py = 128 + Math.sin(a) * len * u + u * u * 30 * Math.abs(f - 2) * 0.5; for (const s of [-1, 1]) leaf(x, px, py, a + s * 1.15, 22 * (1 - u * 0.7), 4.5, 130 + u * 110 | 0); } } }),
    crown: () => picture(x => { for (let i = 0; i < 80; i++) { const a = rnd() * PI * 2, r = Math.sqrt(rnd()) * 46; leaf(x, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, rnd() * PI * 2, 15 + rnd() * 10, 6, 120 + rnd() * 135 | 0); } }),
};
const made = {};
const shape = name => made[name] || (made[name] = SHAPES[name]());

function swaying(material, amount, height) {
    material.onBeforeCompile = shader => {
        shader.uniforms.uTime = clock;
        shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            #ifdef USE_INSTANCING
                float phase = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29;
                float lift = ${height ? 'clamp(position.y / ' + height.toFixed(2) + ', 0.0, 1.0)' : '1.0'};
                transformed.x += sin(uTime * 1.6 + phase + position.y) * ${amount.toFixed(3)} * lift;
                transformed.z += cos(uTime * 1.1 + phase) * ${(amount * 0.6).toFixed(3)} * lift;
            #endif`);
    };
    return material;
}
const pick = list => list[Math.floor(rnd() * list.length)];
function instanced(parent, geometry, material, count, place) {
    const m = new THREE.InstancedMesh(geometry, material, count), d = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < count; i++) { const colour = place(d, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.setHex(colour)); }
    m.frustumCulled = false; m.receiveShadow = true; parent.add(m);
    return m;
}
const lit = (name, amount, height) => swaying(new THREE.MeshLambertMaterial({ map: shape(name), alphaTest: 0.45, side: THREE.DoubleSide }), amount, height);

// Tufts of two crossed cards at each spot. `spot()` returns {x, y, z}
export function tufts(parent, kind, count, spot, colours, size = 0.8) {
    const one = new THREE.PlaneGeometry(1, 1); one.translate(0, 0.5, 0);
    const two = one.clone(); two.rotateY(PI / 2);
    const g = new THREE.BufferGeometry(), position = [], uv = [], normal = [];
    for (const q of [one.toNonIndexed(), two.toNonIndexed()]) {
        const p = q.attributes.position.array, t = q.attributes.uv.array;
        for (const order of [[0, 1, 2, 3, 4, 5], [0, 2, 1, 3, 5, 4]]) for (const i of order) { position.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); uv.push(t[i * 2], t[i * 2 + 1]); normal.push(0, 1, 0); }  // lit like the ground they stand on
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    const material = lit(kind, 0.09, 1); material.side = THREE.FrontSide;
    return instanced(parent, g, material, count, d => {
        const q = spot(), s = size * (0.55 + rnd() * 0.9);
        d.position.set(q.x, q.y - 0.03, q.z); d.rotation.set(0, rnd() * PI, 0); d.scale.set(s, s * (0.7 + rnd() * 0.6), s);
        return pick(colours);
    });
}

// Leaf cards scattered over balls of foliage: [{x, y, z, r}]
export function crowns(parent, balls, each, colours, size = 0.5) {
    const m = instanced(parent, new THREE.PlaneGeometry(1, 1), lit('crown', 0.07, 0), balls.length * each, (d, i) => {
        const b = balls[Math.floor(i / each)], u = rnd() * 2 - 1, a = rnd() * PI * 2, k = Math.sqrt(1 - u * u), r = b.r * (0.9 + rnd() * 0.3);
        d.position.set(b.x + Math.cos(a) * k * r, b.y + u * r * 0.85, b.z + Math.sin(a) * k * r);
        d.rotation.set(rnd() * PI, rnd() * PI, rnd() * PI);
        d.scale.setScalar(Math.max(0.7, b.r * size) * (0.8 + rnd() * 0.5));
        return pick(colours);
    });
    m.receiveShadow = false;
    return m;
}
