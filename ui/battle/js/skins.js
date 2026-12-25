// Looks: every island skin rebuilt in 3D, and your own Lumi with the colour, accessory and outfit from the Nook.
// Names and colours match lumi/config.py. A look is only a look: moves belong to the fighter.
import { WDR_ITEMS, WDR_BUILD, NW_SH, NW_SHOE } from './wardrobe-items.js';
import { battleLook } from './battle-skins.js';

const THREE = window.THREE;
const PI = Math.PI;
const mat = (color, roughness = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 14, 10), c.isMaterial ? c : mat(c), x, y, z); o.scale.set(sx, sy, sz); return o; };
const cone = (r, h, c, x, y, z, tilt = 0, sides = 12) => { const o = mesh(new THREE.ConeGeometry(r, h, sides), c.isMaterial ? c : mat(c), x, y, z); o.rotation.z = tilt; return o; };
const rod = (r, h, c, x, y, z, tilt = 0) => { const o = mesh(new THREE.CylinderGeometry(r, r, h, 10), mat(c), x, y, z); o.rotation.z = tilt; return o; };
const ring = (r, t, c, x, y, z, flat = true) => { const o = mesh(new THREE.TorusGeometry(r, t, 8, 36), c.isMaterial ? c : mat(c), x, y, z); if (flat) o.rotation.x = PI / 2; return o; };
const both = fn => [-1, 1].map(fn);
// Front of the body at (x, y), a little proud of it
const front = (x, y, lift = 0.02) => 0.9 * Math.sqrt(Math.max(0.0004, 1 - (x / 1.2) ** 2 - (y / 0.97) ** 2)) + lift;
const nose = (c, r = 0.07, y = -0.08) => ball(r, c, 0, y, front(0, y, 0.04), 1.3, 0.9, 0.8);
const muzzle = c => ball(0.3, c, 0, -0.22, front(0, -0.22, -0.06), 1.3, 0.85, 0.45);
const buttons = colors => colors.map((c, i) => { const y = -0.4 - i * 0.18; return ball(0.075, c, 0, y, front(0, y, 0.03)); });
const antlers = () => both(s => { const g = new THREE.Group(); g.add(rod(0.05, 0.62, 0x6E4B32, 0, 0.3, 0), rod(0.035, 0.3, 0x6E4B32, s * 0.12, 0.34, 0, -s * 0.9), rod(0.03, 0.24, 0x6E4B32, s * 0.08, 0.54, 0, -s * 0.8)); g.position.set(s * 0.46, 0.82, 0); g.rotation.z = -s * 0.35; return g; });
const santaHat = () => [cone(0.5, 0.9, 0xD9423A, 0.12, 1.3, 0, -0.35, 18), ring(0.5, 0.11, 0xFFFFFF, 0, 0.9, 0), ball(0.14, 0xFFFFFF, 0.36, 1.68, 0)];
const scarf = c => [ring(1.04, 0.1, c, 0, -0.46, 0), rod(0.1, 0.5, c, 0.5, -0.7, 0.82, 0.25)];

// name, body colour, what it adds, and options for the body itself
const SKIN = {
    classic: ['Classic', 0xFFD9C4, () => []],
    cat: ['Cat', 0xF4B183, () => [...both(s => cone(0.24, 0.5, 0xF4B183, s * 0.62, 0.92, 0, -s * 0.35, 4)), ...both(s => cone(0.12, 0.3, 0xF58FA0, s * 0.61, 0.9, 0.1, -s * 0.35, 4)), nose(0xF58FA0, 0.05),
        ...both(s => rod(0.012, 0.42, 0x8A5A3A, s * 0.92, -0.12, 0.66, PI / 2 + s * 0.1)), ...both(s => rod(0.012, 0.42, 0x8A5A3A, s * 0.9, -0.28, 0.64, PI / 2 - s * 0.12))]],
    bunny: ['Bunny', 0xF1ECF6, () => [...both(s => ball(1, 0xF1ECF6, s * 0.34, 1.38, 0, 0.16, 0.56, 0.09)), ...both(s => ball(1, 0xF7B6C6, s * 0.34, 1.38, 0.07, 0.08, 0.42, 0.04)), nose(0xF58FA0, 0.055)]],
    bear: ['Bear', 0xCDA782, () => [...both(s => ball(0.27, 0xCDA782, s * 0.74, 0.76, 0)), ...both(s => ball(0.14, 0xA87E5C, s * 0.74, 0.76, 0.2)), muzzle(0xEBD8C3), nose(0x3A2A20, 0.09, -0.12)]],
    robot: ['Robot', 0xBFD0DE, () => [rod(0.035, 0.5, 0x6F8496, 0, 1.18, 0), ball(0.11, mat(0x4FD6E0, 0.3, { emissive: 0x4FD6E0, emissiveIntensity: 0.9 }), 0, 1.46, 0),
        ...both(s => mesh(new THREE.BoxGeometry(0.2, 0.44, 0.34), mat(0x8CA2B4, 0.35, { metalness: 0.6 }), s * 1.24, 0.05, 0)), ...both(s => ball(0.06, 0x8CA2B4, s * 0.8, 0.5, front(s * 0.8, 0.5, 0))), ring(1.02, 0.045, 0x8CA2B4, 0, -0.3, 0)], { metalness: 0.55, roughness: 0.3 }],
    pixel: ['Pixel', 0x9FE3A2, () => [[-1.35, 0.7, 0.18], [-1.05, 1.02, 0.13], [1.2, 0.95, 0.16], [1.42, 0.45, 0.11], [0.1, 1.22, 0.2]].map(([x, y, s]) => mesh(new THREE.BoxGeometry(s, s, s), mat(0x9FE3A2), x, y, 0))],
    hologram: ['Hologram', 0x7FE9E2, () => [0.45, -0.05, -0.55].map(y => ring(Math.sqrt(1 - y * y) * 1.28, 0.012, mat(0xBFFFFA, 0.3, { emissive: 0x3FBFC0, emissiveIntensity: 1 }), 0, y, 0)), { transparent: true, opacity: 0.72, emissive: 0x1F8F90, emissiveIntensity: 0.45 }],
    cloud: ['Cloud', 0xE6F0FF, () => [[-0.85, 0.66, 0.42], [-0.2, 0.92, 0.5], [0.55, 0.78, 0.44], [-1.14, -0.1, 0.34], [1.14, -0.12, 0.34], [0.8, -0.6, 0.3], [-0.75, -0.62, 0.3]].map(([x, y, r]) => ball(r, 0xE6F0FF, x, y, -0.05)), { roughness: 1 }],
    slime: ['Slime', 0xA5E57C, () => [ball(0.16, 0xA5E57C, -0.75, -0.78, 0.45, 0.8, 1.6, 0.8), ball(0.13, 0xA5E57C, 0.35, -0.9, 0.6, 0.8, 1.5, 0.8), ball(0.11, 0xA5E57C, 0.85, -0.68, 0.45, 0.8, 1.5, 0.8), ball(0.11, mat(0xFFFFFF, 0.2), -0.55, 0.6, front(-0.55, 0.6), 1.7, 0.8, 0.3)], { roughness: 0.12, transparent: true, opacity: 0.88 }],
    sprout: ['Sprout', 0xEADBB8, () => [rod(0.04, 0.4, 0x5FA84E, 0, 1.12, 0), ball(1, 0x7BC463, -0.22, 1.38, 0, 0.26, 0.09, 0.16), ball(1, 0x5FA84E, 0.22, 1.42, 0, 0.26, 0.09, 0.16), ...both(s => ball(0.035, 0xCDB98C, s * 0.72, -0.34, front(s * 0.72, -0.34)))]],
    santa: ['Santa hat', 0xFBEFE6, santaHat],
    reindeer: ['Reindeer', 0xA9805E, () => [...antlers(), ...both(s => ball(1, 0xA9805E, s * 1.12, 0.52, 0, 0.28, 0.13, 0.08)), nose(mat(0xE0453A, 0.25, { emissive: 0x801810, emissiveIntensity: 0.6 }), 0.1)]],
    snowman: ['Snowman', 0xF7FBFF, () => [rod(0.4, 0.55, 0x1F1F24, 0, 1.24, 0), rod(0.62, 0.07, 0x1F1F24, 0, 0.97, 0), rod(0.41, 0.1, 0xD9423A, 0, 1.04, 0), (() => { const c = mesh(new THREE.ConeGeometry(0.09, 0.42, 10), mat(0xF28C28), 0, -0.1, front(0, -0.1, 0.18)); c.rotation.x = PI / 2; return c; })(), ...scarf(0xD9423A)]],
    gingerbread: ['Gingerbread', 0xC9874F, () => [ring(0.86, 0.035, 0xFFFFFF, 0, 0.56, 0), ring(1.03, 0.035, 0xFFFFFF, 0, -0.52, 0), ...buttons([0xE0453A, 0x3FAE5A])]],
    elf: ['Elf', 0xFFE0C7, () => [...both(s => cone(0.14, 0.55, 0xFFE0C7, s * 1.34, 0.2, 0, -s * 1.2)), cone(0.46, 1, 0x3FAE5A, -0.2, 1.35, 0, 0.45, 18), ring(0.46, 0.09, 0xD9423A, 0, 0.9, 0), ball(0.1, 0xF5B83D, -0.44, 1.8, 0)]],
    star: ['Star', 0xFFD45C, () => [[0, 1.2, 0], [-1.3, 0.3, 1.25], [1.3, 0.3, -1.25], [-0.8, -0.85, 2.45], [0.8, -0.85, -2.45]].map(([x, y, a]) => cone(0.34, 0.66, 0xFFD45C, x, y, -0.05, a)).concat(santaHat().map(o => { o.position.multiplyScalar(0.98); o.position.z = 0.1; o.scale.setScalar(0.8); o.position.y += 0.28; return o; }))],
    jumper: ['Jumper', 0xFFE7D1, () => [shell(NW_SH.jumper), ring(1.06, 0.05, NW_SH.jumper.hem, 0, -0.34, 0)]],
    pumpkin: ['Pumpkin', 0xF6A23F, () => [rod(0.09, 0.34, 0x5F8A3E, 0.04, 1.14, 0, -0.25), ball(1, 0x6FA84E, 0.3, 1.1, 0.05, 0.26, 0.05, 0.15), ...[-0.9, -0.3, 0.3, 0.9].map(a => { const o = ring(1, 0.018, 0xD9822A, 0, 0, 0, false); o.rotation.y = PI / 2 + a; o.scale.set(0.9 + 0.3 * Math.abs(Math.sin(a)), 0.99, 1); return o; })]],
    party: ['Party', 0xFFD7E8, () => [cone(0.38, 0.85, 0x6FD6FF, 0.14, 1.34, 0, -0.22, 18), ...[0.2, 0.45].map(h => ring(0.34 - h * 0.36, 0.04, 0xFF6FA0, 0.06 + h * 0.2, 0.98 + h, 0)), ball(0.11, 0xFFD36A, 0.23, 1.78, 0)]],
};

// A shell over the lower body, for outfits that are a second skin
function shell(outfit) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    outfit.draw(c.getContext('2d'));
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const g = new THREE.SphereGeometry(1, 40, 18, 0, PI * 2, PI * 0.62, PI * 0.38), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i) * 1.2, y = p.getY(i); const z = p.getZ(i) * 0.9; y *= 1 + 0.05 * x / 1.2; x += 0.05 * y; p.setXYZ(i, x * 1.02, y * 1.02, z * 1.02); }
    g.computeVertexNormals();
    return mesh(g, mat(0xffffff, 0.9, { map }));
}

export const SKINS = Object.entries(SKIN).map(([id, [name, color]]) => ({ id, name, color }));

// A phone gets your look in the address the QR code holds, and keeps it
if (typeof location !== 'undefined' && location.hash.startsWith('#me=')) {
    try { localStorage.setItem('lumiIsland', JSON.stringify(JSON.parse(atob(location.hash.slice(4).replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) {}
}

// What the Nook's save says you are wearing: only things you own
function nook() {
    try {
        const save = JSON.parse(localStorage.getItem('lumiIsland')) || {}, av = save.av || {}, wd = save.wd || {};
        const own = Array.isArray(wd.own) ? wd.own : [];
        const worn = Object.values(wd.eq || {}).filter(id => own.includes(id) && WDR_ITEMS.some(i => i.id === id));
        return { color: Number.isInteger(av.c) ? av.c : 0xFFD9C4, accessory: String(av.a || 'none'), worn };
    } catch (e) { return { color: 0xFFD9C4, accessory: 'none', worn: [] }; }
}

// null means "the fighter's own look"; element picks the battle skin that goes with the fighter
export function resolveLook(id, element) {
    const battle = battleLook(element, id);
    if (battle) return battle;
    if (id === 'mine') {
        const me = nook(), items = me.worn.map(w => WDR_ITEMS.find(i => i.id === w));
        const outfit = items.find(i => i.slot === 'body');
        return { color: outfit && outfit.tint ? outfit.tint : me.color, body: {},
            // a hat takes the accessory's place, as it does in the room
            accessory: items.some(i => i.slot === 'head') ? 'none' : me.accessory,
            extra: () => items.filter(i => i.slot !== 'feet').map(i => (NW_SH[i.id] ? shell(NW_SH[i.id]) : WDR_BUILD[i.id]())),
            shoes: items.filter(i => i.slot === 'feet').map(i => NW_SHOE[i.id])[0] || null };
    }
    if (!SKIN[id]) return null;
    const [, color, extra, body] = SKIN[id];
    return { color, body: body || {}, accessory: null, extra, shoes: null };
}
