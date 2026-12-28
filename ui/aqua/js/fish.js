// Schools of fish: they keep together, drift between places, come to look at a calm Lumi and scatter from a rushing one.
import { floorAt, random, rocks, solids, HEART, GARDEN, GATE, TRENCH, PLAZA, LAKE, ABYSS, FORGOTTEN } from './world.js';
import { pillars } from './city.js';
import { keepOut } from './caves.js';

export const SCHOOLS = [
    { name: 'Sunny damsel', n: 34, home: { x: 3, z: 9 }, roam: 13, color: 0xFFC93D, tip: 0xFF8A3D, size: 0.34, speed: 2.1, bold: 1 },
    { name: 'Blue chromis', n: 42, home: { x: 16, z: 18 }, roam: 12, color: 0x3D8BFF, tip: 0x9FE8FF, size: 0.28, speed: 2.6, bold: 0.6 },
    { name: 'Rose anthias', n: 34, home: { x: -22, z: 22 }, roam: 14, color: 0xFF6FA0, tip: 0xFFD0E4, size: 0.32, speed: 2.3, bold: 0.8 },
    // the Coral Kingdom's
    { name: 'Lantern wrasse', n: 30, home: { x: GATE.x, z: GATE.z + 10 }, roam: 9, color: 0xFF8A4D, tip: 0xFFE27A, size: 0.3, speed: 2.4, bold: 0.9 },
    { name: 'Ribbon tang', n: 26, home: HEART, roam: 11, color: 0x5B6CFF, tip: 0xFFD24D, size: 0.4, speed: 2.7, bold: 0.6 },
    { name: 'Petal goby', n: 22, home: GARDEN, roam: 6, color: 0xFF7FB8, tip: 0xFFFFFF, size: 0.24, speed: 1.7, bold: 1 },
    { name: 'Mint chromis', n: 30, home: { x: -24, z: 92 }, roam: 11, color: 0x4FE0B8, tip: 0xE9FFF6, size: 0.27, speed: 2.5, bold: 0.7 },
    // in the trench. low: keeps this near the bottom
    { name: 'Midnight glowfish', n: 30, home: { x: TRENCH.x, z: TRENCH.z }, roam: 12, color: 0x4B7FE8, tip: 0x8FF6FF, size: 0.36, speed: 2.2, bold: 1, low: 9, glows: true },
    // over the plaza of Sunken Atlantis
    { name: 'Mirror sprat', n: 34, home: PLAZA, roam: 9, color: 0xDCEBF2, tip: 0xFFD98A, size: 0.3, speed: 2.8, bold: 0.7 },
    // in the lake under the hill. inside: keeps it out of the rock there
    { name: 'Glass tetra', n: 32, home: { x: LAKE.x - 3, z: LAKE.z + 2 }, roam: 5, color: 0x3F9CC8, tip: 0xE070C8, size: 0.27, speed: 2, bold: 1, glows: true, inside: true },
    // in the clear lagoon of Tropical Paradise. sunny: seen from above the water too
    { name: 'Sunstripe angelfish', n: 30, home: { x: 7, z: -98 }, roam: 6, color: 0xFFD84F, tip: 0x3F6FD8, size: 0.36, speed: 2, bold: 1, sunny: true },
    // near the bottom of the Abyss, and among the wrecks of the Forgotten Ocean
    { name: 'Ember sprat', n: 32, home: { x: ABYSS.x + 6, z: ABYSS.z - 3 }, roam: 9, color: 0xFF8A5A, tip: 0xFFE9A0, size: 0.3, speed: 2.1, bold: 1, low: 9, glows: true },
    { name: 'Pewter moonfish', n: 28, home: { x: FORGOTTEN.x + 6, z: FORGOTTEN.z + 8 }, roam: 10, color: 0xA9BCC8, tip: 0xE9F2D8, size: 0.52, speed: 1.9, bold: 0.7, low: 11 },
];

export function createSchool(def, seed) {
    const rnd = random(seed), start = floorAt(def.home.x, def.home.z);
    const target = { x: def.home.x, y: start / 2, z: def.home.z };
    let next = 0;
    const fish = Array.from({ length: def.n }, () => ({
        x: def.home.x + (rnd() - 0.5) * 5, y: start / 2 + (rnd() - 0.5) * 1.6, z: def.home.z + (rnd() - 0.5) * 5,
        vx: rnd() - 0.5, vy: 0, vz: rnd() - 0.5, fear: 0, size: def.size * (0.8 + rnd() * 0.45), beat: rnd() * 6, wander: rnd() * 6.28,
    }));
    const near = [...rocks, ...solids.map(b => ({ ...b, rx: b.r, ry: b.r, rz: b.r })), ...pillars.map(p => ({ x: p.x, y: p.y + p.h / 2, z: p.z, rx: p.r, ry: p.h / 2, rz: p.r }))].filter(r => Math.hypot(r.x - def.home.x, r.z - def.home.z) < def.roam + 8);
    const school = { def, fish, target, mood: 'roaming', scatters: 0 };

    // lumi: { x, y, z, speed, wet }. giants: [{ x, y, z, r }], big animals the school opens up for
    let stray = null, alone = 0, leave = 6 + rnd() * 14;
    school.step = (dt, lumi, giants = []) => {
        // now and then one goes off to look at something by itself, then thinks better of it
        if (stray && (alone -= dt) < 0) stray = null;
        if (!stray && (leave -= dt) < 0) { stray = fish[Math.floor(rnd() * fish.length)]; alone = 5 + rnd() * 6; leave = 14 + rnd() * 20; stray.offX = (rnd() - 0.5) * 9; stray.offZ = (rnd() - 0.5) * 9; }
        school.stray = stray;
        next -= dt;
        if (next < 0) {
            next = 7 + rnd() * 8;
            const a = rnd() * 6.28, d = rnd() * def.roam;
            target.x = def.home.x + Math.cos(a) * d; target.z = def.home.z + Math.sin(a) * d;
            const floor = floorAt(target.x, target.z);
            target.y = floor + (def.low || -0.9 - floor) * (0.3 + rnd() * 0.45);
        }
        let cx = 0, cy = 0, cz = 0, ax = 0, ay = 0, az = 0;
        for (const f of fish) { cx += f.x; cy += f.y; cz += f.z; ax += f.vx; ay += f.vy; az += f.vz; }
        const n = fish.length;
        cx /= n; cy /= n; cz /= n; ax /= n; ay /= n; az /= n;
        const away = lumi.wet ? Math.hypot(cx - lumi.x, cy - lumi.y, cz - lumi.z) : 99;
        const curious = away < 9 && lumi.speed < 2.2;
        let scared = 0;
        for (const f of fish) {
            f.wander += (rnd() - 0.5) * dt * 6;
            const goal = curious ? lumi : target, pull = curious ? 0.35 * def.bold : 0.22;
            let fx = (goal.x - f.x) * pull + (cx - f.x) * 0.5 + (ax - f.vx) * 0.8 + Math.cos(f.wander) * 0.9;
            let fy = (goal.y - f.y) * pull + (cy - f.y) * 0.7 + (ay - f.vy) * 0.8;
            let fz = (goal.z - f.z) * pull + (cz - f.z) * 0.5 + (az - f.vz) * 0.8 + Math.sin(f.wander) * 0.9;
            if (f === stray && !f.fear) { fx = (cx + f.offX - f.x) * 0.5 + Math.cos(f.wander) * 1.2; fz = (cz + f.offZ - f.z) * 0.5 + Math.sin(f.wander) * 1.2; }
            for (const g of giants) { const dx = f.x - g.x, dy = f.y - g.y, dz = f.z - g.z, d = Math.hypot(dx, dy, dz) || 1, near_ = g.r + 1.6; if (d < near_) { const k = (near_ - d) * 14 / d; fx += dx * k; fy += dy * k * 0.7; fz += dz * k; } }
            for (const o of fish) {
                const dx = f.x - o.x, dy = f.y - o.y, dz = f.z - o.z, d2 = dx * dx + dy * dy + dz * dz;
                if (d2 > 0.0001 && d2 < 0.5) { const k = 1.6 / (d2 + 0.08); fx += dx * k; fy += dy * k; fz += dz * k; }
            }
            const lx = f.x - lumi.x, ly = f.y - lumi.y, lz = f.z - lumi.z, ld = Math.hypot(lx, ly, lz) || 1;
            if (lumi.wet && ld < 1.9) { fx += lx / ld * 9; fy += ly / ld * 5; fz += lz / ld * 9; }  // never touch
            if (lumi.wet && lumi.speed > 5 && ld < 2.4 + lumi.speed * 0.35) f.fear = 1;
            if (f.fear > 0) { scared++; fx += lx / ld * 34 * f.fear; fy += ly / ld * 16 * f.fear; fz += lz / ld * 34 * f.fear; f.fear -= dt * 0.6; }
            for (const r of near) {
                const dx = f.x - r.x, dy = f.y - r.y, dz = f.z - r.z, d = Math.hypot(dx / r.rx, dy / r.ry, dz / r.rz);
                if (d < 1.5 && d > 0.01) { const k = (1.5 - d) * 22; fx += dx / r.rx * k; fy += dy / r.ry * k; fz += dz / r.rz * k; }
            }
            const floor = floorAt(f.x, f.z) + 0.55;
            if (f.y < floor + 0.5) fy += (floor + 0.5 - f.y) * 14;
            if (f.y > -0.8) fy -= (f.y + 0.8) * 14;
            f.vx += fx * dt; f.vy += fy * dt; f.vz += fz * dt;
            const v = Math.hypot(f.vx, f.vy, f.vz) || 1, top = def.speed * (f.fear > 0 ? 1 + 3.2 * f.fear : curious ? 0.7 : 1), k = v > top ? top / v : v < 0.5 ? 0.5 / v : 1;
            f.vx *= k; f.vy *= k * 0.985; f.vz *= k;
            f.x += f.vx * dt; f.y = Math.min(-0.35, Math.max(floor - 0.3, f.y + f.vy * dt)); f.z += f.vz * dt;
            if (def.inside) keepOut(f, 0.7);
            f.beat += dt * (5 + v * k * 4);
        }
        const was = school.mood;
        school.mood = scared > n * 0.15 ? 'scattering' : curious ? 'curious' : 'roaming';
        if (school.mood === 'scattering' && was !== 'scattering') school.scatters++;
    };
    return school;
}
