// The Ember Glade: its ground and what stands on it. No drawing here, so it can be tested on its own.
export const RADIUS = 34;                 // how far Lumi can wander from the middle
export const ARRIVE = { x: 0, z: 23 };    // where Lumi steps out
export const TREE = { x: 0, z: -13, r: 2.7 };   // the ancient tree
export const DEN = { x: 3.2, z: -18.4 };  // behind it, where Kindle hides
export const POND = { x: 17, z: 3, r: 6.4 };
export const RUIN = { x: -17, z: -2 };
export const SEED_HOME = { x: -5.5, z: 6 };
export const EGG_HOME = { x: -17, z: -2 };  // in the middle of the ruin
export const NEST = { x: 8, z: 6, r: 0.9 };
export const BUSHES = [{ x: -9, z: 14 }, { x: 11, z: 17 }, { x: -13, z: -17 }];

export const TREES = [[-24, 13], [-27, -9], [-20, -24], [-6, -30], [15, -26], [25, -17], [29, -4], [27, 16], [15, 29], [-14, 28], [-27, 24], [33, 8], [-33, 3], [8, -33], [22, 25], [-22, -15]]
    .map(([x, z], i) => ({ x, z, r: 1 + (i % 3) * 0.2, h: 8 + (i * 7) % 5 }));
export const ROCKS = [[8, -6, 1.3], [-10, -8, 0.9], [6, 10, 0.7], [-16, 9, 1.5], [13, -14, 1.1], [23, -9, 1.8]].map(([x, z, r]) => ({ x, z, r }));
export const PILLARS = [[-20, -6, 0.8], [-14, -6, 0.8], [-20.5, 2, 0.8], [-13.5, 2.5, 0.8]].map(([x, z, r]) => ({ x, z, r }));

export const TOWERS = [[-58, -62, 30, 4], [-46, -70, 19, 3], [22, -82, 38, 5], [72, -20, 24, 4], [-78, 18, 27, 4.5], [40, 64, 22, 3.5]].map(([x, z, h, r]) => ({ x, z, h, r }));
// floating embers to fly through
export const EMBERS = [[0, 20, 10], [0, 19, -13], [20, 14, 4], [-18, 11, -2], [32, 22, -34], [-40, 26, -30], [-28, 18, 36], [46, 30, 28]].map(([x, y, z]) => ({ x, y, z }));

// leaf drifts over old stones, lanterns for Kindle's flame, and the ring where the wisps dance
export const DRIFTS = [[-22, 9], [11, -20], [20, 15]].map(([x, z]) => ({ x, z }));
export const LANTERNS = [[-10, -3], [6, -15], [-5, 18]].map(([x, z]) => ({ x, z, r: 0.45 }));
export const WISPS = { x: -9, z: -23, r: 4 };

// --- Emberfall: a second land far off to the east, reached through the sky ring ---
export const EMBER = { x: 420, z: 0, radius: 40 };
const at = (x, z, more) => ({ x: EMBER.x + x, z: EMBER.z + z, ...more });
export const KEEPER = at(4, 24, { r: 0.8 });
export const BRAZIERS = [at(-19, 8, { r: 0.9, y: 2 }), at(21, -4, { r: 0.9, y: 2 }), at(2, -22, { r: 3, y: 14, high: true })];
export const ELDER = at(-6, -34, { r: 4.5 });
export const LAVA = [at(-9, -6, { r: 5 }), at(10, 8, { r: 4 }), at(16, -22, { r: 6 }), at(-26, -16, { r: 5 })];
export const SPIRES = [[-32, 6, 2], [30, 14, 2.5], [-22, 26, 1.6], [24, 28, 1.8], [33, -18, 2.4], [-35, -6, 1.7], [14, -36, 2]].map(([x, z, r]) => at(x, z, { r, h: 6 + r * 3 }));
export const VENTS = [at(-12, 14, { r: 3 }), at(14, -10, { r: 3 }), at(-18, -26, { r: 3 })];
export const GATES = {
    glade: { x: 0, y: 24, z: -62, to: 'emberfall', arrive: at(0, 36, { y: 22, yaw: Math.PI }) },
    emberfall: at(0, 56, { y: 24, to: 'glade', arrive: { x: 0, y: 22, z: -46, yaw: 0 } }),
};
// --- Frostfang: a frozen land further east still, through the blue ring ---
export const FROST = { x: 840, z: 0, radius: 40 };
const ice = (x, z, more) => ({ x: FROST.x + x, z: FROST.z + z, ...more });
export const NEVE = ice(5, 24, { r: 0.8 });
export const RIME = ice(0, -26, { r: 2.6 });
export const SEALS = [[-19, 4], [20, -2], [-8, -16]].map(([x, z]) => ice(x, z, { r: 1.2 }));
export const LAKE = ice(-4, 0, { r: 11 });
export const ICICLES = [[-30, 10, 2], [31, 12, 2.4], [-24, -24, 2.6], [25, -22, 2.2], [-34, -8, 1.8], [18, 28, 1.6], [-18, 28, 2]].map(([x, z, r]) => ice(x, z, { r, h: 7 + r * 3 }));
export const FROST_GATES = {
    out: { x: -62, y: 24, z: -12, to: 'frostfang', arrive: ice(0, 36, { y: 22, yaw: Math.PI }) },
    home: ice(0, 56, { y: 24, to: 'glade', arrive: { x: -46, y: 22, z: -10, yaw: Math.PI / 2 } }),
};
// --- the Verdant Wildlands: an old forest further east again, through the gold ring ---
export const WILD = { x: 1260, z: 0, radius: 40 };
const leafy = (x, z, more) => ({ x: WILD.x + x, z: WILD.z + z, ...more });
export const BRACKEN = leafy(-5, 24, { r: 0.8 });
export const FERN = leafy(0, -24, { r: 2.8 });
export const BUDS = [[-20, -2], [19, 4], [10, -18]].map(([x, z]) => leafy(x, z, { r: 1.1 }));
export const POOL_WILD = leafy(-7, 2, { r: 6 });
export const GIANTS = [[-27, 14, 3], [27, 17, 3.2], [-28, -18, 2.6], [31, -20, 2.8], [-13, -32, 2.4], [15, 30, 2.2], [-19, 29, 2.4]].map(([x, z, r]) => leafy(x, z, { r, h: 16 + r * 3 }));
export const WILD_GATES = {
    out: { x: 62, y: 24, z: -10, to: 'wildlands', arrive: leafy(0, 36, { y: 22, yaw: Math.PI }) },
    home: leafy(0, 56, { y: 24, to: 'glade', arrive: { x: 46, y: 22, z: -8, yaw: -Math.PI / 2 } }),
};
// --- Stormreach: bare rock high in the weather, through the violet ring ---
export const STORM = { x: 1680, z: 0, radius: 40 };
const storm = (x, z, more) => ({ x: STORM.x + x, z: STORM.z + z, ...more });
export const GALE = storm(5, 24, { r: 0.8 });
export const VOLT = storm(0, -12, { r: 2.6 });
// rings on top of tall stacks of rock: fly through one and it lights
export const BEACONS = [[-24, -6, 17], [23, -14, 21], [6, -30, 26]].map(([x, z, h]) => storm(x, z, { r: 2.4, h, y: h + 4.5 }));
export const CRAGS = [[-32, 16, 2.6], [30, 18, 3], [-28, -26, 2.2], [31, -30, 2.4], [-14, 30, 1.8], [18, 31, 2]].map(([x, z, r]) => storm(x, z, { r, h: 8 + r * 3 }));
export const STORM_GATES = {
    out: { x: 0, y: 24, z: 62, to: 'stormreach', arrive: storm(0, 36, { y: 22, yaw: Math.PI }) },
    home: storm(0, 56, { y: 24, to: 'glade', arrive: { x: 0, y: 22, z: 46, yaw: Math.PI } }),
};
export const gatesOf = region => (region === 'stormreach' ? [STORM_GATES.home] : region === 'glade' ? [GATES.glade, FROST_GATES.out, WILD_GATES.out, STORM_GATES.out] : region === 'wildlands' ? [WILD_GATES.home] : region === 'frostfang' ? [FROST_GATES.home] : region === 'emberfall' ? [GATES.emberfall] : []);

// --- the Sanctuary: a walled home far to the west, reached on foot through the arches ---
export const SANCT = { x: -420, z: 0, radius: 28 };
const home = (x, z, more) => ({ x: SANCT.x + x, z: SANCT.z + z, ...more });
export const ARCHES = { glade: { x: 8, z: 25, arrive: home(0, 13.5) }, sanctuary: home(0, 23, { arrive: { x: 8, z: 21 } }) };
export const DEN_ICE = home(-17, -11, { r: 2.6 });  // where Rime lives, once it has moved in
export const DEN_LEAF = home(17, -11, { r: 2.6 });  // where Fern lives, once it has moved in
export const DEN_STORM = home(19, -1, { r: 2.6 });  // where Volt lives, once it has moved in
export const PLOTS = [[-9, 8], [9, 8], [-13, -3], [13, -3], [-7, -12], [7, -12]].map(([x, z]) => home(x, z));
export const CARETAKER = home(-4.5, 14, { r: 0.8 });
export const MIRROR = home(0, -8, { r: 1.1 });
export const POOL = home(16, 10, { r: 4 });
export const ROOST = home(-16, 11, { r: 2.4 });
export const HALL = [[-9, -19], [-4.5, -20.5], [4.5, -20.5], [9, -19]].map(([x, z]) => home(x, z, { r: 0.9 }));
// where a resting dragon likes to wander
export const HAUNTS = [home(11, 9), home(-12, 9), home(2, -3), home(-2, 5)];
export const regionOf = x => (x > (WILD.x + STORM.x) / 2 ? 'stormreach' : x > (FROST.x + WILD.x) / 2 ? 'wildlands' : x > (EMBER.x + FROST.x) / 2 ? 'frostfang' : x > EMBER.x / 2 ? 'emberfall' : x < SANCT.x / 2 ? 'sanctuary' : 'glade');
export const centreOf = x => (regionOf(x) === 'glade' ? { x: 0, z: 0, radius: RADIUS } : regionOf(x) === 'sanctuary' ? SANCT : regionOf(x) === 'frostfang' ? FROST : regionOf(x) === 'wildlands' ? WILD : regionOf(x) === 'stormreach' ? STORM : EMBER);

const SOLID = [TREE, NEST, { x: POND.x, z: POND.z, r: POND.r }, ...TREES, ...ROCKS, ...PILLARS, ...BUSHES.map(b => ({ x: b.x, z: b.z, r: 0.8 })), KEEPER, ...BRAZIERS, ELDER, ...LAVA, ...SPIRES, ...LANTERNS, CARETAKER, MIRROR, POOL, ...HALL, NEVE, RIME, ...SEALS, ...ICICLES, DEN_ICE, BRACKEN, FERN, POOL_WILD, ...BUDS, ...GIANTS, DEN_LEAF, GALE, VOLT, ...BEACONS, ...CRAGS, DEN_STORM];

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Gentle rolling ground, flat in the middle, a bowl for the pond and a rise at the edge
export function heightAt(x, z) {
    if (regionOf(x) === 'stormreach') {
        const d = Math.hypot(x - STORM.x, z - STORM.z), h = (Math.sin(x * 0.22) * Math.cos(z * 0.18) + Math.sin(x * 0.09 - z * 0.14)) * 0.5 * smooth(9, 22, d);
        return h - smooth(STORM.radius - 1, STORM.radius + 7, d) * 14;  // the rock falls away into cloud
    }
    if (regionOf(x) === 'wildlands') {
        const d = Math.hypot(x - WILD.x, z - WILD.z), h = (Math.sin(x * 0.19) * Math.cos(z * 0.15) + Math.sin(x * 0.08 + z * 0.13)) * 0.6 * smooth(8, 22, d) + smooth(WILD.radius - 2, WILD.radius + 16, d) * 10;
        return h * smooth(POOL_WILD.r - 1, POOL_WILD.r + 4, Math.hypot(x - POOL_WILD.x, z - POOL_WILD.z));
    }
    if (regionOf(x) === 'frostfang') {
        const d = Math.hypot(x - FROST.x, z - FROST.z), h = (Math.sin(x * 0.16) * Math.cos(z * 0.19) + Math.sin(x * 0.07 - z * 0.12)) * 0.6 * smooth(8, 22, d) + smooth(FROST.radius - 2, FROST.radius + 16, d) * 13;
        return h * smooth(LAKE.r - 1, LAKE.r + 4, Math.hypot(x - LAKE.x, z - LAKE.z));
    }
    if (regionOf(x) === 'sanctuary') return smooth(SANCT.radius + 1, SANCT.radius + 14, Math.hypot(x - SANCT.x, z - SANCT.z)) * 9;
    if (regionOf(x) === 'emberfall') {
        const d = Math.hypot(x - EMBER.x, z - EMBER.z);
        let h = (Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin(x * 0.09 + z * 0.11)) * 0.55 * smooth(8, 20, d) + smooth(EMBER.radius - 2, EMBER.radius + 16, d) * 11;
        for (const l of LAVA) h *= smooth(l.r - 0.5, l.r + 3, Math.hypot(x - l.x, z - l.z));
        return h;
    }
    const d = Math.hypot(x, z);
    let h = (Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.13) + Math.sin(x * 0.07 - z * 0.09)) * 0.45 * smooth(6, 16, d);
    h += smooth(RADIUS - 2, RADIUS + 14, d) * 7;
    const p = Math.hypot(x - POND.x, z - POND.z);
    return h * smooth(POND.r - 1, POND.r + 4, p) - (1 - smooth(POND.r - 3, POND.r + 0.6, p)) * 1.1;
}

// Moves a round body out of anything solid and keeps it in the glade
export function collide(p, radius) {
    for (let pass = 0; pass < 2; pass++) for (const s of SOLID) {
        const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), min = s.r + radius;
        if (d < min) { const k = min / (d || 1); p.x = s.x + (d ? dx : 1) * k; p.z = s.z + dz * k; }
    }
    const c = centreOf(p.x), d = Math.hypot(p.x - c.x, p.z - c.z);
    if (d > c.radius) { p.x = c.x + (p.x - c.x) * c.radius / d; p.z = c.z + (p.z - c.z) * c.radius / d; }
    return p;
}

// Open ground with room for a dragon
export function landable(x, z) { const c = centreOf(x); return Math.hypot(x - c.x, z - c.z) < c.radius - 2 && SOLID.every(s => Math.hypot(x - s.x, z - s.z) > s.r + 1.7); }

// The way to steer round what is between a body and where it is going
export function steer(from, to, radius) {
    let dx = to.x - from.x, dz = to.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    for (const s of SOLID) {
        const ox = s.x - from.x, oz = s.z - from.z, ahead = ox * dx + oz * dz, clear = s.r + radius + 0.3;
        if (ahead <= 0 || ahead > Math.min(len, clear + 4)) continue;
        const side = ox * -dz + oz * dx;            // how far the obstacle sits to the left of the path
        if (Math.abs(side) >= clear) continue;
        const push = (side > 0 ? -1 : 1) * (1 - Math.abs(side) / clear) * 1.8;
        dx += -dz * push; dz += dx * push;
    }
    const n = Math.hypot(dx, dz) || 1;
    return { x: dx / n, z: dz / n };
}
