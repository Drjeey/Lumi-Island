// The villagers, the snow fox and the snowman: soft clay shapes with a few moving parts each.
import { PEOPLE } from './story.js';
import { SNOWMAN, groundAt } from './world.js';
import { Bag } from './bag.js';
const THREE = window.THREE, PI = Math.PI;
export const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const ball = new THREE.SphereGeometry(1, 16, 12), small = new THREE.SphereGeometry(1, 9, 7);
const NO = { snow: 0 };

export function part(M, parent, x, y, z, fill) { const g = new THREE.Group(), b = new Bag(M.clay); g.position.set(x, y, z); fill((geo, m, color, snow = 0) => b.add(geo, m, { color, snow })); const o = b.mesh(); g.add(o); parent.add(g); return g; }

export function buildPerson(id, M, p = PEOPLE[id]) {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.scale.setScalar(p.size);
    const dark = new THREE.Color(p.coat).multiplyScalar(0.6).getHex(), trim = 0xF1E8DA;
    const coat = new THREE.LatheGeometry([[0, 0.34], [0.5, 0.34], [0.53, 0.4], [0.5, 0.62], [0.43, 0.9], [0.34, 1.14], [0.22, 1.27], [0, 1.3]].map(q => new THREE.Vector2(...q)), 20);
    part(M, body, 0, 0, 0, add => {
        add(coat, at(0, 0, 0), p.coat); add(new THREE.TorusGeometry(0.5, 0.075, 8, 22), at(0, 0.4, 0, 1, 1, 0.9, PI / 2), trim); add(new THREE.TorusGeometry(0.45, 0.04, 6, 22), at(0, 0.82, 0, 1, 1, 1, PI / 2), dark);
        add(new THREE.BoxGeometry(0.11, 0.09, 0.05), at(0, 0.82, 0.46), 0xD9A93F); for (const y of [0.98, 0.66]) add(small, at(0, y, y > 0.9 ? 0.4 : 0.49, 0.04), 0xD9A93F);
        if (p.chef) add(new THREE.CylinderGeometry(0.47, 0.525, 0.5, 18, 1, true, -0.95, 1.9), at(0, 0.62, 0.02), 0xFFFFFF);
        add(new THREE.TorusGeometry(0.25, 0.095, 8, 18), at(0, 1.22, 0.02, 1, 1, 0.85, PI / 2), p.hat === 0xFFFFFF ? 0xB3322E : p.hat); add(new THREE.BoxGeometry(0.15, 0.42, 0.07), at(0.16, 1.02, 0.37, 1, 1, 1, -0.2, 0, 0.12), p.hat === 0xFFFFFF ? 0xB3322E : p.hat);
    });
    const head = part(M, body, 0, 1.52, 0, add => {
        add(ball, at(0, 0, 0, 0.36, 0.34, 0.34), p.skin); add(small, at(0, -0.02, 0.35, 0.065), new THREE.Color(p.skin).multiplyScalar(0.9).getHex());
        for (const s of [-1, 1]) { add(small, at(s * 0.13, 0.06, 0.315, 0.036, 0.05, 0.02), 0x1C1C1E); add(small, at(s * 0.12, 0.078, 0.334, 0.011), 0xFFFFFF); add(small, at(s * 0.21, -0.07, 0.275, 0.06, 0.04, 0.03), 0xE98A7A); add(new THREE.BoxGeometry(0.1, 0.025, 0.03), at(s * 0.13, 0.15, 0.32, 1, 1, 1, 0, 0, s * -0.12), p.hair); add(small, at(s * 0.35, 0, 0, 0.05, 0.075, 0.045), p.skin); }
        if (p.beard) { add(ball, at(0, -0.21, 0.15, 0.27, 0.25, 0.2), p.hair); add(ball, at(0, -0.4, 0.17, 0.15, 0.18, 0.12), p.hair); for (const s of [-1, 1]) add(ball, at(s * 0.08, -0.1, 0.33, 0.1, 0.045, 0.05, 0, 0, s * -0.3), p.hair); } else add(new THREE.TorusGeometry(0.06, 0.013, 5, 10, PI), at(0, -0.12, 0.325, 1, 1, 1, 0, 0, PI), 0x5A2A22);
        if (p.chef) { add(new THREE.CylinderGeometry(0.3, 0.32, 0.2, 18), at(0, 0.3, -0.02), 0xFFFFFF); for (let i = 0; i < 6; i++) add(ball, at(Math.cos(i) * 0.17, 0.48, Math.sin(i) * 0.17, 0.2, 0.17, 0.2), 0xFFFFFF); }
        else { add(new THREE.SphereGeometry(0.385, 18, 9, 0, PI * 2, 0, PI * 0.46), at(0, 0.03, -0.02), p.hat); add(new THREE.TorusGeometry(0.36, 0.075, 8, 20), at(0, 0.11, -0.01, 1, 0.98, 1, PI / 2 - 0.08), trim); add(ball, at(0, 0.46, -0.03, 0.105), trim, 0.3); }
        if (id === 'nell') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(ball, at(s * (0.31 + i * 0.012), -0.12 - i * 0.12, 0.08, 0.075), p.hair);
    });
    const arms = [-1, 1].map(s => part(M, body, s * 0.36, 1.1, 0, add => { add(new THREE.CylinderGeometry(0.115, 0.14, 0.56, 10), at(s * 0.05, -0.26, 0, 1, 1, 1, 0, 0, s * 0.18), p.coat); add(new THREE.TorusGeometry(0.115, 0.045, 6, 12), at(s * 0.1, -0.53, 0, 1, 1, 1, PI / 2), trim); add(ball, at(s * 0.11, -0.64, 0.01, 0.12, 0.14, 0.12), p.hat === 0xFFFFFF ? 0xB3322E : p.hat); }));
    const legs = [-1, 1].map(s => part(M, body, s * 0.2, 0.42, 0, add => { add(new THREE.CylinderGeometry(0.12, 0.13, 0.34, 9), at(0, -0.18, 0), 0x3A2C28); add(ball, at(0, -0.34, 0.06, 0.15, 0.1, 0.22), 0x4A2F20); }));
    let hop = 0, sx = 0, look = 0;
    if (id === 'tove') {  // his broom
        part(M, arms[1], 0.13, -0.62, 0.05, add => { add(new THREE.CylinderGeometry(0.022, 0.026, 1.5, 7), at(0, 0.05, 0.05, 1, 1, 1, 0.12), 0x9A6A44); add(new THREE.ConeGeometry(0.17, 0.36, 9), at(0, -0.72, -0.04, 1, 1, 0.6), 0xC9A24A); });
    }
    return {
        root, id,
        animate(s, dt, t, lumi) {
            root.position.set(s.x, s.y, s.z); root.rotation.y = s.yaw;
            const k = 1 - Math.exp(-dt * 10), walk = s.act === 'walk'; hop += dt * (walk ? s.speed * 4.6 : 0);
            const swing = walk ? Math.sin(hop) * 0.65 : 0; legs[0].rotation.x = swing; legs[1].rotation.x = -swing;
            const party = s.act === 'cheer'; body.position.y = walk ? Math.abs(Math.cos(hop)) * 0.05 : party || s.act === 'hop' ? Math.abs(Math.sin(t * (id === 'nell' ? 6 : 4) + id.length)) * (id === 'nell' ? 0.3 : 0.1) : Math.sin(t * 1.7 + id.length) * 0.012;
            let l = -swing * 0.8, r = swing * 0.8, lz = 0, rz = 0;
            if (s.act === 'warm') { l = r = -1.25 + Math.sin(t * 5) * 0.06; }
            if (s.act === 'sweep') { r = -0.7 + Math.sin(t * 3) * 0.3; l = -0.8 + Math.sin(t * 3) * 0.25; body.rotation.y = Math.sin(t * 3) * 0.2; } else body.rotation.y *= 0.9;
            if (s.act === 'talk') { l = -0.5 + Math.sin(t * 4.1) * 0.25; if (id !== 'tove') r = -0.5 + Math.sin(t * 3.3 + 1) * 0.25; }
            if (s.act === 'throw') r = Math.sin(t * 1.4) > 0.8 ? -2.6 : -0.3;
            if (party) { l = -2.8 + Math.sin(t * 7) * 0.2; lz = -0.3; if (id !== 'tove') { r = -2.8 - Math.sin(t * 7) * 0.2; rz = 0.3; } }
            if (s.wave > 0) { l = -2.7; lz = -0.35 + Math.sin(t * 11) * 0.35; }
            arms[0].rotation.x += (l - arms[0].rotation.x) * k; arms[1].rotation.x += (r - arms[1].rotation.x) * k; arms[0].rotation.z += (lz - arms[0].rotation.z) * k; arms[1].rotation.z += (rz - arms[1].rotation.z) * k;
            // the head turns to Lumi when it is close
            const d = Math.hypot(lumi.x - s.x, lumi.z - s.z), a = Math.atan2(lumi.x - s.x, lumi.z - s.z) - s.yaw, turn = d < 7 ? Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(a), Math.cos(a)))) : Math.sin(t * 0.4 + id.length) * 0.3; look += (turn - look) * (1 - Math.exp(-dt * 4));
            head.rotation.y = look; sx += ((party || s.act === 'look' && d > 7 ? -0.22 : 0.02) - sx) * k; head.rotation.x = sx + (s.act === 'talk' ? Math.sin(t * 6) * 0.05 : 0);
        },
    };
}

export function buildFox(M) {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const W = 0xF4F6FA, G = 0xBAC6D6, D = 0x5A6472;
    part(M, body, 0, 0.46, 0, add => { add(ball, at(0, 0, 0.12, 0.2, 0.2, 0.26), W); add(ball, at(0, 0.01, -0.14, 0.19, 0.195, 0.28), W); add(ball, at(0, -0.02, 0.31, 0.16, 0.19, 0.13), 0xFFFFFF); add(ball, at(0, 0.09, -0.06, 0.14, 0.13, 0.33), G); });
    const head = part(M, body, 0, 0.72, 0.36, add => { add(ball, at(0, 0, 0, 0.2, 0.18, 0.185), W); for (const s of [-1, 1]) { add(ball, at(s * 0.13, -0.04, 0.02, 0.1, 0.09, 0.11), 0xFFFFFF); add(new THREE.ConeGeometry(0.085, 0.22, 9), at(s * 0.115, 0.2, -0.03, 1, 1, 0.55, -0.1, 0, s * -0.22), W); add(new THREE.ConeGeometry(0.05, 0.15, 8), at(s * 0.115, 0.185, 0.01, 1, 1, 0.45, -0.1, 0, s * -0.22), 0xE6A6A0); add(small, at(s * 0.085, 0.035, 0.165, 0.028, 0.036, 0.016), 0x1C1C1E); add(small, at(s * 0.078, 0.048, 0.18, 0.009), 0xFFFFFF); } add(new THREE.ConeGeometry(0.085, 0.24, 11), at(0, -0.045, 0.24, 1, 1, 0.8, PI / 2), 0xFFFFFF); add(small, at(0, -0.035, 0.36, 0.032), 0x1C1C1E); });
    const tail = part(M, body, 0, 0.5, -0.36, add => { for (let i = 0; i < 6; i++) add(ball, at(0, i * 0.045, -0.09 - i * 0.1, [0.07, 0.11, 0.135, 0.13, 0.1, 0.055][i], [0.07, 0.11, 0.135, 0.13, 0.1, 0.055][i], 0.12), i > 3 ? G : W); });
    const legs = [[-0.1, 0.24], [0.1, 0.24], [-0.1, -0.26], [0.1, -0.26]].map(([x, z]) => part(M, body, x, 0.36, z, add => { add(new THREE.CylinderGeometry(0.052, 0.036, 0.33, 8), at(0, -0.16, 0), W); add(ball, at(0, -0.32, 0.02, 0.05, 0.036, 0.066), D); }));
    let run = 0, sit = 0, tilt = 0, nose = 0, air = 0;
    return {
        root,
        animate(f, dt, t) {
            root.visible = f.act !== 'hide' || true; root.position.set(f.x, f.y, f.z); root.rotation.y = f.yaw; root.scale.setScalar(1.15);
            const k = 1 - Math.exp(-dt * 8), down = ['sit', 'pet', 'wait', 'hide'].includes(f.act), fast = f.speed > 4.5; run += dt * f.speed * (fast ? 2.6 : 4);
            sit += ((down ? 1 : 0) - sit) * k; tilt += ((f.tilt && down ? 0.42 : f.act === 'peer' ? -0.2 : 0) - tilt) * k; nose += ((f.act === 'sniff' ? 1 : f.act === 'pet' ? -0.35 : 0) - nose) * k;
            const p = f.act === 'pounce' ? Math.min(1, f.t / 1.2) : 0; air = p > 0.35 && p < 1 ? Math.sin((p - 0.35) / 0.65 * PI) : 0;
            body.position.y = sit * -0.07 + (f.speed > 0.4 ? Math.abs(Math.sin(run)) * (fast ? 0.11 : 0.03) : 0) + air * 0.85; body.rotation.x = -sit * 0.42 + (fast ? Math.sin(run) * 0.13 : 0) + (p > 0.35 ? (p - 0.6) * 2.2 : p * 0.5) * (p > 0 ? 1 : 0);
            legs.forEach((l, i) => { const front = i < 2; l.rotation.x = (f.speed > 0.4 ? Math.sin(run + (fast ? (front ? 0 : 2.4) + (i % 2) * 0.4 : [0, PI, PI, 0][i])) * 0.75 : 0) * (1 - sit) + sit * (front ? 0.42 : -0.85) + air * (front ? -0.8 : 0.8); l.position.y = 0.36 - (front ? 0 : sit * 0.06); });
            head.rotation.set(nose * 0.85 + sit * 0.36 + Math.sin(t * 1.3) * 0.03, Math.sin(t * 0.6) * 0.16 * (1 - Math.abs(tilt) * 2), tilt); head.position.set(0, 0.72 - Math.max(0, nose) * 0.34, 0.36 + Math.max(0, nose) * 0.1);
            tail.rotation.set(sit * 0.35 + (fast ? 0.1 : -0.15), Math.sin(t * (f.act === 'pet' ? 9 : 2)) * (f.act === 'pet' ? 0.5 : 0.22) + sit * 0.5, 0);
        },
    };
}

// Snowman, one press at a time: body, head, face and arms, scarf and hat, then a different hat each press
export function buildSnowman(scene, M) {
    const root = new THREE.Group(); root.position.set(SNOWMAN.x, groundAt(SNOWMAN.x, SNOWMAN.z), SNOWMAN.z); root.rotation.y = -2.6; scene.add(root);
    const lump = (r, seed) => { const g = new THREE.SphereGeometry(r, 22, 16), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 7 + seed) * Math.cos(z * 6 + seed) * 0.022 + Math.sin(y * 9 + seed) * 0.012; p.setXYZ(i, x * k, y * k, z * k); uv.setXY(i, uv.getX(i) * r * 3, uv.getY(i) * r * 1.6); } g.computeVertexNormals(); return g; };
    return stage => {
        root.children.forEach(c => c.geometry.dispose()); root.clear(); const snow = new Bag(M.drift), bits = new Bag(M.clay), o = { snow: 0 };
        snow.add(lump(0.82, 1), at(0, 0.62, 0), o); if (stage < 1) snow.add(lump(0.5, 2), at(1.5, 0.38, 0.5), o); if (stage >= 1) snow.add(lump(0.6, 2), at(0, 1.62, 0), o);
        if (stage < 2) snow.add(lump(0.36, 3), at(-1.3, 0.28, 0.6), o); else snow.add(lump(0.42, 3), at(0, 2.4, 0), o);
        if (stage >= 3) { bits.add(new THREE.ConeGeometry(0.07, 0.42, 9), at(0, 2.4, 0.58, 1, 1, 1, PI / 2), { color: 0xF28C28, snow: 0 }); for (const s of [-1, 1]) { bits.add(small, at(s * 0.14, 2.52, 0.37, 0.05), { color: 0x23262C, snow: 0 }); bits.add(new THREE.CylinderGeometry(0.02, 0.035, 1.05, 6), at(s * 0.92, 1.92, 0.05, 1, 1, 1, 0.2, 0, s * -1.05), { color: 0x5A3A26, snow: 0.6 }); for (const r of [0.6, -0.5]) bits.add(new THREE.CylinderGeometry(0.012, 0.02, 0.3, 5), at(s * 1.38, 2.2, 0.1, 1, 1, 1, 0.2, 0, s * -1.05 + r), { color: 0x5A3A26, snow: 0 }); } for (let i = -2; i <= 2; i++) bits.add(small, at(i * 0.065, 2.24 + i * i * 0.014, 0.4, 0.026), { color: 0x23262C, snow: 0 }); for (let i = 0; i < 3; i++) bits.add(small, at(0, 1.38 + i * 0.22, 0.6 - Math.abs(i - 1) * 0.03, 0.05), { color: 0x23262C, snow: 0 }); }
        if (stage >= 4) {
            bits.add(new THREE.TorusGeometry(0.36, 0.1, 8, 20), at(0, 2.07, 0, 1, 1, 0.9, PI / 2), { color: 0xB3322E, snow: 0 }); bits.add(new THREE.BoxGeometry(0.2, 0.62, 0.09), at(0.24, 1.78, 0.52, 1, 1, 1, -0.25, 0, 0.15), { color: 0xB3322E, snow: 0 });
            const hat = (stage - 4) % 4;
            if (hat === 0) { bits.add(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20), at(0, 2.72, 0, 1, 1, 1, 0, 0, 0.08), { color: 0x2B2F3A, snow: 0.5 }); bits.add(new THREE.CylinderGeometry(0.31, 0.29, 0.46, 18), at(-0.02, 2.96, 0, 1, 1, 1, 0, 0, 0.08), { color: 0x2B2F3A, snow: 0.8 }); bits.add(new THREE.CylinderGeometry(0.315, 0.31, 0.09, 18), at(0, 2.79, 0, 1, 1, 1, 0, 0, 0.08), { color: 0xB3322E, snow: 0 }); }
            if (hat === 1) { bits.add(new THREE.ConeGeometry(0.36, 0.82, 16), at(0.06, 3.06, 0, 1, 1, 1, 0, 0, -0.2), { color: 0x2F6B57, snow: 0.3 }); bits.add(new THREE.TorusGeometry(0.35, 0.08, 8, 18), at(0, 2.68, 0, 1, 1, 1, PI / 2), { color: 0xF1E8DA, snow: 0 }); bits.add(ball, at(0.15, 3.48, 0, 0.1), { color: 0xF1E8DA, snow: 0 }); }
            if (hat === 2) { bits.add(new THREE.CylinderGeometry(0.42, 0.3, 0.42, 14, 1), at(0, 2.86, 0, 1, 1, 1, 0.05, 0, -0.06), { color: 0x7E8894, snow: 0 }); bits.add(new THREE.TorusGeometry(0.4, 0.02, 5, 18, PI), at(0, 3.05, 0, 1, 1, 1, -0.6), { color: 0x4A4F58, snow: 0 }); }
            if (hat === 3) { bits.add(new THREE.SphereGeometry(0.44, 18, 10, 0, PI * 2, 0, PI / 2), at(0, 2.5, 0), { color: 0x5B4A86, snow: 0.2 }); for (const s of [-1, 1]) bits.add(ball, at(s * 0.45, 2.42, 0, 0.12, 0.17, 0.16), { color: 0xF1E8DA, snow: 0 }); }
        }
        const m = bits.p.length ? [snow.mesh(), bits.mesh()] : [snow.mesh()]; root.add(...m);
    };
}
