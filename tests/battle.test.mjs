// Battle Realm: real matches with real Jolt, no browser.  Run:  node --test tests/battle.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhysics, joltMemory } from '../ui/battle/js/physics.js';
import { createMatch, emptyInput } from '../ui/battle/js/sim.js';
import { createRival, routePress } from '../ui/battle/js/ai.js';
import { ARENA, RULES, FIGHTERS, ROUTES } from '../ui/battle/js/data.js';

async function arena(ids = ['ember', 'frost']) {
    const physics = await createPhysics();
    const match = createMatch(physics, ids);
    const log = [];
    const run = (ticks, a = {}, b = {}) => {
        for (let i = 0; i < ticks; i++) log.push(...match.step([{ ...emptyInput(), ...(typeof a === 'function' ? a(i) : a) }, { ...emptyInput(), ...(typeof b === 'function' ? b(i) : b) }]));
    };
    const [p, q] = match.fighters;
    const put = (f, x, z, y = 0.05) => { f.body.place(x, y, z); f.pos = f.body.pos; f.vel = { x: 0, y: 0, z: 0 }; };
    const close = () => { put(p, 0, 0); put(q, 1.3, 0); run(10); log.length = 0; };
    run(30);
    return { physics, match, log, run, p, q, put, close, seen: type => log.filter(e => e.type === type) };
}

test('fighters stand on the floor, run, jump twice and land', async () => {
    const t = await arena();
    assert.ok(t.p.body.grounded && Math.abs(t.p.pos.y) < 0.15, `resting at ${t.p.pos.y}`);
    const x = t.p.pos.x;
    t.run(40, { mz: 1 });
    assert.ok(t.p.pos.z > 3, `walked to ${t.p.pos.z}`);
    assert.ok(Math.abs(t.p.pos.x - x) < 0.6);
    t.run(12, { jump: true });
    const first = t.p.pos.y;
    t.run(2);
    t.run(20, { jump: true });
    assert.ok(first > 1 && t.p.pos.y > first, 'second jump goes higher');
    t.run(120);
    assert.ok(t.p.body.grounded);
    t.physics.destroy();
});

test('a light chain lands three hits with shrinking damage', async () => {
    const t = await arena();
    t.close();
    t.run(70, i => ({ light: i % 8 < 2 }));
    const hits = t.seen('hit');
    assert.equal(hits.length, 3);
    assert.deepEqual(hits.map(h => h.combo), [1, 2, 3]);
    assert.ok(hits[1].damage < hits[0].damage);
    t.physics.destroy();
});

test('block reduces damage, a timed block staggers the attacker, grab beats block', async () => {
    const t = await arena();
    t.close();
    t.run(50, i => ({ light: i === 20 }), { block: true });
    assert.equal(t.seen('blocked').length, 1);
    assert.ok(t.q.hp > RULES.hp - 1);
    t.run(40);
    t.close();
    t.run(20, i => ({ light: i === 0 }), i => ({ block: i >= 4 }));
    assert.equal(t.seen('parry').length, 1);
    assert.equal(t.p.state, 'stun');
    t.run(60);
    t.close();
    const before = t.q.hp;
    t.run(40, i => ({ grab: i === 15 }), { block: true });
    assert.ok(before - t.q.hp >= 10);
    t.physics.destroy();
});

test('a dodge slips through an attack and spends energy', async () => {
    const t = await arena();
    t.close();
    t.run(30, i => ({ light: i === 0 }), i => ({ dodge: i === 2 }));
    assert.equal(t.seen('hit').length, 0);
    assert.ok(t.q.energy < RULES.energy);
    t.physics.destroy();
});

test('every fighter lands every ranged, signature, special and ultimate move', async () => {
    for (const id of Object.keys(FIGHTERS)) {
        for (const key of ['ranged', 'signature', 'special', 'ultimate']) {
            const move = FIGHTERS[id].moves[key];
            if (move.kind === 'bloom') continue;  // a shield: tested below
            const t = await arena([id, id === 'ember' ? 'frost' : 'ember']);
            const close = move.kind === 'spin' || move.kind === 'zone' || move.kind === 'overdrive' || move.name === 'Supernova' || move.name === 'Solar Burst' || move.name === 'Dome of Light';
            t.put(t.p, -2, 0);
            t.put(t.q, close ? -0.5 : 2.5, 0);
            t.run(10);
            t.p.ult = 100;
            t.run(260, i => ({ [key]: i === 0 }));
            assert.ok(t.seen('hit').length > 0, `${id} ${key} never hit`);
            assert.ok(t.q.hp < RULES.hp && t.p.state === 'free', `${id} ${key}: ${t.p.state}`);
            t.physics.destroy();
        }
    }
});

test('the special tricks: shield, zaps, stars, snare, blink, grove, overdrive', async () => {
    let t = await arena(['verdant', 'ember']);
    t.close();
    t.run(40, i => ({ special: i === 0 }));
    t.run(30, {}, i => ({ light: i === 0 }));
    assert.equal(t.seen('absorb').length, 1);
    assert.equal(t.p.hp, RULES.hp);
    t.physics.destroy();

    t = await arena(['volt', 'ember']);
    t.put(t.p, -3, 0); t.put(t.q, 3, 0); t.run(10);
    t.run(120, i => ({ special: i === 0 }));
    assert.equal(t.seen('zap').length, 3);
    assert.equal(t.seen('hit').length, 4);
    t.p.ult = 100;
    t.run(90, i => ({ ultimate: i === 0 }));
    assert.ok(t.p.boost > 0);
    t.physics.destroy();

    t = await arena(['nova', 'ember']);
    t.put(t.p, -4, 0); t.put(t.q, 3, 0); t.run(10);
    t.run(140, i => ({ special: i === 0 }));
    assert.equal(t.seen('strike').length, 3);
    t.physics.destroy();

    t = await arena(['verdant', 'ember']);
    t.put(t.p, -3, 0); t.put(t.q, 3, 0); t.run(10);
    t.run(70, i => ({ signature: i === 0 }));
    assert.equal(t.q.state, 'frozen');
    assert.equal(t.q.holdKind, 'root');
    t.physics.destroy();

    t = await arena(['shadow', 'ember']);
    t.put(t.p, -4, 0); t.put(t.q, 3, 0); t.run(10);
    t.run(60, i => ({ signature: i === 0 }));
    assert.ok(t.p.pos.x > t.q.pos.x - 0.5, 'came out behind');
    assert.ok(t.seen('hit').length > 0);
    t.physics.destroy();

    t = await arena(['verdant', 'ember']);
    t.close();
    t.p.hp = 50; t.p.ult = 100;
    t.run(500, i => ({ ultimate: i === 0 }));
    assert.ok(t.p.hp > 60, `grove healed to ${t.p.hp}`);
    assert.equal(t.match.zones.length, 0);
    t.physics.destroy();
});

test('every pair of fighters can finish a match, and no one is unbeatable', async () => {
    let seed = 3;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const ids = Object.keys(FIGHTERS), wins = Object.fromEntries(ids.map(id => [id, 0])), played = { ...wins };
    for (const a of ids) for (const b of ids) {
        if (a === b) continue;
        const t = await arena([a, b]);
        const one = createRival('hard', random), two = createRival('hard', random);
        for (let i = 0; i < 60 * 300 && t.match.winner === null; i++) t.match.step([one(t.match, 0), two(t.match, 1)]);
        assert.notEqual(t.match.winner, null, `${a} v ${b} never ended`);
        wins[[a, b][t.match.winner]]++; played[a]++; played[b]++;
        t.physics.destroy();
    }
    const rate = ids.map(id => `${id} ${(100 * wins[id] / played[id]).toFixed()}%`).join(', ');
    console.log('win rates (rival v rival): ' + rate);
    for (const id of ids) assert.ok(wins[id] > 0 && wins[id] < played[id], rate);
});

test('falling into the lava costs health and brings the fighter back', async () => {
    const t = await arena();
    t.put(t.q, ARENA.radius + 2, 0, 1);
    t.run(200);
    assert.equal(t.seen('ringout').length, 1);
    assert.equal(t.q.hp, RULES.hp - RULES.ringOutDamage);
    assert.ok(t.q.body.grounded && t.q.pos.y >= -0.1);
    t.physics.destroy();
});

test('a charged heavy hits harder and breaks a crate', async () => {
    const t = await arena();
    t.close();
    t.run(40, i => ({ heavy: i === 0 }));
    const quick = t.seen('hit')[0].damage;
    t.run(60);
    t.close();
    t.run(90, i => ({ heavy: i < 70 }));
    assert.ok(t.seen('hit')[0].damage > quick * 1.5);
    const c = ARENA.crates[0];
    t.put(t.p, c.x - 1.4, c.z);
    t.put(t.q, 6, 6);
    t.p.locked = false;
    t.run(5, { mx: 0.2 });
    t.run(60, i => ({ heavy: i === 0 }));
    assert.equal(t.seen('crate').length, 1);
    t.physics.destroy();
});

test('two rivals play a whole match to a knock out, and the dummy never attacks', async () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const t = await arena();
    const a = createRival('hard', random), b = createRival('normal', random);
    for (let i = 0; i < 60 * 240 && t.match.winner === null; i++) t.log.push(...t.match.step([a(t.match, 0), b(t.match, 1)]));
    assert.notEqual(t.match.winner, null, `still ${t.p.hp.toFixed()} v ${t.q.hp.toFixed()}`);
    for (const f of t.match.fighters) assert.ok([f.pos.x, f.pos.y, f.pos.z, f.hp].every(Number.isFinite));
    t.run(200);
    assert.equal(t.match.fighters[1 - t.match.winner].state, 'ko');
    t.physics.destroy();

    const dummy = await arena();
    const still = createRival('training', random);
    for (let i = 0; i < 600; i++) dummy.log.push(...dummy.match.step([emptyInput(), still(dummy.match, 1)]));
    assert.equal(dummy.seen('cast').length, 0);
    dummy.physics.destroy();
});

test('starting many matches does not use up physics memory', async () => {
    const first = async () => { const p = await createPhysics(); createMatch(p, ['ember', 'frost']); p.destroy(); };
    await first();
    const before = await joltMemory();
    for (let i = 0; i < 200; i++) await first();
    assert.ok(await joltMemory() - before < 100_000);
});

test('combos: heavy after a light hit launches or smashes, and a launcher can be followed into the air', async () => {
    const t = await arena();
    t.close();
    t.run(60, i => ({ light: i < 2, heavy: i >= 14 && i < 16 }));
    assert.ok(t.seen('hit').some(h => h.finisher === 'Launcher'), 'light, heavy launches');
    t.run(200);
    t.close();
    t.run(90, i => ({ light: i % 14 < 2 && i < 20, heavy: i >= 30 && i < 32 }));
    assert.ok(t.seen('hit').some(h => h.finisher === 'Smash'), 'light, light, heavy smashes');
    t.run(200);
    t.close();
    t.run(120, i => ({ light: i < 2 || (i >= 56 && i < 58), heavy: (i >= 14 && i < 16) || (i >= 80 && i < 82), jump: i >= 36 && i < 38 }));
    const names = t.seen('hit').map(h => h.finisher);
    assert.ok(names.includes('Launcher') && t.seen('hit').length >= 3, `juggle: ${names}`);
    assert.equal(t.seen('slam').length, 1, 'heavy in the air slams');
    t.physics.destroy();
});

test('a landed hit cancels into a special, and combos cannot go on for ever', async () => {
    const t = await arena();
    t.close();
    t.run(40, i => ({ light: i < 2, signature: i >= 12 && i < 14 }));
    assert.deepEqual(t.seen('cast').map(e => e.key), ['light', 'signature']);
    t.run(200);
    t.close();
    t.q.hp = RULES.hp;
    let longest = 0;
    for (let i = 0; i < 900; i++) {
        t.run(1, { light: i % 10 < 2, heavy: i % 34 >= 20 && i % 34 < 22, mx: t.q.pos.x > t.p.pos.x ? 0.2 : -0.2 });
        longest = Math.max(longest, t.q.combo);
    }
    assert.ok(longest < 14, `combo of ${longest}`);
    t.physics.destroy();
});

test('Eclipse leaves no ice behind; Frozen Horizon does', async () => {
    for (const [id, iced] of [['shadow', false], ['frost', true]]) {
        const t = await arena([id, 'ember']);
        t.close();
        t.p.ult = RULES.ult;
        t.run(80, i => ({ ultimate: i < 2 }));
        assert.equal(t.match.patches.some(p => p.r > 5), iced, id);
        t.physics.destroy();
    }
});

test('Dome of Light pushes the rival back and leaves a shield that soaks a hit and fades', async () => {
    const t = await arena(['lumen', 'ember']);
    t.close();
    t.run(45, i => ({ special: i < 2 }));
    assert.ok(t.seen('hit').length === 1 && Math.hypot(t.q.pos.x - t.p.pos.x, t.q.pos.z - t.p.pos.z) > 2.2, 'pushed away');
    assert.ok(t.p.shield > 0);
    t.run(200);
    assert.equal(t.p.shield, 0);
    t.physics.destroy();
});

test('Daybreak sweeps the rival more than once', async () => {
    const t = await arena(['lumen', 'ember']);
    t.close();
    t.p.ult = RULES.ult;
    t.run(160, i => ({ ultimate: i < 2 }));
    assert.ok(t.seen('hit').length >= 2, `${t.seen('hit').length} hits`);
    t.physics.destroy();
});

// Plays a power combo the way the rival does, against a partner who stands still
async function playRoute(id, route, gap = 1.4) {
    const t = await arena([id, 'ember']);
    t.put(t.p, -gap / 2, 1); t.put(t.q, gap / 2, 1);
    t.p.ult = RULES.ult;
    let afterFinisher = null, finisherMove = '', overdrive = null, combo = 0;
    for (let i = 0; i < 460; i++) {
        let press = routePress(t.match, 0, route);
        if (!press) { press = emptyInput(); if (!t.p.trail.length && !afterFinisher && i % 8 < 2) press.light = true; }
        for (const e of t.match.step([press, emptyInput()])) {
            if (e.type === 'finisher') { afterFinisher = e; finisherMove = t.p.moveKey; }
            if (e.type === 'cast' && e.over) overdrive = t.q.hp;
            if (e.type === 'hit' && e.by === 0) combo = Math.max(combo, e.combo);
        }
    }
    const result = { finisher: afterFinisher, finisherMove, overdrive: overdrive === null ? null : overdrive - t.q.hp, combo, state: t.q.state };
    t.physics.destroy();
    return result;
}

test('every fighter has two power combos, and each one can be landed to the end', async () => {
    for (const id of Object.keys(FIGHTERS)) {
        assert.equal(ROUTES[id].length, 2, id);
        for (const route of ROUTES[id]) {
            const r = await playRoute(id, route);
            assert.equal(r.finisher?.name, route.name, `${id}: ${route.name}`);
            assert.ok(r.overdrive > 0, `${id}: ${route.name} overdrive hits (${r.overdrive})`);
            assert.ok(r.combo <= 12, `${id}: ${route.name} ends (${r.combo} hits)`);
            assert.notEqual(r.state, 'stun', 'the rival gets back up');
        }
    }
});

test('a guarded hit drops a power combo, and an ultimate on its own is not an overdrive', async () => {
    const t = await arena();
    t.close();
    t.q.face = -Math.PI / 2;
    t.run(20, {}, { block: true });
    t.run(30, i => ({ light: i === 0 }), { block: true });
    assert.equal(t.p.trail.length, 0);
    t.run(90);
    t.p.ult = RULES.ult;
    t.run(4, i => ({ ultimate: i === 0 }));
    assert.equal(t.seen('cast').find(e => e.key === 'ultimate').over, false);
    t.physics.destroy();
});

test('element reactions: electricity pops a shield, the void bites the slowed, a heavy blow uproots', async () => {
    const jab = async (id, set, key = 'light') => {
        const t = await arena([id, 'ember']);
        t.close();
        set(t.q);
        t.run(40, i => ({ [key]: i === 0 }));
        t.physics.destroy();
        return { q: t.q, seen: t.seen };
    };
    const zapped = await jab('volt', q => { q.shield = 20; q.shieldT = 600; });
    assert.equal(zapped.seen('overload').length, 1);
    assert.equal(zapped.q.shield, 0);
    const bitten = await jab('shadow', q => { q.slow = 200; });
    assert.equal(bitten.seen('nightfall').length, 1);
    const torn = await jab('verdant', q => { q.state = 'frozen'; q.holdKind = 'root'; q.t = 200; }, 'heavy');
    assert.equal(torn.seen('uproot').length, 1);
});

test('every battle skin changes the outline, leaves the eyes in view and tucks its big pieces away', async () => {
    const { createRequire } = await import('node:module');
    globalThis.window = { THREE: createRequire(import.meta.url)('../ui/room/js/vendor/three.min.js') };
    const THREE = window.THREE;
    const { buildLumi } = await import('../ui/battle/js/lumi-model.js');
    const { battleLook, TIERS, LEGEND } = await import('../ui/battle/js/battle-skins.js');
    const view = { state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, hurtFlash: 0, won: false };
    const build = (def, look) => { const m = buildLumi(def, look); m.animate(view, 0.1, 1); m.root.updateMatrixWorld(true); return m; };
    const shown = o => !o || o.visible && shown(o.parent);
    // What the viewer sees first where each eye is
    const atEyes = m => [0, 1].map(i => {
        const eye = m.parts.eyes[i].pill.getWorldPosition(new THREE.Vector3());
        const ray = new THREE.Raycaster(new THREE.Vector3(eye.x, eye.y, 8), new THREE.Vector3(0, 0, -1));
        const hit = ray.intersectObject(m.root, true).find(h => shown(h.object));
        let o = hit.object; while (o && o !== m.parts.eyes[i].pill) o = o.parent;
        return !!o;
    });
    const size = m => new THREE.Box3().setFromObject(m.parts.tilt);
    for (const def of Object.values(FIGHTERS)) {
        assert.ok(LEGEND[def.element], `${def.id} has legendary effect colours`);
        const own = size(build(def, null));
        for (const [tier] of TIERS) {
            const model = build(def, battleLook(def.element, tier)), box = size(model);
            const grew = Math.max(box.max.x - own.max.x, box.max.y - own.max.y, own.min.x - box.min.x, own.min.z - box.min.z);
            assert.ok(grew > 0.1, `${def.id} ${tier} only grew ${grew.toFixed(2)}`);
            assert.deepEqual(atEyes(model), [true, true], `${def.id} ${tier} covers an eye`);
            model.tuck(); model.root.updateMatrixWorld(true);
            assert.ok(size(model).max.x <= box.max.x + 1e-6);
        }
    }
});

test('the signature performance runs moment, surge, pose and then stands at ease', async () => {
    const { signature, SIGN } = await import('../ui/battle/js/stage.js');
    const def = FIGHTERS.ember;
    assert.equal(signature(def, 0.3).react.kind, def.react);
    assert.ok(signature(def, SIGN.surge + 0.2).surge > 0);
    assert.equal(signature(def, SIGN.pose + 0.2).pose, true);
    assert.deepEqual(signature(def, SIGN.end + 1), {});
    assert.ok(SIGN.end >= 2 && SIGN.end <= 3);
});
