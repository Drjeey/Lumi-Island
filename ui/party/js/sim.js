// Lumi Party's rules: five short games for one to four players, with friendly Lumis filling the empty places.
// No browser here (Node tests import it). Nobody is ever out: a knock costs a moment, never the game.
// Units: the floor is 16 wide and 9 deep, times are seconds. y is into the screen, z is up.
export const W = 16, H = 9, PLACES = 4;
export const COLOURS = ['#FF9F6E', '#5AA9FF', '#3FC78A', '#A97DFF'], NAMES = ['Peach', 'Sky', 'Mint', 'Lilac'];
export const GAMES = [
    { id: 'stars', name: 'Star Shower', how: 'Catch the falling stars. Bump someone and they drop one.', seconds: 45, act: 'Bump' },
    { id: 'paint', name: 'Puddle Paint', how: 'Walk to paint the floor in your colour. Splash for a big blot.', seconds: 40, act: 'Splash' },
    { id: 'clouds', name: 'Cloud Bump', how: 'Bump the others off the cloud. They float straight back.', seconds: 45, act: 'Bump' },
    { id: 'warm', name: 'Warmer, Colder', how: 'A star is hidden just for you. Your phone gets warmer as you come closer. Dig!', seconds: 60, act: 'Dig' },
    { id: 'dash', name: 'Snow Dash', how: 'Shake your phone to run, or tap Run quickly.', seconds: 40, act: 'Run', shake: true },
];
export const TILE = 0.5, COLS = W / TILE, ROWS = H / TILE;
const R = 0.55, SPEED = 5.4, FINISH = 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// players: [{ slot, name, bot }] for all four places
export function createGame(id, players, random = Math.random) {
    const rule = GAMES.find(g => g.id === id);
    const g = { id, rule, t: 0, left: rule.seconds, over: false, events: [], stars: [], tiles: null, cloud: 4.1, next: 0.4, order: [] };
    const say = (type, more) => g.events.push({ type, ...more });
    g.lumis = players.map((p, i) => ({
        ...p, i, score: 0, x: W / 2 + [-3, -1, 1, 3][i], y: H / 2 + (i % 2 ? 1 : -1), z: 0, vx: 0, vy: 0, vz: 0, face: i < 2 ? 1 : -1, look: 0,
        cool: 0, act: 0, dizzy: 0, away: 0, run: 0, shakes: null, warm: 0, hide: null, was: false, think: 0, aim: null, done: 0, by: null, byT: 0,
    }));
    if (id === 'paint') g.tiles = new Int8Array(COLS * ROWS).fill(-1);
    if (id === 'warm') for (const l of g.lumis) hide(l);
    if (id === 'clouds') g.lumis.forEach((l, i) => { const a = i * Math.PI / 2 + 0.8; l.x = W / 2 + Math.cos(a) * 2.6; l.y = H / 2 + Math.sin(a) * 1.7; });

    function hide(l) {
        do l.hide = { x: 1 + random() * (W - 2), y: 1 + random() * (H - 2) }; while (near(l, l.hide) < 4);
    }
    function blot(l, r) {
        const cx = l.x / TILE, cy = l.y / TILE, k = r / TILE;
        for (let y = Math.max(0, Math.floor(cy - k)); y < Math.min(ROWS, cy + k); y++) for (let x = Math.max(0, Math.floor(cx - k)); x < Math.min(COLS, cx + k); x++)
            if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= k) g.tiles[y * COLS + x] = l.i;
    }
    const drop = (l, n) => { for (; n > 0 && l.score > 0; n--) { l.score--; g.stars.push({ x: l.x, y: l.y, z: 0.6, vz: 5, vx: (random() - 0.5) * 6, vy: (random() - 0.5) * 6, worth: 1, t: 0, wait: 0.7 }); } };

    // A friend who plays by itself: a little slow and a little silly, so people usually win
    function bot(l, dt) {
        const out = { x: 0, y: 0, act: false, shakes: 0 };
        if (id === 'dash') { l.think -= dt; if (l.think <= 0) { l.think = 0.17 + random() * 0.13; out.shakes = 1; } return out; }
        if ((l.think -= dt) <= 0) {
            l.think = 0.35 + random() * 0.5;
            const others = g.lumis.filter(o => o !== l && !o.away);
            if (id === 'stars') l.aim = g.stars.filter(s => s.z < 6).sort((a, b) => near(l, a) - near(l, b))[0] || null;
            else if (id === 'clouds') l.aim = Math.hypot(l.x - W / 2, (l.y - H / 2) * 1.5) > g.cloud * 0.62 ? { x: W / 2, y: H / 2 } : others[Math.floor(random() * others.length)] || null;
            else if (id === 'warm') l.aim = { x: l.hide.x + (random() - 0.5) * 7, y: l.hide.y + (random() - 0.5) * 5 };
            else l.aim = { x: random() * W, y: random() * H };
        }
        if (l.aim) {
            const dx = l.aim.x - l.x, dy = l.aim.y - l.y, d = Math.hypot(dx, dy);
            if (d > 0.3) { out.x = dx / d * 0.8; out.y = dy / d * 0.8; }
            if (id === 'warm') out.act = near(l, l.hide) < 0.8 && random() < dt * 1.5;
            else if (id === 'clouds') out.act = d < 1.6 && random() < dt * 1.6;
            else out.act = random() < dt * 0.3;
        }
        return out;
    }

    // inputs: by place { x, y (up the screen is negative), act, shakes (a running count) }; missing ones are bots
    g.step = (dt, inputs) => {
        g.events.length = 0;
        if (g.over) return g.events;
        g.t += dt; g.left = Math.max(0, rule.seconds - g.t);
        for (const l of g.lumis) {
            const given = !l.bot && inputs[l.i], i = l.bot ? bot(l, dt) : given || { x: 0, y: 0, act: false, shakes: 0 };
            const press = !!i.act && !l.was;
            l.was = !!i.act;
            l.cool = Math.max(0, l.cool - dt); l.act = Math.max(0, l.act - dt); l.dizzy = Math.max(0, l.dizzy - dt); l.byT = Math.max(0, l.byT - dt);
            if (id === 'dash') { race(l, i, press, dt); continue; }
            if (l.away > 0) {
                if ((l.away -= dt) <= 0) { l.away = 0; l.x = W / 2 + (random() - 0.5) * 2; l.y = H / 2 + (random() - 0.5); l.z = 5; l.vx = l.vy = l.vz = 0; say('back', { who: l.i }); }
                continue;
            }
            const len = Math.hypot(i.x, i.y), k = len > 1 ? 1 / len : 1, free = l.dizzy > 0 ? 0 : 1, grip = 1 - Math.pow(id === 'clouds' ? 0.02 : 0.0006, dt);
            l.vx += (i.x * k * SPEED * free - l.vx) * grip; l.vy += (i.y * k * SPEED * free - l.vy) * grip;
            if (Math.abs(i.x) > 0.2 && free) l.face = Math.sign(i.x);
            l.look = len;
            if (press && !l.cool && free) act(l, i.x * k, i.y * k, len);
            l.x += l.vx * dt; l.y += l.vy * dt;
            if (l.z > 0 || l.vz > 0) { l.vz -= 22 * dt; l.z += l.vz * dt; if (l.z <= 0) { l.z = 0; l.vz = 0; say('land', { who: l.i, x: l.x, y: l.y }); } }
            if (id === 'clouds') {
                if (Math.hypot(l.x - W / 2, (l.y - H / 2) * 1.5) > g.cloud && l.z < 0.2) {
                    l.away = 1.6;
                    const by = l.byT > 0 ? g.lumis[l.by] : null;
                    if (by) by.score++;
                    say('off', { who: l.i, by: by ? by.i : null, x: l.x, y: l.y });
                }
            } else { l.x = clamp(l.x, R, W - R); l.y = clamp(l.y, R, H - R); }
            if (id === 'paint') blot(l, 0.5);
            if (id === 'warm') l.warm = clamp(1 - near(l, l.hide) / 9, 0, 1) ** 1.6;
        }
        if (id !== 'dash') bumps();
        if (id === 'stars') shower(dt);
        if (id === 'clouds') g.cloud = 4.1 - 1.5 * Math.min(1, g.t / rule.seconds);
        if (id === 'paint') { for (const l of g.lumis) l.score = 0; for (const t of g.tiles) if (t >= 0) g.lumis[t].score++; }
        if (g.left <= 0 || (id === 'dash' && g.lumis.every(l => l.done))) finish();
        return g.events;
    };

    function act(l, x, y, len) {
        l.act = 0.3;
        if (id === 'warm') {
            l.cool = 0.5;
            const found = near(l, l.hide) < 0.95;
            say('dig', { who: l.i, x: l.x, y: l.y, found });
            if (found) { l.score++; hide(l); }
            return;
        }
        l.cool = id === 'paint' ? 2.2 : 0.75;
        const a = len > 0.2 ? [x, y] : [l.face, 0], n = Math.hypot(a[0], a[1]) || 1;
        l.vx += a[0] / n * 10; l.vy += a[1] / n * 10;
        if (id === 'paint') blot(l, 1.7);
        say(id === 'paint' ? 'splash' : 'dashing', { who: l.i, x: l.x, y: l.y });
    }

    function bumps() {
        for (const a of g.lumis) for (const b of g.lumis) {
            if (a.i >= b.i || a.away || b.away || Math.abs(a.z - b.z) > 1) continue;
            const d = near(a, b) || 0.01;
            if (d >= R * 2) continue;
            const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d, push = (R * 2 - d) / 2;
            a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
            for (const [hitter, hit, s] of [[a, b, 1], [b, a, -1]]) {
                if (!(hitter.act > 0) || hit.dizzy > 0) continue;
                const hard = id === 'clouds' ? 13 : 8;
                hit.vx += nx * s * hard; hit.vy += ny * s * hard; hit.vz = 4; hit.z = Math.max(hit.z, 0.01); hit.dizzy = 0.35; hitter.act = 0;
                hit.by = hitter.i; hit.byT = 2;
                if (id === 'stars') drop(hit, 1);
                say('bump', { who: hit.i, by: hitter.i, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
            }
        }
    }

    function shower(dt) {
        if ((g.next -= dt) <= 0) {
            g.next = 0.75 - 0.35 * g.t / rule.seconds;
            const gold = random() < 0.12;
            g.stars.push({ x: 1 + random() * (W - 2), y: 1 + random() * (H - 2), z: 9, vz: -3.4, vx: 0, vy: 0, worth: gold ? 3 : 1, t: 0, wait: 0, falls: true });
        }
        for (const s of g.stars) {
            s.t += dt; s.wait -= dt;
            if (!s.falls) s.vz -= 14 * dt;
            s.z += s.vz * dt; s.x = clamp(s.x + s.vx * dt, 0.4, W - 0.4); s.y = clamp(s.y + s.vy * dt, 0.4, H - 0.4);
            if (s.z <= 0.25) { s.z = 0.25; s.vz = s.falls ? 0 : Math.abs(s.vz) > 2 ? -s.vz * 0.4 : 0; s.vx *= 0.6; s.vy *= 0.6; s.falls = false; }
            if (s.wait > 0 || s.z > 1.5) continue;
            const who = g.lumis.find(l => !l.dizzy && near(l, s) < R + 0.35);
            if (who) { who.score += s.worth; s.t = 99; say('star', { who: who.i, worth: s.worth, x: s.x, y: s.y }); }
        }
        g.stars = g.stars.filter(s => s.t < 9);
    }

    // Shakes push, and speed fades by itself. Everyone reaches the end: the last ones get a tailwind
    function race(l, i, press, dt) {
        if (l.shakes === null) l.shakes = i.shakes || 0;
        const more = l.bot ? i.shakes : clamp((i.shakes || 0) - l.shakes, 0, 4);
        l.shakes = l.bot ? 0 : i.shakes || 0;
        const steps = Math.min(3, more + (press ? 1 : 0));
        if (steps) l.act = 0.16;
        l.vx = l.done ? l.vx * Math.pow(0.2, dt) : Math.min(9, l.vx * Math.pow(0.32, dt) + steps * 0.95);
        if (!l.done) {
            const wind = g.order.length ? 1.6 : 0;
            l.run += (l.vx + wind) * dt;
            if (l.run >= FINISH) { l.run = FINISH; g.order.push(l.i); l.done = g.order.length; l.score = 5 - l.done; say('finish', { who: l.i, place: l.done }); }
        }
    }

    function finish() {
        g.over = true;
        if (id === 'dash') for (const l of [...g.lumis].filter(l => !l.done).sort((a, b) => b.run - a.run)) { g.order.push(l.i); l.done = g.order.length; l.score = 5 - l.done; }
        say('over', { stars: medals(g.lumis) });
    }
    return g;
}

// Party stars for a game: 3, 2, 1, and 1 for the last as well. Equal scores get equal stars
export function medals(lumis) {
    return lumis.map(l => { const better = lumis.filter(o => o.score > l.score).length; return Math.max(1, 3 - better); });
}
