// How Lumi moves, at a fixed 60 steps a second: on land, floating at the surface, and flying free underwater.
// There is no air meter: Lumi can stay down as long as it likes.
import { TICK, START, floorAt, flowAt } from './world.js';
import { waterAt } from './waves.js';
import { aloft } from './skyland.js';
import { LEAVES } from './skywater.js';

export const MOVE = {
    walk: 5.6, run: 8.6, jump: 9.4, fall: 24, glide_: 3.4, bounce: 15.5,  // glide_: how fast Lumi sinks under the leaf glider
    paddle: 4.4, paddleFast: 7.4, float: 1.08,        // float: how much of Lumi sits below the surface
    swim: 5.6, swimFast: 9, push: 3.6, glide: 1.15,   // glide: how slowly speed fades when you let go
    burst: 14, burstWait: 0.85, leap: 5.2,            // leap: rising this fast carries Lumi out of the water
    wade: 1.45, stand: 1.2,                           // deeper than wade: swim. Shallower than stand: walk
};
export const CENTRE = 0.8;  // Lumi's middle above its feet
export const still = () => ({ x: 0, y: 0, yaw: 0, pitch: 0, up: false, down: false, fast: false, burst: false });

const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const ease = rate => 1 - Math.exp(-rate * TICK);

export function createSwimmer(physics) {
    const me = physics.me;
    me.place(START.x, floorAt(START.x, START.z) + 0.1, START.z);
    const s = {
        mode: 'land', vel: { x: 0, y: 0, z: 0 }, yaw: START.yaw, pitch: 0, roll: 0, speed: 0, depth: 0, sub: 0,
        burst: 0, boost: 1, gust: 1, glider: false, bubbles: 0, gliding: false, aloft: false, river: false, bubbled: 0, stroke: 0, air: 0, water: 0, flow: { x: 0, y: 0, z: 0 }, pushing: false, fast: false,
        get x() { return me.x; }, get y() { return me.y; }, get z() { return me.z; }, get grounded() { return me.grounded; },
    };
    const up_ = { x: 0, y: 0, z: 0 };
    let wait = 0, coyote = 0, wanted = 0, before = still(), step = 0, dipped = 0, leaping = false;

    s.step = (input, t) => {
        const events = [], v = s.vel, pressed = k => input[k] && !before[k];
        const say = (type, size = 1) => events.push({ type, size, x: me.x, y: s.water, z: me.z });
        // On the Skywater Islands the water and the ground are the island's own; everywhere else they are the sea's
        const high = aloft(me.x, me.y + (s.mode === 'land' ? 0.3 : CENTRE), me.z, up_), wasRiver = s.river; s.aloft = !!high; s.river = !!(high && high.river);
        s.water = high ? high.water : waterAt(me.x, me.z, t);
        const ground = high ? high.floor : floorAt(me.x, me.z), deep = s.water - ground;
        if (s.river && s.mode !== 'under') { s.mode = 'under'; dipped = 0.3; leaping = false; say('dive', 0.7); }
        else if (wasRiver && !s.river && s.mode === 'under' && me.y + CENTRE > s.water) { s.mode = 'land'; leaping = true; v.x += s.flow.x * 0.8; v.y += s.flow.y * 0.8; v.z += s.flow.z * 0.8; events.push({ type: 'breach', size: 0.5, x: me.x, y: me.y + CENTRE, z: me.z }); }
        s.sub = Math.min(1, Math.max(0, (s.water - me.y) / 1.6));
        wait -= TICK; s.burst = Math.max(0, s.burst - TICK * 2.2); dipped -= TICK;
        const len = Math.hypot(input.x, input.y), pushX = len > 1 ? input.x / len : input.x, pushY = len > 1 ? input.y / len : input.y;
        const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
        let wx = cos * pushX - sin * pushY, wz = -sin * pushX - cos * pushY, wy = 0;  // where the stick points, seen from the camera
        const pushed = Math.min(1, len);
        s.fast = input.fast;

        if (s.mode === 'land') {
            const top = (input.fast ? MOVE.run : MOVE.walk) * (1 - 0.45 * s.sub), k = ease(me.grounded ? 14 : 3.2);
            v.x += (wx * top - v.x) * k; v.z += (wz * top - v.z) * k;
            coyote = me.grounded ? 0.12 : coyote - TICK;
            wanted = pressed('up') ? 0.14 : wanted - TICK;
            if (wanted > 0 && coyote > 0) { v.y = MOVE.jump * (1 - 0.25 * s.sub); wanted = coyote = 0; say('jump'); }
            else if (me.grounded && v.y <= 0) v.y = 0;
            else v.y -= MOVE.fall * TICK * (leaping ? 0.8 : v.y > 0 && !input.up ? 1.6 : 1);  // a short press is a small hop
            // In the air: a second press blows a bubble to jump from, and held it opens the leaf glider
            if (me.grounded) s.bubbled = 0; else if (pressed('up') && s.bubbles > s.bubbled && coyote <= 0 && v.y < 6) { s.bubbled++; v.y = MOVE.jump * 1.12; leaping = false; events.push({ type: 'bubble', size: 1, x: me.x, y: me.y, z: me.z }); }
            s.gliding = s.glider && input.up && !me.grounded && v.y < 0 && s.air > 0.35 && s.sub < 0.05; if (s.gliding) { v.y = Math.max(v.y, -MOVE.glide_); v.x += (wx * 10.5 - v.x) * ease(2.2); v.z += (wz * 10.5 - v.z) * ease(2.2); } else v.y = Math.max(v.y, -26);
            for (const k of ['x', 'z']) if (!me.grounded && Math.abs(me[k]) > 118) v[k] -= Math.sign(me[k]) * (Math.abs(me[k]) - 118) * TICK * 9;  // the wind turns back whoever flies off the chart
            const falling = v.y, wasUp = !me.grounded;
            s.air = me.grounded ? 0 : s.air + TICK;
            me.move(v, false);
            const leaf = me.grounded && me.y > 20 && LEAVES.find(p => Math.abs(me.y - p.y) < 0.6 && Math.hypot(p.x - me.x, p.z - me.z) < p.r + 0.5);
            if (leaf) { v.y = MOVE.bounce; me.grounded = false; leaping = true; s.bubbled = 0; events.push({ type: 'spring', size: LEAVES.indexOf(leaf), x: leaf.x, y: leaf.y, z: leaf.z }); }
            else if (me.grounded && wasUp && falling < -4) say(s.sub > 0.08 ? 'plop' : 'land', Math.min(1, -falling / 14));
            if (pushed) s.yaw = turnTo(s.yaw, Math.atan2(wx, wz), ease(13));
            s.pitch += (0 - s.pitch) * ease(9);
            const wet = s.sub > 0.06;
            if (wet && me.grounded && pushed) { step += Math.hypot(v.x, v.z) * TICK; if (step > 1.5) { step = 0; say('wade', 0.3 + s.sub * 0.5); } }
            // Off the jetty or out of the shallows: a drop carries on down, a walk-in floats
            if (s.sub > 0.55 && deep > MOVE.wade) {
                if (falling < -6.5) { s.mode = 'under'; v.y = falling * 0.62; dipped = 0.5; } else { s.mode = 'surface'; v.y *= 0.4; }
                say('splash', Math.min(1.8, 0.35 + Math.abs(falling) * 0.1));
            }
            if (me.grounded || s.mode !== 'land') leaping = false;
        } else if (s.mode === 'surface') {
            const top = input.fast ? MOVE.paddleFast : MOVE.paddle, pulse = 1 + 0.16 * Math.sin(s.stroke), k = ease(pushed ? 4.4 : 1.7);
            v.x += (wx * top * pulse - v.x) * k; v.z += (wz * top * pulse - v.z) * k;
            v.y += ((s.water - MOVE.float - me.y) * 34 - v.y * 7.5) * TICK;
            if (pushed) s.yaw = turnTo(s.yaw, Math.atan2(wx, wz), ease(7));
            s.pitch += (0 - s.pitch) * ease(6);
            if (pressed('burst') && wait <= 0) { const a = s.yaw; v.x += Math.sin(a) * 7; v.z += Math.cos(a) * 7; s.burst = 1; wait = MOVE.burstWait; say('burst'); }
            const lookDown = pushY > 0.5 && input.pitch < -0.85;
            if (pressed('up')) { v.y = 7.6; s.mode = 'land'; coyote = 0; say('leap', 0.7); }
            else if ((input.down || lookDown) && deep > MOVE.wade + 0.4) { s.mode = 'under'; v.y = -4.6; dipped = 0.45; say('dive', 0.8); }
            flowAt(me.x, me.y + CENTRE, me.z, s.flow);
            carry(v);
            if (s.mode === 'surface' && (deep < MOVE.stand || me.grounded && deep < MOVE.wade)) { s.mode = 'land'; v.y = 0; say('ashore', 0.4); }
        } else {
            // Underwater: forward goes where you look, up and down too
            const cp = Math.cos(input.pitch);
            wy = Math.sin(input.pitch) * pushY; wx = cos * pushX - sin * pushY * cp; wz = -sin * pushX - cos * pushY * cp;
            wy += (input.up ? 1 : 0) - (input.down ? 1 : 0);
            const l = Math.hypot(wx, wy, wz), going = l > 0.05;
            if (l > 1) { wx /= l; wy /= l; wz /= l; }
            const top = (input.fast ? MOVE.swimFast : MOVE.swim) * s.boost * (1 + 0.13 * Math.sin(s.stroke)), k = ease(going ? MOVE.push : MOVE.glide);
            v.x += (wx * top - v.x) * k; v.z += (wz * top - v.z) * k;
            v.y += ((going ? wy * top : 0.18 + Math.sin(t * 1.3) * 0.12) - v.y) * k;
            if (pressed('burst') && wait <= 0) {
                const f = Math.cos(s.pitch), d = going ? [wx, wy, wz] : [Math.sin(s.yaw) * f, Math.sin(s.pitch), Math.cos(s.yaw) * f];
                const b = MOVE.burst * s.gust; v.x = d[0] * b; v.y = d[1] * b; v.z = d[2] * b;
                s.burst = 1; wait = MOVE.burstWait; say('burst');
            }
            const flat = Math.hypot(v.x, v.z), was = s.yaw;
            if (going && flat > 0.6) s.yaw = turnTo(s.yaw, Math.atan2(v.x, v.z), ease(6.5));
            s.pitch += ((going || s.burst > 0.2 ? Math.atan2(v.y, Math.max(flat, 0.8)) : 0) - s.pitch) * ease(going ? 7 : 2.2);
            const bank = Math.atan2(Math.sin(s.yaw - was), Math.cos(s.yaw - was)) / TICK;
            s.roll += (Math.max(-0.75, Math.min(0.75, -bank * 0.24)) - s.roll) * ease(5);
            if (s.river) Object.assign(s.flow, { x: up_.x, y: up_.y, z: up_.z }); else flowAt(me.x, me.y + CENTRE, me.z, s.flow);
            const rising = v.y;
            carry(v);
            const above = me.y + CENTRE - s.water;  // Lumi's middle, above the surface
            if (above > 1.6 && !s.river) { s.mode = 'land'; leaping = true; }  // out of the side of a river in the air
            else if (above > -0.35 && dipped <= 0) {
                if (rising > MOVE.leap) { if (above > 0) { s.mode = 'land'; leaping = true; v.y = Math.min(12, rising * 1.15); say('breach', Math.min(1.7, 0.6 + rising * 0.08)); } }
                else if (rising > -1.2 && !input.down) { s.mode = 'surface'; say('surface', 0.5); }
            }
            if (deep < MOVE.stand) { s.mode = 'land'; say('ashore', 0.4); }
        }
        if (s.mode !== 'land') s.gliding = false;
        if (s.mode !== 'under') s.roll += (0 - s.roll) * ease(6);
        s.speed = Math.hypot(v.x, v.y, v.z);
        s.pushing = pushed > 0.05 || s.mode === 'under' && (input.up || input.down);
        s.stroke += TICK * (s.mode === 'land' ? 0 : s.pushing ? 3.4 + s.speed * 0.75 : 1.5);
        s.depth = s.river ? 0 : Math.max(0, s.water - me.y - CENTRE);
        before = { ...input };
        return events;
    };
    // Swim within the moving water: the current adds to where you go, not to your own speed
    function carry(v) {
        const f = s.flow, ax = v.x + f.x, ay = v.y + f.y, az = v.z + f.z, w = { x: ax, y: ay, z: az };
        me.move(w, true);
        v.x += w.x - ax; v.y += w.y - ay; v.z += w.z - az;
    }
    // Carried by a turtle: it decides where, Lumi holds on
    s.ride = (x, y, z, yaw, pitch, speed, t) => {
        const f = Math.cos(pitch);
        me.place(x, y, z);
        s.mode = 'under'; s.vel.x = Math.sin(yaw) * f * speed; s.vel.y = Math.sin(pitch) * speed; s.vel.z = Math.cos(yaw) * f * speed;
        s.yaw = yaw; s.pitch = pitch * 0.6; s.roll += (0 - s.roll) * ease(6); s.speed = speed; s.pushing = s.fast = false; s.burst = 0; s.stroke += TICK * 1.5;
        s.water = waterAt(x, z, t); s.depth = Math.max(0, s.water - y - CENTRE); before = { ...still(), up: true, burst: true };
    };
    // Sitting in the boat: it decides where
    s.sit = (x, y, z, yaw, speed, t) => {
        me.place(x, y, z); s.mode = 'land'; s.vel.x = s.vel.y = s.vel.z = 0; s.yaw = yaw; s.pitch = s.roll = s.burst = 0; s.speed = speed; s.pushing = s.fast = false; me.grounded = true;
        s.water = waterAt(x, z, t); s.depth = 0; before = { ...still(), up: true, burst: true };
    };
    s.place = (x, y, z, mode = 'land') => { me.place(x, y, z); s.mode = mode; s.vel.x = s.vel.y = s.vel.z = 0; };
    return s;
}
