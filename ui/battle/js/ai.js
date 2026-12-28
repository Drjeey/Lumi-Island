// The rival: looks at the match and presses the same buttons a player would. Difficulty changes its wits, not its health.
import { DIFFICULTY, ROUTES, RULES, extra } from './data.js';
import { emptyInput, progress, STEP_BUTTON } from './sim.js';

// The press that carries a power combo on from here, or null if now is not the moment
export function routePress(match, me, route) {
    const self = match.fighters[me], foe = match.fighters[1 - me];
    const go = button => { const input = emptyInput(); if (!self.prev[button]) input[button] = true; return input; };
    if (self.finished) return self.ult >= RULES.ult && match.tick <= self.overUntil ? go('ultimate') : null;
    const done = progress(route.steps, self.trail), next = route.steps[done];
    if (!done || !next || (foe.state !== 'stun' && foe.state !== 'frozen')) return null;
    const grounded = self.body.grounded;
    if (next === 'air' && self.moveKey === 'launcher' && self.state === 'attack') return self.landed ? go('jump') : null;
    // The first air hit waits until the jump has risen to meet the rival
    if (next === 'air' && self.state === 'free' && self.pos.y < Math.min(1.1, foe.pos.y)) return null;
    if (next === 'air' || next === 'slam') return grounded ? null : go(STEP_BUTTON[next]);
    return self.landed || self.state === 'free' ? go(STEP_BUTTON[next]) : null;
}

// Is there something underfoot at this spot: the deck, or a platform that is not far below
export function footing(match, pos, margin = 0.6) {
    if (match.arena.open) return pos.y > match.arena.lavaY + 3;  // nothing to stand on: only height counts
    if (match.tide && Math.hypot(pos.x, pos.z) < match.safeRadius - margin) return true;  // water holds you up
    if (Math.hypot(pos.x, pos.z) < match.safeRadius - margin) return pos.y > -0.6;
    const movers = match.movers();
    return match.arena.movers.some((m, i) => Math.abs(movers[i].x - pos.x) < m.hx - 0.2 && Math.abs(movers[i].z - pos.z) < m.hz - 0.2 && pos.y > movers[i].y - 0.2);
}

export function createRival(level, random = Math.random) {
    const d = DIFFICULTY[level] || DIFFICULTY.normal;
    let plan = emptyInput(), next = 0, seen = null, seenAt = 0, guardUntil = 0, strafe = 1;
    let route = null, hits = 0, escaped = false, beat = 0;
    // Jump tapped while there is a jump to spend, then held, which flies
    const climb = (input, self) => { beat++; input.jump = self.body.grounded || self.airJumps > 0 ? beat % 16 < 2 : true; return input; };

    // Open air: the same wits in three directions. Climb and sink to meet the rival, and go for crystals when spent
    function fly(match, me) {
        const self = match.fighters[me], foe = match.fighters[1 - me], now = match.tick, go = emptyInput();
        if (self.state === 'stun') {
            if (self.combo >= RULES.escape.after && !escaped) { escaped = true; if (random() < d.dodge * 1.5) go.dodge = true; }
            return go;
        }
        escaped = false;
        if (!d.chase) { go.jump = self.pos.y < 2.5; return go; }  // the dummy only holds itself up
        const out = Math.hypot(self.pos.x, self.pos.z);
        let aim = foe.pos, seeking = false;
        if (self.stamina < 35) {
            let best = 1e9;
            for (const c of match.crystals) {
                const far = Math.hypot(c.x - self.pos.x, c.y - self.pos.y, c.z - self.pos.z);
                if (!c.away && far < best) { best = far; aim = { x: c.x, y: c.y - self.def.body.chest, z: c.z }; seeking = true; }
            }
        }
        const dx = aim.x - self.pos.x, dz = aim.z - self.pos.z, up = aim.y - self.pos.y, flat = Math.hypot(dx, dz) || 0.01;
        const size = extra(self.def) + extra(foe.def), near = !seeking && flat < 2.1 + size && Math.abs(up) < 1.6;
        if (flat > (seeking ? 0.3 : 1.7 + size)) { go.mx = dx / flat * d.chase; go.mz = dz / flat * d.chase; }
        if (out > match.arena.radius - 1) { go.mx = -self.pos.x / out; go.mz = -self.pos.z / out; }
        if (up > 0.7 || self.pos.y < match.arena.lavaY + 4) go.jump = true;
        else if (up < -0.9 && self.pos.y > 0) go.block = true;
        // Guard against what is coming, after this level's reaction time
        const threat = (foe.state === 'attack' && Math.hypot(foe.pos.x - self.pos.x, foe.pos.y - self.pos.y, foe.pos.z - self.pos.z) < (foe.move.range || 2) + 1.4)
            || match.shots.some(s => s.owner !== me && Math.hypot(s.x - self.pos.x, s.y - self.pos.y, s.z - self.pos.z) < 5);
        if (threat && seen === null) { seen = random(); seenAt = now; }
        if (!threat) seen = null;
        if (seen !== null && seen >= 0 && now - seenAt >= d.react && self.state === 'free') {
            const roll = seen;
            seen = -1;
            if (roll < d.dodge) { go.dodge = !self.prev.dodge; go.mx = -dz / flat * strafe; go.mz = dx / flat * strafe; return go; }
            if (roll < d.dodge + d.block) guardUntil = now + 26;
        }
        if (now < guardUntil) { const hold = emptyInput(); hold.block = true; return hold; }
        if (seeking || foe.state === 'ko' || now < next) return go;
        next = now + d.think;
        if (random() < 0.3) strafe = -strafe;
        if (random() >= d.attack) return go;
        const special = random() < d.special, apart = flat;
        const fits = key => { const m = self.def.moves[key]; return apart >= m.ai[0] && apart <= m.ai[1] + size && Math.abs(up) < 1.8 && !self.cool[key] && self.energy >= (m.energy || 0); };
        let button = null;
        if (special && self.ult >= 100 && fits('ultimate')) button = 'ultimate';
        else if (special && fits('special') && (self.def.moves.special.kind !== 'bloom' || self.hp < 80)) button = 'special';
        else if (special && fits('signature')) button = 'signature';
        else if (near && foe.state === 'block') button = 'grab';
        else if (near) button = random() < 0.25 ? 'heavy' : 'light';
        else if (flat > 4 && self.energy > 30) button = 'ranged';
        if (button && !self.prev[button]) go[button] = true;
        return go;
    }

    return function think(match, me) {
        const self = match.fighters[me], foe = match.fighters[1 - me], now = match.tick;
        const dx = foe.pos.x - self.pos.x, dz = foe.pos.z - self.pos.z, dist = Math.hypot(dx, dz) || 0.01;
        const toX = dx / dist, toZ = dz / dist;
        const press = k => { plan[k] = true; };

        if (match.arena.open) return fly(match, me);
        // Over the drop: nothing else matters until there is ground underfoot
        const out = Math.hypot(self.pos.x, self.pos.z);
        if (!self.body.grounded && self.state !== 'stun' && !footing(match, self.pos, 1) && (self.vel.y < 1 || self.flying)) {
            const back = emptyInput();
            back.mx = -self.pos.x / (out || 1); back.mz = -self.pos.z / (out || 1);
            return climb(back, self);
        }
        // The floor is about to go: get off the part that is going
        if (match.ground.warning && out > match.safeRadius - 0.8 && self.state === 'free' && d.chase) {
            const go = emptyInput();
            go.mx = -self.pos.x / out; go.mz = -self.pos.z / out;
            return go;
        }
        // Swimming: make for the rival. Leap out from the surface, rise from the deep, dive after one below
        if (self.swim && self.state === 'free') {
            beat++;
            const go = emptyInput();
            const near = dist < 2.2 + extra(self.def) + extra(foe.def), dry = !foe.swim;
            const depth = match.tide.level - self.pos.y;
            if (out > match.safeRadius - 1.6) { go.mx = -self.pos.x / out; go.mz = -self.pos.z / out; }
            else { go.mx = toX * d.chase; go.mz = toZ * d.chase; }
            if (d.chase && foe.pos.y < self.pos.y - 0.7) go.block = true;
            else if (d.chase && (depth > RULES.swim.float + 0.35 || dry && dist < 6)) go.jump = depth > RULES.swim.float + 0.35 || beat % 16 < 2;
            if (near && foe.state !== 'ko' && random() < d.attack * 0.06) go[random() < d.special ? 'heavy' : 'light'] = true;
            else if (dist > 5 && self.energy > 30 && random() < d.attack * 0.02) go.ranged = true;
            return go;
        }
        // Juggled: the better rivals break out
        if (self.body.grounded) escaped = false;
        else if (self.state === 'stun' && self.combo >= RULES.escape.after && !escaped) {
            escaped = true;
            if (random() < d.dodge * 1.5) { const go = emptyInput(); go.dodge = true; return go; }
        }

        // Defence: notice an attack, and only react after this level's reaction time
        const threat = (foe.state === 'attack' && dist < (foe.move.reach || foe.move.range || 2) + 1.6)
            || match.shots.some(s => s.owner !== me && Math.hypot(s.x - self.pos.x, s.z - self.pos.z) < 5)
            || match.traps.some(t => t.owner !== me && Math.hypot(t.x - self.pos.x, t.z - self.pos.z) < t.r + 0.5);
        if (threat && seen === null) { seen = random(); seenAt = now; }
        if (!threat) seen = null;
        if (seen !== null && seen >= 0 && now - seenAt >= d.react && self.state === 'free') {
            const trapped = match.traps.some(t => t.owner !== me && Math.hypot(t.x - self.pos.x, t.z - self.pos.z) < t.r + 0.5);
            const roll = seen;
            seen = -1;  // one answer per threat
            if (roll < d.dodge || (trapped && roll < d.dodge + d.block)) { plan = emptyInput(); plan.mx = -toZ * strafe; plan.mz = toX * strafe; press('dodge'); next = now + 12; return plan; }
            if (roll < d.dodge + d.block) guardUntil = now + 26;
        }
        if (now < guardUntil) { const hold = emptyInput(); hold.block = true; return hold; }

        // A hard rival sometimes sets off on one of its power combos, and sees it through
        if (d === DIFFICULTY.hard) {
            if (self.trail.length < hits || !self.trail.length) route = null;
            if (self.trail.length === 1 && hits !== 1) route = random() < 0.6 ? ROUTES[self.def.id][random() < 0.5 ? 0 : 1] : null;
            hits = self.trail.length;
            const press = route && routePress(match, me, route);
            if (press) { next = now; return press; }
            // Mid-combo, wait for the next step rather than mash over it
            if (route && !self.finished && foe.state === 'stun' && (self.state === 'attack' || !self.body.grounded)) return emptyInput();
        }

        // Follow a hit that landed: a combo ender, or jump after a launcher. Better rivals do it more often
        if (self.state === 'attack' && self.landed && self.t === self.move.windup + self.move.active) {
            if (self.moveKey === 'light' && self.chain > 0 && random() < d.special) { const go = emptyInput(); go.heavy = true; return go; }
            if (self.moveKey === 'launcher' && random() < d.special) { const go = emptyInput(); go.jump = true; next = now; return go; }
        }

        // A rival high above is chased up, and struck there
        const up = foe.pos.y - self.pos.y;
        if (d.chase && self.state === 'free' && foe.state !== 'ko' && dist < 7 && (up > 2 || up > 0.6 && !self.body.grounded)) {
            const go = emptyInput(); go.mx = toX * d.chase; go.mz = toZ * d.chase;
            if (up < 1.4 && dist < 2.4 + extra(self.def) + extra(foe.def) && !self.body.grounded && random() < d.attack * 0.2) go.light = !self.prev.light;
            return climb(go, self);
        }

        // A button is only a press if it was up the tick before, so plans let go after two ticks
        if (now < next) {
            if (now > next - d.think + 2) for (const k of ['light', 'ranged', 'signature', 'special', 'ultimate', 'grab', 'jump', 'dodge']) plan[k] = false;
            return plan;
        }
        next = now + d.think;
        plan = emptyInput();
        if (random() < 0.3) strafe = -strafe;
        const attack = random() < d.attack;

        // Do not walk off the edge. From a platform, jump for the deck
        const onDeck = out < match.safeRadius + 0.6;
        if (out > match.safeRadius - 2.2 && (onDeck || Math.hypot(foe.pos.x, foe.pos.z) < match.safeRadius)) {
            plan.mx = -self.pos.x / out; plan.mz = -self.pos.z / out;
            if (!onDeck || !self.body.grounded) press('jump');
            return plan;
        }
        if (!onDeck) { if (dist < 2.4) press('light'); return plan; }  // wait on the platform rather than walk off it
        if (dist > 2 + extra(self.def) + extra(foe.def)) { plan.mx = toX * d.chase; plan.mz = toZ * d.chase; plan.sprint = dist > 6 && d.chase > 0.8; }
        else if (d.chase) { plan.mx = -toZ * strafe * 0.5; plan.mz = toX * strafe * 0.5; }
        if (foe.pos.y > self.pos.y + 1.2 && dist < 6 && self.body.grounded && d.chase) press('jump');
        if (!attack || foe.state === 'ko') return plan;

        const special = random() < d.special;
        const size = extra(self.def) + extra(foe.def);  // big bodies meet further apart
        const fits = key => { const m = self.def.moves[key]; return dist >= m.ai[0] && dist <= m.ai[1] + size && !self.cool[key] && self.energy >= (m.energy || 0); };
        if (special && self.ult >= 100 && fits('ultimate')) press('ultimate');
        else if (special && fits('special') && (self.def.moves.special.kind !== 'bloom' || self.hp < 80)) press('special');
        else if (special && fits('signature')) press('signature');
        else if (dist < 1.5 + size && foe.state === 'block') press('grab');
        else if (dist < 2.1 + size) { if (random() < 0.2) { plan.heavy = true; } else press('light'); }
        else if (dist > 5 && self.energy > 30) press('ranged');
        return plan;
    };
}
