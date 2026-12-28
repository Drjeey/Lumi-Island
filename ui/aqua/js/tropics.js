// Tropical Paradise as data: where its huts, lanterns and fishing places are, how fishing goes, and the paths of its
// dolphins and hermit crabs. The ground itself is in world.js. No browser needed.
import { floorAt, ISLES, LANDING, POOL, HILL, RINGED } from './world.js';

const spot = (x, z, up = 0) => ({ x, z, y: floorAt(x, z) + up });
export const PLAZA_ = spot(27, -88);  // the middle of the village
export const HUTS = [[19.6, -91.2, 1.75], [31.8, -94, 1.9], [35.6, -88.4, 1.65]].map(([x, z, r]) => ({ ...spot(x, z), r, h: 2.5, turn: Math.atan2(27 - x, -88 - z) }));
export const POLES = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 + 0.3; return { ...spot(27 + Math.sin(a) * 5, -88 + Math.cos(a) * 4.7), h: 3.1 }; });
export const CANOE = { ...spot(38.4, -81.6), turn: 0.9 }, BENCH = { ...spot(27, -88), r: 0.8 };
// Upright round things that stop you: x, z, y, r, h
export const POSTS = [...HUTS, ...POLES.map(p => ({ ...p, r: 0.12 })), { ...BENCH, h: 0.8 }, { ...CANOE, r: 0.9, h: 1 }];

// --- the waterfall: three stones have rolled into its brook. Each one moved lets more water through -------------------
export const FALLS = { x: HILL.x, z: -103.1, w: 4.6, top: 8.5 };
export const STONES = [[-20.2, -106.2, 1], [-19.8, -108.8, -1], [-20.1, -111.3, 1]].map(([x, z, side]) => ({ ...spot(x, z), r: 0.72, to: { x: x + side * 2.3, z: z - 0.3, y: floorAt(x + side * 2.3, z - 0.3) } }));
export const stoneNear = (x, y, z, facts) => STONES.findIndex((p, i) => !facts.has('stone:' + i) && Math.hypot(p.x - x, p.z - z) < 2.3 && Math.abs(p.y - y) < 2);

// --- six paper lanterns the wind took ----------------------------------------------------------------------------------
export const LANTERNS = [spot(6, -57.4, 1.1), { x: 5, y: 0.35, z: -97, floats: true }, spot(-53.4, -86, 1.1), spot(-14.2, -106.6, 1.1), { x: 44, y: 0.35, z: -83, floats: true }, spot(57.4, -102.6, 1.1)];

// --- fishing -----------------------------------------------------------------------------------------------------------
// A ribbon on a string and no hook: the fish hold on because it is fun, say hello, and go home. Nothing can be lost.
const place = (id, name, x, z, tx, tz, y) => ({ id, name, x, z, y: y ?? floorAt(x, z), turn: Math.atan2(tx - x, tz - z), to: { x: tx, z: tz } });
export const FISHING = [
    { ...place('dock', 'the end of the dock', LANDING.x, LANDING.z1 + 0.9 - 1.8, 21.6, -67.4, LANDING.y), fish: ['ribbon', 'button', 'moon'] },
    { ...place('bar', 'the sandbar', 4.6, -84.4, 6.6, -90), fish: ['lemon', 'button', 'peach'] },
    { ...place('pool', 'the pool under the falls', -18.6, -89.6, -19.4, -95.4), fish: ['fern', 'drop', 'peach'] },
    { ...place('ring', 'the hidden lagoon', 54.8, -103, 50, -99.6), fish: ['star', 'opal', 'moon'] },
];
export const CATCH = {
    ribbon: { name: 'Ribbon mullet', color: 0x7FB8FF, tip: 0xFFE27A, size: 0.62, text: 'Swims under the dock all day, reading the names of the boats.' },
    button: { name: 'Button bream', color: 0xFF9F6A, tip: 0xFFF1D6, size: 0.5, text: 'Perfectly round from the front. It is rather proud of that.' },
    moon: { name: 'Moon perch', color: 0xE4E9FF, tip: 0x9A8CFF, size: 0.7, text: 'Pale by day. It says it is saving the shine for later.' },
    lemon: { name: 'Lemon dart', color: 0xFFE14D, tip: 0xFFFFFF, size: 0.42, text: 'Always the first to arrive and the first to leave.' },
    peach: { name: 'Peach wrasse', color: 0xFFAE9A, tip: 0xFF6F91, size: 0.55, text: 'Blushes when you look at it. Look at it anyway, it likes that.' },
    fern: { name: 'Fern perch', color: 0x6FCB7A, tip: 0xD9F7A0, size: 0.52, text: 'Came up the channel once to see the waterfall and forgot to go home.' },
    drop: { name: 'Raindrop minnow', color: 0x8FE8F2, tip: 0xFFFFFF, size: 0.34, text: 'Thinks the falls are weather.' },
    star: { name: 'Starlit snapper', color: 0xFF5F7F, tip: 0xFFD24D, size: 0.74, text: 'Lives inside the ring of rocks. It has heard there is an outside.' },
    opal: { name: 'Old Opal', color: 0xBFA8F2, tip: 0x7FF0DC, size: 1.05, text: 'The oldest fish in the islands. It holds on to the ribbon just to rest its fins.' },
};
export const fishingNear = (x, y, z) => FISHING.findIndex(p => Math.hypot(p.x - x, p.z - z) < 1.7 && Math.abs(p.y - y) < 1.4);

// met(id): has this fish been met. quick(): do they come sooner. random: 0 to 1
export function createFishing(met, quick = () => false, random = Math.random) {
    const f = { at: -1, state: 'off', t: 0, wait: 0, nibbles: 0, dip: 0, fish: '', turn: 0 };
    const between = (a, b) => a + (b - a) * random();
    const next = () => { f.state = 'wait'; f.t = 0; f.wait = between(1.8, 3.8) * (quick() ? 0.5 : 1); };
    f.start = i => { f.at = i; f.state = 'cast'; f.t = 0; f.nibbles = random() < 0.5 ? 1 : 2; };
    f.stop = () => { f.at = -1; f.state = 'off'; f.dip = 0; f.fish = ''; };
    // Someone you have not met comes first
    const who = () => { const list = FISHING[f.at].fish; return list.find(id => !met(id)) || list[f.turn++ % list.length]; };
    // Returns what happens this moment: '', 'float', 'nibble', 'bite', 'away' or 'home'
    f.step = dt => {
        f.t += dt; f.dip += ((f.state === 'bite' ? 1 : f.state === 'nibble' ? 0.35 : 0) - f.dip) * Math.min(1, dt * 14);
        if (f.state === 'cast' && f.t > 0.7) { next(); return 'float'; }
        if (f.state === 'wait' && f.t > f.wait) { f.t = 0; if (f.nibbles-- > 0) { f.state = 'nibble'; return 'nibble'; } f.state = 'bite'; f.fish = who(); return 'bite'; }
        if (f.state === 'nibble' && f.t > 0.4) next();
        if (f.state === 'bite' && f.t > 2.2) { f.nibbles = 1; f.fish = ''; next(); return 'away'; }  // too late is only a little longer
        if (f.state === 'up' && f.t > 2.6) { f.fish = ''; f.state = 'cast'; f.t = 0; f.nibbles = random() < 0.5 ? 1 : 2; return 'home'; }
        return '';
    };
    // Pull: the fish that came up, or '' when it was too early. That costs nothing
    f.pull = () => { if (f.state !== 'bite') return ''; f.state = 'up'; f.t = 0; f.dip = 0; return f.fish; };
    return f;
}

// --- creatures, on paths that only depend on the time ------------------------------------------------------------------
// Dolphins go round the open water east of the village, and leap one after the other
export const DOLPHINS = 3, ROUND = { x: 51, z: -77, r: 7.5 };
export function dolphinAt(i, t, out) {
    const a = -t * 0.42 + i * 0.5, r = ROUND.r + (i - 1) * 1.1, hop = (t * 0.42 / (Math.PI * 2) * 5 + i * 0.22) % 1, up = hop < 0.3 ? Math.sin(hop / 0.3 * Math.PI) : 0;
    out.x = ROUND.x + Math.cos(a) * r; out.z = ROUND.z + Math.sin(a) * r; out.yaw = Math.atan2(Math.sin(a), -Math.cos(a));
    out.y = hop < 0.3 ? -0.9 + up * 2.7 : -0.9 - Math.sin((hop - 0.3) / 0.7 * Math.PI) * 1.3; out.pitch = hop < 0.3 ? Math.cos(hop / 0.3 * Math.PI) * 0.95 : -Math.cos((hop - 0.3) / 0.7 * Math.PI) * 0.4; out.air = out.y > 0; out.beat = t * 5 + i;
    return out;
}
// Hermit crabs trot along the beaches, stop to think, and trot back
export const HERMITS = [[-30, -84.4, 1.4, 3], [-14, -86.4, 1.4, 2.4], [20, -82, 0.9, 2], [33, -80, 1.9, 2.2], [-52, -87.8, 1.2, 1.8], [7, -110, 1.6, 1.8], [59, -101.4, 0.6, 1.2]].map(([x, z, turn, far]) => ({ x, z, turn, far }));
export function hermitAt(i, t, out) {
    const h = HERMITS[i], u = (t * 0.09 + i * 0.37) % 1, go = u < 0.35 ? u / 0.35 : u < 0.5 ? 1 : u < 0.85 ? 1 - (u - 0.5) / 0.35 : 0, back = u >= 0.5, s = go * go * (3 - 2 * go) * 2 - 1;
    out.x = h.x + Math.sin(h.turn) * h.far * s; out.z = h.z + Math.cos(h.turn) * h.far * s; out.y = floorAt(out.x, out.z); out.yaw = h.turn + (back ? Math.PI : 0); out.walks = u < 0.35 || u >= 0.5 && u < 0.85;
    return out;
}
export const GULLS = 9;
export function gullAt(i, t, out) {
    const a = t * (0.13 + (i % 3) * 0.02) * (i % 2 ? 1 : -1) + i * 2.4, r = 14 + (i * 7) % 22, d = i % 2 ? 1 : -1, cx = [-20, 27, 5][i % 3];
    out.x = cx + Math.cos(a) * r; out.z = -96 + Math.sin(a) * r * 0.75; out.y = 13 + (i * 5) % 8 + Math.sin(t * 0.4 + i) * 1.2; out.yaw = Math.atan2(-Math.sin(a) * d, Math.cos(a) * 0.75 * d); out.flap = Math.sin(t * 0.5 + i * 1.7) > 0.2 ? Math.sin(t * 7 + i) * 0.45 : 0.12; out.bank = d * 0.25;
    return out;
}
export const SPOTS = { falls: { ...POOL, r: 8 }, dive: { x: -20, z: -106, r: 5.5, high: 6 }, landing: { x: 27, z: -86, r: 10 }, bar: { x: ISLES.bar.x, z: ISLES.bar.z, r: 5 }, dot: { x: ISLES.dot.x, z: ISLES.dot.z, r: 5 }, west: { x: ISLES.west.x, z: ISLES.west.z, r: 6 }, ring: { x: RINGED.x, z: RINGED.z, r: 7.4 } };
