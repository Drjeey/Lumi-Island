// One region, being played: Lumi on Jolt, what can be picked up, thrown, turned, rung, rowed and flown, and the quest.
// No drawing. Every step returns what happened as events; main.js and view.js turn those into pictures and sound.
import { TICK, GRAVITY, TALL } from './phys.js';
import { beam, LIGHT } from './lands.js';
const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (v, to, d) => v + clamp(to - v, -d, d), turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const WALK = 4.3, RUN = 7.4, LEAP = 7.6;
// size, weight and feel of everything that moves by itself
export const KINDS = {
    cone: { shape: 'ball', r: 0.42, mass: 5, bounce: 0.35, carry: 1 }, snowball: { shape: 'ball', mass: 14, damp: 0.25, rub: 0.9 }, crate: { shape: 'box', w: 1, h: 1, d: 1, mass: 14, carry: 1 }, barrel: { shape: 'post', r: 0.45, h: 1.1, mass: 16 },
    gift: { shape: 'box', w: 1.1, h: 0.9, d: 1.1, mass: 10, carry: 1 }, present: { shape: 'box', w: 0.8, h: 0.7, d: 0.8, mass: 5, carry: 1, bounce: 0.15 }, floe: { shape: 'post', r: 1.5, h: 0.4, mass: 160, float: true, damp: 0.6 },
    flour: { shape: 'pill', r: 0.42, h: 1, mass: 9, carry: 1, damp: 0.5 }, honey: { shape: 'post', r: 0.4, h: 0.8, mass: 7, carry: 1 }, cinnamon: { shape: 'post', r: 0.22, h: 1.2, mass: 4, carry: 1 }, sugarstar: { shape: 'post', r: 0.45, h: 0.24, mass: 4, carry: 1, bounce: 0.3 },
    sugar: { shape: 'box', w: 1.04, h: 1.04, d: 1.04, mass: 4 }, sweet: { shape: 'ball', r: 0.26, mass: 1.6, carry: 1, bounce: 0.3, fast: true }, stone: { shape: 'post', r: 0.52, h: 0.4, mass: 18, rub: 0.02, damp: 0.02 }, iceblock: { shape: 'box', w: 1.3, h: 1.1, d: 1.3, mass: 22, rub: 0.02, damp: 0.03 },
    gear: { shape: 'post', r: 0.62, h: 0.24, mass: 7, carry: 1 }, ball: { shape: 'ball', r: 0.5, mass: 1.6, bounce: 0.8, damp: 0.15 }, statue: { shape: 'post', r: 0.72, h: 2.4, mass: 26, rub: 0.12, damp: 2.4, upright: true }, ball0: { shape: 'ball', r: 0.17, mass: 1.4, fast: true },
};

export function createRealm(land, save, phys, { calm = false } = {}) {
    const out = [], say = (type, o = {}) => out.push({ type, ...o }), has = w => save.log.includes(w), gy = land.ground, at = (x, z, y) => (y === undefined ? gy(x, z) : y);
    const add = w => { if (w && !has(w)) { save.log.push(w); return true; } return false; };
    const me = { x: land.arrive.x, y: 0, z: land.arrive.z, yaw: land.arrive.yaw, vx: 0, vy: 0, vz: 0, speed: 0, act: null, t: 0, until: 0, air: false, ice: false, slide: false, still: 0, steps: 0, fell: 0 };
    let time = 0, talking = null, jumped = 0, rolling = 1, spill = 0, boosted = 0, sea = false;
    const R = { land, save, me, has, did: q => has(`${land.id}-${q}`), props: [], sockets: (land.sockets || []).map(s => ({ ...s, y: at(s.x, s.z, s.y), full: has(s.word) })), things: [], held: null, ride: null, turns: LIGHT.mirrors.map(m => (has('frost-beam') ? 0 : m[2])), dials: has('peaks-dials') ? [2, 5, 3] : [0, 1, 0], sorted: has('workshop-sort') ? 6 : 0, rung: has('lost-bells') ? [0, 1, 2, 3] : [], sweets: save.sweets, balls: [], rafts: [], planks: [], critters: [], gateY: 0, running: has('workshop-lever'), skate: null, notes: land.notes.map((n, i) => ({ x: n[0], z: n[1], y: at(n[0], n[1], n[2]) + (n[2] === undefined ? 1 : 0.35), i, got: has(`${land.id}-n${i}`) })), guide: null, shard: null, time: 0 };

    // --- what is solid ---
    for (const s of land.solids) if (!s.ghost) phys.add({ ...s, q: s.q || (s.roll ? [0, 0, Math.sin(s.roll / 2), Math.cos(s.roll / 2)] : undefined), rub: s.look === 'icewall' ? 0.05 : 0.6 });
    for (const p of land.pines) phys.add({ shape: 'post', x: p.x, y: gy(p.x, p.z) + 2, z: p.z, r: 0.34 * p.s, h: 5 });
    for (const p of land.canes || []) phys.add({ shape: 'post', x: p.x, y: gy(p.x, p.z) + 2, z: p.z, r: 0.3 * p.s, h: 5 });
    for (const [x, z] of land.lamps || []) phys.add({ shape: 'post', x, y: gy(x, z) + 1.5, z, r: 0.2, h: 3.4 });
    for (const h of land.houses || []) phys.add({ shape: 'box', x: h.x, y: gy(h.x, h.z) + 3, z: h.z, w: h.w + 0.3, h: 7, d: h.d + 0.3, yaw: h.turn });
    const folk = land.people.map(p => { const y = at(p.x, p.z, p.y); phys.add({ shape: 'pill', x: p.x, y: y + 0.85, z: p.z, r: 0.42, h: 1.7 }); return { ...p, y, home: p.yaw, speed: 0, act: 'look', wave: 0, t: p.x }; });
    R.people = folk;
    const gate = land.gate ? { ...land.gate, body: phys.add({ shape: 'box', x: land.gate.x, y: land.gate.y, z: land.gate.z, w: land.gate.w, h: land.gate.h, d: land.gate.d, motion: 'moved' }) } : null;
    for (const r of land.rafts || []) { const p = r.at(0); R.rafts.push({ ...r, body: phys.add({ shape: 'box', x: p.x, y: r.y, z: p.z, w: r.w, h: r.h, d: r.d, motion: 'moved' }) }); }
    if (land.bridge) {
        const { from: a, to: b, n, wide } = land.bridge, len = hyp(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), d = len / n, sx = Math.cos(yaw) * wide / 2, sz = -Math.sin(yaw) * wide / 2; let last = null; const P = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
        for (let i = 0; i <= n; i++) { const [x, y, z] = P((i + 0.0) / n), end = i === 0 || i === n, h = phys.add({ shape: 'box', x, y, z, w: wide, h: 0.16, d: d * 0.93, yaw, motion: end ? 'still' : 'free', mass: 22, damp: 0.7, rub: 0.8 }); if (last) { const [jx, jy, jz] = P((i - 0.5) / n); for (const s of [-1, 1]) phys.pin(last, h, jx + sx * s, jy, jz + sz * s); } last = h; R.planks.push(h); }
    }

    // --- what moves ---
    function prop(o) {
        const K = KINDS[o.kind], k = { ...K, r: o.r || K.r }, half = k.shape === 'ball' ? k.r : k.h / 2, p = { ...o, k, half, done: o.word ? has(o.word) : false, life: 0, home: [o.x, o.y === undefined ? gy(o.x, o.z) + half + 0.03 : o.y, o.z] };
        if (p.kind === 'snowball') k.mass = 16 * p.r ** 2; p.spec = { ...k, motion: 'free' }; p.p = p.home.slice(); p.q = [0, 0, 0, 1];
        // what has already been done stays done: a cone already knocked down lies under its tree
        const sock = o.word && R.sockets.find(s => s.takes === o.kind && s.full && !s.by); if (sock && (o.hung ? p.done : true)) { sock.by = p; p.gone = true; p.done = true; }
        else if (o.haul && p.done) p.gone = true; else { if (p.done && o.hung) { p.hung = false; p.home[1] = gy(o.x, o.z) + half + 0.05; } body(p, ...p.home); if (p.hung) p.h.free(false); }
        R.props.push(p); return p;
    }
    function body(p, x, y, z, v) { p.h = phys.add({ ...p.spec, x, y, z }); if (v) p.h.fling(...v); p.p = p.h.p; p.q = p.h.q; }
    for (const o of land.props || []) prop(o);
    R.things = [...(land.things || []), ...(land.murals || []), ...(land.bells || [])].map(t => ({ ...t, y: at(t.x, t.z, t.y), lit: has(t.word), k: has(t.word) ? 1 : 0 }));
    if (!land.indoors) R.things.push({ id: 'signpost', type: 'door', to: 'map', label: 'Open the map', x: land.arrive.x + 3.5, z: land.arrive.z + 1.4, y: gy(land.arrive.x + 3.5, land.arrive.z + 1.4), r: 1.9 });
    R.gates = (land.gates || []).map(g => ({ ...g, lit: has(g.word) })); R.plates = (land.plates || []).map(p => ({ ...p, on: has('lost-kings') })); R.rings = (land.rings || []).map(r => ({ ...r }));
    if (land.boat) R.boat = { ...land.boat, y: land.water.y }; if (land.fly) R.fly = { ...land.fly, y: gy(land.fly.x, land.fly.z) };
    for (const c of land.critters) for (let i = 0; i < c.n; i++) { const a = i * 2.4 + c.x, d = c.r * (0.3 + 0.7 * ((i * 0.618) % 1)), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; R.critters.push({ kind: c.kind, i, area: c, x, z, y: gy(x, z), yaw: a, t: i * 1.7, speed: 0, act: 'idle', tx: x, tz: z, hide: 0 }); }

    let last = { x: me.x, y: gy(me.x, me.z), z: me.z }, lastT = 0;
    function stand(x, z, y, yaw) { phys.put(x, at(x, z, y), z); me.x = x; me.z = z; me.y = at(x, z, y); if (yaw !== undefined) me.yaw = yaw; me.vx = me.vy = me.vz = 0; last = { x, y: me.y, z }; }
    stand(land.arrive.x, land.arrive.z, undefined, land.arrive.yaw); phys.ready();

    // --- the quest ---
    const step = () => land.quest.find(q => !R.did(q.id)) || null;
    function progress() {
        // what is finished counts, in whatever order it was done
        let top = -1; land.quest.forEach((q, i) => { if (q.id !== 'shard' && (R.did(q.id) || (q.done && q.done(R)))) top = i; });
        for (let i = 0; i <= top; i++) { const q = land.quest[i]; if ((i === top || (q.id === 'met' || (q.done && q.done(R)))) && add(`${land.id}-${q.id}`)) say('quest', { id: q.id }); }
        const s = step(); if (s && s.id === 'shard' && !R.shard) { R.shard = { x: land.shard.x, z: land.shard.z, y: land.shard.heart || land.shard.y > 6 ? land.shard.y : gy(land.shard.x, land.shard.z) + land.shard.y, heart: !!land.shard.heart, t: 0 }; say('shard-here', R.shard); }
        let g = s ? (typeof s.at === 'function' ? s.at(R) : { x: s.at[0], z: s.at[1] }) : null; if (g && g.p) g = { x: g.p[0], y: g.p[1], z: g.p[2] }; R.guide = g && Number.isFinite(g.x) ? { x: g.x, y: g.y === undefined ? gy(g.x, g.z) : g.y, z: g.z } : null; if (!s) { const p = R.things.find(t => t.to === 'map') || R.things.find(t => t.type === 'door'); R.guide = p ? { x: p.x, y: p.y, z: p.z } : null; }   // finished here: the way on
    }
    R.goal = () => { const s = step(); return s ? s.goal + (s.n ? `  ${s.n(R)} of ${s.of}` : '') : R.did('song') ? 'All done here. The signpost opens the map.' : `The signpost opens the map. ${R.notes.filter(n => n.got).length} of 10 song notes found here.`; };

    // --- hands ---
    const front = d => [me.x + Math.sin(me.yaw) * d, me.z + Math.cos(me.yaw) * d];
    function grab(p) { if (p.h) p.h.remove(); p.h = null; p.hung = false; R.held = p; me.act = null; say('grab', { kind: p.kind }); if (p.word && p.kind !== 'cone' && add(p.word)) p.done = false; }
    function drop(v) { const p = R.held; if (!p) return; R.held = null; const [x, z] = front(0.9 + p.half), y = me.y + (v ? 1.25 : 0.85) + p.half * 0.3; body(p, x, y, z, v || [me.vx * 0.5, 0.5, me.vz * 0.5]); p.life = 0; say(v ? 'throw' : 'drop', { kind: p.kind, x, y, z }); }
    function set(s, p) { if (p === R.held) R.held = null; if (p.h) p.h.remove(); p.h = null; p.gone = true; p.done = true; s.full = true; s.by = p; add(s.word); say('set', { x: s.x, y: s.y, z: s.z, kind: p.kind, n: R.sockets.filter(q => q.full).length }); }
    function start(act, seconds) { me.act = act; me.t = 0; me.until = seconds; }
    R.toss = () => {
        if (talking || R.ride || (me.act && me.act !== 'sit')) return; if (R.held) { const v = R.held.k.mass > 9 ? 6.5 : 9.5; drop([Math.sin(me.yaw) * v + me.vx * 0.4, 4.6, Math.cos(me.yaw) * v + me.vz * 0.4]); start('throw', 0.32); return; }
        const [x, z] = front(0.95); if (R.balls.length > 9) end(R.balls[0]); const lift = R.aim ? R.aim.y : 3.4, dx = R.aim ? R.aim.x : Math.sin(me.yaw) * 15, dz = R.aim ? R.aim.z : Math.cos(me.yaw) * 15;
        const b = phys.add({ ...KINDS.ball0, motion: 'free', x, y: me.y + 1.35, z }); b.fling(dx, lift, dz); R.balls.push({ h: b, p: b.p, life: 3, v: [dx, lift, dz] }); start('throw', 0.32); say('throw');
    };
    // a snowball leaves towards what Lumi looks at, high or low, so hitting something is easy
    function aimAt() {
        let best = null, score = 0.8; const try_ = (x, y, z) => { const dx = x - me.x, dz = z - me.z, d = hyp(dx, dz); if (d < 1.5 || d > 21) return; const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - me.yaw), Math.cos(Math.atan2(dx, dz) - me.yaw))) + d * 0.012; if (off < score) { score = off; best = [x, y, z, d]; } };
        for (const p of R.props) if (p.hung) try_(p.p[0], p.p[1], p.p[2]); for (const t of R.things) if (t.type === 'bell' && !R.did('bells')) try_(t.x, t.y + 2.3, t.z);
        if (!best) { R.aim = null; return; } const v = 16, t = best[3] / v, y0 = me.y + 1.35; R.aim = { x: (best[0] - me.x) / best[3] * v, z: (best[2] - me.z) / best[3] * v, y: (best[1] - y0) / t + GRAVITY * t * 0.5, at: best };
    }
    function end(b, splat) { R.balls.splice(R.balls.indexOf(b), 1); if (splat) say('splat', { x: b.p[0], y: b.p[1], z: b.p[2] }); b.h.remove(); }

    function hit(x, y, z) {     // what a snowball does besides pushing
        for (const p of R.props) if (p.hung && hyp(p.p[0] - x, p.p[1] - y, p.p[2] - z) < 1.05) { p.hung = false; p.h.free(true); p.h.fling((x - me.x) * 0.1, 1.5, (z - me.z) * 0.1); add(p.word); if (p.kind === 'cone') p.done = true; say('knock', { x, y, z, kind: p.kind }); return true; }
        for (const t of R.things) if (t.type === 'bell' && hyp(t.x - x, t.y + 2.2 - y, t.z - z) < 1.3) { ring(t); return true; }
        for (const f of folk) if (hyp(f.x - x, f.y + 1.1 - y, f.z - z) < 0.95) { f.wave = 1.6; say('giggle', { x, y, z }); return true; }
        return false;
    }
    function ring(t) {
        t.swing = 1; say('bell-ring', { x: t.x, y: t.y + 2.2, z: t.z, key: t.key }); if (!R.did('murals') || has('lost-bells')) return;
        if (land.order[R.rung.length] === t.i) { R.rung.push(t.i); if (R.rung.length === 4) { add('lost-bells'); say('solved'); } } else if (R.rung.length) { R.rung = t.i === 0 ? [0] : []; say('wrong'); }
    }
    function talk(f) { let r = land.talk[f.id](R); if (Array.isArray(r)) r = { lines: r }; if (R.did('shard') && f === folk[0]) r = { lines: r.word ? ['The light looks well on you. Come back whenever you like.'] : r.lines }; const m = (f.said || 0) % Math.max(1, r.lines.length); talking = f; f.act = 'talk'; me.yaw = Math.atan2(f.x - me.x, f.z - me.z); f.yaw = Math.atan2(me.x - f.x, me.z - f.z); say('talk', { who: f, lines: r.word && !has(r.word) || r.lines.length > 2 ? r.lines : [r.lines[m]] }); f.said = (f.said || 0) + 1; if (r.word) add(r.word); }
    R.hush = () => { if (talking) { talking.act = 'look'; talking = null; } };

    // --- what E would do now ---
    const flat = (x, z) => hyp(x - me.x, z - me.z);
    function offers() {
        if (talking || (me.act && !['sit', 'work', 'ride'].includes(me.act))) return null; const list = [], offer = (d, r, label, run, hold) => { if (d < r) list.push({ d: d / r, label, run, hold }); };
        if (R.ride) {
            if (R.ride.kind === 'boat') {
                const g = R.props.find(p => p.haul && !p.gone && !p.aboard && hyp(p.p[0] - me.x, p.p[2] - me.z) < 3.4); if (g) return { label: 'Haul the gift aboard', run: () => { g.h.remove(); g.h = null; g.aboard = true; say('haul', { x: g.p[0], y: 0, z: g.p[2] }); } };
                const u = R.things.find(t => t.type === 'unload'), aboard = R.props.filter(p => p.aboard); if (aboard.length && flat(u.x, u.z) < u.r) return { label: `Unload ${aboard.length === 1 ? 'the gift' : aboard.length + ' gifts'}`, run: () => { aboard.forEach(p => { p.aboard = false; p.gone = p.done = true; add(p.word); }); say('unload', { n: aboard.length, x: u.x, y: 0.8, z: u.z }); } };
                const d = R.boat.docks.map(p => [hyp(p[0] - me.x, p[2] - me.z), p]).sort((a, b) => a[0] - b[0])[0]; return d[0] < 6.6 ? { label: 'Step ashore', run: () => { Object.assign(R.boat, { x: me.x, z: me.z, yaw: me.yaw }); R.ride = null; me.act = null; stand(d[1][0], d[1][2], d[1][1]); say('ashore'); } } : null;
            }
            const i = land.isles.map(q => [hyp(q.x - me.x, q.z - me.z) - q.r, q]).sort((a, b) => a[0] - b[0])[0]; if (i[0] > 3.5 || Math.abs(me.y - i[1].y - 2) > 6.5) return null; if (i[1].i === 9 && !R.did('gates')) return { label: 'The clouds hold you back. Light every ring first', run() { say('wrong'); } };
            return { label: 'Set down here', run: () => { const q = i[1], dx = me.x - q.x, dz = me.z - q.z, l = hyp(dx, dz) || 1, m = Math.min(l, q.r - 2.4); R.fly = { x: q.x + dx / l * m, z: q.z + dz / l * m, y: q.y, yaw: me.yaw }; R.ride = null; me.act = null; let sx = q.x + dx / l * (m - 2.2), sz = q.z + dz / l * (m - 2.2); if (l < 2.4) { sx = q.x; sz = q.z + 2.4; } if (q.i === 9) { sx = q.x; sz = q.z + 4.4; R.fly.x = -3.8; R.fly.z = q.z + 6.6; } stand(sx, sz, q.y); say('ashore'); } };
        }
        if (R.held) {
            for (const s of R.sockets) if (!s.full && s.takes === R.held.kind && Math.abs(s.y - me.y) < 3.2) offer(flat(s.x, s.z), s.reach || 3.7, s.label, () => { set(s, R.held); start('reach', 0.7); });
            if (R.held.colour) for (const b of land.bins) offer(flat(b.x, b.z), 4, `Drop it in the ${b.tone} box`, () => { const [x, z] = front(0.9 + R.held.half), t = 0.7, y0 = me.y + 1.25 + R.held.half * 0.3; drop([(b.x - x) / t, (0.5 - y0) / t + GRAVITY * t / 2, (b.z - z) / t]); });
            return list.sort((a, b) => a.d - b.d)[0] || { label: 'Put it down', run: () => drop(), weak: true };
        }
        if (R.shard) offer(hyp(R.shard.x - me.x, (R.shard.y - me.y - 1) * 0.6, R.shard.z - me.z) * 0.5, 1.4, R.shard.heart ? 'Take the Winterlight Heart' : 'Take the Star Fragment', () => { add(`${land.id}-shard`); const s = R.shard; R.shard = null; start('hold', 3.4); say('shard', { x: s.x, y: s.y, z: s.z, heart: s.heart }); });
        for (const f of folk) if (Math.abs(f.y - me.y) < 1.6) offer(flat(f.x, f.z), 2.6, `Talk to ${f.name}`, () => talk(f));
        for (const p of R.props) if (p.k.carry && p.h && !p.hung && !p.set && !p.binned && Math.abs(p.p[1] - me.y - 0.6) < 1.5) offer(flat(p.p[0], p.p[2]) * (p.word ? 0.55 : 1), (1.9 + p.half * 0.5) * (p.word ? 0.6 : 1), 'Pick it up', () => grab(p));
        for (const t of R.things) {
            if (Math.abs(t.y - me.y) > 2.4) continue; const d = flat(t.x, t.z), L = t.label;
            if (t.type === 'mirror' && !R.did('beam')) offer(d, t.r, L, () => { R.turns[t.i] = (R.turns[t.i] + 1) % 8; start('reach', 0.35); say('turn', { x: t.x, y: 1.4, z: t.z }); if (beam(R.turns).home) { add('frost-beam'); say('solved'); } });
            if (t.type === 'dial' && !has('peaks-dials')) offer(d, t.r, L, () => { R.dials[t.i] = (R.dials[t.i] + 1) % 6; start('reach', 0.35); const ok = R.dials[t.i] === t.right; say(ok ? 'chime' : 'turn', { x: t.x, y: t.y + 1.4, z: t.z, n: t.i }); if (land.things.every(q => q.type !== 'dial' || R.dials[q.i] === q.right)) { add('peaks-dials'); say('solved'); } });
            if ((t.type === 'lever' && R.did('gears')) || (t.type === 'lantern') || t.type === 'chest') { if (!t.lit) offer(d, t.r, L, () => { t.lit = true; add(t.word); start('reach', 0.6); if (t.type === 'lever') R.running = true; say(t.type, { x: t.x, y: t.y + 1.4, z: t.z }); }); }
            if ((t.type === 'crank' && R.did('gifts') || t.type === 'stir' && R.did('mix')) && !t.lit) offer(d, t.r, t.type === 'stir' ? 'Stir (hold)' : `${L} (hold)`, () => { t.k = Math.min(1, t.k + 0.06); }, t);
            if (t.type === 'mural') offer(d, t.r, L, () => { add(t.word); start('look', 1.4); say('mural', { name: t.name, text: t.text, x: t.x, y: 1.6, z: t.z }); });
            if (t.type === 'bell') offer(d, t.r, L, () => { start('reach', 0.4); ring(t); });
            if (t.type === 'sweets' && R.did('stir')) offer(d, t.r, L, () => { const p = prop({ kind: 'sweet', tone: Math.floor(Math.random() * 6), x: t.x, z: t.z, y: me.y + 1.6 }); grab(p); });
            if (t.type === 'wrap') offer(d, t.r, L, () => say('wrap')); if (t.type === 'door') offer(d, t.r, L, () => say('door', { to: t.to }));
        }
        if (R.boat) offer(flat(R.boat.x, R.boat.z), 5, 'Climb into the boat', () => { R.ride = { kind: 'boat', speed: 0, steer: 0, k: 0 }; phys.put(R.boat.x, land.water.y - 0.1, R.boat.z); me.yaw = R.boat.yaw; me.act = 'ride'; me.vx = me.vz = me.vy = 0; say('aboard'); });
        if (R.fly) offer(flat(R.fly.x, R.fly.z), 2.9, 'Climb into the sleigh', () => { R.ride = { kind: 'fly', speed: 3, steer: 0, climb: 0, k: 0 }; phys.put(R.fly.x, R.fly.y + 1.6, R.fly.z); me.yaw = R.fly.yaw; me.act = 'ride'; say('aboard', { fly: true }); });
        return list.sort((a, b) => a.d - b.d)[0] || null;
    }
    R.prompt = offers; R.use = () => { const o = offers(); if (o) o.run(); return !!o; };

    // --- one sixtieth of a second ---
    function walk(i) {
        const g = phys.me, busy = me.act && !['sit', 'throw', 'work'].includes(me.act) || talking, ix = busy ? 0 : i.x, iz = busy ? 0 : i.z, push = Math.min(1, hyp(ix, iz)); if (me.act === 'sit' && (push > 0.1 || i.jump)) me.act = null;
        me.ice = g.ground && !!land.iceAt && land.iceAt(me.x, me.z) && me.y < (land.iceY || 0) + 0.25; let { vx, vy, vz } = me;
        const wantSlide = i.slide && !R.held && !busy; me.slide = wantSlide && (me.slide || me.speed > 1.5 || g.ny < 0.985); const top = (i.run ? RUN : WALK) * (R.held ? 0.78 : 1) * (me.ice && i.run ? 1.35 : 1), wx = ix * top, wz = iz * top;
        if (g.ground || g.steep) {
            if (me.slide) { const f = me.ice ? 0.06 : 0.32; vx += (g.nx * GRAVITY * 0.95 - vx * f + ix * 5) * TICK; vz += (g.nz * GRAVITY * 0.95 - vz * f + iz * 5) * TICK; const v = hyp(vx, vz); if (v > 19) { vx *= 19 / v; vz *= 19 / v; } }
            else { const k = 1 - Math.exp(-TICK * (me.ice ? (push ? (wx * vx + wz * vz < 0 ? 4 : 1.5) : me.speed < 1.6 ? 3 : 0.6) : push ? 12 : 15)); vx += (wx - vx) * k; vz += (wz - vz) * k; if (g.steep) { vx += g.nx * 9 * TICK; vz += g.nz * 9 * TICK; } }
            vy = g.ground ? Math.max(-6, Math.min(0, vy)) * 0 : vy - GRAVITY * TICK;
        } else { const k = 1 - Math.exp(-TICK * (push ? 2.6 : 0.5)); vx += (wx - vx) * k; vz += (wz - vz) * k; vy -= GRAVITY * TICK * (vy < 0 ? 1.12 : 1); }
        if (i.jump && !busy && time - jumped > 0.25 && (g.ground || time - lastT < 0.12)) { vy = LEAP; jumped = time; me.air = true; say('jump'); }
        for (const s of land.springs || []) { const y = gy(s.x, s.z); if (vy <= 0.01 && time - boosted > 0.3 && hyp(me.x - s.x, me.z - s.z) < s.r + 0.35 && me.y < y + s.high + 0.45 && me.y > y - 0.4) { vy = s.power; boosted = jumped = time; s.hit = time; me.air = true; say('boing', { x: s.x, y: y + s.high, z: s.z }); } }
        const rising = vy > 0.5, was = me.air, fall = me.vy;
        phys.step(vx + (g.ground && !rising ? g.gx : 0), vy + (g.ground && !rising ? Math.min(0, g.gy) : 0), vz + (g.ground && !rising ? g.gz : 0), !rising && !was);
        // what the walls and slopes left of it
        me.vx = vx; me.vz = vz; me.vy = g.ground && !rising ? 0 : vy; const mx = g.x - me.x, mz = g.z - me.z, moved = hyp(mx, mz) / TICK, want = hyp(vx + g.gx, vz + g.gz); if (want > 1.2 && moved < want * 0.6) { const k = Math.max(0.12, moved / want); me.vx *= k; me.vz *= k; } if (vy > 0 && g.y - me.y < vy * TICK * 0.3) me.vy = Math.min(me.vy, 1);
        me.x = g.x; me.y = g.y; me.z = g.z; me.speed = hyp(me.vx, me.vz); if (push > 0.05) me.yaw = turnTo(me.yaw, me.slide ? Math.atan2(me.vx, me.vz) : Math.atan2(ix, iz), 1 - Math.exp(-TICK * (me.ice ? 7 : 13)));
        if (g.ground) { if (was && time - jumped > 0.08) { me.air = false; if (fall < -3.5) say('land', { x: me.x, y: me.y, z: me.z, hard: -fall, ice: me.ice }); } if (!rising) { me.air = false; lastT = time; } } else if (time - lastT > 0.14) me.air = true;
        // nobody leaves by accident
        if (!land.sky && !land.indoors) { const d = hyp(me.x, me.z); if (d > land.radius) { const k = land.radius / d; phys.put(me.x * k, Math.max(me.y, gy(me.x * k, me.z * k)), me.z * k); me.x *= k; me.z *= k; } }
        const wet = land.water && me.y < land.water.y - 0.55 && land.water.at(me.x, me.z), gone = land.floor !== undefined && me.y < land.floor;
        if (wet || gone || me.y < -40 || !Number.isFinite(me.x)) { say(wet ? 'splash' : 'caught', { x: me.x, y: wet ? land.water.y : me.y, z: me.z }); if (R.held && R.held.word) { const p = R.held; R.held = null; body(p, last.x + 0.6, last.y + 1, last.z); } stand(last.x, last.z, last.y + (wet ? 0.6 : 3)); }
        else if (g.ground && !g.steep && time - (R.safeAt || 0) > 0.4 && hyp(g.gx, g.gz) < 0.05 && !(land.water && me.y < land.water.y + 0.1)) { R.safeAt = time; last = { x: me.x, y: me.y, z: me.z }; }
        if (me.speed > 0.6 && g.ground && !me.slide) { me.steps += me.speed * TICK; if (me.steps > (me.ice ? 1.7 : 0.85)) { me.steps = 0; say('step', { x: me.x, y: me.y, z: me.z, yaw: me.yaw, ice: me.ice, deck: me.y > gy(me.x, me.z) + 0.25 }); } } else if (me.slide && g.ground) { me.steps += me.speed * TICK; if (me.steps > 0.4) { me.steps = 0; say('groove', { x: me.x, y: me.y, z: me.z, yaw: Math.atan2(me.vx, me.vz), ice: me.ice, speed: me.speed }); } }
        me.still = me.speed < 0.2 && !me.act ? me.still + TICK : 0;
    }
    function row(i) {
        const r = R.ride, y = land.water.y; r.steer += (clamp(i.side || 0, -1, 1) - r.steer) * 0.08; const go = clamp(i.ahead || 0, -0.5, 1); r.k += go * TICK * 2.2; const pull = go > 0 ? go * (0.55 + 0.45 * Math.max(0, Math.sin(r.k * 2.4))) * 5 : go * 3;
        let f = Math.sin(me.yaw) * me.vx + Math.cos(me.yaw) * me.vz, s = Math.cos(me.yaw) * me.vx - Math.sin(me.yaw) * me.vz; f += (pull * (i.run ? 1.35 : 1) - f * 0.72) * TICK; s *= 1 - 2.4 * TICK; me.yaw -= r.steer * TICK * (0.55 + Math.min(1, Math.abs(f) / 3) * 0.75) * (f < -0.2 ? -1 : 1);
        me.vx = Math.sin(me.yaw) * f + Math.cos(me.yaw) * s; me.vz = Math.cos(me.yaw) * f - Math.sin(me.yaw) * s; const g = phys.me, x = g.x, z = g.z, d = hyp(x, z); if (d > land.radius) { me.vx -= x / d * 6 * TICK * (d - land.radius + 1); me.vz -= z / d * 6 * TICK * (d - land.radius + 1); }
        phys.step(me.vx, 0, me.vz, false); let nx = g.x, nz = g.z; if (!land.water.at(nx + Math.sin(me.yaw) * 0.9, nz + Math.cos(me.yaw) * 0.9) || !land.water.at(nx, nz)) { nx = x; nz = z; me.vx *= -0.3; me.vz *= -0.3; if (Math.abs(f) > 1) say('thud'); }
        phys.put(nx, y - 0.1, nz); me.x = nx; me.y = y - 0.1; me.z = nz; me.speed = r.speed = f; me.air = false; if ((r.wake = (r.wake || 0) + Math.abs(f) * TICK) > 1.1) { r.wake = 0; say('wake', { x: nx, y, z: nz, yaw: me.yaw }); }
    }
    function soar(i) {
        const r = R.ride, k = 1 - Math.exp(-TICK * 3); r.steer += (clamp(i.side || 0, -1, 1) - r.steer) * k; r.climb += (clamp(i.climb || 0, -1, 1) - r.climb) * k; const want = i.slide ? 17 : 6 + clamp(i.ahead === undefined ? 0 : i.ahead, -0.8, 1) * 5; r.speed += (want - r.speed) * (1 - Math.exp(-TICK * 1.6)); me.yaw -= r.steer * TICK * 1.35;
        let vx = Math.sin(me.yaw) * r.speed * (1 - Math.abs(r.climb) * 0.2), vz = Math.cos(me.yaw) * r.speed * (1 - Math.abs(r.climb) * 0.2), vy = r.climb * (4.5 + r.speed * 0.28); const d = hyp(me.x, me.z); if (d > land.radius) { const f = (d - land.radius) * 3; vx -= me.x / d * f; vz -= me.z / d * f; } if (me.y < -4) vy += (-4 - me.y) * 4; if (me.y > 34) vy -= (me.y - 34) * 4;
        // the high island keeps its distance until every ring is lit
        if (!R.did('gates')) { const h = land.isles[9], q = hyp(me.x - h.x, me.y - h.y - 2, me.z - h.z); if (q < h.r + 3) { const f = (h.r + 3 - q) * 6 / (q || 1); vx += (me.x - h.x) * f; vz += (me.z - h.z) * f; vy += 2; } }
        phys.step(vx, vy, vz, false); const g = phys.me; me.vx = (g.x - me.x) / TICK; me.vy = (g.y - me.y) / TICK; me.vz = (g.z - me.z) / TICK; if (hyp(me.vx, me.vz) < r.speed * 0.4) r.speed = Math.max(2, r.speed * 0.9); me.x = g.x; me.y = g.y; me.z = g.z; me.speed = r.speed; me.air = true;
        for (const q of R.gates) if (!q.lit && hyp(q.x - me.x, q.y - me.y - 0.6, q.z - me.z) < q.r) { q.lit = true; add(q.word); say('ring', { x: q.x, y: q.y, z: q.z, n: R.gates.filter(a => a.lit).length }); r.speed = Math.min(17, r.speed + 5); }
        if ((r.wake = (r.wake || 0) + TICK) > 0.05) { r.wake = 0; say('trail', { x: me.x - Math.sin(me.yaw) * 1.4, y: me.y + 0.3, z: me.z - Math.cos(me.yaw) * 1.4 }); }
    }
    function bodies() {
        for (const b of [...R.balls]) {
            b.life -= TICK; const v = b.h.v, off = hyp(v[0] - b.v[0], v[1] - b.v[1] + GRAVITY * TICK, v[2] - b.v[2]), wet = land.water && b.p[1] < land.water.y && land.water.at(b.p[0], b.p[2]);
            if (hit(b.p[0], b.p[1], b.p[2]) || off > 2.5 || wet || b.life < 0) end(b, true); else b.v = v.slice();
        }
        for (const p of R.props) {
            if (!p.h || p.hung) continue; p.life += TICK; const [x, y, z] = p.p;
            if ((p.float || p.k.float || land.water) && land.water && y < land.water.y + p.half && land.water.at(x, z)) { const deep = clamp((land.water.y + p.half * 0.5 - y) / 0.5, 0, 1.4), bob = Math.sin(time * 1.4 + x) * 0.25; p.h.push(-p.h.v[0] * p.k.mass * 0.9 * TICK, (GRAVITY * deep * 1.35 - p.h.v[1] * 2.6 + bob) * p.k.mass * TICK, -p.h.v[2] * p.k.mass * 0.9 * TICK); }
            // things needed later never get lost
            if (y < -25 || hyp(x, z) > land.radius + 6 || !Number.isFinite(x)) { p.h.put(p.home[0], p.home[1] + 0.3, p.home[2]); say('poof', { x: p.home[0], y: p.home[1], z: p.home[2] }); }
            else if (p.k.upright) p.h.spin(0, 0, 0);
            if (p.kind === 'sweet' && !p.stuck && p.life > 0.02) { const w = land.wall, dx = x - w.x, dz = z - w.z, h = land.houses.find(q => q.id === 'plain'), c = Math.cos(h.turn), s = Math.sin(h.turn), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < h.w / 2 + 0.5 && Math.abs(lz) < h.d / 2 + 0.5 && y > 0.5) { p.h.remove(); p.h = null; p.gone = true; const cx = clamp(lx, -h.w / 2, h.w / 2), cz = clamp(lz, -h.d / 2, h.d / 2), out_ = Math.abs(lx) / h.w > Math.abs(lz) / h.d ? [Math.sign(lx) * (h.w / 2 + 0.2), cz] : [cx, Math.sign(lz) * (h.d / 2 + 0.2)]; const q = [+(w.x + out_[0] * c + out_[1] * s).toFixed(2), +(y).toFixed(2), +(w.z - out_[0] * s + out_[1] * c).toFixed(2), p.tone]; if (R.sweets.length >= 60) R.sweets.shift(); R.sweets.push(q); say('stick', { x: q[0], y: q[1], z: q[2], tone: p.tone, n: R.sweets.length }); } else if (p.life > 7) { p.h.remove(); p.h = null; p.gone = true; } }
            if (land.bins && p.colour && !p.binned) for (const b of land.bins) if (Math.abs(x - b.x) < 1.6 && Math.abs(z - b.z) < 1.3 && y < 1.3) { if (b.tone === p.colour) { p.binned = true; R.sorted++; say('sorted', { x, y: 1.4, z, n: R.sorted }); } else { p.h.fling((0 - x) * 0.7, 8, 5); say('wrong', { x, y, z }); } }
        }
        // sockets take what rolls or falls into them too
        for (const s of R.sockets) if (!s.full) { const p = R.props.find(q => q.kind === s.takes && q.h && !q.hung && q.life > 0.5 && hyp(q.p[0] - s.x, q.p[2] - s.z) < s.r * 0.62 && Math.abs(q.p[1] - s.y) < 1.5); if (p) set(s, p); }
        R.props = R.props.filter(p => !(p.gone && (p.kind === 'sweet')));
        if (land.belt && R.running) {
            const B = land.belt; if (!R.did('sort') && (spill -= TICK) < 0 && R.props.filter(p => p.colour && !p.binned).length < 5) { spill = 2.6; const red = R.props.filter(p => p.colour).length % 2 === 0; const p = prop({ kind: 'present', colour: red ? 'red' : 'green', x: B.x0 + 0.4, z: B.z, y: 2.4 }); say('made', { x: p.p[0], y: 2, z: B.z }); }
            for (const p of R.props) if (p.h && Math.abs(p.p[2] - B.z) < 1 && p.p[1] > B.y - 0.1 && p.p[1] < B.y + 0.9 && p.p[0] < B.x1 + 0.4) p.h.fling(1.9, p.h.v[1], p.h.v[2] * 0.9);
        }
        if (land.roll && (rolling -= TICK) < 0) { rolling = land.roll.every; const many = R.props.filter(p => p.rolls); if (many.length >= land.roll.most) { const p = many[0]; say('poof', { x: p.p[0], y: p.p[1], z: p.p[2] }); p.h.remove(); R.props.splice(R.props.indexOf(p), 1); } const a = time * 1.3, p = prop({ kind: 'snowball', r: 0.75 + (time % 3) * 0.14, x: land.roll.x + Math.sin(a) * 3, z: land.roll.z + Math.cos(a) * 3, y: gy(land.roll.x, land.roll.z) + 1.6, rolls: true }); p.h.fling(Math.sin(a) * 4, 0, Math.cos(a) * 4); }
        if (land.roll) for (const p of R.props) if (p.rolls && p.h && hyp(p.p[0] - me.x, p.p[1] - me.y - 0.8, p.p[2] - me.z) < p.r + 0.85 && hyp(...p.h.v) > 3 && !me.slide && time - (R.bumped || -9) > 2) { R.bumped = time; const v = p.h.v; me.vx += v[0] * 0.8; me.vz += v[2] * 0.8; me.vy = 5; me.air = true; jumped = time; say('bowled', { x: me.x, y: me.y, z: me.z }); }
        if (land.target && !has('frost-curl')) for (const p of R.props) if (p.kind === 'stone' && hyp(p.p[0] - land.target.x, p.p[2] - land.target.z) < 0.95 && hyp(...p.h.v) < 0.25) { add('frost-curl'); say('curl', { x: p.p[0], y: 0.4, z: p.p[2] }); }
        for (const q of R.plates) if (!q.on) { const p = R.props.find(s => s.kind === 'statue' && !s.set && hyp(s.p[0] - q.x, s.p[2] - q.z) < 0.8); if (p) { q.on = true; p.set = true; p.h.put(q.x, p.half + 0.12, q.z, p.q); p.h.free(false); say('plate', { x: q.x, y: 0.4, z: q.z, n: R.plates.filter(a => a.on).length }); if (R.plates.every(a => a.on)) { add('lost-kings'); say('solved'); } } }
    }
    function creatures() {
        for (const c of R.critters) {
            c.t += TICK; const A = c.area, d = hyp(c.x - me.x, c.z - me.z);
            if (['gull', 'ray'].includes(c.kind)) { const a = c.t * (c.kind === 'ray' ? 0.13 : 0.32) + c.i * 1.3, r = A.r * (0.6 + 0.4 * Math.sin(c.i * 2.1)); c.x = A.x + Math.sin(a) * r; c.z = A.z + Math.cos(a) * r; c.y = (A.high || 11) + Math.sin(c.t * 0.5 + c.i) * 2; c.yaw = a + Math.PI / 2; c.act = 'fly'; continue; }
            if (['spirit', 'dragon'].includes(c.kind)) { const pal = d < 7 && !me.air, a = c.t * 0.5 + c.i * 1.7, tx = pal ? me.x + Math.sin(a) * 2.4 : A.x + Math.sin(a * 0.4 + c.i) * A.r * 0.8, tz = pal ? me.z + Math.cos(a) * 2.4 : A.z + Math.cos(a * 0.33 + c.i * 2) * A.r * 0.8, k = 1 - Math.exp(-TICK * 1.1), ox = c.x, oz = c.z; c.x += (tx - c.x) * k; c.z += (tz - c.z) * k; const y = (pal ? me.y : gy(c.x, c.z)) + 1.5 + Math.sin(c.t * 1.6 + c.i) * 0.4; c.y += (y - c.y) * k; if (hyp(c.x - ox, c.z - oz) > 0.002) c.yaw = turnTo(c.yaw, Math.atan2(c.x - ox, c.z - oz), 0.1); if (pal && !c.pal) say('friend', { x: c.x, y: c.y, z: c.z, kind: c.kind }); c.pal = pal; continue; }
            // on the ground: shy of running, curious about standing still
            if (c.kind === 'seal') { c.act = d < 14 ? 'look' : 'idle'; c.y = Math.max(land.water.y - 0.15, gy(c.x, c.z)) + Math.sin(c.t + c.i) * 0.05; if (d < 14) c.yaw = turnTo(c.yaw, Math.atan2(me.x - c.x, me.z - c.z), 0.04); continue; }
            const shy = ['rabbit', 'bird', 'goat'].includes(c.kind) && d < 5 && me.speed > 5; if (shy && c.act !== 'flee') { c.act = 'flee'; const a = Math.atan2(c.x - me.x, c.z - me.z); c.tx = c.x + Math.sin(a) * 6; c.tz = c.z + Math.cos(a) * 6; c.wait = 2; say('hop', { x: c.x, y: c.y, z: c.z, kind: c.kind }); }
            else if ((c.wait = (c.wait || 0) - TICK) < 0) { const come = me.still > 2.5 && d < 11; c.wait = 1.5 + ((c.t * 7.3) % 1) * 3.5; const a = c.t * 5.1 + c.i, r = A.r * ((c.t * 3.7) % 1); if (come) { const b = Math.atan2(c.x - me.x, c.z - me.z) + 0.3; c.tx = me.x + Math.sin(b) * 1.7; c.tz = me.z + Math.cos(b) * 1.7; } else { c.tx = A.x + Math.sin(a) * r; c.tz = A.z + Math.cos(a) * r; } c.act = 'go'; }
            const dx = c.tx - c.x, dz = c.tz - c.z, l = hyp(dx, dz), v = c.act === 'flee' ? 6 : 1.8; if (l > 0.25) { const nx = c.x + dx / l * v * TICK, nz = c.z + dz / l * v * TICK, ok = !(land.water && land.water.at(nx, nz)) && !(land.sky && gy(nx, nz) < -20) && Math.abs(gy(nx, nz) - c.y) < 0.7; if (ok) { c.x = nx; c.z = nz; } else c.wait = Math.min(c.wait, 0.2); c.yaw = turnTo(c.yaw, Math.atan2(dx, dz), 0.14); c.speed = v; } else { c.speed = 0; if (d < 6) c.yaw = turnTo(c.yaw, Math.atan2(me.x - c.x, me.z - c.z), 0.05); c.act = 'idle'; } c.y = Math.max(gy(c.x, c.z), land.iceY && land.iceAt(c.x, c.z) ? land.iceY : -99);
        }
    }
    R.step = input => {
        time += TICK; R.time = time; me.t += TICK; const i = { x: 0, z: 0, ...input }; if (me.act && me.act !== 'ride' && me.act !== 'sit' && me.t > me.until) me.act = null;
        if (R.ride) (R.ride.kind === 'boat' ? row : soar)(i); else walk(i);
        for (const r of R.rafts) { const p = r.at(time); r.body.move(p.x, r.y + Math.sin(time * 1.3 + p.x) * 0.04, p.z, [0, 0, 0, 1]); }
        if (gate) { const want = land.gate.when(R) ? 1 : 0; if (R.gateY !== want) { R.gateY = near(R.gateY, want, TICK / 3.2); if (R.gateY >= want) say('gate-open'); } gate.body.move(gate.x, gate.y - R.gateY * gate.drop, gate.z, [0, 0, 0, 1]); }
        bodies(); creatures(); if (!talking) aimAt();
        const o = i.hold ? offers() : null; if (o && o.hold) { const t = o.hold; t.k = Math.min(1, t.k + TICK / (t.type === 'stir' ? 3.2 : 4)); me.act = 'work'; me.t = 0; me.until = 0.2; if ((t.beat = (t.beat || 0) + TICK) > 0.42) { t.beat = 0; say('work', { x: t.x, y: t.y + 1, z: t.z, what: t.type }); } }
        for (const t of R.things) { if ((t.type === 'crank' || t.type === 'stir') && t.k >= 1 && !t.lit) { t.lit = true; add(t.word); say(t.type === 'stir' ? 'stirred' : 'lamp-lit', { x: t.x, y: t.y + 1.4, z: t.z }); } if (t.swing) t.swing = Math.max(0, t.swing - TICK * 0.4); }
        for (const n of R.notes) if (!n.got && hyp(n.x - me.x, (n.y - me.y - 0.8) * 0.8, n.z - me.z) < (R.ride ? 3 : 1.35)) { n.got = true; add(`${land.id}-n${n.i}`); const c = R.notes.filter(q => q.got).length; say('note', { x: n.x, y: n.y, z: n.z, n: c }); if (c === 10) { add(`${land.id}-song`); say('song'); } }
        for (const f of land.finds) if (hyp(f.x - me.x, f.z - me.z) < f.r && !R.ride && add(`${land.id}-find-${f.id}`)) say('find', { find: f });
        if (land.topAt && hyp(me.x - land.topAt.x, me.z - land.topAt.z) < land.topAt.r) add('peaks-climb');
        if (R.rings.length) { const g = R.skate, r = R.rings[g ? g.n : 0], d = hyp(r.x - me.x, r.z - me.z); if (g) g.t += TICK; if (d < 1.9 && me.ice) { if (!g) R.skate = { n: 1, t: 0 }; else g.n++; say('skate', { x: r.x, y: 0.6, z: r.z, n: R.skate.n }); if (R.skate.n >= R.rings.length) { const t = R.skate.t; R.skate = null; const first = add(land.ringWord), best = !save.skate || t < save.skate; if (best) save.skate = +t.toFixed(1); say('skated', { t, best, first }); } } else if (g && g.t > 90) R.skate = null; }
        if (R.shard) R.shard.t += TICK;
        for (const f of folk) { f.t += TICK; f.wave = Math.max(0, f.wave - TICK); if (f !== talking) { const d = hyp(f.x - me.x, f.z - me.z); if (d < 5 && !f.met) { f.met = true; f.wave = 1.6; say('hello', { x: f.x, y: f.y, z: f.z }); } f.yaw = turnTo(f.yaw, d < 5 ? Math.atan2(me.x - f.x, me.z - f.z) : f.home, 0.05); f.act = R.did('shard') && Math.sin(f.t * 0.6) > 0.7 ? 'cheer' : 'look'; } }
        if ((R.tick = (R.tick || 0) + 1) % 10 === 0) progress();
        return out.splice(0);
    };
    R.stand = stand; R.act = start; Object.defineProperty(R, 'talking', { get: () => !!talking }); Object.defineProperty(R, 'partner', { get: () => talking });
    progress(); R.dispose = () => phys.free();
    return R;
}
