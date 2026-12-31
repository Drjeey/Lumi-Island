// Lumi Party: who plays, the running order, sounds, and what each phone shows (sim.js has the rules).
import { createGame, medals, GAMES, COLOURS, NAMES, PLACES } from './sim.js';
import { createView } from './draw.js';

const $ = id => document.getElementById(id);
const SAVE = 'lumiParty';
let kept = {};
try { kept = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (e) {}
const saved = { sound: kept.sound !== false, parties: Number(kept.parties) || 0 };
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(saved)); } catch (e) {} };

const canvas = $('c'), view = createView(canvas), keys = new Set();
let mode = 'menu', game = null, line = [], at = 0, stars = [0, 0, 0, 0], timer = 0, last = performance.now(), time = 0, told = 0, counted = 0, shown = '';

// --- who plays: phones keep the place and colour they have on their screen, then controllers, then the keyboard ----
const pads = () => (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(Boolean);
function seats() {
    const out = Array(PLACES).fill(null), free = () => out.indexOf(null);
    for (const p of pads()) if (p.lumi) out[p.lumi.slot] = { pad: p, name: p.lumi.name, phone: true };
    for (const p of pads()) if (!p.lumi && free() >= 0) { const i = free(); out[i] = { pad: p, name: 'Controller' }; }
    if (free() >= 0 && (keyboard || !out.some(Boolean))) { const i = free(); out[i] = { keys: true, name: 'You' }; }
    return out;
}
let keyboard = false;  // someone has used it
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'a', Enter: 'a' };
addEventListener('keydown', e => {
    if (e.code === 'Escape') { if (mode === 'play' || mode === 'intro') home(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey || !KEYS[e.code]) return;
    if (mode === 'play' || mode === 'intro') { e.preventDefault(); keyboard = true; }
    keys.add(KEYS[e.code]);
});
addEventListener('keyup', e => keys.delete(KEYS[e.code]));
addEventListener('blur', () => keys.clear());

const inputs = who => who.map(s => {
    if (!s) return null;
    if (s.keys) return { x: (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), y: (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0), act: keys.has('a'), shakes: 0 };
    const [x, y] = s.pad.axes, far = Math.hypot(x, y) > 0.18, b = i => !!(s.pad.buttons[i] && s.pad.buttons[i].pressed);
    return { x: far ? x : b(15) ? 1 : b(14) ? -1 : 0, y: far ? y : b(13) ? 1 : b(12) ? -1 : 0, act: b(0) || b(1) || b(2) || b(3), shakes: s.pad.lumi ? s.pad.lumi.shakes : 0 };
});

// --- sound: a few soft notes, made here ------------------------------------------------------------------------
let ctx = null;
function note(hz, long = 0.16, loud = 0.09, wait = 0, shape = 'sine', to = hz) {
    if (!saved.sound) return;
    try {
        ctx = ctx || new AudioContext();
        if (ctx.state === 'suspended') ctx.resume();
        const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + wait;
        o.type = shape; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
        v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0008, t + long);
        o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + long + 0.02);
    } catch (e) {}
}
const SOUND = {
    star: e => { note(e.worth > 1 ? 988 : 784, 0.12); note(e.worth > 1 ? 1319 : 1047, 0.2, 0.08, 0.07); }, bump: () => note(210, 0.14, 0.14, 0, 'triangle', 110), dashing: () => note(330, 0.12, 0.05, 0, 'sine', 520),
    splash: () => note(500, 0.22, 0.1, 0, 'sine', 170), dig: e => (e.found ? [659, 784, 1047].forEach((n, i) => note(n, 0.18, 0.09, i * 0.08)) : note(150, 0.09, 0.1, 0, 'triangle')), off: () => note(620, 0.4, 0.08, 0, 'sine', 160), finish: () => [523, 659, 784].forEach((n, i) => note(n, 0.2, 0.09, i * 0.09)),
};

// --- phones ----------------------------------------------------------------------------------------------------
const buzz = (s, duration, strongMagnitude) => { const v = s && s.pad && s.pad.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration, strongMagnitude, weakMagnitude: strongMagnitude / 2 }); };
const tell = (s, message) => { if (s && s.phone) s.pad.lumi.tell(message); };
function tellAll(who) { for (const s of who) tell(s, mode === 'play' || mode === 'intro' ? { party: { name: game.rule.name, act: game.rule.act, shake: !!game.rule.shake, how: game.rule.how } } : { party: null }); }
function feel(events, who) {
    for (const e of events) {
        if (SOUND[e.type]) SOUND[e.type](e);
        const s = who[e.who];
        if (e.type === 'bump') { buzz(s, 90, 0.9); buzz(who[e.by], 30, 0.4); }
        else if (e.type === 'star' || e.type === 'finish' || e.type === 'dig' && e.found) buzz(s, 50, 0.6);
        else if (e.type === 'off') buzz(s, 220, 1);
        else if (e.type === 'dig') buzz(s, 20, 0.3);
    }
}

// --- the evening -------------------------------------------------------------------------------------------------
function show(id) { for (const s of ['menu', 'intro', 'result']) $(s).hidden = s !== id; $('hud').hidden = mode !== 'play'; }
function start(list) { line = list; at = 0; stars = [0, 0, 0, 0]; intro(); }
function people() { const who = seats(); return who.map((s, i) => ({ slot: i, name: s ? s.name : NAMES[i], bot: !s })); }
function intro() {
    mode = 'intro';
    game = createGame(line[at], people());
    view.clear();
    $('introAt').textContent = line.length > 1 ? `Game ${at + 1} of ${line.length}` : 'One quick game';
    $('introName').textContent = game.rule.name; $('introHow').textContent = game.rule.how;
    $('introKeys').textContent = game.rule.shake ? 'On the keyboard: tap Space quickly.' : `On the keyboard: arrows to walk, Space to ${game.rule.act.toLowerCase()}.`;
    timer = 4.2; counted = 0;
    show('intro'); $('big').textContent = '';
    canvas.focus();
    tellAll(seats());
}
function play() { mode = 'play'; show(null); tellAll(seats()); }
function finish() {
    mode = 'result';
    const who = seats(), won = medals(game.lumis), end = at >= line.length - 1;
    won.forEach((n, i) => { stars[i] += n; });
    const party = end && line.length > 1, value = i => (party ? stars[i] : game.lumis[i].score), order = [0, 1, 2, 3].sort((a, b) => value(b) - value(a)), best = value(order[0]), tops = order.filter(i => value(i) === best);
    $('resultTitle').textContent = tops.length > 1 ? 'A tie at the top!' : `${game.lumis[tops[0]].name} wins ${party ? 'the party' : ''}!`.replace(' !', '!');
    $('places').replaceChildren(...order.map(i => {
        const li = document.createElement('li'), name = document.createElement('span'), points = document.createElement('b');
        li.style.setProperty('--c', COLOURS[i]); name.textContent = game.lumis[i].name;
        const place = game.lumis[i].done;
        points.textContent = party ? `${stars[i]} stars` : `${game.id === 'dash' ? ['', '1st', '2nd', '3rd', '4th'][place] : game.id === 'paint' ? Math.round(game.lumis[i].score / game.tiles.length * 100) + '%' : game.lumis[i].score}  +${won[i]} ★`;
        li.append(name, points); return li;
    }));
    $('next').textContent = end ? 'Play again' : 'Next game';
    if (party) { saved.parties++; save(); }
    show('result'); $('next').focus();
    [523, 659, 784, 1047].forEach((n, i) => note(n, 0.26, 0.09, i * 0.11));
    who.forEach((s, i) => { tell(s, { party: null, say: tops.includes(i) ? 'You won!' : 'Good game!' }); if (tops.includes(i)) buzz(s, 300, 1); });
}
function home() { mode = 'menu'; game = null; $('big').textContent = ''; show('menu'); tellAll(seats()); shown = ''; $('all').focus(); }

// --- menus: the seats, and the first controller moving between buttons ---------------------------------------------
function drawSeats(who) {
    const text = who.map(s => (s ? s.name + !!s.phone : '-')).join('|');
    if (text === shown) return;
    shown = text;
    $('seats').replaceChildren(...who.map((s, i) => {
        const li = document.createElement('li'), face = document.createElement('canvas'), name = document.createElement('b'), what = document.createElement('small');
        face.width = 184; face.height = 160; li.style.setProperty('--c', COLOURS[i] + '66'); li.className = s ? '' : 'bot';
        view.portrait(face, COLOURS[i], s ? 'happy' : '');
        name.textContent = s ? s.name : NAMES[i]; what.textContent = !s ? 'A Lumi plays' : s.phone ? 'Phone' : s.keys ? 'Keyboard' : 'Controller';
        li.append(face, name, what); return li;
    }));
}
let was = [];
function menuPad() {
    const now = [0, 0, 0];
    for (const p of pads()) { const [x, y] = p.axes, b = i => !!(p.buttons[i] && p.buttons[i].pressed); if (x < -0.6 || y < -0.6 || b(14) || b(12)) now[0] = 1; if (x > 0.6 || y > 0.6 || b(15) || b(13)) now[1] = 1; if (b(0)) now[2] = 1; }
    const hit = now.map((v, i) => v && !was[i]); was = now;
    const screen = mode === 'menu' ? $('menu') : mode === 'result' ? $('result') : null;
    if (!screen || !hit.some(Boolean)) return;
    const list = [...screen.querySelectorAll('button, input')].filter(e => e.offsetParent), i = list.indexOf(document.activeElement);
    if (hit[2]) (list[i] || list[0]).click(); else list[(Math.max(i, 0) + (hit[0] ? -1 : 1) + list.length) % list.length].focus();
}

// --- the loop --------------------------------------------------------------------------------------------------------
function step(dt) {
    time += dt;
    const who = seats();
    menuPad();
    if (mode === 'menu') { drawSeats(who); return; }
    if (mode === 'intro') {
        timer -= dt;
        const n = Math.ceil(timer);
        if (n <= 3 && n !== counted && n > 0) { counted = n; note(440, 0.1); }
        if (timer <= 0) { note(880, 0.3); play(); }
    }
    if (mode === 'play') {
        // Someone who joins takes over a Lumi mid-game, and someone who leaves is replaced by one
        game.lumis.forEach((l, i) => { l.bot = !who[i]; l.name = who[i] ? who[i].name : NAMES[i]; });
        const events = game.step(dt, inputs(who));
        view.hear(events); feel(events, who);
        if ((told += dt) > 0.12) {
            told = 0;
            game.lumis.forEach((l, i) => { if (who[i] && who[i].phone) { const m = { score: game.id === 'dash' ? Math.round(l.run) + '%' : game.id === 'paint' ? Math.round(l.score / game.tiles.length * 100) + '%' : String(l.score), ...(game.id === 'warm' ? { warm: Math.round(l.warm * 100) } : {}) }, t = JSON.stringify(m); if (who[i].pad.lumi.said !== t) { who[i].pad.lumi.said = t; tell(who[i], m); } } });
        }
        $('clock').textContent = Math.ceil(game.left);
        if ($('scores').childElementCount !== 4) $('scores').replaceChildren(...game.lumis.map((l, i) => { const s = document.createElement('span'); s.style.setProperty('--c', COLOURS[i]); s.append(document.createElement('i'), document.createElement('b')); return s; }));
        game.lumis.forEach((l, i) => { const [name, n] = $('scores').children[i].children; name.textContent = l.name; n.textContent = game.id === 'paint' ? Math.round(l.score / game.tiles.length * 100) + '%' : game.id === 'dash' ? Math.round(l.run) + '%' : l.score; });
        if (events.some(e => e.type === 'over')) finish();
    }
    view.draw(game, dt, time, new Set(game.id === 'warm' ? who.map((s, i) => (s && !s.phone ? i : -1)) : []));
}
function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!document.hidden) step(dt);
}

for (const g of GAMES) { const b = document.createElement('button'); b.type = 'button'; b.textContent = g.name; b.addEventListener('click', () => start([g.id])); $('games').append(b); }
$('all').addEventListener('click', () => start(GAMES.map(g => g.id)));
$('next').addEventListener('click', () => { if (at < line.length - 1) { at++; intro(); } else start(line); });
$('home').addEventListener('click', home); $('stop').addEventListener('click', home);
$('sound').checked = saved.sound;
$('sound').addEventListener('change', () => { saved.sound = $('sound').checked; save(); });
$('invite').addEventListener('click', () => parent.postMessage({ lumiPads: 'invite' }, location.origin));
$('leave').addEventListener('click', () => parent.postMessage({ lumiParty: 'leave' }, location.origin));
$('invite').hidden = $('leave').hidden = parent === window;
show('menu'); $('all').focus();
requestAnimationFrame(loop);
window.partyDebug = { get mode() { return mode; }, get game() { return game; }, start, play, step, seats };
