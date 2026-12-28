// The Abyss as data: what hums in the Long Dark, flowers that light the basin, plates that open the listeners' room, the
// four pieces of a star dial, and the paths of those who live down there. No browser needed.
import { floorAt, ABYSS, HUSH, VENTS, DEEPCAVE, random } from './world.js';

const spot = (x, z, up = 0) => ({ x, z, y: floorAt(x, z) + up });
export const SIGNALS = [{ x: -73, y: -29, z: 46 }, { x: -103, y: -23, z: 74 }, { x: -91, y: -41, z: 71 }];  // where Bubble must listen
export const BLOOMS = [spot(-93.4, 91.6), spot(-84, 108), spot(-97, 107.4), spot(-101, 105.6), spot(-88.4, 118)];
export const PIECES = [spot(DEEPCAVE[1].x, DEEPCAVE[1].z, 0.9), spot(-106.6, 114.4, 0.9), spot(-76.6, 112.6, 0.9), spot(-90, 104.6, 0.9)];
export const PLATES = [spot(-79.4, 95.4), spot(-93.4, 113.4), spot(-100.6, 95.2)];
export const HOLD = 24;  // seconds a plate stays down after you leave it
export const DOOR = { x: HUSH.x + Math.sin(HUSH.door) * (HUSH.r - 0.1), z: HUSH.z + Math.cos(HUSH.door) * (HUSH.r - 0.1), y: HUSH.y, half: [2.5, 2.6, 0.4], turn: HUSH.door };
export const SONG = { x: HUSH.x, y: HUSH.y + 1.2, z: HUSH.z };  // the old song, asleep in the middle of the room
// The Listening House: a half circle of columns round a great bronze ear
export const HOUSE = spot(-110.4, 106.4); export const COLUMNS_ = Array.from({ length: 6 }, (_, i) => { const a = 2.3 + i * 0.5, x = HOUSE.x + Math.sin(a) * 5.2, z = HOUSE.z + Math.cos(a) * 5.2; return { ...spot(x, z, -0.4), r: 0.5, h: [5.4, 5.4, 2.6, 5.4, 1.6, 4.4][i], a }; });
const nearest = (list, x, y, z, far, high = 3.2) => list.reduce((best, p, i) => { const d = Math.hypot(p.x - x, p.z - z); return d < best.d && Math.abs(y - p.y) < high ? { i, d } : best; }, { i: -1, d: far }).i;
export const bloomNear = (x, y, z) => nearest(BLOOMS, x, y, z, 4, 4), plateNear = (x, y, z) => nearest(PLATES, x, y, z, 1.9, 1.8);

// Stand on a plate and it stays down for a while. All three down at once open the door; being late only means going round again
export function createPlates(opened = false) {
    const p = { open: opened, left: PLATES.map(() => (opened ? HOLD : 0)) };
    p.step = (dt, on) => {
        if (p.open) return '';
        const was = p.left.map(v => v > 0); p.left = p.left.map((v, i) => (i === on ? HOLD : Math.max(0, v - dt)));
        if (p.left.every(v => v > 0)) { p.open = true; return 'open'; }
        if (on >= 0 && !was[on]) return 'down';
        return was.some((v, i) => v && !p.left[i]) ? 'up' : '';
    };
    return p;
}
// --- who lives here ---
export const ANGLERS = 3; export function anglerAt(n, t, out = {}) { const a = t * 0.085 + n * 2.1, x = ABYSS.x - 4 + Math.cos(a) * 14, z = ABYSS.z - 2 + Math.sin(a) * 11.2; out.x = x; out.z = z; out.y = -37 + Math.sin(t * 0.4 + n) * 0.5; out.yaw = Math.atan2(-Math.sin(a) * 14, Math.cos(a) * 11.2); return out; }
export function motherAt(t, out = {}) { const a = t * 0.04; out.x = ABYSS.x + Math.cos(a) * 14; out.z = ABYSS.z - 2 + Math.sin(a) * 5; out.y = -24.5 + Math.sin(t * 0.21) * 1.4; out.beat = t * 0.9; return out; }  // the Moon Mother, above the great arch
export const CHAIN = 40; export function chainAt(t, n, out = {}) { const a = t * 0.06 - n * 0.022; out.x = ABYSS.x - 8 + Math.cos(a) * 20; out.z = ABYSS.z + 4 + Math.sin(a) * 12; out.y = -34.6 + Math.sin(a * 3) * 0.7; return out; }
const r = random(61); export const ANGELS = Array.from({ length: 22 }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * 0.7; return { x: ABYSS.x + Math.cos(a) * d * ABYSS.rx, z: ABYSS.z + Math.sin(a) * d * ABYSS.rz, up: 2 + r() * 7, k: r() * 6 }; });
export const angelAt = (n, t, out = {}) => { const p = ANGELS[n]; out.x = p.x + Math.sin(t * 0.21 + p.k) * 1.6; out.z = p.z + Math.cos(t * 0.17 + p.k) * 1.6; out.y = floorAt(p.x, p.z) + p.up + Math.sin(t * 0.6 + p.k) * 0.5; out.beat = t * 5 + p.k; return out; };
export const WORMS = VENTS.flatMap((v, i) => Array.from({ length: 9 }, (_, k) => { const a = k * 0.7 + i, d = 1.5 + (k % 3) * 0.55; return { ...spot(v.x + Math.cos(a) * d, v.z + Math.sin(a) * d), h: 0.9 + (k * 7 % 5) * 0.22, k: k + i * 9 }; }));
