// The sanctuary's rules: what can be placed, what Kindle can wear, and what the caretaker says.
// Everything unlocks from things already found out in the world, and nothing is ever taken away.
import { PLOTS } from './world.js';

const three = bits => bits === 7;
export const DECOR = [
    { id: 'tree', name: 'Blossom tree', has: () => true },
    { id: 'fountain', name: 'Spring fountain', has: () => true },
    { id: 'toy', name: 'Rolling ball', has: s => s.egg === 'hatched', need: 'hatch the egg' },
    { id: 'brazier', name: 'Ember bowl', has: s => s.elder, need: 'wake the Elder' },
    { id: 'statue', name: 'Dragon statue', has: s => three(s.leaves), need: 'find the three old stones' },
    { id: 'crystals', name: 'Sky crystals', has: s => s.embers >= 8, need: 'gather 8 sky embers' },
    { id: 'lamp', name: 'Wisp lamp', has: s => s.dances > 0, need: 'finish the wisp dance' },
];
const tint = (back, side, belly, membrane, eye, horn = 0xD8C7A0) => ({ back, side, belly, membrane, eye, horn });
export const SCALES = [
    { id: 'ember', name: 'Ember', has: () => true, colors: null },
    { id: 'ash', name: 'Ash', has: () => true, colors: tint(0x35333A, 0x5E5A62, 0xB9B2A8, 0x4A3F4E, 0xFF8A2A) },
    { id: 'moss', name: 'Moss', has: s => three(s.leaves), need: 'find the three old stones', colors: tint(0x26361C, 0x4E6A2E, 0xC9C07A, 0x6A7A2A, 0xFFD24A) },
    { id: 'gold', name: 'Gold', has: s => s.elder, need: 'wake the Elder', colors: tint(0x6A4410, 0xB8861E, 0xF0DCA0, 0xC07A18, 0xFFF0B0, 0x6A4A30) },
    { id: 'frost', name: 'Frost', has: s => s.embers >= 8, need: 'gather 8 sky embers', colors: tint(0x2A4A66, 0x5A8AB0, 0xE4F0F4, 0x4A78B8, 0x9FF0FF, 0xE8F4FF) },
    { id: 'dusk', name: 'Dusk', has: s => s.dances > 0, need: 'finish the wisp dance', colors: tint(0x2A1C44, 0x5A3A80, 0xD8B8D0, 0x7A2A8A, 0x7AF0D0) },
];

// The next thing to put on a plot: empty, then each unlocked piece not already standing elsewhere
export function nextDecor(save, plot) {
    const free = DECOR.filter(d => d.has(save) && save.decor.every((id, i) => i === plot || id !== d.id)).map(d => d.id);
    const order = ['', ...free], at = order.indexOf(save.decor[plot]);
    return order[(at + 1) % order.length];
}
export function nextScales(save) {
    const free = SCALES.filter(s => s.has(save));
    return free[(free.findIndex(s => s.id === save.scales) + 1) % free.length].id;
}
export const placed = save => save.decor.filter(Boolean).length;

export function caretakerWords(save, name) {
    if (!placed(save)) return `"Welcome home. These stone circles are yours. Stand on one and press E to set something there."`;
    if (placed(save) < PLOTS.length) return `"It is coming alive. ${PLOTS.length - placed(save)} circles are still bare."`;
    const locked = [...DECOR, ...SCALES].find(d => !d.has(save));
    if (locked) return `"Every circle is full. There is more to find yet: ${locked.need}."`;
    return `"I have never seen this place so lovely. ${name} thinks so too."`;
}
