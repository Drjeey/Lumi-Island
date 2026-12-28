// The Coral Kingdom, drawn: gardens of coral, the shell village and its Heart, and the animals from life.js.
import { floorAt, random, noise, rocks, rockSkin, shells, LAGOON_ROCKS, LAGOON_SHELLS, KINGDOM, inKingdom, HEART, GARDEN, GATE, TUNNEL, ROOM, HOUSES, PALE, CHEST, VAULT, CHIMES, PEOPLE, DIGS, BABIES, STANDS } from './world.js';
import { sea, moving } from './sea.js';
import { mat, C, join, at, scatter, living, CORAL_COLORS, SWAY, KELP } from './scenery.js';
import { GROW, anemone, coarse, grassTuft, kelpStrand } from './flora.js';
import { beast, BRAIN, PLANT } from './surface.js';
import { TURTLES, JELLIES, MANTAS, jellyAt, mantaAt, whaleAt } from './life.js';

const THREE = window.THREE, PI = Math.PI, W = 0xffffff, SOFT = 0xE4DCEC;
const V = (material = {}) => mat(W, 0.8, { vertexColors: true, ...material });

// Pale coral: each patch is x, z, reach, and how far its colour has come back from the middle
const uPale = { value: PALE.map(p => new THREE.Vector4(p.x, p.z, p.r, 0)) };
function waking(material, key) {
    const before = material.onBeforeCompile, wasKey = material.customProgramCacheKey();
    material.onBeforeCompile = shader => {
        before(shader);
        shader.uniforms.uPale = uPale;
        shader.vertexShader = `uniform vec4 uPale[${PALE.length}];\n` + shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
            for (int i = 0; i < ${PALE.length}; i++) {
                float d = distance(position.xz, uPale[i].xy), in_ = 1.0 - smoothstep(uPale[i].z * 0.82, uPale[i].z, d), w = uPale[i].w;
                float still_ = in_ * smoothstep(w - 1.4, w, d + 0.001) * step(w, uPale[i].z + 1.5);
                vColor.xyz = mix(vColor.xyz, vec3(0.7, 0.72, 0.7) + dot(vColor.xyz, vec3(0.12)), still_ * 0.94);
                vColor.xyz += vec3(0.9, 0.8, 0.5) * in_ * step(0.01, w) * exp(-pow((d - w) * 1.1, 2.0)) * step(w, uPale[i].z + 1.0);
            }`);
    };
    material.customProgramCacheKey = () => wasKey + key;
    return material;
}

const ANEMONES = [];  // where they stand, for the clownfish
// --- shared shapes ----------------------------------------------------------------------------------------
const cone = (a, b, h, n = 6) => { const g = new THREE.CylinderGeometry(a, b, h, n, 1, true); g.translate(0, h / 2, 0); return g; };
const BRIGHT = [...CORAL_COLORS, 0xFF7A59, 0x4FA8FF, 0xC45BFF, 0xFFB03D, 0x5BE08C];

// Where Lumi, the houses and the ways through need room
const free = (list, r) => list.map(p => ({ x: p.x, z: p.z, free: r })), KEPT = [{ x: VAULT.x, z: VAULT.z, free: VAULT.r + 1.4 }, ...free(CHIMES, 2.6), ...free(Object.values(PEOPLE), 2.4), ...free(Object.values(DIGS), 2), ...free(BABIES, 1)];
function taken(x, z, room = 0) {
    if (Math.abs(x) < 3 + room && z > GATE.z - 3 && z < HEART.z) return true;
    if (KEPT.some(p => Math.hypot(p.x - x, p.z - z) < p.free + room)) return true;
    if (Math.hypot(x - HEART.x, z - HEART.z) < 8 + room || HOUSES.some(h => Math.hypot(h.x - x, h.z - z) < h.r + 1.2 + room)) return true;
    if (TUNNEL.some(t => Math.hypot(t.x - x, t.z - z) < 3.2 + room) || Math.hypot(x - ROOM.x, z - ROOM.z) < ROOM.r + 0.6) return true;
    const out = (x - ROOM.x) * Math.sin(ROOM.door) + (z - ROOM.z) * Math.cos(ROOM.door), side = Math.abs((x - ROOM.x) * Math.cos(ROOM.door) - (z - ROOM.z) * Math.sin(ROOM.door));
    return out > 0 && out < ROOM.r + 6 && side < 2.6 || Math.hypot(x - GARDEN.x, z - GARDEN.z) < 5.5 || shells.some((s, i) => i >= LAGOON_SHELLS && Math.hypot(s.x - x, s.z - z) < 1.3);
}

function gardens(add) {
    const r = random(97), kinds = GROW, names = Object.keys(kinds), spots = Object.fromEntries(names.map(k => [k, []]));
    const put = (kind, x, y, z, s, rx = 0, rz = 0, c = null) => spots[kind].push({ x, y, z, turn: r() * 6.28, s, rx, rz, color: (c === null ? C(BRIGHT[Math.floor(r() * BRIGHT.length)]) : C(c)).offsetHSL(0, 0.04, (r() - 0.5) * 0.1) });
    const beds = [...PALE.map(p => ({ ...p, n: 24, wide: p.r * 0.88 })), ...Array.from({ length: 22 }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * 0.92; return { x: KINGDOM.x + Math.cos(a) * d * KINGDOM.rx, z: KINGDOM.z + Math.sin(a) * d * KINGDOM.rz, n: 12, wide: 5 }; })];
    for (const b of beds) {
        const mix = [0, 1, 2, 3].map(() => names[Math.floor(r() * (names.length - 1))]);  // a bed has a few kinds of its own
        for (let i = 0; i < b.n; i++) {
            const a = r() * 6.28, d = Math.sqrt(r()) * b.wide, x = b.x + Math.cos(a) * d, z = b.z + Math.sin(a) * d;
            if (taken(x, z) || inKingdom(x, z) > 1.02) continue;
            put(mix[Math.floor(r() * 4)], x, floorAt(x, z) - 0.06, z, 0.75 + r() * r() * 1.7, (r() - 0.5) * 0.25, (r() - 0.5) * 0.25);
        }
    }
    // Growing on the stone itself: on top, and leaning out from the sides
    for (const k of rocks.slice(LAGOON_ROCKS).filter(q => q.z > -70)) for (let i = 0; i < (k.rx > 2 ? 4 : 1); i++) {
        const a = r() * 6.28, up = 0.45 + r() * 0.5, flat = Math.sqrt(1 - up * up), dx = Math.cos(a) * flat, dz = Math.sin(a) * flat, d = rockSkin(dx, up, dz, k.seed) * 0.97;
        const x = k.x + dx * d * k.rx, y = k.y + up * d * k.ry, z = k.z + dz * d * k.rz;
        if (y < floorAt(x, z) + 0.2 || Math.hypot(x - ROOM.x, z - ROOM.z) < 1.8) continue;
        put(['antler', 'rose', 'shelf', 'fan', 'branch', 'plume'][Math.floor(r() * 6)], x, y - 0.05, z, 0.5 + r() * 0.6, dz * 0.8, -dx * 0.8);
    }
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.95, x = KINGDOM.x + Math.cos(a) * d * KINGDOM.rx, z = KINGDOM.z + Math.sin(a) * d * KINGDOM.rz; put('star', x, floorAt(x, z), z, 0.8 + r() * 0.6, 0, 0, [0xFF8A4D, 0xFF5C7A, 0xFFC94D][i % 3]); }
    const set = k => [kinds[k](), spots[k], coarse(kinds[k])()];
    const wake = (more, kind) => waking(living({ side: THREE.DoubleSide, ...more }, kind), 'wake');
    scatter([set('brain')], wake({ side: THREE.FrontSide }, BRAIN), { shadow: true }).forEach(add);
    scatter(['table', 'shelf', 'pillar', 'branch', 'tubes', 'antler', 'finger', 'mushroom', 'rose', 'vase', 'star'].map(set), wake(), { shadow: true }).forEach(add);
    scatter([set('fan'), set('plume')], waking(moving(living({ side: THREE.DoubleSide }), 'fan', SWAY.replace(/AMOUNT/g, '0.06'), '', true), 'wake'), { sways: true }).forEach(add);

    // Soft plants: ribbons in every colour, anemones, and the curtain of kelp that hides the round room
    const tuft = grassTuft(0xB4C4B8, 0xFFFFFF, 0.13, 6);
    const plants = [], arms = [], curtain = [];
    for (let i = 0; i < 6000 && plants.length < 420; i++) { const x = KINGDOM.x + (r() - 0.5) * 92, z = KINGDOM.z + (r() - 0.5) * 66, n = noise(x * 0.12, z * 0.12, 15); if (n < 0.54 || inKingdom(x, z) > 0.98 || taken(x, z, -0.8)) continue; plants.push({ x, y: floorAt(x, z) - 0.04, z, turn: r() * 6.28, s: 0.7 + r() * 0.9, color: C(n > 0.7 ? 0xE573B8 : n > 0.62 ? 0x9CD85A : 0x46C08A) }); }
    scatter([[tuft, plants, coarse(() => grassTuft(0xB4C4B8, 0xFFFFFF, 0.13, 6))()]], waking(moving(living({ side: THREE.DoubleSide }, PLANT), 'grass', SWAY.replace(/AMOUNT/g, '0.2'), '', true), 'wake'), { sways: true }).forEach(add);

    for (let i = 0; i < 30; i++) { const inside = i < 12, a = inside ? i / 12 * 6.28 : r() * 6.28, d = inside ? 5 + (i % 2) * 1.1 : 0, bed = beds[i % beds.length], x = inside ? GARDEN.x + Math.cos(a) * d : bed.x + (r() - 0.5) * 8, z = inside ? GARDEN.z + Math.sin(a) * d : bed.z + (r() - 0.5) * 8; if (!inside && (taken(x, z) || inKingdom(x, z) > 1)) continue; arms.push({ x, y: floorAt(x, z), z, turn: r() * 6, s: 0.9 + r() * 0.8, color: C([0xFF8FB8, 0xFFB56B, 0xA98BFF, 0x7FE8C8][i % 4]) }); }
    ANEMONES.push(...arms);
    scatter([[anemone(), arms, coarse(anemone)()]], waking(moving(living({}, PLANT), 'anemone', 'float bend = max(0.0, position.y - 0.2); transformed.x += sin(uTime * 1.5 + p.x + position.z * 5.0) * bend * 0.3; transformed.z += cos(uTime * 1.2 + p.z + position.x * 5.0) * bend * 0.3;', '', true), 'wake'), { sways: true }).forEach(add);

    for (let i = 0; i < 34; i++) { const side = (r() - 0.5) * 8.4, out = ROOM.r + 0.8 + r() * 2.2, x = ROOM.x + Math.sin(ROOM.door) * out + Math.cos(ROOM.door) * side, z = ROOM.z + Math.cos(ROOM.door) * out - Math.sin(ROOM.door) * side; curtain.push({ x, y: floorAt(x, z) - 0.1, z, turn: r() * 6.28, s: 3.4 + r() * 2.4, w: 0.24 }); }
    scatter([[kelpStrand(83, 21), curtain]], moving(living({ side: THREE.DoubleSide }, PLANT), 'kelp', KELP, '', true), { sways: true }).forEach(m => { m.userData.whole = 0; add(m); });

    // The light in the round room is its crystals
    const gems = [], gem = join([[new THREE.CylinderGeometry(0.02, 0.17, 1, 6), 0x9DF6FF, at(0, 0.5, 0)], [new THREE.CylinderGeometry(0.01, 0.11, 0.6, 6), 0xFFB6E6, at(0.17, 0.27, 0.05, 0, 0, -0.45)], [new THREE.CylinderGeometry(0.01, 0.09, 0.45, 6), 0xC9B6FF, at(-0.13, 0.2, -0.06, 0.2, 0, 0.5)]]);
    for (let i = 0; i < 30; i++) { const a = ROOM.door + 0.75 + r() * 4.8, d = ROOM.r - 2.1 - r() * 0.7, x = ROOM.x + Math.sin(a) * d, z = ROOM.z + Math.cos(a) * d; if (Math.hypot(x - CHEST.x, z - CHEST.z) > 1.3) gems.push({ x, y: floorAt(x, z) - 0.05, z, turn: r() * 6, s: 0.6 + r() * 1.1, rx: Math.cos(a) * -0.35, rz: Math.sin(a) * 0.35 }); }
    scatter([[gem, gems]], mat(W, 0.2, { vertexColors: true, emissive: 0x3A6FB8, emissiveIntensity: 0.6, flatShading: true })).forEach(m => { m.userData.whole = 0; add(m); });
}

function village(add) {
    const wall = [], glow = [], r = random(23), tones = [[0xFFC9B0, 0xFF9E8A], [0xFFE2A8, 0xF7B45C], [0xD9C8FF, 0xA98BF0]];
    HOUSES.forEach((h, i) => {
        const m = at(h.x, h.y - 0.15, h.z, 0, h.turn, 0, h.r), [light, dark] = tones[i % 3], push = (list, g, c, k) => list.push([g, c, m.clone().multiply(k)]);
        // A snail shell: turns that shrink as they climb, then a doorway, round windows and a chimney of coral
        for (let k = 0; k < 13; k++) { const a = k * 0.62, s = 0.74 * 0.86 ** k; push(wall, new THREE.SphereGeometry(1, 16, 11), k % 2 ? light : dark, at(Math.cos(a) * s * 0.42 * (k ? 1 : 0), 0.62 + (1 - 0.86 ** k) * 1.55, Math.sin(a) * s * 0.42 * (k ? 1 : 0), 0, 0, 0, k ? s * 1.02 : 1.02, k ? s * 0.62 : 0.86, k ? s * 1.02 : 1.02)); }
        push(wall, new THREE.TorusGeometry(0.4, 0.09, 7, 18), 0xFFF4E2, at(0, 0.42, 0.93, 0.05));
        push(wall, new THREE.CylinderGeometry(0.44, 0.52, 0.1, 14), 0xFFF0D8, at(0, 0.1, 1.1));
        push(glow, new THREE.CircleGeometry(0.38, 18), 0xFFC45A, at(0, 0.42, 0.945, 0.05));
        for (const s of [-1, 1]) { push(glow, new THREE.SphereGeometry(0.15, 10, 7), 0xFFE08A, at(s * 0.68, 0.86, 0.6)); push(wall, new THREE.TorusGeometry(0.16, 0.045, 6, 14), 0xFFF4E2, at(s * 0.7, 0.87, 0.62, 0, s * 0.85, 0)); }
        push(wall, cone(0.13, 0.17, 0.6, 9), 0xFF7F9E, at(-0.6, 1.1, -0.35, 0, 0, 0.25));
    });
    // Stepping stones from the gate to the square and round the Heart, with a lantern here and there
    for (let i = 0; i < 26; i++) { const z = GATE.z + 1 + i * 0.86, x = Math.sin(i * 0.7) * 0.7; wall.push([new THREE.CylinderGeometry(0.5 + r() * 0.2, 0.62, 0.16, 9), [0xF7EBDD, 0xE9D5CC, 0xFFE9D0][i % 3], at(x, floorAt(x, z) + 0.02, z, 0, r() * 3, 0)]); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, x = HEART.x + Math.cos(a) * 5.2, z = HEART.z + Math.sin(a) * 5.2; wall.push([new THREE.CylinderGeometry(0.52, 0.6, 0.16, 9), [0xF7EBDD, 0xE9D5CC, 0xFFE9D0][i % 3], at(x, floorAt(x, z) + 0.02, z, 0, a, 0)]); }
    for (const [x, z] of [[-2.8, 65], [2.8, 69], [-2.8, 73], [2.8, 77], [-7, 84], [7, 84], [-6.5, 93], [6.5, 93], [14, 79], [20, 79]]) {
        const y = floorAt(x, z);
        wall.push([new THREE.CylinderGeometry(0.06, 0.1, 1.5, 7), 0xF2C9A8, at(x, y + 0.7, z)], [new THREE.TorusGeometry(0.22, 0.05, 6, 14, PI * 1.3), 0xF2C9A8, at(x, y + 1.55, z, 0, 0, 0.4)]);
        glow.push([new THREE.SphereGeometry(0.17, 12, 9), 0xFFF0A6, at(x, y + 1.5, z)]);
    }
    const a = new THREE.Mesh(join(wall), V()), b = new THREE.Mesh(join(glow), new THREE.MeshBasicMaterial({ vertexColors: true }));
    a.castShadow = a.receiveShadow = true;
    add(a); add(b);
    return b;
}

// The Heart: one old coral tree in the middle of the square. It brightens as the pale patches wake
function heartTree(add) {
    const parts = [], tips = [], r = random(61), base = floorAt(HEART.x, HEART.z) - 0.2;
    (function grow(m, h, w, left) {
        parts.push([cone(w * 0.72, w, h, 8), left > 2 ? 0xF58BA8 : 0xFFA9B8, m]);
        const end = m.clone().multiply(at(0, h * 0.96, 0));
        if (!left) { tips.push([new THREE.SphereGeometry(0.15 + r() * 0.08, 8, 6), [0xFFE08A, 0xFFB0D0, 0x9FF0FF][Math.floor(r() * 3)], end]); return; }
        parts.push([new THREE.SphereGeometry(w * 0.73, 7, 5), 0xFFA9B8, end]);
        const n = left > 2 ? 4 : 3, off = r() * 6;
        for (let i = 0; i < n; i++) { const a = off + i / n * PI * 2, lean = 0.5 + r() * 0.35; grow(end.clone().multiply(at(0, 0, 0, 0, a, 0)).multiply(at(0, 0, 0, lean, 0, 0)), h * (0.66 + r() * 0.12), w * 0.62, left - 1); }
    })(at(HEART.x, base, HEART.z), 1.75, 0.55, 3);
    const tree = new THREE.Mesh(join(parts), V({ emissive: 0xFF5F8F, emissiveIntensity: 0 })), lights = new THREE.Mesh(join(tips), V({ emissive: 0xFFB070, emissiveIntensity: 0.05 }));
    tree.castShadow = tree.receiveShadow = true;
    add(tree); add(lights);
    return { tree, lights };
}

// --- animals ------------------------------------------------------------------------------------------------------
const flat = points => { const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 6 }); g.rotateX(PI / 2); return g; };
export function turtleMesh(size) {
    const shell = new THREE.SphereGeometry(1, 22, 9, 0, PI * 2, 0, PI / 2), p = shell.attributes.position, parts = [];
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setXYZ(i, p.getX(i) * 0.86 * (1 - Math.max(0, -z) * 0.22), p.getY(i) * 0.48, z * 1.08); }
    shell.computeVertexNormals();
    parts.push([shell, 0x9A6A3E, null], [new THREE.SphereGeometry(0.93, 18, 8), 0xF6DFA6, at(0, 0, 0, 0, 0, 0, 0.86, 0.2, 1.08)], [new THREE.TorusGeometry(0.93, 0.085, 6, 26), 0x7E5230, at(0, 0.01, 0, PI / 2, 0, 0, 0.88, 1.1, 1)]);
    // plates on the back
    for (const [x, z, s] of [[0, 0, 0.3], [0, 0.52, 0.24], [0, -0.52, 0.23], [0.42, 0.27, 0.2], [-0.42, 0.27, 0.2], [0.42, -0.25, 0.2], [-0.42, -0.25, 0.2]]) { const up = Math.sqrt(Math.max(0, 1 - (x / 0.86) ** 2 - (z / 1.08) ** 2)); parts.push([new THREE.CylinderGeometry(s * 0.82, s, 0.05, 6), 0xC99654, at(x, up * 0.48 + 0.012, z, z * 0.42, 0, -x * 0.62)]); }
    const skin = 0x7DBE8A, head = [[new THREE.SphereGeometry(0.3, 16, 12), skin, at(0, 0.1, 0.32, 0, 0, 0, 0.92, 0.9, 1.1)], [new THREE.CylinderGeometry(0.17, 0.22, 0.4, 10), skin, at(0, 0.02, 0.02, PI / 2 - 0.2)]];
    for (const s of [-1, 1]) head.push([new THREE.SphereGeometry(0.085, 10, 8), 0x1C1C1E, at(s * 0.215, 0.17, 0.47, 0, 0, 0, 0.7, 1.1, 1)], [new THREE.SphereGeometry(0.028, 6, 5), 0xFFFFFF, at(s * 0.262, 0.215, 0.515)], [new THREE.SphereGeometry(0.06, 7, 5), 0xFF9FA8, at(s * 0.22, 0.02, 0.5, 0, 0, 0, 0.5, 0.7, 1)]);
    const V1 = beast(V(), 1), V2 = beast(V({ side: THREE.DoubleSide }), 2), root = new THREE.Group(), body = new THREE.Mesh(join(parts), V1), face = new THREE.Mesh(join(head), V2);
    face.position.z = 1.0; root.add(body, face);
    const front = flat([[0, 0.2], [0.55, 0.16], [1.05, -0.22], [1.22, -0.62], [0.95, -0.52], [0.5, -0.24], [0, -0.2]]), back = flat([[0, 0.14], [0.4, 0.05], [0.56, -0.3], [0.3, -0.32], [0, -0.14]]);
    const fin = (g, x, z, s) => { const o = new THREE.Group(), m = new THREE.Mesh(join([[g, skin, at(0, 0, 0, 0, 0, 0, s, 1, 1)]]), V2); o.position.set(x, 0, z); o.add(m); root.add(o); return o; };
    const fins = [fin(front, 0.68, 0.55, 1), fin(front, -0.68, 0.55, -1), fin(back, 0.5, -0.78, 1), fin(back, -0.5, -0.78, -1)];
    root.rotation.order = 'YXZ'; root.scale.setScalar(size);
    root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { root, face, fins };
}
function neighbourMesh(i) {
    const c = [0xFF9A7A, 0x7FC8FF, 0xFFD36A, 0xB79BFF, 0x8FE0A8, 0xFF9FC8][i], parts = [[new THREE.SphereGeometry(0.34, 16, 12), c, at(0, 0.34, 0, 0, 0, 0, 1, 0.92, 0.95)]];
    for (const s of [-1, 1]) parts.push([cone(0.03, 0.04, 0.26, 6), c, at(s * 0.13, 0.6, 0.1, 0.15, 0, -s * 0.15)], [new THREE.SphereGeometry(0.095, 10, 8), 0xFFFFFF, at(s * 0.17, 0.88, 0.14)], [new THREE.SphereGeometry(0.055, 8, 6), 0x1C1C1E, at(s * 0.175, 0.88, 0.205)], [new THREE.SphereGeometry(0.05, 6, 5), 0xFF8FA3, at(s * 0.2, 0.36, 0.27, 0, 0, 0, 1, 0.7, 0.5)], [new THREE.SphereGeometry(0.075, 7, 5), c, at(s * 0.2, 0.05, 0.12, 0, 0, 0, 1, 0.7, 1.3)]);
    parts.push([new THREE.TorusGeometry(0.055, 0.014, 5, 10, PI), 0x3A2030, at(0, 0.36, 0.325, 0, 0, PI)]);
    for (let k = 0; k < 5; k++) { const s = 0.23 * 0.74 ** k; parts.push([new THREE.SphereGeometry(s, 10, 7), k % 2 ? 0xFFF4E2 : 0xE8A07A, at(0, 0.5 + k * 0.085, -0.26 - k * 0.05, -0.4, 0, 0, 1.05, 0.7, 1.05)]); }
    const root = new THREE.Group(), body = new THREE.Mesh(join(parts), V()), arms = [-1, 1].map(s => { const o = new THREE.Group(), m = new THREE.Mesh(join([[cone(0.045, 0.05, 0.2, 6), c, null], [new THREE.SphereGeometry(0.1, 9, 7), c, at(0, 0.25, 0)]]), body.material); o.position.set(s * 0.3, 0.34, 0.06); o.rotation.z = -s * 1.9; o.add(m); root.add(o); return o; });
    root.add(body);
    return { root, arms };
}
function beating(geometry, material, count) {
    geometry.setAttribute('aBeat', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
    const m = new THREE.InstancedMesh(geometry, material, count); m.frustumCulled = false;
    return m;
}
export function jellyMesh() {
    const bell = new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, 0, PI * 0.52), parts = [[bell, 0xFFB8E8, null], [new THREE.SphereGeometry(0.62, 12, 6, 0, PI * 2, 0, PI * 0.5), 0xFFF0FF, at(0, 0.12, 0)]];
    const strip = new THREE.PlaneGeometry(0.07, 2.2, 1, 7); strip.translate(0, -1.1, 0);
    for (let i = 0; i < 9; i++) parts.push([strip, i % 2 ? 0xD8B0FF : 0xFFC8F0, at(Math.cos(i * 0.7) * 0.78, 0, Math.sin(i * 0.7) * 0.78, 0, i, 0)]);
    for (let i = 0; i < 4; i++) parts.push([strip, 0xFFE6FA, at(Math.cos(i * 1.57) * 0.2, 0, Math.sin(i * 1.57) * 0.2, 0, i, 0, 2.6, 0.6, 1)]);
    return beating(join(parts), moving(beast(V({ side: THREE.DoubleSide, transparent: true, opacity: 0.62, emissive: 0xB060D0, emissiveIntensity: 0.45, depthWrite: false }), 5), 'jelly', 'float low = max(0.0, -position.y), squeeze = 1.0 + sin(aBeat - low * 1.6) * (0.16 + low * 0.05); transformed.xz *= squeeze; transformed.y *= 1.0 - (squeeze - 1.0) * 0.5; transformed.x += sin(uTime * 0.7 + position.y * 1.7 + aBeat * 0.3) * low * 0.12;', 'attribute float aBeat;\n'), JELLIES);
}
export function mantaMesh() {
    const g = new THREE.PlaneGeometry(2, 2, 18, 12), p = g.attributes.position;
    g.rotateX(-PI / 2);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.abs(x), long = 1 - a ** 1.4 * 0.92; p.setXYZ(i, x * 2.1, Math.sqrt(Math.max(0, 1 - z * z)) * (1 - a) ** 1.5 * 0.34, z * long * 0.95 - a * a * 0.5); }
    g.computeVertexNormals();
    const under = g.clone(), q = under.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, -q.getY(i) * 0.6 - 0.01); under.computeVertexNormals();
    const fin = new THREE.ConeGeometry(0.1, 0.55, 6);
    return beating(join([[g, 0x3E5C8E, null], [under, 0xEAF3F8, null], [new THREE.CylinderGeometry(0.012, 0.05, 1.9, 5), 0x3E5C8E, at(0, 0, -1.8, PI / 2)], [fin, 0x54729F, at(0.3, 0, 1.05, PI / 2 + 0.15, 0, -0.15)], [fin, 0x54729F, at(-0.3, 0, 1.05, PI / 2 + 0.15, 0, 0.15)]]), moving(beast(V({ side: THREE.DoubleSide }), 3), 'manta', 'float wing = abs(position.x); transformed.y += sin(aBeat - wing * 0.8) * wing * wing * 0.17;', 'attribute float aBeat;\n'), MANTAS);
}
export function whaleMesh() {
    const g = new THREE.SphereGeometry(1, 30, 20), p = g.attributes.position; g.rotateX(PI / 2);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), slim = z < 0 ? (1 + z * 0.93) ** 0.55 : 1; p.setXYZ(i, x * 1.65 * slim, y * 1.75 * slim + (z > 0.3 ? -0.15 : z * -0.35), z * 7); }
    g.computeVertexNormals();
    const j = [[g, 0x41628F, null]], fluke = flat([[0, 0.5], [1.1, 0.1], [2.3, -0.9], [1.2, -0.75], [0, -0.35], [-1.2, -0.75], [-2.3, -0.9], [-1.1, 0.1]]), side = flat([[0, 0.6], [1.6, 0], [2.7, -1.1], [1.4, -0.9], [0, -0.5]]);
    j.push([fluke, 0x41628F, at(0, 0.36, -7)], [side, 0x4F719E, at(1.3, -0.7, 2.6, 0, 0, -0.45)], [side, 0x4F719E, at(-1.3, -0.7, 2.6, 0, PI, 0.45, 1, 1, -1)]);
    for (const s of [-1, 1]) j.push([new THREE.SphereGeometry(0.13, 8, 6), 0x101820, at(s * 1.34, -0.35, 4.3)]);
    const whole = join(j), c = whole.attributes.color, q = whole.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (-q.getY(i) - 0.35) * 2.5)) * (q.getZ(i) > -3 ? 1 : 0); c.setXYZ(i, c.getX(i) + (0.85 - c.getX(i)) * k, c.getY(i) + (0.92 - c.getY(i)) * k, c.getZ(i) + (0.95 - c.getZ(i)) * k); }
    const m = new THREE.Mesh(whole, moving(beast(V({ side: THREE.DoubleSide }), 4), 'whale', 'float tail = smoothstep(1.0, -7.0, position.z); transformed.y += sin(uTime * 0.9 + position.z * 0.35) * tail * tail * 1.5;'));
    m.rotation.order = 'YXZ';
    return m;
}

// Flowers that open for a calm visitor: closed buds are petals folded up, opened by turning them out
function flowers(scene) {
    const petal = new THREE.SphereGeometry(0.2, 5, 4), p = petal.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.75, (p.getY(i) + 0.2) * 1.7, p.getZ(i) * 0.22);
    petal.computeVertexNormals();
    const parts = [[cone(0.035, 0.05, 0.8, 5), 0x4FA86A, null], [new THREE.SphereGeometry(0.1, 9, 7), 0xFFE27A, at(0, 0.84, 0)]], list = [], r = random(71), petals = [];
    for (let k = 0; k < 7; k++) { petals.push(k / 7 * PI * 2); parts.push([petal, W, at(0, 0.8, 0, 0, k / 7 * PI * 2, 0).multiply(at(0, 0, 0.05))]); }
    const g = join(parts), own = new Float32Array(g.attributes.position.count * 2), stem = g.attributes.position.count - petal.attributes.position.count * 7;
    for (let k = 0; k < 7; k++) for (let i = 0; i < petal.attributes.position.count; i++) own.set([Math.sin(petals[k]), Math.cos(petals[k])], (stem + k * petal.attributes.position.count + i) * 2);
    g.setAttribute('way', new THREE.BufferAttribute(own, 2));
    for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 0.9 + Math.sqrt(i / 46) * 3.7, x = GARDEN.x + Math.cos(a) * d, z = GARDEN.z + Math.sin(a) * d; list.push({ x, y: floorAt(x, z) - 0.05, z, s: 0.95 + r() * 0.65, open: 0, turn: r() * 6 }); }
    // Each petal leans out from the middle about its own foot
    const m = beating(g, moving(V({ side: THREE.DoubleSide }), 'flower', 'float isPetal = step(0.5, dot(way, way)), lean = aBeat * 1.15 * isPetal; vec3 foot = vec3(0.0, 0.8, 0.0), q = transformed - foot; float o = dot(q.xz, way), y = q.y; q.xz += way * (o * cos(lean) + y * sin(lean) - o); q.y = y * cos(lean) - o * sin(lean); transformed = mix(transformed, q + foot, isPetal); transformed.x += sin(uTime * 1.1 + p.x + position.y) * position.y * 0.06;', 'attribute float aBeat; attribute vec2 way;\n'), list.length);
    const o = new THREE.Object3D(), tones = [0xFF9FC8, 0xFFFFFF, 0xC9A8FF, 0xFFB87A, 0x9FE8FF];
    list.forEach((f, i) => { o.position.set(f.x, f.y, f.z); o.rotation.y = f.turn; o.scale.setScalar(f.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C(tones[i % 5])); });
    scene.add(m);
    return { mesh: m, list };
}

function chest() {
    const root = new THREE.Group(), box = [], lid = [], wood = 0x9A6240, gold = 0xFFCF5A;
    box.push([new THREE.BoxGeometry(1.3, 0.6, 0.8), wood, at(0, 0.3, 0)]);
    for (const x of [-0.62, 0, 0.62]) box.push([new THREE.BoxGeometry(0.1, 0.64, 0.84), gold, at(x, 0.31, 0)]);
    const top = new THREE.CylinderGeometry(0.4, 0.4, 1.3, 14, 1, false, 0, PI); top.rotateZ(PI / 2); top.rotateX(-PI / 2);
    const band = new THREE.CylinderGeometry(0.425, 0.425, 0.1, 14, 1, false, 0, PI); band.rotateZ(PI / 2); band.rotateX(-PI / 2);
    const upright = g => { g.computeBoundingBox(); if (g.boundingBox.min.y < -0.1) g.rotateX(PI); return g; };
    lid.push([upright(top), 0xAE7048, at(0, 0, 0.4)]); for (const x of [-0.62, 0, 0.62]) lid.push([upright(band.clone()), gold, at(x, 0, 0.4)]);
    lid.push([new THREE.BoxGeometry(0.2, 0.22, 0.08), gold, at(0, 0.02, 0.84)]);
    const m = V({ side: THREE.DoubleSide }), a = new THREE.Mesh(join(box), m), hinge = new THREE.Group(), pearl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), new THREE.MeshBasicMaterial({ color: 0xFFF6E8 }));
    hinge.position.set(0, 0.6, -0.4); hinge.add(new THREE.Mesh(join(lid), m)); pearl.position.y = 0.62; pearl.visible = false;
    root.add(a, hinge, pearl); root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    root.position.set(CHEST.x, CHEST.y, CHEST.z); root.rotation.y = CHEST.turn;
    return { root, hinge, pearl };
}

// A soft round glow for the pearl that follows Lumi
function pearlLight() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,244,214,1)'); g.addColorStop(0.3, 'rgba(255,214,190,.55)'); g.addColorStop(1, 'rgba(255,190,220,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const o = new THREE.Group(), halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.scale.setScalar(1.15); o.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: 0xFFF6E8 })), halo);
    o.visible = false;
    return o;
}

export function buildKingdom(scene, addStill, progress) {
    gardens(addStill);
    const lamps = village(addStill), heart = heartTree(addStill), garden = flowers(scene), box = chest(), light = pearlLight();
    const turtles = TURTLES.map(d => turtleMesh(d.size)), people = HOUSES.map((h, i) => neighbourMesh(i)), jellies = jellyMesh(), mantas = mantaMesh(), whale = whaleMesh();
    scene.add(box.root, light, jellies, mantas, whale, ...turtles.map(t => t.root), ...people.map(p => p.root));
    const healing = PALE.map((p, i) => (progress.woken.includes(i) ? 99 : 0)), o = new THREE.Object3D(), spot = {};
    let lid = progress.chest ? 1 : 0, bright = progress.woken.length / PALE.length;
    PALE.forEach((p, i) => { uPale.value[i].w = healing[i]; });
    o.rotation.order = 'YXZ';
    return {
        turtles, whale, light, anemones: ANEMONES,
        wake(i) { healing[i] = 0.02; },
        open() { lid = Math.max(lid, 0.001); },
        // Everything that moves. at: where Lumi is. eye: the camera
        update(dt, t, eye, under, life, lumi, reach) {
            const close = (x, z, far = reach) => under && Math.hypot(x - eye.x, z - eye.z) < far;
            healing.forEach((h, i) => { if (h > 0 && h < 99) healing[i] = h > PALE[i].r + 3 ? 99 : h + dt * 2.6; uPale.value[i].w = healing[i]; });
            const awake = healing.filter(h => h > 0).length / PALE.length;
            bright += (awake - bright) * (1 - Math.exp(-dt * 0.8));
            const pulse = 0.5 + 0.5 * Math.sin(t * 1.4);
            heart.tree.material.emissiveIntensity = bright * (0.22 + pulse * 0.1); heart.lights.material.emissiveIntensity = 0.04 + bright * (0.2 + pulse * 0.16);
            lamps.material.color.setScalar(0.82 + bright * 0.12 + 0.06 * Math.sin(t * 2.1));

            life.turtles.forEach((a, i) => {
                const m = turtles[i]; m.root.visible = close(a.x, a.z) || !under && Math.hypot(a.x - eye.x, a.z - eye.z) < 40;
                if (!m.root.visible) return;
                m.root.position.set(a.x, a.y, a.z); m.root.rotation.set(-a.pitch, a.yaw, a.roll);
                const s = Math.sin(a.beat), c = Math.cos(a.beat);
                m.fins.forEach((f, k) => { const side = k % 2 ? -1 : 1, front = k < 2; f.rotation.z = side * s * (front ? 0.62 : 0.2); f.rotation.y = side * (front ? c * 0.28 - 0.1 : c * 0.25); f.rotation.x = front ? c * 0.35 : 0; });
                // it looks at Lumi when it is being good company
                const look = a.mood === 'friendly' && !a.ridden ? Math.atan2(Math.sin(Math.atan2(lumi.x - a.x, lumi.z - a.z) - a.yaw), Math.cos(Math.atan2(lumi.x - a.x, lumi.z - a.z) - a.yaw)) : 0;
                m.face.rotation.y += (Math.max(-0.7, Math.min(0.7, look)) - m.face.rotation.y) * (1 - Math.exp(-dt * 3));
            });
            life.neighbours.list.forEach((n, i) => {
                const m = people[i]; m.root.visible = close(n.x, n.z, 45);
                if (!m.root.visible) return;
                const back = 1 - n.out, hop = n.wave * Math.abs(Math.sin(t * 6 + i)) * 0.1;
                m.root.position.set(n.x - Math.sin(n.home.turn) * back * 1.3, n.y + hop, n.z - Math.cos(n.home.turn) * back * 1.3); m.root.rotation.y = n.yaw; m.root.scale.setScalar(Math.max(0.01, 0.25 + n.out * 0.85));
                m.arms[1].rotation.z = -1.9 + n.wave * (2 + Math.sin(t * 9 + i) * 0.45); m.arms[0].rotation.z = 1.9 - n.wave * 0.3;
            });
            const swarm = (m, count, where, far) => { m.visible = under; if (!under) return; for (let i = 0; i < count; i++) { where(i, t, spot); o.position.set(spot.x, spot.y, spot.z); o.rotation.set(0, spot.yaw || 0, spot.bank || 0); o.scale.setScalar(Math.hypot(spot.x - eye.x, spot.z - eye.z) < far ? spot.size || 1 : 0.0001); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.geometry.attributes.aBeat.array[i] = spot.beat; } m.instanceMatrix.needsUpdate = m.geometry.attributes.aBeat.needsUpdate = true; };
            spot.yaw = 0; spot.size = 1; swarm(jellies, JELLIES, jellyAt, reach); spot.size = 1; swarm(mantas, MANTAS, mantaAt, reach + 10);
            whaleAt(t, spot); whale.visible = under && spot.here && Math.hypot(spot.x - eye.x, spot.z - eye.z) < 95;
            if (whale.visible) { whale.position.set(spot.x, spot.y, spot.z); whale.rotation.y = spot.yaw; }

            garden.mesh.visible = close(GARDEN.x, GARDEN.z, reach + 5);
            if (garden.mesh.visible) { const b = garden.mesh.geometry.attributes.aBeat; garden.list.forEach((f, i) => { const d = Math.hypot(lumi.x - f.x, lumi.y - f.y, lumi.z - f.z), want = lumi.wet && d < 5.5 ? (lumi.speed > 8 ? 0.15 : 1) : 0.22; f.open += (want - f.open) * (1 - Math.exp(-dt * (want > f.open ? 2.4 : 1))); b.array[i] = f.open; }); b.needsUpdate = true; }

            box.root.visible = close(CHEST.x, CHEST.z, 30);
            if (lid > 0 && lid < 1) lid = Math.min(1, lid + dt * 0.8);
            box.hinge.rotation.x = -1.9 * lid * lid * (3 - 2 * lid);
            box.pearl.visible = lid > 0.2 && !light.visible;
        },
    };
}
