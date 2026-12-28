// The Tide Serpent as it is seen: an armoured sea snake with pale belly plates, blade-like scales, glowing
// crystals and runes, rising out of its own coils. It reads the rules' state (colossus.js) and never changes it.
import { painted, random } from './textures.js';
import { SERPENT } from './serpent.js';
import { weakPoints } from './colossus-view.js';

const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const CYAN = 0x52F0FF;

// A rune of our own making: a few straight strokes on a small grid
function rune(x, rnd, cx, cy, size) {
    const at = () => [cx + (Math.floor(rnd() * 3) - 1) * size * 0.5, cy + (Math.floor(rnd() * 3) - 1) * size * 0.6];
    x.beginPath();
    let p = at();
    x.moveTo(...p);
    for (let i = 0; i < 4; i++) { p = at(); x.lineTo(...p); if (i === 1) { p = at(); x.moveTo(...p); } }
    x.stroke();
}

// The hide, painted once. Across: round the body, the belly in the middle. Down: along it. `glow` paints only
// what shines
function hide(glow) {
    return painted(512, 512, (x, w, h) => {
        const rnd = random(211), runes = random(503);
        x.fillStyle = glow ? '#000' : '#1C1D46';
        x.fillRect(0, 0, w, h);
        if (!glow) {
            // overlapping pointed scales
            for (let row = -1; row < 17; row++) for (let i = -1; i < 17; i++) {
                const cx = (i + (row % 2) * 0.5) * 32, cy = row * 32, tone = rnd();
                const g = x.createLinearGradient(cx, cy - 20, cx, cy + 30);
                g.addColorStop(0, '#15163A'); g.addColorStop(1, `rgb(${58 + tone * 22},${56 + tone * 20},${120 + tone * 30})`);
                x.fillStyle = g; x.strokeStyle = '#0B0B22'; x.lineWidth = 3;
                x.beginPath(); x.moveTo(cx - 19, cy - 8); x.quadraticCurveTo(cx - 14, cy + 24, cx, cy + 34); x.quadraticCurveTo(cx + 14, cy + 24, cx + 19, cy - 8); x.closePath(); x.fill(); x.stroke();
            }
            // the belly: broad pale plates, each casting a shadow on the next
            const left = w * 0.36, wide = w * 0.28;
            for (let j = 0; j < 8; j++) {
                const top = j * 64, g = x.createLinearGradient(0, top, 0, top + 64);
                g.addColorStop(0, '#3E4070'); g.addColorStop(0.22, '#AEB2E0'); g.addColorStop(1, '#6E72A8');
                x.fillStyle = g; x.strokeStyle = '#26264C'; x.lineWidth = 5;
                x.beginPath(); x.moveTo(left, top); x.quadraticCurveTo(w / 2, top + 18, left + wide, top); x.lineTo(left + wide, top + 62); x.quadraticCurveTo(w / 2, top + 80, left, top + 62); x.closePath(); x.fill(); x.stroke();
                x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2 + (rnd() - 0.5) * 50, top + 20); x.lineTo(w / 2 + (rnd() - 0.5) * 70, top + 55); x.stroke();
            }
        }
        // a line of runes down each flank
        x.strokeStyle = '#8CF8FF'; x.lineWidth = glow ? 4 : 3; x.lineCap = 'round';
        x.shadowColor = '#20C8E8'; x.shadowBlur = glow ? 10 : 4;
        x.lineWidth = glow ? 5 : 4;
        for (const u of [0.12, 0.31, 0.69, 0.88]) for (let j = 0; j < 9; j++) if (runes() < 0.8) rune(x, runes, w * u, j * 57 + 28, u > 0.2 && u < 0.8 ? 36 : 27);
    });
}

// The sign on its brow: a ring of water with three waves in it
function sigil(x, w) {
    x.strokeStyle = '#B8FCFF'; x.lineCap = 'round'; x.shadowColor = '#20C8E8'; x.shadowBlur = 14;
    const c = w / 2;
    x.lineWidth = 7;
    x.beginPath(); x.arc(c, c, w * 0.3, 0, TAU); x.stroke();
    for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(c - w * 0.18, c + i * 24); x.bezierCurveTo(c - w * 0.08, c + i * 24 - 22, c + w * 0.04, c + i * 24 + 22, c + w * 0.18, c + i * 24); x.stroke(); }
    for (let i = 0; i < 3; i++) { const a = -PI / 2 + i * TAU / 3; x.beginPath(); x.arc(c + Math.cos(a) * w * 0.4, c + Math.sin(a) * w * 0.4, w * 0.05, 0, TAU); x.stroke(); }
}

// The great ring of runes that turns behind its head
function circle(x, w) {
    const rnd = random(907), c = w / 2;
    x.strokeStyle = '#6A8CFF'; x.lineCap = 'round'; x.shadowColor = '#3050FF'; x.shadowBlur = 10;
    for (const [r, width] of [[0.47, 4], [0.41, 2], [0.3, 3]]) { x.lineWidth = width; x.beginPath(); x.arc(c, c, w * r, 0, TAU); x.stroke(); }
    x.lineWidth = 3.5;
    for (let i = 0; i < 28; i++) {
        const a = i / 28 * TAU;
        x.save(); x.translate(c + Math.cos(a) * w * 0.44, c + Math.sin(a) * w * 0.44); x.rotate(a + PI / 2); rune(x, rnd, 0, 0, 22); x.restore();
    }
}

const dot = (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 1, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(140,250,255,.55)'); g.addColorStop(1, 'rgba(40,160,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
};

// The inked edge round the body and head: the same shape a little fatter, seen from inside
function inked(thick) {
    const m = new THREE.MeshBasicMaterial({ color: 0x08081C, side: THREE.BackSide });
    m.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${thick.toFixed(3)};`); };
    m.customProgramCacheKey = () => 'ink' + thick;
    return m;
}

let painting = null;
function skins() {
    painting = painting || { map: hide(false), glow: hide(true), sigil: painted(256, 256, sigil), circle: painted(512, 512, circle), dot: painted(64, 64, dot) };
    const std = o => new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.25, ...o });
    const shine = (map, o) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
    return {
        body: std({ map: painting.map, emissive: 0xFFFFFF, emissiveMap: painting.glow, side: THREE.DoubleSide }),
        blade: std({ color: 0x343272, flatShading: true }),
        leaf: std({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }),
        ink: inked(0.075),
        halo: new THREE.SpriteMaterial({ map: painting.dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
        dark: std({ color: 0x1B1B45, flatShading: true }),
        skull: std({ color: 0x3A3980, flatShading: true }),
        pale: std({ color: 0x9A9BC6, roughness: 0.65, flatShading: true }),
        horn: std({ color: 0x8C86A0, roughness: 0.4, flatShading: true }),
        tongue: std({ color: 0x3A4BB0, roughness: 0.3 }),
        crystal: new THREE.MeshBasicMaterial({ color: CYAN }),
        eye: new THREE.MeshBasicMaterial({ color: 0xD8FFFF }),
        sigil: shine(painting.sigil, { side: THREE.DoubleSide }),
        circle: shine(painting.circle, { opacity: 0.55, side: THREE.DoubleSide, fog: false }),
    };
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const o = new THREE.Mesh(geometry, material);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
}

// Welds a group's small fixed pieces into one mesh for each material, so that hundreds of scales and teeth
// cost a handful of draws. A piece marked `loose` is moved on its own and is left as it is
function weld(group) {
    const sets = new Map();
    for (const o of [...group.children]) {
        if (!o.isMesh || o.isInstancedMesh || o.children.length || o.userData.loose) continue;
        const key = o.material.uuid + o.castShadow;
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(o);
    }
    for (const pieces of sets.values()) {
        if (pieces.length < 2) continue;
        const names = ['position', 'normal', 'uv', 'color'].filter(n => pieces.every(o => o.geometry.attributes[n]));
        const values = Object.fromEntries(names.map(n => [n, []]));
        for (const o of pieces) {
            const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
            o.updateMatrix();
            g.applyMatrix4(o.matrix);
            for (const n of names) for (const value of g.attributes[n].array) values[n].push(value);
            g.dispose();
            group.remove(o);
        }
        const whole = new THREE.BufferGeometry();
        for (const n of names) whole.setAttribute(n, new THREE.Float32BufferAttribute(values[n], pieces[0].geometry.attributes[n].itemSize));
        const one = mesh(group, whole, pieces[0].material);
        one.castShadow = pieces[0].castShadow;
    }
}

// A leaf of armour, root at the origin and point at y = 1: ridged down the middle, dark at the root and pale
// at the tip so that each row reads against the one under it
let shared = null;
function leaf() {
    if (shared) return shared;
    const P = { root: [0, 0, 0], left: [-0.5, 0.34, 0], right: [0.5, 0.34, 0], ridge: [0, 0.42, 0.2], tip: [0, 1, 0.07] };
    const C = { root: 0x101030, left: 0x232258, right: 0x2C2A6C, ridge: 0x4A48A4, tip: 0x7C7AE0 };
    const position = [], color = [], c = new THREE.Color();
    for (const face of [['root', 'ridge', 'left'], ['root', 'right', 'ridge'], ['left', 'ridge', 'tip'], ['ridge', 'right', 'tip']])
        for (const k of face) { position.push(...P[k]); c.setHex(C[k]); color.push(c.r, c.g, c.b); }
    shared = new THREE.BufferGeometry();
    shared.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    shared.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    shared.computeVertexNormals();
    shared.userData.keep = true;  // used again each time the ledges are rebuilt
    return shared;
}

// A crystal, root at the origin and point at y = 1
function blade() {
    const g = new THREE.ConeGeometry(0.5, 1, 4, 1);
    g.translate(0, 0.5, 0);
    g.scale(1, 1, 0.34);
    return g;
}

// A body laid along a curve and reshaped as the curve moves: one smooth hide, with blade scales and crystals
// standing off its back. `radius(u)` is its thickness, u running from the first point to the last
function body(parent, s, { rings, sides = 18, radius, tiles, scales = true, crest = 0, belly = [0, 0, 1] }) {
    const geometry = new THREE.BufferGeometry();
    const count = (rings + 1) * (sides + 1);
    const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = new Float32Array(count * 2), index = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= sides; j++) {
        const k = i * (sides + 1) + j;
        uv[k * 2] = j / sides; uv[k * 2 + 1] = i / rings * tiles;
        if (i < rings && j < sides) index.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
    }
    geometry.setIndex(index);
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const skin = mesh(parent, geometry, s.body);
    skin.frustumCulled = false;
    const edge = new THREE.Mesh(geometry, s.ink);
    edge.frustumCulled = false;
    parent.add(edge);

    // Where the scales grow: rows round the back and flanks, never on the belly (angle 0)
    const rows = scales ? Math.floor(rings * 0.75) : 0, round = [0.5, 0.63, 0.76, 0.89, 1.0, 1.11, 1.24, 1.37, 1.5].map(a => a * PI);
    const rnd = random(331);
    const plates = [], shards = [];
    for (let r = 0; r < rows; r++) for (let j = 0; j < round.length; j++) plates.push({ i: Math.min(rings, Math.round(r / 0.75 + (j % 2) * 0.7)), a: round[j], size: 0.85 + rnd() * 0.35 });
    for (let r = 0; r < Math.floor(rings / 4); r++) if (crest) shards.push({ i: r * 4 + 2, a: PI, size: 0.75 + rnd() * 0.5 });
    const instanced = (list, material, shape) => {
        if (!list.length) return null;
        const m = new THREE.InstancedMesh(shape, material, list.length);
        m.castShadow = true;
        m.frustumCulled = false;
        parent.add(m);
        return m;
    };
    const plateMesh = instanced(plates, s.leaf, leaf()), shardMesh = instanced(shards, s.crystal, blade());

    const points = Array.from({ length: rings + 1 }, () => ({ p: v(0, 0, 0), t: v(0, 1, 0), f: v(0, 0, 1), s: v(1, 0, 0) }));
    const front = v(0, 0, 1), out = v(0, 0, 0), y = v(0, 0, 0), x = v(0, 0, 0), z = v(0, 0, 0), where = v(0, 0, 0), size = v(1, 1, 1);
    const basis = new THREE.Matrix4(), q = new THREE.Quaternion(), matrix = new THREE.Matrix4();

    function place(target, list, lift, length, width) {
        if (!target) return;
        list.forEach((item, n) => {
            const at = points[item.i], r = radius(item.i / rings) * item.size;
            out.copy(at.f).multiplyScalar(Math.cos(item.a)).addScaledVector(at.s, Math.sin(item.a));
            y.copy(out).multiplyScalar(lift).addScaledVector(at.t, -1).normalize();  // swept back toward the tail
            z.copy(out).addScaledVector(y, -out.dot(y)).normalize();
            x.crossVectors(y, z);
            where.copy(at.p).addScaledVector(out, radius(item.i / rings) * 0.94);
            q.setFromRotationMatrix(basis.makeBasis(x, y, z));
            size.set(r * width, r * length, r * width);
            target.setMatrixAt(n, matrix.compose(where, q, size));
        });
        target.instanceMatrix.needsUpdate = true;
    }

    return curve => {
        front.set(...belly);
        points.forEach((at, i) => {
            const u = i / rings;
            curve.getPoint(u, at.p);
            curve.getTangent(u, at.t).normalize();
            // the belly's direction is carried along the curve, so it turns under as the neck arches over
            front.addScaledVector(at.t, -front.dot(at.t));
            if (front.lengthSq() < 1e-4) front.set(1, 0, 0);
            front.normalize();
            at.f.copy(front);
            at.s.crossVectors(at.t, front).normalize();
        });
        points.forEach((at, i) => {
            const r = radius(i / rings);
            for (let j = 0; j <= sides; j++) {
                const a = (j / sides - 0.5) * TAU, k = (i * (sides + 1) + j) * 3;
                out.copy(at.f).multiplyScalar(Math.cos(a)).addScaledVector(at.s, Math.sin(a));
                normal[k] = out.x; normal[k + 1] = out.y; normal[k + 2] = out.z;
                position[k] = at.p.x + out.x * r; position[k + 1] = at.p.y + out.y * r; position[k + 2] = at.p.z + out.z * r;
            }
        });
        geometry.attributes.position.needsUpdate = true;
        geometry.attributes.normal.needsUpdate = true;
        place(plateMesh, plates, 0.3, 1.25, 0.95);
        place(shardMesh, shards, 1.0, 1.8 * crest, 0.62);
    };
}

// A ball pulled into a wedge: broad at the back of the skull, narrowing to the snout, flatter underneath
function wedge(wide, tall, long, taper = 0.55) {
    const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i), ahead = Math.max(0, z), under = p.getY(i) < 0 ? 0.6 : 1;
        p.setXYZ(i, p.getX(i) * wide * (1 - taper * ahead), p.getY(i) * tall * under * (1 - 0.4 * ahead), z * long);
    }
    g.computeVertexNormals();
    return g;
}

function fang(length, thick) {
    const g = new THREE.ConeGeometry(thick, length, 6, 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = 0.5 - p.getY(i) / length; p.setZ(i, p.getZ(i) - u * u * length * 0.4); }  // hooked back
    g.rotateX(PI);  // point down
    g.computeVertexNormals();
    return g;
}

function makeHead(s) {
    const head = new THREE.Group(), jaw = new THREE.Group(), shard = blade();
    const up = v(0, 1, 0);
    // a blade or crystal standing out of the skull, pointing the way `to` says
    const spike = (parent, material, x, y, z, to, length, width) => {
        // armour is leaf-shaped; everything else that stands out is a faceted point
        const o = mesh(parent, material === s.blade ? leaf() : shard, material === s.blade ? s.leaf : material, x, y, z);
        o.scale.set(width, length, width);
        o.quaternion.setFromUnitVectors(up, to.normalize());
        return o;
    };
    const inkedMesh = (parent, geometry, material, x, y, z) => { mesh(parent, geometry, s.ink, x, y, z).castShadow = false; return mesh(parent, geometry, material, x, y, z); };
    const halo = (parent, x, y, z, size) => { const o = new THREE.Sprite(s.halo); o.position.set(x, y, z); o.scale.setScalar(size); parent.add(o); };
    // rows of leaves over the crown and cheeks, each overlapping the one behind; the brow is left clear
    const plate = (x, y, z, to, length, width) => spike(head, s.blade, x, y, z, to, length, width);
    for (let row = 0; row < 5; row++) {
        const along = 0.25 - row * 0.28, round = Math.sqrt(1 - along * along), ahead = Math.max(0, along);
        for (let j = -4; j <= 4; j++) {
            const a = (j + (row % 2) * 0.5) * 0.4;
            if (row < 2 && Math.abs(a) < 0.65) continue;
            const out = v(Math.sin(a) * round, Math.cos(a) * round, along * 0.4);
            plate(out.x * 1.17 * (1 - 0.55 * ahead), 0.2 + out.y * 0.84 * (1 - 0.4 * ahead), 0.25 + along * 1.85, v(out.x * 0.4, out.y * 0.34, -1), 0.85 + row * 0.07, 0.6);
        }
    }
    inkedMesh(head, wedge(1.15, 0.82, 1.85), s.skull, 0, 0.2, 0.25);
    mesh(head, wedge(0.62, 0.3, 1.45, 0.5), s.blade, 0, 0.72, 0.55);
    jaw.position.set(0, -0.28, -0.3);
    inkedMesh(jaw, wedge(0.82, 0.36, 1.7, 0.6), s.pale, 0, -0.14, 0.95);
    mesh(jaw, wedge(0.6, 0.12, 1.3, 0.55), s.dark, 0, 0.04, 1.05);
    for (const side of [-1, 1]) {
        // brow ridges over slanted eyes
        spike(head, s.blade, side * 0.6, 0.78, 1.0, v(side * 0.55, 0.3, -1), 1.8, 0.55);
        const eye = mesh(head, new THREE.SphereGeometry(0.24, 12, 10), s.eye, side * 0.81, 0.4, 1.18);
        eye.scale.set(0.75, 0.5, 1.6); eye.rotation.set(0.15, side * 0.38, side * 0.42);
        mesh(head, new THREE.BoxGeometry(0.06, 0.2, 0.1), s.dark, side * 0.99, 0.41, 1.26).rotation.y = side * 0.38;
        halo(head, side * 1.05, 0.4, 1.3, 0.75);
        halo(head, side * 1.55, 0.2, -1.0, 1.7);
        mesh(head, new THREE.SphereGeometry(0.07, 6, 4), s.dark, side * 0.22, 0.35, 2.02);
        mesh(head, fang(1.5, 0.19), s.horn, side * 0.52, -0.75, 1.55).rotation.z = side * 0.12;
        for (let i = 0; i < 3; i++) mesh(head, fang(0.42, 0.09), s.horn, side * (0.66 - i * 0.02), -0.32, 1.15 - i * 0.4);
        for (let i = 0; i < 3; i++) mesh(jaw, fang(0.36, 0.08), s.horn, side * (0.46 - i * 0.02), 0.24, 1.9 - i * 0.5).rotation.z = PI;
        // cheek frills and the crown, sweeping back in layers
        for (let i = 0; i < 4; i++) spike(head, i % 2 ? s.dark : s.blade, side * 0.95, 0.2 - i * 0.28, 0.15 - i * 0.2, v(side * (0.55 + i * 0.05), 0.15 - i * 0.22, -0.8), 1.9 - i * 0.2, 0.85);
        for (let i = 0; i < 3; i++) spike(head, s.crystal, side * (0.98 - i * 0.04), 0.05 - i * 0.33, -0.1 - i * 0.22, v(side * 0.75, 0.1 - i * 0.25, -0.62), 1.55 - i * 0.2, 0.3);
        for (let i = 0; i < 3; i++) spike(head, s.blade, side * (0.3 + i * 0.3), 0.85 - i * 0.14, -0.35, v(side * i * 0.3, 0.55 - i * 0.1, -0.85), 1.8 - i * 0.15, 0.75);
        spike(head, s.crystal, side * 0.62, 0.8, -0.6, v(side * 0.45, 0.85, -0.65), 1.7, 0.34);
    }
    for (let i = 0; i < 4; i++) spike(head, i % 2 ? s.blade : s.skull, 0, 0.92 - i * 0.05, 0.55 - i * 0.42, v(0, 0.3 + i * 0.12, -1), 0.9 + i * 0.3, 0.6);
    spike(head, s.crystal, 0, 0.9, -0.85, v(0, 1, -0.55), 1.8, 0.4);
    halo(head, 0, 1.25, 0.55, 1.1);
    const sign = mesh(head, new THREE.PlaneGeometry(1.6, 1.6), s.sigil, 0, 1.17, 0.55);
    sign.rotation.x = -PI / 2 + 0.3;
    sign.castShadow = false;
    // the forked tongue
    const forks = [];
    for (const side of [-1, 1]) {
        const path = new THREE.CatmullRomCurve3([v(0, -0.02, 1.6), v(0, -0.2, 2.35), v(side * 0.08, -0.6, 2.6), v(side * 0.3, -1.05, 2.55)]);
        forks.push(mesh(jaw, new THREE.TubeGeometry(path, 14, 0.06, 5), s.tongue));
    }
    for (const t of forks) t.userData.loose = true;
    weld(head);
    weld(jaw);
    head.add(jaw);
    // the tongue darts out now and then
    const tongue = (time, still) => { const flick = still ? 0 : Math.max(0, Math.sin(time * 2.3)) ** 8; for (const t of forks) t.scale.set(1, 1 + flick * 0.25, 1 + flick * 0.3); };
    return { head, jaw, tongue };
}

// A curve with a wave running along it, which is what makes the body slither: `wave(u, out)` shifts the point
// at u along the curve. `run` is the clock the wave travels on
function rippled(curve, wave) {
    const c = new THREE.Curve(), shift = v(0, 0, 0);
    c.getPoint = (u, out = v(0, 0, 0)) => {
        curve.getPoint(u, out);
        wave(u, shift.set(0, 0, 0));
        return out.add(shift);
    };
    return c;
}

// The neck's thickness from the water to the back of the skull
const neckRadius = u => 1.55 - u * 0.75 + Math.sin(u * PI) * 0.12;

// The heap of coils it rises from, centred on the neck's foot. `move(t)` slides the coils round and swells them
function makeBase(s) {
    const g = new THREE.Group();
    const spiral = Array.from({ length: 34 }, () => v(0, 0, 0)), curve = new THREE.CatmullRomCurve3(spiral);
    const shape = body(g, s, { rings: 110, sides: 14, tiles: 9, belly: [0, -1, 0], radius: u => 0.45 + Math.sin(Math.min(1, u * 1.4) * PI / 2) * 0.72 });
    const move = t => {
        spiral.forEach((p, i) => {
            const u = i / 33, a = PI * 0.1 + u * TAU * 2.15 + Math.sin(t * 0.55) * 0.35;
            const r = 3.5 - u * 1.75 + Math.sin(u * 17 - t * 2.1) * 0.22;
            p.set(Math.cos(a) * r, u * u * 1.9 - 0.15 + Math.sin(u * 13 - t * 1.7) * 0.18, Math.sin(a) * r * 0.62);
        });
        shape(curve);
    };
    move(0);
    return { g, move };
}

// The whole serpent standing still, for its picture on the versus screen
export function buildSerpent() {
    const s = skins(), root = new THREE.Group();
    const base = makeBase(s).g;
    base.position.set(0, -0.2, -11.6);
    root.add(base);
    body(root, s, { rings: 60, tiles: 5, radius: neckRadius, crest: 1 })(new THREE.CubicBezierCurve3(v(0, 0.6, -11.8), v(-7.5, 3.5, -12), v(4.5, 11.5, -12.5), v(0.4, 7.6, -9.2)));
    const { head, jaw } = makeHead(s);
    head.position.set(0.3, 7.2, -8.5);
    head.scale.setScalar(1.25);
    head.rotation.x = 0.4;
    jaw.rotation.x = 0.3;
    root.add(head);
    return { root };
}

export function createSerpentView(world, glowMap) {
    const s = skins(), all = new THREE.Group();
    all.visible = false;
    world.add(all);
    const neck = body(all, s, { rings: 60, tiles: 5, radius: neckRadius, crest: 1 });
    const tail = body(all, s, { rings: 40, sides: 12, tiles: 4, radius: u => 0.95 - u * 0.83, crest: 0.8 });
    const { g: base, move: writhe } = makeBase(s);
    all.add(base);
    const { head, jaw, tongue } = makeHead(s);
    head.scale.setScalar(1.38);
    all.add(head);
    const ring = mesh(all, new THREE.PlaneGeometry(11, 11), s.circle);
    ring.castShadow = ring.receiveShadow = false;

    // --- the coils to stand on: a flat armoured plate carried by a loop of the body out of the water --------
    const lip = new THREE.MeshStandardMaterial({ color: 0x6FD8F0, roughness: 0.4, emissive: 0x0E5A70 });
    const coils = new THREE.Group(), rnd = random(77);
    all.add(coils);
    let built = 0, loops = [];
    function shelve(phase, list) {
        if (built === phase) return;
        built = phase;
        loops = [];
        for (const o of [...coils.children]) { coils.remove(o); o.traverse(m => { if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose(); }); }
        for (const l of list) {
            const g = new THREE.Group(), side = Math.sign(l.x) || 1;
            mesh(g, new THREE.BoxGeometry(l.hx * 2, l.hy * 2, l.hz * 2), s.dark, l.x, l.y, l.z);
            mesh(g, new THREE.BoxGeometry(l.hx * 2 + 0.08, 0.09, l.hz * 2 + 0.08), lip, l.x, l.y + l.hy - 0.06, l.z);
            // armour hanging round the edge, so the flat top reads as part of the beast
            const edge = [];
            for (let i = -2; i <= 2; i++) edge.push([l.x + i * l.hx * 0.4, l.z + l.hz, 0, 1], [l.x + i * l.hx * 0.4, l.z - l.hz, 0, -1]);
            for (let i = -1; i <= 1; i++) edge.push([l.x + l.hx, l.z + i * l.hz * 0.6, 1, 0], [l.x - l.hx, l.z + i * l.hz * 0.6, -1, 0]);
            for (const [x, z, ox, oz] of edge) {
                const o = mesh(g, leaf(), s.leaf, x, l.y + l.hy - 0.08, z);
                o.scale.set(0.75, 0.8 + rnd() * 0.35, 0.75);
                o.rotation.set(oz * 0.25, Math.atan2(ox, oz), 0, 'YXZ');
                o.rotateX(PI);
            }
            const top = l.y - l.hy - 0.45;
            const shape = body(g, s, { rings: 30, sides: 12, tiles: 3, belly: [0, -1, 0], radius: () => 0.62 });
            const arch = new THREE.CubicBezierCurve3(v(l.x - side * 0.6, -4, l.z + 0.2), v(l.x - side * 1.1, top + 0.7, l.z), v(l.x + side * 1.1, top + 0.7, l.z - 0.4), v(l.x + side * 2, -4, l.z - 1));
            // it writhes under the plate, which stays put because it is stood on
            const at = loops.length, curve = rippled(arch, (u, out) => out.set(Math.sin(u * 9 - clock * 2.4 + at) * 0.16, 0, Math.sin(u * 8 - clock * 2.4 + at * 2) * 0.42));
            loops.push(() => shape(curve));
            shape(curve);
            weld(g);
            coils.add(g);
        }
    }

    // clock runs the waves and stops with reduced motion; loose is how freely the neck is waving
    let clock = 0, last = 0, loose = 1;
    const speed = v(0, 0, 0), pull = v(0, 0, 0);
    const scales = weakPoints(all, glowMap, SERPENT.points.length);
    const at = v(0, 7, -8), want = v(0, 7, -8), end = v(0, 0, 0), a = v(0, 0, 0), b = v(0, 0, 0), foot = v(0, 0, -11.8);
    const tip = v(9, 5, -9), mid = v(12, 3.5, -8.5), root = v(8.5, -4, -8.5);
    const tipWant = v(0, 0, 0), midWant = v(0, 0, 0), rootWant = v(0, 0, 0);
    // The neck throws S-bends that travel up it, still at both ends so it meets the coils and the skull
    const neckCurve = rippled(new THREE.CubicBezierCurve3(foot, a, b, end), (u, out) => {
        const room = Math.sin(u * PI) * loose;
        out.set(Math.sin(u * 8 - clock * 2.6) * 1.05 * room, 0, Math.sin(u * 7 - clock * 2.6 + 1.6) * 0.65 * room);
    });
    // The tail's wave grows toward its tip, as a whip's does
    const tailCurve = rippled(new THREE.QuadraticBezierCurve3(root, mid, tip), (u, out) => {
        out.set(Math.sin(u * 7 - clock * 3.4) * 1.1 * u, Math.sin(u * 8 - clock * 3.4 + 1.3) * 0.75 * u, Math.sin(u * 6 - clock * 3.4 + 2.2) * 0.9 * u);
    });

    return {
        hide() { all.visible = false; },
        update(match, time, still) {
            const boss = match.boss, self = match.fighters[1], hero = match.fighters[0];
            all.visible = true;
            shelve(boss.phase, boss.ledges);
            const down = self.state === 'ko', f = boss.fists[0], struck = f.mode === 'down', aiming = f.mode === 'aim';
            const dt = Math.min(0.05, Math.max(0, time - last));
            last = time;
            if (!still && !down) clock += dt * (boss.attack ? 1.6 : 1);  // quicker while it attacks
            writhe(clock);
            for (const loop of loops) loop();
            // a struck or reeling snake stops weaving
            loose += ((down ? 0.25 : struck ? 0.2 : boss.staggered ? 0.35 : aiming ? 1.35 : 1) - loose) * (1 - Math.exp(-dt * 6));
            const sway = still ? 0 : Math.sin(clock * 0.9), breathe = still ? 0 : Math.sin(clock * 1.8) * 0.35;
            // The head: down on the island when it has struck, gathering while it aims, otherwise swaying above
            if (down) want.set(2, -1, -7);
            else if (struck) want.set(f.x, f.y + 1.2, f.z - 0.6);
            // rearing back over its mark, head drawn in, before it lunges
            else if (aiming) want.set(f.x * 0.7 + (still ? 0 : Math.sin(clock * 7) * 0.2), f.y + 3, f.z - 3.6);
            else if (boss.staggered) want.set(1.8, 4.6, -8.2);
            // In the last phase it leans aside, so the head does not hide the throat scale
            // weaving in a slow figure of eight, the way a snake holds its eye on you
            else want.set(sway * (boss.phase > 2 ? 0.9 : 1.9) - (boss.phase > 2 ? 2.3 : 0), [0, 7, 8.8, 10][boss.phase] + breathe, (boss.phase > 1 ? -9.6 : -8) + (still ? 0 : Math.sin(clock * 0.55) * 0.7));
            // The head has weight: it is drawn toward where it wants to be and settles there. A lunge snaps
            if (struck || still) { at.lerp(want, 1 - Math.exp(-dt * (struck ? 26 : 5))); speed.set(0, 0, 0); }
            else {
                speed.addScaledVector(pull.subVectors(want, at), dt * 26).multiplyScalar(Math.exp(-dt * 7.5));
                at.addScaledVector(speed, dt);
            }
            head.position.copy(at);
            // it turns and banks into its own movement
            head.rotation.set((struck || boss.staggered ? 0.12 : 0.36) - speed.y * 0.025, Math.atan2(hero.pos.x - at.x, hero.pos.z - at.z) * 0.7 + speed.x * 0.06, down ? 0.9 : speed.x * -0.045);
            jaw.rotation.x = boss.attack && !struck ? 0.6 : boss.staggered ? 0.4 : 0.14 + (still ? 0 : Math.max(0, Math.sin(time * 0.7)) * 0.12);
            const lit = down ? 0.08 : boss.staggered ? 0.4 : 1;
            s.crystal.color.setHex(CYAN).multiplyScalar(lit);
            s.eye.color.setHex(0xD8FFFF).multiplyScalar(lit);
            s.body.emissive.setScalar(lit * (still ? 1 : 0.85 + Math.sin(time * 2) * 0.15));
            s.halo.opacity = lit * (still ? 0.8 : 0.7 + Math.sin(time * 2) * 0.2);
            s.sigil.opacity = lit;
            tongue(time, still);

            // The neck: an S from its coils, arching over and coming down into the back of the skull
            const surface = boss.water;
            base.position.set(0, surface - 0.15, -11.8);
            foot.set(0, surface + 0.4, -11.8);
            end.set(0, 0.25, -1.1).applyEuler(head.rotation).add(at);
            // the bends trail behind the head
            a.set(-6.5 - sway * 1.2 - speed.x * 0.5, surface + 3.5, -12);
            b.set(at.x + 3.6 - sway - speed.x * 0.35, Math.max(at.y + 4.2, surface + 4), at.z - 3.6);
            neck(neckCurve);

            // The tail waits to the right, and comes across the lagoon when it lashes
            const lash = boss.shield && boss.shield.sweep;
            if (lash) { tipWant.set(boss.shield.x, Math.max(0.5, surface + 0.3), boss.shield.z); midWant.set(boss.shield.x + 3.5, surface + 3, boss.shield.z - 4); rootWant.set(boss.shield.x * 0.6, -4, boss.shield.z - 7); }
            else { tipWant.set(8 + sway * 0.8, 5 + sway * 0.5, -9); midWant.set(12.5, 3.5, -8.5); rootWant.set(9, -4, -8.5); }
            // it flows out into the lash and back again
            const flow = 1 - Math.exp(-dt * (lash ? 18 : 5));
            tip.lerp(tipWant, flow); mid.lerp(midWant, flow); root.lerp(rootWant, flow);
            tail(tailCurve);

            ring.position.set(at.x * 0.4, Math.max(5.5, at.y * 0.8), -13.8);
            ring.rotation.z = still ? 0 : time * 0.12;
            s.circle.opacity = down ? 0 : boss.attack ? 0.85 : 0.45;
            scales(boss, time, still, down);
        },
    };
}
