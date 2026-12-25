// The rival: looks at the match and presses the same buttons a player would. Difficulty changes its wits, not its health.
import { ARENA, DIFFICULTY, ROUTES, RULES } from './data.js';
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

export function createRival(level, random = Math.random) {
    const d = DIFFICULTY[level] || DIFFICULTY.normal;
    let plan = emptyInput(), next = 0, seen = null, seenAt = 0, guardUntil = 0, strafe = 1;
    let route = null, hits = 0;

    return function think(match, me) {
        const self = match.fighters[me], foe = match.fighters[1 - me], now = match.tick;
        const dx = foe.pos.x - self.pos.x, dz = foe.pos.z - self.pos.z, dist = Math.hypot(dx, dz) || 0.01;
        const toX = dx / dist, toZ = dz / dist;
        const press = k => { plan[k] = true; };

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

        // A button is only a press if it was up the tick before, so plans let go after two ticks
        if (now < next) {
            if (now > next - d.think + 2) for (const k of ['light', 'ranged', 'signature', 'special', 'ultimate', 'grab', 'jump', 'dodge']) plan[k] = false;
            return plan;
        }
        next = now + d.think;
        plan = emptyInput();
        if (random() < 0.3) strafe = -strafe;
        const attack = random() < d.attack;

        // Do not walk off the edge
        const out = Math.hypot(self.pos.x, self.pos.z);
        if (out > ARENA.radius - 2.2) {
            plan.mx = -self.pos.x / out; plan.mz = -self.pos.z / out;
            if (!self.body.grounded) press('jump');
            return plan;
        }
        if (dist > 2) { plan.mx = toX * d.chase; plan.mz = toZ * d.chase; plan.sprint = dist > 6 && d.chase > 0.8; }
        else if (d.chase) { plan.mx = -toZ * strafe * 0.5; plan.mz = toX * strafe * 0.5; }
        if (foe.pos.y > self.pos.y + 1.2 && dist < 6 && self.body.grounded && d.chase) press('jump');
        if (!attack || foe.state === 'ko') return plan;

        const special = random() < d.special;
        const fits = key => { const m = self.def.moves[key]; return dist >= m.ai[0] && dist <= m.ai[1] && !self.cool[key] && self.energy >= (m.energy || 0); };
        if (special && self.ult >= 100 && fits('ultimate')) press('ultimate');
        else if (special && fits('special') && (self.def.moves.special.kind !== 'bloom' || self.hp < 80)) press('special');
        else if (special && fits('signature')) press('signature');
        else if (dist < 1.5 && foe.state === 'block') press('grab');
        else if (dist < 2.1) { if (random() < 0.2) { plan.heavy = true; } else press('light'); }
        else if (dist > 5 && self.energy > 30) press('ranged');
        return plan;
    };
}
