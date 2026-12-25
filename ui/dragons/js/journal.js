// The journal's words, worked out from what has been saved. Nothing extra to keep in step.
import { STAGES, stageOf, RIDE_STAGE } from './sim.js';
import { STONES } from './powers.js';

const count = bits => [0, 1, 2].filter(k => bits & (1 << k)).length;

export function journal(save, name) {
    const trusted = save.met && stageOf(save.trust) >= RIDE_STAGE;
    const abilities = [
        { name: 'Wing gust (H)', has: trusted, text: trusted ? 'Scatters leaves and answers blue wisps.' : `Kindle will learn it at "${STAGES[RIDE_STAGE].name}".` },
        { name: 'Flame (G)', has: save.elder, text: save.elder ? 'Lights cold lanterns and answers orange wisps.' : 'Somebody very old in Emberfall keeps this one.' },
    ];
    const entry = (title, done, text, hint) => ({ name: title, done, text: done ? text : hint });
    const entries = [
        entry(`Meeting ${name}`, save.met, 'A young Emberwing, shy behind the old tree.', 'Something is hiding in the glade.'),
        entry('The egg', save.egg === 'hatched', `It hatched. ${save.baby} lives in the glade.`, 'The old ruin may be keeping something.'),
        entry('Emberfall', save.visited, 'A land of black stone past the great ring.', 'A great ring hangs past the old tree.'),
        entry('The Elder', save.elder, 'Awake again, beside its three fires.', 'Ashka, the keeper, knows about cold braziers.'),
        entry('Sky embers', save.embers >= 8, 'A whole sky of embers, gathered.', `${Math.min(8, save.embers)} of 8 gathered on the wing.`),
        ...STONES.map((words, i) => entry(`Old stone ${i + 1}`, !!(save.leaves & (1 << i)), `"${words}"`, 'Sleeping under a drift of leaves.')),
        entry('Glade lanterns', count(save.lanterns) === 3, 'All three burn warm.', `${count(save.lanterns)} of 3 lit.`),
        entry('Frostfang', save.frosted, 'Snow, a still lake and lights in the sky.', 'A blue ring hangs west of the glade.'),
        entry('Rime the Frostscale', save.rime, save.rimeHome ? 'Lives by the cold pool in the Sanctuary.' : 'Awake again. It may follow you home.', 'Something long-necked sleeps in the ice.'),
        entry('The Verdant Wildlands', save.wilded, 'Great trees, a clear pool and glowing caps.', 'A gold ring hangs east of the glade.'),
        entry('Fern the Verdant', save.fern, save.fernHome ? 'Lives on its bed of moss in the Sanctuary.' : 'Awake again. It may follow you home.', 'Someone big sleeps under the roots.'),
        entry('Stormreach', save.stormed, 'Bare rock, rain and far lightning above the clouds.', 'A violet ring hangs south of the glade.'),
        entry('Volt the Stormcrest', save.volt, save.voltHome ? 'Lives on a warm slab of rock in the Sanctuary.' : 'Awake and restless. It may follow you home.', 'Someone quick sleeps until the beacons sing.'),
        entry('The sanctuary', save.homed, `${save.decor.filter(Boolean).length} of 6 circles furnished.`, 'A stone arch stands near where you first stepped out.'),
        entry('The wisp dance', save.dances > 0, 'The wisps remember you.', 'A ring of small stones waits north-west of the old tree. Only if you like.'),
    ];
    return { abilities, entries };
}
