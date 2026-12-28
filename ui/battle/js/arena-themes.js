// The places to fight. Each has its own sky, light, colour grade and painted surfaces; all share one layout,
// so a place never changes the rules. Everything is painted in code.
import { ARENA } from './data.js';
import { paintSurface, toSurface, painted, fbm, noise, cells, random, rgb, blend } from './textures.js';

const PI = Math.PI, TAU = PI * 2;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

// --- floors ---------------------------------------------------------------------------------------------------
// Flagstones laid in rings round the middle: how far a point is from a joint, and a number for its stone
function flags(u, v) {
    const x = (u - 0.5) * 2 * ARENA.radius, z = (v - 0.5) * 2 * ARENA.radius;
    const wob = (fbm(u * 24, v * 24, 24, 3) - 0.5) * 0.22, r = Math.hypot(x, z) + wob, a = Math.atan2(z, x) / TAU + 0.5;
    const ring = Math.floor(r / 1.85), inRing = r / 1.85 - ring;
    const count = ring === 0 ? 1 : ring * 6 + 2, turn = a * count + ring * 0.37 + wob * 0.6, seg = Math.floor(turn) % count, inSeg = turn - Math.floor(turn);
    const across = Math.min(inRing, 1 - inRing) * 1.85, along = ring === 0 ? 9 : Math.min(inSeg, 1 - inSeg) * TAU * Math.max(0.4, r) / count;
    return { x, z, r, a, ring, joint: Math.min(across, along), id: noise(ring * 7.31 + seg * 3.77 + 0.5, ring * 1.93 + seg * 5.11 + 0.5) };
}
// The middle sign: two rings and eight rays, as a distance in metres
function emblem(f, rays = 8) {
    const spoke = Math.abs(((f.a * rays) % 1) - 0.5) * TAU * f.r / rays;
    return Math.min(Math.abs(f.r - 1.35), Math.abs(f.r - 4.15), f.r > 1.5 && f.r < 2.6 ? Math.abs(spoke - TAU * f.r / rays / 2) : 9);
}

function stoneFloor(p) {
    return (u, v) => {
        const f = flags(u, v), big = fbm(u * 9, v * 9, 9), fine = fbm(u * 70, v * 70, 70, 3), crack = cells(u * 16 + big * 1.6, v * 16 + big * 1.6, 16);
        const groove = 1 - clamp01((f.joint - 0.025) / 0.055), split = (1 - clamp01(crack.edge * 16)) * clamp01((fbm(u * 5, v * 5, 5, 2) - 0.48) * 6);
        const sign = 1 - clamp01((emblem(f) - 0.05) / 0.05), edge = clamp01((f.r - ARENA.radius + 1.1) * 3);
        let c = blend(p.stoneA, p.stoneB, f.id * 1.3 - 0.15);
        c = blend(c, p.stain, clamp01((big - 0.42) * 2.4));
        const grain = 0.84 + fine * 0.32 + (crack.id - 0.5) * 0.06;
        c = [c[0] * grain, c[1] * grain, c[2] * grain];
        c = blend(c, p.joint, Math.max(groove * 0.85, split * 0.7));
        c = blend(c, p.inlay, sign * 0.85);
        c = blend(c, p.trim, edge * 0.55);
        let h = (1 - groove) * 0.55 + f.id * 0.16 + fine * 0.18 + big * 0.2 - split * 0.35 + sign * 0.1, glow = null;
        if (p.patch) {  // moss or snow lying in the hollows and drifting in from the edge
            const lie = fbm(u * 13 + 3, v * 13 + 7, 13, 4) + clamp01((f.r - 7) / 8) * 0.22 + groove * 0.16 - 0.63, on = clamp01(lie * 9);
            if (on > 0) { const tuft = fbm(u * 120, v * 120, 120, 2); c = blend(c, blend(p.patch, p.patch2, tuft * 1.8 - 0.4), on); h += on * (0.14 + tuft * 0.3); }
        }
        if (p.light) {
            const lit = Math.max(sign * (p.signGlow || 0), split * clamp01((f.r - 6.5) / 4) * (p.splitGlow || 0), groove * (p.jointGlow || 0) * clamp01((fbm(u * 7, v * 7, 7, 2) - 0.5) * 7));
            glow = [p.light[0] * lit, p.light[1] * lit, p.light[2] * lit];
        }
        return { c, h, glow };
    };
}
function rockPaint(a, b, vein) {
    return (u, v) => {
        const big = fbm(u * 5, v * 9, 5), fine = fbm(u * 40, v * 40, 40, 3), k = cells(u * 7 + big, v * 11 + big, 7), band = Math.abs(noise(u * 3, v * 14 + big * 3, 3) - 0.5);
        let c = blend(a, b, big * 1.8 - 0.4 + (k.id - 0.5) * 0.5);
        const grain = 0.82 + fine * 0.36;
        c = [c[0] * grain, c[1] * grain, c[2] * grain];
        const seam = 1 - clamp01(k.edge * 9);
        c = blend(c, [20, 14, 20], seam * 0.3);
        return { c, h: big * 0.6 + fine * 0.3 + Math.min(1, k.near * 1.3) * 0.5 - seam * 0.25 - (band < 0.04 ? 0.2 : 0), glow: vein ? vein.map(x => x * seam * clamp01((big - 0.52) * 7)) : null };
    };
}
function woodPaint(tone) {
    return (u, v) => {
        const plank = Math.floor(v * 4), grain = fbm(u * 3 + plank * 5, v * 60, 64, 3), edge = Math.min(u, 1 - u, v, 1 - v), gap = Math.min(v * 4 % 1, 1 - v * 4 % 1);
        const frame = edge < 0.09, shade = (frame ? 0.72 : 0.9 + (plank % 2) * 0.12) * (0.75 + grain * 0.5);
        const nail = Math.hypot(Math.min(u, 1 - u) - 0.045, Math.min(v, 1 - v) - 0.045) < 0.018;
        const c = nail ? [70, 66, 70] : [tone[0] * shade, tone[1] * shade, tone[2] * shade];
        return { c: gap < 0.035 && !frame ? c.map(x => x * 0.45) : c, h: (frame ? 0.7 : 0.35) + grain * 0.2 - (gap < 0.035 && !frame ? 0.3 : 0) + (nail ? 0.3 : 0) };
    };
}

// --- skies: a dome painted as a whole, u round the horizon and v from the top down ------------------------------
function sky(stops, extra) {
    return painted(1024, 512, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h);
        stops.forEach(([at, c]) => g.addColorStop(at, c));
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        if (extra) extra(x, w, h);
    });
}
function clouds(x, w, h, { from, to, colour, amount, stretch = 3, seed = 0 }) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const cx = c.getContext('2d'), img = cx.createImageData(256, 128), tone = rgb(colour);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 256; i++) {
        const v = j / 128, band = clamp01((v - from) * 9) * clamp01((to - v) * 9);
        const n = fbm(i / 256 * 8 + seed, v * 8 * stretch + seed, 8, 5), k = (j * 256 + i) * 4;
        img.data[k] = tone[0]; img.data[k + 1] = tone[1]; img.data[k + 2] = tone[2]; img.data[k + 3] = clamp01((n - 0.5) * 4) * band * amount * 255;
    }
    cx.putImageData(img, 0, 0);
    x.drawImage(c, 0, 0, w, h);
}
function stars(x, w, h, count, to, seed = 3) {
    const r = random(seed);
    for (let i = 0; i < count; i++) {
        const s = r() < 0.04 ? 2.2 : 0.5 + r() * 0.9;
        x.fillStyle = `rgba(${220 + r() * 35 | 0},${225 + r() * 30 | 0},255,${0.35 + r() * 0.65})`;
        x.beginPath(); x.arc(r() * w, r() * h * to, s, 0, TAU); x.fill();
    }
}
function orb(x, cx, cy, r, core, halo) {
    const g = x.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 5);
    g.addColorStop(0, halo); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(cx - r * 5, cy - r * 5, r * 10, r * 10);
    x.fillStyle = core; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
}
// A soft curtain of light
function curtain(x, w, y, tall, colour, seed, wave = 40) {
    for (let i = 0; i < w; i += 2) {
        const t = i / w * TAU, top = y + Math.sin(t * 3 + seed) * wave + Math.sin(t * 7 + seed * 2) * wave * 0.4, strength = 0.25 + 0.75 * noise(i / 46 + seed * 9, seed, 64);
        const g = x.createLinearGradient(0, top - tall, 0, top + 16);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.8, `rgba(${colour},${0.5 * strength})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(i, top - tall, 2, tall + 16);  // edge to edge: any overlap shows as stripes
    }
}

export const THEMES = {
    ember: {
        name: 'Ember Colosseum', hazard: 'lava', splash: 0xFF7A20,
        fog: [0x8A3A50, 34, 118], hemi: [0xC0A8F8, 0xC0481E, 0.6], sun: [0xFFD9A8, 0.95, [-9, 16, 11]], rim: [0xFF6A38, 0.7, [6, 4, -12]],
        grade: { filter: 'saturate(1.12) contrast(1.08)', edge: 'rgba(40,6,30,.55)', wash: 'rgba(255,120,40,.07)' },
        floor: { stoneA: rgb(0x9C7E80), stoneB: rgb(0x7A5A66), stain: rgb(0x6A3E48), joint: rgb(0x24121C), inlay: rgb(0xD89A50), trim: rgb(0x4A2630), light: rgb(0xFF6A10), signGlow: 0.18, splitGlow: 1 },
        rock: [rgb(0x7A5260), rgb(0x3C2634), [255, 100, 20]], wood: rgb(0xC08050), ledge: 0xC8A8C4, trim: 0xFFC27A, trimGlow: 0x8A3A08,
        below: 'lava', backdrop: 'volcano', lamp: 'fire', particles: { colour: 0xFF9A3A, count: 260, size: 0.16, rise: 1.3, drift: 0.5 },
        sky: () => sky([[0, '#140C30'], [0.4, '#48205A'], [0.66, '#B8435A'], [0.8, '#F08A52'], [0.9, '#FFC478'], [1, '#5A1A1A']], (x, w, h) => {
            stars(x, w, h, 260, 0.35);
            orb(x, w * 0.71, h * 0.66, 26, '#FFF0C8', 'rgba(255,170,80,.5)');
            clouds(x, w, h, { from: 0.45, to: 0.85, colour: 0x3A1440, amount: 0.8, stretch: 4, seed: 2 });
            clouds(x, w, h, { from: 0.6, to: 0.86, colour: 0xFFA060, amount: 0.55, stretch: 5, seed: 7 });
        }),
    },
    ruins: {
        name: 'Mossgate Ruins', hazard: 'deep water', splash: 0x8AE8E0,
        fog: [0x7FB4A8, 30, 105], hemi: [0xC8F0E8, 0x4A5A28, 0.7], sun: [0xFFF0C0, 0.95, [-7, 17, 9]], rim: [0x8AE8C8, 0.4, [7, 5, -11]],
        grade: { filter: 'saturate(1.14) contrast(1.06)', edge: 'rgba(6,30,24,.5)', wash: 'rgba(230,255,150,.06)' },
        floor: { stoneA: rgb(0xB6AE8C), stoneB: rgb(0x8E8A70), stain: rgb(0x6E6A4A), joint: rgb(0x343422), inlay: rgb(0x5CB8A4), trim: rgb(0x58563C), patch: rgb(0x3F6B24), patch2: rgb(0x86AE3C), light: rgb(0x40E8C0), signGlow: 0.45 },
        rock: [rgb(0x8E8C74), rgb(0x4A5238), null], wood: rgb(0xA87A48), ledge: 0xD8DCBC, trim: 0xD8C87A, trimGlow: 0x3A3408,
        below: 'water', backdrop: 'jungle', lamp: 'crystal', crystal: 0x58F0C8, particles: { colour: 0xE0FF80, count: 150, size: 0.14, rise: 0.15, drift: 0.9 },
        sky: () => sky([[0, '#2E6E94'], [0.45, '#6FB8C0'], [0.72, '#CDECC8'], [0.86, '#FFF4C8'], [1, '#2A5048']], (x, w, h) => {
            orb(x, w * 0.3, h * 0.4, 30, '#FFFEF0', 'rgba(255,240,180,.55)');
            clouds(x, w, h, { from: 0.18, to: 0.75, colour: 0xFFFFFF, amount: 0.85, stretch: 2.5, seed: 11 });
            clouds(x, w, h, { from: 0.6, to: 0.88, colour: 0xEAF6D8, amount: 0.7, stretch: 4, seed: 4 });
        }),
    },
    frost: {
        name: 'Frostpeak Summit', hazard: 'a long, cold drop', splash: 0xDDF4FF,
        fog: [0x2C4470, 32, 112], hemi: [0x9CC8FF, 0x3A3468, 0.72], sun: [0xCFE4FF, 0.85, [8, 15, 10]], rim: [0x50F0C0, 0.55, [-8, 5, -11]],
        grade: { filter: 'saturate(1.08) contrast(1.07)', edge: 'rgba(4,10,36,.55)', wash: 'rgba(120,180,255,.08)' },
        floor: { stoneA: rgb(0x8FA8C8), stoneB: rgb(0x627AA0), stain: rgb(0x4A6490), joint: rgb(0x1C2A48), inlay: rgb(0x9AF0FF), trim: rgb(0x2E466E), patch: rgb(0xD6E4F4), patch2: rgb(0xF8FCFF), light: rgb(0x50C8FF), signGlow: 0.55 },
        rock: [rgb(0x6A7CA0), rgb(0x2E3A5C), null], wood: rgb(0x8A7468), ledge: 0xD4ECFF, trim: 0xD8F0FF, trimGlow: 0x103858,
        below: 'clouds', backdrop: 'peaks', lamp: 'crystal', crystal: 0x7AD8FF, particles: { colour: 0xFFFFFF, count: 420, size: 0.11, rise: -1.1, drift: 0.8 },
        sky: () => sky([[0, '#040820'], [0.45, '#0E1E4A'], [0.72, '#2A4E80'], [0.86, '#6A88B8'], [1, '#141C38']], (x, w, h) => {
            stars(x, w, h, 900, 0.7, 8);
            x.globalCompositeOperation = 'lighter';
            curtain(x, w, h * 0.46, 150, '60,255,170', 1.3);
            curtain(x, w, h * 0.38, 110, '90,170,255', 4.1, 55);
            curtain(x, w, h * 0.56, 80, '190,100,255', 2.2, 25);
            x.globalCompositeOperation = 'source-over';
            orb(x, w * 0.18, h * 0.26, 22, '#F4F8FF', 'rgba(160,200,255,.35)');
        }),
    },
    void: {
        name: 'Astral Sanctum', hazard: 'the void', splash: 0xB070FF,
        fog: [0x170C34, 34, 120], hemi: [0x9A7CFF, 0x122A40, 0.66], sun: [0xD8C8FF, 0.8, [-6, 17, 8]], rim: [0x38E8D8, 0.75, [8, 4, -10]],
        grade: { filter: 'saturate(1.15) contrast(1.1)', edge: 'rgba(8,0,26,.6)', wash: 'rgba(130,80,255,.08)' },
        floor: { stoneA: rgb(0x453A66), stoneB: rgb(0x2C2648), stain: rgb(0x1E1C3C), joint: rgb(0x0A0818), inlay: rgb(0x8AF0E8), trim: rgb(0x171230), light: rgb(0x50E0FF), signGlow: 0.95, jointGlow: 0.8 },
        rock: [rgb(0x3A2E5A), rgb(0x141028), [130, 70, 255]], wood: rgb(0x6A4E86), ledge: 0x9C90D8, trim: 0x8AF0E8, trimGlow: 0x1C7A78,
        below: 'void', backdrop: 'shards', lamp: 'crystal', crystal: 0xB882FF, particles: { colour: 0xB8A0FF, count: 320, size: 0.13, rise: 0.4, drift: 0.35 },
        sky: () => sky([[0, '#03010C'], [0.5, '#0C0628'], [0.8, '#1C0E48'], [1, '#05020F']], (x, w, h) => {
            x.globalCompositeOperation = 'lighter';
            clouds(x, w, h, { from: 0.1, to: 0.9, colour: 0x6A28B0, amount: 0.75, stretch: 2, seed: 5 });
            clouds(x, w, h, { from: 0.3, to: 0.95, colour: 0x108A98, amount: 0.55, stretch: 3, seed: 19 });
            clouds(x, w, h, { from: 0.45, to: 0.75, colour: 0xD04A90, amount: 0.3, stretch: 4, seed: 29 });
            x.globalCompositeOperation = 'source-over';
            stars(x, w, h, 1500, 1, 21);
            orb(x, w * 0.74, h * 0.34, 44, '#0A0418', 'rgba(150,100,255,.6)');
        }),
    },
};

// Where the Gate Warden stands: a moonlit court above the clouds. Only boss fights come here
THEMES.gate = {
    name: 'The Old Gate', boss: true, hazard: 'a long drop', splash: 0x9CFFE9,
    fog: [0x24344A, 34, 112], hemi: [0xA8C4E0, 0x2A3040, 0.72], sun: [0xD6E6FF, 0.9, [7, 16, 11]], rim: [0x49C6B4, 0.65, [-7, 5, -11]],
    grade: { filter: 'saturate(1.06) contrast(1.1)', edge: 'rgba(2,8,20,.6)', wash: 'rgba(90,200,190,.06)' },
    floor: { stoneA: rgb(0x767E8C), stoneB: rgb(0x565E6E), stain: rgb(0x3C4858), joint: rgb(0x151A24), inlay: rgb(0x6FD8C6), trim: rgb(0x2A3442), light: rgb(0x49C6B4), signGlow: 0.3 },
    rock: [rgb(0x5A6474), rgb(0x2A303E), null], wood: rgb(0x6A5448), ledge: 0xB8C4D4, trim: 0x6E7688, trimGlow: 0x06080C,
    below: 'clouds', backdrop: 'peaks', lamp: 'crystal', crystal: 0x6AF5DC, particles: { colour: 0xBFEFE4, count: 160, size: 0.11, rise: 0.25, drift: 0.6 },
    sky: () => sky([[0, '#05070F'], [0.45, '#101A2E'], [0.72, '#27405A'], [0.86, '#7A96A8'], [1, '#10141E']], (x, w, h) => {
        stars(x, w, h, 500, 0.55, 31);
        orb(x, w * 0.5, h * 0.42, 42, '#EAF6FF', 'rgba(130,220,210,.4)');
        clouds(x, w, h, { from: 0.55, to: 0.86, colour: 0x8AA8C0, amount: 0.6, stretch: 4, seed: 37 });
    }),
};

// The Colossus's court: a high dusk, warm rock
THEMES.titan = {
    ...THEMES.gate, name: 'The Sleeping Mountain', splash: 0xFFC27A,
    fog: [0x4A3448, 38, 120], hemi: [0xFFD0B0, 0x3A2C40, 0.7], sun: [0xFFD8A8, 1.0, [9, 15, 12]], rim: [0xFF9A50, 0.6, [-8, 6, -10]],
    grade: { filter: 'saturate(1.08) contrast(1.1)', edge: 'rgba(24,6,18,.55)', wash: 'rgba(255,150,80,.06)' },
    floor: { stoneA: rgb(0x8A7A74), stoneB: rgb(0x675A5C), stain: rgb(0x4C3C44), joint: rgb(0x1E141A), inlay: rgb(0x9C867C), trim: rgb(0x3E2E34), light: rgb(0x8A5A48), signGlow: 0.08 },
    rock: [rgb(0x7A6468), rgb(0x362830), null], trim: 0x8A7468, trimGlow: 0x0C0604,
    backdrop: 'volcano', crystal: 0xFFB060, particles: { colour: 0xFFC890, count: 150, size: 0.11, rise: 0.3, drift: 0.7 },
    sky: () => sky([[0, '#170E28'], [0.45, '#3A2448'], [0.7, '#8A4A5A'], [0.85, '#E8986A'], [1, '#1E1018']], (x, w, h) => {
        stars(x, w, h, 260, 0.4, 47);
        orb(x, w * 0.62, h * 0.7, 30, '#FFE8C0', 'rgba(255,160,90,.45)');
        clouds(x, w, h, { from: 0.5, to: 0.86, colour: 0xC06858, amount: 0.65, stretch: 4, seed: 41 });
    }),
};

// The Serpent's lagoon: night water under a green moon
THEMES.lagoon = {
    ...THEMES.ruins, boss: true, name: 'The Deep Lagoon', splash: 0x9FFFF0,
    fog: [0x0E2A36, 34, 110], hemi: [0xA8E0E8, 0x10242C, 0.75], sun: [0xD8FFF0, 0.95, [-8, 16, 10]], rim: [0x40E0C0, 0.6, [8, 6, -10]],
    grade: { filter: 'saturate(1.08) contrast(1.1)', edge: 'rgba(2,14,22,.6)', wash: 'rgba(40,200,190,.06)' },
    sky: () => sky([[0, '#050C1C'], [0.45, '#0C2A40'], [0.72, '#14505A'], [0.86, '#4AA89A'], [1, '#08181C']], (x, w, h) => {
        stars(x, w, h, 300, 0.42, 63);
        orb(x, w * 0.34, h * 0.56, 26, '#E8FFF0', 'rgba(120,255,200,.4)');
        clouds(x, w, h, { from: 0.45, to: 0.85, colour: 0x2E6A70, amount: 0.6, stretch: 4, seed: 23 });
    }),
};

// --- the painted surfaces of a place: made once, then kept -----------------------------------------------------
// What has to be painted, as [size, painter, options]
export function recipes(id) {
    const t = THEMES[id];
    return {
        floor: [768, stoneFloor(t.floor), { depth: 4, glows: true }],
        rock: [256, rockPaint(t.rock[0], t.rock[1], t.rock[2]), { depth: 5, glows: !!t.rock[2], repeat: 2 }],
        wood: [256, woodPaint(t.wood), { depth: 4 }],
    };
}
const made = {}, raw = {}, waiting = {};
let painter = null;
// Has the place painted on another thread, so the screen never freezes for it. Resolves when surfaces(id) is cheap
export function prepare(id) {
    if (made[id] || raw[id]) return Promise.resolve();
    if (waiting[id]) return waiting[id].promise;
    const wait = waiting[id] = {};
    wait.promise = new Promise(done => { wait.done = done; });
    try {
        if (painter === null) {  // false once it has failed: not tried again
            painter = new Worker(new URL('./arena-painter.js', import.meta.url), { type: 'module' });
            painter.onmessage = ({ data }) => { raw[data.id] = data.pixels; waiting[data.id].done(); };
            // No background thread here: surfaces() paints on this one instead, as before
            painter.onerror = () => { painter = false; for (const w of Object.values(waiting)) w.done(); };
        }
        if (painter) painter.postMessage(id);
        else wait.done();
    } catch (error) { painter = false; wait.done(); }
    return wait.promise;
}
export function surfaces(id) {
    if (made[id]) return made[id];
    const out = {};
    for (const [name, [size, paint, options]] of Object.entries(recipes(id))) out[name] = toSurface(raw[id] ? raw[id][name] : paintSurface(size, paint, options), options.repeat);
    delete raw[id];
    out.sky = THEMES[id].sky();
    return (made[id] = out);
}
