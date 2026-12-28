// The glade's leaf drifts, old stones, lanterns and wisp ring.
import { heightAt, DRIFTS, LANTERNS, WISPS } from './world.js';

const THREE = window.THREE, PI = Math.PI;
let seedling = 37;
const rnd = () => (seedling = (seedling * 16807) % 2147483647) / 2147483647;
const mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...more });
const mesh = (g, m, x, y, z, cast = false) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
const LEAVES = 150;

export function buildPowersView(parent) {
    const stone = mat(0x6E6A63), leaf = new THREE.ShapeGeometry(new THREE.Shape().moveTo(-0.23, 0).quadraticCurveTo(-0.02, 0.2, 0.25, 0).quadraticCurveTo(-0.02, -0.2, -0.23, 0), 6), dummy = new THREE.Object3D();
    const drifts = DRIFTS.map(q => {
        const y = heightAt(q.x, q.z);
        const tablet = mesh(new THREE.BoxGeometry(1.1, 0.2, 0.8), stone, q.x, y + 0.08, q.z); tablet.rotation.y = rnd() * PI; parent.add(tablet);
        const pile = new THREE.InstancedMesh(leaf, mat(0xffffff, { side: THREE.DoubleSide }), LEAVES);
        const at = Array.from({ length: LEAVES }, (_, i) => {
            const a = rnd() * PI * 2, r = Math.sqrt(rnd()) * 1.4;
            pile.setColorAt(i, new THREE.Color([0xA8662A, 0x8A4A20, 0xC08A34, 0x6E4A24][i % 4]));
            return { a, r, far: 2.5 + rnd() * 3, up: rnd(), h: (1 - r / 1.5) * 0.7 * rnd() + 0.05, turn: rnd() * PI, spin: (rnd() - 0.5) * 14 };
        });
        pile.frustumCulled = false; parent.add(pile);
        return { q, y, pile, at, blown: -1 };
    });
    function lay(d) {  // blown: 0 a heap, 1 scattered
        const u = Math.max(0, d.blown), e = 1 - (1 - u) * (1 - u);
        d.at.forEach((l, i) => {
            const r = l.r + e * l.far, x = d.q.x + Math.cos(l.a) * r, z = d.q.z + Math.sin(l.a) * r;
            dummy.position.set(x, (1 - e) * (d.y + l.h) + e * (heightAt(x, z) + 0.05) + Math.sin(u * PI) * (1 + l.up * 2.5), z);
            dummy.rotation.set(-PI / 2 + Math.sin(u * PI) * l.spin + (1 - e) * (l.up - 0.5), 0, l.turn + e * l.spin);
            dummy.updateMatrix(); d.pile.setMatrixAt(i, dummy.matrix);
        });
        d.pile.instanceMatrix.needsUpdate = true;
    }

    const lanterns = LANTERNS.map(q => {
        const y = heightAt(q.x, q.z);
        parent.add(mesh(new THREE.CylinderGeometry(0.16, 0.3, 1.5, 7), stone, q.x, y + 0.75, q.z, true), mesh(new THREE.ConeGeometry(0.55, 0.42, 4), stone, q.x, y + 2.27, q.z, true));
        const glass = mesh(new THREE.BoxGeometry(0.5, 0.55, 0.5), new THREE.MeshBasicMaterial({ color: 0x2A2A30 }), q.x, y + 1.78, q.z);
        const halo = mesh(new THREE.SphereGeometry(0.75, 12, 8), new THREE.MeshBasicMaterial({ color: 0xFFA040, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }), q.x, y + 1.78, q.z);
        parent.add(glass, halo);
        return { glass, halo };
    });

    const wy = heightAt(WISPS.x, WISPS.z);
    for (let k = 0; k < 7; k++) {
        const a = k / 7 * PI * 2, x = WISPS.x + Math.cos(a) * WISPS.r, z = WISPS.z + Math.sin(a) * WISPS.r;
        const s = mesh(new THREE.DodecahedronGeometry(0.34, 0), stone, x, heightAt(x, z) + 0.3, z, true); s.scale.y = 1.8; s.rotation.y = a; parent.add(s);
    }
    const wisps = Array.from({ length: 5 }, () => {
        const o = mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xBFEFFF }), WISPS.x, wy + 1.5, WISPS.z);
        o.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xBFEFFF, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })));
        parent.add(o); return o;
    });

    let save0 = null;
    return {
        update(time, dt, sim, save, calm) {
            if (save !== save0 || !drifts[0].laid) { save0 = save; drifts.forEach((d, i) => { d.blown = save.leaves & (1 << i) ? 1 : 0; d.laid = true; lay(d); }); }
            drifts.forEach((d, i) => {
                if (!(save.leaves & (1 << i))) { if (d.blown) { d.blown = 0; lay(d); } return; }
                if (d.blown < 1) { d.blown = calm ? 1 : Math.min(1, d.blown + dt / 1.1); lay(d); }
            });
            lanterns.forEach((l, i) => {
                const lit = !!(save.lanterns & (1 << i));
                l.glass.material.color.setHex(lit ? 0xFFD27A : 0x2A2A30); l.halo.visible = lit;
                if (lit && !calm) l.halo.scale.setScalar(1 + 0.08 * Math.sin(time * 4 + i * 2));
            });
            const { on, step, want } = sim.powers.dance;
            wisps.forEach((w, i) => {
                const lead = on && i === step, colour = !on ? 0x8FB8C8 : lead ? (want === 'flame' ? 0xFF8A2A : 0x4FC8FF) : i < step ? 0xFFF2A8 : 0x8FB8C8;
                w.material.color.setHex(colour); w.children[0].material.color.setHex(colour);
                const a = i / 5 * PI * 2 + (calm ? 0 : time * (on ? 0.6 : 0.25)), r = lead ? 0.4 : WISPS.r * (on ? 0.7 : 0.45);
                w.position.set(WISPS.x + Math.cos(a) * r, wy + (lead ? 2.3 : 1.2) + (calm ? 0 : Math.sin(time * 2 + i) * 0.2), WISPS.z + Math.sin(a) * r);
                w.scale.setScalar(lead ? 2 : 1);
            });
        },
    };
}
