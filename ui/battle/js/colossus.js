// The Stone Colossus: a giant too big to fight head on. It is hurt only at its weak points: the fists while they
// are stuck in the floor, then the cores on its shoulders, then its heart, both reached by climbing the ledges
// that are its arms and ribs. Same shape as boss.js, so the match, the bars and the marks treat them alike.
import { RULES, TICK } from './data.js';
import { BOSS, inArea } from './boss.js';
import { SERPENT } from './serpent.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ledge = (x, y, z, hx = 1.3, hz = 1.3) => ({ x, y, z, hx, hy: 0.25, hz });

export const COLOSSUS = {
    kind: 'colossus',
    torso: { x: 0, y: 5, z: -11.6, hx: 4.5, hy: 5, hz: 1.7 },
    // Each step is 1.7 m above the last: one double jump, or a short flight
    ledges: [[], [],
        [-1, 1].flatMap(s => [ledge(s * 7.2, 1.5, -4.5), ledge(s * 6.6, 3.2, -7.2), ledge(s * 3.8, 4.9, -8.6, 1.4, 1.2)]),
        [...[-1, 1].flatMap(s => [ledge(s * 4.2, 1.5, -4.6), ledge(s * 2.6, 3.2, -7.2, 1.3, 1.2)]), ledge(0, 4.9, -8.6, 1.2, 1.1)]],
    points: [
        { id: 'fistL', say: 'Fist broken', phase: 1, side: -1, limb: 0, hp: 60 }, { id: 'fistR', say: 'Fist broken', phase: 1, side: 1, limb: 1, hp: 60 },
        { id: 'coreL', say: 'Core broken', phase: 2, side: -1, hp: 60, x: -3.8, y: 5.15, z: -9 }, { id: 'coreR', say: 'Core broken', phase: 2, side: 1, hp: 60, x: 3.8, y: 5.15, z: -9 },
        { id: 'heart', say: 'The heart breaks', phase: 3, side: 0, hp: 120, x: 0, y: 5.15, z: -9 },
    ],
    limbs: [{ side: -1, x: -6.2, y: 5.5, z: -7.5 }, { side: 1, x: 6.2, y: 5.5, z: -7.5 }],  // where the fists wait
    limbKey: 'slam',
    moves: [[], ['slam', 'sweep'], ['quake', 'bolt', 'bolt', 'sweep'], ['quake', 'bolt', 'bolt', 'sweep']],
    stuck: 270,  // ticks a fist stays in the floor after a slam
    pause: [0, 75, 60, 46],
    fall: [0, 0, 280, 230],
    fallName: 'Falling stone',
};

export const BLOWS = {
    slam: { name: 'Mountain Fist', limb: true, warn: 'dodge', windup: 70, active: 6, recover: 20, damage: 22, knock: 7, lift: 8, stun: 36, stop: 11, r: 2.8 },
    sweep: { name: 'Arm Sweep', line: true, warn: 'block', windup: 62, active: 30, recover: 30, damage: 16, knock: 10, lift: 4, stun: 26, stop: 7, width: 3.2, low: true },
    quake: { name: 'Earthshake', fixed: true, warn: 'dodge', windup: 84, active: 8, recover: 46, damage: 18, knock: 8, lift: 9, stun: 34, stop: 10, r: 17, low: true },
    bolt: { name: 'Rune Glare', warn: 'block', windup: 56, active: 6, recover: 34, damage: 14, knock: 7, lift: 3, stun: 24, stop: 6, r: 1.8 },
};
COLOSSUS.blows = BLOWS;

export const GIANTS = { colossus: COLOSSUS, serpent: SERPENT };

export function createColossus({ self, hero, arena, ground, physics, hurt, emit, seed = 7, phase = 1, intro = true, mercy = 1 }) {
    let roll = seed >>> 0 || 1;
    const random = () => (roll = (Math.imul(roll, 1664525) + 1013904223) >>> 0) / 4294967296;
    const spec = GIANTS[self.def.id], blows = spec.blows;
    const points = spec.points.map(p => ({ ...p, max: p.hp, hp: p.phase < phase ? 0 : p.hp, x: p.x || 0, y: p.y || 0, z: p.z || 0 }));
    // The parts that come down to strike, and carry a weak point with them: two fists, or one head
    const fists = spec.limbs.map((home, i) => ({ side: home.side, home, point: points.find(p => p.limb === i), mode: 'up', t: 0, x: home.x, y: home.y, z: home.z }));
    // The water's height, and the height of whatever is stood on at floor level
    const depth = () => (spec.water ? spec.water[brain.phase] : 0);
    const floor = () => Math.max(0, depth() - 0.6);
    const left = () => points.reduce((n, p) => n + p.hp, 0);
    let wait = 90, last = '', fallIn = 150, hitAt = 0, tick = 0, passed = false, fist = null, ledges = [];

    const brain = {
        kind: spec.kind, water: spec.water ? spec.water[phase] : null, phase, scene: intro ? BOSS.intro : 0, sceneLong: BOSS.intro, stagger: 0, staggered: false, finished: false,
        attack: null, area: null, hazards: [], shield: null, t: 0, points, fists, target: null,
        get ledges() { return spec.ledges[this.phase]; },
    };
    self.maxHp = BOSS.hp;
    self.hp = left();

    const torso = spec.torso;
    physics.addBlock(torso);
    function climb() {
        for (const body of ledges) physics.removeBlock(body);
        ledges = brain.ledges.map(l => physics.addBlock(l));
    }
    climb();

    const onFloor = (x, z, r) => {
        // While the island is dry the head comes down on it, not out over the water
        const d = Math.hypot(x, z), most = spec.landing && spec.landing[brain.phase] || ground.radius - r * 0.4;
        return { x: d > most ? x / d * most : x, z: Math.max(-7.5, d > most ? z / d * most : z) };
    };

    function choose() {
        if (brain.phase === 1) {
            const free = fists.filter(f => f.point.hp > 0 && f.mode === 'up');
            if (!free.length) return last !== 'sweep' ? 'sweep' : null;
            return last !== 'sweep' && random() < 0.35 ? 'sweep' : spec.limbKey;
        }
        const pool = spec.moves[brain.phase].filter(k => k !== last);
        return pool[Math.floor(random() * pool.length)];
    }

    function begin(key) {
        const a = blows[key], windup = Math.round(a.windup * (brain.phase === 3 ? 0.85 : 1));
        fist = null;
        if (a.limb) {
            const free = fists.filter(f => f.point.hp > 0 && f.mode === 'up');
            if (!free.length) return;
            fist = free.find(f => Math.sign(hero.pos.x) === f.side) || free[0];
            fist.mode = 'aim';
        }
        last = key;
        brain.attack = { ...a, key, kind: 'boss', windup, unblockable: a.warn === 'dodge', fist };
        brain.t = 0;
        passed = false;
        const at = mark(key);
        brain.area = { ...at, warn: a.warn, at: 0, of: windup };
        emit('warn', { warn: a.warn, key, name: a.name, at: { ...hero.pos } });
    }
    brain.begin = begin;

    function mark(key) {
        const a = blows[key];
        if (a.limb) return { shape: 'circle', ...onFloor(hero.pos.x, hero.pos.z, a.r), y: floor(), r: a.r };
        if (a.fixed) return { shape: 'circle', x: 0, z: -9, y: floor(), r: a.r };
        if (!a.line) return { shape: 'circle', x: hero.pos.x, z: hero.pos.z, y: hero.pos.y, r: a.r };
        // The sweep crosses the whole floor, from the side the hero is not on
        const side = hero.pos.x > 0 ? -1 : 1;
        return { shape: 'line', x: side * 12.5, z: clamp(hero.pos.z, -6.5, 11), y: floor(), face: -side * Math.PI / 2, len: 25, width: a.width };
    }

    // Marks sit at a height: a blow reaches only those standing near it
    const reaches = (a, low) => inArea(a, hero.pos.x, hero.pos.z) && hero.pos.y > a.y - (spec.water && a.y === 0 ? 3 : 0.8) && hero.pos.y < a.y + (low ? 1.3 : 2.6);  // a swimmer is no safer
    // A blockable blow comes from the point you are facing; the rest throw you out from the middle of their mark
    const strike = (a, move) => (reaches(a, move.low) ? hurt(hero, self, move, mercy, move.unblockable ? a : self.pos) : 'miss');

    function rest() {
        brain.attack = brain.area = brain.shield = null;
        if (fist && fist.mode === 'aim') fist.mode = 'back';
        wait = Math.round(spec.pause[brain.phase] * (0.8 + random() * 0.4));
    }

    function attack() {
        const m = brain.attack, a = brain.area, t = ++brain.t;
        if (a && t <= m.windup) {
            a.at = t;
            if (!m.fixed && t < m.windup - BOSS.lock) Object.assign(a, mark(m.key));
            if (m.fist) {  // the fist gathers over its mark
                m.fist.x += (a.x - m.fist.x) * 0.09; m.fist.z += (a.z - m.fist.z) * 0.09; m.fist.y += (7 - m.fist.y) * 0.09;
            }
            if (t === m.windup) emit('bossblow', { key: m.line ? 'swipe' : m.limb ? 'bash' : 'quake', at: { x: a.x, y: a.y, z: a.z } });
        }
        const s = t - m.windup;
        if (m.line && s >= 0 && s < m.active) {
            const along = a.len * s / m.active, x = a.x + Math.sin(a.face) * along;
            brain.shield = { x, z: a.z, sweep: true };  // where the arm is, for the view
            if (!passed && Math.abs(hero.pos.x - x) < 1.3 && strike(a, m) !== 'miss') passed = true;
        }
        if (s === 0 && !m.line) {
            if (m.fist) {
                Object.assign(m.fist, { x: a.x, y: a.y, z: a.z, mode: 'down', t: spec.stuck });
                emit('rockfall', { at: { x: a.x, y: a.y, z: a.z }, r: a.r, big: true });
            }
            strike(a, m);
        }
        if (s >= m.active) { brain.area = null; brain.shield = null; }
        if (t >= m.windup + m.active + m.recover) rest();
    }

    function falling() {
        for (let i = brain.hazards.length - 1; i >= 0; i--) {
            const h = brain.hazards[i];
            if (++h.at < h.of) continue;
            emit('rockfall', { at: { x: h.x, y: h.y, z: h.z }, r: h.r });
            if (reaches(h)) hurt(hero, self, { kind: 'zap', damage: BOSS.fall.damage, knock: 3, lift: 3, stun: 22, stop: 4, unblockable: true }, mercy, h);
            brain.hazards.splice(i, 1);
        }
        const every = spec.fall[brain.phase];
        if (!every || brain.staggered || --fallIn > 0) return;
        fallIn = every;
        brain.hazards.push({ shape: 'circle', warn: 'dodge', x: hero.pos.x, y: hero.pos.y, z: hero.pos.z, r: BOSS.fall.r, at: 0, of: BOSS.fall.wind });
        emit('warn', { warn: 'dodge', key: 'fall', name: spec.fallName, at: { ...hero.pos } });
    }

    // A fist that has been struck in the floor long enough goes back up; a broken one stays where it fell
    function hands() {
        for (const f of fists) {
            if (f.point.hp <= 0) { f.mode = 'broken'; continue; }
            if (f.mode === 'down' && !brain.staggered && --f.t <= 0) f.mode = 'back';
            if (f.mode === 'back') {
                const h = f.home;
                f.x += (h.x - f.x) * 0.06; f.y += (h.y - f.y) * 0.06; f.z += (h.z - f.z) * 0.06;
                if (Math.hypot(f.x - h.x, f.y - h.y) < 0.3) f.mode = 'up';
            }
            Object.assign(f.point, { x: f.x, y: f.y, z: f.z });
        }
    }

    const open = p => p.phase === brain.phase && p.hp > 0 && (p.limb === undefined || fists[p.limb].mode === 'down');
    const far = p => Math.hypot(p.x - hero.pos.x, (p.y - hero.pos.y) * 1.5, p.z - hero.pos.z);
    // The fighter the match aims at is moved onto whichever weak point the hero is nearest
    function aim() {
        const live = points.filter(p => p.phase === brain.phase && p.hp > 0);
        const ready = live.filter(open), pool = ready.length ? ready : live;
        if (!pool.length) return;
        let best = pool.reduce((a, b) => (far(b) < far(a) ? b : a));
        if (brain.target && pool.includes(brain.target) && far(brain.target) < far(best) + 0.8) best = brain.target;
        brain.target = best;
        self.body.place(best.x, best.y, best.z);
        self.pos = self.body.pos;
        self.vel = { x: 0, y: 0, z: 0 };
        self.face = Math.atan2(hero.pos.x - best.x, hero.pos.z - best.z);
        if (!ready.length || brain.scene) self.safe = Math.max(self.safe, 2);
    }

    function next() {
        brain.phase++;
        brain.scene = brain.sceneLong = BOSS.scene;
        brain.stagger = 0;
        brain.staggered = brain.finished = false;
        brain.hazards.length = 0;
        brain.target = null;
        self.state = 'free';
        rest();
        fallIn = 170;
        climb();
        if (spec.water) emit('tide', { doing: 'rising' });
        const at = arena.spawns[0];
        hero.body.place(at.x, 0.05, at.z);
        hero.pos = hero.body.pos;
        hero.vel = { x: 0, y: 0, z: 0 };
        hero.move = null;
        hero.state = 'free';
        hero.safe = brain.scene;
        hero.hp = Math.min(RULES.hp, hero.hp + 25);
        emit('phase', { phase: brain.phase });
    }

    brain.hear = input => {
        if (!brain.scene) return input;
        const press = input.jump || input.light || input.dodge;
        if (press && brain.sceneLong - brain.scene >= BOSS.skipAfter && brain.scene > 1) brain.scene = 1;
        return null;
    };

    brain.step = () => {
        tick++;
        // The water creeps to its new height while the scene plays
        if (spec.water) brain.water += Math.max(-0.02, Math.min(0.02, depth() - brain.water));
        if (self.state === 'ko') { brain.area = brain.shield = null; brain.hazards.length = 0; return; }
        if (brain.scene) {
            hands();
            aim();
            if (--brain.scene === 0) { self.safe = 0; hero.safe = Math.min(hero.safe, 30); emit('sceneEnd', { phase: brain.phase }); }
            return;
        }
        if (brain.phase < 3 && !points.some(p => p.phase === brain.phase && p.hp > 0)) return next();
        hands();
        aim();
        falling();
        if (brain.staggered) {
            if (++self.t >= BOSS.stagger.ticks) { brain.staggered = brain.finished = false; brain.stagger = 0; self.state = 'free'; rest(); }
            return;
        }
        if (tick - hitAt > BOSS.stagger.after) brain.stagger = Math.max(0, brain.stagger - BOSS.stagger.decay * TICK);
        if (brain.attack) return attack();
        if (--wait <= 0 && hero.state !== 'ko') { const key = choose(); if (key) begin(key); else wait = 20; }
    };

    function fill(amount) {
        if (brain.staggered || self.state === 'ko' || brain.scene) return;
        hitAt = tick;
        brain.stagger = Math.min(BOSS.stagger.full, brain.stagger + amount);
        if (brain.stagger < BOSS.stagger.full) return;
        rest();
        brain.staggered = true;
        brain.hazards.length = 0;
        self.state = 'stagger';
        self.t = 0;
        // It slumps, and its fists drop into reach
        for (const f of fists) if (f.point.hp > 0 && f.mode !== 'down') Object.assign(f, { x: f.side * 4, y: floor(), z: -3, mode: 'down', t: 90 });
        emit('stagger', { at: { x: 0, y: 4, z: -9 } });
    }

    brain.take = (damage, key) => {
        const p = brain.target;
        let finisher = false;
        if (!p || p.hp <= 0) return { damage: 0, finisher };
        if (brain.staggered) {
            damage *= BOSS.stagger.more;
            if (!brain.finished && ['heavy', 'smash', 'launcher', 'slam'].includes(key)) {
                brain.finished = finisher = true;
                damage += BOSS.stagger.finisher;
                self.t = Math.max(self.t, BOSS.stagger.ticks - 50);
            }
        } else fill(damage);
        p.hp = Math.max(0, p.hp - damage);
        if (!p.hp) emit('break', { at: { x: p.x, y: p.y + 1, z: p.z }, id: p.id, say: p.say });
        return { damage: self.hp - left(), finisher };
    };
    brain.parried = () => fill(BOSS.stagger.parry);

    aim();
    return brain;
}
