// Sunken Atlantis as data: what stands there, what can be turned, read and pushed, and the creature that guards it.
// Drawn by atlantis.js, solid through physics.js, told by story.js. No browser needed.
import { floorAt, CITY, PLAZA } from './world.js';

const F = CITY.floor, H = CITY.hall, PI = Math.PI;
// Solid boxes: middle, half sizes, turn. tone: marble 0, sandstone 1, dark 2
export const blocks = [], pillars = [], domes = [];
const box = (x, y, z, hx, hy, hz, tone = 0, turn = 0) => { const b = { x, y, z, hx, hy, hz, tone, turn }; blocks.push(b); return b; };
const wall = (x0, z0, x1, z1, y, h, thick = 0.4, tone = 0) => box((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, Math.max(thick, Math.abs(x1 - x0) / 2), h / 2, Math.max(thick, Math.abs(z1 - z0) / 2), tone);
// A column stands from y up by h. A broken one has no top
const pillar = (x, z, h, r = 0.6, whole = true, y = floorAt(x, z)) => pillars.push({ x, y: y - 0.3, z, h: h + 0.3, r, whole });

// --- the gate, and what is left of the columns along the road ---
for (const z of [75.4, 84.6]) box(58.5, F + 3.4, z, 1.15, 4.4, 1.15, 1);
box(58.5, F + 8.5, 80, 1.3, 0.75, 6, 1);
for (const [x, z, h] of [[47, 78.6, 3.4], [47.6, 87.2, 1.6], [53, 77.2, 4.6], [53.6, 86, 3.8]]) pillar(x, z, h, 0.55, h > 4);
for (const [x, z, h] of [[64, 74.8, 5], [64, 85.4, 2]]) pillar(x, z, h, 0.5, h > 4);

// --- the water bridge: it crossed the whole city once. Three of its spans have fallen ---
export const PIERS = [62, 68, 74, 86, 92].map(z => ({ x: 67.2, z }));
export const SPANS = [[62, 68], [68, 74], [86, 92]];
for (const p of PIERS) box(p.x, F + 2.6, p.z, 0.85, 5.6, 0.85, 1);
for (const [a, b] of SPANS) box(67.2, F + 8.7, (a + b) / 2, 1.25, 0.55, (b - a) / 2 + 0.85, 1);
box(64.4, F + 0.4, 90.2, 1.2, 0.5, 1.9, 1, 0.5);  // one of them lies here

// --- the plaza: a giant of stone in the middle, four watchers round it ---
export const GIANT = { x: PLAZA.x, z: PLAZA.z, y: F, r: 1.9, h: 6.4, turn: -PI / 2 };
pillars.push({ x: GIANT.x, y: F - 0.3, z: GIANT.z, h: 1.5, r: 2.5, plain: true }, { x: GIANT.x, y: F + 1.2, z: GIANT.z, h: 5, r: 1.7, hidden: true });

// --- the palace: a hall with a dome, shut by doors that wait for the watchers ---
export const PALACE = { x0: 93, x1: 110, z0: 71.5, z1: 88.5, y: H, h: 7.4 }, DOME = { x: 102, y: H + 8.2, z: 80, r: 6.4, h: 3.9 };
wall(93, 71.5, 110, 71.5, H - 0.5, 7.9); wall(93, 88.5, 110, 88.5, H - 0.5, 7.9); wall(110, 71.5, 110, 88.5, H - 0.5, 7.9);
wall(93, 71.5, 93, 77.4, H - 0.5, 7.9); wall(93, 82.6, 93, 88.5, H - 0.5, 7.9); box(93, H + 6.3, 80, 0.4, 1.1, 2.6);
box(99.9, H + 7.8, 80, 11.6, 0.4, 9.6);
for (const z of [71.8, 75.6, 84.4, 88.2]) pillar(90, z, 7.4, 0.62, true, H);
domes.push(DOME);
box(88.75, H + 9, 80, 0.45, 0.85, 3.4);  // under the pediment
for (let i = 0; i < 4; i++) { const x = 87.85 + i * 0.45, top = 0.35 * (i + 1); box((x + 92.5) / 2, F + top / 2 - 0.3, 80, (92.5 - x) / 2, top / 2 + 0.3, 9.6); }  // steps
export const DOORS = { x: 93, z: 80, y: H, half: [0.3, 2.65, 2.65] };
export const GLOBE = { x: 102, z: 80, y: H };
pillars.push({ x: GLOBE.x, y: H - 0.3, z: GLOBE.z, h: 1.4, r: 1.5, plain: true }, { x: GLOBE.x, y: H + 1.1, z: GLOBE.z, h: 2.8, r: 1.1, hidden: true });

// --- the library, half its roof gone, and the reading room behind a shelf that is a door ---
export const LIBRARY = { x0: 75, x1: 89, z0: 57.6, z1: 66, y: F, h: 6 }, READING = { x: 92.6, z: 62, y: F };
wall(75, 57.6, 96.2, 57.6, F - 0.8, 6.8); wall(75, 57.6, 75, 66, F - 0.8, 6.8); wall(89, 57.6, 89, 60.3, F - 0.8, 6.8); wall(89, 63.7, 89, 66, F - 0.8, 6.8); box(89, F + 5.1, 62, 0.4, 0.9, 1.7);
box(84.5, F + 6.35, 62, 5, 0.35, 5);
for (const x of [76, 79.6, 84.4, 88]) pillar(x, 66, x === 79.6 ? 3.2 : 6, 0.5, x !== 79.6);
wall(89, 66, 96.2, 66, F - 0.8, 6.8); wall(96.2, 57.6, 96.2, 66, F - 0.8, 6.8); box(92.8, F + 6.35, 61.8, 3.8, 0.35, 4.6);
export const SHELF = { x: 89, z: 62, y: F, half: [0.35, 2.1, 1.65] };
export const CASES = [[77.2, 58.4], [80.6, 58.4], [84, 58.4], [87, 58.4], [91.3, 58.4], [94.2, 58.4]].map(([x, z]) => ({ x, z, y: F }));
for (const c of CASES) box(c.x, F + 1.9, c.z, 1.35, 2.1, 0.45, 2);

// --- the open temple, and walls of houses that are only corners now ---
export const TEMPLE = { x: 86, z: 99, y: F };
[[80, 95, 6.4], [84, 95, 6.4], [88, 95, 2.2], [92, 95, 6.4], [80, 103, 1.3], [84, 103.6, 0.8], [88, 103, 6.4], [92, 103, 6.4]].forEach(([x, z, h]) => pillar(x, z, h, 0.6, h > 6));
box(82, F + 6.85, 95, 2.9, 0.45, 0.8); box(90, F + 6.85, 103, 2.9, 0.45, 0.8);
export const FALLEN = [{ x: 87.5, z: 92.6, turn: 1.1, l: 3.6, r: 0.55 }, { x: 75.5, z: 99.5, turn: 0.4, l: 3, r: 0.5 }, { x: 72.4, z: 68.2, turn: 2.2, l: 2.6, r: 0.5 }];
for (const p of FALLEN) box(p.x, floorAt(p.x, p.z) + p.r * 0.7, p.z, p.r * 0.8, p.r * 0.8, p.l / 2, 0, p.turn);
for (const [x, z, sx, sz] of [[98, 100, 1, -1], [63.5, 67.5, 1, 1], [76, 104.5, 1, -1]]) { const y = floorAt(x, z) - 0.8; wall(x, z, x + 5 * sx, z, y, 3.4, 0.35, 1); wall(x, z, x, z + 4 * sz, y, 2.5, 0.35, 1); }

// --- what can be used ---
const spot = (x, z, up = 0) => ({ x, z, y: floorAt(x, z) + up });
// The four watchers, in the order of the shells carved on their feet. Each must look at the palace
export const WATCHERS = [[72, 86.2], [72, 73.8], [84.4, 72.8], [84.4, 87.2]].map(([x, z]) => ({ ...spot(x, z), aim: Math.atan2(GLOBE.x - x, GLOBE.z - z) }));
for (const p of WATCHERS) pillars.push({ x: p.x, y: p.y - 0.3, z: p.z, h: 3, r: 0.75, hidden: true });
// Five pages of stone, and the three tide wheels
export const PAGES = [{ ...spot(62.4, 76.6), turn: -1.2 }, { ...spot(78, 89.4), turn: PI }, { ...spot(90.3, 98.6), turn: -PI / 2 }, { ...spot(69.8, 64.6), turn: 0.5 }, { ...spot(97.4, 87), turn: PI }];
for (const p of PAGES) pillars.push({ x: p.x, y: p.y - 0.3, z: p.z, h: 1.6, r: 0.5, hidden: true });
export const WHEELS = [{ ...spot(84.6, 99.2), turn: 0 }, { ...spot(103, 64), turn: PI }, { ...spot(71, 94.4), turn: PI }];
for (const w of WHEELS) box(w.x, w.y + 2.2, w.z, 2.1, 2.4, 0.3, 3, w.turn);
export const STAR = { x: READING.x + 1, y: F + 1.75, z: READING.z };
pillars.push({ x: STAR.x, y: F - 0.3, z: STAR.z, h: 1.2, r: 0.55, plain: true });
// Crystal lamps, each district fed by one wheel: 0 the south, 1 the north and the palace, 2 the west and the plaza
export const LAMPS = [[81, 92, 0], [90.4, 92.4, 0], [94, 98, 0], [80, 106, 0], [96, 68.6, 1], [100, 67, 1], [88.2, 69.6, 1], [88.2, 90.4, 1], [74, 67.6, 1], [61.4, 78.4, 2], [70, 76.6, 2], [70, 83.4, 2], [86.4, 76.6, 2], [86.4, 83.4, 2], [70.2, 90, 2]].map(([x, z, wheel]) => ({ ...spot(x, z), wheel }));

// --- the ribbon dragon: it winds over the roofs for ever. at: a point on its path, back: metres behind its nose ---
export const DRAGON = { length: 17, parts: 34, speed: 3.1 };
export function dragonAt(t, back, out) {
    const a = (t * DRAGON.speed - back) / 23.5;
    out.x = 84 + Math.cos(a) * 25; out.z = 80 + Math.sin(a) * 21.5; out.y = -4.7 + Math.sin(a * 5) * 0.9 + Math.sin(t * 0.9 - back * 0.55) * 0.22;
    return out;
}
