// The people of the last three regions: Nell and Odo in the Abyss, Captain Bell and Isla in the Forgotten Ocean, Nim and
// Alba on the Skywater Islands. Same clay as in people.js.
import { V, ball, cone, eyes, smile, cast, taper } from './people.js';
import { C, join, at } from './scenery.js';

const THREE = window.THREE, PI = Math.PI, W = 0xffffff, INK = 0x1C1C1E;
const group = (parts, more) => { const root = new THREE.Group(); root.add(new THREE.Mesh(join(parts), V(more))); return root; };
const limb = (root, x, y, z, parts, more) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(new THREE.Mesh(join(parts), V(more))); root.add(g); return g; };

// Nell: a dumbo octopus with ears like sails, a skirt of short arms, and a brass listening horn
export function dumboMesh() {
    const skin = 0xFF9E8A, pale = 0xFFD9C8, parts = [[ball(0.62, 22), skin, at(0, 1.25, 0, 0, 0, 0, 1, 1.02, 0.95)], [ball(0.66, 18), skin, at(0, 0.72, 0, 0, 0, 0, 1.08, 0.5, 1.05)]];
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * PI * 2, c = Math.cos(a), s = Math.sin(a), p = (d, y) => [c * d, y, s * d]; parts.push([taper([p(0.35, 0.66), p(0.72, 0.42), p(0.92, 0.16), p(0.98, -0.12 - (i % 2) * 0.12)], 0.17, 0.05, 7, 12), i % 2 ? skin : 0xF58C7C, null], [ball(0.06, 6), pale, at(...p(0.8, 0.26))]); }
    eyes(parts, 0.26, 1.16, 0.46, 0.15); smile(parts, 0.92, 0.6, 0.08);
    for (const s of [-1, 1]) parts.push([ball(0.08, 7), 0xFF6F7F, at(s * 0.42, 0.98, 0.44, 0, 0, 0, 1, 0.65, 0.6)]);
    parts.push([new THREE.TorusGeometry(0.6, 0.045, 6, 26, PI), 0xE0B45A, at(0, 1.32, 0.02)], [cone(0.05, 0.3, 0.5, 14), 0xE0B45A, at(0.62, 1.32, 0.06, 0, 0, -1.25)], [ball(0.1, 9), 0x8C5A3C, at(-0.62, 1.3, 0.05)]);
    const root = group(parts), ears = [-1, 1].map(s => limb(root, s * 0.45, 1.62, -0.05, [[ball(0.42, 14), skin, at(s * 0.34, 0.1, 0, 0, 0, s * 0.5, 1.15, 0.62, 0.16)], [ball(0.3, 12), pale, at(s * 0.36, 0.1, 0.045, 0, 0, s * 0.5, 1.1, 0.58, 0.14)]]));
    return { root: cast(root), ears };
}
// Odo: a giant isopod standing up politely, in a scarf, with a lamp
export function isopodMesh() {
    const shell = 0xBFB4D6, edge = 0x9A8CBC, belly = 0xF2E8F0, parts = [];
    for (let i = 0; i < 7; i++) { const u = i / 6, y = 0.3 + u * 1.0, w = 0.5 + Math.sin(u * PI * 0.86 + 0.35) * 0.2; parts.push([ball(1, 16), i % 2 ? shell : edge, at(0, y, -0.12, -0.12, 0, 0, w, 0.17, w * 0.78)]); }
    parts.push([ball(0.5, 16), belly, at(0, 0.78, 0.1, 0, 0, 0, 0.86, 1.2, 0.8)], [ball(0.44, 18), shell, at(0, 1.58, 0.05, 0, 0, 0, 1.12, 0.8, 0.95)], [ball(0.36, 14), belly, at(0, 1.5, 0.2, 0, 0, 0, 1, 0.7, 0.8)]);
    for (const s of [-1, 1]) { parts.push([taper([[s * 0.2, 1.8, 0.2], [s * 0.42, 2.1, 0.4], [s * 0.8, 2.12, 0.42]], 0.04, 0.012, 5, 10), edge, null]); for (let i = 0; i < 5; i++) parts.push([taper([[s * 0.38, 0.5 + i * 0.17, 0.2], [s * 0.62, 0.42 + i * 0.17, 0.34], [s * 0.6, 0.24 + i * 0.17, 0.44]], 0.05, 0.025, 5, 6), edge, null]); parts.push([ball(0.12, 8), edge, at(s * 0.2, 0.05, 0.08, 0, 0, 0, 1, 0.5, 1.4)], [new THREE.TorusGeometry(0.14, 0.02, 6, 18), 0xE0B45A, at(s * 0.17, 1.62, 0.48, 0, s * 0.2)]); }
    eyes(parts, 0.17, 1.62, 0.4, 0.09); smile(parts, 1.4, 0.48, 0.06);
    parts.push([new THREE.TorusGeometry(0.36, 0.09, 8, 22), 0x3FA7B8, at(0, 1.24, 0.03, PI / 2)], [ball(0.13, 8), 0x3FA7B8, at(0.18, 1.06, 0.42, 0, 0, 0.3, 0.7, 1.7, 0.4)]);
    const root = group(parts), arms = [limb(root, 0.52, 0.95, 0.2, [[taper([[0, 0, 0], [0.14, -0.1, 0.14], [0.2, 0.02, 0.3]], 0.06, 0.04, 6, 8), edge, null], [cone(0.1, 0.12, 0.05, 10), 0x8C5A3C, at(0.2, -0.36, 0.34)], [cone(0.012, 0.012, 0.36, 5), 0xE0B45A, at(0.2, -0.32, 0.34)]]), limb(root, -0.52, 0.95, 0.2, [[taper([[0, 0, 0], [-0.16, -0.08, 0.12], [-0.14, -0.26, 0.22]], 0.06, 0.04, 6, 8), edge, null]])];
    arms[0].add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9).translate(0.2, -0.18, 0.34), new THREE.MeshBasicMaterial({ color: 0xFFE39A })));
    return { root: cast(root), arms };
}
// Captain Bell: a hermit crab with a ship's bell for a house, and a cap that has seen weather
export function captainMesh() {
    const red = 0xE8624A, deep = 0xC84A3A, brass = 0xE2B04A, parts = [];
    const bell = new THREE.LatheGeometry([[0, 0.92], [0.18, 0.9], [0.34, 0.72], [0.4, 0.36], [0.5, 0.1], [0.66, -0.04], [0.6, -0.08], [0.46, 0.02]].map(p => new THREE.Vector2(...p)), 24);
    parts.push([bell, brass, at(0, 0.5, -0.24, -0.35, 0, 0, 1.25)], [new THREE.TorusGeometry(0.12, 0.04, 6, 14), 0xB8862E, at(0, 1.68, -0.66, 0, PI / 2)], [new THREE.TorusGeometry(0.53, 0.03, 5, 26), 0xB8862E, at(0, 0.82, -0.36, PI / 2 - 0.35)]);
    parts.push([ball(0.42, 16), red, at(0, 0.46, 0.22, 0, 0, 0, 1.1, 0.75, 0.9)], [ball(0.34, 14), 0xFFD9B8, at(0, 0.36, 0.34, 0, 0, 0, 1, 0.6, 0.75)]);
    for (const s of [-1, 1]) { parts.push([cone(0.035, 0.05, 0.3), red, at(s * 0.16, 0.7, 0.36)]); for (let i = 0; i < 3; i++) parts.push([taper([[s * 0.38, 0.36, 0.3 - i * 0.2], [s * 0.7, 0.42, 0.34 - i * 0.24], [s * 0.84, 0, 0.36 - i * 0.26]], 0.06, 0.03, 6, 8), deep, null]); }
    eyes(parts, 0.16, 1.04, 0.38, 0.12); smile(parts, 0.44, 0.64, 0.07);
    parts.push([cone(0.24, 0.27, 0.13, 18), W, at(0, 1.16, 0.32, -0.1)], [ball(0.25, 14), W, at(0, 1.3, 0.31, 0, 0, 0, 1.12, 0.36, 1.12)], [cone(0.262, 0.262, 0.05, 18), 0x24507E, at(0, 1.16, 0.32, -0.1)], [ball(0.2, 12), 0x1B2A40, at(0, 1.15, 0.52, 0.1, 0, 0, 1.1, 0.18, 0.7)], [ball(0.05, 7), brass, at(0, 1.24, 0.58)]);
    const root = group(parts), claws = [-1, 1].map(s => limb(root, s * 0.42, 0.44, 0.36, [[taper([[0, 0, 0], [s * 0.18, 0.04, 0.12], [s * 0.22, 0.2, 0.2]], 0.07, 0.06, 6, 6), deep, null], [ball(s > 0 ? 0.24 : 0.17, 12), red, at(s * 0.24, 0.36, 0.22, 0, 0, 0, 0.85, 1.05, 0.6)], [cone(0.02, 0.1, 0.3), red, at(s * 0.13, 0.48, 0.22, 0, 0, s * 0.25)], [cone(0.02, 0.11, 0.34), red, at(s * 0.34, 0.46, 0.22, 0, 0, -s * 0.2)]]));
    return { root: cast(root), claws };
}
// Isla: carved in apple wood, leaning out of the sand where her bow came to rest
export function figureheadMesh() {
    const wood = 0xD9A066, dark = 0xA8703E, gown = 0x4FB0A8, gold = 0xF0C552, parts = [[taper([[0, -0.4, -0.9], [0, 0.1, -0.5], [0, 0.7, -0.12], [0, 1.2, 0]], 0.55, 0.26, 10, 14), gown, null], [ball(0.34, 14), gown, at(0, 1.22, 0.02, 0, 0, 0, 1, 0.9, 0.85)], [cone(0.12, 0.14, 0.24, 10), wood, at(0, 1.44, 0.06)], [ball(0.32, 18), wood, at(0, 1.86, 0.1, 0, 0, 0, 0.95, 1.08, 0.95)]];
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; parts.push([taper([[Math.sin(a) * 0.2, 2.12, -0.02], [Math.sin(a) * 0.42, 1.86, -0.24], [Math.sin(a) * 0.52, 1.4 - (i % 3) * 0.1, -0.42], [Math.sin(a) * 0.72, 1.12 - (i % 2) * 0.16, -0.62]], 0.13, 0.04, 6, 10), i % 2 ? dark : 0x8E5A30, null]); }
    for (let i = 0; i < 4; i++) parts.push([new THREE.TorusGeometry(0.44 - i * 0.02, 0.035, 5, 22), gold, at(0, 0.75 - i * 0.3, -0.16 - i * 0.17, PI / 2 + 0.55)]);
    parts.push([new THREE.TorusGeometry(0.25, 0.045, 6, 20), gold, at(0, 2.1, 0.06, PI / 2 - 0.2)], [ball(0.07, 8), 0xFF7A6A, at(0, 2.17, 0.3)], [new THREE.TorusGeometry(0.24, 0.04, 6, 18), gold, at(0, 1.32, 0.1, PI / 2 - 0.3)]);
    eyes(parts, 0.12, 1.88, 0.34, 0.066); smile(parts, 1.72, 0.41, 0.06); for (const s of [-1, 1]) parts.push([ball(0.05, 6), 0xF08C74, at(s * 0.2, 1.77, 0.34, 0, 0, 0, 1, 0.6, 0.5)], [ball(0.3, 10), dark, at(s * 0.5, -0.05, -0.6, 0, s * 0.5, 0.3, 0.5, 0.35, 1.4)]);
    const root = group(parts), arms = [-1, 1].map(s => limb(root, s * 0.28, 1.26, 0.06, [[taper([[0, 0, 0], [s * 0.2, -0.14, 0.1], [s * 0.18, -0.3, 0.3]], 0.1, 0.06, 7, 9), wood, null], [ball(0.075, 8), wood, at(s * 0.18, -0.31, 0.33)]]));
    return { root: cast(root), arms };
}
// Nim: a tree frog, small and very awake, under a leaf
export function frogMesh() {
    const green = 0x6FD07A, pale = 0xF2FBD0, orange = 0xFF9A4D, parts = [[ball(0.42, 18), green, at(0, 0.5, 0, 0, 0, 0, 1, 1.02, 0.9)], [ball(0.36, 16), pale, at(0, 0.44, 0.12, 0, 0, 0, 0.92, 0.98, 0.82)], [ball(0.44, 18), green, at(0, 1.02, 0.04, 0, 0, 0, 1.14, 0.74, 0.95)], [ball(0.36, 14), pale, at(0, 0.93, 0.15, 0, 0, 0, 1.12, 0.5, 0.84)]];
    for (const s of [-1, 1]) { parts.push([ball(0.19, 12), green, at(s * 0.28, 1.3, 0.1)], [ball(0.26, 12), green, at(s * 0.38, 0.24, 0, 0, 0, 0, 0.8, 0.85, 1.3)], [ball(0.13, 9), orange, at(s * 0.4, 0.05, 0.26, 0, 0, 0, 1.2, 0.35, 1.3)], [ball(0.06, 7), 0xFF8FA0, at(s * 0.38, 0.98, 0.33, 0, 0, 0, 1, 0.65, 0.5)]); for (let k = -1; k < 2; k++) parts.push([ball(0.05, 6), orange, at(s * 0.4 + k * 0.1, 0.05, 0.42)]); }
    eyes(parts, 0.28, 1.33, 0.2, 0.115); parts.push([new THREE.TorusGeometry(0.2, 0.018, 5, 18, PI), 0x2E5A34, at(0, 0.96, 0.44, 0.1, 0, PI)], [ball(0.03, 6), 0x3E8F4A, at(0.14, 1.32, -0.18)], [ball(0.05, 6), 0x58B864, at(-0.12, 0.72, -0.36)]);
    const root = group(parts), leaf = [[cone(0.022, 0.03, 1.5, 6), 0x4E9A50, at(0.5, 0.35, 0.2)], [ball(0.78, 18), 0x9BE07A, at(0.42, 1.86, 0.12, 0.06, 0, 0.1, 1, 0.16, 0.92)], [ball(0.2, 9), green, at(0.5, 0.66, 0.24, 0, 0, 0, 0.6, 0.6, 0.6)]]; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; leaf.push([cone(0.012, 0.022, 0.66, 5), 0x6FBF5A, at(0.42 + Math.cos(a) * 0.02, 1.95, 0.12, Math.sin(a) * 1.42, 0, -Math.cos(a) * 1.42)]); }
    const arms = [limb(root, -0.36, 0.72, 0.12, [[taper([[0, 0, 0], [-0.16, -0.1, 0.1], [-0.2, -0.24, 0.2]], 0.075, 0.05, 6, 8), green, null], [ball(0.085, 8), orange, at(-0.2, -0.26, 0.22)]]), limb(root, 0, 0, 0, leaf)];
    return { root: cast(root), arms };
}
// Alba: a white heron on one leg, with a gardener's basket
export function heronMesh() {
    const white = 0xFBFCF6, blue = 0x8FB6DE, leg = 0x4E5A62, parts = [[ball(0.46, 18), white, at(0, 1.42, -0.08, -0.35, 0, 0, 0.82, 0.82, 1.3)], [taper([[0, 1.62, 0.3], [0, 1.98, 0.52], [0, 2.34, 0.3], [0, 2.72, 0.36]], 0.17, 0.1, 9, 16), white, null], [ball(0.19, 14), white, at(0, 2.8, 0.4, 0, 0, 0, 0.9, 0.9, 1.15)], [cone(0.008, 0.06, 0.62, 8), 0xF5B041, at(0, 2.77, 0.56, PI / 2 + 0.06)]];
    for (const [x, z, r] of [[0, -0.26, -0.75], [0.05, -0.2, -0.95], [-0.05, -0.2, -0.6]]) parts.push([taper([[x, 2.92, 0.34], [x * 2, 2.98, 0.1], [x * 3, 2.9 + r * 0.1, z]], 0.035, 0.01, 5, 8), blue, null]);
    parts.push([taper([[0.08, 1.12, -0.05], [0.08, 0.6, 0.02], [0.08, 0.03, -0.02]], 0.045, 0.035, 7, 10), leg, null], [taper([[-0.1, 1.12, -0.02], [-0.14, 0.86, 0.22], [-0.06, 0.62, 0.02]], 0.045, 0.035, 7, 10), leg, null]); for (const a of [-0.6, 0, 0.6, PI]) parts.push([cone(0.012, 0.03, 0.26, 5), leg, at(0.08, 0.03, 0, PI / 2, 0, 0).premultiply(at(0, 0, 0)).multiply(at(0, 0, 0, 0, 0, a))]);
    for (let i = 0; i < 4; i++) parts.push([ball(0.16, 9), i % 2 ? blue : white, at((i - 1.5) * 0.12, 1.36, -0.66 - (i % 2) * 0.08, 0.4, 0, 0, 0.5, 0.3, 1.5)]);
    eyes(parts, 0.13, 2.85, 0.47, 0.052); parts.push([cone(0.42, 0.4, 0.04, 20), 0xF2D079, at(0, 2.92, 0.36, 0.1)], [cone(0.2, 0.2, 0.16, 16), 0xF7DB92, at(0, 2.95, 0.36, 0.1)], [cone(0.206, 0.206, 0.05, 16), 0x6FBF6A, at(0, 2.95, 0.36, 0.1)]);
    const root = group(parts), wings = [-1, 1].map(s => limb(root, s * 0.34, 1.62, 0.12, [[ball(0.42, 14), white, at(s * 0.05, -0.2, -0.3, -0.3, 0, 0, 0.22, 0.72, 1.35)], [ball(0.3, 10), blue, at(s * 0.08, -0.34, -0.62, -0.3, 0, 0, 0.2, 0.55, 1.2)]]));
    return { root: cast(root), arms: wings };
}
export const FOLK = { nell: dumboMesh, odo: isopodMesh, captain: captainMesh, isla: figureheadMesh, nim: frogMesh, alba: heronMesh };
// How each of them moves. f: the model, s: their mood, p: their place
export function moveFolk(id, f, s, p, t, dt, m) {
    const { chat, hop, close, busy, ease } = m; s.wave = (s.wave || 0) + ((close && !busy ? 1 : 0) - (s.wave || 0)) * ease(dt, 4); const joy = Math.min(1, s.joy);
    if (id === 'nell') { f.root.position.set(p.x, p.y + 0.5 + Math.sin(t * 1.2) * 0.14 + hop, p.z); f.root.scale.set(1.1 - chat, 1.1 + chat + Math.sin(t * 2.4) * 0.02, 1.1 - chat); f.ears.forEach((e, k) => { const side = k ? 1 : -1; e.rotation.z = side * (0.15 + Math.sin(t * (2.6 + joy * 6)) * (0.32 + joy * 0.3)); e.rotation.y = side * s.wave * 0.4; }); f.root.rotation.x = chat - s.shy * 0.25; }
    else if (id === 'odo') { f.root.position.set(p.x, p.y + hop * 0.4, p.z); f.root.scale.set(1.12 - chat, 1.12 + chat, 1.12); f.arms[0].rotation.x = -0.2 + Math.sin(t * 0.8) * 0.06 - joy * 0.8; f.arms[1].rotation.z = -s.wave * (1.6 + Math.sin(t * 5) * 0.25); f.root.rotation.z = Math.sin(t * 0.7) * 0.025; }
    else if (id === 'captain') { f.root.position.set(p.x, p.y + hop, p.z); f.root.scale.set(1.15 - chat, 1.15 + chat, 1.15); f.claws[1].rotation.z = 0.1 + s.wave * (0.6 + Math.sin(t * 7) * 0.3) + s.talk * Math.sin(t * 5) * 0.3; f.claws[0].rotation.z = -0.15 - joy * 0.7; f.root.rotation.z = Math.sin(t * 1.1) * 0.03; }
    else if (id === 'isla') { f.root.position.set(p.x, p.y + 0.35 + hop * 0.15, p.z); f.root.scale.setScalar(1.25); f.root.rotation.x = 0.14 + chat; f.root.rotation.z = 0.12; f.arms.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * (s.wave * (k ? 1.9 + Math.sin(t * 6) * 0.25 : 0.1) + joy * 1.6 + s.talk * Math.max(0, Math.sin(t * 4 + k)) * 0.5); }); }
    else if (id === 'nim') { f.root.position.set(p.x, p.y + Math.max(hop, close ? 0 : Math.max(0, Math.sin(t * 1.9)) ** 6 * 0.35), p.z); f.root.scale.set(1.05 - chat, 1.05 + chat, 1.05); f.arms[0].rotation.z = -s.wave * (1.8 + Math.sin(t * 9) * 0.4) - joy * 2; f.arms[1].rotation.z = Math.sin(t * 0.9) * 0.05; }
    else { f.root.position.set(p.x, p.y + hop * 0.6, p.z); f.root.scale.set(1.05, 1.05 + chat, 1.05); f.root.rotation.z = Math.sin(t * 0.6) * 0.02; f.arms.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * (joy * (1.1 + Math.sin(t * 14) * 0.5) + s.wave * (k ? 0.5 + Math.sin(t * 6) * 0.15 : 0)); }); }
}
