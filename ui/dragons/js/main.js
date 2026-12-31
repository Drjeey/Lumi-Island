// Dragon Realms, the Ember Glade: input, camera, screens, saving, and the loop that draws what sim.js decides.
import { createSim, stageOf, STAGES } from './sim.js';
import { heightAt, TREE, ROCKS, TREES, PILLARS, SPIRES, BRAZIERS, LANTERNS, WISPS, HALL, PLOTS, ICICLES, SEALS, GIANTS, BUDS, LAVA, CRAGS, BEACONS } from './world.js';
import { buildEmberfall } from './emberfall.js';
import { buildPowersView } from './powers-view.js';
import { buildSanctuaryView } from './sanctuary-view.js';
import { buildFrostView } from './frost-view.js';
import { buildWildView } from './wild-view.js';
import { buildStormView } from './storm-view.js';
import { buildFriendsView } from './friends-view.js';
import { SCALES, placed } from './sanctuary.js';
import { journal } from './journal.js';
import { clean, NAMES } from './save.js';
import { SPECIES, FIRST } from './species.js';
import { buildScenery } from './scenery.js';
import { buildAtmosphere } from './atmosphere.js';
import { buildHistory } from './history.js';
import { rim } from './hide.js';
import { clock } from './surface.js';
import { buildDragon } from './dragon.js';
import { createFx } from './fx.js';
import { buildNest } from './nest.js';
import { createSky } from './sky.js';
import { createAudio } from './audio.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { SKINS, resolveLook } from '../../battle/js/skins.js';

const THREE = window.THREE, $ = id => document.getElementById(id), SAVE = 'lumiDragons', PI = Math.PI;
const species = SPECIES[FIRST];

let raw = null;
try { raw = JSON.parse(localStorage.getItem(SAVE)); } catch (e) {}
const settings = clean(raw, matchMedia('(prefers-reduced-motion: reduce)').matches);
if (settings.skin !== 'mine' && !SKINS.some(s => s.id === settings.skin)) settings.skin = 'mine';
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(settings)); } catch (e) {} };

// --- scene ----------------------------------------------------------------------------------------------------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
const scenery = buildScenery(scene), fx = createFx(scene), audio = createAudio(settings);
// Kindle wears whichever scales were chosen at the mirror stone, so the model is rebuilt when they change
let dragon = null, wearing = '';
function dressDragon(id) {
    const colors = (SCALES.find(s => s.id === id) || SCALES[0]).colors;
    if (dragon) { scene.remove(dragon.root); dragon.root.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
    dragon = buildDragon(colors ? { ...species, colors: { ...species.colors, ...colors } } : species); scene.add(dragon.root); wearing = id;
}
const nest = buildNest(scene);
const atmosphere = buildAtmosphere(scene);
const story = {};
for (const name of ['glade', 'emberfall', 'frostfang', 'wildlands', 'stormreach', 'sanctuary']) { story[name] = new THREE.Group(); story[name].visible = false; scene.add(story[name]); }
const history = buildHistory(scene, story);
// one warm light that goes where the fire is: Kindle's breath, or else the nearest lava
const glowLight = new THREE.PointLight(0xFF7A28, 0, 20, 2); scene.add(glowLight);
const RIM = { glade: 0xA06838, emberfall: 0xD04818, frostfang: 0x4A90D8, wildlands: 0x86A040, stormreach: 0x9A7AE0, sanctuary: 0xB08868 };
const emberfall = buildEmberfall(scene, scenery, species);
const powersView = buildPowersView(scenery.group);
const sanctuaryView = buildSanctuaryView(scene, scenery);
const frostView = buildFrostView(scene, scenery);
const wildView = buildWildView(scene, scenery);
const stormView = buildStormView(scene, scenery);
const friendsView = buildFriendsView(scene, fx);
// The hatchling is the same kind of dragon, paler, with a big head and small wings. Built when first needed
const BABY = { ...species, body: { wing: 0.72 }, colors: { ...species.colors, back: 0x8A4A2E, side: 0xC4703F, belly: 0xE8CC98, membrane: 0xD0693A } };
let hatchling = null;
function drawBaby(dt) {
    const b = sim.baby;
    if (!hatchling) { hatchling = buildDragon(BABY); hatchling.head.scale.multiplyScalar(1.4); scene.add(hatchling.root); }
    const size = 0.3 + 0.18 * Math.min(1, settings.care / 60);
    hatchling.root.visible = true;
    hatchling.root.scale.setScalar(size);
    hatchling.root.position.set(b.x, b.y, b.z);
    hatchling.root.rotation.y = b.yaw;
    const look = b.look ? babyLook.set(b.look.x, sim.lumi.y + 1.2, b.look.z) : null;
    hatchling.animate({ act: b.act, t: b.t, mood: b.mood, speed: Math.min(4, b.speed / size * 0.5), turn: b.turn, look, calm: settings.reducedMotion }, dt, time);
}
// Sharpness steps down on its own when the PC cannot keep up: it never steps back up, so it cannot flicker
const SHARP = [1.5, 1, 0.75];
let sharp = 0, frames = 0, spent = 0, shadowTurn = false;
function adapt(dt) {
    if (dt > 0.2 || mode !== 'play' || sharp === SHARP.length - 1) return;  // a stall is not the usual speed
    frames++; spent += dt;
    if (spent < 3) return;
    if (spent / frames > 1 / 45) { sharp++; resize(); }
    frames = spent = 0;
}
function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, SHARP[sharp]));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / Math.max(1, innerHeight); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

let lumi = null;
function dress() {
    if (lumi) scene.remove(lumi.root);
    lumi = buildLumi({ element: 'fire', color: 0xFFD9C4, accent: 0xFFB067, glow: 0xFFD9A0 }, resolveLook(settings.skin));
    scene.add(lumi.root);
    if (sim) lumi.snap(sim.lumi.yaw);
}

// The seed Kindle plays fetch with, and the berry Lumi carries
const seedMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshStandardMaterial({ color: 0x8FE9D0, emissive: 0x2E9C86, roughness: 0.3 })); seedMesh.castShadow = true;
const berryMesh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 8), new THREE.MeshStandardMaterial({ color: 0xFF5A6E, emissive: 0x66101E, roughness: 0.35 }));
scene.add(seedMesh, berryMesh);

let sim = createSim(settings), mode = 'menu', time = 0;
// Jolt takes a moment to wake; riding waits for it
let sky = null;
createSky().then(s => { sky = s; sim.setSky(s); }).catch(() => note('Flying could not start on this PC. Everything else works.', 8));
resize();
dress();

// --- input ----------------------------------------------------------------------------------------------------
const held = new Set(), tapped = new Set();
const view = { yaw: 0, pitch: 0.3, dist: 9 };
let drag = null, stick = null;
addEventListener('keydown', e => {
    if (e.code === 'Escape' && !e.repeat) { if (mode === 'play') pause(); else if (mode === 'pause' || mode === 'journal') resume(); return; }
    if (e.code === 'KeyJ' && !e.repeat) { if (mode === 'play') openJournal(); else if (mode === 'journal') resume(); return; }
    if (mode !== 'play' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) e.target.blur();
    if (/^(Key[WASDEFGHPR]|Arrow|Space|Shift)/.test(e.code)) e.preventDefault();
    if (!e.repeat) { held.add(e.code); tapped.add(e.code); }
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => { held.clear(); drag = stick = null; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
    canvas.focus(); canvas.setPointerCapture(e.pointerId);
    // a finger on the left half is a walking stick, anything else turns the camera
    if (e.pointerType === 'touch' && e.clientX < innerWidth / 2 && !stick) stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 };
    else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', e => {
    if (stick && e.pointerId === stick.id) { stick.x = Math.max(-1, Math.min(1, (e.clientX - stick.x0) / 60)); stick.y = Math.max(-1, Math.min(1, (stick.y0 - e.clientY) / 60)); }
    else if (drag && e.pointerId === drag.id) { view.yaw -= (e.clientX - drag.x) * 0.005 * settings.look; view.pitch = Math.max(0.05, Math.min(1.1, view.pitch + (e.clientY - drag.y) * 0.004 * settings.look)); drag.x = e.clientX; drag.y = e.clientY; }
});
const release = e => { if (stick && e.pointerId === stick.id) stick = null; if (drag && e.pointerId === drag.id) drag = null; };
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', e => { view.dist = Math.max(5, Math.min(15, view.dist + Math.sign(e.deltaY))); e.preventDefault(); }, { passive: false });

// A controller, or a phone being one (ui/app-pads.js), presses the same keys. Standard gamepad layout
const PAD_KEYS = { 0: 'Space', 1: 'ShiftLeft', 2: 'KeyF', 3: 'KeyE', 4: 'KeyG', 5: 'KeyH', 6: 'KeyR', 7: 'ShiftRight' };
let padWas = [];
function readPad(dt) {
    const p = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean), now = p ? p.buttons.map(b => b.pressed) : [];
    for (const [i, code] of Object.entries(PAD_KEYS)) {
        if (now[i] && !padWas[i]) { held.add(code); tapped.add(code); }
        else if (!now[i] && padWas[i]) held.delete(code);
    }
    const start = now[9] && !padWas[9], book = now[8] && !padWas[8], far = p ? Math.hypot(p.axes[0], p.axes[1]) : 0;
    padWas = now;
    if (p && (!stick || stick.pad) && far > 0.16) stick = { pad: true, id: -1, x: p.axes[0], y: -p.axes[1] };
    else if (stick && stick.pad) stick = null;
    if (p) { const u = Math.abs(p.axes[2] || 0) > 0.16 ? p.axes[2] : 0, v = Math.abs(p.axes[3] || 0) > 0.16 ? p.axes[3] : 0; view.yaw -= u * dt * 2.6 * settings.look; view.pitch = Math.max(0.05, Math.min(1.1, view.pitch + v * dt * 1.8 * settings.look)); }
    if (start) pause(); else if (book) openJournal();
}

function readInput() {
    const on = (...codes) => codes.some(c => held.has(c) || tapped.has(c));
    let side = (on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0), ahead = (on('KeyW', 'ArrowUp') ? 1 : 0) - (on('KeyS', 'ArrowDown') ? 1 : 0);
    if (stick) { side = stick.x; ahead = stick.y; }
    const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw);
    const out = { x: -sin * ahead + cos * side, z: -cos * ahead - sin * side, run: on('ShiftLeft', 'ShiftRight') || (!!stick && Math.hypot(stick.x, stick.y) > 0.95), jump: tapped.has('Space') };
    if (tapped.has('KeyE')) act('use');
    if (tapped.has('KeyF')) act('call');
    if (tapped.has('KeyR')) act('ride');
    if (tapped.has('KeyG')) act('breathe');
    if (tapped.has('KeyH')) act('gust');
    out.fly = { turn: side, ahead, beat: on('Space'), dive: out.run };
    tapped.clear();
    return out;
}

// --- HUD ------------------------------------------------------------------------------------------------------
const PROMPTS = { volt: 'Say hello to Volt', gale: 'Talk with Gale', fern: 'Say hello to Fern', bracken: 'Talk with Bracken', rime: 'Say hello to Rime', neve: 'Talk with Neve', enter: 'Go to the Sanctuary', leave: 'Back to the glade', caretaker: 'Talk with Bramble', style: 'Try other scales', decorate: 'Set something here', dance: 'Join the wisp dance', talk: 'Talk with Ashka', light: 'Ask Kindle to light it', takeEgg: 'Gather up the egg', lay: 'Settle it in the nest', warm: 'Warm it with your mittens', petBaby: 'Stroke the hatchling', feedBaby: 'Share the sunberry', pick: 'Pick a sunberry', feed: 'Offer the sunberry', take: 'Pick up the glow seed', throw: 'Throw the seed', pet: `Pet ${species.name}`, hello: 'Hold out a mitten' };
let shown = null, noteTimer = 0;
function note(text, seconds = 3.6) { $('note').textContent = text; $('note').classList.add('on'); clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').classList.remove('on'), seconds * 1000); }
function act(which) {
    if (mode !== 'play') return;
    if (which === 'use') sim.use(); else if (which === 'ride') sim.ride(); else if (which === 'breathe') sim.breathe(); else if (which === 'gust') sim.gust(); else sim.call();
    canvas.focus();
}
$('use').addEventListener('click', () => act('use'));
$('call').addEventListener('click', () => act('call'));
$('ride').addEventListener('click', () => act('ride'));
$('breathe').addEventListener('click', () => act('breathe'));
$('gust').addEventListener('click', () => act('gust'));
$('journalBtn').addEventListener('click', () => openJournal());
$('closeJournal').addEventListener('click', () => resume());
// touch and mouse: hold to flap or dive
for (const [id, code] of [['beat', 'Space'], ['dive', 'ShiftLeft']]) {
    $(id).addEventListener('pointerdown', e => { e.preventDefault(); $(id).setPointerCapture(e.pointerId); held.add(code); tapped.add(code); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) $(id).addEventListener(end, () => held.delete(code));
}
$('pauseBtn').addEventListener('click', () => pause());
function hud() {
    const want = sim.prompt();
    if (want !== shown) { shown = want; $('use').hidden = !want; $('useText').textContent = PROMPTS[want] || ''; }
    $('call').hidden = !settings.met || sim.riding;
    $('breathe').hidden = !sim.canBreathe();
    $('gust').hidden = !sim.canGust();
    const mount = sim.ridePrompt(), airborne = sim.riding && sim.flight.mode !== 'ground';
    $('ride').hidden = !mount; $('rideText').textContent = { on: 'Climb on', off: 'Hop down', land: 'Land' }[mount] || '';
    $('beat').hidden = !sim.riding; $('dive').hidden = !airborne;
    $('beatText').textContent = airborne ? 'Flap' : 'Take off';
    const following = sim.dragon.following, label = following ? 'Wait here' : 'Come with me';
    if ($('callText').textContent !== label) $('callText').textContent = label;
    $('bond').hidden = !settings.met;
    const stage = stageOf(settings.trust), low = STAGES[stage].at, high = STAGES[stage + 1] ? STAGES[stage + 1].at : 100;
    if ($('stage').textContent !== STAGES[stage].name) $('stage').textContent = STAGES[stage].name;
    $('trust').style.width = `${Math.min(100, (settings.trust - low) / (high - low) * 100)}%`;
    const young = settings.egg === 'nest' ? `Egg warmth ${Math.floor(settings.warmth)}%` : settings.egg === 'hatched' ? `${settings.baby} · growing ${Math.floor(Math.min(100, settings.care / 0.6))}%` : '';
    if ($('young').textContent !== young) $('young').textContent = young;
    const hint = sim.powers.hint();
    if (hint) { $('goal').textContent = hint; return; }
    if (sim.region === 'stormreach') {
        $('goal').textContent = settings.volt ? 'Volt is awake. The violet ring leads home.' : `Stormreach. Fly through the dark beacons: ${3 - [0, 1, 2].filter(k => settings.beacons & (1 << k)).length} left.`;
        return;
    }
    if (sim.region === 'wildlands') {
        $('goal').textContent = settings.fern ? 'Fern is awake. The gold ring leads home.' : `The Wildlands. Buds still asleep: ${3 - [0, 1, 2].filter(k => settings.blooms & (1 << k)).length}.`;
        return;
    }
    if (sim.region === 'frostfang') {
        $('goal').textContent = settings.rime ? 'Rime is awake. The blue ring leads home.' : `Frostfang. Ice seals left: ${3 - [0, 1, 2].filter(k => settings.seals & (1 << k)).length}.`;
        return;
    }
    if (sim.region === 'sanctuary') { $('goal').textContent = `The Sanctuary. ${placed(settings)} of ${PLOTS.length} circles furnished.`; return; }
    if (sim.region === 'emberfall') {
        const left = 3 - [0, 1, 2].filter(k => settings.kindled & (1 << k)).length;
        $('goal').textContent = settings.elder ? 'The Elder is awake. The green ring leads home.'
            : !settings.keeper ? 'Emberfall. Someone is waiting by a lantern.'
                : left ? `Braziers still cold: ${left}. One can only be reached on the wing.` : '';
        return;
    }
    if (sim.riding) {
        $('goal').textContent = sim.flight.mode === 'ground' ? 'Riding Kindle. Space to take off, R to hop down.'
            : !settings.kindled ? 'Fly through the orange ring to Emberfall, blue to Frostfang, gold to the Wildlands, violet to Stormreach. R lands.'
            : `Sky embers: ${sim.embers.filter(e => !e.lit).length} of ${sim.embers.length}. A and D steer, Space flaps, Shift dives, R lands.`;
        return;
    }
    $('goal').textContent = !settings.met ? 'Something is hiding by the old tree. Walk up quietly.'
        : stage === 0 ? 'Let Kindle get to know you. Sunberries help.'
            : sim.lumi.egg ? 'Carry the egg to the stone nest near the pond.'
                : sim.eggWaiting() ? 'Kindle keeps glancing at the old ruin. Something is there.'
                    : settings.egg === 'nest' ? 'Keep the egg warm. It never cools, so there is no hurry.'
                        : stage === 1 ? 'Play fetch, share berries and pet Kindle to earn its trust.'
                            : stage === 2 ? 'Kindle trusts you, and will carry you. Press R beside it.'
                                : stage === 3 ? 'Kindle comes running to greet you now.' : 'Best companions. Stand still a while beside Kindle.';
}

// --- what the simulation says happened ------------------------------------------------------------------------
const at = new THREE.Vector3(), dir = new THREE.Vector3();
function hear(name, x, z, vol = 0.35) {
    const d = Math.hypot(x - camera.position.x, z - camera.position.z), right = Math.cos(view.yaw) * (x - sim.lumi.x) - Math.sin(view.yaw) * (z - sim.lumi.z);
    audio.play(name, vol / (1 + Math.max(0, d - 8) * 0.12), right / 10);
}
const VOICE = { peek: 'curious', approach: 'curious', startle: 'yelp', greet: 'trill', pet: 'purr', eat: 'chomp', celebrate: 'chirp', sniff: 'curious', stretch: 'yawn', fetch: 'chirp', chase: 'trill', sit: 'chirp' };
let flaming = 0;
function hearEvents() {
    const d = sim.dragon, l = sim.lumi;
    for (const e of sim.take()) {
        if (e.type === 'act' && VOICE[e.act]) hear(VOICE[e.act], d.x, d.z);
        else if (e.type === 'say') note(e.text);
        else if (e.type === 'met') { note(`You met ${species.name}, a young Emberwing!`, 5); hear('met', d.x, d.z, 0.5); fx.play('sparks', at.set(d.x, d.y + 2.6, d.z)); save(); }
        else if (e.type === 'takeEgg' || e.type === 'lay') { audio.play('pick', 0.35); if (e.type === 'lay') save(); }
        else if (e.type === 'warm') { fx.play('hearts', at.set(nest.egg.position.x, nest.egg.position.y + 0.6, nest.egg.position.z)); audio.play('purr', 0.2); }
        else if (e.type === 'crack') { fx.play('sparks', at.copy(nest.egg.position)); audio.play('pick', 0.5); save(); }
        else if (e.type === 'hatch') { note(`It hatched! Say hello to ${settings.baby}. You can change the name in the pause menu.`, 7); audio.play('met', 0.5); for (const up of [0, 0.5, 1]) fx.play('sparks', at.set(sim.baby.x, sim.baby.y + 0.5 + up, sim.baby.z)); save(); }
        else if (e.type === 'petBaby' || e.type === 'feedBaby') { fx.play('hearts', at.set(sim.baby.x, sim.baby.y + 1.4, sim.baby.z)); hear(e.type === 'petBaby' ? 'purr' : 'chomp', sim.baby.x, sim.baby.z, 0.3); save(); }
        else if (e.type === 'babyAct') { if (['pet', 'follow', 'stretch'].includes(e.act)) hear('chirp', sim.baby.x, sim.baby.z, 0.2); }
        else if (e.type === 'stage') { note([
            '', `${species.name} knows you now. It will follow if you ask, and likes to be petted.`,
            `${species.name} trusts you. It will carry you (R beside it), and beat up a wing gust (H).`,
            `${species.name} and you are bonded. It will run to greet you, and warms eggs with a stronger flame.`,
            `Best companions. When you rest nearby, ${species.name} curls up beside you.`][e.stage], 6); audio.play('stage', 0.5); fx.play('hearts', at.set(d.x, d.y + 3, d.z)); save(); }
        else if (e.type === 'pet' || e.type === 'feed') { fx.play('hearts', at.set(d.x, d.y + 3, d.z)); save(); }
        else if (e.type === 'returned') { fx.play('hearts', at.set(d.x, d.y + 3, d.z)); save(); }
        else if (e.type === 'pick') { hear('pick', e.x, e.z); fx.play('sparks', at.set(e.x, heightAt(e.x, e.z) + 1.2, e.z)); }
        else if (e.type === 'take') audio.play('pick', 0.3);
        else if (e.type === 'throw') audio.play('throw', 0.3);
        else if (e.type === 'bounce') { hear('bounce', sim.seed.x, sim.seed.z); fx.play('dust', at.set(sim.seed.x, sim.seed.y - 0.2, sim.seed.z)); }
        else if (e.type === 'talk') { note(e.text, 8); hear('chirp', l.x, l.z, 0.4); save(); }
        else if (e.type === 'kindle') { const b = BRAZIERS[e.i]; fx.play('sparks', at.set(b.x, heightAt(b.x, b.z) + b.y + 1, b.z)); audio.play('flame', 0.5); save(); }
        else if (e.type === 'wake') { note('The ground hums. The Elder opens its eyes, and leaves an ember with Kindle. Press G to breathe flame.', 9); audio.play('met', 0.6); save(); }
        else if (e.type === 'travel') { note({ emberfall: 'Emberfall.', frostfang: 'Frostfang.', wildlands: 'The Verdant Wildlands.', stormreach: 'Stormreach.' }[e.to] || 'Home to the Ember Glade.', 5); audio.play('stage', 0.4); view.yaw = d.yaw + PI; focus.set(d.x, d.y + 3, d.z); save(); }
        else if (e.type === 'gust') { audio.play('flap', 0.6); for (let k = 0; k < 7; k++) { const a = d.yaw + (k - 3) * 0.22, r = 2.5 + (k % 3); fx.play('dust', at.set(d.x + Math.sin(a) * r, heightAt(d.x, d.z) + 0.5 + (k % 2) * 0.6, d.z + Math.cos(a) * r)); } }
        else if (e.type === 'drift') { audio.play('pick', 0.5); save(); }
        else if (e.type === 'lantern') { const q = LANTERNS[e.i]; fx.play('sparks', at.set(q.x, heightAt(q.x, q.z) + 1.8, q.z)); audio.play('stage', 0.3); save(); }
        else if (e.type === 'wisp') { fx.play('sparks', at.set(WISPS.x, heightAt(WISPS.x, WISPS.z) + 2.3, WISPS.z)); audio.play('pick', 0.4); }
        else if (e.type === 'danced') { note(e.first ? 'The wisps circle you both. They will remember this dance.' : 'A lovely dance.', 6); audio.play('met', 0.5); for (const up of [1, 2, 3]) fx.play('sparks', at.set(WISPS.x, heightAt(WISPS.x, WISPS.z) + up, WISPS.z)); fx.play('hearts', at.set(d.x, d.y + 3, d.z)); save(); }
        else if (e.type === 'arch') { note(e.to === 'sanctuary' ? 'The Sanctuary. Home.' : 'Back in the Ember Glade.', 5); audio.play('stage', 0.4); view.yaw = 0; focus.set(l.x, l.y + 1.3, l.z); lumi.snap(l.yaw); save(); }
        else if (e.type === 'decorate') { const q = PLOTS[e.i]; fx.play('sparks', at.set(q.x, 1.2, q.z)); audio.play('pick', 0.4); save(); }
        else if (e.type === 'style') { fx.play('sparks', at.set(d.x, d.y + 2.5, d.z)); audio.play('met', 0.4); save(); }
        else if (e.type === 'seal') { const q = SEALS[e.i]; fx.play('sparks', at.set(q.x, heightAt(q.x, q.z) + 1.5, q.z)); audio.play('flame', 0.5); save(); }
        else if (e.type === 'thaw') { note('The ice around the old den falls away. Rime opens its eyes.', 8); audio.play('met', 0.6); save(); }
        else if (e.type === 'bloom') { const q = BUDS[e.i]; fx.play('sparks', at.set(q.x, heightAt(q.x, q.z) + 1.6, q.z)); audio.play('met', 0.3); save(); }
        else if (e.type === 'bloomed') { note('Pollen fills the air. Under the great roots, Fern stirs.', 8); audio.play('met', 0.6); save(); }
        else if (e.type === 'beacon') { const q = BEACONS[e.i]; fx.play('sparks', at.set(q.x, q.y, q.z)); audio.play('met', 0.4); save(); }
        else if (e.type === 'charged') { note('All three beacons sing. Down on the rock, Volt springs awake.', 8); audio.play('stage', 0.6); save(); }
        else if (e.type === 'greeting') { fx.play('hearts', at.set(l.x, l.y + 2.4, l.z)); audio.play('purr', 0.4); save(); }
        else if (e.type === 'lift') note('Warm air. Up you go!', 2.5);
        else if (e.type === 'mount') audio.play('pick', 0.3);
        else if (e.type === 'takeoff') { audio.play('flap', 0.5); fx.play('dust', at.set(d.x, d.y + 0.1, d.z)); save(); }
        else if (e.type === 'beat') audio.play('flap', 0.3);
        else if (e.type === 'landed') { note('A soft landing.'); for (const [ox, oz] of [[0, 0], [1.6, 0.8], [-1.6, 0.8], [0.8, -1.5], [-0.8, -1.5]]) fx.play('dust', at.set(d.x + ox, d.y + 0.1, d.z + oz)); audio.play('step', 0.4); save(); }
        else if (e.type === 'ember') { fx.play('sparks', at.set(e.x, e.y, e.z)); audio.play('met', 0.35); if (e.left) note(`A sky ember! ${e.left} to go.`); save(); }
        else if (e.type === 'allEmbers') { note(`Every sky ember! ${species.name} is very proud of you both.`, 6); audio.play('stage', 0.5); fx.play('hearts', at.set(d.x, d.y + 3, d.z)); save(); }
        else if (e.type === 'jump') { audio.play('jump', 0.25); fx.play('dust', at.set(l.x, l.y + 0.1, l.z)); }
        else if (e.type === 'flame') { flaming = 0.7; hear('flame', d.x, d.z, 0.4); }
    }
}

// --- camera ---------------------------------------------------------------------------------------------------
const seatAt = new THREE.Vector3(), turned = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const focus = new THREE.Vector3(), want = new THREE.Vector3(), eye = new THREE.Vector3();
let film = 0, filmFor = 0, close = 0, fixed = null;
const BLOCKS = [{ ...TREE, h: 12 }, ...ROCKS.map(r => ({ ...r, h: r.r * 1.4 })), ...TREES.map(t => ({ ...t, h: t.h })), ...PILLARS.map(q => ({ ...q, h: 6 })), ...SPIRES, BRAZIERS[2], ...HALL, ...ICICLES, ...GIANTS, ...BEACONS, ...CRAGS].map(b => ({ h: 12, ...b }));
// how far along focus -> eye the view is clear of trunks and rocks
function clear(from, to) {
    let best = 1;
    const dx = to.x - from.x, dz = to.z - from.z, len2 = dx * dx + dz * dz || 1;
    for (const b of BLOCKS) {
        const u = Math.max(0, Math.min(1, ((b.x - from.x) * dx + (b.z - from.z) * dz) / len2));
        if (u < best && u > 0.05 && Math.hypot(from.x + dx * u - b.x, from.z + dz * u - b.z) < b.r + 0.2 && from.y + (to.y - from.y) * u < b.h) best = Math.max(0.25, u - 0.1);
    }
    return best;
}
function frame(dt) {
    const l = sim.lumi, d = sim.dragon;
    if (fixed) { camera.position.set(d.x + Math.sin(d.yaw + fixed.yaw) * fixed.dist, d.y + fixed.height, d.z + Math.cos(d.yaw + fixed.yaw) * fixed.dist); camera.lookAt(d.x, d.y + 1.6, d.z); return; }
    if (mode === 'menu') {  // behind the title: look at the old tree and whoever is beside it
        camera.position.set(Math.sin(time * 0.05) * 5 + 7, 5.5, 8); camera.lookAt(focus.set(0, 3, -12)); return;
    }
    const together = ['greet', 'pet', 'eat', 'celebrate'].includes(d.act) && Math.hypot(d.x - l.x, d.z - l.z) < 6;
    close += ((together && !sim.riding ? 1 : 0) - close) * (1 - Math.exp(-dt * 3));
    const air = sim.riding && sim.flight.mode !== 'ground';
    const fov = 50 + (air && !settings.reducedMotion ? Math.max(0, sim.flight.speed - 10) * 1.1 : 0);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 4)); camera.updateProjectionMatrix(); }
    // in the air the camera drifts round behind, unless you are turning it yourself
    if (air && !drag) view.yaw += Math.atan2(Math.sin(d.yaw + PI - view.yaw), Math.cos(d.yaw + PI - view.yaw)) * (1 - Math.exp(-dt * 2.5));
    want.set(l.x + (d.x - l.x) * 0.5 * close, l.y + 1.3 + close * 0.6, l.z + (d.z - l.z) * 0.5 * close);
    if (sim.riding) want.set(d.x, d.y + 3, d.z);
    focus.lerp(want, 1 - Math.exp(-dt * (sim.riding ? 14 : 8)));
    let yaw = view.yaw, pitch = view.pitch, dist = view.dist - close * 1.6 + (sim.riding ? (camera.aspect < 0.8 ? 9 : 3) : 0);
    if (close > 0.05 && !settings.reducedMotion) {  // swing round to see both from the side
        const side = Math.atan2(d.x - l.x, d.z - l.z) + PI / 2;
        let off = Math.atan2(Math.sin(side - yaw), Math.cos(side - yaw));
        if (Math.abs(off) > PI / 2) off -= Math.sign(off) * PI;
        yaw += off * close * 0.75; pitch += (0.2 - pitch) * close;
    }
    if (film > 0) {
        film = Math.max(0, film - dt);
        const u = 1 - film / filmFor, e = u * u * (3 - 2 * u);
        yaw += (1 - e) * 1.1; pitch += (1 - e) * 0.45; dist += (1 - e) * 26;
        if (!film) $('skip').hidden = true;
    }
    eye.set(focus.x + Math.sin(yaw) * Math.cos(pitch) * dist, focus.y + Math.sin(pitch) * dist, focus.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    const free = clear(focus, eye);
    eye.lerpVectors(focus, eye, free);
    eye.y = Math.max(eye.y, heightAt(eye.x, eye.z) + 0.6);
    camera.position.copy(eye);
    camera.lookAt(focus);
}
$('skip').addEventListener('click', () => { film = 0; $('skip').hidden = true; canvas.focus(); });

// --- the loop -------------------------------------------------------------------------------------------------
const TICK = 1 / 60, still = { x: 0, z: 0 };
let puffIn = 2;
let acc = 0, last = performance.now(), ambient = 0, strides = 0, saveIn = 8;
const lookAt = new THREE.Vector3(), babyLook = new THREE.Vector3(), mouthAt = new THREE.Vector3();
function draw(dt) {
    time += dt;
    if (wearing !== settings.scales) dressDragon(settings.scales);
    const l = sim.lumi, d = sim.dragon;
    lumi.root.position.set(l.x, l.y, l.z);
    const petting = d.act === 'pet' || d.act === 'sniff';
    lumi.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: petting ? Math.atan2(d.x - l.x, d.z - l.z) : l.yaw, vel: { x: l.vx, y: 0, z: l.vz }, grounded: sim.riding || !l.air, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: d.act === 'celebrate' && !l.speed, react: null }, dt, time);
    if (petting) { const h = lumi.parts.hands[1].g; h.position.set(0.55, 0.25 + Math.sin(time * 6) * 0.2, 1.35); }
    if (l.berry || l.seed || l.egg) lumi.parts.hands.forEach((h, i) => h.g.position.set(i ? 0.42 : -0.42, -0.2, 1.15));

    dragon.root.position.set(d.x, d.y, d.z);
    const f = sim.flight, air = sim.riding && f.mode !== 'ground';
    dragon.root.rotation.set(air ? -f.pitch : 0, d.yaw, air ? f.roll : 0, 'YXZ');
    let look = null;
    if (d.look) look = lookAt.set(d.look.x, d.look === l ? l.y + 1.2 : d.look.y, d.look.z);
    if (dragon.animate({ act: d.act, t: d.t, mood: d.mood, speed: d.speed, turn: d.turn, look, calm: settings.reducedMotion, fly: air ? f : null }, dt, time)) hear('flap', d.x, d.z, 0.22);
    dragon.root.updateMatrixWorld(true);
    dragon.mouth.getWorldPosition(mouthAt);
    if (sim.riding) {
        // sit Lumi on the saddle and lean with the flight
        lumi.root.position.copy(dragon.seat.getWorldPosition(seatAt));
        lumi.root.quaternion.copy(dragon.root.quaternion).multiply(turned.setFromAxisAngle(UP, -d.yaw));
    } else lumi.root.rotation.set(0, 0, 0);

    const s = sim.seed;
    if (s.state === 'mouth') seedMesh.position.copy(mouthAt); else seedMesh.position.set(s.x, s.y, s.z);
    seedMesh.rotation.y += dt * (s.state === 'flying' ? 8 : 0.7);
    berryMesh.visible = l.berry;
    berryMesh.position.set(l.x + Math.sin(l.yaw) * 1.05, l.y + 0.82, l.z + Math.cos(l.yaw) * 1.05);

    if (settings.egg === 'hatched' && (sim.region === 'glade' || sim.region === 'sanctuary')) drawBaby(dt); else if (hatchling) hatchling.root.visible = false;
    nest.update(time, settings, l, sim.eggWaiting(), settings.reducedMotion);
    if (flaming > 0) { flaming -= dt; dir.set(Math.sin(d.yaw), 0.15, Math.cos(d.yaw)); fx.play('flame', mouthAt, dir); }
    if (!air && d.speed > 1.5 && (strides += d.speed * dt) > 1.6) { strides = 0; hear('step', d.x, d.z, 0.18); if (d.speed > 4.5) fx.play('dust', at.set(d.x, d.y + 0.1, d.z)); }
    if ((ambient -= dt) <= 0) {
        ambient = d.act === 'sleep' ? 0.3 : 0.35;
        fx.play('firefly', at.set(l.x + (Math.random() - 0.5) * 30, l.y + 0.5 + Math.random() * 4, l.z + (Math.random() - 0.5) * 30));
        fx.play('ember', at.set(d.x + (Math.random() - 0.5) * 2, d.y + 1 + Math.random(), d.z + (Math.random() - 0.5) * 2));
        if (d.act === 'sleep' && Math.random() < 0.1) hear('snore', d.x, d.z, 0.3);
    }
    if (!settings.reducedMotion) clock.value = time;  // wind, clouds and the glow in the cracks
    atmosphere.update(time, sim, settings, settings.reducedMotion);
    history.update(time, dt, sim, settings.reducedMotion);
    rim.value.setHex(RIM[sim.region]);
    if (flaming > 0) { glowLight.position.copy(mouthAt); glowLight.position.x += Math.sin(d.yaw) * 1.5; glowLight.position.z += Math.cos(d.yaw) * 1.5; glowLight.intensity = 2.2 + Math.sin(time * 37) * 0.5; }
    else if (sim.region === 'emberfall') {
        const q = LAVA.reduce((a, b) => (Math.hypot(a.x - l.x, a.z - l.z) < Math.hypot(b.x - l.x, b.z - l.z) ? a : b));
        glowLight.position.set(q.x, heightAt(q.x, q.z) + 2.2, q.z); glowLight.intensity = 1.3;
    } else glowLight.intensity = 0;
    // smoke curls from Kindle's nostrils while it rests
    if (!air && !settings.reducedMotion && flaming <= 0 && (puffIn -= dt) <= 0) { puffIn = d.act === 'sleep' ? 1.4 : 2.6 + Math.random() * 2; fx.play('smoke', at.set(mouthAt.x, mouthAt.y + 0.14, mouthAt.z)); }
    scenery.update(time, dt, sim, settings.reducedMotion);
    emberfall.update(time, dt, sim, settings, settings.reducedMotion, camera);
    powersView.update(time, dt, sim, settings, settings.reducedMotion);
    sanctuaryView.update(time, dt, sim, settings, settings.reducedMotion);
    frostView.update(time, dt, sim, settings, settings.reducedMotion, camera);
    wildView.update(time, dt, sim, settings, settings.reducedMotion);
    stormView.update(time, dt, sim, settings, settings.reducedMotion, camera);
    friendsView.update(time, dt, sim, settings, settings.reducedMotion);
    fx.update(dt);
    frame(dt);
    // on a PC that could not keep up, shadows are redrawn every other frame: they are the dearest part
    renderer.shadowMap.autoUpdate = sharp < SHARP.length - 1;
    if (!renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = (shadowTurn = !shadowTurn);
    renderer.render(scene, camera);
}
function advance(dt, input) {
    acc += dt;
    while (acc >= TICK) { sim.step(TICK, input); input.jump = false; acc -= TICK; }
    hearEvents();
}
function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    requestAnimationFrame(loop);
    if (document.hidden || mode === 'pause' || mode === 'journal') return;
    if (mode === 'play') {
        adapt(dt);
        if (!(film > 0)) readPad(dt); if (mode === 'play') advance(dt, film > 0 ? { ...still } : readInput());
        hud();
        if ((saveIn -= dt) < 0) { saveIn = 8; save(); }
    } else { sim.step(TICK, { ...still, title: true }); sim.take(); sim.lumi.x = 0; sim.lumi.z = 23; }
    draw(dt);
}

// --- screens --------------------------------------------------------------------------------------------------
function show(which) {
    mode = which;
    $('menu').hidden = which !== 'menu'; $('pause').hidden = which !== 'pause'; $('journal').hidden = which !== 'journal'; $('hud').hidden = which !== 'play';
    held.clear(); tapped.clear(); drag = stick = null;
}
function play() {
    sim = createSim(settings); shown = null; if (sky) sim.setSky(sky);
    lumi.snap(sim.lumi.yaw);
    view.yaw = 0; view.pitch = 0.3; view.dist = 9;
    focus.set(sim.lumi.x, sim.lumi.y + 1.3, sim.lumi.z);
    show('play'); audio.wake(); canvas.focus();
    filmFor = settings.intro ? 1.6 : 6.5; film = settings.reducedMotion ? 0 : filmFor;
    $('skip').hidden = !film || settings.intro;
    note(settings.met ? `${species.name} is waiting in the glade.` : 'The Ember Glade. Somebody small lives here.', 6);
    settings.intro = true; save();
}
function pause() { save(); $('babyRow').hidden = settings.egg !== 'hatched'; show('pause'); audio.hush(); $('resume').focus(); }
function openJournal() {
    save(); show('journal'); audio.hush();
    const page = journal(settings, species.name);
    const item = (title, text, done) => { const li = document.createElement('li'); li.className = done ? 'done' : ''; const b = document.createElement('b'); b.textContent = title; li.append(b, ' ', text); return li; };
    $('powersList').replaceChildren(...page.abilities.map(a => item(a.name, a.text, a.has)));
    $('foundList').replaceChildren(...page.entries.map(a => item(a.name, a.text, a.done)));
    $('closeJournal').focus();
}
function resume() { show('play'); last = performance.now(); audio.wake(); canvas.focus(); }
function leave() {
    save(); audio.hush();
    if (window.parent !== window) window.parent.postMessage({ lumiDragons: 'leave' }, location.origin);
    else { show('menu'); note(''); }
}
$('start').addEventListener('click', play);
$('resume').addEventListener('click', resume);
$('title').addEventListener('click', () => { save(); audio.hush(); show('menu'); });
$('leave').addEventListener('click', leave);
$('quit').addEventListener('click', leave);
for (const id of ['mine', ...SKINS.map(s => s.id)]) $('skin').add(new Option(id === 'mine' ? 'My Lumi' : SKINS.find(s => s.id === id).name, id));
$('skin').value = settings.skin;
for (const name of NAMES) $('babyName').add(new Option(name, name));
$('babyName').value = settings.baby;
$('babyName').addEventListener('change', () => { settings.baby = $('babyName').value; save(); });
$('skin').addEventListener('change', () => { settings.skin = $('skin').value; dress(); save(); });
for (const [id, key] of [['sound', 'sound'], ['calmMotion', 'reducedMotion']]) {
    $(id).checked = settings[key];
    $(id).addEventListener('change', () => { settings[key] = $(id).checked; save(); });
}
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); else save(); } });

$('start').disabled = false; $('loading').textContent = '';
requestAnimationFrame(loop);

// For checking without waiting: play seconds at a time, or put things where you want them
window.dragonDebug = {
    get sim() { return sim; }, settings, view, camera, renderer,
    step(seconds, input = {}) { for (let t = 0; t < seconds; t += 1 / 20) { advance(1 / 20, { x: 0, z: 0, ...input }); draw(1 / 20); } hud(); return { act: sim.dragon.act, trust: settings.trust, prompt: sim.prompt() }; },
    place(x, z) { sim.lumi.x = x; sim.lumi.z = z; },
    skip() { film = 0; $('skip').hidden = true; },
    // a fixed camera beside Kindle, for looking at the model. shot() with nothing hands the camera back
    shot(yaw, dist = 7, height = 2.4) { fixed = yaw === undefined ? null : { yaw, dist, height }; draw(0.001); },
};
