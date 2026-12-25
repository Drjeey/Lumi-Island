// What Nova's moves look like in the arena: solid four-point stars, thin lensing rings, faceted rocks and comets,
// and an Effekseer detonation (efx.js). Everything is a fixed pool, made once.
const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const STARS = 260, RINGS = 36, ROCKS = 36, FLARES = 12, METEORS = 4, COMETS = 3;
const rand = (a, b) => a + Math.random() * (b - a);

export function createNova(scene, settings, camera, efx) {
    const many = n => Math.max(1, Math.round(n * settings.particles));
    let waiting = [];  // pieces of a move still to come: { wait, go }
    const later = (wait, go) => waiting.push({ wait, go });

    const flat = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, ...extra });
    const white = flat(0xFFFFFF), gold = flat(0xFFD23F), violet = flat(0x8A4CFF), deep = flat(0x26114F);
    const stone = new THREE.MeshStandardMaterial({ color: 0x8D7BC4, roughness: 0.7, emissive: 0x3A1E78, emissiveIntensity: 0.6, flatShading: true });
    const paints = [violet, white, gold];

    const shape = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU, r = i % 2 ? 0.26 : 1;
        shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
    }
    const starShape = new THREE.ShapeGeometry(shape), rock = new THREE.IcosahedronGeometry(0.5, 0);
    const mesh = (geo, material, parent = scene) => { const m = new THREE.Mesh(geo, material); m.visible = parent !== scene; parent.add(m); return m; };
    const pool = (n, make) => [...Array(n)].map((_, i) => make(i));

    const stars = pool(STARS, () => ({ m: mesh(starShape, violet), life: 0 }));
    let nextStar = 0;
    // A star keeps facing the viewer; `to` makes it fall into a point instead of flying off
    function star(x, y, z, { size = 0.2, life = 0.4, vx = 0, vy = 0, vz = 0, g = 0, paint, to = null, wait = 0, spin = rand(-6, 6) } = {}) {
        const i = nextStar = (nextStar + 1) % STARS, s = stars[i];
        Object.assign(s, { size, life, max: life, vx, vy, vz, g, to, wait, spin, turn: rand(0, TAU), from: { x, y, z } });
        s.m.material = paint || paints[i % 3];
        s.m.position.set(x, y, z);
        s.m.visible = false;
    }
    function scatter(at, count, speed, size, life = 0.4) {
        const n = many(count);
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU + rand(-0.3, 0.3), v = speed * rand(0.5, 1);
            star(at.x, at.y, at.z, { size: size * rand(0.6, 1.3), life: life * rand(0.6, 1.2), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(-0.2, 0.9) * v, g: 5 });
        }
    }

    // Lensing rings: thin, so what is behind them stays in sight
    const thin = new THREE.TorusGeometry(1, 0.014, 4, 72), thick = new THREE.TorusGeometry(1, 0.05, 4, 48);
    const rings = pool(RINGS, () => ({ m: mesh(thin, violet), life: 0 }));
    let nextRing = 0;
    function ring(at, from, to, life, { paint = violet, tilt = 0, turn = 0, lift = 0.08, wait = 0, spin = 0 } = {}) {
        const r = rings[nextRing = (nextRing + 1) % RINGS];
        Object.assign(r, { from, to, life, max: life, wait, spin });
        r.m.geometry = Math.max(from, to) > 2.6 ? thin : thick;
        r.m.material = paint;
        r.m.position.set(at.x, at.y + lift, at.z);
        r.m.rotation.set(-PI / 2 + tilt, turn, 0, 'YXZ');
        r.m.visible = false;
    }

    // A flare: two long crossed rays that snap open and close
    const flares = pool(FLARES, () => {
        const g = new THREE.Group();
        for (let i = 0; i < 2; i++) {
            const ray = mesh(starShape, i ? gold : white, g);
            ray.scale.set(i ? 0.6 : 1, i ? 0.6 : 1, 1);
            ray.rotation.z = i * PI / 4;
        }
        g.visible = false; scene.add(g);
        return { g, life: 0 };
    });
    let nextFlare = 0;
    function flare(at, size, life = 0.18) {
        const f = flares[nextFlare = (nextFlare + 1) % FLARES];
        Object.assign(f, { size, life, max: life });
        f.g.position.set(at.x, at.y, at.z);
        f.g.visible = true;
    }

    const rocks = pool(ROCKS, () => ({ m: mesh(rock, stone), life: 0 }));
    let nextRock = 0;
    function boulder(x, y, z, { size = 0.4, life = 0.6, vx = 0, vy = 0, vz = 0, g = 16, to = null, wait = 0 } = {}) {
        const r = rocks[nextRock = (nextRock + 1) % ROCKS];
        Object.assign(r, { size, life, max: life, vx, vy, vz, g, to, wait, from: { x, y, z } });
        r.m.position.set(x, y, z);
        r.m.visible = false;
    }

    // --- things that follow the match -------------------------------------------------------------------------
    // A comet in flight and a meteor on its way down: a rock in a ring
    const body = size => {
        const g = new THREE.Group(), core = mesh(rock, stone, g), heart = mesh(rock, gold, g), halo = mesh(thick, violet, g), outer = mesh(thick, white, g);
        core.scale.setScalar(size); heart.scale.setScalar(size * 0.55); halo.scale.setScalar(size * 0.85); outer.scale.setScalar(size * 0.66);
        heart.position.y = size * 0.3;
        g.visible = false; scene.add(g);
        return { g, core, halo, outer };
    };
    const comets = pool(COMETS, () => body(1)), meteors = pool(METEORS, () => body(1.1));
    const spinBody = (b, dt, time) => {
        b.core.rotation.x += dt * 7; b.core.rotation.y += dt * 5;
        b.halo.rotation.set(PI / 2 + Math.sin(time * 6) * 0.6, time * 8, 0);
        b.outer.rotation.set(time * 7, PI / 2 + Math.cos(time * 5) * 0.6, 0);
    };

    // The collapsing star of Supernova: a dark heart, a bright star shrinking round it
    const giant = new THREE.Group(), heart = mesh(new THREE.IcosahedronGeometry(1, 1), deep, giant), rayA = mesh(starShape, white, giant), rayB = mesh(starShape, violet, giant);
    rayB.rotation.z = PI / 4;
    giant.visible = false; scene.add(giant);
    let collapse = null;  // { at, time, age }

    // --- the moves --------------------------------------------------------------------------------------------
    // A swing draws an orbit: stars lit one after another along the path of the hand
    function swing(e, f) {
        const key = e.key, move = key === 'light' ? f.def.moves.light[f.chain] : f.def.moves[key];
        const at = e.at, face = f.face, reach = move.range;
        if (key === 'launcher') {
            const x = at.x + Math.sin(face) * 1.1, z = at.z + Math.cos(face) * 1.1;
            for (let i = 0; i < 12; i++) star(x + Math.sin(i * 1.1) * 0.6, at.y + 0.2 + i * 0.26, z + Math.cos(i * 1.1) * 0.6, { size: 0.34, life: 0.3, vy: 3, wait: i * 0.014 });
            for (let i = 0; i < 3; i++) ring({ x, y: at.y, z }, 0.9, 0.6, 0.3, { lift: 0.5 + i, wait: i * 0.05, paint: i % 2 ? white : violet });
            return;
        }
        if (key === 'air') {
            for (let i = 0; i < 9; i++) star(at.x, at.y + 0.9, at.z, { size: 0.3, life: 0.3, vx: Math.sin(face + rand(-0.7, 0.7)) * rand(3, 7), vz: Math.cos(face + rand(-0.7, 0.7)) * rand(3, 7), vy: rand(-7, -2) });
            return;
        }
        const heavy = key === 'heavy' || key === 'smash';
        const spread = heavy ? 1.2 : 0.95, side = key === 'light' && f.chain % 2 ? -1 : 1, steps = heavy ? 13 : 8;
        for (let i = 0; i < steps; i++) {
            const u = i / (steps - 1), a = face + side * (u * 2 - 1) * spread;
            star(at.x + Math.sin(a) * reach, at.y + 0.9 + Math.sin(u * PI) * 0.35, at.z + Math.cos(a) * reach, { size: (heavy ? 0.42 : 0.26) * (0.5 + u * 0.7), life: heavy ? 0.3 : 0.2, wait: i * 0.008, paint: i % 2 ? violet : white });
        }
        if (heavy) {
            const c = { x: at.x + Math.sin(face) * reach * 0.6, y: at.y, z: at.z + Math.cos(face) * reach * 0.6 };
            ring(c, 0.3, 1.5, 0.3, { lift: 1, tilt: 1.1, turn: face, wait: 0.06 });
            ring(c, 0.3, 1.1, 0.3, { lift: 1, tilt: -0.9, turn: face, wait: 0.09, paint: gold });
        }
    }

    function on(e, match) {
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        if (e.type === 'hit') {
            const big = e.finisher || e.big, floor = { x: e.at.x, y: e.at.y - 0.85, z: e.at.z };
            flare(e.at, e.finisher ? 1.7 : big ? 1.3 : 0.75);
            scatter(e.at, e.finisher ? 16 : big ? 11 : 6, big ? 8 : 5, big ? 0.28 : 0.18);
            ring(e.at, 0.2, e.finisher ? 2 : big ? 1.5 : 0.85, 0.24, { lift: 0, tilt: 1.2, turn: rand(0, TAU), paint: white });
            if (big) ring(floor, 0.4, e.finisher ? 2.6 : 2, 0.4);
            return;
        }
        if (e.type === 'release' && e.kind === 'melee') { swing(e, f); return; }
        if (e.type === 'release' && (e.kind === 'grab' || e.kind === 'shot')) { flare({ x: e.at.x + Math.sin(f.face) * 0.9, y: e.at.y + 0.9, z: e.at.z + Math.cos(f.face) * 0.9 }, 0.8); return; }
        // Gravity Pulse: rings fall inwards and take the light with them. The white ring is the edge of its reach.
        if (e.type === 'release' && e.kind === 'burst' && e.range < 6) {
            ring(e.at, e.range, e.range, 0.5, { paint: white });
            for (let i = 0; i < 4; i++) ring(e.at, e.range, 0.4, 0.36, { wait: i * 0.06, lift: 0.1 + i * 0.22 });
            const n = many(26);
            for (let i = 0; i < n; i++) {
                const a = i / n * TAU, r = e.range * rand(0.7, 1);
                star(e.at.x + Math.cos(a) * r, e.at.y + rand(0.2, 1.8), e.at.z + Math.sin(a) * r, { size: rand(0.16, 0.34), life: rand(0.25, 0.45), to: { x: e.at.x, y: e.at.y + 1, z: e.at.z } });
            }
            flare({ x: e.at.x, y: e.at.y + 2.3, z: e.at.z }, 0.9, 0.35);
            return;
        }
        // Supernova goes off
        if (e.type === 'release' && e.kind === 'burst') {
            const at = e.at, mid = { x: at.x, y: at.y + 2.6, z: at.z };
            collapse = null;
            flare(mid, 2.8, 0.34);
            efx.play('nova', at.x, at.y + 1.2, at.z, 0.42, { speed: 1.4 });
            ring(at, 0.5, e.range, 0.45, { paint: white });
            ring(at, 0.4, e.range, 0.65);
            ring(at, e.range, e.range, 0.9, { paint: gold });
            for (let i = 0; i < 3; i++) ring(mid, 0.3, 3.5 + i, 0.55, { lift: 0, tilt: rand(0.7, 1.4), turn: rand(0, TAU), wait: i * 0.05 });
            scatter(mid, 60, 15, 0.45, 0.7);
            const n = many(16);
            for (let i = 0; i < n; i++) { const a = i / n * TAU; boulder(at.x + Math.cos(a) * 1.2, at.y + 0.3, at.z + Math.sin(a) * 1.2, { size: rand(0.3, 0.7), life: rand(0.5, 0.9), vx: Math.cos(a) * rand(6, 11), vz: Math.sin(a) * rand(6, 11), vy: rand(3, 9) }); }
            return;
        }
        // It gathers first: light and rock are dragged in from as far as the pull reaches
        if (e.type === 'cast' && e.key === 'ultimate') {
            const move = f.move, at = { x: f.pos.x, y: f.pos.y, z: f.pos.z }, time = move.windup / 60, mid = { x: at.x, y: at.y + 2.9, z: at.z };
            collapse = { at: mid, time, age: 0 };
            const n = many(60);
            for (let i = 0; i < n; i++) {
                const a = rand(0, TAU), r = rand(3, move.pull), wait = rand(0, time * 0.6);
                star(at.x + Math.cos(a) * r, at.y + rand(0.1, 3), at.z + Math.sin(a) * r, { size: rand(0.2, 0.45), life: time - wait, wait, to: mid });
            }
            const m = many(14);
            for (let i = 0; i < m; i++) { const a = i / m * TAU, r = rand(3, 6), wait = rand(0, time * 0.4); boulder(at.x + Math.cos(a) * r, at.y + 0.2, at.z + Math.sin(a) * r, { size: rand(0.3, 0.65), life: time - wait, wait, to: mid }); }
            for (let i = 0; i < 5; i++) ring(at, move.pull, 0.6, 0.4, { wait: i * time / 6, lift: 0.1 + i * 0.3 });
            return;
        }
        if (e.type === 'cast' && e.key === 'special') return;
        if (e.type === 'slam') {
            ring(e.at, 0.4, e.range, 0.35, { paint: white });
            ring(e.at, 0.3, e.range, 0.55);
            ring(e.at, e.range, e.range, 0.5, { paint: gold });
            flare({ x: e.at.x, y: e.at.y + 0.5, z: e.at.z }, 2);
            scatter({ x: e.at.x, y: e.at.y + 0.2, z: e.at.z }, 22, 9, 0.3);
            return;
        }
        // A fallen star lands
        if (e.type === 'strike') {
            const at = { x: e.at.x, y: e.at.y + 0.5, z: e.at.z };
            flare(at, 2.4, 0.26);
            ring(e.at, 0.3, e.r, 0.3, { paint: white });
            ring(e.at, e.r, e.r, 0.45, { paint: gold });
            scatter(at, 14, 7, 0.3, 0.5);
            efx.play('nova', e.at.x, e.at.y + 0.3, e.at.z, 0.22, { speed: 1.8 });
            for (let i = 0; i < many(6); i++) { const a = rand(0, TAU); boulder(at.x, at.y, at.z, { size: rand(0.18, 0.36), life: 0.55, vx: Math.cos(a) * rand(2, 5), vz: Math.sin(a) * rand(2, 5), vy: rand(3, 7) }); }
            return;
        }
        if (e.type === 'burst') { flare(e.at, 1.2); scatter(e.at, 9, 6, 0.24); ring(e.at, 0.2, 1.2, 0.25, { lift: 0, tilt: 1.2, turn: rand(0, TAU) }); }
    }

    const warned = new WeakSet();
    let beat = 0;
    function follow(match, dt, time) {
        const step = (beat += dt) > 0.035;
        if (step) beat = 0;
        let n = 0;
        for (const s of match.shots) {
            if (s.element !== 'cosmic' || n >= COMETS) continue;
            const c = comets[n++];
            c.g.visible = true;
            c.g.position.set(s.x, s.y, s.z);
            spinBody(c, dt, time);
            if (step) star(s.x + rand(-0.25, 0.25), s.y + rand(-0.25, 0.25), s.z + rand(-0.25, 0.25), { size: rand(0.16, 0.32), life: 0.3 });
        }
        for (; n < COMETS; n++) comets[n].g.visible = false;
        let m = 0;
        for (const t of match.traps) {
            if (t.element !== 'cosmic') continue;
            if (!warned.has(t)) {  // the warning: a ring with stars circling where it will land
                warned.add(t);
                ring(t, t.r, t.r, t.t / 60, { paint: white });
                ring(t, t.r, 0.2, t.t / 60, {});
            }
            const x = t.x + t.t * 0.07, y = t.y + 0.5 + t.t * 0.24;
            if (step) {
                const a = time * 7 + m * 2;
                star(t.x + Math.cos(a) * t.r, t.y + 0.15, t.z + Math.sin(a) * t.r, { size: 0.2, life: 0.22 });
                star(x, y, t.z, { size: rand(0.24, 0.4), life: 0.25 });
            }
            if (m < METEORS) { const b = meteors[m++]; b.g.visible = true; b.g.position.set(x, y, t.z); spinBody(b, dt, time); }
        }
        for (; m < METEORS; m++) meteors[m].g.visible = false;
        // A heavy blow being held gathers an orbit round Nova
        for (const f of match.fighters) {
            if (f.def.element !== 'cosmic' || !step || f.state !== 'attack' || f.moveKey !== 'heavy' || !(f.charged > 2)) continue;
            for (let i = 0; i < 2; i++) { const a = time * 11 + i * PI; star(f.pos.x + Math.cos(a) * 1.3, f.pos.y + 0.9 + Math.sin(a) * 0.4, f.pos.z + Math.sin(a) * 1.3, { size: 0.3, life: 0.2 }); }
        }
    }

    // Moves a star or a rock: flung with gravity, or drawn into a point faster and faster
    function fly(p, dt) {
        const at = p.m.position;
        if (p.to) {
            const u = (1 - p.life / p.max) ** 2;
            at.set(p.from.x + (p.to.x - p.from.x) * u, p.from.y + (p.to.y - p.from.y) * u, p.from.z + (p.to.z - p.from.z) * u);
        } else {
            p.vy -= p.g * dt;
            at.x += p.vx * dt; at.y = Math.max(0.05, at.y + p.vy * dt); at.z += p.vz * dt;
        }
    }
    function alive(p, dt) {
        if (p.life <= 0) return false;
        if (p.wait > 0) { p.wait -= dt; return false; }
        p.life -= dt;
        if (p.life <= 0) { p.m.visible = false; return false; }
        p.m.visible = true;
        return true;
    }

    function update(dt, match, time) {
        waiting = waiting.filter(w => (w.wait -= dt) > 0 || (w.go(), false));
        follow(match, dt, time);
        for (const s of stars) {
            if (!alive(s, dt)) continue;
            fly(s, dt);
            s.turn += s.spin * dt;
            s.m.quaternion.copy(camera.quaternion);
            s.m.rotateZ(s.turn);
            s.m.scale.setScalar(s.size * Math.min(1, s.life / s.max * 2.5, 0.4 + (s.max - s.life) * 12));
        }
        for (const r of rocks) {
            if (!alive(r, dt)) continue;
            fly(r, dt);
            r.m.rotation.x += dt * 6; r.m.rotation.y += dt * 4;
            r.m.scale.setScalar(r.size * Math.min(1, r.life * 6));
        }
        for (const r of rings) {
            if (!alive(r, dt)) continue;
            const u = 1 - r.life / r.max;
            r.m.scale.setScalar(r.from + (r.to - r.from) * (1 - (1 - u) * (1 - u)));
            r.m.rotation.z += r.spin * dt;
        }
        for (const f of flares) {
            if (f.life <= 0) continue;
            f.life -= dt;
            if (f.life <= 0) { f.g.visible = false; continue; }
            const u = 1 - f.life / f.max;
            f.g.quaternion.copy(camera.quaternion);
            f.g.rotateZ(u * 0.6);
            f.g.scale.setScalar(f.size * Math.sin(Math.min(1, u * 1.15 + 0.12) * PI));
        }
        if (collapse) {
            collapse.age += dt;
            const u = collapse.age / collapse.time;
            // A knock that stops the move leaves no star behind
            const casting = match.fighters.some(f => f.def.element === 'cosmic' && f.state === 'attack' && f.moveKey === 'ultimate');
            if (u >= 1.2 || !casting) collapse = null;
            else {
                giant.position.copy(collapse.at);
                giant.quaternion.copy(camera.quaternion);
                const big = 1.7 * (1 - Math.min(1, u)) + 0.4;
                rayA.scale.setScalar(big); rayB.scale.setScalar(big * 0.62);
                rayA.rotation.z += dt * (2 + u * 14); rayB.rotation.z -= dt * (1 + u * 9);
                heart.scale.setScalar(0.35 + Math.min(1, u) * 0.55);
            }
        }
        giant.visible = !!collapse;
    }

    function clear() {
        waiting = []; collapse = null; giant.visible = false;
        for (const p of [...stars, ...rocks, ...rings]) { p.life = 0; p.m.visible = false; }
        for (const f of flares) { f.life = 0; f.g.visible = false; }
        for (const b of [...comets, ...meteors]) b.g.visible = false;
    }
    // Shows one of each for the warm-up draw, so their shaders are ready before the first move
    function warm() {
        const all = [stars[0].m, rocks[0].m, rings[0].m, comets[0].g, giant];
        all.forEach(m => { m.visible = true; m.position.set(0, -2, 0); });
        requestAnimationFrame(() => all.forEach(m => { m.visible = false; }));
    }

    return { on, update, clear, warm };
}
