// What Shadow's moves look like in the arena: ink strokes with a violet edge, torn holes cut out of the floor,
// thrown droplets, and for Eclipse a darkened arena, a black sun and slashes that open one by one.
// Everything is a fixed pool, made once; an Effekseer burst (efx.js) marks the black sun opening.
const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
const STROKES = 56, SEGMENTS = 28, TEARS = 16, DROPS = 180, ORBS = 3;
const rand = (a, b) => a + Math.random() * (b - a);
const VIOLET = [150, 60, 255];

export function createShadow(scene, settings, camera, efx) {
    const many = n => Math.max(1, Math.round(n * settings.particles));
    let waiting = [];  // pieces of a move still to come: { wait, go }
    const later = (wait, go) => waiting.push({ wait, go });

    const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const ink = flat(0x170828), violet = flat(0xA64BFF), pale = flat(0xEBD6FF);
    const inkOver = flat(0x170828, 0.85), violetOver = flat(0xA64BFF, 0.85);
    inkOver.depthTest = violetOver.depthTest = false;
    const mesh = (geo, material, order, parent = scene) => { const m = new THREE.Mesh(geo, material); m.renderOrder = order; m.visible = parent !== scene; parent.add(m); return m; };
    const pool = (n, make) => [...Array(n)].map((_, i) => make(i));

    // --- ink strokes ------------------------------------------------------------------------------------------
    // A brush mark along path(u): heavy where it starts, ragged, thinning to a flick. A wider violet copy lies
    // under it, so it reads on any floor. It draws itself, then is wiped from its start.
    const strip = () => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * 6), 3));
        const index = [];
        for (let i = 0; i < SEGMENTS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
        geo.setIndex(index);
        return geo;
    };
    const strokes = pool(STROKES, () => {
        const rim = mesh(strip(), violet, 2), body = mesh(strip(), ink, 3);
        rim.frustumCulled = body.frustumCulled = false;
        return { rim, body, life: 0 };
    });
    let nextStroke = 0;
    const side = new THREE.Vector3(), along = new THREE.Vector3(), toEye = new THREE.Vector3();
    // `flatOnFloor` lays the mark down; otherwise its width faces the viewer
    function stroke(path, { width = 0.2, life = 0.35, draw = 0.07, wait = 0, flatOnFloor = false, paint = ink, over = false } = {}) {
        const s = strokes[nextStroke = (nextStroke + 1) % STROKES];
        const body = s.body.geometry.attributes.position, rim = s.rim.geometry.attributes.position;
        for (let i = 0; i <= SEGMENTS; i++) {
            const u = i / SEGMENTS, p = path(u), a = path(Math.max(0, u - 0.01)), b = path(Math.min(1, u + 0.01));
            along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            if (flatOnFloor) side.set(-along.z, 0, along.x);
            else side.crossVectors(along, toEye.set(camera.position.x - p[0], camera.position.y - p[1], camera.position.z - p[2]));
            side.normalize();
            const w = width * Math.pow(Math.sin(PI * (0.04 + u * 0.93)), 0.7) * (1.25 - u * 0.6), torn = () => rand(0.55, 1.3);
            for (const [geo, scale, extra] of [[body, 1, 0], [rim, 1.25, 0.05]]) {
                const l = w * scale * torn() + extra, r = w * scale * torn() + extra;
                geo.setXYZ(i * 2, p[0] - side.x * l, p[1] - side.y * l, p[2] - side.z * l);
                geo.setXYZ(i * 2 + 1, p[0] + side.x * r, p[1] + side.y * r, p[2] + side.z * r);
            }
        }
        body.needsUpdate = rim.needsUpdate = true;
        Object.assign(s, { life, max: life, draw, wait });
        s.body.material = over ? inkOver : paint;
        s.rim.material = over ? violetOver : violet;
        s.body.visible = s.rim.visible = false;
    }
    const line = (a, b, o) => stroke(u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], o);
    // A short mark facing the viewer, at an angle on the screen
    const right = new THREE.Vector3(), up = new THREE.Vector3();
    function cut(at, angle, length, o) {
        right.set(1, 0, 0).applyQuaternion(camera.quaternion); up.set(0, 1, 0).applyQuaternion(camera.quaternion);
        const x = (right.x * Math.cos(angle) + up.x * Math.sin(angle)) * length / 2, y = (right.y * Math.cos(angle) + up.y * Math.sin(angle)) * length / 2, z = (right.z * Math.cos(angle) + up.z * Math.sin(angle)) * length / 2;
        line([at.x - x, at.y - y, at.z - z], [at.x + x, at.y + y, at.z + z], o);
    }

    // --- torn holes -------------------------------------------------------------------------------------------
    // Ragged circles: black inside, violet where the floor was ripped
    const ragged = () => {
        const shape = new THREE.Shape(), n = 22;
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU, r = i % 2 ? rand(0.66, 0.84) : rand(0.9, 1.08);
            shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        }
        return new THREE.ShapeGeometry(shape);
    };
    const raggedShapes = pool(4, ragged);
    const tears = pool(TEARS, i => {
        const g = new THREE.Group(), rim = mesh(raggedShapes[i % 4], violet, 1, g), hole = mesh(raggedShapes[i % 4], ink, 2, g);
        hole.scale.setScalar(0.84); hole.position.z = 0.008;
        g.visible = false; scene.add(g);
        return { g, life: 0 };
    });
    let nextTear = 0;
    function tear(at, radius, life, { wait = 0, open = 0.12, lift = 0.03 } = {}) {
        const t = tears[nextTear = (nextTear + 1) % TEARS];
        Object.assign(t, { radius, life, max: life, wait, open });
        t.g.position.set(at.x, at.y + lift, at.z);
        t.g.rotation.set(-PI / 2, 0, rand(0, TAU));
        t.g.visible = false;
    }

    // --- droplets ---------------------------------------------------------------------------------------------
    const drop = new THREE.TetrahedronGeometry(1, 0);
    const drops = pool(DROPS, () => ({ m: mesh(drop, ink, 3), life: 0 }));
    let nextDrop = 0;
    function droplet(x, y, z, { size = 0.09, life = 0.4, vx = 0, vy = 0, vz = 0, g = 9, paint, wait = 0 } = {}) {
        const i = nextDrop = (nextDrop + 1) % DROPS, d = drops[i];
        Object.assign(d, { size, life, vx, vy, vz, g, wait });
        d.m.material = paint || (i % 3 ? ink : violet);
        d.m.position.set(x, y, z);
        d.m.rotation.set(rand(0, TAU), rand(0, TAU), 0);
        d.m.visible = false;
    }
    function splatter(at, count, speed, size, life = 0.4) {
        const n = many(count);
        for (let i = 0; i < n; i++) {
            const a = i / n * TAU + rand(-0.4, 0.4), v = speed * rand(0.35, 1);
            droplet(at.x, at.y, at.z, { size: size * rand(0.5, 1.5), life: life * rand(0.6, 1.3), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(0, 1) * v });
        }
    }

    // --- the Dusk Orb and the black sun -----------------------------------------------------------------------
    const ball = new THREE.SphereGeometry(1, 16, 12);
    const orbs = pool(ORBS, () => {
        const g = new THREE.Group(), shell = mesh(ball, flat(0x9B4DE0, 0.55), 3, g);
        mesh(ball, flat(0x07010F), 4, g).scale.setScalar(0.72);
        shell.scale.setScalar(1);
        g.visible = false; scene.add(g);
        return g;
    });
    const corona = new THREE.RingGeometry(1, 1.4, 48, 1), cp = corona.attributes.position;
    for (let i = 49; i < cp.count; i++) { const k = (i % 2 ? rand(0.8, 0.86) : rand(0.92, 1.08)); cp.setXY(i, cp.getX(i) * k, cp.getY(i) * k); }
    const sun = new THREE.Group();
    const sunFace = mesh(new THREE.CircleGeometry(1.02, 48), flat(0x040008), 4, sun), sunRim = mesh(corona, violet, 3, sun), sunOuter = mesh(corona, flat(0x3B1266), 2, sun);
    sunOuter.scale.setScalar(1.3); sunFace.position.z = 0.01;
    sun.visible = false; scene.add(sun);

    // --- darkness ---------------------------------------------------------------------------------------------
    // Drawn over the floor and the far scenery but not the fighters, so they stand out of the dark
    const floorShade = mesh(new THREE.CircleGeometry(13.2, 64), flat(0x0A0216, 0), -2);
    floorShade.rotation.x = -PI / 2; floorShade.position.y = 0.015;
    const skyShade = mesh(new THREE.SphereGeometry(48, 24, 16), flat(0x0A0216, 0), -3);
    let dark = 0, darkFor = 0, sunFor = 0, sunAge = 0;

    // --- the moves --------------------------------------------------------------------------------------------
    function swing(e, f) {
        const key = e.key, move = key === 'light' ? f.def.moves.light[f.chain] : f.def.moves[key];
        const at = e.at, face = f.face, reach = move.range;
        const point = (a, r, y) => [at.x + Math.sin(a) * r, at.y + y, at.z + Math.cos(a) * r];
        if (key === 'launcher') {  // three claw marks tearing upward
            for (let i = -1; i <= 1; i++) {
                const a = face + i * 0.45;
                stroke(u => point(a + u * 0.25, 1 + Math.sin(u * PI) * 0.45, 0.1 + u * 3.3), { width: 0.26, life: 0.55, draw: 0.1, wait: (i + 1) * 0.025, over: true });
            }
            splatter({ x: at.x + Math.sin(face), y: at.y + 0.4, z: at.z + Math.cos(face) }, 12, 5, 0.1);
            return;
        }
        const flip = key === 'light' && f.chain % 2 ? -1 : 1;
        const heavy = key === 'heavy' || key === 'smash';
        const spread = heavy ? 1.25 : 0.95;
        const arc = (r, high, low) => u => point(face + flip * (u * 2 - 1) * spread, r + Math.sin(u * PI) * 0.15, high + (low - high) * u);
        if (key === 'air') { stroke(u => point(face + (u - 0.5) * 0.7, reach * (0.5 + 0.5 * Math.sin(u * PI)), 1.9 - u * 2.1), { width: 0.4, life: 0.4, over: true }); return; }
        stroke(arc(reach, key === 'light' && f.chain === 2 ? 1.6 : 1.15, 0.6), { width: heavy ? 0.3 : 0.22, life: heavy ? 0.55 : 0.34, draw: 0.06, over: true });
        if (heavy) {  // a second, crossing mark
            stroke(arc(reach * 0.82, 0.35, 1.5), { width: 0.18, life: 0.45, draw: 0.08, wait: 0.05, over: true });
            tear({ x: at.x + Math.sin(face) * reach * 0.8, y: at.y, z: at.z + Math.cos(face) * reach * 0.8 }, 0.75, 0.45, { wait: 0.05 });
        }
        const n = many(heavy ? 14 : 4);
        for (let i = 0; i < n; i++) {
            const [x, y, z] = arc(reach, 1.15, 0.6)(rand(0.4, 1));
            droplet(x, y, z, { vx: rand(-2, 2), vy: rand(0, 3), vz: rand(-2, 2), life: 0.35 });
        }
    }

    // Behind you: vertical ink where Shadow was, slashed open where they arrive
    function vanish(at, arriving) {
        tear(at, arriving ? 1.05 : 0.85, 0.5);
        for (let i = 0; i < 6; i++) {
            const a = i / 6 * TAU + 0.4, x = at.x + Math.cos(a) * 0.55, z = at.z + Math.sin(a) * 0.55, h = rand(1.4, 2.5);
            line(arriving ? [x, at.y + h, z] : [x, at.y + 0.1, z], arriving ? [x, at.y + 0.1, z] : [x, at.y + h, z], { width: 0.13, life: 0.3, draw: 0.07, wait: i * 0.008 });
        }
        splatter({ x: at.x, y: at.y + 0.8, z: at.z }, 10, 4, 0.11);
    }

    // Eclipse: the arena goes dark, a black sun opens, the slashes appear one by one
    function eclipse(at, range) {
        efx.play('nova', at.x, at.y + 3.6, at.z, 0.25, { speed: 1.5, tint: VIOLET });
        darkFor = sunFor = 0.9;
        tear(at, 1.8, 1.4, { open: 0.3 });
        const toView = Math.atan2(camera.position.x - at.x, camera.position.z - at.z);
        for (let i = 0; i < 9; i++) {
            const wait = 0.05 + i * 0.075, a = toView + PI + (i % 2 ? 1 : -1) * (i * 0.33 + 0.2), r = range * (0.18 + 0.082 * i);
            later(wait, () => {
                const p = { x: at.x + Math.sin(a) * r, y: at.y + 1.1, z: at.z + Math.cos(a) * r };
                cut(p, (i % 2 ? 0.7 : -0.7) + rand(-0.3, 0.3), rand(3.6, 4.8), { width: 0.3, life: 0.5, draw: 0.05 });
                line([p.x - 1.2, at.y + 0.05, p.z - rand(-0.8, 0.8)], [p.x + 1.2, at.y + 0.05, p.z + rand(-0.8, 0.8)], { width: 0.22, life: 0.55, draw: 0.08, flatOnFloor: true });
                splatter(p, 8, 5, 0.12);
            });
        }
    }

    function on(e, match) {
        const f = e.who !== undefined ? match.fighters[e.who] : null;
        if (e.type === 'hit') {
            const big = e.finisher || e.big, size = e.finisher ? 3 : big ? 2.3 : 1.3, turn = rand(-0.4, 0.4);
            cut(e.at, 0.75 + turn, size, { width: big ? 0.11 : 0.09, life: big ? 0.34 : 0.22, draw: 0.04, over: true });
            cut(e.at, -0.75 + turn, size * 0.8, { width: big ? 0.09 : 0.075, life: big ? 0.34 : 0.22, draw: 0.04, wait: 0.04, over: true });
            splatter(e.at, e.finisher ? 20 : big ? 14 : 6, big ? 7 : 4, big ? 0.13 : 0.08);
            if (big) tear({ x: e.at.x, y: e.at.y - 0.85, z: e.at.z }, e.finisher ? 1.5 : 1.1, 0.4);
            return;
        }
        if (e.type === 'release' && e.kind === 'melee') { swing(e, f); return; }
        if (e.type === 'release' && (e.kind === 'grab' || e.kind === 'shot')) { splatter({ x: e.at.x + Math.sin(f.face) * 0.9, y: e.at.y + 0.9, z: e.at.z + Math.cos(f.face) * 0.9 }, 6, 2.5, 0.09, 0.3); return; }
        if (e.type === 'release' && e.kind === 'wave') { eclipse(e.at, e.range); return; }
        if (e.type === 'blink') {
            vanish(e.from, false);
            vanish(e.to, true);
            // the path between, a thin line of ink
            line([e.from.x, e.from.y + 0.8, e.from.z], [e.to.x, e.to.y + 0.8, e.to.z], { width: 0.1, life: 0.22, draw: 0.05 });
            return;
        }
        if (e.type === 'cast' && e.key === 'ultimate') {
            const time = f.move.windup / 60;
            sunAge = 0;
            sun.position.set(f.pos.x, f.pos.y + 3.8, f.pos.z);
            for (let i = 0; i < 7; i++) later(i * time / 8, () => {  // ink drawn in from around
                const a = rand(0, TAU);
                stroke(u => { const k = 1 - u * 0.93, t = a + u * 1.6; return [f.pos.x + Math.cos(t) * 3.2 * k, f.pos.y + 0.1 + u * u * 4.2, f.pos.z + Math.sin(t) * 3.2 * k]; }, { width: 0.06, life: 0.32, draw: 0.2 });
            });
            return;
        }
        if (e.type === 'cast') return;
        if (e.type === 'slam') {
            tear(e.at, e.range * 0.8, 0.5);
            for (let i = 0; i < 9; i++) {
                const a = i / 9 * TAU + rand(-0.2, 0.2);
                line([e.at.x + Math.cos(a) * 0.5, e.at.y + 0.06, e.at.z + Math.sin(a) * 0.5], [e.at.x + Math.cos(a) * e.range, e.at.y + 0.06, e.at.z + Math.sin(a) * e.range], { width: 0.2, life: 0.45, flatOnFloor: true });
            }
            splatter({ x: e.at.x, y: e.at.y + 0.2, z: e.at.z }, 24, 8, 0.14);
            return;
        }
        // Rift Strike: the tear opens and blades of ink come up out of it
        if (e.type === 'strike') {
            tear(e.at, e.r, 0.65);
            for (let i = 0; i < 7; i++) {
                const a = i / 7 * TAU, r = i ? e.r * 0.62 : 0, x = e.at.x + Math.cos(a) * r, z = e.at.z + Math.sin(a) * r;
                line([x, e.at.y, z], [x + rand(-0.4, 0.4), e.at.y + (i ? rand(1.6, 2.7) : 3.4), z + rand(-0.4, 0.4)], { width: i ? 0.19 : 0.27, life: 0.45, draw: 0.08, wait: i * 0.012 });
            }
            splatter({ x: e.at.x, y: e.at.y + 0.3, z: e.at.z }, 18, 6, 0.13);
            return;
        }
        if (e.type === 'burst') { splatter(e.at, 10, 4, 0.11); cut(e.at, rand(-PI, PI), 1.1, { width: 0.1, life: 0.2 }); }
    }

    const warned = new WeakSet();
    let beat = 0;
    function follow(match, dt, time) {
        const step = (beat += dt) > 0.045;
        if (step) beat = 0;
        let n = 0;
        for (const s of match.shots) {
            if (s.element !== 'void' || n >= ORBS) continue;
            const g = orbs[n++];
            g.visible = true;
            g.position.set(s.x, s.y, s.z);
            g.scale.setScalar(s.move.radius * (1 + Math.sin(time * 30) * 0.12));
            if (step) droplet(s.x + rand(-0.2, 0.2), s.y + rand(-0.2, 0.2), s.z + rand(-0.2, 0.2), { size: 0.13, life: 0.25, g: 0, vy: rand(-0.6, 0.6) });
        }
        for (; n < ORBS; n++) orbs[n].visible = false;
        for (const t of match.traps) {
            if (t.element !== 'void' || warned.has(t)) continue;
            warned.add(t);  // the warning: a tear that creeps open to its full width, cracks reaching its edge
            const time = t.t / 60;
            tear(t, t.r, time, { open: time * 0.85 });
            for (let i = 0; i < 6; i++) {
                const a = i / 6 * TAU + 0.3;
                line([t.x, t.y + 0.07, t.z], [t.x + Math.cos(a) * t.r * 1.15, t.y + 0.07, t.z + Math.sin(a) * t.r * 1.15], { width: 0.09, life: time, draw: time * 0.8, flatOnFloor: true, paint: pale });
            }
        }
        for (const f of match.fighters) {
            if (f.def.element !== 'void') continue;
            if (f.state === 'attack' && f.moveKey === 'ultimate') darkFor = sunFor = Math.max(darkFor, 0.3);
            if (f.state === 'attack' && f.moveKey === 'heavy' && f.charged > 2 && step) cut({ x: f.pos.x + rand(-0.9, 0.9), y: f.pos.y + rand(0.3, 1.7), z: f.pos.z + rand(-0.9, 0.9) }, rand(1.2, 1.9), 0.8, { width: 0.07, life: 0.18 });
            if (f.state === 'dodge' && step) tear(f.pos, 0.5, 0.25);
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
        follow(match, dt, time);
        for (const s of strokes) {
            if (!alive(s, dt, s.body, s.rim)) continue;
            const age = s.max - s.life, shown = Math.min(1, age / s.draw), gone = Math.max(0, 1 - s.life / (s.max * 0.38));
            const from = Math.floor(gone * SEGMENTS), to = Math.ceil(shown * SEGMENTS);
            s.body.geometry.setDrawRange(from * 6, Math.max(0, to - from) * 6);
            s.rim.geometry.setDrawRange(from * 6, Math.max(0, to - from) * 6);
        }
        for (const t of tears) {
            if (!alive(t, dt, t.g)) continue;
            const age = t.max - t.life, open = Math.min(1, age / t.open), shut = Math.min(1, t.life / 0.15);
            t.g.scale.setScalar(t.radius * Math.max(0.05, (0.3 + 0.7 * open) * shut));
        }
        for (const d of drops) {
            if (!alive(d, dt, d.m)) continue;
            const p = d.m.position;
            d.vy -= d.g * dt;
            p.x += d.vx * dt; p.y = Math.max(0.04, p.y + d.vy * dt); p.z += d.vz * dt;
            d.m.rotation.x += dt * 9;
            d.m.scale.setScalar(d.size * Math.min(1, d.life * 6));
        }
        // Darkness comes and goes gently: it is never a flash
        darkFor -= dt;
        dark = darkFor > 0 ? Math.min(1, dark + dt * 2.8) : Math.max(0, dark - dt * 2.2);
        floorShade.visible = skyShade.visible = dark > 0;
        floorShade.material.opacity = dark * 0.66;
        skyShade.material.opacity = dark * 0.72;
        skyShade.position.copy(camera.position);
        sunFor -= dt;
        sun.visible = sunFor > 0;
        if (sun.visible) {
            sunAge += dt;
            const open = Math.min(1, sunAge / 0.55), shut = Math.min(1, sunFor / 0.25);
            sun.scale.setScalar(0.8 * Math.max(0.01, (1 - (1 - open) ** 3) * shut));
            sun.quaternion.copy(camera.quaternion);
            sunRim.rotation.z += dt * 1.6; sunOuter.rotation.z -= dt * 1.1;
        }
    }

    function clear() {
        waiting = [];
        dark = darkFor = sunFor = 0;
        sun.visible = floorShade.visible = skyShade.visible = false;
        for (const s of strokes) { s.life = 0; s.body.visible = s.rim.visible = false; }
        for (const t of tears) { t.life = 0; t.g.visible = false; }
        for (const d of drops) { d.life = 0; d.m.visible = false; }
        for (const g of orbs) g.visible = false;
    }
    // Shows one of each for the warm-up draw, so their shaders are ready before the first move
    function warm() {
        const all = [strokes[0].body, strokes[0].rim, tears[0].g, drops[0].m, orbs[0], sun, floorShade];
        all.forEach(o => { o.visible = true; });
        requestAnimationFrame(() => all.forEach(o => { o.visible = false; }));
    }

    return { on, update, clear, warm };
}
