// What Winterlight remembers. Anything unexpected in a saved file falls back to the default.
import { WORDS } from './story.js';
export const SLOTS = 40, KINDS = 7;   // places on the tree, and ornaments to choose from (0 is empty)
export const DEFAULTS = {
    sound: false, music: 0.6, ambience: 0.7, effects: 0.8, reducedMotion: false, skin: 'mine', look: 1, quality: 'auto', snow: 1, bright: 1, time: 'passes',
    clock: 0.12, intro: false, log: [], tree: '0'.repeat(SLOTS), pattern: 0, snowman: 0, cups: 0, run: 0, gates: 0,   // run: best time down the sleigh run in seconds, 0 for none yet
};
const ONE_OF = { quality: ['auto', 'low', 'medium', 'high', 'ultra'], time: ['passes', 'sunset', 'night', 'morning'] };
const RANGE = { music: [0, 1], ambience: [0, 1], effects: [0, 1], look: [0.3, 2.5], snow: [0, 1.5], bright: [0.6, 1.6], clock: [0, 1], pattern: [0, 2], snowman: [0, 9], cups: [0, 100000], run: [0, 180], gates: [0, 7] };
export function clean(raw, reducedMotion = false) {
    const out = { ...DEFAULTS, log: [], reducedMotion };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const k in DEFAULTS) if (k !== 'log' && typeof raw[k] === typeof DEFAULTS[k]) out[k] = raw[k];
    for (const k in RANGE) out[k] = Number.isFinite(out[k]) ? Math.max(RANGE[k][0], Math.min(RANGE[k][1], out[k])) : DEFAULTS[k];
    for (const k of ['pattern', 'snowman', 'cups', 'gates']) out[k] = Math.floor(out[k]);
    for (const k in ONE_OF) if (!ONE_OF[k].includes(out[k])) out[k] = DEFAULTS[k];
    if (Array.isArray(raw.log)) out.log = [...new Set(raw.log.filter(w => WORDS.has(w)))];
    if (!new RegExp(`^[0-${KINDS - 1}]{${SLOTS}}$`).test(out.tree)) out.tree = DEFAULTS.tree;
    if (!/^[a-z]{1,20}$/.test(out.skin)) out.skin = 'mine';
    return out;
}
