// Showing a newcomer the way: node --test tests/winter-guide.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { nextPlace, goalAt, turnTo, side, TIPS, createTips, createNudge, forThumbs } from '../ui/winter/js/guide.js';
import { clean } from '../ui/winter/js/save.js';
import { createSim } from '../ui/winter/js/sim.js';
import { goalOf, has } from '../ui/winter/js/story.js';
import { ORDER } from '../ui/winter/js/realm/lands.js';

test('somebody who only follows the light and presses the offered button wakes the great tree', () => {
    const save = clean({}), sim = createSim(save), l = sim.lumi; let t = 0, bend = 0, px = l.x, pz = l.z, wait = 0, chatter = 0, turns = 1;
    for (; t < 900 && !has(save, 'lit'); t += 1 / 60) {
        const to = goalAt(save, sim.people, l, true); assert.ok(to, 'no light at: ' + goalOf(save));
        const dx = to.x - l.x, dz = to.z - l.z, d = Math.hypot(dx, dz), p = sim.prompt();
        if (sim.talking) { if ((chatter += 1 / 60) > 0.5) { chatter = 0; sim.hush(); } }
        else if (p && d < 4.5 && (wait -= 1 / 60) < 0) { wait = 0.6; sim.use(); }
        // no path finding: when stuck, walk round to one side for a moment
        if (Math.floor(t * 60) % 45 === 0) { if (Math.hypot(l.x - px, l.z - pz) < 0.4 && d > 1.6) bend = bend ? -bend : 1.3; else if ((turns = turns * 16807 % 2147483647) / 2147483647 < 0.6) bend = 0; px = l.x; pz = l.z; }
        const a = Math.atan2(dx, dz) + bend, go = d > 1.2 ? 1 : 0; sim.step(1 / 60, { x: Math.sin(a) * go, z: Math.cos(a) * go, run: d > 6 }); sim.take();
    }
    assert.ok(has(save, 'lit'), `stopped at: ${goalOf(save)} (${l.x.toFixed(1)}, ${l.z.toFixed(1)})`);
});
test('the map always names one open place to go next, and the chain ends at home', () => {
    const save = clean({}); assert.equal(nextPlace(save), 'village'); save.log.push('lit'); const order = [];
    for (let id = nextPlace(save); id !== 'village'; id = nextPlace(save)) { assert.ok(id && !order.includes(id)); order.push(id); save.log.push(id + '-shard'); }
    assert.deepEqual([...order].sort(), [...ORDER].sort()); assert.equal(order.at(-1), 'lost'); save.log.push('home'); assert.equal(nextPlace(save), null);
});
test('the bauble hunt stays a hunt until somebody has looked for a while', () => {
    const save = clean({ log: ['hello', 'ornament', 'shown'] }), me = { x: 0, z: 20 }; assert.equal(goalAt(save, [], me, false), null); const first = goalAt(save, [], me, true); assert.ok(first); save.log.push('bauble' + first.id); assert.notEqual(goalAt(save, [], me, true), first);
});
test('left is left: the words agree with the camera', () => {
    const me = { x: 0, z: 0 }; assert.equal(side(turnTo(me, { x: 0, z: -9 }, 0)), 'straight ahead'); assert.equal(side(turnTo(me, { x: 9, z: 0 }, 0)), 'to your right'); assert.equal(side(turnTo(me, { x: -9, z: 0 }, 0)), 'to your left'); assert.equal(side(turnTo(me, { x: 0, z: 9 }, 0)), 'behind you');
});
test('each tip goes when it is done, once, and people who have played before see none', () => {
    const save = clean({}), tips = createTips(save), me = { x: 0, z: 0 }; let look = 0; const run = (n, o = {}) => { for (let i = 0; i < n; i++) { me.x += o.go || 0; look += o.turn || 0; tips.step(0.1, { me, look, near: !!o.near, used: !!o.used }); } };
    run(50); assert.equal(save.taught, 0); run(20, { go: 0.5 }); assert.equal(save.taught, 1); run(20, { turn: 0.1 }); assert.equal(save.taught, 2); run(20, { near: true }); assert.equal(save.taught, 3); run(20, { used: true }); assert.equal(save.taught, 4); run(120); assert.equal(save.taught, TIPS.length); assert.equal(tips.text(true), '');
    assert.equal(clean({ log: ['hello'] }).taught, TIPS.length); assert.equal(clean({ taught: 2, log: [] }).taught, 2); assert.equal(clean({ taught: 99 }).taught, TIPS.length);
});
test('a word comes only after a while without getting nearer', () => {
    const n = createNudge(10); let said = 0; for (let i = 0; i < 200; i++) if (n.step(0.1, 'a', 50 - i)) said++; assert.equal(said, 0); for (let i = 0; i < 110; i++) if (n.step(0.1, 'b', 30)) said++; assert.equal(said, 1); assert.equal(n.step(5, 'c', 30), false);
});
test('nothing said on a phone names a key', () => {
    const at = new URL('../ui/winter/js/', import.meta.url), files = readdirSync(at, { recursive: true }).map(String).filter(f => f.endsWith('.js') && !/guide|touch|trip/.test(f));
    for (const f of files) for (const [, s] of readFileSync(new URL(f.replaceAll('\\', '/'), at), 'utf8').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (/\b([Pp]ress [A-Z]\b|[Hh]old (Shift|Space)|W pulls)/.test(s)) assert.doesNotMatch(forThumbs(s), /\b([Pp]ress [A-Z]\b|[Hh]old (Shift|Space)|W pulls)/, `${f}: ${s}`);
    for (const t of TIPS) assert.doesNotMatch(t.touch, /\b(press|mouse|key|Shift)\b/i);
});
