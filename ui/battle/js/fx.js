// Effects: one pool of glow particles, a few ground rings, two flash lights, and the shapes that live with the match
// (shots, ice patches, trap rings, flame spiral). Effekseer can later replace what is behind these calls.
import { createEmber } from './ember.js';
import { createFrost } from './frost.js';
import { createVolt } from './volt.js';
import { createNova } from './nova.js';
import { createVerdant } from './verdant.js';
import { createShadow } from './shadow.js';
import { createLumen } from './lumen.js';
import { createCreatureFx, CREATURE_ELEMENTS } from './creature-fx.js';
import { LEGEND } from './battle-skins.js';

const THREE = window.THREE;
const PI = Math.PI;

export const PALETTE = {
    fire: { core: 0xFFF3C4, main: 0xFF8A2A, edge: 0xE8381E, gravity: -2.5 },
    ice: { core: 0xF4FDFF, main: 0x9FE4FF, edge: 0x3D7FE0, gravity: 6, shape: 'shard' },
    volt: { core: 0xFFFFFF, main: 0xFFE93C, edge: 0x58B8FF, gravity: 1, shape: 'streak' },
    cosmic: { core: 0xFFF4C8, main: 0xB18CFF, edge: 0x4C5CF0, gravity: -4.5, shape: 'star' },
    nature: { core: 0xF2FFD8, main: 0x8CE060, edge: 0xFF9CC4, gravity: -1, shape: 'leaf' },
    light: { core: 0xFFF8D8, main: 0xFFB81A, edge: 0xF08A00, gravity: -5, shape: 'star' },
    void: { core: 0xF0D8FF, main: 0xA048F0, edge: 0x2A0E50, gravity: -6, shape: 'dot', dark: true },
    stone: { core: 0xFFF0D8, main: 0xF09A4A, edge: 0x8D8AA0, gravity: 9, shape: 'shard' },
    drake: { core: 0xFFF3C4, main: 0xFF7A1E, edge: 0xC82A10, gravity: -3 },
    tide: { core: 0xE8FFFF, main: 0x52F0FF, edge: 0x2A3A9A, gravity: 6, shape: 'shard' },  // the Tide Serpent's
    abyss: { core: 0xD8FFF6, main: 0x2FD8C0, edge: 0x3B2A5C, gravity: -5, shape: 'dot', dark: true },
};

function sprite(shape) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 31);
    g.addColorStop(0, '#fff'); g.addColorStop(shape === 'shard' ? 0.5 : 0.25, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    const path = points => { x.beginPath(); points.forEach(([px, py], i) => x[i ? 'lineTo' : 'moveTo'](px, py)); x.closePath(); x.fill(); };
    if (shape === 'shard') path([[32, 1], [44, 32], [32, 63], [20, 32]]);
    else if (shape === 'streak') path([[38, 0], [18, 34], [30, 34], [24, 64], [48, 26], [35, 26], [46, 0]]);
    else if (shape === 'star') path([...Array(10)].map((_, i) => { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 11 : 31; return [32 + Math.cos(a) * r, 32 + Math.sin(a) * r]; }));
    else if (shape === 'ring') { x.clearRect(0, 0, 64, 64); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.stroke(); }
    else if (shape === 'burst') { x.clearRect(0, 0, 64, 64); path([...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2, r = i % 2 ? 7 : i % 4 ? 20 : 31; return [32 + Math.cos(a) * r, 32 + Math.sin(a) * r]; })); }
    else if (shape === 'leaf') { x.beginPath(); x.ellipse(32, 32, 30, 14, -0.7, 0, 7); x.fill(); }
    else x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}

// Turns a material's finished colour round the colour wheel by the shared angle, textures and all
function hued(material, angle) {
    material.onBeforeCompile = shader => {
        shader.uniforms.uHue = angle;
        shader.fragmentShader = 'uniform float uHue;\n' + shader.fragmentShader.replace(/\}\s*$/, `
            if (uHue != 0.0) { vec3 k = vec3(0.57735); float c = cos(uHue); gl_FragColor.rgb = gl_FragColor.rgb * c + cross(k, gl_FragColor.rgb) * sin(uHue) + k * dot(k, gl_FragColor.rgb) * (1.0 - c); }
        }`);
    };
    material.customProgramCacheKey = () => 'hued';
    material.needsUpdate = true;
}

export function createFx(scene, settings, camera, efx) {
    // Each element keeps track of what it made and tints its own pictures, so a legendary skin can recolour it
    const dressing = {};
    function make(element, create) {
        const d = dressing[element] = { angle: { value: 0 }, tint: null };
        const before = scene.children.length;
        const own = { ...efx, play: (name, x, y, z, size, options = {}) => efx.play(name, x, y, z, size, d.tint ? { ...options, tint: d.tint } : options) };
        const made = create(scene, settings, camera, own);
        // Hooked from the start (an angle of nought changes nothing), so picking a legendary skin never rebuilds a shader
        for (const root of scene.children.slice(before)) root.traverse(o => { for (const m of [].concat(o.material || [])) hued(m, d.angle); });
        return made;
    }
    const ember = make('fire', createEmber);  // fire is painted, not made of glow dots
    const frost = make('ice', createFrost);
    const volt = make('volt', createVolt);
    const nova = make('cosmic', createNova);
    const verdant = make('nature', createVerdant);
    const shadow = make('void', createShadow);
    const lumen = make('light', createLumen);
    const soft = sprite('dot'), shapes = { dot: soft, shard: sprite('shard'), streak: sprite('streak'), star: sprite('star'), leaf: sprite('leaf'), ring: sprite('ring'), burst: sprite('burst') };
    const particles = [];
    for (let i = 0; i < 420; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        s.visible = false; scene.add(s); particles.push({ s, life: 0 });
    }
    let cursor = 0;
    function spark(at, o) {
        const p = particles[cursor = (cursor + 1) % particles.length];
        p.life = p.max = o.life || 0.5;
        p.v = { x: o.vx || 0, y: o.vy || 0, z: o.vz || 0 };
        p.g = o.gravity || 0; p.size = o.size || 0.3; p.grow = o.grow || 0;
        p.s.material.map = shapes[o.shape] || (o.shard ? shapes.shard : soft);
        p.s.material.color.setHex(o.color);
        p.s.material.blending = o.solid ? THREE.NormalBlending : THREE.AdditiveBlending;
        p.s.position.set(at.x, at.y, at.z);
        p.s.visible = true;
    }
    const many = n => Math.max(1, Math.round(n * settings.particles));
    function burst(at, element, count = 16, power = 5, size = 0.45) {
        const c = PALETTE[element];
        for (let i = 0; i < many(count); i++) {
            const a = Math.random() * PI * 2, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), v = power * (0.4 + Math.random() * 0.8);
            spark(at, { color: i % 4 === 0 ? c.core : i % 2 ? c.main : c.edge, vx: Math.cos(a) * r * v, vy: Math.abs(u) * v * 0.9, vz: Math.sin(a) * r * v, gravity: c.gravity + 4, life: 0.3 + Math.random() * 0.4, size: size * (0.5 + Math.random()), shape: c.shape, solid: c.dark && i % 4 === 3 });
        }
    }
    function dust(at, count = 10) {
        for (let i = 0; i < many(count); i++) { const a = i / count * PI * 2; spark({ x: at.x, y: at.y + 0.1, z: at.z }, { color: 0xC9B0A8, solid: true, vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, vy: 0.6, life: 0.4, size: 0.4, grow: 1.4 }); }
    }

    const ringGeo = new THREE.RingGeometry(0.86, 1, 56);
    const rings = [];
    function ring(at, color, from, to, life, hold = false) {
        const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.rotation.x = -PI / 2;
        m.position.set(at.x, at.y + 0.06, at.z);
        scene.add(m);
        rings.push({ m, from, to, life, max: life, hold });
    }

    const lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 14, 2); scene.add(l); return l; });
    let lightAt = 0;
    function flash(at, color, power = 2.5) {
        const l = lights[lightAt = 1 - lightAt];
        l.color.setHex(color); l.position.set(at.x, at.y + 1, at.z); l.intensity = power * settings.flash;
    }

    // The arc a swing cuts through the air: a crescent that sweeps with the blow and fades
    const slashGeo = new THREE.RingGeometry(0.6, 1, 28, 1, -1.25, 2.5);
    const slashes = [];
    function slash(at, face, color, size, tilt = 0, height = 0.9) {
        const turn = new THREE.Group(), m = new THREE.Mesh(slashGeo, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.rotation.x = -PI / 2;
        turn.add(m);
        turn.position.set(at.x, at.y + height, at.z);
        turn.rotation.set(0, face - PI / 2, tilt, 'YXZ');
        scene.add(turn);
        slashes.push({ turn, m, size, life: 0.16, max: 0.16 });
    }

    // The moment of contact: a star flash, a ring snapping outward, and streaks thrown away from the attacker
    function impact(at, color, strength, dir) {
        spark(at, { color: 0xFFFFFF, shape: 'burst', life: 0.1, size: 1.3 * strength });
        spark(at, { color, shape: 'ring', life: 0.2, size: 0.5 * strength, grow: 4 });
        for (let i = 0; i < many(7 * strength); i++) {
            const a = dir + (Math.random() - 0.5) * 1.5, v = (6 + Math.random() * 8) * Math.sqrt(strength);
            spark(at, { color: i % 2 ? color : 0xFFFFFF, shape: 'dot', vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: (Math.random() - 0.3) * 6, gravity: 14, life: 0.18 + Math.random() * 0.18, size: 0.16 * strength });
        }
    }

    // Lightning: a jagged bright line with a softer one beside it, gone in a blink
    const bolts = [];
    function arc(a, b, color, life = 0.14, jag = 0.45) {
        for (let strand = 0; strand < 3; strand++) {
            const points = [];
            for (let i = 0; i <= 10; i++) {
                const t = i / 10, j = i && i < 10 ? jag * (strand ? 1.7 : 1) : 0;
                points.push(new THREE.Vector3(a.x + (b.x - a.x) * t + (Math.random() - 0.5) * j, a.y + (b.y - a.y) * t + (Math.random() - 0.5) * j, a.z + (b.z - a.z) * t + (Math.random() - 0.5) * j));
            }
            const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: strand ? color : 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
            scene.add(line);
            bolts.push({ line, life, max: life });
            if (!strand) points.forEach(p => spark(p, { color, life, size: 0.34 }));
        }
    }
    const around = (at, r, y = 0) => { const a = Math.random() * PI * 2; return { x: at.x + Math.cos(a) * r, y: at.y + y, z: at.z + Math.sin(a) * r }; };

    // Shapes that follow the match state: made when needed, removed when gone
    const shotMeshes = new Map(), patchMeshes = new Map(), trapMeshes = new Map(), zoneMeshes = new Map();
    const orbGeo = new THREE.SphereGeometry(1, 14, 10), shardGeo = new THREE.OctahedronGeometry(1), discGeo = new THREE.CircleGeometry(1, 28);
    function sync(map, list, make, place) {
        const live = new Set(list);
        for (const [key, m] of map) if (!live.has(key)) { scene.remove(m); map.delete(key); }
        for (const item of list) { if (!map.has(item)) { const m = make(item); scene.add(m); map.set(item, m); } place(map.get(item), item); }
    }
    function follow(match, time, dt) {
        sync(shotMeshes, match.shots.filter(s => !['fire', 'ice', 'volt', 'cosmic', 'nature', 'void', 'light'].includes(s.element)), s => {
            const c = PALETTE[s.element], m = new THREE.Mesh(s.element === 'ice' || s.element === 'volt' || s.element === 'cosmic' ? shardGeo : orbGeo, new THREE.MeshBasicMaterial({ color: c.dark ? c.edge : c.core }));
            const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: c.main, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
            halo.scale.setScalar(4.5); m.add(halo); m.scale.setScalar(s.move.radius * 0.75);
            if (s.element === 'ice') m.scale.z *= 2.2;
            return m;
        }, (m, s) => {
            m.position.set(s.x, s.y, s.z);
            m.rotation.y = Math.atan2(s.vx, s.vz);
            if (s.element === 'fire') m.rotation.x = time * 9;
            const c = PALETTE[s.element];
            spark(s, { color: c.main, life: 0.22, size: 0.45, vy: 0.3, shape: c.shape });
            if (s.element === 'volt' && Math.random() < 0.3) arc(s, around(s, 0.8, Math.random() - 0.5), c.main, 0.08, 0.25);
        });
        sync(patchMeshes, match.patches, p => {
            const m = new THREE.Mesh(discGeo, new THREE.MeshStandardMaterial({ color: 0xBFEAFF, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.6, depthWrite: false }));
            m.rotation.x = -PI / 2; m.position.set(p.x, p.y + 0.02 + Math.random() * 0.004, p.z); m.scale.setScalar(p.r); m.receiveShadow = true;
            return m;
        }, (m, p) => { m.material.opacity = Math.min(p.r > 5 ? 0.38 : 0.62, p.t / 90); });
        sync(trapMeshes, match.traps.filter(t => t.element !== 'cosmic' && t.element !== 'nature' && t.element !== 'void'), t => {
            const c = PALETTE[t.element];
            const m = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: c.dark ? c.edge : c.main, transparent: true, opacity: 0.25, depthWrite: false }));
            const edge = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
            m.add(edge); m.rotation.x = -PI / 2; m.position.set(t.x, t.y + 0.05, t.z); m.scale.setScalar(t.r);
            return m;
        }, (m, t) => {
            m.material.opacity = 0.18 + 0.3 * (1 - t.t / t.delay);
            m.rotation.z += dt * (t.element === 'void' ? 7 : 1);
            const c = PALETTE[t.element];
            if (Math.random() < 0.3) spark(around(t, t.r * Math.random(), 0.1), { color: c.main, shape: c.shape, vy: 1.4, life: 0.5, size: 0.28 });
        });
        sync(zoneMeshes, match.zones.filter(z => z.element !== 'nature'), z => {
            const m = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: 0x5FC850, transparent: true, opacity: 0.25, depthWrite: false }));
            m.rotation.x = -PI / 2; m.position.set(z.x, z.y + 0.04, z.z); m.scale.setScalar(z.r);
            // A ring of little trees grows with the grove
            for (let i = 0; i < 9; i++) {
                const a = i / 9 * PI * 2, tree = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 7), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x4FAE55 : 0x8CD86A }));
                tree.rotation.x = PI / 2; tree.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.1); m.add(tree);
            }
            return m;
        }, (m, z) => {
            const grown = Math.min(1, (z.move.ticks - z.t) / 30);
            m.children.forEach(tree => { tree.scale.set(grown * 0.7, grown * 0.7, grown * 0.7); });
            m.material.opacity = Math.min(0.28, z.t / 200);
            if (Math.random() < 0.6 * settings.particles) spark(around(z, Math.sqrt(Math.random()) * z.r, 0.1), { color: Math.random() < 0.5 ? 0x8CE060 : 0xFF9CC4, shape: 'leaf', vy: 1.2, life: 1.2, size: 0.3 });
        });

        // Charging, gathering and spinning happen around the fighter while the move lasts
        for (const f of match.fighters) {
            if (f.state !== 'attack' || !f.move || ['fire', 'ice', 'volt', 'cosmic', 'nature', 'void', 'light', ...CREATURE_ELEMENTS].includes(f.def.element)) continue;
            const c = PALETTE[f.def.element], at = f.pos, move = f.move;
            if (f.moveKey === 'ultimate') {
                if (f.t < move.windup) for (let i = 0; i < many(3); i++) {
                    const a = Math.random() * PI * 2, r = 2 + Math.random() * 1.5, y = Math.random() * 2;
                    spark({ x: at.x + Math.cos(a) * r, y: at.y + y, z: at.z + Math.sin(a) * r }, { color: i ? c.main : c.core, vx: -Math.cos(a) * r * 2.6, vz: -Math.sin(a) * r * 2.6, vy: (1 - y) * 2, life: 0.36, size: 0.34, shape: c.shape });
                }
            } else if (move.kind === 'spin' && f.t >= move.windup && f.t < move.windup + move.active) {
                for (let i = 0; i < many(7); i++) {
                    const a = time * 19 + i * 0.9, r = 0.9 + (i % 4) * 0.5;
                    spark({ x: at.x + Math.cos(a) * r, y: at.y + 0.3 + (i % 3) * 0.45, z: at.z + Math.sin(a) * r }, { color: i % 2 ? c.main : c.edge, vx: -Math.sin(a) * 4, vz: Math.cos(a) * 4, vy: 1.6, life: 0.3, size: 0.55 });
                }
            } else if (move.kind === 'dash' && f.t >= move.windup && f.t < move.windup + move.active) {
                for (let i = 0; i < many(3); i++) spark({ x: at.x + (Math.random() - 0.5), y: at.y + 0.3 + Math.random(), z: at.z + (Math.random() - 0.5) }, { color: i ? c.main : c.core, life: 0.34, size: 0.55, shape: c.shape });
            } else if (move.charge && f.charged > 2 && f.charged < move.charge) {
                const a = time * 14;
                spark({ x: at.x + Math.cos(a) * 1.2, y: at.y + 0.3 + (f.charged % 20) / 14, z: at.z + Math.sin(a) * 1.2 }, { color: c.main, vy: 1, life: 0.3, size: 0.3 });
            }
        }
    }

    let emberWait = 0;
    function update(dt, match, time, held) {
        // Flight leaves a trail of pale motes under the feet
        for (const f of match.fighters) if (f.flying && Math.random() < dt * 30 * settings.particles) spark({ x: f.pos.x + Math.random() * 0.6 - 0.3, y: f.pos.y + 0.1, z: f.pos.z + Math.random() * 0.6 - 0.3 }, { color: 0xBFF4EC, vy: -1.6, life: 0.45, size: 0.3 });
        for (let i = echoes.length - 1; i >= 0; i--) {
            const echo = echoes[i], owner = match.fighters[echo.who];
            if (!owner) { echoes.splice(i, 1); continue; }
            if ((echo.t -= held ? dt * 0.35 : dt) > 0) continue;
            burstOn(echo.who, 1 - echo.who, owner.def.element, echo.range, match);
            echoes.splice(i, 1);
        }
        ember.update(dt, match, time, held);
        frost.update(dt, match, time, held);
        volt.update(dt, match);
        nova.update(dt, match, time);
        verdant.update(dt, match, time);
        shadow.update(dt, match, time);
        lumen.update(dt, match, time);
        creatures.update(dt, match, time);
        efx.update(dt);
        if ((emberWait -= dt) < 0) {
            emberWait = 0.07 / Math.max(0.2, settings.particles);
            const a = Math.random() * PI * 2, r = 4 + Math.random() * 18;
            spark({ x: Math.cos(a) * r, y: r > 13 ? -3 : 0.1, z: Math.sin(a) * r }, { color: 0xFF9A3C, vy: 1 + Math.random(), vx: 0.3, life: 2.4, size: 0.12 });
        }
        follow(match, time, dt);
        for (const p of particles) {
            if (p.life <= 0) continue;
            p.life -= dt;
            if (p.life <= 0) { p.s.visible = false; continue; }
            p.v.y -= p.g * dt;
            p.s.position.x += p.v.x * dt; p.s.position.y += p.v.y * dt; p.s.position.z += p.v.z * dt;
            const u = p.life / p.max, size = p.size * (p.grow ? 1 + (1 - u) * p.grow : 0.4 + u * 0.6);
            p.s.scale.set(size, size, 1);
            p.s.material.opacity = Math.min(1, u * 1.8) * (p.s.material.blending === THREE.NormalBlending ? 0.6 : 1);
        }
        for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i];
            r.life -= dt;
            if (r.life <= 0) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); continue; }
            const u = 1 - r.life / r.max;
            r.m.scale.setScalar(r.from + (r.to - r.from) * (1 - (1 - u) * (1 - u)));
            r.m.material.opacity = r.hold ? 0.35 + u * 0.6 : 1 - u;
        }
        for (let i = bolts.length - 1; i >= 0; i--) {
            const b = bolts[i];
            b.life -= dt;
            b.line.material.opacity = Math.max(0, b.life / b.max);
            if (b.life <= 0) { scene.remove(b.line); b.line.geometry.dispose(); b.line.material.dispose(); bolts.splice(i, 1); }
        }
        for (let i = slashes.length - 1; i >= 0; i--) {
            const s = slashes[i];
            s.life -= dt;
            if (s.life <= 0) { scene.remove(s.turn); s.m.material.dispose(); slashes.splice(i, 1); continue; }
            const u = 1 - s.life / s.max;
            s.m.rotation.z = (u - 0.5) * 1.6;
            s.turn.scale.setScalar(s.size * (0.7 + 0.45 * u));
            s.m.material.opacity = 0.85 * (1 - u * u);
        }
        for (const l of lights) l.intensity *= Math.pow(0.012, dt);
    }

    const creatures = createCreatureFx(scene, settings, { spark, ring, dust, flash, palette: e => PALETTE[e] });

    // What each match event looks like
    // A power combo ends with its fighter's own shapes bursting where the rival stands
    const MODULES = { fire: ember, ice: frost, volt, cosmic: nova, nature: verdant, void: shadow, light: lumen, stone: creatures, drake: creatures, abyss: creatures };
    const echoes = [];
    function burstOn(who, target, element, range, match) {
        MODULES[element].on({ type: 'slam', who, element, at: { ...match.fighters[target].pos }, range }, match);
    }

    function on(e, match) {
        if (e.type === 'finisher') {
            const at = { ...match.fighters[e.target].pos }, c = PALETTE[e.element];
            burstOn(e.who, e.target, e.element, 2, match);  // small: the landed blow has its own burst already
            ring(at, c.main, 0.3, 3.4, 0.7);  // no extra flash: the burst and the landed hit already light it
            return;
        }
        if (e.type === 'uproot') return burst(e.at, 'nature', 30, 7, 0.6);
        if (e.type === 'nightfall') return burst(e.at, 'void', 18, 5, 0.5);
        if (e.type === 'overload') { burst(e.at, 'volt', 26, 9, 0.5); for (let i = 0; i < 6; i++) arc(e.at, around(e.at, 1.8, Math.random() * 1.6), 0xFFE93C, 0.2, 0.7); return; }
        // Overdrive: the ultimate strikes again, twice, where the rival is
        if (e.type === 'release' && e.key === 'ultimate' && match.fighters[e.who].over) {
            echoes.push({ t: 0.3, who: e.who, range: 3.2 }, { t: 0.62, who: e.who, range: 4 });
        }
        const fighter = e.who !== undefined ? match.fighters[e.who] : null;
        const element = e.element || (fighter && fighter.def.element);
        // The creatures add their own shapes, and where those say it all the generic ones are left out
        if (creatures.on(e, match)) return;
        if (element === 'fire' && ['hit', 'release', 'slam', 'burst', 'cast'].includes(e.type)) {
            ember.on(e, match);
            if (e.type === 'hit') flash(e.at, 0xFF8A2A, e.big ? 3 : 1.4);
            if (e.type === 'slam') { dust(e.at, 12); flash(e.at, 0xFF8A2A, 4); }
            if (e.type === 'release' && (e.kind === 'burst' || e.kind === 'spin')) flash(e.at, 0xFFA83C, e.kind === 'burst' ? 2.2 : 1.6);
            if (e.type === 'release' && e.kind === 'dash') dust(e.at, 12);
            if (e.type !== 'cast') return;  // the warning ring under an area attack is the same for everyone
        }
        if (element === 'ice' && ['hit', 'release', 'slam', 'burst', 'cast', 'strike'].includes(e.type)) {
            frost.on(e, match);
            const cold = PALETTE.ice.main;
            if (e.type === 'hit') flash(e.at, cold, e.big ? 3 : 1.4);
            if (e.type === 'slam') { dust(e.at, 12); flash(e.at, cold, 4); ring(e.at, cold, 0.3, e.range, 0.45); }
            if (e.type === 'strike') flash(e.at, cold, 3);
            // The ring runs out with the glacier, so its edge is where the wave can still catch you
            if (e.type === 'release' && e.kind === 'wave') { ring(e.at, PALETTE.ice.core, 0.5, e.range, 0.6); flash(e.at, cold, 5); }
            if (e.type === 'release' && e.kind === 'dash') { dust(e.at, 12); flash(e.at, cold, 1.6); }
            if (e.type !== 'cast') return;
        }
        if (['zap', 'conduct'].includes(e.type) || (element === 'volt' && ['hit', 'release', 'slam', 'burst', 'cast', 'blink'].includes(e.type))) {
            volt.on(e, match);
            const spark = PALETTE.volt.main;
            // Weak light: a strong one washes the floor out and the forks with it
            if (e.type === 'hit') flash(e.at, spark, e.big ? 1.2 : 0.5);
            if (e.type === 'slam') { dust(e.at, 12); flash(e.at, spark, 1.6); }
            if (e.type === 'zap') flash(e.to, spark, 1);
            if (e.type === 'blink') flash(e.to, spark, 0.8);
            if (e.type === 'release' && e.kind === 'overdrive') { dust(e.at, 22); flash(e.at, spark, 2.2); }
            if (e.type !== 'cast') return;
        }
        if (element === 'cosmic' && ['hit', 'release', 'slam', 'burst', 'cast', 'strike'].includes(e.type)) {
            nova.on(e, match);
            const glow = PALETTE.cosmic.main;
            if (e.type === 'hit') flash(e.at, glow, e.big ? 2 : 0.8);
            if (e.type === 'slam') { dust(e.at, 12); flash(e.at, glow, 3); }
            if (e.type === 'strike') flash(e.at, glow, 2);
            if (e.type === 'release' && e.kind === 'burst') { dust(e.at, 16); flash(e.at, glow, e.range < 6 ? 1.5 : 1.8); }
            if (e.type !== 'cast') return;
        }
        if ((e.type === 'absorb' && fighter.def.element !== 'light') || (element === 'nature' && ['hit', 'release', 'slam', 'burst', 'cast', 'strike'].includes(e.type))) {
            verdant.on(e, match);
            const green = PALETTE.nature.main;
            // Soft light: these moves are about shape, not glare
            if (e.type === 'hit') flash(e.at, green, e.big ? 1.6 : 0.6);
            if (e.type === 'slam') { dust(e.at, 12); flash(e.at, green, 2); }
            if (e.type === 'strike') flash(e.at, green, 1.5);
            if (e.type === 'release' && (e.kind === 'zone' || e.kind === 'bloom')) flash(e.at, green, 1.8);
            if (e.type !== 'cast') return;
        }
        if (element === 'void' && ['hit', 'release', 'slam', 'burst', 'cast', 'strike', 'blink'].includes(e.type)) {
            shadow.on(e, match);
            const purple = PALETTE.void.main;
            // Very little light: ink is dark
            if (e.type === 'hit') flash(e.at, purple, e.big ? 1.2 : 0.4);
            if (e.type === 'slam') { dust(e.at, 12); flash(e.at, purple, 1.5); }
            if (e.type === 'strike') flash(e.at, purple, 1.5);
            // The ring runs out with the wave, so its edge is where it can still catch you
            if (e.type === 'release' && e.kind === 'wave') ring(e.at, purple, 0.5, e.range, 0.5);
            if (e.type !== 'cast') return;
        }
        if (e.type === 'absorb' && fighter.def.element === 'light' || element === 'light' && ['hit', 'release', 'slam', 'burst', 'cast'].includes(e.type)) {
            lumen.on(e, match);
            const warm = PALETTE.light.main;
            // Gentle light: a strong one would white out the gold
            if (e.type === 'hit') flash(e.at, warm, e.big ? 1.3 : 0.5);
            if (e.type === 'slam') { dust(e.at, 12); flash(e.at, warm, 1.6); }
            if (e.type === 'release' && (e.kind === 'burst' || e.kind === 'spin')) flash(e.at, warm, 1.5);
            if (e.type !== 'cast') return;
        }
        if (e.type === 'hit') {
            const main = PALETTE[e.element].main, strength = e.finisher ? 1.8 : e.big ? 1.45 : 0.8 + Math.min(0.5, e.combo * 0.08);
            burst(e.at, e.element, e.big ? 26 : 10, e.big ? 8 : 5);
            impact(e.at, main, strength, e.dir);
            flash(e.at, main, e.big ? 3 : 1.4);
            if (e.big) ring({ x: e.at.x, y: e.at.y - 0.8, z: e.at.z }, main, 0.4, e.finisher ? 4 : 3, 0.35);
            if (e.finisher === 'Launcher') for (let i = 0; i < many(16); i++) spark({ x: e.at.x + (Math.random() - 0.5) * 1.2, y: e.at.y - 0.8, z: e.at.z + (Math.random() - 0.5) * 1.2 }, { color: i % 2 ? main : 0xFFFFFF, shape: 'dot', vy: 7 + Math.random() * 6, life: 0.3, size: 0.24 });
        }
        if (e.type === 'slam') {
            const c = PALETTE[e.element];
            ring(e.at, c.core, 0.4, e.range * 1.2, 0.35); ring(e.at, c.main, 0.2, e.range, 0.55); dust(e.at, 22); flash(e.at, c.main, 4);
            for (let i = 0; i < many(20); i++) { const a = Math.random() * PI * 2, v = 2 + Math.random() * 4; spark({ x: e.at.x, y: e.at.y + 0.1, z: e.at.z }, { color: i % 2 ? 0xB89A90 : c.main, solid: i % 2 === 1, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 3 + Math.random() * 4, gravity: 18, life: 0.6, size: 0.3 }); }
        }
        if (e.type === 'release' && e.kind === 'melee') {
            const c = PALETTE[e.element], f = match.fighters[e.who], key = e.key;
            const tilt = key === 'launcher' ? 1.25 : key === 'light' ? (f.chain % 2 ? -0.35 : 0.35) : key === 'smash' ? -0.15 : 0.1;
            const size = key === 'smash' ? 2.3 : key === 'heavy' ? 2 : key === 'launcher' ? 1.8 : 1.45;
            slash(e.at, f.face, c.main, size, tilt);
            if (key !== 'light') slash(e.at, f.face, c.core, size * 0.8, tilt);
        }
        if (e.type === 'blocked') { burst(e.at, fighter.def.element, 6, 3, 0.25); }
        if (e.type === 'parry') { for (let i = 0; i < many(26); i++) { const a = i / 26 * PI * 2; spark(e.at, { color: 0xFFFFFF, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, life: 0.3, size: 0.4 }); } flash(e.at, 0xFFFFFF, 3); }
        if (e.type === 'guardbreak') { burst(e.at, 'ice', 30, 7); flash(e.at, 0xffffff, 3); }
        if (e.type === 'shatter') burst(e.at, 'ice', 30, 9, 0.55);
        if (e.type === 'burst') burst(e.at, e.element, 10, 3.5, 0.35);
        if (e.type === 'melt') for (let i = 0; i < many(8); i++) spark({ x: e.at.x + Math.random() - 0.5, y: 0.2, z: e.at.z + Math.random() - 0.5 }, { color: 0xE8E4F0, solid: true, vy: 1.4, life: 0.8, size: 0.6, grow: 1 });
        if (e.type === 'jump' || e.type === 'dodge') dust(fighter.pos, e.air ? 6 : 9);
        if (e.type === 'fly') ring(e.at, 0xBFF4EC, 0.3, 1.4, 0.35);
        if (e.type === 'splashin' || e.type === 'splashout') {
            const count = e.hard ? 34 : e.type === 'splashout' ? 26 : 16;
            for (let i = 0; i < many(count); i++) spark(e.at, { color: i % 3 ? 0x8AE8E0 : 0xFFFFFF, vx: (Math.random() - 0.5) * 6, vy: 2 + Math.random() * (e.hard ? 8 : 5), vz: (Math.random() - 0.5) * 6, gravity: 16, life: 0.7, size: 0.35 });
            ring(e.at, 0xDFFFFA, 0.4, e.hard ? 3.2 : 2, 0.55);
        }
        if (e.type === 'rubble') for (let i = 0; i < many(30); i++) spark({ x: e.at.x + Math.random() - 0.5, y: Math.random() * e.h, z: e.at.z + Math.random() - 0.5 }, { color: i % 3 ? 0x8A7A72 : 0xC8B8A8, solid: true, vx: (Math.random() - 0.5) * 7, vy: Math.random() * 5, vz: (Math.random() - 0.5) * 7, gravity: 16, life: 0.9, size: 0.4 });
        if (e.type === 'collapse' || e.type === 'crack') for (let i = 0; i < many(e.type === 'collapse' ? 60 : 24); i++) {
            const a = Math.random() * Math.PI * 2, r = e.radius + Math.random() * (e.from - e.radius);
            spark({ x: Math.cos(a) * r, y: 0.1, z: Math.sin(a) * r }, { color: e.type === 'crack' ? 0xFF8A30 : 0xB89A90, solid: e.type === 'collapse', vy: 1 + Math.random() * 3, gravity: e.type === 'collapse' ? 9 : 0, life: 0.9, size: e.type === 'collapse' ? 0.55 : 0.2 });
        }
        if (e.type === 'crystal') {
            ring(e.at, 0x6AFFE8, 0.3, 2.4, 0.45);
            for (let i = 0; i < many(18); i++) spark(e.at, { color: i % 2 ? 0x6AFFE8 : 0xFFFFFF, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, vz: (Math.random() - 0.5) * 6, life: 0.55, size: 0.3 });
        }
        if (e.type === 'fizzle') for (let i = 0; i < many(9); i++) spark({ x: e.at.x + Math.random() - 0.5, y: e.at.y + Math.random() * 0.4, z: e.at.z + Math.random() - 0.5 }, { color: 0xE8E4F0, solid: true, vy: 1.6, life: 0.8, size: 0.5, grow: 1 });
        if (e.type === 'floe') ring(e.at, 0xE8FAFF, 0.3, 2.2, 0.4);
        if (e.type === 'spread') { for (let i = 0; i < 3; i++) arc(e.at, e.to, 0xFFE93C, 0.3, 0.8); ring(e.at, 0xFFE93C, 0.5, 7, 0.45); }
        if (e.type === 'escape') { ring(e.at, 0xFFFFFF, 0.4, 2.4, 0.3); flash({ x: e.at.x, y: e.at.y + 1, z: e.at.z }, 0xBFF4EC, 2.5); }
        if (e.type === 'land') { dust(e.at, e.hard ? 18 : 9); if (e.hard) ring(e.at, 0xD9B8A8, 0.3, 2.4, 0.35); }
        if (e.type === 'pad') ring(e.at, 0x7FE9E2, 0.5, 2.6, 0.5);
        if (e.type === 'crate') for (let i = 0; i < many(22); i++) { const a = Math.random() * PI * 2; spark(e.at, { color: i % 2 ? 0xC98F63 : 0x8A5A3A, solid: true, vx: Math.cos(a) * 5 * Math.random(), vz: Math.sin(a) * 5 * Math.random(), vy: 2 + Math.random() * 5, gravity: 18, life: 0.8, size: 0.35, shard: true }); }
        if (e.type === 'ringout') {
            const splash = scene.userData.splash;
            if (!splash) { burst({ x: e.at.x, y: e.at.y + 0.5, z: e.at.z }, 'fire', 45, 11, 0.9); flash(e.at, 0xFF6A1E, 3); }
            else {  // water, snow or starlight thrown up, by where the fight is
                for (let i = 0; i < many(45); i++) spark({ x: e.at.x, y: e.at.y + 0.5, z: e.at.z }, { color: i % 3 ? splash : 0xffffff, vx: (Math.random() - 0.5) * 9, vy: 4 + Math.random() * 9, vz: (Math.random() - 0.5) * 9, gravity: 14, life: 0.9, size: 0.6 });
                flash(e.at, splash, 3);
            }
        }
        if (e.type === 'recover') ring(fighter.pos, 0xffffff, 0.3, 1.8, 0.3);
        if (e.type === 'release') {
            const c = PALETTE[e.element], at = e.at, mid = { x: at.x, y: at.y + 1, z: at.z };
            if (e.kind === 'burst') { burst(mid, e.element, 90, 13, 0.9); ring(at, c.core, 0.5, e.range, 0.55); ring(at, c.main, 0.3, e.range * 0.8, 0.8); flash(at, c.main, 5); }
            if (e.kind === 'wave') { ring(at, c.core, 0.5, e.range, 0.6); ring(at, c.main, 0.2, e.range * 0.85, 0.75); burst(mid, e.element, 50, 10, 0.7); flash(at, c.main, 5); }
            if (e.kind === 'spin') { ring(at, c.main, 0.5, e.range, 0.4); flash(at, c.main, 2); }
            if (e.kind === 'dash') { dust(at, 12); flash(at, c.main, 1.6); }
            if (e.kind === 'overdrive') { ring(at, c.core, 0.5, e.range, 0.4); burst(mid, 'volt', 60, 11, 0.8); flash(at, c.main, 5); for (let i = 0; i < 10; i++) arc(mid, around(at, e.range, Math.random() * 2), c.main, 0.3, 1); }
            if (e.kind === 'zone') { ring(at, c.main, 0.5, e.range, 0.7); burst(mid, 'nature', 70, 8, 0.7); flash(at, c.main, 4); }
            if (e.kind === 'bloom') { ring(at, c.main, 0.4, 2, 0.5); burst(mid, 'nature', 26, 4, 0.45); }
            if (e.kind === 'shot') flash(mid, c.main, 1.2);
        }
        if (e.type === 'strike') {
            const c = PALETTE[e.element];
            for (let i = 0; i < many(30); i++) { const a = i / 30 * PI * 2; spark({ x: e.at.x + Math.cos(a) * e.r * 0.8, y: e.at.y + 0.1, z: e.at.z + Math.sin(a) * e.r * 0.8 }, { color: i % 2 ? c.main : c.core, shape: c.shape, vy: 4 + Math.random() * 3, gravity: 9, life: 0.6, size: 1 }); }
            ring(e.at, c.core, e.r, e.r * 1.3, 0.4); flash(e.at, c.main, 3);
        }
        if (e.type === 'zap') { const a = { x: e.from.x, y: e.from.y + 1, z: e.from.z }, b = { x: e.to.x, y: e.to.y + 0.9, z: e.to.z }; arc(a, b, 0xFFE93C, 0.2, 0.8); arc({ x: b.x, y: b.y + 6, z: b.z }, b, 0x58B8FF, 0.16, 0.9); flash(b, 0xFFE93C, 2.5); }
        if (e.type === 'blink') {
            const c = PALETTE[e.element], a = { x: e.from.x, y: e.from.y + 0.9, z: e.from.z }, b = { x: e.to.x, y: e.to.y + 0.9, z: e.to.z };
            if (e.element === 'volt') { arc(a, b, c.main, 0.3, 0.9); arc(a, b, c.edge, 0.22, 1.3); }
            burst(a, e.element, 16, 3, 0.6); burst(b, e.element, 16, 3, 0.6); flash(b, c.main, 2);
        }
        if (e.type === 'conduct') { for (let i = 0; i < 5; i++) arc(e.at, around(e.at, 2, -0.9), 0xFFE93C, 0.22, 0.6); }
        if (e.type === 'cast' && (e.key === 'ultimate' || e.key === 'special')) {
            const f = match.fighters[e.who], reach = e.key === 'ultimate' ? Math.min(f.def.moves.ultimate.range, 8) : f.move && f.move.kind === 'spin' ? f.move.range : 0;
            // The ring on the floor is the warning: it is how far the attack reaches
            if (reach) ring(f.pos, PALETTE[f.def.element].main, reach, reach, f.move.windup / 60, true);
        }
    }

    // Nothing left over from a demo or a match behind the selection screen
    function clear() {
        echoes.length = 0;
        for (const p of particles) { p.life = 0; p.s.visible = false; }
        for (const r of rings) { scene.remove(r.m); r.m.material.dispose(); }
        rings.length = 0;
        ember.clear();
        frost.clear();
        volt.clear();
        nova.clear();
        verdant.clear();
        shadow.clear();
        lumen.clear();
        creatures.clear();
        efx.clear();
        for (const s of slashes) { scene.remove(s.turn); s.m.material.dispose(); }
        slashes.length = 0;
        for (const map of [shotMeshes, patchMeshes, trapMeshes, zoneMeshes]) { for (const m of map.values()) scene.remove(m); map.clear(); }
    }

    // element in a legendary skin, or null: its shapes, sparks and pictures change colour, the others' do not
    const usual = Object.fromEntries(Object.entries(PALETTE).map(([id, c]) => [id, { ...c }]));
    function dress(element) {
        for (const [id, d] of Object.entries(dressing)) {
            const legend = id === element ? LEGEND[id] : null;
            d.angle.value = legend ? legend.hue * PI / 180 : 0;
            d.tint = legend ? legend.tint : null;
            const hsl = {}, colour = new THREE.Color();
            for (const key of ['core', 'main', 'edge']) {
                if (!legend) { PALETTE[id][key] = usual[id][key]; continue; }
                colour.setHex(usual[id][key]).getHSL(hsl);
                PALETTE[id][key] = colour.setHSL((hsl.h + legend.hue / 360 + 1) % 1, hsl.s, hsl.l).getHex();
            }
        }
    }

    // A fighter shows its power on the selection screen: its own shapes burst around it
    function surge(def, at) {
        const c = PALETTE[def.element];
        MODULES[def.element].on({ type: 'slam', who: 0, element: def.element, at: { ...at }, range: 2.4 }, { fighters: [{ def, pos: at, face: 0 }] });
        ring(at, c.main, 0.4, 2.8, 0.7);
        burst({ x: at.x, y: at.y + 1, z: at.z }, def.element, 36, 6, 0.4);
    }

    // Small flourishes for the selection screen
    function flourish(kind, at, t) {
        if (kind === 'warm' && t > 0.62) spark({ x: at.x, y: at.y + 0.75, z: at.z + 1.2 }, { color: Math.random() < 0.5 ? 0xFF8A2A : 0xFFD36A, vy: 1.6, vx: (Math.random() - 0.5) * 0.8, life: 0.45, size: 0.45 });
        if (kind === 'slide') spark({ x: at.x, y: 0.08, z: at.z + 0.2 }, { color: 0x9FE4FF, shape: 'shard', life: 0.7, size: 0.35 });
        if (kind === 'spark' && (t < 0.3 || t > 0.5) && Math.random() < 0.5) arc(around(at, 1.1, Math.random() * 1.8), around(at, 1.1, Math.random() * 1.8), 0xFFE93C, 0.08, 0.35);
        if (kind === 'float' && Math.random() < 0.7) spark(around(at, 1.4 + Math.random() * 0.6, Math.random() * 2.4), { color: 0xFFF4C8, shape: 'star', vy: 0.3, life: 0.6, size: 0.3 });
        if (kind === 'bloom' && t > 0.45 && Math.random() < 0.8) spark(around({ x: at.x, y: 0.05, z: at.z }, 0.9 + Math.random() * 0.7), { color: [0xFF9CC4, 0xFFF3A0, 0x8CE060][Math.floor(Math.random() * 3)], shape: Math.random() < 0.5 ? 'star' : 'leaf', vy: 0.25, life: 1, size: 0.34, solid: true });
        if (kind === 'shine' && t > 0.3 && Math.random() < 0.6) spark(around(at, 0.8 + Math.random() * 1.4, Math.random() * 2.2), { color: Math.random() < 0.5 ? 0xFFC21A : 0xFFF2B0, shape: 'star', vy: 0.7, life: 0.6, size: 0.36, solid: true });
        if (kind === 'shadow' && t < 0.7) spark(around({ x: at.x, y: 0.05, z: at.z }, Math.random() * 1.3), { color: t < 0.55 ? 0x2A0E50 : 0xA048F0, solid: true, vy: 0.9, life: 0.6, size: 0.6 });
    }

    return { update, on, flourish, surge, dress, spark, clear, warm: renderer => { creatures.warm(renderer, camera); frost.warm(); volt.warm(); nova.warm(); verdant.warm(); shadow.warm(); lumen.warm(); ember.warm(renderer); } };
}
