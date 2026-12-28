// Lumi's swimming poses. The beach uses the model's own walk and jump; here the same body parts paddle, stroke,
// kick, bank and roll. Mittens and body ease from wherever they were, so the change from land to water is smooth.
const THREE = window.THREE;
// One stroke of the arms, seen from Lumi: reach, sweep out, press down, gather. [out, up, forward]
const STROKE = [[0.42, 1.02, 0.62], [1.42, 0.62, 0.42], [1.42, -0.42, 0.1], [0.72, -0.12, 0.92]];
const TREAD = [[1.3, 0.02, 0.5], [0.95, -0.28, 0.95], [1.2, -0.5, 0.6], [1.45, -0.2, 0.25]];
function along(keys, phase, out) {
    const n = keys.length, u = ((phase / (Math.PI * 2)) % 1 + 1) % 1 * n, i = Math.floor(u), f = u - i, t = f * f * (3 - 2 * f), a = keys[i], b = keys[(i + 1) % n];
    for (let k = 0; k < 3; k++) out[k] = a[k] + (b[k] - a[k]) * t;
    return out;
}

export function createSwimPose(model) {
    const { turn, squash, tilt, hands, feet, toes, eyes, mouth } = model.parts;
    const arm = [[0, 0, 0], [0, 0, 0]], footAt = new THREE.Vector3(), spinQ = new THREE.Quaternion(), finQ = new THREE.Quaternion(), euler = new THREE.Euler();
    // Swim fins: on in the water, put away on land. They also make the kick easy to read from behind
    const flap = new THREE.CylinderGeometry(1, 1, 1, 16, 1), q = flap.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), back = (1 - z) / 2; q.setXYZ(i, x * (0.2 + back * 0.17), q.getY(i) * (0.09 - back * 0.055), -0.34 - back * 0.72 + z * 0.1 + Math.abs(x) * back * 0.12); }
    flap.computeVertexNormals();
    const rubber = new THREE.MeshStandardMaterial({ color: 0xFF7E4A, roughness: 0.5, emissive: 0xFF6A3A, emissiveIntensity: 0.22 });
    const fins = feet.map(() => { const f = new THREE.Mesh(flap, rubber); f.castShadow = true; f.visible = false; f.scale.setScalar(0.01); squash.add(f); return f; });
    model.fins = fins;
    let blink = 2, spin = 0, lean = 0, bob = 0;

    // s: the swimmer. happy: seconds of delight left. holding: something is carried overhead
    return function pose(s, dt, time, { happy = 0, holding = false, riding = false } = {}) {
        const k = 1 - Math.exp(-dt * 9), quick = 1 - Math.exp(-dt * 16), under = s.mode === 'under';
        const pace = Math.min(1, s.speed / 9), going = s.pushing || s.burst > 0.1, dash = s.burst > 0.15 || under && s.fast && s.speed > 6.5;
        turn.rotation.y = s.yaw;

        // How far forward Lumi lies: upright when resting, nearly flat at speed; climbing and diving add to it
        const lie = under ? (going ? 0.62 + pace * 0.5 : 0.12) - s.pitch : going ? 0.5 + pace * 0.28 : 0.04;
        lean += (lie - lean) * k;
        spin = s.burst > 0.05 ? spin + dt * 11 * s.burst : spin + (Math.round(spin / (Math.PI * 2)) * Math.PI * 2 - spin) * k;
        const wave = dash ? Math.sin(s.stroke * 1.5) * 0.16 : Math.sin(s.stroke) * 0.05;
        euler.set(lean + wave, spin, s.roll + (going ? 0 : Math.sin(time * 1.1) * 0.05), 'XZY');  // the roll turns round Lumi's own long axis
        tilt.quaternion.slerp(spinQ.setFromEuler(euler), quick);
        tilt.rotation.setFromQuaternion(tilt.quaternion, tilt.rotation.order);
        bob += ((under ? 0 : Math.sin(s.stroke) * 0.035) - bob) * k;
        squash.position.set(0, bob, 0);
        // Pull long on the stroke, round on the glide, cheeks full of air underwater
        const long = 1 + (going ? Math.sin(s.stroke - 0.7) * 0.055 : Math.sin(time * 1.6) * 0.022) + s.burst * 0.12, wide = 1 / Math.sqrt(long) * (under ? 1.03 : 1);
        squash.scale.x += (wide - squash.scale.x) * k; squash.scale.z = squash.scale.x; squash.scale.y += (long - squash.scale.y) * k;

        hands.forEach((h, i) => {
            const a = arm[i];
            if (riding) { a[0] = 0.72; a[1] = -0.42; a[2] = 0.86; }
            else if (holding) { a[0] = 0.5; a[1] = 1.12; a[2] = 0.25; }
            else if (dash) { a[0] = 1.08; a[1] = -0.62 + Math.sin(s.stroke * 1.5 + i) * 0.06; a[2] = -0.12; }
            else if (happy > 0 && !going) { a[0] = 1.2; a[1] = 0.85 + Math.sin(time * 14 + i * 2) * 0.16; a[2] = 0.4; }
            else along(going ? STROKE : TREAD, going ? s.stroke : s.stroke + i * 0.5, a);
            const e = going ? quick : k;
            h.x += (h.s * a[0] - h.x) * e; h.y += (a[1] - h.y) * e; h.z += (a[2] - h.z) * e;
            h.g.position.set(h.x, h.y, h.z);
        });
        feet.forEach((f, i) => {
            const kick = riding ? 0.12 + Math.sin(time * 3 + i) * 0.04 : dash ? Math.sin(s.stroke * 1.5 - 1) * 0.3 : Math.sin(s.stroke * (going ? 2.2 : 1.6) + i * Math.PI) * (going ? 0.27 : 0.14);
            footAt.set(f === feet[0] ? -0.42 : 0.42, -0.92, 0.02 + kick).applyQuaternion(tilt.quaternion).add(tilt.position);
            f.position.lerp(footAt, quick); f.quaternion.copy(tilt.quaternion); f.visible = true;
            // the fin trails from the foot and lags behind each kick
            const fin = fins[i];
            fin.visible = true; fin.scale.setScalar(fin.scale.x + (1.15 - fin.scale.x) * k);
            fin.position.copy(f.position); fin.quaternion.copy(tilt.quaternion).multiply(finQ.setFromEuler(euler.set(Math.PI / 2 * (going ? -0.92 : -0.35) - kick * 1.5, (i ? -1 : 1) * 0.16, 0, 'XYZ')));
        });
        toes.forEach(({ shoe, f }) => { shoe.position.copy(f.position); shoe.quaternion.copy(f.quaternion); shoe.visible = true; });

        blink -= dt;
        if (blink < -0.12) blink = 2 + Math.random() * 3;
        const look = happy > 0 ? 'happy' : blink < 0 || s.burst > 0.6 ? 'shut' : 'open';
        eyes.forEach(e => { e.pill.visible = look === 'open'; e.arc.visible = look !== 'open'; e.arc.rotation.z = look === 'happy' ? 0 : Math.PI; e.brow.visible = false; });
        const open = happy > 0 ? 0.11 : under ? 0.035 : going ? 0.05 + Math.max(0, Math.sin(s.stroke)) * 0.05 : 0.03;
        mouth.scale.set(under && happy <= 0 ? 0.055 : 0.09 + open * 0.3, open, 0.04);
    };
}
// Back on land the feet and body return to the model's own animation, which does not turn them itself
export function leaveWater(model) {
    const { squash, tilt, feet, toes } = model.parts;
    model.fins.forEach(f => { f.visible = false; f.scale.setScalar(0.01); });
    feet.forEach((f, i) => { f.quaternion.identity(); f.position.set(i ? 0.45 : -0.45, 0.08, 0.12); });
    toes.forEach(({ shoe }) => shoe.quaternion.identity());
    squash.position.x = squash.position.z = 0;
    tilt.rotation.setFromQuaternion(tilt.quaternion, 'XYZ');
}
