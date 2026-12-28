import test from 'node:test';
import assert from 'node:assert/strict';
import * as world from '../ui/winter/js/world.js';
import { runAt, HALF } from '../ui/winter/js/run.js';
import { STEPS, QUESTS, PEOPLE, has, count, stepOf, goalOf, treeLight, talk } from '../ui/winter/js/story.js';
import { clean, SLOTS, KINDS } from '../ui/winter/js/save.js';
import { createSim, WALK, RUN, GLIDE } from '../ui/winter/js/sim.js';

const STILL = { x: 0, z: 0 }, fresh = () => clean(null, false);
const run = (sim, seconds, input = STILL) => { const out = []; for (let i = 0; i < seconds * 60; i++) { sim.step(1 / 60, { ...input }); out.push(...sim.take()); } return out; };
const put = (sim, x, z) => Object.assign(sim.lumi, { x, z, vx: 0, vz: 0, act: null, y: world.groundAt(x, z) });
// stand near a thing, wherever there is room, until E would do it
function reach(sim, key, at, r = 1.6) { for (let a = 0; a < 24; a++) { put(sim, at.x + Math.sin(a) * (r + (a % 3) * 0.7), at.z + Math.cos(a) * (r + (a % 3) * 0.7)); run(sim, 0.05); const p = sim.prompt(); if (p && p.key === key) return true; } return false; }

test('the whole village story can be finished, and only in order', () => {
    const save = fresh(), sim = createSim(save, () => 0.5), tove = () => sim.people.find(p => p.id === 'tove');
    const speak = () => { assert.ok(reach(sim, 'talk', tove(), 1.4)); sim.use(); const said = run(sim, 0.1).find(e => e.type === 'talk'); assert.equal(said.who, 'tove'); sim.hush(); run(sim, 0.1); };
    assert.equal(stepOf(save).id, 'hello');
    assert.equal(reach(sim, 'dig', world.DIG), false, 'nobody knows about the ornament yet');
    speak(); assert.equal(stepOf(save).id, 'ornament');
    assert.ok(reach(sim, 'dig', world.DIG)); sim.use(); run(sim, 4); assert.equal(stepOf(save).id, 'shown');
    speak(); assert.equal(stepOf(save).id, 'baubles');
    for (const b of world.BAUBLES) { assert.ok(reach(sim, 'bauble', b, 1), b.clue); sim.use(); run(sim, 1.5); }
    assert.equal(count(save, 'bauble'), world.BAUBLES.length, 'counted once each');
    assert.equal(stepOf(save).id, 'lit'); assert.equal(treeLight(save) < 1, true);
    assert.ok(reach(sim, 'light', world.TREE, 5)); sim.use(); assert.ok(run(sim, 3).some(e => e.type === 'lit'));
    assert.equal(stepOf(save), null); assert.equal(treeLight(save), 1); assert.ok(goalOf(save));
    assert.ok(reach(sim, 'decorate', world.TREE, 5));
    assert.deepEqual(clean(JSON.parse(JSON.stringify(save)), false).log, save.log, 'the finished story survives saving');
});

test('every step and quest has words, and everyone has something to say at every point', () => {
    for (const s of STEPS) { assert.ok(s.goal); assert.ok(QUESTS[s.quest]); }
    const save = fresh();
    for (const s of [null, ...STEPS]) { if (s) save.log.push(s.id); for (const who of Object.keys(PEOPLE)) { const said = talk(who, save); assert.ok(said.lines.length > 0 && said.lines.every(l => l.length > 3), who); } }
});

test('running out of the village always ends at the edge, never inside a wall', () => {
    for (let k = 0; k < 16; k++) {
        const sim = createSim(fresh()), a = k / 16 * Math.PI * 2; put(sim, 0, 22); run(sim, 14, { x: Math.sin(a), z: Math.cos(a), run: true });
        const on = runAt(sim.lumi.x, sim.lumi.z); assert.ok(Math.hypot(sim.lumi.x, sim.lumi.z) <= world.RADIUS + 0.01 || (on && on.d <= HALF + 0.01), 'in the village or on the sleigh run'); const p = { x: sim.lumi.x, z: sim.lumi.z }; world.collide(p, 0.5); assert.ok(Math.hypot(p.x - sim.lumi.x, p.z - sim.lumi.z) < 0.12);
    }
});

test('ice is for gliding: faster than running, and slow to stop', () => {
    assert.ok(WALK < RUN && RUN < GLIDE);
    const sim = createSim(fresh()); put(sim, world.POND.x - 5, world.POND.z); const said = run(sim, 0.9, { x: 1, z: 0, run: true });
    assert.ok(sim.lumi.ice); assert.ok(said.some(e => e.type === 'pond')); const fast = sim.lumi.speed; run(sim, 0.3); assert.ok(sim.lumi.speed > fast * 0.4, 'still sliding');
    const snow = createSim(fresh()); put(snow, 0, 28); run(snow, 0.9, { x: 0, z: -1, run: true }); run(snow, 0.3); assert.ok(snow.lumi.speed < 1.5, 'snow stops you');
});

test('lamps, cocoa, bench, bell, snowman and snowballs do what they say', () => {
    const save = fresh(), sim = createSim(save, () => 0.5);
    const lamp = world.LAMPS.find(l => !l.lit); assert.ok(reach(sim, 'lamp', lamp, 1)); sim.use(); run(sim, 1.2); assert.ok(has(save, 'lamp' + lamp.id));
    assert.ok(reach(sim, 'cocoa', world.STALLS[0])); sim.use(); run(sim, 1.2); assert.ok(sim.lumi.cocoa > 20);
    assert.ok(reach(sim, 'sit', world.BENCHES[0], 1)); sim.use(); run(sim, 2); assert.equal(sim.lumi.act, 'sit'); run(sim, 0.4, { x: 1, z: 0 }); assert.notEqual(sim.lumi.act, 'sit', 'walking gets you up');
    assert.ok(reach(sim, 'bell', world.BELL, 1)); sim.use(); assert.ok(run(sim, 1).some(e => e.type === 'bell'));
    for (let i = 1; i < 11; i++) { assert.ok(reach(sim, 'snowman', world.SNOWMAN, 1.2)); sim.use(); run(sim, 1); assert.ok(save.snowman >= 1 && save.snowman <= 9); assert.deepEqual(clean(save, false).snowman, save.snowman); }
    put(sim, 0, 28); run(sim, 0.1); assert.notEqual(sim.toss(), false); const e = run(sim, 4); assert.ok(e.some(x => x.type === 'throw') && e.some(x => x.type === 'splat')); assert.equal(sim.balls.length, 0);
});

test('a damaged or hand-edited save is made safe', () => {
    for (const bad of [null, 5, 'x', [], { log: 'no', tree: 9, pattern: 88, snowman: -4, run: -3, gates: 99, clock: 'late', music: 40, quality: 'best', skin: {}, look: NaN, snow: null, time: 'noon' }]) {
        const s = clean(bad, true); assert.ok(Array.isArray(s.log)); assert.equal(s.tree.length, SLOTS); assert.match(s.tree, new RegExp(`^[0-${KINDS - 1}]+$`)); assert.ok(s.pattern >= 0 && s.pattern <= 2 && s.snowman >= 0 && s.run >= 0 && s.gates <= 7 && s.clock >= 0 && s.clock < 1 && s.music <= 1); assert.equal(typeof s.skin, 'string'); assert.ok(['auto', 'low', 'medium', 'high', 'ultra'].includes(s.quality)); assert.ok(createSim(s).prompt() !== undefined);
    }
});

test('a long quiet evening leaves everyone somewhere sensible', () => {
    const save = fresh(); for (const s of STEPS) save.log.push(s.id); const sim = createSim(save); run(sim, 240);
    for (const p of [...sim.people, sim.fox]) { assert.ok(Number.isFinite(p.x + p.z + p.yaw)); const q = { x: p.x, z: p.z }; world.collide(q, 0.2); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 0.3, p.id || 'fox'); }
    assert.ok(sim.prints.length < 400);
});

test('following the fox from the great tree brings you to the buried ornament', () => {
    const save = fresh(); save.log.push('hello'); const sim = createSim(save, () => 0.5); put(sim, 6, -11); let seen = false;
    for (let i = 0; i < 60 * 60 && !(sim.prompt() && sim.prompt().key === 'dig'); i++) { const f = sim.fox, dx = f.x - sim.lumi.x, dz = f.z - sim.lumi.z, d = Math.hypot(dx, dz) || 1, go = d > 1.6; sim.step(1 / 60, { x: go ? dx / d : 0, z: go ? dz / d : 0 }); for (const e of sim.take()) if (e.type === 'fox-seen') seen = true; }
    assert.ok(seen); assert.equal(sim.prompt().key, 'dig');
});

test('a snowball aimed at the tin cups knocks one down, and it is counted', () => {
    const save = fresh(), sim = createSim(save, () => 0.5), at = world.TARGETS; let hit = false;
    for (let a = 0; a < 48 && !hit; a++) {
        const r = 3 + a % 4, x = at.x + Math.sin(a * 0.7) * r, z = at.z + Math.cos(a * 0.7) * r; put(sim, x, z); sim.lumi.yaw = Math.atan2(at.x - x, at.z - z); run(sim, 0.05);
        if (sim.toss() === false) continue; hit = run(sim, 2).length > 0 && save.cups > 0;
    }
    assert.ok(hit); assert.equal(clean(save, false).cups, save.cups);
});
