// Everything that happens in the village, with no drawing: Lumi, the villagers, the fox, snowballs, and what can be
// done where. main.js feeds it input sixty times a second and draws the result. Events come out of take().
import { MAP_POST, MAILBOX, GIFT, ARRIVE, TREE, FIRE, SNOWMAN, BELL, DIG, TARGETS, LAMPS, BENCHES, STALLS, DRIFTS, BAUBLES, FINDS, TRACKS, SQUARE, RIDE, collide, groundAt, onIce, houseOf, doorOf, solids } from './world.js';
import { runAt, along, START, FINISH, GATES } from './run.js';
import { has, stepOf, talk, count, GUESTS, whoIs } from './story.js';

export const WALK = 4.2, RUN = 7.6, GLIDE = 9.5;
const GRAVITY = 19, PI = Math.PI;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Where people go when nothing is happening: [x, z, seconds there, what they do]
const front = (id, out) => { const d = doorOf(houseOf(id), out); return [d.x, d.z]; };
const DAYS = {
    tove: [[-2.8, 1.8, 14, 'look'], [3.4, 1.4, 9, 'sweep'], [-4.4, -6.6, 8, 'look']],
    oskar: [[...front('bakery', 1.5), 10, 'wave'], [...front('bakery', 3), 7, 'look'], [8.4, -1.4, 9, 'look'], [5.6, 7.6, 9, 'warm']],
    nell: [[19.2, 15.6, 8, 'throw'], [11.6, 19.6, 8, 'look'], [3.4, 13.8, 6, 'hop'], [-15.2, 11.4, 7, 'hop']],
    ansgar: [[6, 9.9, 16, 'warm'], [-5.4, 11, 8, 'look'], [7.4, 0.4, 7, 'look']],
};
const GATHER = { tove: [-3.8, 3.2], oskar: [3.9, 3], nell: [1.8, 5.4], ansgar: [-1.9, 5.8] };

export function createSim(save, random = Math.random) {
    const events = [], say = e => events.push(e);
    const add = word => { if (has(save, word)) return false; save.log.push(word); return true; };
    const lumi = { x: ARRIVE.x, y: 0, z: ARRIVE.z, vx: 0, vz: 0, vy: 0, yaw: ARRIVE.yaw, air: false, speed: 0, ice: false, act: null, t: 0, look: null, still: 0, cocoa: 0, cooldown: 0, stride: 0, foot: 1 };
    lumi.y = groundAt(lumi.x, lumi.z);
    const people = Object.entries(DAYS).map(([id, day], i) => ({ id, day, at: 0, x: day[0][0], z: day[0][1], y: 0, yaw: 0, speed: 0, wait: 3 + i * 2, act: day[0][3], talking: 0, stride: 0, foot: 1, wave: 0, pace: id === 'nell' ? 2.4 : 1.5 }));
    const fox = { x: TRACKS[2][0], z: TRACKS[2][1], y: 0, yaw: 0, speed: 0, act: 'hide', t: 0, stride: 0, foot: 1, to: null, trust: has(save, 'fox') ? 1 : 0, tilt: 0 };
    if (fox.trust) { fox.x = -5; fox.z = -11; fox.act = 'sit'; }
    const balls = [], cups = [-0.9, 0, 0.9].map((o, i) => ({ id: i, x: TARGETS.x + Math.cos(-1.2) * o, z: TARGETS.z - Math.sin(-1.2) * o, y: 1.22, down: 0 }));
    const prints = [];                        // Lumi's last steps, for the fox to sniff
    let party = has(save, 'lit') ? 0 : -1, talkingTo = null, gift = false;
    // friends from the other regions, once the star is home: a half ring in front of the tree
    const guests = []; function invite() { if (!guests.length) Object.keys(GUESTS).forEach((id, i, all) => { const a = (i / (all.length - 1) - 0.5) * 3.5 + (i >= all.length / 2 ? 0.16 : -0.16), p = { id, x: TREE.x + Math.sin(a) * 8.6, z: TREE.z + Math.cos(a) * 8.6, yaw: 0, act: 'look', speed: 0, wave: 0, talking: 0, guest: true }; collide(p, 0.7); p.y = groundAt(p.x, p.z); p.home = Math.atan2(TREE.x - p.x, TREE.z - p.z); p.yaw = p.home; guests.push(p); }); }
    if (has(save, 'home')) invite();
    // The sleigh. `drive` is its physics (sleigh.js), given to it once that has loaded; without it nobody can set off
    const sled = { x: RIDE.x, y: groundAt(RIDE.x, RIDE.z), z: RIDE.z, yaw: RIDE.yaw, q: [0, Math.sin(RIDE.yaw / 2), 0, Math.cos(RIDE.yaw / 2)], speed: 0, slip: 0, steer: 0, ground: true, on: 'packed', riding: false, leaving: 0, go: 0, trail: 0 };
    const race = { idle: 0, on: false, t: 0, s: 0, lit: GATES.map(() => false) }; let drive = null;

    // --- what E would do here ---
    const things = () => {
        const s = stepOf(save), id = s && s.id, list = [];
        const put = (key, x, z, r, label, extra) => { const d = Math.hypot(lumi.x - x, lumi.z - z); if (d < r) list.push({ key, d: d / r, x, z, label, ...extra }); };
        for (const p of people) if (!talkingTo) put('talk', p.x, p.z, 2.7, `Talk to ${p.id[0].toUpperCase() + p.id.slice(1)}`, { who: p.id });
        for (const p of guests) if (!talkingTo) put('talk', p.x, p.z, 2.4, `Talk to ${whoIs(p.id).name}`, { who: p.id });
        put('map', MAP_POST.x, MAP_POST.z, 2.2, 'Open the map'); put('wrap', MAILBOX.x, MAILBOX.z, 2.1, 'Wrap a gift for a friend'); if (gift) put('gift', GIFT.x, GIFT.z, 2.6, 'Open your gift', { d: -1 });
        if (id === 'ornament') put('dig', DIG.x, DIG.z, 3, 'Dig in the snow');
        if (has(save, 'shown')) for (const b of BAUBLES) if (!has(save, 'bauble' + b.id)) put('bauble', b.x, b.z, 2.1, 'Pick up the bauble', { id: b.id });
        if (id === 'lit') put('light', TREE.x, TREE.z, 6.4, 'Hang the glowing ornament');
        else if (has(save, 'lost-shard') && !has(save, 'home')) put('home', TREE.x, TREE.z, 7.4, 'Give the Winterlight back', { d: -1 });
        else if (has(save, 'lit')) put('decorate', TREE.x, TREE.z, 6.2, 'Decorate the tree');
        for (const l of LAMPS) if (!l.lit && !has(save, 'lamp' + l.id)) put('lamp', l.x, l.z, 1.9, 'Light the lamp', { id: l.id });
        for (const f of FINDS) if (!has(save, 'find-' + f.id)) put('find', f.x, f.z, f.r, 'Take a closer look', { id: f.id });
        for (const b of BENCHES) put('sit', b.x, b.z, 1.7, 'Sit down', { id: b.id });
        put('sled', sled.x, sled.z, 2.7, 'Ride the sleigh');
        put('bell', BELL.x, BELL.z, 1.7, 'Ring the bell');
        put('warm', FIRE.x, FIRE.z, 2.5, 'Warm your mittens');
        put('cocoa', STALLS[0].x, STALLS[0].z, 2.9, 'Take a cocoa');
        put('snowman', SNOWMAN.x, SNOWMAN.z, 2.2, save.snowman < 4 ? 'Help with the snowman' : 'Change his hat');
        if (fox.act !== 'hide' && fox.trust) put('fox', fox.x, fox.z, 2.2, 'Pet the fox');
        return list.sort((a, b) => a.d - b.d);
    };
    const best = () => (lumi.air || (lumi.act && lumi.act !== 'warm') || talkingTo ? null : things()[0] || null);

    const begin = (act, seconds, at) => { lumi.act = act; lumi.t = 0; lumi.until = seconds; lumi.look = at || null; if (at) lumi.yaw = Math.atan2(at.x - lumi.x, at.z - lumi.z); lumi.vx = lumi.vz = 0; };
    function use() {
        if (lumi.act === 'sit') { lumi.act = null; return 'stand'; }
        if (sled.riding) { sled.leaving = sled.leaving || 0.001; return 'off'; }
        if (lumi.act === 'board') { lumi.act = null; return 'stay'; }
        const w = best();
        if (!w) return null;
        const at = { x: w.x, z: w.z };
        if (w.key === 'talk') {
            const p = people.find(i => i.id === w.who) || guests.find(i => i.id === w.who), said = talk(w.who, save);
            begin('talk', 1e9, at); p.talking = 1; p.yaw = Math.atan2(lumi.x - p.x, lumi.z - p.z); talkingTo = { p, word: said.word };
            say({ type: 'talk', who: w.who, lines: said.lines });
        } else if (w.key === 'dig') { begin('dig', 1.8, at); }
        else if (w.key === 'bauble') { begin('hug', 1.2, at); add('bauble' + w.id); say({ type: 'bauble', ...at, id: w.id, n: count(save, 'bauble') }); if (count(save, 'bauble') === BAUBLES.length) { add('baubles'); say({ type: 'step' }); } }
        else if (w.key === 'light') { begin('reach', 2.6, at); add('lit'); party = 34; say({ type: 'lit' }); }
        else if (w.key === 'map' || w.key === 'wrap') say({ type: w.key });
        else if (w.key === 'gift') { begin('reach', 1.2, at); gift = false; say({ type: 'gift', ...at }); }
        else if (w.key === 'home') { begin('reach', 3.4, at); add('home'); invite(); party = 74; say({ type: 'home' }); }
        else if (w.key === 'decorate') say({ type: 'decorate' });
        else if (w.key === 'lamp') { begin('reach', 0.9, at); add('lamp' + w.id); say({ type: 'lamp', ...at, id: w.id, n: count(save, 'lamp') }); }
        else if (w.key === 'find') { begin('look', 1.6, at); add('find-' + w.id); say({ type: 'find', id: w.id }); }
        else if (w.key === 'sit') { const b = BENCHES[w.id]; begin('sit', 1e9); lumi.x = b.x + Math.sin(b.turn) * 0.12; lumi.z = b.z + Math.cos(b.turn) * 0.12; lumi.yaw = b.turn; say({ type: 'sit' }); }
        else if (w.key === 'bell') { begin('reach', 0.7, at); add('bell'); say({ type: 'bell', ...at }); for (const p of people) if (gap(p, BELL) < 16) p.wave = 2; }
        else if (w.key === 'sled') { begin('board', 1e9, at); say({ type: 'board' }); }
        else if (w.key === 'warm') { begin('warm', 6, at); say({ type: 'warm' }); }
        else if (w.key === 'cocoa') { begin('hug', 1, at); lumi.cocoa = 26; add('cocoa'); say({ type: 'cocoa' }); }
        else if (w.key === 'snowman') { begin('reach', 0.8, at); save.snowman = save.snowman < 4 ? save.snowman + 1 : 4 + (save.snowman - 3) % 4; say({ type: 'snowman', ...at, stage: save.snowman }); }
        else if (w.key === 'fox') { begin('pet', 2.2, at); fox.act = 'pet'; fox.t = 0; fox.yaw = Math.atan2(lumi.x - fox.x, lumi.z - fox.z); say({ type: 'pet', x: fox.x, z: fox.z }); }
        return w.key;
    }
    // The last line was read
    function hush() {
        if (!talkingTo) return;
        if (talkingTo.word && add(talkingTo.word)) say({ type: 'step', word: talkingTo.word });
        talkingTo.p.talking = 0; talkingTo.p.wait = 3; talkingTo = null; lumi.act = null;
    }
    function toss() {
        if (lumi.cooldown > 0 || talkingTo || sled.riding || lumi.act === 'sit' || lumi.act === 'board') return false;
        // a little help: turn to a cup that is nearly straight ahead
        let yaw = lumi.yaw, up = 4.2;
        for (const c of cups) {
            const d = gap(c, lumi), a = Math.atan2(c.x - lumi.x, c.z - lumi.z);
            if (!c.down && d < 15 && Math.abs(wrap(a - lumi.yaw)) < 0.3 && Math.abs(wrap(a - lumi.yaw)) < Math.abs(wrap(yaw - lumi.yaw)) + 0.3) { yaw = a; const t = d / 14; up = (c.y - lumi.y - 1.3) / t + GRAVITY * 0.6 * t / 2; }
        }
        lumi.cooldown = 0.45; lumi.act = 'throw'; lumi.t = 0; lumi.until = 0.35; lumi.look = null; lumi.yaw = yaw;
        balls.push({ x: lumi.x + Math.sin(yaw) * 0.7, y: lumi.y + 1.3, z: lumi.z + Math.cos(yaw) * 0.7, vx: Math.sin(yaw) * 14, vy: up, vz: Math.cos(yaw) * 14, r: 0.17 });
        if (balls.length > 12) balls.shift();
        say({ type: 'throw' });
        return true;
    }

    const step = (who, dt, reach, kind) => {
        who.stride += who.speed * dt;
        if (who.stride > reach) { who.stride = 0; who.foot = -who.foot; say({ type: 'step-' + kind, x: who.x + Math.cos(who.yaw) * 0.26 * who.foot, z: who.z - Math.sin(who.yaw) * 0.26 * who.foot, yaw: who.yaw, ice: onIce(who.x, who.z), foot: who.foot }); return true; }
        return false;
    };
    function walk(w, tx, tz, pace, dt, radius = 0.5) {
        let dx = tx - w.x, dz = tz - w.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        // steer round what stands in the way
        for (const s of solids.round) {
            const ox = s.x - w.x, oz = s.z - w.z, ahead = ox * dx + oz * dz, clear = s.r + radius + 0.35;
            if (ahead <= 0 || ahead > Math.min(d, clear + 3)) continue;
            const side = ox * -dz + oz * dx; if (Math.abs(side) >= clear) continue;
            const push = (side > 0 ? -1 : 1) * (1 - Math.abs(side) / clear) * 1.7; const nx = dx - dz * push, nz = dz + dx * push; dx = nx; dz = nz;
        }
        w.yaw += wrap(Math.atan2(dx, dz) - w.yaw) * Math.min(1, dt * 7);
        w.speed += (pace - w.speed) * Math.min(1, dt * 5);
        const ox = w.x, oz = w.z;
        w.x += Math.sin(w.yaw) * w.speed * dt; w.z += Math.cos(w.yaw) * w.speed * dt;
        collide(w, radius); clear(w, radius);
        w.stuck = Math.hypot(w.x - ox, w.z - oz) < w.speed * dt * 0.3 ? (w.stuck || 0) + dt : 0;
        return d;
    }

    // the parked sleigh is in the way like anything else
    const clear = (w, radius) => { if (sled.riding) return; const dx = w.x - sled.x, dz = w.z - sled.z, d = Math.hypot(dx, dz), min = RIDE.r + radius - 0.25; if (d < min) { const k = min / (d || 1); w.x = sled.x + (d ? dx : 1) * k; w.z = sled.z + dz * k; } };
    function moveLumi(dt, input) {
        const l = lumi;
        if (sled.riding) { ride(dt, input); return; }
        if (l.act === 'board' && drive && l.t > 0.35) { mount(); return; }
        l.cooldown -= dt; l.cocoa = Math.max(0, l.cocoa - dt);
        const want = Math.hypot(input.x, input.z);
        if (l.act) {
            l.t += dt;
            if (l.act === 'dig' && l.t >= l.until) { add('ornament'); say({ type: 'ornament', x: DIG.x, z: DIG.z }); begin('hold', 2.6); }
            else if (l.t >= l.until) l.act = null;
            const fixed = l.act === 'board' || l.act === 'talk' || l.act === 'dig' || l.act === 'hold';
            if (!fixed && l.act !== 'throw' && want > 0.2 && l.t > 0.25) l.act = null;
        }
        const free = !l.act || l.act === 'throw', k = Math.min(1, want);
        l.ice = !l.air && onIce(l.x, l.z);
        const top = (input.run ? (l.ice ? GLIDE : RUN) : l.ice ? 6 : WALK) * (free ? k : 0), ux = want ? input.x / want : 0, uz = want ? input.z / want : 0;
        const grip = l.air ? 2.5 : l.ice ? (want && free ? 1.5 : 0.45) : 11;
        l.vx += (ux * top - l.vx) * Math.min(1, dt * grip); l.vz += (uz * top - l.vz) * Math.min(1, dt * grip);
        const ox = l.x, oz = l.z;
        if (l.act !== 'sit') { l.x += l.vx * dt; l.z += l.vz * dt; collide(l, 0.62); clear(l, 0.62); }
        // what is left after bumping into things
        if (dt > 0 && l.act !== 'sit') { const rx = (l.x - ox) / dt, rz = (l.z - oz) / dt; if (Math.hypot(rx, rz) < Math.hypot(l.vx, l.vz) * 0.98) { l.vx = rx; l.vz = rz; } }
        l.speed = Math.min(GLIDE, Math.hypot(l.vx, l.vz));
        if (free && want > 0.1) l.yaw += wrap(Math.atan2(ux, uz) - l.yaw) * Math.min(1, dt * (l.ice ? 5 : 12));
        const floor = groundAt(l.x, l.z);
        if (input.jump && !l.air && free) { l.vy = 7.4; l.air = true; say({ type: 'jump' }); }
        if (l.air) {
            l.vy -= GRAVITY * dt; l.y += l.vy * dt;
            if (l.y <= floor) { l.y = floor; l.air = false; const deep = DRIFTS.some(d => gap(d, l) < d.r); say({ type: 'land', x: l.x, z: l.z, deep, ice: onIce(l.x, l.z) }); if (deep) { begin('buried', 1.5); } }
        } else l.y = floor;
        if (!l.air && l.act !== 'sit' && l.speed > 0.6 && step(l, dt, l.ice ? 1.6 : 0.72, 'lumi') && !l.ice) { prints.push({ x: l.x, z: l.z }); if (prints.length > 40) prints.shift(); }
        l.still = l.speed < 0.3 && !l.act && !l.air ? l.still + dt : 0;
        if (l.ice && l.speed > 5 && add('pond')) say({ type: 'pond' });
    }

    // --- riding ---
    const sit = () => { const l = lumi, d = drive.me; for (const k of ['x', 'y', 'z', 'yaw', 'speed', 'slip', 'steer', 'ground', 'on']) sled[k] = d[k]; sled.q = d.q; l.x = d.x; l.y = d.y; l.z = d.z; l.yaw = d.yaw; l.vx = l.vz = l.vy = 0; l.speed = 0; l.air = false; l.ice = false; l.still = 0; };
    const calm = () => { race.on = false; race.t = 0; race.lit.fill(false); };
    function mount() {
        drive.put(sled.x, sled.z, sled.yaw); sled.riding = true; sled.leaving = 0; lumi.act = 'ride'; lumi.t = 0; lumi.until = 1e9; calm(); const r = runAt(sled.x, sled.z); race.s = r ? r.s : 0; sit();
        say({ type: 'mount', first: add('sleigh') });
    }
    function dismount() {
        sled.riding = false; sled.leaving = sled.speed = sled.slip = sled.steer = 0; calm(); const l = lumi; l.act = null;
        // step down on the side with room
        let best = null; for (const side of [1, -1]) { const p = { x: sled.x + Math.cos(sled.yaw) * 1.95 * side, z: sled.z - Math.sin(sled.yaw) * 1.95 * side }, q = collide({ ...p }, 0.62), off = gap(p, q); if (!best || off < best.off - 0.05) best = { q, off }; }
        l.x = best.q.x; l.z = best.q.z; l.y = groundAt(l.x, l.z); say({ type: 'dismount' });
    }
    // Back up to the start of the run, for another go
    function top() { if (!sled.riding) return false; const p = along(3); drive.put(p.x, p.z, p.yaw); calm(); race.s = 3; sled.leaving = 0; sit(); say({ type: 'top' }); return true; }
    function ride(dt, input) {
        const l = lumi; l.t += dt; l.cocoa = Math.max(0, l.cocoa - dt);
        if (sled.leaving) sled.leaving += dt;
        // brakes hold it still on a slope too, so getting off always works
        const go = sled.leaving ? (sled.speed > 0.5 ? -1 : sled.speed < -0.5 ? 1 : 0) : input.go || 0; sled.go = go;
        for (const e of drive.step({ go, side: input.side || 0, drift: !!input.drift }, people)) { if (e.type === 'bump') for (const p of people) if (gap(p, sled) < 3.4) { p.wave = 1.6; e.who = p.id; } say(e); }
        sit();
        if (sled.leaving && (Math.abs(sled.speed) < 1.1 || sled.leaving > 3)) { dismount(); return; }
        sled.trail += Math.hypot(sled.speed, sled.slip) * dt;
        if (sled.trail > 0.45) { sled.trail = 0; if (sled.ground && sled.on !== 'ice') say({ type: 'runners', x: sled.x, z: sled.z, yaw: sled.yaw, deep: sled.on === 'deep' }); }
        // the run against the clock: starts by itself at the top, and never says no
        const r = runAt(sled.x, sled.z, 7), s = r ? r.s : race.s, from = race.s; race.s = s;
        if (Math.abs(s - from) > 8) { if (race.on) calm(); return; }
        if (!race.on && r && from < START && s >= START) { calm(); race.on = true; say({ type: 'run-start' }); }
        else if (race.on) {
            race.t += dt;
            if (r) for (const g of GATES) if (!race.lit[g.id] && from < g.s && s >= g.s && Math.abs(r.off - g.off) < g.half) { race.lit[g.id] = true; say({ type: 'gate', id: g.id, x: g.x, z: g.z, n: race.lit.filter(Boolean).length }); }
            if (s >= FINISH) {
                const time = Math.round(race.t * 100) / 100, lit = race.lit.filter(Boolean).length, best = !save.run || time < save.run; if (best) save.run = time; race.on = false;
                save.gates = Math.max(save.gates, lit); const all = lit === GATES.length && add('lanterns'); say({ type: 'run-end', time, lit, best, all });
            } else if (s < START - 2 || race.t > 180) calm();
        }
    }

    function movePeople(dt) {
        if (party > 0) party = Math.max(0, party - dt);
        for (const p of guests) {
            p.wave = Math.max(0, p.wave - dt); const d = gap(p, lumi), near = d < 5 && party <= 0; if (p.talking) p.act = 'talk'; else { p.act = party > 0 || Math.sin(p.home * 9 + race.idle) > 0.8 ? 'cheer' : 'look'; p.yaw += wrap((near ? Math.atan2(lumi.x - p.x, lumi.z - p.z) : p.home) - p.yaw) * Math.min(1, dt * 4); } if (near && !p.greeted) { p.greeted = 1; p.wave = 1.6; say({ type: 'greet', who: p.id, x: p.x, z: p.z }); }
            if (d < 0.85 && lumi.act !== 'ride') { const k = 0.85 / (d || 1); lumi.x = p.x + (d ? lumi.x - p.x : 1) * k; lumi.z = p.z + (lumi.z - p.z) * k; }
        }
        race.idle += dt * 0.5;
        for (const p of people) {
            p.wave = Math.max(0, p.wave - dt);
            if (p.talking) { p.speed = 0; p.act = 'talk'; p.y = groundAt(p.x, p.z); continue; }
            const [tx, tz, stay, act] = party > 0 ? [...GATHER[p.id], 3, 'cheer'] : p.day[p.at];
            const d = Math.hypot(tx - p.x, tz - p.z);
            if (d > 0.7 && !(p.stuck > 2)) {
                p.act = 'walk';
                walk(p, tx, tz, party > 0 ? p.pace * 1.9 : p.pace, dt);
                step(p, dt, 0.62, 'folk');
            } else {
                p.speed = 0; p.act = act; p.wait -= dt;
                const near = gap(p, lumi) < 5 && party <= 0;
                const lookTo = near ? lumi : act === 'warm' ? FIRE : act === 'throw' ? TARGETS : party > 0 || p.id === 'tove' ? TREE : null;
                if (lookTo) p.yaw += wrap(Math.atan2(lookTo.x - p.x, lookTo.z - p.z) - p.yaw) * Math.min(1, dt * 4);
                if (near && gap(p, lumi) < 4 && !p.greeted) { p.wave = 1.6; p.greeted = 1; say({ type: 'greet', who: p.id, x: p.x, z: p.z }); }
                if (p.stuck > 2 || p.wait <= 0) { p.at = (p.at + 1) % p.day.length; p.wait = p.day[p.at][2] * (0.7 + random() * 0.6); p.stuck = 0; }
            }
            if (gap(p, lumi) > 14) p.greeted = 0;
            p.y = groundAt(p.x, p.z);
        }
    }

    function moveFox(dt) {
        const f = fox, d = gap(f, lumi), quest = stepOf(save), id = quest && quest.id;
        f.t += dt;
        const go = (act, to) => { f.act = act; f.t = 0; if (to) f.to = to; };
        if (f.act === 'hide') {            // waits on its own trail, a little ahead of whoever follows it
            f.speed = 0;
            if (id === 'ornament' && d < 7.5) { say({ type: 'fox-seen', x: f.x, z: f.z }); go('lead'); f.leg = f.leg || 3; }
            else if (id !== 'ornament' && id !== 'hello' && !f.trust) f.trust = 1;
            if (f.trust) go('sit');
        } else if (f.act === 'lead') {
            const [tx, tz] = TRACKS[Math.min(f.leg, TRACKS.length - 1)];
            if (walk(f, tx, tz, 7, dt, 0.35) < 0.9 || f.stuck > 1) { f.stuck = 0; if (f.leg >= TRACKS.length - 1) { go('wait'); } else { f.leg++; go('peer'); } }
        } else if (f.act === 'peer') {     // stops and looks back until Lumi catches up
            f.speed = 0; f.yaw += wrap(Math.atan2(lumi.x - f.x, lumi.z - f.z) - f.yaw) * Math.min(1, dt * 5);
            if (d < 6.5 && f.t > 0.7) go('lead');
        } else if (f.act === 'wait') {
            f.speed = 0; f.yaw += wrap(Math.atan2(lumi.x - f.x, lumi.z - f.z) - f.yaw) * Math.min(1, dt * 5);
            if (has(save, 'ornament')) { f.trust = 1; if (add('fox')) say({ type: 'fox-friend', x: f.x, z: f.z }); go('sit'); }
        } else if (f.act === 'pet') { f.speed = 0; if (f.t > 2.4) go('sit'); }
        else if (f.act === 'sit') {
            f.speed = 0;
            if (d < 9) f.yaw += wrap(Math.atan2(lumi.x - f.x, lumi.z - f.z) - f.yaw) * Math.min(1, dt * 4);
            if (d < 4.5 && f.t > 1.5 && lumi.still > 1 && !f.tilt) f.tilt = 1;
            if (d > 6) f.tilt = 0;
            if (party > 0 && Math.hypot(f.x - 5.2, f.z - 5) > 2) go('roam', { x: 5.2, z: 5 });
            else if (f.t > 4 && d > 6.5 && prints.length > 6 && d < 34) go('sniff');
            else if (f.t > 9) go('roam', { x: SQUARE.x + (random() - 0.5) * 34, z: SQUARE.z + (random() - 0.5) * 34 });
        } else if (f.act === 'sniff') {    // follows Lumi's footprints with its nose down
            let near = null; for (const p of prints) { const e = gap(p, f); if (!near || e < near.e) near = { p, e }; }
            const i = near ? prints.indexOf(near.p) : -1, next = prints[Math.min(prints.length - 1, i + 2)];
            if (!next || d < 3.4 || f.t > 14 || f.stuck > 1.5) { f.stuck = 0; go('sit'); } else { walk(f, next.x, next.z, d > 14 ? 5.4 : 3, dt, 0.35); }
        } else if (f.act === 'roam') { if (walk(f, f.to.x, f.to.z, 3.4, dt, 0.35) < 1 || f.t > 12 || f.stuck > 1) { f.stuck = 0; go(random() < 0.4 ? 'pounce' : 'sit'); } }
        else if (f.act === 'pounce') { f.speed = 0; if (f.t > 1.5) { say({ type: 'poof', x: f.x + Math.sin(f.yaw) * 0.7, z: f.z + Math.cos(f.yaw) * 0.7 }); go('sit'); } }
        f.y = groundAt(f.x, f.z);
        if (f.speed > 0.4) step(f, dt, 0.42, 'fox');
    }

    function moveBalls(dt) {
        for (const c of cups) if (c.down > 0) c.down += dt;
        if (cups.every(c => c.down > 2.4)) cups.forEach(c => { c.down = 0; });
        for (let i = balls.length - 1; i >= 0; i--) {
            const b = balls[i]; b.vy -= GRAVITY * 0.6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
            let hit = b.y < groundAt(b.x, b.z) + 0.1 ? 'snow' : null;
            for (const c of cups) if (!c.down && Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) < 0.55) { c.down = 0.01; hit = 'cup'; save.cups++; say({ type: 'cup', x: c.x, y: c.y, z: c.z, left: cups.filter(k => !k.down).length }); if (cups.every(k => k.down) && add('cups')) say({ type: 'cups' }); }
            for (const p of people) if (!hit && Math.hypot(b.x - p.x, b.z - p.z) < 0.7 && b.y < p.y + 2) { hit = 'folk'; p.wave = 1.5; say({ type: 'giggle', who: p.id, x: p.x, z: p.z }); }
            if (!hit) { const q = { x: b.x, z: b.z }; collide(q, 0.05); if (b.y < 5 && Math.hypot(q.x - b.x, q.z - b.z) > 0.01) hit = 'wall'; }
            if (hit) { say({ type: 'splat', x: b.x, y: b.y, z: b.z, on: hit }); balls.splice(i, 1); }
        }
    }

    return {
        guests, set gift(v) { gift = !!v; }, get gift() { return gift; },
        lumi, people, fox, balls, cups, prints, sled, race, use, toss, hush, top,
        get drive() { return drive; }, set drive(d) { drive = d; },
        get party() { return party; }, get talking() { return !!talkingTo; }, get partner() { return talkingTo && talkingTo.p; },
        prompt() { return sled.riding ? { key: 'off', label: sled.leaving ? 'Stopping' : 'Get off' } : lumi.act === 'sit' ? { key: 'stand', label: 'Get up' } : best(); },
        take() { return events.splice(0); },
        step(dt, input) { moveLumi(dt, input); movePeople(dt); moveFox(dt); moveBalls(dt); },
    };
}
