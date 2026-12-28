// Who comes out after dark: the lamp jellies, which rise out of the sand at dusk and go home at dawn. No browser needed.
import { floorAt } from './world.js';
const HOMES = [[8, 30], [15, 35], [2, 38], [-8, 33], [24, 31], [-16, 28], [11, 44], [-2, 46], [-12, 41], [21, 40], [-20, 36], [30, 27], [4, 25], [-6, 24], [14, 26], [27, 36]];
export const LAMPJELLIES = HOMES.map(([x, z], i) => ({ x, z, y: floorAt(x, z), up: 1.7 + (i * 7 % 5) * 0.42, r: 1.1 + (i * 3 % 4) * 0.4, p: i * 1.7 }));
// night: 0 by day to 1 in the dark
export function lampjellyAt(i, t, night, out = {}) {
    const j = LAMPJELLIES[i], k = Math.max(0, Math.min(1, night * 1.6 - (i % 5) * 0.12)), e = k * k * (3 - 2 * k), a = t * 0.11 + j.p;
    out.x = j.x + Math.cos(a) * j.r; out.z = j.z + Math.sin(a) * j.r; out.beat = t * 1.7 + j.p; out.y = Math.min(-0.9, Math.max(j.y, floorAt(out.x, out.z)) + 0.1 + e * j.up + Math.sin(t * 0.5 + j.p) * 0.3 * e); out.size = 0.02 + e * (0.34 + (i % 3) * 0.07); out.out = e;
    return out;
}
