// Aqua Adventures: menus, saving, and the loop around the fixed-step physics and swimmer.
import { buildSea, sea, waterOf, skyOf, WATER_LAYER, FRONT_LAYER, UNDER_LAYER } from './sea.js';  // first: it teaches every material about water
import { TICK, START, PEOPLE, shells, floorAt, inKingdom, LAGOON_SHELLS, PALE, CHEST, HEART, GATE, ROOM, VAULT, CHIMES, DIGS, PARTS, IRON, COINS, LAMP, BERTHS, inTrench, shoreOf, smooth, shellArea, inCity, CITY, KINGDOM_SHELLS, CITY_SHELLS, CAVES, CAVE_SHELLS, inTropics, LANDING, TROPIC_SHELLS, ABYSS_SHELLS, OLD_SHELLS, dive } from './world.js';
import { createRegions, ZONES, hidden } from './regions.js';
import { buildDeep, anglerMesh, motherMesh, chainPortrait, angelfishMesh, wormPortrait, wanderMesh, oarPortrait } from './deepsea.js';
import { buildSky, skyWhale, skyRay } from './skyview.js';
import { ANGLERS, anglerAt, motherAt, CHAIN, chainAt, ANGELS, angelAt, WORMS } from './abyss.js';
import { wanderAt, OARS, oarAt } from './oldsea.js';
import { skyWhaleAt, RAYS, skyRayAt, PUFFS, puffAt } from './skywater.js';
import { FOLK } from './folk.js';
import { buildKit } from './kit.js';
import { buildCompany, friendMesh } from './company.js';
import { gemMesh } from './crystals.js';
import { createPlay, DIAL, POSES } from './play.js';
import { tidy } from './extras.js';
import { warmShaders } from './warm.js';
import { buildWeather, lampjellyMesh } from './weatherview.js';
import { LAMPJELLIES, lampjellyAt } from './nightlife.js';
import { WATCHERS, PAGES, WHEELS, GLOBE, DOORS, STAR, DRAGON, dragonAt } from './city.js';
import { buildAtlantis } from './atlantis.js';
import { MIRRORS, GEMS, HOARD, CURTAIN, SEAL, GREAT, FALL, SNAILS, snailAt, underHill } from './caves.js';
import { buildCaves, snailMesh } from './crystals.js';
import { FALLS, STONES, stoneNear, LANTERNS, FISHING, CATCH, fishingNear, createFishing, DOLPHINS, dolphinAt, HERMITS, hermitAt } from './tropics.js';
import { buildIslands, dolphinMesh, hermitMesh } from './islands.js';
import { waterAt, wind } from './waves.js';
import { skyAt, hourAt, createWeather, DAY, MORNING, WEATHERS } from './heavens.js';
import { createPhysics } from './physics.js';
import { createSwimmer, CENTRE } from './swimmer.js';
import { createBoat, createSub, BOAT, SUB } from './craft.js';
import { buildHarbour } from './harbour.js';
import { createSchool, SCHOOLS } from './fish.js';
import { buildScenery, fishMesh } from './scenery.js';
import { createReef } from './reeflife.js';
import { buildCreatures } from './creatures.js';
import { buildKingdom, turtleMesh, jellyMesh, mantaMesh, whaleMesh } from './kingdom.js';
import { TURTLES, RIDE, createTurtle, createNeighbours, paleNear, whaleAt, jellyAt, mantaAt, JELLIES, MANTAS } from './life.js';
import { NAMES, QUESTS, RELICS, MAPS, CREATURES, PLACES, NOTES, known, clean, talk, wants, errand, digNear, personAt, coinNear, GIFTS, createChimes, createWatchers, createWheels, watcherNear, pageNear, wheelNear, PAGE_TEXT, createMirrors, mirrorNear, GEM_TEXT } from './story.js';
import { buildPeople, CHIME_COLORS, crabMesh, marlowMesh, octopusMesh, seahorseMesh, relicMesh, puffinMesh, golemMesh, nautilusMesh, angelMesh, axolotlMesh, batMesh, otterMesh, geckoMesh, capybaraMesh } from './people.js';
import { createJournal } from './journal.js';
import { createFx } from './fx.js';
import { createCamera } from './camera.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createTouch } from './touch.js';
import { createGuide } from './guide.js';
import { createSwimPose, leaveWater } from './swim-pose.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { SKINS, resolveLook } from '../../battle/js/skins.js';

const THREE = window.THREE, $ = id => document.getElementById(id), SAVE = 'lumiAqua';

// --- what is remembered ---------------------------------------------------------------------------------------
const defaults = { sound: false, music: true, volume: 0.7, look: 1, invert: false, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, quality: 'auto', tuned: 2, hours: true, skin: 'mine', found: [], learned: [], woken: [], chest: false, seen: [], log: [], follow: '', friend: '', look_: 0, stands: [], door: [], best: [], photos: [], guide: true, touch: 'auto', touchSize: 1, leftHanded: false };
const settings = { ...defaults, particles: 1, prism: false };
try { const kept = JSON.parse(localStorage.getItem(SAVE)) || {}; for (const k in defaults) if (typeof kept[k] === typeof defaults[k] && Array.isArray(kept[k]) === Array.isArray(defaults[k])) settings[k] = kept[k]; } catch (e) {}
settings.found = [...new Set(settings.found.filter(i => Number.isInteger(i) && i >= 0 && i < shells.length))];
settings.woken = [...new Set(settings.woken.filter(i => Number.isInteger(i) && i >= 0 && i < PALE.length))];
for (const k of ['learned', 'seen']) settings[k] = settings[k].filter(x => typeof x === 'string');
settings.log = clean(settings.log); tidy(settings);
if (settings.skin !== 'mine' && !SKINS.some(s => s.id === settings.skin)) settings.skin = 'mine';
const save = () => { const out = {}; for (const k in defaults) out[k] = settings[k]; try { localStorage.setItem(SAVE, JSON.stringify(out)); } catch (e) {} };

// --- scene ----------------------------------------------------------------------------------------------------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.autoClear = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(); scene.autoUpdate = false;  // draw() places everything once for its three passes
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
const water = buildSea(scene), scenery = buildScenery(scene, settings.found), fx = createFx(scene, water, settings), audio = createAudio(settings);
const kingdom = buildKingdom(scene, scenery.addStill, settings), life = { turtles: TURTLES.map(createTurtle), neighbours: createNeighbours() };
const small = createReef({ anemones: kingdom.anemones }), creatures = buildCreatures(scene, small), giants = [];
let facts = known(settings.log, settings.found, settings.woken);  // what story.js needs to know
const people = buildPeople(scene, scenery.addStill, facts), chimes = createChimes(facts.has('door'));
const harbour = buildHarbour(scene, scenery.addStill);
const watchers = createWatchers(facts.has('palace')), wheels = createWheels(WHEELS.map((w, i) => i).filter(i => facts.has('wheel:' + i))), atlantis = buildAtlantis(scene, scenery.addStill, facts);
const puzzles = { curtain: createMirrors('curtain', facts.has('curtain')), crystal: createMirrors('crystal', facts.has('crystal')) }, caves = buildCaves(scene, scenery.addStill, facts);
const fishing = createFishing(id => facts.has('fish:' + id), () => facts.has('bell')), islands = buildIslands(scene, scenery.addStill, facts);
const make = (kind, id) => pictured(kind, id), kit = buildKit(scene), company = buildCompany(scene, scenery.addStill, make);
const skies = buildWeather(scene);
const deepsea = buildDeep(scene, scenery.addStill, facts), skyview = buildSky(scene, scenery.addStill, facts);
const schools = SCHOOLS.map((d, i) => createSchool(d, 11 + i));

// plants: share of what grows that is drawn. reach: metres at which the water has hidden things anyway
const LEVELS = [
    { ratio: 0.6, shadow: 0, particles: 0.4, shafts: 0, shadowEvery: 2, plants: 0.55, reach: 52 }, { ratio: 0.8, shadow: 1024, particles: 0.7, shafts: 1, shadowEvery: 3, plants: 0.75, reach: 56 },
    { ratio: 1, shadow: 1024, particles: 1, shafts: 1, shadowEvery: 3, plants: 1, reach: 70 }, { ratio: 1.5, shadow: 2048, particles: 1.3, shafts: 1, shadowEvery: 1, plants: 1, reach: 85 }, { ratio: 2, shadow: 2048, particles: 1.5, shafts: 1, shadowEvery: 1, plants: 1, reach: 95 },
];
const QUALITY = { auto: null, low: 0, medium: 1, high: 3, ultra: 4 };
let auto = Math.min(2, Math.max(0, Math.round(settings.tuned))), level = LEVELS[auto],  // Auto starts where this PC settled last time
    frames = 0, spent = 0, picture = null;
function applyQuality() {
    level = LEVELS[QUALITY[settings.quality] ?? auto];
    settings.particles = level.particles; scenery.thin(level.plants); sea.uReach.value = level.reach;
    renderer.setPixelRatio(Math.min(level.ratio, devicePixelRatio * Math.min(1, level.ratio)));
    if (renderer.shadowMap.enabled !== !!level.shadow) { renderer.shadowMap.enabled = !!level.shadow; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
    const s = scenery.sun.shadow;
    if (level.shadow && s.mapSize.x !== level.shadow) { s.mapSize.set(level.shadow, level.shadow); if (s.map) { s.map.dispose(); s.map = null; } }
    resize();
}
function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / Math.max(1, innerHeight); camera.updateProjectionMatrix();
    const w = canvas.width, h = canvas.height;
    if (picture) picture.dispose();
    picture = new THREE.DataTexture(null, w, h, THREE.RGBFormat);  // the scene without water, copied each frame
    picture.minFilter = picture.magFilter = THREE.LinearFilter; picture.generateMipmaps = false; picture.needsUpdate = true;
    sea.uScene.value = picture; sea.uSize.value.set(w, h); sea.uPix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / h;
    fx.resize(h, camera.fov);
}
addEventListener('resize', resize);
// Auto looks at two seconds of play at a time and asks whether most frames were slow, so one hitch does not count.
// It steps down when they were, and after a good while tries one step up again. A step that did not help is taken back:
// then the limit is the screen, not the drawing
const SLOW = 0.0215;
let slow = 0, good = 0, trial = 0, before = 0, wait = 3, settled = false;
function move(by) { auto += by; settings.tuned = auto; save(); applyQuality(); }
function adapt(dt) {
    if (settings.quality !== 'auto' || dt > 0.12) return;
    if ((wait -= dt) > 0) return;  // the first moments after a start or a change are never typical
    frames++; spent += dt; if (dt > SLOW) slow++;
    if (spent < 2) return;
    const each = spent / frames, bad = slow > frames * 0.55;
    spent = frames = slow = 0;
    if (trial > 0) { trial = 0; if (bad) { move(-1); settled = true; wait = 1; } return; }  // the step up was too much
    if (before) { const helped = each < before * 0.92; before = 0; if (!helped) { move(1); good = -99; wait = 1; return; } }
    good = bad ? Math.min(good, 0) : good + 1;
    if (bad && auto > 0 && good > -50) { before = each; move(-1); wait = 0.6; }
    else if (good >= 6 && auto < 2 && !settled) { good = 0; trial = 1; move(1); wait = 1; }
}
// One picture of the world, one copy of it, then the water that bends the copy, then what is on our side of it
const corner = new THREE.Vector2(0, 0);
let drawn = 0;
const span = new THREE.Box3(), hid = [];
// How far a thing reaches from where it stands, measured once
function sizeOf(o) {
    if (o.userData.span === undefined) { o.updateMatrixWorld(); span.setFromObject(o); const p = o.position; o.userData.span = span.isEmpty() ? 1e6 : Math.hypot(Math.max(span.max.x - p.x, p.x - span.min.x), Math.max(span.max.y - p.y, p.y - span.min.y), Math.max(span.max.z - p.z, p.z - span.min.z)) * 1.4; }
    return o.userData.span;
}
// Whatever stands beyond what the water lets through is left out of the picture
function hideFar() {
    const e = camera.position, wet = sea.uUnder.value > 0.5, limit = wet ? level.reach + 8 : level.reach * 0.9;
    for (const c of scene.children) {
        if (!c.visible || c.isLight || c.isInstancedMesh || !c.matrixAutoUpdate) continue;
        const p = c.position, d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); if (d < limit) continue;
        const r = sizeOf(c); if (d - r > limit && p.y + r < -0.5) { c.visible = false; hid.push(c); }
    }
}
function draw() {
    hideFar();
    scenery.fill.position.copy(camera.position); scenery.fill.target.position.copy(model.root.position);
    for (const c of scene.children) if (c.visible) c.updateMatrixWorld();  // what is hidden need not be placed
    sea.uEye.value.copy(camera.position);
    renderer.clear();
    fx.uSide.value = 0; camera.layers.set(UNDER_LAYER); renderer.shadowMap.needsUpdate = drawn++ % level.shadowEvery === 0; renderer.render(scene, camera);
    renderer.copyFramebufferToTexture(corner, picture);
    camera.layers.set(WATER_LAYER); renderer.render(scene, camera);
    fx.uSide.value = 1; camera.layers.set(FRONT_LAYER); renderer.render(scene, camera);
    for (const c of hid) c.visible = true; hid.length = 0;
}

// --- Lumi -----------------------------------------------------------------------------------------------------
const DEF = { element: 'ice', color: 0xFFD9C4, accent: 0x5BE0E6, glow: 0x9FF3FF };
let model = null, pose = null, wasWet = false, happy = 0;
function dress() {
    if (model) scene.remove(model.root);
    model = buildLumi(DEF, resolveLook(settings.skin)); pose = createSwimPose(model); wasWet = false;
    scene.add(model.root);
    // one ordinary frame first: it puts away the parts only the Battle Realm uses
    model.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, hurtFlash: 0, won: false, react: null }, 0.016, 0);
    if (lumi) model.snap(lumi.yaw);
}

let boat = null, sub = null, aboard = '', inside = false, scooter = false, wasBoat = {}, wasSub = {}, dark = 0, ping = 0;  // aboard: '', 'boat' or 'sub'. inside: looking out of its window
let below = false, cave = 0, pouring = 0;  // under the hollow hill, and the same eased from 0 to 1
let lostness = 0, abyssal = 0, sky_ = 0;  // the Forgotten Ocean, the Abyss and the Skywater Islands, eased from 0 to 1
let sunny = false, isle = 0;  // the same for Tropical Paradise, above the water too
let old = false, ruins = 0;  // the same for Sunken Atlantis
let there = false, reef = 0, riding = null, singing = false;  // there: in the Coral Kingdom. reef: the same, eased from 0 to 1
let mode = 'menu', physics = null, lumi = null, cam = null, time = 0, acc = 0, last = performance.now(), was = { x: 0, y: 0, z: 0 }, propsWas = [];
const input = createInput(canvas, settings, { onLock: on => { if (!on && mode === 'play') pause(); } });

// --- hints: each is shown until you have done it once ---------------------------------------------------------
const HINTS = {
    walk: ['W A S D', 'to walk. Click, then move the mouse to look'], swim: ['Shift', 'to swim faster'], dive: ['C', 'to dive'],
    under: ['W', 'swims where you look. Space up, C down'], burst: ['Q', 'for a burst of speed'], leap: ['Shift + W', 'up at the surface to leap out'], take: ['E', 'to pick it up'], ride: ['E', 'to ride the turtle'], off: ['E', 'to let go. Look and press W to steer'], wake: ['Q', 'to spin, and wake this pale coral'], bloom: ['Q', 'to spin, and tell this flower it is morning'], bell: ['E', 'to ring the cloud bell'], ship: ['E', 'to ring the ship\'s bell'], race: ['E', 'to race Zip through the rings'], show: ['E', 'to put one of your finds on this stand'], dial: ['E', 'to turn the sundial, and the day with it'], lamp: ['E', 'to touch this lamp. Its neighbours change too'], wander: ['E', 'to ride on Wander'], glide: ['Space', 'held in the air, opens the leaf glider'], hop: ['Space', 'again in the air, for a bubble jump'], dig: ['Q', 'to spin, and dig here'], ring: ['Q', 'to spin, and ring this stone'], talk: ['E', () => `to talk to ${NAMES[personNear()] || 'somebody'}`], throw: ['E', 'to throw it'], sail: ['E', 'to climb into the boat'], dock: ['E', 'to step out'], steer: ['W A S D', 'to sail and steer. Shift for more wind'], board: ['E', 'to climb into Bubble'], pilot: ['W', 'goes where you look. Space up, C down, V to look out'], coin: ['Q', 'to spin, and dig here'], read: ['E', 'to read the stone page'], turn: ['E', 'to turn this watcher. The next one turns with it'], mirror: ['E', 'to turn the mirror, and the light with it'], push: ['Q', () => (wheels.speed[wheelNear(lumi.x, lumi.y, lumi.z)] > 0.1 ? 'to spin again, before it slows down' : 'to spin, and push the wheel')], zoom: ['F', 'for the sea scooter'], roll: ['E', 'to roll the stone out of the brook'], fish: ['E', 'to throw the ribbon in'],
    pull: ['E', () => ({ bite: 'now! Pull!', up: 'Hello, you!' }[fishing.state] || 'to pull, once the float goes right under. Walk away to stop')],
};
let hint = '', hintFor = 0;
const learn = id => { if (!settings.learned.includes(id)) { settings.learned.push(id); save(); } };
function wantHint() {
    if (talking) return '';
    if (riding) return 'off';
    if (aboard === 'boat') return settings.learned.includes('steer') ? (boat.tied || boat.berthNear()) && Math.abs(boat.speed) < 2 ? 'dock' : '' : 'steer';
    if (aboard === 'sub') return settings.learned.includes('pilot') ? '' : 'pilot';
    if (fishing.at >= 0) return 'pull';
    if (personNear()) return 'talk';
    if (physics.held) return 'throw';
    if (pageHere() >= 0) return 'read'; if (watcherHere() >= 0) return 'turn'; if (mirrorHere() >= 0) return 'mirror'; if (wheelHere() >= 0) return 'push'; if (stoneHere() >= 0) return 'roll'; if (fishHere() >= 0) return 'fish';
    if (craftNear()) return craftNear() === 'boat' ? 'sail' : 'board';
    if (lumi.mode !== 'land' && coinHere() >= 0) return 'coin';
    if (lumi.mode === 'under') { if (digNear(lumi.x, lumi.y, lumi.z, facts)) return 'dig'; if (facts.has('on:door') && chimeNear() >= 0) return 'ring'; if (paleNear(lumi.x, lumi.y, lumi.z, settings.woken) >= 0) return 'wake'; if (turtleNear() && !settings.learned.includes('ride')) return 'ride'; }
    const free = id => !settings.learned.includes(id), odd = regions && regions.near(lumi.mode === 'under') || play && play.hint(); if (odd) return odd; if (regions && regions.wanderNear(lumi.mode === 'under')) return 'wander'; if (lumi.aloft && facts.has('glider') && free('glide')) return 'glide'; if (lumi.aloft && facts.has('hop') && free('hop')) return 'hop';
    if (lumi.mode === 'land') return free('walk') ? 'walk' : physics.reach(lumi.x, lumi.y + CENTRE, lumi.z) && free('take') ? 'take' : '';
    if (lumi.mode === 'surface') return free('dive') ? 'dive' : free('swim') ? 'swim' : '';
    return free('under') ? 'under' : free('burst') ? 'burst' : free('leap') ? 'leap' : facts.has('scooter') && free('zoom') ? 'zoom' : '';
}
let wantNow = '';
function hud(dt) {
    const want = wantNow = wantHint(); guides(dt);
    hintFor += dt;
    if (want !== hint && (hintFor > 1.2 || !hint || want === 'talk' || ['talk', 'sail', 'board', 'read', 'turn', 'mirror', 'push', 'roll', 'fish', 'pull'].includes(hint) || want === 'pull')) { hint = want; hintFor = 0; $('hint').hidden = !hint || fingers && !THUMB[hint]; $('hintKey').hidden = fingers; if (hint && fingers) $('hintText').textContent = THUMB[hint] || ''; else if (hint) { $('hintKey').textContent = HINTS[hint][0]; if (typeof HINTS[hint][1] === 'string') $('hintText').textContent = HINTS[hint][1]; } }
    if (hint && !fingers && typeof HINTS[hint][1] === 'function') { const text = HINTS[hint][1](); if ($('hintText').textContent !== text) $('hintText').textContent = text; }
    const under = lumi.mode === 'under';
    $('depth').hidden = !under; gauges(dt);
    if (under) { const d = lumi.depth, down = d / Math.max(d + 0.1, lumi.water - floorAt(lumi.x, lumi.z)); $('depthText').textContent = `${d.toFixed(1)} m`; $('depthMark').style.top = `${Math.min(100, down * 100)}%`; }
}
const text = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
const WINDS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function gauges(dt) {
    $('craft').hidden = !aboard; $('craft').classList.toggle('inside', inside);
    if (aboard) {
        const c = aboard === 'boat' ? boat : sub, way = WINDS[(Math.round(Math.atan2(Math.sin(c.yaw), -Math.cos(c.yaw)) / (Math.PI / 4)) + 8) % 8];
        text('craftName', aboard === 'boat' ? 'Little boat' : 'Bubble');
        text('craftMain', aboard === 'boat' ? `${Math.round(Math.abs(c.speed) * 1.94)} knots` : `${c.depth.toFixed(0)} m deep`); $('craftMain').classList.toggle('edge', aboard === 'sub' && sub.atLimit);
        text('craftMore', aboard === 'boat' ? `Heading ${way}${boat.tied ? `, tied up at ${boat.tied.name}` : ''}` : `Heading ${way}, safe to ${sub.strong ? SUB.strong : SUB.limit} m${facts.irons && !facts.has('done:hull') ? `, ${facts.irons} sea iron on board` : ''}`);
        text('craftKeys', aboard === 'boat' ? 'Shift for more wind, E to step out' : `Shift to go faster, V to look ${inside ? 'from outside' : 'out of the window'}, E to climb out`);
    }
    // The finder: five lamps that fill, and a tick that quickens
    const c = facts.has('finder') && lumi.mode !== 'land' && !aboard ? coinNear(lumi.x, lumi.z, facts) : { i: -1 }, near = c.i < 0 ? 0 : Math.max(0, 1 - c.d / 30);
    $('finder').hidden = !near;
    if (near) { const lamps = Math.min(5, 1 + Math.floor(near * 5.2)); [...$('finder').querySelectorAll('i')].forEach((l, i) => l.classList.toggle('on', i < lamps && (ping > 0.08 || i < lamps - 1))); text('finderText', c.d < 2.8 ? 'Right here' : near > 0.6 ? 'Very close' : near > 0.3 ? 'Closer' : 'Something is buried'); if ((ping -= dt) < 0) { ping = 1.3 - near * 1.12; audio.play('ping', near); } }
}
// --- fingers: the touch controls appear at the first touch, or from the start on a phone ---
let fingers = false; const guide = createGuide({ compass: $('compass'), map: $('minimap'), clock: $('clock') });
const setFingers = on => { if (fingers === on) return; fingers = on; document.body.classList.toggle('touching', on); hint = ''; $('hint').hidden = true; };
const wantFingers = () => settings.touch === 'on' || settings.touch === 'auto' && (fingers || matchMedia('(hover: none) and (pointer: coarse)').matches);
const touch = createTouch({ press(c) { if (mode === 'play') { if (cam && cam.film) cam.skip(); audio.unlock(); input.press(c); } }, release: c => input.release(c), stick: v => input.stick(v), wake() { audio.unlock(); if (cam && cam.film) cam.skip(); } }, settings, { openMap: () => { if (mode === 'play') openJournal('map'); } });
addEventListener('pointerdown', e => { if (settings.touch === 'auto') { if (e.pointerType === 'touch') setFingers(true); else if (e.pointerType === 'mouse' && fingers && !matchMedia('(hover: none)').matches) setFingers(false); } }, true);
$('bubble').addEventListener('pointerdown', () => { if (mode === 'play' && fingers) { input.press('KeyE'); input.release('KeyE'); } });
// The words of the hints that name keys, for thumbs
const THUMB = { walk: 'Drag on the left to walk, on the right to look about', swim: 'Push the ring further out to swim faster', dive: 'Dive goes under', under: 'The ring swims where you look. The arrows go up and down', leap: 'Swim fast and up at the surface to leap out', steer: 'The ring sails and steers', pilot: 'The ring goes where you look', glide: 'Hold Glide in the air to open the leaf glider', hop: 'Jump again in the air for a bubble jump', off: 'The ring steers. Let go when you like', zoom: 'Try the scooter button' };
const PINS = { boat: '#E2574C', sub: '#B47A00', friend: '#FF7A59' };
function guides(dt) {
    setFingers(wantFingers()); touch.show(fingers && !cam.film && !play.photo.on);
    if (touch.on) touch.set({ mode: lumi.mode, air: lumi.aloft, aboard, riding: !!riding, talking: !!talking, more: talking && talking.line < talking.lines.length - 1, near: wantNow, turtle: turtleNear(), has: id => facts.has(id) });
    const c = $('compass'), show_ = settings.guide && !cam.film; if (c.hidden === show_) { c.hidden = $('minimap').hidden = !show_; }
    if (!show_) return; const pins = [[boat.x, boat.z, PINS.boat, 2.4]]; if (facts.has('sub')) pins.push([sub.x, sub.z, PINS.sub, 2.4]); for (const id in PEOPLE) pins.push([PEOPLE[id].x, PEOPLE[id].z, facts.has('met:' + id) ? PINS.friend : '#8FA9B5', 1.9]);
    guide.update(dt, { me: aboard ? aboard === 'boat' ? boat : sub : lumi, yaw: cam.yaw, goal: goal && goal.at, pins, hour: sky.hour, kind: weather.kind, night: sky.night > 0.5, aloft: lumi.aloft || lumi.y > 18 });
}
let noteTimer = 0;
function note(text, seconds = 3) { $('note').textContent = text; $('note').classList.add('on'); clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').classList.remove('on'), seconds * 1000); }
// The shells of the place you are in: 0 the lagoon, 1 the kingdom, 2 Atlantis, 3 the caves, 4 the islands
const AREAS = ['in the lagoon', 'in the Coral Kingdom', 'in Sunken Atlantis', 'in the Crystal Caves', 'in Tropical Paradise', 'in the Abyss', 'in the Forgotten Ocean', 'on the Skywater Islands'], SHELLS_OF = [LAGOON_SHELLS, KINGDOM_SHELLS, CITY_SHELLS, CAVE_SHELLS, TROPIC_SHELLS, ABYSS_SHELLS, OLD_SHELLS]; SHELLS_OF.push(shells.length - SHELLS_OF.reduce((a, b) => a + b));
const mine = area => settings.found.filter(i => shellArea(i) === area).length;
function count() { const a = regions && regions.zone ? regions.zone.area : sunny ? 4 : below ? 3 : old ? 2 : there ? 1 : 0; $('shells').textContent = `${mine(a)} / ${SHELLS_OF[a]}`; }
let regions = null;  // the rules of the Abyss, the Forgotten Ocean and the Skywater Islands
let play = null;     // friends, races, the sanctuary, the powers and the camera
const setPlay = () => createPlay({
    lumi: () => lumi, facts: () => facts, settings, save, gain, note, announce, sound: (id, x) => audio.play(id, x), fx: (...a) => fx.play(...a), joy: n => { happy = Math.max(happy, n); }, aboard: () => aboard || riding, zone: () => regions.zone, hour: () => hourAt(clock),
    turnDay(h) { haste += h; }, spin() { rung = shoved = false; regions.spin(); },
    // Whatever a spin does, done from over there
    spinAll(x, y, z) { const a = [lumi.x, lumi.y, lumi.z], wet = y < waterAt(x, z, time) && !lumi.aloft; Object.assign(lumi, { x, y, z }); regions.strike(x, y, z, wet); if (wet) { wake(); dig(); ring(); shove(); } [lumi.x, lumi.y, lumi.z] = a; },
    travel(x, y, z, yaw) { fishing.stop(); lumi.place(x, y, z, y < 18 && y < waterAt(x, z, time) - 0.6 ? 'under' : 'land'); lumi.yaw = yaw; cam.yaw = yaw + Math.PI; cam.snap(lumi); was = { x, y, z }; },
    shown(on) { if (on) touch.show(false); cam.photo = on ? play.photo : null; $('hud').hidden = on; $('photo').hidden = !on; if (on) { input.free(); showPose(); lumi.yaw = cam.yaw + 0.35; if (!wasWet) model.snap(lumi.yaw); } else canvas.focus(); },
});
const showPose = () => { $('pose').textContent = POSES[play.photo.pose]; $('album').textContent = `${settings.photos.length} of 8 in the album`; };
const setRegions = () => createRegions({
    lumi: () => lumi, facts: () => facts, gain, note, toast, announce, time: () => time, sound: (id, x) => audio.play(id, x), fx: (...a) => fx.play(...a), joy: n => { happy = Math.max(happy, n); }, open: key => physics.open(key),
    bell: i => deepsea.ring(i), ringing: i => skyview.ring(i), rainbow: () => skyview.rainbow(), wake: () => { deepsea.wake(); if (!settings.reducedMotion) cam.watch({ x: -104, y: -30, z: -103 }, 8, 24); },
    enter(z) { count(); if (!z) return; announce(z.name, z.text(facts)); audio.play(z.sound); if (!settings.seen.includes(z.id)) { settings.seen.push(z.id); save(); } },
});
let placeTimer = 0;
function announce(name, text) { $('placeName').textContent = name; $('placeText').textContent = text; $('place').classList.add('on'); clearTimeout(placeTimer); placeTimer = setTimeout(() => $('place').classList.remove('on'), 4600); }

// --- people, errands and finds ----------------------------------------------------------------------------------
const news = []; let newsFor = 0;
const toast = text => news.push(text);
function gain(words) { const fresh = words.filter(w => !settings.log.includes(w)); if (fresh.length) settings.log.push(...fresh); const was = facts; facts = known(settings.log, settings.found, settings.woken); if (fresh.length) { save(); if (play) play.news(was, facts); } track(); return fresh; }
let goal = null;
function track() { goal = errand(facts, settings.follow); $('errand').hidden = !goal; if (goal && $('errandText').textContent !== goal.title) $('errandText').textContent = goal.title; }

let talking = null; const chats = {}, who = {};
// Where everybody is now. top: where a sign or a speech bubble goes
function census() {
    for (const id in NAMES) {
        const p = personAt(id), n = id.startsWith('folk') ? life.neighbours.list[Number(id[4])] : null;
        const w = who[id] || (who[id] = {}); w.x = n ? n.x : p.x; w.y = n ? n.y : p.y; w.z = n ? n.z : p.z; w.home = !n || n.out > 0.7;
        w.top = w.y + (n ? 1.15 : { pinch: 1.45, marlow: 2.3, fern: 2.65, oona: 2.4, pip: 2.4, bram: 3.1, orin: 2.3, sela: 3.9, wick: 2.3, vesper: 3.5, juno: 2.35, kelo: 2.05, bo: 2.6, nell: 3.1, odo: 2.6, captain: 2.4, isla: 3.4, nim: 2.5, alba: 3.5 }[id]); w.room = n ? 3 : 3.6 + p.r * 0.7; w.wants = wants(id, facts);
    }
}
function personNear() {
    let best = '', near = 99;
    if (!riding && !aboard) for (const id in who) { const p = who[id], d = Math.hypot(p.x - lumi.x, p.z - lumi.z); if (p.home && d < p.room && d < near && Math.abs(lumi.y - p.y) < 3.6) { near = d; best = id; } }
    return best;
}
function speak(id) {
    const r = talk(id, facts, chats[id] || 0);
    if (!r.quest || r.kind === 'wait') chats[id] = (chats[id] || 0) + 1;
    talking = { id, ...r, line: -1 };
    if (r.kind === 'offer') settings.follow = r.quest.id;
    gain(['met:' + id, ...r.gain]); census();
    if (r.kind === 'thanks') { people.joy(id); happy = 2.4; }
    say();
}
function say() {
    if (++talking.line >= talking.lines.length) { hush(); return; }
    $('bubble').hidden = false; $('bubbleName').textContent = talking.name || NAMES[talking.id]; $('bubbleText').textContent = talking.lines[talking.line];
    $('bubbleMore').textContent = talking.line < talking.lines.length - 1 ? fingers ? 'Tap for more' : 'E for more' : '';
    talking.left = 7; audio.play('voice', talking.name ? 'page' : talking.id);
}
function hush() {
    const t = talking; talking = null; $('bubble').hidden = true;
    if (!t) return;
    if (t.kind === 'offer') { toast(`New errand: ${t.quest.title}`); for (const g of t.quest.lends || []) toast(GIFTS[g].say); audio.play('errand'); }
    if (t.kind === 'thanks') {
        audio.play(t.quest.id === 'finds' ? 'heart' : 'finish');
        if (t.quest.id === 'finds') { announce('Keeper of the Reef', 'The four treasures are home again'); fx.play('heart', HEART.x, floorAt(HEART.x, HEART.z), HEART.z); }
        else note(`${t.quest.title}: done!`, 4);
        for (const g of t.gain) if (g.startsWith('map:')) toast(`${MAPS[g.slice(4)].name} is in your journal. Press J`); else if (GIFTS[g]) toast(GIFTS[g].say);
        if (t.quest.id === 'pages') { physics.open('shelf'); audio.play('slab'); toast('The shelf beside Orin is moving'); }
        if (t.quest.id === 'lanterns') { announce('Evening of lanterns', 'All six are over the village square again'); audio.play('evening'); }
        if (t.quest.id === 'lamp') announce('The light is back', 'Every boat can find its way home tonight');
    }
}
const chimeNear = () => (chimes.open || lumi.mode !== 'under' ? -1 : CHIMES.reduce((best, p, i) => { const d = Math.hypot(p.x - lumi.x, p.z - lumi.z); return d < 2.7 && lumi.y - p.y < 3.6 && (best < 0 || d < Math.hypot(CHIMES[best].x - lumi.x, CHIMES[best].z - lumi.z)) ? i : best; }, -1));
let rung = true;  // a spin rings one stone at most
function ring() {
    const i = rung ? -1 : chimeNear(); if (i < 0) return;
    rung = true;
    const r = chimes.ring(i), p = CHIMES[i];
    fx.play('chime', p.x, p.y, p.z, CHIME_COLORS[i]); audio.play('chime', NOTES[i]);
    if (r === 'wrong') { audio.play('wrong'); note('Not that one. Listen, it starts again.'); }
    if (r === 'open') { physics.open(); gain(['door']); happy = 2.4; audio.play('slab'); fx.play('wake', VAULT.x + Math.sin(VAULT.door) * 5, VAULT.y, VAULT.z + Math.cos(VAULT.door) * 5); note('The old door is opening!', 4); }
}
// --- Sunken Atlantis: pages to read, watchers to turn, wheels to push, and the star that belongs in the globe ---
const diving = () => lumi.mode === 'under' && !aboard && !riding, watcherHere = () => (diving() && !watchers.open ? watcherNear(lumi.x, lumi.y, lumi.z) : -1), pageHere = () => (diving() ? pageNear(lumi.x, lumi.y, lumi.z) : -1);
const wheelHere = () => { const i = diving() ? wheelNear(lumi.x, lumi.y, lumi.z) : -1; return i >= 0 && !wheels.on[i] ? i : -1; };
function read_(i) {
    const p = PAGES[i], id = 'page' + i; who[id] = { x: p.x, y: p.y, z: p.z, top: p.y + 2.3 };
    talking = { id, kind: 'page', name: PAGE_TEXT[i][0], lines: [PAGE_TEXT[i][1]], line: -1 }; say();
    if (gain(['page:' + i]).length) { fx.play('chime', p.x, p.y, p.z, 0xFFE08A); toast(facts.pages < PAGES.length ? `Stone pages read: ${facts.pages} of ${PAGES.length}` : 'You have read all five stone pages'); }
}
function turnWatcher(i) {
    const r = watchers.turn(i), p = WATCHERS[i]; audio.play('turn'); fx.play('land', p.x, p.y, p.z); if (r !== 'turn') { audio.play('seen'); fx.play('chime', p.x, p.y + 1, p.z, 0x9FF3E0); }
    if (r === 'open') { physics.open('palace'); gain(['palace']); happy = 2.4; audio.play('gears'); announce('The palace opens', 'All four watchers are looking at it'); fx.play('wake', DOORS.x - 1, DOORS.y, DOORS.z); }
}
// --- the Crystal Caves: mirrors that send the light on, rare crystals, and what is behind the falling water ---
const mirrorHere = () => { const i = diving() ? mirrorNear(lumi.x, lumi.y, lumi.z) : -1; return i >= 0 && !puzzles[MIRRORS[i].key].open ? i : -1; };
function turnMirror(n) {
    const m = MIRRORS[n], r = puzzles[m.key].turn(m.i); audio.play('mirror'); if (r !== 'turn') { audio.play('ray'); fx.play('chime', m.x, m.y + 0.8, m.z, 0xBFF0FF); }
    if (r !== 'open') return;
    happy = 2.6;
    if (m.key === 'curtain') { physics.open('curtain'); gain(['curtain']); audio.play('melt'); fx.play('wake', CURTAIN.x, CURTAIN.y + 1.5, CURTAIN.z); note('The wall of crystal melts into light. There is a way behind it!', 5); }
    else { physics.open('seal'); gain(['crystal']); audio.play('sing'); fx.play('heart', GREAT.x, -6, GREAT.z); fx.play('wake', SEAL.x, SEAL.y + 1.5, SEAL.z); announce('The great crystal wakes', 'The whole hill is singing. Something slid open by the falling water'); }
}
function gather() {
    const far = p => Math.hypot(p.x - lumi.x, p.y - lumi.y - CENTRE, p.z - lumi.z);
    GEMS.forEach((p, i) => { if (facts.has('gem:' + i) || far(p) > 1.9) return; gain(['gem:' + i]); happy = 2.2; audio.play('gem'); fx.play('collect', p.x, p.y, p.z); note(`${GEM_TEXT[i][0]}! ${facts.gems < GEMS.length ? `${GEMS.length - facts.gems} more rare crystals are hidden here.` : 'That is all five of the rare ones.'}`, 4.5); });
    if (facts.has('crystal') && !facts.has('hoard') && Math.hypot(HOARD.x - lumi.x, HOARD.z - lumi.z) < 2.6 && Math.abs(lumi.y - HOARD.y) < 4) { gain(['hoard', 'prism']); settings.prism = true; happy = 3; audio.play('prism'); fx.play('collect', HOARD.x, HOARD.y + 1.8, HOARD.z); note('The treasure of the hill: a prism, full of colours!', 5); toast(GIFTS.prism.say); }
}
// --- Tropical Paradise: stones in a brook, lanterns on the wind, and a ribbon for the fish ---
const onFoot = () => !aboard && !riding && !physics.held && lumi.mode === 'land', stoneHere = () => (onFoot() ? stoneNear(lumi.x, lumi.y, lumi.z, facts) : -1), fishHere = () => (onFoot() && lumi.grounded ? fishingNear(lumi.x, lumi.y, lumi.z) : -1);
function rollStone(i) {
    gain(['stone:' + i]); physics.open('stone' + i); happy = 2; audio.play('roll'); const p = STONES[i], left = STONES.length - facts.stones; fx.play('land', p.x, p.y, p.z); fx.play('wade', p.x, p.y, p.z, 1);
    if (left) note(`Off it rolls, and the brook runs faster. ${left} more.`, 4); else { audio.play('falls'); announce('The falls are singing', 'Look down: there is a pool to jump into'); }
}
function lantern() {
    LANTERNS.forEach((p, i) => { if (facts.has('lantern:' + i) || Math.hypot(p.x - lumi.x, p.y - lumi.y - CENTRE, p.z - lumi.z) > (aboard ? 3.4 : 2)) return; gain(['lantern:' + i]); happy = 2.2; audio.play('collect'); fx.play('collect', p.x, p.y, p.z); note(facts.lanterns < LANTERNS.length ? `A paper lantern! ${LANTERNS.length - facts.lanterns} are still out on the wind.` : 'All six lanterns! Somebody in the islands will be glad.', 4); });
}
function castOff(i) { fishing.start(i); lumi.yaw = FISHING[i].turn; lumi.vel.x = lumi.vel.z = 0; audio.play('cast'); }
function pull() {
    if (fishing.state === 'up') return;
    const id = fishing.pull(); if (!id) { if (fishing.state !== 'cast') note('Not yet. Wait until the float goes right under.'); return; }
    const c = CATCH[id], to = FISHING[fishing.at].to, fresh = gain(['fish:' + id]).length; happy = 2.6; audio.play('fish'); fx.play('splash', to.x, 0, to.z, 0.5);
    note(fresh ? `${c.name}! ${c.text}` : `${c.name} came back to say hello.`, 4.5); if (fresh) toast(`New friend on the ribbon: ${facts.fish} of ${Object.keys(CATCH).length}`);
}
function fishTick(press) {
    if (fishing.at < 0) return;
    const f = FISHING[fishing.at]; if (press.x || press.y || press.up || talking || !onFoot()) { fishing.stop(); return; }
    lumi.yaw = f.turn; const e = fishing.step(TICK), k = cam.film ? 0 : 1 - Math.exp(-TICK * 5), d = f.turn + Math.PI + 0.72 - cam.yaw; if (fishing.state === 'cast' || fishing.t < 0.8 && !facts.fish) { cam.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; cam.pitch += (-0.3 - cam.pitch) * k; }  // to the side, so the float is not behind Lumi
    if (e === 'float') { audio.play('float'); water.ripple(f.to.x, f.to.z, 0.4); } if (e === 'nibble') { audio.play('nibble'); water.ripple(f.to.x, f.to.z, 0.25); } if (e === 'bite') { audio.play('bite'); fx.play('plop', f.to.x, 0, f.to.z, 0.2); }
    if (e === 'away') note('It let go. It will be back in a moment.'); if (e === 'home') { audio.play('home'); fx.play('plop', f.to.x, 0, f.to.z, 0.4); }
}
let shoved = true;  // a spin pushes a wheel once
function shove() {
    const i = shoved ? -1 : wheelHere(); if (i < 0) return;
    shoved = true; const p = WHEELS[i], done = wheels.push(i); fx.play('burst', p.x, p.y + 2.4, p.z);
    if (!done) { audio.play('shove', wheels.speed[i]); note(wheels.speed[i] < 0.6 ? 'It moved! Spin again before it stops.' : 'Faster! One more.'); return; }
    gain(['wheel:' + i]); happy = 2.2; audio.play('mill'); fx.play('wake', p.x, p.y, p.z); note(facts.wheels < WHEELS.length ? `The wheel turns by itself, and lamps are waking. ${WHEELS.length - facts.wheels} to go.` : 'All three tide wheels are turning!', 5);
}
function relight() {
    if (facts.has('done:pages') && !facts.has('star') && Math.hypot(STAR.x - lumi.x, STAR.y - lumi.y - CENTRE, STAR.z - lumi.z) < 2.3) { gain(['star']); happy = 2.6; audio.play('chest'); fx.play('collect', STAR.x, STAR.y, STAR.z); note('The star of the globe! It floats along beside you.', 5); }
    if (facts.has('star') && facts.wheels === WHEELS.length && !facts.has('globe') && Math.hypot(GLOBE.x - lumi.x, GLOBE.z - lumi.z) < 5.5 && lumi.y < CITY.hall + 6) { gain(['globe']); happy = 3; audio.play('globe'); fx.play('heart', GLOBE.x, GLOBE.y, GLOBE.z); announce('Atlantis is awake', 'The great globe turns, and every street has light'); }
}
function treasure(key, from) { gain(['relic:' + key]); people.rise(key, from); happy = 2.6; note(`${RELICS[key].name}!`, 4); toast(facts.relics < 4 ? 'It has gone to its stand by the Heart' : 'All four treasures are found'); }
function dig() {
    const n = coinHere(); if (n >= 0) { const p = COINS[n]; gain(['coin:' + n]); harbour.coin(n); happy = 2; fx.play('dig', p.x, p.y, p.z); audio.play('dig'); note(facts.coins < COINS.length ? `An old coin! ${COINS.length - facts.coins} to go.` : 'All five coins! Pinch will be so pleased.', 4); }
    const k = digNear(lumi.x, lumi.y, lumi.z, facts); if (!k) return;
    const d = DIGS[k]; fx.play('dig', d.x, d.y, d.z); audio.play('dig'); treasure(MAPS[k].relic, d);
}
const coinHere = () => { if (!facts.has('finder')) return -1; const c = coinNear(lumi.x, lumi.z, facts); return c.i >= 0 && c.d < 2.8 && lumi.y - COINS[c.i].y < 3.6 ? c.i : -1; };

// --- the boat and the submarine ---------------------------------------------------------------------------------
function craftNear() {
    if (aboard || riding || talking) return '';
    if (Math.hypot(boat.x - lumi.x, boat.z - lumi.z) < BOAT.near && Math.abs(boat.y + 0.4 - lumi.y) < 2.4) return 'boat';
    return facts.has('sub') && lumi.mode === 'under' && Math.hypot(sub.x - lumi.x, sub.y - lumi.y - CENTRE, sub.z - lumi.z) < SUB.near ? 'sub' : '';
}
function board(kind) {
    aboard = kind; inside = false; scooter = false; physics.release(0, 0, 0); happy = 1.2;
    const c = kind === 'boat' ? boat : sub; cam.yaw = c.yaw + Math.PI; cam.pitch = kind === 'boat' ? -0.26 : -0.1;
    if (kind === 'sub') { audio.play('hatch'); fx.play('breath', sub.x, sub.y + 1.3, sub.z); } else audio.play('board');
}
function stepOut() {
    if (aboard === 'boat') {
        const p = boat.stepOff();
        if (p.mode === 'surface' && shoreOf(boat.x, boat.z).past > 0) { note('Too far out to swim. Steer closer to a shore.'); return; }
        lumi.place(p.x, p.y, p.z, p.mode); audio.play('board');
    } else {
        if (!sub.canLeave() || shoreOf(sub.x, sub.z).past > 0) { note('Too deep and too far out to swim here. Steer back to the reef first.', 4); return; }
        const a = sub.yaw + Math.PI / 2; let y = sub.y - 0.4, x = sub.x + Math.sin(a) * 2.5, z = sub.z + Math.cos(a) * 2.5;
        if (floorAt(x, z) > y || physics.clear(sub, { x, y: y + CENTRE, z }) < 1) { x = sub.x; z = sub.z; y = sub.y + 1.5; }
        lumi.place(x, y, z, 'under'); audio.play('hatch'); fx.play('breath', x, y + 1, z);
    }
    aboard = ''; inside = false;
}
// Both find their own way back, so nobody is ever left without them
function fetch() {
    if (aboard !== 'boat' && Math.hypot(boat.x - lumi.x, boat.z - lumi.z) > 55) { const far = p => Math.hypot(p.x - lumi.x, p.z - lumi.z), to = [...BERTHS].sort((a, b) => far(a) - far(b))[0]; if (boat.tied !== to) { boat.home(to); wasBoat = place(boat); } }
    if (aboard !== 'sub' && Math.hypot(sub.x - lumi.x, sub.z - lumi.z) > 70) sub.home();
}
const place = c => ({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch, roll: c.roll });
function harbourTick(press) {
    wasBoat = place(boat); wasSub = place(sub); sub.strong = facts.has('strong'); boat.quick = facts.has('sail');
    const mine_ = aboard === 'boat' ? { x: press.x, y: press.y, fast: press.fast } : null;
    for (const e of [...boat.step(mine_, time), ...sub.step(aboard === 'sub' ? { ...press, inside } : null, time)]) {
        if (e.type === 'limit') { audio.play('limit'); note(sub.strong ? 'This is as deep as Bubble goes.' : 'Bubble creaks. Oona could make her hull stronger.', 4); }
        else if (Math.hypot(e.x - lumi.x, e.z - lumi.z) < 20) { audio.play('bump', e.size); if (e.y > 0) fx.play('splash', e.x, 0, e.z, e.size * 0.5); }
    }
    if (aboard === 'boat') {
        if (Math.abs(boat.speed) > 5) learn('steer');
        const p = boat.berthNear(); if (p && !boat.tied && !press.x && !press.y && Math.abs(boat.speed) < 2.6) { boat.tie(p); audio.play('rope'); note(`Tied up at ${p.name}`); }
    } else if (aboard === 'sub') {
        if (sub.speed > 4) learn('pilot');
        IRON.forEach((p, i) => { if (facts.has('iron:' + i) || Math.hypot(p.x - sub.x, p.y - sub.y, p.z - sub.z) > 3.6) return; gain(['iron:' + i]); happy = 1.6; audio.play('grab'); fx.play('collect', p.x, p.y, p.z); note(facts.irons < IRON.length ? `Sea iron! ${IRON.length - facts.irons} more.` : 'All the sea iron Oona needs is on board.', 4); });
        if (!facts.has('lamp') && Math.hypot(LAMP.x - sub.x, LAMP.y - sub.y, LAMP.z - sub.z) < 4) { gain(['lamp']); happy = 2.6; audio.play('chest'); fx.play('collect', LAMP.x, LAMP.y, LAMP.z); note('The lamp pearl! It is warm, even down here.', 5); }
        if (Math.floor(time / 7) !== Math.floor((time - TICK) / 7) && sub.depth > 18) audio.play('sonar');
    } else {
        for (const c of [{ x: boat.x, y: boat.y - 0.8, z: boat.z, r: 1.7, on: Math.abs(boat.y - lumi.y) < 1.8 }, { x: sub.x, y: sub.y - CENTRE, z: sub.z, r: 2.1, on: true }]) { const dx = lumi.x - c.x, dy = lumi.y - c.y, dz = lumi.z - c.z, d = Math.hypot(dx, dy, dz); if (c.on && d < c.r && lumi.mode !== 'land') { const k = (c.r - d) * 1.2 / Math.max(d, 0.1); lumi.vel.x += dx * k; lumi.vel.z += dz * k; } }  // a soft shove, so Lumi never swims through them
        PARTS.forEach((p, i) => { if (facts.has('part:' + i) || Math.hypot(p.x - lumi.x, p.y - lumi.y - CENTRE, p.z - lumi.z) > 2) return; gain(['part:' + i]); happy = 2; audio.play('grab'); fx.play('collect', p.x, p.y, p.z); note(`${['A propeller', 'A big lamp', 'A little wheel'][i]}! ${facts.has('on:sub') ? facts.parts < PARTS.length ? `${PARTS.length - facts.parts} more for Bubble.` : 'Bubble can be fixed now.' : 'Somebody must be missing this.'}`, 4); });
        fetch();
    }
}
function whistle() {
    if (!facts.has('whistle') || riding || aboard || lumi.mode !== 'under') return;
    const far = a => Math.hypot(a.x - lumi.x, a.z - lumi.z), a = life.turtles.slice(0, 2).sort((p, q) => far(p) - far(q))[0];
    audio.play('whistle'); fx.play('breath', lumi.x, lumi.y + 1.6, lumi.z);
    if (far(a) > 34) { a.x = lumi.x + Math.sin(cam.yaw) * 26; a.z = lumi.z + Math.cos(cam.yaw) * 26; a.y = lumi.y + 1; }  // from out of sight, behind you
    a.call();
}
// Creatures close by go into the journal, places are found by being there, and the little ones by swimming up to them
let look = 0; const at_ = {};
function notice(dt) {
    if (facts.babies < 3 && lumi.mode === 'under') people.babies.forEach((b, i) => { if (facts.has('baby:' + i) || Math.hypot(b.x - lumi.x, b.y - lumi.y - CENTRE, b.z - lumi.z) > 2.3) return; gain(['baby:' + i]); happy = 1.8; audio.play('giggle'); fx.play('collect', b.x, b.y, b.z); note(facts.babies < 3 ? 'Found you! Little seahorses love hide and seek.' : 'All three! They will follow you home to Fern.', 4); });
    if (!aboard) { relight(); gather(); } lantern();
    if (chimes.open && !facts.has('relic:crown') && Math.hypot(lumi.x - VAULT.x, lumi.z - VAULT.z) < 2.6) { audio.play('chest'); fx.play('collect', VAULT.x, VAULT.y + 1.5, VAULT.z); treasure('crown', VAULT); }
    if ((look -= dt) > 0) return;
    look = 0.35;
    const place = PLACES.find(p => !facts.has('place:' + p.id) && aboard !== 'boat' && (!p.deep || -lumi.y > p.deep) && (!p.high || lumi.y > p.high) && Math.hypot(p.x - lumi.x, p.z - lumi.z) < p.r);
    if (place) { gain(['place:' + place.id]); if (place.id !== 'beach' && place.id !== 'gate') toast(`${place.secret ? 'A hidden place' : 'New place'}: ${place.name}`); }
    const dry = lumi.mode !== 'under' && aboard !== 'sub'; if (dry && !sunny && !lumi.aloft || lumi.speed > 8 && !aboard && !lumi.aloft) return;
    const far = p => Math.hypot(p.x - lumi.x, p.y - lumi.y, p.z - lumi.z);
    CREATURES.forEach((c, i) => {
        if (facts.has('saw:' + c.id) || dry && !c.dry) return;
        let d = 99; const each = (n, f) => { for (let k = 0; k < n; k++) d = Math.min(d, far(f(k))); };
        if (i < schools.length) for (const f of schools[i].fish) d = Math.min(d, far(f));
        else if (c.id === 'turtle') for (const a of life.turtles) d = Math.min(d, far(a));
        else if (c.id === 'jelly') for (let n = 0; n < JELLIES; n++) d = Math.min(d, far(jellyAt(n, time, at_)));
        else if (c.id === 'manta') for (let n = 0; n < MANTAS; n++) d = Math.min(d, far(mantaAt(n, time, at_)));
        else if (c.id === 'seahorse') d = Math.min(far(who.fern), ...people.babies.map(far));
        else if (c.id === 'snail') { if (below) for (let n = 0; n < SNAILS.length; n++) d = Math.min(d, far(snailAt(n, time, at_))); }
        else if (c.id === 'dolphin') for (let n = 0; n < DOLPHINS; n++) d = Math.min(d, far(dolphinAt(n, time, at_)));
        else if (c.id === 'hermit') { if (dry) for (let n = 0; n < HERMITS.length; n++) d = Math.min(d, far(hermitAt(n, time, at_))); }
        else if (c.id === 'dragon') for (let n = 0; n < DRAGON.length; n += 3) d = Math.min(d, far(dragonAt(time, n, at_)));
        else if (c.id === 'angler') each(ANGLERS, k => anglerAt(k, time, at_)); else if (c.id === 'mother') d = far(motherAt(time, at_)); else if (c.id === 'chain') each(CHAIN, k => chainAt(time, k, at_)); else if (c.id === 'seaangel') each(ANGELS.length, k => angelAt(k, time, at_)); else if (c.id === 'worm') each(WORMS.length, k => WORMS[k]);
        else if (c.id === 'oarfish') each(OARS, k => oarAt(time, k, at_)); else if (c.id === 'wander') { if (facts.has('wander')) d = far(wanderAt(time, at_)); }
        else if (c.id === 'skywhale') { if (lumi.aloft) d = far(skyWhaleAt(time, at_)); } else if (c.id === 'skyray') each(RAYS, k => skyRayAt(k, time, at_)); else if (c.id === 'lampjelly') { if (sky.night > 0.5) each(LAMPJELLIES.length, k => lampjellyAt(k, time, sky.night, at_)); } else if (c.id === 'puff') each(PUFFS.length, k => puffAt(k, time, at_));
        else if (c.id === 'whale' && whaleAt(time, at_).here) d = far(at_);
        if (d < c.see) { gain(['saw:' + c.id]); toast(`New in your journal: ${c.name}`); audio.play('errand'); }
    });
}
// Things that stand in the world but are written on the screen: the speech bubble and the way to go
const spot = new THREE.Vector3();
const onScreen = (x, y, z) => { spot.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const behind = spot.z > -0.1; spot.applyMatrix4(camera.projectionMatrix); return { x: (spot.x * 0.5 + 0.5) * innerWidth, y: (0.5 - spot.y * 0.5) * innerHeight, behind }; };
function overlay(dt) {
    if ((newsFor -= dt) < 0) { if (news.length && newsFor < -0.35) { $('toast').textContent = news.shift(); $('toast').classList.add('on'); newsFor = 3.4; } else $('toast').classList.remove('on'); }
    if (talking) {
        const p = who[talking.id], away = Math.hypot(p.x - lumi.x, p.z - lumi.z);
        talking.left -= dt;
        if (away > 8 || talking.left < 0 && talking.line === talking.lines.length - 1) hush();
        else { const b = $('bubble'), q = onScreen(p.x, p.top, p.z), w = b.offsetWidth, h = b.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, (q.behind ? innerWidth / 2 : q.x) - w / 2)), y = Math.max(12, Math.min(innerHeight - h - 80, (q.behind ? innerHeight : q.y) - h - 14)); b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; b.style.setProperty('--tail', `${Math.max(28, Math.min(w - 28, q.x - x))}px`); }
    }
    const to = !talking && goal && goal.at, d = to ? Math.hypot(to.x - lumi.x, to.z - lumi.z) : 0;
    $('way').hidden = !to || d < 7 || !!cam.film;
    if ($('way').hidden) return;
    let { x, y, behind } = onScreen(to.x, (to.y ?? floorAt(to.x, to.z)) + 3, to.z);
    if (behind) { x = x < innerWidth / 2 ? innerWidth : 0; y = innerHeight / 2; }
    $('way').style.transform = `translate(${Math.round(Math.max(26, Math.min(innerWidth - (fingers && y < 250 ? 170 : 80), x)))}px, ${Math.round(Math.max(x < 340 ? 165 : 110, Math.min(innerHeight - (aboard || !$('finder').hidden ? 215 : 110), y)))}px) translate(-50%, -100%)`;
    $('way').lastChild.textContent = `${Math.round(d)} m`;
}

// --- pictures for the journal: the real models, drawn once each ---------------------------------------------------
const ODD = { lampjelly: () => { const m = lampjellyMesh(1); m.setMatrixAt(0, new THREE.Matrix4()); return m; }, angler: anglerMesh, mother: () => { const m = motherMesh(); m.setMatrixAt(0, new THREE.Matrix4()); return m; }, chain: chainPortrait, seaangel: () => { const m = angelfishMesh(1); m.setMatrixAt(0, new THREE.Matrix4()); return m; }, worm: wormPortrait, wander: () => wanderMesh().root, oarfish: oarPortrait, skywhale: skyWhale, skyray: () => { const m = skyRay(); m.setMatrixAt(0, new THREE.Matrix4()); m.count = 1; return m; }, puff: () => { const m = jellyMesh(); m.setMatrixAt(0, new THREE.Matrix4()); m.count = 1; return m; } };
const shot = 256, plate = new THREE.WebGLRenderTarget(shot * 2, shot * 2), stage = new THREE.Scene(), lens = new THREE.PerspectiveCamera(24, 1, 0.1, 200), pictures = {};
{ const key = new THREE.DirectionalLight(0xFFF6E0, 0.55); key.position.set(3, 5, 4); stage.add(new THREE.HemisphereLight(0xFFFFFF, 0xBFD8E8, 0.62), key); }
// A model of anything in the journal
function pictured(kind, id) {
    const i = CREATURES.findIndex(c => c.id === id), one = m => { m.setMatrixAt(0, new THREE.Matrix4()); m.count = 1; return m; };
    if (kind === 'friend') return friendMesh(...id.split('/').map((v, n) => (n ? +v : v))).root; if (kind === 'gem') return gemMesh(+id);
    return kind === 'relic' ? relicMesh(id) : kind === 'person' ? { pinch: crabMesh, oona: octopusMesh, fern: seahorseMesh, marlow: marlowMesh, pip: puffinMesh, bram: golemMesh, orin: nautilusMesh, sela: angelMesh, wick: axolotlMesh, vesper: batMesh, juno: otterMesh, kelo: geckoMesh, bo: capybaraMesh, ...FOLK }[id]().root : i < schools.length ? one(fishMesh({ ...SCHOOLS[i], n: 1 })) : id === 'turtle' ? turtleMesh(1).root : id === 'jelly' ? one(jellyMesh()) : id === 'manta' ? one(mantaMesh()) : id === 'whale' ? whaleMesh() : id === 'dragon' ? atlantis.portrait() : id === 'snail' ? snailMesh() : id === 'dolphin' ? dolphinMesh() : id === 'hermit' ? hermitMesh() : ODD[id] ? ODD[id]() : seahorseMesh().root;
}
function portrait(kind, id) {
    const name = kind + id;
    if (!pictures[name]) {
        const o = pictured(kind, id);
        const box = new THREE.Box3(), part = new THREE.Box3(); stage.add(o); o.updateMatrixWorld(true);
        o.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); box.union(part.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } });
        const mid = box.getCenter(new THREE.Vector3()), span = box.getSize(new THREE.Vector3()), size = span.length() * (id === 'marlow' ? 0.72 : span.y > span.length() * 0.75 ? 1.15 : 1), side = kind === 'creature' && id !== 'seahorse' && id !== 'jelly', a = side ? 1.0 : 0.45;
        lens.position.set(mid.x + Math.sin(a) * size * 2.05, mid.y + size * (id === 'manta' || id === 'turtle' || id === 'compass' ? 1.1 : 0.35), mid.z + Math.cos(a) * size * 2.05); lens.lookAt(mid); lens.updateMatrixWorld();
        const wasUnder = sea.uUnder.value, eye = sea.uEye.value.clone(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), hill = sea.uCave.value, lit = sea.uGlowOn.value;
        sea.uUnder.value = sea.uCave.value = sea.uGlowOn.value = 0; sea.uEye.value.copy(lens.position); renderer.setClearColor(0, 0); renderer.setRenderTarget(plate); renderer.clear(); renderer.render(stage, lens);
        const n = shot * 2, raw = new Uint8Array(n * n * 4), big = document.createElement('canvas'), small = document.createElement('canvas');
        renderer.readRenderTargetPixels(plate, 0, 0, n, n, raw); renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha); sea.uUnder.value = wasUnder; sea.uCave.value = hill; sea.uGlowOn.value = lit; sea.uEye.value.copy(eye);
        big.width = big.height = n; small.width = small.height = shot;
        const g = big.getContext('2d'), d = g.createImageData(n, n); for (let y = 0; y < n; y++) d.data.set(raw.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4);
        g.putImageData(d, 0, 0); const q = small.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(big, 0, 0, shot, shot);
        stage.remove(o); o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
        pictures[name] = small;
    }
    const c = document.createElement('canvas'); c.width = c.height = shot; c.getContext('2d').drawImage(pictures[name], 0, 0); c.setAttribute('aria-hidden', 'true');
    return c;
}
const journal = createJournal($('tabs'), $('page'), { facts: () => facts, settings, save: () => { save(); track(); }, picture: portrait, lumi: () => ({ x: lumi.x, z: lumi.z, yaw: lumi.yaw }), craft: () => ({ boat, sub }), shells, shellCount: AREAS.map((name, a) => [name, SHELLS_OF[a]]) });
SCHOOLS.forEach((d, i) => journal.name(CREATURES[i].id, d.name));
let journalFrom = 'play';
function openJournal(page) { journalFrom = mode; mode = 'pause'; input.free(); audio.play('page'); show('journal'); journal.show(page); $('tabs').querySelector('[aria-selected="true"]').focus(); }
function closeJournal() { if (journalFrom === 'play') resume(); else { show('pause'); $('openJournal').focus(); } }
$('openJournal').addEventListener('click', () => openJournal());
$('closeJournal').addEventListener('click', closeJournal);

// --- playing --------------------------------------------------------------------------------------------------
function show(id) { for (const s of ['menu', 'pause', 'settings', 'journal']) $(s).hidden = s !== id; $('hud').hidden = mode !== 'play' || !!play && play.photo.on; $('photo').hidden = !(mode === 'play' && play && play.photo.on); if (mode !== 'play') touch.show(false); }
function start() {
    if (!lumi) return;
    mode = 'play'; show(null); input.clear(); acc = 0; play.welcome();
    letGo(); there = old = below = sunny = false; regions.leave(); fishing.stop(); wait = 5; moor();
    lumi.place(START.x, floorAt(START.x, START.z) + 0.1, START.z);
    lumi.yaw = Math.PI; cam.yaw = Math.PI; cam.pitch = -0.16; cam.snap(lumi); model.snap(0); lumi.yaw = 0;
    if (!settings.reducedMotion) cam.arrive(lumi, 4.5);
    canvas.focus(); count(); gain([]);
}
function pause() { if (mode !== 'play') return; mode = 'pause'; input.free(); audio.stop(); $('kingdom').hidden = !settings.seen.includes('kingdom'); $('city').hidden = !settings.seen.includes('city'); $('caves').hidden = !settings.seen.includes('caves'); $('tropics').hidden = !settings.seen.includes('tropics'); for (const z of ZONES) $(z.id).hidden = !settings.seen.includes(z.id) || !!z.go.need && !facts.has(z.go.need); show('pause'); $('resume').focus(); }
function resume() { mode = 'play'; show(null); input.clear(); canvas.focus(); audio.unlock(); }

function moor() { aboard = ''; inside = scooter = false; boat.home(); sub.home(); wasBoat = place(boat); wasSub = place(sub); }
const turtleNear = () => life.turtles.find((a, i) => i < 2 && Math.hypot(a.x - lumi.x, a.y - lumi.y - 0.5, a.z - lumi.z) < 3.4);  // the smallest is too small to ride
function letGo() { if (!riding) return; riding.ridden = false; if (riding.wander) { riding = null; return; } riding.mood = 'roaming'; riding.rest = 5; riding = null; }
function use() {
    if (talking) { say(); return; }
    if (aboard) { stepOut(); return; }
    if (riding) { letGo(); return; }
    if (fishing.at >= 0) { pull(); return; }
    const id = personNear(); if (id) { speak(id); return; }
    if (!physics.held) { const p = pageHere(); if (p >= 0) { read_(p); return; } const w = watcherHere(); if (w >= 0) { turnWatcher(w); return; } const m = mirrorHere(); if (m >= 0) { turnMirror(m); return; } const r = stoneHere(); if (r >= 0) { rollStone(r); return; } const i = fishHere(); if (i >= 0) { castOff(i); return; } }
    const c = craftNear(); if (c) { board(c); return; }
    if (!physics.held && play.use()) return;
    if (!physics.held && regions.use(lumi.mode === 'under')) return;
    if (!physics.held && regions.wanderNear(lumi.mode === 'under')) { riding = regions.mount(); happy = 2; audio.play('wander'); return; }
    const a = !physics.held && lumi.mode === 'under' && turtleNear();
    if (a) { riding = a; a.ridden = true; happy = 1.5; learn('ride'); audio.play('turtle'); return; }
    if (physics.held) {
        const f = lumi.mode === 'under' ? 0.55 : 1, up = lumi.mode === 'under' ? Math.sin(cam.pitch) * 8 : 6 + Math.sin(cam.pitch) * 4, v = 9 * f;
        physics.release(-Math.sin(cam.yaw) * v + lumi.vel.x * 0.5, up * f, -Math.cos(cam.yaw) * v + lumi.vel.z * 0.5);
        audio.play('throw'); learn('throw');
    } else { const p = physics.reach(lumi.x, lumi.y + CENTRE, lumi.z); if (p) { physics.take(p); audio.play('take'); learn('take'); } }
}
function tick(read) {
    was = { x: lumi.x, y: lumi.y, z: lumi.z };
    const press = { x: read.x, y: read.y, yaw: cam.yaw, pitch: cam.pitch, up: read.up, down: read.down, fast: read.fast, burst: read.burst };
    if (cam.film || play.photo.on) Object.assign(press, { x: 0, y: 0, up: false, down: false, burst: false });
    fishTick(press);
    const f = Math.cos(cam.pitch), steer = { on: read.y > 0.2 && !cam.film, x: -Math.sin(cam.yaw) * f * 8, y: Math.sin(cam.pitch) * 8, z: -Math.cos(cam.yaw) * f * 8 };
    const me = { x: lumi.x, y: lumi.y + CENTRE, z: lumi.z, speed: lumi.speed, wet: lumi.mode !== 'land', yaw: lumi.yaw };
    for (const a of life.turtles) a.step(TICK, me, steer);
    const hello = life.neighbours.step(TICK, me);
    if (hello) { audio.play('hello', hello.i); fx.play('breath', hello.x, hello.y + 1, hello.z); }
    harbourTick(press); lumi.boost = scooter ? 1.55 : 1; lumi.gust = facts.has('tide') ? 1.5 : 1; wheels.step(TICK);
    if (riding && (press.up || press.burst)) letGo();
    if (aboard) { const c = aboard === 'boat' ? boat : sub, p = c.seat(); lumi.sit(p.x, p.y, p.z, c.yaw, Math.abs(c.speed), time); }
    else if (riding) lumi.ride(riding.x - Math.sin(riding.yaw) * 0.12, riding.y + RIDE.seat * riding.def.size + 0.06, riding.z - Math.cos(riding.yaw) * 0.12, riding.yaw, riding.pitch, riding.speed, time);
    else for (const e of lumi.step(press, time)) {
        const low = e.type === 'burst' || e.type === 'breath' ? lumi.y + CENTRE : e.y;
        fx.play(e.type, e.x, low, e.z, e.size); audio.play(e.type, e.size);
        if (e.type === 'dive') learn('dive'); if (e.type === 'burst') { learn('burst'); rung = shoved = false; regions.spin(); } if (e.type === 'spring') { skyview.bounce(e.size); happy = Math.max(happy, 0.8); } if (e.type === 'bubble') learn('hop'); if (e.type === 'breach') { learn('leap'); happy = Math.max(happy, 1.1); if (facts.has('garland')) fx.play('petals', e.x, lumi.y, e.z); }
    }
    if (lumi.gliding) learn('glide'); if (lumi.burst > 0.2) regions.strike(lumi.x, lumi.y, lumi.z, lumi.mode === 'under');
    if (lumi.burst > 0.2 && lumi.mode === 'under') { wake(); dig(); ring(); shove(); } else if (lumi.burst > 0.2 && lumi.mode === 'surface' && coinHere() >= 0) dig();  // all the way through a spin, not only where it began
    if (physics.held) physics.carryTo(lumi.x + Math.sin(lumi.yaw) * 0.3, lumi.y + 2.35, lumi.z + Math.cos(lumi.yaw) * 0.3);
    for (const e of physics.step(time)) { fx.play('splash', e.x, e.y, e.z, e.size); if (Math.hypot(e.x - lumi.x, e.z - lumi.z) < 30) audio.play('splash', e.size * 0.5); }
    if (lumi.mode === 'land' && lumi.speed > 3 && !aboard) learn('walk');
    if (lumi.mode === 'surface' && read.fast && lumi.speed > 5) learn('swim');
    if (lumi.mode === 'under' && lumi.depth > 2.5) learn('under');
    shells.forEach((s, i) => {
        if (settings.found.includes(i) || Math.hypot(s.x - lumi.x, s.y - lumi.y - CENTRE, s.z - lumi.z) > (aboard === 'sub' ? 2.6 : 1.5)) return;
        settings.found.push(i); gain([]); save(); count();
        scenery.shells[i].visible = false; happy = 1.8;
        fx.play('collect', s.x, s.y, s.z); const a = shellArea(i), left = SHELLS_OF[a] - mine(a); audio.play(left ? 'collect' : 'finish');
        note(left ? `A shell! ${left} still hidden ${AREAS[a]}.` : `Every shell ${AREAS[a]}. Lumi is so proud!`);
    });
    if (!settings.chest && Math.hypot(lumi.x - CHEST.x, lumi.y - CHEST.y, lumi.z - CHEST.z) < 3.4) {
        settings.chest = true; save(); happy = 2.4; kingdom.open(); audio.play('chest'); fx.play('collect', CHEST.x, CHEST.y + 1, CHEST.z);
        note('A glowing pearl! It wants to come with you.', 4.5);
    }
    if (there && Math.random() < TICK * 2) fx.play('breath', ROOM.x, floorAt(ROOM.x, ROOM.z) + 6.5, ROOM.z);  // air leaking from the hidden room gives it away
    census(); notice(TICK); regions.tick(TICK, aboard, sub, lumi.mode === 'under'); if (play.step(TICK) > 0) { lumi.vel.x *= 0.8; lumi.vel.z *= 0.8; }
    const sounding = chimes.step(TICK, lumi.mode === 'under' && Math.hypot(lumi.x - CHIMES[1].x, lumi.z - CHIMES[1].z) < 17);
    if (sounding >= 0) { const p = CHIMES[sounding]; audio.play('chime', NOTES[sounding]); fx.play('chime', p.x, p.y, p.z, CHIME_COLORS[sounding]); }
    const inside_ = inKingdom(lumi.x, lumi.z);
    if (there ? inside_ > 1.15 : inside_ < 0.98 && aboard !== 'boat' && !regions.zone) {
        there = !there; count();
        if (there) { announce('Coral Kingdom', settings.woken.length < PALE.length ? 'Some of its coral has gone pale. Can you wake it?' : 'Every colour is home again'); audio.play('arrive'); if (!settings.seen.includes('kingdom')) { settings.seen.push('kingdom'); save(); } }
    }
    const in_ = inCity(lumi.x, lumi.z);
    if (old ? in_ > 1.12 : in_ < 0.99 && aboard !== 'boat' && lumi.y < -5) {
        old = !old; count();
        if (old) { announce('Sunken Atlantis', facts.has('globe') ? 'Every street is lit again' : 'A whole city, asleep under the sea'); audio.play('atlantis'); if (!settings.seen.includes('city')) { settings.seen.push('city'); save(); } }
    }
    const hid = underHill(lumi.x, lumi.y, lumi.z);
    if (below ? hid < 0.1 : hid > 0.6 && aboard !== 'boat') {
        below = !below; count();
        if (below) { announce('The Crystal Caves', facts.has('crystal') ? 'The whole hill hums with light' : 'The hill is hollow, and it glows'); audio.play('caves'); if (!settings.seen.includes('caves')) { settings.seen.push('caves'); save(); } }
    }
    const near_ = inTropics(lumi.x, lumi.z);
    if (sunny ? near_ > 1.14 || lumi.aloft : near_ < 1 && !lumi.aloft) {
        sunny = !sunny; count();
        if (sunny) { announce('Tropical Paradise', facts.has('done:lanterns') ? 'The lanterns are lit, and the falls are singing' : 'Warm sand, clear water and nowhere to be'); audio.play('tropics'); if (!settings.seen.includes('tropics')) { settings.seen.push('tropics'); save(); } }
    }
    if (sunny && Math.hypot(camera.position.x - FALLS.x, camera.position.z - FALLS.z) < 46) { if (Math.random() < TICK * 16 * settings.particles * islands.flow) fx.play('spray', FALLS.x + (Math.random() - 0.5) * 4 * islands.flow, 0, FALLS.z + 0.8, 1.1); }
    if (sunny && Math.random() < TICK * 0.07 && Math.hypot(dolphinAt(0, time, at_).x - lumi.x, at_.z - lumi.z) < 30) audio.play('clicks', 1);
    if (pouring > 0 && Math.random() < TICK * 14 * settings.particles) fx.play('spray', FALL.x + Math.sin(FALL.turn) * 0.5, 0, FALL.z + Math.cos(FALL.turn) * 0.5, 1.2);
    time += TICK;
}
// A spin close to pale coral washes the sand off it
function wake() {
    const i = paleNear(lumi.x, lumi.y, lumi.z, settings.woken);
    if (i < 0) return;
    settings.woken.push(i); gain([]); save(); kingdom.wake(i); happy = 2;
    fx.play('wake', PALE[i].x, PALE[i].y, PALE[i].z);
    const left = PALE.length - settings.woken.length;
    if (left) { audio.play('wake'); note(`The coral is waking up! ${left} pale ${left === 1 ? 'patch' : 'patches'} left.`, 4); }
    else { audio.play('heart'); fx.play('heart', HEART.x, floorAt(HEART.x, HEART.z), HEART.z); note('The whole kingdom is awake, and its Heart is glowing!', 6); }
}
let lastStroke = 0;
function animate(dt, blend) {
    const mix = (a, b) => (Math.abs(b - a) > 3 ? b : a + (b - a) * blend);
    model.root.position.set(mix(was.x, lumi.x), mix(was.y, lumi.y), mix(was.z, lumi.z));
    model.root.scale.setScalar(aboard === 'sub' ? 0.84 : 1); model.root.visible = !inside; model.root.rotation.x = aboard === 'boat' ? -boat.pitch * 0.5 : 0;
    const wet = lumi.mode !== 'land' || !lumi.grounded && wasWet && lumi.vel.y > 1.5;  // a leap keeps its swimming shape on the way up
    happy -= dt;
    if (play.photo.on && play.photo.pose) { if (wasWet) { leaveWater(model); wasWet = false; } happy = 0.5; model.snap(cam.yaw + 0.25); model.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: cam.yaw + 0.25, vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, hurtFlash: 0, won: play.photo.pose === 2, react: null }, dt, time); play.pose(model.parts, time); return; }
    if (wet) pose(lumi, dt, time, { happy: riding ? Math.max(happy, 0.1) : happy, holding: !!physics.held, riding: !!riding || scooter });
    else {
        if (wasWet) { leaveWater(model); model.snap(lumi.yaw); }
        model.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: lumi.yaw, vel: lumi.vel, grounded: lumi.grounded, guard: 100, hurtFlash: 0, won: false, react: null }, dt, time);
        if (fishing.at >= 0) model.parts.hands.forEach(h => { h.x = 0.3 + h.s * 0.07; h.y = 0.95 + h.s * 0.07; h.z = 0.62; h.g.position.set(h.x, h.y, h.z); });
        if (physics.held) model.parts.hands.forEach(h => { h.x = h.s * 0.5; h.y = 1.1; h.z = 0.25; h.g.position.set(h.x, h.y, h.z); });
    }
    wasWet = wet;
    const beat = Math.floor(lumi.stroke / (Math.PI * 2));
    if (beat !== lastStroke) { lastStroke = beat; if (lumi.mode !== 'land' && lumi.pushing) audio.play('stroke'); }
}

// --- menus ----------------------------------------------------------------------------------------------------
$('skin').add(new Option('My Lumi from the Nook', 'mine'));
for (const s of SKINS) $('skin').add(new Option(s.name, s.id));
$('skin').value = settings.skin;
$('skin').addEventListener('change', e => { settings.skin = e.target.value; save(); dress(); });
const OPTIONS = [['sound', 'Sound', 'check'], ['music', 'Music', 'check'], ['volume', 'Volume', 'range', 0, 1], ['look', 'Mouse speed', 'range', 0.3, 2.5], ['invert', 'Look up by moving down', 'check'], ['hours', 'Day, night and weather', 'check'], ['reducedMotion', 'Reduce motion', 'check'], ['quality', 'Graphics', 'select'], ['guide', 'Compass and little map', 'check'], ['touch', 'Touch controls', 'select', ['auto', 'on', 'off']], ['touchSize', 'Touch button size', 'range', 0.8, 1.3], ['leftHanded', 'Touch controls for the left hand', 'check']];
function drawSettings() {
    $('options').textContent = '';
    for (const [key, label, type, low, high] of OPTIONS) {
        const row = document.createElement('label'), name = document.createElement('span'), box = document.createElement(type === 'select' ? 'select' : 'input');
        name.textContent = label;
        if (type === 'select') { for (const q of low || Object.keys(QUALITY)) box.add(new Option(q[0].toUpperCase() + q.slice(1), q)); box.value = settings[key]; }
        else { box.type = type === 'check' ? 'checkbox' : 'range'; if (type === 'check') box.checked = settings[key]; else { box.min = low; box.max = high; box.step = 0.1; box.value = settings[key]; } }
        box.addEventListener('change', () => { settings[key] = type === 'check' ? box.checked : type === 'range' ? Number(box.value) : box.value; save(); touch.apply(); if (key === 'quality') applyQuality(); if (key === 'sound' && !settings.sound) audio.stop(); else audio.unlock(); });
        row.append(name, box); $('options').append(row);
    }
}
let settingsFrom = 'menu';
document.querySelectorAll('[data-open="settings"]').forEach(b => b.addEventListener('click', () => { settingsFrom = mode; drawSettings(); show('settings'); $('closeSettings').focus(); }));
$('closeSettings').addEventListener('click', () => show(settingsFrom));
$('start').addEventListener('click', start);
$('resume').addEventListener('click', resume);
const ashore = () => { fishing.stop(); letGo(); moor(); talking = null; $('bubble').hidden = true; there = old = below = sunny = false; regions.leave(); count(); physics.release(0, 0, 0); lumi.place(START.x, floorAt(START.x, START.z) + 0.1, START.z); if (wasWet) { leaveWater(model); wasWet = false; } model.snap(lumi.yaw); cam.snap(lumi); };
$('beach').addEventListener('click', () => { ashore(); resume(); });
$('kingdom').addEventListener('click', () => { letGo(); moor(); physics.release(0, 0, 0); lumi.place(GATE.x, -7.4, GATE.z - 7, 'under'); lumi.yaw = 0; cam.yaw = Math.PI; cam.pitch = -0.05; cam.snap(lumi); resume(); });
$('city').addEventListener('click', () => { letGo(); moor(); physics.release(0, 0, 0); lumi.place(CITY.x - 34, CITY.floor + 5, CITY.z + 1, 'under'); lumi.yaw = Math.PI / 2; cam.yaw = -Math.PI / 2; cam.pitch = -0.05; cam.snap(lumi); resume(); });
$('caves').addEventListener('click', () => { letGo(); moor(); physics.release(0, 0, 0); lumi.place(-59, -6.6, -25, 'under'); lumi.yaw = -Math.PI / 2; cam.yaw = Math.PI / 2; cam.pitch = -0.05; cam.snap(lumi); resume(); });
$('tropics').addEventListener('click', () => { fishing.stop(); letGo(); moor(); physics.release(0, 0, 0); lumi.place(LANDING.x, LANDING.y + 0.1, -76); if (wasWet) { leaveWater(model); wasWet = false; } lumi.yaw = Math.PI; model.snap(lumi.yaw); cam.yaw = 0; cam.pitch = -0.1; cam.snap(lumi); resume(); });
for (const z of ZONES) $(z.id).addEventListener('click', () => { const g = z.go; fishing.stop(); letGo(); moor(); physics.release(0, 0, 0); lumi.place(g.x, g.dry ? g.y : Math.max(g.y, floorAt(g.x, g.z) + 3), g.z, g.dry ? 'land' : 'under'); if (g.dry && wasWet) { leaveWater(model); wasWet = false; } lumi.yaw = g.yaw; model.snap(lumi.yaw); cam.yaw = g.yaw + Math.PI; cam.pitch = -0.08; cam.snap(lumi); resume(); });
$('posed').addEventListener('click', () => { play.photo.pose = (play.photo.pose + 1) % POSES.length; showPose(); }); $('snap').addEventListener('click', () => { play.photo.snap = true; }); $('photoDone').addEventListener('click', () => play.camera(false));
$('quit').addEventListener('click', () => { mode = 'menu'; ashore(); show('menu'); $('start').focus(); });
$('leave').addEventListener('click', () => parent.postMessage({ lumiAqua: 'leave' }, location.origin));
$('leave').hidden = parent === window;  // only means something inside Lumi's window
canvas.addEventListener('pointerdown', () => { audio.unlock(); if (cam) cam.skip(); });
addEventListener('keydown', e => {
    if (cam && cam.film && mode === 'play') cam.skip();
    if (mode === 'play' && play && play.photo.on) { const n = 'Digit123456'.indexOf(e.code.slice(-1)); if (/^Digit[1-6]$/.test(e.code)) { play.photo.pose = n - 5; showPose(); } else if (e.code === 'Escape') { play.camera(false); return; } }
    if (!$('journal').hidden && (e.code === 'Escape' || e.code === 'KeyJ')) { closeJournal(); return; }
    if (e.code !== 'Escape') return;
    if (!$('settings').hidden) $('closeSettings').click(); else if (mode === 'pause') resume(); else pause();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', pause);

// --- the loop -------------------------------------------------------------------------------------------------
const blended = (a, b, k) => (a === undefined || Math.abs(b - a) > 3 ? b : a + (b - a) * k);
const nobody = { x: 0, y: 9, z: 0, speed: 0, wet: false };
function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (document.hidden || mode === 'pause' || mode === 'held' || !lumi) return;
    advance(dt, mode === 'play' ? input.read(dt) : null);
    if (mode === 'play') adapt(dt);
}
// --- the hour and the weather ---
const weather = createWeather(); let clock = 0, sky = skyAt(MORNING, weather), haste = 0;  // haste: hours still to run through quickly, after turning the sundial
function turnSky(dt) {
    if (haste > 0) { const h = Math.min(haste, dt * 3.2); haste -= h; clock += h / 24 * DAY; } else if (settings.hours) clock += dt;
    const e = weather.step(dt, clock, !settings.hours && !weather.kept); wind.swell = weather.swell;
    if (e.thunder && mode === 'play') setTimeout(() => audio.play('thunder'), 700);
    sky = skyAt(hourAt(clock), weather);
}
let looked = 0; const peek = new THREE.Vector3(), ahead = new THREE.Vector3();
function advance(dt, read) {
    let level_, under = false;
    if (read) {
        if (read.pause) { pause(); return; }
        if (play.photo.on) { const p = play.photo; p.dist = Math.max(2.6, Math.min(13, p.dist - read.y * dt * 5)); p.lift = Math.max(-1, Math.min(3, p.lift + ((read.up ? 1 : 0) - (read.down ? 1 : 0)) * dt * 2)); cam.yaw += read.x * dt * 1.4; if (read.use) p.snap = true; if (read.photo || read.pause) play.camera(false); for (const k of ['use', 'call', 'view', 'tool', 'journal', 'pause', 'sense', 'pulse', 'door']) read[k] = false; } else if (read.photo && !cam.film && !inside) play.camera(true);
        cam.turn(read.turnX, read.turnY); if (read.sense) play.call(); if (read.pulse) play.push(cam.yaw, cam.pitch); if (read.door) play.doorKey();
        if (read.journal && !cam.film) { openJournal(); return; }
        if (read.use) use();
        if (read.call) whistle();
        if (read.view && aboard === 'sub') { inside = !inside; audio.play('take'); }
        if (read.tool && facts.has('scooter') && !aboard && !riding && (scooter || lumi.mode === 'under')) { scooter = !scooter; audio.play('motor', scooter ? 1 : 0); learn('zoom'); }
        if (scooter && lumi.mode !== 'under') scooter = false;
        // At the tiller the view swings round behind the boat, unless you are looking about
        looked = Math.abs(read.turnX) + Math.abs(read.turnY) > 0.002 ? 2.2 : looked - dt;
        if (aboard === 'boat' && looked < 0 && boat.speed > 1.5) cam.yaw += Math.atan2(Math.sin(boat.yaw + Math.PI - cam.yaw), Math.cos(boat.yaw + Math.PI - cam.yaw)) * (1 - Math.exp(-dt * 1.5));
        acc += dt;
        while (acc >= TICK) { tick(read); acc -= TICK; }
        const blend = acc / TICK;
        animate(dt, blend);
        if (aboard) fx.craft(aboard, aboard === 'boat' ? boat : sub, dt); else fx.follow(lumi, dt);
        hud(dt);
        level_ = cam.update(dt, { ...lumi, x: model.root.position.x, y: model.root.position.y, z: model.root.position.z, aboard, ...(aboard === 'sub' ? { mode: 'under', roll: sub.roll } : {}), inside: inside ? peek.set(blended(wasSub.x, sub.x, blend) + Math.sin(sub.yaw) * 0.5, blended(wasSub.y, sub.y, blend) + 0.42, blended(wasSub.z, sub.z, blend) + Math.cos(sub.yaw) * 0.5) : null }, time);
        if (cam.close) model.root.visible = false;
    } else {  // the menu: Lumi on the beach, the sea behind it
        time += dt;
        const a = Math.PI + 0.55 + Math.sin(time * 0.12) * 0.16;
        acc += dt; while (acc >= TICK) { physics.step(time); acc -= TICK; }
        model.root.position.set(lumi.x, lumi.y, lumi.z);
        model.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: a + 0.1, vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, hurtFlash: 0, won: false, react: null }, dt, time);
        camera.position.set(lumi.x + Math.sin(a) * 6.6, lumi.y + 2, lumi.z + Math.cos(a) * 6.6);
        camera.lookAt(lumi.x + 1.4, lumi.y + 1.5, lumi.z);
        level_ = waterAt(camera.position.x, camera.position.z, time);
    }
    under = camera.position.y < level_ && floorAt(camera.position.x, camera.position.z) < 0;
    physics.props.forEach((p, i) => scenery.placeProp(i, physics.pose(p)));
    const share = read ? acc / TICK : 1, soft = (c, w) => ({ x: blended(w.x, c.x, share), y: blended(w.y, c.y, share), z: blended(w.z, c.z, share), yaw: c.yaw, pitch: blended(w.pitch, c.pitch, share), roll: blended(w.roll, c.roll, share), speed: c.speed, lean: c.lean, spin: c.spin, depth: c.depth, strong: c.strong });
    const deepHere = Math.max(smooth(1.25, 0.9, inTrench(camera.position.x, camera.position.z)), smooth(-54, -62, camera.position.x) * smooth(26, 40, camera.position.z));
    dark += (smooth(17, 38, waterAt(0, 0, time) - camera.position.y) * deepHere - dark) * (1 - Math.exp(-dt * 2));
    camera.getWorldDirection(ahead);
    harbour.update(dt, time, camera.position, under, level.reach, { facts, aboard, inside, dark, boat: soft(boat, wasBoat), sub: soft(sub, wasSub), scooter: scooter && read, lumi: { x: model.root.position.x, y: model.root.position.y, z: model.root.position.z, yaw: lumi.yaw, pitch: lumi.pitch, roll: lumi.roll }, look: ahead, aspect: camera.aspect, turn: camera.quaternion });
    const seen = read ? { x: lumi.x, y: lumi.y + CENTRE, z: lumi.z, speed: lumi.speed, wet: lumi.mode !== 'land' || aboard === 'sub' } : nobody;
    // The small lives of the reef, and the big animals everybody makes room for
    giants.length = 0; if (under) { for (let i = 0; i < MANTAS; i++) giants.push({ ...mantaAt(i, time, {}), r: 2.2 }); for (const a of life.turtles) giants.push({ x: a.x, y: a.y, z: a.z, r: a.def.size * (a.ridden ? 1.6 : 0.9) }); const w = whaleAt(time, {}); if (w.here) giants.push({ x: w.x, y: w.y, z: w.z, r: 7 });
        for (const e of small.step(Math.min(dt, 0.05), time, seen, camera.position, level.reach, giants)) if (Math.hypot(e.x - camera.position.x, e.z - camera.position.z) < 26) fx.play(e.kind, e.x, e.y, e.z, e.size); }
    creatures.update(camera.position, under, seen, level.reach);
    // Schools too far to see rest; from above only the nearest one in the lagoon shows
    schools.forEach((s, i) => { const h = s.def.home; if (under ? Math.hypot(h.x - camera.position.x, h.z - camera.position.z) > level.reach + 6 : i > 0 && !(s.def.sunny && Math.hypot(h.x - camera.position.x, h.z - camera.position.z) < 45)) { scenery.hideSchool(i); return; } s.step(Math.min(dt, 0.05), seen, giants); scenery.drawSchool(i, s); });
    reef += ((read && there ? 1 : 0) - reef) * (1 - Math.exp(-dt * 0.7)); ruins += ((read && old ? 1 : 0) - ruins) * (1 - Math.exp(-dt * 0.7)); { const e = camera.position; cave += ((underHill(e.x, e.y, e.z) + underHill(lumi.x, lumi.y, lumi.z)) / 2 - cave) * (1 - Math.exp(-dt * 1.8)); if (cave < 0.002) cave = 0; pouring = Math.max(0, 1 - Math.hypot(e.x - FALL.x, e.z - FALL.z) / 24) * cave; } isle += ((read && sunny ? 1 : 0) - isle) * (1 - Math.exp(-dt * 0.8)); lostness += ((read && regions && regions.lost ? 1 : 0) - lostness) * (1 - Math.exp(-dt * 0.7)); abyssal += ((read && regions && regions.deep ? 1 : 0) - abyssal) * (1 - Math.exp(-dt * 0.6)); turnSky(dt); waterOf(reef, time, under ? dark : 0, ruins, cave, isle, under ? lostness : 0, under ? abyssal : 0, deepsea.share); skyOf(sky, weather, Math.max(cave, under ? dark : 0), isle); sea.uCaustic.value *= Math.min(1, 0.35 + sky.day); scenery.warm(isle, sky, cave);
    caves.shineOn(time, camera.position, cave, under ? dark : 0, model.root.position, dt, facts); caves.update(dt, time, camera.position, under, level.reach, { facts, puzzles });
    deepsea.shineOn(camera.position, under ? Math.max(smooth(0.15, 0.7, dark), lostness * 0.9) * (1 - cave) : 0, facts.has('helmet') && read ? abyssal : 0, model.root.position); if (lumi) kit.update(dt, time, model.root.position, lumi, facts.has('helmet') && read && lumi.mode === 'under' && !lumi.aloft && lumi.y < -26, !!read && !inside && model.root.visible); $('veil').className = read && lumi.aloft && lumi.mode === 'under' ? 'on' : ''; deepsea.update(dt, time, camera.position, under, level.reach, { facts, plates: regions.plates, lamps: regions.lamps, watch: regions.watch, lumi }); skyview.update(dt, time, camera.position, under, { facts });
    { const p = model.root.position, h = sea.uHero.value; h.set(p.x, p.y + 0.85, p.z, model.root.visible ? 1.75 : 0.001); }
    if (play) company.update(dt, time, camera, { lumi: model.root.position, yaw: read ? lumi.yaw : 0, view: cam.yaw, wants: play.friend && !inside ? play.friend.id : '', look: settings.look_, near: play.near, happy, race: play.race, sense: play.sense, pulse: play.pulse, door: settings.door, stands: settings.stands, on: !!read, facts });
    islands.update(dt, time, camera.position, under, level.reach, { facts, fishing, lumi: model.root.position });
    atlantis.update(dt, time, camera.position, under, level.reach, { facts, watchers, wheels, lumi: { x: model.root.position.x, y: model.root.position.y, z: model.root.position.z, yaw: lumi.yaw } });
    kingdom.update(dt, time, camera.position, under, life, seen, level.reach);
    people.update(dt, time, camera.position, under, { ...seen, yaw: read ? lumi.yaw : 0 }, level.reach, facts, talking && talking.id, chimes, who);
    scenery.near(camera.position, under, level.reach);
    // The pearl from the round room keeps Lumi company
    kingdom.light.visible = settings.chest;
    if (settings.chest) { const l = kingdom.light.position, a = time * 0.8, p = model.root.position, k = 1 - Math.exp(-dt * 4); l.x += (p.x + Math.sin(a) * 1.35 - l.x) * k; l.y += (p.y + 1.75 + Math.sin(time * 1.7) * 0.18 - l.y) * k; l.z += (p.z + Math.cos(a) * 1.35 - l.z) * k; kingdom.light.children[1].quaternion.copy(camera.quaternion); }
    if (read) { const w = whaleAt(time, {}); if (w.here && !singing && there) audio.play('whale'); singing = w.here; }
    { const e = skies.update(dt, time, camera.position, under, level.reach, { on: weather.rain * (1 - cave), night: sky.night, shower: weather.kind === 'stars', swell: weather.swell, clear: weather.cloud < 0.6 && cave < 0.1 }); if (e && read) audio.play('star'); if (weather.rain > 0.1 && !under && floorAt(camera.position.x, camera.position.z) < 6 && Math.random() < dt * weather.rain * 9) water.ripple(camera.position.x + (Math.random() - 0.5) * 22, camera.position.z + (Math.random() - 0.5) * 22, 0.13); }
    settings.glow = sky.night; if (read) audio.weather(weather.rain, sky.night, under, Math.max(cave, ruins * 0.3), lumi.mode === 'land');
    fx.update(dt, camera.position, under);
    scenery.update(time, model.root.position, sea.uSun.value);
    water.update(time, camera, level_, under, level.shafts * (1 - cave));
    const roar = Math.max(0, 1 - Math.hypot(camera.position.x - FALLS.x, camera.position.z - FALLS.z) / 34) * isle * (0.2 + islands.flow * 0.8), surf = sunny ? 1 - Math.min(1, Math.abs(floorAt(lumi.x, lumi.z)) / 5) : 1 - Math.min(1, Math.abs(lumi.z + 9) / 26);
    sky_ += ((read && regions.sky ? 1 : 0) - sky_) * (1 - Math.exp(-dt * 0.8)); const airy = sky_ * Math.max(0, 1 - Math.hypot(lumi.x - 116, lumi.z + 90) / 30) * (0.2 + skyview.fill * 0.6);
    lumi.glider = facts.has('glider'); lumi.bubbles = facts.has('hop') ? 1 : 0; dive.deep = facts.has('helmet');
    if (read) audio.update(time, under, surf, aboard === 'sub' ? sub.depth : lumi.depth, reef, ruins, cave, Math.max(pouring, roar, airy), isle, lostness, abyssal, sky_);
    if (read) audio.motor(aboard === 'sub' ? 1 : scooter ? 0.6 : 0, aboard === 'sub' ? sub.speed : lumi.speed);
    draw();
    if (read && play.photo.on && play.photo.snap && play.take(canvas)) { showPose(); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); }
    if (read) overlay(dt);
}

// --- start ----------------------------------------------------------------------------------------------------
applyQuality(); count();
dress(); const warm = warmShaders(renderer, scene, camera); resize();
Promise.all([createPhysics(), warm.ready]).then(([p]) => {
    physics = p; lumi = createSwimmer(p); cam = createCamera(camera, p, settings); boat = createBoat(p); sub = createSub(p); regions = setRegions(); play = setPlay(); dive.deep = facts.has('helmet'); moor();
    if (chimes.open) p.open(); if (watchers.open) p.open('palace'); if (facts.has('done:pages')) p.open('shelf'); if (facts.has('curtain')) p.open('curtain'); if (facts.has('crystal')) p.open('seal'); if (facts.has('hush')) p.open('hush'); if (facts.has('cabin')) p.open('cabin'); STONES.forEach((q, i) => { if (facts.has('stone:' + i)) p.open('stone' + i); }); settings.prism = facts.has('prism');
    scenery.setProps(p.props); model.snap(lumi.yaw); census(); track();
    for (let i = 0; i < 90; i++) { lumi.step({ x: 0, y: 0, yaw: 0, pitch: 0 }, i * TICK); p.step(i * TICK); }
    renderer.compile(scene, camera); warm.done();  // now, so nothing stutters the first time it comes into view
    $('loading').textContent = ''; $('start').disabled = false; $('start').focus();
    requestAnimationFrame(frame);
    parent.postMessage({ lumiAqua: 'ready' }, location.origin);
}).catch(error => {
    $('loading').textContent = 'The water could not start on this PC, so the lagoon cannot open.';
    parent.postMessage({ lumiAqua: 'failed', why: String(error && error.message || error).slice(0, 80) }, location.origin);
});

// For tests and tuning from the console: step(seconds, keys) plays without waiting for real time
window.aquaDebug = {
    get regions() { return regions; }, get play() { return play; }, company, deepsea, skyview, renderer, settings, scene, kingdom, small, atlantis, watchers, wheels, puzzles, caves, islands, fishing, get isle() { return isle; }, life, use, people, chimes, who, portrait, openJournal, whistle, board, stepOut, harbour, get boat() { return boat; }, get sub() { return sub; }, get aboard() { return aboard; }, get scooter() { return scooter; }, gain, get facts() { return facts; }, get talking() { return talking; }, get riding() { return riding; }, camera, sea, scenery, draw, get lumi() { return lumi; }, get cam() { return cam; }, get mode() { return mode; }, get physics() { return physics; }, schools, start, pause, resume,
    get level() { return auto; },
    step(seconds, keys = {}) { cam.skip(); mode = 'held'; for (let i = 0; i < seconds * 60; i++) advance(TICK, { x: 0, y: 0, up: false, down: false, fast: false, burst: false, turnX: 0, turnY: 0, ...keys }); $('hud').hidden = false; },
    later(seconds) { time += seconds; }, weather, get sky() { return sky; }, hour(h, kind = 'fair') { clock = (h - MORNING) / 24 * DAY; weather.kept = kind; Object.assign(weather, WEATHERS[kind]); wind.swell = weather.swell; },
    go() { mode = 'play'; },
};
