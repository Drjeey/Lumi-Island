// What Volt's moves look like in the arena: solid three-sided forks of lightning with hard corners, faceted
// after-images, and an Effekseer thunderbolt (efx.js). The fork pieces and after-images are a fixed pool, made once.
const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const PIECES = 420, GHOSTS = 10, BOLTS = 4;
const rand = (a, b) => a + Math.random() * (b - a);
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

export function createVolt(scene, settings, camera, efx) {
    const many = n => Math.max(1, Math.round(n * settings.particles));
    let waiting = [];  // pieces of a move still to come: { wait, go }
    const later = (wait, go) => waiting.push({ wait, go });

    const flat = color => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, fog: false });
    const hot = flat(0xFFFDF0), yellow = flat(0xFFA600), blue = flat(0x2F86FF);
    const stick = new THREE.CylinderGeometry(1, 0.55, 1, 3, 1);
    const pieces = [...Array(PIECES)].map(() => { const m = new THREE.Mesh(stick, yellow); m.visible = false; scene.add(m); return { m, life: 0 }; });
    let next = 0;
    const along = v(0, 0, 0);

    function piece(a, b, width, material, life) {
        const p = pieces[next = (next + 1) % PIECES];
        along.subVectors(b, a);
        const length = along.length() || 0.001;
        width *= 1.6; life *= 1.4;  // thick and long enough to read against the pale floor
        p.life = p.max = life; p.width = width;
        p.m.material = material;
        p.m.position.addVectors(a, b).multiplyScalar(0.5);
        p.m.quaternion.setFromUnitVectors(UP, along.divideScalar(length));
        p.m.scale.set(width, length * 1.04, width);
        p.m.visible = true;
    }
    // A line through `points`, thinning towards its end, white at the heart of the first stretch
    function chain(points, width, life, material = yellow) {
        for (let i = 1; i < points.length; i++) {
            const thin = 1 - (i - 1) / points.length * 0.5;
            piece(points[i - 1], points[i], width * thin, material, life);
            if (material === yellow && width > 0.05) piece(points[i - 1], points[i], width * thin * 0.45, hot, life * 1.15);
        }
    }
    // A fork from a to b: corners pushed sideways, with the odd branch leaving it
    function fork(a, b, { width = 0.07, life = 0.14, jag = 0.35, steps = 5, branch = 1, material = yellow } = {}) {
        const points = [...Array(steps + 1)].map((_, i) => {
            const t = i / steps, j = i && i < steps ? jag : 0, side = i % 2 ? 1 : -1;
            return v(a.x + (b.x - a.x) * t + side * rand(0.4, 1) * j, a.y + (b.y - a.y) * t + rand(-j, j) * 0.6, a.z + (b.z - a.z) * t + side * rand(0.4, 1) * j);
        });
        chain(points, width, life, material);
        for (let i = 0; i < branch; i++) {
            const from = points[1 + Math.floor(Math.random() * (steps - 1))];
            const tip = v(from.x + rand(-1, 1) * jag * 3, from.y + rand(-1, 1) * jag * 2, from.z + rand(-1, 1) * jag * 3);
            chain([from, v((from.x + tip.x) / 2 + rand(-jag, jag), (from.y + tip.y) / 2, (from.z + tip.z) / 2 + rand(-jag, jag)), tip], width * 0.6, life * 0.8, material);
        }
    }
    const near = (at, r, lo = 0, hi = 0) => { const a = rand(0, TAU); return v(at.x + Math.cos(a) * r, at.y + rand(lo, hi), at.z + Math.sin(a) * r); };
    // Short forks thrown out from one point
    function star(at, count, reach, width, life = 0.16) {
        const n = many(count);
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU + rand(-0.3, 0.3), y = rand(-0.4, 0.9), r = reach * rand(0.6, 1.2);
            fork(at, v(at.x + Math.cos(a) * r, at.y + y * r, at.z + Math.sin(a) * r), { width, life, jag: r * 0.22, steps: 3, branch: 0 });
        }
    }
    // Forks running over the floor, out to `radius`: that is how far the move reaches
    function floor(at, radius, count, width, life) {
        const n = many(count), turn = rand(0, TAU);
        for (let i = 0; i < n; i++) {
            const a = turn + i / n * TAU;
            fork(v(at.x, at.y + 0.08, at.z), v(at.x + Math.sin(a) * radius, at.y + 0.08, at.z + Math.cos(a) * radius), { width, life, jag: 0.28, steps: 6, branch: 1, material: i % 4 === 3 ? blue : yellow });
        }
        const edge = [...Array(33)].map((_, i) => { const a = i / 32 * TAU, r = radius - (i % 2 ? 0.22 : 0); return v(at.x + Math.sin(a) * r, at.y + 0.08, at.z + Math.cos(a) * r); });
        chain(edge, width * 0.7, life);
    }
    // Drawn again and again with new corners, so it crackles
    const crackle = (times, gap, draw) => { for (let i = 0; i < times; i++) later(i * gap, () => draw(i)); };
    const thunder = (at, size, speed = 1.6) => efx.play('thunder', at.x, at.y, at.z, size, { speed });

    // --- after-images -----------------------------------------------------------------------------------------
    const shell = new THREE.IcosahedronGeometry(1, 1), horn = new THREE.ConeGeometry(0.16, 0.55, 4);
    const ghosts = [...Array(GHOSTS)].map(() => {
        const g = new THREE.Group(), material = flat(0xFFE23A);
        const body = new THREE.Mesh(shell, material), tuft = new THREE.Mesh(horn, material);
        body.scale.set(0.98, 0.8, 0.74); body.position.y = 0.8;
        tuft.position.y = 1.75;
        g.add(body, tuft);
        g.visible = false; scene.add(g);
        return { g, material, life: 0 };
    });
    let soul = 0;
    function ghost(x, y, z, face, life = 0.34, strength = 0.5) {
        const s = ghosts[soul = (soul + 1) % GHOSTS];
        s.life = s.max = life; s.strength = strength;
        s.g.position.set(x, y, z);
        s.g.rotation.y = face;
        s.g.visible = true;
    }

    // --- the bolts in flight ----------------------------------------------------------------------------------
    const bolts = [...Array(BOLTS)].map(() => {
        const g = new THREE.Group();
        const zig = [v(0, 0, 0.85), v(0.28, 0.05, 0.15), v(-0.2, -0.05, 0), v(0.08, 0, -0.9)];
        for (let i = 1; i < zig.length; i++) {
            const m = new THREE.Mesh(stick, i === 2 ? hot : yellow);
            along.subVectors(zig[i], zig[i - 1]);
            m.scale.set(0.14, along.length() * 1.1, 0.14);
            m.quaternion.setFromUnitVectors(UP, along.normalize());
            m.position.addVectors(zig[i], zig[i - 1]).multiplyScalar(0.5);
            g.add(m);
        }
        g.visible = false; scene.add(g);
        return g;
    });

    // --- the moves --------------------------------------------------------------------------------------------
    // A swing is one hard zigzag drawn along the path of the hand
    function swing(e, f) {
        const key = e.key, move = key === 'light' ? f.def.moves.light[f.chain] : f.def.moves[key];
        const at = e.at, face = f.face, reach = move.range;
        if (key === 'launcher') {
            const x = at.x + Math.sin(face) * 1.1, z = at.z + Math.cos(face) * 1.1;
            for (let i = 0; i < 3; i++) later(i * 0.04, () => fork(v(x, at.y, z), v(x + rand(-0.4, 0.4), at.y + 3.2 + i * 0.5, z + rand(-0.4, 0.4)), { width: 0.1, life: 0.2, jag: 0.35, steps: 6 }));
            return;
        }
        if (key === 'air') {
            for (let i = 0; i < 3; i++) fork(v(at.x, at.y + 1, at.z), v(at.x + Math.sin(face + (i - 1) * 0.6) * 1.6, at.y - 0.6, at.z + Math.cos(face + (i - 1) * 0.6) * 1.6), { width: 0.07, jag: 0.25, steps: 4, branch: 0 });
            return;
        }
        const heavy = key === 'heavy' || key === 'smash';
        const spread = heavy ? 1.2 : 0.95, side = key === 'light' && f.chain % 2 ? -1 : 1, steps = heavy ? 9 : 7;
        const arc = (r, lift) => [...Array(steps)].map((_, i) => {
            const a = face + side * (i / (steps - 1) * 2 - 1) * spread, rr = r - (i % 2 ? 0.45 : 0);
            return v(at.x + Math.sin(a) * rr, at.y + lift + (i % 2 ? 0.3 : -0.1), at.z + Math.cos(a) * rr);
        });
        chain(arc(reach, 0.9), heavy ? 0.14 : 0.08, heavy ? 0.22 : 0.14);
        if (heavy) {
            later(0.05, () => chain(arc(reach * 0.72, 1.35), 0.09, 0.18, blue));
            later(0.07, () => star(v(at.x + Math.sin(face) * reach, at.y + 0.2, at.z + Math.cos(face) * reach), 5, 1, 0.07, 0.2));
        }
    }

    // Electric Overdrive: a thunder pillar strikes Volt and leaves a crackling mantle
    function overdrive(at, range) {
        const top = () => v(at.x + rand(-0.7, 0.7), at.y + 13, at.z + rand(-0.7, 0.7));
        crackle(8, 0.075, i => {
            fork(top(), v(at.x, at.y + 0.2, at.z), { width: 0.3 - i * 0.025, life: 0.1, jag: 0.6, steps: 9, branch: 2 });
            if (i % 2 === 0) floor(at, range * Math.min(1, 0.55 + i * 0.09), 7, 0.09, 0.16);
        });
        thunder(at, 1, 1.4);
        later(0.12, () => thunder(at, 0.8, 1.7));
    }

    function on(e, match) {
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        if (e.type === 'hit') {
            const big = e.finisher || e.big;
            star(v(e.at.x, e.at.y, e.at.z), e.finisher ? 9 : big ? 7 : 4, big ? 1.3 : 0.8, big ? 0.08 : 0.05);
            if (big) thunder({ x: e.at.x, y: e.at.y - 0.8, z: e.at.z }, e.finisher ? 0.5 : 0.35, 2);
            return;
        }
        if (e.type === 'release' && e.kind === 'melee') { swing(e, f); return; }
        if (e.type === 'release' && (e.kind === 'grab' || e.kind === 'shot')) { star(v(e.at.x + Math.sin(f.face) * 0.9, e.at.y + 0.9, e.at.z + Math.cos(f.face) * 0.9), 4, 0.6, 0.05); return; }
        if (e.type === 'release' && e.kind === 'overdrive') { overdrive(e.at, e.range); return; }
        if (e.type === 'cast' && e.key === 'ultimate') {
            const at = { x: f.pos.x, y: f.pos.y, z: f.pos.z }, time = f.move.windup / 60;
            for (let t = 0; t < time; t += 0.09) later(t, () => fork(near(at, 3 - t / time * 1.6, 0, 2.4), v(at.x, at.y + 0.9, at.z), { width: 0.04 + t / time * 0.05, life: 0.09, jag: 0.3, steps: 4, branch: 0 }));
            return;
        }
        // Lightning Step: a fork along the way taken, with after-images left behind
        if (e.type === 'blink') {
            const a = e.from, b = e.to, face = Math.atan2(b.x - a.x, b.z - a.z);
            for (let i = 0; i < 4; i++) ghost(a.x + (b.x - a.x) * i / 4, a.y, a.z + (b.z - a.z) * i / 4, face, 0.22 + i * 0.07, 0.25 + i * 0.1);
            fork(v(a.x, a.y + 0.8, a.z), v(b.x, b.y + 0.8, b.z), { width: 0.13, life: 0.22, jag: 0.4, steps: 8, branch: 2 });
            fork(v(a.x, a.y + 0.1, a.z), v(b.x, b.y + 0.1, b.z), { width: 0.07, life: 0.32, jag: 0.5, steps: 9, material: blue });
            star(v(b.x, b.y + 0.8, b.z), 6, 1.1, 0.06);
            return;
        }
        // Thunder Chain: each jump is a fork from Volt and a bolt from the sky
        if (e.type === 'zap') {
            const a = v(e.from.x, e.from.y + 1, e.from.z), b = v(e.to.x, e.to.y + 0.9, e.to.z);
            fork(a, b, { width: 0.1, life: 0.2, jag: 0.5, steps: 8, branch: 2 });
            thunder({ x: e.to.x, y: e.to.y, z: e.to.z }, 0.6, 1.8);
            star(b, 5, 1, 0.06, 0.22);
            return;
        }
        if (e.type === 'conduct') { floor({ x: e.at.x, y: Math.max(0, e.at.y - 0.9), z: e.at.z }, 1.8, 6, 0.06, 0.22); return; }
        if (e.type === 'slam') {
            floor(e.at, e.range, 10, 0.12, 0.3);
            later(0.08, () => floor(e.at, e.range * 0.65, 8, 0.07, 0.2));
            thunder(e.at, 0.6, 1.8);
            return;
        }
        if (e.type === 'burst') star(v(e.at.x, e.at.y, e.at.z), 6, 1, 0.06);
    }

    // Things that last as long as they do: bolts in flight and the mantle of Overdrive
    let beat = 0;
    function follow(match, dt) {
        const step = (beat += dt) > 0.07;
        if (step) beat = 0;
        let n = 0;
        for (const s of match.shots) {
            if (s.element !== 'volt' || n >= BOLTS) continue;
            const g = bolts[n++], big = s.move.zaps ? 1.6 : 1;
            g.visible = true;
            g.position.set(s.x, s.y, s.z);
            g.scale.setScalar(big);
            g.rotation.set(0, Math.atan2(s.vx, s.vz), g.rotation.z + dt * 22, 'YXZ');
            if (step) {
                const at = v(s.x, s.y, s.z);
                fork(at, near(at, 0.55 * big, -0.4, 0.4), { width: 0.035, life: 0.1, jag: 0.15, steps: 3, branch: 0 });
                if (big > 1) fork(at, near(at, 1.1, -0.7, 0.7), { width: 0.05, life: 0.12, jag: 0.25, steps: 4, branch: 0, material: blue });
            }
        }
        for (; n < BOLTS; n++) bolts[n].visible = false;
        for (const f of match.fighters) {
            if (f.def.element !== 'volt' || !step) continue;
            const at = f.pos;
            // Little forks crawling over the body, more of them while Overdrive lasts or a heavy blow gathers
            const charging = f.state === 'attack' && f.move && f.moveKey === 'heavy' && f.charged > 2;
            const arcs = f.boost > 0 ? 4 : charging ? 3 : 0;
            for (let i = 0; i < arcs; i++) {
                const a = near(at, rand(0.8, 1.05), 0.2, 1.8), b = near(at, rand(0.8, 1.15), 0.2, 1.9);
                if (a.distanceTo(b) < 1.7) fork(a, b, { width: 0.045, life: 0.09, jag: 0.24, steps: 3, branch: 0 });
            }
            if (f.boost > 0 && Math.hypot(f.vel.x, f.vel.z) > 3) ghost(at.x, at.y, at.z, f.face, 0.26, 0.28);
        }
    }

    function update(dt, match) {
        waiting = waiting.filter(w => (w.wait -= dt) > 0 || (w.go(), false));
        follow(match, dt);
        for (const p of pieces) {
            if (p.life <= 0) continue;
            p.life -= dt;
            if (p.life <= 0) { p.m.visible = false; continue; }
            // Full strength, then pinched off: lightning does not fade gently
            const w = p.width * Math.min(1, p.life / p.max * 2.2);
            p.m.scale.x = p.m.scale.z = w;
        }
        for (const s of ghosts) {
            if (s.life <= 0) continue;
            s.life -= dt;
            if (s.life <= 0) { s.g.visible = false; continue; }
            s.material.opacity = s.strength * s.life / s.max;
        }
    }

    function clear() {
        waiting = [];
        for (const p of pieces) { p.life = 0; p.m.visible = false; }
        for (const s of ghosts) { s.life = 0; s.g.visible = false; }
        for (const b of bolts) b.visible = false;
    }
    // Shows one of each for the warm-up draw, so their shaders are ready before the first move
    function warm() {
        const all = [pieces[0].m, ghosts[0].g, bolts[0]];
        all.forEach(m => { m.visible = true; m.position.set(0, -2, 0); });
        requestAnimationFrame(() => all.forEach(m => { m.visible = false; }));
    }

    return { on, update, clear, warm };
}
