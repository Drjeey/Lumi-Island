// Travelling: takes Lumi into a region and home again, and runs it while it is there. The sky, the lights, the snowfall,
// the particles and Lumi itself are lent by the village scene and handed back on leaving. Rules are in sim.js, drawing in view.js.
import { LANDS, OPENS, open, shards, SONGS } from './lands.js';
import { createPhys, TICK } from './phys.js';
import { createRealm } from './sim.js';
import { buildView } from './view.js';
import { warmUp } from '../warm.js';
import { U, lin } from '../materials.js';
const THREE = window.THREE, PI = Math.PI, hyp = Math.hypot, ease = u => u * u * (3 - 2 * u), wait = ms => new Promise(r => setTimeout(r, ms));
const clock_ = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

// g is everything main.js lends; see createTrip({ in main.js
export function createTrip(g) {
    const { settings, sky, fx, snowfall, trails, audio, lamps, discs, renderer, camera, view: cam, eye, look } = g;
    const loan = [sky.dome, sky.key, sky.key.target, sky.fill, ...lamps, snowfall.object, fx.object, discs, g.beacon.root], home = {}, m4 = new THREE.Matrix4(), v = new THREE.Vector3(), w = new THREE.Vector3(), focus = new THREE.Vector3(), mid = new THREE.Vector3(), ambient = new THREE.Color(), extra = new THREE.Color();
    let R = null, view = null, land = null, busy = false, acc = 0, near = 1, chat = 0, side = 0, joy = 0, puff = 0, breath = 0, looked = 0, shaded = false, weather = 0, walls = [], hinted = '', back = 0, pull = 0, airy = 0;
    const slots = lamps.map(() => ({ to: null, k: 0 }));

    const tint = (u, hex, base) => { const c = lin(hex === undefined ? base : hex), b = lin(base); u.value.set(c.r / b.r, c.g / b.g, c.b / b.b); };
    function putBack() {
        if (!R) return; for (const o of loan) g.scene.add(o); g.scene.add(g.lumi().root); view.dispose(); g.scene.add(g.far); R.dispose(); R = view = land = null; sky.dome.visible = true; for (const l of lamps) l.distance = l === lamps[0] ? 24 : 11; for (const l of lamps) l.color.setRGB(1, 0.52, 0.2);
        U.uGround.value = home.ground; U.uGlow.value = home.glow; for (const k of ['uTintS', 'uTintC', 'uTintE', 'uTintR']) U[k].value.set(1, 1, 1); U.uFloor.value = 0; trails.clear();
    }
    async function enter(id) {
        if (busy) return false; busy = true; const next = LANDS[id], from = land && land.id; g.cover(next.name, next.line); await wait(settings.reducedMotion ? 60 : 480);
        try {
            if (R) putBack(); home.ground = U.uGround.value; home.glow = U.uGlow.value;
            const phys = await createPhys({ heightAt: next.ground, land: !next.sky }); land = next; R = createRealm(next, settings, phys, { calm: settings.reducedMotion });
            view = await buildView(R, { M: g.M, tex: g.tex, needles: g.needles, far: g.far, heart: g.heart }); for (const o of loan) view.scene.add(o); view.scene.add(g.lumi().root); view.scene.environment = g.scene.environment;
            tint(U.uTintS, next.ground_ && next.ground_.snow, 0xFFFFFF); tint(U.uTintC, next.ground_ && next.ground_.cobble, 0x8C8580); tint(U.uTintE, next.ground_ && next.ground_.earth, 0x2A1E14); tint(U.uTintR, next.ground_ && next.ground_.rock, 0xFFFFFF);
            walls = [...next.solids.filter(s => !s.ghost && !s.lying && !['plank', 'rail', 'lolly', 'runestone', 'bollard', 'ropepost', 'cairn', 'belt', 'bench', 'step', 'wrap', 'counter', 'bowl', 'plinth', 'altar', 'throne', 'greattrunk', 'skylamp', 'swingpost', 'mast', 'wafer', 'log'].includes(s.look)), ...(next.houses || []).map(h => ({ shape: 'box', x: h.x, z: h.z, y: next.ground(h.x, h.z) + (h.h + h.roof * 0.7) / 2, w: h.w + 0.8, d: h.d + 0.8, h: h.h + h.roof * 0.7, yaw: h.turn }))].map(s => ({ ...s, c: Math.cos(s.yaw || 0), n: Math.sin(s.yaw || 0), far: s.shape === 'post' ? s.r : hyp(s.w, s.d) / 2 }));
            if (from === 'workshop' && id === 'peaks') R.stand(-33.6, 5, undefined, PI / 2); if (settings.sweets.length && !Array.isArray(settings.sweets[0])) settings.sweets.length = 0;
            trails.clear(); if (view.water && !view.water.still && g.quality().mirror) view.water.resize(g.quality().mirror); g.lumi().snap(R.me.yaw); cam.yaw = R.me.yaw + PI; cam.pitch = 0.22; cam.dist = Math.min(cam.dist, 9.5); near = 1; focus.set(R.me.x, R.me.y + 1.4, R.me.z); slots.forEach(s => { s.to = null; s.k = 0; }); acc = joy = chat = 0; settings.place = id === 'workshop' ? 'peaks' : id; hinted = '';
            atmosphere(); player(0); camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld(); await warmUp(renderer, view.scene, camera);
        } catch (e) {
            console.error(e); if (R) { if (view) putBack(); else { R.dispose(); R = null; land = null; } } busy = false; g.uncover(); g.note('The path is snowed in just now. Try again in a moment.', 6); g.arrived(null); return false;
        }
        busy = false; const word = id + '-seen', first = !settings.log.includes(word); if (first) settings.log.push(word); g.arrived(land); draw(0); g.uncover();
        if (first && !land.indoors) { const a = land.arrive, h = land.ground(0, 0); g.roll([[0, [a.x + 9, a.z > 0 ? 17 + Math.max(0, h) : 14, 58], [0, 3 + h * 0.5, -8]], [4.8, [a.x + 4.5, R.me.y + 5, a.z + 9], [0, R.me.y + 2.4, 6]], [2.4, null]], () => g.note(land.line, 5)); } else g.note(land.line, 5);
        return true;
    }
    async function leave() { if (busy || !R) return; busy = true; g.cover('Evergreen Village', 'The lamps are lit.'); await wait(settings.reducedMotion ? 60 : 480); putBack(); settings.place = 'village'; busy = false; g.arrived(null); g.uncover(); }

    // --- the light of the place ---
    function atmosphere() {
        sky.set(land.clock); view.scene.environment = g.scene.environment; const me = R.me; sky.follow(me.x + (camera.position.x - me.x) * -0.25, me.z + (camera.position.z - me.z) * -0.25); sky.key.target.position.y += me.y; sky.key.position.y += me.y; sky.dome.visible = !land.indoors;
        if (land.indoors) { sky.key.intensity = 0; sky.fill.color.setRGB(1, 0.8, 0.6); sky.fill.groundColor.setRGB(0.55, 0.34, 0.2); sky.fill.intensity = 0.85; U.uFog.value = 0; }
        if (land.sky) { U.uFog.value *= 0.45; if (view.special.light) view.special.light.copy(sky.now.light).multiplyScalar(0.5 * sky.now.power).add(extra.copy(sky.now.sky).multiplyScalar(0.85)); }
        if (land.id === 'lost') U.uFog.value *= 1.5; if (land.id === 'peaks' || land.id === 'forest') U.uFog.value *= 0.55; U.uFloor.value += (me.y - (R.ride ? 0 : 0) - U.uFloor.value) * 0.1;
    }
    function shine(dt) {
        const n = g.quality().lights, me = R.me, dark = land.indoors ? 1 : sky.now.stars * 0.6 + 0.45, best = view.lights.map(l => [hyp(l.x - me.x, l.y - me.y - 1, l.z - me.z) - l.range * 0.4, l]).filter(([d, l]) => l.on > 0.02 && d < 24).sort((a, b) => a[0] - b[0]).slice(0, n).map(a => a[1]);
        slots.forEach((s, i) => { const l = lamps[i]; if (i >= n) return; if (s.to && !best.includes(s.to)) { s.k -= dt * 2.5; if (s.k <= 0) s.to = null; } else if (s.to) s.k = Math.min(1, s.k + dt * 2.5); if (!s.to) { s.k = 0; s.to = best.find(b => !slots.some(q => q.to === b)) || null; if (s.to) { l.color.copy(s.to.c); l.distance = s.to.range; } } if (s.to) l.position.set(s.to.x, s.to.y, s.to.z); l.intensity = s.to ? s.to.power * s.to.on * s.k * dark * (0.93 + 0.07 * Math.sin(U.uTime.value * 8 + i * 3)) : 0; });
    }

    // --- camera ---
    const under = (x, z) => (land.sky ? -40 : land.ground(x, z));
    function solid(x, y, z) { for (const s of walls) { const dx = x - s.x, dz = z - s.z; if (Math.abs(dx) > s.far + 0.4 || Math.abs(dz) > s.far + 0.4 || Math.abs(y - s.y) > s.h / 2 + 0.2) continue; if (s.shape === 'post' ? hyp(dx, dz) < s.r + 0.25 : Math.abs(dx * s.c - dz * s.n) < s.w / 2 + 0.25 && Math.abs(dx * s.n + dz * s.c) < s.d / 2 + 0.25) return true; } if (land.gate && R.gateY < 0.5 && Math.abs(x - land.gate.x) < land.gate.w / 2 && Math.abs(z - land.gate.z) < 0.7 && y < land.gate.y + land.gate.h / 2) return true; return false; }
    function room(a, b) { const d = a.distanceTo(b), n = Math.max(3, Math.ceil(d / 0.28)); for (let i = 1; i <= n; i++) { const u = i / n, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u; if (u * d > 0.5 && (solid(x, y, z) || under(x, z) > y - 0.2 && u > 0.3)) return Math.max(0.12, (i - 1) / n - 0.03); } return 1; }
    function player(dt) {
        const me = R.me, ride = R.ride, fly = ride && ride.kind === 'fly'; v.set(me.x, me.y + (ride ? 1.6 : R.held ? 1.65 : 1.4), me.z);
        if (ride) { looked = g.dragging() ? 1.1 : Math.max(0, looked - dt); if (!looked) { const d = me.yaw + PI - cam.yaw; cam.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * (fly ? 3 : 2))); cam.pitch += (0.24 - cam.pitch) * (1 - Math.exp(-dt * 1.8)); } }
        pull += ((fly ? 2.4 + ride.speed * 0.14 : ride ? 1.8 : me.slide ? 1 : 0) - pull) * (1 - Math.exp(-dt * 2.5)); focus.lerp(v, dt > 0 ? 1 - Math.exp(-dt * (ride || me.speed > 9 ? 15 : 9)) : 1); if (focus.distanceTo(v) > 7) focus.copy(v);
        const other = R.partner; chat += ((other ? 1 : 0) - chat) * (1 - Math.exp(-dt * 4)); if (other) { const to = Math.atan2(other.x - me.x, other.z - me.z); if (!side) { mid.set((other.x + me.x) / 2, me.y + 1.3, (other.z + me.z) / 2); const free = s => { const y = to + s * 1.4; return room(mid, w.set(mid.x + Math.sin(y) * 5.4, mid.y + 0.7, mid.z + Math.cos(y) * 5.4)) + (Math.sin(cam.yaw - to) * s >= 0 ? 0.15 : 0); }; side = free(1) >= free(-1) ? 1 : -1; } const d = to + side * 1.4 - cam.yaw; if (!g.dragging()) cam.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 3.2)); focus.x += (other.x - me.x) / 2 * chat * (1 - Math.exp(-dt * 9)); focus.z += (other.z - me.z) / 2 * chat * (1 - Math.exp(-dt * 9)); } else side = 0;
        const pitch = cam.pitch + (Math.min(cam.pitch, 0.13) - cam.pitch) * chat, dist = Math.min(land.indoors ? 8 : 15, cam.dist) + pull + (Math.min(cam.dist, camera.aspect < 1 && !land.indoors ? 7.2 : 5.4) - Math.min(land.indoors ? 8 : 15, cam.dist)) * chat, cp = Math.cos(pitch); eye.set(focus.x + Math.sin(cam.yaw) * cp * dist, focus.y + Math.sin(pitch) * dist, focus.z + Math.cos(cam.yaw) * cp * dist); if (land.indoors) { const { w: W, d: D, h } = land.indoors; eye.set(Math.max(-W + 0.5, Math.min(W - 0.5, eye.x)), Math.min(h - 1, eye.y), Math.max(-D + 0.5, Math.min(D - 0.5, eye.z))); }
        const free = room(focus, eye); near = free < near ? free : near + (free - near) * (1 - Math.exp(-dt * 3)); eye.lerpVectors(focus, eye, near); eye.y = Math.max(eye.y, under(eye.x, eye.z) + 0.35, land.water && land.water.at(eye.x, eye.z) ? land.water.y + 0.3 : -99); look.copy(focus); if (fly) look.y -= 0.3;
    }

    // --- Lumi: what it does with its mittens and face, on top of the shared walk ---
    function pose(dt, time) {
        const l = R.me, lumi = g.lumi(), { tilt, squash, hands, feet, toes, eyes, mouth, turn } = lumi.parts, H = hands.map(h => h.g.position), t = l.t, both = (x, y, z) => { H[0].set(-x, y, z); H[1].set(x, y, z); }, face = k => eyes.forEach(e => { e.pill.visible = k === 'open'; e.arc.visible = k !== 'open'; e.arc.rotation.z = k === 'happy' ? 0 : PI; }), ooh = q => mouth.scale.set(0.09 + q * 0.3, q, 0.04); joy = Math.max(0, joy - dt);
        const sit = (y, z) => { feet.forEach((f, i) => f.position.set((i ? 1 : -1) * 0.38, 0.16, 0.85)); toes.forEach(({ shoe, f }) => shoe.position.copy(f.position)); lumi.root.position.y += y; lumi.root.position.x += Math.sin(l.yaw) * z; lumi.root.position.z += Math.cos(l.yaw) * z; };
        lumi.root.position.set(l.x, l.y, l.z); lumi.root.quaternion.identity(); airy += ((l.slide ? 1 : 0) - airy) * (1 - Math.exp(-dt * 10));
        if (R.ride) {
            const r = R.ride; lumi.snap(l.yaw); turn.rotation.y = l.yaw; if (r.kind === 'boat') { const k = r.k * 2.4; sit(0.2 + Math.sin(time * 1.3) * 0.05, -0.1); both(0.72, -0.18 + Math.max(0, -Math.sin(k)) * 0.16, 0.9 + Math.cos(k) * 0.4); tilt.rotation.x = -Math.cos(k) * 0.16 * Math.min(1, Math.abs(r.speed)); tilt.rotation.z = r.steer * 0.1; face(Math.abs(r.speed) > 3.4 ? 'happy' : 'open'); }
            else { sit(0.5, -0.3); tilt.rotation.z = r.steer * 0.35; tilt.rotation.x = 0.05 - r.climb * 0.25; const up = r.speed > 13 ? 1 : 0; both(0.46 + up * 0.6, -0.5 + up * 1.6, 1.12 - up * 0.6); face(r.speed > 10 ? 'happy' : 'open'); ooh(r.speed > 10 ? 0.13 : 0.03); } return;
        }
        if (airy > 0.02) { tilt.rotation.x = airy * 1.25; lumi.root.position.y -= airy * 0.22; both(1.1, 0.75, 0.55); face('happy'); ooh(0.12 * airy); }
        if (l.act === 'hold') { const k = Math.min(1, t * 2.4); both(0.42, 0.2 + k * 0.95, 0.75); face(t > 0.7 ? 'happy' : 'open'); ooh(0.12); view.held(); }
        if (l.act === 'reach') { H[1].set(0.62, 0.55 + Math.sin(t * 7) * 0.12, 1.15); squash.position.y += Math.min(0.12, t); ooh(0.08); } if (l.act === 'look') { tilt.rotation.x = -0.12; tilt.rotation.z = Math.sin(t * 2.4) * 0.16; ooh(0.1); } if (l.act === 'throw') { const k = Math.min(1, t / 0.18); H[1].set(0.9 - k * 0.6, 0.9 - k * 0.8, -0.3 + k * 1.9); tilt.rotation.x = -0.15 + k * 0.4; }
        if (l.act === 'work') { const a = time * 7; both(0.3, -0.1 + Math.sin(a) * 0.35, 1.05 + Math.cos(a) * 0.35); tilt.rotation.x = 0.12 + Math.sin(a) * 0.12; tilt.rotation.z = Math.cos(a) * 0.12; }
        if (l.air && !l.slide && l.vy < -7) { both(1.35, 0.7 + Math.sin(time * 25) * 0.2, 0.2); ooh(0.18); } if (R.held && !l.act) { const s = R.held.half; both(0.34 + s * 0.75, -0.02, 0.92 + s * 0.3); }
        if (l.still > 6 && l.still % 14 > 8 && !R.talking) { tilt.rotation.x = -0.3; ooh(0.1); } if (joy > 0 && !l.act) { both(1.1, 1.1 + Math.sin(time * 14) * 0.1, 0.5); squash.position.y += Math.abs(Math.sin(time * 9)) * 0.35; face('happy'); ooh(0.12); }
    }
    function carry() { const o = view.held(); if (!o) return; const { tilt } = g.lumi().parts, s = R.held.half; tilt.updateWorldMatrix(true, false); o.visible = true; o.position.set(0, 0.1 + s * 0.25, 1.05 + s * 0.85).applyMatrix4(tilt.matrixWorld); o.quaternion.setFromRotationMatrix(tilt.matrixWorld); }

    // --- what happened, as sparkle, sound and words ---
    function near_(name, e, vol = 1) { const d = hyp(e.x - camera.position.x, e.z - camera.position.z); audio.play(name, vol / (1 + Math.max(0, d - 7) * 0.14), (Math.cos(cam.yaw) * (e.x - R.me.x) - Math.sin(cam.yaw) * (e.z - R.me.z)) / 12); }
    const DO = {
        step(e) { if (e.ice) { near_('ice', e); if (R.me.speed > 4) fx.play('scrape', e.x, e.y, e.z); } else if (e.deck || land.indoors) near_('wood', e, 0.8); else { trails.put(e.x, e.z, e.yaw, 0.17, 0.23, 0.95, 2); near_('step', e, 0.9); if (R.me.speed > 5) fx.play('step', e.x, e.y, e.z); } },
        groove(e) { trails.put(e.x, e.z, e.yaw, 0.55, 0.4, 0.9, 0); fx.play('spray', e.x, e.y, e.z, Math.min(1.6, e.speed * 0.13), -Math.sin(e.yaw) * 2, -Math.cos(e.yaw) * 2); if (Math.random() < 0.3) near_('ice', e); },
        jump: () => audio.play('jump'), boing(e) { audio.play('boing'); fx.play('gold', e.x, e.y, e.z, 0.4); joy = 0.8; }, land(e) { audio.play('land', Math.min(1.3, e.hard / 8)); if (!e.ice && !land.indoors) { fx.play('puff', e.x, e.y, e.z, Math.min(1.8, e.hard / 7)); trails.put(e.x, e.z, 0, 0.42, 0.42, 0.8, 0); } },
        talk(e) { g.speak(e.who, e.lines); }, hello: e => near_('hello', e, 0.8), giggle: e => near_('giggle', e), friend(e) { fx.play('heart', e.x, e.y + 0.4, e.z); near_(e.kind === 'dragon' ? 'fox' : 'chime', e, 0.7); }, hop: e => near_('step', e, 0.6),
        quest() { audio.play('step2'); g.save(); }, 'shard-here'(e) { audio.play('ornament'); fx.play('gold', e.x, e.y, e.z); joy = 1.5; }, grab: () => audio.play('sit'), drop: () => audio.play('land', 0.5), throw: () => audio.play('throw'), splat(e) { fx.play('splat', e.x, e.y, e.z); near_('splat', e); },
        knock(e) { near_('bauble', e); fx.play('puff', e.x, e.y, e.z, 1.2); fx.play('gold', e.x, e.y, e.z, 0.6); }, set(e) { audio.play('lamp'); fx.play(e.kind === 'cone' ? 'gold' : 'puff', e.x, e.y + 1, e.z, 0.7); joy = 1; g.save(); }, 'bell-ring'(e) { audio.key(e.key, 0.16, 0, 4); fx.play('twinkle', e.x, e.y - 0.6, e.z); },
        solved(e) { audio.play('cups'); joy = 2.2; g.save(); }, wrong: () => audio.play('bump', 0.5), haul(e) { audio.play('splash', 0.8); audio.play('bauble'); fx.play('gold', e.x, 0.6, e.z, 0.6); }, unload(e) { audio.play('cups'); fx.play('gold', e.x, 1, e.z); joy = 2; g.save(); }, ashore: () => { audio.play('land', 0.7); g.save(); },
        aboard(e) { audio.play('sit'); audio.play(e.fly ? 'jingle' : 'splash', 0.7); looked = 0; g.note(g.touching() ? (e.fly ? 'The stick flies it. Up, Down and Fast are on the right.' : 'Push the stick to row.') : e.fly ? 'W faster, S slower, A and D turn. Space climbs, C dives, Shift for speed.' : 'W rows, A and D steer. E hauls a gift aboard.', 7); },
        shard(e) { const n = shards(settings), m = R.me, a = m.yaw, at = (d, h, s) => [m.x + Math.sin(a + s) * d, m.y + h, m.z + Math.cos(a + s) * d]; audio.play('lit'); fx.play('gold', e.x, e.y, e.z, 1.6); joy = 5; g.save(); near = 1;
            g.roll([[0, at(4.6, 1.2, 0.5), [m.x, m.y + 1.5, m.z]], [3.2, at(3.7, 2.1, -0.5), [m.x, m.y + 1.7, m.z]], [1, null]], () => g.note(e.heart ? 'The Winterlight Heart. Take it home to the great tree.' : n === 7 ? 'Seven Star Fragments. On the map, a kingdom has appeared that was not there before.' : `Star Fragment ${n} of 7. The map at the signpost shows where to go next.`, 9)); },
        turn: e => near_('page', e), chime(e) { audio.key(72 + e.n * 4, 0.1, 0, 3); fx.play('gold', e.x, e.y, e.z, 0.4); }, lever(e) { audio.play('crank'); audio.play('lit'); joy = 2; for (const p of view.steam) fx.play('puff', p.x, p.y, p.z, 1.2); g.save(); }, lantern(e) { audio.play('lamp'); fx.play('gold', e.x, e.y, e.z); g.save(); }, chest(e) { audio.play('find'); fx.play('gold', e.x, e.y - 0.6, e.z); g.note('Inside: a dry blanket, a tin whistle, and a drawing of a whale. Twice.', 7); g.save(); }, mural(e) { audio.play('find'); g.note(e.text, 10); g.save(); },
        wrap: () => g.openWrap(), door(e) { if (e.to === 'map') g.openMap(); else if (open(e.to, settings)) enter(e.to); else g.note(OPENS[e.to][1] + '.', 5); }, splash(e) { audio.play('splash'); fx.play('burst', e.x, e.y, e.z); g.note('Cold! Lumi floats, luckily.', 3); }, caught(e) { audio.play('boing', 0.7); g.note(land.sky ? 'The clouds put you back.' : 'Back on firm ground.', 3); }, thud: () => audio.play('bump', 0.6),
        wake(e) { for (const s of [-1, 1]) fx.play('step', e.x + Math.cos(e.yaw) * s * 0.9, e.y + 0.05, e.z - Math.sin(e.yaw) * s * 0.9); audio.play('row', 0.7); }, ring(e) { audio.play('gate', e.n); fx.play('gold', e.x, e.y, e.z, 1.6); joy = 1; g.save(); }, trail(e) { fx.play('twinkle', e.x + (Math.random() - 0.5) * 1.2, e.y, e.z + (Math.random() - 0.5) * 1.2); if (Math.random() < 0.05) audio.play('jingle', 0.4); }, poof: e => fx.play('puff', e.x, e.y, e.z, 1.4),
        stick(e) { audio.key(60 + [0, 2, 4, 7, 9, 12][e.tone % 6], 0.09, 0, 0.8); audio.play('stick'); fx.play('gold', e.x, e.y, e.z, 0.25); joy = 0.7; }, sorted(e) { audio.play('gate', e.n); fx.play('gold', e.x, e.y, e.z, 0.6); g.save(); }, made: e => near_('crank', e, 0.6), bowled(e) { audio.play('bump'); fx.play('burst', e.x, e.y, e.z); }, curl(e) { audio.play('cups'); fx.play('gold', e.x, e.y, e.z); g.note('Dead centre. Tam owes you a cocoa.', 5); joy = 2; g.save(); }, plate(e) { audio.key(48 + e.n * 5, 0.2, 0, 4); audio.play('bump'); fx.play('puff', e.x, e.y, e.z, 1.6); },
        work(e) { audio.play(e.what === 'stir' ? 'dig2' : 'crank', 0.6); }, stirred(e) { audio.play('cocoa'); audio.play('cups'); fx.play('gold', e.x, e.y, e.z); joy = 2; g.save(); }, 'lamp-lit'(e) { audio.play('lit'); fx.play('gold', e.x, e.y + 1, e.z, 2); g.save(); g.roll([[0, [e.x + 7, 5, e.z + 17], [e.x, 11, e.z]], [5, [e.x + 21, 17, e.z + 25], [e.x - 6, 6, e.z + 8]], [1.6, null]]); },
        note(e) { audio.key(SONGS[land.id].keys[e.n - 1], 0.12, 0, 2.4); fx.play('gold', e.x, e.y, e.z, 0.5); if (e.n < 10) g.note(e.n === 1 ? 'A note of an old song. There are ten here.' : `${e.n} of 10 notes`, 3); g.save(); }, song() { const s = SONGS[land.id]; audio.song(s.keys, s.beats, 1); joy = 5; fx.play('rise', R.me.x, R.me.y + 1, R.me.z); g.note(`${s.name}. That is the whole song.`, 8); g.save(); }, find(e) { audio.play('find'); g.note(e.find.text, 9); g.save(); },
        skate(e) { audio.play('gate', e.n); fx.play('gold', e.x, e.y, e.z, 0.5); }, skated(e) { audio.play('cups'); joy = 3; g.note(`All the way round in ${clock_(e.t)}.${e.best ? ' Your best yet.' : ''}`, 7); g.save(); }, 'gate-open'() { audio.play('land'); audio.play('bump'); const q = land.gate; for (let i = 0; i < 4; i++) fx.play('puff', q.x + (i - 1.5) * 1.2, 0.3, q.z + 0.8, 1.4); },
    };

    // --- a frame ---
    function draw(dt) {
        if (!R || busy && dt) return; const time = U.uTime.value += dt, me = R.me, lumi = g.lumi(), Q = g.quality(); weather += dt;
        const gust = land.indoors ? 0 : settings.reducedMotion ? 0.15 : 0.3 + 0.35 * (0.5 + 0.5 * Math.sin(weather * 0.031)) + 0.25 * Math.max(0, Math.sin(weather * 0.23)) ** 3 + (land.id === 'peaks' ? me.y * 0.012 : 0), fall = land.indoors ? 0 : Math.max(0.1, { hollow: 0.35, sky: 0.3, peaks: 0.95, lost: 0.6, frost: 0.45 }[land.id] || 0.7) * settings.snow; U.uWind.value = gust;
        atmosphere(); shine(dt);
        lumi.animate({ state: 'free', t: 0, move: null, moveKey: null, chain: 0, charged: 0, face: me.yaw, vel: R.ride || me.slide || me.ice && !g.moving() ? { x: 0, y: 0, z: 0 } : { x: me.vx, y: 0, z: me.vz }, grounded: !me.air || !!R.ride, guard: 100, shield: 0, boost: 0, hurtFlash: 0, won: false, react: null }, dt, time);
        view.update(dt, time, fx); pose(dt, time); if (R.held) carry();
        const low = (x, y, z) => { const h = land.ground(x, z); return !me.air && x === me.x ? me.y : Math.max(h, land.sky ? -99 : h); }, floor = me.air ? low(me.x + 1e-6, 0, me.z) : me.y, under_ = [[me, R.ride ? 0 : 0.95 / (1 + Math.max(0, me.y - floor)), floor], ...[...R.people.filter(p => !p.ghost).map(p => [p, 0.62 * p.size, p.y]), ...R.critters.filter(c => !['gull', 'ray', 'spirit', 'dragon', 'seal'].includes(c.kind)).map(c => [c, 0.34, c.y])].sort((a, b) => hyp(a[0].x - me.x, a[0].z - me.z) - hyp(b[0].x - me.x, b[0].z - me.z)).slice(0, 5)]; for (let i = 0; i < 6; i++) { const [o, r, y] = under_[i] || [me, 0, 0]; m4.makeScale(r, 1, r); m4.setPosition(o.x, y + 0.03, o.z); discs.setMatrixAt(i, m4); } discs.instanceMatrix.needsUpdate = true;
        if ((puff -= dt) < 0) { puff = 0.5; for (const c of view.chimneys) if (hyp(c.x - me.x, c.z - me.z) < 45) fx.play('smoke', c.x, c.y, c.z); } if ((breath -= dt) < 0 && !land.indoors) { breath = me.speed > 5 ? 1.4 : 3.4; fx.play('breath', me.x + Math.sin(me.yaw) * 0.95, me.y + 0.72, me.z + Math.cos(me.yaw) * 0.95); }
        g.shine(dt, me); trails.update(dt, fall); fx.update(dt, g.height()); g.frame(dt); camera.updateMatrixWorld(); U.uEye.value.copy(camera.position); ambient.copy(sky.now.sky).multiplyScalar(1.5 * sky.now.amb + 0.35).add(extra.copy(sky.now.light).multiplyScalar(0.1 * sky.now.power)); snowfall.update(dt, Math.min(1, fall), Q.snow, g.height(), ambient); snowfall.object.visible = !land.indoors;
        const mirrored = view.water ? view.water.render(renderer, camera, { on: Q.mirror > 0 && !view.water.still, each: Q.each, hide: [snowfall.object, fx.object, discs] }) : false; g.post.last.uExp.value = (land.indoors ? 1.04 : sky.now.exp) * settings.bright; g.post.last.uNight.value = land.indoors ? 0 : sky.now.stars; shaded = !!Q.each || !mirrored && !shaded; renderer.shadowMap.autoUpdate = shaded || !dt; g.post.render(view.scene, camera); renderer.shadowMap.autoUpdate = true;
        const fires = land.id === 'workshop' ? [-15, -15.5] : land.id === 'hollow' && R.did('stir') ? [0, -9.5] : null; audio.update(gust, fires ? Math.max(0, 1 - hyp(me.x - fires[0], me.z - fires[1]) / 10) : 0, land.id, null);
    }
    return {
        get on() { return !!R; }, get busy() { return busy; }, get R() { return R; }, get land() { return land; }, get view() { return view; }, enter, leave, drop() { if (!busy) { putBack(); return true; } return false; }, player, draw, floor: (x, z) => under(x, z),
        advance(dt, input) { acc = Math.min(0.12, acc + dt); while (acc >= TICK && R && !busy) { for (const e of R.step(input)) if (DO[e.type] && R) DO[e.type](e); input.jump = false; acc -= TICK; } },
        dress() { if (view) view.scene.add(g.lumi().root); }, quality(Q) { if (view && view.water && Q.mirror) view.water.resize(Q.mirror); if (view) trails.clear(); },
        // what the keys and buttons mean here
        input(on, tapped, axes) {
            const { side: s, ahead } = axes(), use = tapped.has('KeyE'); if (tapped.has('KeyF')) R.toss(); if (use) R.use(); if (!R) return { x: 0, z: 0 };
            if (R.ride) { const fly = R.ride.kind === 'fly', keys = (on('Space') ? 1 : 0) - (on('KeyC') ? 1 : 0), d = 0.24 - cam.pitch, tip = Math.abs(d) > 0.12 && g.dragging() ? Math.max(-1, Math.min(1, (d - Math.sign(d) * 0.12) * 2.6)) : 0; return { side: s, ahead, climb: keys || tip, run: on('ShiftLeft', 'ShiftRight'), slide: fly && on('ShiftLeft', 'ShiftRight') }; }
            const sin = Math.sin(cam.yaw), cos = Math.cos(cam.yaw); return { x: -sin * ahead + cos * s, z: -cos * ahead - sin * s, run: on('ShiftLeft', 'ShiftRight'), jump: tapped.has('Space'), slide: on('KeyC'), hold: on('KeyE') };
        },
        // the words on screen: what E does, the goal, and a clock when there is one
        words() { const o = R.talking ? null : R.prompt(), h = o && o.hold; return { label: o ? h && h.k > 0.02 ? `${o.label.replace(' (hold)', '')} ${Math.round(h.k * 100)}%` : o.label : '', goal: R.goal(), ride: R.skate ? `${clock_(R.skate.t)}   ${R.skate.n} of ${R.rings.length} rings` : R.ride && R.ride.kind === 'boat' && R.props.some(p => p.aboard) ? `Gifts aboard: ${R.props.filter(p => p.aboard).length}` : '' }; },
        cheer(s) { joy = s; },
    };
}
