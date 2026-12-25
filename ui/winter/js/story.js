// The first chapter: what people say, what Lumi is asked to do, and when a step counts as done. Only data and rules.
// What has happened is one list of words in the save (`log`), so a step is simply "is this word there yet".
import { BAUBLES, LAMPS, FINDS } from './world.js';

export const PEOPLE = {
    tove: { name: 'Tove', role: 'Keeper of the great tree', coat: 0x2F6B57, hat: 0xB3322E, skin: 0xF2C6A0, hair: 0xEFEAE2, beard: true, size: 1 },
    oskar: { name: 'Oskar', role: 'Baker', coat: 0xF1E6D2, hat: 0xFFFFFF, skin: 0xE0A277, hair: 0x6B4028, chef: true, size: 1.12 },
    nell: { name: 'Nell', role: 'Seven and three quarters', coat: 0xC58A2E, hat: 0x5B4A86, skin: 0x9A6242, hair: 0x2B1B14, size: 0.76 },
    ansgar: { name: 'Ansgar', role: 'Lamplighter, retired', coat: 0x35506F, hat: 0x2B2F3A, skin: 0xF0BE9A, hair: 0x8A8078, beard: true, size: 1.05 },
};

export const STEPS = [
    { id: 'hello', quest: 1, goal: 'Someone is standing by the great tree. Say hello.', at: 'tove' },
    { id: 'ornament', quest: 1, goal: 'Follow the small tracks that lead away from the tree.', at: 'dig' },
    { id: 'shown', quest: 1, goal: 'Show Tove the glowing ornament.', at: 'tove' },
    { id: 'baubles', quest: 2, goal: 'Find the baubles that fell from the tree.', at: null },
    { id: 'lit', quest: 2, goal: 'Hang the ornament on the great tree.', at: 'tree' },
];
export const QUESTS = { 1: 'The mysterious ornament', 2: 'The fading tree' };
export const has = (save, word) => save.log.includes(word);
// how many numbered ones are done: 'bauble' counts bauble0, bauble1..., and not the word 'baubles' itself
export const count = (save, prefix) => save.log.filter(w => w.startsWith(prefix) && /^\d+$/.test(w.slice(prefix.length))).length;
export const stepOf = save => STEPS.find(s => !has(save, s.id)) || null;
export function goalOf(save) {
    const s = stepOf(save);
    if (!s) return 'The village has its light back. The forest path is still snowed in.';
    if (s.id === 'baubles') return `Find the baubles that fell from the tree. ${count(save, 'bauble')} of ${BAUBLES.length}`;
    return s.goal;
}
export const treeLight = save => (has(save, 'lit') ? 1 : has(save, 'shown') ? 0.12 : 0);

// Every word a save may hold
export const WORDS = new Set([...STEPS.map(s => s.id), ...BAUBLES.map(b => 'bauble' + b.id), ...LAMPS.map(l => 'lamp' + l.id), ...FINDS.map(f => 'find-' + f.id), 'fox', 'cups', 'bell', 'cocoa', 'pond', 'nell', 'oskar', 'ansgar', 'sleigh', 'lanterns']);

const SMALL = {
    tove: ['Mind the roots. They were here before the houses.', 'I have swept this square for forty winters. It has never once stayed swept.'],
    oskar: ['The oven is the only thing in Evergreen that never went out.', 'Cocoa is at the stall by the tree. Take one. Take two.'],
    nell: ['If you hit all three cups I will tell everyone it was you.', 'The snowman has no name yet. I am thinking about it.'],
    ansgar: ['A lamp only wants a bit of company.', 'I used to do all ten before supper.', 'The red sleigh by the gate is mine. Take it. I hung lanterns all down the run, so somebody should use them.'],
};
// What someone says now: lines to click through, and the word that hearing them adds
export function talk(who, save) {
    const s = stepOf(save), id = s ? s.id : null;
    if (who === 'tove') {
        if (id === 'hello') return { word: 'hello', lines: ['Oh! A visitor. And in this weather. I am Tove. I keep the tree.', 'Kept, I should say. Look at it. Every light went out last week, one by one, from the top.', 'The big ornament went last. It rolled off, glowing like a coal, and a fox ran away with it.', 'My knees will not follow a fox. Yours look excellent. The tracks start behind me.'] };
        if (id === 'ornament') return { lines: ['The tracks start just behind the tree. Small feet, close together.'] };
        if (id === 'shown') return { word: 'shown', lines: ['There it is. Hold it up. Do you feel that? It is warm.', 'My grandmother called this a piece of the Winterlight. I thought it was only a story.', 'It will not wake the tree alone. Five glass baubles fell when the lights failed. The tree wants them back.', 'Look where things roll, drift and get left behind. I wrote what people told me in your journal.'] };
        if (id === 'baubles') { const b = BAUBLES.find(i => !has(save, 'bauble' + i.id)); return { lines: [`${count(save, 'bauble')} so far. ${b.clue}`] }; }
        if (id === 'lit') return { lines: ['That is all of them. Go on, hang it. I would like to see your face when it works.'] };
        return { lines: ['Forty winters, and I have never seen it catch like that.', 'It is not whole, though. Do you see the bare point at the top? There was a star.', 'It came down over Frostpine. When the forest path clears, somebody should go and look.'] };
    }
    if (who === 'oskar' && !has(save, 'oskar')) return { word: 'oskar', lines: ['Welcome, welcome! Forgive the flour. Forgive all of it.', 'People stopped coming out when the lights went. I bake for thirty and eat for six.'] };
    if (who === 'nell' && !has(save, 'nell')) return { word: 'nell', lines: ['Are you a snowball? You are a snowball. That is the best thing I have ever seen.', 'I put three cups on the fence by the toy shop. Nobody can hit all of them. Press F to throw.'] };
    if (who === 'ansgar' && !has(save, 'ansgar')) return { word: 'ansgar', lines: ['The lamps? They still work. It is my hands that do not.', 'Just stand close and lift the little door. They know what to do.'] };
    if (who === 'ansgar' && count(save, 'lamp') >= LAMPS.length - 1) return { lines: ['All ten. I counted twice. Thank you.'] };
    const lines = SMALL[who];
    return { lines: [lines[save.log.length % lines.length]] };
}
