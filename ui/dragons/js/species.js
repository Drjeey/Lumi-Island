// Dragons as data. The rig (dragon.js) builds from `body` and `colors`; behaviour (sim.js) reads `temper`.
// Only species that can be met in the game are listed here; the rest are plans in design/dragon-realms.md.
export const SPECIES = {
    emberwing: {
        id: 'emberwing', kind: 'Emberwing', name: 'Kindle', element: 'Fire',
        personality: 'Playful, brave and full of beans',
        ability: 'A small, warm breath of flame',
        habitat: 'Warm rocks and sunny clearings. A long way from Emberfall.',
        colors: { back: 0x5A2A1E, side: 0x96492A, belly: 0xC79B63, membrane: 0x9A3D22, horn: 0xD8C7A0, spine: 0x7A6450, claw: 0x5A4A40, tooth: 0xF1E6C8, eye: 0xFFA516 },
        body: { wing: 1.0 },
        temper: { walk: 2.6, run: 7.4, curiosity: 1, energy: 1, shy: 0.6 },
    },
    frostscale: {
        id: 'frostscale', kind: 'Frostscale', name: 'Rime', element: 'Ice',
        personality: 'Slow, careful and very fond of quiet',
        ability: 'A breath that makes frost flowers',
        habitat: 'Frozen pools and cool caves in Frostfang.',
        colors: { back: 0x2E5A7A, side: 0x6FA8C8, belly: 0xEAF6FA, membrane: 0x8FC8EC, horn: 0xDDF4FF, spine: 0x9CC4DC, claw: 0x6A8A9C, tooth: 0xF4FBFF, eye: 0x6FF0FF },
        // long neck, a crown of ice, narrow clear wings, and no ember light in the scales
        body: { wing: 0.92, neck: 1.35, chord: 0.55, crown: 'crystal', veil: 0.72, cold: true, eye: 'diamond' },
        temper: { walk: 1.8, run: 5.5, curiosity: 0.7, energy: 0.5, shy: 0.9 },
    },
    verdant: {
        id: 'verdant', kind: 'Verdant', name: 'Fern', element: 'Nature',
        personality: 'Gentle, patient and a little ticklish',
        ability: 'A breath that opens flowers',
        habitat: 'Deep forest, under roots as old as the hills.',
        colors: { back: 0x2A3A1C, side: 0x5A7A30, belly: 0xD8C68A, membrane: 0x7AA03A, horn: 0x8A6A44, spine: 0x6A8A3A, claw: 0x4A3A28, tooth: 0xF1E6C8, eye: 0xC8F04A },
        // heavy shoulders, a short neck, antlers and leaves down the neck
        body: { wing: 0.86, neck: 0.86, chord: 1.18, crown: 'antler', bulk: 1.18, leaves: true, cold: true, breath: 0x7AE86A, eye: 'round' },
        temper: { walk: 2.2, run: 6, curiosity: 0.8, energy: 0.7, shy: 0.8 },
    },
    storm: {
        id: 'storm', kind: 'Stormcrest', name: 'Volt', element: 'Storm',
        personality: 'Quick, bright and unable to sit still',
        ability: 'A crackle that wakes the sky beacons',
        habitat: 'High rocks above the clouds in Stormreach.',
        colors: { back: 0x2A2450, side: 0x55489A, belly: 0xF0E4A0, membrane: 0x8A6AE0, horn: 0xFFE060, spine: 0xC8B040, claw: 0x4A4068, tooth: 0xF8F4FF, eye: 0xFFE83A },
        // slim, with long swept wings and horns like forked lightning
        body: { wing: 1.14, neck: 1.08, chord: 0.72, crown: 'bolt', bulk: 0.86, cold: true, breath: 0xB48CFF },
        temper: { walk: 3, run: 8.4, curiosity: 1, energy: 1, shy: 0.3 },
    },
};
export const FIRST = 'emberwing';
