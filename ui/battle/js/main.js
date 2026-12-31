// The Battle Realm: menus, settings and the game loop around the fixed-step match (sim.js).
import { FIGHTERS, BOSSES, DIFFICULTY, ACTIONS, ARENAS, TICK } from './data.js';
import { createBossView } from './boss-view.js';
import { createPhysics, loadJolt } from './physics.js';
import { createMatch, emptyInput } from './sim.js';
import { createRival } from './ai.js';
import { buildFighter, freeFighter } from './creatures.js';
import { SKINS, resolveLook } from './skins.js';
import { TIERS, skinName } from './battle-skins.js';
import { createStage, createPortraits, signature, SIGN } from './stage.js';
import { buildArena } from './arena.js';
import { THEMES, prepare } from './arena-themes.js';
import { createFx } from './fx.js';
import { createEfx } from './efx.js';
import { createDirector } from './camera.js';
import { createInput, createPadInput, allPads, defaultKeys, keyName } from './input.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { createTouch } from './touch.js';

const THREE = window.THREE;
const $ = id => document.getElementById(id);
const SAVE = 'lumiBattle';

// --- settings, kept between visits ----------------------------------------------------------------------------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const onPhone = matchMedia('(pointer: coarse)').matches;
const defaults = { audio: true, music: true, volume: 0.7, musicVolume: 0.7, ambienceVolume: 0.6, shake: 1, flash: 1, particles: 1, reducedMotion: calm, cinematics: true, contrast: false, quality: onPhone ? 'low' : 'auto', touch: 'auto', touchSize: 1, touchSee: 0.85, leftHanded: false, vibrate: true, fps30: false, difficulty: 'normal', look: 'own', rival: 'random', fighter: 'ember', arena: 'ember', wins: 0, keys: defaultKeys() };
function load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (e) {}
    const out = { ...defaults };
    for (const k of Object.keys(defaults)) if (typeof saved[k] === typeof defaults[k]) out[k] = saved[k];
    out.keys = defaultKeys();
    for (const [id] of ACTIONS) { const c = saved.keys && saved.keys[id]; if (Array.isArray(c) && c.length && c.every(x => typeof x === 'string')) out.keys[id] = c.slice(0, 2); }
    if (!FIGHTERS[out.fighter]) out.fighter = 'ember';
    if (!DIFFICULTY[out.difficulty] && out.difficulty !== 'friend') out.difficulty = 'normal';
    if (saved.ownLook === true && !saved.look) out.look = 'mine';
    if (!['own', 'mine', ...TIERS.map(t => t[0])].includes(out.look) && !SKINS.some(s => s.id === out.look)) out.look = 'own';
    if (out.rival !== 'random' && !FIGHTERS[out.rival]) out.rival = 'random';
    return out;
}
const settings = load();
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(settings)); } catch (e) {} };

// --- scene ----------------------------------------------------------------------------------------------------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 260);
let arena = buildArena(scene, settings.arena);
const built = new Map();  // places already visited, kept so going back is instant
const efx = createEfx(renderer, settings);
const fx = createFx(scene, settings, camera, efx);
scene.userData.viewer = camera;
const director = createDirector(camera, settings);
const input = createInput(canvas, settings);
const second = createPadInput();  // a friend, playing the rival
const hud = createHud(settings);
const audio = createAudio(settings);
const touch = createTouch(input, settings, { onTap: () => director.skip() });
const stage = createStage(scene, fx, settings);
const portraits = createPortraits(renderer);
// Looks are Lumi's: a creature is always itself
const lookNow = () => (FIGHTERS[settings.fighter].group ? null : resolveLook(settings.look, FIGHTERS[settings.fighter].element));
// A legendary skin recolours its wearer's effects
const dress = () => fx.dress(settings.look === 'legend' && !FIGHTERS[settings.fighter].group ? FIGHTERS[settings.fighter].element : null);
const touching = () => settings.touch === 'on' || settings.touch === 'auto' && onPhone;
const upright = matchMedia('(orientation: portrait)');
const sideways = matchMedia('(max-height: 500px) and (orientation: landscape) and (pointer: coarse)');

// Low to ultra: sharpness, shadows and how many particles
// Auto starts at medium and steps down while frames are slow
const AUTO = [{ ratio: 1.25, shadow: 1024, particles: 1 }, { ratio: 1, shadow: 1024, particles: 0.8 }, { ratio: 0.85, shadow: 0, particles: 0.6 }, { ratio: 0.65, shadow: 0, particles: 0.35 }];
let step = 1, slow = 0, frames = 0;
const QUALITY = { auto: null, low: { ratio: 0.75, shadow: 0, particles: 0.35 }, medium: { ratio: 1, shadow: 1024, particles: 0.65 }, high: { ratio: 1.5, shadow: 1024, particles: 1 }, ultra: { ratio: 2, shadow: 2048, particles: 1.4 } };
// The colour grade of the place: a touch of colour and contrast, and darkened corners. Left off for Low and high contrast
function grade() {
    const g = arena.theme.grade, plain = settings.contrast || settings.quality === 'low';
    canvas.style.filter = plain ? '' : g.filter;
    $('grade').style.background = plain ? '' : `radial-gradient(ellipse 85% 80% at 50% 48%, transparent 58%, ${g.edge}), linear-gradient(${g.wash}, ${g.wash})`;
    $('where').textContent = arena.theme.name;
    scene.userData.radius = ARENAS[arena.id].radius;
    scene.userData.splash = arena.id === 'ember' ? null : arena.theme.splash;  // what a fall throws up
}
let arenaReady = Promise.resolve();  // a fight waits for this, so the place never changes under it
function setArena(id) {
    if (!THEMES[id]) return;
    arenaReady = prepare(id).then(() => { if (settings.arena === id) swapArena(id); });  // unless something else was picked meanwhile
}
function swapArena(id) {
    if (arena.id === id) return;
    arena.hide();
    built.set(arena.id, arena);
    const kept = built.get(id);
    if (kept) { built.delete(id); arena = kept; arena.show(); }
    else arena = buildArena(scene, id);
    quality();
}
// How hard the Warden hits, by difficulty
const MERCY = { easy: 0.65, normal: 1, hard: 1.3 };
const bossView = createBossView(scene);
// The settings that touch the place itself
function quality() {
    const q = QUALITY[settings.quality] || AUTO[step];
    arena.sun.castShadow = !!q.shadow;
    if (q.shadow && arena.sun.shadow.mapSize.x !== q.shadow) { arena.sun.shadow.mapSize.set(q.shadow, q.shadow); if (arena.sun.shadow.map) { arena.sun.shadow.map.dispose(); arena.sun.shadow.map = null; } }
    grade();
}
function applyQuality() {
    const q = QUALITY[settings.quality] || AUTO[step];
    renderer.setPixelRatio(Math.min(devicePixelRatio * Math.min(1, q.ratio), q.ratio));
    settings.particles = q.particles;
    // Shadows switched on or off change every shader, so the places kept aside are dropped
    if (renderer.shadowMap.enabled !== !!q.shadow) { for (const other of built.values()) other.dispose(); built.clear(); }
    renderer.shadowMap.enabled = !!q.shadow;
    scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
    document.body.classList.toggle('contrast', settings.contrast);
    document.body.classList.toggle('touching', touching());
    touch.apply();
    quality();
    resize();
}
renderer.shadowMap.type = THREE.PCFShadowMap;  // the softer kind costs frames on a laptop's own graphics
// Judged over two seconds of fighting; a long gap is a hidden or covered window, not a slow one
function adapt(dt) {
    if (settings.quality !== 'auto' || step >= AUTO.length - 1 || dt > 0.09) return;
    frames++; slow += dt;
    if (slow < 2) return;
    if (slow / frames > 0.022) { step++; applyQuality(); }
    slow = 0; frames = 0;
}
function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / Math.max(1, innerHeight);
    camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// --- the match ------------------------------------------------------------------------------------------------
let mode = 'menu', match = null, physics = null, rival = null, models = [], locked = true;
let acc = 0, last = performance.now(), time = 0, overAt = 0, hurtFlash = [0, 0], previous = [], starting = false;
let friend = false, felt = 0;  // two players; when the phones last heard how the fight goes
let squash = [0, 0], punch = 0, slowFor = 0;  // hit reactions: a body squashes, the view pushes in, a knock out slows
const idle = emptyInput();

function clearModels() {
    for (const m of models) {
        scene.remove(m.root);
        freeFighter(m.root);
    }
    models = [];
}
function addModel(def, look) { const m = buildFighter(def, look); scene.add(m.root); models.push(m); return m; }
const viewOf = (f, extra) => ({ shield: f.shield, boost: f.boost, holdKind: f.holdKind, state: f.state, t: f.t, move: f.move, moveKey: f.moveKey, chain: f.chain, charged: f.charged, face: f.face, vel: f.vel, grounded: f.body.grounded, under: f.under, guard: f.guard, hurtFlash: 0, won: false, ...extra });

// The rival picked on the selection screen, or anyone else
function rivalId() {
    const others = Object.keys(FIGHTERS).filter(id => id !== settings.fighter);
    return settings.rival !== 'random' && settings.rival !== settings.fighter ? settings.rival : others[Math.floor(Math.random() * others.length)];
}

// bossPhase starts a boss fight at that phase (its checkpoint); bossId says which boss
// Who holds which controller. With one controller between two players, player 1 has the keyboard
function seats() {
    const pads = allPads();
    return !friend ? [pads[0] || null, null] : pads.length > 1 ? [pads[0], pads[1]] : [null, pads[0] || null];
}
// A hit is felt in the hand of whoever took it
function buzz(who, big) { const pad = seats()[who]; if (settings.vibrate && pad && pad.vibrationActuator && pad.vibrationActuator.playEffect) pad.vibrationActuator.playEffect('dual-rumble', { duration: big ? 120 : 45, strongMagnitude: big ? 0.9 : 0.4, weakMagnitude: 0.4 }); }
// A phone shows its own fighter's health and what is ready
function tellPhones(now) {
    if (now - felt < 0.15) return;
    felt = now;
    seats().forEach((pad, i) => {
        if (!pad || !pad.lumi) return;
        const f = match.fighters[i], ready = 'signature special ultimate'.split(' ').filter(k => { const m = f.def.moves[k]; return m && (k === 'ultimate' ? f.ult >= 100 : !(f.cool[k] > 0) && !(m.energy > f.energy)); });
        const say = { hud: { who: f.def.name, hp: Math.max(0, Math.ceil(f.hp / (f.maxHp || 140) * 100)), ult: Math.round(f.ult), ready, names: { 7: f.def.moves.signature.name, 12: f.def.moves.special.name, 13: f.def.moves.ultimate.name } } };
        const text = JSON.stringify(say);
        if (pad.lumi.said !== text) { pad.lumi.said = text; pad.lumi.tell(say); }
    });
}

async function startMatch(difficulty, again, bossPhase = 0, bossId = match && match.boss ? match.fighters[1].def.id : 'warden') {
    if (starting) return;
    starting = true;
    const training = difficulty === 'training';
    friend = difficulty === 'friend' && !bossPhase;
    director.fair(friend);
    const mine = settings.fighter, theirs = bossPhase ? bossId : again && match ? match.fighters[1].def.id : rivalId();
    // A first fight loads behind the versus screen; training and rematches go straight in
    const show_ = !training && !again;
    try {
        const look = lookNow();
        if (show_) { mode = 'versus'; versus.open(FIGHTERS[mine], FIGHTERS[theirs] || BOSSES[theirs]); }
        const told = async (part, note) => { if (show_) await versus.progress(part, note); };
        await told(0.1, 'Waking the arena…');
        await arenaReady;
        const place = bossPhase ? BOSSES[theirs].arena : null;
        if (place) { await prepare(place); swapArena(place); }
        else if (THEMES[arena.id].boss) { setArena(settings.arena); await arenaReady; }
        const next = await createPhysics(ARENAS[arena.id]);
        if (physics) physics.destroy();
        physics = next;
        match = createMatch(physics, [mine, theirs], bossPhase ? { phase: bossPhase, mercy: MERCY[difficulty] || 1, seed: Math.random() * 1e9, intro: !again } : undefined);
        rival = bossPhase || friend ? () => emptyInput() : createRival(difficulty, Math.random);
        await told(0.3, 'Building the fighters…');
        clearModels();
        addModel(match.fighters[0].def, look).tuck();
        addModel(match.fighters[1].def, null);
        match.fighters.forEach((f, i) => models[i].snap(f.face));
        previous = match.fighters.map(f => ({ ...f.pos }));
        if (show_) versus.pictures(match.fighters.map(f => f.def), [look, null]);
        await told(0.55, 'Painting the effects…');
        stage.hide();
        director.reset();
        fx.clear();
        dress();
        await efx.ready;
        await told(0.75, 'Warming up…');
        warm();
        input.clear();
        locked = true; acc = 0; overAt = 0; squash = [0, 0]; punch = slowFor = 0;
        hud.start(match, [look ? look.color : match.fighters[0].def.color, match.fighters[1].def.color],
            bossPhase ? BOSSES[theirs].hint : friend ? (allPads().length > 1 ? 'Two players, one screen. Empty the other’s health.' : allPads().length ? 'Player 1 has the keyboard, player 2 the controller.' : 'Player 2 needs a phone or a controller. Leave, then choose Play with phones.') : training ? `Training: the rival will not attack. ${touching() ? 'Tap II' : 'Press Esc'} for the move list.` : `Empty the rival’s health. ${physics.arena.open ? 'No floor: hold Jump to rise, Block to sink, and catch crystals for stamina. Three falls and you are out.' : physics.arena.lives ? `Three falls and you are out. Below is ${arena.theme.hazard}.` : physics.arena.water ? 'Jump at the surface to leap out, hold Block to dive. Water smothers fire and carries lightning.'  : physics.arena.collapse ? `Pillars break, and the outer floor drops away. Below is ${arena.theme.hazard}.` : `Mind the edge: below is ${arena.theme.hazard}.`}`);
        match.training = training;
        felt = 0;
        if (training) hud.practise(match.fighters[0].def);
        touch.start(match.fighters[0].def);
        // A phone in a browser: use the whole screen, held sideways, where the browser allows it
        if (touching() && onPhone && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().then(() => screen.orientation.lock('landscape')).catch(() => {});
        show(null);
        if (show_) await versus.done(settings.cinematics && !settings.reducedMotion);
        fightNow();
        canvas.focus();
    } catch (error) { if (show_) { versus.close(); match = null; mode = 'menu'; preview(); show('pick'); } throw error; }
    finally { starting = false; }
}

// Everything a first attack needs is made ready now, so nothing stutters later
function warm() {
    fx.warm(renderer);
    director.update(0.5, match.fighters, true, physics, camera.aspect, null);
    models.forEach((m, i) => m.root.position.copy(match.fighters[i].pos));
    renderer.compile(scene, camera);
    renderer.render(scene, camera);
    efx.warm(camera);
}

function fightNow() {
    mode = 'fight';
    input.clear();
    versus.close();
    hud.banner(match.boss ? (match.boss.phase > 1 ? `Phase ${match.boss.phase}` : match.fighters[1].def.name) : match.training ? 'Training' : 'Ready… fight!', match.boss ? 2 : 1.4);
}

// --- the versus screen: both fighters in their poses while the match is really being made ready ----------------
const nextFrame = () => new Promise(done => requestAnimationFrame(() => done()));
const hex = (color, shade = 1) => '#' + new THREE.Color(color).multiplyScalar(shade).getHexString();
const versus = (() => {
    const root = $('versus'), halves = root.querySelectorAll('.half'), bar = root.querySelector('.track i'), track = root.querySelector('.track');
    let ready = false, skip = null;
    const set = part => { bar.style.width = `${Math.round(part * 100)}%`; track.setAttribute('aria-valuenow', Math.round(part * 100)); };
    return {
        get ready() { return ready; },
        open(a, b) {
            ready = false;
            [a, b].forEach((def, i) => {
                const half = halves[i];
                half.style.setProperty('--face', hex(def.color, 0.85));
                half.style.setProperty('--tone', hex(def.accent, 0.45));
                half.querySelector('h2').textContent = def.name;
                half.querySelector('p').textContent = def.title;
                half.querySelector('img').removeAttribute('src');
            });
            set(0);
            stage.hide();
            show(null);
            root.hidden = false;
            document.activeElement && document.activeElement.blur();
            audio.on({ type: 'signature', part: 'surge' });
        },
        pictures(defs, looks) {
            const w = Math.round(Math.min(720, innerWidth * 0.44)), h = Math.round(Math.min(720, innerHeight * 0.7));
            defs.forEach((def, i) => { halves[i].querySelector('img').src = portraits(def, looks[i], w, h, { pose: { pose: true }, turn: i ? -0.35 : 0.35, reach: 4.6 }); });
        },
        // Lets the bar be seen before the next piece of work holds the page
        async progress(part, note) { set(part); $('versusNote').textContent = note; await nextFrame(); await nextFrame(); },
        // Everything is loaded: hold for the picture unless skipped, or go at once when cutscenes are off
        async done(linger) {
            set(1); ready = true;
            audio.on({ type: 'signature', part: 'pose' });
            if (!linger) return;
            $('versusNote').textContent = touching() ? 'Ready. Tap to fight' : 'Ready. Press any key to fight';
            await new Promise(go => { skip = go; setTimeout(go, 2400); });
            skip = null;
        },
        skip() { if (skip) skip(); },
        close() { root.hidden = true; },
    };
})();
$('versus').addEventListener('pointerdown', () => versus.skip());
// Nothing typed while loading may reach the menu behind
addEventListener('keydown', e => { if (mode !== 'versus') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) versus.skip(); }, true);

// --- move demos: the real combat rules against a practice partner ----------------------------------------------
let demo = null;
function placeFighter(f, x, face) { f.body.place(x, 0.05, 0); f.pos = f.body.pos; f.face = face; }
async function startDemo(key) {
    if (starting || mode !== 'menu' && mode !== 'demo') return;
    starting = true;
    try {
        const next = (await arenaReady, await createPhysics(ARENAS[arena.id]));
        if (physics) physics.destroy();
        physics = next;
        const mine = settings.fighter, move = FIGHTERS[mine].moves[key];
        match = createMatch(physics, [mine, rivalId()]);
        const gap = move.kind === 'bloom' || move.ai[1] <= 6 ? 1.7 : 5;
        const [p, q] = match.fighters;
        placeFighter(p, -gap / 2, Math.PI / 2);
        placeFighter(q, gap / 2, -Math.PI / 2);
        p.ult = 100;
        clearModels();
        stage.hide();
        addModel(p.def, lookNow()).tuck();
        addModel(q.def, null);
        match.fighters.forEach((f, i) => models[i].snap(f.face));
        previous = match.fighters.map(f => ({ ...f.pos }));
        director.reset();
        fx.clear();
        dress();
        warm();
        demo = { key, t: 0, idle: 0 };
        acc = 0; mode = 'demo';
        $('pick').hidden = true; $('demo').hidden = false;
        $('demoName').textContent = `${move.name}: ${DEMO_SAYS[move.kind] || 'watch the move'}`;
        $('demoStop').focus();
    } finally { starting = false; }
}
const DEMO_SAYS = { shot: 'hits from range', dash: 'charges through', blink: 'jumps across the gap', trap: 'lands where the rival stands', spin: 'strikes all around, several times', burst: 'blasts everything near', wave: 'sweeps a wide circle', bloom: 'soaks hits and heals', zone: 'thorns for them, healing for you', overdrive: 'speeds everything up for a while', leap: 'jumps in and slams down', line: 'burns a line across the arena', burrow: 'dives under and bursts up' };
function demoInputs() {
    const a = emptyInput(), b = emptyInput(), t = demo.t, move = match.fighters[0].def.moves[demo.key];
    if (t === 30) a[demo.key] = true;
    if (move.kind === 'bloom' && t > 70 && t < 130 && t % 30 < 3) b.light = true;
    if (move.kind === 'overdrive' && t > 100 && t < 260) a.light = t % 9 < 2;
    return [a, b];
}
function endDemo() {
    if (mode !== 'demo') return;
    demo = null; match = null;
    mode = 'menu';
    $('demo').hidden = true;
    preview();
    show('pick');
}

const REACTIONS = { shatter: 'Shatter', uproot: 'Uprooted', overload: 'Overload', nightfall: 'Nightfall' };
function handle(events) {
    for (const e of events) {
        fx.on(e, match);
        audio.on(e, match);
        if (e.type === 'hit' && touching() && settings.vibrate && navigator.vibrate && (e.who === 0 || e.big)) navigator.vibrate(e.big ? 60 : 25);
        if (e.type === 'hit') {
            buzz(e.who, e.big || e.finisher);
            hurtFlash[e.who] = 0.09;
            squash[e.who] = e.finisher || e.big ? 1 : 0.6;
            director.kick(e.finisher ? 0.42 : e.big ? 0.32 : 0.09);
            if (e.big || e.finisher) punch = e.finisher ? 1 : 0.6;
            if (e.finisher) hud.banner(e.finisher + '!', 0.7);
            if (e.by === 0 && e.combo > 1) hud.combo(e.combo, match.fighters[1].comboDamage);
        }
        if (e.type === 'parry') hud.banner('Perfect block', 0.8);
        if (e.type === 'guardbreak') hud.banner('Guard break', 0.8);
        if (e.type === 'ringout') {
            const lost = match.arena.lives ? `${friend ? `Player ${e.who + 1}` : e.who === 0 ? 'You' : 'The rival'} fell: ${e.lives === 1 ? '1 life' : `${e.lives} lives`} left` : 'Splash!';
            hud.banner(lost, 1.2); director.kick(0.3);
        }
        if (e.type === 'windwarn') hud.banner('A gust is coming', 1.1);
        if (e.type === 'crack') hud.banner('The floor is cracking', 1.4);
        if (e.type === 'collapse') director.kick(0.4);
        if (e.type === 'tide' && e.doing !== 'falling' && !match.boss) hud.banner(e.doing === 'warning' ? 'The tide is turning' : 'Water rising', 1.1);
        if (e.type === 'escape') hud.banner('Break away', 0.7);
        if (e.type === 'phase') hud.banner(match.fighters[1].def.says[e.phase], 2.2);
        if (e.type === 'stagger') hud.banner(`Off balance! ${touching() ? 'Strong' : 'Heavy'} to finish`, 1.8);
        if (e.type === 'rockfall') director.kick(e.big ? 0.45 : 0.18);
        if (e.type === 'break') { hud.banner(e.say, 1.4); director.kick(0.45); }
        if (e.type === 'bossblow' && (e.key === 'bash' || e.key === 'quake')) director.kick(0.4);
        if (e.type === 'cast' && e.key === 'ultimate') {
            if (e.over) { director.hero(match.fighters[e.who], 2.4); hud.finisher(e.name, 'Overdrive finisher', 2); }
            else { director.hero(match.fighters[e.who]); hud.banner(e.name, 1.2); }
        }
        if (e.type === 'finisher') {  // the combo's own shot, looking between the two
            const f = match.fighters[e.who], g = match.fighters[e.target];
            const between = { x: (f.pos.x + g.pos.x) / 2, y: (f.pos.y + g.pos.y) / 2, z: (f.pos.z + g.pos.z) / 2 };
            director.hero({ pos: between, face: f.face, def: f.def.body.radius > g.def.body.radius ? f.def : g.def }, 0.9, e.cam, true);
            hud.finisher(e.name, 'Power combo');
            director.kick(0.45); punch = 1;
        }
        if (REACTIONS[e.type]) hud.banner(REACTIONS[e.type], 0.7);
        if (e.type === 'release' && (e.kind === 'burst' || e.kind === 'wave')) director.kick(0.45);
        if (e.type === 'denied' && e.who === 0) hud.banner(e.why === 'energy' ? 'Not enough energy' : e.why === 'ultimate' ? 'Ultimate not charged' : 'Still cooling down', 0.6);
        if (e.type === 'slam') director.kick(0.3);
        if (e.type === 'ko') { overAt = time + 3.4; slowFor = settings.reducedMotion ? 0 : 1.1; punch = 1; hud.banner(match.boss && e.who === 1 ? `${match.fighters[1].def.name} falls` : 'Knock out!', 2); }
    }
}

function show(id) { for (const s of ['pick', 'pause', 'settings', 'over']) $(s).hidden = s !== id; $('demo').hidden = true; }
function pause() {
    if (mode !== 'fight') return;
    mode = 'pause';
    const me = match.fighters[0].def;
    $('moves').textContent = '';
    for (const [id, label] of ACTIONS) {
        const row = document.createElement('div'), key = document.createElement('kbd'), name = document.createElement('span');
        name.textContent = me.moves[id] && me.moves[id].name ? `${label}: ${me.moves[id].name}` : label;
        key.textContent = settings.keys[id].map(keyName).join(' / ');
        row.append(name, key);
        $('moves').append(row);
    }
    $('routes').replaceChildren(...hud.routes(me));
    audio.stop();
    show('pause');
    $('resume').focus();
}
function resume() { show(null); mode = 'fight'; input.clear(); canvas.focus(); }
function finish() {
    mode = 'over';
    const won = match.winner === 0;
    if (won && !friend) { settings.wins++; save(); audio.on({ type: 'victory' }, match); }
    const boss = match.boss;
    $('result').textContent = won ? (boss ? match.fighters[1].def.won : 'Victory!') : 'Dizzy… this time';
    $('resultNote').textContent = won ? `${match.fighters[0].def.name} wins. Battles won: ${settings.wins}.` : boss && boss.phase > 1 ? `Nobody is hurt. You reached phase ${boss.phase}, and you start again from there.` : 'Nobody is hurt. Lumi shakes it off and wants another go.';
    $('over').querySelector('[data-act="restart"]').textContent = !won && boss && boss.phase > 1 ? `Try phase ${boss.phase} again` : 'Fight again';
    if (friend) {
        $('result').textContent = `Player ${match.winner + 1} wins!`;
        $('resultNote').textContent = `${match.fighters[match.winner].def.name} takes this one. Nobody is hurt, everybody wants another go.`;
        audio.on({ type: 'victory' }, match);
    }
    $('startOver').hidden = !(boss && !won && boss.phase > 1);
    show('over');
    $('over').querySelector('button').focus();
}
function toMenu() {
    mode = 'menu';
    describe();  // the win count may have changed
    hud.hide();
    audio.stop();
    match = null;
    if (physics) { physics.destroy(); physics = null; }
    bossView.hide();
    if (THEMES[arena.id].boss) setArena(settings.arena);
    preview();
    show('pick');
}

// --- choosing a fighter ---------------------------------------------------------------------------------------
let previewT = 0, spin = 0, spinV = 0, zoom = 1, dragging = null;
const still = { x: 0, y: 0, z: 0 };
function preview() {
    clearModels();
    fx.clear();
    dress();
    addModel(FIGHTERS[settings.fighter], lookNow()).snap(0);
    previewT = 0; spin = 0; spinV = 0; signed = '';
}
// The chosen fighter performs when picked, then stands at ease. Picking another cuts it short
let signed = '';
function sound(part, element) { if (signed !== part) { signed = part; audio.on({ type: 'signature', part, element }); } }
function showOff(dt) {
    previewT += dt;
    const f = FIGHTERS[settings.fighter], m = models[0];
    if (!m) return;
    if (!dragging) { spin += spinV; spinV *= Math.pow(0.02, dt); }
    const act = settings.reducedMotion ? { pose: previewT < SIGN.end } : signature(f, previewT);
    if (act.react) sound('moment', f.element);
    if (act.surge !== undefined) {
        if (act.surge < 0.45) { if (signed === 'moment') sound('surge', f.element); }
        else if (signed === 'surge') { sound('burst', f.element); fx.surge(f, still); }
    }
    if (act.pose && signed === 'burst') sound('pose', f.element);
    stage.update(dt, f);
    m.root.position.set(0, 0, 0);
    m.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: spin + Math.sin(time * 0.4) * 0.2, vel: still, grounded: true, guard: 100, hurtFlash: 0, won: false, ...act }, dt, time);
    if (act.react) fx.flourish(act.react.kind, still, act.react.t);
    // A phone held sideways has the menu on the right, so your fighter stands on the left
    if (sideways.matches) {
        const d = Math.max(9, 7 / camera.aspect) * zoom * 1.15;
        camera.position.lerp(menuEye.set(0, 1 + d * 0.14, d), 1 - Math.pow(0.001, dt));
        camera.lookAt(0, 1, 0);
        camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.27, -innerHeight * 0.04, innerWidth, innerHeight);
        return;
    }
    // Fit the fighter into the space the menu leaves free: between the two side columns on a wide window,
    // above the cards on a narrow one
    const box = id => $(id).getBoundingClientRect(), wide = innerWidth >= 900;
    // (measured to the whole play block: a creature has no looks strip to measure)
    const top = wide ? box('where').bottom : box('turnLeft').top - innerHeight * 0.3, bottom = wide ? document.querySelector('#pick .play').getBoundingClientRect().top - 6 : box('turnLeft').top;
    const left = wide ? box('cards').right : 0, right = wide ? box('info').left : innerWidth;
    const free = Math.max(90, bottom - top), middle = bottom - free / 2;
    const d = Math.max(7, 2.9 * innerHeight / (0.65 * free), 5 * innerHeight / Math.max(200, right - left)) * zoom * (f.group ? 1.12 : 1);
    camera.position.lerp(menuEye.set(0, 1 + d * 0.14, d), 1 - Math.pow(0.001, dt));
    camera.lookAt(0, 1, 0);
    camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (left + right) / 2, innerHeight / 2 - Math.max(top + 45, middle), innerWidth, innerHeight);
}
const menuEye = new THREE.Vector3();
function compare() {
    const f = FIGHTERS[settings.fighter], other = settings.rival !== settings.fighter && FIGHTERS[settings.rival], stats = document.createElement('dl');
    for (const [name, value] of Object.entries(f.stats)) {
        const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = name;
        for (const [n, cls, who] of [[value, 'me', f.name], ...(other ? [[other.stats[name], 'them', other.name]] : [])]) {
            const bar = document.createElement('i');
            bar.className = cls;
            bar.style.width = `${n * 20}%`;
            bar.setAttribute('role', 'img');
            bar.setAttribute('aria-label', `${who}: ${name} ${n} of 5`);
            dd.append(bar);
        }
        box.append(dt, dd); stats.append(box);
    }
    return stats;
}
function describe() {
    const f = FIGHTERS[settings.fighter], info = $('info');
    info.textContent = '';
    const name = document.createElement('h2'), title = document.createElement('p'), story = document.createElement('p'), label = document.createElement('span');
    name.textContent = f.name;
    title.className = 'title'; title.textContent = f.title;
    story.className = 'story'; story.textContent = `${f.story} ${f.strength}. ${f.weakness}.`;
    // (a creature's own hide is too dark to read as a heading, so its light is used)
    $('pick').style.setProperty('--tint', '#' + new THREE.Color(f.group ? f.glow : f.color).getHexString());
    $('wins').textContent = settings.wins ? ` · ${settings.wins} ${settings.wins === 1 ? 'win' : 'wins'}` : '';
    const moves = document.createElement('div');
    moves.className = 'row demos';
    label.textContent = 'See a move';
    moves.append(label);
    for (const key of ['signature', 'special', 'ultimate']) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = f.moves[key].name;
        b.disabled = !physicsReady;
        b.addEventListener('click', () => startDemo(key));
        moves.append(b);
    }
    info.append(name, title, story, compare(), moves);
}
function choose(id) {
    settings.fighter = id;
    save();
    check($('cards'), id);
    describe();
    if (match === null) preview();
    drawLooks();
}
let physicsReady = false;
// Arrow keys move within a group of choices; Tab steps past the group
function check(group, id) {
    for (const b of group.querySelectorAll('[role="radio"]')) { const on = b.dataset.id === id; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }
}
function arrows(group) {
    group.addEventListener('keydown', e => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
        if (!step) return;
        const all = [...group.querySelectorAll('[role="radio"]')], next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
        e.preventDefault(); next.focus(); next.click();
    });
}
let grouped = '';
for (const f of Object.values(FIGHTERS)) {
    if ((f.group || 'Lumis') !== grouped) { const h = document.createElement('h3'); h.textContent = grouped = f.group || 'Lumis'; $('cards').append(h); }
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'card'; card.dataset.id = f.id;
    card.setAttribute('role', 'radio');
    card.style.setProperty('--tone', '#' + new THREE.Color(f.accent).multiplyScalar(0.72).getHexString());
    card.style.setProperty('--face', '#' + new THREE.Color(f.color).getHexString());
    const face = document.createElement('span'), name = document.createElement('b'), title = document.createElement('small');
    face.className = 'face'; name.textContent = f.name; title.textContent = f.title;
    card.append(face, name, title);
    card.addEventListener('click', () => choose(f.id));
    $('cards').append(card);
}
for (const [id, d] of Object.entries(DIFFICULTY)) if (id !== 'training') $('difficulty').add(new Option(d.name, id));
$('difficulty').add(new Option('A friend (player 2)', 'friend'));
$('difficulty').value = settings.difficulty === 'training' ? 'normal' : settings.difficulty;
$('difficulty').addEventListener('change', e => { settings.difficulty = e.target.value; save(); });
for (const [id, t] of Object.entries(THEMES)) if (!t.boss) $('arena').add(new Option(t.name, id));
$('arena').value = THEMES[settings.arena] && !THEMES[settings.arena].boss ? settings.arena : 'ember';
$('arena').addEventListener('change', e => { settings.arena = e.target.value; save(); setArena(settings.arena); });
$('rival').add(new Option('Surprise me', 'random'));
for (const f of Object.values(FIGHTERS)) $('rival').add(new Option(f.name, f.id));
$('rival').value = settings.rival;
$('rival').addEventListener('change', e => { settings.rival = e.target.value; save(); describe(); });
arrows($('cards'));
arrows($('looks'));

// Every look as a picture of the fighter wearing it, drawn one a frame so the screen never stalls
const pictured = new Map();
let toPicture = [];
function lookList() {
    const e = FIGHTERS[settings.fighter].element;
    if (FIGHTERS[settings.fighter].group) return [];
    return [['own', 'Own', 'Fighter’s own look'],
        ...TIERS.map(([id, tier]) => [id, skinName(e, id), `${skinName(e, id)} · ${tier} battle skin${id === 'legend' ? ', recolours effects too' : ''}`]),
        ['mine', 'My Lumi', 'My Lumi from the Nook'], ...SKINS.map(k => [k.id, k.name, `${k.name} skin`])];
}
function drawLooks() {
    const def = FIGHTERS[settings.fighter];
    toPicture = [];
    $('looks').textContent = '';
    for (const [id, name, long] of lookList()) {
        const b = document.createElement('button'), img = document.createElement('img'), label = document.createElement('span');
        b.type = 'button'; b.dataset.id = id; b.title = long;
        b.setAttribute('role', 'radio'); b.setAttribute('aria-label', long);
        if (id === 'legend') b.className = 'legend';
        img.alt = ''; label.textContent = name;
        const key = id === 'own' || TIERS.some(t => t[0] === id) ? `${def.id}|${id}` : id;
        if (pictured.has(key)) img.src = pictured.get(key); else toPicture.push({ def, id, key, img });
        b.append(img, label);
        b.addEventListener('click', () => { settings.look = id; save(); checkLook(); preview(); });
        $('looks').append(b);
    }
    const none = !!def.group;
    $('looks').closest('.skins').hidden = none;
    if (!none) checkLook();
}
function checkLook() {
    check($('looks'), settings.look);
    const now = lookList().find(l => l[0] === settings.look);
    $('lookName').textContent = now[2];
    const b = $('looks').querySelector('[aria-checked="true"]');
    $('looks').scrollLeft = b.offsetLeft - $('looks').offsetLeft - $('looks').clientWidth / 2 + b.offsetWidth / 2;
}
let picturedAt = 0;
function pictureOne() {
    if (performance.now() - picturedAt < 120) return;  // spaced out, so the performance stays smooth meanwhile
    picturedAt = performance.now();
    const next = toPicture.shift();
    if (!next) return;
    pictured.set(next.key, portraits(next.def, resolveLook(next.id, next.def.element), 112, 104, { reach: 3.9 }));
    next.img.src = pictured.get(next.key);
}

// Drag to turn the fighter round, scroll or pinch buttons to come closer
canvas.addEventListener('pointerdown', e => { if (mode === 'menu') { dragging = e.clientX; spinV = 0; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', e => { if (dragging === null) return; spinV = (e.clientX - dragging) * 0.012; spin += spinV; dragging = e.clientX; });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { dragging = null; });
const zoomBy = step => { zoom = Math.min(1.25, Math.max(0.6, zoom + step)); };
$('pick').addEventListener('wheel', e => { if (e.target.closest('#looks')) { $('looks').scrollLeft += e.deltaY; return; } if (!e.target.closest('#info, #cards, select')) zoomBy(Math.sign(e.deltaY) * 0.08); }, { passive: true });
canvas.addEventListener('wheel', e => { if (mode === 'menu') zoomBy(Math.sign(e.deltaY) * 0.08); }, { passive: true });
$('turnLeft').addEventListener('click', () => { spin -= 0.6; });
$('turnRight').addEventListener('click', () => { spin += 0.6; });
$('zoomIn').addEventListener('click', () => zoomBy(-0.15));
$('zoomOut').addEventListener('click', () => zoomBy(0.15));
$('demoStop').addEventListener('click', endDemo);

// --- settings panel -------------------------------------------------------------------------------------------
const OPTIONS = [['audio', 'Sound effects', 'check'], ['music', 'Battle music', 'check'], ['volume', 'Effects volume', 'range'], ['musicVolume', 'Music volume', 'range'], ['ambienceVolume', 'Wind and place volume', 'range'], ['shake', 'Camera shake', 'range'], ['flash', 'Flash brightness', 'range'],
    ['reducedMotion', 'Reduce motion', 'check'], ['cinematics', 'Ultimate cutscenes', 'check'], ['contrast', 'High contrast interface', 'check'], ['quality', 'Graphics', 'select'],
    ['fps30', 'Limit to 30 frames a second', 'check'], ['touch', 'Touch controls', 'select'], ['touchSize', 'Button size', 'range', 0.8, 1.3], ['touchSee', 'Button strength', 'range', 0.4, 1], ['leftHanded', 'Left-handed buttons', 'check'], ['vibrate', 'Vibrate on hits', 'check']];
const CHOICES = { quality: Object.keys(QUALITY), touch: ['auto', 'on', 'off'] };
function drawSettings() {
    $('options').textContent = '';
    for (const [key, label, type, low = 0, high = 1] of OPTIONS) {
        const row = document.createElement('label'), name = document.createElement('span');
        name.textContent = label;
        let box;
        if (type === 'select') { box = document.createElement('select'); for (const q of CHOICES[key]) box.add(new Option(q[0].toUpperCase() + q.slice(1), q)); box.value = settings[key]; }
        else { box = document.createElement('input'); box.type = type === 'check' ? 'checkbox' : 'range'; if (type === 'check') box.checked = settings[key]; else { box.min = low; box.max = high; box.step = 0.1; box.value = settings[key]; } }
        box.addEventListener('change', () => { settings[key] = type === 'check' ? box.checked : type === 'range' ? Number(box.value) : box.value;
            save(); applyQuality();
        });
        row.append(name, box);
        $('options').append(row);
    }
    $('keys').textContent = '';
    $('keysTitle').hidden = $('keys').hidden = $('resetKeys').hidden = touching();
    for (const [id, label] of ACTIONS) {
        const row = document.createElement('div'), name = document.createElement('span'), button = document.createElement('button');
        name.textContent = label;
        button.type = 'button';
        button.textContent = settings.keys[id].map(keyName).join(' / ');
        button.addEventListener('click', e => {
            e.stopPropagation();
            button.textContent = 'Press a key…';
            input.listen(code => {
                if (code !== 'Escape') {
                    for (const [other] of ACTIONS) settings.keys[other] = settings.keys[other].map(c => (c === code && other !== id ? settings.keys[id][0] : c));  // swap, never double up
                    settings.keys[id] = [code];
                    save();
                }
                drawSettings();
            });
        });
        row.append(name, button);
        $('keys').append(row);
    }
}
addEventListener('pointerdown', e => { if (!$('settings').hidden && e.target.closest('#keys') === null) input.listen(null); }, true);
let settingsFrom = 'pick';
addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#touch, .view')) audio.ui(); });
document.querySelectorAll('[data-open="settings"]').forEach(b => b.addEventListener('click', () => { settingsFrom = mode === 'pause' ? 'pause' : 'pick'; drawSettings(); show('settings'); $('closeSettings').focus(); }));
$('closeSettings').addEventListener('click', () => { input.listen(null); show(settingsFrom); if (match && settingsFrom === 'pause') { match.fighters[0].prev = {}; } });
$('resetKeys').addEventListener('click', () => { settings.keys = defaultKeys(); save(); drawSettings(); });

// --- buttons --------------------------------------------------------------------------------------------------
$('fight').addEventListener('click', () => startMatch(settings.difficulty));
$('train').addEventListener('click', () => startMatch('training'));
$('bossFight').addEventListener('click', () => startMatch(settings.difficulty, false, 1, 'warden'));
$('titanFight').addEventListener('click', () => startMatch(settings.difficulty, false, 1, 'colossus'));
$('serpentFight').addEventListener('click', () => startMatch(settings.difficulty, false, 1, 'serpent'));
$('startOver').addEventListener('click', () => startMatch(settings.difficulty, false, 1));
$('random').addEventListener('click', () => { const ids = Object.keys(FIGHTERS); choose(ids[Math.floor(Math.random() * ids.length)]); });
$('resume').addEventListener('click', resume);
$('pauseBtn').addEventListener('click', pause);
document.querySelectorAll('[data-act="restart"]').forEach(b => b.addEventListener('click', () => startMatch(match.training ? 'training' : settings.difficulty, true, match.boss ? match.boss.phase : 0)));
document.querySelectorAll('[data-act="quit"]').forEach(b => b.addEventListener('click', toMenu));
$('pads').addEventListener('click', () => parent.postMessage({ lumiPads: 'invite' }, location.origin));
$('leave').addEventListener('click', () => parent.postMessage({ lumiBattle: 'leave' }, location.origin));
$('phone').addEventListener('click', () => parent.postMessage({ lumiBattle: 'phone' }, location.origin));
// Both only mean something inside Lumi's window
$('leave').hidden = $('phone').hidden = $('pads').hidden = parent === window;
addEventListener('pointerdown', () => audio.unlock(), true);
// On a phone, two fingers or a quick double tap must never zoom the page
if (onPhone) {
    for (const type of ['gesturestart', 'gesturechange', 'dblclick']) addEventListener(type, e => e.preventDefault(), { passive: false });
    addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}
canvas.addEventListener('pointerdown', () => director.skip());
addEventListener('keydown', e => {
    if ((e.code === 'Space' || e.code === 'Enter') && director.cinematic) director.skip();
    if (mode === 'demo') { if (e.code === 'Escape') endDemo(); return; }
    if (e.code === 'Escape') { if (!$('settings').hidden) $('closeSettings').click(); else if (mode === 'pause') resume(); else if (mode === 'fight' && e.target !== canvas) pause(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', () => pause());

// --- a controller in the menus: the pad or stick moves between buttons, A presses ------------------------------
let padWas = [];
let otherWas = 0;
function padMenu() {
    const [pad, other] = allPads();
    if (!pad) return;
    // With two players, the second one's stick picks the second fighter
    const way = other && settings.difficulty === 'friend' && !$('pick').hidden ? Math.sign(Math.trunc((other.axes[0] || 0) * 1.7)) : 0;
    if (way && way !== otherWas) { const list = $('rival'); list.selectedIndex = (list.selectedIndex + way + list.length) % list.length; list.dispatchEvent(new Event('change')); }
    otherWas = way;
    const b = i => !!(pad.buttons[i] && pad.buttons[i].pressed), x = pad.axes[0] || 0, y = pad.axes[1] || 0;
    const now = [b(14) || b(12) || x < -0.6 || y < -0.6, b(15) || b(13) || x > 0.6 || y > 0.6, b(0)];
    const hit = now.map((on, i) => on && !padWas[i]);
    padWas = now;
    if (mode === 'versus') { if (hit[2]) versus.skip(); return; }
    const screen = ['settings', 'pause', 'over', 'pick'].map($).find(s => !s.hidden);
    if (!screen || !hit.some(Boolean)) return;
    const all = [...screen.querySelectorAll('button, select, input')].filter(el => !el.disabled && el.offsetParent && el.tabIndex >= 0 || el.getAttribute('role') === 'radio');
    const at = all.indexOf(document.activeElement);
    if (hit[2]) { (all[at] || (screen.id === 'pick' ? $('fight') : all[0])).click(); }  // nothing chosen yet: the big button
    else if (at < 0 && screen.id === 'pick') $('fight').focus();
    else all[(Math.max(at, hit[0] ? 0 : -1) + (hit[0] ? -1 : 1) + all.length) % all.length].focus();
}

// --- the loop -------------------------------------------------------------------------------------------------
function frame(now) {
    requestAnimationFrame(frame);
    if (settings.fps30 && now - last < 31) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (document.hidden) return;
    padMenu();
    if (mode === 'versus') return;  // the screen covers the arena, which is being made ready
    if (mode === 'pause') { touch.show(false); return; }  // nothing moves, nothing is redrawn
    // Upright there is no room for the controls: wait until the phone is turned
    if (mode === 'fight' && touching() && upright.matches) { pause(); return; }
    touch.show(touching() && !!match && mode === 'fight');
    if (match && mode !== 'demo') touch.update(match);
    time += dt;
    if (mode === 'fight') adapt(dt);

    if (match && camera.view) camera.clearViewOffset();
    if (match) {
        if (mode === 'demo' && !director.cinematic) demo.t++;
        const [mine, theirs] = seats(), read = input.read(director.yaw, mine), guest = friend ? second.read(director.yaw, theirs) : null;
        if ((read.pause || guest && guest.pause) && mode === 'fight') { pause(); return; }
        if (guest && guest.lock) match.fighters[1].locked = !match.fighters[1].locked;
        if (mode === 'fight') tellPhones(time);
        if (read.lock) { locked = !locked; match.fighters[0].locked = locked; hud.banner(locked ? 'Locked on' : 'Free aim', 0.7); }
        director.rotate && read.turn && director.rotate(read.turn);
        // An ultimate's close-up holds the match for a moment
        if (!director.cinematic) {
            slowFor -= dt;
            acc += slowFor > 0 ? dt * 0.3 : dt;
            while (acc >= TICK) {
                previous = match.fighters.map(f => ({ ...f.pos }));
                if (mode === 'demo') for (const e of match.step(demoInputs())) { fx.on(e, match); audio.on(e, match); if (e.type === 'cast' && e.key === 'ultimate') director.hero(match.fighters[0]); if (e.type === 'hit') { hurtFlash[e.who] = 0.09; squash[e.who] = e.big ? 1 : 0.6; director.kick(e.big ? 0.3 : 0.08); } }
                else handle(match.step([mode === 'fight' ? read.buttons : idle, guest && mode === 'fight' ? guest.buttons : rival(match, 1)]));
                acc -= TICK;
                if (director.cinematic) { acc = 0; break; }
            }
            if (match.training) { const d = match.fighters[1]; if (d.state === 'free' && d.hp < 100) d.hp = Math.min(100, d.hp + dt * 12); match.fighters[0].ult = Math.min(100, match.fighters[0].ult + dt * 9); }
        }
        const blend = acc / TICK;  // draw between the last two ticks, so motion is smooth at any frame rate
        match.fighters.forEach((f, i) => {
            const a = previous[i] || f.pos, jumped = Math.hypot(f.pos.x - a.x, f.pos.y - a.y, f.pos.z - a.z) > 3, u = jumped ? 1 : blend;
            models[i].root.position.set(a.x + (f.pos.x - a.x) * u, a.y + (f.pos.y - a.y) * u, a.z + (f.pos.z - a.z) * u);
            models[i].root.visible = !f.def.fixed && !(f.safe > 0 && f.state === 'free' && Math.floor(time * 12) % 2);
            hurtFlash[i] -= dt;
            models[i].animate(viewOf(f, { hurtFlash: hurtFlash[i] * settings.flash, won: match.winner === i, away: !!(f.def.boss && match.boss.shield) }), match.frozenByHit ? dt * 0.1 : dt, time);
            // Struck bodies flatten and spring back; while the hit holds, they shiver
            const s = settings.reducedMotion ? 0 : (squash[i] = Math.max(0, squash[i] - (match.frozenByHit ? 0 : dt * 6))) * (f.def.boss ? 0.25 : 1);
            models[i].root.scale.set(1 + s * 0.22, 1 - s * 0.26, 1 + s * 0.22);
            if (s && match.frozenByHit) models[i].root.position.x += Math.sin(time * 90) * 0.06 * s;
        });
        director.update(dt, match.fighters, locked, physics, camera.aspect, match.winner);
        // Between phases the camera circles the Warden; any press moves on
        const boss = match.boss;
        if (boss && boss.scene && match.fighters[1].def.fixed && settings.cinematics && !settings.reducedMotion) {
            const u = 1 - boss.scene / boss.sceneLong, a = 0.55 - u * 1.1, far = (24 - u * 7) * Math.max(1, 1.2 / camera.aspect);
            camera.position.set(Math.sin(a) * far, 3 + u * 6, -8 + Math.cos(a) * far);
            camera.lookAt(0, 5.5, -9);
        } else if (boss && boss.scene && settings.cinematics && !settings.reducedMotion) {
            const g = match.fighters[1], u = 1 - boss.scene / boss.sceneLong, a = g.face + 0.9 - u * 1.8, far = (10 - u * 3) * Math.max(1, 1.2 / camera.aspect);
            camera.position.set(g.pos.x + Math.sin(a) * far, g.pos.y + 1.4 + u * 2.4, g.pos.z + Math.cos(a) * far);
            camera.lookAt(g.pos.x, g.pos.y + 2.3, g.pos.z);
        }
        bossView.update(match, time, settings.reducedMotion, settings.contrast, camera);
        punch = Math.max(0, punch - dt * 5);
        const fov = 36 - (settings.reducedMotion ? 0 : punch * 3.5 * settings.shake);
        if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
        match.fighters.forEach((f, i) => { if (director.blocks(f.pos)) models[i].root.visible = false; });
        arena.clearView(camera.position, match.fighters.map(f => f.pos));
        if (mode !== 'demo') hud.update(dt, match, camera, locked);
        arena.update(time, physics.movers(), physics.crates.map(physics.crateState), settings.reducedMotion, match.wind, match.tide, match.floes, match.ground, match.crystals, match.fighters);
            scene.userData.radius = match.safeRadius;
        fx.update(dt, match, time, director.cinematic);
        audio.music(match, mode === 'fight');
        audio.ambience(match, mode === 'fight' || mode === 'demo', arena.id);
        if (mode === 'fight' && overAt && time > overAt) finish();
        if (mode === 'demo') {
            // Over once the move has played out and nothing of it is left in the arena
            const busy = demo.t < 60 || match.fighters[0].state === 'attack' || match.shots.length || match.traps.length || match.zones.length || match.fighters[0].shield > 0 && demo.t < 220 || match.fighters[0].boost > 0 && demo.t < 300;
            demo.idle = busy ? 0 : demo.idle + dt;
            if (demo.idle > 1.4) endDemo();
        }
    } else {
        pictureOne();
        showOff(dt);
        arena.update(time, null, [], settings.reducedMotion);
        fx.update(dt, { fighters: [], shots: [], traps: [], patches: [], zones: [] }, time);
    }
    renderer.render(scene, camera);
    efx.draw(camera);
}

// --- start ----------------------------------------------------------------------------------------------------
applyQuality();
choose(settings.fighter);
// Build every effect's shaders now, so the first performance on this screen does not stall
efx.ready.then(() => { if (mode !== 'menu') return; fx.warm(renderer); warmCreatures(); renderer.compile(scene, camera); efx.warm(camera); });
// The other places are painted in the background, one after another, so picking one does not wait
(async () => { for (const id of Object.keys(THEMES)) await prepare(id); })();
// A creature's body takes a while to sculpt and shade the first time, so that happens while the screen loads
function warmCreatures() {
    for (const def of Object.values(FIGHTERS).filter(f => f.group)) {
        const m = buildFighter(def);
        scene.add(m.root);
        renderer.compile(scene, camera);
        renderer.render(scene, camera);
        scene.remove(m.root);
        freeFighter(m.root);
    }
}
for (const id of ['fight', 'train', 'bossFight', 'titanFight', 'serpentFight']) $(id).disabled = true;
loadJolt().then(() => {
    $('loading').textContent = '';
    physicsReady = true;
    describe();
    for (const id of ['fight', 'train', 'bossFight', 'titanFight', 'serpentFight']) $(id).disabled = false;
    parent.postMessage({ lumiBattle: 'ready' }, location.origin);
}).catch(error => {
    $('loading').textContent = 'The physics engine could not start on this PC, so the arena cannot open.';
    parent.postMessage({ lumiBattle: 'failed', why: String(error && error.message || error).slice(0, 80) }, location.origin);
});
requestAnimationFrame(frame);

window.battleDebug = {
    get match() { return match; }, get mode() { return mode; }, settings, start: startMatch, pause, resume,
    renderer, choose, scene, camera, efx, apply: applyQuality, get autoStep() { return step; }, get arena() { return arena.id; },
};
