// The small lives of the reef, between the schools and the giants: clownfish that will not leave their anemone,
// butterflyfish in pairs, parrotfish scraping the rock, lionfish that fear nobody, rays under a blanket of sand, crabs,
// shrimp, a field of garden eels and clouds of fry over the corals. Nothing here can be hurt or lost. No browser needed.
import { floorAt, random, rocks, noise, inCaves, BEDS } from './world.js';
import { keepClear } from './life.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const ease = (k, dt) => 1 - Math.exp(-dt * k);
// Swims towards a place, slowing down as it gets there
function glide(f, to, speed, dt, quick = 1.6, room = 0.35) {
    const dx = to.x - f.x, dy = to.y - f.y, dz = to.z - f.z, d = Math.hypot(dx, dy, dz) || 1, v = Math.min(speed, d * 1.3) / d, k = ease(quick, dt);
    f.vx += (dx * v - f.vx) * k; f.vy += (dy * v - f.vy) * k; f.vz += (dz * v - f.vz) * k;
    f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (room) keepClear(f, room);
    f.beat += dt * (3.2 + Math.hypot(f.vx, f.vy, f.vz) * 4.5);
    return d;
}
const fish = (p, size, r) => ({ x: p.x, y: p.y, z: p.z, vx: r() - 0.5, vy: 0, vz: r() - 0.5, beat: r() * 6, nod: 0, size, home: { x: p.x, y: p.y, z: p.z }, wait: r() * 6, to: null, away: 0 });

// Good places on the rocks for something to nibble, just outside the stone
const r0 = random(211);
export const NIBBLES = rocks.flatMap((k, i) => k.ry < 0.7 || k.y < -20 ? [] : Array.from({ length: k.rx > 1.6 ? 3 : 1 }, () => {
    const a = r0() * 6.28, up = 0.1 + r0() * 0.6, f = Math.sqrt(1 - up * up), out = 1.02; return { x: k.x + Math.cos(a) * f * (k.rx * out + 0.45), y: k.y + up * (k.ry * out + 0.45), z: k.z + Math.sin(a) * f * (k.rz * out + 0.45), inX: -Math.cos(a), inZ: -Math.sin(a), rock: i };
})).filter(p => p.y < -1.8 && p.y > floorAt(p.x, p.z) + 0.4 && inCaves(p.x, p.z) > 1.1 && !rocks.some(o => Math.hypot((p.x - o.x) / o.rx, (p.y - o.y) / o.ry, (p.z - o.z) / o.rz) < 1));

// Level sand with nothing on it, for those who lie on it
function sands(n, seed, ok) {
    const r = random(seed), list = [];
    for (let i = 0; i < 9000 && list.length < n; i++) {
        const isle = r() < 0.22, x = isle ? 6 + (r() - 0.5) * 80 : (r() - 0.5) * 96, z = isle ? -97 + (r() - 0.5) * 34 : 4 + r() * 106, y = floorAt(x, z), slope = Math.abs(floorAt(x + 1, z) - floorAt(x - 1, z)) + Math.abs(floorAt(x, z + 1) - floorAt(x, z - 1));
        if (y > -2.6 || y < -16 || slope > 0.75 || inCaves(x, z) < 1.2 || rocks.some(o => Math.hypot(x - o.x, z - o.z) < Math.max(o.rx, o.rz) + 1.2) || !ok(x, y, z, list)) continue;
        list.push({ x, y, z });
    }
    return list;
}

export function createReef({ anemones = [] } = {}) {
    const r = random(223), events = [], say = (kind, p, size) => { if (events.length < 12) events.push({ kind, x: p.x, y: p.y, z: p.z, size }); };
    const clowns = anemones.flatMap((a, i) => Array.from({ length: 1 + (i % 3 !== 0) }, (_, k) => ({ ...fish({ x: a.x, y: a.y + a.s, z: a.z }, 0.17 + (1 - k) * 0.05, r), bed: a, k, brave: r(), hidden: 0 })));
    const butterflies = Array.from({ length: 14 }, (_, i) => { const at = NIBBLES[Math.floor(((i >> 1) + 0.5) / 7 * NIBBLES.length)]; return { ...fish(at, 0.24, r), mate: i ^ 1, first: i % 2 === 0 }; });
    const parrots = Array.from({ length: 8 }, (_, i) => fish(NIBBLES[Math.floor((i + 0.2) / 8 * NIBBLES.length)], 0.46 + r() * 0.16, r));
    const lions = Array.from({ length: 5 }, (_, i) => fish(NIBBLES[Math.floor((i + 0.7) / 5 * NIBBLES.length)], 0.4 + r() * 0.08, r));
    const lying = sands(26, 227, (x, y, z, l) => l.every(o => Math.hypot(o.x - x, o.z - z) > 7) && noise(x * 0.13, z * 0.13, 5) < 0.6);
    const rays = lying.slice(0, 7).map((p, i) => ({ ...p, vx: 0, vy: 0, vz: 0, yaw: r() * 6.28, beat: r() * 6, size: 0.75 + r() * 0.4, state: 'rest', wait: 15 + r() * 50, at: i, to: null, sunk: 1, flap: 0 }));
    const walkers = (n, seed, size) => sands(n, seed, () => true).map(p => ({ ...p, home: { ...p }, yaw: r() * 6.28, beat: r() * 6, size: size * (0.75 + r() * 0.5), wait: r() * 4, go: 0, sunk: 0 }));
    const crabs = walkers(26, 229, 0.42), shrimps = walkers(26, 233, 0.3);
    // eels: three gardens of them
    const eels = [], gardens = sands(3, 239, (x, y, z, l) => y < -4 && l.every(o => Math.hypot(o.x - x, o.z - z) > 26) && Math.abs(x) < 34 && rocks.every(o => Math.hypot(o.x - x, o.z - z) > Math.max(o.rx, o.rz) + 3.4) && z < 50 && BEDS.every(b => Math.hypot(b.x - x, b.z - z) > 6.5));
    for (const g of gardens) for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * 3.1 + 0.2, x = g.x + Math.cos(a) * d, z = g.z + Math.sin(a) * d, y = floorAt(x, z); if (!rocks.some(o => Math.hypot(x - o.x, z - o.z) < Math.max(o.rx, o.rz) + 0.4)) eels.push({ x, y, z, out: 1, size: 0.75 + r() * 0.5, beat: r() * 6, yaw: 2.2 + r() * 0.7, shy: 2.6 + r() * 1.8 }); }
    // fry: a place each, over a rock with coral on it
    const fry = rocks.filter((k, i) => k.y + k.ry < -2.6 && k.y + k.ry > -15 && k.ry > 0.8 && inCaves(k.x, k.z) > 1.1 && i % 3 === 0).slice(0, 18).map(k => ({ x: k.x, y: k.y + k.ry + 0.5, z: k.z, wide: Math.min(2, k.rx * 0.8) }));

    const reef = {
        clowns, butterflies, parrots, lions, rays, crabs, shrimps, eels, fry, gardens, events,
        // lumi: { x, y, z, speed, wet }. giants: [{ x, y, z, r }], who the small ones also hide from
        step(dt, t, lumi, eye, reach = 60, giants = []) {
            events.length = 0;
            const here = p => flat(p, eye) < reach, rush = lumi.wet && lumi.speed > 4.5, danger = (p, d) => (lumi.wet && away(p, lumi) < (rush ? d * 1.7 : d * 0.35)) || giants.some(g => away(p, g) < g.r + d * 0.5);
            for (const f of clowns) {
                if (!here(f)) continue;
                const b = f.bed, scared = danger(f, 3.4); f.hidden += ((scared ? 1 : 0) - f.hidden) * ease(scared ? 9 : 0.35 + f.brave * 0.5, dt);
                const a = t * (0.5 + f.brave * 0.4) * (f.k ? -1 : 1) + f.home.x * 3, out = 1 - f.hidden, d = b.s * (0.12 + out * (0.42 + 0.16 * Math.sin(t * 0.7 + f.beat * 0.02)));
                glide(f, { x: b.x + Math.cos(a) * d, y: b.y + b.s * (0.34 + out * (0.5 + f.k * 0.2 + 0.12 * Math.sin(t * 0.9 + f.k * 2))), z: b.z + Math.sin(a) * d }, scared ? 4 : 0.75, dt, scared ? 9 : 3, 0);
            }
            for (const f of butterflies) {
                if (!here(f)) continue;
                const mate = butterflies[f.mate]; f.wait -= dt;
                if (danger(f, 2.4)) f.away = 1.4; f.away -= dt;
                if (f.first && (!f.to || f.wait < 0)) { const near = NIBBLES.filter(p => flat(p, f.home) < 13); f.to = near[Math.floor(r() * near.length)] || f.home; f.wait = 6 + r() * 7; }
                if (!f.first) f.to = { x: mate.x - mate.vz * 0.5 - mate.vx * 0.6, y: mate.y + 0.12, z: mate.z + mate.vx * 0.5 - mate.vz * 0.6 };
                if (f.away > 0) { const dx = f.x - lumi.x, dz = f.z - lumi.z, d = Math.hypot(dx, dz) || 1; glide(f, { x: f.x + dx / d * 3, y: f.y + 0.3, z: f.z + dz / d * 3 }, 3.4, dt, 5); f.nod *= 0.9; continue; }
                const d = glide(f, f.to, 1.1, dt); f.nod += ((d < 0.5 && Math.sin(t * 2.3 + f.beat * 0.1) > 0.2 ? 0.55 : 0) - f.nod) * ease(5, dt);
            }
            for (const f of parrots) {
                if (!here(f)) continue;
                f.wait -= dt; if (danger(f, 2.8)) f.wait = Math.min(f.wait, -1);
                if (!f.to || f.wait < 0) { const near = NIBBLES.filter(p => flat(p, f.home) < 17 && (!lumi.wet || away(p, lumi) > 4)); f.to = near[Math.floor(r() * near.length)] || f.home; f.wait = 9 + r() * 9; f.bite = 1.2; }
                const d = glide(f, f.to, rush && away(f, lumi) < 6 ? 4 : 1.5, dt);
                if (d < 0.45) { f.bite -= dt; const k = Math.max(0, Math.sin(Math.max(0, f.bite) * 5.2)); f.nod += (0.35 + k * 0.4 - f.nod) * ease(8, dt); f.vx += f.to.inX * dt * 0.9; f.vz += f.to.inZ * dt * 0.9; if (f.bite < 0) { f.bite = 0.9 + r() * 1.6; say('crumbs', { x: f.x + f.to.inX * 0.4, y: f.y, z: f.z + f.to.inZ * 0.4 }, 0.4); } } else f.nod *= 1 - ease(3, dt);
            }
            for (const f of lions) if (here(f)) { const a = t * 0.07 + f.home.x; glide(f, { x: f.home.x + Math.cos(a) * 1.5, y: f.home.y + 0.3 + Math.sin(t * 0.23 + f.home.z) * 0.4, z: f.home.z + Math.sin(a) * 1.5 }, 0.35, dt, 0.8); }
            for (const f of rays) {
                if (!here(f)) continue;
                f.wait -= dt; const near = lumi.wet && away(f, lumi) < (rush ? 6 : 1.9);
                if (f.state === 'rest') {
                    f.sunk += (1 - f.sunk) * ease(0.5, dt); f.flap += (0 - f.flap) * ease(3, dt); f.y = floorAt(f.x, f.z) + 0.05;
                    if (near || f.wait < 0) { const free = lying.filter((p, i) => i !== f.at && !rays.some(o => o !== f && o.to === p) && flat(p, f) < 40 && flat(p, lumi) > 7); f.to = free[Math.floor(r() * free.length)] || lying[(f.at + 1) % lying.length]; f.state = 'glide'; say('silt', f, 1.6); }
                } else {
                    f.sunk += (0 - f.sunk) * ease(3, dt); f.flap += (1 - f.flap) * ease(2, dt);
                    const to = Math.atan2(f.to.x - f.x, f.to.z - f.z), left = flat(f.to, f), turn = Math.atan2(Math.sin(to - f.yaw), Math.cos(to - f.yaw)); f.yaw += turn * ease(1.4, dt); f.turn = turn;
                    const v = Math.min(near ? 4.5 : 2, 0.4 + left * 0.6) * Math.max(0.35, Math.cos(turn)); f.vx = Math.sin(f.yaw) * v; f.vz = Math.cos(f.yaw) * v; f.x += f.vx * dt; f.z += f.vz * dt;
                    keepClear(f, 0.4); f.y += (floorAt(f.x, f.z) + 0.12 + Math.min(0.9, left * 0.35) - f.y) * ease(2.5, dt); f.y = Math.max(f.y, floorAt(f.x, f.z) + 0.1); f.beat += dt * (2.5 + v * 1.8);
                    if (left < 0.5) { f.state = 'rest'; f.at = lying.indexOf(f.to); f.to = null; f.wait = 25 + r() * 60; say('silt', f, 1.1); }
                }
            }
            for (const list of [crabs, shrimps]) for (const f of list) {
                if (!here(f)) continue;
                const hops = list === shrimps, near = lumi.wet && away(f, lumi) < (rush ? 5 : 2.2); f.wait -= dt;
                if (near && f.go < 0.2) { f.go = 0.9; f.way = Math.atan2(f.x - lumi.x, f.z - lumi.z) + (r() - 0.5); if (r() < 0.3) say('silt', f, 0.35); }
                else if (f.wait < 0) { f.wait = 2 + r() * 7; f.go = 0.4 + r(); f.way = flat(f, f.home) > 2.2 ? Math.atan2(f.home.x - f.x, f.home.z - f.z) : r() * 6.28; }
                if (f.go > 0) { f.go -= dt; const v = (near ? 2.4 : 0.55) * (hops ? 1.2 : 1), x = f.x + Math.sin(f.way) * v * dt, z = f.z + Math.cos(f.way) * v * dt; if (floorAt(x, z) < -1.4 && !rocks.some(o => Math.hypot(x - o.x, z - o.z) < Math.max(o.rx, o.rz) + 0.3)) { f.x = x; f.z = z; } else f.go = 0; const want = hops ? f.way + (near ? Math.PI : 0) : f.way + Math.PI / 2; f.yaw += Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)) * ease(9, dt); f.beat += dt * 26; }
                f.y = floorAt(f.x, f.z) + (hops && f.go > 0 && near ? Math.abs(Math.sin(f.go * 7)) * 0.4 : 0);
            }
            for (const f of eels) { if (!here(f)) continue; const gone = lumi.wet && away(f, lumi) < f.shy * (rush ? 2 : 1) || giants.some(g => away(f, g) < g.r + 1.5); f.out += ((gone ? 0.06 : 1) - f.out) * ease(gone ? 9 : 0.45, dt); }
            return events;
        },
    };
    return reef;
}
