// Winterlight Realms, Evergreen Village: input, camera, screens, saving, and the loop that draws what sim.js decides.
import { warmUp } from './warm.js';
import { createSim } from './sim.js';
import { RADIUS, HOUSES, PINES, streetAt, onIce, GIFT, TREE, BELL, FIRE, FINDS, BAUBLES, LAMPS, DIG, ICE_Y, heightAt, groundAt, clearView, solids } from './world.js';
import { PEOPLE, STEPS, QUESTS, has, count, stepOf, goalOf, guideOf, whoIs } from './story.js';
import { clean, SLOTS } from './save.js';
import { bakeTextures } from './bake.js';
import { U, createMaterials, patch, lin } from './materials.js';
import { buildVillage, bulbStrings, lampFlames, groundMap, glowMap } from './village.js';
import { buildTrees, buildGarlands } from './tree.js';
import { buildPerson, buildFox, buildSnowman } from './people.js';
import { buildLand, createTrails } from './land.js';
import { buildTrack, buildSled } from './track.js';
import { GATES } from './run.js';
import { createSky, createSnowfall, FIXED } from './sky.js';
import { createPond } from './ice.js';
import { createPost } from './post.js';
import { createFx, createFlame } from './fx.js';
import { createAudio } from './audio.js';
import { buildLumi } from '../../battle/js/lumi-model.js';
import { SKINS, resolveLook } from '../../battle/js/skins.js';
import { createTrip } from './realm/trip.js';
import { ORDER, LANDS, SONGS, open as isOpen, shards } from './realm/lands.js';
import { createTouch } from './touch.js';
import { createRadar } from './radar.js';
import { createMap } from './map.js';
import { createTips, createNudge, createBeacon, goalAt, turnTo, side as sideOf, forThumbs } from './guide.js';
import { createHome } from './home.js';
import { createShare } from './share.js';
import { createThanks } from './thanks.js';
import { createFull } from './full.js';
import { unwrap } from './gift.js';

const THREE = window.THREE, $ = id => document.getElementById(id), SAVE = 'lumiWinter', PI = Math.PI;
let raw = null;
try { raw = JSON.parse(localStorage.getItem(SAVE)); } catch (e) {}
const settings = clean(raw, matchMedia('(prefers-reduced-motion: reduce)').matches);
if (settings.skin !== 'mine' && !SKINS.some(s => s.id === settings.skin)) settings.skin = 'mine';
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(settings)); } catch (e) {} };

// --- the picture ----------------------------------------------------------------------------------------------------
const QUALITY = {
    low: { ratio: 0.75, samples: 0, glow: false, shadow: 1024, trail: 1024, mirror: 0, snow: 1800, aurora: 6, lights: 2 },
    medium: { ratio: 1, samples: 4, glow: true, shadow: 2048, trail: 2048, mirror: 512, snow: 3800, aurora: 10, lights: 4 },
    high: { ratio: 1.5, samples: 4, glow: true, shadow: 2048, trail: 2048, mirror: 768, snow: 6000, aurora: 14, lights: 4 },
    ultra: { ratio: 2, samples: 4, glow: true, shadow: 4096, trail: 2048, mirror: 1024, each: true, snow: 9000, aurora: 22, lights: 4 },
};
// Automatic starts at medium and steps down when the PC cannot keep up. Two slow spells in a row, so one
// busy moment elsewhere on the PC does not count. It never steps back up, so it cannot flicker
const PHONE = matchMedia('(pointer: coarse)').matches, HANDY = { ratio: 1.35, samples: 0, glow: true, shadow: 1024, trail: 1024, mirror: 256, snow: 1700, aurora: 6, lights: 2 };
const STEPS_DOWN = PHONE ? [HANDY, { ...HANDY, ratio: 1, mirror: 0, snow: 1200 }, { ...HANDY, ratio: 0.8, mirror: 0, glow: false, snow: 800, aurora: 4 }] : [QUALITY.medium, { ...QUALITY.medium, ratio: 0.85, mirror: 384, snow: 2600, aurora: 8 }, { ...QUALITY.medium, ratio: 0.75, samples: 0, shadow: 1024, mirror: 256, snow: 2000, aurora: 6 }, QUALITY.low];
let rush = 0, shaded = false, auto = 0, slow = 0, frames = 0, spent = 0, Q = null, height = 600;
const canvas = $('c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputEncoding = THREE.LinearEncoding; renderer.autoClear = true;
{ const gl = renderer.getContext(); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, 1, 0.12, 700);
const tex = bakeTextures(renderer), M = createMaterials(tex), post = createPost(renderer), trails = createTrails(renderer), sky = createSky(scene, renderer), audio = createAudio(settings);
U.uGround.value = groundMap();
const mountains = buildLand(scene, tex).far;
const village = buildVillage(scene, M, tex), trees = buildTrees(scene, M), flames = lampFlames(scene), pond = createPond(scene, tex), glow = glowMap(village.glow);
buildGarlands(scene, village.garlands, trees.needle, M);
const uStreet = { value: 0 }, uSteady = { value: 0 }; bulbStrings(scene, village.bulbs, { uniforms: { uLit: uStreet, uPattern: uSteady } });
U.uGlow.value = glow.texture;
createFlame(scene, FIRE.x, 0.12, FIRE.z);
const fx = createFx(scene), snowfall = createSnowfall(scene), foxModel = buildFox(M); scene.add(foxModel.root);
const folk = Object.keys(PEOPLE).map(id => { const p = buildPerson(id, M); scene.add(p.root); return p; });
const track = buildTrack(scene, M), sledModel = buildSled(scene);
const showSnowman = buildSnowman(scene, M); showSnowman(settings.snowman);

// a few real lights, moved to where Lumi is: the tree, the fire, and the two nearest burning lamps
const lamps = [0, 1, 2, 3].map(i => { const l = new THREE.PointLight(new THREE.Color(1, 0.52, 0.2), 0, i === 0 ? 24 : 11, 2); scene.add(l); return l; });
lamps[0].position.set(TREE.x, 5, TREE.z + 4.6); lamps[1].position.set(FIRE.x, 1.1, FIRE.z);

function applyQuality() {
    const next = settings.quality === 'auto' ? STEPS_DOWN[auto] : QUALITY[settings.quality]; if (next === Q) return; Q = next;
    sky.quality(Q); trails.resize(Q.trail); if (Q.mirror) pond.resize(Q.mirror); trip.quality(Q); lamps.forEach((l, i) => { l.visible = i < Q.lights; }); resize();
}
let sharp = 0;   // while a photograph is taken: drawn finer than the game is played
function resize() {
    const r = sharp || Math.min(devicePixelRatio, Math.max(1, Q.ratio)) * Math.min(1, Q.ratio), w = Math.max(2, Math.floor(innerWidth * r)), h = Math.max(2, Math.floor(innerHeight * r)); height = h;
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); post.resize(w, h, Q);
    camera.aspect = innerWidth / Math.max(1, innerHeight); camera.fov = (camera.aspect < 1 ? 62 : 48) + rush; camera.updateProjectionMatrix();
}
function adapt(dt) {
    if (settings.quality !== 'auto' || dt > 0.2 || mode !== 'play' || auto === STEPS_DOWN.length - 1) return;
    frames++; spent += dt; if (spent < 3) return;
    slow = spent / frames > 1 / 24 ? 2 : spent / frames > 1 / 42 ? slow + 1 : 0; if (slow > 1) { auto++; slow = 0; applyQuality(); } frames = spent = 0;
}
addEventListener('resize', () => resize());

// --- things that come and go --------------------------------------------------------------------------------------------
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; scene.add(o); return o; };
const heartMat = trees.heart.material, carried = mesh(new THREE.SphereGeometry(0.34, 24, 18), heartMat), buried = mesh(new THREE.SphereGeometry(0.3, 20, 14), heartMat);
const paint = (color, extra) => patch(new THREE.MeshStandardMaterial({ color: lin(color), roughness: 0.5, ...extra }), { key: 'bare' });
const mug = mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.28, 16), paint(0xB3322E)), flake = mesh(new THREE.OctahedronGeometry(0.07), paint(0xF4FAFF, { emissive: lin(0x9FC8F0), emissiveIntensity: 0.6 })); flake.scale.set(1, 1, 0.3);
const baubles = BAUBLES.map((b, i) => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 16), i % 2 ? M.glass : M.gold), cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 10), M.gold); cap.position.set(0.05, 0.25, 0); cap.rotation.z = -0.2; s.castShadow = true; g.add(s, cap); g.position.set(b.x, groundAt(b.x, b.z) + 0.16, b.z); scene.add(g); return g; });
const ballMeshes = Array.from({ length: 12 }, () => mesh(new THREE.SphereGeometry(0.17, 10, 8), paint(0xE4EDFA, { roughness: 0.95 }))), cupMeshes = [0, 1, 2].map(i => mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 14), [M.gold, M.silver, M.gold][i]));
const bell = new THREE.Group(), bellBody = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.1, -0.02], [0.17, -0.14], [0.2, -0.34], [0.3, -0.5], [0.31, -0.55], [0.26, -0.53], [0, -0.1]].reverse().map(p => new THREE.Vector2(...p)), 24), M.gold); bellBody.castShadow = true; bell.add(bellBody); bell.position.set(BELL.x + 0.75, groundAt(BELL.x, BELL.z) + 2.46, BELL.z); scene.add(bell);
const spotRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.8, 0.7), fog: false, depthTest: false, transparent: true })); spotRing.renderOrder = 10; spotRing.visible = false; scene.add(spotRing);
// a soft dark disc under everyone, where the shadow map is too coarse to touch the ground
const discMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; vec4 p = instanceMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec2 vP; void main() { float a = smoothstep(1., .1, length(vP)); gl_FragColor = vec4(.03, .04, .10, a * a * .42); }' });
const discs = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-PI / 2), discMat, 6); discs.frustumCulled = false; discs.renderOrder = 1; scene.add(discs);

const view = { yaw: 0, pitch: 0.24, dist: 8.6 }, eye = new THREE.Vector3(), look = new THREE.Vector3();
let lumi = null, sim = createSim(settings), mode = 'menu', time = 0;
const beacon = createBeacon(scene), trip = createTrip({ settings, scene, sky, fx, snowfall, trails, audio, lamps, discs, renderer, camera, view, eye, look, M, tex, post, needles: trees.kit, far: mountains, heart: heartMat, lumi: () => lumi, quality: () => Q, beacon, shine: (dt, me) => shine(dt, me, false), height: () => height, frame: dt => frame(dt), cover: (a, b) => cover(a, b), uncover: () => uncover(), arrived: l => arrived(l), note: (t, n) => note(t, n), roll: (a, b) => roll(a, b), save, speak: (a, b) => speak(a, b), openMap: () => openMap(), openWrap: () => share.wrap(), dragging: () => !!drag, touching: () => fingers, moving: () => !!stick || on('KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight') });
function makeLumi(skin) {
    const lumi = buildLumi({ element: 'nature', color: 0xFFD9C4, accent: 0xFFB067, glow: 0xFFD9A0 }, resolveLook(skin));
    // the shared Lumi was coloured for screens that work without linear light: convert each material once
    const seen = new Set(); lumi.root.traverse(o => { const m = o.material; if (!m || seen.has(m)) return; seen.add(m); if (m.color) m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); if (m.map) m.map.encoding = THREE.sRGBEncoding; if (m.isMeshStandardMaterial && !m.map && m.emissive && m.emissive.getHex() === 0) m.emissive.copy(m.color).multiplyScalar(0.07); patch(m, { key: 'bare' }); });
    return lumi;
}
function dress() { if (lumi && lumi.root.parent) lumi.root.parent.remove(lumi.root); lumi = makeLumi(settings.skin); scene.add(lumi.root); lumi.snap(trip.on ? trip.R.me.yaw : sim.lumi.yaw); trip.dress(); }

// --- light: what burns, and how far the tree has woken -------------------------------------------------------------------
let treeNow = has(settings, 'lit') ? 1 : 0; const lampNow = LAMPS.map(l => (l.lit || has(settings, 'lamp' + l.id) ? 1 : 0)); let glowDirty = true, clock = settings.time === 'passes' ? settings.clock : FIXED[settings.time];
LAMPS.forEach((l, i) => flames.set(i, lampNow[i])); trees.dress(settings.tree); const homely = createHome(scene, M, heartMat);
function lightUp(dt) {
    LAMPS.forEach((l, i) => { const want = l.lit || has(settings, 'lamp' + l.id) ? 1 : 0; if (lampNow[i] !== want) { lampNow[i] = Math.min(1, lampNow[i] + dt * 1.6); flames.set(i, lampNow[i]); glowDirty = true; } });
    const want = has(settings, 'lit') ? 1 : 0; if (treeNow !== want) { treeNow = want ? Math.min(1, treeNow + dt / 9) : 0; glowDirty = true; }
    trees.uLit.value = treeNow; trees.uPattern.value = settings.pattern; trees.update(treeNow);
    uStreet.value = has(settings, 'lit') ? Math.max(0.12, treeNow) : has(settings, 'shown') ? 0.12 : 0.05;
    if (glowDirty) { glow.paint(lampNow, treeNow); glowDirty = false; }
    const f = 0.86 + 0.14 * Math.sin(time * 9) * Math.sin(time * 5.3), dark = sky.now.stars * 0.7 + 0.3; lamps[0].intensity = treeNow * 1.25 * dark * (1 + homely.star * 0.7); lamps[1].intensity = 2.4 * f * dark;
    const near = LAMPS.map((l, i) => ({ l, i, d: Math.hypot(l.x - sim.lumi.x, l.z - sim.lumi.z) })).filter(o => lampNow[o.i] > 0).sort((a, b) => a.d - b.d);
    for (let k = 0; k < 2; k++) { const o = near[k], p = lamps[k + 2]; if (!o) { p.intensity = 0; continue; } p.position.set(o.l.x, groundAt(o.l.x, o.l.z) + 3.4, o.l.z); p.intensity = 2.2 * lampNow[o.i] * dark * Math.max(0, Math.min(1, (17 - o.d) / 5)); }
}

// --- input ----------------------------------------------------------------------------------------------------------------
const held = new Set(), tapped = new Set(); let drag = null, stick = null;
addEventListener('keydown', e => {
    if (e.code === 'Escape' && !e.repeat) { if (mode === 'play') { if (film) endFilm(); else pause(); } else if (mode === 'pause') resume(); else if (mode === 'thanks') thanks.close(); else if (['journal', 'tray', 'map', 'photo', 'postcard', 'wrap', 'open', 'end'].includes(mode)) back(); return; }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (mode === 'journal' && e.code === 'KeyJ' || mode === 'map' && e.code === 'KeyM') { back(); return; }
    if (mode !== 'play' && mode !== 'tray') return;
    if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) { if (mode === 'tray' || talking()) return; e.target.blur(); }
    if (/^(Key[WASDEFJRCMP]|Arrow|Space|Shift)/.test(e.code)) e.preventDefault();
    if (!e.repeat) { held.add(e.code); tapped.add(e.code); }
});
addEventListener('keyup', e => held.delete(e.code));
addEventListener('blur', () => { held.clear(); drag = stick = null; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => { canvas.focus(); canvas.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') touched(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) { const dx = (e.clientX - drag.x) * 0.005 * settings.look, dy = (e.clientY - drag.y) * 0.004 * settings.look; if (mode === 'tray') { deck.yaw -= dx; deck.k = Math.max(0, Math.min(1, deck.k + dy * 0.6)); } else turn(dx, dy); drag.x = e.clientX; drag.y = e.clientY; }
});
const turn = (dx, dy) => { view.yaw -= dx; view.pitch = Math.max(trip.on && trip.R.ride && trip.R.ride.kind === 'fly' ? -0.6 : -0.18, Math.min(1.15, view.pitch + dy)); };
const release = e => { if (drag && e.pointerId === drag.id) drag = null; };
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', e => { view.dist = Math.max(3.6, Math.min(15, view.dist + Math.sign(e.deltaY) * 0.8)); e.preventDefault(); }, { passive: false });
const on = (...codes) => codes.some(c => held.has(c) || tapped.has(c));
const axes = () => ({ side: stick ? stick.x : (on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0), ahead: stick ? stick.y : (on('KeyW', 'ArrowUp') ? 1 : 0) - (on('KeyS', 'ArrowDown') ? 1 : 0) });
// phones: the thumbs press the same keys
const pad = { press(c) { if (mode === 'play') { held.add(c); tapped.add(c); } }, release: c => held.delete(c), stick(v) { stick = v; }, dragging(v) { drag = v ? { id: 'pad' } : null; }, turn: (dx, dy) => turn(dx * 0.005 * settings.look, dy * 0.004 * settings.look), zoom(v) { view.dist = Math.max(3.6, Math.min(15, view.dist + v)); } }, touch = createTouch(pad, settings);
let fingers = PHONE; const touched = () => { fingers = true; document.body.classList.add('touching'); }; if (PHONE) touched(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !fingers) touched(); }, true);
const talking = () => (trip.on ? trip.R.talking : sim.talking);
// the round map, the compass and the star on both
const radar = createRadar({ map: $('radarMap'), strip: $('strip'), pips: $('pips') }), VILLAGE = { id: 'village', radius: RADIUS, heightAt, pathAt: streetAt, iceAt: onIce, houses: HOUSES, pines: PINES, tree: TREE };
function scout(dt) {
    if (mode !== 'play' || film || trip.busy) return;
    const R = trip.on ? trip.R : null, at = R ? R.me : sim.sled.riding ? sim.sled : sim.lumi;
    radar.draw(dt, { land: R ? trip.land : VILLAGE, me: { x: at.x, z: at.z, yaw: at.yaw }, look: view.yaw, to: settings.showWay ? target() : null, near: R ? R.people : sim.people, found: Math.min(7, shards(settings)) });
}
for (const [id, go] of [['radar', 'mapBtn'], ['badge', 'journalBtn']]) $(id).addEventListener('click', () => $(go).click());
// where the next step is, which way that is, and the tips
const tips = createTips(settings), nudge = createNudge(); let helped = '', farShown = '', tipShown = '';
function target() { if (trip.on) return trip.R.guide; const l = sim.lumi, g = goalAt(settings, sim.people, l, helped === goalOf(settings)); return g && { x: g.x, y: groundAt(g.x, g.z), z: g.z }; }
function lead(dt) {
    const busy = mode !== 'play' || !!film || trip.busy, chatting = talking(), R = trip.on ? trip.R : null, me = R ? R.me : sim.lumi, riding = R ? !!R.ride : sim.sled.riding, to = busy ? null : target(), d = to ? Math.hypot(to.x - me.x, to.z - me.z) : 0;
    if (!busy) {
        if (!chatting && !riding) tips.step(dt, { me, look: view.yaw, near: !!to && d < 4.5, used: false }) && save(); else if (chatting) tips.step(0, { me, look: view.yaw, near: true, used: true });
        const goal = R ? R.goal() : goalOf(settings); if (!chatting && settings.showWay && settings.taught >= 3 && nudge.step(dt, goal, to ? d : 999)) { if (to && d > 6) note(`The gold light is ${sideOf(turnTo(me, to, view.yaw))}.`, 5); else if (!to && !R && has(settings, 'shown') && !has(settings, 'home')) { helped = goal; note('The gold light will show you the nearest one.', 5); } }
    }
    const word = settings.showWay && to && d > 5 && !chatting ? String(Math.round(d / 5) * 5) + ' m' : ''; if (word !== farShown) { farShown = word; $('far').hidden = !word; $('far').querySelector('b').textContent = word; } if (word) $('far').querySelector('svg').style.transform = `rotate(${turnTo(me, to, view.yaw).toFixed(2)}rad)`;
    const tip = busy || chatting || riding ? '' : tips.text(fingers); if (tip !== tipShown) { tipShown = tip; $('coach').hidden = !tip; if (tip) $('coach').querySelector('p').textContent = tip; }
}
$('coachSkip').addEventListener('click', () => { tips.skip(); save(); canvas.focus(); });
function thumbs() {
    touch.show(fingers && mode === 'play' && !film && !talking() && !trip.busy); if (!touch.on) return; if (!trip.on) { const s = sim.sled.riding; touch.set(s ? { use: shown || 'Get off', drift: 'Slide', top: 'To the top' } : { jump: 'Jump', use: shown, toss: 'Throw' }); return; }
    const R = trip.R, ride = R.ride; touch.set(ride ? ride.kind === 'fly' ? { use: shown, up: 'Up', down: 'Down', fast: 'Fast' } : { use: shown } : { jump: 'Jump', use: shown, toss: 'Throw', slide: 'Slide' });
}
// A controller, or a phone being one (ui/app-pads.js), presses the same keys. Standard gamepad layout
const PAD_KEYS = { 0: 'Space', 1: 'KeyC', 2: 'KeyF', 3: 'KeyE', 4: 'KeyR', 5: 'KeyP', 6: 'KeyM', 7: 'ShiftLeft' };
let padWas = [];
function readPad(dt) {
    const p = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean), now = p ? p.buttons.map(b => b.pressed) : [];
    for (const [i, code] of Object.entries(PAD_KEYS)) {
        if (now[i] && !padWas[i]) { held.add(code); tapped.add(code); }
        else if (!now[i] && padWas[i]) held.delete(code);
    }
    const start = now[9] && !padWas[9], book = now[8] && !padWas[8], far = p ? Math.hypot(p.axes[0], p.axes[1]) : 0;
    padWas = now;
    if (p && (!stick || stick.pad) && far > 0.16) stick = { pad: true, x: p.axes[0], y: -p.axes[1], run: far > 0.95 };
    else if (stick && stick.pad) stick = null;
    if (p) { const u = Math.abs(p.axes[2] || 0) > 0.16 ? p.axes[2] : 0, v = Math.abs(p.axes[3] || 0) > 0.16 ? p.axes[3] : 0; if (u || v) turn(u * dt * 2.6 * settings.look, v * dt * 1.8 * settings.look); }
    if (start) pause(); else if (book) openJournal();
}
function readInput() {
    const chat = talking(); if (!chat && !film) { if (tapped.has('KeyM')) openMap(); else if (tapped.has('KeyP')) share.photo(); else if (tapped.has('KeyJ')) openJournal(); if (mode !== 'play') { tapped.clear(); return { x: 0, z: 0 }; } }
    if (trip.on) { let out = { x: 0, z: 0 }; if (film) { tapped.clear(); return out; } if (chat) { if (tapped.has('KeyE') || tapped.has('Space') || tapped.has('Enter')) nextLine(); } else { if (stick && stick.run) held.add('ShiftLeft'); else if (stick) held.delete('ShiftLeft'); out = trip.input(on, tapped, axes); } tapped.clear(); return out; }
    if (sim.sled.riding) {
        const { side, ahead } = axes(), out = { x: 0, z: 0, go: Math.abs(ahead) < 0.15 ? 0 : ahead, side, drift: on('Space', 'KeyC') || sliding };
        if (tapped.has('KeyE')) sim.use(); if (tapped.has('KeyR')) sim.top(); tapped.clear(); return out;
    }
    const { side, ahead } = axes(), sin = Math.sin(view.yaw), cos = Math.cos(view.yaw), out = { x: -sin * ahead + cos * side, z: -cos * ahead - sin * side, run: on('ShiftLeft', 'ShiftRight') || (!!stick && stick.run), jump: tapped.has('Space') && !sim.talking };
    if (sim.talking) { if (tapped.has('KeyE') || tapped.has('Space') || tapped.has('Enter')) nextLine(); } else { if (tapped.has('KeyE')) sim.use(); if (tapped.has('KeyF')) sim.toss(); }
    tapped.clear(); return out;
}

// --- words on screen --------------------------------------------------------------------------------------------------------
let shown = '', goalShown = '', rideShown = '', noteTimer = 0, lines = [], speaker = '';
function note(text, seconds = 4) { $('note').textContent = fingers ? forThumbs(text) : text; $('note').classList.add('on'); clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').classList.remove('on'), seconds * 1000); }
const rideHud = on => { for (const id of ['rideText', 'topBtn', 'slideBtn']) $(id).hidden = !on; $('toss').hidden = on; };
let tossShown = '';
function hud() {
    if (trip.on) {
        const w = trip.words(), label = film ? '' : w.label; if (label !== shown) { shown = label; $('use').hidden = !label; $('useText').textContent = label; } if (w.goal !== goalShown) { goalShown = w.goal; $('goalText').textContent = w.goal; } if (w.ride !== rideShown) { rideShown = w.ride; $('rideText').textContent = w.ride; $('rideText').hidden = !w.ride; }
        const t = trip.R.ride ? '' : trip.R.held ? 'Throw it' : 'Snowball'; if (t !== tossShown) { tossShown = t; $('toss').hidden = !t; $('tossText').textContent = t; } thumbs(); return;
    }
    if (sim.sled.riding) { const r = sim.race, n = r.lit.filter(Boolean).length, t = r.on ? `${clock2(r.t)}   ${n} of ${GATES.length} lanterns` : settings.run ? `Best run ${clock2(settings.run)}` : 'The run starts at the top of the hill'; if (t !== rideShown) { rideShown = t; $('rideText').textContent = t; } }
    const w = sim.talking || film ? null : sim.prompt(), label = w ? w.label : ''; if (label !== shown) { shown = label; $('use').hidden = !w; $('useText').textContent = label; }
    const g = goalOf(settings); if (g !== goalShown) { goalShown = g; $('goalText').textContent = g; }
    thumbs();
}
function speak(who, said) { lines = said.slice(); speaker = who; const p = whoIs(who); $('sayWho').textContent = p.name; $('sayRole').textContent = p.role; $('say').hidden = false; $('actions').hidden = true; nextLine(); }
function nextLine() {
    if (!lines.length) { $('say').hidden = true; $('actions').hidden = false; if (trip.on) trip.R.hush(); else sim.hush(); save(); canvas.focus(); return; }
    const line = lines.shift(), t = fingers ? forThumbs(line) : line; $('sayText').textContent = t; $('sayNext').querySelector('span').textContent = lines.length ? 'Next' : 'Goodbye'; audio.voice(speaker, t);
}
$('sayNext').addEventListener('click', nextLine);
$('use').addEventListener('click', () => { if (mode === 'play') { if (trip.on) trip.R.use(); else sim.use(); canvas.focus(); } });
$('toss').addEventListener('click', () => { if (mode === 'play') { if (trip.on) trip.R.toss(); else sim.toss(); canvas.focus(); } });
$('topBtn').addEventListener('click', () => { sim.top(); canvas.focus(); });
let sliding = false; for (const [e, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false], ['pointerleave', false]]) $('slideBtn').addEventListener(e, () => { sliding = v; });
$('pauseBtn').addEventListener('click', () => pause()); $('journalBtn').addEventListener('click', () => { if (!talking() && !film) openJournal(); }); $('mapBtn').addEventListener('click', () => { if (!talking() && !film) openMap(); }); $('photoBtn').addEventListener('click', () => { if (!talking() && !film) share.photo(); });

function openJournal() {
    const box = $('pages'); box.textContent = ''; const el = (tag, text, to, cls) => { const o = document.createElement(tag); if (text) o.textContent = text; if (cls) o.className = cls; to.append(o); return o; };
    const part = title => { const s = el('section', '', box); el('h3', title, s); return s; }, now = stepOf(settings);
    for (const q of [1, 2]) { if (q === 2 && !has(settings, 'shown')) continue; const s = part(QUESTS[q]), u = el('ul', '', s); for (const t of STEPS.filter(t => t.quest === q)) { const done = has(settings, t.id); if (done || t === now) el('li', t.goal, u, done ? 'done' : ''); } }
    if (has(settings, 'shown')) { const s = part(`Glass baubles, ${count(settings, 'bauble')} of ${BAUBLES.length}`), u = el('ul', '', s); for (const b of BAUBLES) el('li', b.clue, u, has(settings, 'bauble' + b.id) ? 'done' : ''); }
    const found = FINDS.filter(f => has(settings, 'find-' + f.id)), s = part(`Things worth stopping for, ${found.length} of ${FINDS.length}`), u = el('ul', '', s); for (const f of found) { const li = el('li', '', u); el('b', f.name, li); li.append(f.text); } if (!found.length) el('p', 'Nothing yet. Leave the path now and then.', s);
    if (has(settings, 'sleigh')) { const s = part('The sleigh run'), u = el('ul', '', s); el('li', settings.run ? `Best time down the hill: ${clock2(settings.run)}` : 'Not ridden from the top yet. Start at the arch on the hill.', u); el('li', `Most lanterns lit in one run: ${settings.gates} of ${GATES.length}`, u, has(settings, 'lanterns') ? 'done' : ''); }
    const seen = ORDER.filter(id => has(settings, id + '-seen')); if (seen.length) { const s = part(`Star Fragments, ${shards(settings)} of 7`), u = el('ul', '', s); for (const id of ORDER.slice(0, 7)) if (seen.includes(id)) el('li', LANDS[id].name, u, has(settings, id + '-shard') ? 'done' : ''); }
    for (const id of seen) { const L = LANDS[id], s = part(L.name), u = el('ul', '', s), next = L.quest.find(q => !has(settings, `${id}-${q.id}`)); for (const q of L.quest) { const done = has(settings, `${id}-${q.id}`); if (done || q === next) el('li', q.goal.replace(/ \{n\}/, ''), u, done ? 'done' : ''); } const n = L.notes.filter((_, i) => has(settings, `${id}-n${i}`)).length; el('li', n === 10 ? `Song found: ${SONGS[id].name}` : `Notes of an old song: ${n} of 10`, u, n === 10 ? 'done' : ''); for (const f of L.finds) if (has(settings, `${id}-find-${f.id}`)) { const li = el('li', '', u); el('b', f.name, li); li.append(f.text); } for (const m of L.murals || []) if (has(settings, m.word)) { const li = el('li', '', u); el('b', m.name, li); li.append(m.text); } if (n === 10) { const b = el('button', 'Play the song', s); b.type = 'button'; b.addEventListener('click', () => { if (!settings.sound) { b.textContent = 'Turn Sound on in the pause menu first'; return; } audio.song(SONGS[id].keys, SONGS[id].beats, 1); }); } }
    const v = part('Around the village'), vu = el('ul', '', v), lit = LAMPS.filter(l => l.lit || has(settings, 'lamp' + l.id)).length; el('li', `Street lamps burning: ${lit} of ${LAMPS.length}`, vu); el('li', `Tin cups knocked down: ${settings.cups}`, vu); el('li', `Ornaments on the tree: ${[...settings.tree].filter(c => c !== '0').length} of ${SLOTS}`, vu); if (has(settings, 'fox')) el('li', 'Snow fox: a friend. It likes to sniff your footprints.', vu); const met = Object.keys(PEOPLE).filter(p => has(settings, p === 'tove' ? 'hello' : p)); if (met.length) el('li', `People met: ${met.map(p => PEOPLE[p].name).join(', ')}`, vu);
    audio.play('page'); show('journal'); $('journalDone').focus({ preventScroll: true }); $('journal').scrollTop = 0;
}
$('journalDone').addEventListener('click', () => back());

// --- decorating --------------------------------------------------------------------------------------------------------------
const KINDS = [['Red glass', '#C22A34'], ['Gold', '#E8B04A'], ['Silver bell', '#C8D2DC'], ['Candy cane', 'linear-gradient(135deg,#C4272E 35%,#fff 35% 60%,#C4272E 60%)'], ['Biscuit star', '#B06A34'], ['Blue drop', '#3C84D8']], PATTERNS = ['steady', 'twinkle', 'wave'];
const deck = { yaw: 0, k: 0.25, kind: 1, slot: 0 };
KINDS.forEach(([name, dot], i) => { const b = document.createElement('button'), d = document.createElement('i'); b.type = 'button'; b.setAttribute('role', 'radio'); d.style.setProperty('--dot', dot); b.append(d, name); b.addEventListener('click', () => { deck.kind = i + 1; tray(); }); $('kinds').append(b); });
function tray() { [...$('kinds').children].forEach((b, i) => b.setAttribute('aria-checked', String(deck.kind === i + 1))); $('pattern').textContent = 'Lights: ' + PATTERNS[settings.pattern]; $('take').disabled = settings.tree[deck.slot] === '0'; }
function openTray() { deck.yaw = Math.atan2(sim.lumi.x - TREE.x, sim.lumi.z - TREE.z); deck.k = 0.12; show('tray'); tray(); canvas.focus(); }
function hang(kind) { if (settings.tree[deck.slot] === String(kind)) return; settings.tree = settings.tree.slice(0, deck.slot) + kind + settings.tree.slice(deck.slot + 1); trees.dress(settings.tree); const p = trees.world(deck.slot); if (kind) { fx.play('gold', p.x, p.y, p.z, 0.35); joy = 1.2; } audio.play('hang'); tray(); save(); }
$('hang').addEventListener('click', () => hang(deck.kind)); $('take').addEventListener('click', () => hang(0)); $('pattern').addEventListener('click', () => { settings.pattern = (settings.pattern + 1) % 3; tray(); save(); }); $('trayDone').addEventListener('click', () => back());
const dv = new THREE.Vector3();
function decorate(dt) {
    const { side, ahead } = axes(); deck.yaw += side * dt * 1.3; deck.k = Math.max(0, Math.min(1, deck.k + ahead * dt * 0.42)); if (tapped.has('KeyE')) hang(deck.kind); tapped.clear();
    // the place nearest the middle of the view, on this side of the tree
    let best = 0, near = 9; trees.slots.forEach((p, i) => { dv.copy(p).add(trees.root.position).project(camera); const facing = p.x * Math.sin(deck.yaw) + p.z * Math.cos(deck.yaw); if (facing < 0) return; const d = Math.hypot(dv.x * camera.aspect, dv.y - 0.18); if (d < near) { near = d; best = i; } });
    if (best !== deck.slot) { deck.slot = best; tray(); }
    const p = trees.world(deck.slot); spotRing.position.copy(p); spotRing.quaternion.copy(camera.quaternion); spotRing.scale.setScalar(1 + Math.sin(time * 4) * 0.08);
}

// --- what the simulation says happened -----------------------------------------------------------------------------------------
let joy = 0, ringing = 0;
function hear(name, x, z, vol = 1) { const d = Math.hypot(x - camera.position.x, z - camera.position.z); audio.play(name, vol / (1 + Math.max(0, d - 7) * 0.16), (Math.cos(view.yaw) * (x - sim.lumi.x) - Math.sin(view.yaw) * (z - sim.lumi.z)) / 12); }
const press = (x, z, yaw, w, l, s, k) => trails.put(x, z, yaw, w, l, s, k);
// The sleigh's physics: a 3 MB library, so it is only fetched when Lumi comes near the sleigh. Kept once it is here
let drive = null, asked = null, sprayed = 0; const clock2 = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
function harness() {
    if (drive) { sim.drive = drive; return; }
    asked = asked || import('./sleigh.js').then(m => m.createSleigh(folk.length)).then(d => { drive = d; sim.drive = d; }).catch(e => { console.error(e); asked = null; if (sim.lumi.act === 'board') { sim.lumi.act = null; note('The sleigh is frozen fast just now. Try again in a moment.', 5); } });
}
function hearEvents() {
    const l = sim.lumi;
    for (const e of sim.take()) {
        if (e.type === 'step-lumi') { if (e.ice) { hear('ice', e.x, e.z); if (l.speed > 3) fx.play('scrape', e.x, ICE_Y, e.z); } else { press(e.x, e.z, e.yaw, 0.17, 0.23, 0.95, 2); hear('step', e.x, e.z, 0.9); if (l.speed > 5) fx.play('step', e.x, l.y, e.z); } }
        else if (e.type === 'step-folk') { press(e.x, e.z, e.yaw, 0.14, 0.24, 0.85, 2); hear('step', e.x, e.z, 0.3); }
        else if (e.type === 'step-fox') press(e.x, e.z, e.yaw, 0.12, 0.13, 0.8, 1);
        else if (e.type === 'runners') for (const s of [-0.62, 0.62]) press(e.x + Math.cos(e.yaw) * s, e.z - Math.sin(e.yaw) * s, e.yaw, e.deep ? 0.17 : 0.11, 0.42, e.deep ? 1 : 0.85, 0);
        else if (e.type === 'board') harness();
        else if (e.type === 'mount') { audio.play('sit'); audio.play('jingle'); rideHud(true); note(e.first ? 'W pulls, S brakes, A and D steer. Hold Space to slide. The run starts at the top of the hill.' : 'Follow the track up the hill, or press R to start at the top.', 8); save(); }
        else if (e.type === 'dismount') { rideHud(false); audio.play('land', 0.6); save(); }
        else if (e.type === 'top') { near = 1; view.yaw = l.yaw + PI; player(0); audio.play('jingle'); note('Steer between the lanterns. The clock starts at the arch.', 5); }
        else if (e.type === 'run-start') audio.play('lamp');
        else if (e.type === 'gate') { audio.play('gate', e.n); for (const s of [-2, 2]) fx.play('gold', e.x + Math.cos(l.yaw) * s, l.y + 2.2, e.z - Math.sin(l.yaw) * s, 0.35); }
        else if (e.type === 'run-end') { audio.play(e.best || e.all ? 'cups' : 'bauble'); joy = 2; note(`${clock2(e.time)}, ${e.lit} of ${GATES.length} lanterns.${e.all ? ' All of them! Ansgar will want to hear.' : e.best ? ' Your best yet.' : ''} Press R for another go.`, 8); save(); }
        else if (e.type === 'touchdown') { audio.play('land', Math.min(1.4, 0.6 + e.air)); fx.play('spray', l.x, l.y, l.z, 1.6 + e.air * 2); }
        else if (e.type === 'bump') { audio.play('bump', Math.min(1, e.hard / 6)); fx.play('puff', e.x, l.y + 0.2, e.z, 0.8); if (e.who) hear('giggle', e.x, e.z); }
        else if (e.type === 'jump') audio.play('jump');
        else if (e.type === 'land') { if (e.deep) { fx.play('burst', e.x, l.y, e.z); audio.play('burst'); press(e.x, e.z, 0, 0.9, 0.9, 0.9, 0); } else { audio.play('land', 0.8); if (!e.ice) { fx.play('puff', e.x, l.y, e.z); press(e.x, e.z, l.yaw, 0.42, 0.42, 0.8, 0); } } }
        else if (e.type === 'talk') speak(e.who, e.lines);
        else if (e.type === 'step') { audio.play('step2'); save(); if (e.word === 'shown') note('The clues are in your journal. Press J.', 6); }
        else if (e.type === 'fox-seen') { hear('fox', e.x, e.z); note('A snow fox. It looks back, as if it wants you to follow.', 5); }
        else if (e.type === 'ornament') { audio.play('ornament'); fx.play('gold', e.x, heightAt(e.x, e.z) + 0.8, e.z); note('It is warm, and it hums very quietly.', 5); save(); }
        else if (e.type === 'fox-friend') { hear('fox', e.x, e.z); fx.play('heart', e.x, l.y + 1.2, e.z); setTimeout(() => note('The fox has decided you are all right.', 5), 5200); save(); }
        else if (e.type === 'bauble') { fx.play('gold', e.x, l.y + 0.5, e.z, 0.7); audio.play('bauble'); note(e.n === BAUBLES.length ? 'That is all five. Back to the great tree.' : `A glass bauble. ${e.n} of ${BAUBLES.length}`); save(); }
        else if (e.type === 'lamp') { audio.play('lamp'); fx.play('gold', e.x, groundAt(e.x, e.z) + 3.6, e.z, 0.4); if (e.n === LAMPS.length - 1) note('Every lamp in Evergreen is burning.', 5); save(); }
        else if (e.type === 'find') { const f = FINDS.find(i => i.id === e.id); audio.play('find'); note(f.text, 9); save(); }
        else if (e.type === 'lit') { audio.play('lit'); treeFilm(); save(); }
        else if (e.type === 'decorate') openTray(); else if (e.type === 'map') openMap(); else if (e.type === 'wrap') share.wrap();
        else if (e.type === 'gift') { audio.play('cups'); fx.play('gold', GIFT.x, 1, GIFT.z, 2.4); joy = 2; if (gift) setTimeout(() => { if (mode === 'play' && !trip.on) share.open(gift); }, 900); }
        else if (e.type === 'home') { homely.begin(l.x + Math.sin(l.yaw) * 0.9, l.y + 1.3, l.z + Math.cos(l.yaw) * 0.9); audio.play('ornament'); homeFilm(); save(); }
        else if (e.type === 'bell') { hear('bell', e.x, e.z); ringing = 3; }
        else if (e.type === 'cocoa') { audio.play('cocoa'); note('Hot cocoa. Hold it in both mittens.'); }
        else if (e.type === 'sit') audio.play('sit');
        else if (e.type === 'snowman') { showSnowman(e.stage); fx.play('puff', e.x, l.y + 0.8, e.z); audio.play('snow'); joy = 1.4; save(); }
        else if (e.type === 'pet') { fx.play('heart', e.x, l.y + 1, e.z); audio.play('purr'); }
        else if (e.type === 'throw') audio.play('throw');
        else if (e.type === 'splat') { fx.play('splat', e.x, e.y, e.z); hear('splat', e.x, e.z); if (e.on === 'snow') press(e.x, e.z, 0, 0.26, 0.26, 0.85, 0); }
        else if (e.type === 'cup') { hear('cup', e.x, e.z); if (!e.left) note('All three!'); }
        else if (e.type === 'cups') { audio.play('cups'); joy = 2.2; note('All three! Nell will tell everyone.', 5); save(); }
        else if (e.type === 'giggle') hear('giggle', e.x, e.z); else if (e.type === 'greet') hear('hello', e.x, e.z, 0.8);
        else if (e.type === 'poof') { fx.play('puff', e.x, groundAt(e.x, e.z), e.z, 1.4); hear('splat', e.x, e.z, 0.6); press(e.x, e.z, 0, 0.3, 0.3, 0.9, 0); }
        else if (e.type === 'pond') { note('The ice holds. Hold Shift to glide.', 5); save(); }
    }
}

// --- camera -------------------------------------------------------------------------------------------------------------------------
const focus = new THREE.Vector3(), want = new THREE.Vector3(), a3 = new THREE.Vector3(); const between = new THREE.Vector3(); let film = null, fixed = null, looked = 0, pull = 0, near = 1, chat = 0, side = 0;
const ease = u => u * u * (3 - 2 * u);
// A film is a list of [seconds, eye, look]; the last one may be null, which means "wherever the player's camera is"
function roll(shots, done) { if (settings.reducedMotion) { if (done) done(); return; } film = { shots, t: 0, i: 0, done }; $('skip').hidden = false; $('hud').hidden = true; }
function endFilm() { if (!film) return; const d = film.done; film = null; $('skip').hidden = true; if (mode === 'play') $('hud').hidden = false; canvas.focus(); if (d) d(); }
$('skip').addEventListener('click', endFilm);
const arrival = () => roll([[0, [5, 15, 66], [0, 9, 0]], [4.6, [3.4, 3.4, 48], [0, 5.4, 0]], [3.6, [-2.2, 2.3, 30.5], [0, 5.6, -3]], [2.8, [-4.4, 2, 33.5], [0, 1.4, 41]], [3, null]], () => note('Evergreen Village. Somebody is standing by the tree.', 6));
const treeFilm = () => roll([[0, [5, 1.7, 5.4], [0, 3.4, -3]], [4, [7.4, 3.2, 8.2], [0, 6, -3]], [5, [-9, 8, 15], [0, 6.2, -3]], [6, [-17, 17, 27], [1, 3, -7]], [3, [-15, 17.5, 28], [1, 4, -7]], [2.6, null]], () => note('Tove is laughing. You can decorate the tree now.', 6));
// the Heart goes home: up the tree, over the roofs, out to the square full of friends
const homeFilm = () => { clock = 0.5; roll([[0, [4.6, 1.8, 6.4], [0, 1.6, 0]], [2.2, [6.4, 4.6, 8.6], [0, 6, -3]], [4.2, [8.5, 15.5, 12], [0, 14, -3]], [4.5, [-13, 13, 17], [0, 10, -3]], [6, [-15, 5.4, 20], [0, 5.5, -2]], [5.5, [3.5, 2.6, 17.5], [0, 7.4, -3]], [3, null]], ending); };
function ending() {
    if (mode !== 'play') return; if (!has(settings, 'finale')) settings.log.push('finale'); save(); const n = ORDER.reduce((a, id) => a + LANDS[id].notes.filter((_, i) => has(settings, `${id}-n${i}`)).length, 0), songs = ORDER.filter(id => has(settings, id + '-song')).length, finds = settings.log.filter(w => /find-/.test(w)).length, all = FINDS.length + ORDER.reduce((a, id) => a + LANDS[id].finds.length, 0);
    $('endText').textContent = 'A fallen star went up in pieces to everyone who needed a light, and one small Lumi carried it home. Thank you for walking with it.'; $('endList').textContent = ''; for (const t of ['Seven Star Fragments and the Heart', `Notes of old songs: ${n} of 80, whole songs: ${songs} of 8`, `Things worth stopping for: ${finds} of ${all}`, 'Everybody you helped is standing in the square']) { const li = document.createElement('li'); li.textContent = t; $('endList').append(li); }
    show('end'); $('endPhoto').focus();
}
$('endDone').addEventListener('click', () => back()); $('endPhoto').addEventListener('click', () => { back(); share.photo(); }); $('endGift').addEventListener('click', () => { back(); share.wrap(); });
// how far along from -> to the view stays clear of houses, posts and the great tree's branches, 0 to 1
function room(from, to) {
    let free = clearView(from, to); const dx = to.x - from.x, dz = to.z - from.z, len = dx * dx + dz * dz || 1; for (const s of solids.round) { if (s.r < 0.5 || s.r > 3) continue; const u = ((s.x - from.x) * dx + (s.z - from.z) * dz) / len; if (u > 0.12 && u < free && s !== TREE && s.s && Math.hypot(from.x + dx * u - s.x, from.z + dz * u - s.z) < 0.7) free = Math.max(0.3, u - 0.08); }
    for (let u = 0.15; u < free; u += 0.04) { const y = from.y + (to.y - from.y) * u, r = 4.9 * Math.max(0, 1 - y / TREE.h) ** 0.86; if (y > 0.8 && y < TREE.h && Math.hypot(from.x + dx * u - TREE.x, from.z + dz * u - TREE.z) < r) { free = Math.max(0.2, u - 0.04); break; } }
    return free;
}
function player(dt) {
    const l = sim.lumi, sled = sim.sled; want.set(l.x, l.y + (l.act === 'sit' ? 1.5 : 1.35), l.z);
    // riding: the camera swings in behind and falls back a little with speed
    if (sled.riding) { want.y += 0.35; want.x += Math.sin(l.yaw) * 0.9; want.z += Math.cos(l.yaw) * 0.9; looked = drag ? 1.2 : Math.max(0, looked - dt); if (!looked && sled.speed > -0.5) { const d = l.yaw + PI + sled.steer * 0.12 - view.yaw; view.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 3.4)); view.pitch += (0.27 - view.pitch) * (1 - Math.exp(-dt * 1.5)); } }
    const fast = sled.riding && !settings.reducedMotion ? Math.max(0, sled.speed - 7) * 0.9 : 0; if (Math.abs(fast - rush) > 0.02) { rush += (fast - rush) * (1 - Math.exp(-dt * 3)); camera.fov = (camera.aspect < 1 ? 62 : 48) + rush; camera.updateProjectionMatrix(); }
    pull += ((sled.riding ? 1 + Math.max(0, sled.speed) * 0.1 : 0) - pull) * (1 - Math.exp(-dt * 2.5)); focus.lerp(want, dt > 0 ? 1 - Math.exp(-dt * (sled.riding ? 16 : 9)) : 1);
    // in a conversation the camera comes round to the side, so both faces are in the picture
    const other = sim.partner; chat += ((other ? 1 : 0) - chat) * (1 - Math.exp(-dt * 4)); if (other) { const to = Math.atan2(other.x - l.x, other.z - l.z); if (!side) { const mid = a3.set((other.x + l.x) / 2, l.y + 1.3, (other.z + l.z) / 2), open = s => { const y = to + s * 1.45; return room(mid, want.set(mid.x + Math.sin(y) * 5.6, mid.y + 0.7, mid.z + Math.cos(y) * 5.6)) + (Math.sin(view.yaw - to) * s >= 0 ? 0.15 : 0); }; side = open(1) >= open(-1) ? 1 : -1; } const d = to + side * 1.45 - view.yaw; if (!drag) view.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 3.2)); between.set((other.x - l.x) / 2, -0.1, (other.z - l.z) / 2); }
    else side = 0;
    focus.addScaledVector(between, (1 - Math.exp(-dt * 9)) * chat); const pitch = view.pitch + (Math.min(view.pitch, 0.13) - view.pitch) * chat, dist = view.dist + pull + (Math.min(view.dist, camera.aspect < 1 ? 7.4 : 5.6) - view.dist) * chat, yaw = view.yaw;
    const cp = Math.cos(pitch); eye.set(focus.x + Math.sin(yaw) * cp * dist, focus.y + Math.sin(pitch) * dist, focus.z + Math.cos(yaw) * cp * dist);
    const free = room(focus, eye);
    near = free < near ? free : near + (free - near) * (1 - Math.exp(-dt * 3)); eye.lerpVectors(focus, eye, Math.max(0.16, near - 0.02)); eye.y = Math.max(eye.y, groundAt(eye.x, eye.z) + 0.35); look.copy(focus);
}
// nobody else stands between the camera and two people talking
function aside(models, people, me, who) { people.forEach((p, i) => { const a = camera.position, bx = me.x - a.x, bz = me.z - a.z, L = Math.hypot(bx, bz) || 1, px = p.x - a.x, pz = p.z - a.z, on_ = (px * bx + pz * bz) / L; models[i].root.visible = !who || p.id === who || on_ > L - 0.4 || on_ < -1 || Math.abs(px * bz - pz * bx) / L > 2.4; }); }
function frame(dt) {
    if (fixed) { camera.position.set(...fixed.eye); camera.lookAt(...fixed.look); return; }
    if (mode === 'menu' && !trip.on) { const s = settings.reducedMotion ? 0 : time; camera.position.set(-3.2 + Math.sin(s * 0.06) * 2.2, 2.7 + Math.sin(s * 0.09) * 0.3, 27); camera.lookAt(-4.6 + Math.sin(s * 0.05), 5.4, 0); return; }
    if (mode === 'tray') { const h = 2.2 + deck.k * 9.2, d = (10.4 - deck.k * 3.6) * (camera.aspect < 1 ? 1.35 : 1); want.set(TREE.x + Math.sin(deck.yaw) * d, h + 0.6, TREE.z + Math.cos(deck.yaw) * d); eye.lerp(want, 1 - Math.exp(-dt * 6)); look.lerp(a3.set(TREE.x, h - 1.3, TREE.z), 1 - Math.exp(-dt * 6)); camera.position.copy(eye); camera.lookAt(look); return; }
    if (trip.on) trip.player(dt); else player(dt);
    if (film) {
        film.t += dt; const s = film.shots; while (film && film.i < s.length - 1 && film.t > s[film.i + 1][0]) { film.t -= s[film.i + 1][0]; film.i++; }
        if (film.i >= s.length - 1) endFilm(); else { const p = s[film.i], q = s[film.i + 1], k = ease(film.t / q[0]), tE = q[1] ? want.set(...q[1]) : want.copy(eye), tL = q[1] ? a3.set(...q[2]) : a3.copy(look); eye.set(...p[1]).lerp(tE, k); look.set(...p[2]).lerp(tL, k); eye.y = Math.max(eye.y, (trip.on ? trip.floor(eye.x, eye.z) : groundAt(eye.x, eye.z)) + 0.5); }
    }
    camera.position.copy(eye); camera.lookAt(look);
}

// --- Lumi's own reactions, laid over the shared walk and idle ------------------------------------------------------------------------
let shiver = 0, wonder = 0, airy = 0;
function pose(l, dt) {
    const { tilt, squash, hands, feet, toes, eyes, mouth } = lumi.parts, H = hands.map(h => h.g.position), t = l.t, both = (x, y, z) => { H[0].set(-x, y, z); H[1].set(x, y, z); };
    const face = k => eyes.forEach(e => { e.pill.visible = k === 'open'; e.arc.visible = k !== 'open'; e.arc.rotation.z = k === 'happy' ? 0 : PI; }), ooh = v => mouth.scale.set(0.09 + v * 0.3, v, 0.04);
    lumi.root.position.set(l.x, l.y, l.z); carried.visible = mug.visible = flake.visible = false; joy = Math.max(0, joy - dt); shiver = Math.max(0, shiver - dt);
    const hold = (o, x, y, z) => { o.visible = true; o.position.set(x, y, z); tilt.updateWorldMatrix(true, false); o.position.applyMatrix4(tilt.matrixWorld); o.quaternion.setFromRotationMatrix(tilt.matrixWorld); };
    if (l.act === 'dig') { const s = Math.sin(t * 17); tilt.rotation.x = 0.42; H[0].set(-0.4, -0.62 + Math.max(0, s) * 0.4, 1.15); H[1].set(0.4, -0.62 + Math.max(0, -s) * 0.4, 1.15); if (Math.random() < dt * 16) fx.play('step', DIG.x, heightAt(DIG.x, DIG.z) + 0.2, DIG.z); }
    if (l.act === 'hold') { const k = Math.min(1, t * 2.4); both(0.42, 0.2 + k * 0.95, 0.75); face(t > 0.7 ? 'happy' : 'open'); ooh(0.12); hold(carried, 0, 0.45 + k * 1.05, 0.72); }
    if (l.act === 'reach') { H[1].set(0.62, 0.55 + Math.sin(t * 7) * 0.12, 1.15); squash.position.y += Math.min(0.12, t); if (stepOf(settings) === null && l.until > 2) { hold(carried, 0.62, 0.95, 1.2); carried.visible = t < 0.9; } face('open'); ooh(0.08); }
    if (l.act === 'hug') { both(0.36, -0.12, 1.12); face('happy'); tilt.rotation.z = Math.sin(t * 6) * 0.1; }
    if (l.act === 'warm') { both(0.42, -0.02 + Math.sin(time * 5) * 0.04, 1.4 + Math.sin(time * 3) * 0.05); face(t > 1.2 ? 'happy' : 'open'); tilt.rotation.x = 0.1; }
    if (l.act === 'pet') { H[1].set(0.45, -0.45 + Math.sin(t * 8) * 0.16, 1.35); face('happy'); tilt.rotation.x = 0.24; }
    if (l.act === 'look') { tilt.rotation.x = 0.28; tilt.rotation.z = Math.sin(t * 2.4) * 0.16; ooh(0.1); }
    if (l.act === 'throw') { const k = Math.min(1, t / 0.18); H[1].set(0.9 - k * 0.6, 0.9 - k * 0.8, -0.3 + k * 1.9); tilt.rotation.x = -0.15 + k * 0.4; }
    if (l.act === 'sit') { lumi.root.position.y = l.y + 0.5; feet.forEach((f, i) => { f.position.set((i ? 1 : -1) * 0.42, 0.14 + Math.sin(time * 2.4 + i * PI) * 0.06, 0.92); }); toes.forEach(({ shoe, f }) => shoe.position.copy(f.position)); if (t > 5) { tilt.rotation.x = -0.14 * Math.min(1, t - 5); face(Math.sin(time * 0.4) > 0.3 ? 'happy' : 'open'); } }
    lumi.root.quaternion.identity();
    if (l.act === 'ride') {
        const d = sim.sled, air = d.ground ? 0 : 1; airy += (air - airy) * (1 - Math.exp(-dt * 9)); lumi.snap(l.yaw); lumi.parts.turn.rotation.y = 0;
        lumi.root.quaternion.set(...d.q); a3.set(0, 0.62 + airy * 0.16, -0.3).applyQuaternion(lumi.root.quaternion); lumi.root.position.add(a3); lumi.root.updateMatrixWorld(true);
        // leans into the corner, holds on to the front, throws both mittens up in the air
        tilt.rotation.z = d.steer * 0.2 * Math.min(1, Math.abs(d.speed) / 6); tilt.rotation.x = 0.06 + Math.min(0.14, Math.max(0, d.speed) * 0.01) - airy * 0.2; tilt.rotation.y = -d.steer * 0.2;
        both(0.46 + airy * 0.64, -0.5 + airy * 1.6, 1.12 - airy * 0.6); feet.forEach((f, i) => f.position.set((i ? 1 : -1) * 0.36, 0.16, 0.85)); toes.forEach(({ shoe, f }) => shoe.position.copy(f.position)); face(d.speed > 11 || airy > 0.4 || joy > 0 ? 'happy' : 'open'); ooh(0.03 + airy * 0.13);
    } else if (l.act === 'board') { tilt.rotation.x = 0.16; ooh(0.08); }
    if (l.act === 'buried') { const out = Math.max(0, Math.min(1, (t - 0.7) * 5)); lumi.root.position.y -= 0.85 * (1 - out); face(t < 0.7 ? 'shut' : 'happy'); if (t > 0.72 && shiver <= 0) { shiver = 1; fx.play('puff', l.x, l.y + 1, l.z, 1.5); } }
    if (shiver > 0) { tilt.rotation.y = Math.sin(shiver * 42) * 0.3 * shiver; both(1.32, 0.05, 0.3); face('shut'); }
    const idle = !l.act && l.still > 0 && !sim.talking && !film;
    if (l.cocoa > 0 && (!l.act || l.act === 'sit' || l.act === 'hug')) { const sip = idle && l.still % 7 > 5.4; both(0.27, sip ? -0.15 : -0.3, 1.14); hold(mug, 0, sip ? -0.1 : -0.26, 1.17); if (sip) { face('happy'); tilt.rotation.x = -0.08; } if (Math.random() < dt * 7) fx.play('steam', mug.position.x, mug.position.y + 0.18, mug.position.z); }
    // standing still: a flake lands on the mitten; later, eyes to the sky
    else if (idle && l.still > 5 && l.still % 16 < 5 && settings.snow > 0) { const k = l.still % 16, up = Math.min(1, k * 2); H[1].set(0.72, -0.2 + up * 0.3, 1.02); const melt = Math.max(0, 1 - Math.max(0, k - 3.4)); hold(flake, 0.72, 0.34 + Math.max(0, 1 - k) * 1.4, 1.06); flake.scale.set(melt, melt, 0.3 * melt); flake.rotateZ(time); tilt.rotation.x = 0.1; tilt.rotation.y = 0.16; ooh(k < 1.4 ? 0.1 : 0.04); if (k > 3.6) face('happy'); }
    const sky_ = idle && l.still % 16 > 9 && (sky.now.aur > 0.4 || treeNow > 0 && Math.hypot(l.x, l.z + 3) < 13); wonder += ((sky_ ? 1 : 0) - wonder) * (1 - Math.exp(-dt * 3)); if (wonder > 0.02) { tilt.rotation.x = -0.36 * wonder; ooh(0.03 + 0.08 * wonder); }
    if (joy > 0 && !l.act) { both(1.1, 1.1 + Math.sin(time * 14) * 0.1, 0.5); squash.position.y += Math.abs(Math.sin(time * 9)) * 0.35; face('happy'); ooh(0.12); }
    if (sim.party > 0 && sim.party < 28 && idle) { both(1.1, 1.15, 0.5); squash.position.y += Math.abs(Math.sin(time * 7)) * 0.4; face('happy'); ooh(0.14); }
}

// --- the loop -----------------------------------------------------------------------------------------------------------------------------
// the light over the next step, in the village and in the regions
function shine(dt, me, village) { const to = settings.showWay && mode !== 'menu' && mode !== 'photo' && mode !== 'end' && !film && !(trip.on && (trip.R.shard || trip.R.ride && trip.R.ride.kind === 'fly')) ? target() : null; beacon.update(dt, time, me, to, { lead: village && !sim.sled.riding, low: trip.on && !!trip.land.indoors, fx }); }
const TICK = 1 / 60, still = { x: 0, z: 0 }, ambient = new THREE.Color(), m4 = new THREE.Matrix4(); let acc = 0, last = performance.now(), saveIn = 8, puff = 0, spark = 0, story = 0, weather = 0, breathe = 0;
function draw(dt) {
    if (!awake || trip.busy && dt) return;            // shaders are still being built
    if (trip.on) { trip.draw(dt); time = U.uTime.value; return; }
    time += dt; U.uTime.value = time; const l = sim.lumi, s = stepOf(settings), id = s && s.id;
    // hours, weather
    if (settings.time === 'passes') { const hurry = sim.party > 0 && (clock < 0.32 || clock > 0.72) ? 34 : 1; clock = (clock + dt / 840 * hurry) % 1; settings.clock = clock; } else clock += Math.max(-dt * 0.12, Math.min(dt * 0.12, FIXED[settings.time] - clock));
    sky.set(clock); sky.follow(l.x + (camera.position.x - l.x) * -0.25, l.z + (camera.position.z - l.z) * -0.25);
    weather += dt; const fall = Math.max(0.12, 0.62 + 0.38 * Math.sin(weather * 0.045 + 1.2)) * settings.snow, gust = settings.reducedMotion ? 0.15 : 0.3 + 0.35 * (0.5 + 0.5 * Math.sin(weather * 0.031)) + 0.25 * Math.max(0, Math.sin(weather * 0.23)) ** 3; U.uWind.value = gust;
    lightUp(dt); if (homely.update(dt, time, sim, has(settings, 'home'), fx, settings.reducedMotion) === 'burst') { audio.play('lit'); joy = 6; glowDirty = true; setTimeout(() => { if (!trip.on) audio.song(SONGS.harbor.keys, SONGS.harbor.beats, 1.1, 0.42); }, 2600); setTimeout(() => { if (!trip.on) audio.song(SONGS.workshop.keys, SONGS.workshop.beats, 1.1, 0.4); }, 9800); }
    if (visitor) { visitor.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: Math.atan2(l.x - visitor.root.position.x, l.z - visitor.root.position.z), vel: { x: 0, y: 0, z: 0 }, grounded: true, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: false, react: null }, dt, time); const h = visitor.parts.hands[1].g.position; h.set(1.2, 0.9 + Math.sin(time * 9) * 0.22, 0.45); }

    lumi.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: l.yaw, vel: l.ice && !on('KeyW', 'KeyA', 'KeyS', 'KeyD') ? { x: 0, y: 0, z: 0 } : { x: l.vx, y: 0, z: l.vz }, grounded: !l.air, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: false, react: null }, dt, time);
    pose(l, dt); sim.people.forEach((p, i) => folk[i].animate(p, dt, time, l)); aside(folk, sim.people, l, talking() && speaker); foxModel.animate(sim.fox, dt, time);
    sledModel.position.set(sim.sled.x, sim.sled.y, sim.sled.z); sledModel.quaternion.set(...sim.sled.q); track.update(dt, sim.sled, sim.race);
    const under = [[l, l.act === 'ride' ? 1.35 / (1 + Math.max(0, l.y - groundAt(l.x, l.z))) : l.act === 'sit' ? 0 : 0.95 / (1 + Math.max(0, l.y - groundAt(l.x, l.z)))], [sim.fox, 0.5], ...sim.people.map(p => [p, 0.62 * PEOPLE[p.id].size])]; under.forEach(([o, r], i) => { m4.makeScale(r, 1, r); m4.setPosition(o.x, groundAt(o.x, o.z) + 0.03, o.z); discs.setMatrixAt(i, m4); }); discs.instanceMatrix.needsUpdate = true;

    ballMeshes.forEach((o, i) => { const b = sim.balls[i]; o.visible = !!b; if (b) o.position.set(b.x, b.y, b.z); });
    cupMeshes.forEach((o, i) => { const c = sim.cups[i], d = c.down; o.position.set(c.x - d * 1.6 * Math.min(1, d), Math.max(groundAt(c.x, c.z) + 0.1, c.y + d * 2.4 - d * d * 7), c.z); o.rotation.set(d * 5, 0, d * 7); });
    baubles.forEach((o, i) => { o.visible = has(settings, 'shown') && !has(settings, 'bauble' + i); }); buried.visible = id === 'ornament' && l.act !== 'hold'; buried.position.set(DIG.x, heightAt(DIG.x, DIG.z) - 0.12, DIG.z);
    ringing = Math.max(0, ringing - dt); bell.rotation.x = Math.sin(time * 6.5) * 0.45 * Math.min(1, ringing); spotRing.visible = mode === 'tray';

    if (!drive && !asked && !film && mode === 'play' && Math.hypot(l.x - sim.sled.x, l.z - sim.sled.z) < 5.5) harness();
    if (sim.sled.riding) {
        const d = sim.sled, v = Math.abs(d.speed), k = d.ground && d.on !== 'ice' ? Math.min(1.6, Math.abs(d.slip) * 0.3 + (d.go < 0 && d.speed > 2 ? 0.7 : 0) + (d.on === 'deep' ? v * 0.09 : v * 0.02)) : 0; sprayed += dt * k * 26;
        while (sprayed > 1) { sprayed--; const s = d.slip > 0 ? 1 : d.slip < 0 ? -1 : Math.random() < 0.5 ? 1 : -1, w = Math.random() < 0.75 ? s : -s, back = -0.9 + Math.random() * 1.8, sx = Math.cos(d.yaw), sz = -Math.sin(d.yaw), fx_ = Math.sin(d.yaw), fz_ = Math.cos(d.yaw), o = w * (1.2 + Math.abs(d.slip) * 0.8); fx.play('spray', d.x + sx * w * 0.7 + fx_ * back, d.y, d.z + sz * w * 0.7 + fz_ * back, k, sx * o + fx_ * d.speed * 0.35, sz * o + fz_ * d.speed * 0.35); }
    }
    if ((puff -= dt) < 0) { puff = 0.5; for (const c of village.chimneys) if (Math.hypot(c.x - l.x, c.z - l.z) < 48) fx.play('smoke', c.x, c.y, c.z); }
    if (Math.random() < dt * 9) fx.play('fire', FIRE.x, 0.25, FIRE.z);
    if ((breathe -= dt) < 0) { breathe = l.speed > 5 ? 1.4 : 3.4; fx.play('breath', l.x + Math.sin(l.yaw) * 0.95, l.y + 0.72, l.z + Math.cos(l.yaw) * 0.95); }
    if ((spark -= dt) < 0) {
        spark = 0.45; if (id === 'ornament') fx.play('twinkle', DIG.x + (Math.random() - 0.5) * 0.8, heightAt(DIG.x, DIG.z) + 0.3 + Math.random() * 0.4, DIG.z + (Math.random() - 0.5) * 0.8);
        if (has(settings, 'shown')) for (const b of BAUBLES) if (!has(settings, 'bauble' + b.id) && Math.random() < 0.35) fx.play('twinkle', b.x + (Math.random() - 0.5) * 0.4, groundAt(b.x, b.z) + 0.4 + Math.random() * 0.3, b.z + (Math.random() - 0.5) * 0.4);
        if (treeNow > 0) fx.play('mote', TREE.x + (Math.random() - 0.5) * 16, 0.5 + Math.random() * 9, TREE.z + (Math.random() - 0.5) * 16);
    }
    if (treeNow > 0 && treeNow < 1) { if (Math.random() < dt * 22) fx.play('rise', TREE.x, treeNow * 10, TREE.z); }
    if ((id === 'hello' || id === 'ornament') && (story -= dt) < 0) { story = 45; trails.story(); }
    shine(dt, l, true);
    trails.update(dt, fall); fx.update(dt, height);

    frame(dt); camera.updateMatrixWorld(); U.uEye.value.copy(camera.position);
    ambient.copy(sky.now.sky).multiplyScalar(1.5 * sky.now.amb + 0.35).add(a3c.copy(sky.now.light).multiplyScalar(0.10 * sky.now.power)); snowfall.update(dt, Math.min(1, fall), Q.snow, height, ambient);
    // below Ultra the shadows are redrawn every second frame, and the mirror on the frames between, so none pays for both
    const mirrored = pond.render(renderer, camera, { on: Q.mirror > 0, each: Q.each, hide: [snowfall.object, fx.object, discs, spotRing] });
    post.last.uExp.value = sky.now.exp * settings.bright; post.last.uNight.value = sky.now.stars; shaded = !!Q.each || (!mirrored && !shaded); renderer.shadowMap.autoUpdate = shaded; post.render(scene, camera); renderer.shadowMap.autoUpdate = true;
    audio.update(gust, Math.max(0, 1 - Math.hypot(l.x - FIRE.x, l.z - FIRE.z) / 9), has(settings, 'lit') ? (sky.now.stars > 0.8 && sim.party <= 0 ? 'night' : 'warm') : 'dim', sim.sled.riding && mode === 'play' ? sim.sled : null);
}
const a3c = new THREE.Color();
function advance(dt, input) { if (trip.busy) return; if (trip.on) { trip.advance(dt, input); return; } acc += dt; while (acc >= TICK) { sim.step(TICK, input); input.jump = false; acc -= TICK; } hearEvents(); }
function loop(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; requestAnimationFrame(loop);
    if (document.hidden || trip.busy || ['pause', 'journal', 'map', 'postcard', 'wrap', 'thanks'].includes(mode)) return;
    if (mode === 'play') { adapt(dt); readPad(dt); } if (mode === 'play') { const i = readInput(); if (mode === 'play') { advance(dt, film ? { ...still } : i); hud(); scout(dt); lead(dt); } if ((saveIn -= dt) < 0) { saveIn = 8; save(); } }
    else if (mode === 'photo') { posing(); advance(dt, { ...still }); }
    else if (mode === 'tray') { decorate(dt); advance(dt, { ...still }); }
    else { advance(dt, { ...still }); }
    draw(dt);
}

// --- screens ----------------------------------------------------------------------------------------------------------------------------------
function show(which) { mode = which; for (const id of ['menu', 'pause', 'journal', 'tray', 'map', 'photo', 'postcard', 'wrap', 'open', 'end', 'thanks']) $(id).hidden = which !== id; $('hud').hidden = which !== 'play' || !!film; $('skip').hidden = !(film && which === 'play'); $('say').hidden = !(talking() && which === 'play'); if (which !== 'play') touch.show(false); held.clear(); tapped.clear(); drag = stick = null; last = performance.now(); }
function back() { show('play'); canvas.focus(); }
function play() {
    sim = createSim(settings); sim.gift = !!gift && !opened; if (drive) sim.drive = drive; rideHud(false); shown = goalShown = ''; $('use').hidden = true; $('actions').hidden = false; lumi.snap(sim.lumi.yaw); view.yaw = 0; view.pitch = 0.2; view.dist = 8.6; near = 1; player(0); film = null;
    show('play'); audio.wake(); canvas.focus();
    if (settings.place !== 'village' && isOpen(settings.place, settings)) { settings.intro = true; trip.enter(settings.place); return; }
    if (!settings.intro) arrival(); if (settings.intro || settings.reducedMotion) note('Evergreen Village.', 4); settings.intro = true; save();
}
function pause() { save(); show('pause'); audio.hush(); $('resume').focus(); }
function resume() { if (!started) { show('menu'); return; } full.enter(); back(); audio.wake(); }
const full = createFull({ $, settings, save, lost: () => { if (mode === 'play') pause(); } });
let started = false, awake = false;
function leave() { save(); audio.hush(); if (window.parent !== window) window.parent.postMessage({ lumiWinter: 'leave' }, location.origin); else { started = false; show('menu'); } }
$('start').addEventListener('click', () => { full.enter(); started = true; play(); }); $('resume').addEventListener('click', resume); $('options').addEventListener('click', () => { show('pause'); $('resume').textContent = 'Back'; });
$('title').addEventListener('click', () => { save(); trip.drop(); audio.hush(); film = null; started = false; show('menu'); }); $('leave').addEventListener('click', leave); $('leave').hidden = window.parent === window; $('quit').addEventListener('click', leave);
$('start').addEventListener('click', () => { $('resume').textContent = 'Keep exploring'; });
for (const id of ['mine', ...SKINS.map(s => s.id)]) $('skin').add(new Option(id === 'mine' ? 'My Lumi' : SKINS.find(s => s.id === id).name, id));
$('skin').value = settings.skin; $('skin').addEventListener('change', () => { settings.skin = $('skin').value; dress(); save(); });
const soundBoxes = [$('sound'), $('sound2')]; soundBoxes.forEach(b => { b.checked = settings.sound; b.addEventListener('change', () => { settings.sound = b.checked; soundBoxes.forEach(o => { o.checked = b.checked; }); if (!b.checked) audio.hush(); else if (mode === 'menu') audio.wake(); save(); }); });
$('calmMotion').checked = settings.reducedMotion; $('calmMotion').addEventListener('change', () => { settings.reducedMotion = $('calmMotion').checked; sky.calm(settings.reducedMotion); save(); });
for (const k of ['time', 'quality']) { $(k).value = settings[k]; $(k).addEventListener('change', () => { settings[k] = $(k).value; if (k === 'quality') { auto = 0; applyQuality(); } else if (settings.time !== 'passes') clock = FIXED[settings.time]; save(); draw(0); }); }
for (const k of ['snow', 'bright', 'look', 'music', 'ambience', 'effects']) { $(k).value = settings[k]; $(k).addEventListener('input', () => { settings[k] = Number($(k).value); save(); if (k === 'bright' || k === 'snow') draw(0); }); }
$('showWay').checked = settings.showWay; $('showWay').addEventListener('change', () => { settings.showWay = $('showWay').checked; save(); }); $('tipsAgain').addEventListener('click', () => { settings.taught = 0; settings.showWay = $('showWay').checked = true; save(); if (started) resume(); });
for (const [id, k] of [['touchSize', 'value'], ['leftHanded', 'checked']]) { $(id)[k] = settings[id]; $(id).addEventListener('input', () => { settings[id] = id === 'touchSize' ? Number($(id).value) : $(id).checked; touch.apply(); save(); }); }
addEventListener('pagehide', save);
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); cover('The picture stopped', 'Your place is saved. Reload the page to go on.'); });

// --- travelling, pictures and gifts -------------------------------------------------------------------------------------------------------------
let coverTimer = 0; function cover(name, line) { clearTimeout(coverTimer); $('coverName').textContent = name; $('coverLine').textContent = line || ''; $('cover').classList.remove('off'); $('cover').hidden = false; touch.show(false); }
function uncover() { $('cover').classList.add('off'); coverTimer = setTimeout(() => { $('cover').hidden = true; }, 750); last = performance.now(); }
function openMap() { map.fill(trip.on ? trip.land.id : 'village'); audio.play('page'); show('map'); map.first().focus({ preventScroll: true }); }
// after arriving somewhere, or coming home
function arrived(land) {
    rideHud(false); shown = goalShown = rideShown = tossShown = '\u0000'; $('rideText').hidden = true; $('actions').hidden = false; canvas.setAttribute('aria-label', land ? land.name : 'Evergreen Village');
    if (!land) { acc = 0; lumi.snap(sim.lumi.yaw); view.yaw = sim.lumi.yaw + PI; view.pitch = 0.2; near = 1; focus.set(sim.lumi.x, sim.lumi.y + 1.35, sim.lumi.z); player(0); glowDirty = true; draw(0); if (has(settings, 'lost-shard') && !has(settings, 'home')) note('The Heart is humming. It knows the tree.', 6); }
    save();
}
let poseKind = 0; const POSES = ['looks at you', 'cheers', 'as it stands']; $('photoPose').addEventListener('click', () => { poseKind = (poseKind + 1) % 3; $('photoPose').textContent = 'Lumi: ' + POSES[poseKind]; });
function posing() { const l = trip.on ? trip.R.me : sim.lumi, busy = trip.on ? trip.R.ride : sim.sled.riding || l.act === 'sit'; if (poseKind < 2 && !busy) { const d = Math.atan2(camera.position.x - l.x, camera.position.z - l.z) - l.yaw; l.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * 0.12; l.still = 1; } if (poseKind === 1 && !busy) { joy = 0.3; if (trip.on) trip.cheer(0.3); } }
const gift = unwrap(location.hash); let opened = false, visitor = null; if (gift) { $('waiting').textContent = `${gift.from || 'Somebody'} left a gift for you under the tree.`; $('waiting').hidden = false; visitor = makeLumi(gift.skin && SKINS.some(s => s.id === gift.skin) ? gift.skin : SKINS[0].id); visitor.root.position.set(GIFT.x - 1.7, groundAt(GIFT.x - 1.7, GIFT.z + 0.7), GIFT.z + 0.7); scene.add(visitor.root); }
const share = createShare({ $, settings, canvas, redraw: fine => { sharp = fine ? Math.max(PHONE ? 1.5 : 2, Q.ratio) : 0; resize(); if (fine) draw(0); }, where: () => (trip.on ? trip.land.name : 'Evergreen Village'), show, back, audio, note, save });
const thanks = createThanks({ $, show, mode: () => mode, audio });
$('openDone').addEventListener('click', () => { opened = true; back(); }); $('openBack').addEventListener('click', () => { opened = true; back(); share.wrap(); });
const map = createMap({ settings, $, save, close: () => back(), go(id) { const here = trip.on ? trip.land.id : 'village'; back(); if (id === here) return; if (id === 'village') trip.leave(); else trip.enter(id); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); else save(); } });

sky.calm(settings.reducedMotion); dress(); applyQuality(); sky.set(clock); camera.updateMatrixWorld();
$('loadBar').className = 'known'; await warmUp(renderer, scene, camera, k => { $('loadBar').firstElementChild.style.width = Math.round(12 + k * 88) + '%'; }); $('loadBar').hidden = true; awake = true; draw(0);
$('start').disabled = false; $('loading').textContent = '';
requestAnimationFrame(loop);

// For checking without waiting: play seconds at a time, stand anywhere, or look from a fixed point
window.winterDebug = {
    get sim() { return sim; }, get mode() { return mode; }, get level() { return auto; }, trip, map, share, homely, touched, get film() { return film; }, settings, view, camera, renderer, scene, U, play: () => { started = true; play(); }, endFilm,
    step(seconds, input = {}) { for (let t = 0; t < seconds; t += 1 / 20) { if (mode === 'tray') decorate(1 / 20); advance(1 / 20, { ...still, ...input }); draw(1 / 20); } hud(); last = performance.now(); if (trip.on) { const m = trip.R.me, w = trip.words(); return { x: m.x, y: m.y, z: m.z, prompt: w.label, goal: w.goal, calls: renderer.info.render.calls }; } const p = sim.prompt(); return { x: sim.lumi.x, z: sim.lumi.z, prompt: p && p.label, goal: goalOf(settings), calls: renderer.info.render.calls }; },
    place(x, z, yaw = 0) { Object.assign(sim.lumi, { x, z, yaw, vx: 0, vz: 0, act: null }); view.yaw = yaw + PI; player(0); },
    shot(eyeAt, lookAt, at) { fixed = eyeAt ? { eye: eyeAt, look: lookAt } : null; if (at !== undefined) clock = at; draw(0.001); draw(0.001); },
};
