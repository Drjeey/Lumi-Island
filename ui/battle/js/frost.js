// What Frost's moves look like in the arena: solid faceted crystals that grow and break, flying shards, and
// Effekseer water splashes and snow (efx.js). The crystals and shards are a fixed pool, made once.
import { ARENA } from './data.js';

const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const CRYSTALS = 200, SHARDS = 160, BOLTS = 4;
const rand = (a, b) => a + Math.random() * (b - a);
const back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;  // shoots past full size, then settles

export function createFrost(scene, settings, camera, efx) {
    const many = n => Math.max(1, Math.round(n * settings.particles));
    let waiting = [];  // pieces of a move still to come: { wait, go }
    const later = (wait, go) => waiting.push({ wait, go });

    const ice = new THREE.MeshStandardMaterial({ color: 0xBFE9FF, roughness: 0.18, metalness: 0.2, emissive: 0x2F6FD0, emissiveIntensity: 0.55, transparent: true, opacity: 0.9, flatShading: true });
    const pale = ice.clone();
    pale.color.setHex(0xF2FCFF); pale.emissive.setHex(0x5FB8F0);
    // A crystal: a six-sided stem with a point, standing on its foot
    const spike = new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.5, 0.62], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
    const chip = new THREE.OctahedronGeometry(0.5);
    const mesh = (geo, material) => { const m = new THREE.Mesh(geo, material); m.visible = false; scene.add(m); return m; };
    const crystals = [...Array(CRYSTALS)].map((_, i) => ({ m: mesh(spike, i % 4 ? ice : pale), life: 0 }));
    const shards = [...Array(SHARDS)].map((_, i) => ({ m: mesh(chip, i % 3 ? ice : pale), life: 0 }));
    let next = 0, bit = 0;

    function shard(x, y, z, speed, size, up = 1) {
        const s = shards[bit = (bit + 1) % SHARDS], a = rand(0, TAU), v = speed * rand(0.4, 1);
        s.life = rand(0.35, 0.7); s.size = size * rand(0.6, 1.4);
        s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v; s.vy = rand(0.2, 1) * speed * 0.8 * up;
        s.m.position.set(x, y, z);
        s.m.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
        s.m.visible = true;
    }
    const scatter = (x, y, z, count, speed, size, up) => { for (let i = 0; i < many(count); i++) shard(x, y, z, speed, size, up); };

    // `lean` tips the point outwards along `facing`; `wait` holds it under the floor until its turn
    function crystal(x, y, z, h, { w = h * 0.38, life = 0.45, wait = 0, facing = rand(0, TAU), lean = rand(0, 0.3) } = {}) {
        const c = crystals[next = (next + 1) % CRYSTALS];
        Object.assign(c, { h, w, life, wait, age: 0, broke: false });
        c.m.position.set(x, y, z);
        c.m.rotation.set(lean, facing, 0, 'YXZ');
        c.m.visible = false;
    }
    const ring = (at, radius, count, h, o = {}) => {
        const n = many(count);
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU + rand(-0.1, 0.1);
            crystal(at.x + Math.sin(a) * radius, at.y, at.z + Math.cos(a) * radius, h * rand(0.75, 1.2), { facing: a, lean: rand(0.15, 0.45), ...o });
        }
    };
    const splash = (x, y, z, size) => efx.play('splash', x, y, z, size, { life: 0.22, speed: 1.3 });
    const spray = (x, y, z, size) => efx.play('water', x, y, z, size, { life: 0.12, speed: 2.6 });

    // --- the shard in flight ----------------------------------------------------------------------------------
    const bolts = [...Array(BOLTS)].map(() => {
        const g = new THREE.Group(), core = new THREE.Mesh(chip, ice);
        core.scale.set(0.5, 0.5, 1.8);
        g.add(core);
        for (let i = 0; i < 3; i++) {  // three smaller points trail it, so it reads as a cluster from any side
            const fin = new THREE.Mesh(chip, pale), a = i / 3 * TAU;
            fin.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, -0.35);
            fin.scale.set(0.24, 0.24, 0.85);
            fin.rotation.set(Math.sin(a) * 0.35, -Math.cos(a) * 0.35, 0);
            g.add(fin);
        }
        g.visible = false; scene.add(g);
        return g;
    });

    // --- the moves --------------------------------------------------------------------------------------------
    // A swing raises crystals along the path of the hand
    function swing(e, f) {
        const key = e.key, move = key === 'light' ? f.def.moves.light[f.chain] : f.def.moves[key];
        const at = e.at, face = f.face, reach = move.range;
        if (key === 'launcher') {  // a stair of ice rising away from Frost
            for (let i = 0; i < 5; i++) later(i * 0.025, () => crystal(at.x + Math.sin(face) * (0.7 + i * 0.32), at.y, at.z + Math.cos(face) * (0.7 + i * 0.32), 0.8 + i * 0.5, { facing: face, lean: 0.25, life: 0.55 }));
            return;
        }
        if (key === 'air') { scatter(at.x + Math.sin(face), at.y + 0.6, at.z + Math.cos(face), 12, 6, 0.28, -0.6); return; }
        const heavy = key === 'heavy' || key === 'smash';
        const spread = heavy ? 1.2 : 0.95, side = key === 'light' && f.chain % 2 ? -1 : 1, steps = heavy ? 7 : 5;
        for (let i = 0; i < steps; i++) later(i * 0.018, () => {
            const u = i / (steps - 1), a = face + side * (u * 2 - 1) * spread;
            const x = at.x + Math.sin(a) * reach, z = at.z + Math.cos(a) * reach;
            crystal(x, at.y, z, (heavy ? 1.8 : 1.15) * (0.65 + 0.55 * Math.sin(u * PI)), { facing: a, lean: 0.4, life: heavy ? 0.5 : 0.3 });
            shard(x, at.y + 0.7, z, 3, 0.18);
        });
        if (heavy) later(0.08, () => splash(at.x + Math.sin(face) * reach, at.y + 0.05, at.z + Math.cos(face) * reach, 0.3));
    }

    // Frozen Horizon: a glacier wave races out, and a cathedral of crystal bursts from the floor around Frost
    function horizon(at, range) {
        for (let r = 1.6; r <= range; r += 1.5) {
            const n = many(Math.round(r * 2.6)), shift = rand(0, TAU);
            for (let i = 0; i < n; i++) {
                const a = shift + i / n * TAU, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r;
                if (Math.hypot(x, z) > (scene.userData.radius || ARENA.radius) - 0.3) continue;  // none standing on the lava
                crystal(x, at.y, z, rand(0.7, 1.3), { facing: a, lean: 0.55, life: 0.4, wait: r / range * 0.6 });
            }
        }
        // The spires leave the side facing the viewer open, so both fighters stay in sight
        const view = Math.atan2(camera.position.x - at.x, camera.position.z - at.z);
        for (let i = 0; i < 9; i++) {
            const a = view + PI + (i - 4) * 0.42, r = 4.2 + (i % 2) * 0.8, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r;
            if (Math.hypot(x, z) > (scene.userData.radius || ARENA.radius) - 0.5) continue;
            const h = 5.4 - Math.abs(i - 4) * 0.55 + rand(-0.3, 0.3), wait = 0.18 + Math.abs(i - 4) * 0.05;
            crystal(x, at.y, z, h, { w: 1.05, facing: a + PI, lean: 0.16, life: 1.5, wait });
            for (const side of [-0.55, 0.55]) crystal(x + Math.cos(a) * side, at.y, z - Math.sin(a) * side, h * 0.45, { facing: a + PI + side, lean: 0.4, life: 1.4, wait: wait + 0.05 });
        }
        splash(at.x, at.y + 0.05, at.z, 0.8);
        efx.play('snow', at.x, at.y, at.z, 0.6, { life: 1, speed: 1.4 });
    }

    function on(e, match) {
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        if (e.type === 'hit') {
            const big = e.finisher || e.big;
            scatter(e.at.x, e.at.y, e.at.z, e.finisher ? 18 : big ? 13 : 7, big ? 9 : 6, big ? 0.32 : 0.24);
            spray(e.at.x, e.at.y - 0.2, e.at.z, big ? 0.3 : 0.18);
            if (e.finisher === 'Launcher') crystal(e.at.x, e.at.y - 0.9, e.at.z, 1.8, { lean: 0, life: 0.45 });
            else if (e.finisher) ring({ x: e.at.x, y: e.at.y - 0.85, z: e.at.z }, 0.9, 8, 0.8, { life: 0.35 });
            return;
        }
        if (e.type === 'release' && e.kind === 'melee') { swing(e, f); return; }
        if (e.type === 'release' && (e.kind === 'grab' || e.kind === 'shot')) { scatter(e.at.x + Math.sin(f.face) * 0.9, e.at.y + 0.9, e.at.z + Math.cos(f.face) * 0.9, 7, 4, 0.2); return; }
        if (e.type === 'release' && e.kind === 'dash') { splash(e.at.x, e.at.y + 0.05, e.at.z, 0.32); scatter(e.at.x, e.at.y + 0.6, e.at.z, 10, 7, 0.26); return; }
        if (e.type === 'release' && e.kind === 'wave') { horizon(e.at, e.range); return; }
        if (e.type === 'cast' && e.key === 'ultimate') { efx.play('snow', f.pos.x, f.pos.y, f.pos.z, 0.5, { life: 0.8, speed: 1.5 }); return; }
        if (e.type === 'slam') {
            ring(e.at, e.range * 0.55, 9, 0.7, { life: 0.4 });
            ring(e.at, e.range - 0.35, 14, 1.15, { life: 0.45, wait: 0.07 });
            splash(e.at.x, e.at.y + 0.05, e.at.z, 0.45);
            return;
        }
        // Crystal Prison closes: tall points leaning in over whoever stood there
        if (e.type === 'strike') {
            const n = many(11);
            for (let i = 0; i < n; i++) {
                const a = i / n * TAU;
                crystal(e.at.x + Math.sin(a) * e.r * 0.72, e.at.y, e.at.z + Math.cos(a) * e.r * 0.72, i % 2 ? 2.3 : 1.7, { w: 0.62, facing: a + PI, lean: 0.34, life: 1.25, wait: (i % 3) * 0.025 });
            }
            splash(e.at.x, e.at.y + 0.05, e.at.z, 0.45);
            scatter(e.at.x, e.at.y + 0.4, e.at.z, 14, 6, 0.3);
            return;
        }
        if (e.type === 'burst') { scatter(e.at.x, e.at.y, e.at.z, 10, 6, 0.26); spray(e.at.x, e.at.y - 0.2, e.at.z, 0.22); }
    }

    // Shapes that last as long as the move: the shard in flight, the slide, the gathering cold, the prison's warning
    const warned = new WeakSet();
    let beat = 0;
    function follow(match, dt) {
        const step = (beat += dt) > 0.06;
        if (step) beat = 0;
        let n = 0;
        for (const s of match.shots) {
            if (s.element !== 'ice' || n >= BOLTS) continue;
            const g = bolts[n++];
            g.visible = true;
            g.position.set(s.x, s.y, s.z);
            g.rotation.set(0, Math.atan2(s.vx, s.vz), g.rotation.z + dt * 9, 'YXZ');
            if (step) shard(s.x, s.y, s.z, 1.5, 0.16, 0.4);
        }
        for (; n < BOLTS; n++) bolts[n].visible = false;
        // Small points come up round the edge of a prison while it gathers: the warning
        for (const t of match.traps) {
            if (t.element !== 'ice' || warned.has(t)) continue;
            warned.add(t);
            ring(t, t.r - 0.1, 14, 0.42, { life: t.t / 60, wait: 0.05 });
        }
        for (const f of match.fighters) {
            const move = f.move;
            if (f.def.element !== 'ice' || f.state !== 'attack' || !move) continue;
            const at = f.pos, active = f.t >= move.windup && f.t < move.windup + move.active;
            if (move.kind === 'dash' && active && step) {
                for (const side of [-0.6, 0.6]) crystal(at.x + Math.cos(f.face) * side, at.y, at.z - Math.sin(f.face) * side, rand(0.6, 1.1), { facing: f.face + Math.sign(side) * 1.6, lean: 0.55, life: 0.5 });
                shard(at.x, at.y + 0.5, at.z, 4, 0.2);
            }
            if (f.moveKey === 'ultimate' && f.t < move.windup && step) ring(at, 1.1 + f.t / move.windup * 0.9, 5, 0.3 + f.t / move.windup * 0.7, { life: (move.windup - f.t) / 60 });
            if (f.moveKey === 'heavy' && f.charged > 2 && f.charged < move.charge && step) ring(at, 1, 3, 0.25 + 0.5 * f.charged / move.charge, { life: 0.12 });
        }
    }

    // A tall spire between the viewer and a fighter is kept low, so it never hides them
    function inTheWay(p, fighters) {
        for (const f of fighters) {
            const dx = camera.position.x - f.pos.x, dz = camera.position.z - f.pos.z, l = Math.hypot(dx, dz) || 1;
            const px = p.x - f.pos.x, pz = p.z - f.pos.z, along = (px * dx + pz * dz) / l;
            if (along > 0.35 && along < 6 && Math.abs(px * dz - pz * dx) / l < 0.9) return true;
        }
        return false;
    }

    function update(dt, match) {
        waiting = waiting.filter(w => (w.wait -= dt) > 0 || (w.go(), false));
        follow(match, dt);
        for (const c of crystals) {
            if (c.life <= 0) continue;
            if (c.wait > 0) { c.wait -= dt; continue; }
            c.age += dt; c.life -= dt;
            const p = c.m.position;
            if (c.life <= 0) {  // it breaks
                c.m.visible = false;
                if (c.h > 0.6) for (let i = 0; i < (c.h > 2 ? 4 : 1); i++) shard(p.x, p.y + c.h * rand(0.2, 0.8), p.z, 3, Math.min(0.4, c.h * 0.16));
                continue;
            }
            const up = back(Math.min(1, c.age / 0.14)), thin = Math.min(1, c.life / 0.1), low = c.h > 2.5 && inTheWay(p, match.fighters) ? 0.3 : 1;
            c.m.scale.set(c.w * thin, c.h * Math.max(0.01, up) * low, c.w * thin);
            c.m.visible = true;
        }
        for (const s of shards) {
            if (s.life <= 0) continue;
            s.life -= dt;
            if (s.life <= 0) { s.m.visible = false; continue; }
            s.vy -= 16 * dt;
            const p = s.m.position;
            p.x += s.vx * dt; p.y = Math.max(0.05, p.y + s.vy * dt); p.z += s.vz * dt;
            s.m.rotation.x += dt * 9; s.m.rotation.y += dt * 7;
            s.m.scale.setScalar(s.size * Math.min(1, s.life / 0.2));
        }
    }

    function clear() {
        waiting = [];
        for (const c of crystals) { c.life = 0; c.m.visible = false; }
        for (const s of shards) { s.life = 0; s.m.visible = false; }
        for (const b of bolts) b.visible = false;
    }
    // Shows one of each for the warm-up draw, so their shaders are ready before the first move
    function warm() {
        const all = [crystals[0].m, crystals[4].m, bolts[0]];
        all.forEach(m => { m.visible = true; m.position.set(0, -2, 0); });
        requestAnimationFrame(() => all.forEach(m => { m.visible = false; }));
    }

    return { on, update, clear, warm };
}
