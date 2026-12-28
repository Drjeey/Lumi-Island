// What Lumi wears and carries: the glass helmet of the deep, and the leaf glider of the sky.
import { join, at } from './scenery.js';
import { V, ball, taper } from './people.js';
import { helmetMesh } from './deepsea.js';
const THREE = window.THREE, PI = Math.PI;

export function buildKit(scene) {
    const helmet = helmetMesh(); helmet.scale.setScalar(1.16); helmet.visible = false; scene.add(helmet);
    const g = new THREE.SphereGeometry(1.7, 24, 10, 0, PI * 2, 0, 0.95), p = g.attributes.position;  // one big leaf, arched like an umbrella
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / 1.4, a = Math.atan2(x, z); p.setXYZ(i, x * 0.86, p.getY(i) - 1.7 + 0.1 * Math.abs(Math.sin(a * 4)) * r - r * r * 0.12, z * (1.22 + 0.2 * Math.max(0, Math.cos(a)))); } g.computeVertexNormals();
    const glider = new THREE.Mesh(join([[g, 0x8FD468, null], [taper([[0, -0.52, 2.05], [0, -0.06, 0.8], [0, 0.03, 0], [0, -0.07, -0.8], [0, -0.42, -1.6]], 0.05, 0.03, 6, 16), 0xD6F2A4, null], ...[-1, 1].flatMap(s => [-0.9, -0.1, 0.7].map(z => [taper([[0, 0, z], [s * 0.55, -0.06, z + 0.28], [s * 1.02, -0.32, z + 0.45]], 0.03, 0.015, 5, 8), 0xD6F2A4, null])), ...[-1, 1].map(s => [taper([[s * 0.5, -0.1, 0.1], [s * 0.6, -0.75, 0.1], [s * 0.62, -1.3, 0.12]], 0.035, 0.03, 6, 8), 0x8A6A44, null]), [ball(0.12, 9), 0xFFB8D0, at(0, 0.06, 0)]]), V({ side: THREE.DoubleSide }));
    glider.castShadow = true; glider.visible = false; scene.add(glider); let open = 0;
    return {
        // at: where Lumi stands. s: the swimmer. on: may be drawn at all
        update(dt, t, at_, s, deep, on) {
            helmet.visible = on && deep; if (helmet.visible) { helmet.position.set(at_.x, at_.y + 0.86, at_.z); helmet.rotation.set(0, s.yaw, Math.sin(t * 1.3) * 0.03); }
            open += ((s.gliding ? 1 : 0) - open) * (1 - Math.exp(-dt * 11)); glider.visible = on && open > 0.03;
            if (glider.visible) { glider.position.set(at_.x, at_.y + 2.35 + Math.sin(t * 2.2) * 0.04, at_.z); glider.rotation.set(0.12 + Math.sin(t * 1.7) * 0.03, s.yaw, Math.sin(t * 1.4) * 0.07, 'YXZ'); glider.scale.setScalar(0.1 + open * 0.9); }
        },
    };
}
