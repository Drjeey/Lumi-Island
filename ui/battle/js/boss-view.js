// What the boss fight draws beside the two bodies: the marked areas, the thrown shield, falling stones, the old
// gate and the cracks of the last phase. The marks are drawn from the very shapes the rules test (boss.js).
import { chunk, painted, random } from './textures.js';
import { createColossusView } from './colossus-view.js';
import { createSerpentView } from './serpent-view.js';

const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;
// Two warnings told apart by colour and by pattern: gold with a solid rim can be blocked,
// red with a hatched fill and a toothed rim must be dodged
export const WARN = { block: 0xFFC21A, dodge: 0xFF2350 };

export function createBossView(scene) {
    const world = new THREE.Group();
    world.visible = false;
    scene.add(world);
    const flat = (color, opacity, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, ...extra });

    const hatch = painted(128, 128, x => {
        x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(0, 0, 128, 128);
        x.strokeStyle = '#fff'; x.lineWidth = 22;
        for (let i = -128; i <= 128; i += 64) { x.beginPath(); x.moveTo(i, 128); x.lineTo(i + 128, 0); x.stroke(); }
    });
    hatch.wrapS = hatch.wrapT = THREE.RepeatWrapping;
    hatch.repeat.set(3, 3);

    // Shapes are built one metre across and scaled to the size asked for. +Z is ahead
    const lay = g => g.rotateX(-PI / 2);
    const disc = lay(new THREE.CircleGeometry(1, 56));
    const slab = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, 0.5);
    const sectors = new Map();
    const sector = arc => sectors.get(arc) || sectors.set(arc, lay(new THREE.CircleGeometry(1, 40, -PI / 2 - arc / 2, arc))).get(arc);
    function outline(shape, arc) {
        const points = [];
        if (shape === 'circle') for (let i = 0; i <= 64; i++) points.push([Math.sin(i / 64 * TAU), Math.cos(i / 64 * TAU)]);
        else if (shape === 'arc') { points.push([0, 0]); for (let i = 0; i <= 32; i++) { const a = -arc / 2 + arc * i / 32; points.push([Math.sin(a), Math.cos(a)]); } points.push([0, 0]); }
        else points.push([-0.5, 0], [-0.5, 1], [0.5, 1], [0.5, 0], [-0.5, 0]);
        return points;
    }

    // One mark: a faint whole area, a fill that grows until the blow, a bright rim and, for dodges, teeth
    function makeMark() {
        const group = new THREE.Group(), base = new THREE.Mesh(disc, flat(0xffffff, 0.2)), fill = new THREE.Mesh(disc, flat(0xffffff, 0.45)), rim = new THREE.Group();
        base.position.y = 0.035; fill.position.y = 0.045; base.renderOrder = 2; fill.renderOrder = 3;
        group.add(base, fill, rim);
        group.visible = false;
        world.add(group);
        return { group, base, fill, rim, made: '' };
    }
    function edge(mark, a, color) {
        const sx = a.shape === 'line' ? a.width : a.r, sz = a.shape === 'line' ? a.len : a.r;
        const made = `${a.shape} ${sx.toFixed(2)} ${sz.toFixed(2)} ${a.arc || 0} ${a.warn}`;
        if (mark.made === made) return;
        mark.made = made;
        for (const o of [...mark.rim.children]) { mark.rim.remove(o); o.geometry.dispose(); o.material.dispose(); }
        const points = outline(a.shape, a.arc).map(([x, z]) => new THREE.Vector3(x * sx, 0, z * sz));
        const toothed = a.warn === 'dodge';
        for (let i = 0; i < points.length - 1; i++) {
            const from = points[i], to = points[i + 1], len = from.distanceTo(to);
            if (len < 1e-3) continue;
            const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, len + 0.08), flat(color, 0.95));
            bar.position.copy(from).lerp(to, 0.5); bar.position.y = 0.06; bar.rotation.y = Math.atan2(to.x - from.x, to.z - from.z); bar.renderOrder = 4;
            mark.rim.add(bar);
            if (!toothed) continue;
            const teeth = Math.max(1, Math.round(len / 0.8));
            for (let n = 0; n < teeth; n++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 3), flat(color, 0.9));
                tooth.position.copy(from).lerp(to, (n + 0.5) / teeth); tooth.position.y = 0.2; tooth.renderOrder = 4;
                mark.rim.add(tooth);
            }
        }
    }
    function show(mark, a, time, still, contrast) {
        const color = WARN[a.warn], u = Math.min(1, a.at / a.of);
        edge(mark, a, contrast && a.warn === 'block' ? 0xFFFFFF : color);
        mark.group.visible = true;
        mark.group.position.set(a.x, Math.max(a.y || 0, surface), a.z);
        mark.group.rotation.y = a.face || 0;
        const geometry = a.shape === 'circle' ? disc : a.shape === 'arc' ? sector(a.arc) : slab;
        const sx = a.shape === 'line' ? a.width : a.r, sz = a.shape === 'line' ? a.len : a.r;
        for (const part of [mark.base, mark.fill]) {
            if (part.geometry !== geometry) part.geometry = geometry;
            part.material.color.setHex(color);
        }
        const map = a.warn === 'dodge' ? hatch : null;
        if (mark.base.material.map !== map) { mark.base.material.map = map; mark.base.material.needsUpdate = true; }
        mark.base.material.opacity = contrast ? 0.45 : map ? 0.3 : 0.2;
        mark.base.scale.set(sx, 1, sz);
        const grow = Math.max(0.02, u);
        mark.fill.scale.set(a.shape === 'line' ? sx : sx * grow, 1, a.shape === 'line' ? sz * grow : sz * grow);
        // Bright at the moment of the blow
        mark.fill.material.opacity = u >= 1 ? 0.8 : 0.34 + (still ? 0 : 0.1 * Math.sin(time * 14) * u);
    }
    const marks = [makeMark(), makeMark(), makeMark()];

    // --- the thrown shield ------------------------------------------------------------------------------------
    const flying = new THREE.Group(), spin = new THREE.Group();
    const bronze = new THREE.MeshStandardMaterial({ color: 0x3E7A70, metalness: 0.6, roughness: 0.4, flatShading: true, emissive: 0x0C302A });
    const band = new THREE.MeshStandardMaterial({ color: 0xC9A050, metalness: 0.7, roughness: 0.35, flatShading: true });
    spin.add(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 2), bronze), new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 0.16), band), new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 2.1), band));
    const whirl = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.3, 40, 1, 0, PI * 1.5).rotateX(-PI / 2), flat(0x9CFFE9, 0.5, { blending: THREE.AdditiveBlending }));
    flying.add(spin, whirl);
    flying.visible = false;
    world.add(flying);

    // --- falling stones ---------------------------------------------------------------------------------------
    const stone = new THREE.MeshStandardMaterial({ color: 0x6A7280, roughness: 0.85, flatShading: true });
    // In the lagoon what falls is water, not stone
    const drop = new THREE.MeshStandardMaterial({ color: 0x7FE8FF, roughness: 0.15, metalness: 0.1, emissive: 0x0E5A78, transparent: true, opacity: 0.8, flatShading: true });
    const rocks = [0, 1].map(i => { const o = new THREE.Mesh(chunk(0.6, 0.55, 0.6, { seed: 200 + i, rough: 0.35, square: 0.6 }), stone); o.castShadow = true; o.visible = false; world.add(o); return o; });

    // --- the old gate, beyond the floor -----------------------------------------------------------------------
    const gate = new THREE.Group();
    const wall = new THREE.MeshStandardMaterial({ color: 0x4A5262, roughness: 0.9, flatShading: true });
    const wood = new THREE.MeshStandardMaterial({ color: 0x3A2E33, roughness: 0.7, metalness: 0.2, flatShading: true });
    const put = (sx, sy, sz, material, x, y, z, seed) => { const o = new THREE.Mesh(chunk(sx, sy, sz, { seed, rough: 0.08, square: 1, scale: 0.8 }), material); o.position.set(x, y, z); gate.add(o); return o; };
    for (const s of [-1, 1]) {
        put(1.7, 7.5, 1.7, wall, s * 6.2, 3.5, -18.5, 210 + s);
        put(2.1, 0.55, 2.1, wall, s * 6.2, 11.4, -18.5, 214 + s);
        put(2.2, 5.2, 0.3, wood, s * 2.25, 2.6, -18.6, 220 + s);
        for (let i = 0; i < 4; i++) put(2.2, 0.14, 0.14, band, s * 2.25, 0.9 + i * 1.35, -18.25, 224 + i + s);
    }
    put(5.4, 1.1, 1.3, wall, 0, 8.6, -18.5, 230);
    put(1.3, 1.0, 1.1, wall, 0, 10.4, -18.5, 231);
    put(8, 4, 3, wall, 0, -4, -18.6, 232);
    const rune = painted(128, 128, x => {
        x.strokeStyle = '#9CFFE9'; x.lineWidth = 6; x.lineCap = 'round'; x.shadowColor = '#49C6B4'; x.shadowBlur = 10;
        x.beginPath(); x.arc(64, 64, 46, 0, TAU); x.stroke();
        x.beginPath(); x.moveTo(40, 92); x.lineTo(40, 52); x.quadraticCurveTo(64, 20, 88, 52); x.lineTo(88, 92); x.moveTo(64, 40); x.lineTo(64, 92); x.stroke();
    });
    const seal = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: rune, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    seal.position.set(0, 3.4, -18.15);
    gate.add(seal);
    world.add(gate);
    // braziers on the towers, lit from the second phase
    const fires = [-1, 1].map(s => {
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2, 8), flat(0x6AF5DC, 0.9, { blending: THREE.AdditiveBlending }));
        flame.position.set(s * 6.2, 12.9, -18.5);
        gate.add(flame);
        return flame;
    });
    const glowLight = new THREE.PointLight(0x6AF5DC, 0, 26, 2);
    glowLight.position.set(0, 6, -13);
    world.add(glowLight);

    // --- cracks, once the outer floor has gone ----------------------------------------------------------------
    const cracks = new THREE.Group(), rnd = random(53), split = flat(0x6AF5DC, 0.85, { blending: THREE.AdditiveBlending });
    for (let i = 0; i < 9; i++) {
        let a = i / 9 * TAU + rnd() * 0.4, d = 10, x = Math.sin(a) * d, z = Math.cos(a) * d;
        while (d > 2.5 + rnd() * 3) {
            d -= 0.7 + rnd() * 0.7;
            const na = a + (rnd() - 0.5) * 0.35, nx = Math.sin(na) * d, nz = Math.cos(na) * d, len = Math.hypot(nx - x, nz - z);
            const bit = new THREE.Mesh(new THREE.PlaneGeometry(0.03 + d * 0.008, len + 0.05).rotateX(-PI / 2), split);
            bit.position.set((x + nx) / 2, 0.018, (z + nz) / 2); bit.rotation.y = Math.atan2(nx - x, nz - z);
            cracks.add(bit);
            x = nx; z = nz; a = na;
        }
    }
    world.add(cracks);

    // The soft dot the Colossus's weak points glow with
    const dot = painted(64, 64, (x, w) => {
        const g = x.createRadialGradient(w / 2, w / 2, 1, w / 2, w / 2, w / 2);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, w, w);
    });
    let surface = -99;  // where the water stands: a mark under it is shown on top
    const giants = { colossus: createColossusView, serpent: createSerpentView }, made = {};  // sculpted the first time each is fought

    return {
        hide() { world.visible = false; },
        update(match, time, still, contrast, camera) {
            const boss = match && match.boss;
            world.visible = !!boss;
            if (!boss) return;
            surface = match.tide ? match.tide.level + 0.03 : -99;
            const titan = !!giants[boss.kind];
            if (titan && !made[boss.kind]) made[boss.kind] = giants[boss.kind](world, dot);
            for (const kind in made) if (kind === boss.kind) made[kind].update(match, time, still); else made[kind].hide();
            const list = [...(boss.area ? [boss.area] : []), ...boss.hazards];
            marks.forEach((mark, i) => { if (list[i]) show(mark, list[i], time, still, contrast); else mark.group.visible = false; });
            rocks.forEach((rock, i) => {
                const h = boss.hazards[i];
                rock.visible = !!h;
                rock.material = boss.kind === 'serpent' ? drop : stone;
                if (h) { const u = h.at / h.of; rock.position.set(h.x, (h.y || 0) + 14 * (1 - u * u) + 0.4, h.z); rock.rotation.set(time * 2, time * 3, 0); }
            });
            flying.visible = !!boss.shield && !titan;
            if (flying.visible) { flying.position.set(boss.shield.x, 1.25, boss.shield.z); spin.rotation.y = time * 17; whirl.rotation.y = -time * 11; }
            // Never between the camera and the fight
            gate.visible = !titan && (!camera || camera.position.z > -16);
            fires.forEach((f, i) => { f.visible = boss.phase > 1; f.scale.set(1, still ? 1 : 1 + Math.sin(time * 9 + i * 2) * 0.2, 1); });
            glowLight.intensity = !titan && boss.phase > 1 ? (boss.phase > 2 ? 1.1 : 0.7) : 0;
            seal.material.opacity = 0.35 + boss.phase * 0.2;
            cracks.visible = !titan && (match.ground.stage > 0 || match.ground.warning > 0);
            split.opacity = match.ground.warning > 0 && !still ? 0.5 + 0.4 * Math.sin(time * 12) : 0.7;
        },
    };
}
