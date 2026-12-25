import test from 'node:test';
import assert from 'node:assert/strict';
import * as world from '../ui/winter/js/world.js';
import { runAt, along, trackY, GATES, RAMPS, START, FINISH, LENGTH, HALF } from '../ui/winter/js/run.js';
import { createSleigh, TOWN } from '../ui/winter/js/sleigh.js';
import { createSim } from '../ui/winter/js/sim.js';
import { clean } from '../ui/winter/js/save.js';
import { joltMemory } from '../ui/battle/js/physics.js';

const TICK = 1 / 60, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), drive = await createSleigh(4);
const run = (sim, seconds, input = {}) => { const out = []; for (let i = 0; i < seconds * 60; i++) { sim.step(TICK, { x: 0, z: 0, ...(typeof input === 'function' ? input(sim) : input) }); out.push(...sim.take()); } return out; };
function rider(save = clean(null), ready = true) {
    const sim = createSim(save, () => 0.5); if (ready) sim.drive = drive;
    Object.assign(sim.lumi, { x: world.RIDE.x - 1.6, z: world.RIDE.z - 1.6 }); run(sim, 0.05); assert.equal(sim.prompt().key, 'sled'); sim.use(); return { sim, save, said: run(sim, 0.6) };
}
// drives like a careful person: looks ahead, lets go when the bend is sharp, aims between the next two lanterns
const pilot = (way, gates = true) => sim => {
    const S = sim.sled, r = runAt(S.x, S.z, 40), v = Math.abs(S.speed); let look = 3.5 + v * 0.35, off = 0; const g = way > 0 && gates && GATES.find(g => g.s > r.s + 0.5);
    if (g && g.s - r.s < 20) { off = g.off; look = Math.min(look, Math.max(3, g.s - r.s)); }
    const p = along(r.s + way * look, off), a = wrap(Math.atan2(p.x - S.x, p.z - S.z) - S.yaw); return { go: Math.abs(a) > 0.5 && v > 9 ? -0.5 : Math.abs(a) > 0.3 && v > 10 ? 0 : 1, side: Math.max(-1, Math.min(1, -a * 2.4)) };
};
const place = (sim, x, z, yaw) => { drive.put(x, z, yaw); run(sim, 0.4); };

test('the run goes downhill from the hill to the gate, clear of trees and houses', () => {
    assert.ok(LENGTH > 180); assert.ok(trackY(0) > 10 && trackY(LENGTH) < 0.1);
    for (let s = 0; s < LENGTH - 40; s += 20) assert.ok(trackY(s) > trackY(s + 40) + 0.3, `falls after ${s}`);
    for (let s = 0; s < LENGTH; s += 2) { const p = along(s); for (const o of world.solids.round) assert.ok(Math.hypot(o.x - p.x, o.z - p.z) > o.r + 1.2, `something stands on the run at ${s}`); }
    for (const p of world.PINES) assert.ok(!runAt(p.x, p.z, HALF + 1));
    for (const g of GATES) assert.ok(Math.abs(g.off) + g.half < HALF && g.s > START && g.s < FINISH);
    for (const x of [-20, 0, 20]) assert.equal(world.heightAt(x, 0), world.heightAt(x, 0)); assert.ok(Math.abs(world.heightAt(0, 5)) < 0.01, 'the square is still flat');
});

test('Lumi climbs on, waits for the physics if need be, and gets off beside it', () => {
    const { sim } = rider(clean(null), false); run(sim, 3); assert.equal(sim.sled.riding, false, 'nothing to ride with yet'); assert.equal(sim.lumi.act, 'board');
    sim.use(); assert.equal(sim.lumi.act, null, 'E again changes your mind');
    const b = rider(); assert.ok(b.sim.sled.riding); assert.ok(b.said.some(e => e.type === 'mount' && e.first)); assert.ok(b.save.log.includes('sleigh')); assert.equal(b.sim.toss(), false);
    assert.equal(b.sim.prompt().key, 'off'); b.sim.use(); run(b.sim, 1); assert.equal(b.sim.sled.riding, false); const l = b.sim.lumi, S = b.sim.sled, d = Math.hypot(l.x - S.x, l.z - S.z); assert.ok(d > 1 && d < 3.5);
    const x = l.x; run(b.sim, 0.5, { x: -1 }); assert.ok(l.x < x - 0.5, 'walking again');
    run(b.sim, 2, () => { const dx = S.x - l.x, dz = S.z - l.z, n = Math.hypot(dx, dz) || 1; return { x: dx / n, z: dz / n }; }); assert.ok(Math.hypot(l.x - S.x, l.z - S.z) > 1.2, 'the parked sleigh is solid');
});

test('it pulls away, brakes, backs up, and turns the way you steer', () => {
    const { sim } = rider(), S = sim.sled; place(sim, 0, 56, Math.PI); place(sim, 0, 45, Math.PI);
    run(sim, 1.2, { go: 1 }); assert.ok(S.speed > 4, `pulls ${S.speed}`); const yaw = S.yaw; run(sim, 0.5, { go: 1, side: 1 }); assert.ok(wrap(S.yaw - yaw) < -0.15, 'right is right');
    let back = 0; run(sim, 2.6, () => { back = Math.min(back, S.speed); return { go: -1 }; }); assert.ok(back < -1 && back > -3.5, `stops, then backs up slowly: ${back}`);
    const still = rider().sim; place(still, 0, 45, Math.PI); const at = { x: still.sled.x, z: still.sled.z }; run(still, 4); assert.ok(Math.hypot(still.sled.x - at.x, still.sled.z - at.z) < 1, 'stays where it is left');
});

test('it goes gently between the houses, and faster downhill than on the flat', () => {
    const { sim } = rider(), S = sim.sled; place(sim, 0, 33, Math.PI); let town = 0; run(sim, 3, () => { town = Math.max(town, S.speed); return { go: 1 }; }); assert.ok(town < TOWN + 1.5, `${town}`);
    sim.top(); run(sim, 0.2); let fast = 0; run(sim, 16, s => { fast = Math.max(fast, S.speed); return pilot(1)(s); }); assert.ok(fast > 13, `downhill ${fast}`);
    sim.top(); run(sim, 1, { go: 1 }); let rolled = 0; run(sim, 7, s => { rolled = Math.max(rolled, S.speed); return { ...pilot(1)(s), go: 0 }; }); assert.ok(rolled > 6, `the hill alone carries it: ${rolled}`);
});

test('corners slide, and holding Space slides more', () => {
    const slide = drift => { const { sim } = rider(); place(sim, 0, 58, Math.PI); let most = 0; run(sim, 1.4, { go: 1 }); run(sim, 0.7, () => { most = Math.max(most, Math.abs(sim.sled.slip)); return { go: 1, side: 1, drift }; }); return most; };
    const a = slide(false), b = slide(true); assert.ok(a > 0.3, `${a}`); assert.ok(b > a * 1.5, `${b} against ${a}`);
});

test('up the hill by the track, then down through all seven lanterns against the clock', () => {
    const { sim, save } = rider(), S = sim.sled; let up = 0; while (runAt(S.x, S.z, 40).s > 5 && up < 60) { run(sim, 0.25, pilot(-1)); up += 0.25; } assert.ok(up < 45, 'the hill can be climbed'); assert.equal(sim.race.on, false);
    sim.top(); const said = run(sim, 25, s => (s.race.on || s.race.s < START + 1 ? pilot(1)(s) : { go: 0 })), end = said.find(e => e.type === 'run-end');
    assert.ok(said.some(e => e.type === 'run-start')); assert.ok(end, 'arrives'); assert.equal(end.lit, GATES.length); assert.ok(end.best && end.all); assert.ok(save.log.includes('lanterns')); assert.equal(save.run, end.time); assert.equal(save.gates, 7);
    assert.ok(said.some(e => e.type === 'touchdown'), 'a ramp throws it into the air'); const kept = clean(JSON.parse(JSON.stringify(save))); assert.equal(kept.run, save.run); assert.equal(kept.gates, 7);
    // a slower second try does not spoil the best time; turning back cancels quietly
    sim.top(); const best = save.run, again = run(sim, 40, s => (s.race.s < FINISH ? { ...pilot(1, false)(s), go: s.sled.speed > 6 ? -0.6 : 0.4 } : { go: -0.2 })).find(e => e.type === 'run-end'); assert.ok(again, `the slow run arrives: s ${sim.race.s} speed ${S.speed} on ${sim.race.on}`); assert.ok(again.time > best, `${again.time} against ${best}`); assert.equal(again.best, false); assert.equal(save.run, best);
    sim.top(); run(sim, 3, pilot(1)); assert.ok(sim.race.on); sim.top(); assert.equal(sim.race.on, false);
});

test('driving badly for a long time never loses the sleigh, tips it over or puts it in a wall', () => {
    let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647; const { sim } = rider(), S = sim.sled; let how = {}, worst = 1, out = 0, inside = 0;
    const from = [[0, 45], [-10, 10], [15, 14], ...[10, 60, 120].map(s => { const p = along(s); return [p.x, p.z]; })];
    for (const [x, z] of from) { place(sim, x, z, rnd() * 6.28); for (let i = 0; i < 26; i++) { how = { go: rnd() < 0.8 ? 1 : -1, side: rnd() * 2 - 1, drift: rnd() < 0.2 }; run(sim, 0.6, how); const p = { x: S.x, z: S.z }; world.within(p, HALF + 1.3); out = Math.max(out, Math.hypot(p.x - S.x, p.z - S.z)); worst = Math.min(worst, 1 - 2 * (S.q[0] ** 2 + S.q[2] ** 2));
        for (const b of world.solids.boxes) { const c = Math.cos(b.turn), s = Math.sin(b.turn), dx = S.x - b.x, dz = S.z - b.z; if (Math.abs(dx * c - dz * s) < b.hx && Math.abs(dx * s + dz * c) < b.hz && S.y < b.h - 1) inside++; }
        assert.ok(Number.isFinite(S.x + S.y + S.z + S.yaw)); assert.ok(S.y > world.groundAt(S.x, S.z) - 0.6, 'above the snow'); } }
    assert.ok(worst > 0.2, `upright: ${worst}`); assert.ok(out < 6, `kept in: ${out}`); assert.equal(inside, 0);
});

test('nose first into a snow bank or a wall, steering away gets it out', () => {
    const { sim } = rider(), S = sim.sled;
    for (const s of [30, 90, 130]) for (const turn of [-1, 1]) { const p = along(s); place(sim, p.x, p.z, p.yaw + turn * 1.5); run(sim, 3, { go: 1 }); const from = { x: S.x, z: S.z }; run(sim, 5, pilot(1, false)); assert.ok(Math.hypot(S.x - from.x, S.z - from.z) > 8, `free again at ${s}`); }
});

test('it bumps softly into people, who do not mind', () => {
    const { sim } = rider(), p = sim.people[0]; p.day = [[0, 24, 1e9, 'look']]; p.at = 0; p.x = 0; p.z = 24; p.wait = 1e9; place(sim, 0, 32, Math.PI);
    const before = { x: sim.sled.x, z: sim.sled.z }; assert.ok(Math.hypot(before.x, before.z - 32) < 0.6, 'nobody pushed it on the way in');
    let near = 9; const said = run(sim, 4, () => { near = Math.min(near, Math.hypot(sim.sled.x - p.x, sim.sled.z - p.z)); return { go: 1 }; }); assert.ok(near > 0.9, `${near}`); assert.ok(said.some(e => e.type === 'bump' && e.who === p.id));
});

test('riding does not eat memory', async () => { const { sim } = rider(); run(sim, 2, { go: 1 }); const before = await joltMemory(); for (let i = 0; i < 5; i++) { sim.top(); run(sim, 4, pilot(1)); } assert.ok(await joltMemory() - before < 20000); });
