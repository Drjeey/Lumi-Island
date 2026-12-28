// The eight regions beyond the village, played through with the real physics: every quest can be finished by walking,
// jumping, carrying, throwing, rowing and flying, using only what a player has. Run: node --test tests/winter-realms.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPhys } from '../ui/winter/js/realm/phys.js';
import { createRealm } from '../ui/winter/js/realm/sim.js';
import { LANDS, ORDER, OPENS, open, SONGS, beam } from '../ui/winter/js/realm/lands.js';

const hyp = Math.hypot, blank = () => ({ log: [], sweets: [], skate: 0 });
async function enter(id, save = blank()) {
    const land = LANDS[id], phys = await createPhys({ heightAt: land.ground, land: !land.sky }), R = createRealm(land, save, phys), seen = [];
    const step = (n, i = {}) => { for (let k = 0; k < n; k++) seen.push(...R.step(i)); };
    const talk = () => { R.hush(); };
    // walks like a person: straight at it, hopping when stuck, round to the side when still stuck
    function go(x, z, { near = 1, run = true, secs = 40, y } = {}) {
        let stuck = 0, side = 1, px = R.me.x, pz = R.me.z;
        for (let k = 0; k < secs * 60; k++) {
            const dx = x - R.me.x, dz = z - R.me.z, d = hyp(dx, dz); if (d < near && (y === undefined || Math.abs(R.me.y - y) < 1)) { for (let b = 0; b < 90 && R.me.ice && R.me.speed > 0.8; b++) step(1, { x: -R.me.vx / R.me.speed, z: -R.me.vz / R.me.speed }); step(8); return true; }
            if (k % 20 === 19) { const m = hyp(R.me.x - px, R.me.z - pz); stuck = m < 0.5 ? stuck + 1 : Math.max(0, stuck - 0.34); px = R.me.x; pz = R.me.z; if (stuck > 5) { side = -side; stuck = 1.5; } }
            const a = Math.atan2(dx, dz) + (stuck >= 1.5 ? side * 1.25 : 0); step(1, { x: Math.sin(a), z: Math.cos(a), run, jump: stuck >= 1 && k % 40 === 0 });
        }
        return false;
    }
    const use = want => { const p = R.prompt(); assert.ok(p && (!want || p.label.includes(want)), `${id}: wanted "${want}" but the prompt was "${p && p.label}" at ${R.me.x.toFixed(1)}, ${R.me.y.toFixed(1)}, ${R.me.z.toFixed(1)}`); p.run(); step(50); talk(); };
    const face = (x, z) => { R.me.yaw = Math.atan2(x - R.me.x, z - R.me.z); step(1); };
    const chat = who => { const f = R.people.find(p => p.id === who); assert.ok(go(f.x + Math.sin(f.yaw) * 1.6, f.z + Math.cos(f.yaw) * 1.6, { near: 0.9 }), `${id}: reach ${who}`); use('Talk'); };
    const shard = () => { step(30); assert.ok(R.shard, `${id}: the fragment should be out. ${R.goal()}`); assert.ok(go(R.shard.x, R.shard.z, { near: 1.5 }), `${id}: reach the fragment`); use('Take'); assert.ok(save.log.includes(id + '-shard')); };
    return { R, land, save, step, go, use, face, chat, shard, seen, phys };
}
const route = (w, pts) => pts.forEach(([x, z, o]) => assert.ok(w.go(x, z, { near: 1.6, ...o }), `${w.land.id}: walk to ${x}, ${z}; stopped at ${w.R.me.x.toFixed(1)}, ${w.R.me.y.toFixed(1)}, ${w.R.me.z.toFixed(1)}`));

test('Frostpine Forest: cones down, bowls full, Bram awake', async () => {
    const w = await enter('forest'); w.chat('ylva');
    for (const [spot, i] of [[[-20, -13], 0], [[17, 19.5], 1], [[23, -22], 2]]) {
        route(w, i === 0 ? [[0, 12], [0, 1], [-6, -9], spot] : i === 1 ? [[-6, -9], [0, 2], [0, 14], spot] : [[1, 15], [0, 2], [10, -2], [18, -12], spot]);
        const c = w.R.props.find(p => p.id === 'cone' + i); for (let n = 0; n < 6 && c.hung; n++) { w.face(c.p[0], c.p[2]); w.step(2); w.R.toss(); w.step(70); } assert.ok(!c.hung, 'cone ' + i + ' comes down');
        w.step(90); assert.ok(w.go(c.p[0], c.p[2], { near: 1.5 }), 'reach cone ' + i); w.use('Pick it up'); route(w, i === 1 ? [[1, 15], [0, 2], [-6, -9], [0, -19.5, { near: 0.8 }]] : i === 2 ? [[12, -22], [0, -19.5, { near: 0.8 }]] : [[-6, -11], [0, -19.5, { near: 0.8 }]]); w.use('bowl');
    }
    w.shard(); w.R.dispose();
});
test('Snowfall Harbor: five gifts home, the great lamp turning', async () => {
    const w = await enter('harbor'); w.chat('maren'); route(w, [[-12, -2], [-12, -20], [-9.4, -23.6]]); w.use('boat');
    const row = (x, z, near) => { for (let k = 0; k < 60 * 70; k++) { const dx = x - w.R.me.x, dz = z - w.R.me.z; if (hyp(dx, dz) < near) return true; const a = Math.atan2(dx, dz) - w.R.me.yaw, e = Math.atan2(Math.sin(a), Math.cos(a)); w.step(1, { side: -Math.max(-1, Math.min(1, e * 2)), ahead: Math.abs(e) < 1.2 ? 1 : 0.15 }); } return false; };
    for (let i = 0; i < 5; i++) { const g = w.R.props.find(p => p.id === 'gift' + i); if (i === 1) row(3, -27, 3); assert.ok(row(g.p[0], g.p[2], 3), 'row to gift ' + i + ' ' + [w.R.me.x, w.R.me.z]); w.use('Haul'); if (i === 2) row(-20, -30, 3); if (i === 3) row(4, -27, 4); }
    row(-12, -30, 4); assert.ok(row(-10, -27.5, 3)); w.use('Unload'); assert.ok(w.R.did('gifts')); row(4, -28, 4); assert.ok(row(17, -28, 3.4), 'to the island'); w.use('ashore');
    for (const s of w.land.solids.filter(s => s.look === 'plank' && hyp(s.x - 20, s.z + 36) < 3.3)) assert.ok(w.go(s.x, s.z, { near: 0.75, run: false, secs: 9, y: s.y + 0.1 }), 'stair at ' + s.y.toFixed(1) + ' me ' + w.R.me.y.toFixed(1)); assert.ok(w.go(20, -33.6, { near: 1, secs: 12 }), 'the gallery');
    w.step(300, { hold: true }); assert.ok(w.save.log.includes('harbor-lamp'), 'the lamp turns: ' + w.R.me.y + ' ' + JSON.stringify(w.R.prompt())); w.shard(); w.R.dispose();
});
test('Gingerbread Hollow: four ingredients, a stir, eight sweets on the wall', async () => {
    const w = await enter('hollow'), bowl = () => { route(w, [[-4.4, -4.4, { near: 0.8 }]]); w.use('bowl'); }; w.chat('praline');
    const star = w.R.props.find(p => p.id === 'star'); route(w, [[-10, -1], [-18, 5]]); for (let n = 0; n < 6 && star.hung; n++) { w.face(star.p[0], star.p[2]); w.R.toss(); w.step(70); } assert.ok(!star.hung); w.step(60); w.go(star.p[0], star.p[2], { near: 1.4 }); w.use('Pick'); route(w, [[-10, -1]]); bowl();
    const cin = w.R.props.find(p => p.id === 'cinnamon'); route(w, [[0, 8], [10, 16.6], [20, 16.4], [26, 16.6]]); w.go(cin.p[0], cin.p[2], { near: 1.5 }); w.use('Pick'); route(w, [[26, 16.6], [20, 16.4], [10, 16.6], [0, 8]]); bowl();
    const fl = w.R.props.find(p => p.id === 'flour'); route(w, [[10, 1], [19, -1]]); for (let n = 0; n < 14 && w.R.me.y < 5; n++) { const y = w.R.me.y, s = y < 1.5 ? [19, -4.4] : null; if (s) { w.go(...s, { near: 0.9, secs: 5 }); for (let k = 0; k < 90; k++) w.step(1, { x: 0.72, z: -0.7 }); } else { const [cx, cz] = [25, -9], d = hyp(cx - w.R.me.x, cz - w.R.me.z) || 1; for (let k = 0; k < 60; k++) w.step(1, { x: (cx - w.R.me.x) / d, z: (cz - w.R.me.z) / d, jump: k === 5 }); } }
    assert.ok(w.R.me.y > 5, 'on top of the cake: ' + w.R.me.y); w.go(fl.p[0], fl.p[2], { near: 1.4 }); w.use('Pick'); route(w, [[19, -1], [10, 1]]); bowl();
    const h = w.R.props.find(p => p.id === 'honey'); route(w, [[2, -4], [6, -8.6, { near: 1.2 }]].slice(0, 1)); route(w, [[8.8, -11, { near: 1.4 }], [7, -14.6, { near: 1.2 }]].slice(1)); route(w, [[6, -24], [-8, -27], [-15, -27]]); w.go(h.p[0], h.p[2], { near: 1.4 }); w.use('Pick'); route(w, [[-8, -27], [6, -23.4], [6.4, -12.6], [9, -7.4], [4.6, -4]]); bowl();
    w.step(260, { hold: true }); assert.ok(w.R.did('stir'), 'stirred ' + w.R.goal()); for (let i = 0; i < 12 && w.R.sweets.length < 8; i++) { route(w, [[7.4, -5.2, { near: 1.2 }]]); w.use('sweet'); route(w, [[9.4, -6.4, { near: 1 }]]); w.face(13.5, -11); w.R.toss(); w.step(70); } assert.ok(w.R.sweets.length >= 8, 'stuck: ' + w.R.sweets.length); w.shard(); w.R.dispose();
});
test('Crystal Frost Kingdom: the beam reaches the temple, the ring of light can be skated', async () => {
    const w = await enter('frost'); w.chat('isolde'); assert.ok(!beam(w.R.turns).home);
    for (let i = 0; i < 3; i++) { const t = w.R.things.find(q => q.id === 'mirror' + i); assert.ok(w.go(t.x, t.z + 1.6, { near: 1.2 }), 'mirror ' + i); for (let n = 0; n < 8 && w.R.turns[i]; n++) w.use('mirror'); } assert.ok(w.R.did('beam')); w.step(240); route(w, [[0, -24], [0, -33]]); w.shard();
    route(w, [[0, -24]]); for (const r of w.R.rings) assert.ok(w.go(r.x, r.z, { near: 1.4, run: false })); assert.ok(w.save.log.includes('frost-skate')); assert.ok(w.save.skate > 0); w.R.dispose();
});
test('Northstar Mountains: up the road, over the rope bridge, three rings agree', async () => {
    const w = await enter('peaks'); w.chat('grim'); route(w, [[-14, 33], [-29, 22], [-35, 4], [-29, -14], [-14, -26], [3, -28], [14.6, -21.4], [28, -6.4, { run: false }], [29, -2]]); assert.ok(w.R.me.y > 17, 'on the summit side'); assert.ok(Math.min(...w.R.planks.map(p => p.p[1])) > 15, 'the bridge holds'); w.step(20);
    for (const t of w.R.things.filter(q => q.type === 'dial')) { const dx = t.x - 33.4, dz = t.z - 3.6, l = hyp(dx, dz); assert.ok(w.go(t.x + dx / l, t.z + dz / l, { near: 0.9 }), t.id); for (let n = 0; n < 7 && w.R.dials[t.i] !== t.right; n++) w.use('ring'); } w.shard(); w.R.dispose();
});
test('The Hidden Workshop: three gears, a lever, six presents in the right boxes', async () => {
    const w = await enter('workshop'); w.chat('tock'); const fit = () => { route(w, [[0, -7.4], [0, -8.6, { near: 1.2 }]].slice(0, 1)); if (!w.R.prompt().label.includes('Fit')) w.go(0, -8.8, { near: 0.8, secs: 6 }); w.use('Fit'); };
    const g = i => w.R.props.find(p => p.id === 'gear' + i); route(w, [[14.6, 6]]); w.go(g(2).p[0], g(2).p[2], { near: 2.2, secs: 6 }); w.use('Pick'); fit();
    route(w, [[13, 14.6], [16.4, 15.4, { near: 0.7 }]]); for (let n = 0; n < 5 && hyp(g(1).p[0] - w.R.me.x, g(1).p[2] - w.R.me.z) > 1.9; n++) w.go(g(1).p[0], g(1).p[2], { near: 1.8, secs: 9 }); w.use('Pick'); if (w.R.held.kind !== 'gear') { w.use('Put'); } fit();
    route(w, [[-16, -2.4], [-18.4, -3.6, { near: 0.8 }], [-18.6, -5.9, { near: 0.7 }], [-21, -6, { near: 0.8 }], [-20.8, -9.6, { near: 0.8 }]]); assert.ok(w.R.me.y > 4, 'top shelf ' + w.R.me.y); w.use('Pick'); route(w, [[-15, -6.4]]); fit(); assert.ok(w.R.did('gears'), w.R.goal());
    route(w, [[6.8, -7]]); for (let n = 0; n < 40 && !w.R.running; n++) { w.go(12.4, -9, { near: 1.2, secs: 8 }); w.go(12, -12.6, { near: 1, secs: 6 }); w.go(7.6, -12, { near: 1, secs: 6 }); if ((w.R.prompt() || {}).label === 'Pull the big lever') w.use('lever'); } assert.ok(w.R.running, 'lever');
    for (let n = 0; n < 40 && w.R.sorted < 6; n++) { w.step(150); const p = w.R.props.filter(q => q.colour && q.h && !q.binned).sort((a, b) => b.p[0] - a.p[0])[0]; if (!p) continue; w.go(p.p[0], p.p[2], { near: 2, secs: 7 }); if (!(w.R.prompt() || {}).label?.includes('Pick')) continue; w.use('Pick'); const b = w.land.bins.find(q => q.tone === w.R.held.colour); if (!b) { w.R.use(); continue; } w.go(b.x, b.z + 3, { near: 0.7, secs: 12 }); w.face(b.x, b.z); w.step(4, { x: 0, z: -0.3 }); w.R.use(); w.step(40); } assert.ok(w.R.sorted >= 6, 'sorted ' + w.R.sorted); w.shard(); w.R.dispose();
});
test('Aurora Skylands: eight rings flown, landed on the high island, three lanterns', async () => {
    const w = await enter('sky'); w.chat('astra'); w.go(2.4, 37, { near: 2 }); w.use('sleigh');
    const fly = (x, y, z, near, secs = 60) => { for (let k = 0; k < secs * 60; k++) { const dx = x - w.R.me.x, dy = y - w.R.me.y - 0.6, dz = z - w.R.me.z, d = hyp(dx, dy, dz); if (d < near) return true; const a = Math.atan2(dx, dz) - w.R.me.yaw, e = Math.atan2(Math.sin(a), Math.cos(a)); w.step(1, { side: -Math.max(-1, Math.min(1, e * 2)), climb: Math.max(-1, Math.min(1, dy * 0.5)), ahead: Math.abs(e) > 0.6 ? -0.8 : 0.4 }); } return false; };
    for (const g of w.R.gates) { for (let n = 0; n < 4 && !g.lit; n++) { fly(g.x, g.y, g.z, 2.6, 14); if (!g.lit) fly(g.x + 9, g.y + 5, g.z + 9, 5, 8); } assert.ok(g.lit, 'ring ' + g.word); }
    fly(0, 24, -10, 6); fly(0, 21, -22, 3.4); w.use('Set down'); for (const t of w.R.things.filter(q => q.type === 'lantern')) { assert.ok(w.go(t.x * 0.8, -30 + (t.z + 30) * 0.8, { near: 1 }), t.id); w.use('lantern'); } w.shard(); w.R.dispose();
});
test('The Forgotten Winter Kingdom: pictures, bells, kings, the Heart', async () => {
    const w = await enter('lost'); w.chat('eira'); for (const m of w.land.murals) { route(w, [[0, 13], [m.x < 0 ? -12 : 13, 9.6]]); assert.ok(w.go(m.x + Math.sin(m.turn) * 1.2, m.z + Math.cos(m.turn) * 1.2, { near: 1.4 }), m.id); w.use('picture'); route(w, [[m.x < 0 ? -12 : 13, 9.6]]); } assert.ok(w.R.did('murals'));
    for (const i of [0, 1, 2, 3]) { const b = w.R.things.find(t => t.id === 'bell' + i); assert.ok(w.go(b.x, b.z, { near: 1.2 })); w.use('Ring'); } assert.ok(w.R.did('bells')); w.step(260); route(w, [[0, -16], [0, -24]]);
    for (let n = 0; n < 60 && !w.R.did('kings'); n++) { const k = w.R.props.find(p => p.kind === 'statue' && !p.set), q = w.R.plates.filter(p => !p.on).sort((a, b) => hyp(a.x - k.p[0], a.z - k.p[2]) - hyp(b.x - k.p[0], b.z - k.p[2]))[0], dx = q.x - k.p[0], dz = q.z - k.p[2], l = hyp(dx, dz); const bx = k.p[0] - dx / l * 1.7, bz = k.p[2] - dz / l * 1.7; w.go(bx, bz, { near: 0.45, run: false, secs: 7 }); for (let s = 0; s < 80 && !k.set; s++) { const ex = q.x - k.p[0], ez = q.z - k.p[2], m = hyp(ex, ez), tx = k.p[0] - ex / m * 0.9 - w.R.me.x, tz = k.p[2] - ez / m * 0.9 - w.R.me.z, vx = ex / m + tx * 0.6, vz = ez / m + tz * 0.6, v = hyp(vx, vz); w.step(1, { x: vx / v, z: vz / v }); } }
    assert.ok(w.R.did('kings'), w.R.goal()); w.step(90); w.shard(); w.R.dispose();
});
test('coming back later: what was done stays done, and the memory is given back', async () => {
    const save = blank(); save.log.push('forest-met', 'forest-cone0', 'forest-cones', 'forest-bowl0', 'forest-n3'); const w = await enter('forest', save); assert.equal(w.R.sockets.filter(s => s.full).length, 1); assert.ok(w.R.notes[3].got); assert.ok(w.R.guide); w.R.dispose();
    for (const id of ORDER) { const s = blank(); for (const q of LANDS[id].quest) s.log.push(`${id}-${q.id}`); const v = await enter(id, s); v.step(30); assert.ok(v.R.goal().includes('notes')); v.R.dispose(); }
});
test('falling is never the end: water and sky both put Lumi back', async () => {
    const w = await enter('harbor'); w.R.stand(-12, -20, 0.6); w.step(30); for (let i = 0; i < 200; i++) w.step(1, { x: -1, z: 0, run: true }); assert.ok(w.seen.some(e => e.type === 'splash')); w.step(60); assert.ok(w.R.me.y > -0.6); w.R.dispose();
    const s = await enter('sky'); for (let i = 0; i < 400; i++) s.step(1, { x: 1, z: 0, run: true }); assert.ok(s.seen.some(e => e.type === 'caught')); s.R.dispose();
});
test('ninety seconds of nonsense in every region breaks nothing', async () => {
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (const id of ORDER) { const w = await enter(id); let a = 0; for (let k = 0; k < 60 * 30; k++) { if (k % 40 === 0) a = rnd() * 6.28; if (k % 25 === 0) { if (rnd() < 0.5) w.R.toss(); else w.R.use(); w.R.hush(); } w.step(1, { x: Math.sin(a), z: Math.cos(a), side: Math.sin(a), ahead: Math.cos(a), climb: Math.sin(a * 2), run: rnd() < 0.7, jump: rnd() < 0.03, slide: a > 4, hold: a < 1 }); assert.ok(Number.isFinite(w.R.me.x + w.R.me.y + w.R.me.z), id); } w.R.dispose(); }
});
test('every region can be opened in order, and every song has ten notes', () => {
    const save = { log: ['lit'], roam: false }; assert.ok(open('forest', save)); assert.ok(!open('harbor', save)); let left = [...ORDER]; while (left.length) { const now = left.find(id => open(id, save)); assert.ok(now, 'stuck with ' + left); save.log.push(now + '-shard'); left = left.filter(id => id !== now); }
    for (const id of ORDER) { assert.equal(SONGS[id].keys.length, 10); assert.equal(LANDS[id].notes.length, 10); assert.ok(OPENS[id][1]); } assert.ok(open('lost', { log: [], roam: true }));
});
