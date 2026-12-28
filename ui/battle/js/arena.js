// The arena's scenery, dressed as one of the places in arena-themes.js. Its solid parts use the same numbers as
// the Jolt bodies (data.js).
import { ARENAS, RULES } from './data.js';
import { THEMES, surfaces } from './arena-themes.js';
import { chunk, painted, fbm, noise, random, weld } from './textures.js';

const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;

export function buildArena(scene, id = 'ember') {
    if (!THEMES[id]) id = 'ember';
    const theme = THEMES[id], tex = surfaces(id), rnd = random(11), layout = ARENAS[id];
    const world = new THREE.Group();
    // Built once and then kept: showing it again costs nothing
    const background = new THREE.Color(theme.fog[0]), fog = new THREE.Fog(...theme.fog);
    const show = () => { scene.add(world); scene.background = background; scene.fog = fog; };
    show();

    const hemi = new THREE.HemisphereLight(...theme.hemi);
    const sun = new THREE.DirectionalLight(theme.sun[0], theme.sun[1]);
    sun.position.set(...theme.sun[2]);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, far: 60 });
    sun.shadow.bias = -0.0015;
    const rim = new THREE.DirectionalLight(theme.rim[0], theme.rim[1]);
    rim.position.set(...theme.rim[2]);
    world.add(hemi, sun, rim);

    const add = (geo, material, x, y, z, cast = true) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = cast; world.add(o); return o; };
    // Only what a fight happens on catches shadows: looking them up for far scenery costs frames for nothing
    const catches = o => { o.receiveShadow = true; return o; };
    // Phong, not Standard: these cover most of the screen, and it is much lighter on the graphics card
    const std = ({ roughness = 1, metalness = 0, ...o }) => new THREE.MeshPhongMaterial({ ...o, shininess: 4 + (1 - roughness) * 70, specular: new THREE.Color(0xffffff).multiplyScalar(0.04 + metalness * 0.45) });
    const rock = std({ map: tex.rock.map, normalMap: tex.rock.normalMap, roughness: 0.88, flatShading: true });
    if (tex.rock.emissiveMap) Object.assign(rock, { emissive: new THREE.Color(0xffffff), emissiveMap: tex.rock.emissiveMap, emissiveIntensity: 0.8 });
    const floor = std({ map: tex.floor.map, normalMap: tex.floor.normalMap, roughness: id === 'frost' || id === 'void' ? 0.42 : 0.82, metalness: id === 'void' ? 0.3 : 0.05, emissive: 0xffffff, emissiveMap: tex.floor.emissiveMap });
    const slab = std({ color: theme.ledge, map: tex.floor.map, normalMap: tex.floor.normalMap, roughness: 0.6, metalness: 0.15 });
    const trim = std({ color: theme.trim, roughness: 0.3, metalness: 0.65, emissive: theme.trimGlow, emissiveIntensity: 0.6 });

    // --- the platform: a painted floor, a carved rim and a broken underside ------------------------------------
    const R = layout.radius, base = layout.floorY || 0;  // the flooded ruins stand on a pool bed below the old floor
    // A floor that falls away is a core and a ring for each step, all painted as the one floor they were
    const falls = layout.collapse, core = falls ? falls.radii[falls.radii.length - 1] : R;
    const planar = geo => {
        const at = geo.attributes.position, up = geo.attributes.normal, uv = geo.attributes.uv;
        for (let i = 0; i < at.count; i++) if (up.getY(i) > 0.5) uv.setXY(i, at.getZ(i) / (R * 2) + 0.5, at.getX(i) / (R * 2) + 0.5);
        return geo;
    };
    const open = !!layout.open;
    if (!open) {
        const disc = new THREE.CylinderGeometry(core, core, 2, 80);
        catches(add(falls ? planar(disc) : disc, [rock, floor, rock], 0, base - 1, 0, false));
        const flat = (geo, material, y) => { const o = add(geo, material, 0, base + y, 0, false); o.rotation.x = -PI / 2; return o; };
        flat(new THREE.RingGeometry(core - 0.42, core - 0.16, 90), trim, 0.012);
        const lip = add(new THREE.TorusGeometry(core, falls ? 0.1 : 0.17, 8, 90), trim.clone(), 0, base - 0.1, 0, false); lip.rotation.x = PI / 2;
        // The rings that fall, outermost first: each with its top, its two faces, its edge and its warning glow
    }
    const rings = (falls ? falls.radii : []).map((inner, n) => {
        const outer = n ? falls.radii[n - 1] : R, group = new THREE.Group();
        const put = (geo, material, y) => { const o = new THREE.Mesh(geo, material); o.position.y = y; o.receiveShadow = true; group.add(o); return o; };
        put(planar(new THREE.RingGeometry(inner, outer, 90, 1).rotateX(-PI / 2)), floor, base);
        for (const r of [inner, outer]) put(new THREE.CylinderGeometry(r, r, 2, 90, 1, true), rock, base - 1);
        put(new THREE.RingGeometry(outer - 0.42, outer - 0.16, 90).rotateX(-PI / 2), trim, base + 0.012);
        put(new THREE.TorusGeometry(outer, 0.13, 8, 90).rotateX(PI / 2), trim, base - 0.1);
        const glow = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 90, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xFFD23A, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));  // bright enough to read on any floor
        glow.position.y = base + 0.02; glow.visible = false; group.add(glow);
        world.add(group);
        return { group, glow, fell: null };
    });
    if (!open) {
        for (let i = 0; i < (falls ? 0 : 36); i++) {
            const a = i / 36 * TAU, o = add(chunk(0.55, 0.34, 0.3, { seed: i + 3, rough: 0.2, scale: 0.5 }), rock, Math.cos(a) * (R + 0.08), base - 0.55 - rnd() * 0.2, Math.sin(a) * (R + 0.08), false);
            o.rotation.y = -a + PI / 2;
        }
        add(new THREE.CylinderGeometry(core * 0.93, core * 0.25, 7, 22, 3, true), rock, 0, base - 5.4, 0, false);
        for (let i = 0; i < 22; i++) { const a = rnd() * TAU, d = 3 + rnd() * 7, tall = 1.5 + rnd() * 4, o = add(new THREE.ConeGeometry(0.5 + rnd() * 1.1, tall, 6), rock, Math.cos(a) * d, base - 2.2 - (10 - d) * 0.45 - tall / 2, Math.sin(a) * d, false); o.rotation.x = PI; }
    }

    // --- the islands of a flooded place ------------------------------------------------------------------------
    if (layout.island) {
        const tall = -base, mid = base / 2;
        catches(add(new THREE.CylinderGeometry(layout.island.r, layout.island.r + 0.25, tall, 40), [rock, floor, rock], 0, mid, 0));
        add(new THREE.TorusGeometry(layout.island.r, 0.1, 6, 60), trim, 0, -0.04, 0, false).rotation.x = PI / 2;
        for (const b of layout.blocks) {
            catches(add(new THREE.BoxGeometry(b.hx * 2, tall, b.hz * 2), slab, b.x, mid, b.z));
            add(new THREE.BoxGeometry(b.hx * 2 + 0.14, 0.12, b.hz * 2 + 0.14), trim, b.x, -0.07, b.z, false);
        }
    }

    // --- what you can stand on and hide behind -----------------------------------------------------------------
    // Pillars and ledges turn see-through when they stand between the camera and the fight, so each has its own
    const own = (...materials) => materials.map(m => { const c = m.clone(); c.transparent = true; return c; });
    const cover = id === 'ruins' ? std({ color: 0x4E8030, roughness: 0.95, flatShading: true }) : id === 'frost' ? std({ color: 0xF2F8FF, roughness: 0.6 }) : null;
    const ledges = layout.ledges.map((l, n) => {
        const materials = own(slab, trim, rock, ...(cover ? [cover] : [])), [top, edge, under, soft] = materials;
        catches(add(new THREE.BoxGeometry(l.hx * 2, l.hy * 2, l.hz * 2), top, l.x, l.y, l.z));
        add(new THREE.BoxGeometry(l.hx * 2 + 0.1, 0.08, l.hz * 2 + 0.1), edge, l.x, l.y - l.hy, l.z);
        for (let i = 0; i < 5; i++) add(chunk(0.34, 0.26 + rnd() * 0.3, 0.6, { seed: 60 + n * 9 + i, scale: 0.6 }), under, l.x + (i - 2) * 0.82, l.y - l.hy - 0.18, l.z + (rnd() - 0.5) * 0.8, false);
        if (soft) for (const s of [-1, 1]) add(chunk(0.9, 0.09, 0.22, { seed: 80 + n + s, square: 1, rough: 0.35 }), soft, l.x + s * 0.9, l.y + l.hy, l.z - l.hz + 0.2, false);
        return { x: l.x, z: l.z, r: l.hz, materials };
    });
    const pillars = layout.pillars.map((p, n) => {
        const materials = own(rock, trim, slab, ...(cover ? [cover] : [])), [body, cap, foot, soft] = materials, before = world.children.length;
        const shaft = new THREE.CylinderGeometry(p.r * 0.9, p.r, p.h, 24, 6), at = shaft.attributes.position;
        for (let i = 0; i < at.count; i++) {  // fluted, and worn
            const x = at.getX(i), z = at.getZ(i), d = Math.hypot(x, z);
            if (d < 0.01) continue;
            const k = 1 - 0.06 * Math.abs(Math.sin(Math.atan2(z, x) * 6)) + (noise(x * 4 + n * 9, at.getY(i) * 3 + z * 4) - 0.5) * 0.1;
            at.setXYZ(i, x * k, at.getY(i), z * k);
        }
        shaft.computeVertexNormals();
        catches(add(shaft, body, p.x, base + p.h / 2, p.z));
        add(new THREE.CylinderGeometry(p.r * 1.14, p.r * 0.98, 0.26, 12), cap, p.x, base + p.h - 0.13, p.z);
        add(new THREE.CylinderGeometry(p.r * 1.02, p.r * 1.2, 0.34, 12), foot, p.x, base + 0.17, p.z);
        add(new THREE.TorusGeometry(p.r * 0.97, 0.07, 6, 24), cap, p.x, base + p.h * 0.66, p.z, false).rotation.x = PI / 2;
        if (soft) add(chunk(p.r * 0.95, 0.16, p.r * 0.95, { seed: 90 + n, square: 1, rough: 0.3 }), soft, p.x, base + p.h + 0.02, p.z, false);
        // A pillar that can break is kept apart, with the stump and stones it leaves
        let whole = null, rubble = null;
        if (layout.cover) {
            whole = new THREE.Group();
            for (const o of world.children.slice(before)) whole.add(o);
            rubble = new THREE.Group();
            for (let i = 0; i < 7; i++) {
                const a = i * 2.4 + n, d = i ? p.r * (0.5 + rnd() * 0.9) : 0, s = i ? 0.2 + rnd() * 0.3 : p.r * 0.8;
                const o = new THREE.Mesh(chunk(s, s * 0.6, s, { seed: 160 + n * 9 + i, rough: 0.3, square: 0.8 }), rock);
                o.position.set(p.x + Math.cos(a) * d, base + s * 0.4, p.z + Math.sin(a) * d); o.rotation.y = a; o.castShadow = o.receiveShadow = true;
                rubble.add(o);
            }
            rubble.visible = false;
            world.add(whole, rubble);
        }
        return { ...p, materials, whole, rubble };
    });
    const gems = [];
    const movers = layout.movers.map((m, n) => {
        const o = catches(add(new THREE.BoxGeometry(m.hx * 2, m.hy * 2, m.hz * 2), slab, m.x, m.y, m.z));
        o.add(new THREE.Mesh(new THREE.BoxGeometry(m.hx * 2 + 0.1, 0.07, m.hz * 2 + 0.1), trim));
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), new THREE.MeshBasicMaterial({ color: theme.splash })); gem.position.y = -m.hy - 0.3; o.add(gem);
        gems.push(gem);
        // a floating slab has a lump of rock under it
        if (layout.lives) o.add(new THREE.Mesh(chunk(m.hx * 0.8, 0.5, m.hz * 0.8, { seed: 130 + n, rough: 0.3, square: 0.9, scale: 0.5 }), rock).translateY(-m.hy - 0.45));
        return o;
    });
    const crateMat = std({ map: tex.wood.map, normalMap: tex.wood.normalMap, roughness: 0.8 });
    const crates = layout.crates.map(c => catches(add(new THREE.BoxGeometry(1.1, 1.1, 1.1), crateMat, c.x, 0.55, c.z)));

    const pad = add(new THREE.CylinderGeometry(layout.pad.r, layout.pad.r, 0.08, 32), std({ color: 0x7FE9E2, emissive: 0x2FB8C0, emissiveIntensity: 0.8 }), layout.pad.x, 0.04, layout.pad.z, false);
    const padRing = add(new THREE.TorusGeometry(0.6, 0.05, 6, 30), new THREE.MeshBasicMaterial({ color: 0xE8FFFD }), layout.pad.x, 0.2, layout.pad.z, false);
    padRing.rotation.x = PI / 2;

    // --- the sky and what lies below ---------------------------------------------------------------------------
    const dome = add(new THREE.SphereGeometry(170, 40, 24), new THREE.MeshBasicMaterial({ map: tex.sky, side: THREE.BackSide, fog: false, depthWrite: false }), 0, 0, 0, false);
    dome.renderOrder = 2;  // after everything solid, so only the sky you can see is painted
    const moving = [];  // things that change with time
    const sheet = (draw, size, repeat, options, y) => {
        const map = painted(size, size, draw, repeat);
        const o = add(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ map, ...options }), 0, y, 0, false);
        o.rotation.x = -PI / 2;
        o.renderOrder = 1;  // after the platform, for the same reason
        return map;
    };
    const tiles = (paint) => (x, s) => {
        const img = x.createImageData(s, s);
        for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const c = paint(i / s, j / s), k = (j * s + i) * 4; img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = c[3] === undefined ? 255 : c[3]; }
        x.putImageData(img, 0, 0);
    };
    const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); return a.map((v, i) => v + (b[i] - v) * t); };
    const depth = layout.lavaY - 1.4;
    if (theme.below === 'lava') {
        const map = sheet(tiles((u, v) => {
            const flow = fbm(u * 6 + fbm(u * 12, v * 12, 12) * 2, v * 6, 6), crust = fbm(u * 14, v * 14, 14, 3);
            return crust > 0.56 ? mix([70, 18, 22], [30, 8, 14], (crust - 0.56) * 9) : mix(mix([190, 34, 10], [255, 120, 20], flow * 2.4 - 0.7), [255, 225, 120], (flow - 0.62) * 7);
        }), 256, 9, {}, depth);
        moving.push(t => map.offset.set(t * 0.006, Math.sin(t * 0.1) * 0.05));
    } else if (theme.below === 'water') {
        const map = sheet(tiles((u, v) => { const n = fbm(u * 8, v * 8, 8), line = Math.abs(fbm(u * 10 + n * 2, v * 10, 10, 3) - 0.5); return mix(mix([10, 58, 66], [34, 120, 112], n * 2 - 0.5), [190, 250, 235], (0.035 - line) * 18); }), 256, 12, {}, depth);
        moving.push(t => map.offset.set(t * 0.01, t * 0.006));
    } else {
        const cloud = theme.below === 'clouds';
        const puffs = (seed, colour, cut) => tiles((u, v) => { const n = fbm(u * 6 + seed, v * 6 + seed, 6, 5); return [...colour, Math.max(0, Math.min(1, (n - cut) * 5)) * 255]; });
        const far = sheet(puffs(3, cloud ? [110, 130, 180] : [90, 40, 160], 0.42), 256, 7, { transparent: true, opacity: cloud ? 1 : 0.6, depthWrite: false }, depth - 4);
        const near = sheet(puffs(9, cloud ? [225, 236, 255] : [40, 170, 180], 0.5), 256, 5, { transparent: true, opacity: cloud ? 0.85 : 0.4, depthWrite: false }, depth);
        moving.push(t => { far.offset.set(t * 0.004, t * 0.001); near.offset.set(t * 0.009, t * 0.003); });
    }

    // --- the world around --------------------------------------------------------------------------------------
    const ringAt = (i, of, near, far) => { const a = i / of * TAU + rnd() * 0.2, r = near + rnd() * (far - near); return [Math.cos(a) * r, Math.sin(a) * r, a]; };
    const glowMap = painted(64, 64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    const halo = (colour, size, x, y, z, opacity = 0.8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); s.position.set(x, y, z); world.add(s); return s; };
    const many = (geo, material, spots) => {
        const o = new THREE.InstancedMesh(geo, material, spots.length), d = new THREE.Object3D(), c = new THREE.Color();
        spots.forEach((s, i) => {
            d.position.set(s.x, s.y, s.z); d.rotation.set(s.rx || 0, s.ry || 0, s.rz || 0); d.scale.set(s.sx || s.s || 1, s.sy || s.s || 1, s.sz || s.s || 1); d.updateMatrix(); o.setMatrixAt(i, d.matrix);
            if (s.c !== undefined) o.setColorAt(i, c.setHex(s.c));
        });
        world.add(o);
        return o;
    };

    if (theme.backdrop === 'volcano') {
        for (let i = 0; i < 26; i++) { const [x, z] = ringAt(i, 26, 32, 50), h = 8 + rnd() * 16; add(new THREE.ConeGeometry(3 + rnd() * 3.5, h, 7), rock, x, layout.lavaY - 2 + h / 2, z, false).rotation.y = rnd() * PI; }
        for (const [x, z, s] of [[-52, -72, 1.25], [66, -48, 0.85]]) {  // smoking mountains
            add(new THREE.CylinderGeometry(7 * s, 30 * s, 34 * s, 14, 4, true), rock, x, layout.lavaY + 15 * s, z, false);
            halo(0xFF6A20, 34 * s, x, layout.lavaY + 34 * s, z, 0.9);
            for (let i = 0; i < 6; i++) { const smoke = halo(0x40202C, (14 + i * 4) * s, x + i * 2, layout.lavaY + (38 + i * 6) * s, z, 0.7); smoke.material.blending = THREE.NormalBlending; moving.push(t => { smoke.position.x = x + i * 2 + Math.sin(t * 0.2 + i) * 2; }); }
        }
    } else if (theme.backdrop === 'jungle') {
        const bark = std({ color: 0x5A4028, map: tex.rock.map, normalMap: tex.rock.normalMap, roughness: 1 });
        const leaves = [], greens = [0x2F6A2A, 0x3E8434, 0x5AA040, 0x24542C, 0x76B44A];
        for (let i = 0; i < 24; i++) {
            const [x, z] = ringAt(i, 24, 36, 60), h = 12 + rnd() * 14, top = layout.lavaY - 3 + h;
            add(new THREE.CylinderGeometry(0.45 + rnd() * 0.5, 1.2 + rnd(), h, 8), bark, x, layout.lavaY - 3 + h / 2, z, false);
            for (let k = 0; k < 16; k++) leaves.push({ x: x + (rnd() - 0.5) * 8, y: top + (rnd() - 0.45) * 4, z: z + (rnd() - 0.5) * 8, sx: 1.1 + rnd() * 1.5, sy: 0.6 + rnd() * 0.8, sz: 1.1 + rnd() * 1.5, ry: rnd() * PI, rx: (rnd() - 0.5) * 0.5, c: greens[(i + k) % 5] });
            if (i % 2) for (let k = 0; k < 5; k++) add(new THREE.CylinderGeometry(0.05, 0.02, 3 + rnd() * 5, 4), bark, x + (rnd() - 0.5) * 5, top - 3 - rnd(), z + (rnd() - 0.5) * 5, false);  // hanging creepers
        }
        for (let i = 0; i < 60; i++) { const [x, z] = ringAt(i, 60, 22, 46); leaves.push({ x, y: layout.lavaY - 1.4, z, sx: 1.4 + rnd() * 2, sy: 0.7 + rnd(), sz: 1.4 + rnd() * 2, c: greens[i % 5] }); }
        const sprigs = painted(128, 128, (x, s) => {
            const r = random(17);
            x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, s, s);
            for (let i = 0; i < 260; i++) { const t = 110 + r() * 145 | 0; x.fillStyle = `rgb(${t},${t},${t})`; x.beginPath(); x.ellipse(r() * s, r() * s, 3 + r() * 6, 1.5 + r() * 3, r() * PI, 0, TAU); x.fill(); }
        }, 3);
        many(chunk(1, 1, 1, { detail: 2, rough: 0.55, square: 1, seed: 5 }), std({ map: sprigs, roughness: 0.95, flatShading: true }), leaves);
        // fallen arches and a great stone face, half swallowed by the green
        const block = (sx, sy, sz, x, y, z, ry = 0) => { const o = add(chunk(sx, sy, sz, { seed: 7 + (x * 3 | 0), square: 0.35, rough: 0.08, scale: 0.35 }), rock, x, y, z, false); o.rotation.y = ry; return o; };
        for (const [cx, cz, ry] of [[-19, -20, 0.7], [22, -16, -0.9]]) {
            const dx = Math.cos(ry) * 3, dz = -Math.sin(ry) * 3;
            block(1.1, 6, 1.1, cx - dx, -0.5, cz - dz, ry); block(1.1, 6, 1.1, cx + dx, -0.5, cz + dz, ry); block(4.6, 0.8, 1.3, cx, 6.2, cz, ry);
        }
        block(5, 6, 3, 0, 0.5, -31); block(5.4, 0.9, 3.4, 0, 6.8, -31); block(0.9, 2.4, 1, 0, 1.6, -28);
        for (const s of [-1, 1]) { block(1.3, 0.55, 0.5, s * 2.2, 3.4, -27.9); halo(0x58F0C8, 3.4, s * 2.2, 3.4, -27.2, 0.9); }
        // water falling off a ledge
        const fall = painted(128, 256, (x, w, h) => { const r = random(5); x.fillStyle = 'rgba(190,240,235,.4)'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.5})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 12 + r() * 40); } });
        const water = add(new THREE.PlaneGeometry(6, 20), new THREE.MeshBasicMaterial({ map: fall, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }), -30, 2.5, -20, false);
        water.rotation.y = 0.9;
        block(5, 1.2, 3, -31, 13.6, -20.8, 0.9);
        halo(0xE8FFFA, 9, -30, layout.lavaY - 0.5, -20, 0.55);
        moving.push(t => { fall.offset.y = t * 0.7; });
    } else if (theme.backdrop === 'peaks') {
        const snow = std({ color: 0xE8F2FF, roughness: 0.7, flatShading: true });
        for (let i = 0; i < 22; i++) {
            const [x, z] = ringAt(i, 22, 38, 70), h = 18 + rnd() * 26, w = 8 + rnd() * 9, turn = rnd() * PI, base = layout.lavaY - 8;
            add(new THREE.ConeGeometry(w, h, 7), rock, x, base + h / 2, z, false).rotation.y = turn;
            add(new THREE.ConeGeometry(w * 0.4, h * 0.4, 7), snow, x, base + h * 0.8 + 0.2, z, false).rotation.y = turn;
        }
        const ice = std({ color: 0xA8E4FF, roughness: 0.08, metalness: 0.35, emissive: 0x1A5A9A, emissiveIntensity: 0.6, flatShading: true }), shards = [];
        for (let i = 0; i < 46; i++) {
            const [x, z] = ringAt(i, 46, 17, 30), s = 0.6 + rnd() * 1.5;
            shards.push({ x, y: layout.lavaY + rnd() * 1.5, z, sx: s, sy: s * (2.5 + rnd() * 2), sz: s, rz: (rnd() - 0.5) * 0.7, rx: (rnd() - 0.5) * 0.7, ry: rnd() * PI });
        }
        many(new THREE.OctahedronGeometry(1), ice, shards);
    } else {
        // broken stones adrift, each with its own crystal, and great rings turning far off
        const crystal = std({ color: theme.crystal, roughness: 0.1, metalness: 0.4, emissive: theme.crystal, emissiveIntensity: 0.55, flatShading: true });
        for (let i = 0; i < 18; i++) {
            const [x, z] = ringAt(i, 18, 24, 48), y = -6 + rnd() * 18, s = 1.2 + rnd() * 3, isle = new THREE.Group();
            const stone = new THREE.Mesh(chunk(s, s * 0.7, s, { seed: 100 + i, rough: 0.3, square: 1, scale: 0.3 }), rock), shard = new THREE.Mesh(new THREE.OctahedronGeometry(s * 0.34), crystal);
            shard.scale.y = 2.6; shard.position.y = s * 1.1;
            isle.add(stone, shard); isle.position.set(x, y, z); isle.rotation.set(rnd() * 0.5, rnd() * TAU, rnd() * 0.5); world.add(isle);
            moving.push(t => { isle.position.y = y + Math.sin(t * 0.35 + i * 2) * 0.7; isle.rotation.y += 0.0006; });
        }
        for (const [radius, x, y, z, rx, colour] of [[26, 0, 8, -62, 0.35, 0x8A6AFF], [18, 0, 8, -62, 1.1, 0x50E8D8], [11, 52, 16, -30, 0.7, 0xD070FF]]) {
            const o = add(new THREE.TorusGeometry(radius, 0.35, 6, 90), new THREE.MeshBasicMaterial({ color: colour, fog: false }), x, y, z, false);
            o.rotation.x = rx;
            moving.push(t => { o.rotation.z = t * 0.03 * (rx > 0.5 ? -1 : 1); o.rotation.y = Math.sin(t * 0.07) * 0.4; });
        }
    }

    // --- lamps round the edge ----------------------------------------------------------------------------------
    const flames = [];
    for (let i = 0; i < (open ? 0 : 8); i++) {
        const a = i / 8 * TAU + PI / 8, x = Math.cos(a) * (R - 0.7), z = Math.sin(a) * (R - 0.7);
        add(new THREE.CylinderGeometry(0.12, 0.22, 1.05 - base, 8), rock, x, (1.05 + base) / 2, z);
        add(new THREE.CylinderGeometry(0.3, 0.14, 0.2, 10), trim, x, 1.12, z);
        const fire = theme.lamp === 'fire', colour = fire ? 0xFFC14D : theme.crystal;
        const flame = add(fire ? new THREE.ConeGeometry(0.2, 0.6, 8) : new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: colour }), x, fire ? 1.48 : 1.55, z, false);
        if (!fire) flame.scale.y = 1.8;
        const glow = halo(fire ? 0xFF8A20 : theme.crystal, 1.9, x, 1.5, z, 0.65);
        if (rings.length) rings[0].group.add(...world.children.slice(-4));  // the lamps stand on the outer ring, and go with it
        flames.push({ flame, glow, fire });
    }

    // --- what drifts in the air --------------------------------------------------------------------------------
    const P = theme.particles, spots = new Float32Array(P.count * 3), seeds = [];
    for (let i = 0; i < P.count; i++) seeds.push({ x: (rnd() - 0.5) * 46, y: rnd() * 16, z: (rnd() - 0.5) * 46, v: 0.5 + rnd(), p: rnd() * TAU });
    const dust = new THREE.BufferGeometry();
    dust.setAttribute('position', new THREE.BufferAttribute(spots, 3).setUsage(THREE.DynamicDrawUsage));
    const motes = new THREE.Points(dust, new THREE.PointsMaterial({ map: glowMap, color: P.colour, size: P.size * 2, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    motes.frustumCulled = false;
    world.add(motes);
    const drift = t => {
        seeds.forEach((s, i) => {
            spots[i * 3] = s.x + Math.sin(t * 0.4 * s.v + s.p) * P.drift * 2;
            spots[i * 3 + 1] = (((s.y + t * P.rise * s.v) % 16) + 16) % 16;
            spots[i * 3 + 2] = s.z + Math.cos(t * 0.3 * s.v + s.p * 2) * P.drift * 2;
        });
        dust.attributes.position.needsUpdate = true;
    };
    drift(0);

    // the wind, seen: pale streaks that cross the deck while a gust blows, thickening as it warns
    let gusts = null;
    if (layout.wind) {
        const count = 70, at = new Float32Array(count * 6), seeds = Array.from({ length: count }, () => ({ a: (rnd() - 0.5) * 34, b: rnd() * 40 - 20, y: rnd() * 8, v: 0.8 + rnd() * 0.5 }));
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
        const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xEAF6FF, transparent: true, opacity: 0, depthWrite: false }));
        lines.frustumCulled = false;
        world.add(lines);
        gusts = (t, wind) => {
            lines.visible = !!wind;
            if (!wind) return;
            lines.material.opacity = wind.warning ? 0.2 : 0.2 + wind.strength * 0.5;
            const long = wind.warning ? 0.5 : 1 + wind.strength * 1.6, speed = wind.warning ? 5 : 16;
            seeds.forEach((s, i) => {
                const along = ((s.b + t * speed * s.v + 20) % 40) - 20, x = wind.x * along + wind.z * s.a, z = wind.z * along - wind.x * s.a;
                at.set([x, s.y, z, x - wind.x * long, s.y, z - wind.z * long], i * 6);
            });
            g.attributes.position.needsUpdate = true;
        };
    }

    // --- water that rises and falls, and the ice left on it ----------------------------------------------------
    let pool = null;
    const moving3 = [];  // meshes that are moved each frame
    if (layout.water) {
        const ripples = painted(256, 256, (x, s) => {
            const img = x.createImageData(s, s);
            for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
                const u = i / s, v = j / s, n = fbm(u * 6, v * 6, 6), line = Math.max(0, 1 - Math.abs(fbm(u * 9 + n * 2, v * 9, 9, 3) - 0.5) * 26), k = (j * s + i) * 4;
                img.data[k] = 40 + line * 190; img.data[k + 1] = 150 + line * 100; img.data[k + 2] = 165 + line * 85; img.data[k + 3] = 110 + line * 120;
            }
            x.putImageData(img, 0, 0);
        }, 4);
        const skin = new THREE.MeshPhongMaterial({ map: ripples, transparent: true, opacity: 0.85, depthWrite: false, shininess: 90, specular: new THREE.Color(0x9fe8e0), emissive: 0x0B3A44, side: THREE.DoubleSide });
        const top = add(new THREE.CircleGeometry(R, 72), skin, 0, 0, 0, false);
        top.rotation.x = -PI / 2;
        // the edge of the pool, seen from outside: a wall of water as tall as the water is deep
        const side = add(new THREE.CylinderGeometry(R, R, 1, 72, 1, true), new THREE.MeshBasicMaterial({ color: 0x2C8C8A, transparent: true, opacity: 0.35, depthWrite: false }), 0, 0, 0, false);
        const ice = std({ color: 0xE8F8FF, roughness: 0.15, metalness: 0.2, emissive: 0x2A6A9A, emissiveIntensity: 0.6, flatShading: true });
        const half = RULES.floe.half, rafts = Array.from({ length: RULES.floe.most }, (_, i) => { const o = add(chunk(half * 1.08, 0.2, half * 1.08, { seed: 140 + i, square: 0.45, rough: 0.16 }), ice, 0, 0, 0, false); o.visible = false; return o; });
        moving3.push(top, side, ...rafts);
        pool = (t, tide, floes) => {
            const level = tide ? tide.level : layout.water.low, deep = level - base;
            top.position.y = level;
            side.scale.y = deep; side.position.y = base + deep / 2;
            ripples.offset.set(t * 0.012, Math.sin(t * 0.35) * 0.02 + t * 0.006);
            rafts.forEach((o, i) => { const f = floes[i]; o.visible = !!f; if (f) { o.position.set(f.x, level, f.z); o.scale.setScalar(Math.min(1, f.t / 60, 0.3 + (RULES.floe.ticks - f.t) / 12)); } });
        };
        pool(0, null, []);
    }

    // --- open air: where the edge is, how high you are, and the crystals --------------------------------------
    let air = null;
    if (open) {
        const floorLine = layout.lavaY + 2;
        const line = (colour, opacity) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false });
        // hoops at three heights mark the edge; rings far below give the eye a ground to measure against
        const marks = [];
        for (const [y, r, o] of [[0, layout.radius, 0.5], [layout.ceiling, layout.radius, 0.18], [floorLine, layout.radius, 0.35], [floorLine, layout.radius * 0.66, 0.2], [floorLine, layout.radius * 0.33, 0.2]]) {
            const hoop = add(new THREE.TorusGeometry(r, 0.045, 6, 120), line(y === floorLine ? 0x7A6AD0 : 0x8AF0E8, o), 0, y, 0, false);
            hoop.rotation.x = PI / 2;
            marks.push(hoop);
        }
        const gemMat = std({ color: 0xBFFFF4, emissive: 0x2FE0C8, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.4, flatShading: true });
        const crystals = layout.crystals.map(c => {
            const gem = add(new THREE.OctahedronGeometry(0.45), gemMat, c.x, c.y, c.z, false), glow = halo(0x6AFFE8, 2.6, c.x, c.y, c.z, 0.75);
            gem.scale.y = 1.5;
            return { gem, glow };
        });
        // under each fighter a line down to a disc: where they are over the ground that is not there
        const drops = [0xBFF4EC, 0xFF8A7A].map(colour => {
            const post = add(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), line(colour, 0.45), 0, 0, 0, false);
            const disc = add(new THREE.RingGeometry(0.35, 0.6, 32), line(colour, 0.8), 0, floorLine, 0, false);
            disc.rotation.x = -PI / 2;
            post.visible = disc.visible = false;
            return { post, disc };
        });
        moving3.push(...marks, ...crystals.map(c => c.gem), ...drops.flatMap(d => [d.post, d.disc]));
        air = (time, live, fighters) => {
            crystals.forEach(({ gem, glow }, i) => {
                const c = live && live[i] || layout.crystals[i], here = !(live && live[i] && live[i].away);
                gem.visible = glow.visible = here;
                gem.position.set(c.x, c.y, c.z); glow.position.copy(gem.position);
                gem.rotation.y = time * 1.4 + i;
            });
            drops.forEach(({ post, disc }, i) => {
                const f = fighters && fighters[i], tall = f ? f.pos.y - floorLine : 0;
                post.visible = disc.visible = tall > 0.5;
                if (!post.visible) return;
                post.scale.y = tall; post.position.set(f.pos.x, floorLine + tall / 2, f.pos.z);
                disc.position.set(f.pos.x, floorLine, f.pos.z);
            });
        };
    }

    // the still stonework goes to the graphics card in a few pieces instead of a hundred
    weld(world, new Set([...crates, ...flames.map(f => f.flame), pad, padRing, ...moving3]));

    return {
        id, theme, sun, crates, show,
        hide() { scene.remove(world); },
        // eye: the camera; spots: what must stay in view
        clearView(eye, spots) {
            for (const p of [...pillars, ...ledges]) {
                const blocking = spots.some(s => {
                    const dx = s.x - eye.x, dz = s.z - eye.z, t = Math.max(0, Math.min(1, ((p.x - eye.x) * dx + (p.z - eye.z) * dz) / (dx * dx + dz * dz || 1)));
                    return t < 0.97 && Math.hypot(eye.x + dx * t - p.x, eye.z + dz * t - p.z) < p.r + 0.9;
                });
                for (const m of p.materials) { m.opacity += ((blocking ? 0.22 : 1) - m.opacity) * 0.25; m.depthWrite = m.opacity > 0.9; }
            }
        },
        update(time, moverStates, crateStates, still, wind = null, tide = null, floes = [], ground = null, crystals = null, fighters = null) {
            if (air) air(still ? 0 : time, crystals, fighters);
            rings.forEach((ring, i) => {
                const gone = !!ground && ground.stage > i;
                if (!gone) ring.fell = null;
                else if (ring.fell === null) ring.fell = time;
                const t = gone ? time - ring.fell : 0;
                ring.group.visible = !gone || !still && t < 2.2;
                ring.group.position.y = gone ? -t * t * 7 : 0;
                ring.group.rotation.z = gone ? t * 0.03 : 0;
                ring.glow.visible = !!ground && ground.warning > 0 && ground.stage === i;
                if (ring.glow.visible) ring.glow.material.opacity = still ? 0.45 : 0.4 + 0.3 * Math.sin(time * 10);
            });
            if (layout.cover) pillars.forEach((p, i) => { const up = !ground || ground.cover[i].up; p.whole.visible = up; p.rubble.visible = !up && Math.hypot(p.x, p.z) < ground.radius; });
            pad.visible = padRing.visible = layout.pad.r > 0 && (!ground || Math.hypot(layout.pad.x, layout.pad.z) < ground.radius);
            if (pool) pool(still ? 0 : time, tide, floes);
            if (moverStates) moverStates.forEach((m, i) => movers[i].position.set(m.x, m.y, m.z));
            if (gusts) gusts(time, wind);
            crateStates.forEach((c, i) => {
                crates[i].visible = !!c;
                if (c) { crates[i].position.set(c.x, c.y, c.z); crates[i].quaternion.set(c.qx, c.qy, c.qz, c.qw); }
            });
            for (const gem of gems) gem.rotation.y = time;
            flames.forEach(({ flame, glow, fire }, i) => {
                const flicker = Math.sin(time * (fire ? 11 : 2) + i * 2);
                if (fire) flame.scale.set(1, 1 + flicker * 0.22, 1); else flame.rotation.y = time * 0.8 + i;
                glow.material.opacity = 0.6 + flicker * (fire ? 0.12 : 0.2);
            });
            padRing.position.y = 0.15 + (time * 0.9 % 1) * 0.7;
            padRing.scale.setScalar(1.2 - (time * 0.9 % 1) * 0.6);
            pad.material.emissiveIntensity = 0.7 + Math.sin(time * 4) * 0.2;
            if (still) return;  // reduced motion: the world holds still
            for (const move of moving) move(time);
            drift(time);
        },
        // Takes the whole place down again. Painted surfaces are kept by arena-themes.js and only leave the graphics card
        dispose() {
            scene.remove(world);
            world.traverse(o => {
                if (o.geometry) o.geometry.dispose();
                if (o.isInstancedMesh) o.dispose();
                for (const material of [].concat(o.material || [])) { for (const value of Object.values(material)) if (value && value.isTexture) value.dispose(); material.dispose(); }
            });
            if (sun.shadow.map) sun.shadow.map.dispose();
        },
    };
}
