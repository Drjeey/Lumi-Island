// The Forgotten Ocean as data: three wrecks and their bells, five lamps round the Well, and Wander, who sleeps in it.
import { floorAt, FORGOTTEN, WELL } from './world.js';

const spot = (x, z, up = 0) => ({ x, z, y: floorAt(x, z) + up });
// turn: the way the bow looks. lean: how far she lies over
export const WRECKS = {
    boat: { ...spot(-101, -79), turn: 0.7, lean: 0.42, long: 6.4 }, steamer: { ...spot(-116.4, -106), turn: 0.5, lean: -0.22, long: 17 }, tall: { ...spot(-81.6, -112.4), turn: 1.2, lean: 0.14, long: 20 },
};
export const at = (w, side, up, along) => ({ x: w.x + Math.cos(w.turn) * side + Math.sin(w.turn) * along, y: w.y + up, z: w.z - Math.sin(w.turn) * side + Math.cos(w.turn) * along });
// Boxes that stop you: [side, up, along, half width, half height, half length]
const SHELLS = {
    steamer: [[-2.5, 1.6, -0.6, 0.35, 2.2, 6.6], [2.5, 1.6, -0.6, 0.35, 2.2, 6.6], [0, 1.2, 7, 1.7, 2, 1.4], [0, 3.6, -3.4, 1.9, 1.2, 2]],
    tall: [[-3, 1.8, -5.6, 0.35, 2.6, 4.2], [3, 1.8, -5.6, 0.35, 2.6, 4.2], [0, 2, -9.9, 3, 2.8, 0.35], [0, 4.5, -7.4, 3, 0.25, 2.6], [-2.6, 1.4, 5, 0.35, 2.1, 3.6], [2.6, 1.4, 5, 0.35, 2.1, 3.6], [0, 1.4, 9, 1.4, 2.2, 1.2]],
    boat: [[0, 0.5, 0, 0.9, 0.8, 2.4]],
};
export const HULLS = Object.entries(SHELLS).flatMap(([id, list]) => list.map(([s, u, a, hx, hy, hz]) => ({ ...at(WRECKS[id], s, u, a), half: [hx, hy, hz], turn: WRECKS[id].turn, wreck: id })));
// The captain's cabin, in the stern of the tall ship. Its door opens when the bells are rung in the right order
export const CABIN = { ...at(WRECKS.tall, 0, 0, -4.9), half: [2.7, 2.3, 0.3], turn: WRECKS.tall.turn }, SEXTANT = at(WRECKS.tall, 0, 1.5, -7.8);
export const SHIPBELLS = [{ ...at(WRECKS.steamer, 0, 0, 10.2), of: 'steamer', note: 392 }, { ...at(WRECKS.boat, 2.4, 0, -0.6), of: 'boat', note: 587 }, { ...at(WRECKS.tall, 0, 0, 12.2), of: 'tall', note: 262 }].map(p => ({ ...p, y: floorAt(p.x, p.z) }));
export const WATCH = [1, 0, 2];  // the boat, the steamer, the tall ship: smallest first
export function createWatch(opened = false) {
    const w = { open: opened, right: 0 };
    w.ring = i => { if (w.open) return 'open'; if (WATCH[w.right] === i) { if (++w.right === WATCH.length) { w.open = true; return 'open'; } return 'right'; } w.right = WATCH[0] === i ? 1 : 0; return w.right ? 'right' : 'wrong'; };
    return w;
}
// Five lamps round the Well. Touching one changes it and both its neighbours; from any start all five can be lit
export const LAMPS = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2 + 0.55; return spot(WELL.x + Math.sin(a) * 13.6, WELL.z + Math.cos(a) * 13.6); });
export function createLamps(lit = false) {
    const l = { open: lit, on: lit ? [true, true, true, true, true] : [true, false, false, true, false] };
    l.touch = i => { if (l.open) return 'open'; const n = l.on.length; for (const k of [i, (i + 1) % n, (i + n - 1) % n]) l.on[k] = !l.on[k]; l.open = l.on.every(Boolean); return l.open ? 'open' : 'turn'; };
    return l;
}
const nearest = (list, x, y, z, far, high = 3.4) => list.reduce((best, p, i) => { const d = Math.hypot(p.x - x, p.z - z); return d < best.d && Math.abs(y - p.y) < high ? { i, d } : best; }, { i: -1, d: far }).i;
export const shipbellNear = (x, y, z) => nearest(SHIPBELLS, x, y, z, 2.6), lampNear = (x, y, z) => nearest(LAMPS, x, y, z, 2.5);
// Wander: asleep at the bottom of the Well, then slowly round the whole plain, with a garden on its back
export const WANDER = { size: 6, sleep: { x: WELL.x, y: WELL.floor + 2.6, z: WELL.z } };
export function wanderAt(t, out = {}) { const a = t * 0.075, x = FORGOTTEN.x + Math.cos(a) * 19, z = FORGOTTEN.z + 1 + Math.sin(a) * 17; out.x = x; out.z = z; out.y = -11.4 + Math.sin(a * 2) * 1.6; out.yaw = Math.atan2(-Math.sin(a) * 19, Math.cos(a) * 17); out.pitch = Math.cos(a * 2) * 0.09; out.speed = 1.36; return out; }
export const OARS = 26; export function oarAt(t, n, out = {}) { const a = -t * 0.08 + n * 0.028; out.x = FORGOTTEN.x + 4 + Math.cos(a) * 20; out.z = FORGOTTEN.z + 8 + Math.sin(a) * 18; out.y = -16.2 + Math.sin(a * 4) * 0.7; return out; }
// The Sleeper: a giant of stone, fallen so long ago that fish live in its ear. Head and hand
export const SLEEPER = { head: { ...spot(-113.4, -78), r: 3.1, turn: 0.9 }, hand: { ...spot(-106, -88), r: 1.9, turn: 2.4 } };
