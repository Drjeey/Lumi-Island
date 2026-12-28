// What Ember's moves look like in the arena: Effekseer flames and hit bursts (efx.js), plus a few solid 3D
// pieces (the orb, the rock the sun lifts). Ember's pieces are made once, so nothing piles up.
const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const ROCKS = 12, ORBS = 4;
const rand = (a, b) => a + Math.random() * (b - a);
const ease = t => 1 - (1 - t) * (1 - t);

export const EMBER = { deep: '#B3341F', red: '#E2552B', orange: '#FF8A2A', amber: '#FFB23C', yellow: '#FFD65A', cream: '#FFF0C2' };

// The glow in the cracks of the lifted rock
function cracks() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    let s = 17;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
        let x = r() * 128, y = r() * 128;
        const path = [[x, y]];
        for (let j = 0; j < 4; j++) path.push([x += (r() - 0.5) * 52, y += (r() - 0.5) * 52]);
        for (const [w, color] of [[6, EMBER.red], [2.5, EMBER.amber]]) { g.lineWidth = w; g.strokeStyle = color; g.beginPath(); path.forEach(([px, py]) => g.lineTo(px, py)); g.stroke(); }
    }
    return c;
}

export function createEmber(scene, settings, camera, efx) {
    const many = n => Math.max(1, Math.round(n * settings.particles));
    let waiting = [];  // pieces of a move still to come: { wait, go }
    const later = (wait, go) => waiting.push({ wait, go });

    // A tongue of flame where something passed. `size` 1 stands about four metres tall, so most are far smaller
    const flame = (x, y, z, size, life = 0.2, speed = 2.6) => efx.play('flame', x, y, z, size, { life, speed });
    const hit = (x, y, z, size, speed = 1.4) => efx.play('hit', x, y, z, size, { speed });
    const ring = (at, radius, count, size, life) => { for (let i = 0; i < many(count); i++) { const a = i / many(count) * TAU; flame(at.x + Math.cos(a) * radius, at.y, at.z + Math.sin(a) * radius, size * rand(0.8, 1.2), life); } };

    // --- the orb in flight ------------------------------------------------------------------------------------
    const ball = new THREE.SphereGeometry(0.3, 20, 14), shell = new THREE.SphereGeometry(0.5, 20, 14);
    const hot = new THREE.MeshBasicMaterial({ color: 0xFFF0C2, fog: false });
    const soft = new THREE.MeshBasicMaterial({ color: 0xFF8A2A, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const orbs = [...Array(ORBS)].map(() => {
        const m = new THREE.Group();
        m.add(new THREE.Mesh(ball, hot), new THREE.Mesh(shell, soft));
        m.visible = false; scene.add(m);
        return m;
    });

    // --- the sun and the rock it lifts ------------------------------------------------------------------------
    const stoneMap = new THREE.CanvasTexture(cracks());
    const stone = new THREE.MeshStandardMaterial({ color: 0x5A3A3A, roughness: 0.95, emissive: 0xffffff, emissiveMap: stoneMap, emissiveIntensity: 1.1, flatShading: true });
    const rockGeo = new THREE.DodecahedronGeometry(0.32);
    const rocks = [...Array(ROCKS)].map((_, i) => {
        const m = new THREE.Mesh(rockGeo, stone);
        m.visible = false; scene.add(m);
        return { m, a: i / ROCKS * TAU + rand(-0.2, 0.2), r: rand(2.5, 4.2), h: rand(0.3, 2.4), size: rand(0.45, 1.05), vx: 0, vy: 0, vz: 0 };
    });

    // The sun is an Effekseer fireball. Its picture sits this far above the point it is played at, per unit of size
    const SUN_LIFT = 5.9, SUN_SIZE = 0.62;
    let ult = null;  // the Solar Burst in progress: { who, held (close-up seconds), sun }
    let landed = 0;
    function endUlt(fling) {
        if (!ult) return;
        if (ult.sun) ult.sun.stop();
        for (const k of rocks) if (k.m.visible) { const p = k.m.position; k.vx = (p.x - ult.at.x) * (fling ? 2.6 : 0); k.vz = (p.z - ult.at.z) * (fling ? 2.6 : 0); k.vy = fling ? rand(1, 5) : 0; k.falling = 1.1; }
        ult = null;
    }
    // t runs 0 to 1: the sun kindles and rock lifts (to .62), the rock draws in, the sun bursts below
    function gather(f, t, dt, time) {
        const at = f.pos, squeeze = Math.max(0, Math.min(1, (t - 0.62) / 0.26));
        ult.at = { x: at.x, y: at.y, z: at.z };
        // The fireball is made where it starts and stays there (Ember stands still), so it is played once at full size
        const top = at.y + 3.8;
        if (t >= 0.88) { if (ult.sun) ult.sun.stop(); }
        else if (t > 0.06 && (!ult.sun || !ult.sun.exists)) ult.sun = efx.play('sun', at.x, top - SUN_LIFT * SUN_SIZE, at.z, SUN_SIZE);
        rocks.forEach((k, i) => {
            const lift = ease(Math.max(0, Math.min(1, (t - 0.08 - i * 0.012) / 0.4))), a = k.a + time * (0.7 + 2.2 * squeeze), r = k.r * (1 - squeeze * 0.35);
            k.falling = 0;
            k.m.visible = i < many(ROCKS) && lift > 0.01;
            k.m.position.set(at.x + Math.cos(a) * r, at.y + lift * k.h + (squeeze ? squeeze * 0.6 : 0), at.z + Math.sin(a) * r);
            k.m.rotation.set(time * k.size, a, i);
            // A rock passing between the viewer and Ember shrinks away, so her face stays clear
            const turn = a - Math.atan2(camera.position.z - at.z, camera.position.x - at.x), off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
            k.m.scale.setScalar(k.size * Math.min(1, lift * 2) * Math.max(0, Math.min(1, (off - 0.45) / 0.35)));
        });
    }
    // The sun lands: its burst reaches the edge of the hit area
    function crash(at, range) {
        endUlt(true);
        landed = 0.5;
        efx.play('burst', at.x, at.y + 0.1, at.z, range / 6.8);
        ring(at, range - 0.6, 14, 0.32, 0.35);
    }

    // --- the other moves --------------------------------------------------------------------------------------
    // A swing is drawn as flame laid along the path of the hand, one tongue after the other
    function swing(e, f) {
        const key = e.key, move = key === 'light' ? f.def.moves.light[f.chain] : f.def.moves[key];
        const at = e.at, face = f.face, fx = Math.sin(face), fz = Math.cos(face);
        const reach = move.range * 0.82;
        if (key === 'launcher') {  // the cut runs upward
            for (let i = 0; i < 6; i++) later(i * 0.022, () => flame(at.x + fx * (reach * 0.5 + i * 0.18), at.y + 0.1 + i * 0.42, at.z + fz * (reach * 0.5 + i * 0.18), 0.4 + i * 0.04, 0.16));
            return;
        }
        const heavy = key === 'heavy' || key === 'smash';
        const spread = heavy ? 1.5 : 1.1, side = key === 'light' && f.chain % 2 ? -1 : 1, steps = heavy ? 8 : 6;
        for (let i = 0; i < steps; i++) later(i * 0.016, () => {
            const u = i / (steps - 1), a = face + side * (u * 2 - 1) * spread;
            const y = at.y + (key === 'air' ? 1.3 - u * 1.1 : 0.55 + Math.sin(u * PI) * 0.25);
            flame(at.x + Math.sin(a) * reach, y, at.z + Math.cos(a) * reach, (heavy ? 0.55 : 0.4) * (0.7 + 0.5 * Math.sin(u * PI)), 0.13);
        });
        if (heavy) later(0.08, () => efx.play('burst', at.x + fx * reach, at.y + 0.1, at.z + fz * reach, 0.2));
    }

    function on(e, match) {
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        if (e.type === 'hit') {
            if (landed > 0) return;  // the burst is the hit
            const size = e.finisher ? 0.62 : e.big ? 0.5 : 0.3;
            hit(e.at.x, e.at.y, e.at.z, size);
            if (e.finisher === 'Launcher') flame(e.at.x, e.at.y - 0.7, e.at.z, 0.55, 0.2);
            return;
        }
        if (e.type === 'release' && e.kind === 'melee') { swing(e, f); return; }
        if (e.type === 'release' && (e.kind === 'grab' || e.kind === 'shot')) { hit(e.at.x + Math.sin(f.face) * 0.9, e.at.y + 0.9, e.at.z + Math.cos(f.face) * 0.9, 0.24, 1.8); return; }
        if (e.type === 'release' && e.kind === 'dash') { hit(e.at.x, e.at.y + 0.7, e.at.z, 0.45); return; }
        if (e.type === 'release' && e.kind === 'spin') { ring(e.at, e.range - 0.5, 10, 0.24, 0.25); return; }
        if (e.type === 'release' && e.kind === 'burst') { crash(e.at, e.range); return; }
        if (e.type === 'cast' && e.key === 'ultimate') { endUlt(false); ult = { who: e.who, held: 0, at: f.pos, sun: null }; return; }
        if (e.type === 'slam') {
            efx.play('burst', e.at.x, e.at.y + 0.1, e.at.z, e.range / 6.8);
            ring(e.at, e.range - 0.4, 10, 0.3, 0.18);
        }
        if (e.type === 'burst') hit(e.at.x, e.at.y, e.at.z, 0.42);
    }

    // Shapes that last as long as the move: the orb in flight, the spiral, the dash, the gathering sun
    let spiral = 0, trail = 0;
    function follow(match, dt, time, held) {
        spiral += dt; trail += dt;
        const step = trail > 1 / 24 / Math.max(0.4, settings.particles);
        if (step) trail = 0;
        let orb = 0;
        for (const s of match.shots) {
            if (s.element !== 'fire' || orb >= ORBS) continue;
            const m = orbs[orb++];
            m.visible = true;
            m.position.set(s.x, s.y, s.z);
            m.scale.setScalar(1 + 0.1 * Math.sin(time * 30));
            if (step) flame(s.x, s.y - 0.35, s.z, 0.28, 0.08);
        }
        for (; orb < ORBS; orb++) orbs[orb].visible = false;
        for (const f of match.fighters) {
            if (f.def.element !== 'fire') continue;
            const at = f.pos, move = f.move;
            if (ult && ult.who === f.i) {
                if (held) ult.held += dt;
                const going = f.state === 'attack' && f.moveKey === 'ultimate' && f.t < move.windup;
                if (!going && !held) endUlt(false);
                // With the close-up the first half happens while the match waits; without it, all in the wind-up
                else gather(f, ult.held > 0.2 ? (held ? Math.min(0.55, ult.held / 1.5 * 0.55) : 0.55 + 0.45 * f.t / move.windup) : f.t / move.windup, dt, time);
            }
            if (f.state !== 'attack' || !move || held) continue;
            const active = f.t >= move.windup && f.t < move.windup + move.active;
            if (move.kind === 'spin' && active && step) {
                for (let i = 0; i < 2; i++) {
                    const a = spiral * 13 + i * PI;
                    flame(at.x + Math.cos(a) * (move.range - 0.5), at.y + 0.1, at.z + Math.sin(a) * (move.range - 0.5), 0.45, 0.16);
                }
            }
            if (move.kind === 'dash' && active && step) flame(at.x + rand(-0.25, 0.25), at.y + 0.1, at.z + rand(-0.25, 0.25), 0.5, 0.18);
            if (f.moveKey === 'heavy' && f.charged > 2 && step) {
                const a = time * 13;
                flame(at.x + Math.cos(a), at.y, at.z + Math.sin(a), 0.22 + 0.25 * Math.min(1, f.charged / move.charge), 0.1);
            }
        }
    }

    function update(dt, match, time, held) {
        landed -= dt;
        waiting = waiting.filter(w => (w.wait -= dt) > 0 || (w.go(), false));
        follow(match, dt, time, held);
        if (!ult) {
            for (const k of rocks) {
                if (!k.m.visible) continue;
                k.falling -= dt; k.vy -= 16 * dt;
                k.m.position.x += k.vx * dt; k.m.position.y += k.vy * dt; k.m.position.z += k.vz * dt;
                k.m.rotation.x += dt * 5;
                if (k.falling <= 0 || k.m.position.y < 0.1) k.m.visible = false;
            }
        }
    }

    function clear() {
        endUlt(false);
        landed = 0; waiting = [];
        for (const k of rocks) k.m.visible = false;
        for (const m of orbs) m.visible = false;
    }
    // Draws one of everything once while the match loads, so the first ultimate doesn't stutter.
    // The next frame paints over it.
    function warm(renderer) {
        renderer.initTexture(stoneMap);
        const all = [...rocks.map(k => k.m), ...orbs];
        all.forEach(m => { m.visible = true; });
        renderer.render(scene, camera);
        all.forEach(m => { m.visible = false; });
        efx.warm(camera);
    }

    return { on, update, clear, warm, color: EMBER };
}
