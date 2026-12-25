// The match: a fixed 60 Hz simulation with no drawing in it. step(inputs) advances one tick and returns what happened.
import { RULES, FIGHTERS, ARENA, TICK, ROUTES } from './data.js';

export const emptyInput = () => ({ mx: 0, mz: 0, jump: false, sprint: false, light: false, heavy: false, ranged: false, signature: false, special: false, ultimate: false, block: false, dodge: false, grab: false });

const BUTTONS = ['jump', 'light', 'heavy', 'ranged', 'signature', 'special', 'ultimate', 'dodge', 'grab'];
// The button that asks for each step of a power combo
export const STEP_BUTTON = { light: 'light', air: 'light', launcher: 'heavy', smash: 'heavy', heavy: 'heavy', slam: 'heavy', ranged: 'ranged', signature: 'signature', special: 'special', ultimate: 'ultimate' };
// How many steps of a route the latest landed hits cover
export function progress(steps, trail) {
    for (let n = Math.min(steps.length, trail.length); n > 0; n--) {
        if (steps.slice(0, n).every((s, i) => s === trail[trail.length - n + i])) return n;
    }
    return 0;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function createMatch(physics, ids) {
    let events = [], stopTicks = 0, tick = 0, nextShot = 1;
    const emit = (type, data) => events.push({ type, ...data });
    const shots = [], traps = [], patches = [], zones = [], zaps = [];

    const fighters = ids.map((id, i) => {
        const def = FIGHTERS[id], at = ARENA.spawns[i];
        return {
            i, def, body: physics.character(at.x, 0.05, at.z), pos: { x: at.x, y: 0.05, z: at.z }, vel: { x: 0, y: 0, z: 0 },
            face: i ? -Math.PI / 2 : Math.PI / 2, hp: RULES.hp, energy: RULES.energy, guard: RULES.guard, ult: 0,
            state: 'free', t: 0, move: null, moveKey: '', chain: 0, chainUntil: 0, charged: 0, hitDone: new Set(),
            landed: false, airHits: 0, shocked: false, cool: {}, airJumps: RULES.airJumps, airDodge: true, safe: 0, slow: 0, combo: 0, comboDamage: 0, blockSince: 0,
            prev: {}, buffer: {}, locked: true, shield: 0, shieldT: 0, healing: 0, healRate: 0, boost: 0, holdKind: 'ice',
            trail: [], counted: false, finished: false, overUntil: 0, over: false,
        };
    });
    const other = f => fighters[1 - f.i];
    const set = (f, state, t = 0) => { f.state = state; f.t = t; };
    const busy = f => f.state !== 'free' && f.state !== 'block';
    let winner = null;

    // --- damage -----------------------------------------------------------------------------------------------
    function hurt(target, attacker, move, scale = 1, from = attacker.pos) {
        if (winner !== null || target.safe > 0 || target.state === 'ko') return 'miss';
        if (target.state === 'dodge' && target.t >= RULES.dodge.safeFrom && target.t <= RULES.dodge.safeTo) return 'miss';
        scale *= attacker.def.power * (attacker.boost > 0 ? 1.25 : 1);  // power is the balance dial
        const away = Math.atan2(target.pos.x - from.x, target.pos.z - from.z);
        const at = { x: target.pos.x, y: target.pos.y + 0.9, z: target.pos.z };
        const facingIt = angleGap(target.face, away + Math.PI) < 1.7;
        if (target.state === 'block' && move.kind !== 'grab' && facingIt) {
            if (tick - target.blockSince <= RULES.perfectBlock) {
                target.energy = Math.min(RULES.energy, target.energy + 20);
                target.ult = Math.min(RULES.ult, target.ult + 8);
                if (!['shot', 'trap', 'zone', 'zap'].includes(move.kind)) { set(attacker, 'stun', 40); attacker.move = null; }
                stopTicks = Math.max(stopTicks, 9);
                attacker.trail = [];
                emit('parry', { who: target.i, at });
                return 'parry';
            }
            attacker.trail = [];
            const chip = move.damage * scale * RULES.blockScale;
            target.hp = Math.max(1, target.hp - chip);
            target.guard -= move.damage * scale * 2.2;
            target.vel.x += Math.sin(away) * move.knock * 0.35;
            target.vel.z += Math.cos(away) * move.knock * 0.35;
            stopTicks = Math.max(stopTicks, 3);
            if (target.guard <= 0) { target.guard = 40; set(target, 'stun', 80); emit('guardbreak', { who: target.i, at }); }
            else emit('blocked', { who: target.i, at });
            return 'block';
        }
        // Super armour: an ultimate in progress takes the damage but is not interrupted
        const armoured = target.state === 'attack' && target.move && target.move.armour;
        const juggled = target.state === 'stun' || target.state === 'frozen';
        target.combo = juggled ? target.combo + 1 : 1;
        const moves = attacker.def.moves, element = attacker.def.element;
        const over = attacker.over && move === moves.ultimate;
        let damage = move.damage * scale * Math.max(over ? 0.7 : 0.4, 1 - 0.1 * (target.combo - 1));
        if (over) damage *= 1.2;
        // Which of the fighter's moves this is, so power combos can be followed
        const key = moves.light.includes(move) ? 'light' : Object.keys(moves).find(k => moves[k] === move);
        if (target.combo === 1) { attacker.trail = []; attacker.finished = false; }
        let finisher = null;
        if (key && !attacker.counted && !attacker.finished) {
            attacker.counted = true;
            attacker.trail.push(key);
            finisher = ROUTES[attacker.def.id].find(r => progress(r.steps, attacker.trail) === r.steps.length) || null;
            if (finisher) { damage += 6; attacker.finished = true; attacker.overUntil = tick + 50; }
        }
        // Element reactions. A heavy blow (or fire) breaks a hold open
        const held = target.state === 'frozen', heavyBlow = ['heavy', 'smash', 'slam'].includes(key);
        if (held && (element === 'fire' || heavyBlow)) {
            damage *= 1.3;
            emit(target.holdKind === 'root' ? 'uproot' : 'shatter', { at });
        }
        // The dark bites harder into someone already slowed by it
        if (element === 'void' && target.slow > 0 && key !== 'ultimate') { damage *= 1.2; emit('nightfall', { at }); }
        // Electricity pops a shield
        if (element === 'volt' && target.shield > 0) { target.shield = 0; target.shieldT = 0; emit('overload', { who: target.i, at }); }
        // Electricity runs through ice underfoot
        if (attacker.def.element === 'volt' && onPatch(target)) { damage *= 1.35; emit('conduct', { at }); }
        if (target.shield > 0) {
            const soaked = Math.min(target.shield, damage);
            target.shield -= soaked;
            damage -= soaked;
            emit('absorb', { who: target.i, at });
            if (damage <= 0) { stopTicks = Math.max(stopTicks, 3); return 'block'; }
        }
        target.comboDamage = target.combo > 1 ? target.comboDamage + damage : damage;
        target.hp = Math.max(0, target.hp - damage);
        attacker.ult = Math.min(RULES.ult, attacker.ult + (move === attacker.def.moves.ultimate ? 0 : damage * 1.5));
        if (finisher) emit('finisher', { who: attacker.i, target: target.i, at, name: finisher.name, cam: finisher.cam, element });
        target.ult = Math.min(RULES.ult, target.ult + damage * 0.9);
        stopTicks = Math.max(stopTicks, move.stop || 3);
        if (move.slow) target.slow = move.slow;
        if (finisher) stopTicks = Math.max(stopTicks, 14);
        emit('hit', { who: target.i, by: attacker.i, at, damage, combo: target.combo, element: attacker.def.element, big: move.stop >= 7 || !!finisher, dir: away, finisher: finisher ? '' : move.finisher || '' });
        if (target.hp <= 0) {
            winner = attacker.i;
            target.move = null;
            set(target, 'ko');
            target.vel = { x: Math.sin(away) * 7, y: 6, z: Math.cos(away) * 7 };
            stopTicks = 20;
            emit('ko', { who: target.i, winner: attacker.i });
            return 'ko';
        }
        // Small ticks (a grove's thorns) hurt without interrupting what you were doing
        if (armoured || (!move.stun && !move.freeze)) return 'hit';
        const push = (finisher ? Math.max(move.knock, 7) : move.knock) / target.def.weight;
        target.vel.x = Math.sin(away) * push;
        target.vel.z = Math.cos(away) * push;
        // The longer a combo runs, the less each hit stuns and lifts, so it always ends
        if (move.lift) target.vel.y = move.lift * Math.max(0.4, 1 - 0.12 * (target.combo - 1)) / Math.sqrt(target.def.weight);
        else if (juggled && !target.body.grounded) target.vel.y = Math.max(target.vel.y, 3.5);  // light hits keep a juggle up
        target.move = null;
        if (move.freeze && target.state !== 'frozen') { target.holdKind = move.hold || 'ice'; set(target, 'frozen', move.freeze); }
        else if (move.stun) set(target, 'stun', finisher ? 48 : Math.round(move.stun * Math.max(0.5, 1 - 0.07 * (target.combo - 1))));
        return 'hit';
    }

    const onPatch = f => f.body.grounded && patches.some(p => Math.hypot(p.x - f.pos.x, p.z - f.pos.z) < p.r && Math.abs(p.y - f.pos.y) < 0.6);
    // Keeps a spot inside the arena, for anything that jumps there
    function inside(x, z, margin = 1) {
        const d = Math.hypot(x, z), most = ARENA.radius - margin;
        return d > most ? { x: x / d * most, z: z / d * most } : { x, z };
    }

    // Lightning Step goes through the rival; Shadow Blink comes out behind them
    function blink(f, move) {
        const foe = other(f), from = { ...f.pos };
        let to;
        if (move.mode === 'behind') {
            to = inside(foe.pos.x - Math.sin(foe.face) * 1.35, foe.pos.z - Math.cos(foe.face) * 1.35);
        } else {
            to = inside(f.pos.x + Math.sin(f.face) * move.distance, f.pos.z + Math.cos(f.face) * move.distance);
        }
        f.body.place(to.x, move.mode === 'behind' ? foe.pos.y + 0.05 : f.pos.y, to.z);
        f.pos = f.body.pos;
        f.vel = { x: 0, y: 0, z: 0 };
        if (move.mode === 'behind') f.face = Math.atan2(foe.pos.x - f.pos.x, foe.pos.z - f.pos.z);
        else {
            const dx = f.pos.x - from.x, dz = f.pos.z - from.z, t = clamp(((foe.pos.x - from.x) * dx + (foe.pos.z - from.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
            if (Math.hypot(from.x + dx * t - foe.pos.x, from.z + dz * t - foe.pos.z) < 1.3 && Math.abs(foe.pos.y - f.pos.y) < 1.8) hurt(foe, f, move, 1, from);
        }
        emit('blink', { who: f.i, from, to: { ...f.pos }, element: f.def.element });
    }

    function breakCrate(crate, at) {
        physics.removeCrate(crate);
        emit('crate', { at: { x: at.x, y: at.y, z: at.z } });
    }

    // Everything a swing or blast can touch around a point
    function sweep(f, move, scale, range, arc) {
        const foe = other(f);
        const dx = foe.pos.x - f.pos.x, dz = foe.pos.z - f.pos.z, dist = Math.hypot(dx, dz);
        if (!f.hitDone.has(foe.i) && dist <= range + RULES.radius && Math.abs(foe.pos.y - f.pos.y) < Math.max(move.kind === 'slam' ? 2.4 : 1.8, range * 0.6)
            && (dist < 0.9 || angleGap(Math.atan2(dx, dz), f.face) <= arc / 2)) {
            const result = hurt(foe, f, move, scale);
            if (result !== 'miss') {
                f.hitDone.add(foe.i);
                f.landed = true;
                if (f.moveKey === 'air' && !f.body.grounded) f.vel.y = 4.5;  // an air hit holds you up for the next one
            }
        }
        for (const crate of physics.crates) {
            const c = physics.crateState(crate);
            if (!c) continue;
            const cx = c.x - f.pos.x, cz = c.z - f.pos.z, d = Math.hypot(cx, cz);
            if (d > range + 0.6 || Math.abs(c.y - f.pos.y - 0.5) > 2 || (d > 0.9 && angleGap(Math.atan2(cx, cz), f.face) > arc / 2)) continue;
            if (move.damage * scale >= 10) breakCrate(crate, c);
            else if (!f.hitDone.has(crate)) { f.hitDone.add(crate); physics.pushCrate(crate, cx / (d || 1) * 90, 60, cz / (d || 1) * 90); emit('thud', { at: c }); }
        }
    }

    function melt(at, radius) {
        for (let i = patches.length - 1; i >= 0; i--) {
            if (Math.hypot(patches[i].x - at.x, patches[i].z - at.z) < radius + patches[i].r) { emit('melt', { at: patches[i] }); patches.splice(i, 1); }
        }
    }

    // --- attacks ----------------------------------------------------------------------------------------------
    function start(f, key, move) {
        if (move.energy && f.energy < move.energy) { emit('denied', { who: f.i, why: 'energy' }); return false; }
        if (f.cool[key] > 0) { emit('denied', { who: f.i, why: 'cooldown' }); return false; }
        if (move.energy) f.energy -= move.energy;
        if (move.cooldown) f.cool[key] = move.cooldown;
        if (key === 'ultimate') f.ult = 0;
        f.move = move;
        f.moveKey = key;
        f.landed = false;
        f.shocked = false;
        f.charged = 0;
        f.hitDone = new Set();
        f.counted = false;
        const foe = other(f);
        // Overdrive: the ultimate straight after a finisher. The rival is held while it gathers
        f.over = key === 'ultimate' && tick <= f.overUntil && foe.state !== 'ko';
        if (f.over) {
            f.overUntil = 0;
            f.face = Math.atan2(foe.pos.x - f.pos.x, foe.pos.z - f.pos.z);
            foe.move = null;
            foe.vel = { x: 0, y: foe.vel.y, z: 0 };
            set(foe, 'stun', move.windup + 20);
        }
        if (move.kind === 'blink' && move.mode === 'behind') f.face = Math.atan2(foe.pos.x - f.pos.x, foe.pos.z - f.pos.z);
        if (f.locked) f.face = Math.atan2(foe.pos.x - f.pos.x, foe.pos.z - f.pos.z);
        set(f, 'attack');
        emit('cast', { who: f.i, key, name: move.name || '', kind: move.kind, over: f.over });
        return true;
    }

    function runAttack(f, input) {
        const move = f.move, foe = other(f);
        // Holding the heavy button keeps it charging just before the swing
        if (move.charge && f.t === move.windup - 3 && input.heavy && f.charged < move.charge) { f.charged++; return; }
        f.t++;
        const end = move.windup + move.active + move.recover;
        const scale = move.charge ? 1 + move.chargeBonus * f.charged / move.charge : 1;
        const since = f.t - move.windup;
        if (since === 0) {
            emit('release', { who: f.i, chain: f.chain, key: f.moveKey, kind: move.kind, at: { ...f.pos }, element: f.def.element, range: move.range || 0 });
            if (move.kind === 'shot') {
                const aim = f.locked ? Math.atan2(foe.pos.y - f.pos.y, Math.hypot(foe.pos.x - f.pos.x, foe.pos.z - f.pos.z)) : 0;
                shots.push({ id: nextShot++, owner: f.i, move, x: f.pos.x + Math.sin(f.face) * 0.8, y: f.pos.y + 0.9, z: f.pos.z + Math.cos(f.face) * 0.8,
                    vx: Math.sin(f.face) * move.speed * Math.cos(aim), vy: move.speed * Math.sin(aim), vz: Math.cos(f.face) * move.speed * Math.cos(aim), life: move.life, element: f.def.element });
            }
            if (move.kind === 'trap') {
                const dx = foe.pos.x - f.pos.x, dz = foe.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, far = Math.min(d, move.reach);
                for (let n = 0; n < (move.count || 1); n++) {  // the first lands where the rival is, the rest around it
                    const a = f.face + n * 2.1, off = n ? move.spread : 0, delay = move.delay + n * 14;
                    traps.push({ owner: f.i, move, x: f.pos.x + dx / d * far + Math.sin(a) * off, y: foe.pos.y, z: f.pos.z + dz / d * far + Math.cos(a) * off, t: delay, delay, r: move.range, element: f.def.element });
                }
            }
            if (move.kind === 'blink') blink(f, move);
            if (move.kind === 'bloom') { f.shield = move.shield; f.shieldT = move.ticks; f.healing = move.ticks; f.healRate = move.heal / move.ticks; }
            if (move.kind === 'overdrive') f.boost = move.ticks;
            if (move.kind === 'burst' && move.shield) { f.shield = move.shield; f.shieldT = move.ticks; }  // Dome of Light
            if (move.kind === 'zone') zones.push({ owner: f.i, move, x: f.pos.x, y: f.pos.y, z: f.pos.z, r: move.range, t: move.ticks, element: f.def.element });
        }
        // Supernova drags the rival in while it gathers; an overdrive always drags them within reach
        const pull = move.pull || (f.over ? 12 : 0);
        if (pull && since < 0 && foe.state !== 'ko' && foe.safe <= 0) {
            const dx = f.pos.x - foe.pos.x, dz = f.pos.z - foe.pos.z, d = Math.hypot(dx, dz);
            if (d > 2 && d < pull) { foe.vel.x += dx / d * 0.85; foe.vel.z += dz / d * 0.85; }
        }
        if (since >= 0 && since < move.active) {
            if (move.kind === 'overdrive' || move.kind === 'zone') sweep(f, move, 1, move.range, move.arc);
            if (move.kind === 'blink' && move.mode === 'behind') sweep(f, move, 1, move.range, move.arc);
            if (move.kind === 'melee') sweep(f, move, scale, move.range, move.arc);
            if (move.kind === 'grab') sweep(f, move, 1, move.range, move.arc);
            if (move.kind === 'slam' && f.body.grounded && !f.shocked) {  // the blow lands when you do
                f.shocked = true;
                emit('slam', { who: f.i, at: { ...f.pos }, element: f.def.element, range: move.range });
                sweep(f, move, 1, move.range, move.arc);
                melt(f.pos, move.range);
            }
            if (move.kind === 'spin') { if (since % move.every === 0) f.hitDone = new Set(); sweep(f, move, 1, move.range, move.arc); if (since % move.every === 0) melt(f.pos, move.range); }
            if (move.kind === 'dash') {
                f.vel.x = Math.sin(f.face) * move.speed;
                f.vel.z = Math.cos(f.face) * move.speed;
                sweep(f, move, 1, move.range, move.arc);
                if (move.trail === 'ice' && since % 4 === 0 && f.body.grounded) patches.push({ x: f.pos.x, y: f.pos.y, z: f.pos.z, r: 0.9, t: 300 });
                else if (f.def.element === 'fire') melt(f.pos, 1);
            }
            if (move.kind === 'burst') { sweep(f, move, 1, move.range, move.arc); melt(f.pos, move.range); }
            if (move.kind === 'wave') {
                const reach = move.range * (since + 1) / move.active;
                sweep(f, move, 1, reach, move.arc);
                if (since === 0 && move.iceTicks) patches.push({ x: 0, y: 0, z: 0, r: ARENA.radius, t: move.iceTicks });  // Frost's wave freezes the floor; Eclipse does not
            }
        }
        if (f.move !== move) return;  // a perfect block staggered us part way through
        if (f.t >= end) { f.move = null; set(f, 'free'); f.chainUntil = tick + 24; }
    }

    // --- one fighter, one tick --------------------------------------------------------------------------------
    // A landed hit can be followed up at once: that is what makes a combo
    function followUp(f, move, pressed, use) {
        const moves = f.def.moves, grounded = f.body.grounded, key = f.moveKey;
        if (tick <= f.overUntil && f.ult >= RULES.ult && pressed('ultimate')) { use('ultimate'); return start(f, 'ultimate', moves.ultimate); }
        if (!f.landed || f.t < move.windup + 2 || f.finished) return false;
        // The next step of a power combo may cancel straight out of the last
        // The route furthest along gets the button
        for (const route of [...ROUTES[f.def.id]].sort((x, y) => progress(y.steps, f.trail) - progress(x.steps, f.trail))) {
            const done = progress(route.steps, f.trail), next = route.steps[done];
            if (!done || !next) continue;
            const button = STEP_BUTTON[next];
            if (!pressed(button) || f.cool[next] > 0 || f.energy < (moves[next].energy || 0)) continue;
            if ((next === 'slam' || next === 'air') ? grounded : next === 'launcher' || next === 'smash' ? !grounded : false) continue;
            if (next === 'air' && f.t < move.windup + 4) continue;
            if (key === 'light' && button === 'heavy') continue;  // the ordinary launcher and smash rule decides this one
            use(button);
            if (next === 'slam') f.vel.y = -moves.slam.dive;
            if (next === 'air') f.airHits++;
            if (next !== 'light') return start(f, next, moves[next]);
            f.chain = key === 'light' ? Math.min(f.chain + 1, moves.light.length - 1) : 0;
            return start(f, 'light', moves.light[f.chain]);
        }
        if (key === 'light' || key === 'heavy' || key === 'launcher') {
            for (const k of ['ultimate', 'special', 'signature']) {
                if (!pressed(k) || f.cool[k] > 0 || (k === 'ultimate' ? f.ult < RULES.ult : f.energy < (moves[k].energy || 0))) continue;
                use(k);
                return start(f, k, moves[k]);
            }
        }
        if (key === 'light' && grounded && pressed('heavy')) {
            use('heavy');
            const ender = f.chain === 0 ? 'launcher' : 'smash';
            return start(f, ender, moves[ender]);
        }
        if (key === 'launcher' && grounded && f.t >= move.windup + move.active && pressed('jump')) {
            use('jump');
            f.move = null;
            f.vel.y = RULES.jump * 1.12;
            f.airHits = 0;
            set(f, 'free');
            emit('jump', { who: f.i, air: false, at: { ...f.pos } });
            return true;
        }
        if (key === 'air' && !grounded && f.t >= move.windup + 4) {
            if (pressed('heavy')) { use('heavy'); f.vel.y = -moves.slam.dive; return start(f, 'slam', moves.slam); }
            if (pressed('light') && f.airHits < 2) { use('light'); f.airHits++; return start(f, 'air', moves.air); }
        }
        return false;
    }

    function control(f, input) {
        const foe = other(f), moves = f.def.moves, grounded = f.body.grounded;
        for (const b of BUTTONS) {
            if (input[b] && !f.prev[b]) f.buffer[b] = tick + 10;  // a press is remembered for a moment
            f.prev[b] = !!input[b];
        }
        const pressed = b => f.buffer[b] > tick;
        const use = b => { f.buffer[b] = 0; };
        const mag = Math.min(1, Math.hypot(input.mx, input.mz));
        const onIce = onPatch(f);
        const grip = !grounded ? RULES.airControl : onIce && f.def.element !== 'ice' ? 0.035 : 0.28;
        let wantX = 0, wantZ = 0, steer = grip;

        if (f.state === 'ko') steer = grounded ? 0.08 : 0;
        else if (f.state === 'frozen') { steer = 0.02; if (--f.t <= 0) set(f, 'free'); }
        else if (f.state === 'stun') {
            steer = grounded ? 0.09 : 0.01;
            f.t--;
            // Ground recovery: jump as you land from a big hit to get up at once
            if (pressed('jump') && grounded && f.t < 24) { use('jump'); f.t = 0; f.safe = 20; emit('recover', { who: f.i }); }
            if (f.t <= 0) { set(f, 'free'); f.combo = 0; }
        } else if (f.state === 'dodge') {
            f.t++;
            steer = 0.02;
            if (f.t >= RULES.dodge.ticks) set(f, 'free');
        } else if (f.state === 'attack') {
            const move = f.move;
            steer = move.kind === 'dash' && f.t >= move.windup && f.t < move.windup + move.active ? 0 : move.kind === 'spin' ? grip * 0.6 : grounded ? 0.14 : 0.04;
            if (move.kind === 'spin') { wantX = input.mx * f.def.speed * 0.5; wantZ = input.mz * f.def.speed * 0.5; }
            // A swing steps into a rival just out of reach, so attacks connect without pixel-perfect spacing
            if (move.kind === 'melee' && f.locked && f.t < move.windup) {
                const d = Math.hypot(foe.pos.x - f.pos.x, foe.pos.z - f.pos.z);
                if (d > move.range * 0.8 && d < move.range + 1.6) { wantX = Math.sin(f.face) * 7; wantZ = Math.cos(f.face) * 7; steer = 0.45; }
            }
            // A light attack chains into the next one once its swing has happened
            if (followUp(f, move, pressed, use)) { /* cancelled into the next move */ }
            else if (f.moveKey === 'light' && f.chain < moves.light.length - 1 && pressed('light') && f.t >= move.windup + move.active + 3) {
                use('light'); f.chain++; start(f, 'light', moves.light[f.chain]);
            } else runAttack(f, input);
        } else {
            if (f.state === 'block' && !input.block) set(f, 'free');
            const speed = f.def.speed * (f.boost > 0 ? 1.4 : 1) * (input.sprint ? RULES.sprint : 1) * (f.slow > 0 ? 0.55 : 1) * (f.state === 'block' ? 0.25 : 1);
            wantX = input.mx * speed;
            wantZ = input.mz * speed;
            if (f.locked) f.face = Math.atan2(foe.pos.x - f.pos.x, foe.pos.z - f.pos.z);
            else if (mag > 0.1) f.face = Math.atan2(input.mx, input.mz);

            if (pressed('dodge') && f.energy >= RULES.dodge.energy && (grounded || f.airDodge)) {
                use('dodge');
                f.energy -= RULES.dodge.energy;
                if (!grounded) f.airDodge = false;
                const a = mag > 0.1 ? Math.atan2(input.mx, input.mz) : f.face + Math.PI;
                f.vel.x = Math.sin(a) * RULES.dodge.speed;
                f.vel.z = Math.cos(a) * RULES.dodge.speed;
                if (!grounded) f.vel.y = 2;
                set(f, 'dodge');
                steer = 0;
                emit('dodge', { who: f.i });
            } else if (pressed('jump') && (grounded || f.airJumps > 0)) {
                use('jump');
                if (!grounded) f.airJumps--;
                f.vel.y = RULES.jump;
                set(f, 'free');
                emit('jump', { who: f.i, air: !grounded, at: { ...f.pos } });
            } else if (pressed('ultimate')) { use('ultimate'); if (f.ult >= RULES.ult) start(f, 'ultimate', moves.ultimate); else emit('denied', { who: f.i, why: 'ultimate' }); }
            else if (pressed('special')) { use('special'); start(f, 'special', moves.special); }
            else if (pressed('signature')) { use('signature'); start(f, 'signature', moves.signature); }
            else if (pressed('ranged')) { use('ranged'); start(f, 'ranged', moves.ranged); }
            else if (pressed('grab') && grounded) { use('grab'); start(f, 'grab', moves.grab); }
            else if (pressed('heavy')) {
                use('heavy');
                if (grounded) start(f, 'heavy', moves.heavy);
                else { f.vel.y = -moves.slam.dive; start(f, 'slam', moves.slam); }
            }
            else if (pressed('light')) {
                use('light');
                if (!grounded) { f.vel.y = Math.min(f.vel.y, -moves.air.dive * 0.4); f.airHits = 0; start(f, 'air', moves.air); }
                else { f.chain = tick < f.chainUntil && f.moveKey === 'light' ? (f.chain + 1) % moves.light.length : 0; start(f, 'light', moves.light[f.chain]); }
            } else if (input.block && grounded) {
                if (f.state !== 'block') { set(f, 'block'); f.blockSince = tick; emit('guard', { who: f.i }); }
            }
        }

        f.vel.x += (wantX - f.vel.x) * steer;
        f.vel.z += (wantZ - f.vel.z) * steer;
    }

    function physicsFor(f) {
        const was = f.body.grounded, fall = f.vel.y;
        if (!(f.body.grounded && f.vel.y <= 0)) f.vel.y = Math.max(-28, f.vel.y - RULES.gravity * TICK);
        else f.vel.y = -1;
        const after = f.body.move(f.vel.x, f.vel.y, f.vel.z);
        f.vel.x = after.x;
        f.vel.z = after.z;
        if (after.y < f.vel.y || f.body.grounded) f.vel.y = Math.min(f.vel.y, after.y);  // bumped a ceiling or landed
        f.pos = f.body.pos;
        if (!was && f.body.grounded) {
            f.airJumps = RULES.airJumps;
            f.airDodge = true;
            if (fall < -6) emit('land', { who: f.i, at: { ...f.pos }, surface: f.body.surface, hard: fall < -14 });
        }
        if (f.body.grounded && Math.hypot(f.pos.x - ARENA.pad.x, f.pos.z - ARENA.pad.z) < ARENA.pad.r && f.pos.y < 0.4) {
            f.vel.y = ARENA.pad.launch;
            f.body.grounded = false;
            f.airJumps = RULES.airJumps;
            emit('pad', { who: f.i, at: { ...f.pos } });
        }
        if (f.pos.y < ARENA.lavaY) {  // ring out: a splash, some damage, back to the middle
            emit('ringout', { who: f.i, at: { ...f.pos } });
            f.hp = Math.max(0, f.hp - RULES.ringOutDamage);
            f.move = null;
            f.vel = { x: 0, y: 0, z: 0 };
            f.body.place(ARENA.spawns[f.i].x * 0.4, 5, ARENA.spawns[f.i].z);
            f.pos = f.body.pos;
            f.safe = RULES.respawnSafe;
            if (f.hp <= 0 && winner === null) { winner = 1 - f.i; set(f, 'ko'); emit('ko', { who: f.i, winner }); }
            else if (f.state !== 'ko') set(f, 'free');
        }
    }

    function separate() {
        const [a, b] = fighters;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), min = RULES.radius * 2;
        if (d >= min || Math.abs(a.pos.y - b.pos.y) > 1.4) return;
        const push = (min - d) * 9, ux = d > 0.01 ? dx / d : 1, uz = d > 0.01 ? dz / d : 0;
        a.vel.x -= ux * push * 0.5; a.vel.z -= uz * push * 0.5;
        b.vel.x += ux * push * 0.5; b.vel.z += uz * push * 0.5;
    }

    function projectiles() {
        for (let i = shots.length - 1; i >= 0; i--) {
            const s = shots[i], owner = fighters[s.owner], foe = other(owner);
            const next = { x: s.x + s.vx * TICK, y: s.y + s.vy * TICK, z: s.z + s.vz * TICK };
            const wall = physics.cast(s, next);
            s.x = next.x; s.y = next.y; s.z = next.z;
            let gone = --s.life <= 0;
            if (Math.hypot(foe.pos.x - s.x, foe.pos.z - s.z) < RULES.radius + s.move.radius && s.y > foe.pos.y - 0.3 && s.y < foe.pos.y + 1.9) {
                const result = hurt(foe, owner, s.move, 1, { x: s.x - s.vx, y: s.y, z: s.z - s.vz });
                if (result !== 'miss') gone = true;
                if (result === 'hit' && s.move.zaps) {
                    const zap = { kind: 'zap', damage: s.move.zapDamage, knock: 0, lift: 0, stun: 20, stop: 2 };
                    for (let n = 1; n <= s.move.zaps; n++) zaps.push({ owner: s.owner, move: zap, t: n * 11 });
                }
            } else if (wall !== null) {
                for (const crate of physics.crates) {
                    const c = physics.crateState(crate);
                    if (c && Math.hypot(c.x - s.x, c.y - s.y, c.z - s.z) < 1.3) breakCrate(crate, c);
                }
                gone = true;
            }
            if (s.element === 'fire') melt(s, 0.2);
            if (gone) { emit('burst', { at: { x: s.x, y: s.y, z: s.z }, element: s.element }); shots.splice(i, 1); }
        }
        for (let i = traps.length - 1; i >= 0; i--) {
            const trap = traps[i];
            if (--trap.t > 0) continue;
            const owner = fighters[trap.owner], foe = other(owner);
            emit('strike', { at: { x: trap.x, y: trap.y, z: trap.z }, r: trap.r, element: trap.element, hold: trap.move.hold });
            if (Math.hypot(foe.pos.x - trap.x, foe.pos.z - trap.z) < trap.r && Math.abs(foe.pos.y - trap.y) < 1.8) hurt(foe, owner, trap.move, 1, trap);
            traps.splice(i, 1);
        }
        for (let i = zaps.length - 1; i >= 0; i--) {
            const z = zaps[i];
            if (--z.t > 0) continue;
            const owner = fighters[z.owner], foe = other(owner);
            emit('zap', { from: { ...owner.pos }, to: { ...foe.pos } });
            hurt(foe, owner, z.move);
            zaps.splice(i, 1);
        }
        for (let i = zones.length - 1; i >= 0; i--) {
            const z = zones[i], owner = fighters[z.owner], foe = other(owner);
            const within = f => Math.hypot(f.pos.x - z.x, f.pos.z - z.z) < z.r && Math.abs(f.pos.y - z.y) < 2.5;
            if (within(owner) && owner.state !== 'ko') owner.hp = Math.min(RULES.hp, owner.hp + z.move.heal / z.move.ticks);
            if (z.t % z.move.every === 0 && within(foe)) {
                foe.slow = Math.max(foe.slow, z.move.every);
                hurt(foe, owner, { kind: 'zone', damage: z.move.tick, knock: 0, lift: 0, stun: 0, stop: 1 }, 1, z);
            }
            if (--z.t <= 0) zones.splice(i, 1);
        }
        for (let i = patches.length - 1; i >= 0; i--) if (--patches[i].t <= 0) patches.splice(i, 1);
    }

    return {
        fighters, shots, traps, patches, zones,
        get winner() { return winner; },
        get tick() { return tick; },
        get frozenByHit() { return stopTicks; },
        step(inputs) {
            events = [];
            if (stopTicks > 0) {  // hit-stop: everything holds for a beat, presses are still remembered
                stopTicks--;
                for (const f of fighters) for (const b of BUTTONS) { if (inputs[f.i][b] && !f.prev[b]) f.buffer[b] = tick + 14; f.prev[b] = !!inputs[f.i][b]; }
                return events;
            }
            tick++;
            for (const f of fighters) {
                for (const k in f.cool) if (f.cool[k] > 0) f.cool[k] = Math.max(0, f.cool[k] - (f.boost > 0 ? 2 : 1));
                if (f.boost > 0) f.boost--;
                if (f.shieldT > 0 && --f.shieldT === 0) f.shield = 0;
                if (f.healing > 0) { f.healing--; if (f.state !== 'ko') f.hp = Math.min(RULES.hp, f.hp + f.healRate); }
                f.safe = Math.max(0, f.safe - 1);
                f.slow = Math.max(0, f.slow - 1);
                f.energy = Math.min(RULES.energy, f.energy + RULES.energyRegen);
                if (f.state !== 'block') f.guard = Math.min(RULES.guard, f.guard + RULES.guardRegen);
                else f.guard = Math.max(0, f.guard - 0.12);
                control(f, winner === null ? inputs[f.i] : emptyInput());
            }
            separate();
            physics.step();
            for (const f of fighters) physicsFor(f);
            projectiles();
            return events;
        },
    };
}

export { clamp, angleGap };
