// The Tide Serpent: a sea snake rising at the far side of a lagoon. The water climbs each phase. It is hurt only
// at its glowing scales: the one on its brow while its head is stuck on the island, then those on its coils, then
// the one on its throat. The rules are the giant's (colossus.js); this is what is different about it.
const ledge = (x, y, z, hx = 1.4, hz = 1.3) => ({ x, y, z, hx, hy: 0.25, hz });

export const SERPENT = {
    kind: 'serpent',
    torso: { x: 0, y: 2, z: -11.8, hx: 1.5, hy: 6, hz: 1.2 },  // the neck, standing out of the water
    // The coils that show above the water, flat enough to stand on: tops at 1.75 and 3.45, then 2.6, 4.25 and 5.9
    ledges: [[], [],
        [-1, 1].flatMap(s => [ledge(s * 7, 1.5, -3.5), ledge(s * 5.4, 3.2, -6.8)]),
        [...[-1, 1].flatMap(s => [ledge(s * 4.6, 2.35, -3.8), ledge(s * 2.6, 4, -6.6, 1.3, 1.2)]), ledge(0, 5.65, -8.8, 1.3, 1.2)]],
    points: [
        { id: 'brow', say: 'The brow scale cracks', phase: 1, side: 0, limb: 0, hp: 120 },
        { id: 'coilL', say: 'A coil scale breaks', phase: 2, side: -1, hp: 60, x: -5.4, y: 3.45, z: -7 },
        { id: 'coilR', say: 'A coil scale breaks', phase: 2, side: 1, hp: 60, x: 5.4, y: 3.45, z: -7 },
        { id: 'throat', say: 'The throat scale breaks', phase: 3, side: 0, hp: 120, x: 0, y: 5.9, z: -9 },
    ],
    limbs: [{ side: 0, x: 0, y: 6.2, z: -7.5 }],  // the head, where it waits
    limbKey: 'bite',
    moves: [[], ['bite', 'sweep'], ['wave', 'bolt', 'bolt', 'sweep'], ['wave', 'bolt', 'bolt', 'sweep']],
    stuck: 270,
    landing: [0, 7],  // phase 1: how far from the middle the head may land
    pause: [0, 75, 60, 46],
    fall: [0, 0, 300, 250],
    fallName: 'Falling water',
    water: [null, -1.3, 0.6, 1.6],  // the island is dry, then awash, then deep under
    blows: {
        bite: { name: 'Lunging Jaws', warn: 'dodge', limb: true, windup: 70, active: 6, recover: 20, damage: 22, knock: 7, lift: 8, stun: 36, stop: 11, r: 2.6 },
        sweep: { name: 'Tail Lash', warn: 'block', line: true, windup: 62, active: 30, recover: 30, damage: 16, knock: 10, lift: 4, stun: 26, stop: 7, width: 3.2, low: true },
        wave: { name: 'Tidal Wave', warn: 'dodge', fixed: true, windup: 84, active: 8, recover: 46, damage: 18, knock: 8, lift: 9, stun: 34, stop: 10, r: 17, low: true },
        bolt: { name: 'Water Spout', warn: 'block', windup: 56, active: 6, recover: 34, damage: 14, knock: 7, lift: 3, stun: 24, stop: 6, r: 1.8 },
    },
};
