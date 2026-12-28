// Dragon Realms without a browser: the glade, Kindle's behaviour, and what is saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, stageOf, RUN } from '../ui/dragons/js/sim.js';
import { clean, DEFAULTS } from '../ui/dragons/js/save.js';
import { collide, heightAt, steer, landable, RADIUS, TREE, POND, NEST, EGG_HOME, EMBER, GATES, KEEPER, BRAZIERS, LAVA, DRIFTS, LANTERNS, WISPS } from '../ui/dragons/js/world.js';
import { createSky } from '../ui/dragons/js/sky.js';
import { SKY, EMBER_SKY, CEILING } from '../ui/dragons/js/flight.js';

const still = { x: 0, z: 0 };
let n = 0;
const random = () => ((n = (n + 0.37) % 1), n);
const run = (sim, seconds, input = still) => { for (let t = 0; t < seconds; t += 1 / 60) sim.step(1 / 60, { ...input }); };
const beside = (sim, gap = 2.8) => { sim.lumi.x = sim.dragon.x; sim.lumi.z = sim.dragon.z + gap; };
const fresh = extra => { const save = { ...clean(null), ...extra }; return { save, sim: createSim(save, random) }; };

test('nothing solid can be walked into and Lumi stays in the glade', () => {
    for (const spot of [{ x: TREE.x, z: TREE.z }, { x: POND.x + 0.1, z: POND.z }, { x: -150, z: -300 }]) {
        collide(spot, 0.8);
        assert.ok(Math.hypot(spot.x, spot.z) <= RADIUS + 0.01);
        assert.ok(Math.hypot(spot.x - TREE.x, spot.z - TREE.z) >= TREE.r + 0.79);
        assert.ok(Math.hypot(spot.x - POND.x, spot.z - POND.z) >= POND.r + 0.79);
    }
    assert.ok(Number.isFinite(heightAt(0, 0)) && heightAt(POND.x, POND.z) < 0);
    const way = steer({ x: 0, z: -6 }, { x: 0, z: -30 }, 1);
    assert.ok(Math.abs(way.x) > 0.1, 'goes round the old tree');
});

test('rushing at a new dragon startles it, walking up quietly wins it over', () => {
    const rushed = fresh();
    rushed.sim.lumi.x = rushed.sim.dragon.x + 7; rushed.sim.lumi.z = rushed.sim.dragon.z;
    run(rushed.sim, 0.1);
    run(rushed.sim, 0.6, { x: -1, z: 0, run: true });
    assert.equal(rushed.sim.dragon.act, 'startle');
    assert.equal(rushed.save.met, false);

    const calm = fresh();
    calm.sim.lumi.x = calm.sim.dragon.x + 6; calm.sim.lumi.z = calm.sim.dragon.z + 3;
    run(calm.sim, 12);
    assert.equal(calm.save.met, true);
    assert.ok(calm.save.trust >= 3);
});

test('it will not follow a stranger, and does follow a friend', () => {
    const { save, sim } = fresh({ met: true, trust: 3 });
    assert.equal(sim.call(), false);
    save.trust = 20;
    assert.equal(sim.call(), true);
    sim.lumi.x = 0; sim.lumi.z = 20;
    run(sim, 8);
    assert.ok(Math.hypot(sim.dragon.x - sim.lumi.x, sim.dragon.z - sim.lumi.z) < 6);
    sim.call();
    const at = { x: sim.dragon.x, z: sim.dragon.z };
    sim.lumi.z = -5; run(sim, 3);
    assert.ok(Math.hypot(sim.dragon.x - at.x, sim.dragon.z - at.z) < 1.5, 'waits where it was told');
});

test('the same kindness over and over counts for less than doing different things', () => {
    const { save, sim } = fresh({ met: true, trust: 15 });
    const gains = [];
    for (let i = 0; i < 4; i++) {
        sim.dragon.act = 'idle'; beside(sim);
        const before = save.trust;
        assert.equal(sim.use(), 'pet');
        gains.push(save.trust - before);
    }
    assert.ok(gains[1] < gains[0] / 2 && gains[3] < gains[1]);
});

test('a berry is picked, offered, eaten and grows back', () => {
    const { save, sim } = fresh({ met: true, trust: 3 });
    const bush = sim.bushes[0];
    sim.lumi.x = bush.x + 1.5; sim.lumi.z = bush.z;
    assert.equal(sim.use(), 'pick');
    assert.equal(sim.lumi.berry, true);
    assert.equal(bush.ripe, false);
    sim.dragon.act = 'idle'; beside(sim);
    assert.equal(sim.use(), 'feed');
    assert.equal(save.treats, 1);
    assert.equal(sim.dragon.act, 'eat');
    assert.ok(save.trust > 3);
    run(sim, 30);
    assert.equal(bush.ripe, true);
});

test('a thrown seed is fetched and brought back', () => {
    const { save, sim } = fresh({ met: true, trust: 40 });
    sim.lumi.x = sim.seed.x + 1; sim.lumi.z = sim.seed.z;
    assert.equal(sim.use(), 'take');
    sim.lumi.x = 0; sim.lumi.z = 8; sim.lumi.yaw = 0; sim.dragon.x = -3; sim.dragon.z = 6;
    assert.equal(sim.use(), 'throw');
    const seen = [];
    for (let t = 0; t < 20 && !save.fetches; t += 0.5) { run(sim, 0.5); seen.push(sim.dragon.act); }
    assert.equal(save.fetches, 1, seen.join(','));
    assert.equal(sim.seed.state, 'rest');
    assert.ok(Math.hypot(sim.seed.x - sim.lumi.x, sim.seed.z - sim.lumi.z) < 6);
});

test('trust stages unlock in order and announce themselves once', () => {
    assert.deepEqual([0, 11, 12, 34, 60, 88].map(stageOf), [0, 0, 1, 2, 3, 4]);
    const { sim } = fresh({ met: true, trust: 11 });
    beside(sim);
    sim.use();
    assert.equal(sim.take().filter(e => e.type === 'stage').length, 1);
});

test('a long wander never leaves the glade or goes astray', () => {
    const { sim } = fresh({ met: true, trust: 50 });
    sim.call();
    for (let i = 0; i < 40; i++) {
        run(sim, 2, { x: Math.sin(i * 1.7), z: Math.cos(i * 2.3), run: i % 3 === 0, jump: i % 5 === 0 });
        for (const b of [sim.lumi, sim.dragon]) assert.ok(Number.isFinite(b.x + b.z + b.y) && Math.hypot(b.x, b.z) <= RADIUS + 0.01);
        assert.ok(sim.lumi.speed <= RUN);
    }
});

test('a damaged save falls back to safe values', () => {
    assert.deepEqual(clean(null), DEFAULTS);
    assert.deepEqual(clean([1, 2]), DEFAULTS);
    const c = clean({ trust: 9e9, met: 'yes', pets: -4, look: NaN, skin: '<b>', extra: 1 });
    assert.equal(c.trust, 100);
    assert.equal(c.met, false);
    assert.equal(c.pets, 0);
    assert.equal(c.look, 1);
    assert.equal(c.skin, 'mine');
    assert.equal('extra' in c, false);
});

const goTo = (sim, spot, gap) => { sim.lumi.x = spot.x; sim.lumi.z = spot.z + gap; };

test('the egg appears once Kindle knows you, and is carried to the nest', () => {
    const stranger = fresh({ met: true, trust: 3 });
    assert.equal(stranger.sim.eggWaiting(), false);
    const { save, sim } = fresh({ met: true, trust: 20 });
    assert.equal(sim.eggWaiting(), true);
    goTo(sim, EGG_HOME, 1);
    assert.equal(sim.use(), 'takeEgg');
    assert.equal(sim.eggWaiting(), false);
    assert.equal(sim.use(), '', 'nothing else to do while carrying it');
    goTo(sim, NEST, 2);
    assert.equal(sim.use(), 'lay');
    assert.equal(save.egg, 'nest');
});

test('the egg never cools, mittens help, and it hatches once', () => {
    const { save, sim } = fresh({ met: true, trust: 20, egg: 'nest' });
    sim.dragon.x = -20; sim.dragon.z = 20; sim.dragon.following = true;
    goTo(sim, NEST, 2);
    assert.equal(sim.use(), 'warm');
    assert.equal(save.warmth, 9);
    assert.equal(sim.use(), '', 'mittens need a moment');
    let hatched = 0, cracks = 0;
    for (let i = 0; i < 100 && save.egg === 'nest'; i++) {
        const before = save.warmth;
        run(sim, 3); sim.use();
        assert.ok(save.warmth >= before);
        for (const e of sim.take()) { if (e.type === 'hatch') hatched++; if (e.type === 'crack') cracks++; }
    }
    assert.equal(save.egg, 'hatched');
    assert.equal(hatched, 1);
    assert.equal(cracks, 2);
});

test('the title screen does not warm the egg', () => {
    const { save, sim } = fresh({ met: true, trust: 20, egg: 'nest' });
    for (let i = 0; i < 300; i++) sim.step(1 / 60, { x: 0, z: 0, title: true });
    assert.equal(save.warmth, 0);
});

test('Kindle goes to warm the egg by itself', () => {
    const { save, sim } = fresh({ met: true, trust: 40, egg: 'nest' });
    const seen = new Set();
    for (let i = 0; i < 60 && save.egg === 'nest'; i++) { run(sim, 1); seen.add(sim.dragon.act); }
    assert.ok(seen.has('brood') && seen.has('guard'), [...seen].join(','));
});

test('the hatchling follows, can be petted and fed, and grows', () => {
    const { save, sim } = fresh({ met: true, trust: 40, egg: 'hatched' });
    sim.lumi.x = -8; sim.lumi.z = 12;
    run(sim, 10);
    assert.ok(Math.hypot(sim.baby.x - sim.lumi.x, sim.baby.z - sim.lumi.z) < 4);
    goTo(sim, sim.baby, 1.6); sim.baby.act = 'idle';
    assert.equal(sim.use(), 'petBaby');
    const petted = save.care;
    assert.ok(petted > 0);
    sim.lumi.berry = true; goTo(sim, sim.baby, 1.6);
    assert.equal(sim.use(), 'feedBaby');
    assert.ok(save.care > petted);
});

test('a bonded dragon runs to greet you and a best companion curls up beside you', () => {
    const bonded = fresh({ met: true, trust: 65 });
    assert.equal(bonded.sim.dragon.act, 'welcome');
    run(bonded.sim, 12);
    assert.ok(Math.hypot(bonded.sim.dragon.x - bonded.sim.lumi.x, bonded.sim.dragon.z - bonded.sim.lumi.z) < 8);

    const best = fresh({ met: true, trust: 95 });
    run(best.sim, 14);
    assert.ok(['cuddle', 'curl'].includes(best.sim.dragon.act), best.sim.dragon.act);
    run(best.sim, 0.5, { x: 1, z: 0 });
    assert.ok(!['cuddle', 'curl'].includes(best.sim.dragon.act));
});

test('saved egg and name are checked', () => {
    const c = clean({ egg: 'exploded', baby: '<img>', warmth: 500, care: -3 });
    assert.deepEqual([c.egg, c.baby, c.warmth, c.care], ['hidden', 'Pip', 100, 0]);
});

// --- flying ----------------------------------------------------------------------------------------------------
const sky = await createSky();
const airborne = extra => {
    const made = fresh({ met: true, trust: 40, ...extra }), { sim } = made;
    sim.setSky(sky);
    Object.assign(sim.dragon, { x: 0, z: 8, yaw: 0, y: heightAt(0, 8) });
    beside(sim);
    assert.equal(sim.ride(), 'on');
    sim.step(1 / 60, { x: 0, z: 0, jump: true });
    run(sim, 2);
    return made;
};
const flying = (sim, seconds, fly = {}) => run(sim, seconds, { x: 0, z: 0, fly });

test('Kindle only carries a friend it trusts', () => {
    const { sim } = fresh({ met: true, trust: 20 });
    sim.setSky(sky); sim.dragon.act = 'idle'; beside(sim);
    assert.equal(sim.ridePrompt(), '');
    assert.equal(sim.ride(), '');
});

test('take off, flap to climb, dive for speed, and Lumi goes along', () => {
    const { save, sim } = airborne();
    assert.equal(sim.flight.mode, 'fly');
    assert.equal(save.flights, 1);
    const low = sim.dragon.y;
    flying(sim, 3, { beat: true });
    assert.ok(sim.dragon.y > low + 6, `climbed to ${sim.dragon.y}`);
    const speed = sim.flight.speed, high = sim.dragon.y;
    flying(sim, 1.2, { dive: true });
    assert.ok(sim.flight.speed > speed + 4 && sim.dragon.y < high);
    assert.equal(sim.lumi.x, sim.dragon.x);
    assert.ok(sim.lumi.y > sim.dragon.y + 1.5);
    assert.equal(sim.prompt(), '');
});

test('however it is flown, Kindle never crashes or leaves the sky', () => {
    const { sim } = airborne();
    for (let i = 0; i < 90; i++) {
        flying(sim, 1.5, { turn: Math.sin(i * 1.3), ahead: i % 3 - 1, beat: i % 4 === 0, dive: i % 5 === 2 });
        const d = sim.dragon;
        assert.ok(Number.isFinite(d.x + d.y + d.z), 'numbers');
        const land = centreOf(d.x);  // a random course may pass through a ring
        assert.ok(Math.hypot(d.x - land.x, d.z - land.z) <= (regionOf(d.x) === 'glade' ? SKY : EMBER_SKY) + 0.1, 'inside the sky');
        assert.ok(d.y >= heightAt(d.x, d.z) - 0.01 && d.y <= CEILING + 1, `height ${d.y}`);
    }
});

test('Jolt keeps Kindle out of the old tree', () => {
    sky.place(TREE.x, 3, TREE.z + 14);
    let at;
    for (let i = 0; i < 240; i++) at = sky.move(0, 0, -10, 1 / 60);
    assert.ok(Math.hypot(at.x - TREE.x, at.z - TREE.z) >= TREE.r - 0.4 + 1.3 || at.y > 8, JSON.stringify(at));
});

test('landing always ends on open ground, even from over the pond', () => {
    for (const [x, z] of [[POND.x, POND.z], [TREE.x, TREE.z], [-80, -50], [0, 10]]) {
        const { sim } = airborne();
        flying(sim, 2, { beat: true });
        Object.assign(sim.dragon, { x, z, y: 30 }); sky.place(x, 30, z);
        assert.equal(sim.ride(), 'land');
        flying(sim, 14);
        assert.equal(sim.flight.mode, 'ground', `from ${x},${z}`);
        assert.ok(landable(sim.dragon.x, sim.dragon.z) && Math.abs(sim.dragon.y - heightAt(sim.dragon.x, sim.dragon.z)) < 0.5, `${sim.dragon.x},${sim.dragon.z}`);
        assert.equal(sim.ride(), 'off');
        assert.equal(sim.riding, false);
    }
});

test('flying through an ember collects it once', () => {
    const { save, sim } = airborne();
    const e = sim.embers[0];
    Object.assign(sim.dragon, { x: e.x, z: e.z - 4, y: e.y - 1.7, yaw: 0 }); sky.place(sim.dragon.x, sim.dragon.y, sim.dragon.z);
    sim.flight.vy = 0; sim.take();
    flying(sim, 1.2);
    assert.equal(save.embers, 1);
    assert.equal(sim.take().filter(v => v.type === 'ember').length, 1);
});

// --- Emberfall -------------------------------------------------------------------------------------------------
const through = (sim, gate) => {
    Object.assign(sim.dragon, { x: gate.x, z: gate.z, y: gate.y - 1.7 }); sky.place(gate.x, gate.y - 1.7, gate.z);
    sim.flight.speed = 0; sim.flight.vy = 0; sim.step(1 / 60, { x: 0, z: 0, fly: {} });
};
const settle = sim => { assert.equal(sim.ride(), 'land'); flying(sim, 15); assert.equal(sim.flight.mode, 'ground'); assert.equal(sim.ride(), 'off'); };

test('the ring carries you to Emberfall, where you can land, and back again', () => {
    const { sim } = airborne();
    through(sim, GATES.glade);
    assert.equal(sim.region, 'emberfall');
    flying(sim, 20, { turn: 1, beat: true });
    assert.ok(Math.hypot(sim.dragon.x - EMBER.x, sim.dragon.z - EMBER.z) <= EMBER_SKY + 0.1);
    settle(sim);
    assert.equal(sim.region, 'emberfall');
    assert.ok(Math.hypot(sim.lumi.x - EMBER.x, sim.lumi.z - EMBER.z) <= EMBER.radius + 0.1);
    for (const l of LAVA) assert.ok(Math.hypot(sim.lumi.x - l.x, sim.lumi.z - l.z) > l.r, 'not in the lava');
    beside(sim); assert.equal(sim.ride(), 'on'); sim.step(1 / 60, { x: 0, z: 0, jump: true }); run(sim, 2);
    through(sim, GATES.emberfall);
    assert.equal(sim.region, 'glade');
});

test('three braziers wake the Elder, and its ember lets Kindle breathe flame', () => {
    const { save, sim } = fresh({ met: true, trust: 40 });
    sim.setSky(sky);
    assert.equal(sim.canBreathe(), false);
    goTo(sim, KEEPER, 2); assert.equal(sim.use(), 'talk'); assert.equal(save.keeper, true);
    goTo(sim, BRAZIERS[0], 2.4);
    sim.dragon.x = EMBER.x + 30; sim.dragon.z = 0;
    assert.equal(sim.use(), 'light');
    assert.equal(save.kindled, 0, 'not without Kindle near');
    for (const i of [0, 1]) {
        goTo(sim, BRAZIERS[i], 2.4);
        Object.assign(sim.dragon, { x: BRAZIERS[i].x + 4, z: BRAZIERS[i].z + 3, act: 'idle' });
        assert.equal(sim.use(), 'light');
    }
    assert.equal(save.kindled, 3);
    assert.equal(save.elder, false);
    // the last one only from the air
    Object.assign(sim.dragon, { x: EMBER.x, z: 20, y: heightAt(EMBER.x, 20), act: 'idle' }); beside(sim);
    assert.equal(sim.ride(), 'on'); sim.step(1 / 60, { x: 0, z: 0, jump: true }); run(sim, 2);
    sim.take();
    Object.assign(sim.dragon, { x: BRAZIERS[2].x, z: BRAZIERS[2].z + 5, y: BRAZIERS[2].y }); sky.place(sim.dragon.x, sim.dragon.y, sim.dragon.z);
    flying(sim, 0.2);
    assert.equal(save.kindled, 7);
    assert.equal(save.elder, true);
    assert.equal(sim.take().filter(e => e.type === 'wake').length, 1);
    assert.equal(sim.breathe(), true);
});

test('the hatchling stays at home while you are away', () => {
    const { sim } = fresh({ met: true, trust: 40, egg: 'hatched' });
    sim.lumi.x = EMBER.x; sim.lumi.z = 20;
    run(sim, 3);
    assert.ok(Math.hypot(sim.baby.x, sim.baby.z) < 40);
});

// --- abilities -------------------------------------------------------------------------------------------------
const ready = more => { const f = fresh({ met: true, trust: 40, ...more }); f.sim.setSky(sky); return f; };
const stand = (sim, q) => { goTo(sim, q, 2.2); Object.assign(sim.dragon, { x: q.x + 4, z: q.z + 3, act: 'idle' }); };

test('the wing gust waits for trust and clears a leaf drift to show its stone', () => {
    const shy = fresh({ met: true, trust: 5 });
    stand(shy.sim, DRIFTS[0]);
    assert.equal(shy.sim.gust(), false);
    const { save, sim } = ready();
    stand(sim, DRIFTS[0]);
    assert.match(sim.powers.hint(), /leaves/);
    assert.equal(sim.gust(), true);
    assert.equal(save.leaves, 1);
    assert.equal(sim.gust(), false, 'needs a breath between gusts');
    assert.ok(sim.take().some(e => e.type === 'say' && e.text.includes(STONES[0])));
});

test('flame is the Elder\'s gift, and it lights the lanterns', () => {
    const locked = ready(); stand(locked.sim, LANTERNS[0]);
    assert.equal(locked.sim.breathe(), false);
    const { save, sim } = ready({ elder: true });
    for (const q of LANTERNS) { stand(sim, q); assert.equal(sim.breathe(), true); run(sim, 1.5); }
    assert.equal(save.lanterns, 7);
});

test('the wisp dance is optional, never fails, and is remembered', () => {
    const { save, sim } = ready({ elder: true });
    stand(sim, WISPS);
    assert.equal(sim.use(), 'dance');
    for (let i = 0; i < 40 && sim.powers.dance.on; i++) {
        const wrong = sim.powers.dance.want === 'flame' ? 'gust' : 'breathe', before = sim.powers.dance.step;
        sim[wrong](); run(sim, 1.3); assert.equal(sim.powers.dance.step, before);
        sim[sim.powers.dance.want === 'flame' ? 'breathe' : 'gust'](); run(sim, 1.3);
    }
    assert.equal(save.dances, 1);
    stand(sim, WISPS); sim.use(); goTo(sim, { x: 15, z: 20 }, 0); Object.assign(sim.dragon, { x: 14, z: 20 }); run(sim, 0.2);
    assert.equal(sim.powers.dance.on, false, 'walking off just ends it');
});

test('the journal shows what has been found', () => {
    const blank = journal(clean({}), 'Kindle');
    assert.ok(blank.abilities.every(a => !a.has) && blank.entries.every(e => !e.done));
    const full = journal(clean({ met: true, trust: 90, egg: 'hatched', visited: true, homed: true, frosted: true, rime: true, wilded: true, fern: true, stormed: true, volt: true, elder: true, embers: 8, leaves: 7, lanterns: 7, dances: 2 }), 'Kindle');
    assert.ok(full.abilities.every(a => a.has) && full.entries.every(e => e.done));
    assert.equal(clean({ leaves: 99, lanterns: -1 }).leaves + clean({ lanterns: -1 }).lanterns, 0);
});
import { STONES } from '../ui/dragons/js/powers.js';
import { journal } from '../ui/dragons/js/journal.js';

// --- the Sanctuary ---------------------------------------------------------------------------------------------
const goHome = more => { const f = ready(more); goTo(f.sim, ARCHES.glade, 1); assert.equal(f.sim.use(), 'enter'); return f; };
const onPlot = (sim, i) => { Object.assign(sim.lumi, { x: PLOTS[i].x, z: PLOTS[i].z }); Object.assign(sim.dragon, { x: PLOTS[i].x + 6, z: PLOTS[i].z, act: 'idle' }); run(sim, 0.1); };

test('the arch takes everyone to the Sanctuary and back, and nobody rides there', () => {
    const { save, sim } = goHome({ egg: 'hatched' });
    assert.equal(sim.region, 'sanctuary');
    assert.equal(save.homed, true);
    assert.equal(regionOf(sim.dragon.x), 'sanctuary');
    assert.equal(regionOf(sim.baby.x), 'sanctuary');
    beside(sim); assert.equal(sim.ridePrompt(), '');
    goTo(sim, ARCHES.sanctuary, 1); assert.equal(sim.use(), 'leave');
    assert.equal(sim.region, 'glade');
    assert.equal(regionOf(sim.dragon.x), 'glade');
});

test('a stranger to Kindle is not offered the arch', () => {
    const { sim } = fresh();
    goTo(sim, ARCHES.glade, 1);
    assert.notEqual(sim.prompt(), 'enter');
});

test('circles cycle through what has been unlocked, with no piece placed twice', () => {
    const { save, sim } = goHome();
    onPlot(sim, 0); assert.equal(sim.use(), 'decorate'); assert.equal(save.decor[0], 'tree');
    onPlot(sim, 1); sim.use(); assert.equal(save.decor[1], 'fountain', 'the tree is already standing');
    sim.use(); assert.equal(save.decor[1], '', 'nothing else is unlocked yet');
    assert.equal(nextDecor({ ...save, elder: true, decor: ['tree', 'fountain', '', '', '', ''] }, 1), 'brazier');
});

test('Kindle only tries on scales that have been earned', () => {
    const { save, sim } = goHome();
    Object.assign(sim.lumi, { x: MIRROR.x, z: MIRROR.z + 2 });
    const seen = new Set();
    for (let i = 0; i < 6; i++) { assert.equal(sim.use(), 'style'); seen.add(save.scales); }
    assert.deepEqual([...seen].sort(), ['ash', 'ember']);
});

test('a resting dragon wanders between its favourite places', () => {
    const { sim } = goHome();
    Object.assign(sim.lumi, { x: SANCT.x, z: 12 });
    const acts = new Set();
    for (let i = 0; i < 60; i++) { run(sim, 1); acts.add(sim.dragon.act); assert.equal(regionOf(sim.dragon.x), 'sanctuary'); }
    assert.ok(acts.has('stroll'), [...acts].join(' '));
});

test('a damaged sanctuary save is tidied', () => {
    const save = clean({ decor: ['tree', 7, '<b>'], scales: 'NOT OK' });
    assert.deepEqual(save.decor, ['tree', '', '', '', '', '']);
    assert.equal(save.scales, 'ember');
    assert.notEqual(clean(null).decor, clean(null).decor);
});
import { ARCHES, PLOTS, MIRROR, SANCT, regionOf } from '../ui/dragons/js/world.js';
import { nextDecor } from '../ui/dragons/js/sanctuary.js';

// --- Frostfang -------------------------------------------------------------------------------------------------
test('the blue ring leads to Frostfang and back, and you can land there', () => {
    const { save, sim } = airborne();
    through(sim, FROST_GATES.out);
    assert.equal(sim.region, 'frostfang');
    assert.equal(save.frosted, true);
    flying(sim, 20, { turn: 1, beat: true });
    assert.ok(Math.hypot(sim.dragon.x - FROST.x, sim.dragon.z - FROST.z) <= EMBER_SKY + 0.1);
    settle(sim);
    assert.ok(Math.hypot(sim.lumi.x - FROST.x, sim.lumi.z - FROST.z) <= FROST.radius + 0.1);
    beside(sim); assert.equal(sim.ride(), 'on'); sim.step(1 / 60, { x: 0, z: 0, jump: true }); run(sim, 2);
    through(sim, FROST_GATES.home);
    assert.equal(sim.region, 'glade');
});

test('flame melts the three seals, Rime wakes, and moves to the Sanctuary', () => {
    const { save, sim } = ready({ elder: true });
    goTo(sim, NEVE, 2); assert.equal(sim.use(), 'neve');
    for (const q of SEALS) { stand(sim, q); assert.equal(sim.breathe(), true); run(sim, 1.5); }
    assert.equal(save.seals, 7);
    assert.equal(save.rime, true);
    assert.equal(save.lanterns, 0);
    goTo(sim, RIME, 3.6); assert.equal(sim.use(), 'rime'); assert.equal(save.greetings, 1);
    goTo(sim, ARCHES.glade, 1); assert.equal(sim.use(), 'enter');
    assert.equal(save.rimeHome, true);
    goTo(sim, DEN_ICE, 3.6); assert.equal(sim.prompt(), 'rime');
});

test('without the Elder\'s flame the seals stay shut', () => {
    const { save, sim } = ready();
    stand(sim, SEALS[0]);
    assert.equal(sim.breathe(), false);
    assert.equal(save.seals, 0);
});
import { FROST, FROST_GATES, NEVE, RIME, SEALS, DEN_ICE } from '../ui/dragons/js/world.js';
import { centreOf } from '../ui/dragons/js/world.js';

// --- the Verdant Wildlands -----------------------------------------------------------------------------------
test('the gold ring leads to the Wildlands and back', () => {
    const { save, sim } = airborne();
    through(sim, WILD_GATES.out);
    assert.equal(sim.region, 'wildlands');
    assert.equal(save.wilded, true);
    settle(sim);
    assert.ok(Math.hypot(sim.lumi.x - WILD.x, sim.lumi.z - WILD.z) <= WILD.radius + 0.1);
    beside(sim); assert.equal(sim.ride(), 'on'); sim.step(1 / 60, { x: 0, z: 0, jump: true }); run(sim, 2);
    through(sim, WILD_GATES.home);
    assert.equal(sim.region, 'glade');
});

test('gusts open the three buds, Fern wakes, and comes home', () => {
    const { save, sim } = ready({ trust: 45 });
    goTo(sim, BRACKEN, 2); assert.equal(sim.use(), 'bracken');
    for (const q of BUDS) { stand(sim, q); assert.equal(sim.gust(), true); run(sim, 1.5); }
    assert.equal(save.blooms, 7);
    assert.equal(save.fern, true);
    assert.equal(save.leaves, 0);
    goTo(sim, FERN, 3.8); assert.equal(sim.use(), 'fern'); assert.equal(save.fernGreetings, 1);
    goTo(sim, ARCHES.glade, 1); assert.equal(sim.use(), 'enter');
    assert.equal(save.fernHome, true);
    assert.equal(save.rimeHome, false);
    goTo(sim, DEN_LEAF, 3.8); assert.equal(sim.prompt(), 'fern');
});
import { WILD, WILD_GATES, BRACKEN, FERN, BUDS, DEN_LEAF } from '../ui/dragons/js/world.js';

// --- Stormreach --------------------------------------------------------------------------------------------
test('the violet ring leads to Stormreach and back', () => {
    const { save, sim } = airborne();
    through(sim, STORM_GATES.out);
    assert.equal(sim.region, 'stormreach');
    assert.equal(save.stormed, true);
    settle(sim);
    assert.ok(Math.hypot(sim.lumi.x - STORM.x, sim.lumi.z - STORM.z) <= STORM.radius + 0.1);
    beside(sim); assert.equal(sim.ride(), 'on'); sim.step(1 / 60, { x: 0, z: 0, jump: true }); run(sim, 2);
    through(sim, STORM_GATES.home);
    assert.equal(sim.region, 'glade');
});

test('flying through the three beacons wakes Volt, who races you home', () => {
    const { save, sim } = airborne();
    through(sim, STORM_GATES.out);
    BEACONS.forEach((b, i) => {
        through(sim, b);
        assert.ok(save.beacons & (1 << i), `beacon ${i}`);
    });
    assert.equal(save.volt, true);
    assert.equal(save.voltHome, false);
    settle(sim);
    goTo(sim, VOLT, 3.6); assert.equal(sim.use(), 'volt'); assert.equal(save.voltGreetings, 1);
    goTo(sim, ARCHES.glade, 1); assert.equal(sim.use(), 'enter');
    assert.equal(save.voltHome, true);
    goTo(sim, DEN_STORM, 3.6); assert.equal(sim.prompt(), 'volt');
});
import { STORM, STORM_GATES, VOLT, BEACONS, DEN_STORM } from '../ui/dragons/js/world.js';
