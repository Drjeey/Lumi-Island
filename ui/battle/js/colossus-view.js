// The Stone Colossus as it is seen: the giant at the far edge, its arms and fists, the ledges that climb it and
// the glowing weak points. It reads the rules' state (colossus.js) and never changes it.
import { chunk, random } from './textures.js';
import { COLOSSUS } from './colossus.js';

const THREE = window.THREE;
const PI = Math.PI, TAU = PI * 2;

// The giant without its arms: also used, shrunk, for its picture on the versus screen
export function buildColossus() {
    const stone = new THREE.MeshStandardMaterial({ color: 0x6E6A72, roughness: 0.92, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3C3942, roughness: 0.95, flatShading: true });
    const moss = new THREE.MeshStandardMaterial({ color: 0x55682F, roughness: 1, flatShading: true });
    const glow = new THREE.MeshBasicMaterial({ color: 0xFFC27A });
    const root = new THREE.Group();
    let seed = 300;
    const rock = (parent, sx, sy, sz, material, x, y, z, rough = 0.22) => { const o = new THREE.Mesh(chunk(sx, sy, sz, { seed: seed++, rough, square: 0.75, scale: 0.6 }), material); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    const body = new THREE.Group(), head = new THREE.Group(), plate = new THREE.Group();
    body.position.set(0, 0, -11.8);
    root.add(body);
    rock(body, 3.2, 2, 1.7, dark, 0, 1, 0);
    rock(body, 4.1, 2.3, 1.8, stone, 0, 4.4, -0.2);
    rock(body, 5.2, 1.4, 1.9, stone, 0, 7.4, -0.4);
    for (const s of [-1, 1]) { rock(body, 1.6, 1.2, 1.5, dark, s * 4.9, 8.3, -0.5); rock(body, 1.1, 0.35, 1.0, moss, s * 4.6, 9.6, -0.4); rock(body, 0.9, 1.6, 0.8, dark, s * 2.4, 3, 1.2); }
    // the chest plate over the heart, which falls away in the last phase
    rock(plate, 1.9, 1.7, 0.5, dark, 0, 0, 0, 0.14);
    rock(plate, 1.3, 0.18, 0.6, stone, 0, 0.7, 0.1, 0.1);
    plate.position.set(0, 6.3, 1.7);
    body.add(plate);
    head.position.set(0, 10.1, 0.2);
    rock(head, 1.5, 1.35, 1.3, stone, 0, 0, 0);
    rock(head, 1.75, 0.4, 0.55, dark, 0, 0.45, 1.1, 0.14);
    rock(head, 1.0, 0.45, 0.6, dark, 0, -0.95, 0.75);
    for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.17, 0.1), glow); eye.position.set(s * 0.6, 0.08, 1.34); head.add(eye);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.1, 6), dark); horn.position.set(s * 1.5, 1.3, 0); horn.rotation.z = -s * 0.7; head.add(horn);
    }
    rock(head, 1.0, 0.3, 0.9, moss, 0, 1.3, -0.1);
    body.add(head);
    return { root, body, head, plate, stone, dark, glow, rock };
}

// The glowing weak points of a giant: a gem, a halo, and a white ring on the one being aimed at
export function weakPoints(parent, glowMap, count) {
    const marks = Array.from({ length: count }, () => {
        const g = new THREE.Group();
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshBasicMaterial({ color: 0xFF9A2A }));
        gem.position.y = 1.1;
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: 0xFF8A20, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        halo.position.y = 1.1;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
        ring.rotation.x = PI / 2; ring.position.y = 0.12;
        g.add(gem, halo, ring);
        g.visible = false;
        parent.add(g);
        return { g, gem, halo, ring };
    });
    const warm = new THREE.PointLight(0xFF9A3A, 0, 18, 2);
    parent.add(warm);
    return (boss, time, still, down) => {
        boss.points.forEach((p, i) => {
            const mark = marks[i], live = p.phase === boss.phase && p.hp > 0 && !down;
            mark.g.visible = live;
            if (!live) return;
            // A point carried by a fist or a head sits on top of it, and is only in reach while that is down
            const carried = p.limb !== undefined, reach = !carried || boss.fists[p.limb].mode === 'down', aimed = boss.target === p;
            mark.g.position.set(p.x, p.y + (carried ? 2.1 : 0), p.z);
            mark.gem.rotation.y = time * 1.6;
            const hurt = p.hp / p.max, beat = still ? 0 : Math.sin(time * 5 + i) * 0.1;
            mark.gem.scale.setScalar((0.65 + 0.35 * hurt) * (reach ? 1 + beat : 0.7));
            mark.gem.material.color.setHex(reach ? 0xFFB23A : 0x6A4A38);
            mark.halo.scale.setScalar(reach ? 3 + beat * 3 : 1.2);
            mark.halo.material.opacity = reach ? 0.85 : 0.25;
            mark.ring.visible = reach && aimed;
            mark.ring.position.y = carried ? -2.0 : 0.08;
            mark.ring.scale.setScalar(carried ? 2.1 : 1 + beat * 0.6);
        });
        const t = boss.target;
        warm.intensity = t && !down ? 1.1 : 0;
        if (t) warm.position.set(t.x, t.y + 2, t.z + 1);
    };
}

export function createColossusView(world, glowMap) {
    const giant = buildColossus(), { stone, dark, rock } = giant;
    const all = new THREE.Group();
    all.add(giant.root);
    all.visible = false;
    world.add(all);
    const rnd = random(91);

    // --- arms: a string of boulders from shoulder to fist, bent at the elbow -------------------------------
    const arms = [-1, 1].map(side => {
        const links = [0.95, 1.05, 0.9, 0.8, 0.85].map((size, i) => { const g = new THREE.Group(); rock(g, size, size, size, i % 2 ? dark : stone, 0, 0, 0); all.add(g); return g; });
        const fist = new THREE.Group();
        rock(fist, 1.5, 1.2, 1.5, stone, 0, 1.2, 0);
        for (let i = -1; i <= 1; i++) rock(fist, 0.42, 0.55, 0.5, dark, i * 0.95, 0.55, 1.35);
        rock(fist, 1.6, 0.35, 1.0, dark, 0, 2.3, 0);
        all.add(fist);
        const stump = new THREE.Group();
        for (let i = 0; i < 9; i++) rock(stump, 0.3 + rnd() * 0.5, 0.25 + rnd() * 0.3, 0.3 + rnd() * 0.5, i % 2 ? dark : stone, (rnd() - 0.5) * 3, 0.3, (rnd() - 0.5) * 3, 0.3);
        all.add(stump);
        return { side, links, fist, stump };
    });

    // --- ledges -------------------------------------------------------------------------------------------
    const lip = new THREE.MeshStandardMaterial({ color: 0xC9A050, metalness: 0.5, roughness: 0.5, emissive: 0x2A1E08 });
    const shelves = new THREE.Group();
    all.add(shelves);
    let built = 0;
    function shelve(phase, list) {
        if (built === phase) return;
        built = phase;
        for (const o of [...shelves.children]) { shelves.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
        for (const l of list) {
            const g = new THREE.Group();
            const slab = new THREE.Mesh(new THREE.BoxGeometry(l.hx * 2, l.hy * 2, l.hz * 2), dark);
            slab.castShadow = slab.receiveShadow = true;
            const rim = new THREE.Mesh(new THREE.BoxGeometry(l.hx * 2 + 0.08, 0.09, l.hz * 2 + 0.08), lip);
            rim.position.y = l.hy - 0.06;
            g.add(slab, rim);
            rock(g, l.hx * 0.75, 0.45, l.hz * 0.75, stone, 0, -l.hy - 0.4, 0, 0.3);
            g.position.set(l.x, l.y, l.z);
            shelves.add(g);
        }
    }

    const scales = weakPoints(all, glowMap, COLOSSUS.points.length);

    const from = new THREE.Vector3(), elbow = new THREE.Vector3(), to = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();

    return {
        hide() { all.visible = false; },
        update(match, time, still) {
            const boss = match.boss, self = match.fighters[1];
            all.visible = true;
            shelve(boss.phase, boss.ledges);
            const down = self.state === 'ko', slump = down ? 3.4 : boss.staggered ? 0.9 : 0;
            giant.body.position.y += (-slump - giant.body.position.y) * 0.05;
            const hero = match.fighters[0];
            giant.head.rotation.y += (Math.max(-0.5, Math.min(0.5, Math.atan2(hero.pos.x, hero.pos.z + 11.6))) - giant.head.rotation.y) * 0.04;
            giant.head.rotation.x += ((down ? 0.7 : boss.staggered ? 0.4 : 0) - giant.head.rotation.x) * 0.05;
            giant.glow.color.setHex(0xFFC27A).multiplyScalar(down ? 0.08 : boss.staggered ? 0.4 : 1);
            giant.plate.visible = boss.phase < 3;
            const breath = still ? 0 : Math.sin(time * 1.1) * 0.15;
            arms.forEach(arm => {
                const f = boss.fists[arm.side < 0 ? 0 : 1], broken = f.mode === 'broken';
                from.set(arm.side * 5.2, 8.2 + giant.body.position.y, -11.4);
                to.set(f.x, f.y + (f.mode === 'up' ? breath : 0), f.z);
                if (broken) to.set(arm.side * 7.6, 1.5, -9);  // a broken arm hangs
                const sweep = boss.shield && boss.shield.sweep && Math.sign(boss.area ? boss.area.x : 0) === arm.side && !broken;
                if (sweep) to.set(boss.shield.x, 0, boss.shield.z);
                elbow.copy(from).lerp(to, 0.5); elbow.x += arm.side * 2.4; elbow.y += broken ? 0 : 1.6;
                arm.links.forEach((link, i) => {
                    const u = (i + 1) / 6;
                    a.copy(from).lerp(elbow, u); b.copy(elbow).lerp(to, u);
                    link.position.copy(a).lerp(b, u);
                    link.position.y += 0.6;
                    link.rotation.set(i * 1.7, i * 0.9, 0);
                });
                arm.fist.position.copy(to);
                arm.fist.visible = !broken;
                arm.stump.visible = broken;
                arm.stump.position.set(f.x, 0, f.z);
                if (broken && f.y > 1) arm.stump.position.set(arm.side * 7.6, 0, -9);
            });
            scales(match.boss, time, still, down);
        },
    };
}
