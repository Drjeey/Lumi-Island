// What dragons leave behind, each where there is a reason for it: claw marks where they sharpen their talons,
// burnt ground where they practised their flame, tracks to the places they sleep, scales they have shed, the
// bones of old ones, and a statue someone once carved of them. Also the leaves that fall in the two woods.
import { heightAt, TREE, DEN, NEST, RUIN, PILLARS, EMBER, BRAZIERS, ELDER, FROST, RIME, LAKE, WILD, FERN, POOL_WILD, SPIRES, GIANTS, SANCT, ROOST, DEN_ICE, DEN_LEAF } from './world.js';
import { weather, LOOKS } from './surface.js';
import { merge } from './sanctuary-view.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 67;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;
const mat = (color, roughness = 0.85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = false) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };

function picture(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
const stroke = (x, pts, width, style) => { x.strokeStyle = style; x.lineWidth = width; x.lineCap = 'round'; x.beginPath(); x.moveTo(...pts[0]); x.quadraticCurveTo(...pts[1], ...pts[2]); x.stroke(); };

export function buildHistory(scene, lands) {
    // four gouges raked downwards, a pale lip beside each dark furrow
    const clawed = picture(128, 256, x => {
        for (let i = 0; i < 4; i++) {
            const at = 22 + i * 27, end = 205 + rnd() * 40, start = 14 + rnd() * 30;
            stroke(x, [[at + 4, start], [at + 16, 120], [at - 2, end]], 8, 'rgba(176,148,118,.45)');
            stroke(x, [[at, start], [at + 12, 120], [at - 6, end]], 7, 'rgba(16,8,6,.85)');
        }
    });
    const scorched = picture(256, 256, x => {
        for (let i = 0; i < 260; i++) {
            const a = rnd() * PI * 2, r = Math.pow(rnd(), 1.4) * 100, s = 6 + rnd() * 26 * (1 - r / 130);
            x.fillStyle = `rgba(${r < 40 ? '8,5,4' : '26,14,8'},${0.22 * (1 - r / 120) + 0.05})`;
            x.beginPath(); x.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, s, s * 0.6, a, 0, PI * 2); x.fill();
        }
        for (let i = 0; i < 40; i++) { const a = rnd() * PI * 2; stroke(x, [[128 + Math.cos(a) * 30, 128 + Math.sin(a) * 30], [128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70], [128 + Math.cos(a + 0.12) * (90 + rnd() * 34), 128 + Math.sin(a + 0.12) * (90 + rnd() * 34)]], 2 + rnd() * 3, 'rgba(12,6,4,.3)'); }
    });
    const print = picture(128, 128, x => {
        x.fillStyle = 'rgba(14,9,6,.55)';
        x.beginPath(); x.ellipse(64, 80, 20, 24, 0, 0, PI * 2); x.fill();
        for (const [dx, dy, a] of [[-30, -26, -0.45], [0, -40, 0], [30, -26, 0.45]]) { x.save(); x.translate(64 + dx, 72 + dy); x.rotate(a); x.beginPath(); x.ellipse(0, 0, 9, 20, 0, 0, PI * 2); x.fill(); x.beginPath(); x.moveTo(-4, -16); x.lineTo(0, -32); x.lineTo(4, -16); x.fill(); x.restore(); }
        stroke(x, [[64, 100], [66, 112], [62, 124]], 8, 'rgba(14,9,6,.45)');
    });
    const decal = map => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const marks = { claw: decal(clawed), burn: decal(scorched), step: decal(print) };

    // a mark laid over the ground, following its rise and fall
    const lay = (land, m, x, z, wide, long, turn = 0) => {
        const g = new THREE.PlaneGeometry(wide, long, 8, 8); g.rotateX(-PI / 2); g.rotateY(turn); g.translate(x, 0, z);
        const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)) + 0.05);
        lands[land].add(mesh(g, m));
    };
    // claw marks wrapped round a trunk or pillar, on the side that faces `towards`
    const rake = (land, x, z, radius, y, tall, towards) => {
        const face = Math.atan2(towards.x - x, towards.z - z), span = Math.min(1.8, 1.5 / radius);
        const g = new THREE.CylinderGeometry(radius, radius, tall, 10, 1, true, face - span / 2, span);
        lands[land].add(mesh(g, marks.claw, x, heightAt(x, z) + y, z));
    };
    const trail = (land, from, to, size) => {
        const dx = to.x - from.x, dz = to.z - from.z, len = Math.hypot(dx, dz), turn = Math.atan2(dx, dz) + PI, n = Math.floor(len / (size * 1.5));
        for (let i = 0; i < n; i++) { const u = i / n, side = i % 2 ? 0.5 : -0.5; lay(land, marks.step, from.x + dx * u + dz / len * side * size, from.z + dz * u - dx / len * side * size, size, size, turn + (rnd() - 0.5) * 0.3); }
    };

    const bone = weather(mat(0xC9BFA4), { ...LOOKS.marble, topAmount: 0, scale: 2 }), stone = weather(mat(0x8A8074), LOOKS.ruin), char = weather(mat(0x231A16), LOOKS.charred);
    // the skeleton of an old one: spine, ribs and a long skull, half sunk
    const skeleton = (land, x, z, turn, size) => {
        const o = new THREE.Group(); o.position.set(x, heightAt(x, z), z); o.rotation.y = turn; o.scale.setScalar(size);
        for (let i = 0; i < 9; i++) {
            const at = -3.6 + i * 0.75, r = 1.5 - Math.abs(i - 3.5) * 0.16;
            o.add(mesh(new THREE.DodecahedronGeometry(0.28 - i * 0.012), bone, 0, r * 0.92, at, true));
            if (i < 7) for (const s of [-1, 1]) { const rib = mesh(new THREE.TorusGeometry(r, 0.09, 5, 14, PI * (0.42 + rnd() * 0.12)), bone, 0, -0.05, at, true); rib.rotation.set(0, s < 0 ? PI : 0, 0.06); o.add(rib); }
        }
        const skull = mesh(new THREE.SphereGeometry(0.75, 10, 8), bone, 0, 0.42, 4.3, true); skull.scale.set(0.8, 0.62, 1.2); o.add(skull);
        const snout = mesh(new THREE.CylinderGeometry(0.16, 0.42, 1.6, 7), bone, 0, 0.3, 5.5, true); snout.rotation.x = PI / 2; o.add(snout);
        for (const s of [-1, 1]) {
            o.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), char, s * 0.45, 0.62, 4.6));
            const horn = mesh(new THREE.ConeGeometry(0.2, 2.1, 7), bone, s * 0.62, 1.05, 3.4, true); horn.rotation.set(-1.15, 0, -s * 0.3); o.add(horn);
            for (let k = 0; k < 5; k++) { const tooth = mesh(new THREE.ConeGeometry(0.06, 0.3, 5), bone, s * (0.3 - k * 0.03), 0.02, 4.9 + k * 0.24); tooth.rotation.x = PI; o.add(tooth); }
        }
        o.updateMatrix(); o.updateMatrixWorld(true);
        for (const c of [...o.children]) { c.applyMatrix4(o.matrix); lands[land].add(c); }
    };
    // scales dropped where a dragon rests, catching the light
    // pointed at one end and rounded at the other, with a raised keel
    const flake = new THREE.BufferGeometry();
    {
        const edge = [[0, -0.15], [0.07, -0.05], [0.075, 0.04], [0.045, 0.085], [0, 0.1], [-0.045, 0.085], [-0.075, 0.04], [-0.07, -0.05]], v = [];
        edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length]; v.push(0, 0.035, 0, b[0], 0, b[1], a[0], 0, a[1]); });
        flake.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); flake.computeVertexNormals();
    }
    const shed = (land, x, z, spread, colour, count) => {
        const m = mat(new THREE.Color(colour).multiplyScalar(0.7).getHex(), 0.3, { metalness: 0.5, emissive: colour, emissiveIntensity: 0.05, side: THREE.DoubleSide });
        for (let i = 0; i < count; i++) {
            const a = rnd() * PI * 2, r = 0.6 + Math.sqrt(rnd()) * spread, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, o = mesh(flake, m, px, heightAt(px, pz) + 0.07, pz);
            o.rotation.set((rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5); o.scale.setScalar(0.6 + rnd() * 0.8); lands[land].add(o);
        }
    };
    const stump = (land, x, z, r, h) => {
        const y = heightAt(x, z);
        lands[land].add(mesh(new THREE.CylinderGeometry(r * 0.6, r, h, 7), char, x, y + h / 2 - 0.1, z, true));
        for (let k = 0; k < 3; k++) { const jag = mesh(new THREE.ConeGeometry(r * 0.25, h * (0.4 + rnd() * 0.5), 4), char, x + Math.cos(k * 2.1) * r * 0.35, y + h + h * 0.1, z + Math.sin(k * 2.1) * r * 0.35, true); lands[land].add(jag); }
    };

    // --- the Ember Glade -------------------------------------------------------------------------------------
    rake('glade', TREE.x, TREE.z, 2.55, 2.6, 3.2, { x: 0, z: 8 });          // where Kindle sharpens its claws
    rake('glade', TREE.x, TREE.z, 2.56, 2.2, 2.4, { x: -10, z: -6 });
    for (const i of [0, 3]) rake('glade', PILLARS[i].x, PILLARS[i].z, PILLARS[i].r * 0.9, 1.7, 1.8, { x: 0, z: 8 });
    lay('glade', marks.burn, -6, -6.5, 6, 5, 0.6);                           // early, badly aimed flames
    lay('glade', marks.burn, 9.5, -15, 4.5, 4.5, 2.2);
    stump('glade', -7.6, -7.6, 0.45, 1.3); stump('glade', 10.8, -16, 0.55, 0.9);
    trail('glade', { x: 11.5, z: -3 }, { x: DEN.x + 1, z: DEN.z + 1.5 }, 0.75);  // from the pond to the den
    shed('glade', DEN.x, DEN.z, 2.6, 0x9A3418, 26);
    shed('glade', NEST.x, NEST.z, 1.6, 0x9A3418, 9);
    // the fallen head of a carved dragon, in the ruin its makers left
    {
        const x = RUIN.x + 5.6, z = RUIN.z - 2.4, o = new THREE.Group(); o.position.set(x, heightAt(x, z) + 0.45, z); o.rotation.set(0.12, 1.1, -0.32);
        const skull = mesh(new THREE.DodecahedronGeometry(0.9), stone, 0, 0, 0, true); skull.scale.set(0.95, 0.8, 1.1); o.add(skull);
        const jaw = mesh(new THREE.BoxGeometry(0.75, 0.3, 1.5), stone, 0, -0.35, 1.1, true); o.add(jaw);
        const brow = mesh(new THREE.CylinderGeometry(0.2, 0.55, 1.5, 6), stone, 0, 0.12, 1.15, true); brow.rotation.x = PI / 2; o.add(brow);
        for (const s of [-1, 1]) { const horn = mesh(new THREE.ConeGeometry(0.22, 1.5, 6), stone, s * 0.55, 0.65, -0.55, true); horn.rotation.set(-0.9, 0, -s * 0.35); o.add(horn); o.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), char, s * 0.52, 0.22, 0.7)); }
        o.updateMatrixWorld(true);
        for (const c of [...o.children]) { c.applyMatrix4(o.matrix); lands.glade.add(c); }
        for (let k = 0; k < 5; k++) { const bx = x - 1.5 + rnd() * 3, bz = z + 1.2 + rnd() * 1.6, chunk = mesh(new THREE.DodecahedronGeometry(0.18 + rnd() * 0.22), stone, bx, heightAt(bx, bz) + 0.1, bz, true); chunk.rotation.set(rnd() * 3, rnd() * 3, 0); lands.glade.add(chunk); }
    }

    // --- Emberfall -------------------------------------------------------------------------------------------
    skeleton('emberfall', EMBER.x - 22, EMBER.z - 27, 0.7, 1.25);            // one of the Elder's forebears
    lay('emberfall', marks.burn, ELDER.x + 3, ELDER.z + 10, 11, 9, 0.4);
    for (const b of BRAZIERS.slice(0, 2)) lay('emberfall', marks.burn, b.x + 2.5, b.z + 2, 6, 6, b.x);
    for (const s of [SPIRES[0], SPIRES[1], SPIRES[4]]) rake('emberfall', s.x, s.z, s.r * 0.98, 2.1, 2.6, EMBER);
    for (const [x, z] of [[-17, 20], [23, 16], [27, -28], [-31, -24]]) stump('emberfall', EMBER.x + x, EMBER.z + z, 0.5 + rnd() * 0.4, 1 + rnd() * 1.6);
    trail('emberfall', { x: EMBER.x - 2, z: EMBER.z - 12 }, { x: ELDER.x + 1, z: ELDER.z + 8 }, 1.4);
    shed('emberfall', ELDER.x + 2, ELDER.z + 9, 4, 0x5A2630, 26);

    // --- Frostfang -------------------------------------------------------------------------------------------
    skeleton('frostfang', FROST.x - 24, FROST.z + 19, 2.3, 1);
    trail('frostfang', { x: LAKE.x + 2, z: LAKE.z - LAKE.r - 1 }, { x: RIME.x, z: RIME.z + 4.5 }, 0.8);
    shed('frostfang', RIME.x, RIME.z, 4, 0x8FD0F0, 30);

    // --- the Wildlands ---------------------------------------------------------------------------------------
    for (const g of [GIANTS[0], GIANTS[3], GIANTS[4]]) rake('wildlands', g.x, g.z, g.r * 0.93, 2.4, 3.4, WILD);
    trail('wildlands', { x: POOL_WILD.x + 2, z: POOL_WILD.z - POOL_WILD.r - 0.5 }, { x: FERN.x, z: FERN.z + 4.6 }, 0.95);
    shed('wildlands', FERN.x, FERN.z, 4, 0x6A9A34, 30);
    skeleton('wildlands', WILD.x + 24, WILD.z - 4, -2.1, 0.9);                // grown over, long ago

    // --- the Sanctuary ---------------------------------------------------------------------------------------
    shed('sanctuary', ROOST.x, ROOST.z, 2.4, 0x9A3418, 18);
    shed('sanctuary', DEN_ICE.x, DEN_ICE.z, 2.6, 0x8FD0F0, 8);
    shed('sanctuary', DEN_LEAF.x, DEN_LEAF.z, 2.6, 0x6A9A34, 8);
    lay('sanctuary', marks.burn, ROOST.x + 3.6, ROOST.z + 2.4, 3.6, 3.6, 1);

    for (const name in lands) merge(lands[name]);

    // --- falling leaves ----------------------------------------------------------------------------------------
    const leaf = picture(32, 32, x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(3, 29); x.quadraticCurveTo(6, 10, 29, 3); x.quadraticCurveTo(22, 26, 3, 29); x.fill(); });
    const falling = (land, colour, count) => {
        const at = Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 === 1 ? rnd() * 12 : (rnd() - 0.5) * 46));
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3));
        const o = new THREE.Points(g, new THREE.PointsMaterial({ color: colour, map: leaf, alphaTest: 0.5, size: 0.2, transparent: true })); o.frustumCulled = false; lands[land].add(o);
        return { land, o, at: g.attributes.position };
    };
    const leaves = [falling('glade', 0xB8702A, 90), falling('wildlands', 0x8AB84A, 130)];

    return {
        update(time, dt, sim, calm) {
            for (const name in lands) lands[name].visible = sim.region === name;
            for (const f of leaves) {
                if (f.land !== sim.region) continue;
                f.o.position.set(sim.lumi.x, 0, sim.lumi.z);
                if (calm) continue;
                const a = f.at, gust = Math.sin(time * 0.23) * 0.8 + 0.6;
                for (let i = 0; i < a.count; i++) {
                    let x = a.getX(i) + (Math.sin(time * 1.7 + i) * 0.7 + gust) * dt, y = a.getY(i) - (0.55 + (i % 5) * 0.12) * dt;
                    if (y < 0) y += 12; if (x > 23) x -= 46;
                    a.setXY(i, x, y);
                }
                a.needsUpdate = true;
            }
        },
    };
}
