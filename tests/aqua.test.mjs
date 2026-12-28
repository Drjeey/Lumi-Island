// Aqua Adventures: the lagoon with real Jolt, no browser.  Run:  node --test tests/aqua.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhysics } from '../ui/aqua/js/physics.js';
import { joltMemory } from '../ui/battle/js/physics.js';
import { createSwimmer, still, MOVE, CENTRE } from '../ui/aqua/js/swimmer.js';
import { createSchool, SCHOOLS } from '../ui/aqua/js/fish.js';
import { floorAt, rocks, shells, JETTY, GROTTO, TICK, STREAM, STREAMS, EDGE, KINGDOM, inKingdom, GATE, TUNNEL, ROOM, HOUSES, HEART, PALE, CHEST, solids, palms, VAULT, SLAB, CHIMES, PEOPLE, DIGS, BABIES, STANDS, LAGOON_SHELLS } from '../ui/aqua/js/world.js';
import { TURTLES, WHALE, createTurtle, createNeighbours, paleNear, whaleAt } from '../ui/aqua/js/life.js';
import { QUESTS, NAMES, RELICS, MAPS, CREATURES, PLACES, BADGES, GIFTS, TUNE, coinNear, known, clean, talk, wants, errand, digNear, personAt, createChimes } from '../ui/aqua/js/story.js';
import { createBoat, createSub, BOAT, SUB } from '../ui/aqua/js/craft.js';
import { BERTHS, SUBDOCK, PARTS, IRON, COINS, LAMP, LIGHTHOUSE, ISLET, TRENCH, DEEPEST, HALF, shoreOf } from '../ui/aqua/js/world.js';
import { waterAt } from '../ui/aqua/js/waves.js';
import { dive, RINGSTONES } from '../ui/aqua/js/world.js';
import { createRegions, ZONES } from '../ui/aqua/js/regions.js';
import * as A from '../ui/aqua/js/abyss.js';
import * as O from '../ui/aqua/js/oldsea.js';
import * as K from '../ui/aqua/js/skywater.js';
import { createWeather, skyAt, hourAt, WEATHERS } from '../ui/aqua/js/heavens.js';
import * as E from '../ui/aqua/js/extras.js';
import * as N from '../ui/aqua/js/nightlife.js';
import * as G from '../ui/aqua/js/guide.js';
import { layout } from '../ui/aqua/js/touch.js';
import * as C from '../ui/aqua/js/caves.js';
import { createMirrors, mirrorNear, ANSWERS } from '../ui/aqua/js/story.js';
import { CAVES, inCaves } from '../ui/aqua/js/world.js';
import * as T from '../ui/aqua/js/tropics.js';
import { ISLES, POOL, RINGED, LANDING, TROPICS, inTropics, ISLAND_PALMS, RINGDOOR } from '../ui/aqua/js/world.js';
import { shellArea, inCity, CITY, KINGDOM_SHELLS } from '../ui/aqua/js/world.js';
import { WATCHERS, PAGES, WHEELS, STAR, GLOBE, DOORS, SHELF, READING, DRAGON, dragonAt, blocks, pillars, domes } from '../ui/aqua/js/city.js';
import { createWatchers, createWheels, watcherNear, pageNear, wheelNear, PAGE_TEXT } from '../ui/aqua/js/story.js';

const SEA = Math.PI;  // camera yaw that makes "forward" point out to sea (+z)
async function lagoon() {
    const physics = await createPhysics(), lumi = createSwimmer(physics), log = [];
    let t = 0;
    const run = (seconds, input = {}, each) => {
        for (let i = 0; i < seconds * 60; i++) {
            const e = [...lumi.step({ ...still(), yaw: SEA, ...(typeof input === 'function' ? input(i) : input) }, t), ...physics.step(t)];
            log.push(...e); t += 1 / 60;
            assert.ok(Number.isFinite(lumi.x + lumi.y + lumi.z), 'position stays a number');
            if (each) each(i);
        }
    };
    return { physics, lumi, log, run, now: () => t, seen: type => log.filter(e => e.type === type) };
}

test('Lumi walks off the beach, starts swimming by itself, and walks out again', async () => {
    const w = await lagoon(), { lumi } = w;
    w.run(0.5);
    assert.ok(lumi.grounded && lumi.mode === 'land', 'stands on the sand');
    assert.ok(Math.abs(lumi.y - floorAt(lumi.x, lumi.z)) < 0.15, `feet at ${lumi.y}, sand at ${floorAt(lumi.x, lumi.z)}`);
    const modes = [];
    w.run(7, { y: 1 }, () => { if (modes.at(-1) !== lumi.mode) modes.push(lumi.mode); });
    assert.deepEqual(modes, ['land', 'surface'], 'one clean change, no flicker');
    w.run(12, { y: 1, yaw: 0 }, () => { if (modes.at(-1) !== lumi.mode) modes.push(lumi.mode); });
    assert.deepEqual(modes, ['land', 'surface', 'land']);
    assert.ok(lumi.y > 0.2, 'back on dry sand');
    w.physics.destroy();
});

test('floating Lumi rides the waves with its face out of the water', async () => {
    const w = await lagoon(), { lumi } = w;
    lumi.place(0, -1, 14, 'surface');
    w.run(2);
    w.run(8, {}, () => { const out = lumi.y + 1.6 - waterAt(lumi.x, lumi.z, w.now()); assert.ok(out > 0.3 && out < 0.8, `${out.toFixed(2)} m showing`); });
    assert.equal(lumi.mode, 'surface');
    w.physics.destroy();
});

test('dive, swim where you look, hover, and come back up', async () => {
    const w = await lagoon(), { lumi } = w;
    lumi.place(0, -1, 14, 'surface');
    w.run(1);
    w.run(1, { down: true });
    assert.equal(lumi.mode, 'under');
    assert.equal(w.seen('dive').length, 1);
    w.run(0.8, { y: 1, pitch: -0.4 });
    assert.ok(lumi.vel.z > 3 && lumi.vel.y < -1 && lumi.pitch < -0.2, 'down and forward');
    lumi.place(0, -4.5, 14, 'under');
    w.run(6);
    assert.ok(lumi.mode === 'under' && lumi.speed < 0.6 && lumi.y > floorAt(lumi.x, lumi.z), 'hovers');
    w.run(3, { up: true });
    w.run(2);
    assert.equal(lumi.mode, 'surface');
    w.physics.destroy();
});

test('fast swimming upward leaps out like a dolphin, and falls back in with a splash', async () => {
    const w = await lagoon(), { lumi } = w;
    lumi.place(0, -6, 20, 'under');
    let top = -9;
    w.run(2.4, i => ({ y: 1, pitch: 1.1, fast: true, burst: i === 30 }), () => { top = Math.max(top, lumi.y); });
    assert.ok(w.seen('breach').length >= 1);
    assert.ok(top > 1, `feet reached ${top.toFixed(2)}`);
    w.run(2);
    assert.ok(w.seen('splash').length >= 1);
    w.physics.destroy();
});

test('running off the jetty plunges under', async () => {
    const w = await lagoon(), { lumi } = w;
    lumi.place(JETTY.x, JETTY.y + 0.1, JETTY.z1 - 5);
    w.run(0.3);
    assert.ok(lumi.grounded, 'stands on the deck');
    let deepest = 0;
    w.run(2, i => ({ y: i < 60 ? 1 : 0, fast: true, up: i > 35 && i < 60 }), () => { deepest = Math.max(deepest, lumi.depth); });
    assert.ok(deepest > 0.5, `went ${deepest.toFixed(2)} m under`);
    w.physics.destroy();
});

test('hammering the waterline never sticks, sinks into sand or flies off', async () => {
    const w = await lagoon(), { lumi } = w;
    let s = 5;
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    let now = {};
    for (const [x, z] of [[0, -6], [0, 12], [GROTTO.x, GROTTO.z], [13, 6]]) {
        lumi.place(x, Math.max(0, floorAt(x, z)) + 0.2, z);
        w.run(40, i => { if (i % 7 === 0) now = { x: rnd() * 2 - 1, y: rnd() * 2 - 1, yaw: rnd() * 6, pitch: rnd() * 2.6 - 1.3, up: rnd() < 0.4, down: rnd() < 0.4, fast: rnd() < 0.5, burst: rnd() < 0.3 }; return now; }, () => {
            assert.ok(lumi.y > floorAt(lumi.x, lumi.z) - 0.35, `in the sand at ${lumi.x.toFixed(1)}, ${lumi.y.toFixed(2)}, ${lumi.z.toFixed(1)}`);
            assert.ok(lumi.y < 9 && lumi.speed < 40, `flew to ${lumi.y}`);
        });
    }
    w.physics.destroy();
});

test('light things float, stones sink, and a raft carries Lumi', async () => {
    const w = await lagoon(), { physics, lumi } = w;
    const where = (kind, i = 0) => physics.pose(physics.props.filter(p => p.kind === kind)[i]);
    physics.props.forEach((p, i) => { if (!p.fixed) physics.put(p, -6 + i * 2.2, 2, 17); });
    w.run(9);
    for (const kind of ['ball', 'coconut', 'crate', 'barrel', 'raft']) { const p = where(kind), off = p.y - waterAt(p.x, p.z, w.now()); assert.ok(Math.abs(off) < 0.6, `${kind} floats, ${off.toFixed(2)}`); }
    assert.ok(where('ball').y > where('crate').y, 'the ball sits higher than the crate');
    const stone = where('stone');
    assert.ok(Math.abs(stone.y - floorAt(stone.x, stone.z)) < 0.6, 'the stone is on the sea floor');
    assert.ok(w.seen('splash').length >= 4, 'each made a splash');
    const raft = where('raft');
    lumi.place(raft.x, raft.y + 0.4, raft.z);
    w.run(4);
    assert.equal(lumi.mode, 'land');
    assert.ok(lumi.y > -0.35 && lumi.grounded, `standing on the raft at ${lumi.y.toFixed(2)}`);
    physics.destroy();
});

test('Lumi lifts something, carries it and throws it', async () => {
    const w = await lagoon(), { physics, lumi } = w, ball = physics.props[0];
    physics.put(ball, lumi.x + 1, lumi.y + 1, lumi.z);
    const found = physics.reach(lumi.x, lumi.y + CENTRE, lumi.z);
    assert.equal(found, ball);
    physics.take(ball);
    w.run(2, { y: 1 }, () => physics.carryTo(lumi.x, lumi.y + 2.5, lumi.z));
    const p = physics.pose(ball);
    assert.ok(Math.hypot(p.x - lumi.x, p.z - lumi.z) < 1 && p.y > lumi.y + 1.8);
    physics.release(0, 5, 10);
    w.run(0.4);
    assert.ok(physics.pose(ball).z > p.z + 2.5);
    physics.destroy();
});

test('the stream carries a resting Lumi, and the edge turns it back', async () => {
    const w = await lagoon(), { lumi } = w, { a, b } = STREAM;
    lumi.place(a.x + (b.x - a.x) * 0.2, a.y + (b.y - a.y) * 0.2 - CENTRE, a.z + (b.z - a.z) * 0.2, 'under');
    const x = lumi.x;
    w.run(3);
    assert.ok(lumi.x < x - 6, `carried ${(x - lumi.x).toFixed(1)} m`);
    lumi.place(EDGE - 4, -5, 0, 'under');
    w.run(8, { y: 1, fast: true, yaw: -Math.PI / 2 });
    assert.ok(lumi.x > EDGE - 2 && Math.hypot(lumi.x, lumi.z) < EDGE + 8, `held at ${lumi.x.toFixed(1)}`);
    lumi.place(0, -6, KINGDOM.z + KINGDOM.rz - 4, 'under');
    w.run(8, { y: 1, fast: true });
    assert.ok(inKingdom(lumi.x, lumi.z) < 1.3, `held at ${lumi.z.toFixed(1)}`);
    w.physics.destroy();
});

test('Lumi can swim right through the grotto', async () => {
    const w = await lagoon(), { lumi } = w, { x, z, turn } = GROTTO, far = 13;
    const y = floorAt(x, z) + 1.2;
    lumi.place(x - Math.sin(turn) * far, Math.max(y, floorAt(x - Math.sin(turn) * far, z - Math.cos(turn) * far) + 0.6), z - Math.cos(turn) * far, 'under');
    w.run(5.5, { y: 1, yaw: turn + Math.PI });
    const along = (lumi.x - x) * Math.sin(turn) + (lumi.z - z) * Math.cos(turn);
    assert.ok(along > 9, `came out ${along.toFixed(1)} m past the middle`);
    w.physics.destroy();
});

test('every shell can be reached: over the sand, not inside a rock', () => {
    for (const s of shells) {
        assert.ok(s.y > floorAt(s.x, s.z));
        for (const r of rocks) assert.ok(Math.hypot((s.x - r.x) / r.rx, (s.y - r.y) / r.ry, (s.z - r.z) / r.rz) > 1.05, `shell at ${s.x}, ${s.z} is in rock ${r.seed}`);
    }
    for (const p of [...palms, ...ISLAND_PALMS]) assert.ok(p.y > 0.6, `palm at ${p.x}, ${p.z} stands at ${p.y.toFixed(2)}`);
});

test('fish keep together, look at a calm Lumi and scatter from a rushing one', () => {
    const school = createSchool(SCHOOLS[0], 3), dt = 1 / 30;
    const middle = () => ({ x: school.fish.reduce((a, f) => a + f.x, 0) / school.fish.length, y: school.fish.reduce((a, f) => a + f.y, 0) / school.fish.length, z: school.fish.reduce((a, f) => a + f.z, 0) / school.fish.length });
    const spread = () => { const m = middle(); return school.fish.reduce((a, f) => a + Math.hypot(f.x - m.x, f.y - m.y, f.z - m.z), 0) / school.fish.length; };
    const nobody = { x: 0, y: 0, z: 0, speed: 0, wet: false };
    for (let i = 0; i < 1200; i++) { school.step(dt, nobody); for (const f of school.fish) assert.ok(f.y < 0 && f.y > floorAt(f.x, f.z)); }
    const together = spread();
    assert.ok(together < 3.5, `spread ${together.toFixed(2)}`);
    const m = middle(), calm = { x: m.x + 6, y: m.y, z: m.z, speed: 0.3, wet: true };
    for (let i = 0; i < 150; i++) school.step(dt, calm);
    const c = middle(), near = Math.hypot(c.x - calm.x, c.y - calm.y, c.z - calm.z);
    assert.ok(near < 4.5 && school.mood === 'curious', `came to ${near.toFixed(1)} m`);
    const rush = { ...middle(), speed: 9, wet: true };
    for (let i = 0; i < 24; i++) school.step(dt, rush);
    assert.equal(school.mood, 'scattering');
    assert.ok(spread() > together * 1.3);
});

test('leaving and coming back does not use up memory', async () => {
    const once = async () => { const w = await lagoon(); w.run(0.2); w.physics.destroy(); };
    await once();
    const first = await joltMemory();
    for (let i = 0; i < 12; i++) await once();
    assert.ok(await joltMemory() - first < 20000, `grew by ${await joltMemory() - first}`);
});

// --- the Coral Kingdom ----------------------------------------------------------------------------------------
const kingdomIn = (p, room = 1) => rocks.find(r => Math.hypot((p.x - r.x) / r.rx, (p.y - r.y) / r.ry, (p.z - r.z) / r.rz) < room);

test('shells, pale coral, houses and the chest all stand in open water', async () => {
    shells.forEach((s, i) => { assert.ok(!kingdomIn(s), `shell ${i} is in a rock`); assert.ok(s.y > floorAt(s.x, s.z), `shell ${i} is under the sand`); });
    for (const p of PALE) assert.ok(inKingdom(p.x, p.z) < 1);
    for (const h of HOUSES) assert.ok(!kingdomIn({ x: h.x, y: h.y + 1, z: h.z }));
    assert.ok(!kingdomIn({ ...CHEST, y: CHEST.y + 0.6 }));
});

test('every new shell can be swum to and picked up by touch', async () => {
    const w = await lagoon(), l = w.lumi;
    for (let i = 12; i < shells.length; i++) {
        const s = shells[i];
        dive.deep = true; l.place(s.x, s.y + 0.2, s.z, s.y > 20 ? 'land' : 'under');
        w.run(0.5); dive.deep = false; if (s.y > 20) assert.ok(Math.abs(l.y - s.y) < 1.6, `sky shell ${i}: Lumi is at ${l.y.toFixed(1)}`);
        assert.ok(Math.hypot(l.x - s.x, l.z - s.z) < 1.5, `shell ${i}: pushed to ${l.x.toFixed(1)}, ${l.z.toFixed(1)}`);
    }
    w.physics.destroy();
});

function swimTo(w, points, seconds, near = 2.2) {
    const l = w.lumi;
    for (const [x, y, z] of points) {
        let t = 0;
        while (Math.hypot(l.x - x, l.y + CENTRE - y, l.z - z) > near) {
            const dx = x - l.x, dy = y - l.y - CENTRE, dz = z - l.z;
            w.run(0.1, { y: 1, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) });
            assert.ok((t += 0.1) < seconds, `stuck at ${l.x.toFixed(1)}, ${l.y.toFixed(1)}, ${l.z.toFixed(1)} on the way to ${x.toFixed(1)}, ${z.toFixed(1)}`);
        }
    }
}
test('Lumi can swim from the lagoon through the gate to the Heart', async () => {
    const w = await lagoon();
    w.lumi.place(-2, -5, 26, 'under');
    swimTo(w, [[0, -7, 46], [GATE.x, -7.5, GATE.z], [0, -7, 74], [HEART.x - 3, -8, HEART.z - 4]], 15);
    w.physics.destroy();
});
test('the bent tunnel and the hidden room can be swum through', async () => {
    const w = await lagoon(), up = (p, h) => [p.x, floorAt(p.x, p.z) + h, p.z];
    w.lumi.place(-8, -7.5, 70, 'under');
    swimTo(w, TUNNEL.map(t => up(t, 1.9)), 9);
    const door = { x: ROOM.x + Math.sin(ROOM.door) * 9, z: ROOM.z + Math.cos(ROOM.door) * 9 };
    w.lumi.place(door.x, floorAt(door.x, door.z) + 1.2, door.z, 'under');
    swimTo(w, [up(ROOM, 1.6)], 9);
    assert.ok(Math.hypot(w.lumi.x - CHEST.x, w.lumi.y - CHEST.y, w.lumi.z - CHEST.z) < 8);
    w.physics.destroy();
});
test('every stream runs clear of rock and sand', async () => {
    for (const s of STREAMS) for (let t = 0.02; t < 1; t += 0.02) {
        const p = { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, z: s.a.z + (s.b.z - s.a.z) * t };
        assert.ok(!kingdomIn(p) && p.y > floorAt(p.x, p.z) + 0.6, `blocked at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    }
});
test('turtles finish their rounds without going through rock, sand or air', async () => {
    const far = { x: 200, y: 0, z: 200, speed: 0, wet: false, yaw: 0 };
    for (const def of TURTLES) {
        const t = createTurtle(def); let rounds = 0, next = t.next;
        for (let i = 0; i < 60 * 130; i++) {
            t.step(TICK, far);
            if (t.next !== next) { next = t.next; if (next === 0) rounds++; }
            if (i % 20 === 0) assert.ok(t.y <= -1.4 && t.y > floorAt(t.x, t.z) && !kingdomIn(t, 0.97), `at ${t.x.toFixed(1)}, ${t.y.toFixed(1)}, ${t.z.toFixed(1)}`);
        }
        assert.ok(rounds >= 1, 'never got round');
    }
});
test('a turtle keeps a calm Lumi company, and can be ridden and steered', async () => {
    const t = createTurtle(TURTLES[0]), calm = { x: t.x + 2, y: t.y, z: t.z, speed: 1, wet: true, yaw: 0 };
    t.step(TICK, calm);
    assert.equal(t.mood, 'friendly');
    const rushed = createTurtle(TURTLES[0]); rushed.step(TICK, { ...calm, speed: 12 });
    assert.equal(rushed.mood, 'roaming');
    t.ridden = true; t.x = 0; t.y = -8; t.z = 46;
    for (let i = 0; i < 180; i++) t.step(TICK, calm, { on: true, x: 8, y: 0, z: 0 });
    assert.ok(t.x > 9, `only ${t.x.toFixed(1)}`);
    for (let i = 0; i < 60 * 25; i++) t.step(TICK, calm, { on: true, x: 8, y: 0, z: 0 });
    assert.ok(Math.hypot(t.x, t.z) < EDGE + 12, 'a rider is turned back at the edge');
});
test('Lumi rides, and swims off normally afterwards', async () => {
    const w = await lagoon(), l = w.lumi;
    l.place(0, -7, 40, 'under');
    for (let i = 0; i < 60; i++) l.ride(i * 0.1, -7, 40, Math.PI / 2, 0, 6, i * TICK);
    assert.ok(Math.abs(l.x - 5.9) < 0.1 && l.mode === 'under');
    const x = l.x; w.run(1, { y: 1, yaw: -Math.PI / 2 });
    assert.ok(l.x > x + 1 && [l.x, l.y, l.z].every(Number.isFinite));
    w.physics.destroy();
});
test('a spin wakes only the pale patch below, once', async () => {
    const p = PALE[2];
    assert.equal(paleNear(p.x + 2, p.y + 2, p.z, []), 2);
    assert.equal(paleNear(p.x + 2, p.y + 2, p.z, [2]), -1);
    assert.equal(paleNear(p.x, p.y + 9, p.z, []), -1);
    assert.equal(paleNear(0, -5, 20, []), -1);
});
test('neighbours come out for a calm visitor and hide from a rush', async () => {
    const n = createNeighbours(), home = n.list[0], near = { x: home.x + 2, y: home.y, z: home.z, wet: true };
    let hello = 0;
    for (let i = 0; i < 300; i++) if (n.step(TICK, { ...near, speed: 1 })) hello++;
    assert.ok(home.out > 0.9 && home.wave > 0.8); assert.ok(hello >= 1 && hello <= 2);
    for (let i = 0; i < 30; i++) n.step(TICK, { ...near, speed: 11 });
    assert.ok(home.out < 0.2);
});
test('the whale stays outside the reef and in deep enough water', async () => {
    for (let t = 0; t < WHALE.every * 2; t += 0.5) { const w = whaleAt(t, {}); if (w.here && Math.abs(w.x) < 60) assert.ok(inKingdom(w.x, w.z) > 1.15 && w.y - 3 > floorAt(w.x, w.z), `at ${w.x.toFixed(0)}, ${w.z.toFixed(0)}`); }
});

// --- phase 4: people, errands, finds ---
const facts = (log, shellCount = 0, woken = 0) => known(log, Array.from({ length: shellCount }, (_, i) => i), Array.from({ length: woken }, (_, i) => i));
test('people, digging places, hiding places and stands are all in open water or on dry sand', () => {
    const open = p => rocks.every(r => Math.hypot((p.x - r.x) / (r.rx + 0.7), (p.y + 0.9 - r.y) / (r.ry + 0.7), (p.z - r.z) / (r.rz + 0.7)) > 1);
    for (const [name, p] of [...Object.entries(PEOPLE), ...Object.entries(DIGS), ...CHIMES.entries(), ...STANDS.entries()]) assert.ok(open(p), `${name} is inside a rock`);
    for (const [name, p] of Object.entries(PEOPLE)) if (p.y < 20) assert.equal(floorAt(p.x, p.z) > 0.3, ['pinch', 'pip', 'vesper', 'juno', 'kelo', 'bo'].includes(name), name);
    for (const p of [...Object.values(DIGS), ...CHIMES]) assert.ok(p.y < -2.5, 'deep enough to dive to');
    for (const b of BABIES) assert.ok(rocks.every(r => Math.hypot((b.x - r.x) / r.rx, (b.y - r.y) / r.ry, (b.z - r.z) / r.rz) > 1.02), 'a little one is stuck');
    // one spin must never do two things
    for (const p of PALE) for (const q of [...CHIMES, ...Object.values(DIGS)]) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > p.r + 3);
});
test('the old door shuts the vault until it is opened, then Lumi can swim in and out', async () => {
    const w = await lagoon(), out = { x: SLAB.x + Math.sin(VAULT.door) * 4, z: SLAB.z + Math.cos(VAULT.door) * 4 }, inward = Math.atan2(out.x - VAULT.x, out.z - VAULT.z), away = () => Math.hypot(w.lumi.x - VAULT.x, w.lumi.z - VAULT.z);
    const enter = () => { let best = 99; w.lumi.place(out.x, floorAt(out.x, out.z) + 1, out.z, 'under'); w.run(3, { y: 1, yaw: inward, pitch: -0.12 }, () => { best = Math.min(best, away()); }); return best; };
    assert.ok(enter() > 4.5, 'a shut door is shut');
    w.physics.open(); w.physics.open();  // twice does no harm
    const got = enter(); assert.ok(got < 1.5, `stopped ${got.toFixed(1)} m short`);
    w.run(4, { y: 1, yaw: inward + Math.PI, pitch: 0.12 });
    assert.ok(away() > 6, 'cannot get out again');
    w.physics.destroy();
});
test('the humming door plays its tune, forgives mistakes and opens for the right order', () => {
    const c = createChimes(), heard = [];
    for (let i = 0; i < 60 * 4; i++) { const n = c.step(TICK, true); if (n >= 0) heard.push(n); }
    assert.deepEqual(heard, TUNE);
    assert.equal(c.ring(TUNE[0]), 'right'); assert.equal(c.ring(TUNE[0]), 'wrong'); assert.equal(c.right, 0);
    for (const n of TUNE.slice(0, 3)) assert.equal(c.ring(n), 'right');
    for (let i = 0; i < 60 * 15; i++) c.step(TICK, true);
    assert.equal(c.right, 0, 'left alone, it starts again');
    assert.deepEqual(TUNE.map(n => c.ring(n)), ['right', 'right', 'right', 'open']);
    assert.ok(c.open && createChimes(true).open);
    assert.equal(createChimes().step(TICK, false), -1, 'silent when nobody is near');
});
test('every errand can be finished, in order, with every reward', () => {
    let log = [], shellCount = 0, woken = 0;
    const s = () => facts(log, shellCount, woken), say = id => { const r = talk(id, s()); log = [...new Set([...log, ...r.gain])]; return r.kind; };
    assert.equal(errand(s()).at, PEOPLE.pinch);
    assert.equal(say('pinch'), 'offer'); assert.equal(say('marlow'), 'thanks'); assert.equal(say('marlow'), 'offer'); assert.equal(talk('marlow', s()).kind, 'wait');
    woken = 5; assert.equal(errand(s()).title, 'Go back to Old Marlow'); assert.equal(say('marlow'), 'thanks'); assert.ok(log.includes('map:tall')); assert.equal(say('marlow'), 'offer');
    assert.equal(say('pinch'), 'offer'); shellCount = 6; assert.equal(say('pinch'), 'thanks');
    assert.equal(say('fern'), 'offer'); log.push('baby:0', 'baby:1', 'baby:2'); assert.equal(say('fern'), 'thanks');
    assert.equal(say('oona'), 'offer'); log.push('door'); assert.equal(say('oona'), 'thanks'); assert.ok(log.includes('whistle'));
    for (const [place, m] of Object.entries(MAPS)) { const d = DIGS[place]; assert.ok(log.includes('map:' + place)); assert.equal(digNear(d.x + 1, d.y + 1, d.z, s()), place); log.push('relic:' + m.relic); assert.equal(digNear(d.x, d.y, d.z, s()), ''); }
    assert.equal(say('marlow') === 'thanks', false, 'three of four is not all'); log.push('relic:crown'); assert.equal(say('marlow'), 'thanks');
    // boats and tools: the finder is lent at once, Bubble needs three parts, the pearl needs a strong hull
    assert.equal(errand(s()).title, 'Pinch could use a hand'); assert.equal(say('pinch'), 'offer'); assert.ok(log.includes('finder') && !log.includes('scooter'));
    COINS.forEach((c, i) => { assert.equal(coinNear(c.x + 1, c.z, s()).i, i); log.push('coin:' + i); }); assert.equal(coinNear(0, 0, s()).i, -1); assert.equal(say('pinch'), 'thanks'); assert.ok(log.includes('scooter'));
    assert.equal(say('oona'), 'offer'); PARTS.forEach((p, i) => log.push('part:' + i)); assert.equal(say('oona'), 'thanks'); assert.ok(log.includes('sub'));
    assert.match(errand(s()).title, /Oona could use a hand/); assert.equal(say('oona'), 'offer'); assert.equal(errand(s()).at, IRON[0]); log.push('iron:0', 'iron:1', 'iron:2');
    assert.equal(say('oona'), 'thanks'); assert.ok(log.includes('strong')); assert.match(errand(s()).title, /lighthouse/); assert.equal(say('pip'), 'offer'); assert.equal(errand(s()).at, LAMP); log.push('lamp'); assert.equal(say('pip'), 'thanks');
    const next = (id, ready, gift) => { assert.equal(say(id), 'offer', id); assert.equal(talk(id, s()).kind, 'wait', id); assert.ok(errand(s()), id); log.push(...ready); assert.equal(say(id), 'thanks', id); if (gift) assert.ok(log.includes(gift), gift); };
    next('oona', ['signal:0', 'signal:1', 'signal:2'], 'helmet');
    // Sunken Atlantis: the watchers, the stone pages, the wheels and the globe
    assert.equal(errand(s()).at, PEOPLE.bram); assert.equal(say('bram'), 'offer'); log.push('met:bram', 'palace'); assert.equal(say('bram'), 'thanks');
    assert.equal(errand(s()).at, PEOPLE.orin); assert.equal(say('orin'), 'offer'); PAGES.forEach((p, i) => { assert.equal(talk('orin', s()).kind, 'wait'); log.push('page:' + i); }); assert.equal(say('orin'), 'thanks');
    assert.equal(errand(s()).at, PEOPLE.sela); assert.equal(say('sela'), 'offer'); log.push('star', 'wheel:0', 'wheel:1', 'wheel:2'); assert.equal(talk('sela', s()).kind, 'wait'); assert.match(errand(s()).title, /star/); log.push('globe'); assert.equal(say('sela'), 'thanks'); assert.ok(log.includes('tide'));
    // the Crystal Caves: the wall of crystal, the five rare crystals, the great crystal
    assert.equal(errand(s()).at, PEOPLE.wick); assert.equal(say('wick'), 'offer'); assert.equal(talk('wick', s()).kind, 'wait'); log.push('met:wick', 'curtain'); assert.equal(say('wick'), 'thanks');
    assert.equal(say('wick'), 'offer'); C.GEMS.forEach((p, i) => { assert.equal(talk('wick', s()).kind, 'wait'); log.push('gem:' + i); }); assert.equal(say('wick'), 'thanks'); assert.ok(log.includes('glow'));
    assert.equal(errand(s()).at, PEOPLE.vesper); assert.equal(say('vesper'), 'offer'); log.push('crystal'); assert.equal(say('vesper'), 'thanks'); log.push('hoard', 'prism');
    // Tropical Paradise: fish with Juno, islands with Kelo, the falls and the lanterns with Bo
    assert.equal(errand(s()).at, PEOPLE.juno); assert.equal(say('juno'), 'offer'); Object.keys(T.CATCH).slice(0, 6).forEach(id => { assert.equal(talk('juno', s()).kind, 'wait'); assert.ok(errand(s()).at); log.push('fish:' + id); }); assert.equal(say('juno'), 'thanks'); assert.ok(log.includes('bell'));
    assert.equal(errand(s()).at, PEOPLE.bo); assert.equal(say('bo'), 'offer'); T.STONES.forEach((p, i) => { assert.equal(errand(s()).at, p); log.push('stone:' + i); }); assert.equal(say('bo'), 'thanks');
    assert.equal(say('bo'), 'offer'); T.LANTERNS.forEach((p, i) => { assert.equal(talk('bo', s()).kind, 'wait'); log.push('lantern:' + i); }); assert.equal(say('bo'), 'thanks'); assert.ok(log.includes('garland'));
    assert.equal(errand(s()).at, PEOPLE.kelo); assert.equal(say('kelo'), 'offer'); log.push('place:dot', 'place:west'); assert.equal(talk('kelo', s()).kind, 'wait'); log.push('place:ring'); assert.equal(say('kelo'), 'thanks'); assert.ok(log.includes('sail'));
    // the Abyss, the Skywater Islands and the Forgotten Ocean, each played through its own rules
    assert.equal(errand(s()).at, PEOPLE.nell); next('nell', [0, 1, 2, 3, 4].map(i => 'bloom:' + i), 'sense'); next('odo', [0, 1, 2, 3].map(i => 'piece:' + i)); next('odo', ['hush', 'song'], 'pulse');
    assert.equal(errand(s()).at, PEOPLE.nim); next('nim', ['bell:0', 'bell:1', 'bell:2'], 'glider'); next('alba', [0, 1, 2, 3, 4, 5].map(i => 'sky:' + i), 'hop'); assert.equal(errand(s()).at, PEOPLE.captain); next('captain', ['cabin', 'sextant'], 'portal'); next('isla', ['wander']);
    assert.equal(errand(s()), null); assert.ok(QUESTS.every(q => log.includes('done:' + q.id)));
    assert.deepEqual(clean(log), log, 'everything earned survives a save');
});
test('things done before being asked still count', () => {
    for (const [id, quest, log, shellCount, woken] of [['marlow', 'colours', ['on:letter', 'done:letter'], 0, 5], ['oona', 'door', ['door'], 0, 0], ['fern', 'babies', ['baby:0', 'baby:1', 'baby:2'], 0, 0], ['pinch', 'shells', ['on:letter', 'done:letter'], 6, 0]]) {
        const r = talk(id, facts(log, shellCount, woken)); assert.equal(r.kind, 'thanks'); assert.ok(r.gain.includes('done:' + quest) && r.gain.includes('on:' + quest));
    }
});
test('everybody always has something to say, and old or broken saves are cleaned', () => {
    for (const id of Object.keys(NAMES)) { assert.ok(personAt(id)); for (let n = 0; n < 9; n++) for (const log of [[], ['on:letter'], QUESTS.flatMap(q => ['on:' + q.id, 'done:' + q.id])]) { const r = talk(id, facts(log), n); assert.ok(r.lines.length && r.lines.every(l => typeof l === 'string' && l.length > 3 && l.length < 130), id); } }
    assert.deepEqual(clean(['door', 'door', 'nonsense', 'relic:cup', 'on:', 7, null]), ['door', 'relic:cup']);
    assert.ok(SCHOOLS.length < CREATURES.length && CREATURES.every(c => c.text && c.region && c.rarity) && Object.keys(RELICS).length === STANDS.length);
    assert.ok(!BADGES.some(b => b.done(facts([])))); assert.ok(PLACES.length === new Set(PLACES.map(p => p.id)).size);
    assert.equal(wants('oona', facts([])), true); assert.equal(LAGOON_SHELLS, 12);
});
test('the whistle brings a turtle from far off', () => {
    const t = createTurtle(TURTLES[0]), me = { x: 0, y: -7, z: 40, speed: 0, wet: true, yaw: 0 };
    t.x = 10; t.y = -6; t.z = 62; t.call();
    let s = 0; while (Math.hypot(t.x - me.x, t.y - me.y, t.z - me.z) > 4 && s < 30) { t.step(TICK, me); s += TICK; }
    assert.ok(s < 12, `took ${s.toFixed(0)} s`);
});
test('every sound the game asks for exists and starts without an error', async () => {
    const { readFileSync } = await import('node:fs'), { createAudio } = await import('../ui/aqua/js/audio.js');
    let made = 0;
    const param = () => ({ value: 0, setValueAtTime(v) { assert.ok(v > 0); }, exponentialRampToValueAtTime(v) { assert.ok(v > 0); }, linearRampToValueAtTime() {}, setTargetAtTime() {} });
    const node = () => { made++; return { connect() {}, start(t) { assert.ok(Number.isFinite(t ?? 0)); }, stop() {}, frequency: param(), gain: param(), Q: param(), delayTime: param() }; };
    globalThis.window = { AudioContext: class { sampleRate = 100; currentTime = 1; state = 'running'; destination = {}; createGain = node; createBiquadFilter = node; createOscillator = node; createBufferSource = node; createDelay = node; createBuffer() { return { getChannelData: () => new Float32Array(300) }; } } };
    const audio = createAudio({ sound: true, music: true, volume: 1 }), main = readFileSync(new URL('../ui/aqua/js/main.js', import.meta.url), 'utf8');
    const names = [...new Set([...main.matchAll(/audio\.play\((.*?)\)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1])))].filter(n => n !== 'finds');
    assert.ok(names.includes('voice') && names.includes('slab') && names.length > 15);
    for (const n of names) { const before = made; for (const size of n === 'voice' ? Object.keys(NAMES) : [n === 'chime' ? 392 : 1]) audio.play(n, size); assert.ok(made > before, `no sound called ${n}`); }
    audio.update(5, true, 1, 4, 1); audio.update(9, false, 1, 0, 0, 0, 0, 0.5, 1);
    delete globalThis.window;
});

// --- phase 5: the boat, the submarine and the tools ---------------------------------------------------------------
test('the boat rides the waves, speeds up, turns, stops at a shore and never leaves the chart', async () => {
    const w = await lagoon(), boat = createBoat(w.physics); let t = 0;
    const go = (sec, input, each) => { const log = []; for (let i = 0; i < sec * 60; i++) { log.push(...boat.step(input, t)); t += TICK; assert.ok(Number.isFinite(boat.x + boat.y + boat.z + boat.roll + boat.pitch)); if (each) each(); } return log; };
    let gap = 0; go(6, null, () => { gap = Math.max(gap, Math.abs(boat.y - waterAt(boat.x, boat.z, t))); });
    assert.ok(Math.hypot(boat.x - BERTHS[0].x, boat.z - BERTHS[0].z) < 0.6 && boat.tied, 'stays tied up'); assert.ok(gap < 0.35, `sat ${gap.toFixed(2)} m off the water`);
    go(5, { x: 0, y: 1 }); const plain = boat.speed; assert.ok(plain > BOAT.sail * 0.85, `${plain}`); assert.ok(!boat.tied && boat.z > 20);
    go(4, { x: 0, y: 1, fast: true }); assert.ok(boat.speed > plain + 2);
    const yaw = boat.yaw; go(1.5, { x: 1, y: 1 }); assert.ok(boat.yaw < yaw - 0.8, 'right turns right'); assert.ok(boat.roll < -0.03, 'and leans into it');
    go(6, { x: 0, y: 0 }); assert.ok(Math.abs(boat.speed) < 1, 'glides to a stop');
    boat.place(60, ISLET.z, Math.PI / 2); const hits = go(8, { x: 0, y: 1, fast: true });
    assert.ok(boat.x > 76 && boat.x < ISLET.x - 8, `beached at ${boat.x.toFixed(1)}`); assert.ok(hits.some(e => e.type === 'bump')); assert.equal(boat.stepOff().mode, 'land');
    for (const a of [0, 1.6, 3.1, 4.7]) { boat.place(Math.sin(a) * 105, Math.cos(a) * 105, a); go(12, { x: 0, y: 1, fast: true }); assert.ok(Math.max(Math.abs(boat.x), Math.abs(boat.z)) < HALF - 4, `${boat.x} ${boat.z}`); }
    w.physics.destroy();
});
test('the boat sails from the jetty to the lighthouse and ties up; Lumi can step out on both sides', async () => {
    const w = await lagoon(), boat = createBoat(w.physics), to = BERTHS[1]; let t = 0;
    const off = () => { const p = boat.stepOff(); w.lumi.place(p.x, p.y, p.z, p.mode); w.run(1); return w.lumi; };
    assert.ok(off().mode === 'land' && w.lumi.y > 0.8, 'onto the jetty');
    // a simple helmsman: out past the jetty's end, then straight for the berth
    for (let i = 0; i < 60 * 40 && Math.hypot(to.x - boat.x, to.z - boat.z) > 5; i++) { const goal = boat.z < 12 && boat.x < 24 ? { x: 28, z: 16 } : to, d = Math.atan2(goal.x - boat.x, goal.z - boat.z) - boat.yaw, turn = Math.atan2(Math.sin(d), Math.cos(d)); boat.step({ x: Math.max(-1, Math.min(1, -turn * 2)), y: 1 }, t); t += TICK; }
    assert.equal(boat.berthNear(), to, `at ${boat.x.toFixed(1)}, ${boat.z.toFixed(1)}`); boat.tie(to);
    for (let i = 0; i < 480; i++) { boat.step(null, t); t += TICK; }
    assert.ok(Math.hypot(to.x - boat.x, to.z - boat.z) < 0.8); assert.ok(off().mode === 'land');
    w.run(4, { y: 1, yaw: -Math.PI / 2 }); assert.ok(w.lumi.y > 0.5, `walks up the beach: ${w.lumi.y.toFixed(1)}`);
    w.physics.destroy();
});
test('fins reach neither the lighthouse nor the Long Dark, even with the scooter', async () => {
    const w = await lagoon(), { lumi } = w; lumi.boost = 1.55;
    for (const [x, z, goal] of [[62, -18, ISLET], [EDGE - 6, -8, ISLET], [-60, 32, TRENCH], [KINGDOM.x - KINGDOM.rx + 3, KINGDOM.z, TRENCH]]) {
        lumi.place(x, -4, z, 'under'); w.run(14, i => ({ y: 1, fast: true, burst: i % 60 === 0, yaw: Math.atan2(lumi.x - goal.x, lumi.z - goal.z) }));
        const near = goal === ISLET ? Math.hypot(lumi.x - goal.x, lumi.z - goal.z) - ISLET.r : (Math.hypot((lumi.x - goal.x) / goal.rx, (lumi.z - goal.z) / goal.rz) - 0.75) * goal.rx;
        assert.ok(near > 0, `from ${x}, ${z} got to ${lumi.x.toFixed(1)}, ${lumi.z.toFixed(1)}`);
    }
    w.physics.destroy();
});
test('the scooter is quicker, and only when it is on', async () => {
    const w = await lagoon(), { lumi } = w, top = b => { lumi.boost = b; lumi.place(0, -5, 14, 'under'); lumi.yaw = 0; w.run(1.6, { y: 1, fast: true }); return lumi.speed; };
    const plain = top(1); assert.ok(top(1.55) > plain * 1.35); assert.ok(Math.abs(top(1) - plain) < 0.6); w.physics.destroy();
});
test('Bubble goes every way, stops softly at her depth, and goes deeper with the strong hull', async () => {
    const w = await lagoon(), sub = createSub(w.physics); let t = 0;
    const go = (sec, input) => { const log = []; for (let i = 0; i < sec * 60; i++) { log.push(...sub.step(input && { x: 0, y: 0, yaw: Math.PI, pitch: 0, up: false, down: false, ...input }, t)); t += TICK; assert.ok(Number.isFinite(sub.x + sub.y + sub.z)); } return log; };
    go(3, null); assert.ok(Math.hypot(sub.x - SUBDOCK.x, sub.y - SUBDOCK.y, sub.z - SUBDOCK.z) < 0.5, 'waits where it was left');
    sub.place(-86, -12, 56); go(2, { y: 1 }); assert.ok(sub.z > 62); go(2, { x: 1, y: 0 }); assert.ok(sub.x < -90, 'right is right'); go(3, { up: true }); go(4, { up: true }); assert.ok(sub.y < waterAt(sub.x, sub.z, t) - 0.8, 'stays under the surface');
    sub.place(-86, -26, 56); let log = go(8, { down: true }); assert.ok(sub.depth > SUB.limit - 1.5 && sub.depth < SUB.limit + 1.2, `${sub.depth}`); assert.equal(log.filter(e => e.type === 'limit').length, 1, 'says so once'); assert.ok(!sub.canLeave());
    assert.ok(Math.hypot(LAMP.x - sub.x, LAMP.y - sub.y, LAMP.z - sub.z) > 6, 'the pearl stays out of reach');
    sub.strong = true; go(3.6, { down: true }); assert.ok(Math.hypot(LAMP.x - sub.x, LAMP.y - sub.y, LAMP.z - sub.z) < 4, `pearl ${Math.hypot(LAMP.x - sub.x, LAMP.y - sub.y, LAMP.z - sub.z).toFixed(1)} m away`);
    w.physics.destroy();
});
test('Bubble can get from the village to each lump of iron without the strong hull', async () => {
    const w = await lagoon(), sub = createSub(w.physics); let t = 0;
    for (const p of IRON) {
        assert.ok(-p.y < SUB.limit + 1, 'not too deep'); sub.home();
        let best = 99; const way = [{ x: 9, y: -2.5, z: 70 }, { x: -20, y: -2.5, z: 62 }, { x: -50, y: -4, z: 45 }, { x: p.x, y: -20, z: p.z }, p]; let n = 0;
        for (let i = 0; i < 60 * 60 && best > 3.6; i++) { const g = way[n], dx = g.x - sub.x, dy = g.y - sub.y, dz = g.z - sub.z, d = Math.hypot(dx, dy, dz); if (n < way.length - 1 && d < 9) n++; sub.step({ x: 0, y: 1, yaw: Math.atan2(-dx, -dz), pitch: Math.asin(dy / d), fast: d > 12 }, t); t += TICK; best = Math.min(best, Math.hypot(p.x - sub.x, p.y - sub.y, p.z - sub.z)); }
        assert.ok(best < 3.6, `stopped ${best.toFixed(1)} m from ${p.x}, ${p.z}`);
    }
    w.physics.destroy();
});
test('parts, coins, iron and the pearl lie clear of rock, where the right craft can go', () => {
    const open = (p, room) => rocks.every(r => Math.hypot((p.x - r.x) / (r.rx + room), (p.y - r.y) / (r.ry + room), (p.z - r.z) / (r.rz + room)) > 1);
    for (const p of [...PARTS, ...COINS]) { assert.ok(open(p, 0.3), `${p.x}, ${p.z}`); assert.ok(shoreOf(p.x, p.z).past < 1.5, `${p.x}, ${p.z} is ${shoreOf(p.x, p.z).past.toFixed(1)} m out of reach`); assert.ok(-p.y < DEEPEST - 3); }
    for (const p of [...IRON, LAMP]) { assert.ok(open(p, 1.6), `${p.x}, ${p.z}`); assert.ok(shoreOf(p.x, p.z).past > 3, 'only for Bubble'); }
    assert.ok(-LAMP.y > SUB.limit + 6 && -LAMP.y < SUB.strong); assert.ok(LIGHTHOUSE.y > 1);
    for (const c of COINS) for (const q of [...CHIMES, ...Object.values(DIGS), ...PALE]) assert.ok(Math.hypot(c.x - q.x, c.z - q.z) > (q.r || 0) + 3, 'one spin must never do two things');
    for (const g of QUESTS.flatMap(q => [...(q.gives || []), ...(q.lends || [])]).filter(g => !g.startsWith('map:'))) assert.ok(GIFTS[g].say, g);
});
test('every coin can be dug, also by walking out from the lighthouse beach, and none lies where Lumi can only wade', async () => {
    const w = await lagoon(), { lumi } = w;
    for (const c of COINS) {
        let near = false; const look = () => { near ||= lumi.mode !== 'land' && Math.hypot(c.x - lumi.x, c.z - lumi.z) < 2.8 && lumi.y - c.y < 3.6; };
        if (c.y < -4) { lumi.place(c.x, c.y + 2.5, c.z, 'under'); w.run(2, () => { look(); return { down: true }; }); assert.equal(lumi.mode, 'under'); }
        else { const a = Math.atan2(ISLET.x - c.x, ISLET.z - c.z); lumi.place(c.x + Math.sin(a) * 9, 3, c.z + Math.cos(a) * 9); w.run(5, () => ({ y: Math.hypot(c.x - lumi.x, c.z - lumi.z) > 1 ? 1 : 0, yaw: Math.atan2(lumi.x - c.x, lumi.z - c.z) })); assert.notEqual(lumi.mode, 'land', 'afloat, so a spin works'); look(); assert.ok(near); w.run(1, { down: true }); assert.equal(lumi.mode, 'under', 'and deep enough to dive'); }
        look(); assert.ok(near, `coin at ${c.x}, ${c.z}: Lumi at ${lumi.x.toFixed(1)}, ${lumi.y.toFixed(1)}, ${lumi.z.toFixed(1)} ${lumi.mode}`);
    }
    w.physics.destroy();
});

// --- Sunken Atlantis ---
test('the four watchers can always be solved, from any start, and one turn moves the next one too', () => {
    const w = createWatchers(false); assert.equal(w.open, false); assert.ok(w.off.some(n => n));
    const before = [...w.off]; w.turn(0); assert.deepEqual(w.off.map((n, i) => (n - before[i] + 4) % 4), [1, 1, 0, 0]);
    // breadth-first over what the player can do: every state reached must still lead to the open palace
    const key = moves => { const x = createWatchers(false); for (const m of moves) if (!x.open) x.turn(m); return x; }, seen = new Map(), queue = [[]]; let shortest = 0;
    while (queue.length) { const m = queue.shift(), x = key(m), k = x.off.join(); if (seen.has(k)) continue; seen.set(k, m); if (x.open) { shortest ||= m.length; continue; } for (let i = 0; i < 4; i++) queue.push([...m, i]); }
    assert.ok(shortest >= 2 && shortest <= 8, `solved in ${shortest}`);
    for (const m of seen.values()) { const goal = key(m); let left = [[]], found = goal.open; const tried = new Set(); while (left.length && !found) { const more = left.shift(), x = key([...m, ...more]), k = x.off.join(); if (x.open) found = true; else if (!tried.has(k)) { tried.add(k); for (let i = 0; i < 4; i++) left.push([...more, i]); } } assert.ok(found, 'a dead end after ' + m); }
    assert.equal(createWatchers(true).open, true);
});
test('a tide wheel needs three spins in a row, forgives a pause, and then turns for good', () => {
    const w = createWheels([1]); assert.ok(w.on[1] && !w.on[0]);
    assert.equal(w.push(0), false); for (let i = 0; i < 60 * 30; i++) w.step(TICK); assert.ok(w.speed[0] < 0.05, 'it stops again');
    let n = 0, done = false; while (!done && n < 6) { done = w.push(0); n++; for (let i = 0; i < 65; i++) w.step(TICK); } assert.equal(n, 3); assert.ok(w.on[0]);
});
test('watchers, pages, wheels and the star can be reached and are never confused with each other or with a person', async () => {
    const w = await lagoon();
    for (const [list, near] of [[WATCHERS, watcherNear], [PAGES, pageNear], [WHEELS, wheelNear]]) for (const [i, p] of list.entries()) {
        let ok = 0; for (let a = 0; a < 6.28; a += 0.52) for (const d of [1.8, 2.4, 3]) { const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (near(x, p.y + 0.4, z) !== i) continue; w.lumi.place(x, p.y + 0.4, z, 'under'); w.run(0.25); if (Math.hypot(w.lumi.x - x, w.lumi.z - z) < 0.25) ok++; }
        assert.ok(ok >= 3, `spot ${i} of ${near.name}: only ${ok} ways in`);
        for (const [n, q] of Object.entries(PEOPLE)) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > 3, `${n} stands on it`);
        for (const other of [watcherNear, pageNear, wheelNear]) if (other !== near) assert.equal(other(p.x, p.y + 0.4, p.z), -1);
    }
    assert.equal(PAGE_TEXT.length, PAGES.length); w.physics.destroy();
});
test('Lumi swims the old road to the plaza; the palace and the reading room stay shut until opened', async () => {
    const w = await lagoon(), l = w.lumi, F = CITY.floor;
    l.place(38, -4, 80, 'under'); swimTo(w, [[50, F + 6, 80], [58.5, F + 3, 80], [67, F + 3, 80], [72.5, F + 3, 80]], 14);
    const push = (x, y, z, seconds) => { const dx = x - l.x, dz = z - l.z; for (let t = 0; t < seconds; t += 0.1) w.run(0.1, { y: 1, yaw: Math.atan2(-dx, -dz), pitch: 0 }); };
    l.place(89, CITY.hall + 1, 80, 'under'); push(100, 0, 80, 3); assert.ok(l.x < DOORS.x, `through the shut doors: ${l.x}`);
    w.physics.open('palace'); swimTo(w, [[97, CITY.hall + 2, 80], [97, CITY.hall + 2, 74.5], [105, CITY.hall + 2, 73.8], [97, CITY.hall + 2, 80], [87, CITY.hall + 2, 80]], 10);
    l.place(86, F + 1, 62, 'under'); push(95, 0, 62, 3); assert.ok(l.x < SHELF.x, `through the shut shelf: ${l.x}`);
    w.physics.open('shelf'); swimTo(w, [[READING.x - 1, F + 1.8, READING.z], [86, F + 1.8, 62], [82, F + 1.8, 64], [82, F + 2, 70]], 10); w.physics.destroy();
});
test('the city keeps clear of its people, its dragon, its streams and the shells of the other places', () => {
    const inside = (x, y, z, room) => blocks.some(b => { const c = Math.cos(b.turn), s = Math.sin(b.turn), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < b.hx + room && Math.abs(y - b.y) < b.hy + room && Math.abs(dx * s + dz * c) < b.hz + room; }) || pillars.some(p => y > p.y - room && y < p.y + p.h + room && Math.hypot(x - p.x, z - p.z) < p.r + room) || domes.some(d => Math.hypot((x - d.x) / (d.r + room), (y - d.y) / (d.h + room), (z - d.z) / (d.r + room)) < 1 && y > d.y);
    const at = {}; for (let t = 0; t < 60; t += 0.15) { dragonAt(t, 0, at); assert.ok(at.y < -1.5 && at.y > floorAt(at.x, at.z) + 2, 'dragon in open water'); assert.ok(!inside(at.x, at.y, at.z, 0.6), `dragon in a wall at ${at.x.toFixed(1)}, ${at.y.toFixed(1)}, ${at.z.toFixed(1)}`); }
    assert.ok(DRAGON.parts > 9);
    for (const s of STREAMS) for (let t = 0; t <= 1; t += 0.02) { const [x, y, z] = ['x', 'y', 'z'].map(k => s.a[k] + (s.b[k] - s.a[k]) * t); assert.ok(!inside(x, y, z, 0.6), `stream in a wall at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
    for (const id of ['bram', 'orin', 'sela']) { const p = PEOPLE[id]; assert.ok(inCity(p.x, p.z) < 1 && !inside(p.x, p.y + 1, p.z, 0.3), id); }
    const count = [0, 0, 0, 0, 0, 0, 0, 0]; shells.forEach((s, i) => { count[shellArea(i)]++; assert.equal(shellArea(i) === 2, inCity(s.x, s.z) < 1.15, 'shell ' + i); }); assert.deepEqual(count, [LAGOON_SHELLS, KINGDOM_SHELLS, 6, 6, 6, 6, 6, 6]);
    assert.ok(Math.hypot(STAR.x - GLOBE.x, STAR.z - GLOBE.z) > 12);
});

// --- the Crystal Caves -----------------------------------------------------------------------------------------------
test('each light puzzle has one answer, starts unsolved, and can be finished from any setting', () => {
    for (const [key, p] of Object.entries(C.PUZZLES)) {
        const n = p.mirrors.length; let found = 0;
        for (let k = 0; k < 4 ** n; k++) { const face = p.mirrors.map((m, i) => (k >> (i * 2)) & 3); if (C.shine(key, face).home) { found++; assert.deepEqual(face, ANSWERS[key]); } }
        assert.equal(found, 1, key);
        // always turning the last mirror the light touches is enough, as the people there say
        const m = createMirrors(key); assert.equal(m.open, false); let turns = 0;
        while (!m.open && turns++ < n * 4) m.turn(Math.max(...m.beam.hit));
        assert.ok(m.open, key + ' solved');
        for (let k = 0; k < 4 ** n; k++) { const face = p.mirrors.map((q, i) => (k >> (i * 2)) & 3); let t = 0, b; while (!(b = C.shine(key, face)).home && t++ < n * 4) face[Math.max(...b.hit)] = (face[Math.max(...b.hit)] + 1) % 4; assert.ok(b.home, `${key} from setting ${k}`); } assert.equal(m.turn(0), 'open', 'an open one stays open'); assert.ok(createMirrors(key, true).open);
    }
});
test('Lumi swims every way through the caves; the crystal wall and the treasure door stay shut until opened', async () => {
    const w = await lagoon(), l = w.lumi; l.place(-56, -6, -25, 'under');
    swimTo(w, [[-66, -6.5, -24], [-75, -7, -22], [-79, -7.8, -20], [-84, -7.8, -16.6], [-89, -7.6, -17.4], [-91, -7.2, -22], [-95, -6, -25], [-92, -9.3, -37], [-92, -9.4, -43], [-90, -9, -50], [-83, -9.6, -48.5], [-79, -9, -47.5], [-77, -8.4, -42.5], [-75, -7.8, -39], [-76, -8.2, -33]], 9, 1.6);
    const push = (x, y, z, seconds) => { for (let t = 0; t < seconds; t += 0.1) { const dx = x - l.x, dy = y - l.y - CENTRE, dz = z - l.z; w.run(0.1, { y: 1, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }); } };
    push(-76, -8, -26, 5); assert.ok(l.z < C.CURTAIN.z, `through the crystal wall: ${l.z}`); w.physics.open('curtain'); swimTo(w, [[-76, -8, -26]], 6, 1.6);
    l.place(-96, -7, -32, 'under'); push(C.HOARD.x, -7.8, C.HOARD.z, 5); assert.ok(Math.hypot(l.x - C.HOARD.x, l.z - C.HOARD.z) > 3.4, 'through the treasure door'); w.physics.open('seal'); swimTo(w, [[-105, -7.8, -36.4]], 6, 1.6); w.physics.destroy();
});
test('the lake has air and a beach, the river carries Lumi out to sea, and the hole in the roof is a way in', async () => {
    const w = await lagoon(), l = w.lumi;
    l.place(-90, -3, -24.5, 'under'); w.run(1.2, { up: true }); assert.equal(l.mode, 'surface'); w.run(4, { y: 1, yaw: Math.atan2(-6.4, 6.5) }); assert.equal(l.mode, 'land'); assert.ok(l.y > 0);
    l.place(-97.5, -8.6, -25, 'under'); w.run(0.6, { y: 1, yaw: Math.atan2(4.5, -5.5) }); w.run(12); assert.ok(inCaves(l.x, l.z) > 1, `still in the hill at ${l.x.toFixed(1)}, ${l.z.toFixed(1)}`);
    l.place(-95, 17, -32.9); w.run(4); assert.equal(l.mode, 'under'); assert.ok(l.y > -12.5 && C.inHall(l.x, l.y + 1, l.z)); w.physics.destroy();
});
test('mirrors, rare crystals and the treasure can be reached; nothing grows inside the rock', async () => {
    const w = await lagoon(), l = w.lumi; w.physics.open('curtain'); w.physics.open('seal');
    C.MIRRORS.forEach((m, i) => { let ok = 0; for (let a = 0; a < 6.28; a += 0.4) { const x = m.x + Math.cos(a) * 1.7, z = m.z + Math.sin(a) * 1.7; if (mirrorNear(x, m.y + 0.4, z) !== i) continue; l.place(x, m.y + 0.4, z, 'under'); w.run(0.2); if (Math.hypot(l.x - x, l.z - z) < 0.25) ok++; } assert.ok(ok >= 3, `mirror ${i}: ${ok} ways in`); for (const p of Object.values(PEOPLE)) assert.ok(Math.hypot(p.x - m.x, p.z - m.z) > 3); });
    for (const p of [...C.GEMS, { ...C.HOARD, y: C.HOARD.y + 1.6 }]) { let best = 9; for (let a = 0; a < 6.28; a += 0.5) { l.place(p.x + Math.cos(a) * 1.3, p.y - 0.6, p.z + Math.sin(a) * 1.3, 'under'); w.run(0.3); if (C.gapAt(l.x, l.y + 1, l.z) > 0.5) best = Math.min(best, Math.hypot(l.x - p.x, l.y + CENTRE - p.y, l.z - p.z)); } assert.ok(best < 1.9, `out of reach: ${p.x}, ${p.z}: ${best}`); }
    for (const c of C.CLUSTERS) assert.ok(C.gapAt(c.x, c.y + (c.top ? -1 : 1) * c.size, c.z) > -0.5, `crystal in the rock at ${c.x}, ${c.z}`);
    const s = {}; C.SNAILS.forEach((q, i) => { for (let t = 0; t < 300; t += 3) { C.snailAt(i, t, s); assert.ok(C.gapAt(s.x, s.y + 0.6, s.z) > 0, `snail ${i} in the rock`); } });
    w.physics.destroy();
});
test('fish and turtles keep out of the hill, and the lake fish stay in their lake', () => {
    for (const d of SCHOOLS) { const s = createSchool(d, 7); let wrong = 0; for (let i = 0; i < 1500; i++) { s.step(1 / 30, { x: 0, y: -50, z: 0, speed: 0, wet: true }); assert.ok(Number.isFinite(s.fish[0].x)); if (i % 30 === 0) for (const f of s.fish) { if (d.inside ? C.gapAt(f.x, f.y, f.z) < 0 : inCaves(f.x, f.z) < 0.8) wrong++; } } assert.equal(wrong, 0, d.name); }
});

// --- Tropical Paradise -----------------------------------------------------------------------------------------------
// Walks from point to point; jump: may hop when it stops getting on
function walkTo(w, points, seconds, near = 1.1) {
    const l = w.lumi;
    for (const [x, z] of points) { let t = 0; while (Math.hypot(l.x - x, l.z - z) > near) { w.run(0.1, { y: 1, yaw: Math.atan2(l.x - x, l.z - z) }); assert.ok((t += 0.1) < seconds, `stuck at ${l.x.toFixed(1)}, ${l.y.toFixed(1)}, ${l.z.toFixed(1)} on the way to ${x}, ${z}`); } }
}
test('Lumi walks up the hill, reaches every stone, and jumps from the top into the pool', async () => {
    const w = await lagoon(), l = w.lumi; l.place(-32, floorAt(-32, -86) + 0.1, -86);
    walkTo(w, [[-34, -89], [-35, -95], [-36, -101], [-33, -105.5], [-30, -109.5], [-26, -109.5]], 8);
    assert.ok(l.y > 7.8 && l.mode === 'land', `at ${l.y}`);
    T.STONES.forEach((p, i) => { let ok = 0; for (let a = 0; a < 6.28; a += 0.4) { const x = p.x + Math.cos(a) * 1.6, z = p.z + Math.sin(a) * 1.6; l.place(x, floorAt(x, z) + 0.1, z); w.run(0.2); if (T.stoneNear(l.x, l.y, l.z, new Set()) === i && l.grounded) ok++; } assert.ok(ok >= 3, `stone ${i}: ${ok}`); });
    T.STONES.forEach((p, i) => w.physics.open('stone' + i));
    l.place(-20, floorAt(-20, -109) + 0.1, -109); let deep = 0; w.run(3.4, i => ({ y: 1, yaw: Math.PI, fast: true, up: i > 20 && i < 60 }), () => { deep = Math.max(deep, l.depth); });
    assert.ok(deep > 1 && Math.hypot(l.x - POOL.x, l.z - POOL.z) < 11, `went ${deep.toFixed(1)} m deep, at ${l.x.toFixed(1)}, ${l.z.toFixed(1)}`); w.physics.destroy();
});
test('from the first beach Lumi can swim to the islands, up the channel to the pool, and under the ring of rocks', async () => {
    const w = await lagoon(), l = w.lumi;
    l.place(12, -2.2, -66, 'under'); swimTo(w, [[12, -2, -76], [13, -2, -92], [6, -1.6, -93], [-6, -1.6, -94], [-19, -2, -96]], 14, 1.8);
    const door = { x: RINGED.x + Math.sin(-2.6 + RINGDOOR / 14 * Math.PI * 2) * RINGED.r, z: RINGED.z + Math.cos(-2.6 + RINGDOOR / 14 * Math.PI * 2) * RINGED.r }, out = { x: RINGED.x + (door.x - RINGED.x) * 1.6, z: RINGED.z + (door.z - RINGED.z) * 1.6 };
    l.place(out.x, -2, out.z, 'under'); swimTo(w, [[door.x, floorAt(door.x, door.z) + 1.4, door.z], [RINGED.x - 1, -1.6, RINGED.z]], 9, 1.7); assert.ok(Math.hypot(l.x - RINGED.x, l.z - RINGED.z) < 6);
    // and nowhere else: straight at the wall, on the surface, all the way round but for the door
    for (let a = 0; a < 6.28; a += 0.35) { const x = RINGED.x + Math.sin(a) * 16, z = RINGED.z + Math.cos(a) * 16; if (floorAt(x, z) > -1.2 || z < -116 || Math.hypot(x - out.x, z - out.z) < 8) continue; l.place(x, -1, z, 'surface'); w.run(4, { y: 1, fast: true, yaw: a }); assert.ok(Math.hypot(l.x - RINGED.x, l.z - RINGED.z) > 7.5, `over the wall at ${a.toFixed(2)}`); }
    w.physics.destroy();
});
test('every fishing place can be stood at and looks at open water, and every fish has a place', async () => {
    const w = await lagoon(), l = w.lumi, all = new Set(T.FISHING.flatMap(p => p.fish)); assert.deepEqual([...all].sort(), Object.keys(T.CATCH).sort());
    T.FISHING.forEach((p, i) => { l.place(p.x, p.y + 0.1, p.z); w.run(0.5); assert.ok(l.mode === 'land' && l.grounded, `${p.id}: ${l.mode}`); assert.equal(T.fishingNear(l.x, l.y, l.z), i); assert.ok(floorAt(p.to.x, p.to.z) < -2, p.id); assert.ok(w.physics.clear({ x: p.x, y: p.y + 1.6, z: p.z }, { x: p.to.x, y: 0.2, z: p.to.z }) > 0.95, `${p.id}: something in the way`); for (const q of Object.values(PEOPLE)) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > 3.6 + q.r * 0.7 - 0.2, 'too close to somebody'); });
    w.physics.destroy();
});
test('fishing cannot be lost: early or late only means a little longer, and new friends come first', () => {
    const met = new Set(); let n = 0.3; const f = T.createFishing(id => met.has(id), () => false, () => (n = (n * 7.13 + 0.17) % 1)), events = [];
    const until = (state, most = 60) => { let t = 0; while (f.state !== state) { const e = f.step(TICK); if (e) events.push(e); assert.ok((t += TICK) < most, `${state} never came`); } return t; };
    f.start(1); until('wait'); assert.equal(f.pull(), '', 'too early'); until('bite', 16); until('wait'); assert.ok(events.includes('away'), 'too late'); assert.ok(until('bite', 12) < 12);
    for (let i = 0; i < 3; i++) { until('bite', 16); const id = f.pull(); assert.ok(T.FISHING[1].fish.includes(id) && !met.has(id), 'somebody new'); met.add(id); until('cast'); }
    until('bite', 16); assert.ok(T.FISHING[1].fish.includes(f.pull())); f.stop(); assert.equal(f.at, -1); assert.equal(f.step(TICK), '');
});
test('lanterns, people and shells of the islands can be reached, and every find has a home', async () => {
    const w = await lagoon(), l = w.lumi;
    T.LANTERNS.forEach((p, i) => { let best = 9; for (let a = 0; a < 6.28; a += 0.7) { const x = p.x + Math.cos(a) * 1.2, z = p.z + Math.sin(a) * 1.2; l.place(x, p.floats ? -1 : floorAt(x, z) + 0.1, z, p.floats ? 'surface' : 'land'); w.run(0.5); best = Math.min(best, Math.hypot(l.x - p.x, l.y + CENTRE - p.y, l.z - p.z)); } assert.ok(best < 1.9, `lantern ${i}: ${best.toFixed(1)} m`); });
    for (const id of ['juno', 'kelo', 'bo']) assert.ok(inTropics(PEOPLE[id].x, PEOPLE[id].z) < 1, id);
    for (const s of T.STONES) assert.ok(Math.abs(floorAt(s.to.x, s.to.z) - s.y) < 1.2); for (const k of ['dot', 'west', 'ring', 'bar']) { const i = ISLES[k]; l.place(i.x, floorAt(i.x, i.z) + 0.3, i.z); w.run(0.5); assert.equal(l.mode, 'land', k); }
    w.physics.destroy();
});
test('the boat sails round the islands to Lantern Landing; Kelo\'s sail makes it quicker', async () => {
    const w = await lagoon(), boat = createBoat(w.physics), to = BERTHS[2]; let t = 0; const way = [{ x: 30, z: 14 }, { x: 45, z: -14 }, { x: 46, z: -48 }, { x: 34, z: -62 }, to]; let n = 0;
    for (let i = 0; i < 60 * 60 && Math.hypot(to.x - boat.x, to.z - boat.z) > 5; i++) { const g = way[n]; if (n < way.length - 1 && Math.hypot(g.x - boat.x, g.z - boat.z) < 6) n++; const d = Math.atan2(g.x - boat.x, g.z - boat.z) - boat.yaw, turn = Math.atan2(Math.sin(d), Math.cos(d)); boat.step({ x: Math.max(-1, Math.min(1, -turn * 2)), y: Math.abs(turn) > 1 ? 0.5 : 1 }, t); t += TICK; }
    assert.equal(boat.berthNear(), to, `at ${boat.x.toFixed(1)}, ${boat.z.toFixed(1)}`); boat.tie(to); for (let i = 0; i < 400; i++) { boat.step(null, t); t += TICK; }
    assert.ok(Math.hypot(to.x - boat.x, to.z - boat.z) < 0.8); const p = boat.stepOff(); w.lumi.place(p.x, p.y, p.z, p.mode); w.run(1); assert.ok(w.lumi.mode === 'land' && w.lumi.y > 0.9, 'onto the dock'); walkTo(w, [[26, -80], [26.6, -84]], 8); assert.ok(w.lumi.y > 0.9);
    const top = quick => { boat.quick = quick; boat.place(20, 20, 0); for (let i = 0; i < 300; i++) { boat.step({ x: 0, y: 1 }, t); t += TICK; } return boat.speed; }; const plain = top(false); assert.ok(top(true) > plain * 1.15); w.physics.destroy();
});
test('dolphins stay in deep water and really leap; hermit crabs stay on the sand; the sea is deep at the edge of the map', () => {
    const o = {}; let top = -9; for (let t = 0; t < 120; t += 0.05) for (let i = 0; i < T.DOLPHINS; i++) { T.dolphinAt(i, t, o); top = Math.max(top, o.y); assert.ok(o.y - 0.5 > floorAt(o.x, o.z), `dolphin in the sand at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`); for (const r of rocks) assert.ok(Math.hypot((o.x - r.x) / (r.rx + 0.6), (o.y - r.y) / (r.ry + 0.6), (o.z - r.z) / (r.rz + 0.6)) > 1, 'dolphin in a rock'); } assert.ok(top > 1.2);
    T.HERMITS.forEach((h, i) => { for (let t = 0; t < 24; t += 0.1) { T.hermitAt(i, t, o); assert.ok(o.y > 0.1, `crab ${i} under water`); } });
    for (let x = -70; x <= 78; x += 2) assert.ok(floorAt(x, -127) < -7, `${x}: ${floorAt(x, -127).toFixed(1)}`); assert.ok(TROPICS.z - TROPICS.rz > -127 && inTropics(LANDING.x, LANDING.z1) < 1 && inTropics(0, -60) > 1);
});

// --- the small lives of the reef ---
import { createReef, NIBBLES } from '../ui/aqua/js/reeflife.js';
const bed = { x: 20, y: floorAt(20, 80), z: 80, s: 0.9 }, far = { x: 0, y: 5, z: -300, speed: 0, wet: false };
test('clownfish keep to their anemone, hide from a rush or a giant, and come out again', () => {
    const reef = createReef({ anemones: [bed, { ...bed, x: 24, y: floorAt(24, 80) }] }), eye = bed, run = (n, lumi, giants) => { for (let i = 0; i < n; i++) reef.step(1 / 30, i / 30, lumi, eye, 70, giants); };
    run(300, far); assert.ok(reef.clowns.length >= 2);
    for (const f of reef.clowns) { assert.ok(f.hidden < 0.1); assert.ok(Math.hypot(f.x - f.bed.x, f.z - f.bed.z) < 1.2, 'never leaves'); }
    run(30, { x: bed.x + 2, y: bed.y + 1, z: bed.z, speed: 8, wet: true }); assert.ok(reef.clowns[0].hidden > 0.8);
    run(400, { x: bed.x + 3, y: bed.y + 1, z: bed.z, speed: 0.5, wet: true }); assert.ok(reef.clowns[0].hidden < 0.1, 'a calm Lumi is welcome');
    run(30, far, [{ x: bed.x, y: bed.y + 2, z: bed.z, r: 2.2 }]); assert.ok(reef.clowns[0].hidden > 0.8, 'a manta overhead');
});
test('rays lie still until somebody comes close, then settle on open sand somewhere else; eels duck and return', () => {
    const reef = createReef(), ray = reef.rays[0], was = { x: ray.x, z: ray.z }; let silt = 0;
    const run = (n, lumi) => { for (let i = 0; i < n; i++) silt += reef.step(1 / 30, i / 30, lumi, ray, 70).filter(e => e.kind === 'silt').length; };
    ray.wait = 99; run(60, far); assert.equal(ray.state, 'rest'); assert.ok(Math.hypot(ray.x - was.x, ray.z - was.z) < 0.01);
    run(10, { x: ray.x + 1, y: ray.y + 0.5, z: ray.z, speed: 1, wet: true }); assert.equal(ray.state, 'glide'); assert.ok(silt > 0, 'stirs up the sand');
    for (let i = 0; i < 3000 && ray.state === 'glide'; i++) { reef.step(1 / 30, i / 30, far, ray, 70); assert.ok(ray.y > floorAt(ray.x, ray.z)); }
    assert.equal(ray.state, 'rest'); assert.ok(Math.hypot(ray.x - was.x, ray.z - was.z) > 5); assert.ok(!rocks.some(o => Math.hypot((ray.x - o.x) / o.rx, (ray.y - o.y) / o.ry, (ray.z - o.z) / o.rz) < 1));
    const eel = reef.eels[0], by = { x: eel.x + 1, y: eel.y + 0.6, z: eel.z, speed: 1, wet: true };
    for (let i = 0; i < 30; i++) reef.step(1 / 30, 0, by, eel, 70); assert.ok(eel.out < 0.2); for (let i = 0; i < 300; i++) reef.step(1 / 30, 0, far, eel, 70); assert.ok(eel.out > 0.9);
});
test('the small lives stay in the water, out of the sand and out of the stone', () => {
    const reef = createReef({ anemones: [bed] }), swim = [...reef.butterflies, ...reef.parrots, ...reef.lions]; assert.ok(NIBBLES.length > 60);
    for (const eye of [{ x: 0, y: -5, z: 25 }, { x: 0, y: -5, z: 85 }, { x: 6, y: -3, z: -97 }]) for (let i = 0; i < 900; i++) {
        reef.step(1 / 30, i / 30, { x: eye.x + Math.sin(i / 60) * 9, y: eye.y, z: eye.z + Math.cos(i / 60) * 9, speed: i % 300 < 60 ? 9 : 2, wet: true }, eye, 70);
        if (i % 10 === 0) { for (const f of swim) { assert.ok(f.y <= -1.4 && f.y > floorAt(f.x, f.z), `${f.x} ${f.y} ${f.z}`); assert.ok(!rocks.some(o => Math.hypot((f.x - o.x) / o.rx, (f.y - o.y) / o.ry, (f.z - o.z) / o.rz) < 0.97), 'in stone'); } for (const f of [...reef.crabs, ...reef.shrimps]) assert.ok(f.y < -1 && f.y >= floorAt(f.x, f.z) - 1e-6); }
    }
});
test('a school opens up for a giant, and one that strays comes back', () => {
    const school = createSchool(SCHOOLS[0], 5), nobody = { x: 0, y: 0, z: 0, speed: 0, wet: false }; let strayed = 0;
    for (let i = 0; i < 2400; i++) { school.step(1 / 30, nobody); if (school.stray) strayed++; } assert.ok(strayed > 100 && strayed < 2000);
    const mid = k => school.fish.reduce((a, f) => a + f[k], 0) / school.fish.length, giant = { x: mid('x'), y: mid('y'), z: mid('z'), r: 1.6 };
    for (let i = 0; i < 90; i++) school.step(1 / 30, nobody, [giant]); assert.ok(school.fish.every(f => Math.hypot(f.x - giant.x, f.y - giant.y, f.z - giant.z) > 1.4));
});

// --- the last three regions: the Abyss, the Forgotten Ocean, the Skywater Islands ---
// A small stand-in for main.js: it keeps the words, opens the doors and lets Lumi be moved about
async function region(words = []) {
    const w = await lagoon(), told = []; let log = words; const g = { lumi: () => w.lumi, facts: () => facts(log), gain: list => { log = [...new Set([...log, ...list])]; return list; }, note: t => told.push(t), toast() {}, announce: n => told.push(n), time: () => w.now(), sound() {}, fx() {}, joy() {}, open: k => w.physics.open(k), bell() {}, ringing() {}, rainbow() {}, wake() {}, enter: z => told.push(z ? z.id : '') };
    const r = createRegions(g), swim = (seconds, input) => w.run(seconds, input, () => r.tick(TICK, '', null, w.lumi.mode === 'under'));
    return { ...w, r, swim, told, has: x => log.includes(x) };
}
test('everything to find in the new regions stands in open water, and no animal swims through rock', () => {
    const inside = (p, up = 0.9) => rocks.some(k => Math.hypot((p.x - k.x) / k.rx, (p.y + up - k.y) / k.ry, (p.z - k.z) / k.rz) < 1);
    for (const [name, list] of Object.entries({ bloom: A.BLOOMS, piece: A.PIECES, plate: A.PLATES, bell: O.SHIPBELLS, lamp: O.LAMPS, signal: A.SIGNALS })) list.forEach((p, i) => assert.ok(!inside(p) && p.y >= floorAt(p.x, p.z) - 0.1, `${name} ${i}`));
    const o = {}; for (let t = 0; t < 400; t += 0.5) for (const [name, p] of [['angler', A.anglerAt(0, t, {})], ['mother', A.motherAt(t, {})], ['chain', A.chainAt(t, 0, {})], ['oarfish', O.oarAt(t, 0, {})], ['Wander', O.wanderAt(t, {})]]) { assert.ok(p.y - 1 > floorAt(p.x, p.z), `${name} in the sand at ${t}`); assert.ok(!inside(p, 0), `${name} in a rock at ${t}`); }
    for (let t = 0; t < 400; t += 0.5) { K.skyWhaleAt(t, o); assert.ok(K.SKYISLES.every(i => Math.hypot(o.x - i.x, o.z - i.z) > i.r + 4 || Math.abs(o.y - i.y) > 9), `the cloud whale meets an island at ${t}`); }
});
test('without the helmet the current keeps Lumi out of the Abyss, with it Lumi reaches the bottom', async () => {
    const w = await lagoon(), { lumi } = w; const down = deep => { dive.deep = deep; lumi.place(-90, -20, 70, 'under'); w.run(16, { down: true, y: 0.4, yaw: Math.PI }); return lumi.y; };
    const a = down(false), b = down(true); dive.deep = false; assert.ok(a > -36, `without: ${a.toFixed(1)}`); assert.ok(b < -42, `with: ${b.toFixed(1)}`); w.physics.destroy();
});
test('the Abyss: flowers open with a spin, three plates open the door, and the song is behind it', async () => {
    dive.deep = true; const w = await region(['helmet']), { lumi, r } = w;
    A.BLOOMS.forEach((p, i) => { lumi.place(p.x + 2.4, p.y + 1, p.z, 'under'); w.swim(0.2); r.spin(); assert.ok(r.strike(lumi.x, lumi.y, lumi.z, true), 'bloom ' + i); assert.ok(w.has('bloom:' + i)); }); assert.ok(w.told.includes('abyss'));
    const shut = () => { lumi.place(A.DOOR.x - 3, A.DOOR.y + 0.8, A.DOOR.z, 'under'); w.swim(2.5, { y: 1, yaw: -Math.PI / 2 }); return lumi.x; }; assert.ok(shut() < A.DOOR.x + 0.3, 'the door is shut');
    lumi.place(A.PLATES[0].x, A.PLATES[0].y + 1, A.PLATES[0].z, 'under'); w.swim(1.5, { down: true }); assert.ok(r.plates.left[0] > 20, 'a plate goes down'); lumi.place(-90, -40, 104, 'under'); w.swim(A.HOLD + 1); assert.equal(r.plates.left[0], 0, 'and comes up again');
    // the round at a calm swim: from plate to plate before the first comes up
    const to = p => { for (let i = 0; i < 60 * 20 && Math.hypot(p.x - lumi.x, p.z - lumi.z) > 0.9; i++) w.swim(TICK, { y: 1, fast: true, yaw: Math.atan2(lumi.x - p.x, lumi.z - p.z), pitch: lumi.y < p.y + 3 && Math.hypot(p.x - lumi.x, p.z - lumi.z) > 5 ? 0.3 : -0.2 }); w.swim(1.4, { down: true }); };
    lumi.place(A.PLATES[0].x, A.PLATES[0].y + 1, A.PLATES[0].z, 'under'); w.swim(1, { down: true }); to(A.PLATES[1]); to(A.PLATES[2]); assert.ok(w.has('hush'), `plates: ${r.plates.left.map(v => v.toFixed(0))}`);
    shut(); w.swim(3, { y: 1, yaw: -Math.PI / 2 }); assert.ok(w.has('song'), `stopped at ${lumi.x.toFixed(1)}`); dive.deep = false; w.physics.destroy();
});
test('the Forgotten Ocean: bells in the right order open the cabin, and five lamps wake Wander', async () => {
    const w = await region(), { lumi, r } = w, go = p => { lumi.place(p.x + 1.4, p.y + 0.6, p.z, 'under'); w.swim(0.1); return r.use(true); };
    assert.ok(go(O.SHIPBELLS[0])); assert.equal(r.watch.right, 0); for (const i of O.WATCH) assert.ok(go(O.SHIPBELLS[i]), 'bell ' + i); assert.ok(w.has('cabin')); assert.ok(w.told.includes('forgotten'));
    const c = O.CABIN, s = O.SEXTANT; lumi.place(c.x + Math.sin(c.turn) * 2, s.y - 0.5, c.z + Math.cos(c.turn) * 2, 'under'); w.swim(3, { y: 1, yaw: Math.atan2(lumi.x - s.x, lumi.z - s.z) }); assert.ok(w.has('sextant'), `${Math.hypot(lumi.x - s.x, lumi.z - s.z).toFixed(1)} m away`);
    // any start can be lit: try every set of at most five touches
    let best = null; for (let m = 1; m < 32; m++) { const on = [...O.createLamps().on]; for (let i = 0; i < 5; i++) if (m >> i & 1) for (const k of [i, (i + 1) % 5, (i + 4) % 5]) on[k] = !on[k]; if (on.every(Boolean)) best = m; } assert.ok(best); for (let i = 0; i < 5; i++) if (best >> i & 1) assert.ok(go(O.LAMPS[i])); assert.ok(w.has('wander')); assert.ok(r.lamps.open); w.physics.destroy();
});
test('the Skywater Islands: the river lifts Lumi up, every island is reached, and a fall ends in the sea', async () => {
    const w = await region(['glider']), { lumi, r } = w, ride = v => { const a = v.points[0]; lumi.place(a.x, a.y - 0.8, a.z, 'under'); w.swim(12); }, isle = id => { const i = K.SKYISLES.find(q => q.id === id); return Math.hypot(lumi.x - i.x, lumi.z - i.z) < i.r && Math.abs(lumi.y - i.y) < 7; };
    K.air.fill = 1; K.air.bridge = true; const to = { rise: 'step', lake: 'lake', garden: 'garden', ruins: 'ruins', crown: 'crown' };
    for (const v of K.RIVERS) { ride(v); assert.ok(isle(to[v.id]), `${v.id} ends at ${lumi.x.toFixed(0)}, ${lumi.y.toFixed(0)}, ${lumi.z.toFixed(0)}`); } assert.ok(w.told.includes('skywater')); K.air.fill = 0; K.air.bridge = false;
    K.BELLS.forEach((p, i) => { lumi.place(p.x + 1, p.y + 0.6, p.z); w.swim(0.6); assert.ok(r.use(false), 'bell ' + i); }); K.CRYSTALS.slice(0, 4).forEach((p, i) => { lumi.place(p.x, p.y - 0.6, p.z, i === 1 ? 'under' : 'land'); w.swim(0.3); assert.ok(w.has('sky:' + i), 'crystal ' + i); });
    [4, 5].forEach(i => { const p = K.CRYSTALS[i], l = K.LEAVES.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b)); lumi.place(l.x, l.y + 2, l.z); w.swim(2.5); assert.ok(w.has('sky:' + i), 'crystal over a leaf ' + i); });
    lumi.glider = true; lumi.place(70, 60, -70); let slowest = 0; w.run(2, { up: true, y: 1, yaw: 0 }, i => { if (i > 60) slowest = Math.min(slowest, lumi.vel.y); }); assert.ok(slowest > -4 && lumi.gliding, `sinks at ${slowest.toFixed(1)}`);
    lumi.glider = false; lumi.place(70, 60, -92); w.run(6); assert.ok(lumi.y < 0 && lumi.mode !== 'land', 'safe in the sea'); w.physics.destroy();
});
test('the sky turns from morning to night and back, and weather only ever changes slowly', () => {
    const w = createWeather(); let was = null; for (let t = 0; t < 2400; t += 0.5) { w.step(0.5, t); const s = skyAt(hourAt(t), w), now = [...s.top, ...s.low, s.day, s.stars]; assert.ok(now.every(v => Number.isFinite(v) && v >= 0 && v < 3), `at ${t}`); if (was) now.forEach((v, i) => assert.ok(Math.abs(v - was[i]) < 0.06, `a jump at ${t}: ${was[i].toFixed(2)} to ${v.toFixed(2)}`)); was = now; }
    assert.ok(skyAt(12, w).day > skyAt(0, w).day); assert.ok(Object.keys(WEATHERS).length >= 6);
});
test('ring races: every course is open water or open air, a swimmer who only aims for the next ring finishes, and the sky one falls at a glider\'s slope', async () => {
    const w = await region(['glider', 'hop', 'helmet']), { lumi } = w;
    for (const [i, c] of E.RACES.entries()) {
        [c.start, ...c.rings].slice(1).forEach((p, k) => { const a = [c.start, ...c.rings][k]; assert.ok(w.physics.clear(a, p) > 0.99, `${c.id}: something stands before ring ${k + 1}`); });
        lumi.glider = !!c.sky; lumi.place(c.start.x, c.start.y, c.start.z, c.sky ? 'land' : 'under'); const race = E.createRace(); race.begin(i); let end = '', left = 60 * 150, was = null;
        while (!end && left-- > 0) { const p = race.course.rings[race.next], flat = Math.hypot(p.x - lumi.x, p.z - lumi.z); if (race.count <= 0) w.run(TICK, { y: 1, fast: true, up: c.sky ? was !== 'up' && lumi.y < p.y + 2 : false, yaw: Math.atan2(lumi.x - p.x, lumi.z - p.z), pitch: Math.atan2(p.y - lumi.y, flat) }); const e = race.step(TICK, lumi.x, lumi.y + CENTRE, lumi.z); if (e === 'finish' || e === 'left') end = e; }
        if (!c.sky) assert.equal(end, 'finish', `${c.id}: ${end || 'still going'} at ring ${race.next}`);
    }
    // the race in the sky can be flown: no ring is higher than a glider starting at the crown can still reach
    const sky = E.RACES[2]; assert.ok(sky.rings.slice(1).every((p, k) => { const a = sky.rings[k], flat = Math.hypot(p.x - a.x, p.z - a.z); return (a.y - p.y) / flat > 0.25; })); w.physics.destroy();
});
test('races never punish, Zip waits, and a race left behind ends by itself', () => {
    const r = E.createRace(); r.begin(0); const said = []; for (let i = 0; i < 60 * 60 && r.on; i++) { const e = r.step(TICK, 13, -3, 22); if (e) said.push(e); } assert.ok(said.includes('go')); assert.ok(r.on, 'waiting at the start is allowed'); assert.ok(E.along(r.course, r.zip).x !== undefined);
    let e = ''; for (let i = 0; i < 60 * 9 && r.on; i++) e = r.step(TICK, 100, 0, 100); assert.equal(e, 'left'); assert.ok(!r.on);
});
test('friends, stands and photos: earned, shown once each, and a damaged save is mended', () => {
    const f = known([], [], []); assert.ok(E.FRIENDS.every(q => !E.comes(q, f))); const all = known(E.FRIENDS.map(q => q.need), [], []); assert.ok(E.FRIENDS.every(q => E.comes(q, all) && QUESTS.some(k => q.need === 'done:' + k.id))); assert.equal(E.looks(f), 1);
    const have = known(['relic:cup', 'gem:1', 'saw:manta'], [], []), stands = Array(8).fill(''), seen = []; for (let i = 0; i < 4; i++) { stands[0] = E.nextShow(stands, 0, have); seen.push(stands[0]); } assert.equal(new Set(seen).size, 4); assert.ok(seen.includes('')); stands[0] = 'gem:1'; for (let i = 0; i < 4; i++) { stands[1] = E.nextShow(stands, 1, have); assert.notEqual(stands[1], 'gem:1'); }
    const jpg = 'The lagoon|data:image/jpeg;base64,AAAA', s = { friend: 'nobody', look_: 9, stands: ['gem:1', 'gem:1', 4, 'relic:none'], door: [1, 2], best: ['x', 12], photos: [jpg, 'javascript:1', 5, ...Array(12).fill(jpg), 'x|data:image/jpeg;base64,' + 'A'.repeat(30000)] }; E.tidy(s);
    assert.equal(s.friend, ''); assert.equal(s.look_, 0); assert.deepEqual(s.stands.filter(Boolean), ['gem:1']); assert.equal(s.stands.length, 8); assert.deepEqual(s.door, []); assert.equal(s.photos.length, 8); assert.ok(s.photos.every(p => p === jpg)); assert.ok(E.PHOTOS * E.PHOTO_LONG < 170000, 'the album fits in the save');
    const near = E.sensed(f, [], 0, -2, 20); assert.ok(near.length > 3 && near.length <= E.SENSE.most); assert.ok(near.every((p, i) => !i || p.d >= near[i - 1].d)); assert.equal(E.clockOf(65.25), '1:05.2');
});
test('lamp jellies sleep in the sand by day and swim free of floor and surface at night', () => {
    for (let i = 0; i < N.LAMPJELLIES.length; i++) for (let t = 0; t < 120; t += 3) { const d = N.lampjellyAt(i, t, 0, {}), n = N.lampjellyAt(i, t, 1, {}); assert.ok(d.size < 0.05); assert.ok(n.size > 0.3 && n.y < -0.8, `jelly ${i} at ${n.y}`); assert.ok(n.y > floorAt(n.x, n.z) + 0.3, `jelly ${i} in the sand`); }
});
test('compass: north is up the map, and the short way round is taken', () => {
    assert.equal(G.headingOf(0), 0); assert.equal(Math.round(G.headingOf(Math.PI)), 180); assert.equal(Math.round(G.headingOf(-Math.PI / 2)), 90); assert.equal(G.bearingTo({ x: 0, z: 0 }, { x: 5, z: 0 }), 90); assert.equal(G.bearingTo({ x: 0, z: 0 }, { x: 0, z: 5 }), 180); assert.equal(G.turnTo(350, 10), 20); assert.equal(G.turnTo(10, 350), -20); assert.equal(G.clockText(9.52), '09:30'); assert.equal(G.clockText(24), '00:00');
});
test('thumb buttons: always one big one, never two alike, and every hint that needs E or Q can be answered', () => {
    const base = { mode: 'land', air: false, aboard: '', riding: false, talking: false, near: '', has: () => true }, keys = s => Object.values(layout({ ...base, ...s })).map(b => b[0]);
    const nears = ['', 'talk', 'ride', 'wander', 'fish', 'pull', 'sail', 'board', 'throw', 'take', 'read', 'turn', 'mirror', 'roll', 'race', 'show', 'dial', 'lamp', 'bell', 'ship', 'wake', 'bloom', 'dig', 'coin', 'ring', 'push'];
    for (const mode of ['land', 'surface', 'under']) for (const near of nears) for (const has of [() => true, () => false]) { const k = keys({ mode, near, has }); assert.ok(k.length >= 2); assert.equal(new Set(k).size, k.length, `${mode} ${near}: ${k}`); assert.ok(k.includes('Space') && k.includes('KeyQ'), `${mode} ${near}: ${k}`); if (mode !== 'land') assert.ok(k.includes('KeyC')); if (near && nears.indexOf(near) < 20) assert.equal(layout({ ...base, mode, near, has }).main[0], 'KeyE', near); if (nears.indexOf(near) >= 20) assert.ok(k.includes('KeyQ')); }
    for (const s of [{ aboard: 'boat' }, { aboard: 'sub' }, { riding: true }, { talking: true, more: true }]) assert.ok(keys(s).includes('KeyE')); assert.ok(keys({ aboard: 'sub' }).includes('KeyC'));
});
