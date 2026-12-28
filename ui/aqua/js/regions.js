// The rules of the last three regions: the Abyss, the Forgotten Ocean and the Skywater Islands. main.js asks here once a
// tick, and whenever Lumi spins or somebody presses E. No drawing and no browser, so the tests can play it.
import { inAbyss, inForgotten, WELL, HUSH, PEOPLE, floorAt } from './world.js';
import { SIGNALS, BLOOMS, PIECES, SONG, DOOR, bloomNear, plateNear, createPlates } from './abyss.js';
import { SEXTANT, CABIN, SHIPBELLS, createWatch, shipbellNear, LAMPS, createLamps, lampNear, WANDER, wanderAt } from './oldsea.js';
import { BELLS, CRYSTALS, bellNear, FOUNTAIN } from './skywater.js';

const CENTRE = 0.75;
// area: the number its shells are counted under. from/to: how far in you must be to enter and to leave. go: where the pause menu takes you
export const ZONES = [
    { id: 'abyss', area: 5, name: 'The Abyss', text: f => (f.blooms >= 5 ? 'The deepflowers are awake, and you can see for miles' : 'So quiet that somebody must be listening'), sound: 'abyss', in: (x, y, z) => (y < -30 ? Math.min(inAbyss(x, z), z > 72 && z < 92 && Math.abs(x + 92) < 12 ? 0.98 : 9) : 9), go: { x: -91, y: -40, z: 84, yaw: 0, need: 'helmet' } },
    { id: 'forgotten', area: 6, name: 'The Forgotten Ocean', text: f => (f.has('wander') ? 'Wander is out for a walk' : 'Fog, old ships, and something that breathes'), sound: 'forgotten', in: (x, y, z) => (y < -3 ? inForgotten(x, z) : 9), go: { x: -80, y: -15, z: -80, yaw: -2.2 } },
    { id: 'skywater', area: 7, name: 'Skywater Islands', text: f => (f.has('done:bells') ? 'The Great Lake is full, and the falls are roaring' : 'Here the rivers never came down'), sound: 'skywater', in: (x, y, z) => (y > 19 && x > 62 && z < -48 ? Math.hypot(x - 100, z + 92) / 60 : 9), go: { x: 100.6, y: 27.2, z: -82.4, yaw: 0.6, dry: true } },
];
const spots = { hush: SONG, cabin: SEXTANT };

// game: { lumi, facts(), gain(words), note(text, seconds), toast(text), announce(name, text), sound(id, x), fx(kind, x, y, z, more), joy(n), open(door), wake(), ringing(i), bell(i), rainbow() }
export function createRegions(game) {
    const f0 = game.facts(), plates = createPlates(f0.has('hush')), lamps = createLamps(f0.has('wander')), watch = createWatch(f0.has('cabin')), last = { bell: -1, sky: -1 }; let spent = true, here = -1, hum = 0;
    const ride = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, def: { size: 2.4 }, ridden: false, wander: true }, q = {};
    const me = () => game.lumi(), far = (p, up = CENTRE) => { const l = me(); return Math.hypot(p.x - l.x, p.y - l.y - up, p.z - l.z); };
    const count = (n, of, one, all) => (n < of ? `${one} ${of - n} more.` : all);
    const hits = { // what a spin or a pulse does at a place in the water or the air
        bloom(i) { const f = game.facts(); if (f.has('bloom:' + i)) return false; const p = BLOOMS[i]; game.gain(['bloom:' + i]); game.joy(2.4); game.sound('bloom', i); game.fx('wake', p.x, p.y + 1.5, p.z); const n = game.facts().blooms; if (n < BLOOMS.length) game.note(count(n, BLOOMS.length, 'It opens, and the dark moves back a little.', ''), 4); else { game.sound('heart'); game.announce('Morning in the Abyss', 'All five deepflowers are awake'); } return true; },
        bell(i) { const f = game.facts(), p = BELLS[i], fresh = !f.has('bell:' + i); game.ringing(i); game.sound('cloudbell', i); game.fx('chime', p.x, p.y + 2.6, p.z, 0xBFE4FF); if (!fresh) return true; game.gain(['bell:' + i]); game.joy(2.4); const n = game.facts().bells; if (n < BELLS.length) game.note(count(n, BELLS.length, 'A cloud heard it, and rains into the lake.', ''), 4.5); else { game.sound('rainfall'); game.rainbow(); game.announce('It rains upwards', 'The Great Lake fills, and a river climbs to the Crown'); } return true; },
        ship(i) { const p = SHIPBELLS[i], was = watch.right; game.bell(i); game.sound('shipbell', p.note); game.fx('chime', p.x, p.y + 1.6, p.z, 0xFFE0A0); if (watch.open) return true; const r = watch.ring(i); if (r === 'open') { game.gain(['cabin']); game.open('cabin'); game.joy(2.6); game.sound('slab'); game.note('Eight bells! In the tall ship, a door swings open.', 5); } else if (r === 'right') game.note(watch.right === 1 ? 'The smallest ship answers. And next?' : 'Two of three. The tall ship is listening.', 4); else game.note(was ? 'The bells fall silent. The smallest ship rings first.' : 'It rings, but nobody answers. Which ship is the smallest?', 4); return true; },
        lamp(i) { const p = LAMPS[i], r = lamps.touch(i); game.sound('lamp', lamps.on[i] ? 1 : 0); game.fx('chime', p.x, p.y + 2.2, p.z, 0xFFE0A0); if (r === 'open' && !game.facts().has('wander')) { game.gain(['wander', 'saw:wander']); game.joy(3); game.sound('wander'); game.fx('heart', WELL.x, WELL.floor + 4, WELL.z); game.announce('Wander wakes', 'It was never an island. It was only asleep'); game.wake(); } return true; },
    };
    // Everything of ours within reach of a point: [what, which]
    const at = (x, y, z, wet) => { if (!wet) { const b = bellNear(x, y, z); return b >= 0 ? ['bell', b] : null; } const f = game.facts(), b = bloomNear(x, y, z); if (b >= 0 && !f.has('bloom:' + b)) return ['bloom', b]; const s = shipbellNear(x, y, z); if (s >= 0) return ['ship', s]; const l = lamps.open ? -1 : lampNear(x, y, z); return l >= 0 ? ['lamp', l] : null; };
    const zone = () => { const l = me(); return ZONES.findIndex((z, i) => z.in(l.x, l.y, l.z) < (i === here ? 1.12 : 1)); };
    return {
        plates, lamps, watch, ride, get here() { return here; }, get zone() { return ZONES[here] || null; },
        get lost() { return ZONES[here] && ZONES[here].id === 'forgotten'; }, get deep() { return ZONES[here] && ZONES[here].id === 'abyss'; }, get sky() { return ZONES[here] && ZONES[here].id === 'skywater'; },
        leave() { here = -1; },
        // What E or a spin would do here, for the hint
        near(wet) { const l = me(), h = at(l.x, l.y, l.z, wet); return h && !(h[0] === 'bell' && game.facts().has('bell:' + h[1])) && !(h[0] === 'ship' && watch.open) ? h[0] : ''; },
        use(wet) { const l = me(), h = at(l.x, l.y, l.z, wet); if (h && h[0] !== 'bloom') { hits[h[0]](h[1]); return true; } return false; },
        spin() { spent = false; },
        // A spin that is still going, or a pulse that got this far
        strike(x, y, z, wet, always = false) { if (spent && !always) return false; const h = at(x, y, z, wet); if (!h) return false; spent = true; return hits[h[0]](h[1]); },
        wanderNear(wet) { return wet && game.facts().has('wander') && !ride.ridden && far({ ...wanderAt(game.time(), q), y: q.y + 1.2 }, 0) < 6.2; },
        mount() { ride.ridden = true; return ride; },
        // aboard: '', 'boat' or 'sub'. sub: where Bubble is
        tick(dt, aboard, sub, wet) {
            const f = game.facts(), l = me(); wanderAt(game.time(), q); Object.assign(ride, { x: q.x, y: q.y + 0.35, z: q.z, yaw: q.yaw, pitch: q.pitch * 0.6, speed: q.speed });
            if (aboard !== 'boat') { const n = zone(); if (n !== here) { here = n; if (n >= 0) game.enter(ZONES[n]); else game.enter(null); } }
            if (aboard === 'sub' && f.has('on:signal')) SIGNALS.forEach((p, i) => { if (f.has('signal:' + i) || Math.hypot(p.x - sub.x, p.y - sub.y, p.z - sub.z) > 6.5) return; hum += dt; if (hum < 1.1) { if (hum - dt <= 0) game.sound('hum', i); return; } hum = 0; game.gain(['signal:' + i]); game.sound('hum', 2 - i); game.fx('chime', p.x, p.y + 0.6, p.z, 0x9FF6FF); game.note(count(game.facts().signals, SIGNALS.length, 'Bubble heard it. Three soft notes, from further down.', 'All three! It comes from the very bottom.'), 4.5); });
            if (aboard) return;
            if (wet) {
                PIECES.forEach((p, i) => { if (f.has('piece:' + i) || far(p) > 2) return; game.gain(['piece:' + i]); game.joy(2.2); game.sound('gem'); game.fx('collect', p.x, p.y, p.z); game.note(`A piece of a star dial! ${count(game.facts().pieces, PIECES.length, 'There are', 'That was the last of the four.')}`, 4); });
                const e = plates.step(dt, plateNear(l.x, l.y, l.z)); if (e === 'down') { game.sound('plate', 1); const left = plates.left.filter(v => !v).length; game.note(left ? `Down it goes, and it hums. ${left} to go.` : '', 3); } else if (e === 'up') { game.sound('plate', 0); game.note('One of the plates came up again. There is no hurry, just go round.', 4); }
                else if (e === 'open') { game.gain(['hush']); game.open('hush'); game.joy(2.6); game.sound('slab'); game.fx('wake', DOOR.x, DOOR.y + 1, DOOR.z); game.announce('The door in the east', 'All three plates are down, and something is singing behind it'); }
                if (f.has('hush') && !f.has('song') && Math.hypot(SONG.x - l.x, SONG.z - l.z) < 2.6 && Math.abs(l.y - HUSH.y) < 4) { game.gain(['song']); game.joy(3); game.sound('song'); game.fx('heart', SONG.x, SONG.y, SONG.z); game.note('An old song: we are here, are you?', 6); }
                if (f.has('cabin') && !f.has('sextant') && far(SEXTANT) < 2.3) { game.gain(['sextant']); game.joy(2.6); game.sound('chest'); game.fx('collect', SEXTANT.x, SEXTANT.y, SEXTANT.z); game.note('The captain\'s chart, still dry in its glass!', 5); }
            }
            if (l.y > 18) CRYSTALS.forEach((p, i) => { if (f.has('sky:' + i) || far(p) > 2.1) return; game.gain(['sky:' + i]); game.joy(2.2); game.sound('gem'); game.fx('collect', p.x, p.y, p.z); game.note(`A piece of the sky! ${count(game.facts().skies, CRYSTALS.length, 'There are', 'You have all six.')}`, 4); });
        },
    };
}
// What Ocean Sense can hear: everything of ours not found yet
export function hidden(f) {
    const out = [], add = (list, key, up = 0.8) => list.forEach((p, i) => { if (!f.has(key + i)) out.push({ x: p.x, y: p.y + up, z: p.z }); });
    add(BLOOMS, 'bloom:', 2); add(PIECES, 'piece:', 0); add(BELLS, 'bell:', 2.5); add(CRYSTALS, 'sky:', 0);
    if (f.has('hush') && !f.has('song')) out.push(SONG); if (f.has('cabin') && !f.has('sextant')) out.push(SEXTANT); return out;
}
