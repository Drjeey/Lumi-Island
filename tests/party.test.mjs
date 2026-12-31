import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, medals, GAMES, W, H } from '../ui/party/js/sim.js';

const DT = 1 / 60;
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const crowd = human => [0, 1, 2, 3].map(i => ({ slot: i, name: 'L' + i, bot: i !== human }));
function run(id, human, input, seed = 7) {
    const g = createGame(id, crowd(human), rng(seed)), heard = [];
    for (let n = 0; n < 70 / DT && !g.over; n++) { const inputs = []; if (human !== null) inputs[human] = input(g, g.lumis[human], n); for (const e of g.step(DT, inputs)) heard.push(e); }
    return { g, heard };
}
const toward = (l, t) => { const d = Math.hypot(t.x - l.x, t.y - l.y) || 1; return { x: (t.x - l.x) / d, y: (t.y - l.y) / d, act: false, shakes: 0 }; };

for (const { id, seconds } of GAMES) test(`${id} ends by itself, with everybody still in it`, () => {
    const { g, heard } = run(id, null);
    assert.ok(g.over && g.t <= seconds + 0.1);
    assert.equal(heard.filter(e => e.type === 'over').length, 1);
    for (const l of g.lumis) { assert.ok(Number.isFinite(l.x + l.y + l.z + l.score + l.run)); if (id !== 'clouds' && id !== 'dash') assert.ok(l.x >= 0 && l.x <= W && l.y >= 0 && l.y <= H); }
    assert.ok(medals(g.lumis).every(n => n >= 1 && n <= 3), 'everyone gets a star');
});

test('a player who does nothing, or sends nonsense places, breaks nothing', () => {
    for (const { id } of GAMES) assert.ok(run(id, 1, () => null).g.over, id);
});

test('catching stars, painting and digging all count', () => {
    const stars = run('stars', 0, (g, l) => (g.stars[0] ? toward(l, g.stars[0]) : null)).g;
    assert.ok(stars.lumis[0].score >= 8, `stars ${stars.lumis[0].score}`);
    const paint = run('paint', 0, (g, l, n) => ({ x: Math.sin(n / 40), y: Math.cos(n / 57), act: n % 140 < 5, shakes: 0 })).g;
    assert.ok(paint.lumis[0].score > 40);
    const warm = run('warm', 0, (g, l) => { const i = toward(l, l.hide); i.act = Math.hypot(l.x - l.hide.x, l.y - l.hide.y) < 0.6; return i; }).g;
    assert.ok(warm.lumis[0].score >= 8, `dug ${warm.lumis[0].score}`);
});

test('getting warmer: the phone is told more the nearer you are', () => {
    const g = createGame('warm', crowd(0), rng(3)), l = g.lumis[0];
    l.x = 1; l.y = 1; l.hide = { x: 14, y: 7 }; g.step(DT, [null]); const far = l.warm;
    l.x = 13; l.y = 7; g.step(DT, [null]);
    assert.ok(l.warm > far + 0.5);
});

test('a bump off the cloud scores for whoever did it, and the other floats back', () => {
    const g = createGame('clouds', crowd(0).map(p => ({ ...p, bot: false })), rng(5)), [a, b, c, d] = g.lumis;
    a.x = W / 2 + 2.2; a.y = H / 2; b.x = W / 2 + 3.5; b.y = H / 2; c.x = d.x = W / 2 - 1; c.y = H / 2 - 1; d.y = H / 2 + 1;
    const heard = [];
    for (let n = 0; n < 240; n++) heard.push(...g.step(DT, [{ x: n < 12 ? 1 : 0, y: 0, act: n === 2, shakes: 0 }, null, null, null]));
    assert.ok(heard.some(e => e.type === 'off' && e.who === 1 && e.by === 0));
    assert.equal(a.score, 1);
    assert.equal(b.away, 0);
});

test('shaking runs, a jump in the count is not a cheat, and tapping works as well', () => {
    const shaker = run('dash', 0, (g, l, n) => ({ x: 0, y: 0, act: false, shakes: Math.floor(n / 9) }));
    assert.equal(shaker.g.lumis[0].done > 0, true);
    const taps = run('dash', 0, (g, l, n) => ({ x: 0, y: 0, act: n % 10 < 5, shakes: 0 }));
    assert.ok(taps.g.lumis[0].run >= 60);
    const g = createGame('dash', crowd(0), rng(2));
    g.step(DT, [{ x: 0, y: 0, act: false, shakes: 5 }]);
    g.step(DT, [{ x: 0, y: 0, act: false, shakes: 999999 }]);
    assert.ok(g.lumis[0].vx < 4);
});

test('equal scores share the same stars', () => {
    assert.deepEqual(medals([{ score: 4 }, { score: 4 }, { score: 2 }, { score: 0 }]), [3, 3, 1, 1]);
});
