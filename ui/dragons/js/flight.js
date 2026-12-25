// How Kindle flies with a rider. Wing beats push, gliding sinks slowly, diving trades height for speed and
// pulling out of a dive gives some of it back. There is no crashing: near the ground it pulls up by itself.
import { heightAt, landable, centreOf, regionOf, VENTS } from './world.js';

export const SKY = 100, EMBER_SKY = 72, CEILING = 55, CRUISE = 10;
const edgeOf = x => (regionOf(x) === 'glade' ? SKY : EMBER_SKY);
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));

export const newFlight = () => ({ mode: 'ground', speed: 0, vy: 0, pitch: 0, roll: 0, beat: 0, t: 0, spot: null, flap: false });

export function takeOff(f) { f.mode = 'takeoff'; f.t = 0; f.vy = 6; f.speed = Math.max(f.speed, 4); }

// the nearest place under the sky where a dragon can stand
export function landingSpot(x, z) {
    for (let r = 0; r <= 130; r += 2) for (let k = 0; k < (r ? 24 : 1); k++) {
        const a = k / 24 * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (landable(px, pz)) return { x: px, z: pz };
    }
    return { x: centreOf(x).x, z: 10 };
}
export function land(f, d) { f.mode = 'land'; f.t = 0; f.spot = landingSpot(d.x, d.z); }

// d: the dragon (x, y, z, yaw). input: { turn, ahead: -1..1, beat, dive }. sky: from sky.js. Returns events.
export function fly(f, d, input, sky, dt) {
    const events = [];
    f.t += dt;
    let turn = Math.max(-1, Math.min(1, input.turn || 0)), flap = false;
    const ground = heightAt(d.x, d.z), alt = d.y - ground;

    if (f.mode === 'takeoff') {
        flap = true; turn = 0;
        f.vy = ease(f.vy, 7, 4, dt); f.speed = ease(f.speed, 7, 2, dt);
        if (f.t > 1.1) f.mode = 'fly';
    } else if (f.mode === 'land') {
        const dx = f.spot.x - d.x, dz = f.spot.z - d.z, far = Math.hypot(dx, dz), want = far > 0.5 ? Math.atan2(dx, dz) : d.yaw;
        const off = Math.atan2(Math.sin(want - d.yaw), Math.cos(want - d.yaw));
        d.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * 3);
        turn = 0;
        f.speed = ease(f.speed, Math.min(9, far * 0.9) * Math.max(0.15, 1 - Math.abs(off)), 4, dt);
        // stay high until nearly over the spot, then settle
        f.vy = ease(f.vy, Math.max(-7, Math.min(3, (heightAt(f.spot.x, f.spot.z) + Math.max(0, far - 1) * 0.6 - d.y) * 1.4)), 4, dt);
        flap = alt < 4;
        const down = far < 0.8 && d.y - heightAt(f.spot.x, f.spot.z) < 0.35;
        if (down || f.t > 12) {  // never left hanging, whatever is in the way
            d.x = down ? d.x : f.spot.x; d.z = down ? d.z : f.spot.z; d.y = heightAt(d.x, d.z);
            Object.assign(f, newFlight()); sky.place(d.x, d.y, d.z); events.push({ type: 'landed' });
            return events;
        }
    } else {
        const dive = !!input.dive;
        const target = input.ahead > 0.2 ? 16 : input.ahead < -0.2 ? 5 : CRUISE;
        f.beat = Math.max(0, f.beat - dt);
        if (input.beat && !dive && f.beat === 0) { f.beat = 0.55; f.vy = Math.min(8, f.vy + 4.5); f.speed += 0.5; events.push({ type: 'beat' }); }
        flap = f.beat > 0;
        if (dive) { f.speed = ease(f.speed, 23, 0.9, dt); f.vy = ease(f.vy, -12, 2, dt); }
        else {
            f.speed = ease(f.speed, target, f.speed > target ? 0.5 : 1.4, dt);
            const swoop = Math.max(0, f.speed - CRUISE - 2) * 0.45;  // speed left over from a dive lifts you
            const sink = -0.6 - Math.max(0, 8 - f.speed) * 0.25;
            f.vy = ease(f.vy, sink + swoop, 1.6, dt);
        }
        // hot air over the steam vents carries you up
        if (d.y < 32 && VENTS.some(v => Math.hypot(d.x - v.x, d.z - v.z) < v.r + 1.5)) { f.vy = ease(f.vy, 10, 4, dt); if (!f.lifted) events.push({ type: 'lift' }); f.lifted = true; }
        else f.lifted = false;
        if (alt < 2.5 && f.vy < 2.5) { f.vy = ease(f.vy, 3.5, 8, dt); flap = true; }
        // the edge of the sky turns you gently for home
        const c = centreOf(d.x), edge = edgeOf(d.x), out = Math.hypot(d.x - c.x, d.z - c.z);
        if (out > edge - 14) {
            const home = Math.atan2(c.x - d.x, c.z - d.z), off = Math.atan2(Math.sin(home - d.yaw), Math.cos(home - d.yaw));
            d.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * 1.8 * (out - edge + 14) / 14);
        }
        d.yaw -= turn * dt * (1.7 - Math.min(f.speed, 20) * 0.035);
    }
    if (d.y >= CEILING && f.vy > 0) f.vy = 0;

    const to = sky.move(Math.sin(d.yaw) * f.speed, f.vy, Math.cos(d.yaw) * f.speed, dt);
    d.x = to.x; d.z = to.z; d.y = Math.max(to.y, heightAt(to.x, to.z));
    const c = centreOf(d.x), edge = edgeOf(d.x), out = Math.hypot(d.x - c.x, d.z - c.z);
    if (out > edge) { d.x = c.x + (d.x - c.x) * edge / out; d.z = c.z + (d.z - c.z) * edge / out; sky.place(d.x, d.y, d.z); }

    f.flap = flap;
    f.pitch = ease(f.pitch, Math.max(-0.7, Math.min(0.55, Math.atan2(f.vy, Math.max(6, f.speed)))), 4, dt);
    f.roll = ease(f.roll, turn * 0.5, 4, dt);
    return events;
}
