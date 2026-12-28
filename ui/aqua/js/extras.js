// The extra joys of the water world: friends who come along, ring races, the sanctuary with its eight stands, the
// powers and the album. Only rules and places here, so the tests can play them without a browser.
import { floorAt, shells } from './world.js';
import { hidden } from './regions.js';
import { RELICS, CREATURES, GEM_TEXT } from './story.js';
import { GEMS } from './caves.js';

// --- friends --------------------------------------------------------------------------------------------------
// need: what makes the friend come along. colors: three looks, each [name, main, light, accent]
export const FRIENDS = [
    { id: 'dot', name: 'Dot', kind: 'A puffer the size of a bun', need: 'done:shells', how: 'Bring Pinch the six shells', text: 'Dot puffs up at every surprise, and thinks everything is a surprise.', colors: [['Lemon', 0xFFD75E, 0xFFF6CF, 0xFF9E57], ['Mint', 0x7FDDB4, 0xE9FFF3, 0x2FA98A], ['Berry', 0xF08CB8, 0xFFE9F2, 0xB4568F]] },
    { id: 'tumble', name: 'Tumble', kind: 'A turtle, very new to swimming', need: 'done:babies', how: 'Find the three little ones for Fern', text: 'Tumble goes forwards by going round and round.', colors: [['Reed', 0x86C46C, 0xE9F2B8, 0x5A8F56], ['Sky', 0x7FB8E8, 0xE4F4FF, 0x4B78C0], ['Peach', 0xFFB48A, 0xFFF0DC, 0xD0705C]] },
    { id: 'flutter', name: 'Flutter', kind: 'A ray no bigger than a leaf', need: 'done:lanterns', how: 'Bring home Bo\'s six lanterns', text: 'Flutter learned to swim by watching kites.', colors: [['Coral', 0xFF8F7C, 0xFFE3D6, 0xFFD27A], ['Violet', 0xA78BE0, 0xEFE6FF, 0x6FD8E8], ['Pearl', 0xE6EEF4, 0xFFFFFF, 0xF2B8D0]] },
    { id: 'glim', name: 'Glim', kind: 'A squid with a lamp of its own', need: 'done:blooms', how: 'Wake the five deepflowers with Nell', text: 'Glim is afraid of the dark, and so brings a light.', colors: [['Deep', 0x5B6FD6, 0xC8D8FF, 0x7FF6FF], ['Rose', 0xD86FA4, 0xFFDDEB, 0xFFE28A], ['Jade', 0x3FA98E, 0xD2FFF0, 0xC8FF9A]] },
    { id: 'fluff', name: 'Fluff', kind: 'A cloud that came down to look', need: 'done:bells', how: 'Ring the three cloud bells for Nim', text: 'Fluff rains a little when it laughs.', colors: [['Morning', 0xFFFFFF, 0xFFE4EE, 0xFFC4D8], ['Evening', 0xC9B6F0, 0xF6E8FF, 0xFFB88A], ['Storm', 0x9FB4C8, 0xE4EEF6, 0xFFE27A]] },
];
// How many looks of a friend may be chosen: the second after 18 shells, the third after 12 creatures
export const looks = f => 1 + (f.allShells >= 18 ? 1 : 0) + (f.saw >= 12 ? 1 : 0);
export const LOOKS_HOW = ['', 'Find 18 shells', 'Meet 12 creatures'];
export const comes = (friend, f) => f.has(friend.need);

// Where a friend wants to be: at Lumi's shoulder, away from the middle of the view, or out in front of something hidden
export function friendGoal(t, lumi, view, near, out = {}) {
    if (near) { const dx = near.x - lumi.x, dy = near.y - lumi.y - 1, dz = near.z - lumi.z, d = Math.hypot(dx, dy, dz) || 1, r = Math.min(2.6, d * 0.7); out.x = lumi.x + dx / d * r; out.y = lumi.y + 1.3 + dy / d * r + Math.abs(Math.sin(t * 5)) * 0.25; out.z = lumi.z + dz / d * r; out.pointing = true; return out; }
    const a = view + 0.95; out.x = lumi.x + Math.sin(a) * -1.75 + Math.sin(t * 0.7) * 0.2; out.y = lumi.y + 1.55 + Math.sin(t * 1.3) * 0.18; out.z = lumi.z + Math.cos(a) * -1.75 + Math.cos(t * 0.6) * 0.2; out.pointing = false; return out;
}

// --- ocean sense ----------------------------------------------------------------------------------------------
export const SENSE = { seconds: 7, wait: 1.5, reach: 48, most: 10 };
export function sensed(f, found, x, y, z, reach = SENSE.reach, most = SENSE.most) {
    const all = [...hidden(f), ...shells.filter((s, i) => !found.includes(i)), ...GEMS.filter((g, i) => !f.has('gem:' + i))];
    return all.map(p => ({ x: p.x, y: p.y, z: p.z, d: Math.hypot(p.x - x, p.y - y, p.z - z) })).filter(p => p.d < reach).sort((a, b) => a.d - b.d).slice(0, most);
}
// --- water pulse: a ring that travels where you look ------------------------------------------------------------
export const PULSE = { speed: 24, reach: 17, wait: 0.9 };

// --- races ----------------------------------------------------------------------------------------------------
const ring = ([x, y, z]) => ({ x, y, z });
export const RACES = [
    { id: 'lagoon', name: 'The Lagoon Loop', need: '', rival: 'Zip', pace: 6.3, r: 2.3, start: ring([13, -3, 22]), rings: [[24, -3, 14], [31, -3.6, 24], [27, -4, 36], [16, -5, 45], [2, -5.5, 46], [-12, -5, 42], [-24, -4.6, 33], [-25, -4, 21], [-13, -3.6, 21], [0, -3.2, 22]].map(ring) },
    { id: 'wrecks', name: 'Round the Old Ships', need: '', rival: 'Zip', pace: 6.8, r: 2.3, start: ring([-70, -9, -62]), rings: [[-82, -10, -60], [-96, -12, -66], [-104, -14, -80], [-101, -15, -94], [-90, -16, -103], [-76, -14, -104], [-70, -11, -94], [-70, -9, -82], [-72, -8, -72]].map(ring) },
    { id: 'sky', name: 'Down from the Crown', need: 'glider', rival: 'Zip', pace: 8.4, r: 3, sky: true, start: ring([98.6, 57.2, -95.3]), rings: [[103.3, 58.7, -89.3], [106.8, 54.6, -79.4], [107, 50.5, -68.9], [103.9, 46.4, -58.9], [97.8, 42.3, -50.4], [89.3, 38.2, -44.2], [79.4, 34.1, -40.9], [68.9, 30, -41]].map(ring) },
];
for (const c of RACES) { const l = [c.start, ...c.rings]; c.rings.forEach((p, i) => { const a = l[i], b = l[i + 2] || p; p.yaw = Math.atan2(b.x - a.x, b.z - a.z); }); c.long = [0]; for (let i = 1; i < l.length; i++) c.long.push(c.long[i - 1] + Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y, l[i].z - l[i - 1].z)); }
export const raceNear = (x, y, z, f) => RACES.findIndex(c => (!c.need || f.has(c.need)) && Math.hypot(c.start.x - x, c.start.y - y, c.start.z - z) < 3.4);
// The point this far along a course
export function along(c, s, out = {}) {
    const l = c.long; let i = 1; while (i < l.length - 1 && s > l[i]) i++; const a = i > 1 ? c.rings[i - 2] : c.start, b = c.rings[i - 1], u = Math.max(0, Math.min(1, (s - l[i - 1]) / (l[i] - l[i - 1])));
    out.x = a.x + (b.x - a.x) * u; out.y = a.y + (b.y - a.y) * u; out.z = a.z + (b.z - a.z) * u; out.yaw = Math.atan2(b.x - a.x, b.z - a.z); return out;
}
// One race at a time. Nobody loses: Zip waits when far ahead, and a race left behind simply ends
export function createRace() {
    const r = {
        course: null, count: 0, time: 0, next: 0, zip: 0, lost: 0, zipDone: 0, get on() { return !!r.course; },
        begin(i) { Object.assign(r, { course: RACES[i], count: 3, time: 0, next: 0, zip: 0, lost: 0, zipDone: 0 }); },
        stop() { r.course = null; },
        // → '', 'count', 'go', 'ring', 'finish' or 'left'
        step(dt, x, y, z) {
            const c = r.course; if (!c) return '';
            if (r.count > 0) { const was = Math.ceil(r.count); r.count -= dt; return r.count <= 0 ? 'go' : Math.ceil(r.count) < was ? 'count' : ''; }
            r.time += dt; const total = c.long[c.long.length - 1], mine = c.long[r.next], ahead = r.zip - mine;
            r.zip = Math.min(total, r.zip + dt * c.pace * (ahead > 16 ? 0.35 : ahead > 9 ? 0.75 : ahead < -14 ? 1.2 : 1)); if (r.zip >= total && !r.zipDone) r.zipDone = r.time;
            const p = c.rings[r.next], d = Math.hypot(p.x - x, p.y - y, p.z - z);
            if (d < c.r) { r.next++; r.lost = 0; if (r.next === c.rings.length) { r.course = null; return 'finish'; } return 'ring'; }
            r.lost = d > 42 ? r.lost + dt : 0; if (r.lost > 5) { r.course = null; return 'left'; } return '';
        },
    };
    return r;
}

// --- the sanctuary: a quiet round garden in the lagoon, where finds can be put on show ----------------------------
export const SANCTUARY = { x: 22, z: 18, r: 6, y: floorAt(22, 18) };
export const SHOW = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + 0.39, x = SANCTUARY.x + Math.sin(a) * 4.3, z = SANCTUARY.z + Math.cos(a) * 4.3; return { x, z, y: floorAt(x, z), a }; });
export const showNear = (x, y, z) => { let best = -1, near = 1.9; SHOW.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y + 1 - y, p.z - z); if (d < near) { near = d; best = i; } }); return best; };
// All that may stand there: 'relic:cup', 'gem:2', 'creature:manta'
export const showable = f => [...Object.keys(RELICS).filter(k => f.has('relic:' + k)).map(k => 'relic:' + k), ...GEMS.map((g, i) => 'gem:' + i).filter(k => f.has(k)), ...CREATURES.filter(c => f.has('saw:' + c.id)).map(c => 'creature:' + c.id)];
export const showName = id => { const [kind, k] = String(id).split(':'); return kind === 'relic' ? RELICS[k].name : kind === 'gem' ? GEM_TEXT[k][0] : kind === 'creature' ? (CREATURES.find(c => c.id === k) || {}).name : ''; };
// The next thing for stand i that stands nowhere else yet; after the last one the stand is empty
export function nextShow(stands, i, f) { const all = showable(f), free = all.filter(id => id === stands[i] || !stands.includes(id)), at = free.indexOf(stands[i]); return free[at + 1] || ''; }

// --- what of all this is kept ------------------------------------------------------------------------------------
export const PHOTOS = 8, PHOTO_LONG = 20000;
export function tidy(s) {
    if (s.friend && !FRIENDS.some(f => f.id === s.friend)) s.friend = '';
    s.look_ = Number.isInteger(s.look_) && s.look_ >= 0 && s.look_ < 3 ? s.look_ : 0;
    const ok = id => { const [kind, k] = String(id).split(':'); return kind === 'relic' ? k in RELICS : kind === 'gem' ? /^\d$/.test(k) && +k < GEMS.length : kind === 'creature' && CREATURES.some(c => c.id === k); };
    const kept = new Set(); s.stands = Array.from({ length: SHOW.length }, (_, i) => { const id = s.stands[i]; if (typeof id !== 'string' || !ok(id) || kept.has(id)) return ''; kept.add(id); return id; });
    s.door = s.door.length === 4 && s.door.every(Number.isFinite) && Math.abs(s.door[0]) < 118 && Math.abs(s.door[2]) < 118 && s.door[1] > -52 && s.door[1] < 70 ? s.door : [];
    s.best = RACES.map((c, i) => (Number.isFinite(s.best[i]) && s.best[i] > 5 && s.best[i] < 3600 ? s.best[i] : 0));
    s.photos = s.photos.filter(p => typeof p === 'string' && p.length < PHOTO_LONG && /^[^|]{0,60}\|data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p)).slice(-PHOTOS);
}
export const clockOf = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor(s * 10 % 10)}`;
