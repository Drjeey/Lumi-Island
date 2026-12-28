// The creatures' own shapes: stone spires, dragonfire, and the dark things under the floor. Everything is pooled:
// meshes are made once, reused and hidden. Sparks, rings and light come from fx.js, passed in as `tools`.
const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const clamp01 = v => Math.max(0, Math.min(1, v));

export const CREATURE_ELEMENTS = ['stone', 'drake', 'abyss'];

export function createCreatureFx(scene, settings, tools) {
    const flat = (color, opacity, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, ...extra });
    const many = n => Math.max(1, Math.round(n * settings.particles));

    // A pool: take() hands out a mesh, which lives `life` seconds and is placed each frame by `move(mesh, u)`
    function pool(size, make) {
        const all = Array.from({ length: size }, () => { const m = make(); m.visible = false; scene.add(m); return { m, t: 0, life: 0, wait: 0, move: null }; });
        let next = 0;
        return {
            take(life, move, wait = 0) { const slot = all.find(s => !s.life) || all[next++ % all.length]; Object.assign(slot, { t: 0, life, move, wait }); slot.m.visible = false; return slot.m; },
            update(dt) {
                for (const s of all) {
                    if (!s.life) continue;
                    if (s.wait > 0) { s.wait -= dt; continue; }
                    s.t += dt;
                    if (s.t >= s.life) { s.life = 0; s.m.visible = false; continue; }
                    s.m.visible = true;
                    s.move(s.m, s.t / s.life);
                }
            },
            clear() { for (const s of all) { s.life = 0; s.m.visible = false; } },
            all,
        };
    }

    const spireGeo = new THREE.ConeGeometry(0.42, 2.4, 6); spireGeo.translate(0, 1.2, 0);
    const spires = pool(44, () => new THREE.Mesh(spireGeo, new THREE.MeshStandardMaterial({ color: 0x8D8AA0, roughness: 0.9, flatShading: true, emissive: 0xE8833A, emissiveIntensity: 0.12, transparent: true })));
    const rootGeo = new THREE.TorusGeometry(0.75, 0.11, 7, 18, PI * 1.25);
    const tendrils = pool(16, () => new THREE.Mesh(rootGeo, new THREE.MeshStandardMaterial({ color: 0x3B2A5C, roughness: 0.4, emissive: 0x1FB8A8, emissiveIntensity: 0.35, transparent: true })));
    const discGeo = new THREE.CircleGeometry(1, 48), ringGeo = new THREE.RingGeometry(0.93, 1, 56), planeGeo = new THREE.PlaneGeometry(1, 1);
    const discs = pool(10, () => { const m = new THREE.Mesh(discGeo, flat(0x000000, 0.5)); m.rotation.x = -PI / 2; return m; });
    const rims = pool(10, () => { const m = new THREE.Mesh(ringGeo, flat(0xffffff, 0.8)); m.rotation.x = -PI / 2; return m; });
    const bands = pool(8, () => new THREE.Mesh(planeGeo, flat(0xffffff, 0.5)));
    const fang = new THREE.ConeGeometry(0.3, 1.5, 7); fang.translate(0, 0.75, 0);
    const fangs = pool(28, () => new THREE.Mesh(fang, new THREE.MeshStandardMaterial({ color: 0xD8D0E8, roughness: 0.45, emissive: 0x3A2A5C, emissiveIntensity: 0.3, transparent: true })));
    const pools = [spires, tendrils, discs, rims, bands, fangs];

    const fade = u => u < 0.72 ? 1 : (1 - u) / 0.28;
    // Up fast, hold, then sink back
    const rise = u => u < 0.16 ? u / 0.16 : u > 0.78 ? (1 - u) / 0.22 : 1;

    function spire(x, y, z, high, life, wait = 0, lean = 0, turn = 0) {
        const m = spires.take(life, (m, u) => { m.scale.set(high * 0.55 + 0.45, high * rise(u), high * 0.55 + 0.45); m.material.opacity = fade(u); }, wait);
        m.position.set(x, y, z); m.rotation.set(Math.sin(turn) * lean, turn, Math.cos(turn) * lean);
        return m;
    }
    function disc(at, radius, color, opacity, life, grow = 1) {
        const m = discs.take(life, (m, u) => { m.scale.setScalar(radius * (grow < 1 ? grow + (1 - grow) * clamp01(u * 4) : 1)); m.material.opacity = opacity * fade(u) * clamp01(u * 8); });
        m.material.color.setHex(color); m.position.set(at.x, at.y + 0.035, at.z);
    }
    function rim(at, radius, color, life) {
        const m = rims.take(life, (m, u) => { m.scale.setScalar(radius); m.material.opacity = (0.35 + 0.55 * u) * (u < 0.9 ? 1 : (1 - u) * 10); });
        m.material.color.setHex(color); m.position.set(at.x, at.y + 0.05, at.z);
    }
    // A strip on the floor from a fighter the way it faces: half `width` to each side, `length` long
    function band(at, face, width, length, color, opacity, life, pulse = 0) {
        const m = bands.take(life, (m, u) => { m.material.opacity = opacity * (pulse ? 0.4 + 0.6 * u : fade(u)); });
        m.material.color.setHex(color);
        m.scale.set(width * 2, length, 1);
        m.rotation.set(-PI / 2, 0, face + PI);
        m.position.set(at.x + Math.sin(face) * length / 2, at.y + 0.06, at.z + Math.cos(face) * length / 2);
    }
    const around = (at, r, a, y = 0) => ({ x: at.x + Math.cos(a) * r, y: at.y + y, z: at.z + Math.sin(a) * r });
    const shards = (at, color, count, up, spread) => { for (let i = 0; i < many(count); i++) { const a = Math.random() * TAU, v = Math.random() * spread; tools.spark(around(at, 0.3, a, 0.2), { color, solid: true, shape: 'shard', vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.4 + Math.random()), gravity: 18, life: 0.8, size: 0.32 }); } };

    // The move an event speaks of. The fighter may already have been knocked out of it by the time it is drawn
    const used = (who, e) => { const all = [who.def.moves[e.key]].flat(); return all[e.chain] || all[0]; };

    // --- what each event looks like. True means nothing else should be drawn for it ------------------------------
    function on(e, match) {
        const who = e.who !== undefined ? match.fighters[e.who] : null, element = e.element || (who && who.def.element);
        if (!CREATURE_ELEMENTS.includes(element)) return false;
        if (e.type === 'cast') {
            const move = used(who, e), at = who.pos, warn = move && move.windup / 60;
            if (!move || (e.key !== 'ultimate' && e.key !== 'special')) return true;
            const colour = tools.palette(element).main;
            if (move.kind === 'line') { band(at, who.face, move.width, move.range, 0xFF5A1E, 0.45, warn, 1); band(at, who.face, 0.08, move.range, 0xFFE9A0, 0.9, warn, 1); }
            else if (move.kind === 'wave' || move.kind === 'burst') { rim(at, move.range, colour, warn); disc(at, move.range, element === 'abyss' ? 0x0A0418 : 0x3A3448, element === 'abyss' ? 0.75 : 0.3, warn + 0.25); }
            return true;
        }
        if (e.type === 'mark') {  // where it will come up
            rim(e.at, e.range, 0x7FFFE8, e.ticks / 60);
            disc(e.at, e.range * 0.75, 0x0A0418, 0.8, e.ticks / 60 + 0.3, 0.2);
            return true;
        }
        if (e.type === 'release') {
            const move = used(who, e), at = e.at, face = who.face;
            if (!move) return true;
            if (e.kind === 'wave' && element === 'stone') {  // a cathedral: rings of spires, tallest at the edge
                const range = move.range, seconds = move.active / 60;
                [0.3, 0.55, 0.8, 0.97].forEach((k, ring) => {
                    const count = 7 + ring * 4;
                    for (let i = 0; i < Math.min(count, ring < 3 ? count : 14); i++) {
                        const a = i / Math.min(count, ring < 3 ? count : 14) * TAU + ring * 0.4, p = around(at, range * k, a);
                        spire(p.x, at.y, p.z, 0.7 + ring * 0.32, 1.5, seconds * k, -0.12, -a);
                    }
                });
                tools.ring(at, 0xFFC27A, 0.5, range, seconds); tools.dust(at, 26); tools.flash(at, 0xE8833A, 4);
                shards(at, 0x8D8AA0, 30, 8, 8);
            }
            if (e.kind === 'burst' && element === 'abyss') {  // the maw: the floor opens, ringed with teeth
                const range = move.range;
                disc(at, range, 0x05010D, 0.9, 1.4, 0.3);
                rim(at, range * 0.62, 0x7FFFE8, 1.2);
                for (let i = 0; i < 18; i++) {
                    const a = i / 18 * TAU, p = around(at, range * 0.86, a);
                    const m = fangs.take(1.25, (m, u) => { const up = rise(u); m.scale.set(1.5, (1.3 + (i % 3) * 0.35) * up, 1.5); m.rotation.set(0, -a, 0.55 * clamp01(u * 2.2)); m.material.opacity = fade(u); });
                    m.position.set(p.x, at.y - 0.1, p.z);
                }
                for (let i = 0; i < many(40); i++) { const a = Math.random() * TAU, r = range * Math.random(); tools.spark(around(at, r, a, 0.2), { color: i % 3 ? 0x1FB8A8 : 0x7A3AC0, solid: i % 2 === 0, vy: 3 + Math.random() * 6, gravity: 6, life: 0.9, size: 0.4 }); }
                tools.ring(at, 0x7FFFE8, range, range, 0.5); tools.flash(at, 0x1FB8A8, 3);
            }
            if (e.kind === 'line') {  // the fire falls along the whole strip at once
                const seconds = move.active / 60 + 0.5;
                band(at, face, move.width, move.range, 0xFF7A1E, 0.8, seconds); band(at, face, move.width * 0.4, move.range, 0xFFF0B0, 0.95, seconds);
                tools.flash(at, 0xFF7A1E, 4);
            }
            if (e.kind === 'bloom' && element === 'stone') { shards(at, 0xB8B5C8, 18, 3, 3); tools.dust(at, 14); tools.ring(at, 0xB8B5C8, 2.2, 0.8, 0.35); }
            // a creature's special and ultimate draw themselves; the generic rings would show the wrong reach
            return e.kind === 'spin' || e.kind === 'line' || e.kind === 'wave';
        }
        if (e.type === 'slam') {
            if (element === 'stone') {
                const n = 9;
                for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3, p = around(e.at, e.range * 0.72, a); spire(p.x, e.at.y, p.z, 0.45 + (i % 3) * 0.16, 0.8, 0, 0.45, -a); }
                shards(e.at, 0x8D8AA0, 18, 6, 6);
            } else if (element === 'drake') {
                for (let i = 0; i < many(30); i++) { const a = i / 30 * TAU; tools.spark(around(e.at, e.range * 0.5, a, 0.3), { color: i % 2 ? 0xFF7A1E : 0xFFD36A, vx: Math.cos(a) * 4, vz: Math.sin(a) * 4, vy: 3, life: 0.45, size: 0.6 }); }
                disc(e.at, e.range * 0.8, 0x2A0A04, 0.55, 0.9);
            } else {
                for (let i = 0; i < 7; i++) {
                    const a = i / 7 * TAU, p = around(e.at, e.range * 0.55, a);
                    const m = tendrils.take(0.9, (m, u) => { m.scale.setScalar(1.25 * rise(u) + 0.01); m.material.opacity = fade(u); m.position.y = e.at.y - 0.3 + rise(u) * 0.7; });
                    m.position.set(p.x, e.at.y, p.z); m.rotation.set(0, -a, -0.3);
                }
                disc(e.at, e.range * 0.9, 0x05010D, 0.75, 0.9);
                shards(e.at, 0x3B2A5C, 16, 6, 5);
            }
            return false;
        }
        if (e.type === 'strike' && element === 'abyss') {  // the arms come up and close
            disc(e.at, e.r, 0x05010D, 0.75, 1.3);
            for (let i = 0; i < 5; i++) {
                const a = i / 5 * TAU, p = around(e.at, e.r * 0.45, a);
                const m = tendrils.take(1.15, (m, u) => { m.scale.setScalar(rise(u) + 0.01); m.material.opacity = fade(u); m.position.y = e.at.y - 0.4 + rise(u) * (0.9 + (i % 2) * 0.5); m.rotation.x = -0.6 + clamp01(u * 4) * 0.75; });
                m.position.set(p.x, e.at.y, p.z); m.rotation.set(0, -a - PI / 2, 0);
            }
            return false;
        }
        return false;
    }

    // What follows the fighters while a move lasts
    function update(dt, match, time) {
        for (const f of match.fighters) {
            if (f.state !== 'attack' || !f.move || !CREATURE_ELEMENTS.includes(f.def.element)) continue;
            const move = f.move, at = f.pos, since = f.t - move.windup, striking = since >= 0 && since < move.active;
            const sx = Math.sin(f.face), sz = Math.cos(f.face), mouth = { x: at.x + sx * 1.3, y: at.y + 1.55, z: at.z + sz * 1.3 };
            if (move.kind === 'spin' && f.def.element === 'drake') {  // Long Breath: a cone as wide and long as it hits
                if (!striking && since < 0) { if (Math.random() < 0.7) tools.spark(mouth, { color: 0xFFB43A, vy: 0.6, life: 0.3, size: 0.3 }); continue; }
                if (!striking) continue;
                for (let i = 0; i < many(14); i++) {
                    const a = f.face + (Math.random() - 0.5) * move.arc, v = move.range / 0.45 * (0.55 + Math.random() * 0.45);
                    tools.spark(mouth, { color: i % 4 === 0 ? 0xFFF0B0 : i % 2 ? 0xFF8A1E : 0xE83A10, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: -2.6 + Math.random(), gravity: 0, life: 0.42, size: 0.5, grow: 1.6 });
                }
                if (Math.random() < 0.25) disc({ x: at.x + sx * move.range * 0.6, y: at.y, z: at.z + sz * move.range * 0.6 }, 1.2, 0x3A1004, 0.45, 0.7);
            }
            if (move.kind === 'line') {
                const gather = since < 0 ? f.t / move.windup : 0;
                if (gather > 0.35 && Math.random() < 0.8) { const a = Math.random() * TAU, r = 1.6; const p = { x: at.x + sx * 1.3 + Math.cos(a) * r, y: at.y + 1.5 + gather * 3 + Math.sin(a) * r, z: at.z + sz * 1.3 }; tools.spark(p, { color: 0xFFB43A, vx: -Math.cos(a) * 4, vy: -Math.sin(a) * 4, life: 0.35, size: 0.35 }); }
                if (striking) {
                    const reach = move.range * clamp01((since + 1) / (move.active * 0.7)), from = { x: at.x + sx, y: at.y + 4.6, z: at.z + sz };
                    for (let i = 0; i < many(16); i++) {  // breath from above to the front of the running fire
                        const d = reach * (0.7 + Math.random() * 0.3), to = { x: at.x + sx * d, z: at.z + sz * d }, life = 0.22;
                        tools.spark(from, { color: i % 3 ? 0xFF8A1E : 0xFFF0B0, vx: (to.x - from.x) / life, vy: (at.y - from.y) / life, vz: (to.z - from.z) / life, gravity: 0, life, size: 0.6, grow: 1 });
                    }
                    for (let i = 0; i < many(10); i++) {  // flames standing along the strip
                        const d = Math.random() * reach, aside = (Math.random() - 0.5) * move.width * 2;
                        tools.spark({ x: at.x + sx * d + sz * aside, y: at.y + 0.2, z: at.z + sz * d - sx * aside }, { color: Math.random() < 0.5 ? 0xFF6A10 : 0xFFC13A, vy: 3 + Math.random() * 3, gravity: 0, life: 0.45, size: 0.8 });
                    }
                }
            }
            if ((move.kind === 'wave' || move.kind === 'burst') && since < 0 && f.moveKey === 'ultimate') {
                const c = tools.palette(f.def.element);
                for (let i = 0; i < many(3); i++) { const a = Math.random() * TAU, r = 2.5 + Math.random() * 3; tools.spark(around(at, r, a, 0.1), { color: i ? c.main : c.core, vx: -Math.cos(a) * r * 1.4, vz: -Math.sin(a) * r * 1.4, vy: 1.5, life: 0.6, size: 0.3 }); }
            }
            if (move.kind === 'burrow' && f.under && Math.random() < 0.6) tools.spark(around(f.under, Math.random() * move.range * 0.6, Math.random() * TAU, 0.1), { color: 0x3B2A5C, solid: true, vy: 2.5, gravity: 10, life: 0.5, size: 0.35 });
            if (move.kind === 'leap' && !f.body.grounded && Math.random() < 0.7) tools.spark({ x: at.x, y: at.y + 1, z: at.z }, { color: tools.palette(f.def.element).main, life: 0.3, size: 0.5 });
        }
        // Wing Gust reads as wind: pale streaks circling the shot
        for (const s of match.shots) {
            if (s.element !== 'stone') continue;
            for (let i = 0; i < 2; i++) { const a = time * 22 + i * PI, r = s.move.radius; tools.spark({ x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r, z: s.z }, { color: 0xE8E4F4, vx: s.vx * 0.4, vz: s.vz * 0.4, life: 0.25, size: 0.3 }); }
        }
        for (const p of pools) p.update(dt);
    }

    return {
        on, update,
        clear() { for (const p of pools) p.clear(); },
        // Show one of everything for a moment, so their shaders are built before the first move needs them
        warm(renderer, camera) {
            for (const p of pools) p.all[0].m.visible = true;
            renderer.compile(scene, camera);
            for (const p of pools) p.all[0].m.visible = false;
        },
    };
}
