// The Skywater Islands as data: cloud bells that fill the Great Lake, sky crystals, leaves to bounce on, and who flies there.
import { SKYISLES, RIVERS, onIsle, topOf, bottomOf, outOf, levelOf, air } from './skyland.js';
import { random } from './world.js';

export const SKY = { x: 100, z: -92, r: 44 };
export const BELLS = [onIsle('step', 87.4, -83), onIsle('garden', 119.4, -78.6), onIsle('ruins', 78.4, -108)];
export const CRYSTALS = [onIsle('step', 100.4, -72.6, 1.2), onIsle('lake', 103, -97.6, 1.6), onIsle('ruins', 88.4, -115.4, 1.2), onIsle('garden', 119.2, -69.4, 1.2), { x: 73.6, y: 37.4, z: -101 }, { x: 125, y: 40.6, z: -60 }];
// Great leaves that float: land on one and it throws you up again
export const LEAVES = [[104.6, 28.6, -67.4], [110.4, 32.2, -62.6], [117, 35.8, -61], [122.4, 39.2, -64], [74.6, 34.2, -96.4], [73.6, 36, -101], [76, 39.4, -104.4], [125, 39.2, -60]].map(([x, y, z], i) => ({ x, y, z, r: 1.7, turn: i * 1.7 }));
export const bellNear = (x, y, z) => BELLS.findIndex(p => Math.hypot(p.x - x, p.z - z) < 2.6 && Math.abs(p.y - y) < 2.4);
// Old columns on the ruins: x, z, y, r, h
export const COLUMNS = [[79.6, -112.4, 3.6], [82.6, -115.8, 2.2], [87, -116.4, 4], [91, -112, 3.8], [90.6, -104.4, 1.4], [84.6, -102.6, 3.8], [79, -104.6, 2.8]].map(([x, z, h]) => ({ ...onIsle('ruins', x, z), h, r: 0.42 }));
export const FOUNTAIN = onIsle('crown', 95, -100);
// The falls: over the edge of an island and down into the sea, or into the mist
export const SKYFALLS = [{ isle: 'lake', a: 0.72, w: 5.4 }, { isle: 'garden', a: -0.4, w: 1.8 }, { isle: 'ruins', a: 3.3, w: 1.7 }, { isle: 'crown', a: 1.9, w: 1.4 }].map(f => { const i = SKYISLES.find(q => q.id === f.isle); return { ...f, x: i.x + Math.cos(f.a) * i.r * 0.93, z: i.z + Math.sin(f.a) * i.r * 0.93, y: i.y - 0.7 }; });
export const LEDGES = SKYISLES;
// The cloud whale's round, wide of every island; two sky rays; and puffs, which are jellyfish that took a wrong turn
export function skyWhaleAt(t, out = {}) { const a = t * 0.045, r = 47 + Math.sin(a * 2) * 3; out.x = SKY.x + Math.cos(a) * r; out.z = SKY.z + Math.sin(a) * r * 0.92; out.y = 39 + Math.sin(a * 3) * 5; out.yaw = Math.atan2(-Math.sin(a), Math.cos(a) * 0.92); out.pitch = Math.cos(a * 3) * 0.12; return out; }
export const RAYS = 3; export function skyRayAt(n, t, out = {}) { const a = t * 0.13 + n * 2.1, r = 21 + n * 4; out.x = 101 + Math.cos(a) * r; out.z = -90 + Math.sin(a) * r; out.y = 49.6 + n * 1.6 + Math.sin(a * 2 + n) * 1.2; out.yaw = Math.atan2(-Math.sin(a), Math.cos(a)); out.beat = t * 1.7 + n * 2; return out; }
const r = random(97); export const PUFFS = Array.from({ length: 12 }, (_, i) => { const s = SKYISLES[i % 5], a = r() * 6.28; return { x: s.x + Math.cos(a) * s.r * 0.75, z: s.z + Math.sin(a) * s.r * 0.75, y: s.y + 3 + r() * 3, k: r() * 6 }; });
export const puffAt = (n, t, out = {}) => { const p = PUFFS[n]; out.x = p.x + Math.sin(t * 0.17 + p.k) * 2; out.y = p.y + Math.sin(t * 0.5 + p.k) * 0.7; out.z = p.z + Math.cos(t * 0.13 + p.k) * 2; out.beat = t * 1.5 + p.k; return out; };
export { SKYISLES, RIVERS, topOf, bottomOf, outOf, levelOf, air };
