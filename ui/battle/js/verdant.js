// What Verdant's moves look like in the arena: ribbons that draw themselves, leaves, ripples, plus signs, a lotus
// and a ring of little trees, with an Effekseer green bloom (efx.js). Everything is a fixed pool, made once.
import { ARENA } from './data.js';

const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const RIBBONS = 28, SEGMENTS = 36, LEAVES = 220, RIPPLES = 24, PLUSES = 24, PETALS = 44, TREES = 36, SEEDS = 3;
const rand = (a, b) => a + Math.random() * (b - a);
const back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;  // shoots past full size, then settles
const GREEN = [40, 160, 55];

export function createVerdant(scene, settings, camera, efx) {
    const many = n => Math.max(1, Math.round(n * settings.particles));
    let waiting = [];  // pieces of a move still to come: { wait, go }
    const later = (wait, go) => waiting.push({ wait, go });

    const flat = color => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const lime = flat(0x7BE03A), deep = flat(0x23904A), cream = flat(0xF4FFC8), pink = flat(0xFF7FB6);
    const solid = (color, glow = 0x000000) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, emissive: glow, flatShading: true, side: THREE.DoubleSide });
    const petalOuter = solid(0xFF86B8, 0x4A1230), petalInner = solid(0xFFD3E4, 0x55283C);
    for (const m of [petalOuter, petalInner]) { m.transparent = true; m.opacity = 0.72; m.depthWrite = false; }  // the fighters show through
    const bark = solid(0x8A5A3A), crownA = solid(0x4FB85A, 0x0C3012), crownB = solid(0x93DB62, 0x1C3A08);
    const mesh = (geo, material, parent = scene) => { const m = new THREE.Mesh(geo, material); m.visible = parent !== scene; parent.add(m); return m; };
    const pool = (n, make) => [...Array(n)].map((_, i) => make(i));

    // --- ribbons ----------------------------------------------------------------------------------------------
    // A flat strip following path(u), thin at both ends; it draws itself from its start, then thins away
    const ribbons = pool(RIBBONS, () => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * 6), 3));
        const index = [];
        for (let i = 0; i < SEGMENTS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        geo.setIndex(index);
        const m = mesh(geo, lime);
        m.frustumCulled = false;
        return { m, life: 0 };
    });
    let nextRibbon = 0;
    function ribbon(path, { width = 0.16, life = 0.5, draw = 0.15, paint = lime, wait = 0, upright = true } = {}) {
        const r = ribbons[nextRibbon = (nextRibbon + 1) % RIBBONS], p = r.m.geometry.attributes.position;
        for (let i = 0; i <= SEGMENTS; i++) {
            const u = i / SEGMENTS, [x, y, z] = path(u), w = width * Math.sin(PI * (0.06 + u * 0.9));
            if (upright) { p.setXYZ(i * 2, x, y - w, z); p.setXYZ(i * 2 + 1, x, y + w, z); }
            else { const [ax, , az] = path(Math.min(1, u + 0.01)), [bx, , bz] = path(Math.max(0, u - 0.01)), l = Math.hypot(ax - bx, az - bz) || 1, nx = -(az - bz) / l * w, nz = (ax - bx) / l * w; p.setXYZ(i * 2, x - nx, y, z - nz); p.setXYZ(i * 2 + 1, x + nx, y, z + nz); }
        }
        p.needsUpdate = true;
        Object.assign(r, { life, max: life, draw, wait });
        r.m.material = paint;
        r.m.visible = false;
    }
    // Winds round a point as it climbs
    const spiral = (at, radius, height, turns, start, o) => ribbon(u => [at.x + Math.cos(start + u * turns * TAU) * radius * (1 - u * 0.3), at.y + 0.1 + u * height, at.z + Math.sin(start + u * turns * TAU) * radius * (1 - u * 0.3)], o);

    // --- leaves -----------------------------------------------------------------------------------------------
    const outline = new THREE.Shape();
    outline.moveTo(0, -1);
    outline.quadraticCurveTo(0.85, -0.1, 0, 1);
    outline.quadraticCurveTo(-0.85, -0.1, 0, -1);
    const leafShape = new THREE.ShapeGeometry(outline, 5);
    const leaves = pool(LEAVES, () => ({ m: mesh(leafShape, lime), life: 0 }));
    let nextLeaf = 0;
    function leaf(x, y, z, { size = 0.16, life = 0.6, vx = 0, vy = 0, vz = 0, g = 4, paint, wait = 0 } = {}) {
        const i = nextLeaf = (nextLeaf + 1) % LEAVES, l = leaves[i];
        Object.assign(l, { size, life, vx, vy, vz, g, wait, spin: rand(-9, 9) });
        l.m.material = paint || (i % 5 === 0 ? pink : i % 2 ? lime : deep);
        l.m.position.set(x, y, z);
        l.m.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
        l.m.visible = false;
    }
    function scatter(at, count, speed, size, life = 0.55) {
        const n = many(count);
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU + rand(-0.3, 0.3), v = speed * rand(0.4, 1);
            leaf(at.x, at.y, at.z, { size: size * rand(0.7, 1.3), life: life * rand(0.7, 1.3), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(0.1, 1) * v, g: 7 });
        }
    }

    // --- ripples and plus signs -------------------------------------------------------------------------------
    const hoop = new THREE.TorusGeometry(1, 0.022, 4, 72), hoopSmall = new THREE.TorusGeometry(1, 0.06, 4, 40);
    const ripples = pool(RIPPLES, () => ({ m: mesh(hoop, lime), life: 0 }));
    let nextRipple = 0;
    function ripple(at, from, to, life, { paint = lime, wait = 0, lift = 0.07 } = {}) {
        const r = ripples[nextRipple = (nextRipple + 1) % RIPPLES];
        Object.assign(r, { from, to, life, max: life, wait });
        r.m.geometry = Math.max(from, to) > 1.4 ? hoop : hoopSmall;
        r.m.material = paint;
        r.m.position.set(at.x, at.y + lift, at.z);
        r.m.rotation.x = -PI / 2;
        r.m.visible = false;
    }
    const bar = new THREE.PlaneGeometry(1, 0.34);
    const pluses = pool(PLUSES, () => {
        const g = new THREE.Group();
        for (const [material, size, z] of [[deep, 1.25, -0.01], [cream, 1, 0]]) for (const turn of [0, PI / 2]) {
            const m = mesh(bar, material, g);
            m.scale.set(size, size, 1); m.rotation.z = turn; m.position.z = z;
        }
        g.visible = false; scene.add(g);
        return { g, life: 0 };
    });
    let nextPlus = 0;
    function plus(x, y, z, size = 0.34, life = 0.8) {
        const p = pluses[nextPlus = (nextPlus + 1) % PLUSES];
        Object.assign(p, { size, life, max: life });
        p.g.position.set(x, y, z);
        p.g.visible = false;
    }
    const around = (at, r) => { const a = rand(0, TAU); return [at.x + Math.cos(a) * r, at.z + Math.sin(a) * r]; };

    // --- petals (lotus) and trees -----------------------------------------------------------------------------
    // A petal: pointed at both ends, cupped, curling up towards its tip. It lies along +z from its foot.
    const petalShape = new THREE.PlaneGeometry(1, 1, 4, 8), pp = petalShape.attributes.position;
    for (let i = 0; i < pp.count; i++) {
        const side = pp.getX(i) * 2, u = pp.getY(i) + 0.5;
        pp.setXYZ(i, side * Math.sin(PI * Math.min(0.94, u * 0.92 + 0.04)) * 0.3, u * u * 0.2 + side * side * 0.06, u);
    }
    petalShape.computeVertexNormals();
    const petals = pool(PETALS, () => ({ m: mesh(petalShape, petalOuter), life: 0 }));
    let nextPetal = 0;
    // A flower that opens from a bud, holds and closes
    function flower(at, radius, count, life, { inner = false, wait = 0, tilt = 0 } = {}) {
        for (let i = 0; i < count; i++) {
            const p = petals[nextPetal = (nextPetal + 1) % PETALS], a = (i + (inner ? 0.5 : 0)) / count * TAU;
            Object.assign(p, { radius, life, max: life, wait, tilt });
            p.m.material = inner ? petalInner : petalOuter;
            p.m.position.set(at.x, at.y + (inner ? 0.1 : 0.05), at.z);
            p.m.rotation.set(0, a, 0, 'YXZ');
            p.m.visible = false;
        }
    }

    const trunk = new THREE.CylinderGeometry(0.09, 0.14, 0.7, 5), crown = new THREE.IcosahedronGeometry(0.5, 0);
    const trees = pool(TREES, i => {
        const g = new THREE.Group(), stem = mesh(trunk, bark, g), top = mesh(crown, i % 2 ? crownA : crownB, g), tip = mesh(crown, i % 2 ? crownB : crownA, g);
        stem.position.y = 0.35; top.position.y = 0.9; tip.position.y = 1.35; tip.scale.setScalar(0.62);
        g.visible = false; scene.add(g);
        return { g, life: 0 };
    });
    let nextTree = 0;
    function tree(x, y, z, size, life, wait = 0) {
        const t = trees[nextTree = (nextTree + 1) % TREES];
        Object.assign(t, { size, life, wait, age: 0 });
        t.g.position.set(x, y, z);
        t.g.rotation.y = rand(0, TAU);
        t.g.visible = false;
    }

    // --- the seed in flight -----------------------------------------------------------------------------------
    const seeds = pool(SEEDS, () => {
        const g = new THREE.Group(), body = mesh(crown, bark, g), left = mesh(leafShape, lime, g), right = mesh(leafShape, lime, g);
        body.scale.set(0.5, 0.5, 0.72);
        for (const [m, s] of [[left, -1], [right, 1]]) { m.scale.setScalar(0.3); m.position.set(s * 0.3, 0.14, -0.2); m.rotation.set(-PI / 2, 0, s * 1.1); }
        g.visible = false; scene.add(g);
        return g;
    });

    // --- the moves --------------------------------------------------------------------------------------------
    // A swing is a ribbon along the path of the hand, shedding leaves
    function swing(e, f) {
        const key = e.key, move = key === 'light' ? f.def.moves.light[f.chain] : f.def.moves[key];
        const at = e.at, face = f.face, reach = move.range;
        if (key === 'launcher') {
            const c = { x: at.x + Math.sin(face) * 1.1, y: at.y, z: at.z + Math.cos(face) * 1.1 };
            for (let i = 0; i < 2; i++) spiral(c, 0.75, 3.4, 1.4, i * PI, { width: 0.22, life: 0.55, draw: 0.18, paint: i ? cream : lime });
            for (let i = 0; i < many(14); i++) leaf(c.x + rand(-0.5, 0.5), at.y + rand(0, 1), c.z + rand(-0.5, 0.5), { vy: rand(4, 9), life: 0.55, wait: i * 0.012 });
            return;
        }
        if (key === 'air') {
            for (let i = 0; i < many(12); i++) leaf(at.x, at.y + 0.9, at.z, { size: 0.2, life: 0.4, vx: Math.sin(face + rand(-0.8, 0.8)) * rand(3, 7), vz: Math.cos(face + rand(-0.8, 0.8)) * rand(3, 7), vy: rand(-6, -1) });
            return;
        }
        const heavy = key === 'heavy' || key === 'smash';
        const spread = heavy ? 1.2 : 0.95, side = key === 'light' && f.chain % 2 ? -1 : 1;
        const arc = (r, lift) => u => { const a = face + side * (u * 2 - 1) * spread; return [at.x + Math.sin(a) * r, at.y + lift + Math.sin(u * PI) * 0.3, at.z + Math.cos(a) * r]; };
        ribbon(arc(reach, 0.85), { width: heavy ? 0.3 : 0.17, life: heavy ? 0.36 : 0.24, draw: 0.08 });
        if (heavy) ribbon(arc(reach * 0.78, 1.25), { width: 0.17, life: 0.34, draw: 0.1, paint: cream, wait: 0.04 });
        const n = many(heavy ? 12 : 5);
        for (let i = 0; i < n; i++) {
            const [x, y, z] = arc(reach, 0.9)(i / n);
            leaf(x, y, z, { vx: rand(-1.5, 1.5), vy: rand(0, 3), vz: rand(-1.5, 1.5), size: heavy ? 0.2 : 0.13, life: 0.45, wait: i * 0.008 });
        }
        if (heavy) ripple({ x: at.x + Math.sin(face) * reach, y: at.y, z: at.z + Math.cos(face) * reach }, 0.2, 1.3, 0.35, { wait: 0.06 });
    }

    // Ancient Grove: a giant lotus opens, spiralling ribbons raise a ring of trees
    function grove(at, range, seconds) {
        flower(at, range * 0.6, 10, 1.6);
        flower(at, range * 0.36, 8, 1.6, { inner: true, wait: 0.12, tilt: 0.2 });
        for (let i = 0; i < 4; i++) {
            const start = i / 4 * TAU;
            ribbon(u => { const a = start + u * PI * 1.5, r = 0.4 + u * (range - 0.4); return [at.x + Math.cos(a) * r, at.y + 0.12 + Math.sin(u * PI) * 1.1, at.z + Math.sin(a) * r]; }, { width: 0.26, life: 1.1, draw: 0.45, paint: i % 2 ? cream : lime });
        }
        const view = Math.atan2(camera.position.x - at.x, camera.position.z - at.z);
        for (let i = 0; i < 14; i++) {
            const a = i / 14 * TAU, x = at.x + Math.sin(a) * (range - 0.35), z = at.z + Math.cos(a) * (range - 0.35);
            if (Math.hypot(x, z) > (scene.userData.radius || ARENA.radius) - 0.4) continue;  // none standing on the lava
            // Saplings on the side facing the viewer, so the fight inside stays in sight
            const near = Math.cos(a - view);
            tree(x, at.y, z, (near > 0.4 ? 0.42 : near > -0.2 ? 0.8 : 1.35) * rand(0.85, 1.15), seconds - 0.25, 0.3 + (i % 5) * 0.06);
        }
        ripple(at, 0.4, range, 0.6, { paint: cream });
        ripple(at, range, range, seconds, {});
        efx.play('grove', at.x, at.y, at.z, range / 9, { speed: 1.6, tint: GREEN });
        for (let i = 0; i < many(30); i++) { const [x, z] = around(at, rand(0.5, range)); leaf(x, at.y + rand(2, 4.5), z, { vy: -0.4, vx: rand(-0.6, 0.6), vz: rand(-0.6, 0.6), g: 0.7, life: rand(1.2, 2.2), wait: rand(0.2, 1.2) }); }
    }

    function on(e, match) {
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        if (e.type === 'hit') {
            const big = e.finisher || e.big, floor = { x: e.at.x, y: e.at.y - 0.85, z: e.at.z };
            scatter(e.at, e.finisher ? 18 : big ? 12 : 7, big ? 6 : 4, big ? 0.2 : 0.15);
            ripple(floor, 0.2, e.finisher ? 2.2 : big ? 1.6 : 0.9, 0.32);
            if (big) { flower(floor, e.finisher ? 1.5 : 1.1, 7, 0.55); ripple(floor, 0.2, 1.1, 0.3, { paint: cream, wait: 0.07 }); }
            return;
        }
        if (e.type === 'release' && e.kind === 'melee') { swing(e, f); return; }
        if (e.type === 'release' && (e.kind === 'grab' || e.kind === 'shot')) { scatter({ x: e.at.x + Math.sin(f.face) * 0.9, y: e.at.y + 0.9, z: e.at.z + Math.cos(f.face) * 0.9 }, 6, 2.5, 0.13, 0.4); return; }
        // Bloom Shield: petals open round Verdant and the first plus signs rise
        if (e.type === 'release' && e.kind === 'bloom') {
            flower(e.at, 2, 9, 1);
            flower(e.at, 1.4, 7, 1, { inner: true, wait: 0.1, tilt: 0.45 });
            for (let i = 0; i < 2; i++) spiral(e.at, 1.35, 2.3, 1.2, i * PI, { width: 0.14, life: 0.65, draw: 0.3, paint: i ? cream : lime });
            efx.play('grove', e.at.x, e.at.y, e.at.z, 0.32, { speed: 1.5, tint: GREEN });
            for (let i = 0; i < many(6); i++) later(0.08 * i, () => { const [x, z] = around(e.at, rand(0.9, 1.4)); plus(x, e.at.y + rand(0.6, 1.4), z); });
            return;
        }
        if (e.type === 'release' && e.kind === 'zone') { grove(e.at, e.range, f.def.moves.ultimate.ticks / 60); return; }
        if (e.type === 'cast' && e.key === 'ultimate') {
            const at = f.pos, time = f.move.windup / 60;
            for (let i = 0; i < 3; i++) spiral(at, 1.9 + i * 0.25, 0.7, 1.3, i / 3 * TAU, { width: 0.09, life: time, draw: time * 0.9, paint: i % 2 ? cream : lime });
            for (let i = 0; i < 3; i++) ripple(at, 3.4, 0.5, 0.45, { wait: i * time / 3 });
            return;
        }
        if (e.type === 'cast') return;
        if (e.type === 'slam') {
            for (let i = 0; i < 3; i++) ripple(e.at, 0.3, e.range * (1 - i * 0.22), 0.45, { wait: i * 0.08, paint: i === 1 ? cream : lime });
            ripple(e.at, e.range, e.range, 0.6, {});
            const n = many(10);
            for (let i = 0; i < n; i++) { const a = i / n * TAU; tree(e.at.x + Math.sin(a) * (e.range - 0.4), e.at.y, e.at.z + Math.cos(a) * (e.range - 0.4), 0.42, 0.55, 0.08); }
            scatter({ x: e.at.x, y: e.at.y + 0.2, z: e.at.z }, 20, 8, 0.2);
            return;
        }
        // Vine Snare closes: vines wind up round whoever stood there, for as long as it holds
        if (e.type === 'strike') {
            for (let i = 0; i < 5; i++) spiral(e.at, e.r * 0.72, 1.7 + (i % 2) * 0.6, 0.9, i / 5 * TAU, { width: 0.15, life: 1.5, draw: 0.14, paint: i % 2 ? deep : lime });
            ripple(e.at, e.r, e.r * 1.35, 0.35, { paint: cream });
            flower(e.at, e.r * 0.8, 8, 1.5);
            scatter({ x: e.at.x, y: e.at.y + 0.3, z: e.at.z }, 14, 5, 0.18);
            return;
        }
        if (e.type === 'absorb') { ripple({ x: e.at.x, y: e.at.y - 0.4, z: e.at.z }, 0.6, 1.9, 0.3, { paint: cream }); scatter(e.at, 8, 4, 0.14, 0.35); return; }
        if (e.type === 'burst') { scatter(e.at, 10, 4, 0.16); ripple({ x: e.at.x, y: Math.max(0, e.at.y - 0.6), z: e.at.z }, 0.2, 1, 0.3); }
    }

    const warned = new WeakSet();
    let beat = 0, pulse = 0;
    function follow(match, dt, time) {
        const step = (beat += dt) > 0.06;
        if (step) beat = 0;
        let n = 0;
        for (const s of match.shots) {
            if (s.element !== 'nature' || n >= SEEDS) continue;
            const g = seeds[n++];
            g.visible = true;
            g.position.set(s.x, s.y, s.z);
            g.rotation.set(0, Math.atan2(s.vx, s.vz), g.rotation.z + dt * 14, 'YXZ');
            if (step) leaf(s.x, s.y, s.z, { size: 0.12, life: 0.35, vy: rand(-0.5, 1), vx: rand(-1, 1), vz: rand(-1, 1) });
        }
        for (; n < SEEDS; n++) seeds[n].visible = false;
        for (const t of match.traps) {
            if (t.element !== 'nature' || warned.has(t)) continue;
            warned.add(t);  // the warning: a ring with sprouts coming up inside its edge
            ripple(t, t.r, t.r, t.t / 60, { paint: cream });
            ripple(t, t.r, 0.3, t.t / 60, {});
            for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; tree(t.x + Math.sin(a) * (t.r - 0.2), t.y, t.z + Math.cos(a) * (t.r - 0.2), 0.26, t.t / 60, 0.05 * (i % 3)); }
        }
        // Inside the grove, rings pulse out on each tick and Verdant's healing shows as plus signs
        const beatZone = (pulse += dt) > 0.75;
        if (beatZone) pulse = 0;
        for (const z of match.zones) if (z.element === 'nature' && beatZone) ripple(z, 0.4, z.r, 0.7, {});
        for (const f of match.fighters) {
            if (f.def.element !== 'nature') continue;
            const inGrove = match.zones.some(z => z.owner === f.i && Math.hypot(f.pos.x - z.x, f.pos.z - z.z) < z.r);
            if ((f.healing > 0 || inGrove) && step && Math.random() < 0.28) { const [x, z] = around(f.pos, rand(0.85, 1.2)); plus(x, f.pos.y + rand(0.4, 1.2), z, 0.26, 0.7); }
            if (f.state === 'attack' && f.moveKey === 'heavy' && f.charged > 2 && step) spiral(f.pos, 1.15, 1.6, 0.7, time * 9, { width: 0.1, life: 0.2, draw: 0.1 });
        }
    }

    function alive(p, dt, thing) {
        if (p.life <= 0) return false;
        if (p.wait > 0) { p.wait -= dt; return false; }
        p.life -= dt;
        if (p.life <= 0) { thing.visible = false; return false; }
        thing.visible = true;
        return true;
    }

    function update(dt, match, time) {
        waiting = waiting.filter(w => (w.wait -= dt) > 0 || (w.go(), false));
        follow(match, dt, time);
        for (const r of ribbons) {
            if (!alive(r, dt, r.m)) continue;
            const age = r.max - r.life, shown = Math.min(1, age / r.draw), gone = Math.max(0, 1 - r.life / (r.max * 0.45));
            const from = Math.floor(gone * SEGMENTS), to = Math.ceil(shown * SEGMENTS);
            r.m.geometry.setDrawRange(from * 6, Math.max(0, to - from) * 6);
        }
        for (const l of leaves) {
            if (!alive(l, dt, l.m)) continue;
            const p = l.m.position;
            l.vy -= l.g * dt;
            p.x += l.vx * dt; p.y = Math.max(0.05, p.y + l.vy * dt); p.z += l.vz * dt;
            l.m.rotation.x += l.spin * dt; l.m.rotation.y += l.spin * 0.6 * dt;
            l.m.scale.setScalar(l.size * Math.min(1, l.life * 5));
        }
        for (const r of ripples) {
            if (!alive(r, dt, r.m)) continue;
            const u = 1 - r.life / r.max;
            r.m.scale.setScalar(r.from + (r.to - r.from) * (1 - (1 - u) * (1 - u)));
        }
        for (const p of pluses) {
            if (!alive(p, dt, p.g)) continue;
            p.g.position.y += dt * 1.3;
            p.g.quaternion.copy(camera.quaternion);
            p.g.scale.setScalar(p.size * Math.min(1, p.life * 4, (p.max - p.life) * 9 + 0.2));
        }
        for (const p of petals) {
            if (!alive(p, dt, p.m)) continue;
            const age = p.max - p.life, open = back(Math.min(1, age / 0.45)) * Math.min(1, p.life / 0.3);
            p.m.rotation.x = -(1 - Math.min(1, open)) * 1.3 - p.tilt;  // a bud first, then it lies open
            p.m.scale.setScalar(p.radius * Math.max(0.05, open));
        }
        for (const t of trees) {
            if (!alive(t, dt, t.g)) continue;
            t.age += dt;
            const up = back(Math.min(1, t.age / 0.3)), thin = Math.min(1, t.life / 0.2);
            t.g.scale.set(t.size * thin, t.size * Math.max(0.01, up) * thin, t.size * thin);
        }
    }

    function clear() {
        waiting = [];
        for (const p of [...ribbons, ...leaves, ...ripples, ...petals]) { p.life = 0; p.m.visible = false; }
        for (const p of [...pluses, ...trees]) { p.life = 0; p.g.visible = false; }
        for (const s of seeds) s.visible = false;
    }
    // Shows one of each for the warm-up draw, so their shaders are ready before the first move
    function warm() {
        const all = [ribbons[0].m, leaves[0].m, ripples[0].m, petals[0].m, trees[0].g, seeds[0]];
        all.forEach(m => { m.visible = true; m.position.set(0, -2, 0); });
        requestAnimationFrame(() => all.forEach(m => { m.visible = false; m.position.set(0, 0, 0); }));
    }

    return { on, update, clear, warm };
}
