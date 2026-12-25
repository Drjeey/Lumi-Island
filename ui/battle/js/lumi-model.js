// Lumi as a fighter. The body, eyes, blush, mouth and mittens are the same shapes as the island's Lumi
// (design/prototype/js/core.js); fighters add a small feature of their element and procedural fighting poses.
const THREE = window.THREE;
const PI = Math.PI;
const mat = (color, roughness = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const ball = (r, m, x, y, z) => mesh(new THREE.SphereGeometry(r, 14, 10), m, x, y, z);

// The accessories you can give your own Lumi in "Make your Lumi"
function accessory(kind, color) {
    const g = new THREE.Group(), skin = mat(new THREE.Color(color).multiplyScalar(0.86), 0.85), pink = mat(0xFF9AB5, 0.8);
    g.position.set(0, 0.92, 0.05);
    if (kind === 'cat') [-1, 1].forEach(s => { const e = mesh(new THREE.ConeGeometry(0.2, 0.55, 12), skin, s * 0.45, 0.24, 0); e.rotation.z = -s * 0.25; g.add(e); });
    else if (kind === 'bunny') [-1, 1].forEach(s => { const e = ball(1, skin, s * 0.22, 0.5, 0); e.scale.set(0.1, 0.4, 0.07); e.rotation.z = -s * 0.14; g.add(e); });
    else if (kind === 'bear') [-1, 1].forEach(s => g.add(ball(0.16, skin, s * 0.5, 0.06, 0), ball(0.09, pink, s * 0.5, 0.06, 0.08)));
    else if (kind === 'flower') { for (let i = 0; i < 6; i++) { const t = i / 6 * PI * 2; g.add(ball(0.14, mat(i % 2 ? 0xFF7FAF : 0xFFD0E4), Math.cos(t) * 0.26, 0.08, Math.sin(t) * 0.26)); } g.add(ball(0.13, mat(0xFFD84A), 0, 0.1, 0)); }
    else if (kind === 'sprout') { g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 8), mat(0x4C9A5E), 0, 0.15, 0)); [-1, 1].forEach(s => { const l = ball(0.15, mat(0x6FBF7A), s * 0.15, 0.34, 0); l.scale.set(1, 0.5, 0.7); l.rotation.z = s * 0.5; g.add(l); }); }
    else if (kind === 'horn') g.add(mesh(new THREE.ConeGeometry(0.09, 0.42, 10), mat(0xFFE14A, 0.4), 0, 0.2, 0.05));
    else if (kind === 'halo') { const t = mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 28), mat(0xFFE9A0, 0.4, { emissive: 0xFFD36A, emissiveIntensity: 0.7 }), 0, 0.42, 0); t.rotation.x = PI / 2; g.add(t); }
    else if (kind === 'phones') { g.position.set(0, 0, 0); g.add(mesh(new THREE.TorusGeometry(1.28, 0.09, 10, 32, PI), mat(0xFF8FB8, 0.5))); [-1, 1].forEach(s => { const c = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16), mat(0xFFB6D0, 0.5), s * 1.32, 0, 0); c.rotation.z = PI / 2; g.add(c); }); }
    return g;
}

// How each fighter carries itself when doing nothing: [breaths a second, depth, sway, hover]
const STANCE = { fire: [3.4, 0.035, 0.02, 0], ice: [1.6, 0.018, 0.07, 0], volt: [9, 0.014, 0.012, 0], cosmic: [1.3, 0.02, 0.03, 0.16], nature: [1.8, 0.045, 0.025, 0], void: [2.1, 0.02, 0.11, 0.05], light: [2.4, 0.03, 0.02, 0.07] };

// look: a skin or your own Lumi (skins.js), or null for the fighter's own
export function buildLumi(def, look) {
    const color = look ? look.color : def.color;
    const root = new THREE.Group(), turn = new THREE.Group(), squash = new THREE.Group(), tilt = new THREE.Group();
    root.add(turn); turn.add(squash); squash.add(tilt);
    turn.scale.setScalar(0.82);
    tilt.position.y = 0.97;

    const body = new THREE.MeshPhysicalMaterial({ color, roughness: 0.72, clearcoat: 0.12, clearcoatRoughness: 0.7, ...(look ? look.body : {}) });
    const shell = new THREE.SphereGeometry(1, 40, 28), p = shell.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i) * 1.2, y = p.getY(i); const z = p.getZ(i) * 0.9; y *= 1 + 0.05 * x / 1.2; x += 0.05 * y; p.setXYZ(i, x, y, z); }
    shell.computeVertexNormals();
    tilt.add(mesh(shell, body));

    const front = (x, y, o, off = 0) => {
        const z = 0.9 * Math.sqrt(Math.max(0.0004, 1 - (x / 1.2) ** 2 - (y / 0.97) ** 2));
        const n = new THREE.Vector3(x / 1.44, y / 0.94, z / 0.81).normalize();
        o.position.set(x + n.x * off, y + n.y * off, z + n.z * off);
        o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    };
    const ink = mat(0x1C1C1E, 0.2), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyes = [-1, 1].map(s => {
        const holder = new THREE.Group(), pill = new THREE.Group();
        const iris = ball(1, ink, 0, 0, 0); iris.scale.set(0.16, 0.235, 0.07);
        const g1 = new THREE.Mesh(new THREE.CircleGeometry(0.052, 14), white); g1.position.set(0.06, 0.1, 0.064);
        const g2 = new THREE.Mesh(new THREE.CircleGeometry(0.022, 10), white); g2.position.set(-0.06, -0.11, 0.062);
        pill.add(iris, g1, g2);
        const arc = mesh(new THREE.TorusGeometry(0.13, 0.034, 8, 22, PI), ink, 0, 0, 0.03);
        const brow = mesh(new THREE.BoxGeometry(0.28, 0.055, 0.05), ink, 0, 0.33, 0.04);
        holder.add(pill, arc, brow);
        front(s * 0.4, 0.08, holder, 0.01);
        tilt.add(holder);
        return { pill, arc, brow, s };
    });
    [-1, 1].forEach(s => {
        const holder = new THREE.Group(), cheek = new THREE.Mesh(new THREE.CircleGeometry(1, 18), new THREE.MeshBasicMaterial({ color: 0xFF8FA3, transparent: true, opacity: 0.55, depthWrite: false }));
        cheek.scale.set(0.16, 0.1, 1); holder.add(cheek); front(s * 0.68, -0.17, holder, 0.012); tilt.add(holder);
    });
    const mouthHolder = new THREE.Group(), mouth = ball(1, ink, 0, 0, 0);
    mouthHolder.add(mouth); front(0, -0.2, mouthHolder, 0.01); tilt.add(mouthHolder);

    const hands = [-1, 1].map(s => {
        const g = new THREE.Group(), palm = ball(1, body, 0, 0, 0), thumb = ball(1, body, -s * 0.2, 0.07, 0.04);
        palm.scale.set(0.23, 0.22, 0.19); thumb.scale.set(0.1, 0.14, 0.1); thumb.rotation.z = s * 0.7;
        const line = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.72), side: THREE.BackSide });
        [palm, thumb].forEach(m => { const o = new THREE.Mesh(m.geometry, line); o.scale.setScalar(1.12); m.add(o); });
        g.add(palm, thumb); tilt.add(g);
        return { g, s, x: s * 1.2, y: -0.25, z: 0.45 };
    });
    const feet = [-1, 1].map(s => { const f = ball(1, mat(new THREE.Color(color).multiplyScalar(0.8), 0.8), s * 0.45, 0.08, 0.12); f.scale.set(0.3, 0.14, 0.38); squash.add(f); return f; });

    // The fighter's own feature, unless this is your own Lumi with its own accessory
    const glow = mat(def.accent, 0.4, { emissive: def.accent, emissiveIntensity: 0.55 });
    const feature = new THREE.Group();
    // A battle skin brings its own outline; some keep the fighter's own feature too
    const worn = look && look.battle ? look.battle() : null;
    if (worn) tilt.add(...worn.parts);
    if (look && !look.battle) {
        if (look.accessory) tilt.add(accessory(look.accessory, color));
        look.extra().forEach(o => tilt.add(o));
    } else if (look && !look.keep) {
    } else if (def.element === 'fire') {
        [[0, 1.2, 0.2, 0.62, 0], [-0.24, 1.08, 0.13, 0.38, 0.5], [0.25, 1.06, 0.13, 0.4, -0.5]].forEach(([x, y, r, h, z]) => { const c = mesh(new THREE.ConeGeometry(r, h, 10), glow, x, y, 0); c.rotation.z = z; feature.add(c); });
        feature.add(mesh(new THREE.ConeGeometry(0.09, 0.3, 8), mat(0xFFE27A, 0.4, { emissive: 0xFFC14D, emissiveIntensity: 1 }), 0, 1.13, 0.12));
    } else if (def.element === 'volt') {
        [-1, 1].forEach(s => { [[0.3, 1.05, -0.5], [0.46, 1.32, 0.45], [0.55, 1.58, -0.4]].forEach(([x, y, z]) => feature.add(mesh(new THREE.BoxGeometry(0.11, 0.36, 0.09), glow, s * x, y, 0))); feature.children.slice(-3).forEach((o, i) => { o.rotation.z = s * [-0.7, 0.35, -0.6][i]; }); });
    } else if (def.element === 'cosmic') {
        const orbit = mesh(new THREE.TorusGeometry(1.5, 0.022, 6, 48), glow, 0, 0.35, 0); orbit.rotation.set(PI / 2 - 0.3, 0.25, 0); feature.add(orbit);
        [[0.55, 1.12, 0.16], [-0.5, 1.18, 0.11], [0, 1.38, 0.13]].forEach(([x, y, r]) => feature.add(mesh(new THREE.OctahedronGeometry(r), glow, x, y, 0)));
    } else if (def.element === 'nature') {
        feature.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.36, 8), mat(0x4C8A45), 0, 1.1, 0));
        [-1, 1].forEach(s => { const l = ball(1, glow, s * 0.24, 1.36, 0); l.scale.set(0.3, 0.09, 0.19); l.rotation.z = s * 0.45; feature.add(l); });
        for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; feature.add(ball(0.09, mat(0xFFD0E4), -0.58 + Math.cos(a) * 0.13, 0.86 + Math.sin(a) * 0.13, 0.3)); }
        feature.add(ball(0.08, mat(0xFFD84A), -0.58, 0.86, 0.37));
    } else if (def.element === 'light') {
        const halo = mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 36), glow, 0, 1.45, 0); halo.rotation.x = PI / 2 - 0.25; feature.add(halo);
        // Five small swords standing in a ring behind
        for (let i = -2; i <= 2; i++) {
            const a = i * 0.52, s = new THREE.Group(), blade = mesh(new THREE.OctahedronGeometry(1), glow, 0, 0.16, 0);
            blade.scale.set(0.07, 0.3, 0.03);
            s.add(blade, mesh(new THREE.BoxGeometry(0.2, 0.045, 0.06), glow, 0, -0.13, 0), mesh(new THREE.BoxGeometry(0.045, 0.13, 0.045), glow, 0, -0.21, 0));
            s.position.set(Math.sin(a) * 1.75, 0.3 + Math.cos(a) * 1.25, -0.7); s.rotation.z = -a; s.scale.setScalar(1.5); feature.add(s);
        }
    } else if (def.element === 'void') {
        [-1, 1].forEach(s => { const h = mesh(new THREE.ConeGeometry(0.2, 0.62, 8), glow, s * 0.62, 0.98, 0); h.rotation.z = -s * 0.6; feature.add(h); });
        feature.add(mesh(new THREE.OctahedronGeometry(0.14), glow, 0, 1.3, 0));
    } else {
        [[0, 1.18, 0.6, 0], [-0.3, 1.04, 0.42, 0.5], [0.3, 1.04, 0.42, -0.5]].forEach(([x, y, h, z]) => { const c = mesh(new THREE.OctahedronGeometry(1), glow, x, y, 0); c.scale.set(0.11, h / 2, 0.11); c.rotation.z = z; feature.add(c); });
    }
    tilt.add(feature);
    // Lumen's sword is in the hand whatever it wears
    if (def.element === 'light') {
        const sword = new THREE.Group(), steel = mat(0xFFF6D0, 0.25, { emissive: 0xFFC940, emissiveIntensity: 0.7 }), gold = mat(def.accent, 0.35, { emissive: def.accent, emissiveIntensity: 0.35 });
        const blade = mesh(new THREE.OctahedronGeometry(1), steel, 0, 0.78, 0); blade.scale.set(0.13, 0.66, 0.05);
        sword.add(blade, mesh(new THREE.BoxGeometry(0.42, 0.08, 0.1), gold, 0, 0.14, 0), mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8), gold, 0, 0, 0));
        sword.rotation.set(0.5, 0, -0.35); sword.position.set(0.08, 0.02, 0.16); sword.scale.setScalar(1.35); hands[1].g.add(sword);
    }
    // A band in the fighter's colour keeps the two apart even when both wear your colour
    const band = mesh(new THREE.TorusGeometry(1.02, 0.075, 8, 36), mat(def.accent, 0.6));
    band.rotation.x = PI / 2; band.position.y = -0.5; band.scale.set(1.05, 0.8, 1); tilt.add(band);
    band.visible = !look || !!look.battle;

    const shield = new THREE.Mesh(new THREE.SphereGeometry(1.55, 24, 18), new THREE.MeshBasicMaterial({ color: def.glow, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
    shield.position.y = 0.95; turn.add(shield);
    const ice = mesh(new THREE.IcosahedronGeometry(1.45, 0), mat(0xBDEBFF, 0.15, { transparent: true, opacity: 0.5, metalness: 0.1 }), 0, 0.95, 0);
    turn.add(ice);

    // Vines for a snare, a bubble for Bloom Shield, orbiting bits while a boost or a float is on
    const vines = new THREE.Group();
    [[-0.35, 0.45], [0.05, -0.3], [0.4, 0.2]].forEach(([y, tip]) => { const v = mesh(new THREE.TorusGeometry(1.2, 0.07, 8, 40), mat(0x3E8E45), 0, 0.95 + y, 0); v.rotation.set(PI / 2 + tip * 0.6, tip * 0.4, 0); vines.add(v); });
    turn.add(vines);
    const bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), new THREE.MeshBasicMaterial({ color: def.element === 'light' ? 0xFFC940 : 0xB8FF9A, wireframe: true, transparent: true, opacity: 0.5, depthWrite: false }));
    bubble.position.y = 0.95; turn.add(bubble);
    const motes = new THREE.Group();
    for (let i = 0; i < 6; i++) motes.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: def.glow })));
    motes.position.y = 0.95; turn.add(motes);
    const toes = look && look.shoes ? feet.map(f => { const s = look.shoes, shoe = ball(1, mat(s.c), 0, 0, 0); shoe.scale.set(s.sc[0] * 1.1, s.sc[1] * 1.1, s.sc[2] * 1.1); squash.add(shoe); return { shoe, f }; }) : [];
    const stance = STANCE[def.element];

    let yaw = 0, hop = 0, roll = 0, blink = 2;
    const poseHands = (h, x, y, z, k) => { h.x += (x - h.x) * k; h.y += (y - h.y) * k; h.z += (z - h.z) * k; };

    // view: { state, t, move, moveKey, chain, charged, face, vel, grounded, hurtFlash, won }
    function animate(view, dt, time) {
        if (worn) worn.update(time);
        const k = 1 - Math.pow(0.0001, dt), fast = 1 - Math.pow(1e-9, dt);
        const speed = Math.hypot(view.vel.x, view.vel.z), grounded = view.grounded, move = view.move;
        yaw += Math.atan2(Math.sin(view.face - yaw), Math.cos(view.face - yaw)) * fast;
        turn.rotation.y = yaw;

        let sx = 1, sy = 1, lean = 0, side = 0, spin = 0, lift = 0, eyes_ = 'open', brow = 0.22, open = 0.03;
        if (grounded && speed > 1 && view.state === 'free') { hop += dt * (7 + speed * 0.9); lift = Math.abs(Math.sin(hop)) * 0.22; sy = 1 + Math.sin(hop * 2) * 0.05; lean = Math.min(0.28, speed * 0.028); }
        else if (grounded && view.state === 'free') {
            sy = 1 + Math.sin(time * stance[0]) * stance[1];
            side = Math.sin(time * stance[0] * 0.5) * stance[2];
            lift = stance[3] * (1.2 + Math.sin(time * 1.7));
        }
        if (!grounded) { sy = 1.08; lean = 0.12; }
        sx = 1 / Math.sqrt(sy);
        const left = [-1.2, -0.25, 0.45], right = [1.2, -0.25, 0.45];
        const set = (arr, x, y, z) => { arr[0] = x; arr[1] = y; arr[2] = z; };
        if (view.state === 'free' && speed > 1) { left[1] += Math.sin(hop) * 0.25; right[1] -= Math.sin(hop) * 0.25; }

        if (view.state === 'attack' && move) {
            const t = view.t, winding = t < move.windup, swing = !winding && t < move.windup + move.active;
            const u = winding ? t / move.windup : 1;
            brow = 0.42; open = 0.09;
            if (move.kind === 'melee' || move.kind === 'grab') {
                const useLeft = view.moveKey === 'light' && view.chain === 1;
                const hand = useLeft ? left : right, s = useLeft ? -1 : 1;
                if (move.kind === 'grab') { set(left, -0.45, 0, swing ? 1.7 : 1); set(right, 0.45, 0, swing ? 1.7 : 1); lean = swing ? 0.3 : 0.1; }
                else if (view.moveKey === 'heavy' || view.chain === 2) {
                    if (winding) { set(left, -1, 0.7 + u * 0.4, -0.3); set(right, 1, 0.7 + u * 0.4, -0.3); lean = -0.3 * u; sy = 1 - 0.14 * u; sx = 1 + 0.1 * u; }
                    else { set(left, -0.35, -0.3, 1.8); set(right, 0.35, -0.3, 1.8); lean = 0.42; }
                } else if (winding) { set(hand, s * 1.3, 0.1, -0.5); side = -s * 0.15 * u; }
                else if (swing || t < move.windup + move.active + 5) { set(hand, s * 0.2, -0.05, 1.85); spin = -s * 0.35; lean = 0.2; }
                if (view.moveKey === 'air') { set(left, -0.5, -0.8, 1); set(right, 0.5, -0.8, 1); lean = 0.6; }
            } else if (move.kind === 'shot' || move.kind === 'trap') {
                set(left, -0.35, -0.1, winding ? 0.9 : 1.75); set(right, 0.35, -0.1, winding ? 0.9 : 1.75); lean = winding ? -0.18 : 0.2;
            } else if (move.kind === 'dash') { set(left, -1.25, 0, -0.7); set(right, 1.25, 0, -0.7); lean = winding ? -0.25 : 0.65; sy = winding ? 0.85 : 0.92; sx = winding ? 1.1 : 1.05; eyes_ = 'open'; }
            else if (move.kind === 'spin') { set(left, -1.75, 0.1, 0); set(right, 1.75, 0.1, 0); spin = swing ? (t - move.windup) * 0.55 : 0; }
            else {  // ultimate: gather, then throw both mittens to the sky
                if (winding && def.element === 'fire') { set(left, -0.62, 1.36, 0.35); set(right, 0.62, 1.36, 0.35); sy = 1.05; sx = 0.97; lean = -0.14; brow = 0.34; open = 0.1; }  // Ember holds up a sun
                else if (winding) { set(left, -0.3, -0.35, 1.25); set(right, 0.3, -0.35, 1.25); sy = 1 - 0.18 * u; sx = 1 + 0.12 * u; brow = 0.5; open = 0.03; }
                else { set(left, -1.25, 1.35, 0.3); set(right, 1.25, 1.35, 0.3); sy = 1.18; sx = 0.92; lift = 0.55; open = 0.2; }
            }
        }
        if (view.state === 'attack' && move && (move.kind === 'bloom' || move.kind === 'overdrive' || move.kind === 'zone') && view.t >= move.windup) { set(left, -1.25, 1.1, 0.4); set(right, 1.25, 1.1, 0.4); eyes_ = 'happy'; brow = 0.22; }
        let slide = 0;
        // Selection screen: each fighter's own little performance (t runs 0 to 1)
        if (view.react) {
            const t = view.react.t, in_ = Math.sin(Math.min(1, t) * PI);
            if (view.react.kind === 'warm') { set(left, -0.16, -0.3 + Math.sin(t * 60) * 0.08, 1.35); set(right, 0.16, -0.3 - Math.sin(t * 60) * 0.08, 1.35); eyes_ = t > 0.62 ? 'open' : 'happy'; open = t > 0.62 ? 0.2 : 0.04; if (t > 0.62) sy = 1.1; }
            if (view.react.kind === 'slide') { slide = Math.sin(t * PI * 2) * 2.2; side = -Math.cos(t * PI * 2) * 0.35; set(left, -1.5, 0.25, 0.3); set(right, 1.5, 0.25, 0.3); eyes_ = 'happy'; }
            if (view.react.kind === 'spark') { slide = t < 0.3 ? 0 : t < 0.5 ? (t - 0.3) * 13 : t < 0.7 ? 2.6 : Math.max(0, 2.6 - (t - 0.7) * 13); if (t < 0.3) { slide = Math.sin(t * 260) * 0.07; brow = 0.4; open = 0.1; } else eyes_ = 'happy'; lean = t > 0.3 && t < 0.5 ? 0.5 : lean; }
            if (view.react.kind === 'float') { lift = in_ * 1.1; eyes_ = 'shut'; set(left, -1.45, 0.1, 0.4); set(right, 1.45, 0.1, 0.4); }
            if (view.react.kind === 'bloom') { if (t < 0.5) { const tap = Math.abs(Math.sin(t * 30)); set(right, 0.5, 0, 1.35 + tap * 0.35); eyes_ = 'happy'; } else { set(left, -1, 0.9, 0.6); set(right, 1, 0.9, 0.6); eyes_ = 'happy'; open = 0.13; } }
            if (view.react.kind === 'shine') { if (t < 0.35) { set(right, 0.9, 0.2, 1.1); brow = 0.3; } else { set(right, 0.75, 1.45, 0.5); set(left, -0.9, -0.1, 0.8); eyes_ = 'happy'; open = 0.11; lift = Math.sin(Math.min(1, (t - 0.35) / 0.65) * PI) * 0.45; } }
            if (view.react.kind === 'shadow') { sy = t < 0.35 ? 1 - t * 2.4 : t < 0.55 ? 0.16 : Math.min(1.12, 0.16 + (t - 0.55) * 7); sx = 1 + (1 - Math.min(1, sy)) * 0.5; if (t > 0.65) { set(right, 1.35, 0.3 + Math.sin(t * 50) * 0.2, 0.8); eyes_ = 'happy'; } }
        }
        // Signature performance: the surge of power, then the final pose
        if (view.surge !== undefined) {
            const u = view.surge;
            if (u < 0.45) { const d = u / 0.45; set(left, -0.5, -0.45, 1.1); set(right, 0.5, -0.45, 1.1); sy = 1 - 0.24 * d; sx = 1 + 0.16 * d; brow = 0.5; open = 0.03; }
            else { const j = Math.sin((u - 0.45) / 0.55 * PI); set(left, -1.45, 1.2, 0.4); set(right, 1.45, 1.2, 0.4); lift = j * 1.05; sy = 1.14; sx = 0.93; open = 0.22; brow = 0.36; }
        }
        if (view.pose) {
            const e = def.element, breathe = Math.sin(time * 2.2) * 0.03;
            if (e === 'fire') { set(right, 0.85, 0.85, 1.15); set(left, -1.3, -0.3, 0.25); lean = 0.14; brow = 0.44; open = 0.14; }
            else if (e === 'ice') { set(left, 0.3, -0.3, 1.25); set(right, -0.3, -0.45, 1.3); side = -0.12; eyes_ = 'happy'; open = 0.04; }
            else if (e === 'volt') { set(right, 1.7, 0.95, 0.4); set(left, -1.0, -0.45, 0.8); side = 0.16; spin = -0.3; brow = 0.34; open = 0.12; }
            else if (e === 'cosmic') { set(left, -1.55, -0.1, 0.7); set(right, 1.55, -0.1, 0.7); lift = 0.6 + Math.sin(time * 1.6) * 0.1; eyes_ = 'shut'; }
            else if (e === 'nature') { set(left, -0.3, -0.2, 1.4); set(right, 0.3, -0.2, 1.4); side = 0.13; eyes_ = 'happy'; open = 0.1; }
            else if (e === 'light') { set(right, 1.15, 1.35, 0.35); set(left, -0.4, -0.25, 1.2); lift = 0.18 + breathe; lean = -0.08; brow = 0.34; }
            else { set(right, 0.2, -0.3, 1.45); set(left, -1.5, 0.35, -0.3); spin = 0.55; lean = 0.06; brow = 0.5; open = 0.03; }
        }
        if (view.state === 'block') { set(left, -0.38, 0.05, 1.3); set(right, 0.38, 0.05, 1.3); sy = 0.9; sx = 1.08; brow = 0.3; }
        if (view.state === 'dodge') { roll += dt * 17; lift = 0.15; sy = 0.82; sx = 1.1; eyes_ = 'shut'; } else roll = 0;
        if (view.state === 'stun') { eyes_ = 'shut'; brow = -0.3; open = 0.14; lean = -0.35; set(left, -1.45, 0.45, 0.2); set(right, 1.45, 0.45, 0.2); }
        if (view.state === 'frozen') { eyes_ = 'open'; brow = -0.25; open = 0.12; }
        if (view.state === 'ko') { eyes_ = 'shut'; brow = -0.35; sy = 0.78; sx = 1.14; lean = -0.5; side = 0.2; set(left, -1.35, -0.7, 0.5); set(right, 1.35, -0.7, 0.5); }
        let cheer = 0;
        if (view.won) {
            eyes_ = 'happy'; brow = 0; open = 0.12; set(left, -1.1, 1.15, 0.5); set(right, 1.1, 1.15, 0.5);
            const e = def.element;
            if (e === 'fire') { lift = Math.abs(Math.sin(time * 7)) * 0.7; }
            else if (e === 'ice') { cheer = time * 5; lift = 0.05; set(left, -1.6, 0.3, 0); set(right, 1.6, 0.3, 0); }
            else if (e === 'volt') { slide = Math.sin(time * 9) * 0.5; lift = Math.abs(Math.sin(time * 12)) * 0.25; }
            else if (e === 'cosmic') { lift = 0.8 + Math.sin(time * 2) * 0.2; side = Math.sin(time) * 0.25; }
            else if (e === 'light') { lift = 0.45 + Math.sin(time * 2.4) * 0.15; set(right, 0.7, 1.5, 0.5); set(left, -1.2, 0.2, 0.6); }
            else if (e === 'nature') { side = Math.sin(time * 3) * 0.22; set(left, -1.3, 0.5, 0.6); set(right, 1.3, 0.5, 0.6); }
            else { lift = Math.abs(Math.sin(time * 3)) * 0.3; set(left, -0.3, -0.35, 1.3); set(right, 1.3, 1.1, 0.5); eyes_ = 'shut'; }
        }
        blink -= dt;
        if (blink < 0) { if (blink < -0.12) blink = 2 + Math.random() * 3; if (eyes_ === 'open') eyes_ = 'shut'; }

        squash.position.x = slide * 0.6;
        squash.scale.x += (sx - squash.scale.x) * k;
        squash.scale.z = squash.scale.x;
        squash.scale.y += (sy - squash.scale.y) * k;
        squash.position.y += (lift - squash.position.y) * fast;
        tilt.rotation.x = view.state === 'dodge' ? roll : tilt.rotation.x + (lean - tilt.rotation.x) * k;
        if (view.state !== 'dodge' && Math.abs(tilt.rotation.x) > PI) tilt.rotation.x = lean;
        tilt.rotation.z += (side - tilt.rotation.z) * k;
        tilt.rotation.y = cheer ? cheer : move && move.kind === 'spin' && spin ? spin : tilt.rotation.y + (spin - tilt.rotation.y) * fast;
        if (!cheer && Math.abs(tilt.rotation.y) > PI * 2) tilt.rotation.y = 0;

        hands.forEach((h, i) => { const to = i ? right : left; poseHands(h, to[0], to[1], to[2], fast); h.g.position.set(h.x, h.y, h.z); });
        eyes.forEach(e => {
            e.pill.visible = eyes_ === 'open';
            e.arc.visible = eyes_ !== 'open';
            e.arc.rotation.z = eyes_ === 'happy' ? 0 : PI;
            e.brow.visible = brow !== 0.22 && eyes_ !== 'happy';
            e.brow.rotation.z = e.s * brow;
        });
        mouth.scale.set(0.09 + open * 0.3, open, 0.04);
        feet.forEach((f, i) => { f.position.z = 0.12 + (grounded && speed > 1 ? Math.sin(hop + i * PI) * 0.3 : 0); f.visible = view.state !== 'dodge'; });

        toes.forEach(({ shoe, f }) => { shoe.position.copy(f.position); shoe.visible = f.visible; });
        const rooted = view.state === 'frozen' && view.holdKind === 'root';
        vines.visible = rooted;
        bubble.visible = view.shield > 0 || !!(view.react && view.react.kind === 'bloom' && view.react.t < 0.5);
        bubble.rotation.y = time * 0.8;
        const stars = !!(view.react && view.react.kind === 'float');
        motes.visible = view.boost > 0 || stars;
        motes.children.forEach((m, i) => { const a = time * (stars ? 3 : 9) + i / 6 * PI * 2; m.position.set(Math.cos(a) * 1.55, Math.sin(a * 1.7 + i) * 0.6 + lift, Math.sin(a) * 1.55); m.rotation.y = a * 2; });
        shield.visible = view.state === 'block';
        if (shield.visible) shield.scale.setScalar(0.75 + 0.25 * Math.max(0, view.guard) / 100);
        ice.visible = view.state === 'frozen' && !rooted;
        feature.scale.setScalar(1 + (def.element === 'fire' ? Math.sin(time * 14) * 0.07 : 0));
        const charge = view.state === 'attack' && move && move.charge ? view.charged / move.charge : 0;
        const flash = view.hurtFlash > 0 ? 0.55 : 0;
        body.emissive.setHex(flash ? 0xffffff : def.accent);
        body.emissiveIntensity = flash || charge * 0.45 + (view.state === 'attack' && move && move.armour ? 0.35 : 0);
    }

    // parts: for worlds that pose Lumi themselves (Aqua Adventures' swimming)
    return { root, animate, snap(face) { yaw = face; }, tuck() { if (worn) worn.tuck(0.62); }, parts: { turn, squash, tilt, hands, feet, toes, eyes, mouth } };
}
