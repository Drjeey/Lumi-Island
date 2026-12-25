// The eight regions beyond the village: where everything stands, what is solid, who lives there and what there is to do.
// Data and rules only, so all of it can be played through in a test. How things look is in view.js and models.js.
// Metres, north is -z. `look` names the drawing; the same numbers make the solid body, so what you see is what you touch.
const PI = Math.PI, hyp = Math.hypot;
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const wave = (x, z, s = 0) => Math.sin(x * 0.17 + s) * Math.cos(z * 0.15 - s * 1.7) * 0.5 + Math.sin(x * 0.07 - z * 0.09 + s * 2.3) * 0.5;
const segAt = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return [hyp(x - a[0] - dx * t, z - a[1] - dz * t), t]; };
const strokes = (x, z, list) => { let on = 0; for (const [w, ...p] of list) for (let i = 1; i < p.length; i++) on = Math.max(on, 1 - smooth(w - 0.6, w + 0.6, segAt(x, z, p[i - 1], p[i])[0])); return on; };
const box = (look, x, y, z, w, h, d, o = {}) => ({ look, shape: 'box', x, y, z, w, h, d, ...o });
const post = (look, x, y, z, r, h, o = {}) => ({ look, shape: 'post', x, y, z, r, h, ...o });
// boards that climb round a trunk or a tower
const stair = (look, x, z, y0, r, steps, rise, from, o = {}) => Array.from({ length: steps }, (_, i) => { const a = from + i * (o.arc || 0.36); return box(look, x + Math.sin(a) * r, y0 + (i + 1) * rise - 0.1, z + Math.cos(a) * r, o.wide || 2, 0.2, o.deep || 1.35, { yaw: a + PI / 2 }); });
const woods = (seed, n, min, max, free, gap = 3) => { const rnd = seeded(seed), out = []; for (let i = 0; i < n * 14 && out.length < n; i++) { const a = rnd() * PI * 2, d = min + (max - min) * Math.sqrt(rnd()), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!free(x, z) || out.some(t => hyp(t.x - x, t.z - z) < gap)) continue; out.push({ x, z, s: 0.85 + rnd() * 0.9, spin: rnd() * 6.28 }); } return out; };
const N = (...p) => p;

// Ten bright notes lie about each region. Picked up in any order they play an old carol, one note at a time.
// Every tune is far older than any copyright: traditional, or from the 1700s and 1800s. Numbers are piano keys
export const SONGS = {
    forest: { name: 'O Tannenbaum', keys: N(60, 65, 65, 65, 67, 69, 69, 69, 67, 69), beats: [1,.75,.25,1.5,.5,.75,.25,1.5,.5,.5] }, harbor: { name: 'Silent Night', keys: N(67, 69, 67, 64, 67, 69, 67, 64, 74, 71), beats: [1.5,.5,1,3,1.5,.5,1,3,2,1] },
    hollow: { name: 'Jingle Bells', keys: N(64, 64, 64, 64, 64, 64, 64, 67, 60, 62), beats: [1,1,2,1,1,2,1,1,1.5,.5] }, frost: { name: 'Good King Wenceslas', keys: N(65, 65, 65, 67, 65, 65, 60, 62, 60, 62), beats: [1,1,1,1,1,1,2,1,1,1] },
    peaks: { name: 'Joy to the World', keys: N(72, 71, 69, 67, 65, 64, 62, 60, 67, 69), beats: [2,1.5,.5,3,1,2,2,3,1,3] }, workshop: { name: 'We Wish You a Merry Christmas', keys: N(60, 65, 65, 67, 65, 64, 62, 62, 62, 67), beats: [1,1,.5,.5,.5,.5,1,1,1,1] },
    sky: { name: 'The First Noel', keys: N(64, 62, 60, 62, 64, 65, 67, 69, 71, 72), beats: [.5,.5,1.5,.5,.5,.5,2,.5,.5,2] }, lost: { name: 'God Rest Ye Merry, Gentlemen', keys: N(62, 62, 69, 69, 67, 65, 64, 62, 60, 62), beats: [1,1,1,1,1,1,1,1,1,1] },
};

const P = (id, name, role, x, z, yaw, o) => ({ id, name, role, x, z, yaw, size: 1, skin: 0xF0BE9A, hair: 0x6B4028, ...o });
const find = (id, name, x, z, r, text) => ({ id, name, x, z, r, text });

// ==== B. Frostpine Forest ================================================================================================
const forest = (() => {
    const paths = [[2.2, [0, 60], [0, 30], [1, 14], [0, 3], [-6, -9], [0, -24]], [1.4, [0, 26], [-16, 24], [-27, 21]], [1.4, [-3, -3], [10, -2], [22, -4]], [1.3, [-6, -9], [-22, -14]], [1.3, [1, 16], [17, 20]]];
    const brook = x => 8.5 + Math.sin(x * 0.11) * 3, open = [[0, -27, 11], [26, -4, 6], [-29, 20, 6.5], [-24, -15, 4.5], [20, 21, 4.5], [27, -25, 4], [0, 44, 5]];
    const heightAt = (x, z) => { const d = hyp(x, z); let h = wave(x, z, 1.3) * 1.5 + 0.5; let flat = strokes(x, z, paths) * 0.75; for (const [a, b, r] of open) flat = Math.max(flat, 1 - smooth(r * 0.6, r + 2, hyp(x - a, z - b))); h *= 1 - flat; h += smooth(43, 66, d) * 13 * (Math.abs(x) < 6 && z > 0 ? smooth(2, 6, Math.abs(x)) : 1); const b = Math.abs(z - brook(x)); return h * smooth(2, 5, b) - (1 - smooth(1.2, 3.4, b)) * 1.5; };
    const free = (x, z) => strokes(x, z, paths.map(([w, ...p]) => [w + 1.6, ...p])) < 0.05 && open.every(([a, b, r]) => hyp(x - a, z - b) > r) && Math.abs(z - brook(x)) > 3.6;
    return {
        id: 'forest', name: 'Frostpine Forest', line: 'Everything here is listening.', clock: 0.93, radius: 45, arrive: { x: 0, z: 42, yaw: PI }, heightAt, pathAt: (x, z) => strokes(x, z, paths) * 0.3, iceY: -0.95, iceAt: (x, z) => Math.abs(z - brook(x)) < 3.3 && heightAt(x, z) < -0.93, brook,
        pines: woods(31, 230, 7, 74, free, 2.9), ground: { earth: 0x2A1E14 },
        solids: [
            ...Array.from({ length: 9 }, (_, i) => box('plank', 0.9, 0.42 - ((i - 4) / 4) ** 2 * 0.3, 4 + i * 1.05, 3, 0.24, 0.98)), ...[-0.75, 3].flatMap(x => [4, 8.2, 12.4].map(z => post('rail', x, 0.9, z, 0.13, 1.5))),
            post('oldtrunk', 26, 6, -4, 1.25, 13), post('deck', 26, 5.6, -4, 4.3, 0.3), ...stair('plank', 26, -4, 0, 3.1, 14, 0.4, 2.3), box('treehouse', 26, 7, -6.6, 3.6, 2.6, 1.8),
            box('log', -9, 0.6, 26, 0.9, 0.9, 5, { yaw: 0.6 }), box('log', 12, 0.5, -14, 0.9, 0.9, 6, { yaw: -0.9 }), post('bram', 0, 2, -38.6, 4.6, 9, { ghost: false }), ...[0, 1, 2, 4, 5, 6].map(i => { const a = i / 7 * PI * 2 + 0.45; return post('runestone', Math.sin(a) * 9.5, 1.2, -27 + Math.cos(a) * 9.5, 0.6, 2.8); }),
        ],
        houses: [{ id: 'cabin', x: -31, z: 18, w: 6, d: 5, h: 2.7, roof: 3, wall: 0x6E5A49, paint: 0x35608F, wear: 0.6, turn: 1.1, kinds: [0, 1], lit: 0.85 }],
        people: [P('ylva', 'Ylva', 'Warden of Frostpine', 3.4, 34, -2.4, { coat: 0x3E5A3A, hat: 0x7A3B2C, hair: 0xC98A4A }), P('bo', 'Bo', 'Lives up here, mostly', 27, -1.6, -0.6, { coat: 0x8E3A4C, hat: 0x35506F, size: 0.8, skin: 0x9A6242, y: 5.75 })],
        critters: [{ kind: 'rabbit', n: 6, x: -5, z: -4, r: 16 }, { kind: 'rabbit', n: 3, x: 16, z: 22, r: 6 }, { kind: 'bird', n: 6, x: 0, z: -26, r: 8 }],
        springs: [[21.5, -7.5, 11], [30.5, 0.5, 11], [-20, -10, 8.5], [-26, -17, 8.5], [18, 24, 8.5]].map(([x, z, power]) => ({ x, z, r: 1.15, high: 0.85, power, look: 'mushroom' })),
        props: [...[[-25.5, -14.5, 0], [21, 22.5, 1], [28, -26, 2]].map(([x, z, i]) => ({ id: 'cone' + i, kind: 'cone', x, z, y: heightAt(x, z) + 3.5, hung: true, word: 'forest-cone' + i })), { kind: 'snowball', x: 5, z: 24, r: 0.7 }, { kind: 'snowball', x: -4, z: -16, r: 0.95 }, { kind: 'snowball', x: 13, z: 0, r: 0.6 }, { kind: 'crate', x: -26, z: 24 }, { kind: 'crate', x: -25, z: 25.2 }],
        sockets: [0, 1, 2].map(i => ({ id: 'bowl' + i, x: Math.sin(i * 2.09) * 1.15, z: -21.5 + Math.cos(i * 2.09) * 1.15, r: 1.5, takes: 'cone', word: 'forest-bowl' + i, look: 'bowl', label: 'Set the ember cone in the bowl' })),
        notes: [[0, 36], [-9, 24], [-21, 22.5], [1, 8.2, 1.3], [10, -2], [26, -0.7, 6.7], [-14, -11], [-6, -24], [18, 20], [7, -30]],
        finds: [find('perch', 'A house with no ladder', 27.6, -5.4, 1.6, 'Two chairs, two cups, a jar of buttons. Bo built it in one summer and forgot to leave a way up, so the mushrooms had to do.'), find('hearth', 'Somebody knits here', -28.4, 19.4, 1.6, 'A very large scarf, half finished. It would go four times round a house. Or once round a guardian.'), find('ring', 'Seven stones', -8.5, -31, 2, 'They lean in, like people round a fire. One has been patted smooth at about Lumi height.')],
        quest: [
            { id: 'met', goal: 'Speak to the warden on the forest path.', at: [3.4, 34] },
            { id: 'cones', goal: 'Knock the three ember cones out of the old pines with snowballs.', at: R => R.props.find(p => p.kind === 'cone' && p.hung && !p.done), done: R => [0, 1, 2].every(i => R.has('forest-cone' + i)), n: R => [0, 1, 2].filter(i => R.has('forest-cone' + i)).length, of: 3 },
            { id: 'bowls', goal: 'Carry the ember cones to the stone bowls in the clearing.', at: [0, -21.5], done: R => R.sockets.every(s => s.full), n: R => R.sockets.filter(s => s.full).length, of: 3 },
            { id: 'shard', goal: 'Bram is awake. He is holding something out to you.', at: [0, -27] },
        ],
        shard: { x: 0, z: -26.6, y: 1.4 },
        talk: { ylva: R => !R.did('met') ? { word: 'forest-met', lines: ['You walked in on your own? Nobody has done that since the star came down.', 'Bram has gone missing. He is the guardian. As tall as a pine, soft as a loaf. He must be asleep somewhere under all this.', 'Ember cones keep him warm. The wind has left three of them stuck high in the old pines. Mine are not throwing arms.', 'Knock them down with a snowball, then carry them to the bowls in the clearing.'] } : R.did('bowls') ? ['Did you see him sit up? I dropped my lantern. I did not even mind.'] : R.did('cones') ? ['Pick the cones up and take them north, to the bowls. They are quite warm. It is lovely.'] : ['Look up. Ember cones glow, even in daylight. Press F, or the Throw button.'], bo: () => ['You bounced! Everyone bounces. The red ones are the best ones.', 'From up here you can see Bram breathing. Everyone says that is a hill.'] },
    };
})();

// ==== D. Snowfall Harbor =================================================================================================
const harbor = (() => {
    const shore = x => -5 + Math.sin(x * 0.09) * 1.2, isle = (x, z, a, b, r, h) => (1 - smooth(r * 0.45, r, hyp(x - a, z - b))) * h, paths = [[4, [-46, 1], [46, 1]], [2.4, [0, 60], [0, 2]]], tower = { x: 20, z: -36 };
    const heightAt = (x, z) => { const d = hyp(x, z), land = smooth(-1.4, 1.6, z - shore(x)); let h = 0.35 + (wave(x, z, 4) * 0.7 + 0.3) * smooth(6, 12, z) * (1 - strokes(x, z, paths)); if (z > 0) h += smooth(38, 62, d) * 11 * (Math.abs(x) < 7 ? smooth(3, 7, Math.abs(x)) : 1); h = -3.2 + (h + 3.2) * land; return Math.max(h, -3.2 + isle(x, z, tower.x, tower.z, 10, 5.1), -3.2 + isle(x, z, -36, -38, 7, 4.7)); };
    const pier = (x, z0, z1) => box('pier', x, 0.4, (z0 + z1) / 2, 3.4, 0.3, Math.abs(z1 - z0));
    const H = (id, x, w, wall, paint, sign, name) => ({ id, name, x, z: 11, w, d: 6.2, h: 3.6, roof: 3.8, wall, paint, wear: 0.4, turn: PI, sign, kinds: [0, 3] });
    return {
        id: 'harbor', name: 'Snowfall Harbor', line: 'The sea kept the lights on.', clock: 0.4, radius: 50, arrive: { x: 0, z: 34, yaw: PI }, heightAt, pathAt: (x, z) => strokes(x, z, paths), water: { y: -0.35, at: (x, z) => heightAt(x, z) < -0.3, tint: 0x0A2A3C },
        pines: woods(8, 60, 18, 74, (x, z) => z > 20 && Math.abs(x) > 6.5, 3.4), ground: {},
        solids: [pier(-12, -3, -22), pier(12, -3, -15), box('pier', -12, 0.4, -23.5, 8, 0.3, 3.2), ...[[-13.7, -9], [-10.3, -16], [-15.6, -24.6], [-8.4, -24.6], [10.3, -8], [13.7, -14]].map(([x, z]) => post('bollard', x, 0.1, z, 0.24, 2.4)),
            box('hull', -25.5, 0.1, -13, 5, 3, 13), box('plank', -20, 0.95, -9.5, 6.4, 0.14, 1.5, { roll: 0.17 }), box('plank', -15.4, 0.42, -9.5, 3.4, 0.2, 1.7), post('mast', -25.5, 7, -14.5, 0.3, 12), post('mast', -25.5, 6, -9.4, 0.24, 9), box('cabin', -25.5, 2.5, -17.6, 3.4, 1.8, 2.8),
            post('tower', tower.x, 6.5, tower.z, 2.2, 11.4), ...stair('plank', tower.x, tower.z, 1.9, 3.15, 23, 0.42, 0, { arc: 0.32, deep: 1.2 }), post('deck', tower.x, 11.6, tower.z, 2.9, 0.3), post('lamproom', tower.x, 13.1, tower.z, 1.05, 2.7),
            ...[-20, -5, 6, 21].map(x => box('stall', x, 1.2, 5.6, 0.01, 0.01, 0.01, { ghost: true })), ...[[-36.4, -40, 0.5], [18, -30.2, 0.7], [26.5, -38, 0.8], [40, -14, 1.1], [-44, -14, 1], [2, -46, 1.2]].map(([x, z, s]) => post('rock', x, heightAt(x, z) + s * 0.6, z, s * 1.2, s * 3))],
        houses: [H('tav', -21, 9, 0x8A5A3A, 0x35608F, 'mug', 'The Tilted Compass'), H('net', -8.5, 7, 0xB98B5E, 0x9E2F2B), H('ch', 8.8, 7, 0xA3714A, 0xC58A2E, 'star', 'Chandler'), H('sail', 20.6, 8, 0x7E5638, 0x2F6B57)],
        lamps: [[-24, -1.5], [-6, -2], [6, -2], [24, -1.5], [-13.5, -13], [13.4, -5], [-3.4, 18], [3.4, 26]],
        people: [P('maren', 'Maren', 'Harbour master', -7.4, 0.6, 2.6, { coat: 0x23405F, hat: 0xC58A2E, hair: 0xB8B0A4, skin: 0xC98E68 }), P('pip', 'Pip', 'Keeper of the light, aged nine', 17.4, -29.6, 0.2, { coat: 0xD9A93F, hat: 0xB3322E, size: 0.78, hair: 0x2B1B14, skin: 0x7A4A30 }), P('olaf', 'Halvard', 'Has seen a whale twice', 14, 2.2, 3.4, { coat: 0x5B4A3A, hat: 0x2B2F3A, beard: true, hair: 0xEFEAE2 })],
        critters: [{ kind: 'gull', n: 7, x: -4, z: -26, r: 24 }, { kind: 'seal', n: 3, x: 34, z: -28, r: 5 }],
        props: [...[[-3, -28], [9, -45], [-20, -40], [35, -25], [-40, -25]].map(([x, z], i) => ({ id: 'gift' + i, kind: 'gift', tone: i, x, z, y: -0.2, float: true, haul: true, word: 'harbor-gift' + i })), ...[[-9.8, -5.4], [-10.7, -4.4], [15, 3.6], [16.2, 3.9], [-28, 4], [-29.2, 4.6]].map(([x, z]) => ({ kind: 'barrel', x, z })), ...[[27, 3], [28.2, 3.2], [27.6, 3.1, 1.6], [-16, 3.6]].map(([x, z, y]) => ({ kind: 'crate', x, z, y })), { kind: 'floe', x: 4, z: -18, y: -0.3 }, { kind: 'floe', x: 26, z: -20, y: -0.3 }, { kind: 'floe', x: -30, z: -30, y: -0.3 }],
        boat: { x: -8.2, z: -26.6, yaw: 2.7, docks: [[-12, 0.6, -23], [12, 0.6, -13], [18, 2, -30.6], [-34, 1.4, -34.6], [0, 0.5, 0]] },
        things: [{ id: 'unload', type: 'unload', x: -12, z: -24, r: 6 }, { id: 'crank', type: 'crank', x: tower.x, z: tower.z + 1.9, y: 11.8, r: 1.9, label: 'Turn the great lamp', word: 'harbor-lamp' }, { id: 'chest', type: 'chest', x: -37.4, z: -38.4, r: 1.7, label: 'Open the sea chest', word: 'harbor-chest' }],
        notes: [[0, 26], [-24, 0], [24, 0], [-12, -10, 1.3], [12, -13, 1.3], [-25.5, -9, 2.4], [22.9, -34.2, 3.4], [20, -38.7, 12.6], [-34.5, -37], [18, -30]],
        finds: [find('logbook', "The Marigold's log", -25.5, -15.4, 1.7, 'Twenty-fourth of December: fog, and no light to steer by. Put the presents over the side to save the ship. May they float. May somebody find them.'), find('names', 'Names on the pier', 12, -14.2, 1.7, 'Every child in the harbour has scratched a name here. The oldest is dated two hundred years ago, and is also Pip.'), find('seals', 'Three on a rock', 33, -25, 6, 'The seals watch you row with real sympathy.')],
        quest: [
            { id: 'met', goal: 'Find the harbour master by the pier.', at: [-7.4, 0.6] },
            { id: 'gifts', goal: 'Take the rowing boat and haul in the lost gifts.', at: R => R.ride ? R.props.find(p => p.haul && !p.done && !p.aboard) || { x: -12, z: -24 } : R.boat, done: R => [0, 1, 2, 3, 4].every(i => R.has('harbor-gift' + i)), n: R => [0, 1, 2, 3, 4].filter(i => R.has('harbor-gift' + i)).length, of: 5 },
            { id: 'lamp', goal: 'Climb the lighthouse on the island and turn the great lamp.', at: R => R.ride || R.me.z > -26 ? { x: 18, z: -30.6 } : { x: 20, z: -34 } },
            { id: 'shard', goal: 'The beam has caught on something in the lamp room.', at: [20, -33.4] },
        ],
        shard: { x: 20, z: -33.6, y: 12.9 },
        talk: { maren: R => !R.did('met') ? { word: 'harbor-met', lines: ['Careful of the ice on those boards. Are you good in a boat? You look as if you would float.', "The Marigold came in blind on the twenty-fourth. No lighthouse, so her crew threw the presents over the side to stay off the rocks.", 'Five of them are still out there, bobbing. There are children here who have been told the sea is very slow post.', "Take the little boat at the end of the long pier. Row alongside a gift and haul it in. Bring them back to me."] } : R.did('lamp') ? ['Would you look at that. I can see the whole bay. I can see where I left my hat.'] : R.did('gifts') ? ['All five, and hardly damp. Now the light. The lamp has not turned since the magic faded, and Pip is too small for the crank.'] : ['Drop them off at the end of the long pier. You can carry all five at once if you sit still.'], pip: R => R.did('lamp') ? ['It is so BRIGHT. Did you see the ship wave? Ships can wave.'] : R.did('gifts') ? ['The crank is at the top. I counted the steps. There are too many.'] : ['I keep the light. There is no light, so mostly I keep the stairs.'], olaf: () => ['I have seen a whale twice. It may have been the same whale.', 'On a clear night the lamps go all the way down into the water. That is how the fish have Christmas.'] },
    };
})();

// ==== E. Gingerbread Hollow ==============================================================================================
const hollow = (() => {
    const river = x => -17 + Math.sin(x * 0.1) * 2.4, paths = [[2.6, [0, 60], [0, 10], [0, -8]], [1.7, [0, 4], [14, 0], [22, -4]], [1.7, [0, 12], [14, 18], [24, 19]], [1.6, [0, 0], [-14, -2], [-20, 4]], [1.6, [0, -8], [-14, -12]]];
    const heightAt = (x, z) => { const d = hyp(x, z), b = Math.abs(z - river(x)); let h = (wave(x, z, 7) * 1.1 + 0.6) * (1 - Math.max(strokes(x, z, paths), 1 - smooth(11, 17, d))) + smooth(42, 64, d) * 12 * (Math.abs(x) < 6 && z > 0 ? smooth(3, 6, Math.abs(x)) : 1); return h * smooth(3, 6.5, b) - (1 - smooth(2.6, 4.4, b)) * 2.4; };
    const G = (id, x, z, turn, w, paint, wall = 0xA8662E) => ({ id, x, z, w, d: 5.6, h: 3, roof: 3.9, wall, paint, wear: 0, turn, kinds: [3, 3], candy: true });
    return {
        id: 'hollow', name: 'Gingerbread Hollow', line: 'Please do not lick the architecture.', clock: 0.02, radius: 45, arrive: { x: 0, z: 40, yaw: PI }, heightAt, pathAt: (x, z) => strokes(x, z, paths), water: { y: -0.5, at: (x, z) => heightAt(x, z) < -0.45, tint: 0x3A1A0C, thick: true },
        pines: [], canes: woods(19, 46, 16, 70, (x, z) => strokes(x, z, paths.map(([w, ...p]) => [w + 1.6, ...p])) < 0.05 && Math.abs(z - river(x)) > 6 && [[22, -6, 9], [25, 20, 7], [-22, 5, 7], [-16, -28, 8], [-9, -11, 6], [12, 11, 6], [-12, 14, 6], [11, -9, 6]].every(([a, b, r]) => hyp(x - a, z - b) > r), 4.6), ground: { cobble: 0x7A4526, earth: 0x34180C },
        solids: [box('wafer', 6, -0.05, river(6), 3, 0.4, 10.4), box('oven', 0, 2.2, -11, 5.6, 4.6, 3), post('bowl', -5.2, 0.55, -7, 1.35, 1.1), box('counter', 5.4, 0.55, -7.2, 3.2, 1.1, 1.3), post('cake', 24, 0.8, -8, 5, 1.8), post('cake', 24.6, 2.6, -8.6, 3.7, 1.9), post('cake', 25, 4.5, -9, 2.4, 1.9), ...[[-14, 23], [14, 27], [-6, 30], [6, 34]].map(([x, z]) => post('lolly', x, 2.4, z, 0.16, 4.8)), post('swingpost', -24.5, 3, 5, 0.3, 6)],
        houses: [G('g1', -12, 14, 2.2, 6.4, 0xD8437A), G('g2', 12, 11.5, -2.1, 6.8, 0x3FA37C), G('g3', -23, -4, 1.5, 6, 0x7A54C8), G('plain', 13.5, -11, -0.95, 6.4, 0xF4E6D0, 0xB87A3E)],
        lamps: [[-3.4, 24], [3.4, 17], [-3.4, 8], [4, 2], [-9, -4], [9.5, -3.4]],
        people: [P('praline', 'Praline', 'Head baker of the Hollow', -2.4, -6.6, 0.5, { coat: 0xF4C6D6, hat: 0xFFFFFF, chef: true, skin: 0x7A4A30, hair: 0x2B1B14, size: 1.06 }), P('fig', 'Fig', 'Apprentice, second week', 10.6, -3.6, -0.7, { coat: 0x3FA37C, hat: 0xF7E8C8, size: 0.82, hair: 0xD9843B })],
        critters: [{ kind: 'cookie', n: 5, x: 0, z: 12, r: 11 }, { kind: 'cookie', n: 2, x: -20, z: 8, r: 4 }],
        springs: [[19, -4.4, 9.5], [21.4, -12.4, 10.5], [27.5, -4.6, 12], [-8, 20, 9], [8, 22, 9]].map(([x, z, power], i) => ({ x, z, r: 1.2, high: 0.9, power, look: 'gumdrop', tone: i })),
        rafts: [[-10, 0, 0], [-14.6, 1.9, 1]].map(([x, ph, i]) => ({ look: 'biscuit', w: 3, h: 0.36, d: 3, y: -0.3, at: t => ({ x: x + Math.sin(t * 0.55 + ph) * 2.1, z: river(x) + (i ? -1.6 : 1.7) }) })),
        props: [{ id: 'flour', kind: 'flour', x: 25, z: -9, y: 6, word: 'hollow-flour' }, { id: 'honey', kind: 'honey', x: -16, z: -28, word: 'hollow-honey' }, { id: 'cinnamon', kind: 'cinnamon', x: 26.5, z: 20, word: 'hollow-cinnamon' }, { id: 'star', kind: 'sugarstar', x: -22.4, z: 6.4, y: 3.4, hung: true, word: 'hollow-star' },
            ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ kind: 'sugar', x: 23.6 + (i % 3) * 0.05, z: 18.7 + (i % 3) * 1.12, y: 0.62 + Math.floor(i / 3) * 1.08 })), { kind: 'snowball', x: 4, z: 26, r: 0.7 }],
        sockets: ['flour', 'honey', 'cinnamon', 'sugarstar'].map((k, i) => ({ id: 'mix' + i, x: -5.2 + Math.sin(i * 1.57) * 0.45, y: 1.1, z: -7 + Math.cos(i * 1.57) * 0.45, r: 2.3, takes: k, word: 'hollow-mix' + i, look: 'none', label: 'Tip it into the bowl' })),
        things: [{ id: 'stir', type: 'stir', x: -5.2, z: -7, r: 3, word: 'hollow-stir', need: 6 }, { id: 'sweets', type: 'sweets', x: 7.6, z: -7.4, r: 2.8, label: 'Take a sweet to throw' }],
        wall: { x: 13.5, z: -11, r: 5.6 },
        notes: [[0, 32], [0, 16], [-10, 21], [14, 17.6], [27.2, 17.4], [16, -1], [25, -7.4, 6.6], [-18, 2], [-10.4, -20, 0.9], [-15, -30]],
        finds: [find('crumbs', 'A trail of crumbs', 27.6, 22, 2, 'It goes all the way round the sugar wall, stops, and becomes the footprints of someone much rounder.'), find('swing', 'The candy swing', -21, 3, 2.2, 'A sign says ONE AT A TIME. Under it, in icing: we tried two. It was better.'), find('garden', 'The far garden', -19, -30, 2.4, 'Somebody grows the lollipops here. They are planted as sticks and nobody has ever seen one actually grow.')],
        quest: [
            { id: 'met', goal: 'The baker is staring into a cold oven.', at: [-2.4, -6.6] },
            { id: 'mix', goal: 'Bring flour, honey, cinnamon and the sugar star to the bowl.', at: R => R.held ? { x: -5.2, z: -7 } : R.props.find(p => p.word && !p.done), done: R => R.sockets.every(s => s.full), n: R => R.sockets.filter(s => s.full).length, of: 4 },
            { id: 'stir', goal: 'Stir the great bowl.', at: [-5.2, -7] },
            { id: 'sweets', goal: 'One house is still bare. Throw sweets at it, they stick.', at: R => R.held ? { x: 13.5, z: -11 } : { x: 7.6, z: -7.4 }, done: R => R.sweets.length >= 8, n: R => Math.min(8, R.sweets.length), of: 8 },
            { id: 'shard', goal: 'Something in the oven is glowing.', at: [0, -8] },
        ],
        shard: { x: 0, z: -8.2, y: 1.2 },
        talk: { praline: R => !R.did('met') ? { word: 'hollow-met', lines: ['Do not look at the oven. It is embarrassed. It has never gone out before.', 'It wants the Midwinter Loaf, or it will not wake. I have a bowl, a spoon and no ingredients whatsoever.', 'Flour is on top of the cake. Honey is over the chocolate river. Cinnamon is behind a wall of sugar that I built myself, sadly.', 'And the sugar star hangs from the swing. You can bounce, push and throw. I can only bake.'] } : R.did('sweets') ? ['It is the finest house in the Hollow. It is also structurally delicious.'] : R.did('stir') ? ['While that bakes: Fig has a plain house and a table of sweets. Throw them. They stick. That is the whole job.'] : R.did('mix') ? ['Everything is in! Now stir. Use your whole body. You are mostly body.'] : ['Flour, honey, cinnamon, star. The gumdrops are very springy, if you were wondering about the cake.'], fig: R => R.did('stir') ? ['Take one from the table, walk up to the plain house, and throw. Pink first. I believe in pink.'] : ['I am in charge of sweets. Praline said so. She also said do not touch the sweets.'] },
    };
})();

// ==== C. Crystal Frost Kingdom ===========================================================================================
// Four hops of light: each mirror stands where the beam should turn, and only one of its eight settings is right
const LIGHT = { from: [-19, 13], mirrors: [[-19, -9, 3], [5, 6, 6], [18, -13, 2]], to: [0, -27.4] };
{ const p = [LIGHT.from, ...LIGHT.mirrors, LIGHT.to]; LIGHT.right = LIGHT.mirrors.map((m, i) => { const a = p[i], b = p[i + 2], u = [a[0] - m[0], a[1] - m[1]], v = [b[0] - m[0], b[1] - m[1]], lu = hyp(...u), lv = hyp(...v); return Math.atan2(u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv); }); }
// the beam as it is now: points to draw, and whether it arrives
export function beam(turns) {
    const pts = [LIGHT.from.slice()]; let d = [LIGHT.mirrors[0][0] - LIGHT.from[0], LIGHT.mirrors[0][1] - LIGHT.from[1]], at = LIGHT.from, l = hyp(...d); d = [d[0] / l, d[1] / l]; const left = new Set([0, 1, 2]);
    for (let n = 0; n < 5; n++) {
        let hit = null, far = 60; const see = (x, z, r, what) => { const u = (x - at[0]) * d[0] + (z - at[1]) * d[1]; if (u > 0.5 && u < far && Math.abs((x - at[0]) * d[1] - (z - at[1]) * d[0]) < r) { far = u; hit = what; } };
        for (const i of left) see(LIGHT.mirrors[i][0], LIGHT.mirrors[i][1], 0.7, i); see(LIGHT.to[0], LIGHT.to[1], 0.9, 'end');
        if (hit === null) { pts.push([at[0] + d[0] * 34, at[1] + d[1] * 34]); return { pts, home: false }; }
        if (hit === 'end') { pts.push(LIGHT.to.slice()); return { pts, home: true }; }
        const m = LIGHT.mirrors[hit]; pts.push([m[0], m[1]]); left.delete(hit); const a = LIGHT.right[hit] + turns[hit] * PI / 8, nx = Math.sin(a), nz = Math.cos(a), k = d[0] * nx + d[1] * nz; if (k > -0.05) return { pts, home: false }; d = [d[0] - 2 * k * nx, d[1] - 2 * k * nz]; at = [m[0], m[1]];
    }
    return { pts, home: false };
}
export { LIGHT };
const frost = (() => {
    const lake = (x, z) => hyp(x / 27, (z + 1) / 22), paths = [[2, [0, 60], [0, 20]], [2.4, [0, -22], [0, -40]]];
    const heightAt = (x, z) => { const d = hyp(x, z), k = lake(x, z); let h = (wave(x, z, 3) * 1.4 + 1) * smooth(1, 1.5, k) * (1 - strokes(x, z, paths) * 0.8) + smooth(40, 64, d) * 17 * (Math.abs(x) < 6 && z > 0 ? smooth(3, 6, Math.abs(x)) : 1); h *= 1 - (1 - smooth(9, 13, hyp(x, z + 37))) * 0.96; return h - (1 - smooth(0.9, 1.06, k)) * 0.8; };
    const crystals = woods(5, 74, 22, 56, (x, z) => lake(x, z) > 1.1 && Math.abs(x) > 4.4 && hyp(x, z + 36) > 11 && hyp(x - 34, z - 16) > 4, 3.2);
    return {
        id: 'frost', name: 'Crystal Frost Kingdom', line: 'It has kept one light for a thousand years.', clock: 0.5, radius: 46, arrive: { x: 0, z: 40, yaw: PI }, heightAt, pathAt: () => 0, iceY: -0.35, iceAt: (x, z) => lake(x, z) < 1.1 && heightAt(x, z) < -0.33, mirror: true,
        pines: woods(77, 34, 46, 72, (x, z) => Math.abs(x) > 6, 4), crystals, ground: { snow: 0xDCEBFF, rock: 0x86A8D8 },
        solids: [...crystals.map(c => post('crystal', c.x, heightAt(c.x, c.z) + c.s * 1.4, c.z, c.s * 0.62, c.s * 3.4, { s: c.s, spin: c.spin })),
            box('icewall', -5.6, 3, -36, 1, 7, 15), box('icewall', 5.6, 3, -36, 1, 7, 15), box('icewall', 0, 3, -43.2, 12, 7, 1), box('icewall', -3.7, 3, -28.8, 3.2, 7, 1), box('icewall', 3.7, 3, -28.8, 3.2, 7, 1), box('iceroof', 0, 7, -36, 12.8, 0.6, 16), ...[-31.6, -36, -40.4].flatMap(z => [-3.7, 3.7].map(x => post('icepillar', x, 3, z, 0.45, 7))), post('altar', 0, 0.4, -39.6, 1.2, 1),
            ...LIGHT.mirrors.map(m => post('plinth', m[0], 0, m[1], 0.55, 0.9)), post('plinth', LIGHT.from[0], 0, LIGHT.from[1], 0.8, 0.9)],
        gate: { look: 'icedoor', x: 0, y: 2.6, z: -28.8, w: 4.3, h: 6, d: 0.7, drop: 6.4, when: R => R.did('beam') },
        people: [P('isolde', 'Isolde', 'Reads ice', 4.4, 25, -2.6, { coat: 0x5B7FB8, hat: 0xE8F0FA, hair: 0xE8D8C0 }), P('tam', 'Tam', 'Sweeps for the stones', -7, 17.6, 2.7, { coat: 0xB3322E, hat: 0x2F6B57, size: 0.92, skin: 0xC98E68 })],
        critters: [{ kind: 'dragon', n: 2, x: 0, z: 0, r: 14 }],
        props: [...[[-3, 15.5], [-1.4, 16], [0.2, 15.5]].map(([x, z]) => ({ kind: 'stone', x, z, slick: true })), ...[[9, 9], [10.2, -5], [-9, 3]].map(([x, z]) => ({ kind: 'iceblock', x, z, slick: true }))],
        target: { x: -8, z: -8, r: 3 },
        things: [...LIGHT.mirrors.map((m, i) => ({ id: 'mirror' + i, type: 'mirror', i, x: m[0], z: m[1], y: -0.3, r: 2.8, label: 'Turn the mirror' }))],
        rings: [[0, 12], [12, 10], [20, 0], [12, -11], [0, -16], [-12, -12], [-22, 0], [-12, 10]].map(([x, z]) => ({ x, z })), ringWord: 'frost-skate',
        notes: [[0, 32], [0, 4], [22, 3], [-22, -3], [9, -17], [-10, 13], [33, 16], [-3.6, -34], [3.6, -38], [-32, 12]],
        finds: [find('hollowcrystal', 'The hollow crystal', 34, 16, 2.4, 'Put an ear to it and you hear a room full of people laughing, very far down and very long ago.'), find('altar', 'What the walls say', 3, -41, 2, 'The Star was broken on purpose, into seven, so that no one place could keep it all. The writer drew a small heart and underlined it.'), find('curling', 'House rules', -8, -8, 3, 'Scratched in the ice: closest to the middle wins. Loser makes the cocoa. Tam has made a great deal of cocoa.')],
        quest: [
            { id: 'met', goal: 'Someone is writing down what the ice says.', at: [4.4, 25] },
            { id: 'beam', goal: 'Turn the three mirrors until the moonbeam reaches the temple.', at: R => { const p = beam(R.turns).pts, m = LIGHT.mirrors.find((q, i) => R.turns[i] && p.some(a => a[0] === q[0] && a[1] === q[1])) || LIGHT.mirrors.find((q, i) => R.turns[i]); return m ? { x: m[0], z: m[1] } : { x: 0, z: -26 }; }, done: R => R.has('frost-beam') },
            { id: 'shard', goal: 'The temple is open.', at: [0, -38] },
        ],
        shard: { x: 0, z: -38.4, y: 1.7 },
        talk: { isolde: R => !R.did('met') ? { word: 'frost-met', lines: ['Shh. The ice is in the middle of a sentence.', 'There. It says a star fell through the temple roof, and the temple closed its door to keep it safe.', 'Only moonlight opens that door. The old mirrors used to carry it across the lake. The frost has turned them all the wrong way.', 'Follow the beam. Where it stops, turn that mirror until it runs on to the next.'] } : R.did('beam') ? ['It is open. In a thousand years nobody has asked it nicely before.'] : ['Follow the light from the big moonstone in the west. One mirror at a time.'], tam: R => R.has('frost-curl') ? ['Dead centre! I will put the cocoa on. I always put the cocoa on.'] : ['Push a stone and let go early. The ice does the rest. Aim for the rings.'] },
    };
})();

// ==== F. The Northstar Mountains =========================================================================================
const peaks = (() => {
    const road = [[0, 60, 0], [0, 40, 0.4], [-14, 33, 2.4], [-29, 22, 5], [-35, 4, 7.4], [-29, -14, 10], [-14, -26, 12.8], [3, -28, 15], [15, -21, 17]], top = { x: 32, z: 2, y: 18.4 }, roadAt = (x, z) => { let best = [99, 0]; for (let i = 1; i < road.length; i++) { const [d, t] = segAt(x, z, road[i - 1], road[i]); if (d < best[0]) best = [d, road[i - 1][2] + (road[i][2] - road[i - 1][2]) * t]; } return best; };
    const heightAt = (x, z) => {
        const d = hyp(x, z), [rd, ry] = roadAt(x, z), r = hyp(x + 3, z + 3); let h = 23 * Math.exp(-((r / 21) ** 2)) + wave(x * 1.6, z * 1.6, 2) * 1.6 * smooth(8, 20, r) + 1.2; h += smooth(44, 66, d) * 20 * (Math.abs(x) < 6 && z > 0 ? smooth(3, 6, Math.abs(x)) : 1);
        const t = hyp(x - top.x, z - top.z); h = h * smooth(8.6, 14, t) + top.y * (1 - smooth(8.6, 14, t)); const chasm = 1 - smooth(3.4, 6.5, segAt(x, z, [18, -18.6], [28.6, -9.6])[0]); h = h * (1 - chasm) + Math.min(h, 7) * chasm;
        return ry + (h - ry) * smooth(2.4, 6.4, rd);
    };
    const A = [16.8, 17.2, -19.8], B = [27.4, 18.5, -7], span = 11;
    return {
        id: 'peaks', name: 'The Northstar Mountains', line: 'Up is the only direction with a view.', clock: 0.98, radius: 46, arrive: { x: 0, z: 42, yaw: PI }, heightAt, pathAt: () => 0, road: roadAt,
        pines: woods(23, 90, 12, 72, (x, z) => roadAt(x, z)[0] > 4.6 && hyp(x - top.x, z - top.z) > 12 && hyp(x + 3, z + 3) > 17 && segAt(x, z, [18, -18], [28, -10])[0] > 7, 3.6), ground: {},
        solids: [post('dome', top.x + 1.4, top.y + 1.2, top.z + 1.6, 3.2, 3.6), box('plank', A[0] - 0.9, A[1] - 0.12, A[2] - 0.6, 3, 0.3, 3.2, { yaw: 0.7 }), box('plank', B[0] + 0.6, B[1] - 0.12, B[2] + 1, 3, 0.3, 3.2, { yaw: 0.7 }), ...[[A, -1], [A, 1], [B, -1], [B, 1]].map(([p, s]) => post('ropepost', p[0] + s * 1.25, p[1] + 0.9, p[2] + s * -1.03, 0.16, 2.4)),
            box('minedoor', -39.4, heightAt(-36.6, 5) + 1.7, 5.2, 1, 3.6, 4.4, { yaw: 0.05 }), ...[[-20, 36], [-38, 14], [-22, -24], [8, -31.4]].map(([x, z]) => post('cairn', x, heightAt(x, z) + 0.6, z, 0.6, 1.6)), box('hut', -20.6, heightAt(-20.6, 22) + 1, 22, 4, 2.6, 3.4, { yaw: 0.8 }), ...[[-7, 24], [9, 27], [20, 24], [34, 24], [-12, 12]].map(([x, z], i) => post('rock', x, heightAt(x, z) + 0.7, z, 1.5 + (i % 3) * 0.4, 3))],
        bridge: { from: A, to: B, n: span, wide: 2.3 },
        lamps: [[-3, 39], [-26, 27.6], [-37.6, 9], [-31.4, -17.6], [-1, -31], [29, 6]].map(([x, z]) => [x, z]),
        people: [P('grim', 'Sigrun', 'Mountain guide', 3, 36, -2.8, { coat: 0xB5562C, hat: 0x3A5A78, hair: 0x2B1B14, skin: 0xC98E68 }), P('astrid', 'Old Aster', 'Counts the stars, forgets the number', 28.8, -1.2, -2.4, { coat: 0x3B3568, hat: 0x3B3568, beard: true, hair: 0xF4F2EC })],
        critters: [{ kind: 'goat', n: 4, x: -26, z: 12, r: 9 }, { kind: 'gull', n: 4, x: 10, z: -12, r: 20, high: 26 }],
        roll: { x: -8, z: -8, every: 5, most: 4 },
        props: [{ kind: 'snowball', x: -12, z: 33, r: 0.8 }, { kind: 'snowball', x: 1, z: -27, r: 1.05 }, { kind: 'crate', x: -19, z: 25 }],
        things: [0, 1, 2].map(i => { const a = -0.9 + i * 0.9 + 2.4; return { id: 'dial' + i, type: 'dial', i, x: top.x + 1.4 + Math.sin(a) * 4.2, z: top.z + 1.6 + Math.cos(a) * 4.2, r: 1.7, label: ['Turn the ring of stars', 'Turn the ring of moons', 'Turn the ring of seasons'][i], right: [2, 5, 3][i] }; }).concat([{ id: 'mine', type: 'door', x: -36.4, z: 5, r: 3.2, label: 'Go down to the hidden workshop', to: 'workshop' }]),
        notes: [[-7, 36.4], [-22, 27.6], [-33, 13], [-32.6, -5], [-22, -20.6], [-5, -27.4], [11, -24], [22.4, -13.4, 19.4], [36.4, -1], [-3, -3]],
        finds: [find('summit', 'The very top', -3, -3, 3, 'There is a small flag. It says: I was here too. You can add nothing to that, so you do not.'), find('hut', 'The guide hut', -18, 24, 2.4, 'Soup for one, still steaming, and a note: gone to look at the moon, back when it is.'), find('cairns', 'Stones on stones', -22, -24, 1.9, 'Everyone who passes adds one. The bottom ones are older than the road.')],
        quest: [
            { id: 'met', goal: 'A guide is waiting where the road begins.', at: [3, 36] },
            { id: 'climb', goal: 'Climb the road and cross the rope bridge to the observatory.', at: R => { const k = road.findIndex(p => hyp(p[0] - R.me.x, p[1] - R.me.z) < 9); return R.me.x > 14 && R.me.z < 0 ? { x: 29, z: -4 } : k > 0 && k < road.length - 1 ? { x: road[k + 1][0], z: road[k + 1][1] } : { x: road[2][0], z: road[2][1] }; }, done: R => R.has('peaks-climb') },
            { id: 'dials', goal: 'Turn the three rings until each one chimes.', at: R => R.things.find(t => t.type === 'dial' && R.dials[t.i] !== t.right), done: R => R.has('peaks-dials'), n: R => R.things.filter(t => t.type === 'dial' && R.dials[t.i] === t.right).length, of: 3 },
            { id: 'shard', goal: 'The telescope has found the fallen star. It is right here.', at: [29, 1.6] },
        ],
        shard: { x: 28.4, z: 1.8, y: 1.6 }, topAt: { x: 29, z: -2.4, r: 5 },
        talk: { grim: R => !R.did('met') ? { word: 'peaks-met', lines: ['Going up? Good. Everything worth seeing is up.', 'The road winds round to the back, then there is a rope bridge. It moves. That is how you know it is working.', 'Old Aster at the observatory lost a star and will not come down until it is found.', 'Snow rolls off the summit now and then. It is only snow. And on the way down, slide: lie on your belly and hold on to nothing.'] } : ['Hold C on the way down, or the Slide button. I have seen dignified people do it.'], astrid: R => R.did('dials') ? ['There! It was under my telescope. I was looking much too far away. People do.'] : { word: 'peaks-climb', lines: ['Forty-one, forty-two... oh, bother. Hello. You have crossed the bridge, so you are either brave or lost.', 'A star came down and I cannot find it. The rings have to agree first: stars, moons and seasons.', 'Turn each ring until it chimes. I would do it, but I am holding my place.'] } },
    };
})();

// ==== The Hidden Workshop ================================================================================================
const workshop = (() => {
    const heightAt = () => 0;
    const W = 23, D = 17, shelf = (x, y, z, w, d) => box('shelf', x, y, z, w, 0.22, d);
    return {
        id: 'workshop', name: 'The Hidden Workshop', line: 'Under the mountain, somebody left the lamps on.', clock: 0.96, radius: 60, arrive: { x: 0, z: 11.4, yaw: PI }, heightAt, pathAt: () => 0, indoors: { w: W, d: D, h: 9 }, pines: [], ground: { floor: true },
        solids: [box('wall', -W - 0.5, 4.5, 0, 1, 9.4, D * 2 + 2), box('wall', W + 0.5, 4.5, 0, 1, 9.4, D * 2 + 2), box('wall', 0, 4.5, -D - 0.5, W * 2, 9.4, 1), box('wall', 0, 4.5, D + 0.5, W * 2, 9.4, 1),
            box('machine', 0, 2.1, -14.6, 11, 4.2, 3.4), box('belt', 0, 0.45, -10.4, 21, 0.9, 1.8, { belt: [1.9, 0] }), box('bench', -17, 0.6, 2, 2, 1.2, 6), box('bench', 17, 0.6, 3, 2, 1.2, 6), shelf(-21, 2.4, -9, 3.4, 8), shelf(-21, 4.6, -10.2, 3.4, 5.6), box('step', -18.2, 0.45, -3.6, 2, 0.9, 1.8), box('step', -18.2, 0.9, -5.5, 2, 1.8, 2), box('step', -21, 3, -6.2, 2.2, 1, 1.9),
            ...[-1, 1].flatMap(s => [-8, 6].map(z => post('pillar', s * 11.5, 4.5, z, 0.42, 9))), ...[['red', -8], ['green', 8]].flatMap(([look, x]) => [box('bin-' + look, x, 0.55, -5.3, 3.4, 1.1, 0.2), box('bin-' + look, x, 0.55, -2.7, 3.4, 1.1, 0.2), box('bin-' + look, x - 1.7, 0.55, -4, 0.2, 1.1, 2.8), box('bin-' + look, x + 1.7, 0.55, -4, 0.2, 1.1, 2.8)]), box('wrap', 0, 0.55, 5.4, 4.6, 1.1, 1.9)],
        houses: [], lamps: [],
        people: [P('tock', 'Tock', 'Toymaker, since before clocks', 3.6, -6.4, 0.2, { coat: 0x7A3B2C, hat: 0x2F6B57, beard: true, hair: 0xF4F2EC, size: 0.9 }), P('bix', 'Bix', 'Tests the bouncing', -14, 6, 1.8, { coat: 0xC58A2E, hat: 0xB3322E, size: 0.74, hair: 0xD9843B }), P('wren', 'Wren', 'Wraps', 2.8, 7.6, 2.8, { coat: 0x35608F, hat: 0xF1E8DA, size: 0.94, skin: 0x9A6242, hair: 0x2B1B14 })],
        critters: [{ kind: 'toy', n: 4, x: 0, z: 10, r: 9 }],
        springs: [{ x: -14.4, z: 9.4, r: 1.2, high: 0.7, power: 10.5, look: 'drum' }],
        props: [{ id: 'gear0', kind: 'gear', x: -20.8, z: -10.6, y: 5.2, word: 'workshop-gear0' }, { id: 'gear1', kind: 'gear', x: 20.4, z: 15.5, y: 0.3, word: 'workshop-gear1' }, { id: 'gear2', kind: 'gear', x: 16.9, z: 4, y: 1.7, word: 'workshop-gear2' },
            ...[[18, 12.2], [19.2, 12.1], [18.6, 13.4], [18.6, 12.4, 1.7], [21, 12.2], [20, 12.2, 1.7]].map(([x, z, y]) => ({ kind: 'crate', x, z, y })), ...[[-8, 9], [-6.6, 9.8], [-9.2, 10.4], [8, 9.4]].map(([x, z], i) => ({ kind: 'ball', tone: i, x, z }))],
        sockets: [-3, 0, 3].map((x, i) => ({ id: 'peg' + i, x, y: 2.5, z: -12.6, r: 2.8, takes: 'gear', word: 'workshop-peg' + i, look: 'peg', label: 'Fit the gear on its peg', reach: 6 })),
        things: [{ id: 'lever', type: 'lever', x: 6.6, z: -12, r: 2, word: 'workshop-lever', label: 'Pull the big lever' }, { id: 'wrap', type: 'wrap', x: 0, z: 6.8, r: 2.6, label: 'Wrap a gift for somebody' }, { id: 'out', type: 'door', x: 0, z: 16, r: 1.8, label: 'Back up to the mountain', to: 'peaks' }],
        bins: [{ tone: 'red', x: -8, z: -4 }, { tone: 'green', x: 8, z: -4 }], belt: { z: -10.4, x0: -9.8, x1: 10.4, y: 0.9 },
        notes: [[-6, 12], [6, 12], [-21, -7, 5.8], [20.8, 14.6], [14, 3], [-14, -2], [0, -7.6], [11, -13], [-11, -13], [0, 2]],
        finds: [find('list', 'A very long list', -17, -14.6, 3, 'It is not who was good. It is who was missed last year, and what they like.'), find('first', 'The first toy', 20.6, 0, 2.4, 'A wooden Lumi, worn round by hands. One eye is a button. It has clearly been hugged for several hundred years.'), find('clock', 'All the clocks', 14, 14.6, 2.6, 'Every one is set to five minutes to midnight on the twenty-fourth. Tock says that is the best time there is.')],
        quest: [
            { id: 'met', goal: 'The toymaker is glaring at a machine.', at: [3.6, -6.4] },
            { id: 'gears', goal: 'Find the three missing gears and fit them to the machine.', at: R => R.held ? { x: 0, z: -12 } : R.props.find(p => p.kind === 'gear' && !p.done), done: R => R.sockets.every(s => s.full), n: R => R.sockets.filter(s => s.full).length, of: 3 },
            { id: 'lever', goal: 'Pull the big lever.', at: [6.6, -12] },
            { id: 'sort', goal: 'Red presents in the red box, green in the green. Carry them or throw them.', at: R => R.held && R.held.colour ? R.land.bins.find(b => b.tone === R.held.colour) : { x: 7, z: -9 }, done: R => R.sorted >= 6, n: R => Math.min(6, R.sorted), of: 6 },
            { id: 'shard', goal: 'The machine has made one thing nobody asked for.', at: [0, -8.6] },
        ],
        shard: { x: 0, z: -8.4, y: 1.4 },
        talk: { tock: R => !R.did('met') ? { word: 'workshop-met', lines: ['Mind your, oh. You are round. Never mind, you will not catch on anything.', 'Three gears flew off when the light faded. One went up to the top shelf. One rolled behind the crates. One, I am ashamed to say, is on the workbench and I cannot reach it.', 'Bring them here. Then we shall see if she remembers how to make Christmas.'] } : R.did('sort') ? ['You have earned something. My old sleigh. It does not so much slide as leave. It is waiting at the Skylands.', 'And wrap somebody a present before you go. The table is by the door. That one really is delivered.'] : R.did('lever') ? ['Red in red, green in green. You may throw. I pretend not to see.'] : R.did('gears') ? ['That is all three! The lever. Go on. I have been waiting months to hear that noise.'] : ['Top shelf, behind the crates, on the bench. Steps on the left, if you are the climbing sort.'], bix: () => ['I test the bouncing. Everything here bounces. Watch.', 'If you push a ball at the crates very fast it is called quality control.'], wren: () => ['Wrap one for a friend. Pick the paper, write a few words, and it makes a link.', 'When they open it, your present is waiting for them under the great tree. I think that is the best thing we make.'] },
    };
})();

// ==== G. Aurora Skylands =================================================================================================
const sky = (() => {
    const isles = [[0, 0, 40, 9], [-24, 5, 24, 6.5], [22, 8, 18, 6], [-34, 12, -6, 7], [32, 14, -10, 6.5], [-8, 10, -2, 5.5], [8, 3, 6, 4.5], [-20, 18, -34, 6], [22, 20, -36, 6], [0, 17, -30, 10]].map(([x, y, z, r], i) => ({ x, y, z, r, i }));
    const isleAt = (x, z) => isles.find(i => hyp(x - i.x, z - i.z) < i.r), heightAt = (x, z) => { const i = isleAt(x, z); return i ? i.y : -30; };
    return {
        id: 'sky', name: 'Aurora Skylands', line: 'Mind the edge. There is a great deal of it.', clock: 0.5, radius: 57, arrive: { x: 0, z: 44, yaw: PI }, heightAt, pathAt: () => 0, sky: true, isles, floor: -9, ground: {},
        pines: isles.flatMap(i => woods(40 + i.i, i.i === 9 ? 0 : i.r > 6 ? 5 : 3, i.r * 0.45, i.r - 1.1, (x, z) => !(i.i === 0 && (Math.abs(x) < 5.4 || z < 0)), 2.6).map(t => ({ ...t, x: t.x + i.x, z: t.z + i.z, s: t.s * 0.62 }))),
        solids: [...isles.map(i => post('isle', i.x, i.y - 1.5, i.z, i.r, 3, { i: i.i })), post('greattrunk', 0, 19.5, -31.4, 0.7, 5), ...[0, 1, 2].map(k => { const a = k * 2.09 + 0.6; return post('skylamp', Math.sin(a) * 6.6, 17.9, -30 + Math.cos(a) * 6.6, 0.3, 1.8); })],
        houses: [], people: [P('astra', 'Lumen the Elder', 'Ferries stars, retired', -3, 39, 1.4, { coat: 0x4B3F8C, hat: 0xE8C36A, beard: true, hair: 0xFFFFFF })],
        critters: [{ kind: 'skydeer', n: 3, x: -34, z: -6, r: 5 }, { kind: 'ray', n: 4, x: 0, z: 0, r: 34, high: 20 }],
        props: [{ kind: 'snowball', x: -26, z: 24, y: 6, r: 0.7 }],
        fly: { x: 2.4, y: 0, z: 37, yaw: PI }, gates: [[0, 4, 22], [-20, 9, 12], [-31, 15, -18], [-10, 15, -14], [10, 9, -8], [27, 13, 4], [30, 19, -26], [6, 23, -44]].map(([x, y, z], i) => ({ x, y, z, r: 3.4, word: 'sky-gate' + i })),
        things: [0, 1, 2].map(k => { const a = k * 2.09 + 0.6; return { id: 'lamp' + k, type: 'lantern', x: Math.sin(a) * 6.6, y: 17, z: -30 + Math.cos(a) * 6.6, r: 2, label: 'Light the sky lantern', word: 'sky-lamp' + k }; }),
        notes: [[-3.6, 45, 0.9], [-24, 25, 5.9], [22, 17, 8.9], [-33, -4, 12.9], [32, -9, 14.9], [-8, -3, 10.9], [8, 6, 3.9], [-20, -33, 18.9], [22, -35, 20.9], [5, -26, 17.9]],
        finds: [find('deer', 'Where the sky deer sleep', -36, -8, 4, 'Three hollows in the snow, still warm, and a hoofprint that stops halfway because it did not need the ground any more.'), find('anchor', 'An anchor', 22, 18, 3, 'Somebody once tried to keep this island where it was. The rope is very long and goes nowhere.'), find('postbox', 'A post box', -20, -35, 3.4, 'Addressed to anybody at all. Inside is one letter: thank you for the light last night.')],
        quest: [
            { id: 'met', goal: 'Someone is sitting by a sleigh that will not stay on the ground.', at: [-3, 39] },
            { id: 'gates', goal: 'Climb aboard and fly through the eight star rings.', at: R => R.ride ? R.gates.filter(g => !g.lit).sort((a, b) => hyp(a.x - R.me.x, a.y - R.me.y, a.z - R.me.z) - hyp(b.x - R.me.x, b.y - R.me.y, b.z - R.me.z))[0] : R.fly, done: R => R.gates.every(g => g.lit), n: R => R.gates.filter(g => g.lit).length, of: 8 },
            { id: 'lamps', goal: 'Land on the high island and light its three lanterns.', at: R => R.ride ? { x: 0, y: 20, z: -26 } : R.things.find(t => t.type === 'lantern' && !t.lit), done: R => R.things.filter(t => t.type === 'lantern').every(t => t.lit), n: R => R.things.filter(t => t.type === 'lantern' && t.lit).length, of: 3 },
            { id: 'shard', goal: 'The highest tree has let something go.', at: [0, -26.6] },
        ],
        shard: { x: 0, z: -26.4, y: 1.5 },
        talk: { astra: R => !R.did('met') ? { word: 'sky-met', lines: ["Tock sent you. I can tell. You have the look of someone who has been told it is perfectly safe.", 'I used to ferry stars in that. The rings lit the way. They have been dark since the Winterlight went.', 'Fly through each one and they will wake. Forward to go, and look where you want to climb. If you fall, the clouds put you back. They are very good about it.', 'When all eight are lit, the high island opens. That is where the last piece fell.'] } : R.did('lamps') ? ['Now the whole sky can find its way home. So can you, I expect.'] : R.did('gates') ? ['The high island, straight ahead and up. Fly close and set down.'] : ['Eight rings. The aurora bends towards the dark ones, if you watch it.'] },
    };
})();

// ==== H. The Forgotten Winter Kingdom ====================================================================================
const lost = (() => {
    const paths = [[2.4, [0, 60], [0, 14], [0, -20]], [1.6, [0, 14], [-20, 10]], [1.6, [0, 14], [20, 8]]];
    const heightAt = (x, z) => { const d = hyp(x, z); return (wave(x, z, 9) * 1.3 + 0.6) * (1 - strokes(x, z, paths)) * smooth(9, 17, hyp(x, z + 2)) * smooth(12, 20, hyp(x, z + 32)) + smooth(42, 64, d) * 14 * (Math.abs(x) < 6 && z > 0 ? smooth(3, 6, Math.abs(x)) : 1); };
    const wall = (x, z, w, h, yaw = 0) => box('ruin', x, h / 2 - 0.4, z, w, h, 1.3, { yaw });
    const bells = [[-7.5, 1, 0.62, 'the small bell', 84], [-2.6, -4.4, 1.1, 'the broad bell', 72], [2.6, -4.4, 0.9, 'the cracked bell', 76], [7.5, 1, 0.8, 'the tall bell', 79]];
    return {
        id: 'lost', name: 'The Forgotten Winter Kingdom', line: 'Nobody has said its name in a long time.', clock: 0.62, radius: 45, arrive: { x: 0, z: 40, yaw: PI }, heightAt, pathAt: (x, z) => strokes(x, z, paths) * 0.72,
        pines: woods(61, 100, 20, 74, (x, z) => strokes(x, z, paths.map(([w, ...p]) => [w + 2, ...p])) < 0.05 && hyp(x, z + 2) > 14 && hyp(x, z + 34) > 19 && hyp(x + 22, z - 10) > 6 && hyp(x - 22, z - 8) > 6, 3.4), ground: { cobble: 0x8890A4, rock: 0xA8B4D8 },
        solids: [wall(-10, 24, 8, 4.4, 0.1), wall(10.4, 25, 7, 3, -0.12), wall(-22.6, 14, 8, 5, 1.5), wall(-18, 4.4, 9, 3.2, 0.1), wall(23, 12.6, 9, 5.4, -1.4), wall(19.6, 2.6, 8, 2.6, -0.1), ...[[-6, 17], [6, 17], [-6, 9], [6, 9.4], [-13, -6], [13, -6]].map(([x, z], i) => post('column', x, [3, 1.2, 2.4, 3, 1.6, 3][i], z, 0.7, [6.6, 3, 5.4, 6.6, 3.8, 6.6][i])), post('column', 9.4, 0.7, 18.4, 0.7, 5, { q: [0, 0.38, 0.92, 0], lying: true, ghost: true }),
            box('keep', -11.6, 5, -30, 1.6, 11, 20), box('keep', 11.6, 5, -30, 1.6, 11, 20), box('keep', 0, 5, -40.4, 24.8, 11, 1.6), box('keep', -7.2, 5, -20, 10, 11, 1.6), box('keep', 7.2, 5, -20, 10, 11, 1.6), box('keeparch', 0, 9, -20, 4.6, 3, 1.6), ...[[-12, -20], [12, -20], [-12, -40], [12, -40]].map(([x, z]) => post('turret', x, 6.4, z, 2.1, 14)), post('throne', 0, 0.35, -36, 3, 0.7), ...bells.map(([x, z, , , ], i) => box('bellframe', x, 3.2, z, 2.4, 0.3, 0.3, { ghost: true, i }))],
        gate: { look: 'keepdoor', x: 0, y: 3.4, z: -20, w: 4.6, h: 7.8, d: 0.8, drop: 8.2, when: R => R.did('bells') }, houses: [],
        lamps: [[-3.4, 30], [3.4, 20], [-9, -14], [9, -14]],
        people: [P('eira', 'Eira', 'The last keeper', 2.8, 28, -2.7, { coat: 0xBFD4EE, hat: 0xE8F0FA, hair: 0xFFFFFF, skin: 0xD8E6F8, ghost: true })],
        critters: [{ kind: 'spirit', n: 8, x: 0, z: 0, r: 14 }, { kind: 'spirit', n: 4, x: 0, z: -30, r: 6 }],
        bells: bells.map(([x, z, s, name, key], i) => ({ id: 'bell' + i, type: 'bell', i, x, z, y: 0, r: 2, high: 2.2, s, key, label: 'Ring ' + name })), order: [0, 1, 2, 3],
        props: [...[[-6.6, -27], [6.4, -26], [0.6, -30]].map(([x, z], i) => ({ id: 'king' + i, kind: 'statue', tone: i, x, z }))],
        plates: [[-5, -34], [5, -34], [0, -32.4]].map(([x, z], i) => ({ x, z, r: 1.35, i })),
        murals: [[-21.4, 13.6, 1.5, 'First picture', 'A small bell calls the children. They come running with cold hands, and a light is passed from one to the next.'], [-18, 5.6, 0.1, 'Second picture', 'A broad bell calls the bakers. Everyone eats. The light on the table is a little bigger than before.'], [19.6, 3.7, -0.1, 'Third picture', 'The bell has cracked. A king holds the light alone, in a room with a very large lock. It is smaller now. He does not see why.'], [21.8, 12.2, -1.4, 'Last picture', 'A tall bell, and nobody left to hear it. The king is asking it a question. The answer has been scratched below: give it away.']].map(([x, z, turn, name, text], i) => ({ id: 'mural' + i, type: 'mural', i, x, z, turn, r: 2.6, label: 'Look at the picture', name, text, word: 'lost-mural' + i })),
        notes: [[0, 34], [0, 20], [-15, 10], [15, 9], [-20.4, 8], [21, 6], [0, -1], [-8, -24.4], [8, -24.4], [0, -38.4]],
        finds: [find('garden', 'A frozen garden', -14, -12, 3, 'The roses froze in one night, still open. Eira waters them anyway.'), find('toys', 'A small chair', 9, 25.6, 3, 'Child sized, by the wall, out of the wind. Someone has put a scarf on it.'), find('lock', 'The very large lock', 9, -37, 2.8, 'There is no keyhole on the inside.')],
        quest: [
            { id: 'met', goal: 'Someone is standing in the ruins.', at: [2.8, 28] },
            { id: 'murals', goal: 'Find the four pictures on the broken walls.', at: R => R.things.find(t => t.type === 'mural' && !R.has(t.word)), done: R => [0, 1, 2, 3].every(i => R.has('lost-mural' + i)), n: R => [0, 1, 2, 3].filter(i => R.has('lost-mural' + i)).length, of: 4 },
            { id: 'bells', goal: 'Ring the four bells in the order of the pictures.', at: R => R.things.find(t => t.type === 'bell' && t.i === R.rung.length), done: R => R.has('lost-bells'), n: R => R.rung.length, of: 4 },
            { id: 'kings', goal: 'Push the three stone kings onto the round plates.', at: R => R.props.find(p => p.kind === 'statue' && !p.set), done: R => R.has('lost-kings'), n: R => R.plates.filter(p => p.on).length, of: 3 },
            { id: 'shard', goal: 'The Winterlight Heart.', at: [0, -36] },
        ],
        shard: { x: 0, z: -35.8, y: 2.2, heart: true },
        talk: { eira: R => !R.did('met') ? { word: 'lost-met', lines: ['You can see me. How kind.', 'This was the first kingdom to have the Winterlight. It was also the first to lock it up.', 'He was not a wicked king. He was only afraid there would not be enough. So he kept it all in one room, and it began to go out.', 'Four pictures on these walls tell it better than I do. The bells will want them in order.'] } : R.did('kings') ? ['There it is. Do not let it stay here. It has had quite enough of being kept.'] : R.did('bells') ? ['The door! Inside are three kings of stone. Push them to their places and they will let it go.'] : R.did('murals') ? ['Small, then broad, then cracked, then tall. Ring them yourself, or throw. They are not fussy.'] : ['Two pictures west, two pictures east. Mind the cat. There is no cat. There used to be.'] },
    };
})();

export const LANDS = { forest, harbor, hollow, frost, peaks, workshop, sky, lost };
// what feet stand on: the land, or the ice where water has frozen over it
for (const L of Object.values(LANDS)) { L.ground_ = L.ground; L.ground = L.iceAt ? (x, z) => { const h = L.heightAt(x, z); return L.iceAt(x, z) ? Math.max(h, L.iceY) : h; } : L.heightAt; }
export const ORDER = ['forest', 'harbor', 'hollow', 'frost', 'peaks', 'workshop', 'sky', 'lost'];
// What must have happened before a region opens, and how the map says so. `roam` in the settings opens everything
const shards = save => ORDER.filter(id => save.log.includes(id + '-shard')).length;
export const OPENS = {
    forest: [s => s.log.includes('lit'), 'Wake the great tree first'], harbor: [s => s.log.includes('forest-shard'), 'Opens after Frostpine Forest'], hollow: [s => s.log.includes('forest-shard'), 'Opens after Frostpine Forest'], frost: [s => s.log.includes('forest-shard'), 'Opens after Frostpine Forest'], peaks: [s => s.log.includes('forest-shard'), 'Opens after Frostpine Forest'],
    workshop: [s => s.log.includes('peaks-shard'), 'Its door is somewhere in the mountains'], sky: [s => s.log.includes('workshop-shard'), 'You will need the toymaker’s sleigh'], lost: [s => shards(s) >= 7, 'Opens when seven fragments shine'],
};
export const open = (id, save) => id === 'village' || !!save.roam || OPENS[id][0](save);
export { shards };
// Every word a save may hold about the regions
export const REALM_WORDS = ORDER.flatMap(id => { const L = LANDS[id]; return [...L.quest.map(q => `${id}-${q.id}`), ...L.notes.map((_, i) => `${id}-n${i}`), `${id}-song`, ...L.finds.map(f => `${id}-find-${f.id}`), ...(L.props || []).map(p => p.word), ...(L.sockets || []).map(s => s.word), ...(L.things || []).map(t => t.word), ...(L.gates || []).map(g => g.word), ...(L.murals || []).map(m => m.word), L.ringWord, `${id}-seen`]; }).filter(Boolean).concat(['frost-curl', 'home', 'finale', 'wrapped', 'opened', 'card']);
