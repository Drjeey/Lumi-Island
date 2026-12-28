// Battle Realm: real matches with real Jolt, no browser.  Run:  node --test tests/battle.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhysics, joltMemory } from '../ui/battle/js/physics.js';
import { createMatch, emptyInput } from '../ui/battle/js/sim.js';
import { createRival, routePress } from '../ui/battle/js/ai.js';
import { ARENA, ARENAS, BOSSES, RULES, FIGHTERS, ROUTES } from '../ui/battle/js/data.js';
import { inArea } from '../ui/battle/js/boss.js';

async function arena(ids = ['ember', 'frost'], layout = ARENA) {
    const physics = await createPhysics(layout);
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
    // Skins are Lumi's; the creatures have none
    const lumis = Object.values(FIGHTERS).filter(f => !f.group);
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
    for (const def of lumis) {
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

test('body size: the Lumis keep the size they always had, and creatures are bigger', () => {
    for (const f of Object.values(FIGHTERS)) {
        if (!f.group) assert.deepEqual(f.body, { radius: 0.55, half: 0.3, top: 1.9, chest: 0.9, head: 2.55 }, f.id);
        else assert.ok(f.body.radius > 0.55 && f.body.top > 1.9, f.id);
    }
});

// One move by a creature on a partner who stands still; the events it raised and what became of both
async function act(id, button, gap, ticks = 200) {
    const t = await arena([id, 'ember']);
    t.put(t.p, -gap / 2, 1); t.put(t.q, gap / 2, 1);
    t.p.ult = RULES.ult;
    const full = t.q.hp, seen = [];
    let went = 0, hidden = false, hurt = 0;
    for (let i = 0; i < ticks; i++) {
        const press = emptyInput();
        if (i === 0) press[button] = true;
        for (const e of t.match.step([press, emptyInput()])) seen.push(e);
        went = Math.max(went, t.p.pos.y);
        hidden ||= !!t.p.under;
        hurt = Math.max(hurt, full - t.q.hp);  // the partner may be knocked off and come back fresh
    }
    const result = { types: seen.map(e => e.type), hurt, went, hidden, under: t.p.under };
    t.physics.destroy();
    return result;
}

test('a leap goes up and lands on the rival', async () => {
    for (const id of ['gargoyle', 'dragon']) {
        const r = await act(id, 'signature', 5);
        assert.ok(r.went > 1, `${id} rose ${r.went.toFixed(2)}`);
        assert.ok(r.types.includes('slam') && r.hurt > 0, id);
    }
});

test('a burrow hides the beast, warns where it will rise, and bursts there', async () => {
    const r = await act('abyss', 'special', 6);
    assert.ok(r.hidden && !r.under, 'went under and came back');
    assert.ok(r.types.indexOf('mark') < r.types.indexOf('slam'), 'the warning comes before the burst');
    assert.ok(r.hurt > 0);
});

test('Skyfire burns along the whole line, past the reach of anything else', async () => {
    assert.ok((await act('dragon', 'ultimate', 12)).hurt > 0);
});

// --- flight, air combat and the sky ------------------------------------------------------------------------
const random = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
async function sky(ids = ['ember', 'frost']) {
    const t = await arena(ids, ARENAS.frost);
    return t;
}
// Jump, jump again, then hold
const takeOff = i => ({ jump: i < 4 || i >= 8 });

test('holding jump after the double jump flies until stamina runs out, and the ground gives it back', async () => {
    const t = await arena();
    t.run(100, takeOff);
    assert.equal(t.p.flying, true);
    assert.ok(t.p.pos.y > 3, `flew to ${t.p.pos.y}`);
    assert.ok(t.p.pos.y < ARENA.ceiling + 0.6);
    t.run(150, { jump: true });
    assert.equal(t.p.stamina, 0);
    assert.equal(t.p.flying, false);
    t.run(150);
    assert.ok(t.p.body.grounded);
    assert.equal(t.p.stamina, RULES.flight.stamina);
    t.physics.destroy();
});

test('one jump held does not fly, and a hit ends a flight until jump is pressed again', async () => {
    const t = await arena();
    t.run(40, { jump: true });
    assert.equal(t.p.flying, false);
    t.run(80);
    t.run(50, takeOff);
    assert.equal(t.p.flying, true);
    // the rival is set beside them in the air and strikes
    t.put(t.q, t.p.pos.x + 1.3, t.p.pos.z, t.p.pos.y);
    t.q.face = -Math.PI / 2;
    t.run(20, { jump: true }, i => ({ light: i === 0 }));
    assert.equal(t.seen('hit').length, 1);
    assert.equal(t.p.flying, false);
    t.run(40, { jump: true });
    assert.equal(t.p.flying, false, 'still held, so still grounded');
    t.physics.destroy();
});

test('a juggled fighter breaks away with dodge after the third hit, once, for stamina', async () => {
    const t = await arena();
    t.close();
    t.put(t.q, 1.3, 0, 3);
    Object.assign(t.q, { state: 'stun', t: 60, combo: 2 });
    t.run(1, {}, { dodge: true });
    assert.equal(t.seen('escape').length, 0, 'two hits is too few');
    Object.assign(t.q, { state: 'stun', t: 60, combo: 3 });
    t.run(1);
    t.run(1, {}, { dodge: true });
    assert.equal(t.seen('escape').length, 1);
    assert.ok(t.q.stamina <= RULES.flight.stamina - RULES.escape.cost + 0.1);
    assert.ok(t.q.safe > 0);
    Object.assign(t.q, { state: 'stun', t: 60, combo: 4 });
    t.run(1);
    t.run(1, {}, { dodge: true });
    assert.equal(t.seen('escape').length, 1, 'only once while in the air');
    t.physics.destroy();
});

test('in the sky each fall costs a life, not health, and the third ends the match', async () => {
    const t = await sky();
    for (let fall = 1; fall <= 3; fall++) {
        t.put(t.p, 20, 0, -8.9);
        t.run(5);
        assert.equal(t.p.lives, 3 - fall);
        assert.equal(t.p.hp, RULES.hp);
        t.run(120);
    }
    assert.equal(t.match.winner, 1);
    assert.equal(t.seen('ko').length, 1);
    t.physics.destroy();
});

test('a gust warns first, then carries a standing fighter, and a sky platform carries its rider', async () => {
    const t = await sky();
    const w = ARENAS.frost.wind, start = Math.round((w.every - w.lasts) * 60);
    t.run(start - 60);
    assert.equal(t.seen('windwarn').length, 1);
    assert.equal(t.seen('wind').length, 0);
    const before = { ...t.p.pos };
    t.run(180);
    assert.equal(t.seen('wind').length, 1);
    assert.ok(Math.hypot(t.p.pos.x - before.x, t.p.pos.z - before.z) > 1, 'pushed');
    const slab = t.match.movers()[0];
    t.put(t.q, slab.x, slab.z, slab.y + 0.4);
    t.run(20);
    const z = t.q.pos.z, from = t.match.movers()[0].z;
    t.run(60);
    assert.ok(t.q.body.grounded);
    assert.ok(Math.abs((t.q.pos.z - z) - (t.match.movers()[0].z - from)) < 1.5, 'rode the platform');
    t.physics.destroy();
});

test('rivals in the sky stay on their feet and can finish a match', async () => {
    const t = await sky(['dragon', 'volt']);
    const a = createRival('normal', random(5)), b = createRival('normal', random(9));
    let falls = 0;
    for (let i = 0; i < 60 * 120 && t.match.winner === null; i++) falls += t.match.step([a(t.match, 0), b(t.match, 1)]).filter(e => e.type === 'ringout').length;
    assert.notEqual(t.match.winner, null, 'someone won');
    assert.ok(falls <= 5, `${falls} falls`);
    t.physics.destroy();
});

// --- water ----------------------------------------------------------------------------------------------------
const flood = (ids = ['ember', 'frost']) => arena(ids, ARENAS.ruins);
const W = ARENAS.ruins.water;
// Ticks at which the tide is fully in
const high = Math.round((W.every - W.ramp - W.held) * 60) + 30;
// Over the channel between the middle island and the eastern one
const channel = [6, 3];

test('the tide rises and falls, with a warning', async () => {
    const t = await flood();
    assert.equal(t.match.tide.level, W.low);
    t.run(W.every * 60);
    const doings = t.seen('tide').map(e => e.doing);
    assert.deepEqual(doings, ['warning', 'rising', 'falling']);
    assert.ok(t.match.tide.level - W.low < 0.05);
    t.physics.destroy();
});

test('deep water floats a fighter, block dives, and a jump from the surface gets back to dry stone', async () => {
    const t = await flood();
    t.put(t.p, ...channel, 1);
    t.run(150);
    assert.equal(t.p.swim, true);
    assert.ok(Math.abs(t.p.pos.y - (t.match.tide.level - RULES.swim.float)) < 0.3, `floating at ${t.p.pos.y}`);
    t.run(60, { block: true });
    assert.ok(t.p.pos.y < W.low - 1.8, `dived to ${t.p.pos.y}`);
    t.run(60, { jump: true });
    t.run(30);
    assert.equal(t.p.swim, true);
    // leap, then the second jump, heading west for the middle island
    t.run(70, i => ({ mx: -1, jump: i < 3 || i > 18 && i < 22 }));
    t.run(60);
    assert.equal(t.p.swim, false);
    assert.ok(t.p.body.grounded && t.p.pos.y > -0.2, `out at ${t.p.pos.y}`);
    t.physics.destroy();
});

test('water smothers fire and carries lightning', async () => {
    const t = await flood(['ember', 'frost']);
    t.put(t.p, ...channel, -2.3);
    t.put(t.q, channel[0] + 1.3, channel[1], -2.3);
    t.run(90);
    assert.ok(t.p.swim && t.q.swim);
    t.log.length = 0;
    t.run(30, i => ({ light: i === 0 }));
    const { moves, power } = FIGHTERS.ember;
    assert.ok(t.seen('hit')[0].damage < moves.air.damage * power * 0.8, 'weaker in water');
    assert.ok(t.seen('fizzle').length);
    t.physics.destroy();

    const v = await flood(['volt', 'frost']);
    v.put(v.p, ...channel, -2.5);
    v.put(v.q, channel[0] - 1, channel[1] + 3.5, -2.5);
    v.run(90);
    v.p.locked = false;
    v.p.face = 0.9;  // loosed away from the rival
    v.run(40, i => ({ ranged: i === 0 }));
    assert.equal(v.seen('spread').length, 1);
    assert.ok(v.q.hp < RULES.hp, 'the water carried it');
    v.physics.destroy();
});

test('frost on water leaves a raft that holds a fighter and then melts away', async () => {
    const t = await flood(['frost', 'ember']);
    t.run(30);
    t.put(t.p, 2.9, 2.9, 0.05);  // on the rim of the middle island, facing out over the water
    t.put(t.q, 9, 9, 0);
    t.p.locked = false;
    t.p.face = 0.78;
    t.run(60, i => ({ ranged: i === 0 }));
    assert.ok(t.match.floes.length >= 1, 'a raft formed');
    const floe = t.match.floes[0];
    t.put(t.q, floe.x, floe.z, 1);
    t.run(60);
    assert.ok(t.q.body.grounded && !t.q.swim && t.q.pos.y > W.low - 0.2, `standing at ${t.q.pos.y}`);
    t.run(RULES.floe.ticks);
    assert.equal(t.match.floes.length, 0);
    t.run(90);
    assert.equal(t.q.swim, true);
    t.physics.destroy();
});

test('heavy while swimming bursts up out of the water', async () => {
    const t = await flood();
    t.put(t.p, ...channel, -2.3);
    t.run(90);
    const from = t.p.pos.y;
    let top = from;
    t.run(1, { heavy: true });
    for (let i = 0; i < 30; i++) { t.run(1); top = Math.max(top, t.p.pos.y); }
    assert.equal(t.seen('splashout').length, 1);
    assert.ok(top > from + 2, `rose to ${top}`);
    t.physics.destroy();
});

test('rivals in the flooded ruins can finish a match through a high tide', async () => {
    const t = await flood(['shadow', 'gargoyle']);
    const a = createRival('normal', random(3)), b = createRival('normal', random(11));
    let swum = 0, falls = 0;
    for (let i = 0; i < 60 * 150 && t.match.winner === null; i++) {
        falls += t.match.step([a(t.match, 0), b(t.match, 1)]).filter(e => e.type === 'ringout').length;
        if (t.match.fighters.some(f => f.swim)) swum++;
    }
    assert.notEqual(t.match.winner, null, 'someone won');
    assert.ok(falls <= 4, `${falls} falls`);
    assert.ok(swum > 0);
    t.physics.destroy();
});

// --- ground that gives way -------------------------------------------------------------------------------------
const colosseum = (ids = ['ember', 'frost']) => arena(ids, ARENAS.ember);
const C = ARENAS.ember.collapse;

test('the colosseum floor warns, then falls away in two steps, and takes what stood on it', async () => {
    const t = await colosseum();
    t.run(Math.round(C.after[0] * 60) + 2);
    assert.equal(t.seen('crack').length, 1);
    assert.equal(t.match.ground.radius, ARENAS.ember.radius, 'still standing while it warns');
    assert.equal(t.match.safeRadius, C.radii[0]);
    t.put(t.p, 12, 0);
    t.run(C.warn * 60);
    assert.equal(t.match.ground.radius, C.radii[0]);
    t.run(120);
    assert.equal(t.seen('ringout').length, 1, 'whoever stayed out there fell');
    assert.ok(t.p.hp < RULES.hp);
    t.run(Math.round((C.after[1] - C.after[0]) * 60) + C.warn * 60);
    assert.equal(t.match.ground.radius, C.radii[1]);
    assert.equal(t.seen('collapse').length, 2);
    assert.equal(t.match.ground.cover.filter(c => c.up).length, 2, 'the far pillar went with its floor');
    t.run(200);
    assert.ok(t.match.ground.radius === C.radii[1] && t.seen('collapse').length === 2, 'no third step');
    t.physics.destroy();
});

test('a hurt fighter brings the fall on early', async () => {
    const t = await colosseum();
    t.run(30);
    t.q.hp = RULES.hp * C.health[0];
    t.run(C.warn * 60 + 2);
    assert.equal(t.match.ground.stage, 1);
    t.physics.destroy();
});

test('a pillar gives cover until it is broken', async () => {
    const t = await colosseum(['ember', 'frost']);
    const pillar = t.match.ground.cover[0];
    t.put(t.q, pillar.x, pillar.z + 3);
    t.put(t.p, pillar.x, pillar.z - pillar.r - 1);
    t.p.locked = false;
    for (let n = 0; n < 12 && pillar.up; n++) { t.p.face = 0; t.run(70, i => ({ heavy: i < 2 })); t.put(t.p, pillar.x, pillar.z - pillar.r - 1); }
    assert.equal(pillar.up, false);
    assert.equal(t.seen('rubble').length, 1);
    t.run(30);
    t.put(t.p, pillar.x, pillar.z);
    t.run(30);
    assert.ok(Math.hypot(t.p.pos.x - pillar.x, t.p.pos.z - pillar.z) < 0.3, 'the space is open now');
    t.physics.destroy();
});

test('rivals in the colosseum finish a match on the floor that is left', async () => {
    const t = await colosseum(['verdant', 'gargoyle']);
    const a = createRival('normal', random(5)), b = createRival('normal', random(9));
    let falls = 0;
    for (let i = 0; i < 60 * 150 && t.match.winner === null; i++) falls += t.match.step([a(t.match, 0), b(t.match, 1)]).filter(e => e.type === 'ringout').length;
    assert.notEqual(t.match.winner, null, 'someone won');
    assert.ok(falls <= 6, `${falls} falls`);
    assert.ok(t.match.ground.stage >= 1);
    t.physics.destroy();
});

// --- open air --------------------------------------------------------------------------------------------------
const sanctum = (ids = ['ember', 'frost']) => arena(ids, ARENAS.void);
const O = RULES.open;

test('in open air a fighter hangs in place, jump lifts it and block lets it down, at a cost only for rising', async () => {
    const t = await sanctum();
    t.run(60);
    assert.ok(Math.abs(t.p.pos.y - 3) < 0.3, `hovering at ${t.p.pos.y}`);
    const full = t.p.stamina;
    t.run(60, { jump: true });
    assert.ok(t.p.pos.y > 6 && full - t.p.stamina > 15, `rose to ${t.p.pos.y}`);
    t.run(30);
    const top = t.p.pos.y, left = t.p.stamina;
    t.run(60, { block: true });
    assert.ok(t.p.pos.y < top - 2.5, `sank to ${t.p.pos.y}`);
    assert.ok(left - t.p.stamina < 4);
    t.physics.destroy();
});

test('out of stamina you drift down, a crystal gives it back, and falling costs a life', async () => {
    const t = await sanctum();
    t.put(t.p, 2, 8, 3);
    t.p.stamina = 0;
    t.run(60);
    assert.ok(t.p.pos.y < 2, `drifted to ${t.p.pos.y}`);
    const c = t.match.crystals[0];
    t.put(t.p, c.x, c.z, c.y - t.p.def.body.chest);
    t.run(2);
    assert.equal(t.seen('crystal').length, 1);
    assert.ok(t.p.stamina > O.crystal - 5);
    assert.equal(t.match.crystals[0].away, true);
    t.put(t.p, 2, 8, -5.5);
    t.p.stamina = 0;
    t.run(90);
    assert.equal(t.p.lives, 2);
    assert.equal(t.p.hp, RULES.hp);
    assert.ok(t.p.pos.y > 2, 'back in the middle of the air');
    t.physics.destroy();
});

test('the edge of the open air turns a fighter back', async () => {
    const t = await sanctum();
    t.run(240, { mx: 1, sprint: true });
    assert.ok(Math.hypot(t.p.pos.x, t.p.pos.z) < ARENAS.void.radius + 1, `at ${t.p.pos.x}`);
    t.physics.destroy();
});

test('launcher, follow and slam work in open air, and the slam spikes the rival downward', async () => {
    const t = await sanctum(['ember', 'frost']);
    t.put(t.p, 0, 0, 4); t.put(t.q, 1.3, 0, 4);
    t.run(10);
    let pressed = {}, launched = false, spiked = 0;
    for (let i = 0; i < 400 && spiked === 0; i++) {
        const next = !t.p.trail.length ? 'light' : t.p.trail.length === 1 ? 'heavy' : t.p.trail[t.p.trail.length - 1] === 'launcher' && t.p.state === 'attack' ? 'jump' : t.p.trail.includes('air') ? 'heavy' : 'light';
        if (next === 'jump') t.p.buffer.heavy = 0;  // the extra taps of this script, not a player's
        const tap = t.p.prev[next] ? {} : { [next]: true };
        t.run(1, tap);
        launched ||= t.p.trail.includes('launcher');
        if (t.seen('slam').length) spiked = t.q.vel.y;
    }
    assert.ok(launched, `trail ${t.p.trail}`);
    assert.ok(t.p.trail.includes('air'), `trail ${t.p.trail}`);
    assert.ok(spiked < -5, `spiked at ${spiked}, trail ${t.p.trail}`);
    t.physics.destroy();
});

test('rivals in open air fight and finish a match', async () => {
    for (const [ids, seed] of [[['shadow', 'lumen'], 2], [['dragon', 'volt'], 7]]) {
        const t = await sanctum(ids);
        const a = createRival('normal', random(seed)), b = createRival('normal', random(seed + 6));
        let falls = 0, hits = 0, got = 0;
        for (let i = 0; i < 60 * 180 && t.match.winner === null; i++) {
            for (const e of t.match.step([a(t.match, 0), b(t.match, 1)])) { falls += e.type === 'ringout'; hits += e.type === 'hit'; got += e.type === 'crystal'; }
        }
        assert.notEqual(t.match.winner, null, `someone won (${t.match.fighters.map(f => [f.hp, f.lives])}, ${hits} hits)`);
        assert.ok(hits > 8 && falls <= 5, `${hits} hits, ${falls} falls, ${got} crystals`);
        t.physics.destroy();
    }
});

// --- the Gate Warden -----------------------------------------------------------------------------------------
async function duel(options = {}) {
    const physics = await createPhysics(ARENAS.gate);
    const match = createMatch(physics, ['ember', 'warden'], { intro: false, seed: 11, ...options });
    const log = [];
    const run = (ticks, a = {}) => {
        for (let i = 0; i < ticks; i++) log.push(...match.step([{ ...emptyInput(), ...(typeof a === 'function' ? a(i) : a) }, emptyInput()]));
    };
    const [p, q] = match.fighters;
    const put = (f, x, z) => { f.body.place(x, 0.05, z); f.pos = f.body.pos; f.vel = { x: 0, y: 0, z: 0 }; };
    run(20);
    return { physics, match, log, run, p, q, put, boss: match.boss, seen: type => log.filter(e => e.type === type) };
}
// A spot just inside and one just outside a locked mark
function spots(a, q) {
    const ahead = (d, side = 0, face = a.face) => ({ x: a.x + Math.sin(face) * d + Math.cos(face) * side, z: a.z + Math.cos(face) * d - Math.sin(face) * side });
    if (a.shape === 'circle') { const away = Math.atan2(-a.x, -a.z) || 0; return { inside: ahead(a.r - 0.25, 0, away), outside: ahead(a.r + 0.35, 0, away) }; }
    if (a.shape === 'arc') return { inside: ahead(a.r - 0.3), outside: ahead(a.r + 0.35) };
    return { inside: ahead(5, a.width / 2 - 0.2), outside: ahead(5, a.width / 2 + 0.35) };
}

test('every Warden attack hurts inside its mark and nowhere else', async () => {
    for (const key of ['swipe', 'bash', 'charge', 'quake', 'throw', 'leap']) {
        for (const where of ['inside', 'outside']) {
            const t = await duel();
            t.put(t.q, 0, -4); t.put(t.p, 0, 2); t.run(4);
            t.boss.hazards.length = 0;
            t.boss.begin(key);
            const move = t.q.move;
            t.run(move.windup - 15);
            const at = spots(t.boss.area, t.q)[where];
            t.put(t.p, at.x, at.z);
            t.log.length = 0;
            t.boss.hazards.length = 0;
            t.run(move.active + 16);
            const hurt = t.seen('hit').filter(h => h.who === 0);
            assert.equal(hurt.length > 0, where === 'inside', `${key}, stood ${where}: ${hurt.length} hits`);
            t.physics.destroy();
        }
    }
});

test('gold attacks can be blocked and parried, red ones go through a block', async () => {
    const t = await duel();
    t.put(t.q, 0, -1); t.put(t.p, 0, 1.6); t.run(4);
    t.boss.begin('swipe');
    t.run(t.q.move.windup - 3);
    t.run(20, { block: true });
    assert.equal(t.seen('parry').length, 1);
    assert.ok(t.boss.stagger >= 29, 'a perfect block unbalances it');
    assert.notEqual(t.q.state, 'stun');
    t.run(200);
    t.put(t.q, 0, -4); t.put(t.p, 0, 1); t.run(2);
    t.log.length = 0;
    const hp = t.p.hp;
    t.boss.begin('charge');
    t.run(t.q.move.windup + 30, { block: true });
    assert.equal(t.seen('parry').length + t.seen('blocked').length, 0);
    assert.ok(t.p.hp < hp - 10, 'the charge went through the block');
    t.physics.destroy();
});

test('the Warden never flinches: blows fill its balance, and then a heavy one finishes', async () => {
    const t = await duel();
    let finished = false;
    for (let i = 0; i < 40 && !finished; i++) {
        t.put(t.q, 0, -1); t.put(t.p, 0, 0.9); t.p.hp = 100; t.p.state = 'free';
        t.run(30, n => (t.boss.staggered ? { heavy: n < 2 } : { light: n % 8 < 2 }));
        assert.notEqual(t.q.state, 'stun');
        finished = t.seen('finisher').some(e => e.name === 'Gatebreaker');
    }
    assert.equal(t.seen('stagger').length, 1);
    assert.ok(finished);
    assert.ok(t.q.hp < 360 - 34);
    t.physics.destroy();
});

test('phases stop at the checkpoints, play a scene that can be skipped, and break the floor in the third', async () => {
    const t = await duel();
    t.q.hp = 241;
    t.put(t.q, 0, -1); t.put(t.p, 0, 0.9);
    t.run(40, n => ({ heavy: n < 2 }));
    assert.equal(t.q.hp, 240, 'a blow cannot pass the checkpoint');
    assert.equal(t.boss.phase, 2);
    assert.ok(t.boss.scene > 0 && t.p.safe > 0);
    t.run(40);
    t.run(3, { jump: true });
    assert.equal(t.boss.scene, 0, 'a press skips it');
    assert.equal(t.seen('sceneEnd').length, 1);
    t.q.hp = 120;
    t.run(2);
    assert.equal(t.boss.phase, 3);
    t.run(420);
    assert.equal(t.match.ground.radius, 10);
    t.physics.destroy();
});

test('a checkpoint starts the Warden fight again at that phase, floor and all', async () => {
    const t = await duel({ phase: 3 });
    assert.equal(t.q.hp, 120);
    assert.equal(t.p.hp, RULES.hp);
    assert.equal(t.match.ground.radius, 10);
    t.physics.destroy();
});

// A player who reads the marks: walks out of them, then hits the Warden while it recovers
function reader(t) {
    let beat = 0;
    return () => {
        const { p, q, boss } = t, input = {};
        beat++;
        const marks = [boss.area, ...boss.hazards].filter(Boolean);
        const danger = marks.find(a => inArea(a, p.pos.x, p.pos.z) || a.shape !== 'line' && Math.hypot(p.pos.x - a.x, p.pos.z - a.z) < a.r + 0.6);
        if (danger) {
            let away;
            if (danger.shape === 'line') {
                const side = (p.pos.x - danger.x) * Math.cos(danger.face) - (p.pos.z - danger.z) * Math.sin(danger.face) >= 0 ? 1 : -1;
                away = Math.atan2(Math.cos(danger.face) * side, -Math.sin(danger.face) * side);
            } else away = Math.atan2(p.pos.x - danger.x, p.pos.z - danger.z);
            if (Math.hypot(p.pos.x, p.pos.z) > 8.5) away = Math.atan2(-p.pos.x, -p.pos.z) + 0.9;
            input.mx = Math.sin(away); input.mz = Math.cos(away); input.sprint = true;
            return input;
        }
        const d = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z);
        if (d > 2.4) { input.mx = (q.pos.x - p.pos.x) / d; input.mz = (q.pos.z - p.pos.z) / d; }
        else if (boss.staggered) input.heavy = beat % 10 < 2;
        else input.light = beat % 9 < 2;
        return input;
    };
}

test('the Warden can be beaten by reading it, and beats a player who does not', async () => {
    const win = await duel();
    const play = reader(win);
    for (let i = 0; i < 60 * 60 * 6 && win.match.winner === null; i++) win.run(1, play());
    assert.equal(win.match.winner, 0, `phase ${win.boss.phase}, boss ${win.q.hp}, player ${win.p.hp} after ${win.match.tick / 60}s`);
    console.log(`  reader: won in ${Math.round(win.match.tick / 60)}s with ${Math.round(win.p.hp)} health`);
    win.physics.destroy();
    const lose = await duel();
    for (let i = 0; i < 60 * 60 * 3 && lose.match.winner === null; i++) lose.run(1, {});
    assert.equal(lose.match.winner, 1);
    console.log(`  standing still: lost in ${Math.round(lose.match.tick / 60)}s`);
    lose.physics.destroy();
});

// --- the Stone Colossus --------------------------------------------------------------------------------------
async function titan(options = {}) {
    const physics = await createPhysics(ARENAS.titan);
    const match = createMatch(physics, ['ember', 'colossus'], { intro: false, seed: 5, ...options });
    const log = [];
    const run = (ticks, a = {}) => {
        for (let i = 0; i < ticks; i++) log.push(...match.step([{ ...emptyInput(), ...(typeof a === 'function' ? a(i) : a) }, emptyInput()]));
    };
    const [p, q] = match.fighters;
    const put = (f, x, z, y = 0.05) => { f.body.place(x, y, z); f.pos = f.body.pos; f.vel = { x: 0, y: 0, z: 0 }; };
    run(20);
    return { physics, match, log, run, p, q, put, boss: match.boss, seen: type => log.filter(e => e.type === type) };
}
// Walks to each ledge in turn, jumping and jumping again, using nothing a player does not have
function climber(t, steps) {
    let at = 0, held = 0;
    return () => {
        const { p } = t, input = {};
        const s = steps[Math.min(at, steps.length - 1)], top = s.y + s.hy;
        const dx = s.x - p.pos.x, dz = s.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
        if (at < steps.length && p.body.grounded && Math.abs(p.pos.y - top) < 0.15 && Math.abs(dx) < s.hx && Math.abs(dz) < s.hz) at++;
        // Fallen off: start the flight of steps again
        if (at > 0 && p.body.grounded && p.pos.y < steps[at - 1].y - 0.5) at = 0;
        if (d > 0.3) { input.mx = dx / d; input.mz = dz / d; }
        if (held > 0) { held--; input.jump = true; }
        else if (at < steps.length && p.pos.y < top - 0.1 && d < 3.2 && (p.body.grounded || p.vel.y < 1 && p.airJumps > 0)) held = 3, input.jump = true;
        return input;
    };
}
const stairs = (boss, side) => boss.ledges.filter(l => Math.sign(l.x) === side).sort((a, b) => a.y - b.y);

test('the Colossus is hurt only at a weak point that is in reach', async () => {
    const t = await titan();
    assert.equal(t.q.hp, 360);
    // Both fists are raised: nothing to hit
    t.put(t.p, 0, -5); t.run(40, n => ({ light: n % 8 < 2 }));
    assert.equal(t.q.hp, 360);
    t.boss.begin('slam');
    t.run(100);
    const down = t.boss.fists.find(f => f.mode === 'down');
    assert.ok(down, 'the slam leaves a fist in the floor');
    t.put(t.p, down.x, down.z + 1.8); t.p.state = 'free';
    t.run(60, n => ({ light: n % 8 < 2 }));
    assert.ok(t.q.hp < 360);
    assert.equal(t.q.hp, t.boss.points.reduce((n, x) => n + x.hp, 0));
    t.physics.destroy();
});

test('every Colossus blow hurts inside its mark and not outside it', async () => {
    for (const key of ['slam', 'sweep', 'bolt']) {
        for (const where of ['inside', 'outside']) {
            const t = await titan();
            t.put(t.p, 1, 4); t.run(4);
            t.boss.begin(key);
            t.run(t.boss.attack.windup - 15);
            const a = t.boss.area;
            const at = a.shape === 'line' ? { x: 0, z: a.z + (where === 'inside' ? a.width / 2 - 0.2 : a.width / 2 + 0.4) } : { x: a.x, z: a.z + (where === 'inside' ? a.r - 0.3 : a.r + 0.4) };
            t.put(t.p, at.x, at.z);
            t.log.length = 0;
            t.run(60);
            assert.equal(t.seen('hit').some(h => h.who === 0), where === 'inside', `${key}, stood ${where}`);
            t.physics.destroy();
        }
    }
});

test('Earthshake shakes the floor and passes under anyone up on a ledge', async () => {
    for (const up of [false, true]) {
        const t = await titan({ phase: 2 });
        const step = stairs(t.boss, 1)[0];
        t.put(t.p, step.x, up ? step.z : 3, up ? step.y + step.hy + 0.05 : 0.05); t.run(10);
        t.boss.begin('quake');
        t.boss.hazards.length = 0;
        t.run(t.boss.attack.windup + 4);
        assert.equal(t.seen('hit').length > 0, !up, up ? 'on the ledge' : 'on the floor');
        t.physics.destroy();
    }
});

test('the ledges climb to both shoulders and to the heart by double jumps', async () => {
    for (const [phase, side] of [[2, -1], [2, 1], [3, -1], [3, 1]]) {
        const t = await titan({ phase });
        const steps = stairs(t.boss, side);
        if (phase === 3) steps.push(t.boss.ledges.find(l => l.x === 0));
        const climb = climber(t, steps), top = steps[steps.length - 1];
        t.p.safe = 1e6;
        let there = 0;
        for (let i = 0; i < 900 && !there; i++) { t.run(1, climb()); if (t.p.body.grounded && Math.abs(t.p.pos.y - top.y - top.hy) < 0.15 && Math.abs(t.p.pos.x - top.x) < top.hx) there = i; }
        assert.ok(there, `phase ${phase}, side ${side}: got to ${t.p.pos.x.toFixed(1)}, ${t.p.pos.y.toFixed(1)}, ${t.p.pos.z.toFixed(1)}`);
        t.physics.destroy();
    }
});

test('the Colossus can be broken point by point, through all three phases, and can beat you', async () => {
    const win = await titan();
    let climb = null, goal = null, beat = 0;
    for (let i = 0; i < 60 * 60 * 8 && win.match.winner === null; i++) {
        const { p, boss } = win, point = boss.target;
        beat++;
        // The scripted player stays untouched here: this is about whether every point can be broken
        p.safe = 2;
        let input = {};
        if (boss.scene) { climb = null; goal = null; }
        else if (boss.phase === 1) {
            const fist = boss.fists.find(f => f.mode === 'down' && f.point.hp > 0);
            if (fist) {
                const d = Math.hypot(fist.x - p.pos.x, fist.z - p.pos.z);
                if (d > 2) input = { mx: (fist.x - p.pos.x) / d, mz: (fist.z - p.pos.z) / d };
                else input = { light: beat % 9 < 2 };
            }
        } else if (point) {
            if (goal !== point) {
                goal = point;
                const side = point.side || 1, steps = stairs(boss, side);
                if (boss.phase === 3) steps.push(boss.ledges.find(l => l.x === 0));
                climb = climber(win, steps);
            }
            const d = Math.hypot(point.x - p.pos.x, point.z - p.pos.z);
            if (Math.abs(p.pos.y - point.y) < 0.6 && d < 2.6) input = d > 1.6 ? { mx: (point.x - p.pos.x) / d, mz: (point.z - p.pos.z) / d } : { light: beat % 9 < 2 };
            else input = climb();
        }
        const was = boss.phase;
        win.run(1, input);
        if (boss.phase !== was && win.boss.kind === "serpent") console.log(`  serpent phase ${was} done at ${Math.round(win.match.tick / 60)}s`);
    }
    assert.equal(win.match.winner, 0, `phase ${win.boss.phase}, left ${win.boss.points.map(x => x.id + ' ' + Math.round(x.hp))}, player at ${win.p.pos.x.toFixed(1)},${win.p.pos.y.toFixed(1)},${win.p.pos.z.toFixed(1)}`);
    console.log(`  climber: every point broken in ${Math.round(win.match.tick / 60)}s`);
    win.physics.destroy();
    const lose = await titan();
    for (let i = 0; i < 60 * 60 * 4 && lose.match.winner === null; i++) lose.run(1, {});
    assert.equal(lose.match.winner, 1);
    console.log(`  standing still: lost in ${Math.round(lose.match.tick / 60)}s`);
    lose.physics.destroy();
});

// --- the Tide Serpent ----------------------------------------------------------------------------------------
async function lagoon(options = {}) {
    const physics = await createPhysics(ARENAS.lagoon);
    const match = createMatch(physics, ['ember', 'serpent'], { intro: false, seed: 5, ...options });
    const log = [];
    const run = (ticks, a = {}) => {
        for (let i = 0; i < ticks; i++) log.push(...match.step([{ ...emptyInput(), ...(typeof a === 'function' ? a(i) : a) }, emptyInput()]));
    };
    const [p, q] = match.fighters;
    const put = (x, z, y = 0.05) => { p.body.place(x, y, z); p.pos = p.body.pos; p.vel = { x: 0, y: 0, z: 0 }; };
    run(30);
    return { physics, match, log, run, p, q, put, boss: match.boss, seen: type => log.filter(e => e.type === type) };
}

test('the lagoon rises with each phase, and the Serpent starts again from a checkpoint', async () => {
    const levels = [];
    for (const phase of [1, 2, 3]) {
        const t = await lagoon({ phase });
        levels.push(t.match.tide.level);
        assert.equal(t.q.hp, [360, 240, 120][phase - 1]);
        t.physics.destroy();
    }
    assert.deepEqual(levels, [-1.3, 0.6, 1.6]);
    const t = await lagoon();
    t.boss.points[0].hp = 0;
    t.run(1);
    assert.equal(t.boss.phase, 2);
    t.run(t.boss.scene + 60);
    assert.equal(t.match.tide.level, 0.6);
    assert.equal(t.seen('tide').length, 1);
    t.physics.destroy();
});

test('every Serpent blow hurts inside its mark and not outside it, dry or afloat', async () => {
    for (const [phase, key] of [[1, 'bite'], [1, 'sweep'], [2, 'bolt'], [3, 'sweep'], [3, 'bolt']]) {
        for (const where of ['inside', 'outside']) {
            const t = await lagoon({ phase });
            t.put(1, 4); t.run(60);
            t.boss.begin(key);
            t.run(t.boss.attack.windup - 15);
            const a = t.boss.area;
            const at = a.shape === 'line' ? { x: 0, z: a.z + (where === 'inside' ? a.width / 2 - 0.2 : a.width / 2 + 0.5) } : { x: a.x, z: a.z + (where === 'inside' ? a.r - 0.4 : a.r + 0.5) };
            t.put(at.x, at.z, t.p.pos.y);
            t.log.length = 0;
            t.boss.hazards.length = 0;
            t.run(60);
            assert.equal(t.seen('hit').some(h => h.who === 0), where === 'inside', `phase ${phase} ${key}, ${where}`);
            t.physics.destroy();
        }
    }
});

test('the coils are climbed out of the water, and stand clear of the Tidal Wave', async () => {
    for (const [phase, side] of [[2, -1], [2, 1], [3, -1], [3, 1]]) {
        const t = await lagoon({ phase });
        const steps = stairs(t.boss, side);
        if (phase === 3) steps.push(t.boss.ledges.find(l => l.x === 0));
        const climb = climber(t, steps), top = steps[steps.length - 1];
        t.p.safe = 1e6;
        let there = 0;
        for (let i = 0; i < 1500 && !there; i++) { t.run(1, climb()); if (t.p.body.grounded && Math.abs(t.p.pos.y - top.y - top.hy) < 0.15 && Math.abs(t.p.pos.x - top.x) < top.hx) there = i; }
        assert.ok(there, `phase ${phase}, side ${side}: got to ${t.p.pos.x.toFixed(1)}, ${t.p.pos.y.toFixed(1)}, ${t.p.pos.z.toFixed(1)}`);
        t.physics.destroy();
    }
    for (const phase of [2, 3]) for (const up of [false, true]) {
        const t = await lagoon({ phase });
        const step = stairs(t.boss, 1)[0];
        t.put(up ? step.x : 1, up ? step.z : 3, up ? step.y + step.hy + 0.05 : 0.05); t.run(60);
        t.boss.begin('wave');
        t.boss.hazards.length = 0;
        t.log.length = 0;
        t.run(t.boss.attack.windup + 4);
        assert.equal(t.seen('hit').length > 0, !up, `phase ${phase}, ${up ? 'on a coil' : 'in the water'}`);
        t.physics.destroy();
    }
});

test('the Serpent can be broken scale by scale, through all three phases, and can beat you', async () => {
    const win = await lagoon();
    let climb = null, goal = null, beat = 0;
    for (let i = 0; i < 60 * 60 * 8 && win.match.winner === null; i++) {
        const { p, boss } = win, point = boss.target;
        beat++;
        p.safe = 2;
        let input = {};
        if (boss.scene) { climb = null; goal = null; }
        else if (boss.phase === 1) {
            const head = boss.fists[0];
            if (head.mode === 'down') {
                const d = Math.hypot(head.x - p.pos.x, head.z - p.pos.z);
                if (d > 2) input = { mx: (head.x - p.pos.x) / d, mz: (head.z - p.pos.z) / d };
                else input = { light: beat % 9 < 2 };
                if (p.swim) input.jump = beat % 20 < 3;  // knocked off the island: leap back
            }
        } else if (point) {
            if (goal !== point) {
                goal = point;
                const steps = stairs(boss, point.side || 1);
                if (boss.phase === 3) steps.push(boss.ledges.find(l => l.x === 0));
                climb = climber(win, steps);
            }
            const d = Math.hypot(point.x - p.pos.x, point.z - p.pos.z);
            if (Math.abs(p.pos.y - point.y) < 0.6 && d < 2.6) input = d > 1.6 ? { mx: (point.x - p.pos.x) / d, mz: (point.z - p.pos.z) / d } : { light: beat % 9 < 2 };
            else input = climb();
        }
        const was = boss.phase;
        win.run(1, input);
        if (boss.phase !== was && win.boss.kind === "serpent") console.log(`  serpent phase ${was} done at ${Math.round(win.match.tick / 60)}s`);
    }
    assert.equal(win.match.winner, 0, `phase ${win.boss.phase}, left ${win.boss.points.map(x => x.id + ' ' + Math.round(x.hp))}, player at ${win.p.pos.x.toFixed(1)},${win.p.pos.y.toFixed(1)},${win.p.pos.z.toFixed(1)}`);
    console.log(`  serpent climber: every scale broken in ${Math.round(win.match.tick / 60)}s`);
    win.physics.destroy();
    const lose = await lagoon();
    for (let i = 0; i < 60 * 60 * 4 && lose.match.winner === null; i++) lose.run(1, {});
    assert.equal(lose.match.winner, 1);
    console.log(`  serpent, standing still: lost in ${Math.round(lose.match.tick / 60)}s`);
    lose.physics.destroy();
});

test('every boss has colours for its blows, so a hit can be drawn', async () => {
    const fx = await (await import('node:fs/promises')).readFile(new URL('../ui/battle/js/fx.js', import.meta.url), 'utf8');
    for (const boss of Object.values(BOSSES)) assert.match(fx, new RegExp(`\\n    ${boss.element}: \\{ core:`), boss.name);
});

test('each boss has its own music, and its sounds play', async () => {
    let notes = [];
    const param = () => ({ value: 0, setValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
    const node = () => ({ gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), attack: param(), release: param(), connect() {}, start() {}, stop() {} });
    class Context {
        currentTime = 0; sampleRate = 100; state = 'running'; destination = {};
        createGain = node; createDynamicsCompressor = node; createBiquadFilter = node; createBufferSource = node;
        createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
        createOscillator() { const o = node(); o.start = () => notes.push(o.frequency.value); return o; }
    }
    const before = globalThis.window;
    globalThis.window = { AudioContext: Context };
    try {
        const { createAudio } = await import('../ui/battle/js/audio.js');
        const tunes = new Map();
        for (const id of Object.keys(BOSSES)) {
            const audio = createAudio({ audio: true, music: true, volume: 1, musicVolume: 1, ambienceVolume: 1 });
            const match = { boss: { phase: 3, scene: 0 }, fighters: [{ def: FIGHTERS.ember }, { def: BOSSES[id] }] };
            notes = [];
            for (let i = 0; i < 1; i++) audio.music(match, true);
            tunes.set(id, notes.join());
            assert.ok(notes.length, id);
            for (const e of [{ type: 'warn', warn: 'block', who: 1 }, { type: 'warn', warn: 'dodge', key: 'fall' }, { type: 'bossblow', key: 'swipe' }, { type: 'rockfall', big: true }, { type: 'phase' }, { type: 'stagger' }, { type: 'hit', who: 0, element: BOSSES[id].element }]) audio.on(e, match);
        }
        assert.equal(new Set(tunes.values()).size, tunes.size, 'no two alike');
        // the selection screen plays sounds with no match at all
        const menu = createAudio({ audio: true, music: true, volume: 1, musicVolume: 1, ambienceVolume: 1 });
        for (const e of [{ type: 'signature', part: 'surge' }, { type: 'signature', part: 'pose', element: 'ice' }, { type: 'victory' }]) menu.on(e);
    } finally { globalThis.window = before; }
});
