// Battle Realm data: fighters, moves, arena, difficulty and keys. No browser needed (Node tests import it).
// Times are in ticks (60 a second), distances in metres, speeds in m/s.
export const TICK = 1 / 60;

export const RULES = {
    hp: 140, energy: 100, energyRegen: 0.22, guard: 100, guardRegen: 0.35, ult: 100,
    gravity: 24, jump: 9.2, airJumps: 1, sprint: 1.45, airControl: 0.09,
    dodge: { ticks: 24, safeFrom: 3, safeTo: 17, speed: 11, energy: 14 },
    perfectBlock: 9, blockScale: 0.12, ringOutDamage: 20, respawnSafe: 90, radius: 0.55,
};

// Shared by both fighters: the basic moves differ only in damage and element
const light = (damage, o = {}) => ({ kind: 'melee', windup: 7, active: 4, recover: 12, damage, range: 1.7, arc: 1.3, knock: 2, lift: 0, stun: 18, stop: 4, ...o });
const heavy = (damage, o = {}) => ({ kind: 'melee', charge: 45, windup: 14, active: 5, recover: 22, damage, chargeBonus: 0.8, range: 2, arc: 1.5, knock: 9, lift: 3.5, stun: 30, stop: 8, ...o });
const air = (damage) => ({ kind: 'melee', windup: 8, active: 14, recover: 10, damage, range: 1.8, arc: 2, knock: 5, lift: 2, stun: 22, stop: 5, dive: 5 });
const grab = { kind: 'grab', windup: 9, active: 4, recover: 26, damage: 10, range: 1.45, arc: 1.2, knock: 10, lift: 5, stun: 34, stop: 6 };

export const FIGHTERS = {
    ember: {
        id: 'ember', name: 'Ember Lumi', element: 'fire', title: 'Fire · close-range pressure', power: 1.3,
        story: 'Warms her mittens, then forgets they are warm.', strength: 'Fast and relentless up close', weakness: 'Light: flies far when hit',
        color: 0xFFB394, accent: 0xFF6A2B, glow: 0xFFC14D, speed: 6.4, weight: 0.92, stats: { Power: 4, Speed: 4, Defence: 2, Control: 2 }, react: 'warm',
        cine: [[0, 0.9, 7, 0.3, 1.5], [0.55, 0.35, 6.8, 0.2, 2.3], [0.75, 0, 7.2, 0.5, 2.3], [1, -0.3, 11, 4, 1.4]],
        moves: {
            light: [light(5), light(5), light(8, { knock: 6, lift: 3, recover: 18, stop: 7 })],
            heavy: heavy(13), air: air(8), grab,
            ranged: { name: 'Ember Orb', kind: 'shot', windup: 12, active: 1, recover: 14, damage: 7, energy: 14, cooldown: 30, speed: 17, radius: 0.35, life: 75, knock: 3, lift: 1, stun: 18, stop: 4 },
            signature: { name: 'Ember Dash', kind: 'dash', windup: 10, active: 16, recover: 16, damage: 11, energy: 20, cooldown: 150, ai: [2, 6], speed: 17, range: 1.3, arc: 3.2, knock: 8, lift: 3, stun: 28, stop: 7 },
            special: { name: 'Flame Spiral', kind: 'spin', windup: 14, active: 40, recover: 20, damage: 4, every: 10, energy: 34, cooldown: 360, ai: [0, 3], range: 2.6, arc: 6.3, knock: 3, lift: 2.5, stun: 20, stop: 3 },
            ultimate: { name: 'Solar Burst', kind: 'burst', windup: 48, active: 8, recover: 34, damage: 34, ai: [0, 5], range: 6.5, arc: 6.3, knock: 15, lift: 8, stun: 50, stop: 14, armour: true },
        },
    },
    frost: {
        id: 'frost', name: 'Frost Lumi', element: 'ice', title: 'Ice · battlefield control', power: 1.22,
        story: 'Slides everywhere, even on warm stone.', strength: 'Controls space and footing', weakness: 'Slower to move',
        color: 0xCBE6FF, accent: 0x4AA8F0, glow: 0x9FE4FF, speed: 5.5, weight: 1.15, stats: { Power: 3, Speed: 2, Defence: 4, Control: 5 }, react: 'slide',
        cine: [[0, -0.8, 7, 2.6], [0.5, -0.2, 4.4, 0.6], [0.75, 0, 4.4, 0.5], [1, 0.5, 11, 6]],
        moves: {
            light: [light(4), light(4), light(10, { knock: 7, lift: 2, windup: 10, recover: 20, stop: 7 })],
            heavy: heavy(12, { range: 2.2 }), air: air(7), grab,
            ranged: { name: 'Ice Shard', kind: 'shot', windup: 10, active: 1, recover: 14, damage: 5, energy: 12, cooldown: 26, speed: 22, radius: 0.28, life: 70, knock: 2, lift: 0, stun: 14, stop: 3, slow: 100 },
            signature: { name: 'Frost Slide', kind: 'dash', windup: 6, active: 26, recover: 12, damage: 8, energy: 18, cooldown: 140, ai: [2, 7], speed: 13, range: 1.3, arc: 3.2, knock: 4, lift: 4, stun: 30, stop: 5, trail: 'ice' },
            special: { name: 'Crystal Prison', kind: 'trap', windup: 16, active: 1, recover: 22, damage: 9, energy: 34, cooldown: 420, ai: [2, 9], delay: 42, range: 2, reach: 9, knock: 0, lift: 0, stun: 0, stop: 6, freeze: 80 },
            ultimate: { name: 'Frozen Horizon', kind: 'wave', windup: 44, active: 36, recover: 30, damage: 26, ai: [0, 11], range: 14, arc: 6.3, knock: 6, lift: 4, stun: 0, stop: 12, freeze: 100, armour: true, iceTicks: 420 },
        },
    },
    volt: {
        id: 'volt', name: 'Volt Lumi', element: 'volt', title: 'Electricity · speed and combos', power: 0.68,
        story: 'Cannot sit still. Has tried once.', strength: 'The fastest on the floor', weakness: 'Hits softly on its own',
        color: 0xFFF08A, accent: 0xF5B800, glow: 0xFFF6A0, speed: 6.8, weight: 0.88, stats: { Power: 2, Speed: 5, Defence: 2, Control: 3 }, react: 'spark',
        cine: [[0, 1.4, 5.5, 0.2], [0.2, -1.1, 5, 0.3], [0.4, 0.7, 4.4, 0.4], [0.7, 0, 3.8, 0.5], [1, 0, 10, 4]],
        moves: {
            light: [light(4, { windup: 6, recover: 11 }), light(4, { windup: 6, recover: 11 }), light(7, { windup: 6, recover: 15, knock: 6, lift: 3, stop: 6 })],
            heavy: heavy(11, { windup: 12 }), air: air(7), grab,
            ranged: { name: 'Static Bolt', kind: 'shot', windup: 8, active: 1, recover: 12, damage: 4, energy: 10, cooldown: 22, speed: 26, radius: 0.28, life: 60, knock: 1, lift: 0, stun: 12, stop: 2 },
            signature: { name: 'Lightning Step', kind: 'blink', mode: 'through', windup: 6, active: 2, recover: 12, damage: 8, energy: 20, cooldown: 140, ai: [2, 6], distance: 6, knock: 3, lift: 2, stun: 30, stop: 6 },
            special: { name: 'Thunder Chain', kind: 'shot', windup: 16, active: 1, recover: 18, damage: 6, energy: 32, cooldown: 330, ai: [2, 10], speed: 22, radius: 0.45, life: 70, knock: 1, lift: 1, stun: 24, stop: 4, zaps: 3, zapDamage: 2 },
            ultimate: { name: 'Electric Overdrive', kind: 'overdrive', windup: 40, active: 8, recover: 16, damage: 14, ai: [0, 6], range: 4.5, arc: 6.3, knock: 7, lift: 6, stun: 45, stop: 10, ticks: 360, armour: true },
        },
    },
    nova: {
        id: 'nova', name: 'Nova Lumi', element: 'cosmic', title: 'Cosmic · heavy area attacks', power: 1.2,
        story: 'Keeps a small star in one mitten.', strength: 'Wide, heavy attacks', weakness: 'Slow to wind up',
        color: 0xC9B8FF, accent: 0x7A5CF0, glow: 0xE2D6FF, speed: 5.9, weight: 1.2, stats: { Power: 5, Speed: 2, Defence: 3, Control: 3 }, react: 'float',
        cine: [[0, 0, 4, -0.2], [0.35, 1.2, 5, 1.2], [0.7, 2.6, 6.5, 2], [1, 3.4, 12, 7]],
        moves: {
            light: [light(5, { windup: 7 }), light(5, { windup: 7 }), light(10, { windup: 10, recover: 18, knock: 8, lift: 3, stop: 8 })],
            heavy: heavy(15, { windup: 15, recover: 22 }), air: air(10), grab,
            ranged: { name: 'Comet', kind: 'shot', windup: 13, active: 1, recover: 14, damage: 10, energy: 18, cooldown: 42, speed: 13, radius: 0.55, life: 90, knock: 6, lift: 2, stun: 22, stop: 6 },
            signature: { name: 'Gravity Pulse', kind: 'burst', windup: 16, active: 4, recover: 18, damage: 7, energy: 22, cooldown: 170, ai: [2, 5], range: 5, arc: 6.3, knock: -9, lift: 2, stun: 34, stop: 5 },
            special: { name: 'Starfall', kind: 'trap', windup: 18, active: 1, recover: 20, damage: 7, energy: 34, cooldown: 390, ai: [2, 11], delay: 40, range: 1.6, reach: 11, count: 3, spread: 2.2, knock: 3, lift: 4, stun: 26, stop: 5 },
            ultimate: { name: 'Supernova', kind: 'burst', windup: 50, active: 8, recover: 40, damage: 40, ai: [0, 5], range: 7, arc: 6.3, knock: 16, lift: 9, stun: 55, stop: 16, pull: 9, armour: true },
        },
    },
    verdant: {
        id: 'verdant', name: 'Verdant Lumi', element: 'nature', title: 'Nature · recovery and defence', power: 0.87,
        story: 'Talks to the moss. The moss listens.', strength: 'Outlasts you', weakness: 'Little reach without a snare',
        color: 0xBDEBB0, accent: 0x3FA85A, glow: 0xD8FFB0, speed: 5.8, weight: 1.1, stats: { Power: 3, Speed: 3, Defence: 5, Control: 4 }, react: 'bloom',
        cine: [[0, 0.3, 3.6, -0.5], [0.4, 0.1, 3.8, 0.2], [0.7, -0.4, 7, 2.5], [1, -0.9, 11, 7]],
        moves: {
            light: [light(5), light(5), light(8, { knock: 6, lift: 3, recover: 18, stop: 6 })],
            heavy: heavy(12, { range: 2.4 }), air: air(8), grab,
            ranged: { name: 'Seed Toss', kind: 'shot', windup: 12, active: 1, recover: 14, damage: 6, energy: 12, cooldown: 30, speed: 18, radius: 0.32, life: 70, knock: 2, lift: 1, stun: 16, stop: 3 },
            signature: { name: 'Vine Snare', kind: 'trap', windup: 14, active: 1, recover: 18, damage: 5, energy: 22, cooldown: 260, ai: [2, 9], delay: 34, range: 1.8, reach: 9, knock: 0, lift: 0, stun: 0, stop: 4, freeze: 90, hold: 'root' },
            special: { name: 'Bloom Shield', kind: 'bloom', windup: 14, active: 1, recover: 16, damage: 0, energy: 34, cooldown: 480, ai: [0, 20], shield: 20, ticks: 360, heal: 8 },
            ultimate: { name: 'Ancient Grove', kind: 'zone', windup: 46, active: 6, recover: 26, damage: 16, ai: [0, 5], range: 5.5, arc: 6.3, knock: 8, lift: 6, stun: 40, stop: 10, ticks: 420, tick: 4, every: 45, heal: 16, armour: true },
        },
    },
    shadow: {
        id: 'shadow', name: 'Shadow Lumi', element: 'void', title: 'Void · evasion and trickery', power: 0.83,
        story: 'Is behind you. Waves politely.', strength: 'Never where you aimed', weakness: 'Fragile when caught',
        color: 0x8E7FB8, accent: 0x9B4DE0, glow: 0xD0A0FF, speed: 6.6, weight: 0.86, stats: { Power: 3, Speed: 4, Defence: 1, Control: 4 }, react: 'shadow',
        cine: [[0, -2.6, 5, 1.8], [0.45, -0.9, 3.6, 0.2], [0.72, 0, 3.3, 0.35], [1, 0.2, 10, 5]],
        moves: {
            light: [light(5, { windup: 6 }), light(5, { windup: 6 }), light(8, { knock: 6, lift: 3, stop: 6 })],
            heavy: heavy(13), air: air(8), grab,
            ranged: { name: 'Dusk Orb', kind: 'shot', windup: 12, active: 1, recover: 14, damage: 6, energy: 12, cooldown: 30, speed: 15, radius: 0.4, life: 80, knock: 2, lift: 1, stun: 18, stop: 4, slow: 60 },
            signature: { name: 'Shadow Blink', kind: 'blink', mode: 'behind', windup: 8, active: 5, recover: 14, damage: 9, energy: 20, cooldown: 140, ai: [2, 9], range: 1.8, arc: 3, knock: 5, lift: 3, stun: 30, stop: 6 },
            special: { name: 'Rift Strike', kind: 'trap', windup: 12, active: 1, recover: 14, damage: 13, energy: 32, cooldown: 330, ai: [2, 10], delay: 30, range: 1.5, reach: 10, knock: 2, lift: 9, stun: 40, stop: 8 },
            ultimate: { name: 'Eclipse', kind: 'wave', windup: 44, active: 30, recover: 26, damage: 30, ai: [0, 10], range: 12, arc: 6.3, knock: -6, lift: 7, stun: 60, stop: 14, slow: 300, armour: true },
        },
    },
    lumen: {
        id: 'lumen', name: 'Lumen Lumi', element: 'light', title: 'Light · reach and precision', power: 1.1,
        story: 'Glows a little when pleased. Is often pleased.', strength: 'A long sword and a shield', weakness: 'Slow to recover from a miss',
        color: 0xFFE6B0, accent: 0xE89B00, glow: 0xFFF0B8, speed: 6.1, weight: 1, stats: { Power: 3, Speed: 3, Defence: 3, Control: 4 }, react: 'shine',
        cine: [[0, 0.4, 4.2, -0.3], [0.45, -1, 4.6, 0.4], [0.72, 0, 5.4, 1.8], [1, 0.3, 11, 5]],
        moves: {
            light: [light(5, { range: 2.1, recover: 13 }), light(5, { range: 2.1, recover: 13 }), light(8, { range: 2.3, knock: 6, lift: 3, recover: 20, stop: 7 })],
            heavy: heavy(13, { range: 2.5, recover: 24 }), air: air(8), grab,
            ranged: { name: 'Light Lance', kind: 'shot', windup: 12, active: 1, recover: 14, damage: 6, energy: 13, cooldown: 32, speed: 21, radius: 0.32, life: 70, knock: 3, lift: 0.5, stun: 16, stop: 3 },
            signature: { name: 'Comet Dash', kind: 'dash', windup: 9, active: 14, recover: 16, damage: 10, energy: 20, cooldown: 150, ai: [2, 7], speed: 19, range: 1.4, arc: 3.2, knock: 7, lift: 3, stun: 28, stop: 7 },
            special: { name: 'Dome of Light', kind: 'burst', windup: 14, active: 6, recover: 18, damage: 8, energy: 32, cooldown: 390, ai: [0, 4], range: 3.2, arc: 6.3, knock: 12, lift: 3, stun: 30, stop: 6, shield: 14, ticks: 180 },
            ultimate: { name: 'Daybreak', kind: 'spin', windup: 46, active: 60, recover: 26, damage: 7, every: 12, ai: [0, 4], range: 5.2, arc: 6.3, knock: 5, lift: 4, stun: 30, stop: 6, armour: true, wings: true },
        },
    },
};

// The Ember Colosseum. Boxes and cylinders are both what you see and what Jolt collides with.
export const ARENA = {
    radius: 13, lavaY: -5,
    ledges: [{ x: -7.2, y: 1.7, z: -3.5, hx: 2.2, hy: 0.25, hz: 1.6 }, { x: 7.2, y: 1.7, z: -3.5, hx: 2.2, hy: 0.25, hz: 1.6 }],
    pillars: [{ x: -5, z: 6, r: 0.8, h: 2.6 }, { x: 5, z: 6, r: 0.8, h: 2.6 }, { x: 0, z: -9.5, r: 1, h: 3.4 }],
    mover: { x: 0, y: 3.3, z: -5, hx: 1.5, hy: 0.2, hz: 1.2, swing: 4.2, period: 9 },
    crates: [{ x: -3, z: -7 }, { x: 3, z: -7 }, { x: -9.5, z: 2.5 }, { x: 9.5, z: 2.5 }],
    pad: { x: 0, z: 9.2, r: 1.1, launch: 15 },
    spawns: [{ x: -4, z: 1 }, { x: 4, z: 1 }],
};

export const DIFFICULTY = {
    training: { name: 'Training dummy', think: 30, react: 999, block: 0, dodge: 0, attack: 0, special: 0, chase: 0 },
    easy: { name: 'Easy', think: 26, react: 26, block: 0.15, dodge: 0.08, attack: 0.35, special: 0.15, chase: 0.7 },
    normal: { name: 'Normal', think: 15, react: 15, block: 0.4, dodge: 0.25, attack: 0.65, special: 0.4, chase: 0.9 },
    hard: { name: 'Hard', think: 7, react: 8, block: 0.65, dodge: 0.45, attack: 0.9, special: 0.65, chase: 1 },
};

// Combo enders, the same for everyone and scaled from each fighter's heavy attack
for (const f of Object.values(FIGHTERS)) {
    const power = f.moves.heavy.damage, combo = o => ({ kind: 'melee', ...o });
    f.moves.light[f.moves.light.length - 1].finisher = 'Triple strike';
    f.moves.launcher = combo({ finisher: 'Launcher', windup: 8, active: 5, recover: 18, damage: power * 0.65, range: 2, arc: 1.8, knock: 1.2, lift: 11, stun: 44, stop: 9 });
    f.moves.smash = combo({ finisher: 'Smash', windup: 11, active: 5, recover: 26, damage: power * 1.1, range: 2.3, arc: 2.2, knock: 13, lift: 5, stun: 36, stop: 12 });
    f.moves.slam = { finisher: 'Slam', kind: 'slam', windup: 7, active: 24, recover: 18, damage: power * 0.85, range: 2.6, arc: 6.3, knock: 8, lift: 6, stun: 34, stop: 10, dive: 16 };
}

// Power combos: two for each fighter, made of moves they already have. Every step has to land.
// cam is the finisher's camera: [time 0..1, angle from the fighter's facing, distance, height]
const combo = (name, steps, cam) => ({ name, steps, cam });
const RISE = ['light', 'launcher', 'air', 'air', 'slam'], DROP = ['light', 'launcher', 'air', 'slam'];
export const ROUTES = {
    ember: [combo('Cinder Fall', RISE, [[0, 1.5, 4.2, 2.6], [1, 0.9, 6, 1.2]]), combo('Wildfire Rush', ['light', 'launcher', 'signature'], [[0, -1.6, 4, 0.1], [1, -1.1, 6.5, 0.6]])],
    frost: [combo('Icicle Drop', DROP, [[0, 0.3, 3.6, 3.6], [1, 0.3, 6, 2.6]]), combo('Cold Snap', ['light', 'light', 'light', 'signature'], [[0, 2.2, 5, 0.3], [1, 1.5, 5.5, 0.8]])],
    volt: [combo('Thunderhead', ['light', 'launcher', 'air', 'air', 'air', 'slam'], [[0, -0.6, 4, -0.4], [1, 0.6, 7, 1.6]]), combo('Live Wire', ['light', 'light', 'smash', 'ranged'], [[0, 1.9, 3.4, 0.5], [1, -1.9, 4.4, 0.7]])],
    nova: [combo('Meteor Fall', DROP, [[0, 1.2, 5.5, -0.5], [1, 1.4, 8, 3]]), combo('Event Horizon', ['light', 'launcher', 'signature'], [[0, 0, 7, 4], [1, 0.8, 4.5, 1]])],
    verdant: [combo('Treefall', RISE, [[0, -1.4, 5, 0], [1, -0.7, 6.5, 2.2]]), combo('Harvest', ['light', 'light', 'smash'], [[0, 1.6, 4.5, 1.8], [1, 2.4, 5, 0.6]])],
    shadow: [combo('Night Drop', DROP, [[0, 3, 4.2, 1.6], [1, 2.2, 6, 0.8]]), combo('Unseen', ['light', 'light', 'signature', 'light'], [[0, -2.8, 3.6, 0.3], [1, -1.6, 5, 1.4]])],
    lumen: [combo('Falling Star', RISE, [[0, 0.8, 3.8, 0], [1, 0.4, 7, 3.4]]), combo('Sunlance', ['light', 'light', 'signature', 'heavy'], [[0, -1.2, 6, 0.4], [1, -0.4, 4.6, 0.9]])],
};

export const ACTIONS = [
    ['up', 'Move up', ['KeyW', 'ArrowUp']], ['down', 'Move down', ['KeyS', 'ArrowDown']],
    ['left', 'Move left', ['KeyA', 'ArrowLeft']], ['right', 'Move right', ['KeyD', 'ArrowRight']],
    ['jump', 'Jump', ['Space']], ['sprint', 'Sprint', ['ShiftLeft']],
    ['light', 'Light attack', ['Mouse0', 'KeyJ']], ['heavy', 'Heavy (hold)', ['Mouse2', 'KeyK']],
    ['ranged', 'Ranged', ['KeyE', 'KeyL']], ['signature', 'Signature', ['KeyQ', 'KeyU']],
    ['special', 'Special', ['KeyR', 'KeyI']], ['ultimate', 'Ultimate', ['KeyF', 'KeyO']],
    ['block', 'Block (hold)', ['KeyV', 'KeyH']], ['dodge', 'Dodge', ['KeyC', 'Semicolon']],
    ['grab', 'Grab', ['KeyG', 'KeyN']], ['lock', 'Lock on / off', ['Tab']],
    ['camLeft', 'Turn camera left', ['KeyZ']], ['camRight', 'Turn camera right', ['KeyX']],
];
