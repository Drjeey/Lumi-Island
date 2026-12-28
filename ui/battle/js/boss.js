// Boss fights: the Gate Warden's mind and rules. No drawing in it; sim.js runs it in place of a player's input.
// Every attack marks its area first, and the hit test reads that same area, so what is marked is what hurts.
import { RULES, TICK } from './data.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export const BOSS = {
    hp: 360, marks: [360, 240, 120],  // health at the start of each phase: the checkpoints
    scene: 180, intro: 130, skipAfter: 30,
    lock: 16,  // ticks before a blow lands when its mark stops following you
    stagger: { full: 100, perDamage: 1.5, parry: 30, decay: 5, after: 120, ticks: 210, finisher: 34, more: 1.25, bare: 1.5 },
    fall: { every: [0, 250, 330], wind: 66, r: 1.6, damage: 10 },
    pause: [42, 34, 24],  // breathing space between attacks, by phase
    haste: [1, 1, 0.85],
    leapHigh: 4.5,  // metres at the top of Falling Gate
};

// warn: 'block' can be blocked or parried, 'dodge' cannot
export const ATTACKS = {
    swipe: { name: 'Shield Sweep', warn: 'block', from: 1, near: true, windup: 44, active: 8, recover: 46, damage: 12, knock: 9, lift: 2, stun: 22, stop: 6, r: 4.2, arc: 2.5 },
    bash: { name: 'Gate Hammer', warn: 'block', from: 1, near: true, windup: 52, active: 8, recover: 56, damage: 16, knock: 7, lift: 6, stun: 30, stop: 9, r: 1.9, ahead: 2.6 },
    charge: { name: 'Wall Charge', warn: 'dodge', from: 1, near: false, windup: 56, active: 22, recover: 62, damage: 18, knock: 13, lift: 6, stun: 34, stop: 10, len: 11, width: 2.6 },
    quake: { name: 'Ground Break', warn: 'dodge', from: 2, near: true, windup: 62, active: 10, recover: 54, damage: 20, knock: 12, lift: 8, stun: 36, stop: 10, r: 5.6, low: true },
    throw: { name: 'Homing Shield', warn: 'block', from: 2, near: false, windup: 46, active: 72, recover: 34, damage: 11, knock: 6, lift: 2, stun: 20, stop: 5, len: 12, width: 1.8 },
    leap: { name: 'Falling Gate', warn: 'dodge', from: 3, near: false, windup: 46, active: 36, recover: 58, damage: 22, knock: 11, lift: 9, stun: 38, stop: 12, r: 3.4, low: true },
};

// Is a spot inside a marked area? The arena draws exactly these shapes
export function inArea(a, x, z) {
    const dx = x - a.x, dz = z - a.z;
    if (a.shape === 'circle') return Math.hypot(dx, dz) <= a.r;
    if (a.shape === 'arc') return Math.hypot(dx, dz) <= a.r && (Math.hypot(dx, dz) < 0.01 || gap(Math.atan2(dx, dz), a.face) <= a.arc / 2);
    const along = dx * Math.sin(a.face) + dz * Math.cos(a.face), across = dx * Math.cos(a.face) - dz * Math.sin(a.face);
    return along >= 0 && along <= a.len && Math.abs(across) <= a.width / 2;
}

export function createBoss({ self, hero, arena, ground, physics, hurt, emit, seed = 7, phase = 1, intro = true, mercy = 1 }) {
    let roll = seed >>> 0 || 1;
    const random = () => (roll = (Math.imul(roll, 1664525) + 1013904223) >>> 0) / 4294967296;
    const set = (state, t = 0) => { self.state = state; self.t = t; };
    const haste = () => BOSS.haste[brain.phase - 1];
    let wait = 60, last = '', fallIn = 120, hitAt = 0, passed = [false, false], tick = 0;

    const brain = {
        phase, scene: intro ? BOSS.intro : 0, sceneLong: BOSS.intro, stagger: 0, staggered: false, finished: false,
        attack: null, area: null, hazards: [], shield: null,
    };
    self.maxHp = BOSS.hp;
    self.hp = BOSS.marks[phase - 1];
    if (phase === 3) {  // picked up from the last checkpoint: the outer floor is already gone
        ground.radius = ground.next = arena.collapse.radii[0];
        ground.stage = 1;
        physics.setFloor(ground.radius);
    }

    const edge = () => (ground.warning ? ground.next : ground.radius) - self.def.body.radius - 0.3;
    const toHero = () => Math.atan2(hero.pos.x - self.pos.x, hero.pos.z - self.pos.z);
    const apart = () => Math.hypot(hero.pos.x - self.pos.x, hero.pos.z - self.pos.z);
    // How far a straight path can go from here before it leaves the floor
    function reach(face, most) {
        const sx = Math.sin(face), sz = Math.cos(face), b = self.pos.x * sx + self.pos.z * sz;
        const c = self.pos.x * self.pos.x + self.pos.z * self.pos.z - edge() * edge();
        return clamp(-b + Math.sqrt(Math.max(0, b * b - c)), 1, most);
    }

    function mark(key) {
        const a = ATTACKS[key], face = self.face, x = self.pos.x, z = self.pos.z;
        if (key === 'swipe') return { shape: 'arc', x, z, face, r: a.r, arc: a.arc };
        if (key === 'bash') return { shape: 'circle', x: x + Math.sin(face) * a.ahead, z: z + Math.cos(face) * a.ahead, r: a.r };
        if (key === 'quake') return { shape: 'circle', x, z, r: a.r };
        if (key === 'leap') {
            const d = Math.hypot(hero.pos.x, hero.pos.z), k = d > edge() ? edge() / d : 1;
            return { shape: 'circle', x: hero.pos.x * k, z: hero.pos.z * k, r: a.r };
        }
        return { shape: 'line', x, z, face, len: key === 'charge' ? reach(face, a.len) : a.len, width: a.width };
    }

    function choose() {
        const near = apart() < 4.6;
        let pool = Object.keys(ATTACKS).filter(k => ATTACKS[k].from <= brain.phase && ATTACKS[k].near === near);
        if (pool.length > 1) pool = pool.filter(k => k !== last);
        return pool[Math.floor(random() * pool.length)];
    }

    function begin(key) {
        const a = ATTACKS[key], windup = Math.round(a.windup * haste());
        last = key;
        self.face = toHero();
        self.move = { ...a, key, kind: 'boss', windup, unblockable: a.warn === 'dodge' };
        self.moveKey = '';
        set('attack');
        brain.attack = key;
        brain.area = { ...mark(key), warn: a.warn, at: 0, of: windup };
        passed = [false, false];
        emit('warn', { warn: a.warn, key, name: a.name, at: { ...self.pos } });
    }

    function strike(area, move, from) {
        if (!inArea(area, hero.pos.x, hero.pos.z) || hero.pos.y > (move.low ? 1.3 : 3.2)) return 'miss';
        return hurt(hero, self, move, mercy, from);
    }

    function rest() {
        set('free');
        self.move = null;
        brain.attack = brain.area = brain.shield = null;
        wait = Math.round(BOSS.pause[brain.phase - 1] * (0.8 + random() * 0.4));
    }

    function attack() {
        const m = self.move, key = m.key, t = ++self.t, a = brain.area;
        if (t <= m.windup) {
            a.at = t;
            // The mark follows until just before the blow, then holds still so it can be read and escaped
            if (t < m.windup - BOSS.lock) {
                if (key !== 'quake') self.face += Math.atan2(Math.sin(toHero() - self.face), Math.cos(toHero() - self.face)) * 0.12;
                Object.assign(a, mark(key));
            }
            if (t === m.windup) emit('bossblow', { key, at: { x: a.x, y: 0, z: a.z } });
        }
        const s = t - m.windup;  // ticks since the blow began
        if (s >= 0 && s < m.active) {
            if (key === 'swipe' || key === 'bash' || key === 'quake') {
                if (s === 0) strike(a, m, key === 'bash' ? a : self.pos);
            } else if (key === 'charge') {
                const run = a.len / (m.active * TICK), done = a.len * (s + 1) / m.active;
                self.vel.x = Math.sin(a.face) * run;
                self.vel.z = Math.cos(a.face) * run;
                if (!passed[0] && strike({ ...a, len: Math.min(a.len, done + 1.2) }, m, self.pos) !== 'miss') passed[0] = true;
            } else if (key === 'leap') {
                const left = (m.active - s) * TICK;
                // A high arc, well over anyone's head, so only the landing can touch you
                const high = n => BOSS.leapHigh * 4 * (n / m.active) * (1 - n / m.active);
                self.vel.y = (high(s + 1) - high(s)) / TICK + RULES.gravity * TICK;
                if (s === 0) self.body.grounded = false;
                self.vel.x = (a.x - self.pos.x) / left;
                self.vel.z = (a.z - self.pos.z) / left;
            } else if (key === 'throw') {
                const half = m.active / 2, back = s >= half ? 1 : 0, u = back ? 1 - (s - half) / half : s / half, along = a.len * u;
                brain.shield = { x: a.x + Math.sin(a.face) * along, z: a.z + Math.cos(a.face) * along, back: !!back };
                const at = (hero.pos.x - a.x) * Math.sin(a.face) + (hero.pos.z - a.z) * Math.cos(a.face);
                if (!passed[back] && Math.abs(at - along) < 1) {
                    if (strike(a, m, back ? { x: a.x + Math.sin(a.face) * a.len, y: 0, z: a.z + Math.cos(a.face) * a.len } : self.pos) !== 'miss') passed[back] = true;
                }
            }
        }
        if (s === m.active) {
            self.vel.x = self.vel.z = 0;
            brain.shield = null;
            if (key === 'leap') { strike(a, m, a); emit('rockfall', { at: { x: a.x, y: 0, z: a.z }, r: a.r, big: true }); }
            brain.area = null;
        }
        if (t >= m.windup + m.active + m.recover) rest();
    }

    function falling() {
        for (let i = brain.hazards.length - 1; i >= 0; i--) {
            const h = brain.hazards[i];
            if (++h.at < h.of) continue;
            emit('rockfall', { at: { x: h.x, y: 0, z: h.z }, r: h.r });
            if (inArea(h, hero.pos.x, hero.pos.z) && hero.pos.y < 2.6) hurt(hero, self, { kind: 'zap', damage: BOSS.fall.damage, knock: 3, lift: 3, stun: 22, stop: 4, unblockable: true }, mercy, h);
            brain.hazards.splice(i, 1);
        }
        const every = BOSS.fall.every[brain.phase - 1];
        if (!every || brain.staggered || self.state === 'ko' || --fallIn > 0) return;
        fallIn = every;
        brain.hazards.push({ shape: 'circle', warn: 'dodge', x: hero.pos.x, z: hero.pos.z, r: BOSS.fall.r, at: 0, of: BOSS.fall.wind });
        emit('warn', { warn: 'dodge', key: 'fall', name: 'Falling stone', at: { ...hero.pos } });
    }

    function next() {
        brain.phase++;
        brain.scene = brain.sceneLong = BOSS.scene;
        brain.stagger = 0;
        brain.staggered = brain.finished = false;
        brain.hazards.length = 0;
        rest();
        fallIn = 150;
        self.safe = hero.safe = brain.scene;
        // Both walk back to their places, so the change to the arena catches no one out
        for (const [f, i] of [[hero, 0], [self, 1]]) {
            const at = arena.spawns[i];
            f.body.place(at.x, 0.05, at.z);
            f.pos = f.body.pos;
            f.vel = { x: 0, y: 0, z: 0 };
            f.face = i ? 0 : Math.PI;
        }
        hero.move = null;
        hero.state = 'free';
        hero.hp = Math.min(RULES.hp, hero.hp + 25);
        if (brain.phase === 3) {
            ground.next = arena.collapse.radii[0];
            ground.warning = Math.round(arena.collapse.warn / TICK);
            emit('crack', { radius: ground.next, from: ground.radius });
        }
        emit('phase', { phase: brain.phase });
    }

    // The player's inputs pass through here: during a cutscene they only skip it
    brain.begin = begin;  // for tests: start a chosen attack now
    brain.hear = input => {
        if (!brain.scene) return input;
        const press = input.jump || input.light || input.dodge;
        if (press && brain.sceneLong - brain.scene >= BOSS.skipAfter && brain.scene > 1) brain.scene = 1;
        return null;
    };

    brain.step = () => {
        tick++;
        if (self.state === 'ko') { self.vel.x *= 0.9; self.vel.z *= 0.9; brain.area = brain.shield = null; brain.hazards.length = 0; return; }
        if (brain.scene) {
            self.vel.x = self.vel.z = 0;
            self.face = toHero();
            if (--brain.scene === 0) { self.safe = 0; hero.safe = Math.min(hero.safe, 30); emit('sceneEnd', { phase: brain.phase }); }
            return;
        }
        if (brain.phase < 3 && self.hp <= BOSS.marks[brain.phase]) return next();
        falling();
        if (brain.staggered) {
            self.vel.x *= 0.8; self.vel.z *= 0.8;
            if (++self.t >= BOSS.stagger.ticks) { brain.staggered = brain.finished = false; brain.stagger = 0; rest(); }
            return;
        }
        if (tick - hitAt > BOSS.stagger.after) brain.stagger = Math.max(0, brain.stagger - BOSS.stagger.decay * TICK);
        if (self.state === 'attack') {
            if (self.move.key !== 'charge' && self.move.key !== 'leap') { self.vel.x *= 0.7; self.vel.z *= 0.7; }
            else if (self.t < self.move.windup || self.t >= self.move.windup + self.move.active) { self.vel.x *= 0.7; self.vel.z *= 0.7; }
            return attack();
        }
        self.face = toHero();
        // Walks you down, and never off the floor
        const d = apart(), go = d > 3.2 && hero.state !== 'ko' ? self.def.speed * (self.slow > 0 ? 0.6 : 1) : 0;
        let wx = Math.sin(self.face) * go, wz = Math.cos(self.face) * go;
        const out = Math.hypot(self.pos.x, self.pos.z);
        if (out > edge()) { wx = -self.pos.x / out * self.def.speed; wz = -self.pos.z / out * self.def.speed; }
        self.vel.x += (wx - self.vel.x) * 0.15;
        self.vel.z += (wz - self.vel.z) * 0.15;
        if (--wait <= 0 && hero.state !== 'ko') begin(choose());
    };

    function fill(amount) {
        if (brain.staggered || self.state === 'ko' || brain.scene) return;
        hitAt = tick;
        brain.stagger = Math.min(BOSS.stagger.full, brain.stagger + amount);
        if (brain.stagger < BOSS.stagger.full) return;
        rest();
        brain.staggered = true;
        set('stagger');
        emit('stagger', { at: { ...self.pos } });
    }

    // What a blow on the Warden is worth. It never flinches: hits build the stagger bar instead
    brain.take = (damage, key) => {
        let finisher = false;
        if (brain.staggered) {
            damage *= BOSS.stagger.more;
            if (!brain.finished && ['heavy', 'smash', 'launcher', 'slam'].includes(key)) {
                brain.finished = finisher = true;
                damage += BOSS.stagger.finisher;
                self.t = Math.max(self.t, BOSS.stagger.ticks - 50);
            }
        } else fill(damage * BOSS.stagger.perDamage * (brain.shield ? BOSS.stagger.bare : 1));
        // One phase at a time: a blow cannot carry the health past the next checkpoint
        const floor = brain.phase < 3 ? BOSS.marks[brain.phase] : 0;
        return { damage: Math.min(damage, self.hp - floor), finisher };
    };
    brain.parried = () => fill(BOSS.stagger.parry);

    return brain;
}
