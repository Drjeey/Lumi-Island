// Three battle skins for each Lumi fighter: one everyday, one armoured, one legendary. They change the outline
// (horns, capes, crowns, wings, floating pieces), never the strength. A legendary also recolours the fighter's effects.
// Built in the body's own space: about 1.2 across, 0.97 up and down, 0.9 deep, facing +z. The face stays clear.
const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;

export const TIERS = [['everyday', 'Everyday'], ['armoured', 'Armoured'], ['legend', 'Legendary']];
// hue (degrees) turns the arena shapes and sparks; tint is laid over the Effekseer pictures
export const LEGEND = {
    fire: { hue: -26, tint: [255, 80, 130] }, ice: { hue: -45, tint: [120, 255, 200] }, volt: { hue: 62, tint: [120, 255, 130] },
    cosmic: { hue: 58, tint: [255, 120, 215] }, nature: { hue: -58, tint: [255, 180, 90] }, void: { hue: 68, tint: [255, 100, 120] },
    light: { hue: -30, tint: [255, 160, 170] },
};

// --- the parts --------------------------------------------------------------------------------------------------
function kit() {
    const parts = [], moving = [], big = [];
    const mat = (color, roughness = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    // Little metalness: there is nothing around for a mirror-like surface to reflect, so it would look black
    const metal = color => mat(color, 0.38, { metalness: 0.25, emissive: color, emissiveIntensity: 0.12 });
    const glow = (color, strength = 0.7) => mat(color, 0.4, { emissive: color, emissiveIntensity: strength });
    const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
    const add = (...o) => { parts.push(...o); return o[0]; };
    const group = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return add(g); };
    const turned = (o, x, y, z) => { o.rotation.set(x, y, z); return o; };
    const sized = (o, x, y, z) => { o.scale.set(x, y, z); return o; };
    const cone = (r, h, m, x, y, z, tilt = 0, sides = 10) => turned(mesh(new THREE.ConeGeometry(r, h, sides), m, x, y, z), 0, 0, tilt);
    const ball = (r, m, x, y, z) => mesh(new THREE.SphereGeometry(r, 14, 10), m, x, y, z);
    const torus = (r, t, m, x, y, z, arc = TAU) => mesh(new THREE.TorusGeometry(r, t, 8, 36, arc), m, x, y, z);
    const gem = (r, m, x, y, z, sx = 1, sy = 1.6, sz = 1) => sized(mesh(new THREE.OctahedronGeometry(r), m, x, y, z), sx, sy, sz);
    const both = fn => [-1, 1].forEach(fn);

    return {
        parts, moving, big, mat,
        // Large pieces behind: drawn smaller in a fight, so they never cover the wearer or the rival
        back(...o) { big.push(...o); return o[0]; }, metal, glow, mesh, add, group, turned, sized, cone, ball, torus, gem, both,
        // A cap over the top of the head, ending above the brows
        helm(m, rim) {
            add(sized(mesh(new THREE.SphereGeometry(1, 36, 12, 0, TAU, 0, PI * 0.25), m), 1.25, 1.03, 0.95));
            if (rim) add(sized(turned(torus(0.707, 0.05, rim, 0, 0.73, 0), PI / 2, 0, 0), 1.25, 0.95, 1));
        },
        pauldrons(m, trim, spikes) {
            both(s => {
                const g = group(s * 1.08, 0.36, 0);
                g.rotation.z = -s * 0.55;
                g.add(sized(mesh(new THREE.SphereGeometry(0.42, 20, 10, 0, TAU, 0, PI * 0.55), m), 1.1, 0.9, 1.2), turned(torus(0.43, 0.04, trim, 0, -0.04, 0), PI / 2, 0, 0));
                if (spikes) [[0, 0.42, 0], [s * 0.24, 0.3, 0]].forEach(([x, y, z]) => g.add(cone(0.09, 0.36, trim, x, y, z, -s * x * 1.5, 6)));
            });
        },
        // Armour round the lower body, below the mouth
        plate(m, trim, stone) {
            add(sized(mesh(new THREE.SphereGeometry(1, 36, 8, 0, TAU, PI * 0.63, PI * 0.2), m), 1.24, 1.02, 0.95));
            add(sized(turned(torus(0.92, 0.04, trim, 0, -0.4, 0), PI / 2, 0, 0), 1.25, 0.96, 1));
            add(gem(0.14, stone, 0, -0.56, 0.86, 1, 1.3, 0.6));
        },
        cape(m, trim, length = 1.35, wide = 1.4) {
            const g = group(0, 0.35, -0.1);
            const cloth = m.clone(); cloth.side = THREE.DoubleSide;
            const sheet = mesh(new THREE.CylinderGeometry(1.14, wide, length, 28, 1, true, PI * 0.6, PI * 0.8), cloth, 0, -length / 2 + 0.15, 0);
            sheet.scale.z = 0.86;
            g.add(sheet);
            if (trim) g.add(sized(turned(torus(1.14, 0.06, trim, 0, 0.15, 0, PI * 0.8), PI / 2, 0, PI * 1.1), 1, 0.86, 1));
            moving.push(t => { g.rotation.x = 0.1 + Math.sin(t * 2.3) * 0.05; });
        },
        // Wings made of blades fanned out from the back; spread is how high the fan reaches
        wings(m, blades = 5, long = 1.5, spread = 1.5, width = 0.17) {
            both(s => {
                const g = group(s * 0.55, 0.25, -0.72);
                big.push(g);
                for (let i = 0; i < blades; i++) {
                    const u = i / Math.max(1, blades - 1), a = -0.25 + u * spread, len = long * (0.65 + 0.35 * u);
                    const b = gem(1, m, s * Math.cos(a) * len * 0.62, Math.sin(a) * len * 0.62, -i * 0.02, len * 0.6, width, 0.04);
                    b.rotation.z = s * a;
                    g.add(b);
                }
                moving.push(t => { g.rotation.y = s * (0.22 + Math.sin(t * 2.6) * 0.14); });
            });
        },
        crown(m, stone, points = 7, high = 0.42, r = 0.55, y = 0.9) {
            add(turned(torus(r, 0.06, m, 0, y, 0), PI / 2, 0, 0));
            for (let i = 0; i < points; i++) {
                const a = i / points * TAU + PI / 2, h = high * (i ? 0.7 : 1.25);
                add(cone(0.1, h, m, Math.cos(a) * r, y + h / 2, Math.sin(a) * r, 0, 6));
                if (i % 2 === 0) add(ball(0.055, stone, Math.cos(a) * r, y + h + 0.04, Math.sin(a) * r));
            }
        },
        // Pieces that circle the fighter
        orbit(make, count, radius, y, speed, bob = 0.12) {
            const g = group(0, y, 0), list = [...Array(count)].map((_, i) => { const o = make(i); g.add(o); return o; });
            moving.push(t => list.forEach((o, i) => { const a = t * speed + i / count * TAU; o.position.set(Math.cos(a) * radius, Math.sin(t * 2 + i * 1.7) * bob, Math.sin(a) * radius); o.rotation.y = -a; }));
        },
        horns(m, size = 1, out = 0.75) {
            both(s => { add(cone(0.2 * size, 0.6 * size, m, s * out, 0.94, 0, -s * 0.55, 8), cone(0.12 * size, 0.5 * size, m, s * (out + 0.22 * size), 1.3, 0, s * 0.15, 8)); });
        },
        scarf(m, tail = 1) {
            add(sized(turned(torus(1.02, 0.14, m, 0, -0.47, 0), PI / 2, 0, 0), 1.2, 0.92, 1));
            const g = group(0.95, -0.42, -0.45);
            g.add(sized(mesh(new THREE.BoxGeometry(0.34, 0.12, 1), m, 0.12, 0, -0.45 * tail), 1, 1, tail));
            moving.push(t => { g.rotation.y = -0.6 + Math.sin(t * 3.1) * 0.12; g.rotation.x = Math.sin(t * 4.2) * 0.08; });
        },
        flicker(o, amount = 0.08, rate = 11) { const base = o.scale.clone(); moving.push(t => { o.scale.y = base.y * (1 + Math.sin(t * rate + o.position.x * 9) * amount); }); },
    };
}

// --- the outfits ------------------------------------------------------------------------------------------------
// [name, body colour, body options, build, keep the fighter's own feature]
const SKINS = {
    fire: {
        everyday: ['Campfire', 0xFF8A55, {}, k => {
            k.scarf(k.mat(0xB8322A, 0.95), 1.2);
            k.both(s => { const f = k.add(k.cone(0.14, 0.5, k.glow(0xFF9A2A), s * 1.14, 0.55, -0.1, -s * 0.9)); k.flicker(f, 0.15); });
        }, true],
        armoured: ['Forge guard', 0xE86A3A, {}, k => {
            const iron = k.metal(0x4A3E48), gold = k.metal(0xE0A23C), hot = k.glow(0xFF7A1E, 1);
            k.helm(iron, gold); k.horns(gold, 1.1); k.pauldrons(iron, gold, true); k.plate(iron, gold, hot);
            const crest = k.add(k.cone(0.2, 0.75, hot, 0, 1.35, 0)); k.flicker(crest, 0.18);
        }],
        legend: ['Phoenix', 0xC9304A, { clearcoat: 0.6 }, k => {
            const gold = k.metal(0xFFC24A), rose = k.glow(0xFF2E62, 0.85), hot = k.glow(0xFFB02E, 0.9);
            k.wings(rose, 7, 2.1, 1.7, 0.16); k.wings(hot, 4, 1.25, 0.9, 0.12);
            k.crown(gold, hot, 5, 0.4, 0.42, 0.94);
            [[0, 1.75, -0.2, 0], [-0.3, 1.6, -0.3, 0.5], [0.3, 1.6, -0.3, -0.5]].forEach(([x, y, z, a]) => { const f = k.add(k.cone(0.12, 0.85, rose, x, y, z, a)); k.flicker(f, 0.2); });
            for (let i = -1; i <= 1; i++) k.add(k.turned(k.gem(1, i ? rose : hot, i * 0.45, -0.75, -1.25, 0.12, 0.75, 0.04), 1.15, 0, -i * 0.45));
        }],
    },
    ice: {
        everyday: ['Snow day', 0xCBEAFF, {}, k => {
            const wool = k.mat(0x3F6FC8, 0.98), fluff = k.mat(0xFFFFFF, 1);
            k.helm(wool); k.add(k.sized(k.turned(k.torus(0.707, 0.12, fluff, 0, 0.74, 0), PI / 2, 0, 0), 1.25, 0.95, 1), k.ball(0.27, fluff, 0, 1.24, 0));
            k.both(s => k.add(k.sized(k.ball(0.3, fluff, s * 1.22, 0.06, 0), 0.7, 1, 1)));
            k.scarf(wool, 1);
        }],
        armoured: ['Glacier knight', 0xA9DCF5, { clearcoat: 0.7, clearcoatRoughness: 0.2 }, k => {
            const steel = k.metal(0x7FA9D6), ice = k.mat(0xE4FAFF, 0.08, { metalness: 0.2, emissive: 0x3D8FD0, emissiveIntensity: 0.35 });
            k.helm(steel, ice); k.pauldrons(steel, ice, true); k.plate(steel, ice, k.glow(0x6FD6FF, 0.9));
            [[0, 1.45, 0.75, 0], [-0.4, 1.22, 0.5, 0.45], [0.4, 1.22, 0.5, -0.45]].forEach(([x, y, h, a]) => k.add(k.turned(k.gem(0.16, ice, x, y, 0, 0.8, h * 4, 0.8), 0, 0, a)));
            [[-0.6, 0.55], [0, 0.75], [0.6, 0.55]].forEach(([x, y]) => k.add(k.turned(k.gem(0.24, ice, x, y, -0.95, 1, 3.2, 1), -0.75, 0, -x * 0.6)));
        }],
        legend: ['Aurora crown', 0x8FE8D2, { clearcoat: 0.8, clearcoatRoughness: 0.15 }, k => {
            const silver = k.metal(0xE8F4FF), teal = k.glow(0x35E0B0, 0.6), violet = k.glow(0x9A7BFF, 0.5);
            k.crown(silver, teal, 9, 0.75, 0.6, 0.88);
            k.cape(k.mat(0x1F6F74, 0.6, { emissive: 0x0F5F55, emissiveIntensity: 0.5 }), silver, 1.7, 1.75);
            k.orbit(i => k.gem(0.17, i % 2 ? teal : violet, 0, 0, 0, 0.7, 2.2, 0.7), 7, 1.95, 0.55, 0.7, 0.2);
        }],
    },
    volt: {
        everyday: ['Courier', 0xFFD84A, {}, k => {
            const leather = k.mat(0x3A3550, 0.7), lens = k.glow(0x58B8FF, 0.7), brass = k.metal(0xE8B23C);
            k.add(k.sized(k.turned(k.torus(0.76, 0.07, leather, 0, 0.68, 0), PI / 2 - 0.12, 0, 0), 1.3, 0.98, 1));
            k.both(s => k.add(k.torus(0.2, 0.06, brass, s * 0.3, 0.72, 0.74), k.sized(k.ball(0.17, lens, s * 0.3, 0.72, 0.73), 1, 1, 0.4)));
            k.add(k.mesh(new THREE.BoxGeometry(1.15, 0.9, 0.45), leather, 0, 0.1, -1.02), k.mesh(new THREE.BoxGeometry(0.3, 0.24, 0.1), lens, 0, 0.2, -1.28), k.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), brass, 0.45, 0.95, -1.0), k.ball(0.11, lens, 0.45, 1.45, -1.0));
        }, true],
        armoured: ['Dynamo', 0xF5C02A, {}, k => {
            const dark = k.metal(0x2F3A5C), copper = k.metal(0xD9822A), arc = k.glow(0xFFF06A, 0.9);
            k.helm(dark, copper); k.plate(dark, copper, arc);
            k.both(s => {
                const g = k.group(s * 1.28, 0.45, -0.1);
                g.rotation.z = -s * 0.4;
                for (let i = 0; i < 4; i++) g.add(k.turned(k.torus(0.3 - i * 0.035, 0.065, copper, 0, i * 0.17, 0), PI / 2, 0, 0));
                g.add(k.ball(0.15, arc, 0, 0.78, 0));
                const fin = k.add(k.gem(0.2, arc, s * 0.55, 1.3, 0, 0.45, 2.6, 0.25)); fin.rotation.z = -s * 0.55;
            });
        }],
        legend: ['Storm lord', 0x3B4FA8, { clearcoat: 0.5 }, k => {
            const gold = k.metal(0xFFD24A), bolt = k.glow(0x9BFF5A, 0.95), white = k.glow(0xEFFFD0, 0.9);
            k.crown(gold, white, 5, 0.55, 0.46, 0.93);
            k.both(s => {
                const g = k.group(s * 0.7, 0.3, -0.8);
                k.back(g);
                [[0, 0], [0.62, 0.62], [0.48, 0.72], [1.3, 1.5], [0.95, 0.55], [1.18, 0.5], [0.45, -0.15]].forEach(([x, y], i, all) => {
                    if (!i) return;
                    const [px, py] = all[i - 1], len = Math.hypot(x - px, y - py), bar = k.mesh(new THREE.BoxGeometry(len + 0.1, 0.13, 0.07), bolt, s * (px + x) / 2, (py + y) / 2, 0);
                    bar.rotation.z = Math.atan2(y - py, s * (x - px));
                    g.add(bar);
                });
                k.moving.push(t => { g.rotation.y = s * (0.2 + Math.sin(t * 3.4) * 0.12); });
            });
            k.orbit(i => { const d = k.turned(k.mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.13, 12), gold), PI / 2, 0, 0), g = new THREE.Group(); g.add(d, k.sized(k.ball(0.12, i % 2 ? bolt : white, 0, 0, 0.06), 1, 1, 0.5)); return g; }, 5, 1.9, 0.35, 1.3);
        }],
    },
    cosmic: {
        everyday: ['Stargazer', 0x9C86E8, {}, k => {
            const night = k.mat(0x2E2A72, 0.9), star = k.glow(0xFFE79A, 0.8);
            k.add(k.turned(k.mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.07, 32), night, 0, 0.9, 0), 0, 0, -0.08), k.cone(0.55, 1.25, night, 0.1, 1.52, 0, -0.18, 24), k.turned(k.torus(0.5, 0.06, star, 0.02, 1.0, 0), PI / 2, 0, -0.18));
            k.add(k.gem(0.13, star, 0.26, 2.22, 0, 1, 1.4, 0.5), k.gem(0.09, star, -0.12, 1.4, 0.45, 1, 1.4, 0.4), k.gem(0.07, star, 0.3, 1.62, 0.34, 1, 1.4, 0.4));
            k.cape(night, star, 1.1, 1.3);
        }],
        armoured: ['Moon warden', 0x8F7BD8, { clearcoat: 0.5 }, k => {
            const silver = k.metal(0xC9CCEA), deep = k.metal(0x3A3478), moon = k.glow(0xFFF4C8, 0.75);
            k.helm(deep, silver); k.pauldrons(silver, deep); k.plate(deep, silver, moon);
            k.add(k.turned(k.torus(0.62, 0.11, moon, 0, 1.55, -0.05, PI * 1.25), 0, 0, -PI * 1.12));
            k.both(s => k.add(k.turned(k.torus(0.42, 0.07, silver, s * 1.42, 0.3, -0.2, PI * 1.3), 0, 0, s > 0 ? -PI * 0.65 : PI * 0.35)));
        }],
        legend: ['Nebula sage', 0x5A2A8A, { clearcoat: 0.7 }, k => {
            const gold = k.metal(0xFFCB6A), rose = k.glow(0xFF6AD0, 0.75), pale = k.glow(0xFFD6F4, 0.85);
            const inner = k.turned(k.torus(1.75, 0.055, gold, 0, 0.55, -0.85), 0.18, 0, 0), outer = k.turned(k.torus(2.1, 0.028, rose, 0, 0.55, -0.9), 0.18, 0, 0);
            k.add(inner, outer); k.back(inner, outer);
            for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const ray = k.back(k.add(k.gem(0.14, pale, Math.cos(a) * 1.75, 0.55 + Math.sin(a) * 1.75, -0.85, 0.7, 1.8, 0.4))); ray.rotation.z = a - PI / 2; }
            k.cape(k.mat(0x2A0F52, 0.7, { emissive: 0x3A1066, emissiveIntensity: 0.6 }), gold, 1.5, 1.6);
            k.crown(gold, pale, 5, 0.35, 0.4, 0.95);
            k.orbit(i => { const g = new THREE.Group(); g.add(k.ball([0.22, 0.15, 0.18][i], [rose, pale, gold][i], 0, 0, 0)); if (!i) g.add(k.turned(k.torus(0.34, 0.025, gold, 0, 0, 0), PI / 2 - 0.4, 0, 0)); return g; }, 3, 1.95, 0.2, 0.9, 0.3);
        }],
    },
    nature: {
        everyday: ['Gardener', 0xB6E89A, {}, k => {
            const straw = k.mat(0xE0BC68, 1), ribbon = k.mat(0x4C8A45, 0.9), petal = k.mat(0xFFD0E4);
            k.add(k.turned(k.mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.09, 36), straw, 0, 0.82, -0.05), -0.1, 0, 0));
            k.add(k.sized(k.mesh(new THREE.SphereGeometry(0.72, 24, 12, 0, TAU, 0, PI / 2), straw, 0, 0.84, -0.05), 1.15, 0.85, 1), k.turned(k.torus(0.8, 0.07, ribbon, 0, 0.92, -0.05), PI / 2, 0, 0));
            for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.add(k.ball(0.12, petal, 0.62 + Math.cos(a) * 0.15, 1.02 + Math.sin(a) * 0.15, 0.55)); }
            k.add(k.ball(0.1, k.mat(0xFFD84A), 0.62, 1.02, 0.63));
        }],
        armoured: ['Bark guardian', 0x8CCB6A, {}, k => {
            const bark = k.mat(0x7A5434, 0.95, { flatShading: true }), moss = k.mat(0x4C8A45, 0.9), sap = k.glow(0xC8FF7A, 0.8);
            k.helm(bark, moss); k.pauldrons(bark, moss, true); k.plate(bark, moss, sap);
            k.both(s => {
                const g = k.group(s * 0.55, 0.9, 0);
                const limb = (r, h, x, y, a) => { const o = k.mesh(new THREE.CylinderGeometry(r * 0.6, r, h, 7), bark, x, y, 0); o.rotation.z = a; g.add(o); };
                limb(0.13, 0.85, s * 0.2, 0.38, -s * 0.5); limb(0.08, 0.55, s * 0.55, 0.72, -s * 1.15); limb(0.07, 0.5, s * 0.34, 0.98, -s * 0.1);
                [[0.82, 0.86], [0.36, 1.26], [0.6, 1.0]].forEach(([x, y]) => g.add(k.sized(k.ball(0.17, moss, s * x, y, 0), 1, 0.65, 0.8)));
            });
        }],
        legend: ['Elder bloom', 0xF6D67A, { clearcoat: 0.4 }, k => {
            const leaf = k.glow(0xFFAE3A, 0.45), petal = k.glow(0xFF7A5C, 0.5), gold = k.metal(0xFFD36A);
            k.both(s => {
                const g = k.group(s * 0.55, 0.2, -0.78);
                k.back(g);
                g.add(k.turned(k.sized(k.ball(1, leaf, s * 0.95, 0.75, 0), 1.0, 0.62, 0.05), 0, 0, s * 0.6), k.turned(k.sized(k.ball(1, petal, s * 0.8, -0.3, 0), 0.72, 0.42, 0.05), 0, 0, -s * 0.45), k.turned(k.sized(k.ball(1, gold, s * 0.95, 0.75, 0.05), 0.5, 0.09, 0.03), 0, 0, s * 0.6));
                k.moving.push(t => { g.rotation.y = s * (0.25 + Math.sin(t * 2.2) * 0.3); });
            });
            for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.add(k.turned(k.sized(k.ball(1, i % 2 ? petal : leaf, Math.cos(a) * 0.62, 0.98, Math.sin(a) * 0.55), 0.24, 0.13, 0.16), Math.sin(a) * 0.5, -a, 0.5)); }
            k.add(k.ball(0.2, gold, 0, 1.12, 0));
            k.orbit(i => k.sized(k.ball(1, i % 3 ? petal : leaf, 0, 0, 0), 0.17, 0.05, 0.11), 9, 1.85, 0.2, 0.8, 0.5);
        }],
    },
    void: {
        everyday: ['Night walker', 0x7A5AB8, {}, k => {
            const cloth = k.mat(0x241B3E, 0.98);
            k.add(k.sized(k.mesh(new THREE.SphereGeometry(1, 36, 16, 0, TAU, 0, PI * 0.27), cloth), 1.29, 1.08, 1));
            k.add(k.sized(k.mesh(new THREE.SphereGeometry(1, 36, 16, PI, PI, PI * 0.2, PI * 0.55), cloth), 1.27, 1.05, 0.98));
            k.add(k.cone(0.34, 0.95, cloth, 0, 1.18, -0.45, 0, 10)).rotation.x = -0.75;
            k.scarf(k.mat(0xA048F0, 0.9), 1.6);
        }],
        armoured: ['Umbral blade', 0x6A48A8, {}, k => {
            const black = k.metal(0x1E1830), edge = k.metal(0x8A6AC8), eye = k.glow(0xC070FF, 1);
            k.helm(black, edge); k.pauldrons(black, edge, true); k.plate(black, edge, eye); k.horns(black, 1.25);
            k.both(s => { const b = k.add(k.gem(0.17, edge, s * 0.62, 0.45, -1.0, 0.55, 6, 0.25)); b.rotation.set(0, 0, -s * 0.62); k.add(k.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 8), eye, s * 1.3, 1.42, -1.0)).rotation.z = -s * 0.62; });
        }],
        legend: ['Eclipse king', 0x2A1030, { clearcoat: 0.8, clearcoatRoughness: 0.25 }, k => {
            const gold = k.metal(0xE8A040), blood = k.glow(0xFF2E5A, 0.95), dark = k.mat(0x14060E, 0.9);
            const disc = k.mesh(new THREE.CircleGeometry(1.45, 48), new THREE.MeshBasicMaterial({ color: 0x0C0208, transparent: true, opacity: 0.8, depthWrite: false }), 0, 0.75, -1.15), rim = k.torus(1.52, 0.09, blood, 0, 0.75, -1.15);
            disc.castShadow = false;
            k.add(disc, rim); k.back(disc, rim);
            for (let i = 0; i < 7; i++) { const a = PI * (i / 6); const ray = k.back(k.add(k.gem(0.12, blood, Math.cos(a) * 1.85, 0.75 + Math.sin(a) * 1.85, -1.15, 0.6, 3.2, 0.3))); ray.rotation.z = a - PI / 2; }
            k.crown(gold, blood, 7, 0.55, 0.52, 0.92);
            k.cape(dark, blood, 1.75, 1.85);
            k.orbit(i => k.gem(0.15, i % 2 ? blood : gold, 0, 0, 0, 0.5, 2, 0.25), 6, 1.95, -0.1, -0.9, 0.25);
        }],
    },
    light: {
        everyday: ['Morning', 0xFFE9B0, {}, k => {
            const cream = k.mat(0xFFF6E0, 0.95), sky = k.mat(0x5A9BE8, 0.9), sun = k.glow(0xFFC21A, 0.6);
            k.add(k.turned(k.sized(k.ball(0.72, sky, -0.2, 1.02, -0.05), 1.3, 0.42, 1.15), 0, 0, 0.18), k.ball(0.1, sky, -0.32, 1.35, -0.05));
            k.add(k.gem(0.17, sun, 0.55, 1.12, 0.5, 1, 1.5, 0.4), k.gem(0.17, sun, 0.55, 1.12, 0.49, 1, 1.5, 0.4));
            k.parts[k.parts.length - 1].rotation.z = PI / 2;
            k.scarf(cream, 1.1);
        }, true],
        armoured: ['Dawn paladin', 0xFFD982, { clearcoat: 0.5 }, k => {
            const gold = k.metal(0xF0B030), white = k.metal(0xF6F1E4), sun = k.glow(0xFFC940, 0.9);
            k.helm(white, gold); k.pauldrons(white, gold); k.plate(white, gold, sun);
            k.both(s => { for (let i = 0; i < 3; i++) k.add(k.gem(1, white, s * (1.28 + i * 0.1), 0.85 + i * 0.26, -0.1, 0.11, 0.5 - i * 0.07, 0.04)).rotation.z = -s * (0.55 + i * 0.18); });
            k.add(k.gem(0.16, sun, 0, 1.3, 0.1, 0.9, 2.6, 0.5));
            k.cape(k.mat(0x2F6AC8, 0.8), gold, 1.35, 1.4);
        }],
        legend: ['Seraph', 0xFFF4EA, { clearcoat: 0.6 }, k => {
            const rose = k.glow(0xFF8A6A, 0.55), pearl = k.glow(0xFFE2D0, 0.25), gold = k.metal(0xFFC870);
            k.wings(pearl, 7, 2.3, 1.55, 0.18);
            k.both(s => { const g = k.group(s * 0.5, -0.25, -0.75); k.back(g); for (let i = 0; i < 4; i++) g.add(k.turned(k.gem(1, rose, s * (0.65 - i * 0.04), -0.2 - i * 0.2, -i * 0.02, 0.75 - i * 0.08, 0.13, 0.04), 0, 0, -s * (0.25 + i * 0.22))); k.moving.push(t => { g.rotation.y = s * (0.2 + Math.sin(t * 2.6 - 0.6) * 0.12); }); });
            k.add(k.turned(k.torus(0.62, 0.055, k.glow(0xFFB070, 0.9), 0, 1.45, 0), PI / 2 - 0.25, 0, 0), k.turned(k.torus(0.9, 0.03, gold, 0, 1.55, 0), PI / 2 - 0.25, 0, 0));
            k.plate(k.metal(0xF6F1E4), gold, rose);
        }],
    },
};

export const skinName = (element, tier) => SKINS[element][tier][0];  // Lumi fighters only

// What buildLumi needs: the body's colour and a fresh set of parts. null if there is no such skin
export function battleLook(element, tier) {
    const skin = SKINS[element] && SKINS[element][tier];
    if (!skin) return null;
    const [name, color, body, build, keep = false] = skin;
    return {
        name, color, body, keep, accessory: null, shoes: null, extra: () => [],
        battle() {
            const k = kit();
            build(k);
            const PIVOT = new THREE.Vector3(0, 0.35, -0.75);
            return {
                parts: k.parts,
                update: t => { for (const move of k.moving) move(t); },
                tuck: s => { for (const o of k.big) { o.position.sub(PIVOT).multiplyScalar(s).add(PIVOT); o.scale.multiplyScalar(s); } },
            };
        },
    };
}
