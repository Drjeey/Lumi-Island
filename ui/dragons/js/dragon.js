// A dragon built in code: one seamless skinned body with its legs, a sculpted skull and jaw with teeth and
// horns, ragged wings rebuilt from their joints each frame, and feet that are solved onto the ground.
// +Z is forward, units are metres, and the root sits on the ground under the chest.
import { fieldOf, surface, partDistance } from './sculpt.js';
import { hideMaterial } from './hide.js';

const THREE = window.THREE, PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (color, roughness = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// A curved, tapered horn, spike or claw, with growth ridges, dark at the root and pale at the tip
function horn(a, b, c, radius, material, segments = 10, ridges = 0, sides = 8) {
    const curve = new THREE.QuadraticBezierCurve3(a, b, c), g = new THREE.TubeGeometry(curve, segments, radius, sides, false), p = g.attributes.position, centre = V(0, 0, 0), v = V(0, 0, 0), colors = [];
    for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        curve.getPointAt(u, centre);
        const k = (1 - 0.95 * u) * (1 + (ridges ? Math.max(0, Math.sin(u * ridges * PI * 2)) * 0.14 : 0)), tone = 0.45 + 0.55 * u;
        for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; v.fromBufferAttribute(p, n).sub(centre).multiplyScalar(k).add(centre); p.setXYZ(n, v.x, v.y, v.z); colors.push(tone, tone, tone); }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return mesh(g, material);
}

// Colours and the two numbers the skin shader reads, chosen by where each vertex is
function paint(geometry, C, shade) {
    const p = geometry.attributes.position, nor = geometry.attributes.normal, colors = [], belly = [], ember = [];
    const back = new THREE.Color(C.back), side = new THREE.Color(C.side), under = new THREE.Color(C.belly), c = new THREE.Color(), n = V(0, 0, 0), q = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
        q.fromBufferAttribute(p, i); n.fromBufferAttribute(nor, i);
        const { plates, glow, dark } = shade(q, n);
        c.copy(side).lerp(back, smooth(-0.1, 0.75, n.y)).lerp(under, plates).multiplyScalar(1 - dark);
        colors.push(c.r, c.g, c.b); belly.push(plates); ember.push(glow);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('belly', new THREE.Float32BufferAttribute(belly, 1));
    geometry.setAttribute('ember', new THREE.Float32BufferAttribute(ember, 1));
}
function solid(field, min, max, cell) {
    const s = surface(field, min, max, cell), g = new THREE.BufferGeometry();
    g.setIndex(s.index);
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.positions, 3));
    g.computeVertexNormals();
    return g;
}

// Thin, veined, torn membrane
function membraneTexture(C) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d');
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const hex = n => '#' + n.toString(16).padStart(6, '0');
    x.fillStyle = hex(C.membrane); x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '30,8,4' : '255,170,90'},${rnd() * 0.1})`; x.beginPath(); x.ellipse(rnd() * 512, rnd() * 512, 4 + rnd() * 26, 3 + rnd() * 14, rnd() * PI, 0, PI * 2); x.fill(); }
    const vein = (px, py, a, w, len) => {
        for (let i = 0; i < len; i++) {
            const nx = px + Math.cos(a) * 14, ny = py + Math.sin(a) * 14;
            x.strokeStyle = 'rgba(52,10,6,.6)'; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
            px = nx; py = ny; a += (rnd() - 0.5) * 0.7; w *= 0.93;
            if (w > 1.6 && rnd() < 0.18) vein(px, py, a + (rnd() < 0.5 ? -0.9 : 0.9), w * 0.6, len - i);
        }
    };
    for (let i = 0; i < 12; i++) vein(256 + (rnd() - 0.5) * 80, 40 + rnd() * 60, 0.3 + i * 0.23, 6, 26);
    // tears, mostly toward the back edge
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) { const px = rnd() * 512, py = 300 + rnd() * 200; x.beginPath(); x.ellipse(px, py, 2 + rnd() * 7, 5 + rnd() * 20, (rnd() - 0.5) * 1.2, 0, PI * 2); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    return t;
}

// Spokes and rings of colour round a dark middle
function irisTexture(colour) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d'), base = new THREE.Color(colour), css = k => '#' + base.clone().multiplyScalar(k).getHexString();
    x.fillStyle = css(0.18); x.fillRect(0, 0, 256, 128);
    const g = x.createRadialGradient(128, 64, 4, 128, 64, 52);
    g.addColorStop(0, css(1.25)); g.addColorStop(0.45, css(1)); g.addColorStop(0.85, css(0.55)); g.addColorStop(1, css(0.18));
    x.fillStyle = g; x.beginPath(); x.arc(128, 64, 52, 0, PI * 2); x.fill();
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { const a = i / 90 * PI * 2, r = 10 + rnd() * 14, far = 30 + rnd() * 20; x.strokeStyle = rnd() < 0.5 ? 'rgba(255,250,210,.45)' : 'rgba(40,12,0,.45)'; x.lineWidth = 1 + rnd() * 1.5; x.beginPath(); x.moveTo(128 + Math.cos(a) * r, 64 + Math.sin(a) * r); x.lineTo(128 + Math.cos(a) * far, 64 + Math.sin(a) * far); x.stroke(); }
    return new THREE.CanvasTexture(c);
}

// Teeth, spines, horns and claws never move against what they grow from, so each such cluster is drawn as
// one piece. `moving` are the meshes the animation turns on their own.
function fuse(object, moving) {
    if (object.userData.loose) return;
    const sets = new Map();
    for (const o of [...object.children]) {
        fuse(o, moving);
        if (!o.isMesh || o.isSkinnedMesh || o.children.length || moving.has(o)) continue;
        const key = `${o.material.uuid} ${o.castShadow} ${o.receiveShadow} ${Object.keys(o.geometry.attributes).sort()}`;
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(o);
    }
    for (const list of sets.values()) {
        if (list.length < 2) continue;
        const parts = list.map(o => { o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); return g.applyMatrix4(o.matrix); });
        const joined = new THREE.BufferGeometry();
        for (const name in parts[0].attributes) {
            const values = [];
            for (const g of parts) { const a = g.attributes[name].array; for (let i = 0; i < a.length; i++) values.push(a[i]); }
            joined.setAttribute(name, new THREE.Float32BufferAttribute(values, parts[0].attributes[name].itemSize));
        }
        const one = new THREE.Mesh(joined, list[0].material);
        one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow;
        object.remove(...list); object.add(one);
        parts.forEach(g => g.dispose());
    }
}

export function buildDragon(species) {
    const C = species.colors, root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    const hide = hideMaterial(11, { skinning: true }), faceHide = hideMaterial(19);
    const bone = mat(C.horn, 0.42, { vertexColors: true, metalness: 0.05 }), dark = mat(C.spine, 0.5, { vertexColors: true }), claw = mat(C.claw, 0.3, { vertexColors: true, metalness: 0.15 });

    // --- skeleton and the shape that grows on it -----------------------------------------------------------
    const HIP = 1.55;
    // species can carry their heads on longer necks: everything above the shoulders is stretched by `neck`
    const long = species.body.neck || 1, ny = y => 1.85 + (y - 1.85) * long, nz = z => 0.85 + (z - 0.85) * long;
    const bones = {}, order = [], at = {}, parts = [];
    function joint(name, p, parent) {
        const b = new THREE.Bone(); b.name = name; at[name] = V(...p); bones[name] = b; order.push(name);
        b.position.copy(at[name]); if (parent) { b.position.sub(at[parent]); bones[parent].add(b); }
    }
    const part = (name, a, b, ra, rb, s, k) => { const big = /^(chest|hips)$|Upper$/.test(name) ? species.body.bulk || 1 : 1; parts.push({ name, a, b, ra: ra * big, rb: rb * big, s, k }); };
    joint('hips', [0, HIP, -0.7]); joint('chest', [0, 1.65, 0.3], 'hips');
    joint('neck1', [0, 1.85, 0.85], 'chest'); joint('neck2', [0, ny(2.38), nz(1.24)], 'neck1'); joint('neck3', [0, ny(2.84), nz(1.5)], 'neck2');
    joint('tail1', [0, HIP, -1.15], 'hips'); joint('tail2', [0, 1.34, -1.8], 'tail1'); joint('tail3', [0, 1.14, -2.48], 'tail2'); joint('tail4', [0, 1.0, -3.15], 'tail3');
    // a deep ribcage, a drawn-in waist and heavy hips
    part('chest', [0, 1.68, 0.62], [0, 1.6, 0.05], 0.6, 0.52, [0.92, 1.1, 1]);
    part('hips', [0, 1.62, 0.1], [0, HIP, -0.65], 0.47, 0.4);
    part('hips', [0, 1.6, -0.7], [0, HIP, -1.15], 0.47, 0.34, [0.95, 1, 1]);
    part('neck1', [0, 1.82, 0.78], [0, ny(2.38), nz(1.24)], 0.42, 0.27, [0.85, 1, 1], 0.2);
    part('neck2', [0, ny(2.38), nz(1.24)], [0, ny(2.84), nz(1.5)], 0.27, 0.215, [0.85, 1, 1], 0.08);
    part('neck3', [0, ny(2.84), nz(1.5)], [0, ny(3.04), nz(1.86)], 0.215, 0.19, [0.85, 1, 1], 0.08);
    part('neck1', [0, 1.55, 0.95], [0, ny(2.3), nz(1.42)], 0.22, 0.14);  // the throat
    part('tail1', [0, HIP, -1.15], [0, 1.34, -1.8], 0.34, 0.23, null, 0.14);
    part('tail2', [0, 1.34, -1.8], [0, 1.14, -2.48], 0.23, 0.16, null, 0.08);
    part('tail3', [0, 1.14, -2.48], [0, 1.0, -3.15], 0.16, 0.1, null, 0.06);
    part('tail4', [0, 1.0, -3.15], [0, 0.98, -3.95], 0.1, 0.035, null, 0.05);

    const legs = [];
    for (const s of [1, -1]) for (const front of [true, false]) {
        const tag = (front ? 'f' : 'h') + (s > 0 ? 'l' : 'r'), up = tag + 'Upper', low = tag + 'Lower', foot = tag + 'Foot';
        const j = front ? [[0.42, 1.62, 0.66], [0.74, 1.0, 0.4], [0.74, 0.34, 0.68], [0.76, 0.1, 0.94]] : [[0.4, 1.55, -0.8], [0.76, 1.02, -0.38], [0.74, 0.5, -1.04], [0.78, 0.1, -0.68]];
        const p = j.map(([x, y, z]) => [x * s, y, z]);
        joint(up, p[0], front ? 'chest' : 'hips'); joint(low, p[1], up); joint(foot, p[2], low);
        part(up, p[0], p[1], front ? 0.3 : 0.38, front ? 0.15 : 0.18, [0.82, 1, 1.12], 0.16);
        part(up, p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, (p[0][2] + p[1][2]) / 2], front ? 0.3 : 0.4, front ? 0.22 : 0.3, [0.8, 1, 1.1], 0.14);  // the big muscle
        part(low, p[1], p[2], front ? 0.16 : 0.18, 0.095, null, 0.05);
        part(low, p[1], [p[1][0], p[1][1] - 0.22, p[1][2] + (front ? 0.08 : -0.1)], 0.17, 0.1, null, 0.06);
        part(foot, p[2], p[3], 0.11, 0.12, null, 0.05);
        const toes = [-1, 0, 1].map(t => [p[3][0] + t * 0.17, 0.07, p[3][2] + 0.24 - Math.abs(t) * 0.04]);
        toes.forEach(q => part(foot, p[3], q, 0.085, 0.052, null, 0.035));
        legs.push({ tag, front, s, up: bones[up], low: bones[low], foot: bones[foot], j: p.map(q => V(...q)), toes, phase: front === (s > 0) ? 0 : 0.5 });
    }

    const field = fieldOf(parts, { blend: 0.1 });
    const geo = solid(field, [-1.3, -0.04, -4.05], [1.3, ny(3.34), nz(2.14)], 0.052);
    paint(geo, C, (q, n) => {
        const onTrunk = Math.abs(q.x) < 0.5 && q.y > 0.7;
        const plates = onTrunk ? smooth(-0.05, -0.55, n.y - n.z * 0.55) : 0;
        return { plates, glow: (species.body.cold ? 0 : 1) * plates * smooth(0.9, 1.6, q.y) * smooth(0.2, 0.9, q.z) * 0.8, dark: smooth(0.55, 0.05, q.y) * 0.45 + smooth(-2.6, -3.9, q.z) * 0.3 };
    });
    // every vertex follows the bones whose parts are closest to it
    const p = geo.attributes.position, skinIndex = [], skinWeight = [], pull = new Float32Array(order.length);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = parts.map(q => partDistance(q, x, y, z)), least = Math.min(...d);
        pull.fill(0);
        parts.forEach((q, k) => { const b = order.indexOf(q.name); pull[b] = Math.max(pull[b], Math.exp(-(d[k] - least) / 0.045)); });
        const top = [...pull.keys()].sort((a, b) => pull[b] - pull[a]).slice(0, 4), sum = top.reduce((t, b) => t + pull[b], 0);
        skinIndex.push(...top); skinWeight.push(...top.map(b => pull[b] / sum));
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
    const skin = new THREE.SkinnedMesh(geo, hide);
    skin.castShadow = skin.receiveShadow = true; skin.frustumCulled = false;
    skin.add(bones.hips);
    body.add(skin);
    skin.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton(order.map(n => bones[n])));
    // puts a part on a bone, given where it goes in the dragon's own space
    const on = (name, o) => { o.position.sub(at[name]); bones[name].add(o); return o; };

    // Claws
    for (const leg of legs) {
        const name = leg.tag + 'Foot';
        for (const [x, y, z] of leg.toes) on(name, horn(V(x, y + 0.02, z), V(x, y + 0.07, z + 0.15), V(x, 0.005, z + 0.2), 0.045, claw, 7)).castShadow = false;
        const h = leg.j[2];
        on(name, horn(V(h.x, h.y - 0.06, h.z - 0.08), V(h.x, h.y - 0.08, h.z - 0.24), V(h.x, h.y - 0.22, h.z - 0.26), 0.04, claw, 6));
    }
    // A jagged ridge of spines, each set on the surface by probing down to it
    const top = z => { for (let y = ny(3.6); y > 0.4; y -= 0.012) if (field(0, y, z) < 0) return y; return null; };
    const boneAt = z => z > nz(1.4) ? 'neck3' : z > nz(1.1) ? 'neck2' : z > 0.75 ? 'neck1' : z > -0.3 ? 'chest' : z > -1.15 ? 'hips' : z > -1.8 ? 'tail1' : z > -2.48 ? 'tail2' : z > -3.15 ? 'tail3' : 'tail4';
    let odd = 0;
    for (let z = nz(1.62); z > -3.7; z -= z > -1.3 ? 0.21 : 0.19) {
        const y = top(z); if (y === null) continue;
        const h = (0.13 + 0.3 * smooth(1.8, 0.4, z) * smooth(-3.8, -0.8, z)) * (odd++ % 2 ? 0.7 : 1);
        const spike = horn(V(0, y - 0.04, z), V(0, y + h * 0.75, z - h * 0.15), V(0, y + h, z - h * 1.05), h * 0.26, dark, 8, 3);
        spike.geometry.translate(0, -y, -z); spike.geometry.scale(0.5, 1, 1); spike.position.set(0, y, z);
        on(boneAt(z), spike);
        if (z < 0.6 && z > -1.5 && odd % 2) for (const s of [-1, 1]) on(boneAt(z), horn(V(s * 0.17, y - 0.13, z), V(s * 0.27, y + h * 0.3, z - 0.08), V(s * 0.3, y + h * 0.35, z - h), h * 0.17, dark, 6));
    }
    // The tail ends in a hooked blade
    const flame = new THREE.Group(); flame.position.set(0, 0.98, -3.85);
    for (const [x, y, l] of [[0, 0.26, 0.6], [0.17, 0.02, 0.45], [-0.17, 0.02, 0.45], [0, -0.14, 0.3]]) flame.add(horn(V(0, 0, 0), V(x * 0.9, y * 0.9, -l * 0.3), V(x * 1.3, y, -l), 0.075, dark, 10, 2));
    on('tail4', flame);

    // --- head ----------------------------------------------------------------------------------------------
    const head = new THREE.Group(); head.position.set(0, ny(3.08), nz(1.9)); head.scale.setScalar(1.17); on('neck3', head);
    const limb = (a, b, ra, rb, s, k) => ({ a, b, ra, rb, s, k });
    const skullParts = [
        limb([0, 0.08, -0.14], [0, 0.11, 0.16], 0.27, 0.26, [1.08, 0.92, 1]),
        limb([0, 0.02, -0.42], [0, 0.06, -0.1], 0.19, 0.22),
        limb([0, 0.07, 0.2], [0, 0.0, 1.05], 0.2, 0.105, [1.15, 0.78, 1]),
        limb([0, 0.17, 0.3], [0, 0.07, 0.95], 0.07, 0.045, null, 0.05),
        limb([0, 0.055, 0.98], [0, 0.04, 1.14], 0.095, 0.06, [1.25, 0.9, 1], 0.05),
    ];
    for (const s of [-1, 1]) skullParts.push(
        limb([s * 0.1, 0.24, 0.48], [s * 0.3, 0.27, 0.08], 0.05, 0.085, null, 0.06),  // brow
        limb([s * 0.3, 0.27, 0.08], [s * 0.34, 0.22, -0.2], 0.085, 0.04, null, 0.05),
        limb([s * 0.24, -0.02, -0.08], [s * 0.15, -0.03, 0.34], 0.13, 0.07, null, 0.08),  // cheek
        limb([s * 0.075, 0.09, 1.03], [s * 0.1, 0.1, 1.09], 0.052, 0.045, null, 0.03),  // nostril
    );
    const eyeAt = s => [s * 0.262, 0.135, 0.29];
    const carve = [
        (x, y, z) => Math.hypot(Math.abs(x) - 0.3, y - 0.135, z - 0.3) - 0.105,  // eye sockets
        (x, y, z) => Math.hypot(Math.abs(x) - 0.105, y - 0.11, z - 1.15) - 0.028,  // nostrils
        (x, y, z) => Math.max(y + 0.07 - Math.max(0, 0.2 - z) * 0.4, 0.04 - z),  // the mouth line
    ];
    const skullGeo = solid(fieldOf(skullParts, { blend: 0.09, carve }), [-0.54, -0.3, -0.68], [0.54, 0.46, 1.26], 0.024);
    const faceShade = (q, n) => ({ plates: q.z < 0.05 ? smooth(-0.4, -0.8, n.y) * 0.6 : 0, glow: 0, dark: smooth(0.75, 1.1, q.z) * 0.25 + 0.3 * smooth(0.14, 0.02, Math.hypot(Math.abs(q.x) - 0.27, q.y - 0.14, q.z - 0.29) - 0.06) });
    paint(skullGeo, C, faceShade);
    head.add(mesh(skullGeo, faceHide));
    const jaw = new THREE.Group(); jaw.position.set(0, -0.085, 0.02);
    const jawParts = [limb([0, -0.075, 0.04], [0, -0.07, 0.86], 0.115, 0.065, [1.1, 0.6, 1]), limb([0, -0.08, 0.84], [0, -0.06, 0.94], 0.05, 0.04)];
    for (const s of [-1, 1]) jawParts.push(limb([s * 0.2, -0.01, -0.02], [s * 0.085, -0.045, 0.84], 0.075, 0.04, null, 0.05));
    const jawGeo = solid(fieldOf(jawParts, { blend: 0.07, carve: [(x, y) => -(y + 0.012)] }), [-0.34, -0.22, -0.14], [0.34, 0.06, 1.04], 0.022);
    paint(jawGeo, C, (q, n) => ({ plates: smooth(-0.3, -0.75, n.y), glow: species.body.cold ? 0 : smooth(-0.3, -0.8, n.y) * smooth(0.5, 0.1, q.z), dark: 0.08 }));
    jaw.add(mesh(jawGeo, faceHide));
    head.add(jaw);
    // mouth: a dark palate, a glowing throat, a tongue and two rows of uneven teeth
    const flesh = mat(0x4A1210, 0.45), tongue = mesh(new THREE.SphereGeometry(0.075, 12, 8), mat(0x8E2F2A, 0.35), 0, 0.0, 0.34); tongue.scale.set(1, 0.25, 3.2);
    const palate = mesh(new THREE.SphereGeometry(0.11, 12, 8), flesh, 0, -0.062, 0.5); palate.scale.set(1.2, 0.18, 3.8); head.add(palate);
    const throat = mesh(new THREE.SphereGeometry(0.085, 10, 8), mat(0x33100A, 0.6, { emissive: species.body.breath || (species.body.cold ? 0x3AB8FF : 0xFF5A14), emissiveIntensity: 0.55 }), 0, -0.07, 0.1); head.add(throat);
    jaw.add(tongue);
    const tooth = mat(C.tooth, 0.3, { vertexColors: true });
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
        const t = i / 9, z = 0.27 + t * 0.77, x = s * (0.198 - t * 0.115), long = (i === 7 ? 0.15 : i % 3 === 0 ? 0.1 : 0.062) * (1 - t * 0.12);
        head.add(horn(V(x, -0.045, z), V(x * 1.1, -0.06 - long * 0.5, z + 0.015), V(x * 1.02, -0.07 - long, z - 0.02), 0.022, tooth, 5, 0, 5));
        if (i < 9) { const h = (i === 7 ? 0.13 : i % 2 ? 0.07 : 0.045), lx = s * (0.168 - t * 0.095), lz = 0.29 + t * 0.6; jaw.add(horn(V(lx, -0.035, lz), V(lx * 1.14, h * 0.5 - 0.02, lz), V(lx * 1.08, h - 0.015, lz - 0.025), 0.019, tooth, 5, 0, 5)); }
    }
    // Crown of horns, cheek and chin spikes
    if (species.body.crown === 'crystal') {  // a fan of ice standing on the brow
        const ice = mat(C.horn, 0.12, { vertexColors: true, metalness: 0.25, emissive: 0x2A6AA0, emissiveIntensity: 0.5 });
        [[0, 0.75, -0.55], [0.16, 0.62, -0.5], [-0.16, 0.62, -0.5], [0.34, 0.42, -0.45], [-0.34, 0.42, -0.45]].forEach(([x, y, z]) => head.add(horn(V(x * 0.5, 0.27, -0.1), V(x * 0.8, 0.27 + y * 0.5, -0.2), V(x * 1.4, 0.27 + y, z), 0.07, ice, 5, 0, 5)));
    } else if (species.body.crown === 'antler') {  // a beam each side with tines off it
        for (const s of [-1, 1]) {
            head.add(horn(V(s * 0.18, 0.27, -0.12), V(s * 0.5, 0.75, -0.3), V(s * 0.62, 1.05, -0.75), 0.085, bone, 18, 5));
            for (const [a, b, c] of [[[0.36, 0.56, -0.24], [0.42, 0.82, -0.05], [0.4, 1.0, 0.02]], [[0.5, 0.78, -0.4], [0.8, 0.9, -0.34], [0.95, 1.08, -0.38]], [[0.57, 0.93, -0.58], [0.5, 1.18, -0.55], [0.46, 1.34, -0.62]]]) head.add(horn(V(s * a[0], a[1], a[2]), V(s * b[0], b[1], b[2]), V(s * c[0], c[1], c[2]), 0.045, bone, 8, 2));
        }
    } else if (species.body.crown === 'bolt') {  // two forks of lightning, raked back
        const spark = mat(C.horn, 0.3, { vertexColors: true, emissive: 0x8A7010, emissiveIntensity: 0.7 });
        for (const s of [-1, 1]) {
            const bends = [[0.17, 0.27, -0.12], [0.36, 0.66, -0.35], [0.27, 0.72, -0.62], [0.5, 1.12, -1.02]];
            bends.slice(1).forEach((b, i) => { const a = bends[i]; head.add(horn(V(s * a[0], a[1], a[2]), V(s * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), V(s * b[0], b[1], b[2]), 0.085 - i * 0.02, spark, 6, i === 2 ? 0 : 3)); });
        }
    } else for (const s of [-1, 1]) {
        head.add(horn(V(s * 0.19, 0.27, -0.14), V(s * 0.36, 0.66, -0.55), V(s * 0.4, 0.5, -1.22), 0.105, bone, 26, 9, 10));
        head.add(horn(V(s * 0.3, 0.2, -0.2), V(s * 0.6, 0.3, -0.5), V(s * 0.66, 0.5, -0.82), 0.062, bone, 16, 6));
        head.add(horn(V(s * 0.11, 0.31, -0.08), V(s * 0.14, 0.5, -0.26), V(s * 0.17, 0.53, -0.52), 0.042, bone, 10, 4));
        [[0.3, 0.04, -0.12, 0.3], [0.27, -0.06, 0.04, 0.22], [0.24, -0.1, -0.2, 0.26]].forEach(([x, y, z, l]) => head.add(horn(V(s * x, y, z), V(s * (x + l * 0.5), y - 0.02, z - l * 0.5), V(s * (x + l * 0.55), y - 0.08, z - l * 1.15), 0.045, bone, 8, 3)));
        [[0.04, 0.55, 0.14], [0.09, 0.3, 0.19], [0.14, 0.08, 0.22]].forEach(([y, z, l]) => jaw.add(horn(V(s * 0.13, -0.11, z - 0.12), V(s * 0.18, -0.16, z - 0.2), V(s * 0.2, -0.13 - l * 0.4, z - 0.2 - l), 0.028 + l * 0.05, bone, 6)));
    }
    head.add(horn(V(0, 0.09, 0.96), V(0, 0.2, 0.98), V(0, 0.24, 0.86), 0.04, bone, 8, 2));
    [0.78, 0.6, 0.42].forEach((z, i) => head.add(horn(V(0, 0.13 + i * 0.035, z), V(0, 0.2 + i * 0.045, z - 0.04), V(0, 0.2 + i * 0.05, z - 0.14 - i * 0.02), 0.028 + i * 0.006, dark, 6)));
    // spined frills at the back of the jaw: they flare and flatten with its mood
    const webbing = mat(C.membrane, 0.6, { side: THREE.DoubleSide, emissive: C.membrane, emissiveIntensity: 0.18 });
    const ears = [-1, 1].map(s => {
        const g = new THREE.Group(); g.position.set(s * 0.29, 0.06, -0.24);
        const tips = [[0.26, 0.24, -0.34], [0.33, 0.02, -0.38], [0.26, -0.2, -0.3]].map(([x, y, z]) => V(s * x, y, z));
        tips.forEach(t => g.add(horn(V(0, 0, 0), t.clone().multiplyScalar(0.55).add(V(0, 0.03, 0)), t, 0.03, bone, 7)));
        const fan = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), tips[0], tips[1], V(0, 0, 0), tips[1], tips[2]].map(v => v.clone().multiplyScalar(0.86)));
        fan.computeVertexNormals(); g.add(mesh(fan, webbing)); head.add(g);
        return { g, s };
    });
    if (species.body.leaves) {  // a ruff of leaves down the neck
        const blade = new THREE.SphereGeometry(0.2, 8, 6); blade.scale(0.55, 0.12, 1.3); blade.translate(0, 0, -0.22);
        const green = mat(C.membrane, 0.7, { emissive: C.membrane, emissiveIntensity: 0.12 });
        [['neck1', ny(2.0), nz(0.95), 0.34], ['neck2', ny(2.45), nz(1.24), 0.27], ['neck3', ny(2.85), nz(1.5), 0.22], ['chest', 2.05, 0.35, 0.5]].forEach(([name, y, z, r]) => {
            for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const leaf = mesh(blade, green, s * r, y + 0.14 - k * 0.14, z - k * 0.05); leaf.rotation.set(0.25 - k * 0.3, s * (0.5 + k * 0.12), s * 0.5); on(name, leaf); }
        });
    }
    // Eyes set deep under the brow: burning amber with a slit pupil, and a heavy scaled lid
    const iris = irisTexture(C.eye), pupilShape = species.body.eye === 'diamond' ? new THREE.OctahedronGeometry(0.05) : new THREE.SphereGeometry(0.05, 12, 12);
    const PUPILS = { slit: [0.26, 1.15, 0.45], round: [0.66, 0.72, 0.45], diamond: [0.5, 1.05, 0.45] };
    const eyes = [-1, 1].map(s => {
        const g = new THREE.Group(); g.position.set(...eyeAt(s)); g.rotation.y = s * 0.85;
        const ball = mesh(new THREE.SphereGeometry(0.082, 24, 18), mat(0xffffff, 0.04, { map: iris, emissive: 0xffffff, emissiveMap: iris, emissiveIntensity: 0.5, metalness: 0.2 }));
        ball.rotation.y = -PI / 2;  // the middle of the picture faces forward
        const look = new THREE.Group();
        const pupil = new THREE.Mesh(pupilShape, mat(0x0A0302, 0.04)); pupil.scale.set(...PUPILS[species.body.eye || 'slit']); pupil.position.z = 0.067;
        const shine = new THREE.Mesh(new THREE.CircleGeometry(0.011, 10), new THREE.MeshBasicMaterial({ color: 0xFFF3D0 })); shine.position.set(0.022, 0.028, 0.089);
        look.add(pupil, shine);
        const lidGeo = new THREE.SphereGeometry(0.091, 20, 10, 0, PI * 2, 0, PI * 0.5);
        paint(lidGeo, C, () => ({ plates: 0, glow: 0, dark: 0.18 }));
        const lid = mesh(lidGeo, faceHide), under = mesh(lidGeo, faceHide); under.rotation.x = PI - 0.5;
        g.add(ball, look, lid, under); head.add(g);
        return { look, pupil, wide: PUPILS[species.body.eye || 'slit'][0], lid, under, s };
    });
    const mouthPoint = new THREE.Object3D();
    const seat = new THREE.Object3D(); seat.position.set(0, 2.16, 0.02); on('chest', seat);  // where a rider sits
    mouthPoint.position.set(0, -0.14, 1.15); head.add(mouthPoint);

    // --- wings ---------------------------------------------------------------------------------------------
    const skinMap = membraneTexture(C);
    const membrane = new THREE.MeshStandardMaterial({ map: skinMap, roughness: 0.55, side: THREE.DoubleSide, alphaTest: 0.5, emissive: 0xffffff, emissiveMap: skinMap, emissiveIntensity: 0.16 });
    if (species.body.veil) Object.assign(membrane, { transparent: true, opacity: species.body.veil, alphaTest: 0.2, depthWrite: false });
    membrane.onBeforeCompile = shader => {  // thin skin glows where the low sun is behind it
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            #if NUM_DIR_LIGHTS > 0
            {
                vec3 face = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
                face *= sign(dot(face, vViewPosition));
                float through = max(0.0, -dot(face, directionalLights[0].direction));
                totalEmissiveRadiance += diffuseColor.rgb * directionalLights[0].color * through * 0.85;
            }
            #endif`);
    };
    membrane.extensions = { derivatives: true };
    // wing bones are knuckled and scaled like the legs: thick at the joints, lean between them
    const boneHide = hideMaterial(3.2);
    const profile = [[0, 0], [0.9, 0.02], [1.08, 0.07], [0.8, 0.18], [0.66, 0.4], [0.56, 0.66], [0.55, 0.86], [0.7, 0.95], [0.5, 1], [0, 1.01]];
    const spar = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 10); spar.rotateX(PI / 2);
    const knob = new THREE.SphereGeometry(0.8, 10, 8);
    for (const g of [spar, knob]) {
        const tone = new THREE.Color(C.side).lerp(new THREE.Color(C.back), 0.5), n = g.attributes.position.count;
        g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [tone.r, tone.g, tone.b]).flat(), 3));
    }
    // Points of an open and a folded left wing, from the shoulder: elbow, wrist, four finger tips, and where it meets the flank
    const OPEN = [V(1.15, 0.72, -0.2), V(2.35, 1.2, 0.42), V(4.7, 1.25, -0.35), V(4.05, 0.62, -1.75), V(2.8, 0.18, -2.35), V(1.5, -0.05, -2.3), V(0.22, -0.22, -1.6)];
    const SHUT = [V(0.44, 0.32, -0.7), V(0.6, 0.8, 0.22), V(0.74, 0.36, -2.15), V(0.68, 0.14, -2.05), V(0.58, 0.12, -1.86), V(0.46, -0.02, -1.6), V(0.18, -0.14, -1.2)];
    const wings = [-1, 1].map(s => {
        const g = new THREE.Group(); g.position.set(s * 0.34, 2.06, 0.42); g.userData.loose = true; on('chest', g);
        const geometry = new THREE.BufferGeometry(), verts = new Float32Array(3 * 3 * 320), uvs = new Float32Array(2 * 3 * 320);
        geometry.setAttribute('position', new THREE.BufferAttribute(verts, 3).setUsage(THREE.DynamicDrawUsage));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        const sheet = mesh(geometry, membrane); sheet.frustumCulled = false; g.add(sheet);
        sheet.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: skinMap, alphaTest: 0.5 });
        const limbs = [[-1, 0, 0.19], [0, 1, 0.135], [1, 2, 0.068], [1, 3, 0.058], [1, 4, 0.052], [1, 5, 0.046]].map(([a, b, r]) => { const o = mesh(spar, boneHide); o.userData = { a, b, r }; g.add(o); return o; });
        const knobs = [[0, 0.13], [1, 0.11]].map(([i, r]) => { const o = mesh(knob, boneHide); o.scale.setScalar(r); o.userData = i; g.add(o); return o; });
        const hooks = [[1, 0.34], [0, 0.2], [2, 0.12], [3, 0.12]].map(([i, l]) => { const o = horn(V(0, 0, 0), V(0, l * 0.8, l * 0.35), V(0, l * 0.75, l * 1.05), l * 0.22, claw, 8); o.userData = i; g.add(o); return o; });
        return { g, s, geometry, verts, uvs, mapped: false, limbs, knobs, hooks, pts: OPEN.map(() => V(0, 0, 0)) };
    });
    const origin = V(0, 0, 0), va = V(0, 0, 0), vb = V(0, 0, 0), ctrl = V(0, 0, 0), p0 = V(0, 0, 0), p1 = V(0, 0, 0), p2 = V(0, 0, 0), p3 = V(0, 0, 0);
    // open 0..1, beat -1..1 lifts and lowers
    function poseWing(w, open, beat, billow = 0) {
        w.pts.forEach((q, i) => {
            q.lerpVectors(SHUT[i], OPEN[i], open);
            const reach = Math.min(1.3, q.x / 3.4);
            q.y += Math.sin(beat * 1.2) * reach * 1.9 * (0.3 + open * 0.7);
            q.z += Math.cos(beat * 1.2) * 0.18 * reach;
            q.x *= w.s * species.body.wing; q.y *= species.body.wing; q.z *= species.body.wing * (species.body.chord || 1);
        });
        let n = 0;
        const tri = (a, b, c) => { for (const q of [a, b, c]) { w.verts[n++] = q.x; w.verts[n++] = q.y; w.verts[n++] = q.z; } };
        const [elbow, wrist, f1, f2, f3, f4, flank] = w.pts;
        tri(origin, elbow, wrist);
        // panels between the fingers, with a ragged back edge
        // each panel is cut into rings from the hub outwards, so its middle can fill with air or hang slack
        const skinPoint = (hub, edge, r, u, depth, out) => {
            out.lerpVectors(hub, edge, r);
            out.y += Math.sin(r * PI) * Math.sin(u * PI) * depth + Math.sin(r * 9 + u * 7 + billow * 6) * 0.02 * Math.abs(billow) * r;
            return out;
        };
        const panel = (hub, from, to, sag, ragged) => {
            ctrl.lerpVectors(from, to, 0.5).lerp(hub, sag);
            va.copy(from);
            const depth = (billow * 0.3 - 0.06) * species.body.wing;
            for (let i = 1; i <= 10; i++) {
                const t = i / 10, u = 1 - t;
                vb.set(u * u * from.x + 2 * u * t * ctrl.x + t * t * to.x, u * u * from.y + 2 * u * t * ctrl.y + t * t * to.y, u * u * from.z + 2 * u * t * ctrl.z + t * t * to.z);
                if (i < 10 && i % 2) vb.lerp(hub, ragged * (0.4 + 0.6 * Math.abs(Math.sin(i * 7.3 + from.x))));
                const u0 = (i - 1) / 10;
                for (let k = 0; k < 3; k++) {
                    const r0 = k / 3, r1 = (k + 1) / 3;
                    skinPoint(hub, va, r1, u0, depth, p1); skinPoint(hub, vb, r1, t, depth, p2);
                    if (k) { skinPoint(hub, va, r0, u0, depth, p0); skinPoint(hub, vb, r0, t, depth, p3); tri(p0, p1, p2); tri(p0, p2, p3); }
                    else tri(hub, p1, p2);
                }
                va.copy(vb);
            }
        };
        panel(wrist, f1, f2, 0.34, 0.09); panel(wrist, f2, f3, 0.34, 0.11); panel(wrist, f3, f4, 0.3, 0.1); panel(wrist, f4, flank, 0.2, 0.08);
        panel(elbow, wrist, flank, 0.04, 0.03); tri(origin, elbow, flank);
        while (n < w.verts.length) w.verts[n++] = 0;
        w.geometry.attributes.position.needsUpdate = true;
        w.geometry.computeVertexNormals();
        if (!w.mapped) {  // the picture is laid on the open wing, seen from above
            for (let i = 0; i < w.verts.length / 3; i++) { w.uvs[i * 2] = Math.abs(w.verts[i * 3]) / 6.2; w.uvs[i * 2 + 1] = (w.verts[i * 3 + 2] + 3.2) / 4; }
            w.geometry.attributes.uv.needsUpdate = true; w.mapped = true;
        }
        for (const o of w.limbs) {
            const a = o.userData.a < 0 ? origin : w.pts[o.userData.a], b = w.pts[o.userData.b], len = a.distanceTo(b);
            o.position.copy(a); o.scale.set(o.userData.r, o.userData.r, len);
            o.quaternion.setFromUnitVectors(va.set(0, 0, 1), vb.copy(b).sub(a).normalize());
        }
        for (const o of w.knobs) o.position.copy(w.pts[o.userData]);
        for (const o of w.hooks) o.position.copy(w.pts[o.userData]);
    }
    wings.forEach(w => poseWing(w, 1, 0));

    // --- legs: thigh and shin solved to the ankle, then the foot laid toward the toes ------------------------
    const unbody = new THREE.Quaternion(), qUp = new THREE.Quaternion(), qLow = new THREE.Quaternion();
    const hipAt = V(0, 0, 0), ankle = V(0, 0, 0), knee = V(0, 0, 0), toe = V(0, 0, 0), dir = V(0, 0, 0), pole = V(0, 0, 0), bind = V(0, 0, 0);
    // foot and toeing are where the paw and ankle should be, measured from the ground
    function solve(leg, ankleTo, toeTo) {
        unbody.copy(body.quaternion).invert();
        ankle.copy(ankleTo).sub(body.position).applyQuaternion(unbody);
        toe.copy(toeTo).sub(body.position).applyQuaternion(unbody);
        const [h, k, a, t] = leg.j, L1 = h.distanceTo(k), L2 = k.distanceTo(a);
        hipAt.copy(h);
        dir.copy(ankle).sub(hipAt);
        const d = Math.max(Math.abs(L1 - L2) + 0.01, Math.min(dir.length(), L1 + L2 - 0.002));
        dir.normalize(); ankle.copy(hipAt).addScaledVector(dir, d);
        const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, L1 * L1 - along * along));
        pole.set(leg.s * 0.25, 0, leg.front ? -1 : 1); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
        knee.copy(hipAt).addScaledVector(dir, along).addScaledVector(pole, out);
        qUp.setFromUnitVectors(bind.copy(k).sub(h).normalize(), va.copy(knee).sub(hipAt).normalize());
        leg.up.quaternion.copy(qUp);
        qLow.setFromUnitVectors(bind.copy(a).sub(k).normalize(), va.copy(ankle).sub(knee).normalize().applyQuaternion(unbody.copy(qUp).invert()));
        leg.low.quaternion.copy(qLow);
        unbody.copy(qUp).multiply(qLow).invert();
        leg.foot.quaternion.setFromUnitVectors(bind.copy(t).sub(a).normalize(), va.copy(toe).sub(ankle).normalize().applyQuaternion(unbody));
    }
    const ankleTo = V(0, 0, 0), toeTo = V(0, 0, 0);

    // --- animation -----------------------------------------------------------------------------------------
    // Every value eases toward what the behaviour asks for, so changing pose never snaps
    const now = { sit: 0, lie: 0, neck: 0, headX: 0, headY: 0, headZ: 0, wing: 0, jaw: 0, lid: 0, ear: 0, lift: 0, crouch: 0, tail: 1, pitch: 0, smile: 0 };
    let gait = 0, beat = 0, blink = 2, lastBeat = 0, power = 0, billow = 0, impact = 0, aloft = 0;
    const headWorld = V(0, 0, 0), local = V(0, 0, 0);

    // view: { act, t, mood, speed, turn, look: {x,y,z}|null, calm }
    function animate(view, dt, time) {
        const { act, t, mood, calm } = view, moving = view.speed > 0.25, running = view.speed > 4.5;
        const want = { sit: 0, lie: 0, neck: 0, headX: 0, headY: 0, headZ: 0, wing: 0.1, jaw: 0.04, lid: 0.12, ear: 0, lift: 0, crouch: 0, tail: 1, pitch: 0, smile: 0 };
        let beating = 0, shake = 0;
        if (view.look) {
            head.getWorldPosition(headWorld);
            local.copy(view.look).sub(headWorld);
            const yaw = Math.atan2(local.x, local.z) - root.rotation.y;
            const turned = Math.atan2(Math.sin(yaw), Math.cos(yaw));
            if (Math.abs(turned) < 2.2) { want.headY = Math.max(-1.1, Math.min(1.1, turned)); want.headX = Math.max(-0.5, Math.min(0.6, -Math.atan2(local.y, Math.hypot(local.x, local.z)))); }
        }
        if (mood === 'curious') want.headZ = Math.sin(time * 0.9) * 0.2;
        if (mood === 'excited') { want.ear = 0.45; want.tail = 2.2; want.wing = 0.3; want.lid = 0; }
        if (mood === 'startled') { want.ear = 0.8; want.neck = -0.3; want.crouch = 0.25; want.wing = 0.55; want.lid = 0; want.jaw = 0.25; }
        if (mood === 'sleepy') { want.lid = 0.6; want.ear = -0.4; want.tail = 0.3; }
        if (mood === 'happy') { want.tail = 1.7; want.ear = 0.15; }
        if (moving) { want.wing = running ? 0.6 : 0.1; if (running) { want.pitch = 0.07; beating = 5.5; want.neck = 0.35; } }

        if (act === 'hide') { want.crouch = 0.5; want.neck = 0.45; want.lid = 0; want.tail = 0.2; }
        else if (act === 'peek') { want.crouch = 0.3; want.headZ = 0.25 * Math.sin(time * 0.7); want.tail = 0.4; }
        else if (act === 'approach') { want.neck = 0.45; want.crouch = 0.14; }
        else if (act === 'sit') { want.sit = 1; }
        else if (act === 'breathe') { want.neck = 0.35; want.headX = -0.05; want.jaw = 0.75; want.wing = 0.6; want.tail = 2; }
        else if (act === 'gust') { want.wing = 1; beating = 10; want.neck = -0.2; want.headX = -0.15; want.pitch = -0.14; want.tail = 2.4; want.jaw = 0.2; }
        else if (act === 'guard') { want.sit = 0.8; want.neck = 0.7; want.headX += 0.1; want.tail = 0.6; want.jaw = t % 4 < 0.7 ? 0.5 : 0.04; }
        else if (act === 'curl') { want.lie = 1; want.neck = 1.5; want.smile = 1; want.headZ = 0.15; want.tail = 0.5; want.ear = -0.4; want.wing = 0.04; }
        else if (act === 'greet') { const roar = t > 0.25 && t < 1.3; want.wing = 1; beating = 4.5; want.lift = Math.abs(Math.sin(t * 5)) * 0.22 * Math.max(0, 1 - t / 2); want.jaw = roar ? 0.8 : 0.1; want.neck = roar ? -0.25 : 0.1; want.headX = roar ? -0.35 : want.headX; want.tail = 2.4; want.ear = 0.6; }
        else if (act === 'pet') { want.sit = 0.8; want.smile = 1; want.neck = 0.75; want.headX = 0.15; want.headZ = Math.sin(t * 2.2) * 0.22; want.wing = 0.1; want.tail = 2; want.ear = -0.45; }
        else if (act === 'eat') { want.neck = t < 1 ? 1.15 : 0.3; want.headX = t < 1 ? 0.25 : -0.3; want.jaw = t < 0.9 ? 0.6 : Math.abs(Math.sin(t * 10)) * 0.3; want.smile = t > 1.6 ? 1 : 0; want.tail = 1.8; }
        else if (act === 'celebrate') { const up = Math.sin(Math.min(1, t / 2) * PI); want.wing = 1; beating = 7; want.lift = up * 0.9; want.neck = -0.4; want.headX = -0.45; want.jaw = t > 0.7 && t < 1.6 ? 0.8 : 0.1; want.tail = 2.6; want.ear = 0.6; }
        else if (act === 'sniff') { want.neck = 0.95; want.headX = 0.05 + Math.sin(t * 9) * 0.05; want.headY += Math.sin(t * 2.2) * 0.3; }
        else if (act === 'look') { want.neck = -0.2; want.headY = Math.sin(t * 1.5) * 1.05; want.headX = -0.1; }
        else if (act === 'scratch') { want.sit = 0.75; want.headZ = -0.5; want.headY = -0.5; want.headX = 0.2; want.lid = 0.8; shake = 1; }
        else if (act === 'stretch') { const s = Math.sin(Math.min(1, t / 3) * PI); want.wing = s; want.crouch = s * 0.4; want.pitch = s * 0.2; want.neck = -s * 0.45; want.jaw = s * 0.85; want.lid = s; }
        else if (act === 'swish') { want.tail = 3; want.sit = 0.4; }
        else if (act === 'pounce') { want.lift = Math.sin(Math.min(1, t / 0.9) * PI) * 1.1; want.wing = 0.9; beating = 7; want.jaw = 0.4; want.pitch = t < 0.45 ? -0.18 : 0.22; }
        else if (act === 'startle') { want.lift = t < 0.4 ? Math.sin(t / 0.4 * PI) * 0.4 : 0; want.jaw = t < 0.8 ? 0.5 : 0.05; beating = t < 1 ? 8 : 0; }
        else if (act === 'fetch') { want.jaw = 0.24; want.headX = -0.1; }
        else if (act === 'sleep') { want.lie = 1; want.neck = 1.95; want.headY = 0.75; want.headX = -0.4; want.headZ = 0.2; want.lid = 1; want.jaw = 0; want.wing = 0.02; want.tail = 0.15; want.ear = -0.6; }
        const fly = view.fly;
        if (fly) {
            Object.assign(want, { sit: 0, lie: 0, lift: 0, crouch: 0, wing: 1, neck: 0.55, headX: -0.25, headY: -view.turn * 0.1, headZ: 0, jaw: 0.04, tail: 0.5, ear: 0.2, pitch: 0 });
            beating = fly.flap ? 8 : 0;
        }
        if (calm) { want.lift *= 0.3; want.tail = Math.min(1, want.tail); if (beating) beating *= 0.6; }

        const k = 1 - Math.exp(-dt * 6);
        for (const key in want) now[key] += (want[key] - now[key]) * k;

        gait += dt * (moving ? 0.5 + view.speed * 0.2 : 0);
        lastBeat = beat;
        beat += dt * (beating || 1.1);
        // a hard, quick stroke down and a slower, half-folded lift: `stroke` is above zero while the wing rises
        power += ((beating ? 1 : 0) - power) * (1 - Math.exp(-dt * 5));
        const phase = beat + 0.45 * Math.sin(beat), stroke = Math.cos(phase) * power;
        const flap = Math.sin(phase) * 0.72 * power + (1 - power) * (Math.sin(time * 1.3) * 0.05 - 0.02);
        // the skin trails the bones: full on the way down, slack and rippling on the way up, taut in a glide
        const full = -stroke + (fly && !beating ? 0.55 : 0) + Math.sin(time * 11) * (fly ? Math.min(0.12, view.speed * 0.006) : 0);
        billow += (full - billow) * (1 - Math.exp(-dt * 14));
        const open = Math.max(0, Math.min(1, now.wing)), lean = fly ? Math.max(-1, Math.min(1, view.turn)) : 0;
        wings.forEach(w => poseWing(w, open * (1 - Math.max(0, stroke) * 0.3) * (1 - Math.max(0, lean * w.s) * 0.16), flap + lean * w.s * 0.14, billow));
        // coming down hard, the legs and neck take the weight
        if (fly) aloft = Math.min(1, aloft + dt); else { if (aloft > 0.6) impact = 1; aloft = 0; }
        impact = Math.max(0, impact - dt * 1.8);
        const thud = Math.sin(impact * PI) * impact * (calm ? 0.3 : 1);

        const breath = Math.sin(time * (act === 'sleep' ? 1.1 : 1.9));
        const bob = moving ? Math.abs(Math.sin(gait * PI * 2)) * (running ? 0.16 : 0.06) : breath * 0.012;
        const drop = now.lie * 0.92 + now.crouch * 0.45 + thud * 0.55;
        body.position.y = now.lift + bob - drop - now.sit * 0.14 - Math.sin(phase - 0.7) * 0.13 * power * (fly ? 1 : 0.3);  // each stroke heaves it up
        body.rotation.x = -now.sit * 0.26 + now.pitch + stroke * (fly ? 0.035 : 0);
        body.rotation.z = Math.max(-0.12, Math.min(0.12, -view.turn * 0.035)) * Math.min(1, view.speed / 3);
        body.position.z = -now.sit * 0.2;
        bones.chest.scale.setScalar(1 + breath * (act === 'sleep' ? 0.024 : 0.011));

        // neck: bends down and forward with `neck`, and turns toward what it looks at
        const curve = [0.36, 0.3, 0.1], sway = Math.sin(time * 0.8) * 0.03;
        ['neck1', 'neck2', 'neck3'].forEach((n, i) => {
            bones[n].rotation.x = now.neck * curve[i] + now.sit * 0.07 + thud * 0.2 - stroke * (fly ? 0.04 : 0);
            bones[n].rotation.y = now.headY * 0.24 + sway * (1 - now.lie);
        });
        head.rotation.set(0.1 + now.headX - now.neck * 0.45 + now.sit * 0.1 - now.pitch, now.headY * 0.34, now.headZ);
        // tail: a travelling wave, curled round the body when asleep
        ['tail1', 'tail2', 'tail3', 'tail4'].forEach((n, i) => {
            const b = bones[n], speed = calm ? 0.5 : 1;
            b.rotation.y = Math.sin(time * (1.1 + now.tail * 0.9) * speed - i * 0.8) * 0.11 * now.tail - view.turn * 0.04 + now.lie * 0.62;
            b.rotation.x = (i === 0 ? now.sit * 0.5 - now.lie * 0.06 : now.sit * -0.05) + (i > 1 ? -0.07 - now.sit * 0.07 : 0) + Math.sin(time * 1.5 - i) * 0.025 + Math.sin(phase - 1 - i * 0.7) * 0.075 * power;
        });

        blink -= dt;
        if (blink < -0.16) blink = 3 + Math.random() * 4.5;
        // contentment half closes the eyes
        const lid = Math.max(now.lid, now.smile * 0.8, blink < 0 ? 1 : 0);
        eyes.forEach(e => {
            e.lid.rotation.x = -0.6 + Math.min(1, lid) * 1.95;
            e.lid.rotation.z = e.s * (mood === 'startled' ? -0.2 : 0.3) * (1 - lid);
            e.under.rotation.x = PI - 0.45 - Math.min(1, lid) * 0.5;
            e.look.rotation.y = Math.max(-0.25, Math.min(0.25, now.headY * 0.3)) + Math.sin(Math.floor(time * 0.7) * 7.3) * 0.09;  // it glances about
            // the pupil opens wide when something catches its interest, and narrows when it is content
            e.pupil.scale.x = e.wide * (1 + (mood === 'curious' || mood === 'excited' || mood === 'startled' ? 0.9 : mood === 'happy' ? -0.25 : 0) );
        });
        ears.forEach(e => { e.g.rotation.y = e.s * (now.ear * 0.55 + Math.sin(time * 2.3 + e.s) * 0.03); e.g.scale.setScalar(1 + now.ear * 0.18); });
        jaw.rotation.x = now.jaw * 0.68;
        throat.material.emissiveIntensity = 0.5 + now.jaw * 1.4;

        // legs: walk in turn, spread when lying, fold the back ones when sitting
        const stride = Math.min(1, view.speed * 0.2);
        for (const leg of legs) {
            const u = (gait + leg.phase + (leg.front ? 0 : 0.25)) % 1;
            const swing = moving ? (u < 0.5 ? -1 + u * 4 : 3 - u * 4) : 0, up = moving && u < 0.5 ? Math.sin(u * 2 * PI) * (running ? 0.34 : 0.18) : 0;
            const [, , a, toes] = leg.j, spread = 1 + now.lie * 0.22, forward = swing * stride * 0.5 + (leg.front ? now.lie * 0.55 : now.sit * 0.42 + now.lie * 0.45), air = Math.max(0, now.lift - 0.05);
            ankleTo.set(a.x * spread, a.y + up + air - now.lie * 0.2 - (leg.front ? 0 : now.sit * 0.22), a.z + forward);
            toeTo.set(toes.x * spread, toes.y + up * 0.55 + air * 0.8, toes.z + forward);
            if (fly) { ankleTo.set(a.x * 0.85, a.y + (leg.front ? 0.75 : 0.45), a.z - (leg.front ? 0.35 : 0.75)); toeTo.set(toes.x * 0.85, toes.y + (leg.front ? 0.7 : 0.35), toes.z - (leg.front ? 0.75 : 1.15)); }
            if (shake && !leg.front && leg.s < 0) { ankleTo.set(-0.95, 1.2 + Math.sin(t * 26) * 0.13, -0.15); toeTo.set(-0.8, 1.45 + Math.sin(t * 26) * 0.15, 0.2); }
            solve(leg, ankleTo, toeTo);
        }
        // true on the frame a wing comes down, for its sound
        return !!beating && now.wing > 0.4 && Math.floor((beat - PI * 1.5) / (PI * 2)) !== Math.floor((lastBeat - PI * 1.5) / (PI * 2));
    }

    fuse(root, new Set(eyes.flatMap(e => [e.lid, e.under])));

    return { root, animate, mouth: mouthPoint, head, seat };
}
