// Kindle's two abilities and what they are for: a flame and a wing gust, leaf drifts over old stones,
// cold lanterns, and a wisp dance anyone may skip. Nothing is drawn here, and nothing can be failed.
import { DRIFTS, LANTERNS, WISPS, SEALS, BUDS } from './world.js';

export const DANCE_STEPS = 5;
export const STONES = [
    'The first dragons did not carry riders. They carried friends.',
    'An Emberwing learns to warm things long before it learns anything else.',
    'While the Elder sleeps, three fires keep watch over the dream.',
];
const COOL = 1.1;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const count = bits => [0, 1, 2].filter(k => bits & (1 << k)).length;

export function createPowers({ save, lumi, dragon, name, random, riding, trusted, become, emit, grow }) {
    const dance = { on: false, step: 0, want: 'gust' };
    let cool = 0;
    const close = () => riding() || dist(dragon, lumi) < 9;
    const from = () => (riding() ? dragon : lumi);
    const reach = () => (riding() ? 12 : 9);
    const canBreathe = () => save.elder && close();
    const canGust = () => save.met && trusted() && close();
    const nextWisp = () => { dance.want = save.elder && random() < 0.5 ? 'flame' : 'gust'; };
    // the nearest thing still waiting for this ability, or -1
    function target(list, done) {
        let best = -1, near = reach();
        list.forEach((q, i) => { const d = dist(q, from()); if (!(done & (1 << i)) && d < near) { best = i; near = d; } });
        return best;
    }
    // what each ability can change: where, what it is saved as, and what to say
    const WORK = {
        flame: [
            { list: SEALS, key: 'seals', event: 'seal', hint: 'An ice seal. Press G to melt it.', say: n => (n < 3 ? `The ice sighs and runs to water. ${3 - n} seals left.` : 'The last seal is gone.'), done: () => { save.rime = true; emit('thaw'); } },
            { list: LANTERNS, key: 'lanterns', event: 'lantern', hint: 'A cold lantern. Press G.', say: n => (n < 3 ? `The lantern glows. ${3 - n} still cold.` : 'All three lanterns are lit. The glade feels like home.') },
        ],
        gust: [
            { list: BUDS, key: 'blooms', event: 'bloom', hint: 'A great bud, shut tight. Press H to shake the pollen loose.', say: n => (n < 3 ? `The bud opens wide. ${3 - n} still sleeping.` : 'The whole forest is in flower.'), done: () => { save.fern = true; emit('bloomed'); } },
            { list: DRIFTS, key: 'leaves', event: 'drift', hint: 'A deep drift of leaves. Something is under it. Press H.', say: (n, i) => `Under the leaves, an old stone: "${STONES[i]}"` },
        ],
    };
    const waiting = kind => WORK[kind].map(w => ({ ...w, i: target(w.list, save[w.key]) })).find(w => w.i >= 0);
    function use(kind) {
        if (cool > 0 || !(kind === 'flame' ? canBreathe() : canGust())) return false;
        cool = COOL;
        const work = waiting(kind), dancing = dance.on && dist(WISPS, from()) < reach();
        if (!riding()) {
            const at = dancing ? WISPS : work ? work.list[work.i] : null;
            if (at) dragon.yaw = toward(dragon, at);
            become(kind === 'flame' ? 'breathe' : 'gust', 'excited');
        }
        emit(kind === 'flame' ? 'flame' : 'gust');
        if (dancing) {
            if (dance.want !== kind) emit('say', { text: dance.want === 'flame' ? 'That wisp glows orange. It would like a flame (G).' : 'That wisp glows blue. It would like a wing gust (H).' });
            else if (++dance.step >= DANCE_STEPS) { dance.on = false; save.dances++; emit('danced', { first: save.dances === 1 }); if (save.dances === 1) grow('fly', 10); }
            else { nextWisp(); emit('wisp', { step: dance.step }); }
        } else if (work) {
            save[work.key] |= 1 << work.i;
            emit(work.event, { i: work.i });
            const n = count(save[work.key]);
            emit('say', { text: work.say(n, work.i) });
            if (n === 3) { grow('fly', 8); if (work.done) work.done(); }
        }
        return true;
    }
    return {
        dance, use, canBreathe, canGust,
        // the E key inside the ring of stones
        prompt: () => (!riding() && !dance.on && canGust() && dist(WISPS, lumi) < 3.2 ? 'dance' : ''),
        start() { Object.assign(dance, { on: true, step: 0 }); nextWisp(); emit('say', { text: 'The wisps wake. Answer each colour: blue for a gust, orange for a flame.' }); },
        // a line to show while something is within reach
        hint() {
            if (dance.on) return `Wisp dance ${dance.step + 1} of ${DANCE_STEPS}: ${dance.want === 'flame' ? 'orange, press G.' : 'blue, press H.'}`;
            const near = (canGust() && waiting('gust')) || (canBreathe() && waiting('flame'));
            if (near) return near.hint;
            return '';
        },
        step(dt) {
            cool = Math.max(0, cool - dt);
            if (dance.on && dist(WISPS, from()) > 13) { dance.on = false; emit('say', { text: 'The wisps settle down. They will wait.' }); }
        },
    };
}
