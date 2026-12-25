// What Lumen's moves look like in the arena: gold crescents from the sword, flying and falling swords, glints,
// rings, a dome of light and two wings of feathers, with an Effekseer burst (efx.js) for the ultimate.
// Everything is a fixed pool, made once.
const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const ARCS = 24, SEGMENTS = 28, SWORDS = 56, GLINTS = 160, RINGS = 24, FEATHERS = 18, LANCES = 3, DOMES = 3;
const rand = (a, b) => a + Math.random() * (b - a);
const back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;  // shoots past full size, then settles
const GOLD = [255, 190, 60];

export function createLumen(scene, settings, camera, efx) {
    const many = n => Math.max(1, Math.round(n * settings.particles));
    let waiting = [];  // pieces of a move still to come: { wait, go }
    const later = (wait, go) => waiting.push({ wait, go });

    const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    // A deep amber rim under a pale core: gold alone washes out on the pale floor
    const amber = flat(0xF08A00), gold = flat(0xFFC21A), pale = flat(0xFFF8D8), clear = flat(0xFFD76A, 0.2);
    // The sword's path is drawn over the bodies: otherwise the rival swallows it
    const amberOver = flat(0xF08A00, 0.95), paleOver = flat(0xFFF8D8, 0.95);
    amberOver.depthTest = paleOver.depthTest = false;
    const mesh = (geo, material, order = 2, parent = scene) => { const m = new THREE.Mesh(geo, material); m.renderOrder = order; m.visible = parent !== scene; parent.add(m); return m; };
    const pool = (n, make) => [...Array(n)].map((_, i) => make(i));

    // --- crescents --------------------------------------------------------------------------------------------
    // The blade's path: a clean curve, thin at both ends, amber outside and white inside
    const strip = () => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * 6), 3));
        const index = [];
        for (let i = 0; i < SEGMENTS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        geo.setIndex(index);
        return geo;
    };
    const arcs = pool(ARCS, () => {
        const rim = mesh(strip(), amberOver, 5), core = mesh(strip(), paleOver, 6);
        rim.frustumCulled = core.frustumCulled = false;
        return { rim, core, life: 0 };
    });
    let nextArc = 0;
    const side = new THREE.Vector3(), along = new THREE.Vector3(), toEye = new THREE.Vector3();
    function crescent(path, { width = 0.22, life = 0.3, draw = 0.06, wait = 0 } = {}) {
        const s = arcs[nextArc = (nextArc + 1) % ARCS];
        const core = s.core.geometry.attributes.position, rim = s.rim.geometry.attributes.position;
        for (let i = 0; i <= SEGMENTS; i++) {
            const u = i / SEGMENTS, p = path(u), a = path(Math.max(0, u - 0.01)), b = path(Math.min(1, u + 0.01));
            along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            side.crossVectors(along, toEye.set(camera.position.x - p[0], camera.position.y - p[1], camera.position.z - p[2])).normalize();
            const w = width * Math.sin(PI * (0.03 + u * 0.94));
            for (const [to, k] of [[rim, 1], [core, 0.45]]) {
                to.setXYZ(i * 2, p[0] - side.x * w * k, p[1] - side.y * w * k, p[2] - side.z * w * k);
                to.setXYZ(i * 2 + 1, p[0] + side.x * w * k, p[1] + side.y * w * k, p[2] + side.z * w * k);
            }
        }
        core.needsUpdate = rim.needsUpdate = true;
        Object.assign(s, { life, max: life, draw, wait });
        s.core.visible = s.rim.visible = false;
    }

    // --- swords -----------------------------------------------------------------------------------------------
    const outline = points => { const shape = new THREE.Shape(); points.forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x, y)); return new THREE.ShapeGeometry(shape); };
    // Point up, one unit long, standing on its hilt
    const bladeShape = outline([[-0.085, 0.24], [-0.07, 0.82], [0, 1], [0.07, 0.82], [0.085, 0.24]]);
    const hiltShape = outline([[-0.2, 0.2], [-0.2, 0.26], [0.2, 0.26], [0.2, 0.2], [0.035, 0.19], [0.035, 0.03], [0, 0], [-0.035, 0.03], [-0.035, 0.19]]);
    const edgeShape = outline([[-0.035, 0.3], [-0.028, 0.8], [0, 0.93], [0.028, 0.8], [0.035, 0.3]]);
    function makeSword() {
        const g = new THREE.Group(), inner = new THREE.Group();
        for (const turn of [0, PI / 2]) {  // two planes, so it has a shape from any side
            const face = new THREE.Group();
            face.rotation.y = turn;
            const under = mesh(bladeShape, amber, 2, face); under.scale.set(1.45, 1.03, 1);
            mesh(bladeShape, gold, 3, face).position.z = 0.004;
            mesh(edgeShape, pale, 4, face).position.z = 0.008;
            mesh(hiltShape, amber, 3, face);
            inner.add(face);
        }
        inner.position.y = -0.5;
        g.add(inner); g.visible = false; scene.add(g);
        return g;
    }
    const swords = pool(SWORDS, () => ({ g: makeSword(), life: 0 }));
    let nextSword = 0;
    const UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    // Points along (dx, dy, dz) and may travel that way; `stick` stops it at the floor
    function sword(x, y, z, dx, dy, dz, { size = 1, life = 0.4, speed = 0, wait = 0, stick = null } = {}) {
        const s = swords[nextSword = (nextSword + 1) % SWORDS];
        dir.set(dx, dy, dz).normalize();
        Object.assign(s, { size, life, max: life, wait, stick, vx: dir.x * speed, vy: dir.y * speed, vz: dir.z * speed });
        s.g.position.set(x, y, z);
        s.g.quaternion.setFromUnitVectors(UP, dir);
        s.g.visible = false;
    }

    // --- glints -----------------------------------------------------------------------------------------------
    const star = outline([[0, 1], [0.13, 0.13], [1, 0], [0.13, -0.13], [0, -1], [-0.13, -0.13], [-1, 0], [-0.13, 0.13]]);
    const glints = pool(GLINTS, () => ({ m: mesh(star, gold, 4), life: 0 }));
    let nextGlint = 0;
    function glint(x, y, z, { size = 0.2, life = 0.4, vx = 0, vy = 0, vz = 0, g = 0, wait = 0 } = {}) {
        const i = nextGlint = (nextGlint + 1) % GLINTS, p = glints[i];
        Object.assign(p, { size, life, max: life, vx, vy, vz, g, wait, turn: rand(-0.4, 0.4) });
        p.m.material = i % 3 === 0 ? pale : i % 3 === 1 ? gold : amber;
        p.m.position.set(x, y, z);
        p.m.visible = false;
    }
    function sparkle(at, count, speed, size, life = 0.4) {
        const n = many(count);
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU + rand(-0.3, 0.3), v = speed * rand(0.4, 1);
            glint(at.x, at.y, at.z, { size: size * rand(0.6, 1.4), life: life * rand(0.6, 1.3), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(0, 0.9) * v, g: 6 });
        }
    }

    // --- rings and domes --------------------------------------------------------------------------------------
    const thin = new THREE.TorusGeometry(1, 0.018, 4, 72), thick = new THREE.TorusGeometry(1, 0.055, 4, 40);
    const rings = pool(RINGS, () => ({ m: mesh(thin, gold), life: 0 }));
    let nextRing = 0;
    function ring(at, from, to, life, { paint = gold, wait = 0, lift = 0.07 } = {}) {
        const r = rings[nextRing = (nextRing + 1) % RINGS];
        Object.assign(r, { from, to, life, max: life, wait });
        r.m.geometry = Math.max(from, to) > 1.4 ? thin : thick;
        r.m.material = paint;
        r.m.position.set(at.x, at.y + lift, at.z);
        r.m.rotation.x = -PI / 2;
        r.m.visible = false;
    }
    // A half sphere, mostly see-through, with a few ribs so its edge reads
    const half = new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, PI / 2), rib = new THREE.TorusGeometry(1, 0.012, 4, 40, PI);
    const domes = pool(DOMES, () => {
        const g = new THREE.Group();
        mesh(half, clear, 1, g);
        for (let i = 0; i < 4; i++) mesh(rib, amber, 2, g).rotation.y = i * PI / 4;
        mesh(thick, amber, 2, g).rotation.x = PI / 2;
        g.visible = false; scene.add(g);
        return { g, life: 0 };
    });
    let nextDome = 0;

    // --- wings ------------------------------------------------------------------------------------------------
    // Long feathers fanned from a shoulder; they unfold while the ultimate gathers
    const featherShape = outline([[0, 0], [0.11, 0.3], [0.09, 0.78], [0, 1], [-0.07, 0.72], [-0.06, 0.25]]);
    const wings = new THREE.Group();
    const feathers = pool(FEATHERS, i => {
        const s = i % 2 ? 1 : -1, k = Math.floor(i / 2), pivot = new THREE.Group();
        const under = mesh(featherShape, amber, 2, pivot); under.scale.set(1.35, 1.04, 1);
        mesh(featherShape, k % 2 ? pale : gold, 3, pivot).position.z = 0.012;
        pivot.position.set(s * 0.45, 0, -k * 0.008);
        wings.add(pivot);
        return { pivot, s, k };
    });
    wings.visible = false; scene.add(wings);
    let spread = 0, wingsFor = 0;

    // --- the lance in flight ----------------------------------------------------------------------------------
    const lances = pool(LANCES, () => makeSword());

    // --- the moves --------------------------------------------------------------------------------------------
    function swing(e, f) {
        const key = e.key, move = key === 'light' ? f.def.moves.light[f.chain] : f.def.moves[key];
        const at = e.at, face = f.face, reach = move.range;
        const point = (a, r, y) => [at.x + Math.sin(a) * r, at.y + y, at.z + Math.cos(a) * r];
        if (key === 'launcher') {  // one rising cut and swords leaping out of the floor
            crescent(u => point(face + (u - 0.5) * 0.5, reach * (0.55 + Math.sin(u * PI) * 0.45), 0.1 + u * 3.2), { width: 0.4, life: 0.45, draw: 0.1 });
            for (let i = 0; i < 3; i++) { const [x, y, z] = point(face + (i - 1) * 0.55, reach * 0.75, 0.2); sword(x, y, z, 0, 1, 0, { size: 1.3, life: 0.4, speed: 7, wait: i * 0.04 }); }
            return;
        }
        if (key === 'air') { crescent(u => point(face + (u - 0.5) * 0.6, reach * (0.5 + 0.5 * Math.sin(u * PI)), 2 - u * 2.2), { width: 0.34, life: 0.3 }); return; }
        const heavy = key === 'heavy' || key === 'smash';
        const flip = key === 'light' && f.chain % 2 ? -1 : 1, wide = heavy ? 1.3 : 1;
        const arc = (r, high, low) => u => point(face + flip * (u * 2 - 1) * wide, r, high + (low - high) * u);
        crescent(arc(reach, key === 'light' && f.chain === 2 ? 1.7 : 1.15, 0.65), { width: heavy ? 0.42 : 0.32, life: heavy ? 0.5 : 0.36 });
        if (heavy) {
            crescent(arc(reach * 0.8, 0.9, 0.5), { width: 0.2, life: 0.4, wait: 0.05 });
            for (let i = -1; i <= 1; i++) { const a = face + i * 0.5, [x, , z] = point(a, reach * 0.9, 0); sword(x, at.y + 2.6, z, 0, -1, 0, { size: 1.1, life: 0.5, speed: 16, wait: 0.08 + (i + 1) * 0.03, stick: at.y + 0.42 }); }
        }
        const n = many(heavy ? 9 : 3);
        for (let i = 0; i < n; i++) { const [x, y, z] = arc(reach, 1.15, 0.65)(rand(0.35, 1)); glint(x, y, z, { size: rand(0.1, 0.2), life: 0.35, vy: rand(0, 1.5), wait: i * 0.008 }); }
    }

    // Daybreak: the wings open, then rings of swords fly outward with every sweep
    function daybreak(at, f) {
        const move = f.def.moves.ultimate, range = move.range;
        wingsFor = (move.active + 18) / 60;
        efx.play('nova', at.x, at.y + 1, at.z, 0.28, { speed: 1.4, tint: GOLD });
        ring(at, range, range, wingsFor, { paint: amber });
        for (let k = 0; k < Math.floor(move.active / move.every); k++) later(k * move.every / 60, () => {
            const p = f.pos;
            for (let i = 0; i < 8; i++) {
                const a = i / 8 * TAU + k * 0.4;
                sword(p.x + Math.sin(a) * 1.1, p.y + 1, p.z + Math.cos(a) * 1.1, Math.sin(a), 0, Math.cos(a), { size: 1.15, life: (range - 1.6) / 17, speed: 17 });
            }
            ring(p, 0.8, range, 0.35, { paint: k % 2 ? pale : gold });
        });
        // Swords falling round the edge: that is how far it reaches
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; sword(at.x + Math.sin(a) * (range - 0.2), at.y + 4.5, at.z + Math.cos(a) * (range - 0.2), 0, -1, 0, { size: 1.2, life: 1.2, speed: 18, wait: i * 0.05, stick: at.y + 0.45 }); }
    }

    function on(e, match) {
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        if (e.type === 'hit') {
            const big = e.finisher || e.big;
            // a four-point flash at the point of the blade
            glint(e.at.x, e.at.y, e.at.z, { size: e.finisher ? 1.5 : big ? 1.1 : 0.55, life: big ? 0.2 : 0.14 });
            sparkle(e.at, e.finisher ? 18 : big ? 12 : 5, big ? 7 : 4, big ? 0.2 : 0.13);
            const floor = { x: e.at.x, y: e.at.y - 0.85, z: e.at.z };
            ring(floor, 0.2, e.finisher ? 2.2 : big ? 1.6 : 0.8, 0.28);
            if (big) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.8; sword(e.at.x + Math.sin(a) * 1.3, e.at.y + 1.2, e.at.z + Math.cos(a) * 1.3, -Math.sin(a), -0.9, -Math.cos(a), { size: 0.75, life: 0.14, speed: 8 }); }
            return;
        }
        if (e.type === 'release' && e.kind === 'melee') { swing(e, f); return; }
        if (e.type === 'release' && (e.kind === 'grab' || e.kind === 'shot')) { sparkle({ x: e.at.x + Math.sin(f.face) * 0.9, y: e.at.y + 0.9, z: e.at.z + Math.cos(f.face) * 0.9 }, 6, 2.5, 0.14, 0.3); return; }
        if (e.type === 'release' && e.kind === 'dash') {
            const x = Math.sin(f.face), z = Math.cos(f.face);
            ring(e.at, 0.3, 1.8, 0.3);
            for (const s of [-1, 1]) sword(e.at.x + z * s * 0.9, e.at.y + 1, e.at.z - x * s * 0.9, x, 0, z, { size: 1.2, life: 0.23, speed: f.def.moves.signature.speed });
            return;
        }
        // Dome of Light: it opens to exactly where it pushes
        if (e.type === 'release' && e.kind === 'burst') {
            const d = domes[nextDome = (nextDome + 1) % DOMES];
            Object.assign(d, { life: 0.6, max: 0.6, radius: e.range });
            d.g.position.set(e.at.x, e.at.y, e.at.z);
            ring(e.at, 0.4, e.range, 0.3, { paint: pale });
            sparkle({ x: e.at.x, y: e.at.y + 0.5, z: e.at.z }, 16, 8, 0.2);
            return;
        }
        if (e.type === 'release' && e.kind === 'spin') { daybreak(e.at, f); return; }
        if (e.type === 'cast' && e.key === 'ultimate') {
            const time = f.move.windup / 60;
            wingsFor = time + 0.2;
            for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; sword(f.pos.x + Math.sin(a) * 2, f.pos.y + 0.6, f.pos.z + Math.cos(a) * 2, 0, 1, 0, { size: 1.1, life: time, speed: 1.4, wait: i * 0.05 }); }
            for (let i = 0; i < 3; i++) ring(f.pos, 3, 0.4, 0.4, { wait: i * time / 3 });
            return;
        }
        if (e.type === 'cast') return;
        if (e.type === 'slam') {
            ring(e.at, 0.3, e.range, 0.35, { paint: pale });
            ring(e.at, e.range, e.range, 0.5, { paint: amber });
            for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; sword(e.at.x + Math.sin(a) * e.range * 0.75, e.at.y + 0.3, e.at.z + Math.cos(a) * e.range * 0.75, Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35, { size: 1, life: 0.45, speed: 2.5 }); }
            sparkle({ x: e.at.x, y: e.at.y + 0.2, z: e.at.z }, 18, 8, 0.2);
            return;
        }
        if (e.type === 'absorb') { ring({ x: e.at.x, y: e.at.y - 0.4, z: e.at.z }, 0.6, 1.9, 0.3, { paint: pale }); sparkle(e.at, 8, 4, 0.16, 0.3); return; }
        if (e.type === 'burst') { sparkle(e.at, 10, 4, 0.16); ring({ x: e.at.x, y: Math.max(0, e.at.y - 0.6), z: e.at.z }, 0.2, 1, 0.25); }
    }

    let beat = 0;
    function follow(match, dt) {
        const step = (beat += dt) > 0.045;
        if (step) beat = 0;
        let n = 0;
        for (const s of match.shots) {
            if (s.element !== 'light' || n >= LANCES) continue;
            const g = lances[n++];
            g.visible = true;
            g.position.set(s.x, s.y, s.z);
            g.quaternion.setFromUnitVectors(UP, dir.set(s.vx, s.vy, s.vz).normalize());
            g.scale.setScalar(1.8);
            if (step) glint(s.x - dir.x * 0.6, s.y - dir.y * 0.6, s.z - dir.z * 0.6, { size: 0.16, life: 0.25 });
        }
        for (; n < LANCES; n++) lances[n].visible = false;
        for (const f of match.fighters) {
            if (f.def.element !== 'light') continue;
            const attacking = f.state === 'attack' && f.move;
            if (attacking && f.moveKey === 'ultimate') wingsFor = Math.max(wingsFor, 0.2);
            if (attacking && f.move.kind === 'dash' && step) for (let i = 0; i < 3; i++) glint(f.pos.x + rand(-0.6, 0.6), f.pos.y + rand(0.3, 1.6), f.pos.z + rand(-0.6, 0.6), { size: rand(0.3, 0.55), life: 0.38 });
            if (attacking && f.moveKey === 'heavy' && f.charged > 2 && step) glint(f.pos.x + rand(-0.9, 0.9), f.pos.y + rand(0.4, 1.9), f.pos.z + rand(-0.9, 0.9), { size: 0.18, life: 0.3, vy: 1 });
            // the wings ride on the fighter, facing the viewer, just behind
            if (spread > 0 || wingsFor > 0) {
                const away = Math.atan2(f.pos.x - camera.position.x, f.pos.z - camera.position.z);
                wings.position.set(f.pos.x + Math.sin(away) * 0.45, f.pos.y + 1.05, f.pos.z + Math.cos(away) * 0.45);
                wings.rotation.set(0, away + PI, 0);
            }
        }
    }

    function alive(p, dt, ...things) {
        if (p.life <= 0) return false;
        if (p.wait > 0) { p.wait -= dt; return false; }
        p.life -= dt;
        const on = p.life > 0;
        for (const t of things) t.visible = on;
        return on;
    }

    function update(dt, match, time) {
        waiting = waiting.filter(w => (w.wait -= dt) > 0 || (w.go(), false));
        follow(match, dt);
        for (const s of arcs) {
            if (!alive(s, dt, s.core, s.rim)) continue;
            const age = s.max - s.life, shown = Math.min(1, age / s.draw), gone = Math.max(0, 1 - s.life / (s.max * 0.45));
            const from = Math.floor(gone * SEGMENTS), to = Math.ceil(shown * SEGMENTS);
            s.core.geometry.setDrawRange(from * 6, Math.max(0, to - from) * 6);
            s.rim.geometry.setDrawRange(from * 6, Math.max(0, to - from) * 6);
        }
        for (const s of swords) {
            if (!alive(s, dt, s.g)) continue;
            const p = s.g.position;
            p.x += s.vx * dt; p.y += s.vy * dt; p.z += s.vz * dt;
            if (s.stick !== null && p.y < s.stick) { p.y = s.stick; s.vy = 0; }  // stands in the floor
            s.g.scale.setScalar(s.size * Math.min(1, s.life * 9, (s.max - s.life) * 14 + 0.3));
        }
        for (const p of glints) {
            if (!alive(p, dt, p.m)) continue;
            p.vy -= p.g * dt;
            p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
            p.m.quaternion.copy(camera.quaternion);
            p.m.rotateZ(p.turn);
            p.m.scale.setScalar(p.size * Math.sin(PI * Math.min(0.9, 0.2 + (1 - p.life / p.max) * 0.8)));
        }
        for (const r of rings) {
            if (!alive(r, dt, r.m)) continue;
            const u = 1 - r.life / r.max;
            r.m.scale.setScalar(r.from + (r.to - r.from) * (1 - (1 - u) * (1 - u)));
        }
        for (const d of domes) {
            if (!alive(d, dt, d.g)) continue;
            const age = d.max - d.life, size = d.radius * Math.min(1.04, back(Math.min(1, age / 0.28)));
            d.g.scale.set(size, size * 0.72 * Math.min(1, d.life / 0.2), size);
        }
        wingsFor -= dt;
        spread = wingsFor > 0 ? Math.min(1, spread + dt * 2.6) : Math.max(0, spread - dt * 4);
        wings.visible = spread > 0;
        if (wings.visible) {
            const open = back(spread);
            for (const w of feathers) {
                // folded they point down; open they fan from nearly upright to below level
                w.pivot.rotation.z = -w.s * (2.7 - (2.7 - 0.45 - w.k * 0.22) * open + Math.sin(time * 5 + w.k * 0.4) * 0.05);
                const length = (2.3 - w.k * 0.17) * Math.max(0.15, open);
                w.pivot.scale.set(1.5 * Math.max(0.3, open), length, 1);
            }
        }
    }

    function clearAll() {
        waiting = [];
        spread = wingsFor = 0;
        wings.visible = false;
        for (const s of arcs) { s.life = 0; s.core.visible = s.rim.visible = false; }
        for (const p of [...swords, ...domes]) { p.life = 0; p.g.visible = false; }
        for (const p of [...glints, ...rings]) { p.life = 0; p.m.visible = false; }
        for (const g of lances) g.visible = false;
    }
    // Shows one of each for the warm-up draw, so their shaders are ready before the first move
    function warm() {
        const all = [arcs[0].core, arcs[0].rim, swords[0].g, glints[0].m, rings[0].m, domes[0].g, wings, lances[0]];
        all.forEach(o => { o.visible = true; });
        requestAnimationFrame(() => all.forEach(o => { o.visible = false; }));
    }

    return { on, update, clear: clearAll, warm };
}
